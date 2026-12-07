# diode-sync

网闸单向 FTP 目录镜像同步。左侧（发送端）把指定目录经 FTP/21 推到右侧（接收端），两侧写入便于管理员审视的 UTF-8 CSV 审计明细。

参考 [lftp](https://github.com/lavv17/lftp) 的 `mirror -R` 语义；FTP 服务端使用 [pyftpdlib](https://github.com/giampaolo/pyftpdlib)。Python 与依赖运行在 Docker 镜像内，离线安装包自带静态 Docker 引擎，可在裸 SUSE 15.6 上部署。

## 架构前提

- 网闸只允许数据从左到右，左侧作为 FTP 客户端主动推送。
- 控制连接走网闸 21 端口代理；被动数据端口在右侧服务器与网闸右网卡之间。
- 客户端固定 PASV。主动模式（PORT）需要右侧回连，与网闸方向相反，不使用。
- 若网闸只透明转发 21、没有 FTP ALG、也不代理数据连接，标准 FTP 无法传文件。

## 审计文件

宿主机目录 `/var/log/diode-sync/`：

| 文件 | 说明 |
| --- | --- |
| `audit-sender-YYYY-MM-DD.csv` | 发送端明细 |
| `audit-receiver-YYYY-MM-DD.csv` | 接收端明细 |
| `summary-sender-YYYY-MM-DD.txt` | 发送端每日摘要 |
| `summary-receiver-YYYY-MM-DD.txt` | 接收端每日摘要 |

CSV 为 UTF-8 带 BOM，表头：

`时间,批次,角色,动作,相对路径,大小字节,修改时间,SHA256,结果,耗时毫秒,说明`

未变化文件不逐条写入明细，只计入摘要中的「跳过未变化」。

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
# 产物: dist/diode-sync-1.0.0-sles15.6-x86_64.tar.gz
```

包内含：

- Docker 官方 Linux x86_64 静态引擎
- `docker save` 导出的 `diode-sync:1.0.0` 镜像（内含 Python 3.12、pyftpdlib、watchdog、PyYAML）
- `install.sh` 与 systemd 单元

目标机不执行 `docker pull` / `pip install` / `zypper refresh`。

## 裸 SUSE 15.6 部署

两侧使用同一个压缩包。

```bash
tar -xzf diode-sync-1.0.0-sles15.6-x86_64.tar.gz
cd diode-sync-1.0.0-sles15.6-x86_64
cp site.env.example site.env
# 编辑 site.env：FTP 账号密码、源/目标目录、网闸地址、接收端 PUBLIC_IP
```

左侧：

```bash
sudo ./install.sh sender
```

右侧：

```bash
sudo ./install.sh receiver
```

安装脚本会：

1. 若本机没有可用 Docker，安装包内静态引擎
2. `docker load` 导入镜像
3. 写入 `/etc/diode-sync/` 配置与密码文件
4. 接收端尝试用 firewalld 放行 21 与被动端口段
5. 先跑 `check`，成功后 `systemctl enable --now` 对应服务

## 验收

```bash
systemctl status diode-sync-sender    # 或 diode-sync-receiver
tail -n 20 /var/log/diode-sync/audit-*.csv
# 两侧目录对比（在可访问两侧的环境）
diff -rq /data/diode-source /data/diode-mirror
```

## 配置说明

`site.env` 主要项：

- `FTP_HOST` / `FTP_PORT`：发送端连接的网闸 FTP 地址
- `FTP_USER` / `FTP_PASSWORD`：两侧相同账号
- `SENDER_DATA_DIR`：左侧宿主机源目录（容器内只读挂载为 `/data/src`）
- `RECEIVER_DATA_DIR`：右侧宿主机目标目录（挂载为 `/data/dst`）
- `PUBLIC_IP`：接收端 PASV 通告 IP
- `PASSIVE_START` / `PASSIVE_END`：被动端口段，默认 `50000-50100`

## 镜像语义

- 按大小 + mtime 判断变化，增量上传
- 每轮上传完整清单 `.diode-sync/manifest.csv`
- 右侧按清单校验 SHA256，并删除清单外多余文件
- 上传失败的文件仍保留在清单中的旧哈希，避免右侧误删正确旧副本
- 默认每 24 小时全量复核重传
