"""Image helpers: data URIs, previews and the native file pickers."""
from __future__ import annotations

import base64
import io
from pathlib import Path

from PIL import Image

WALLPAPER_SIZE = (240, 320)
ICON_SIZE = (76, 76)

IMAGE_TYPES = ("Images (*.png;*.jpg;*.jpeg;*.webp;*.bmp;*.gif)",)
GIF_TYPES = ("Animation or image (*.gif;*.png;*.jpg;*.jpeg;*.webp;*.bmp)",)
ICON_TYPES = ("Icon (*.png;*.jpg;*.jpeg;*.webp)",)


def bytes_to_data_uri(data: bytes, mime: str = "image/png") -> str:
    return f"data:{mime};base64," + base64.b64encode(data).decode("ascii")


def file_to_data_uri(path: str | Path) -> str:
    path = Path(path)
    mime = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
            ".webp": "image/webp", ".gif": "image/gif", ".bmp": "image/bmp"}.get(
        path.suffix.lower(), "image/png")
    return bytes_to_data_uri(path.read_bytes(), mime)


def _fit(img: Image.Image, size: tuple[int, int]) -> Image.Image:
    img = img.convert("RGBA")
    img.thumbnail(size, Image.LANCZOS)
    canvas = Image.new("RGBA", size, (0, 0, 0, 0))
    canvas.paste(img, ((size[0] - img.width) // 2, (size[1] - img.height) // 2), img)
    return canvas


def preview_png(path: str | Path, size: tuple[int, int]) -> bytes:
    with Image.open(path) as img:
        img.seek(0)
        buf = io.BytesIO()
        _fit(img, size).save(buf, format="PNG")
        return buf.getvalue()


def make_preview_uri(path: str | Path, size: tuple[int, int]) -> str:
    return bytes_to_data_uri(preview_png(path, size))
