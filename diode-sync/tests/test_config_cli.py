from pathlib import Path

from diode_sync.cli import main
from diode_sync.config import load_receiver_config, load_sender_config


def test_load_sender_and_receiver(tmp_path: Path):
    pw = tmp_path / "pw"
    pw.write_text("secret\n", encoding="utf-8")
    sender = tmp_path / "sender.yaml"
    sender.write_text(
        f"""
source_dir: {tmp_path / "src"}
ftp:
  host: 10.0.0.1
  port: 21
  user: diode
  password_file: {pw}
""",
        encoding="utf-8",
    )
    (tmp_path / "src").mkdir()
    cfg = load_sender_config(sender)
    assert cfg.ftp_password == "secret"
    assert cfg.ftp_host == "10.0.0.1"
    assert cfg.audit_retain_days == 30
    assert cfg.audit_compress is True

    receiver = tmp_path / "receiver.yaml"
    receiver.write_text(
        f"""
dest_dir: {tmp_path / "dst"}
public_ip: 10.0.0.2
audit_retain_days: 7
audit_compress: false
ftp:
  user: diode
  password_file: {pw}
""",
        encoding="utf-8",
    )
    rcfg = load_receiver_config(receiver)
    assert rcfg.public_ip == "10.0.0.2"
    assert rcfg.ftp_password == "secret"
    assert rcfg.audit_retain_days == 7
    assert rcfg.audit_compress is False


def test_cli_version():
    assert main(["version"]) == 0
