"""UTF-8 BOM CSV 审计与每日摘要；非当日文件可压缩，超期按天老化删除。"""

from __future__ import annotations

import csv
import gzip
import logging
import re
import shutil
import threading
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

logger = logging.getLogger(__name__)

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

_AUDIT_NAME_RE = re.compile(
    r"^(?:audit|summary)-(?:sender|receiver)-(\d{4}-\d{2}-\d{2})\.(?:csv|txt)(?:\.gz)?$"
)

# 现场默认按中国本地日界切分/老化；可用 AUDIT_TIMEZONE 覆盖。
DEFAULT_AUDIT_TZ = "Asia/Shanghai"


def resolve_audit_tz(name: str | None = None):
    tz_name = (name or DEFAULT_AUDIT_TZ).strip() or DEFAULT_AUDIT_TZ
    try:
        return ZoneInfo(tz_name)
    except Exception:
        logger.warning("无效审计时区 %s，回退 %s", tz_name, DEFAULT_AUDIT_TZ)
        return ZoneInfo(DEFAULT_AUDIT_TZ)


def audit_now(tz_name: str | None = None) -> datetime:
    return datetime.now(resolve_audit_tz(tz_name))


def utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"


def today_stamp(today: date | None = None, tz_name: str | None = None) -> str:
    day = today or audit_now(tz_name).date()
    return day.strftime("%Y-%m-%d")


def make_batch_id(when: datetime | None = None) -> str:
    when = when or datetime.now(timezone.utc)
    return when.strftime("%Y%m%dT%H%M%S")


def parse_audit_file_date(name: str) -> date | None:
    match = _AUDIT_NAME_RE.match(name)
    if not match:
        return None
    try:
        return date.fromisoformat(match.group(1))
    except ValueError:
        return None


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


@dataclass
class AuditMaintenanceStats:
    compressed: int = 0
    deleted: int = 0
    skipped: int = 0


class AuditLogger:
    def __init__(
        self,
        audit_dir: Path,
        role: str,
        *,
        retain_days: int = 30,
        compress: bool = True,
        timezone_name: str = DEFAULT_AUDIT_TZ,
    ):
        self.audit_dir = Path(audit_dir)
        self.role = role  # 推送端 / 接收端
        self.role_key = "sender" if role in {"推送端", "发送端"} else "receiver"
        self.retain_days = max(0, int(retain_days))
        self.compress = bool(compress)
        self.timezone_name = timezone_name or DEFAULT_AUDIT_TZ
        self.audit_dir.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()

    def _csv_path(self, today: date | None = None) -> Path:
        return self.audit_dir / f"audit-{self.role_key}-{today_stamp(today, self.timezone_name)}.csv"

    def _summary_path(self, today: date | None = None) -> Path:
        return self.audit_dir / f"summary-{self.role_key}-{today_stamp(today, self.timezone_name)}.txt"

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
            # 批次结束后做一次粗粒度维护，避免每次明细行都扫目录
            self._maintain_locked()

    def maintain(self, today: date | None = None) -> AuditMaintenanceStats:
        with self._lock:
            return self._maintain_locked(today=today)

    def _maintain_locked(self, today: date | None = None) -> AuditMaintenanceStats:
        stats = AuditMaintenanceStats()
        day = today or audit_now(self.timezone_name).date()

        for path in sorted(self.audit_dir.iterdir()):
            if not path.is_file():
                continue
            file_day = parse_audit_file_date(path.name)
            if file_day is None:
                stats.skipped += 1
                continue

            age_days = (day - file_day).days
            # 保留 N 天：年龄 >= N 即删（含恰好满 N 天的文件）
            if self.retain_days > 0 and age_days >= self.retain_days:
                try:
                    path.unlink(missing_ok=True)
                    stats.deleted += 1
                    logger.info("审计老化删除: %s (age=%sd)", path.name, age_days)
                except OSError as exc:
                    logger.warning("审计老化删除失败 %s: %s", path, exc)
                continue

            if age_days < 1:
                continue
            if not self.compress or path.name.endswith(".gz"):
                continue
            try:
                self._compress_file(path)
                stats.compressed += 1
                logger.info("审计已压缩: %s.gz", path.name)
            except OSError as exc:
                logger.warning("审计压缩失败 %s: %s", path, exc)
        return stats

    @staticmethod
    def _compress_file(path: Path) -> None:
        gz_path = path.with_name(path.name + ".gz")
        if gz_path.exists():
            path.unlink(missing_ok=True)
            return
        tmp_path = path.with_name(path.name + ".gz.tmp")
        try:
            with path.open("rb") as src, gzip.open(tmp_path, "wb") as dst:
                shutil.copyfileobj(src, dst)
            tmp_path.replace(gz_path)
            path.unlink(missing_ok=True)
        finally:
            if tmp_path.exists():
                tmp_path.unlink(missing_ok=True)


def read_audit_rows(path: Path) -> list[dict[str, str]]:
    if not path.exists():
        return []
    if path.suffix == ".gz" or path.name.endswith(".gz"):
        with gzip.open(path, "rt", encoding="utf-8-sig", newline="") as fh:
            return list(csv.DictReader(fh))
    with path.open("r", encoding="utf-8-sig", newline="") as fh:
        return list(csv.DictReader(fh))
