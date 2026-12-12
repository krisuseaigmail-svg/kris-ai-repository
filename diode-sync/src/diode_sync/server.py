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


def _is_manifest_rel(rel: str) -> bool:
    rel = normalize_rel(rel)
    return rel == MANIFEST_REL or rel.endswith("/manifest.csv")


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
        # 默认 use_rename 时清单先 STOR 到 .part，再 RNTO；此处只覆盖直写清单的场景
        if _is_manifest_rel(rel):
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

    def ftp_RNTO(self, path: str):  # noqa: N802
        """RNTO 完成后若目标是清单，再触发对齐。

        推送端默认 use_rename：先 STOR 临时 .part，再 RNTO 成最终路径。
        pyftpdlib 只在 STOR 完成时调用 on_file_received，不会在 rename 后再调一次，
        因此必须在这里识别最终清单路径，否则严格镜像删除永远不会执行。
        """
        result = super().ftp_RNTO(path)
        rel = self._rel_from_handler_path(path)
        if result and _is_manifest_rel(rel):
            logger.info("清单 RNTO 完成，调度对齐: %s", rel)
            self._schedule_reconcile()
        return result

    def _rel_from_handler_path(self, path: str) -> str:
        dest_root = Path(self.dest_dir).resolve()
        candidates = [Path(path)]
        try:
            candidates.append(Path(self.fs.ftp2fs(path)))
        except Exception:
            pass
        for dest in candidates:
            try:
                resolved = dest if dest.is_absolute() else (dest_root / dest)
                return normalize_rel(str(resolved.resolve().relative_to(dest_root)))
            except Exception:
                continue
        return normalize_rel(str(path).lstrip("/"))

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
        timezone_name=cfg.audit_timezone,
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

    stop = threading.Event()

    def _maintenance_loop() -> None:
        # 即使长时间无清单更新，也按本地日界做审计压缩/老化
        while not stop.wait(3600):
            try:
                stats = audit.maintain()
                logger.info(
                    "接收端审计维护 compressed=%s deleted=%s",
                    stats.compressed,
                    stats.deleted,
                )
            except Exception:
                logger.exception("接收端审计维护失败")

    maint_thread = threading.Thread(target=_maintenance_loop, name="audit-maintain", daemon=True)
    maint_thread.start()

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
    try:
        server.serve_forever()
    finally:
        stop.set()
