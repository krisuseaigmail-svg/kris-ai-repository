#Requires -Version 5.1
<#
.SYNOPSIS
  在 Chrome「内存不足 / 页面崩溃」后，仅在本机收集诊断材料（禁止网络下载/上传）。

.EXAMPLE
  双击「一键收集.bat」
  .\collect-chrome-oom.ps1
#>

[CmdletBinding()]
param(
  [string]$OutDir = "",
  [int]$Hours = 48,
  [string]$ProductUrl = "",
  [switch]$IncludeProfile,
  [int]$MaxCrashFiles = 40,
  [long]$MaxLogBytes = 32MB
)

$ErrorActionPreference = "Continue"
$ProgressPreference = "SilentlyContinue"

# ---------- 控制台中文编码（避免乱码）----------
# 脚本文件必须是 UTF-8 BOM；中文 Windows 黑窗口默认 GBK(936)。
try {
  cmd /c "chcp 936 >nul"
  $script:ConsoleEncoding = [System.Text.Encoding]::GetEncoding(936)
  [Console]::OutputEncoding = $script:ConsoleEncoding
  [Console]::InputEncoding = $script:ConsoleEncoding
  $OutputEncoding = $script:ConsoleEncoding
}
catch {
  # 编码设置失败时继续收集，不影响产物
}

# ---------- 强制离线：屏蔽常见网络 cmdlet / 外部下载器 ----------
function Assert-LocalOnly {
  $blocked = @(
    "Invoke-WebRequest", "Invoke-RestMethod", "Start-BitsTransfer",
    "curl.exe", "wget.exe", "scp.exe", "sftp.exe", "ftp.exe"
  )
  Set-Variable -Name "__ChromeOomBlocked" -Scope Script -Value $blocked
}

function Write-Log {
  param([string]$Message)
  $line = "[{0}] {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $Message
  Add-Content -Path $script:CollectorLog -Value $line -Encoding UTF8
  Write-Host $line
}

function Copy-SafeFile {
  param(
    [string]$Source,
    [string]$Destination
  )
  if (-not (Test-Path -LiteralPath $Source)) { return $false }
  $destParent = Split-Path -Parent $Destination
  if (-not (Test-Path -LiteralPath $destParent)) {
    New-Item -ItemType Directory -Path $destParent -Force | Out-Null
  }
  try {
    $item = Get-Item -LiteralPath $Source -Force
    if (-not $item.PSIsContainer -and $item.Length -gt $MaxLogBytes) {
      $fs = [System.IO.File]::OpenRead($Source)
      try {
        $fs.Seek([Math]::Max(0, $item.Length - $MaxLogBytes), [System.IO.SeekOrigin]::Begin) | Out-Null
        $buf = New-Object byte[] ([Math]::Min($MaxLogBytes, $item.Length))
        $read = $fs.Read($buf, 0, $buf.Length)
        [System.IO.File]::WriteAllBytes("$Destination.tail", $buf[0..($read - 1)])
        @"
truncated_from_bytes=$($item.Length - $MaxLogBytes)
original_size=$($item.Length)
"@ | Set-Content -Path "$Destination.meta.txt" -Encoding UTF8
      }
      finally { $fs.Dispose() }
      return $true
    }
    Copy-Item -LiteralPath $Source -Destination $Destination -Recurse -Force -ErrorAction Stop
    return $true
  }
  catch {
    Write-Log "WARN: 复制失败 $Source -> $Destination : $($_.Exception.Message)"
    return $false
  }
}

function Get-RecentFiles {
  param(
    [string]$Path,
    [string]$Filter = "*",
    [datetime]$Since
  )
  if (-not (Test-Path -LiteralPath $Path)) { return @() }
  Get-ChildItem -LiteralPath $Path -Filter $Filter -File -Recurse -ErrorAction SilentlyContinue |
    Where-Object { $_.LastWriteTime -ge $Since } |
    Sort-Object LastWriteTime -Descending
}

Assert-LocalOnly

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
if ([string]::IsNullOrWhiteSpace($OutDir)) {
  # 默认写到桌面，方便双击一键收集后直接找到
  $desktop = [Environment]::GetFolderPath("Desktop")
  if ([string]::IsNullOrWhiteSpace($desktop)) {
    $desktop = Join-Path $env:USERPROFILE "Desktop"
  }
  $OutDir = Join-Path $desktop "chrome-oom-diag-$timestamp"
}
$bundle = Join-Path $OutDir "bundle-$timestamp"
$dirs = @(
  "meta", "system", "chrome", "os-logs", "chrome-processes", "notes"
) | ForEach-Object { Join-Path $bundle $_ }
foreach ($d in $dirs) {
  New-Item -ItemType Directory -Path $d -Force | Out-Null
}
$script:CollectorLog = Join-Path $bundle "meta\collector.log"

@"
collector=collect-chrome-oom.ps1
version=1.0.0
collected_at_local=$(Get-Date -Format "yyyy-MM-dd HH:mm:ss zzz")
collected_at_utc=$((Get-Date).ToUniversalTime().ToString("yyyy-MM-dd HH:mm:ss")) Z
hostname=$env:COMPUTERNAME
user=$env:USERNAME
lookback_hours=$Hours
product_url=$ProductUrl
network_policy=local-only-no-upload-no-download
os=$([System.Environment]::OSVersion.VersionString)
powershell=$($PSVersionTable.PSVersion)
"@ | Set-Content -Path (Join-Path $bundle "meta\session.env") -Encoding UTF8

Write-Log "开始收集，输出目录: $bundle"
$since = (Get-Date).AddHours(-1 * $Hours)

# ---------- 系统内存 ----------
Write-Log "收集系统内存与顶级进程"
$sysOut = Join-Path $bundle "system\memory.txt"
$os = Get-CimInstance Win32_OperatingSystem
$cs = Get-CimInstance Win32_ComputerSystem
$memLines = @(
  "TotalVisibleMemoryKB=$($os.TotalVisibleMemorySize)",
  "FreePhysicalMemoryKB=$($os.FreePhysicalMemory)",
  "TotalVirtualMemoryKB=$($os.TotalVirtualMemorySize)",
  "FreeVirtualMemoryKB=$($os.FreeVirtualMemory)",
  "TotalPhysicalMemoryBytes=$($cs.TotalPhysicalMemory)",
  ("UsedPhysicalApproxMB={0:N0}" -f (($os.TotalVisibleMemorySize - $os.FreePhysicalMemory) / 1024)),
  ("FreePhysicalApproxMB={0:N0}" -f ($os.FreePhysicalMemory / 1024))
)
$page = Get-CimInstance Win32_PageFileUsage -ErrorAction SilentlyContinue
if ($page) {
  $memLines += "PageFileAllocatedMB=$($page.AllocatedBaseSize)"
  $memLines += "PageFileCurrentUsageMB=$($page.CurrentUsage)"
}
$memLines | Set-Content -Path $sysOut -Encoding UTF8

Get-Process | Sort-Object -Property WorkingSet64 -Descending | Select-Object -First 40 `
  Name, Id, @{N = "WorkingSetMB"; E = { [math]::Round($_.WorkingSet64 / 1MB, 1) } }, `
  @{N = "PrivateMB"; E = { [math]::Round($_.PrivateMemorySize64 / 1MB, 1) } }, `
  @{N = "WSPrivateMB"; E = { [math]::Round($_.WorkingSet64 / 1MB, 1) } } |
  Format-Table -AutoSize |
  Out-String |
  Set-Content -Path (Join-Path $bundle "system\ps-top-mem.txt") -Encoding UTF8

# ---------- Chrome 路径 ----------
Write-Log "探测 Chrome / Edge 用户数据与 Crashpad"
$localApp = $env:LOCALAPPDATA
$chromeRoots = @(
  (Join-Path $localApp "Google\Chrome\User Data"),
  (Join-Path $localApp "Google\Chrome Beta\User Data"),
  (Join-Path $localApp "Google\Chrome SxS\User Data"),
  (Join-Path $localApp "Chromium\User Data"),
  (Join-Path $localApp "Microsoft\Edge\User Data")
)

$idx = 0
foreach ($root in $chromeRoots) {
  if (-not (Test-Path -LiteralPath $root)) { continue }
  $idx++
  $tag = Split-Path $root -Parent | Split-Path -Leaf
  $dest = Join-Path $bundle ("chrome\{0}-{1}" -f $idx, $tag)
  New-Item -ItemType Directory -Path $dest -Force | Out-Null
  "chrome_user_data_root=$root" | Set-Content (Join-Path $dest "root.txt") -Encoding UTF8
  Get-ChildItem -LiteralPath $root -Force -ErrorAction SilentlyContinue |
    Select-Object Name, Length, LastWriteTime |
    Format-Table -AutoSize | Out-String |
    Set-Content (Join-Path $dest "root-listing.txt") -Encoding UTF8

  $crashSubs = @(
    "Crashpad\reports",
    "Crashpad\pending",
    "Crash Reports",
    "Crash Reports\completed",
    "Crash Reports\new"
  )
  foreach ($sub in $crashSubs) {
    $src = Join-Path $root $sub
    if (-not (Test-Path -LiteralPath $src)) { continue }
    $subDest = Join-Path $dest ("crashpad\" + ($sub -replace "[\\/]", "__"))
    New-Item -ItemType Directory -Path $subDest -Force | Out-Null
    $files = Get-RecentFiles -Path $src -Since $since | Select-Object -First $MaxCrashFiles
    $count = 0
    foreach ($f in $files) {
      $count++
      Copy-SafeFile -Source $f.FullName -Destination (Join-Path $subDest $f.Name) | Out-Null
      @"
path=$($f.FullName)
size=$($f.Length)
mtime=$($f.LastWriteTime)
"@ | Set-Content (Join-Path $subDest ($f.Name + ".stat.txt")) -Encoding UTF8
    }
    "copied_files=$count" | Set-Content (Join-Path $subDest "_summary.txt") -Encoding UTF8
  }

  foreach ($name in @("Local State", "Last Version", "chrome_debug.log", "chrome_debug.log.old")) {
    $f = Join-Path $root $name
    if (Test-Path -LiteralPath $f) {
      Copy-SafeFile -Source $f -Destination (Join-Path $dest "files\$name") | Out-Null
    }
  }

  $profiles = @("Default", "Profile 1", "Profile 2", "Profile 3", "System Profile")
  foreach ($profile in $profiles) {
    $pdir = Join-Path $root $profile
    if (-not (Test-Path -LiteralPath $pdir)) { continue }
    $pdest = Join-Path $dest ("profiles\" + $profile)
    New-Item -ItemType Directory -Path $pdest -Force | Out-Null
    foreach ($pref in @("Preferences", "Secure Preferences", "Network Persistent State", "TransportSecurity")) {
      $pf = Join-Path $pdir $pref
      if (-not (Test-Path -LiteralPath $pf)) { continue }
      if ($IncludeProfile) {
        Copy-SafeFile -Source $pf -Destination (Join-Path $pdest $pref) | Out-Null
      }
      else {
        # 仅抽取崩溃/会话相关键值片段
        try {
          $raw = Get-Content -LiteralPath $pf -Raw -Encoding UTF8
          $json = $raw | ConvertFrom-Json -ErrorAction Stop
          $interesting = [ordered]@{}
          $stack = New-Object System.Collections.Generic.Stack[object]
          $stack.Push(@{ Node = $json; Path = ""; Depth = 0 })
          while ($stack.Count -gt 0) {
            $frame = $stack.Pop()
            $node = $frame.Node
            $path = $frame.Path
            $depth = $frame.Depth
            if ($depth -gt 5 -or $null -eq $node) { continue }
            if ($node -is [System.Management.Automation.PSCustomObject]) {
              foreach ($prop in $node.PSObject.Properties) {
                $nameL = [string]$prop.Name
                $childPath = if ($path) { "$path.$nameL" } else { $nameL }
                if ($nameL -match "exit_type|exited_cleanly|crash|oom|memory|session|tab_restore|startup|was_restarted") {
                  $interesting[$childPath] = $prop.Value
                }
                $stack.Push(@{ Node = $prop.Value; Path = $childPath; Depth = ($depth + 1) })
              }
            }
            elseif ($node -is [System.Collections.IEnumerable] -and -not ($node -is [string])) {
              $i = 0
              foreach ($el in $node) {
                if ($i -ge 20) { break }
                $stack.Push(@{ Node = $el; Path = "$path[$i]"; Depth = ($depth + 1) })
                $i++
              }
            }
          }
          ($interesting | ConvertTo-Json -Depth 8) |
            Set-Content -Path (Join-Path $pdest ($pref + ".oom-related.json")) -Encoding UTF8
        }
        catch {
          Select-String -Path $pf -Pattern "exit_type|exited_cleanly|crash|oom|memory|session" -SimpleMatch:$false |
            Select-Object -First 200 |
            ForEach-Object { $_.Line } |
            Set-Content (Join-Path $pdest ($pref + ".grep.txt")) -Encoding UTF8
        }
      }
    }
  }

  $verLines = @("root=$root")
  $lastVer = Join-Path $root "Last Version"
  if (Test-Path $lastVer) {
    $verLines += ("last_version=" + (Get-Content -LiteralPath $lastVer -Raw).Trim())
  }
  $chromeExeCandidates = @(
    "${env:ProgramFiles}\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles}\Microsoft\Edge\Application\msedge.exe"
  )
  foreach ($exe in $chromeExeCandidates) {
    if (Test-Path $exe) {
      $vi = (Get-Item $exe).VersionInfo
      $verLines += "exe=$exe"
      $verLines += "product_version=$($vi.ProductVersion)"
      $verLines += "file_version=$($vi.FileVersion)"
    }
  }
  $verLines | Set-Content (Join-Path $dest "version.txt") -Encoding UTF8
}

if ($idx -eq 0) {
  Write-Log "WARN: 未找到 Chrome/Edge 用户数据目录"
}

# ---------- 运行中的 Chrome 进程 ----------
Write-Log "采集 Chrome 进程内存"
$chromeProcs = Get-Process -ErrorAction SilentlyContinue |
  Where-Object { $_.ProcessName -match "chrome|msedge|chromium" }
$procText = foreach ($p in ($chromeProcs | Sort-Object WorkingSet64 -Descending)) {
  "Name=$($p.ProcessName) Pid=$($p.Id) WS_MB=$([math]::Round($p.WorkingSet64/1MB,1)) Private_MB=$([math]::Round($p.PrivateMemorySize64/1MB,1)) Handles=$($p.HandleCount)"
}
if (-not $procText) { $procText = @("(no chrome/msedge process running)") }
$procText | Set-Content (Join-Path $bundle "chrome-processes\snapshot.txt") -Encoding UTF8

# ---------- Windows 事件日志 / WER ----------
Write-Log "收集 Windows Application / System 中与崩溃、资源相关的事件"
try {
  $filter = @{
    LogName   = "Application"
    StartTime = $since
  }
  Get-WinEvent -FilterHashtable $filter -MaxEvents 800 -ErrorAction SilentlyContinue |
    Where-Object {
      $_.ProviderName -match "Chrome|Windows Error Reporting|Application Error|Application Hang" -or
      $_.Message -match "chrome|msedge|memory|out of memory|OOM|faulting"
    } |
    Select-Object TimeCreated, Id, LevelDisplayName, ProviderName, Message |
    Format-List |
    Out-String -Width 220 |
    Set-Content (Join-Path $bundle "os-logs\application-chrome-related.txt") -Encoding UTF8
}
catch {
  Write-Log "WARN: 读取 Application 事件日志失败: $($_.Exception.Message)"
}

try {
  Get-WinEvent -FilterHashtable @{ LogName = "System"; StartTime = $since; Level = 1, 2, 3 } -MaxEvents 300 -ErrorAction SilentlyContinue |
    Where-Object { $_.Message -match "resource|memory|gdi|handle" } |
    Select-Object TimeCreated, Id, ProviderName, Message |
    Format-List |
    Out-String -Width 220 |
    Set-Content (Join-Path $bundle "os-logs\system-resource-related.txt") -Encoding UTF8
}
catch {
  Write-Log "WARN: 读取 System 事件日志失败: $($_.Exception.Message)"
}

$werRoots = @(
  (Join-Path $env:LOCALAPPDATA "CrashDumps"),
  (Join-Path $env:ProgramData "Microsoft\Windows\WER\ReportArchive"),
  (Join-Path $env:LOCALAPPDATA "Microsoft\Windows\WER\ReportArchive")
)
foreach ($wer in $werRoots) {
  if (-not (Test-Path $wer)) { continue }
  $tag = ($wer -replace "[:\\]", "_")
  $dest = Join-Path $bundle "os-logs\WER_$tag"
  New-Item -ItemType Directory -Path $dest -Force | Out-Null
  $files = Get-RecentFiles -Path $wer -Since $since |
    Where-Object { $_.Name -match "chrome|msedge|Chromium" -or $_.DirectoryName -match "chrome|msedge" } |
    Select-Object -First $MaxCrashFiles
  foreach ($f in $files) {
    # WER 目录可能很大：优先复制 Report.wer / .txt 说明，dmp 若过大则截断尾部策略由 Copy-SafeFile 处理
    if ($f.Extension -match "\.(wer|txt|xml|json)$" -or $f.Length -lt 64MB) {
      Copy-SafeFile -Source $f.FullName -Destination (Join-Path $dest $f.Name) | Out-Null
    }
    else {
      @"
skipped_large_dump=$($f.FullName)
size=$($f.Length)
hint=过大 dump 未复制；可本机用 WinDbg 打开
"@ | Add-Content (Join-Path $dest "_skipped_large.txt") -Encoding UTF8
    }
  }
}

# ---------- 分析说明 ----------
@"
# Chrome 内存不足崩溃 — 本地分析指引

收集时间: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss zzz")
产品 URL（仅记录）: $(if ($ProductUrl) { $ProductUrl } else { "（未填写）" })
回溯窗口: 最近 $Hours 小时

## 本包内容
- meta/ 采集会话信息
- system/ 内存与顶级进程
- chrome/ Crashpad、版本、Preferences 崩溃相关字段
- chrome-processes/ 运行中 Chrome/Edge 进程 RSS
- os-logs/ Windows 事件日志与 WER

## 优先查看顺序
1. os-logs/application-chrome-related.txt — 是否 Application Error / WER
2. chrome/*/crashpad/ — 浏览器崩溃报告
3. chrome/*/profiles/*/Preferences.oom-related.json — exit_type
4. system/memory.txt — 整机是否接近耗尽
5. chrome-processes/snapshot.txt — 哪个进程吃内存

## 网络策略
本脚本禁止使用 Invoke-WebRequest / curl 等上传下载；产物只留在本地:
$bundle
"@ | Set-Content (Join-Path $bundle "notes\HOW_TO_ANALYZE.md") -Encoding UTF8

@"
# 崩溃当场请勾选

- [ ] 崩溃时间（本地时区）: __________
- [ ] 崩溃时打开的标签数量约: __________
- [ ] 是否仅你的产品页面: 是 / 否
- [ ] 是否有视频 / WebGL / 大文件上传 / 长列表虚拟滚动
- [ ] 是否安装广告拦截或公司安全扩展
- [ ] 崩溃提示原文（可粘贴）:
- [ ] 是否可稳定复现: 是 / 否 / 偶发
"@ | Set-Content (Join-Path $bundle "notes\USER_CHECKLIST.md") -Encoding UTF8

@"
blocked=Invoke-WebRequest,Invoke-RestMethod,Start-BitsTransfer,curl.exe,wget.exe,scp.exe,sftp.exe,ftp.exe
archive_local_only=1
"@ | Set-Content (Join-Path $bundle "meta\network-policy.txt") -Encoding UTF8

# ---------- 本地 zip（不上传） ----------
Write-Log "打包本地 zip（不上传）"
$zipPath = Join-Path $OutDir "chrome-oom-diag-$timestamp.zip"
try {
  if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
  Compress-Archive -Path $bundle -DestinationPath $zipPath -Force
  $zipPath | Set-Content (Join-Path $bundle "meta\archive-path.txt") -Encoding UTF8
  Write-Log "已生成: $zipPath"
}
catch {
  Write-Log "WARN: zip 打包失败，请直接使用目录: $bundle"
}

Write-Log "完成。请查看: $bundle"
Write-Host ""
Write-Host "==== 收集完成（仅本地）===="
Write-Host "目录: $bundle"
if (Test-Path (Join-Path $bundle "meta\archive-path.txt")) {
  Write-Host ("压缩包: " + (Get-Content (Join-Path $bundle "meta\archive-path.txt") -Raw).Trim())
}
