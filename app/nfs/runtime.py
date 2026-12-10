"""Creates a writable runtime copy of tools/ and drivers/ under %LOCALAPPDATA%.

The original app did the same: CmdDloader.exe has to write its ImageFiles/Log
folders, and pnputil has to read sprdvcom.inf from a normal user-writable path.
"""
from __future__ import annotations

import shutil
from pathlib import Path

from . import config


def _stamp_path() -> Path:
    return config.RUNTIME_ROOT / ".stamp"


def mirror_runtime(force: bool = False) -> dict:
    config.ensure_dirs()
    stamp = _stamp_path()
    src_tools = config.TOOLS_DIR
    src_drv = config.DRIVERS_DIR / "sprdvcom"
    dst_tools = config.RUNTIME_ROOT / "tools"
    dst_drv = config.RUNTIME_ROOT / "drivers" / "sprdvcom"

    up_to_date = (
        not force
        and stamp.exists()
        and stamp.read_text(encoding="utf-8", errors="ignore").strip() == config.APP_VERSION
        and dst_tools.exists()
    )
    if not up_to_date:
        for src, dst in ((src_tools, dst_tools), (src_drv, dst_drv)):
            if not src.exists():
                continue
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copytree(src, dst, dirs_exist_ok=True)
        stamp.write_text(config.APP_VERSION, encoding="utf-8")

    return {
        "root": config.RUNTIME_ROOT,
        "tools": dst_tools,
        "loader": dst_tools / "CmdDloader.exe",
        "image_files": dst_tools / "ImageFiles",
        "logs": dst_tools / "Log",
        "driver_dir": dst_drv,
        "driver_inf": dst_drv / "sprdvcom.inf",
    }
