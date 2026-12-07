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
