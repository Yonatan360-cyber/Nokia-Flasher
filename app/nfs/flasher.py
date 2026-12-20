"""Runs CmdDloader.exe and turns its console output into UI events."""
from __future__ import annotations

import re
import subprocess
import threading
import time
from pathlib import Path

_PCT = re.compile(r"(\d{1,3})\s*%")
_IMEI = re.compile(r"IMEI[^0-9A-Fa-f]*([0-9A-Fa-f]{14,16})")
_DUT_COUNTDOWN = re.compile(r"Please connect the DUT in\s*(\d+)\s*s", re.IGNORECASE)
_DUT_TIMEOUT = re.compile(r"Connect DUT timeout", re.IGNORECASE)
_DOWNLOAD_RESULT = re.compile(r"Download Result\s*=\s*(\w+)", re.IGNORECASE)
_PASS = re.compile(r"\b(pass|success|done|finished)\b", re.IGNORECASE)
_FAIL = re.compile(r"\b(fail|failed|error|timeout)\b", re.IGNORECASE)

STAGE_LABELS = {
    "building": "בונה ומאמת קובץ גירסה מותאם אישית...",
    "loading_pac": "טוען קובץ גירסה...",
    "waiting_device": "ממתין לחיבור הנוקיה בכבל USB...",
    "connected": "המכשיר זוהה",
    "flashing": "צורב גירסה...",
    "success": "הצריבה הושלמה בהצלחה!",
    "error": "הצריבה נכשלה.",
    "cancelled": "הצריבה בוטלה.",
}


class NokiaFlasher:
    def __init__(self, emit) -> None:
        self._emit = emit              # callable(event_name, payload)
        self._proc: subprocess.Popen | None = None
        self._lock = threading.Lock()
        self._cancel = threading.Event()
        self.imei = ""

    # ------------------------------------------------------------------
    def is_running(self) -> bool:
        with self._lock:
            return self._proc is not None and self._proc.poll() is None

    def cancel(self) -> None:
        self._cancel.set()
        with self._lock:
            proc = self._proc
        if proc and proc.poll() is None:
            try:
                subprocess.run(["taskkill", "/PID", str(proc.pid), "/T", "/F"],
                               capture_output=True,
                               creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
            except OSError:
                pass

    # ------------------------------------------------------------------
    def _state(self, state: str, progress: int, label: str | None = None, **extra) -> None:
        payload = {"type": "state", "state": state, "progress": progress,
                   "label": label if label is not None else STAGE_LABELS.get(state, state)}
        payload.update({k: v for k, v in extra.items() if v})
        self._emit("flash_event", payload)

    def _log(self, line: str) -> None:
        self._emit("flash_event", {"type": "log", "line": line})

    # ------------------------------------------------------------------
    def flash(self, pac_path: Path, work_dir: Path, loader: Path,
              preserve_contacts: bool = True) -> dict:
        self._cancel.clear()
        started = time.time()
        cmd = [str(loader), "-pac", str(pac_path), "-Timeout", "300000", "-Reset"]
        if not preserve_contacts:
            cmd.append("-EraseUserNV")

        self._log("[FLASH] " + " ".join(f'"{c}"' if " " in c else c for c in cmd))
        self._state("loading_pac", 2)

        creation = getattr(subprocess, "CREATE_NO_WINDOW", 0)
        try:
            proc = subprocess.Popen(cmd, cwd=str(work_dir),
                                    stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                    text=True, bufsize=1, encoding="utf-8",
                                    errors="replace", creationflags=creation)
        except OSError as exc:
            self._state("error", 0, f"לא ניתן להפעיל את מנוע הצריבה: {exc}")
            return {"ok": False, "error": str(exc)}

        with self._lock:
            self._proc = proc

        progress = 2
        phase = "loading"          # loading -> waiting -> flashing
        saw_timeout = False
        download_result = None
        try:
            assert proc.stdout is not None
            for raw in proc.stdout:
                if self._cancel.is_set():
                    break
                line = raw.rstrip()
                if not line:
                    continue
                self._log(line)

                m = _IMEI.search(line)
                if m:
                    self.imei = m.group(1)

                # DUT connection countdown: "Please connect the DUT in Ns"
                cm = _DUT_COUNTDOWN.search(line)
                if cm:
                    phase = "waiting"
                    secs = int(cm.group(1))
                    label = f"ממתין לחיבור הנוקיה בכבל USB ({secs} שניות)..."
                    self._state("waiting_device", progress, label=label)
                    continue

                # DUT timeout -> clear error
                if _DUT_TIMEOUT.search(line):
                    saw_timeout = True
                    self._state("error", progress,
                                label="המכשיר לא זוהה. חבר את הנוקיה בכבל USB והפעל את הצריבה מחדש.")
                    continue

                # Download result
                drm = _DOWNLOAD_RESULT.search(line)
                if drm:
                    download_result = drm.group(1).lower()
                    continue

                # Loading packet progress
                if "Loading packet progress" in line:
                    pct = _PCT.search(line)
                    if pct:
                        progress = max(progress, min(99, int(pct.group(1))))
                        if phase == "loading":
                            self._state("loading_pac", progress)
                    continue

                # Generic percentage (flashing phase)
                pct = _PCT.search(line)
                if pct and phase in ("waiting", "flashing"):
                    phase = "flashing"
                    progress = max(progress, min(99, int(pct.group(1))))
                    self._state("connected" if progress < 5 else "flashing", progress)
                    continue

                if _FAIL.search(line) and not _PASS.search(line) and phase != "waiting":
                    self._log("[FLASH] שורה חשודה: " + line)

            proc.wait(timeout=900)
        except subprocess.TimeoutExpired:
            self.cancel()
        except Exception as exc:      # pragma: no cover - defensive
            self._log(f"[FLASH] שגיאה בקריאת הפלט: {exc}")

        elapsed = time.strftime("%M:%S", time.gmtime(time.time() - started))

        if self._cancel.is_set():
            self._state("cancelled", progress, elapsed=elapsed)
            return {"ok": False, "cancelled": True}

        code = proc.returncode
        # Determine success/failure
        if saw_timeout:
            self._state("error", progress, elapsed=elapsed,
                        label="המכשיר לא זוהה. חבר את הנוקיה בכבל USB והפעל את הצריבה מחדש.")
            return {"ok": False, "error": "Connect DUT timeout"}
        if download_result is not None:
            if download_result in ("passed", "success", "pass"):
                self._state("success", 100, elapsed=elapsed, imei=self.imei)
                return {"ok": True, "elapsed": elapsed, "imei": self.imei}
            self._state("error", progress, elapsed=elapsed,
                        label=f"הצריבה נכשלה ({download_result}). בדוק את החיבור ונסה שוב.")
            return {"ok": False, "code": code, "result": download_result}
        if code == 0:
            self._state("success", 100, elapsed=elapsed, imei=self.imei)
            return {"ok": True, "elapsed": elapsed, "imei": self.imei}
        self._state("error", progress, elapsed=elapsed,
                    label=f"הצריבה נכשלה (קוד {code}). בדוק את החיבור ונסה שוב.")
        return {"ok": False, "code": code}
