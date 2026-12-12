# diode-sync 安装与联调指南

面向现场：透明网闸、推送端 / 接收端各装同一离线包。目标机建议裸 **SUSE 15.6 x86_64**（包内自带静态 Docker，无需外网）。

## 1. 先决条件

| 项 | 说明 |
| --- | --- |
| 角色 | 一台**推送端**、一台**接收端**（可用两台虚机先测） |
| 网络 | 默认透明网闸：推送端能访问 `RECEIVER_HOST:RECEIVER_PORT` 与被动端口段 |
| 端口 | 接收端放行 TCP `21`（或你改的 `LISTEN_PORT`）以及 `PASSIVE_START`–`PASSIVE_END`（默认 `50000-50100`） |
| 目录 | 推送端源目录有设备写入；接收端目标目录可写 |
| 账号 | 两端 `FTP_USER` / `FTP_PASSWORD` 相同 |

业务约定（本项目默认）：设备约每 5 分钟往推送端推一批（总量约几 GB，多为小文件）；设备会老化自推文件；同步为**严格镜像**（推送端删了，接收端也删）。

## 2. 推荐安装顺序

**先接收端，后推送端**（推送端 `check` 需要能连上接收端 FTP）。

### 2.1 两端共同准备

```bash
tar -xzf diode-sync-1.0.1-sles15.6-x86_64.tar.gz
cd diode-sync-1.0.1-sles15.6-x86_64
cp site.env.example site.env
vi site.env
```

`site.env` 最少修改：

```bash
FTP_PASSWORD=换成强密码
RECEIVER_HOST=接收端业务IP
RECEIVER_PORT=21
SENDER_DATA_DIR=/data/diode-source
RECEIVER_DATA_DIR=/data/diode-mirror
```

透明场景不要填 `FTP_HOST` / `PUBLIC_IP`。

### 2.2 接收端

```bash
sudo mkdir -p /data/diode-mirror
sudo ./install.sh receiver
systemctl status diode-sync-receiver
```

### 2.3 推送端

```bash
sudo mkdir -p /data/diode-source
sudo ./install.sh sender
systemctl status diode-sync-sender
```

`install.sh` 会：缺 Docker 则装包内静态引擎 → `docker load` → 写 `/etc/diode-sync/` → 接收端尝试 firewalld 放行端口 → `check` → `systemctl enable --now`。

## 3. 验收

```bash
# 服务
systemctl status diode-sync-sender      # 推送端
systemctl status diode-sync-receiver    # 接收端

# 审计（当日未压缩为 .csv；历史天可能为 .csv.gz）
tail -n 20 /var/log/diode-sync/audit-*.csv
ls -lh /var/log/diode-sync/

# 在能同时看到两端目录的机器上
diff -rq /data/diode-source /data/diode-mirror
```

手工冒烟建议：

1. 推送端放入小文件，等待约一个 `SENDER_INTERVAL`（默认 30s）或观察审计「上传」
2. 覆盖同一文件，确认接收端内容更新
3. 删除推送端某文件，确认接收端被删（严格镜像）
4. 次日或改系统日期后确认旧审计可被 gzip；超 `AUDIT_RETAIN_DAYS` 后删除

## 4. 常用运维

```bash
# 看日志
journalctl -u diode-sync-sender -f
journalctl -u diode-sync-receiver -f

# 改配置后：编辑 /etc/diode-sync/site.env 同级的 yaml 通常由 install 生成
# 更稳妥：改包内 site.env 后重新执行 install.sh（同角色）
sudo ./install.sh sender    # 或 receiver

# 停服务
sudo systemctl stop diode-sync-sender
sudo systemctl stop diode-sync-receiver
```

审计粗粒度配置（`site.env`）：

- `AUDIT_TIMEZONE=Asia/Shanghai`：按此时区本地日界切分文件名
- `AUDIT_COMPRESS=true`：非当日文件打成 `.gz`
- `AUDIT_RETAIN_DAYS=30`：年龄 ≥ N 天删除；`0` = 只压缩不删

## 5. 排障

| 现象 | 排查 |
| --- | --- |
| 推送端 `check` 失败 | 接收端服务是否起来；`RECEIVER_HOST`/`PORT` 是否可达；密码是否一致 |
| 能登录 FTP 但传文件失败 | 被动端口段是否放行；透明网闸是否转发数据通道；`PUBLIC_IP` 是否被误配 |
| 接收端缺文件 | 看推送端审计失败行；源文件是否仍在写（建议设备写完再 rename） |
| 接收端多文件未删 | 确认 `mirror_delete: true`；清单是否已上传 |
| Docker 起不来 | `journalctl -u docker`；内核是否有 `overlay` 模块 |
| 磁盘涨 | 查 `/var/log/diode-sync` 与数据目录；调小 `AUDIT_RETAIN_DAYS` |

## 6. 高级：非透明网闸

仅当推送端不能直连接收端 IP 时，在 `site.env` 取消注释：

```bash
FTP_HOST=网闸代理地址
# 若 PASV 通告必须与 RECEIVER_HOST 不同：
PUBLIC_IP=通告给推送端的地址
```

详见 `README.md`。
