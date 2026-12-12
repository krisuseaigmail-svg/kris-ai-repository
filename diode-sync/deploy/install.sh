#!/usr/bin/env bash
# 裸 SUSE 15.6 离线安装。用法: sudo ./install.sh sender|receiver
# sender=推送端，receiver=接收端。默认按透明网闸：只配置接收端 IP/端口。
set -euo pipefail

ROLE="${1:-}"
if [[ "${ROLE}" != "sender" && "${ROLE}" != "receiver" ]]; then
  echo "用法: sudo $0 sender|receiver" >&2
  exit 2
fi

if [[ "$(id -u)" -ne 0 ]]; then
  echo "请使用 root 执行" >&2
  exit 2
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# 支持从压缩包根目录或 deploy/ 目录运行
if [[ -f "${SCRIPT_DIR}/site.env.example" ]]; then
  PKG_DIR="${SCRIPT_DIR}"
elif [[ -f "${SCRIPT_DIR}/../site.env.example" ]]; then
  PKG_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
else
  PKG_DIR="${SCRIPT_DIR}"
fi

SITE_ENV="${PKG_DIR}/site.env"
if [[ ! -f "${SITE_ENV}" ]]; then
  cp "${PKG_DIR}/site.env.example" "${SITE_ENV}"
  echo "已生成 ${SITE_ENV}，请填写后重新执行本脚本。"
  exit 1
fi

# shellcheck disable=SC1090
set -a
source "${SITE_ENV}"
set +a

IMAGE_NAME="${IMAGE_NAME:-diode-sync:1.0.0}"
FTP_USER="${FTP_USER:-diode}"
FTP_PASSWORD="${FTP_PASSWORD:-}"
# 默认：透明网闸，推送端连接 RECEIVER_HOST。
# 高级：FTP_HOST 非空时覆盖连接目标（非透明代理地址）。
RECEIVER_HOST="${RECEIVER_HOST:-}"
RECEIVER_PORT="${RECEIVER_PORT:-${FTP_PORT:-21}}"
FTP_HOST="${FTP_HOST:-}"
FTP_PORT="${FTP_PORT:-${RECEIVER_PORT}}"
SENDER_DATA_DIR="${SENDER_DATA_DIR:-/data/diode-source}"
RECEIVER_DATA_DIR="${RECEIVER_DATA_DIR:-/data/diode-mirror}"
# 高级：PUBLIC_IP 非空时覆盖 PASV 通告；默认等于 RECEIVER_HOST。
PUBLIC_IP="${PUBLIC_IP:-}"
LISTEN_PORT="${LISTEN_PORT:-21}"
PASSIVE_START="${PASSIVE_START:-50000}"
PASSIVE_END="${PASSIVE_END:-50100}"
SENDER_INTERVAL="${SENDER_INTERVAL:-30}"
SENDER_RESCAN_INTERVAL="${SENDER_RESCAN_INTERVAL:-86400}"
SENDER_USE_RENAME="${SENDER_USE_RENAME:-true}"
AUDIT_RETAIN_DAYS="${AUDIT_RETAIN_DAYS:-30}"
AUDIT_COMPRESS="${AUDIT_COMPRESS:-true}"
AUDIT_TIMEZONE="${AUDIT_TIMEZONE:-Asia/Shanghai}"

# 推送端实际连接地址
CONNECT_HOST="${FTP_HOST:-${RECEIVER_HOST}}"
CONNECT_PORT="${RECEIVER_PORT:-${FTP_PORT}}"
# 接收端 PASV 通告：优先 PUBLIC_IP，否则 RECEIVER_HOST，再否则与连接地址相同
ADVERTISE_IP="${PUBLIC_IP:-${RECEIVER_HOST:-${CONNECT_HOST}}}"

if [[ -z "${FTP_PASSWORD}" ]]; then
  echo "site.env 中 FTP_PASSWORD 不能为空" >&2
  exit 2
fi

if [[ "${ROLE}" == "sender" ]]; then
  if [[ -z "${CONNECT_HOST}" ]]; then
    echo "推送端需要设置 RECEIVER_HOST（透明默认）或高级项 FTP_HOST" >&2
    exit 2
  fi
  DATA_DIR="${SENDER_DATA_DIR}"
else
  if [[ -z "${ADVERTISE_IP}" ]]; then
    echo "接收端需要设置 RECEIVER_HOST（透明默认，用作 PASV 通告）或高级项 PUBLIC_IP" >&2
    exit 2
  fi
  DATA_DIR="${RECEIVER_DATA_DIR}"
fi

mkdir -p "${DATA_DIR}" /etc/diode-sync /var/lib/diode-sync /var/log/diode-sync

install_docker_engine() {
  if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
    echo "检测到可用 Docker，跳过引擎安装。"
    return 0
  fi
  if [[ -x /usr/local/bin/docker ]] && /usr/local/bin/docker info >/dev/null 2>&1; then
    echo "检测到可用 Docker，跳过引擎安装。"
    return 0
  fi

  echo "安装包内静态 Docker 引擎..."
  if ! modprobe overlay 2>/dev/null; then
    echo "无法加载 overlay 内核模块，Docker 存储驱动不可用。" >&2
    exit 1
  fi
  modprobe br_netfilter 2>/dev/null || true

  ENGINE_TGZ="$(ls "${PKG_DIR}/engine"/docker-*.tgz 2>/dev/null | head -n1 || true)"
  if [[ -z "${ENGINE_TGZ}" ]]; then
    echo "未找到 engine/docker-*.tgz" >&2
    exit 1
  fi

  TMPDIR="$(mktemp -d)"
  tar -xzf "${ENGINE_TGZ}" -C "${TMPDIR}"
  # 官方包解压后为 docker/* 二进制
  install -m 0755 "${TMPDIR}"/docker/* /usr/local/bin/
  rm -rf "${TMPDIR}"

  # 兼容 PATH：部分系统只在 /usr/bin 找 docker
  ln -sfn /usr/local/bin/docker /usr/bin/docker
  ln -sfn /usr/local/bin/dockerd /usr/bin/dockerd

  mkdir -p /etc/docker
  if [[ ! -f /etc/docker/daemon.json ]]; then
    cp "${PKG_DIR}/engine/daemon.json" /etc/docker/daemon.json
  fi
  cp "${PKG_DIR}/engine/docker.service" /etc/systemd/system/docker.service
  systemctl daemon-reload
  systemctl enable --now docker
  sleep 2
  if ! docker info >/dev/null 2>&1; then
    echo "Docker 引擎启动失败，请检查 journalctl -u docker" >&2
    exit 1
  fi
  echo "Docker 引擎安装完成。"
}

load_image() {
  local docker_bin
  docker_bin="$(resolve_docker)"
  IMAGE_TAR="$(ls "${PKG_DIR}/images"/diode-sync-*.tar 2>/dev/null | head -n1 || true)"
  if [[ -z "${IMAGE_TAR}" ]]; then
    echo "未找到 images/diode-sync-*.tar" >&2
    exit 1
  fi
  echo "导入镜像 ${IMAGE_TAR} ..."
  "${docker_bin}" load -i "${IMAGE_TAR}"
}

resolve_docker() {
  if command -v docker >/dev/null 2>&1; then
    command -v docker
    return 0
  fi
  if [[ -x /usr/local/bin/docker ]]; then
    echo /usr/local/bin/docker
    return 0
  fi
  if [[ -x /usr/bin/docker ]]; then
    echo /usr/bin/docker
    return 0
  fi
  echo "找不到 docker 命令" >&2
  exit 1
}

write_runtime_config() {
  umask 077
  printf '%s\n' "${FTP_PASSWORD}" > /etc/diode-sync/ftp_password
  chmod 600 /etc/diode-sync/ftp_password

  if [[ "${ROLE}" == "sender" ]]; then
    cat > /etc/diode-sync/sender.yaml <<EOF
source_dir: /data/src
interval: ${SENDER_INTERVAL}
concurrency: 1
mirror_delete: true
use_rename: ${SENDER_USE_RENAME}
rescan_interval: ${SENDER_RESCAN_INTERVAL}
exclude:
  - "*.tmp"
  - "*.swp"
  - ".DS_Store"
state_dir: /var/lib/diode-sync
audit_dir: /var/log/diode-sync
audit_retain_days: ${AUDIT_RETAIN_DAYS}
audit_compress: ${AUDIT_COMPRESS}
audit_timezone: ${AUDIT_TIMEZONE}
ftp:
  host: ${CONNECT_HOST}
  port: ${CONNECT_PORT}
  user: ${FTP_USER}
  password_file: /run/secrets/ftp_password
  connect_timeout: 30
EOF
    chmod 600 /etc/diode-sync/sender.yaml
  else
    cat > /etc/diode-sync/receiver.yaml <<EOF
dest_dir: /data/dst
listen_host: 0.0.0.0
listen_port: ${LISTEN_PORT}
public_ip: ${ADVERTISE_IP}
mirror_delete: true
state_dir: /var/lib/diode-sync
audit_dir: /var/log/diode-sync
audit_retain_days: ${AUDIT_RETAIN_DAYS}
audit_compress: ${AUDIT_COMPRESS}
audit_timezone: ${AUDIT_TIMEZONE}
passive_ports:
  start: ${PASSIVE_START}
  end: ${PASSIVE_END}
ftp:
  user: ${FTP_USER}
  password_file: /run/secrets/ftp_password
EOF
    chmod 600 /etc/diode-sync/receiver.yaml
  fi

  cat > /etc/diode-sync/site.env <<EOF
IMAGE_NAME=${IMAGE_NAME}
DATA_DIR=${DATA_DIR}
EOF
  chmod 600 /etc/diode-sync/site.env
}

write_wrappers() {
  local docker_bin
  docker_bin="$(resolve_docker)"
  mkdir -p /usr/local/lib/diode-sync

  cat > /usr/local/lib/diode-sync/run-sender.sh <<EOF
#!/usr/bin/env bash
set -euo pipefail
DOCKER_BIN="${docker_bin}"
IMAGE_NAME="${IMAGE_NAME}"
DATA_DIR="${SENDER_DATA_DIR}"
"\${DOCKER_BIN}" rm -f diode-sync-sender >/dev/null 2>&1 || true
exec "\${DOCKER_BIN}" run --name diode-sync-sender --rm \\
  --network host \\
  -v /etc/diode-sync/sender.yaml:/etc/diode-sync/sender.yaml:ro \\
  -v /etc/diode-sync/ftp_password:/run/secrets/ftp_password:ro \\
  -v "\${DATA_DIR}":/data/src:ro \\
  -v /var/lib/diode-sync:/var/lib/diode-sync \\
  -v /var/log/diode-sync:/var/log/diode-sync \\
  "\${IMAGE_NAME}" sender -c /etc/diode-sync/sender.yaml
EOF

  cat > /usr/local/lib/diode-sync/stop-sender.sh <<EOF
#!/usr/bin/env bash
"${docker_bin}" stop diode-sync-sender >/dev/null 2>&1 || true
EOF

  cat > /usr/local/lib/diode-sync/run-receiver.sh <<EOF
#!/usr/bin/env bash
set -euo pipefail
DOCKER_BIN="${docker_bin}"
IMAGE_NAME="${IMAGE_NAME}"
DATA_DIR="${RECEIVER_DATA_DIR}"
"\${DOCKER_BIN}" rm -f diode-sync-receiver >/dev/null 2>&1 || true
exec "\${DOCKER_BIN}" run --name diode-sync-receiver --rm \\
  --network host \\
  -v /etc/diode-sync/receiver.yaml:/etc/diode-sync/receiver.yaml:ro \\
  -v /etc/diode-sync/ftp_password:/run/secrets/ftp_password:ro \\
  -v "\${DATA_DIR}":/data/dst \\
  -v /var/lib/diode-sync:/var/lib/diode-sync \\
  -v /var/log/diode-sync:/var/log/diode-sync \\
  "\${IMAGE_NAME}" receiver -c /etc/diode-sync/receiver.yaml
EOF

  cat > /usr/local/lib/diode-sync/stop-receiver.sh <<EOF
#!/usr/bin/env bash
"${docker_bin}" stop diode-sync-receiver >/dev/null 2>&1 || true
EOF

  chmod 755 /usr/local/lib/diode-sync/*.sh
}

install_units() {
  cp "${PKG_DIR}/systemd/diode-sync-sender.service" /etc/systemd/system/
  cp "${PKG_DIR}/systemd/diode-sync-receiver.service" /etc/systemd/system/
  systemctl daemon-reload
}

open_firewall_receiver() {
  if [[ "${ROLE}" != "receiver" ]]; then
    return 0
  fi
  if systemctl is-active --quiet firewalld 2>/dev/null || command -v firewall-cmd >/dev/null 2>&1; then
    if firewall-cmd --state >/dev/null 2>&1; then
      firewall-cmd --permanent --add-port="${LISTEN_PORT}/tcp" || true
      firewall-cmd --permanent --add-port="${PASSIVE_START}-${PASSIVE_END}/tcp" || true
      firewall-cmd --reload || true
      echo "已通过 firewalld 放行 ${LISTEN_PORT}/tcp 与 ${PASSIVE_START}-${PASSIVE_END}/tcp"
      return 0
    fi
  fi
  echo "firewalld 未运行。请手工放行 TCP ${LISTEN_PORT} 与 ${PASSIVE_START}-${PASSIVE_END}。"
}

run_check() {
  local docker_bin
  docker_bin="$(resolve_docker)"
  echo "执行 check ..."
  if [[ "${ROLE}" == "sender" ]]; then
    "${docker_bin}" run --rm --network host \
      -v /etc/diode-sync/sender.yaml:/etc/diode-sync/sender.yaml:ro \
      -v /etc/diode-sync/ftp_password:/run/secrets/ftp_password:ro \
      -v "${DATA_DIR}:/data/src:ro" \
      -v /var/lib/diode-sync:/var/lib/diode-sync \
      -v /var/log/diode-sync:/var/log/diode-sync \
      "${IMAGE_NAME}" check -c /etc/diode-sync/sender.yaml --role sender
  else
    "${docker_bin}" run --rm --network host \
      -v /etc/diode-sync/receiver.yaml:/etc/diode-sync/receiver.yaml:ro \
      -v /etc/diode-sync/ftp_password:/run/secrets/ftp_password:ro \
      -v "${DATA_DIR}:/data/dst" \
      -v /var/lib/diode-sync:/var/lib/diode-sync \
      -v /var/log/diode-sync:/var/log/diode-sync \
      "${IMAGE_NAME}" check -c /etc/diode-sync/receiver.yaml --role receiver
  fi
}

start_service() {
  local unit="diode-sync-${ROLE}.service"
  systemctl enable --now "${unit}"
  systemctl --no-pager --full status "${unit}" || true
  echo "安装完成。审计目录: /var/log/diode-sync"
}

install_docker_engine
load_image
write_runtime_config
write_wrappers
install_units
open_firewall_receiver
run_check
start_service
