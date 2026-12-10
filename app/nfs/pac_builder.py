"""Builds a ready-to-flash packet for a model.

What this module can do today (verified against the shipped files):
  * open the model's NFS2 vault and hand back the raw PAC (RAM only),
  * create the temporary work folder the loader expects,
  * harden UMS9117.xml (NVBackup / calibration checks / NV size), like the
    original did for every build.

What it does NOT do yet: rewrite MMIRes (Hebrew strings), SJPG wallpapers,
SGIF boot animations and ABMP icons inside the firmware images. The original
implemented those as binary splices in compiled code; the formats are unknown,
so they are reported back to the caller as `warnings`.
"""
from __future__ import annotations

import os
import re
import shutil
import tempfile
from pathlib import Path

from . import config
from .security_core import core

WORK_PREFIX = "nfs_test_v3_"


def new_work_dir() -> Path:
    base = Path(tempfile.gettempdir())
    return Path(tempfile.mkdtemp(prefix=WORK_PREFIX, dir=base))


def harden_xml_text(text: str) -> str:
    """Apply the three NV rules to the UMS9117.xml text."""
    # 1) Calibration (ID=2): Continue check="0" -> "1"
    text = re.sub(r'(<File\b[^>]*\bID="2"[^>]*?)check="0"', r'\1check="1"', text)
    # 2) GSM_Agc_Cali (ID=4): backup="1" -> "0"
    text = re.sub(r'(<File\b[^>]*\bID="4"[^>]*?)backup="1"', r'\1backup="0"', text)
    # 3) <File id="NV"><Size>0x... -> 0x0
    text = re.sub(r'(<File\b[^>]*\bid="NV"[^>]*>\s*<Size>)[^<]*',
                  r'\g<1>0x0', text, flags=re.IGNORECASE)
    return text


def harden_umx9117(xml_path: Path) -> bool:
    """Apply the three NV rules to a UMS9117.xml file. True if changed."""
    try:
        text = xml_path.read_text(encoding="utf-8", errors="ignore")
    except OSError:
        return False
    original = text
    text = harden_xml_text(text)

    if text != original:
        try:
            xml_path.write_text(text, encoding="utf-8")
            return True
        except OSError:
            return False
    return False


def resolve_vault(model_cfg: dict) -> Path:
    base = model_cfg.get("base_pac") or ""
    stem = Path(base).stem
    vault = config.FIRMWARE_DIR / f"{stem}.nfs2"
    if vault.exists():
        return vault
    raw = config.FIRMWARE_DIR / base
    if raw.exists():
        return raw
    raise FileNotFoundError(f"לא נמצאה גירסת בסיס עבור {model_cfg.get('name', stem)}")


def prepare_work_dir(loader_tools: Path, work: Path) -> Path:
    """Give the loader a private ImageFiles folder so builds never collide."""
    images = work / "ImageFiles"
    src = loader_tools / "ImageFiles"
    if src.exists():
        shutil.copytree(src, images, dirs_exist_ok=True)
    for sub in ("Log", "Setting"):
        target = work / sub
        target.mkdir(parents=True, exist_ok=True)
        s = loader_tools / sub
        if s.exists():
            shutil.copytree(s, target, dirs_exist_ok=True)
    return images


class BuildError(Exception):
    """User-facing build failure."""


IMAGES_ROOT = config.TOOLS_DIR / "ImageFiles"


def list_sources() -> list[dict]:
    """Every base firmware the user can build from."""
    out: list[dict] = []
    if config.FIRMWARE_DIR.exists():
        for item in sorted(config.FIRMWARE_DIR.iterdir()):
            suffix = item.suffix.lower()
            if suffix not in (".nfs2", ".pac") or not item.is_file():
                continue
            family = "2024" if "2024" in item.name else ("2020" if "2020" in item.name else "")
            out.append({
                "id": f"vault:{item.stem}",
                "kind": "vault" if suffix == ".nfs2" else "pac",
                "name": item.name,
                "family": family,
                "size": item.stat().st_size,
            })
    if IMAGES_ROOT.exists():
        for folder in sorted(IMAGES_ROOT.glob("_DLFiles_*")):
            total = 0
            for item in folder.glob("*"):
                if item.is_file():
                    try:
                        total += item.stat().st_size
                    except OSError:
                        pass
            out.append({
                "id": f"images:{folder.name}",
                "kind": "images",
                "name": folder.name,
                "family": "",
                "size": total,
                "ready": (folder / "FileList.ini").exists(),
            })
    return out


def _parse_filelist(ini: Path) -> list[tuple[str, bool, str, int, int]]:
    rows = []
    for line in ini.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = line.strip()
        if not line or line.startswith("[") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        parts = value.split("@")
        used = parts[0].strip() == "1"
        name = parts[1].strip() if len(parts) > 1 else ""
        try:
            size = int(parts[2], 16) if len(parts) > 2 and parts[2].strip() else 0
            addr = int(parts[3], 16) if len(parts) > 3 and parts[3].strip() else 0
        except ValueError:
            size = addr = 0
        rows.append((key.strip(), used, name, size, addr))
    return rows


def pack_from_images(folder: Path, out_path: Path) -> Path:
    """Build a PAC container from an ImageFiles folder (patches applied)."""
    from . import pac_container as pc

    ini = folder / "FileList.ini"
    if not ini.exists():
        raise BuildError(f"אין FileList.ini בתיקייה {folder.name}")

    version = "BP_R1.0.0"
    pack_info = folder / "PackInfo.csv"
    if pack_info.exists():
        for line in pack_info.read_text(encoding="utf-8", errors="ignore").splitlines():
            if line.lower().startswith("acversion"):
                version = line.split(",", 1)[1].strip() or version
                break

    pkg = pc.PacPackage(version=version, product="PAC_UMS9117",
                        firmware="NFS_REBUILD", alias="NFS")
    for file_id, used, name, size, addr in _parse_filelist(ini):
        if not name:
            pkg.entries.append(pc.PacEntry(file_id=file_id, type=pc.TYPE_OP, flash_use=0))
            continue
        src = folder / name
        if not src.exists():
            pkg.entries.append(pc.PacEntry(file_id=file_id, type=pc.TYPE_OP, flash_use=0))
            continue
        blob = src.read_bytes()
        if name.lower().endswith(".xml"):
            blob = harden_xml_text(blob.decode("utf-8", "ignore")).encode("utf-8")
            etype = pc.TYPE_XML
        else:
            etype = pc.TYPE_FDL if file_id.upper() in ("FDL", "FDL2") else pc.TYPE_FILE
        pkg.entries.append(pc.PacEntry(file_id=file_id, name=name, data=blob, type=etype,
                                       flash_use=1 if used else 0,
                                       addr=[addr] if addr else []))

    for xml in folder.glob("*.xml"):
        if any(e.name == xml.name for e in pkg.entries):
            continue
        blob = harden_xml_text(xml.read_text(encoding="utf-8", errors="ignore")).encode("utf-8")
        pkg.entries.append(pc.PacEntry(file_id=xml.stem.upper(), name=xml.name,
                                       data=blob, type=pc.TYPE_XML, flash_use=1))

    pc.write_pac(pkg, out_path)
    problems = pc.verify_pac(out_path)
    if problems:
        raise BuildError("קובץ הקושחה שנבנה לא תקין: " + "; ".join(problems))
    return out_path


def apply_text_overrides_to_pac(pac_path: Path, overrides: dict) -> tuple[int, list[str]]:
    """Apply Hebrew text edits to every MMIRes entry inside a PAC file."""
    if not overrides:
        return 0, []
    from . import pac_container as pc
    from . import sres as _sres
    import tempfile
    pac_path = Path(pac_path)
    pkg = pc.read_pac(pac_path)
    applied_total = 0
    warnings: list[str] = []
    changed = False
    for entry in pkg.entries:
        if not entry.data:
            continue
        name = (entry.name or "").lower()
        fid = (entry.file_id or "").lower()
        if "mmi_res" not in name and "mmi_res" not in fid:
            continue
        tmp = Path(tempfile.mktemp(suffix=".bin"))
        try:
            tmp.write_bytes(entry.data)
            applied, wns = _sres.apply_text_overrides(tmp, overrides)
            applied_total += applied
            warnings.extend(wns)
            entry.data = tmp.read_bytes()
            changed = True
        except Exception as exc:
            warnings.append(f"עריכות טקסטים לא הוטמעו: {exc}")
        finally:
            try:
                tmp.unlink(missing_ok=True)
            except OSError:
                pass
    if changed:
        pc.write_pac(pkg, pac_path)
    if applied_total == 0 and overrides:
        warnings.append("עריכות טקסטים לא הוטמעו (לא נמצאו התאמות).")
    return applied_total, warnings


def resolve_source(source_id: str) -> tuple[str, Path]:
    if not source_id:
        raise BuildError("בחר מקור קושחה לפני הבנייה.")
    kind, _, name = source_id.partition(":")
    if kind == "images":
        folder = IMAGES_ROOT / name
        if not folder.exists():
            raise BuildError("חבילת התמונות לא נמצאה.")
        return "images", folder
    if kind == "vault":
        for suffix in (".nfs2", ".pac"):
            candidate = config.FIRMWARE_DIR / f"{name}{suffix}"
            if candidate.exists():
                return kind, candidate
    raise BuildError("מקור הקושחה לא נמצא.")


def build(model_cfg: dict, features: dict, cfg: dict, loader_tools: Path,
          save_copy_only: bool = False) -> dict:
    source_id = cfg.get("source_id", "")
    if source_id:
        kind, source = resolve_source(source_id)
    else:
        # No source chosen: build offline from the bundled ImageFiles (no vault key needed).
        imgs = sorted((config.TOOLS_DIR / "ImageFiles").glob("_DLFiles_*"))
        if not imgs:
            raise BuildError("אין חבילת קושחה זמינה (ImageFiles).")
        kind, source = "images", imgs[0]

    work = new_work_dir()
    pac_path = work / f"{model_cfg['id']}.pac"

    if kind == "images":
        pack_from_images(source, pac_path)
        pac_bytes = pac_path.read_bytes()
    elif source.suffix.lower() == ".pac":
        pac_bytes = source.read_bytes()
        pac_path.write_bytes(pac_bytes)
    else:
        pac_bytes = core.decrypt_vault(source, allow_dev_pac=False)
        pac_path.write_bytes(pac_bytes)

    prepare_work_dir(loader_tools, work)
    hardened = []
    for xml in (work / "ImageFiles").rglob("*.xml"):
        if harden_umx9117(xml):
            hardened.append(xml.name)

    warnings: list[str] = []
    active = [k for k, v in (features or {}).items() if v]
    if active:
        warnings.append(
            "הערות: אייקונים מותאמים אישית ( google/samsung) לא נתמכים בדגמי 2020 — "
            "נעשה שימוש בסמלים המקוריים."
        )

    # Apply Hebrew text edits to MMIRes (best-effort in-place).
    text_overrides = cfg.get("text_overrides") or {}
    if text_overrides:
        try:
            applied_total, wns = apply_text_overrides_to_pac(pac_path, text_overrides)
            warnings.extend(wns)
            if applied_total:
                warnings.append(f"הוטמעו {applied_total} עריכות טקסט ב-MMIRes (הוכנסו לקובץ הקושחה).")
            else:
                warnings.append("עריכות טקסטים לא הוטמעו (לא נמצאו התאמות).")
        except Exception as exc:
            warnings.append(f"עריכות טקסטים לא הוטמעו: {exc}")
        # keep the loader's own copy in sync (best-effort)
        for mmi in (work / "ImageFiles").rglob("mmi_res_*.bin"):
            try:
                from . import sres as _sres
                _sres.apply_text_overrides(mmi, text_overrides)
            except Exception:
                pass
    if str(model_cfg.get("family", "")).startswith("2020") and cfg.get("icon_pack") not in (None, "", "original"):
        cfg["icon_pack"] = "original"
        warnings.append("סמלי גוגל/סמסונג לא נתמכים בדגמי 2020 — נעשה שימוש בסמלים המקוריים.")
    if cfg.get("wallpaper_id") not in (None, "", "original", "custom"):
        warnings.append(" וולפייפר לא הוטמע (משבצת לא זוהתה).")
    # boot_anim / icons handled above with detailed status
    # Apply custom media (wallpaper / boot anim) to the PAC's MMIRes entries.
    try:
        from . import media_embed as _me
        applied_media, media_warnings = _me.apply_custom_media_to_pac(pac_path, cfg)
        warnings.extend(media_warnings)
        if applied_media:
            warnings.append(f"הוטמעו {applied_media} שינויי מדיה (וולפייפר/אנימציית אתחול) ב-MMIRes.")
    except Exception as exc:
        warnings.append(f" שינויי מדיה לא הוטמעו: {exc}")
    # keep the loader's own mmi_res copy in sync (best-effort, wallpaper only)
    if cfg.get("custom_wallpaper_path") and cfg.get("wallpaper_id") == "custom":
        for mmi in (work / "ImageFiles").rglob("mmi_res_*.bin"):
            try:
                from . import media_embed as _me
                new_data, _ = _me.apply_wallpaper(mmi.read_bytes(), cfg["custom_wallpaper_path"])
                if new_data:
                    mmi.write_bytes(new_data)
            except Exception:
                pass

    if (features.get("cloud_apps") or features.get("cloud_phone")) and not model_cfg.get("has_cloud_phone", True):
        warnings.append("Cloud Phone קיים רק בגרסאות 2024 — לא נוסף לדגם הזה.")

    return {
        "ok": True,
        "pac_path": pac_path,
        "work_dir": work,
        "sql": None,
        "hardened": hardened,
        "warnings": warnings,
    }


def wipe_pac(pac_path: Path, work_dir: Path) -> None:
    """Overwrite the header and delete the temporary PAC (the original did this)."""
    try:
        if pac_path.exists():
            size = pac_path.stat().st_size
            with open(pac_path, "r+b") as fh:
                fh.write(os.urandom(min(64 * 1024, size)))
                fh.flush()
                os.fsync(fh.fileno())
            pac_path.unlink(missing_ok=True)
    except OSError:
        pass
    try:
        shutil.rmtree(work_dir, ignore_errors=True)
    except OSError:
        pass
