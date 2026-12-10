"""Apply custom media (wallpaper, boot animation) to an MMIRes sres container.

This uses the recovered Spreadtrum container format (sres_pack) and the
ABMP/SGIF encoders. Custom icons are reported as skipped because their
firmware slot mapping is model-specific and not yet reverse-engineered.
"""
from __future__ import annotations

import io
import struct
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from PIL import Image

import sprd_abm
import sres_pack


def _detect_nlang(data: bytes) -> int:
    import struct
    try:
        c = sres_pack.SresContainer(data, nlang=1)
        mod = c.modules[0]
        t3 = mod.types[3]
        blk = t3[1]; old = t3[2]; blen = len(blk)
    except Exception:
        return 1
    best = 1
    for n in range(1, 13):
        ok = True
        for l in range(n):
            if 8 * l + 8 > blen:
                ok = False; break
            tbl, cnt = struct.unpack_from("<II", blk, 8 * l)
            if not (old <= tbl <= old + blen):
                ok = False; break
            if cnt == 0 or cnt * 4 > blen:
                ok = False; break
            if tbl + cnt * 4 > old + blen:
                ok = False; break
        if ok:
            best = n
        else:
            break
    return best


def _load_container(data: bytes) -> "sres_pack.SresContainer":
    return sres_pack.SresContainer(data, nlang=_detect_nlang(data))


def _save_container(c: "sres_pack.SresContainer", original_len: int = 0) -> bytes:
    out = c.build()
    if original_len and len(out) < original_len:
        out = out + b"\xff" * (original_len - len(out))
    return out


def apply_wallpaper(data: bytes, image_path: str) -> tuple[bytes, str]:
    """Replace the default wallpaper slot with an encoded ABMP image.

    Returns (new_data, message).
    """
    try:
        c = _load_container(data)
    except Exception as exc:
        return data, f"wallpaper: container parse failed: {exc}"
    # wallpaper slots: 2020 -> module 50 (5 x 240x320); 2024 -> module 39 (SJPG).
    # Pick the first module that has a 240x320 slot.
    target = None
    for mi in (50, 39):
        try:
            imgs = c.images(mi)
        except Exception:
            continue
        for idx, it in enumerate(imgs):
            if it["w"] == 240 and it["h"] == 320:
                target = (mi, idx, it)
                break
        if target:
            break
    if target is None:
        # fall back: any 240x320 slot
        for mi in range(len(c.modules)):
            try:
                imgs = c.images(mi)
            except Exception:
                continue
            for idx, it in enumerate(imgs):
                if it["w"] == 240 and it["h"] == 320:
                    target = (mi, idx, it)
                    break
            if target:
                break
    if target is None:
        return data, "wallpaper: no 240x320 slot found"
    mi, idx, it = target
    try:
        abmp = sprd_abm.png_to_abmp(image_path, (it["w"], it["h"]))
    except Exception as exc:
        return data, f"wallpaper: encode failed: {exc}"
    try:
        c.set_image(mi, idx, abmp, it["w"], it["h"], it["fmt"] if it["data"][:3] == b"ABM" else 0x316)
        return _save_container(c, len(data)), f"wallpaper: replaced module {mi} #{idx} ({it['w']}x{it['h']})"
    except Exception as exc:
        return data, f"wallpaper: replace failed: {exc}"


def _gif_to_sgif(gif_path: str, orig_header: bytes) -> bytes:
    """Wrap a user GIF as an SGIF resource, keeping the original 12-byte header."""
    from PIL import Image
    orig_gif_h = struct.unpack_from(">H", orig_header, 4)[0]
    orig_gif_w = struct.unpack_from(">H", orig_header, 6)[0]
    im = Image.open(gif_path)
    im.seek(0)
    im.load()
    if im.size != (orig_gif_w, orig_gif_h):
        im = im.resize((orig_gif_w, orig_gif_h), Image.LANCZOS)
    buf = io.BytesIO()
    im.convert("P", palette=Image.ADAPTIVE).save(buf, format="GIF")
    gif_bytes = buf.getvalue()
    return orig_header + gif_bytes


def apply_boot_anim(data: bytes, gif_path: str) -> tuple[bytes, str]:
    """Replace the first boot-animation SGIF slot with a user GIF."""
    try:
        c = _load_container(data)
    except Exception as exc:
        return data, f"boot anim: container parse failed: {exc}"
    # find first SGIF slot
    target = None
    for mi in range(len(c.modules)):
        try:
            imgs = c.images(mi)
        except Exception:
            continue
        for idx, it in enumerate(imgs):
            if it["data"][:4] == b"SGIF":
                target = (mi, idx, it)
                break
        if target:
            break
    if target is None:
        return data, "boot anim: no SGIF slot found"
    mi, idx, it = target
    try:
        sgif = _gif_to_sgif(gif_path, it["data"][:12])
    except Exception as exc:
        return data, f"boot anim: encode failed: {exc}"
    try:
        c.set_image(mi, idx, sgif, it["w"], it["h"], it["fmt"])
        return _save_container(c, len(data)), f"boot anim: replaced module {mi} #{idx} ({it['w']}x{it['h']})"
    except Exception as exc:
        return data, f"boot anim: replace failed: {exc}"


def apply_custom_media_to_pac(pac_path, cfg: dict) -> tuple[int, list[str]]:
    """Apply custom wallpaper/boot-anim to every mmi_res entry in a PAC file.

    Returns (number applied, warnings).
    """
    from . import pac_container as pc
    pac_path = Path(pac_path)
    try:
        pkg = pc.read_pac(pac_path)
    except Exception as exc:
        return 0, [f"media: PAC read failed: {exc}"]
    applied = 0
    warnings: list[str] = []
    changed = False
    for entry in pkg.entries:
        if not entry.data:
            continue
        name = (entry.name or "").lower()
        fid = (entry.file_id or "").lower()
        if "mmi_res" not in name and "mmi_res" not in fid:
            continue
        data = entry.data
        # wallpaper
        wp_path = cfg.get("custom_wallpaper_path") or ""
        if wp_path and Path(wp_path).exists() and cfg.get("wallpaper_id") == "custom":
            new_data, msg = apply_wallpaper(data, wp_path)
            if new_data != data:
                data = new_data
                applied += 1
                changed = True
            warnings.append(msg)
        # boot anim
        ba_path = cfg.get("custom_boot_anim_path") or ""
        if ba_path and Path(ba_path).exists() and cfg.get("boot_anim_mode") == "custom":
            new_data, msg = apply_boot_anim(data, ba_path)
            if new_data != data:
                data = new_data
                applied += 1
                changed = True
            warnings.append(msg)
        entry.data = data
    if changed:
        try:
            pc.write_pac(pkg, pac_path)
        except Exception as exc:
            warnings.append(f"media: PAC write failed: {exc}")
    # icons: not mapped; report once
    if cfg.get("custom_icons"):
        warnings.append("סמלים מותאמים אישית: קידוד ABMP זמין אך מיפוי משבצות לפי דגם טרם שוחזר — לא הוטמעו.")
    return applied, warnings
