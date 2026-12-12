"""接收端清单校验与镜像删除。"""

from __future__ import annotations

import logging
from pathlib import Path

from .audit import AuditLogger, BatchStats, make_batch_id
from .manifest import MANIFEST_REL, read_manifest
from .scan import META_DIR, normalize_rel, scan_tree, sha256_file

logger = logging.getLogger(__name__)


def reconcile_dest(
    dest_dir: Path,
    audit: AuditLogger,
    mirror_delete: bool = True,
    batch_id: str | None = None,
) -> BatchStats:
    batch_id = batch_id or make_batch_id()
    stats = BatchStats(batch_id=batch_id)
    manifest_path = dest_dir / MANIFEST_REL
    if not manifest_path.exists():
        logger.info("清单尚未到达，跳过对齐")
        return stats

    expected = read_manifest(manifest_path)
    actual = scan_tree(dest_dir, exclude=[])

    for rel, entry in expected.items():
        local = dest_dir / rel
        if not local.is_file():
            stats.missing += 1
            stats.failed += 1
            stats.failures.append(rel)
            audit.write(
                batch_id=batch_id,
                action="缺失",
                rel_path=rel,
                size=entry.size,
                mtime=entry.mtime,
                sha256=entry.sha256,
                result="失败",
                note="清单有文件但磁盘缺失",
            )
            continue
        digest = sha256_file(local)
        size = local.stat().st_size
        if digest != entry.sha256 or size != entry.size:
            stats.failed += 1
            stats.failures.append(rel)
            audit.write(
                batch_id=batch_id,
                action="校验",
                rel_path=rel,
                size=size,
                mtime=entry.mtime,
                sha256=digest,
                result="失败",
                note=f"期望SHA256={entry.sha256}",
            )
        else:
            stats.verified += 1
            audit.write(
                batch_id=batch_id,
                action="校验",
                rel_path=rel,
                size=size,
                mtime=entry.mtime,
                sha256=digest,
                result="成功",
            )

    if mirror_delete:
        expected_paths = set(expected.keys())
        for rel in list(actual.keys()):
            if rel.startswith(META_DIR + "/") or rel == META_DIR:
                continue
            if rel not in expected_paths:
                target = dest_dir / rel
                try:
                    target.unlink(missing_ok=True)
                    stats.deleted += 1
                    audit.write(
                        batch_id=batch_id,
                        action="删除",
                        rel_path=rel,
                        result="成功",
                        note="不在清单中",
                    )
                except OSError as exc:
                    stats.failed += 1
                    stats.failures.append(rel)
                    audit.write(
                        batch_id=batch_id,
                        action="删除",
                        rel_path=rel,
                        result="失败",
                        note=str(exc),
                    )
        _cleanup_empty_dirs(dest_dir)

    audit.write_summary(stats)
    return stats


def _cleanup_empty_dirs(root: Path) -> None:
    for path in sorted(root.rglob("*"), reverse=True):
        if not path.is_dir():
            continue
        rel = normalize_rel(str(path.relative_to(root)))
        if rel == META_DIR or rel.startswith(META_DIR + "/"):
            continue
        try:
            next(path.iterdir())
        except StopIteration:
            path.rmdir()
        except OSError:
            pass
