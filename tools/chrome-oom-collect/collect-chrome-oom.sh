#!/usr/bin/env bash
# collect-chrome-oom.sh
# 在 Chrome「内存不足 / 页面崩溃」后，仅在本机收集诊断材料，不做任何网络下载/上传。
#
# 用法:
#   chmod +x collect-chrome-oom.sh
#   ./collect-chrome-oom.sh
#   ./collect-chrome-oom.sh --out ~/Desktop/chrome-oom
#   ./collect-chrome-oom.sh --hours 24 --product-url "https://your-app.example"
#
# 约束:
#   - 禁止 curl/wget/ssh/scp/ftp 等网络工具
#   - 输出仅写入本机目录（默认: ./chrome-oom-diag-<timestamp>）

set -euo pipefail

# ---------- 强制离线：屏蔽常见网络命令 ----------
block_network_bin() {
  for cmd in curl wget scp sftp rsync ftp nc ncat openssl aria2c httpie; do
    eval "${cmd}() { echo \"[blocked] ${cmd} 已禁用：本脚本禁止网络传输\" >&2; return 127; }"
  done
}
block_network_bin

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
OUT_ROOT=""
LOOKBACK_HOURS=48
PRODUCT_URL=""
INCLUDE_USER_DATA_SNIPPETS=0
MAX_CRASH_FILES=40
MAX_LOG_BYTES=$((32 * 1024 * 1024)) # 单文件复制上限 32MB

usage() {
  cat <<'EOF'
仅本地收集 Chrome 内存不足 / 崩溃相关材料（禁止网络）。

选项:
  --out DIR            输出根目录（默认当前目录下 chrome-oom-diag-<时间戳>）
  --hours N            仅收集最近 N 小时内的崩溃/日志（默认 48）
  --product-url URL    记录你的产品 URL（仅写入本地说明，不访问网络）
  --include-profile    额外复制少量本地偏好/扩展清单（不含 Cookie/密码）
  -h, --help           显示帮助
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --out) OUT_ROOT="${2:-}"; shift 2 ;;
    --hours) LOOKBACK_HOURS="${2:-}"; shift 2 ;;
    --product-url) PRODUCT_URL="${2:-}"; shift 2 ;;
    --include-profile) INCLUDE_USER_DATA_SNIPPETS=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "未知参数: $1" >&2; usage; exit 2 ;;
  esac
done

if [[ -z "$OUT_ROOT" ]]; then
  OUT_ROOT="$(pwd)/chrome-oom-diag-${TIMESTAMP}"
fi
OUT_DIR="${OUT_ROOT%/}/bundle-${TIMESTAMP}"
mkdir -p "$OUT_DIR"/{meta,system,chrome,os-logs,chrome-processes,notes}

log() { printf '[%s] %s\n' "$(date '+%F %T')" "$*" | tee -a "$OUT_DIR/meta/collector.log"; }
warn() { log "WARN: $*"; }
copy_safe() {
  local src="$1" dest="$2"
  if [[ ! -e "$src" ]]; then
    return 1
  fi
  mkdir -p "$(dirname "$dest")"
  if [[ -f "$src" ]]; then
    local size
    size=$(wc -c <"$src" 2>/dev/null || echo 0)
    if (( size > MAX_LOG_BYTES )); then
      # 大文件只取尾部，避免拖垮磁盘
      tail -c "$MAX_LOG_BYTES" "$src" >"$dest.tail"
      echo "truncated_from_bytes=$((size - MAX_LOG_BYTES))" >"$dest.meta.txt"
      echo "original_size=$size" >>"$dest.meta.txt"
      return 0
    fi
  fi
  cp -a "$src" "$dest" 2>/dev/null || cp -R "$src" "$dest" 2>/dev/null || return 1
}

# ---------- 元信息 ----------
{
  echo "collector=collect-chrome-oom.sh"
  echo "version=1.0.0"
  echo "collected_at_local=$(date '+%F %T %z')"
  echo "collected_at_utc=$(date -u '+%F %T Z')"
  echo "hostname=$(hostname 2>/dev/null || true)"
  echo "user=${USER:-}"
  echo "lookback_hours=${LOOKBACK_HOURS}"
  echo "product_url=${PRODUCT_URL}"
  echo "network_policy=local-only-no-upload-no-download"
  echo "pwd=$(pwd)"
  echo "uname=$(uname -a 2>/dev/null || true)"
} >"$OUT_DIR/meta/session.env"

uname_s="$(uname -s 2>/dev/null || echo unknown)"
log "开始收集（OS=$uname_s），输出目录: $OUT_DIR"

# ---------- 系统内存快照 ----------
collect_system_memory() {
  log "收集系统内存快照"
  {
    echo "=== date ==="
    date
    echo
    echo "=== uname -a ==="
    uname -a 2>/dev/null || true
    echo
    if command -v free >/dev/null 2>&1; then
      echo "=== free -h ==="
      free -h
      echo
      echo "=== free -m ==="
      free -m
    fi
    if [[ -r /proc/meminfo ]]; then
      echo "=== /proc/meminfo ==="
      cat /proc/meminfo
      echo
    fi
    if command -v vm_stat >/dev/null 2>&1; then
      echo "=== vm_stat ==="
      vm_stat
      echo
    fi
    if command -v memory_pressure >/dev/null 2>&1; then
      echo "=== memory_pressure ==="
      memory_pressure 2>/dev/null || true
      echo
    fi
    if command -v sysctl >/dev/null 2>&1; then
      echo "=== sysctl memory hints ==="
      sysctl -a 2>/dev/null | grep -Ei 'mem|swap|vm\.' | head -n 200 || true
      echo
    fi
    if command -v swapon >/dev/null 2>&1; then
      echo "=== swapon --show ==="
      swapon --show 2>/dev/null || true
      echo
    fi
    if command -v uptime >/dev/null 2>&1; then
      echo "=== uptime ==="
      uptime
    fi
  } >"$OUT_DIR/system/memory.txt" 2>&1

  if command -v top >/dev/null 2>&1; then
    # 非交互快照（按平台二选一，避免生成空文件）
    if [[ "$uname_s" == "Darwin" ]]; then
      top -l 1 -o mem 2>/dev/null | head -n 80 >"$OUT_DIR/system/top.txt" || true
    else
      top -b -n 1 -o %MEM 2>/dev/null | head -n 80 >"$OUT_DIR/system/top.txt" || \
      top -b -n 1 2>/dev/null | head -n 80 >"$OUT_DIR/system/top.txt" || true
    fi
  fi
  if command -v ps >/dev/null 2>&1; then
    ps auxww 2>/dev/null | head -n 1 >"$OUT_DIR/system/ps-top-mem.txt" || true
    ps auxww 2>/dev/null | sort -nrk 4 | head -n 40 >>"$OUT_DIR/system/ps-top-mem.txt" || true
  fi
}

# ---------- Chrome / Chromium 路径探测 ----------
detect_chrome_roots() {
  local roots=()
  case "$uname_s" in
    Darwin)
      roots+=(
        "$HOME/Library/Application Support/Google/Chrome"
        "$HOME/Library/Application Support/Google/Chrome Beta"
        "$HOME/Library/Application Support/Google/Chrome Canary"
        "$HOME/Library/Application Support/Chromium"
        "$HOME/Library/Application Support/Microsoft Edge"
      )
      ;;
    Linux)
      roots+=(
        "$HOME/.config/google-chrome"
        "$HOME/.config/google-chrome-beta"
        "$HOME/.config/google-chrome-unstable"
        "$HOME/.config/chromium"
        "$HOME/.config/microsoft-edge"
        "$HOME/snap/chromium/common/chromium"
      )
      ;;
    *)
      warn "未识别的 OS，尝试通用路径"
      roots+=("$HOME/.config/google-chrome" "$HOME/Library/Application Support/Google/Chrome")
      ;;
  esac
  printf '%s\n' "${roots[@]}"
}

# 按修改时间过滤：最近 LOOKBACK_HOURS 小时
is_recent() {
  local path="$1"
  local hours="$LOOKBACK_HOURS"
  if [[ ! -e "$path" ]]; then
    return 1
  fi
  # 优先用 find -newermt
  local since
  if date -u -d "-${hours} hours" '+%Y-%m-%d %H:%M:%S' >/dev/null 2>&1; then
    since="$(date -u -d "-${hours} hours" '+%Y-%m-%d %H:%M:%S')"
  elif date -u -v-"${hours}"H '+%Y-%m-%d %H:%M:%S' >/dev/null 2>&1; then
    since="$(date -u -v-"${hours}"H '+%Y-%m-%d %H:%M:%S')"
  else
    return 0 # 无法计算则全收
  fi
  find "$path" -maxdepth 0 -newermt "$since" 2>/dev/null | grep -q .
}

copy_recent_files() {
  local src_dir="$1"
  local dest_dir="$2"
  local pattern="${3:-*}"
  local count=0
  local since=""
  [[ -d "$src_dir" ]] || return 0
  mkdir -p "$dest_dir"

  if date -u -d "-${LOOKBACK_HOURS} hours" '+%Y-%m-%d %H:%M:%S' >/dev/null 2>&1; then
    since="$(date -u -d "-${LOOKBACK_HOURS} hours" '+%Y-%m-%d %H:%M:%S')"
  elif date -u -v-"${LOOKBACK_HOURS}"H '+%Y-%m-%d %H:%M:%S' >/dev/null 2>&1; then
    since="$(date -u -v-"${LOOKBACK_HOURS}"H '+%Y-%m-%d %H:%M:%S')"
  fi

  local -a files=()
  local f
  # GNU find（Linux）优先按 mtime 排序；BSD find（macOS）走兼容分支
  if find "$src_dir" -type f -name "$pattern" -printf '%T@ %p\n' >/dev/null 2>&1; then
    while IFS= read -r line; do
      f="${line#* }"
      [[ -n "$f" ]] || continue
      if [[ -n "$since" ]] && ! find "$f" -maxdepth 0 -newermt "$since" 2>/dev/null | grep -q .; then
        continue
      fi
      files+=("$f")
    done < <(find "$src_dir" -type f -name "$pattern" -printf '%T@ %p\n' 2>/dev/null | sort -nr)
  else
    while IFS= read -r f; do
      [[ -n "$f" ]] || continue
      if [[ -n "$since" ]] && ! find "$f" -maxdepth 0 -newermt "$since" 2>/dev/null | grep -q .; then
        continue
      fi
      files+=("$f")
    done < <(find "$src_dir" -type f -name "$pattern" -print 2>/dev/null)
  fi

  for f in "${files[@]}"; do
    (( count++ )) || true
    if (( count > MAX_CRASH_FILES )); then
      echo "truncated_remaining_files=1" >>"$dest_dir/_truncated.txt"
      break
    fi
    local base
    base="$(basename "$f")"
    copy_safe "$f" "$dest_dir/$base" || true
    {
      echo "path=$f"
      echo "size=$(wc -c <"$f" 2>/dev/null || echo 0)"
      ls -la "$f" 2>/dev/null || true
    } >"$dest_dir/${base}.stat.txt"
  done
  echo "copied_files=$count" >"$dest_dir/_summary.txt"
}

collect_chrome_artifacts() {
  log "探测并收集 Chrome Crashpad / 崩溃报告 / 本地日志"
  local idx=0
  while IFS= read -r root; do
    [[ -d "$root" ]] || continue
    idx=$((idx + 1))
    local tag
    tag="$(basename "$root" | tr ' ' '_')"
    local dest="$OUT_DIR/chrome/${idx}-${tag}"
    mkdir -p "$dest"
    echo "chrome_user_data_root=$root" >"$dest/root.txt"
    ls -la "$root" >"$dest/root-listing.txt" 2>&1 || true

    # Crashpad / Crash Reports
    for sub in "Crashpad/reports" "Crashpad/pending" "Crash Reports" "Crash Reports/completed" "Crash Reports/new" "crashes"; do
      if [[ -d "$root/$sub" ]]; then
        copy_recent_files "$root/$sub" "$dest/crashpad/$(echo "$sub" | tr '/ ' '__')" "*"
      fi
    done

    # Local State / Last Version（体积小，有助于确认版本）
    for f in "Local State" "Last Version" "chrome_debug.log" "chrome_debug.log.old"; do
      if [[ -f "$root/$f" ]]; then
        copy_safe "$root/$f" "$dest/files/$f" || true
      fi
    done

    # Default / Profile* 下的崩溃与性能痕迹（避免 Cookie）
    for profile in Default Profile\ 1 Profile\ 2 Profile\ 3 System\ Profile; do
      local pdir="$root/$profile"
      [[ -d "$pdir" ]] || continue
      mkdir -p "$dest/profiles/$profile"
      for f in "Preferences" "Secure Preferences" "TransportSecurity" "Network Persistent State"; do
        [[ -f "$pdir/$f" ]] || continue
        if (( INCLUDE_USER_DATA_SNIPPETS )); then
          copy_safe "$pdir/$f" "$dest/profiles/$profile/$f" || true
        else
          # 默认只抽取与崩溃/内存相关的键
          if command -v python3 >/dev/null 2>&1; then
            python3 - "$pdir/$f" "$dest/profiles/$profile/${f}.oom-related.json" <<'PY' || true
import json,sys
src,dst=sys.argv[1],sys.argv[2]
try:
    with open(src,'r',encoding='utf-8') as fh:
        data=json.load(fh)
except Exception as e:
    open(dst,'w',encoding='utf-8').write(json.dumps({"error":str(e)},ensure_ascii=False,indent=2))
    raise SystemExit(0)
keys=("profile","browser","session","exit_type","exited_cleanly","was_restarted_after_crash",
      "default_search_provider_data","extensions","signin","password_manager","autocomplete")
interesting={}
# 浅层扫描常见崩溃/会话字段
stack=[("",data)]
wanted_sub=("exit_type","exited_cleanly","was_restarted_after_crash","exit_type_last",
            "session","crashed","oom","memory","tab_restore","startup")
while stack:
    path,node=stack.pop()
    if isinstance(node,dict):
        for k,v in node.items():
            p=f"{path}.{k}" if path else k
            kl=str(k).lower()
            if any(w in kl for w in wanted_sub) or k in ("exit_type","exited_cleanly"):
                interesting[p]=v
            if isinstance(v,(dict,list)) and path.count('.')<4:
                stack.append((p,v))
    elif isinstance(node,list) and path.count('.')<3:
        for i,v in enumerate(node[:20]):
            if isinstance(v,(dict,list)):
                stack.append((f"{path}[{i}]",v))
open(dst,'w',encoding='utf-8').write(json.dumps(interesting,ensure_ascii=False,indent=2)[:500000])
PY
          else
            grep -Ein 'exit_type|exited_cleanly|crash|oom|memory|session' "$pdir/$f" \
              | head -n 200 >"$dest/profiles/$profile/${f}.grep.txt" || true
          fi
        fi
      done
      # Extensions 清单（仅 Manifest，不含代码大文件）
      if [[ -d "$pdir/Extensions" ]] && (( INCLUDE_USER_DATA_SNIPPETS )); then
        find "$pdir/Extensions" -maxdepth 3 -name manifest.json -print \
          >"$dest/profiles/$profile/extensions-manifests.list" 2>/dev/null || true
      fi
    done

    # 版本探测
    {
      echo "root=$root"
      if [[ -f "$root/Last Version" ]]; then
        echo -n "last_version="
        cat "$root/Last Version"
        echo
      fi
      command -v google-chrome >/dev/null 2>&1 && google-chrome --version || true
      command -v google-chrome-stable >/dev/null 2>&1 && google-chrome-stable --version || true
      command -v chromium >/dev/null 2>&1 && chromium --version || true
      command -v chromium-browser >/dev/null 2>&1 && chromium-browser --version || true
      if [[ "$uname_s" == "Darwin" ]]; then
        defaults read "/Applications/Google Chrome.app/Contents/Info" CFBundleShortVersionString 2>/dev/null || true
      fi
    } >"$dest/version.txt" 2>&1
  done < <(detect_chrome_roots)

  if (( idx == 0 )); then
    warn "未找到 Chrome/Chromium 用户数据目录"
  fi
}

collect_running_chrome() {
  log "采集当前仍在运行的 Chrome 进程内存占用"
  {
    echo "=== chrome-like processes ==="
    ps auxww 2>/dev/null | grep -Ei '[c]hrome|[c]hromium|[m]sedge' || true
    echo
    if [[ -d /proc ]]; then
      echo "=== /proc/<pid>/status VmRSS for chrome ==="
      for pid in $(pgrep -f 'chrome|chromium|msedge' 2>/dev/null || true); do
        if [[ -r "/proc/$pid/status" ]]; then
          echo "--- pid=$pid ---"
          grep -E '^(Name|Pid|PPid|VmRSS|VmSize|VmPeak|Threads|voluntary|nonvoluntary)' "/proc/$pid/status" || true
          tr '\0' ' ' <"/proc/$pid/cmdline" 2>/dev/null; echo
        fi
      done
    fi
  } >"$OUT_DIR/chrome-processes/snapshot.txt" 2>&1
}

collect_os_oom_logs() {
  log "收集操作系统 OOM / 崩溃相关本地日志"
  case "$uname_s" in
    Linux)
      if command -v journalctl >/dev/null 2>&1; then
        journalctl --since "${LOOKBACK_HOURS} hours ago" -n 5000 \
          2>/dev/null | grep -Ei 'oom|out of memory|killed process|chrome|chromium|memory cgroup' \
          | head -n 2000 >"$OUT_DIR/os-logs/journal-oom-related.txt" || true
        journalctl --since "${LOOKBACK_HOURS} hours ago" -u user.slice -n 1000 \
          >"$OUT_DIR/os-logs/journal-user-slice.txt" 2>/dev/null || true
      fi
      if command -v dmesg >/dev/null 2>&1; then
        dmesg -T 2>/dev/null | grep -Ei 'oom|killed process|out of memory|chrome' \
          | tail -n 500 >"$OUT_DIR/os-logs/dmesg-oom-related.txt" || \
        dmesg 2>/dev/null | grep -Ei 'oom|killed process|out of memory|chrome' \
          | tail -n 500 >"$OUT_DIR/os-logs/dmesg-oom-related.txt" || true
      fi
      [[ -r /var/log/kern.log ]] && tail -n 2000 /var/log/kern.log \
        | grep -Ei 'oom|killed process|out of memory' \
        >"$OUT_DIR/os-logs/kern-oom-related.txt" || true
      [[ -r /var/log/syslog ]] && tail -n 2000 /var/log/syslog \
        | grep -Ei 'oom|killed process|chrome|chromium' \
        >"$OUT_DIR/os-logs/syslog-oom-related.txt" || true
      ;;
    Darwin)
      if command -v log >/dev/null 2>&1; then
        # Unified Logging：仅本地查询
        log show --last "${LOOKBACK_HOURS}h" --style compact \
          --predicate 'eventMessage CONTAINS[c] "memory" OR eventMessage CONTAINS[c] "jetsam" OR eventMessage CONTAINS[c] "Chrome" OR process == "Google Chrome"' \
          2>/dev/null | tail -n 3000 >"$OUT_DIR/os-logs/macos-log-chrome-memory.txt" || true
      fi
      if [[ -d "$HOME/Library/Logs/DiagnosticReports" ]]; then
        copy_recent_files "$HOME/Library/Logs/DiagnosticReports" \
          "$OUT_DIR/os-logs/DiagnosticReports" "*Chrome*"
        copy_recent_files "$HOME/Library/Logs/DiagnosticReports" \
          "$OUT_DIR/os-logs/DiagnosticReports" "*chromium*"
      fi
      ;;
  esac
}

write_analysis_notes() {
  cat >"$OUT_DIR/notes/HOW_TO_ANALYZE.md" <<EOF
# Chrome 内存不足崩溃 — 本地分析指引

收集时间: $(date '+%F %T %z')
产品 URL（仅记录）: ${PRODUCT_URL:-（未填写）}
回溯窗口: 最近 ${LOOKBACK_HOURS} 小时

## 本包内容
- \`meta/\` 采集会话信息
- \`system/\` 采集当时的内存/进程快照
- \`chrome/\` Crashpad 报告、版本、Preferences 中的崩溃相关字段
- \`chrome-processes/\` 若 Chrome 仍在运行时的进程 RSS
- \`os-logs/\` 系统 OOM / Jetsam / DiagnosticReports

## 优先查看顺序
1. \`os-logs/*oom*\` 或 macOS DiagnosticReports：确认是否为系统杀掉 Chrome（真正 OOM）
2. \`chrome/*/crashpad/\`：浏览器进程崩溃 dump / 报告
3. \`chrome/*/profiles/*/Preferences.oom-related.json\`：\`exit_type\` / \`exited_cleanly\`
4. \`system/memory.txt\` + \`system/ps-top-mem.txt\`：整机是否已接近极限
5. \`chrome-processes/snapshot.txt\`：哪个 renderer / GPU / 扩展进程吃内存

## 常见根因对照
| 现象 | 更可能原因 |
| --- | --- |
| dmesg/journal 有 \`Killed process ... chrome\` | 系统 OOM Killer / cgroup 限制 |
| Crashpad 有 renderer 崩溃，系统内存仍充裕 | 单页 JS 泄漏、大对象、Wasm、Canvas |
| GPU 进程异常 | WebGL/视频硬解驱动问题 |
| 扩展进程 RSS 很高 | 扩展泄漏（可对比禁用扩展复现） |
| 仅某个站点复现 | 页面本身泄漏或无限增长 DOM/监听器 |

## 复现时建议（仍保持离线收集）
1. 关闭其它重型应用，留出对照空间
2. 用全新用户配置启动（不读本机已有扩展）:
   - Linux/macOS: \`google-chrome --user-data-dir=/tmp/chrome-oom-clean --enable-logging=stderr --v=1\`
3. 打开产品页面复现后，再次运行本脚本
4. 可选: Chrome 地址栏 \`chrome://blob-internals\` / \`chrome://memory-internals\` 手动截图放进 \`notes/\`

## 隐私
本脚本默认不复制 Cookie、密码库、完整浏览历史。
使用 \`--include-profile\` 才会复制更多 Preferences；分享给他人前请自行审查。

## 网络策略
本脚本禁用 curl/wget/scp 等常见上传下载命令；产物只留在:
\`$OUT_DIR\`
EOF

  cat >"$OUT_DIR/notes/USER_CHECKLIST.md" <<'EOF'
# 崩溃当场请勾选

- [ ] 崩溃时间（本地时区）: __________
- [ ] 崩溃时打开的标签数量约: __________
- [ ] 是否仅你的产品页面: 是 / 否
- [ ] 是否有视频 / WebGL / 大文件上传 / 长列表虚拟滚动
- [ ] 是否安装广告拦截或公司安全扩展
- [ ] 崩溃提示原文（可粘贴）:
- [ ] 是否可稳定复现: 是 / 否 / 偶发
EOF
}

pack_archive() {
  log "打包本地归档（仍不上传）"
  local archive="${OUT_ROOT%/}/chrome-oom-diag-${TIMESTAMP}.tar.gz"
  # 在 OUT_ROOT 同级打包 bundle
  if tar -C "$(dirname "$OUT_DIR")" -czf "$archive" "$(basename "$OUT_DIR")" 2>/dev/null; then
    log "已生成: $archive"
    echo "$archive" >"$OUT_DIR/meta/archive-path.txt"
  else
    warn "tar 打包失败，请直接使用目录: $OUT_DIR"
  fi
  # 校验：确保没有网络痕迹命令被调用（仅提示）
  {
    echo "blocked_network_helpers=curl,wget,scp,sftp,rsync,ftp,nc,ncat,openssl,aria2c,httpie"
    echo "archive_local_only=1"
  } >"$OUT_DIR/meta/network-policy.txt"
}

main() {
  collect_system_memory
  collect_chrome_artifacts
  collect_running_chrome
  collect_os_oom_logs
  write_analysis_notes
  pack_archive
  log "完成。请查看: $OUT_DIR"
  log "分析说明: $OUT_DIR/notes/HOW_TO_ANALYZE.md"
  echo
  echo "==== 收集完成（仅本地）===="
  echo "目录: $OUT_DIR"
  if [[ -f "$OUT_DIR/meta/archive-path.txt" ]]; then
    echo "压缩包: $(cat "$OUT_DIR/meta/archive-path.txt")"
  fi
}

main
