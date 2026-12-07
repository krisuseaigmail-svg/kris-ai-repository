"""pyftpdlib 接收端 FTP 服务。"""

from __future__ import annotations

import logging
import threading
import time
from pathlib import Path

from pyftpdlib.authorizers import DummyAuthorizer
from pyftpdlib.handlers import FTPHandler
from pyftpdlib.servers import FTPServer

from .audit import AuditLogger, make_batch_id
from .config import ReceiverConfig
from .manifest import MANIFEST_REL
from .reconcile import reconcile_dest
from .scan import META_DIR, normalize_rel

logger = logging.getLogger(__name__)


class AuditingFTPHandler(FTPHandler):
    audit: AuditLogger
    dest_dir: Path
    mirror_delete: bool
    _reconcile_lock = threading.Lock()
    _pending_reconcile: threading.Timer | None = None

    def on_file_received(self, file: str) -> None:
        path = Path(file)
        try:
            rel = normalize_rel(str(path.relative_to(self.dest_dir)))
        except ValueError:
            rel = path.name
        size = path.stat().st_size if path.exists() else 0
        batch_id = make_batch_id()
        self.audit.write(
            batch_id=batch_id,
            action="接收",
            rel_path=rel,
            size=size,
            result="成功",
            note="FTP STOR 完成",
        )
        if rel == MANIFEST_REL or rel.endswith("/manifest.csv"):
            self._schedule_reconcile()

    def on_incomplete_file_received(self, file: str) -> None:
        path = Path(file)
        try:
            rel = normalize_rel(str(path.relative_to(self.dest_dir)))
        except ValueError:
            rel = path.name
        self.audit.write(
            batch_id=make_batch_id(),
            action="接收",
            rel_path=rel,
            result="失败",
            note="不完整传输",
        )

    def _schedule_reconcile(self) -> None:
        with self._reconcile_lock:
            if self._pending_reconcile is not None:
                self._pending_reconcile.cancel()
            timer = threading.Timer(1.0, self._run_reconcile)
            timer.daemon = True
            self.__class__._pending_reconcile = timer
            timer.start()

    def _run_reconcile(self) -> None:
        try:
            reconcile_dest(
                dest_dir=self.dest_dir,
                audit=self.audit,
                mirror_delete=self.mirror_delete,
            )
        except Exception:
            logger.exception("清单对齐失败")


def run_receiver(cfg: ReceiverConfig) -> None:
    dest = Path(cfg.dest_dir)
    dest.mkdir(parents=True, exist_ok=True)
    (dest / META_DIR / "tmp").mkdir(parents=True, exist_ok=True)

    audit = AuditLogger(
        cfg.audit_dir,
        "接收端",
        retain_days=cfg.audit_retain_days,
        compress=cfg.audit_compress,
    )
    authorizer = DummyAuthorizer()
    authorizer.add_user(cfg.ftp_user, cfg.ftp_password, str(dest), perm="elradfmwMT")

    handler = AuditingFTPHandler
    handler.authorizer = authorizer
    handler.banner = "diode-sync receiver ready."
    handler.passive_ports = range(cfg.passive_ports_start, cfg.passive_ports_end + 1)
    handler.masquerade_address = cfg.public_ip
    handler.audit = audit
    handler.dest_dir = dest
    handler.mirror_delete = cfg.mirror_delete
    handler.timeout = 300
    handler.use_sendfile = False

    address = (cfg.listen_host, cfg.listen_port)
    server = FTPServer(address, handler)
    server.max_cons = 50
    server.max_cons_per_ip = 20
    logger.info(
        "接收端监听 %s:%s，被动端口 %s-%s，通告 IP %s，目标 %s",
        cfg.listen_host,
        cfg.listen_port,
        cfg.passive_ports_start,
        cfg.passive_ports_end,
        cfg.public_ip,
        dest,
    )
    server.serve_forever()
