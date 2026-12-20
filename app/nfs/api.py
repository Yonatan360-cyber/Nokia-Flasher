"""The JS API exposed to the recovered frontend (window.pywebview.api.*)."""
from __future__ import annotations

import json
import os
import shutil
import threading
import time
import webbrowser
from pathlib import Path

from . import (config, compat, driver_manager, image_utils, library, pac_builder,
               pac_container, remote_guard, runtime, sres)
from .flasher import NokiaFlasher
from .security_core import VaultError, core

try:  # pywebview is imported lazily so the module can be tested headless
    import webview
except Exception:  # pragma: no cover
    webview = None


def _normalize_file_types(file_types):
    """Convert any caller format (str, list, tuple, Windows-style 'desc|*.ext')
    into the tuple of pywebview filter strings."""
    if file_types is None:
        return ()
    if isinstance(file_types, str):
        file_types = (file_types,)
    out = []
    for item in file_types:
        if not isinstance(item, str):
            item = str(item)
        # Old Windows filter form: "desc (*.ext)|*.ext;*.ext2"
        if "|" in item:
            item = item.split("|")[0].strip()
        item = item.strip()
        if item:
            out.append(item)
    return tuple(out)


def _file_dialog(window, kind: str, file_types, save_filename: str | None = None):
    if window is None or webview is None:
        return None
    dialog = getattr(webview, "FileDialog", None) or webview
    mapping = {
        "open": getattr(dialog, "OPEN", None) or getattr(webview, "OPEN_DIALOG", None),
        "save": getattr(dialog, "SAVE", None) or getattr(webview, "SAVE_DIALOG", None),
    }
    ftypes = _normalize_file_types(file_types)
    try:
        if kind == "save":
            return window.create_file_dialog(mapping["save"], save_filename=save_filename,
                                             file_types=ftypes)
        return window.create_file_dialog(mapping["open"], allow_multiple=False,
                                         file_types=ftypes)
    except Exception:
        return None


class Api:
    def __init__(self) -> None:
        self.window = None
        self.flasher = NokiaFlasher(self._emit)
        self._flash_thread: threading.Thread | None = None
        self._last_custom: dict = {}

    # -- plumbing -------------------------------------------------------
    def attach(self, window) -> None:
        self.window = window

    def _emit(self, name: str, payload: dict) -> None:
        if not self.window:
            return
        try:
            args = f"window.onBackendEvent({json.dumps(name)}, {json.dumps(payload, ensure_ascii=True)})"
            self.window.evaluate_js(args)
        except Exception:
            pass

    def on_start(self) -> None:
        """Runs in a worker thread once the window is up."""
        try:
            from . import local_server
            local_server.start()
        except Exception:
            pass
        try:
            runtime.mirror_runtime()
        except Exception:
            pass

    # -- init / status --------------------------------------------------
    def get_init_data(self) -> dict:
        path = config.DATA_DIR / "initdata.json"
        data: dict = {}
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            data = {"app_title": config.APP_NAME, "app_version": config.APP_VERSION,
                    "models": config.load_models().get("models", []),
                    "presets": config.load_models().get("presets", {})}
        data["app_title"] = data.get("app_title") or config.APP_NAME
        data["app_version"] = config.APP_VERSION
        data["readiness"] = driver_manager.readiness()
        for model in data.get("models", []):
            stem = Path(model.get("base_pac", "")).stem
            model["base_pac_ready"] = any(
                (config.FIRMWARE_DIR / name).exists()
                for name in (f"{stem}.nfs2", f"{stem}.pac"))
        return data

    def check_readiness(self) -> dict:
        return driver_manager.readiness()

    def install_driver(self) -> dict:
        return driver_manager.install_driver()

    def get_connected_ports(self) -> list:
        return driver_manager.connected_ports()

    def check_remote_gate(self) -> dict:
        return remote_guard.check_gate()

    # -- window controls -------------------------------------------------
    def open_external_url(self, url: str) -> bool:
        try:
            webbrowser.open(url)
            return True
        except Exception:
            return False

    def close_window(self) -> None:
        if self.window:
            self.window.destroy()

    def minimize_window(self) -> None:
        if self.window:
            self.window.minimize()

    def toggle_maximize(self) -> None:
        if not self.window:
            return
        try:
            if self.window.maximized:
                self.window.restore()
            else:
                self.window.maximize()
        except Exception:
            pass

    # -- texts -----------------------------------------------------------
    def get_firmware_strings(self, model_id: str) -> dict:
        model = config.find_model(model_id) or {}
        # Locate the mmi_res container of this model's firmware family.
        mmi_path = None
        try:
            folder = pac_builder.images_for_family(model.get("family", ""))
            if folder is None:
                folder = pac_builder.images_for_family("2024")
            if folder is not None:
                for cand in sorted(folder.glob("mmi_res_*.bin")):
                    mmi_path = cand
                    break
        except OSError:
            mmi_path = None
        if mmi_path is None or not mmi_path.exists():
            return {"ok": False, "family": model.get("family", ""), "count": 0,
                    "items": [], "error": "קובץ MMIRes לא נמצא."}
        try:
            items = sres.extract_strings(mmi_path)
        except Exception as exc:
            return {"ok": False, "family": model.get("family", ""), "count": 0,
                    "items": [], "error": str(exc)}
        return {"ok": True, "family": model.get("family", ""),
                "count": len(items), "items": items}

    # -- file pickers ----------------------------------------------------
    def select_custom_wallpaper(self) -> dict:
        files = _file_dialog(self.window, "open", image_utils.IMAGE_TYPES)
        if not files:
            return {"ok": False, "cancelled": True}
        path = files[0] if isinstance(files, (list, tuple)) else files
        try:
            return {"ok": True, "path": str(path), "name": Path(path).name,
                    "preview_uri": image_utils.make_preview_uri(path, image_utils.WALLPAPER_SIZE)}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def select_custom_icon(self, icon_key: str) -> dict:
        files = _file_dialog(self.window, "open", image_utils.ICON_TYPES)
        if not files:
            return {"ok": False, "cancelled": True}
        path = files[0] if isinstance(files, (list, tuple)) else files
        try:
            uri = image_utils.make_preview_uri(path, image_utils.ICON_SIZE)
            self._last_custom[icon_key] = {"path": str(path), "name": Path(path).name}
            return {"ok": True, "path": str(path), "name": Path(path).name,
                    "preview_uri": uri}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def select_custom_boot_anim(self) -> dict:
        files = _file_dialog(self.window, "open", image_utils.GIF_TYPES)
        if not files:
            return {"ok": False, "cancelled": True}
        path = files[0] if isinstance(files, (list, tuple)) else files
        try:
            return {"ok": True, "path": str(path), "name": Path(path).name,
                    "preview_uri": image_utils.make_preview_uri(path, image_utils.WALLPAPER_SIZE)}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    # -- profiles --------------------------------------------------------
    def save_profile(self, cfg: dict) -> dict:
        config.PROFILE_DIR.mkdir(parents=True, exist_ok=True)
        default = f"nfs_{cfg.get('model_id', 'profile')}.nfsprofile"
        files = _file_dialog(self.window, "save", "Nokia Flash Studio profile (*.nfsprofile)|*.nfsprofile",
                             save_filename=default)
        if not files:
            return {"ok": False, "cancelled": True}
        path = Path(files if isinstance(files, str) else files[0])
        if path.suffix.lower() != ".nfsprofile":
            path = path.with_suffix(".nfsprofile")
        profile = {
            "schema": "nfs_profile_v1",
            "app_version": config.APP_VERSION,
            "created": int(time.time()),
            **{k: v for k, v in cfg.items() if k in (
                "model_id", "family", "features", "icon_pack", "wallpaper_id",
                "boot_anim_mode", "preserve_contacts", "custom_icons", "text_overrides")},
        }
        try:
            path.write_text(json.dumps(profile, ensure_ascii=False, indent=1), encoding="utf-8")
            return {"ok": True, "name": path.name, "path": str(path)}
        except OSError as exc:
            return {"ok": False, "error": str(exc)}

    def load_profile(self) -> dict:
        files = _file_dialog(self.window, "open", "Nokia Flash Studio profile (*.nfsprofile)|*.nfsprofile")
        if not files:
            return {"ok": False, "cancelled": True}
        path = Path(files if isinstance(files, str) else files[0])
        try:
            return {"ok": True, "profile": json.loads(path.read_text(encoding="utf-8"))}
        except (OSError, ValueError) as exc:
            return {"ok": False, "error": str(exc)}

    # -- build & flash ---------------------------------------------------
    def start_build_and_flash(self, cfg: dict) -> dict:
        if self.flasher.is_running():
            return {"ok": False, "error": "צריבה כבר פועלת."}
        model = config.find_model(cfg.get("model_id"))
        if not model:
            return {"ok": False, "error": "דגם לא נמצא."}
        source_id = cfg.get("source_id") or ""
        if source_id:
            try:
                kind, source = pac_builder.resolve_source(source_id)
            except Exception as exc:
                return {"ok": False, "error": str(exc)}
            if kind == "images":
                src_family = pac_builder._folder_family(source)
                fam = str(model.get("family", "") or "")
                if src_family and fam and src_family != fam:
                    return {"ok": False,
                            "error": f"מקור הקושחה שייך למשפחת {src_family}, אבל הדגם שייך למשפחת {fam}."}
        self._flash_thread = threading.Thread(
            target=self._build_and_flash, args=(model, cfg), daemon=True)
        self._flash_thread.start()
        return {"ok": True}

    def cancel_flash(self) -> dict:
        self.flasher.cancel()
        return {"ok": True}

    def _build_and_flash(self, model: dict, cfg: dict) -> None:
        rt = runtime.mirror_runtime()
        self._emit("flash_event", {"type": "state", "state": "building",
                                   "progress": 1, "label": "בונה ומאמת קובץ גירסה..."})
        try:
            result = pac_builder.build(model, cfg.get("features") or {}, cfg,
                                       Path(rt["tools"]), bool(cfg.get("save_copy_only")))
        except (FileNotFoundError, VaultError) as exc:
            self._emit("flash_event", {"type": "state", "state": "error",
                                       "progress": 0, "label": str(exc)})
            return
        except Exception as exc:
            self._emit("flash_event", {"type": "state", "state": "error", "progress": 0,
                                       "label": f"בניית הקובץ נכשלה: {exc}"})
            return

        for warning in result.get("warnings", []):
            self._emit("flash_event", {"type": "log", "line": "[BUILD] " + warning})

        pac_path: Path = result["pac_path"]
        work_dir: Path = result["work_dir"]

        saved = None
        src_tag = (cfg.get('source_id') or '').split(':')[-1] or f"base{model.get('family', '')}"
        try:
            saved = library.save(pac_path, {
                "name": f"{model['id']}_{src_tag}.pac",
                "model_id": model["id"],
                "family": model.get("family", ""),
                "source": cfg.get("source_id", ""),
                "note": "נשמר אוטומטית לפני צריבה",
            })
            self._emit("flash_event", {"type": "log",
                                       "line": "[LIBRARY] נשמרה עותק לגיבוי: " + saved["name"]})
        except Exception as exc:
            self._emit("flash_event", {"type": "log",
                                       "line": f"[LIBRARY] שמירת הגיבוי נכשלה: {exc}"})

        if cfg.get("save_copy_only"):
            files = _file_dialog(self.window, "save", "Firmware (*.pac)|*.pac",
                                 save_filename=f"{model['id']}.pac")
            if not files:
                pac_builder.wipe_pac(pac_path, work_dir)
                self._emit("flash_event", {"type": "state", "state": "cancelled",
                                           "progress": 0, "label": "השמירה בוטלה."})
                return
            target = Path(files if isinstance(files, str) else files[0])
            try:
                shutil.copyfile(pac_path, target)
            except OSError as exc:
                self._emit("flash_event", {"type": "state", "state": "error",
                                           "progress": 0, "label": f"השמירה נכשלה: {exc}"})
                pac_builder.wipe_pac(pac_path, work_dir)
                return
            pac_builder.wipe_pac(pac_path, work_dir)
            self._emit("flash_event", {"type": "state", "state": "saved_only",
                                       "progress": 100, "label": "הקובץ נשמר.",
                                       "saved_path": str(target)})
            return

        self.flasher.flash(pac_path, work_dir, Path(rt["loader"]),
                           bool(cfg.get("preserve_contacts", True)))
        pac_builder.wipe_pac(pac_path, work_dir)

    # -- firmware library ------------------------------------------------
    def list_firmware_sources(self) -> dict:
        try:
            return {"ok": True, "sources": pac_builder.list_sources()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def list_firmware_library(self) -> dict:
        try:
            return {"ok": True, "items": library.entries()}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def import_firmware_file(self) -> dict:
        files = _file_dialog(self.window, "open", "Firmware (*.pac;*.nfs2)|*.pac;*.nfs2")
        if not files:
            return {"ok": False, "cancelled": True}
        path = Path(files if isinstance(files, str) else files[0])
        try:
            name = path.name
            source_path = path
            if path.suffix.lower() == ".nfs2":
                # Encrypted NFS2 vault: the loader can only flash an open PAC.
                blob = core.decrypt_vault(path, allow_dev_pac=False)
                tmp = pac_builder.new_work_dir() / (path.stem + ".pac")
                tmp.write_bytes(blob)
                pac_container.read_pac(tmp)
                record = library.save(tmp, {"name": path.stem + ".pac", "source": str(path),
                                            "note": name})
                tmp.unlink(missing_ok=True)
                return {"ok": True, "item": record}
            pkg = pac_container.read_pac(path)
            name = pkg.product or path.stem
            problems = pac_container.verify_pac(path)
            if problems:
                return {"ok": False, "error": "הקובץ לא תקין: " + "; ".join(problems)}
            record = library.save(source_path, {"name": path.name, "source": str(path), "note": name})
            return {"ok": True, "item": record}
        except VaultError:
            return {"ok": False,
                    "error": "זו כספת NFS2 מוצפנת. אי אפשר לפענח אותה במצב לא מקוון — הורד קובץ PAC פתוח."}
        except Exception as exc:
            return {"ok": False, "error": f"הקובץ לא תקין: {exc}"}

    def build_firmware(self, source_id: str, model_id: str = "") -> dict:
        model = config.find_model(model_id) or {"id": model_id or "custom", "family": ""}
        try:
            rt = runtime.mirror_runtime()
            result = pac_builder.build(model, {}, {"source_id": source_id}, Path(rt["tools"]))
            kind, src_path = pac_builder.resolve_source(source_id)
            src_family = pac_builder._folder_family(src_path) if kind == "images" else model.get("family", "")
            save_name = f"base_{src_family}.pac" if src_family else f"{source_id.split(':')[-1]}.pac"
            record = library.save(result["pac_path"], {
                "name": save_name,
                "model_id": model.get("id", ""),
                "family": model.get("family", ""),
                "source": source_id,
                "note": "נבנה מהתוכנה",
            })
            pac_builder.wipe_pac(result["pac_path"], result["work_dir"])
            return {"ok": True, "item": record}
        except (pac_builder.BuildError, VaultError) as exc:
            return {"ok": False, "error": str(exc)}
        except Exception as exc:
            return {"ok": False, "error": f"הבנייה נכשלה: {exc}"}

    def delete_firmware(self, entry_id: str) -> dict:
        return {"ok": library.delete(entry_id)}

    def flash_firmware(self, entry_id: str) -> dict:
        if self.flasher.is_running():
            return {"ok": False, "error": "צריבה כבר פועלת."}
        pac = library.path_of(entry_id)
        if not pac:
            return {"ok": False, "error": "הקושחה לא נמצאה בספרייה."}
        threading.Thread(target=self._flash_library_pac, args=(pac,), daemon=True).start()
        return {"ok": True}

    def _flash_library_pac(self, pac: Path) -> None:
        rt = runtime.mirror_runtime()
        work = pac_builder.new_work_dir()
        pac_builder.prepare_work_dir(Path(rt["tools"]), work)
        target = work / pac.name
        shutil.copyfile(pac, target)
        self.flasher.flash(target, work, Path(rt["loader"]), True)
        pac_builder.wipe_pac(target, work)

    def check_compatibility(self, model_id: str, entry_id: str = "") -> dict:
        """Check whether a saved firmware matches a model."""
        fw = None
        if entry_id:
            pac = library.path_of(entry_id)
            if pac:
                fw = {"name": pac.name, "family": compat._family_of_firmware(pac.name, model_id),
                      "model_id": model_id}
        if fw is None:
            # try sources
            for src in pac_builder.list_sources():
                if src.get("id") == entry_id:
                    fw = src
                    break
        if fw is None:
            fw = {"name": entry_id or "", "family": "", "model_id": ""}
        try:
            return {"ok": True, "result": compat.check_compatibility(model_id, fw)}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def validate_pac_file(self, path: str = "") -> dict:
        """Structural validation of a PAC file on disk."""
        try:
            return {"ok": True, "result": compat.validate_pac(path)}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def simulate_firmware(self, entry_id: str, model_id: str = "") -> dict:
        """Dry-run a saved firmware against a model (no phone)."""
        pac = library.path_of(entry_id)
        if not pac:
            # maybe a source path
            try:
                kind, src = pac_builder.resolve_source(entry_id)
                if kind == "images":
                    return {"ok": False, "error": "סימולציה זמינה רק לקבצי PAC, לא לחבילות תמונות."}
                pac = src
            except Exception as exc:
                return {"ok": False, "error": str(exc)}
        if not pac or not Path(pac).exists():
            return {"ok": False, "error": "הקושחה לא נמצאה."}
        try:
            rt = runtime.mirror_runtime()
            loader = rt["loader"]
        except Exception:
            loader = None
        try:
            result = compat.simulate(pac, model_id, loader)
            return {"ok": True, "result": result}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def backup_from_phone(self) -> dict:
        """The loader can only read NV/calibration back, not the full flash."""
        return {
            "ok": False,
            "error": ("מנוע הצריבה יודע לקרוא מהמכשיר רק את אזור ה-NV והכיול "
                      "(-ReadNV), ולא את כל הקושחה. גיבוי מלא דורש כלי קריאת פלאש נפרד."),
        }

    # -- auto update -----------------------------------------------------
    def start_auto_update(self, info: dict) -> dict:
        if self._flash_thread and self._flash_thread.is_alive():
            return {"ok": False, "error": "נא להמתין לסיום הצריבה."}
        threading.Thread(target=self._download_update, args=(info or {},), daemon=True).start()
        return {"ok": True}

    def _download_update(self, info: dict) -> None:
        url = info.get("download_url") or config.UPDATE_URL
        self._emit("update_progress", {"pct": 0, "text": "מוריד עדכון..."})
        tmp = Path(os.environ.get("TEMP", ".")) / "NokiaFlashStudio.new.exe"
        try:
            import urllib.request
            with urllib.request.urlopen(url, timeout=20) as resp, open(tmp, "wb") as out:
                total = int(resp.headers.get("Content-Length") or 0)
                done = 0
                while True:
                    chunk = resp.read(262144)
                    if not chunk:
                        break
                    out.write(chunk)
                    done += len(chunk)
                    if total:
                        self._emit("update_progress", {
                            "pct": int(done * 100 / total),
                            "text": f"מוריד עדכון... {done // 1048576}MB / {total // 1048576}MB"})
            blob = tmp.read_bytes()
            if blob[:2] != b"MZ" or len(blob) < 10 * 1024 * 1024:
                raise ValueError("הקובץ שהורד אינו תקין.")
        except Exception as exc:
            self._emit("update_complete", {"ok": False, "message": f"העדכון נכשל: {exc}"})
            return
        target = Path(os.environ.get("NFS_EXE_PATH") or __file__)
        self._emit("update_complete", {
            "ok": True,
            "message": f"העדכון הורד בהצלחה אל {tmp}. סגור את התוכנה והחלף את קובץ ההפעלה.",
        })
