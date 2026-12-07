#!/usr/bin/env bash
# 在可访问 Docker Hub / PyPI 的构建机上执行，产出离线安装包。
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VERSION="${VERSION:-1.0.0}"
IMAGE_NAME="${IMAGE_NAME:-diode-sync:${VERSION}}"
DOCKER_STATIC_VERSION="${DOCKER_STATIC_VERSION:-27.3.1}"
ARCH="x86_64"
OUT_NAME="diode-sync-${VERSION}-sles15.6-${ARCH}"
DIST="${ROOT}/dist"
STAGE="${DIST}/${OUT_NAME}"
DOCKER_URL="https://download.docker.com/linux/static/stable/x86_64/docker-${DOCKER_STATIC_VERSION}.tgz"

if ! command -v docker >/dev/null 2>&1; then
  echo "构建机需要可用的 docker 命令" >&2
  exit 1
fi

rm -rf "${STAGE}"
mkdir -p "${STAGE}/engine" "${STAGE}/images" "${STAGE}/systemd"

echo "==> 构建业务镜像 ${IMAGE_NAME} (linux/amd64)"
docker build --platform linux/amd64 -t "${IMAGE_NAME}" "${ROOT}"
docker save -o "${STAGE}/images/diode-sync-${VERSION}.tar" "${IMAGE_NAME}"

echo "==> 下载 Docker 静态引擎 ${DOCKER_STATIC_VERSION}"
curl -fL "${DOCKER_URL}" -o "${STAGE}/engine/docker-${DOCKER_STATIC_VERSION}.tgz"

cp "${ROOT}/deploy/daemon.json" "${STAGE}/engine/daemon.json"
cp "${ROOT}/deploy/docker.service" "${STAGE}/engine/docker.service"
cp "${ROOT}/deploy/diode-sync-sender.service" "${STAGE}/systemd/"
cp "${ROOT}/deploy/diode-sync-receiver.service" "${STAGE}/systemd/"
cp "${ROOT}/deploy/site.env.example" "${STAGE}/site.env.example"
cp "${ROOT}/deploy/install.sh" "${STAGE}/install.sh"
cp "${ROOT}/README.md" "${STAGE}/README.md"
cp "${ROOT}/INSTALL.md" "${STAGE}/INSTALL.md"
printf '%s\n' "${VERSION}" > "${STAGE}/VERSION"
chmod +x "${STAGE}/install.sh"

ARCHIVE="${DIST}/${OUT_NAME}.tar.gz"
tar -C "${DIST}" -czf "${ARCHIVE}" "${OUT_NAME}"
(
  cd "${DIST}"
  sha256sum "${OUT_NAME}.tar.gz" > "${OUT_NAME}.tar.gz.sha256"
)
echo "==> 离线包已生成: ${ARCHIVE}"
ls -lh "${ARCHIVE}" "${ARCHIVE}.sha256"
echo
echo "部署步骤:"
echo "  1. 将压缩包拷到裸 SUSE 15.6"
echo "  2. tar -xzf ${OUT_NAME}.tar.gz && cd ${OUT_NAME}"
echo "  3. 阅读 INSTALL.md；cp site.env.example site.env && 编辑 site.env"
echo "  4. sudo ./install.sh receiver   # 先接收端"
echo "  5. sudo ./install.sh sender     # 再推送端"
