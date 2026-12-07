# Chrome 内存不足崩溃 — 本地日志收集

当用户在本机用 Google Chrome 打开你的 Web 产品时突然提示「内存不足」或标签页崩溃，用本目录脚本**只在本机**打包诊断材料，方便事后分析。

## 硬性约束

- **仅本地收集**：产物写到本机目录 / zip / tar.gz
- **禁止网络**：脚本不下载、不上传；bash 版还会屏蔽 `curl`/`wget`/`scp` 等常见网络命令
- **默认少隐私**：不复制 Cookie、密码库、完整历史；需要更多配置时显式加 `--include-profile` / `-IncludeProfile`

## 什么时候跑

崩溃发生后尽快执行（越早越好，避免 Crashpad / 系统日志被轮转掉）。

## 用法

### macOS / Linux

```bash
cd tools/chrome-oom-collect
chmod +x collect-chrome-oom.sh
./collect-chrome-oom.sh
```

常用参数：

```bash
./collect-chrome-oom.sh --out ~/Desktop/chrome-oom --hours 24 \
  --product-url "https://your-product.example"
```

### Windows（推荐）

1. 下载并解压 `dist/chrome-oom-collect-windows.zip`
2. **双击 `一键收集.bat`**
3. 到桌面取 `chrome-oom-diag-时间戳` 文件夹里的 zip，发给研发

详细说明见压缩包内 `使用说明.txt`。

源文件也在 `windows/` 目录；一般不需要手敲命令。

编码说明：`一键收集.bat` 使用 GBK；`collect-chrome-oom.ps1` / `使用说明.txt` 使用 UTF-8 BOM，适配中文 Windows 控制台与记事本。

## 会收集什么

| 目录 | 内容 |
| --- | --- |
| `meta/` | 采集时间、主机名、网络策略声明 |
| `system/` | 当时内存水位、占用最高的进程 |
| `chrome/` | Crashpad / Crash Reports、Chrome 版本、Preferences 中与崩溃相关的字段 |
| `chrome-processes/` | 若 Chrome 仍在运行：各进程 RSS / Working Set |
| `os-logs/` | Linux OOM Killer / journal；macOS DiagnosticReports；Windows 事件日志与 WER |
| `notes/` | 分析顺序与现场 checklist |

完成后会生成：

- 目录：`chrome-oom-diag-<时间戳>/bundle-<时间戳>/`
- 压缩包：同目录下的 `.tar.gz`（Unix）或 `.zip`（Windows）

## 建议的分析顺序

1. `os-logs/`：是不是系统 OOM / WER 杀掉了进程  
2. `chrome/*/crashpad/`：浏览器自身崩溃报告  
3. `chrome/*/profiles/*/Preferences.oom-related.json`：`exit_type` / `exited_cleanly`  
4. `system/memory.txt`：整机是否已经顶满  
5. `chrome-processes/snapshot.txt`：renderer / GPU / 扩展谁在吃内存  

更细的说明见产物内 `notes/HOW_TO_ANALYZE.md`。

## 复现前可选：干净配置 + 本地日志

若要对比「是否扩展导致」，可用临时用户目录启动（仍不经网络收集）：

```bash
# Linux / macOS 示例
google-chrome --user-data-dir=/tmp/chrome-oom-clean \
  --enable-logging=stderr --v=1
```

Windows：

```powershell
& "$env:ProgramFiles\Google\Chrome\Application\chrome.exe" `
  --user-data-dir="$env:TEMP\chrome-oom-clean" `
  --enable-logging --v=1
```

复现后再跑收集脚本。

## 把材料交给研发时

1. 让用户填写 `notes/USER_CHECKLIST.md`  
2. 只发送本地生成的压缩包（由你们自己的工单 / 加密通道传输；**脚本本身不会传**）  
3. 发送前如使用了 `-IncludeProfile`，请人工审查 Preferences 内容  

## 文件

- `collect-chrome-oom.sh` — macOS / Linux
- `collect-chrome-oom.ps1` — Windows PowerShell 5.1+
- `windows/一键收集.bat` + `windows/使用说明.txt` — Windows 精简入口
- `dist/chrome-oom-collect-windows.zip` — 可直接发给用户的 Windows 包
