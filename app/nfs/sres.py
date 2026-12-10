"""Reader for Spreadtrum `sres` resource containers (the `mmi_res` partition).

Container:  "sres" + "0001" header (16 bytes: magic, version, flags, width,
            data size), then module tables and resource blobs.

Resources found in the Nokia 215/225 / 3210 firmware images:
    ABMP   small paletted icons, 12-byte header, no end marker
    SJPG   8-byte header followed by a normal JPEG stream
    SGIF   12-byte header followed by a normal GIF89a stream

This module only reads and exports. Writing images back into the container is
not implemented yet: the ABMP pixel format is compressed and its exact grammar
is not documented in the firmware.
"""
from __future__ import annotations

import struct
from dataclasses import dataclass
from pathlib import Path

MAGIC = b"sres"
SIGNATURES = {
    b"ABMP": "abmp",
    b"SJPG": "sjpg",
    b"SGIF": "sgif",
}


@dataclass
class Resource:
    kind: str
    offset: int
    size: int
    payload: bytes


def parse_header(data: bytes) -> dict:
    if data[:4] != MAGIC:
        raise ValueError("not an sres container")
    return {
        "signature": data[:8].decode("latin1"),
        "header_size": struct.unpack_from("<I", data, 8)[0],
        "flags": struct.unpack_from("<I", data, 12)[0],
        "width": struct.unpack_from("<I", data, 16)[0],
        "data_size": struct.unpack_from("<I", data, 20)[0],
        "file_size": len(data),
    }


def _gif_end(data: bytes, start: int) -> int | None:
    """Find the end of a GIF89a stream that starts at `start`."""
    pos = start + 13                      # header + logical screen descriptor
    if data[start:start + 6] not in (b"GIF89a", b"GIF87a"):
        return None
    flags = data[start + 10]
    if flags & 0x80:
        pos += 3 * (2 ** ((flags & 0x07) + 1))
    while pos < len(data):
        block = data[pos]
        if block == 0x3B:                  # trailer
            return pos + 1
        if block == 0x21:                  # extension
            pos += 2
            while pos < len(data) and data[pos]:
                pos += data[pos] + 1
            pos += 1
        elif block == 0x2C:                # image descriptor
            pos += 10
            local = data[pos - 1]
            if local & 0x80:
                pos += 3 * (2 ** ((local & 0x07) + 1))
            pos += 1                       # LZW minimum code size
            while pos < len(data) and data[pos]:
                pos += data[pos] + 1
            pos += 1
        else:
            return None
    return None


def _jpeg_end(data: bytes, start: int) -> int | None:
    end = data.find(b"\xff\xd9", start)
    return end + 2 if end > 0 else None


def scan(path: Path) -> list[Resource]:
    data = Path(path).read_bytes()
    hits: list[tuple[int, bytes]] = []
    for sig in SIGNATURES:
        pos = 0
        while True:
            pos = data.find(sig, pos)
            if pos < 0:
                break
            hits.append((pos, sig))
            pos += 4
    hits.sort()

    out: list[Resource] = []
    for index, (offset, sig) in enumerate(hits):
        kind = SIGNATURES[sig]
        if kind == "sgif":
            start = offset + 12
            end = _gif_end(data, start) or (hits[index + 1][0] if index + 1 < len(hits) else len(data))
        elif kind == "sjpg":
            # SJPG is not a plain JPEG: the pixels use Spreadtrum's own coder.
            start = offset
            end = hits[index + 1][0] if index + 1 < len(hits) else len(data)
        else:
            start = offset
            end = hits[index + 1][0] if index + 1 < len(hits) else len(data)
        out.append(Resource(kind=kind, offset=offset, size=max(0, end - offset),
                            payload=data[offset:end]))
    return out


def extract(path: Path, out_dir: Path) -> list[dict]:
    """Export every resource; GIF and JPEG files are directly openable."""
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    written: list[dict] = []
    for index, res in enumerate(scan(path)):
        if res.kind == "sgif":
            blob = res.payload[12:]
            suffix = ".gif"
        elif res.kind == "sjpg":
            blob = res.payload
            suffix = ".sjpg"
        else:
            blob = res.payload
            suffix = ".abmp"
        name = f"{index:04d}_{res.kind}_{res.offset:x}{suffix}"
        target = out_dir / name
        target.write_bytes(blob)
        written.append({"kind": res.kind, "name": name, "size": len(blob),
                        "offset": res.offset})
    return written


def extract_strings(path: Path) -> list[dict]:
    """Best-effort extraction of Hebrew UI strings from an mmi_res container.

    The MMIRes format uses entries: 80 00 <len> 00 <hebrew UTF-16LE> 00 00
    <english null-terminated>. We recover entries by scanning for the marker.
    Edits are applied in place by updating the length field and the Hebrew bytes.
    """
    data = Path(path).read_bytes()
    runs: list[tuple[int, int, str]] = []  # (hebrew_offset, len_bytes, text)
    i = 0
    n = len(data)
    while i < n - 4:
        # look for marker 80 00 <len> 00 followed by Hebrew
        if data[i] == 0x80 and data[i + 1] == 0x00:
            ln = int.from_bytes(data[i + 2:i + 4], "little")
            if 2 <= ln <= 400 and ln % 2 == 0 and i + 4 + ln <= n:
                ok = True
                for k in range(ln // 2):
                    w = int.from_bytes(data[i + 4 + k * 2:i + 6 + k * 2], "little")
                    if not (0x05D0 <= w <= 0x05EA or w == 0x0020):
                        ok = False
                        break
                if ok:
                    s = data[i + 4:i + 4 + ln].decode("utf-16-le")
                    s = " ".join(s.split())
                    if len(s) >= 2:
                        runs.append((i + 4, ln, s))
                    i += 4 + ln
                    continue
        i += 1
    # dedup by text, collecting all byte offsets for that text
    groups: dict[str, list[tuple[int, int]]] = {}
    for off, ln, s in runs:
        groups.setdefault(s, []).append((off, ln))
    out: list[dict] = []
    for s, offs in groups.items():
        out.append({"id": len(out) + 1, "he": s, "en": "", "cat": "menu",
                    "orig_len": len(s),
                    "offsets": [o[0] for o in offs],
                    "len_bytes": [o[1] for o in offs]})
    return out


def apply_text_overrides(path: Path, overrides: dict) -> tuple[int, list[str]]:
    """Apply Hebrew text edits to an mmi_res container in place.

    Returns (number of strings changed, list of warnings). Edits longer than the
    original slot are truncated to fit; the length field is updated so the
    phone only reads the new text.
    """
    if not overrides:
        return 0, []
    path = Path(path)
    data = bytearray(path.read_bytes())
    items = extract_strings(path)
    by_id = {it["id"]: it for it in items}
    applied = 0
    warnings: list[str] = []
    for key, new_text in (overrides or {}).items():
        try:
            sid = int(key)
        except (TypeError, ValueError):
            continue
        it = by_id.get(sid)
        if not it:
            continue
        if not isinstance(new_text, str) or not new_text.strip():
            continue
        # new text must be Hebrew-ish; encode as UTF-16LE
        try:
            new_he = new_text.strip().encode("utf-16-le")
        except UnicodeEncodeError:
            warnings.append(f"  טקסט #{sid} לא ניתן לקידוד.")
            continue
        for off, orig_ln in zip(it.get("offsets", []), it.get("len_bytes", [])):
            if off + orig_ln > len(data):
                continue
            # truncate to slot size (keep even)
            if len(new_he) > orig_ln:
                new_he = new_he[:orig_ln - (orig_ln % 2)]
                warnings.append(f"  טקסט #{sid} קוצר כדי להתאים לחריץ.")
            # update length field (2 bytes before offset)
            ln_pos = off - 2
            if ln_pos >= 0:
                data[ln_pos:ln_pos + 2] = len(new_he).to_bytes(2, "little")
            # write new text
            data[off:off + len(new_he)] = new_he
            # pad remainder of slot with spaces (clean stale bytes)
            pad = orig_ln - len(new_he)
            if pad > 0:
                space = " ".encode("utf-16-le")
                for k in range(pad // 2):
                    data[off + len(new_he) + k * 2:off + len(new_he) + k * 2 + 2] = space
            applied += 1
    if applied:
        path.write_bytes(data)
    return applied, warnings


def summary(path: Path) -> dict:
    res = scan(path)
    counts: dict[str, int] = {}
    for item in res:
        counts[item.kind] = counts.get(item.kind, 0) + 1
    return {"counts": counts, "total": len(res),
            "header": parse_header(Path(path).read_bytes()[:64])}
