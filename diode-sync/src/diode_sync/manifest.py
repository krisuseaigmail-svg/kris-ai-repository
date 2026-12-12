"""清单文件读写。"""

from __future__ import annotations

import csv
from dataclasses import dataclass
from pathlib import Path

from .scan import META_DIR, normalize_rel


MANIFEST_REL = f"{META_DIR}/manifest.csv"
MANIFEST_HEADER = ["相对路径", "大小字节", "修改时间", "SHA256"]


@dataclass(frozen=True)
class ManifestEntry:
    rel_path: str
    size: int
    mtime: str
    sha256: str


def write_manifest(path: Path, entries: list[ManifestEntry]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8-sig", newline="") as fh:
        writer = csv.writer(fh)
        writer.writerow(MANIFEST_HEADER)
        for entry in sorted(entries, key=lambda e: e.rel_path):
            writer.writerow([entry.rel_path, entry.size, entry.mtime, entry.sha256])


def read_manifest(path: Path) -> dict[str, ManifestEntry]:
    result: dict[str, ManifestEntry] = {}
    with path.open("r", encoding="utf-8-sig", newline="") as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            rel = normalize_rel(row["相对路径"])
            result[rel] = ManifestEntry(
                rel_path=rel,
                size=int(row["大小字节"]),
                mtime=row["修改时间"],
                sha256=row["SHA256"],
            )
    return result
