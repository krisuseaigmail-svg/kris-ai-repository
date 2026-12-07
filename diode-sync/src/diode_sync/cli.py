"""命令行入口。"""

from __future__ import annotations

import argparse
import logging
import sys
from pathlib import Path

from . import __version__
from .config import load_receiver_config, load_sender_config
from .sender import check_connectivity, run_sender
from .server import run_receiver


def _setup_logging(verbose: bool = False) -> None:
    level = logging.DEBUG if verbose else logging.INFO
    logging.basicConfig(
        level=level,
        format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
        datefmt="%Y-%m-%dT%H:%M:%S",
    )


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="diode-sync", description="单向网闸 FTP 目录镜像同步")
    parser.add_argument("--version", action="version", version=f"diode-sync {__version__}")
    parser.add_argument("-v", "--verbose", action="store_true", help="调试日志")
    sub = parser.add_subparsers(dest="command", required=True)

    sender = sub.add_parser("sender", help="启动推送端")
    sender.add_argument("-c", "--config", required=True, help="sender.yaml 路径")

    receiver = sub.add_parser("receiver", help="启动接收端")
    receiver.add_argument("-c", "--config", required=True, help="receiver.yaml 路径")

    check = sub.add_parser("check", help="连通性检查")
    check.add_argument("-c", "--config", required=True, help="sender.yaml 或 receiver.yaml")
    check.add_argument(
        "--role",
        choices=["sender", "receiver"],
        default="sender",
        help="检查角色，默认 sender（推送端）",
    )

    sub.add_parser("version", help="打印版本")
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    _setup_logging(getattr(args, "verbose", False))

    if args.command == "version":
        print(__version__)
        return 0

    if args.command == "sender":
        cfg = load_sender_config(args.config)
        if not Path(cfg.source_dir).exists():
            logging.error("源目录不存在: %s", cfg.source_dir)
            return 2
        run_sender(cfg)
        return 0

    if args.command == "receiver":
        cfg = load_receiver_config(args.config)
        Path(cfg.dest_dir).mkdir(parents=True, exist_ok=True)
        run_receiver(cfg)
        return 0

    if args.command == "check":
        if args.role == "receiver":
            cfg = load_receiver_config(args.config)
            dest = Path(cfg.dest_dir)
            dest.mkdir(parents=True, exist_ok=True)
            if not dest.is_dir():
                logging.error("目标目录不可用: %s", dest)
                return 2
            logging.info(
                "接收端配置检查通过: listen=%s:%s public_ip=%s dest=%s",
                cfg.listen_host,
                cfg.listen_port,
                cfg.public_ip,
                cfg.dest_dir,
            )
            return 0
        cfg = load_sender_config(args.config)
        check_connectivity(cfg)
        return 0

    parser.error(f"未知命令: {args.command}")
    return 2


if __name__ == "__main__":
    sys.exit(main())
