"""SQLite 增量状态。"""

from __future__ import annotations

import sqlite3
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable


@dataclass
class StateRecord:
    rel_path: str
    size: int
    mtime_ns: int
    sha256: str
    batch_id: str


class SyncState:
    def __init__(self, db_path: Path):
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(str(self.db_path))
        self._conn.row_factory = sqlite3.Row
        self._init_schema()

    def _init_schema(self) -> None:
        self._conn.execute(
            """
            CREATE TABLE IF NOT EXISTS files (
                rel_path TEXT PRIMARY KEY,
                size INTEGER NOT NULL,
                mtime_ns INTEGER NOT NULL,
                sha256 TEXT NOT NULL,
                batch_id TEXT NOT NULL,
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            )
            """
        )
        self._conn.execute(
            """
            CREATE TABLE IF NOT EXISTS meta (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )
            """
        )
        self._conn.commit()

    def close(self) -> None:
        self._conn.close()

    def get(self, rel_path: str) -> StateRecord | None:
        row = self._conn.execute(
            "SELECT rel_path, size, mtime_ns, sha256, batch_id FROM files WHERE rel_path = ?",
            (rel_path,),
        ).fetchone()
        if row is None:
            return None
        return StateRecord(
            rel_path=row["rel_path"],
            size=row["size"],
            mtime_ns=row["mtime_ns"],
            sha256=row["sha256"],
            batch_id=row["batch_id"],
        )

    def upsert(self, record: StateRecord) -> None:
        self._conn.execute(
            """
            INSERT INTO files(rel_path, size, mtime_ns, sha256, batch_id, updated_at)
            VALUES (?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(rel_path) DO UPDATE SET
                size=excluded.size,
                mtime_ns=excluded.mtime_ns,
                sha256=excluded.sha256,
                batch_id=excluded.batch_id,
                updated_at=datetime('now')
            """,
            (record.rel_path, record.size, record.mtime_ns, record.sha256, record.batch_id),
        )
        self._conn.commit()

    def delete(self, rel_path: str) -> None:
        self._conn.execute("DELETE FROM files WHERE rel_path = ?", (rel_path,))
        self._conn.commit()

    def delete_missing(self, keep: Iterable[str]) -> list[str]:
        keep_set = set(keep)
        rows = self._conn.execute("SELECT rel_path FROM files").fetchall()
        removed: list[str] = []
        for row in rows:
            path = row["rel_path"]
            if path not in keep_set:
                self.delete(path)
                removed.append(path)
        return removed

    def all_records(self) -> dict[str, StateRecord]:
        rows = self._conn.execute(
            "SELECT rel_path, size, mtime_ns, sha256, batch_id FROM files"
        ).fetchall()
        return {
            row["rel_path"]: StateRecord(
                rel_path=row["rel_path"],
                size=row["size"],
                mtime_ns=row["mtime_ns"],
                sha256=row["sha256"],
                batch_id=row["batch_id"],
            )
            for row in rows
        }

    def get_meta(self, key: str, default: str | None = None) -> str | None:
        row = self._conn.execute("SELECT value FROM meta WHERE key = ?", (key,)).fetchone()
        if row is None:
            return default
        return row["value"]

    def set_meta(self, key: str, value: str) -> None:
        self._conn.execute(
            """
            INSERT INTO meta(key, value) VALUES (?, ?)
            ON CONFLICT(key) DO UPDATE SET value=excluded.value
            """,
            (key, value),
        )
        self._conn.commit()

    def needs_change(self, rel_path: str, size: int, mtime_ns: int) -> bool:
        current = self.get(rel_path)
        if current is None:
            return True
        return current.size != size or current.mtime_ns != mtime_ns
