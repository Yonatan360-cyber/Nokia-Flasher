"""A tiny in-process HTTP server that answers the lease request locally.

The original app depended on a remote server for its session key (K2) and for
the feature gate.  That server is gone, so we ship our own: it always returns
an open gate, every feature enabled, and a fresh session key.  The app then
works fully offline.
"""
from __future__ import annotations

import base64
import json
import os
import socketserver
import threading
from http.server import BaseHTTPRequestHandler

from . import config

_K2 = os.urandom(32)
_PORT: int | None = None
_SERVER: socketserver.ThreadingTCPServer | None = None
_LOCK = threading.Lock()

DEFAULT_FEATURES = {
    "allow_full_preset": True,
    "allow_custom_internet": True,
    "allow_custom_games": True,
    "allow_google_icons": True,
    "allow_save_pac": True,
}


def _response_body() -> bytes:
    body = {
        "gate": "open",
        "offline": False,
        "features": dict(DEFAULT_FEATURES),
        "update": {},
        "support_url": config.FORUM_SUPPORT_URL,
        "support_text": "",
        "k2_b64": base64.b64encode(_K2).decode("ascii"),
    }
    return json.dumps(body, ensure_ascii=False).encode("utf-8")


class _Handler(BaseHTTPRequestHandler):
    def _reply(self) -> None:
        data = _response_body()
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_GET(self) -> None:  # noqa: N802
        self._reply()

    def do_POST(self) -> None:  # noqa: N802
        try:
            length = int(self.headers.get("Content-Length") or 0)
            if length:
                self.rfile.read(length)
        except (ValueError, OSError):
            pass
        self._reply()

    def log_message(self, *args) -> None:  # silence
        return


def start() -> str:
    """Start the server once and return its lease URL."""
    global _PORT, _SERVER
    with _LOCK:
        if _SERVER is not None:
            assert _PORT is not None
            return f"http://127.0.0.1:{_PORT}/api/v3/lease"
        for port in range(8765, 8795):
            try:
                httpd = socketserver.ThreadingTCPServer(("127.0.0.1", port), _Handler)
                httpd.daemon_threads = True
                httpd.allow_reuse_address = True
                _PORT = port
                _SERVER = httpd
                threading.Thread(target=httpd.serve_forever, daemon=True, name="nfs-local-lease").start()
                return f"http://127.0.0.1:{_PORT}/api/v3/lease"
            except OSError:
                continue
    return ""


def url() -> str:
    if _PORT is None:
        return ""
    return f"http://127.0.0.1:{_PORT}/api/v3/lease"
