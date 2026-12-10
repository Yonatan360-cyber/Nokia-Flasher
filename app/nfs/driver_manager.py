"""Spreadtrum / Unisoc USB driver checks and COM port discovery."""
from __future__ import annotations

import ctypes
import subprocess
from pathlib import Path

from . import config
from .runtime import mirror_runtime

DRIVER_NAME = "SPRD U2S Diag (sprdvcom.inf)"
_SPRD_HINTS = ("sprd", "spreadtrum", "unisoc", "u2s", "1782")


def _run(args: list[str], timeout: int = 25) -> subprocess.CompletedProcess:
    return subprocess.run(args, capture_output=True, text=True, timeout=timeout,
                          creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))


def driver_installed() -> bool:
    try:
        res = _run(["pnputil", "/enum-drivers"])
        return "sprdvcom" in (res.stdout or "").lower()
    except (OSError, subprocess.SubprocessError):
        return False


def _is_admin() -> bool:
    try:
        return bool(ctypes.windll.shell32.IsUserAnAdmin())
    except Exception:
        return False


def install_driver() -> dict:
    rt = mirror_runtime()
    inf = rt["driver_inf"]
    if not Path(inf).exists():
        return {"ok": False, "message": f"קובץ הדרייבר לא נמצא: {inf}"}
    try:
        if _is_admin():
            res = _run(["pnputil", "/add-driver", str(inf), "/install"], timeout=180)
            ok = res.returncode == 0
            msg = (res.stdout or res.stderr or "").strip().splitlines()
            detail = msg[-1] if msg else ""
        else:
            params = f'/add-driver "{inf}" /install'
            rc = ctypes.windll.shell32.ShellExecuteW(
                None, "runas", "pnputil.exe", params, str(Path(inf).parent), 1)
            ok = rc > 32
            detail = "אישור הרשאות התקבל" if ok else "ההתקנה בוטלה או נכשלה"
    except Exception as exc:
        return {"ok": False, "message": f"התקנת הדרייבר נכשלה: {exc}"}
    if ok and driver_installed():
        return {"ok": True, "message": f"הדרייבר הותקן בהצלחה ({DRIVER_NAME})."}
    if ok:
        return {"ok": True, "message": "ההתקנה הופעלה — חבר את הטלפון כדי להשלים."}
    return {"ok": False, "message": f"התקנת הדרייבר לא הושלמה: {detail}"}


def connected_ports() -> list[dict]:
    ports: list[dict] = []
    try:
        from serial.tools import list_ports  # pyserial
        for p in list_ports.comports():
            blob = f"{p.description or ''} {p.hwid or ''} {p.manufacturer or ''}".lower()
            if any(h in blob for h in _SPRD_HINTS):
                ports.append({"port": p.device, "description": p.description or "",
                              "hwid": p.hwid or ""})
    except Exception:
        # Fallback: parse the registry-free WMI list through PowerShell.
        try:
            ps = ("Get-CimInstance Win32_PnPEntity | Where-Object "
                  "{$_.Name -match 'COM\\d+'} | Select-Object Name | ConvertTo-Json -Compress")
            out = _run(["powershell.exe", "-NoProfile", "-Command", ps]).stdout.strip()
            import json
            data = json.loads(out) if out else []
            if isinstance(data, dict):
                data = [data]
            for item in data:
                name = item.get("Name", "")
                if any(h in name.lower() for h in _SPRD_HINTS):
                    com = name.split("(")[-1].rstrip(")")
                    ports.append({"port": com, "description": name, "hwid": ""})
        except Exception:
            pass
    return ports


def readiness() -> dict:
    installed = driver_installed()
    firmwares = sorted(p.name for p in config.FIRMWARE_DIR.glob("*") if p.is_file()) \
        if config.FIRMWARE_DIR.exists() else []
    loader = config.TOOLS_DIR / "CmdDloader.exe"
    return {
        "driver_installed": installed,
        "driver_name": DRIVER_NAME if installed else "לא מותקן",
        "engine_ready": loader.exists(),
        "firmwares_ready": bool(firmwares),
        "connected_ports": [p["port"] for p in connected_ports()],
    }
