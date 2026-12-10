"""Nokia Flash Studio - entry point.

Loads the recovered single-file UI and binds the Python API to it through
pywebview, exactly like the original build did.
"""
from __future__ import annotations

import sys
import traceback
from pathlib import Path

BASE = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE))

import webview  # noqa: E402

from nfs import config  # noqa: E402
from nfs.api import Api  # noqa: E402


def ui_html() -> str:
    index = config.UI_DIR / "index.html"
    if not index.exists():
        raise SystemExit(f"UI not found: {index}")
    return index.read_text(encoding="utf-8")


def main() -> int:
    config.ensure_dirs()
    html = ui_html()
    api = Api()
    window = webview.create_window(
        config.APP_TITLE,
        html=html,
        js_api=api,
        width=1280,
        height=880,
        min_size=(1080, 700),
        frameless=True,
        easy_drag=False,
        text_select=False,
        background_color="#0B1220",
    )
    api.attach(window)
    webview.start(api.on_start, private_mode=True, debug=("--debug" in sys.argv))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except SystemExit:
        raise
    except Exception:
        log = Path(config.CACHE_DIR) / "crash.log"
        log.parent.mkdir(parents=True, exist_ok=True)
        log.write_text(traceback.format_exc(), encoding="utf-8")
        raise
