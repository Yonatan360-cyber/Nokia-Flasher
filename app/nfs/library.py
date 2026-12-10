"""Local firmware library: every firmware the app built or flashed is kept here.

Layout:
    %LOCALAPPDATA%/Nokia Flash Studio/library/<id>.pac
    %LOCALAPPDATA%/Nokia Flash Studio/library/<id>.json   (metadata)
"""
from __future__ import annotations

import json
import shutil
import time
import uuid
from pathlib import Path

from . import config

LIB_DIR = config.RUNTIME_ROOT.parent / "library"


def _ensure() -> None:
    LIB_DIR.mkdir(parents=True, exist_ok=True)


def save(pac_path: Path, meta: dict) -> dict:
    _ensure()
    ident = uuid.uuid4().hex[:12]
    target = LIB_DIR / f"{ident}.pac"
    shutil.copyfile(pac_path, target)
    record = {
        "id": ident,
        "name": meta.get("name") or target.name,
        "created": int(time.time()),
        "size": target.stat().st_size,
        "model_id": meta.get("model_id", ""),
        "family": meta.get("family", ""),
        "source": meta.get("source", ""),
        "note": meta.get("note", ""),
    }
    (LIB_DIR / f"{ident}.json").write_text(
        json.dumps(record, ensure_ascii=False, indent=1), encoding="utf-8")
    return record


def entries() -> list[dict]:
    _ensure()
    out: list[dict] = []
    for meta in sorted(LIB_DIR.glob("*.json")):
        try:
            record = json.loads(meta.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        pac = LIB_DIR / f"{record.get('id', meta.stem)}.pac"
        if not pac.exists():
            continue
        record["path"] = str(pac)
        record["size"] = pac.stat().st_size
        out.append(record)
    out.sort(key=lambda r: r.get("created", 0), reverse=True)
    return out


def path_of(ident: str) -> Path | None:
    _ensure()
    pac = LIB_DIR / f"{Path(ident).stem}.pac"
    return pac if pac.exists() else None


def delete(ident: str) -> bool:
    pac = path_of(ident)
    if not pac:
        return False
    pac.unlink(missing_ok=True)
    (LIB_DIR / f"{pac.stem}.json").unlink(missing_ok=True)
    return True
