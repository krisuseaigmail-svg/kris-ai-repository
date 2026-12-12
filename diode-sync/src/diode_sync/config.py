"""配置加载。"""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import yaml


@dataclass
class SenderConfig:
    source_dir: Path
    ftp_host: str
    ftp_port: int
    ftp_user: str
    ftp_password: str
    interval: int = 30
    concurrency: int = 1
    mirror_delete: bool = True
    use_rename: bool = True
    exclude: list[str] = field(default_factory=list)
    rescan_interval: int = 86400
    state_dir: Path = Path("/var/lib/diode-sync")
    audit_dir: Path = Path("/var/log/diode-sync")
    audit_retain_days: int = 30
    audit_compress: bool = True
    audit_timezone: str = "Asia/Shanghai"
    connect_timeout: int = 30


@dataclass
class ReceiverConfig:
    dest_dir: Path
    listen_host: str = "0.0.0.0"
    listen_port: int = 21
    passive_ports_start: int = 50000
    passive_ports_end: int = 50100
    public_ip: str = "127.0.0.1"
    ftp_user: str = "diode"
    ftp_password: str = ""
    state_dir: Path = Path("/var/lib/diode-sync")
    audit_dir: Path = Path("/var/log/diode-sync")
    audit_retain_days: int = 30
    audit_compress: bool = True
    audit_timezone: str = "Asia/Shanghai"
    mirror_delete: bool = True


def _as_bool(value: Any, default: bool) -> bool:
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    text = str(value).strip().lower()
    if text in {"1", "true", "yes", "on"}:
        return True
    if text in {"0", "false", "no", "off"}:
        return False
    return default


def _read_password(path: str | Path | None, inline: str | None = None) -> str:
    if path:
        text = Path(path).read_text(encoding="utf-8").strip()
        if not text:
            raise ValueError(f"密码文件为空: {path}")
        return text
    if inline is not None:
        return inline
    raise ValueError("必须提供 password_file 或 password")


def _as_path(value: Any, default: str | None = None) -> Path:
    raw = value if value is not None else default
    if raw is None:
        raise ValueError("缺少路径配置")
    return Path(raw)


def load_sender_config(path: str | Path) -> SenderConfig:
    data = _load_yaml(path)
    ftp = data.get("ftp") or {}
    password = _read_password(ftp.get("password_file"), ftp.get("password"))
    return SenderConfig(
        source_dir=_as_path(data.get("source_dir"), "/data/src"),
        ftp_host=str(ftp.get("host", "127.0.0.1")),
        ftp_port=int(ftp.get("port", 21)),
        ftp_user=str(ftp.get("user", "diode")),
        ftp_password=password,
        interval=int(data.get("interval", 30)),
        concurrency=int(data.get("concurrency", 1)),
        mirror_delete=bool(data.get("mirror_delete", True)),
        use_rename=bool(data.get("use_rename", True)),
        exclude=list(data.get("exclude") or []),
        rescan_interval=int(data.get("rescan_interval", 86400)),
        state_dir=_as_path(data.get("state_dir"), "/var/lib/diode-sync"),
        audit_dir=_as_path(data.get("audit_dir"), "/var/log/diode-sync"),
        audit_retain_days=int(data.get("audit_retain_days", 30)),
        audit_compress=_as_bool(data.get("audit_compress"), True),
        audit_timezone=str(data.get("audit_timezone") or "Asia/Shanghai"),
        connect_timeout=int(ftp.get("connect_timeout", 30)),
    )


def load_receiver_config(path: str | Path) -> ReceiverConfig:
    data = _load_yaml(path)
    ftp = data.get("ftp") or {}
    password = _read_password(ftp.get("password_file"), ftp.get("password"))
    passive = data.get("passive_ports") or {}
    return ReceiverConfig(
        dest_dir=_as_path(data.get("dest_dir"), "/data/dst"),
        listen_host=str(data.get("listen_host", "0.0.0.0")),
        listen_port=int(data.get("listen_port", 21)),
        passive_ports_start=int(passive.get("start", 50000)),
        passive_ports_end=int(passive.get("end", 50100)),
        public_ip=str(data.get("public_ip", "127.0.0.1")),
        ftp_user=str(ftp.get("user", "diode")),
        ftp_password=password,
        state_dir=_as_path(data.get("state_dir"), "/var/lib/diode-sync"),
        audit_dir=_as_path(data.get("audit_dir"), "/var/log/diode-sync"),
        audit_retain_days=int(data.get("audit_retain_days", 30)),
        audit_compress=_as_bool(data.get("audit_compress"), True),
        audit_timezone=str(data.get("audit_timezone") or "Asia/Shanghai"),
        mirror_delete=_as_bool(data.get("mirror_delete"), True),
    )


def _load_yaml(path: str | Path) -> dict[str, Any]:
    with Path(path).open("r", encoding="utf-8") as fh:
        data = yaml.safe_load(fh) or {}
    if not isinstance(data, dict):
        raise ValueError(f"配置文件格式错误: {path}")
    return data
