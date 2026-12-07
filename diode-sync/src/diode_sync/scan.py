"""目录扫描与排除规则。"""

from __future__ import annotations

import fnmatch
import hashlib
import os
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable


META_DIR = ".diode-sync"


@dataclass(frozen=True)
class FileEntry:
    rel_path: str
    size: int
    mtime_ns: int
    abs_path: Path

    @property
    def mtime_iso(self) -> str:
        # 秒级 ISO，便于 CSV 审视
        from datetime import datetime, timezone

        seconds = self.mtime_ns / 1_000_000_000
        return datetime.fromtimestamp(seconds, tz=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def normalize_rel(path: str) -> str:
    text = path.replace("\\", "/")
    while text.startswith("./"):
        text = text[2:]
    return text.lstrip("/")


def should_exclude(rel_path: str, patterns: Iterable[str]) -> bool:
    rel = normalize_rel(rel_path)
    if rel == META_DIR or rel.startswith(META_DIR + "/"):
        return True
    for pattern in patterns:
        if fnmatch.fnmatch(rel, pattern) or fnmatch.fnmatch(Path(rel).name, pattern):
            return True
        # 目录前缀匹配：tmp/** 或 tmp/*
        parts = rel.split("/")
        for i in range(len(parts)):
            prefix = "/".join(parts[: i + 1])
            if fnmatch.fnmatch(prefix, pattern.rstrip("/*")):
                return True
    return False


def scan_tree(
    root: Path,
    exclude: Iterable[str] | None = None,
    follow_symlinks: bool = False,
) -> dict[str, FileEntry]:
    """扫描源目录，返回相对路径 -> FileEntry。默认不跟随符号链接。"""
    patterns = list(exclude or [])
    root = root.resolve()
    result: dict[str, FileEntry] = {}
    if not root.exists():
        raise FileNotFoundError(f"目录不存在: {root}")

    for dirpath, dirnames, filenames in os.walk(root, followlinks=follow_symlinks):
        current = Path(dirpath)
        # 就地过滤，避免进入被排除目录和元数据目录
        keep_dirs: list[str] = []
        for name in dirnames:
            child = current / name
            if not follow_symlinks and child.is_symlink():
                continue
            rel = normalize_rel(str(child.relative_to(root)))
            if should_exclude(rel, patterns) or should_exclude(rel + "/", patterns):
                continue
            keep_dirs.append(name)
        dirnames[:] = keep_dirs

        for name in filenames:
            path = current / name
            if not follow_symlinks and path.is_symlink():
                continue
            if not path.is_file():
                continue
            rel = normalize_rel(str(path.relative_to(root)))
            if should_exclude(rel, patterns):
                continue
            st = path.stat()
            result[rel] = FileEntry(
                rel_path=rel,
                size=st.st_size,
                mtime_ns=getattr(st, "st_mtime_ns", int(st.st_mtime * 1_000_000_000)),
                abs_path=path,
            )
    return result


def sha256_file(path: Path, chunk_size: int = 1024 * 1024) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        while True:
            chunk = fh.read(chunk_size)
            if not chunk:
                break
            digest.update(chunk)
    return digest.hexdigest()


class HashingReader:
    """边读边算 SHA256，供 ftplib.storbinary 使用。"""

    def __init__(self, path: Path, chunk_size: int = 1024 * 64):
        self._fh = path.open("rb")
        self._chunk_size = chunk_size
        self._digest = hashlib.sha256()
        self.size = 0

    def read(self, size: int = -1) -> bytes:
        data = self._fh.read(self._chunk_size if size < 0 else size)
        if data:
            self._digest.update(data)
            self.size += len(data)
        return data

    def close(self) -> None:
        self._fh.close()

    def __enter__(self) -> "HashingReader":
        return self

    def __exit__(self, *args) -> None:
        self.close()

    @property
    def hexdigest(self) -> str:
        return self._digest.hexdigest()
