"""推送端同步循环。"""

from __future__ import annotations

import logging
import threading
import time
from datetime import datetime, timezone
from pathlib import Path

from watchdog.events import FileSystemEventHandler
from watchdog.observers import Observer

from .audit import AuditLogger, BatchStats, make_batch_id
from .config import SenderConfig
from .manifest import MANIFEST_REL, ManifestEntry, write_manifest
from .scan import META_DIR, FileEntry, scan_tree
from .state import StateRecord, SyncState
from .transfer import FtpClient

logger = logging.getLogger(__name__)


class _ChangeHandler(FileSystemEventHandler):
    def __init__(self, trigger: threading.Event):
        super().__init__()
        self.trigger = trigger

    def on_any_event(self, event):  # noqa: N802
        if event.is_directory:
            return
        self.trigger.set()


def run_once(cfg: SenderConfig, state: SyncState, audit: AuditLogger, force_all: bool = False) -> BatchStats:
    batch_id = make_batch_id()
    stats = BatchStats(batch_id=batch_id)
    source = Path(cfg.source_dir)
    entries = scan_tree(source, exclude=cfg.exclude)

    # 先收集需要上传的文件
    to_upload: list[FileEntry] = []
    for rel, entry in entries.items():
        if force_all or state.needs_change(rel, entry.size, entry.mtime_ns):
            to_upload.append(entry)
        else:
            stats.skipped += 1

    uploaded_meta: dict[str, ManifestEntry] = {}
    # 已有状态中未变化的文件也要进入本轮清单
    for rel, entry in entries.items():
        record = state.get(rel)
        if record is not None and not state.needs_change(rel, entry.size, entry.mtime_ns) and not force_all:
            uploaded_meta[rel] = ManifestEntry(
                rel_path=rel,
                size=record.size,
                mtime=entry.mtime_iso,
                sha256=record.sha256,
            )

    client: FtpClient | None = None
    try:
        client = FtpClient(
            host=cfg.ftp_host,
            port=cfg.ftp_port,
            user=cfg.ftp_user,
            password=cfg.ftp_password,
            timeout=cfg.connect_timeout,
            use_rename=cfg.use_rename,
        )
        client.connect()

        for entry in to_upload:
            try:
                assert client is not None
                sha, size, elapsed = client.upload_file(entry.abs_path, entry.rel_path)
                state.upsert(
                    StateRecord(
                        rel_path=entry.rel_path,
                        size=size,
                        mtime_ns=entry.mtime_ns,
                        sha256=sha,
                        batch_id=batch_id,
                    )
                )
                uploaded_meta[entry.rel_path] = ManifestEntry(
                    rel_path=entry.rel_path,
                    size=size,
                    mtime=entry.mtime_iso,
                    sha256=sha,
                )
                stats.uploaded += 1
                audit.write(
                    batch_id=batch_id,
                    action="上传",
                    rel_path=entry.rel_path,
                    size=size,
                    mtime=entry.mtime_iso,
                    sha256=sha,
                    result="成功",
                    elapsed_ms=int(elapsed),
                )
            except Exception as exc:
                stats.failed += 1
                stats.failures.append(entry.rel_path)
                # 失败文件仍可用旧状态进入清单，避免接收端删掉旧正确副本
                old = state.get(entry.rel_path)
                if old is not None:
                    uploaded_meta[entry.rel_path] = ManifestEntry(
                        rel_path=entry.rel_path,
                        size=old.size,
                        mtime=entry.mtime_iso,
                        sha256=old.sha256,
                    )
                audit.write(
                    batch_id=batch_id,
                    action="上传",
                    rel_path=entry.rel_path,
                    size=entry.size,
                    mtime=entry.mtime_iso,
                    result="失败",
                    note=str(exc),
                )
                logger.exception("上传失败: %s", entry.rel_path)

        # 本地已删除：从状态移除，不写入清单，由接收端按清单删除
        removed = state.delete_missing(entries.keys())
        for rel in removed:
            logger.info("本地已删除，将从接收端镜像移除: %s", rel)

        # 清单写到状态目录，避免源目录只读挂载无法落盘
        meta_dir = Path(cfg.state_dir) / META_DIR
        meta_dir.mkdir(parents=True, exist_ok=True)
        local_manifest = meta_dir / "manifest.csv"
        write_manifest(local_manifest, list(uploaded_meta.values()))
        assert client is not None
        client.upload_file(local_manifest, MANIFEST_REL)
        audit.write(
            batch_id=batch_id,
            action="上传",
            rel_path=MANIFEST_REL,
            size=local_manifest.stat().st_size,
            result="成功",
            note=f"清单条目 {len(uploaded_meta)}",
        )
    finally:
        if client is not None:
            client.close()

    audit.write_summary(stats)
    state.set_meta("last_batch_id", batch_id)
    state.set_meta("last_sync_at", datetime.now(timezone.utc).isoformat())
    return stats


def run_sender(cfg: SenderConfig) -> None:
    state = SyncState(Path(cfg.state_dir) / "sender-state.db")
    audit = AuditLogger(
        cfg.audit_dir,
        "推送端",
        retain_days=cfg.audit_retain_days,
        compress=cfg.audit_compress,
        timezone_name=cfg.audit_timezone,
    )
    trigger = threading.Event()
    stop = threading.Event()

    observer = Observer()
    handler = _ChangeHandler(trigger)
    observer.schedule(handler, str(cfg.source_dir), recursive=True)
    observer.start()

    last_full = 0.0
    last_audit_maintain = 0.0
    logger.info("推送端启动，源目录=%s，目标=%s:%s", cfg.source_dir, cfg.ftp_host, cfg.ftp_port)

    try:
        # 启动立即跑一轮
        trigger.set()
        while not stop.is_set():
            triggered = trigger.wait(timeout=cfg.interval)
            trigger.clear()
            now = time.time()
            force_all = False
            if now - last_full >= cfg.rescan_interval:
                force_all = True
                last_full = now
            try:
                stats = run_once(cfg, state, audit, force_all=force_all)
                logger.info(
                    "同步完成 batch=%s uploaded=%s skipped=%s failed=%s",
                    stats.batch_id,
                    stats.uploaded,
                    stats.skipped,
                    stats.failed,
                )
            except Exception:
                logger.exception("同步轮次失败")
            # 额外按小时维护一次，避免仅依赖批次摘要时遗漏日切
            if now - last_audit_maintain >= 3600:
                try:
                    mstats = audit.maintain()
                    logger.info(
                        "推送端审计维护 compressed=%s deleted=%s",
                        mstats.compressed,
                        mstats.deleted,
                    )
                except Exception:
                    logger.exception("推送端审计维护失败")
                last_audit_maintain = now
            if not triggered:
                # 周期扫描也会触发，无额外动作
                pass
    finally:
        observer.stop()
        observer.join(timeout=5)
        state.close()


def check_connectivity(cfg: SenderConfig) -> None:
    client = FtpClient(
        host=cfg.ftp_host,
        port=cfg.ftp_port,
        user=cfg.ftp_user,
        password=cfg.ftp_password,
        timeout=cfg.connect_timeout,
        use_rename=cfg.use_rename,
    )
    with client:
        client.probe()
    logger.info("连通性检查通过: %s:%s", cfg.ftp_host, cfg.ftp_port)
