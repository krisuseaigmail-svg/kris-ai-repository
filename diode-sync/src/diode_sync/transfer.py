"""FTP 客户端：流式上传。"""

from __future__ import annotations

import logging
import socket
import time
from pathlib import Path
from typing import Callable

from ftplib import FTP, error_perm

from .scan import HashingReader, META_DIR, normalize_rel

logger = logging.getLogger(__name__)


class FtpClient:
    def __init__(
        self,
        host: str,
        port: int,
        user: str,
        password: str,
        timeout: int = 30,
        use_rename: bool = True,
    ):
        self.host = host
        self.port = port
        self.user = user
        self.password = password
        self.timeout = timeout
        self.use_rename = use_rename
        self._ftp: FTP | None = None

    def connect(self) -> None:
        ftp = FTP()
        ftp.connect(self.host, self.port, timeout=self.timeout)
        ftp.login(self.user, self.password)
        ftp.set_pasv(True)
        # 二进制模式
        ftp.voidcmd("TYPE I")
        self._ftp = ftp

    def close(self) -> None:
        if self._ftp is not None:
            try:
                self._ftp.quit()
            except Exception:
                try:
                    self._ftp.close()
                except Exception:
                    pass
            self._ftp = None

    def __enter__(self) -> "FtpClient":
        self.connect()
        return self

    def __exit__(self, *args) -> None:
        self.close()

    @property
    def ftp(self) -> FTP:
        if self._ftp is None:
            raise RuntimeError("FTP 未连接")
        return self._ftp

    def ensure_dir(self, remote_dir: str) -> None:
        remote_dir = normalize_rel(remote_dir).rstrip("/")
        if not remote_dir:
            return
        parts = remote_dir.split("/")
        current = ""
        for part in parts:
            current = f"{current}/{part}" if current else part
            try:
                self.ftp.mkd(current)
            except error_perm as exc:
                # 550 通常表示已存在
                if not str(exc).startswith("550"):
                    raise

    def upload_file(self, local_path: Path, remote_rel: str) -> tuple[str, int, float]:
        """上传文件，返回 (sha256, size, elapsed_ms)。"""
        remote_rel = normalize_rel(remote_rel)
        parent = str(Path(remote_rel).parent).replace("\\", "/")
        if parent not in (".", ""):
            self.ensure_dir(parent)
        self.ensure_dir(META_DIR)
        self.ensure_dir(f"{META_DIR}/tmp")

        started = time.perf_counter()
        with HashingReader(local_path) as reader:
            if self.use_rename:
                tmp_name = f"{META_DIR}/tmp/{Path(remote_rel).name}.{int(time.time()*1000)}.part"
                self.ftp.storbinary(f"STOR {tmp_name}", reader)
                try:
                    self.ftp.rename(tmp_name, remote_rel)
                except error_perm:
                    # 目标已存在时先删再改名
                    try:
                        self.ftp.delete(remote_rel)
                    except error_perm:
                        pass
                    self.ftp.rename(tmp_name, remote_rel)
            else:
                self.ftp.storbinary(f"STOR {remote_rel}", reader)
            sha = reader.hexdigest
            size = reader.size
        elapsed_ms = (time.perf_counter() - started) * 1000
        return sha, size, elapsed_ms

    def upload_bytes(self, data: bytes, remote_rel: str) -> float:
        from io import BytesIO

        remote_rel = normalize_rel(remote_rel)
        parent = str(Path(remote_rel).parent).replace("\\", "/")
        if parent not in (".", ""):
            self.ensure_dir(parent)
        started = time.perf_counter()
        self.ftp.storbinary(f"STOR {remote_rel}", BytesIO(data))
        return (time.perf_counter() - started) * 1000

    def probe(self) -> None:
        """登录并上传探测文件。"""
        self.ensure_dir(META_DIR)
        payload = b"diode-sync-check\n"
        from io import BytesIO

        self.ftp.storbinary(f"STOR {META_DIR}/.check", BytesIO(payload))
        try:
            self.ftp.delete(f"{META_DIR}/.check")
        except error_perm:
            pass


def with_retries(fn: Callable[[], None], attempts: int = 3, delay: float = 1.0) -> None:
    last: Exception | None = None
    for i in range(attempts):
        try:
            fn()
            return
        except (OSError, socket.error, error_perm) as exc:
            last = exc
            logger.warning("操作失败，重试 %s/%s: %s", i + 1, attempts, exc)
            time.sleep(delay * (i + 1))
    assert last is not None
    raise last
