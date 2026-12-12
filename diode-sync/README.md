# diode-sync

单向网闸场景下的 FTP 目录镜像同步。**推送端**把指定目录经 FTP 推到**接收端**，两端写入便于管理员审视的 UTF-8 CSV 审计明细。默认按**严格镜像**处理（含设备老化删除的文件）。

参考 [lftp](https://github.com/lavv17/lftp) 的 `mirror -R` 语义；FTP 服务端使用 [pyftpdlib](https://github.com/giampaolo/pyftpdlib)。Python 与依赖运行在 Docker 镜像内，离线安装包自带静态 Docker 引擎，可在裸 SUSE 15.6 上部署。

**现场安装与联调请优先看 [INSTALL.md](INSTALL.md)**（先接收端、后推送端、验收与排障）。

典型业务：设备约每 5 分钟向推送端推一批数据（总量约几 GB，多为小文件，含新增/覆盖/少量大文件），并会对自推文件做老化；本组件只负责推送端 → 接收端的严格镜像。

## 架构前提（默认：透明网闸）

- 网闸对业务透明：推送端**只配置接收端 IP/端口**，不感知网闸。
- 推送端作为 FTP 客户端主动连接接收端；客户端固定 PASV（被动模式）。
- 主动模式（PORT）需要接收端回连推送端，与单向隔离方向相反，不使用。

### 高级：非透明网闸 / FTP 代理

仅当现场网闸要求推送端连接**代理地址**、或 PASV 通告 IP 与接收端业务 IP 不同时，才在 `site.env` 中填写高级项（`FTP_HOST` / `PUBLIC_IP`）。默认不要配置。

## 审计文件

宿主机目录 `/var/log/diode-sync/`：

| 文件 | 说明 |
| --- | --- |
| `audit-sender-YYYY-MM-DD.csv` | 推送端明细 |
| `audit-receiver-YYYY-MM-DD.csv` | 接收端明细 |
| `summary-sender-YYYY-MM-DD.txt` | 推送端每日摘要 |
| `summary-receiver-YYYY-MM-DD.txt` | 接收端每日摘要 |

CSV 为 UTF-8 带 BOM，表头：

`时间,批次,角色,动作,相对路径,大小字节,修改时间,SHA256,结果,耗时毫秒,说明`

未变化文件不逐条写入明细，只计入摘要中的「跳过未变化」。

### 压缩与老化

按 `audit_timezone`（默认 `Asia/Shanghai`）本地日界切分文件名。维护时机：每轮摘要后、推送端约每小时、接收端约每小时。

- `audit_compress=true`（默认）：将**非当日**的 `audit-*.csv` / `summary-*.txt` 压成 `.gz`
- `audit_retain_days=30`（默认）：文件名日期年龄 **≥ N 天** 则删除（含 `.gz`）；`0` 表示只压缩不删除

对应 `site.env`：`AUDIT_COMPRESS`、`AUDIT_RETAIN_DAYS`、`AUDIT_TIMEZONE`。

## 本地开发

```bash
cd diode-sync
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
pip install -e .
pytest
```

## 打离线包（构建机需联网）

构建机需要：可访问 Docker Hub / PyPI 的网络、`docker` 命令、能构建 `linux/amd64` 镜像（Linux amd64 或开启了 buildx 的环境）。

```bash
chmod +x pack.sh
./pack.sh
# 产物: dist/diode-sync-1.0.1-sles15.6-x86_64.tar.gz
```

包内含：

- Docker 官方 Linux x86_64 静态引擎
- `docker save` 导出的 `diode-sync:1.0.1` 镜像（内含 Python 3.12、pyftpdlib、watchdog、PyYAML）
- `install.sh` 与 systemd 单元

目标机不执行 `docker pull` / `pip install` / `zypper refresh`。

## 裸 SUSE 15.6 部署

两端使用同一个压缩包。**务必先装接收端，再装推送端**。完整步骤、验收清单与排障见 [INSTALL.md](INSTALL.md)。

```bash
tar -xzf diode-sync-1.0.1-sles15.6-x86_64.tar.gz
cd diode-sync-1.0.1-sles15.6-x86_64
cp site.env.example site.env
# 编辑 site.env：FTP_PASSWORD、RECEIVER_HOST、源/目标目录
sudo ./install.sh receiver   # 接收端
sudo ./install.sh sender     # 推送端
```

安装脚本会：缺 Docker 则装包内静态引擎 → `docker load` → 写 `/etc/diode-sync/` → 接收端尝试 firewalld 放行端口 → `check` → `systemctl enable --now`。

## 配置说明

`site.env` 默认项：

- `RECEIVER_HOST` / `RECEIVER_PORT`：接收端地址；推送端直连此地址，PASV 通告默认也用此 IP
- `FTP_USER` / `FTP_PASSWORD`：两端相同账号
- `SENDER_DATA_DIR`：推送端宿主机源目录（容器内只读挂载为 `/data/src`）
- `RECEIVER_DATA_DIR`：接收端宿主机目标目录（挂载为 `/data/dst`）
- `PASSIVE_START` / `PASSIVE_END`：被动端口段，默认 `50000-50100`
- `AUDIT_RETAIN_DAYS`：审计保留天数，默认 `30`（年龄 ≥ N 天删除）；`0` 表示不删除
- `AUDIT_COMPRESS`：是否压缩非当日审计，默认 `true`
- `AUDIT_TIMEZONE`：审计日界时区，默认 `Asia/Shanghai`

高级项（默认不配置）：

- `FTP_HOST`：非透明场景下推送端实际连接的代理地址（覆盖 `RECEIVER_HOST`）
- `PUBLIC_IP`：PASV 通告地址与 `RECEIVER_HOST` 不同时填写（覆盖默认通告 IP）

兼容：仍可只写旧变量 `FTP_HOST` + `FTP_PORT`（无 `RECEIVER_HOST` 时推送端用其连接；接收端若未设 `PUBLIC_IP` 则要求能从 `RECEIVER_HOST` 或 `FTP_HOST` 推导通告 IP）。

## 镜像语义

- 按大小 + mtime 判断变化，增量上传
- 每轮上传完整清单 `.diode-sync/manifest.csv`
- 接收端按清单校验 SHA256，并删除清单外多余文件（严格镜像，跟随推送端老化）
- 上传失败的文件仍保留在清单中的旧哈希，避免接收端误删正确旧副本
- 默认每 24 小时全量复核重传
