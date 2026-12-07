"""校验 site.env 透明默认与高级覆盖的解析约定。"""

from __future__ import annotations

import subprocess
from pathlib import Path

RESOLVE_SNIPPET = r"""
set -euo pipefail
RECEIVER_HOST="${RECEIVER_HOST:-}"
RECEIVER_PORT="${RECEIVER_PORT:-${FTP_PORT:-21}}"
FTP_HOST="${FTP_HOST:-}"
FTP_PORT="${FTP_PORT:-${RECEIVER_PORT}}"
PUBLIC_IP="${PUBLIC_IP:-}"
CONNECT_HOST="${FTP_HOST:-${RECEIVER_HOST}}"
CONNECT_PORT="${RECEIVER_PORT:-${FTP_PORT}}"
ADVERTISE_IP="${PUBLIC_IP:-${RECEIVER_HOST:-${CONNECT_HOST}}}"
printf 'CONNECT_HOST=%s\nCONNECT_PORT=%s\nADVERTISE_IP=%s\n' \
  "${CONNECT_HOST}" "${CONNECT_PORT}" "${ADVERTISE_IP}"
"""


def _resolve(env: dict[str, str]) -> dict[str, str]:
    proc = subprocess.run(
        ["bash", "-c", RESOLVE_SNIPPET],
        check=True,
        capture_output=True,
        text=True,
        env={**dict(**{k: v for k, v in __import__("os").environ.items() if k in {"PATH", "HOME"}}), **env},
    )
    out: dict[str, str] = {}
    for line in proc.stdout.splitlines():
        key, _, value = line.partition("=")
        out[key] = value
    return out


def test_transparent_default_uses_receiver_host():
    got = _resolve({"RECEIVER_HOST": "192.168.2.10", "RECEIVER_PORT": "2121"})
    assert got == {
        "CONNECT_HOST": "192.168.2.10",
        "CONNECT_PORT": "2121",
        "ADVERTISE_IP": "192.168.2.10",
    }


def test_advanced_ftp_host_overrides_connect_only():
    got = _resolve(
        {
            "RECEIVER_HOST": "192.168.2.10",
            "FTP_HOST": "192.168.1.1",
        }
    )
    assert got["CONNECT_HOST"] == "192.168.1.1"
    assert got["ADVERTISE_IP"] == "192.168.2.10"


def test_advanced_public_ip_overrides_advertise():
    got = _resolve(
        {
            "RECEIVER_HOST": "192.168.2.10",
            "PUBLIC_IP": "10.0.0.2",
        }
    )
    assert got["CONNECT_HOST"] == "192.168.2.10"
    assert got["ADVERTISE_IP"] == "10.0.0.2"


def test_legacy_ftp_host_only_still_works():
    got = _resolve({"FTP_HOST": "192.168.1.1", "FTP_PORT": "21"})
    assert got == {
        "CONNECT_HOST": "192.168.1.1",
        "CONNECT_PORT": "21",
        "ADVERTISE_IP": "192.168.1.1",
    }


def test_site_env_example_has_transparent_defaults():
    example = Path(__file__).resolve().parents[1] / "deploy" / "site.env.example"
    text = example.read_text(encoding="utf-8")
    assert "RECEIVER_HOST=" in text
    assert "高级" in text
    assert "# FTP_HOST=" in text
    assert "# PUBLIC_IP=" in text
    # 默认示例不应再把网闸代理写成必填 FTP_HOST=
    for line in text.splitlines():
        if line.startswith("FTP_HOST="):
            raise AssertionError("site.env.example 不应默认启用 FTP_HOST")
        if line.startswith("PUBLIC_IP="):
            raise AssertionError("site.env.example 不应默认启用 PUBLIC_IP")
