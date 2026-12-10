"""Central configuration and path resolution for Nokia Flash Studio (rebuilt)."""
from __future__ import annotations

import json
import os
from pathlib import Path

APP_NAME = "Nokia Flash Studio"
APP_VERSION = "3.0.1"
APP_TITLE = f"{APP_NAME} v{APP_VERSION}"

BASE_DIR = Path(__file__).resolve().parent.parent          # app/
UI_DIR = BASE_DIR / "ui"
DATA_DIR = BASE_DIR / "data"
ASSETS_DIR = BASE_DIR / "assets"
FIRMWARE_DIR = BASE_DIR / "firmware"
TOOLS_DIR = BASE_DIR / "tools"
DRIVERS_DIR = BASE_DIR / "drivers"

_LOCALAPPDATA = Path(os.environ.get("LOCALAPPDATA") or (Path.home() / "AppData" / "Local"))
RUNTIME_ROOT = _LOCALAPPDATA / APP_NAME / f"runtime_r3"
PROFILE_DIR = _LOCALAPPDATA / APP_NAME / "profiles"
CACHE_DIR = _LOCALAPPDATA / APP_NAME / "cache"

# Remote control plane (same endpoints the original build used).
LEASE_ENDPOINTS = (
    "https://nokiaflash-studio.pages.dev/api/v3/lease",
    "https://nokiaflash.yoredtube.duckdns.org/api/v3/lease",
    "https://nokiaflash.yoredtube.duckdns.org:8443/api/v3/lease",
    "https://129.159.9.184:8443/nokiaflash/api/v3/lease",
)
UPDATE_URL = "https://nokiaflash.yoredtube.duckdns.org/NokiaFlashStudio.exe"
UPDATE_FALLBACK_URL = "https://129.159.9.184:8443/nokiaflash/NokiaFlashStudio.exe"
PORTFOLIO_URL = "https://nokiaflash-studio.pages.dev/"
FORUM_SUPPORT_URL = "https://nokiaflash-studio.pages.dev/support"

GATE_SKIP_ENV = "NFS_SKIP_GATE"
DEV_ENV = "NFS_DEV"


def models_path() -> Path:
    return DATA_DIR / "models.json"


def load_models() -> dict:
    with open(models_path(), "r", encoding="utf-8") as fh:
        return json.load(fh)


def find_model(model_id: str) -> dict | None:
    for m in load_models().get("models", []):
        if m.get("id") == model_id:
            return m
    return None


def ensure_dirs() -> None:
    for d in (RUNTIME_ROOT, PROFILE_DIR, CACHE_DIR):
        d.mkdir(parents=True, exist_ok=True)
