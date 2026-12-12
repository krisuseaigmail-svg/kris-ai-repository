"""本机 FTP 集成测试：新增、覆盖、删除、失败续传与审计。"""

from __future__ import annotations

import socket
import threading
import time
from pathlib import Path

import pytest
from pyftpdlib.authorizers import DummyAuthorizer
from pyftpdlib.handlers import FTPHandler
from pyftpdlib.servers import FTPServer

from diode_sync.audit import AuditLogger, read_audit_rows
from diode_sync.config import SenderConfig
from diode_sync.manifest import MANIFEST_REL, read_manifest
from diode_sync.reconcile import reconcile_dest
from diode_sync.scan import sha256_file
from diode_sync.sender import check_connectivity, run_once
from diode_sync.server import AuditingFTPHandler
from diode_sync.state import SyncState


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


class _Server:
    def __init__(self, dest: Path, user: str, password: str, audit: AuditLogger):
        self.dest = dest
        self.port = _free_port()
        self._thread: threading.Thread | None = None
        self._server: FTPServer | None = None

        authorizer = DummyAuthorizer()
        authorizer.add_user(user, password, str(dest), perm="elradfmwMT")

        handler = AuditingFTPHandler
        handler.authorizer = authorizer
        handler.banner = "test"
        handler.passive_ports = range(self.port + 1, self.port + 20)
        handler.masquerade_address = "127.0.0.1"
        handler.audit = audit
        handler.dest_dir = dest
        handler.mirror_delete = True
        handler.timeout = 30

        self._server = FTPServer(("127.0.0.1", self.port), handler)

    def start(self) -> None:
        assert self._server is not None
        self._thread = threading.Thread(target=self._server.serve_forever, daemon=True)
        self._thread.start()
        deadline = time.time() + 5
        while time.time() < deadline:
            with socket.socket() as sock:
                sock.settimeout(0.2)
                try:
                    sock.connect(("127.0.0.1", self.port))
                    return
                except OSError:
                    time.sleep(0.05)
        raise RuntimeError("FTP 服务启动超时")

    def stop(self) -> None:
        if self._server is not None:
            try:
                self._server.close_all()
            except OSError:
                pass
            self._server = None
        if self._thread is not None:
            self._thread.join(timeout=2)
            self._thread = None


@pytest.fixture()
def sync_env(tmp_path: Path):
    src = tmp_path / "src"
    dst = tmp_path / "dst"
    sender_state = tmp_path / "sender-state"
    sender_audit = tmp_path / "sender-audit"
    receiver_audit = tmp_path / "receiver-audit"
    for p in (src, dst, sender_state, sender_audit, receiver_audit):
        p.mkdir()

    password = "secret"
    user = "diode"
    recv_audit = AuditLogger(receiver_audit, "接收端")
    server = _Server(dst, user, password, recv_audit)
    server.start()

    cfg = SenderConfig(
        source_dir=src,
        ftp_host="127.0.0.1",
        ftp_port=server.port,
        ftp_user=user,
        ftp_password=password,
        interval=1,
        state_dir=sender_state,
        audit_dir=sender_audit,
        use_rename=True,
        rescan_interval=86400,
    )
    state = SyncState(sender_state / "sender-state.db")
    sender_audit_logger = AuditLogger(sender_audit, "推送端")

    yield {
        "src": src,
        "dst": dst,
        "cfg": cfg,
        "state": state,
        "sender_audit": sender_audit_logger,
        "receiver_audit_dir": receiver_audit,
        "server": server,
    }

    state.close()
    server.stop()


def _wait_file(path: Path, timeout: float = 5.0) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        if path.is_file() and path.stat().st_size > 0:
            return
        time.sleep(0.05)
    raise AssertionError(f"文件未出现: {path}")


def test_check_connectivity(sync_env):
    check_connectivity(sync_env["cfg"])


def test_add_overwrite_delete_and_audit(sync_env):
    src: Path = sync_env["src"]
    dst: Path = sync_env["dst"]
    cfg = sync_env["cfg"]
    state = sync_env["state"]
    sender_audit = sync_env["sender_audit"]

    (src / "dir").mkdir()
    f1 = src / "dir" / "one.txt"
    f1.write_text("one", encoding="utf-8")

    stats = run_once(cfg, state, sender_audit)
    assert stats.uploaded == 1
    _wait_file(dst / "dir" / "one.txt")
    assert (dst / "dir" / "one.txt").read_text(encoding="utf-8") == "one"
    _wait_file(dst / MANIFEST_REL)
    # 等接收端防抖对齐
    time.sleep(1.5)
    assert sha256_file(dst / "dir" / "one.txt") == sha256_file(f1)

    # 覆盖
    f1.write_text("one-v2", encoding="utf-8")
    stats = run_once(cfg, state, sender_audit)
    assert stats.uploaded == 1
    _wait_file(dst / "dir" / "one.txt")
    deadline = time.time() + 5
    while time.time() < deadline:
        if (dst / "dir" / "one.txt").read_text(encoding="utf-8") == "one-v2":
            break
        time.sleep(0.05)
    assert (dst / "dir" / "one.txt").read_text(encoding="utf-8") == "one-v2"

    # 未变化应跳过
    stats = run_once(cfg, state, sender_audit)
    assert stats.uploaded == 0
    assert stats.skipped == 1

    # 删除本地文件：use_rename 下清单经 RNTO 落地，接收端必须自动对齐删除
    f1.unlink()
    stats = run_once(cfg, state, sender_audit)
    _wait_file(dst / MANIFEST_REL)
    deadline = time.time() + 8
    while time.time() < deadline:
        if not (dst / "dir" / "one.txt").exists():
            break
        time.sleep(0.1)
    assert not (dst / "dir" / "one.txt").exists(), "接收端未因清单 RNTO 自动删除多余文件"
    receiver_csvs = list(Path(sync_env["receiver_audit_dir"]).glob("audit-receiver-*.csv"))
    assert receiver_csvs
    recv_rows = read_audit_rows(receiver_csvs[0])
    assert any(r["动作"] == "删除" and r["相对路径"] == "dir/one.txt" for r in recv_rows)

    # 审计 CSV
    sender_csvs = list(Path(cfg.audit_dir).glob("audit-sender-*.csv"))
    assert sender_csvs
    rows = read_audit_rows(sender_csvs[0])
    assert any(r["动作"] == "上传" and r["结果"] == "成功" for r in rows)
    assert any(r["动作"] == "接收" and r["结果"] == "成功" for r in recv_rows)


def test_failed_upload_keeps_old_manifest_entry(sync_env, monkeypatch):
    src: Path = sync_env["src"]
    cfg = sync_env["cfg"]
    state = sync_env["state"]
    sender_audit = sync_env["sender_audit"]

    path = src / "keep.txt"
    path.write_text("v1", encoding="utf-8")
    run_once(cfg, state, sender_audit)
    old = state.get("keep.txt")
    assert old is not None

    path.write_text("v2-should-fail", encoding="utf-8")

    from diode_sync import transfer as transfer_mod

    original = transfer_mod.FtpClient.upload_file

    def boom(self, local_path, remote_rel):
        if remote_rel == "keep.txt":
            raise OSError("simulated failure")
        return original(self, local_path, remote_rel)

    monkeypatch.setattr(transfer_mod.FtpClient, "upload_file", boom)
    stats = run_once(cfg, state, sender_audit)
    assert stats.failed == 1

    # 清单仍保留旧哈希
    local_manifest = Path(cfg.state_dir) / ".diode-sync" / "manifest.csv"
    entries = read_manifest(local_manifest)
    assert entries["keep.txt"].sha256 == old.sha256
    assert state.get("keep.txt").sha256 == old.sha256
