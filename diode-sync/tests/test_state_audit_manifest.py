from datetime import date
from pathlib import Path

from diode_sync.audit import AuditLogger, BatchStats, CSV_HEADER, read_audit_rows
from diode_sync.manifest import ManifestEntry, read_manifest, write_manifest
from diode_sync.state import StateRecord, SyncState


def test_state_incremental(tmp_path: Path):
    db = SyncState(tmp_path / "s.db")
    assert db.needs_change("a.txt", 1, 100)
    db.upsert(StateRecord("a.txt", 1, 100, "abc", "b1"))
    assert not db.needs_change("a.txt", 1, 100)
    assert db.needs_change("a.txt", 2, 100)
    removed = db.delete_missing([])
    assert removed == ["a.txt"]
    db.close()


def test_audit_csv_bom_and_summary(tmp_path: Path):
    audit = AuditLogger(tmp_path, "推送端")
    audit.write(
        batch_id="20260101T000000",
        action="上传",
        rel_path="a,b.txt",
        size=3,
        mtime="2026-01-01T00:00:00Z",
        sha256="deadbeef",
        result="成功",
        elapsed_ms=12,
        note='含"引号"',
    )
    # 日期随当前 UTC，读取目录下唯一 csv
    csv_files = list(tmp_path.glob("audit-sender-*.csv"))
    assert len(csv_files) == 1
    raw = csv_files[0].read_bytes()
    assert raw.startswith(b"\xef\xbb\xbf")
    rows = read_audit_rows(csv_files[0])
    assert list(rows[0].keys()) == CSV_HEADER
    assert rows[0]["相对路径"] == "a,b.txt"
    assert rows[0]["说明"] == '含"引号"'

    stats = BatchStats(batch_id="20260101T000000", uploaded=1, skipped=2)
    audit.write_summary(stats)
    summary = list(tmp_path.glob("summary-sender-*.txt"))
    assert summary
    text = summary[0].read_text(encoding="utf-8")
    assert "上传成功: 1" in text
    assert "跳过未变化: 2" in text


def test_audit_compress_and_retain(tmp_path: Path):
    audit = AuditLogger(tmp_path, "推送端", retain_days=7, compress=True)
    today = date(2026, 3, 10)
    # 年龄 2 天：应压缩保留
    recent = tmp_path / "audit-sender-2026-03-08.csv"
    recent.write_text("时间,批次\nold,1\n", encoding="utf-8-sig")
    # 年龄恰好 7 天：应删除
    boundary = tmp_path / "summary-sender-2026-03-03.txt"
    boundary.write_text("boundary\n", encoding="utf-8")
    # 年龄更大：应删除
    old = tmp_path / "summary-sender-2026-02-01.txt"
    old.write_text("old summary\n", encoding="utf-8")
    today_file = tmp_path / "audit-sender-2026-03-10.csv"
    today_file.write_text("时间,批次\ntoday,1\n", encoding="utf-8-sig")

    stats = audit.maintain(today=today)
    assert stats.compressed == 1
    assert stats.deleted == 2
    assert not recent.exists()
    assert (tmp_path / "audit-sender-2026-03-08.csv.gz").exists()
    assert not boundary.exists()
    assert not old.exists()
    assert today_file.exists()
    rows = read_audit_rows(tmp_path / "audit-sender-2026-03-08.csv.gz")
    assert rows[0]["批次"] == "1"


def test_audit_retain_zero_keeps_old_but_compresses(tmp_path: Path):
    audit = AuditLogger(tmp_path, "接收端", retain_days=0, compress=True)
    today = date(2026, 3, 10)
    old = tmp_path / "audit-receiver-2025-01-01.csv"
    old.write_text("时间,批次\nx,1\n", encoding="utf-8-sig")
    stats = audit.maintain(today=today)
    assert stats.deleted == 0
    assert stats.compressed == 1
    assert (tmp_path / "audit-receiver-2025-01-01.csv.gz").exists()
    assert not old.exists()


def test_audit_next_local_day_compresses(tmp_path: Path):
    audit = AuditLogger(
        tmp_path,
        "推送端",
        retain_days=30,
        compress=True,
        timezone_name="Asia/Shanghai",
    )
    yesterday = tmp_path / "audit-sender-2026-03-09.csv"
    yesterday.write_text("时间,批次\ny,1\n", encoding="utf-8-sig")
    stats = audit.maintain(today=date(2026, 3, 10))
    assert stats.compressed == 1
    assert (tmp_path / "audit-sender-2026-03-09.csv.gz").exists()
    assert not yesterday.exists()


def test_manifest_roundtrip(tmp_path: Path):
    path = tmp_path / "manifest.csv"
    write_manifest(
        path,
        [
            ManifestEntry("b.txt", 2, "t2", "h2"),
            ManifestEntry("a.txt", 1, "t1", "h1"),
        ],
    )
    data = read_manifest(path)
    assert list(data.keys()) == ["a.txt", "b.txt"]
    assert data["a.txt"].sha256 == "h1"
