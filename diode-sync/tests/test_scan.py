from pathlib import Path

from diode_sync.scan import should_exclude, scan_tree, sha256_file


def test_should_exclude_meta_and_patterns():
    assert should_exclude(".diode-sync/manifest.csv", [])
    assert should_exclude("foo.tmp", ["*.tmp"])
    assert not should_exclude("foo.txt", ["*.tmp"])


def test_scan_tree_skips_symlink_and_exclude(tmp_path: Path):
    (tmp_path / "a.txt").write_text("hello", encoding="utf-8")
    (tmp_path / "b.tmp").write_text("x", encoding="utf-8")
    (tmp_path / "sub").mkdir()
    (tmp_path / "sub" / "c.txt").write_text("c", encoding="utf-8")
    target = tmp_path / "a.txt"
    link = tmp_path / "link.txt"
    link.symlink_to(target)

    entries = scan_tree(tmp_path, exclude=["*.tmp"])
    assert set(entries) == {"a.txt", "sub/c.txt"}
    assert entries["a.txt"].size == 5
    assert sha256_file(tmp_path / "a.txt") == sha256_file(tmp_path / "a.txt")
