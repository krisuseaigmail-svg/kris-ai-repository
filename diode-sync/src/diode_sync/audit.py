"""UTF-8 BOM CSV 审计与每日摘要。"""

from __future__ import annotations

import csv
import threading
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterable


CSV_HEADER = [
    "时间",
    "批次",
    "角色",
    "动作",
    "相对路径",
    "大小字节",
    "修改时间",
    "SHA256",
    "结果",
    "耗时毫秒",
    "说明",
]


def utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"


def today_stamp() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def make_batch_id(when: datetime | None = None) -> str:
    when = when or datetime.now(timezone.utc)
    return when.strftime("%Y%m%dT%H%M%S")


@dataclass
class BatchStats:
    batch_id: str
    uploaded: int = 0
    received: int = 0
    verified: int = 0
    deleted: int = 0
    missing: int = 0
    failed: int = 0
    skipped: int = 0
    failures: list[str] = field(default_factory=list)


class AuditLogger:
    def __init__(self, audit_dir: Path, role: str):
        self.audit_dir = Path(audit_dir)
        self.role = role  # 推送端 / 接收端
        self.role_key = "sender" if role in {"推送端", "发送端"} else "receiver"
        self.audit_dir.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()

    def _csv_path(self) -> Path:
        return self.audit_dir / f"audit-{self.role_key}-{today_stamp()}.csv"

    def _summary_path(self) -> Path:
        return self.audit_dir / f"summary-{self.role_key}-{today_stamp()}.txt"

    def write(
        self,
        *,
        batch_id: str,
        action: str,
        rel_path: str,
        size: int | str = "",
        mtime: str = "",
        sha256: str = "",
        result: str,
        elapsed_ms: int | str = "",
        note: str = "",
        when: str | None = None,
    ) -> None:
        row = [
            when or utc_now(),
            batch_id,
            self.role,
            action,
            rel_path,
            size,
            mtime,
            sha256,
            result,
            elapsed_ms,
            note,
        ]
        with self._lock:
            path = self._csv_path()
            new_file = not path.exists() or path.stat().st_size == 0
            with path.open("a", encoding="utf-8-sig", newline="") as fh:
                writer = csv.writer(fh)
                if new_file:
                    writer.writerow(CSV_HEADER)
                writer.writerow(row)

    def write_summary(self, stats: BatchStats) -> None:
        lines = [
            f"批次: {stats.batch_id}",
            f"角色: {self.role}",
            f"时间: {utc_now()}",
            f"上传成功: {stats.uploaded}",
            f"接收成功: {stats.received}",
            f"校验成功: {stats.verified}",
            f"删除成功: {stats.deleted}",
            f"缺失: {stats.missing}",
            f"失败: {stats.failed}",
            f"跳过未变化: {stats.skipped}",
            "",
            "失败路径:",
        ]
        if stats.failures:
            lines.extend(f"  - {item}" for item in stats.failures)
        else:
            lines.append("  (无)")
        with self._lock:
            with self._summary_path().open("a", encoding="utf-8") as fh:
                fh.write("\n".join(lines) + "\n\n")


def read_audit_rows(path: Path) -> list[dict[str, str]]:
    if not path.exists():
        return []
    with path.open("r", encoding="utf-8-sig", newline="") as fh:
        return list(csv.DictReader(fh))
