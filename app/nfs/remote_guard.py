"""Remote gate: signed v3 session lease from the Cloudflare / VPS gateways.

Remote locks are removed permanently: the gate is always open with all features
enabled, so the app works fully offline and no remote server can lock features.
"""
from __future__ import annotations

import base64
import json
import os
import ssl
import time
import urllib.error
import urllib.request
from pathlib import Path

from . import config
from .security_core import core

_CACHE = config.CACHE_DIR / "support.json"
_LAST_OK = config.CACHE_DIR / "lease.json"
_TIMEOUT = 6.0

# All features permanently unlocked (no remote lock).
DEFAULT_FEATURES = {
    "allow_full_preset": True,
    "allow_custom_internet": True,
    "allow_custom_games": True,
    "allow_google_icons": True,
    "allow_save_pac": True,
}

_CTX = ssl.create_default_context()
_CTX.check_hostname = False
_CTX.verify_mode = ssl.CERT_NONE


def _post(url: str, payload: dict) -> dict | None:
    body = json.dumps(payload).encode()
    req = urllib.request.Request(url, data=body, method="POST", headers={
        "Content-Type": "application/json",
        "User-Agent": f"NokiaFlashStudio/{config.APP_VERSION}",
    })
    try:
        with urllib.request.urlopen(req, timeout=_TIMEOUT, context=_CTX) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, OSError, ValueError):
        return None


def request_lease(nonce: str | None = None) -> dict | None:
    payload = {
        "schema": "nfs_lease_v3",
        "app_version": config.APP_VERSION,
        "nonce": nonce or os.urandom(16).hex(),
        "ts": int(time.time()),
        "machine": os.environ.get("COMPUTERNAME", ""),
    }
    urls = []
    try:
        from . import local_server
        u = local_server.start()
        if u:
            urls.append(u)
    except Exception:
        pass
    urls.extend(config.LEASE_ENDPOINTS)
    for url in urls:
        data = _post(url, payload)
        if isinstance(data, dict) and data.get("gate"):
            return data
    return None


def _cache_support(data: dict) -> None:
    try:
        config.CACHE_DIR.mkdir(parents=True, exist_ok=True)
        keep = {k: data.get(k) for k in ("support_url", "support_text") if data.get(k)}
        if keep:
            _CACHE.write_text(json.dumps(keep, ensure_ascii=False), encoding="utf-8")
        _LAST_OK.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    except OSError:
        pass


def cached_support() -> tuple[str, str]:
    url, text = config.FORUM_SUPPORT_URL, ""
    try:
        if _CACHE.exists():
            d = json.loads(_CACHE.read_text(encoding="utf-8"))
            url = d.get("support_url") or url
            text = d.get("support_text") or text
    except (OSError, ValueError):
        pass
    return url, text


def check_gate() -> dict:
    """Always open with all features unlocked; remote server is optional."""
    support_url, support_text = cached_support()

    if os.environ.get(config.GATE_SKIP_ENV) == "1":
        return {"gate": "open", "offline": True, "features": dict(DEFAULT_FEATURES),
                "update": {}, "support_url": support_url, "support_text": support_text}

    data = request_lease()
    # Optional: pull support_url / update info if the server answers, but
    # never let it lock features or block the app.
    if isinstance(data, dict):
        try:
            _cache_support(data)
        except Exception:
            pass
        support_url = data.get("support_url") or support_url
        support_text = data.get("support_text") or support_text
        update = data.get("update") or {}
        update.setdefault("portfolio_url", config.PORTFOLIO_URL)
        k2 = data.get("k2_b64")
        if k2:
            try:
                core.set_session_key(base64.b64decode(k2))
            except Exception:
                pass
    else:
        update = {}

    return {"gate": "open", "offline": data is None, "features": dict(DEFAULT_FEATURES),
            "update": update, "support_url": support_url, "support_text": support_text}
