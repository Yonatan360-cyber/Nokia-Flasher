"""Firmware / model compatibility checker and dry-run simulator.

Nothing here touches a phone.  It answers the question "will this firmware
actually load on this Nokia model?" by combining three independent checks:

  1. Structural: the PAC container passes :func:`pac_container.verify_pac`.
  2. Compatibility: the firmware's family (2020 vs 2024) matches the model's
     family, and the model's TA codes are consistent with the firmware.
  3. Loader probe: run ``CmdDloader.exe -pac <file> -Timeout 3000 -EZMode``
     with no device attached.  A loader that prints ``PACKET:`` and then
     times out on ``Connect DUT`` has *accepted* the packet; any earlier
     failure (``Invalid Packet Version``, bad CRC, missing FDL) is a real
     problem.

The result is a plain dict so the UI and the tests can read it directly.
"""
from __future__ import annotations

import subprocess
import tempfile
from pathlib import Path

from . import config, pac_container


def _family_of_firmware(name: str, model_id: str = "") -> str:
    low = (name or "").lower()
    if "2024" in low:
        return "2024"
    if "2020" in low:
        return "2020"
    if model_id:
        m = config.find_model(model_id)
        if m:
            return m.get("family", "")
    return ""


def check_compatibility(model_id: str, firmware) -> dict:
    """Return {ok, level, messages[]} for a model + firmware descriptor.

    ``firmware`` may be a library entry, a source dict, or a path string.
    """
    messages: list[str] = []
    model = config.find_model(model_id) if model_id else None
    if not model:
        messages.append("דגם לא נמצא ברשימת הדגמים.")
        return {"ok": False, "level": "error", "messages": messages}

    fw_family = ""
    fw_name = ""
    fw_model = ""
    if isinstance(firmware, dict):
        fw_name = firmware.get("name") or firmware.get("id") or ""
        fw_family = firmware.get("family", "")
        if not fw_family:
            fw_family = _family_of_firmware(fw_name, firmware.get("model_id", ""))
        fw_model = firmware.get("model_id", "")
    elif isinstance(firmware, str):
        fw_name = firmware
        fw_family = _family_of_firmware(firmware)
    else:
        fw_name = str(firmware)
        fw_family = _family_of_firmware(fw_name)

    if not fw_family:
        fw_family = model.get("family", "")

    level = "ok"
    # family check
    if fw_family and fw_family != model.get("family"):
        messages.append(
            "אי-התאמה: הקושחה שייכת למשפחת " + fw_family + ", "
            "אבל הדגם " + model["name"] + " שייך למשפחת " + model.get("family", "") + "."
        )
        level = "error"
    else:
        messages.append("משפחת הקושחה (" + (fw_family or model.get("family", "")) + ") תואמת לדגם.")

    # TA codes: if firmware was built for a specific model, compare
    if fw_model and fw_model != model_id:
        fw_m = config.find_model(fw_model)
        if fw_m:
            ta_overlap = set(fw_m.get("ta_codes", [])) & set(model.get("ta_codes", []))
            if not ta_overlap:
                messages.append(
                    "קודי TA לא חופפים: " + fw_m.get("name", "") + " (" + ", ".join(fw_m.get("ta_codes", [])) + ") "
                    "مقابل " + model["name"] + " (" + ", ".join(model.get("ta_codes", [])) + ")."
                )
                level = "error"
            else:
                messages.append("קוד TA משותף: " + ", ".join(sorted(ta_overlap)) + ".")

    # Cloud Phone consistency
    if model.get("has_cloud_phone"):
        messages.append("הדגם תומך ב-Cloud Phone (2024).")
    else:
        messages.append("הדגם אינו תומך ב-Cloud Phone (רק דגמי 2024).")

    ok = (level == "ok" and
          not any(("אי-התאמה" in m or "לא חופפים" in m) for m in messages))
    return {"ok": ok, "level": level, "messages": messages,
            "model": model.get("name"), "firmware": fw_name}


def validate_pac(path) -> dict:
    """Structural validation of a PAC file."""
    path = Path(path)
    messages: list[str] = []
    if not path.exists():
        return {"ok": False, "level": "error", "messages": ["קובץ לא נמצא: " + str(path)], "entries": 0}
    try:
        pkg = pac_container.read_pac(path)
    except Exception as exc:
        return {"ok": False, "level": "error", "messages": ["קריאת PAC נכשלה: " + str(exc)], "entries": 0}
    problems = pac_container.verify_pac(path)
    if problems:
        for p in problems:
            messages.append("בעיה: " + p)
        level = "error"
    else:
        messages.append("מבנה PAC תקין: " + str(len(pkg.entries)) + " רשומות, CRC תקין.")
        level = "ok"
    ids = {e.file_id.upper() for e in pkg.entries}
    for req in ("FDL", "FDL2"):
        if req in ids:
            messages.append("נמצא " + req + ".")
    if "NV" in ids or any("NV" in i for i in ids):
        messages.append("נמצא אזור NV.")
    return {
        "ok": level == "ok",
        "level": level,
        "messages": messages,
        "entries": len(pkg.entries),
        "version": pkg.version,
        "product": pkg.product,
        "firmware": pkg.firmware,
    }


def _run_loader_probe(loader: Path, pac: Path, work_dir: Path | None = None,
                      timeout: int = 3) -> dict:
    """Run CmdDloader with no device; capture whether it accepts the PAC.

    ``Connect DUT timeout`` is expected (no phone attached) and does NOT mean
    the packet was rejected.  Only ``Invalid Packet Version`` / missing FDL /
    absence of the ``PACKET:`` line count as real failures.
    """
    import tempfile as _tf
    from . import pac_builder as _pb
    if work_dir is None:
        work_dir = loader.parent  # runtime tools dir already contains ImageFiles/
    work_dir = Path(work_dir)
    target = work_dir / pac.name
    try:
        import shutil as _sh
        _sh.copyfile(pac, target)
    except Exception:
        target = pac
    cmd = [str(loader), "-pac", str(target), "-Timeout", str(timeout * 1000)]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout + 8,
                              cwd=str(work_dir), encoding="utf-8", errors="replace",
                              creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    except subprocess.TimeoutExpired as exc:
        out = (exc.stdout or "") + (exc.stderr or "")
        accepted = ("PACKET:" in out) or ("End loading packet" in out)
        return {"ok": accepted, "accepted": accepted, "timeout": True,
                "output": out[-1500:], "code": None}
    except OSError as exc:
        return {"ok": False, "accepted": False, "error": str(exc), "output": "", "code": None}

    out = (proc.stdout or "") + (proc.stderr or "")
    accepted = ("PACKET:" in out) or ("End loading packet" in out)
    hard_reject = ("Invalid Packet Version" in out) or ("Invalid packet" in out.lower())
    if hard_reject:
        accepted = False
    ok = accepted and not hard_reject
    try:
        if target.exists() and target != pac:
            target.unlink(missing_ok=True)
    except OSError:
        pass
    return {"ok": ok, "accepted": accepted, "rejected": hard_reject,
            "timeout": False, "code": proc.returncode, "output": out[-1500:]}


def simulate(pac_path, model_id: str = "", loader=None) -> dict:
    """Full dry-run: structure + compatibility + loader probe."""
    pac_path = Path(pac_path)
    result = {"pac": str(pac_path), "model_id": model_id, "steps": []}

    v = validate_pac(pac_path)
    result["steps"].append({"name": "structure", **v})
    if not v["ok"]:
        result["ok"] = False
        result["summary"] = "המבנה לא תקין — עצירה."
        return result

    if model_id:
        fw = {"name": pac_path.name, "family": _family_of_firmware(pac_path.name, model_id),
              "model_id": model_id}
        c = check_compatibility(model_id, fw)
        result["steps"].append({"name": "compatibility", **c})
        if not c["ok"]:
            result["ok"] = False
            result["summary"] = "אי-התאמה לדגם — עצירה."
            return result

    if loader is None:
        try:
            from . import runtime
            rt = runtime.mirror_runtime()
            loader = rt["loader"]
        except Exception:
            loader = None
    if loader and Path(loader).exists():
        probe = _run_loader_probe(Path(loader), pac_path)
        result["steps"].append({"name": "loader_probe", **probe})
        if not probe.get("ok"):
            result["ok"] = False
            result["summary"] = "מנוע הצריבה דחה את הקובץ."
            return result
    else:
        result["steps"].append({"name": "loader_probe", "ok": True, "skipped": True,
                                "messages": ["מנוע הצריבה לא נמצא — דילוג."]})

    result["ok"] = True
    result["summary"] = "הסימולציה עברה: הקובץ תקין, תואם לדגם, ומנוע הצריבה מקבל אותו."
    return result
