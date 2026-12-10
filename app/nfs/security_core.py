"""NFS2 firmware vault (AES-256-GCM + HKDF-SHA256).

Container layout written by encrypt_vault():
    magic  b"NFS2"        4 bytes
    ver    0x03           1 byte
    nonce                 12 bytes
    ciphertext+tag        rest

Session key = HKDF-SHA256(ikm = K1_local || K2_server, salt = magic+ver,
                          info = b"nfs2-vault-v3", length = 32)

K1_local is read from data/keys/local_k1.bin (32 bytes). In the original build
K1 was derived from code constants, so a vault produced here is only readable
by this app - which is the intent.
K2_server comes from a signed remote lease and lives in RAM only.
"""
from __future__ import annotations

import os
from pathlib import Path

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

from . import config

MAGIC = b"NFS2"
VERSION = 3
NONCE_LEN = 12
_KDF_INFO = b"nfs2-vault-v3"


class VaultError(Exception):
    """Raised when a firmware vault cannot be opened."""


class SecurityCore:
    def __init__(self) -> None:
        self._k2: bytes | None = None

    # ---- session key (remote half) -------------------------------------
    def set_session_key(self, k2: bytes | None) -> None:
        self._k2 = bytes(k2) if k2 else None

    def clear_session_key(self) -> None:
        self._k2 = None

    @property
    def has_session_key(self) -> bool:
        return bool(self._k2)

    # ---- local half -----------------------------------------------------
    def _local_key(self) -> bytes:
        path = config.DATA_DIR / "keys" / "local_k1.bin"
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(os.urandom(32))
        data = path.read_bytes()
        if len(data) != 32:
            raise VaultError("קובץ המפתח המקומי פגום (צריך להיות 32 בייט).")
        return data

    def _derive(self) -> bytes:
        if not self._k2:
            raise VaultError("אין מפתח שרת בתוקף — נדרש חיבור לאימות מרחוק.")
        return HKDF(algorithm=hashes.SHA256(), length=32,
                    salt=MAGIC + bytes([VERSION]), info=_KDF_INFO).derive(
            self._local_key() + self._k2)

    # ---- public API -----------------------------------------------------
    def is_vault(self, path: Path) -> bool:
        try:
            with open(path, "rb") as fh:
                return fh.read(4) == MAGIC
        except OSError:
            return False

    def decrypt_vault(self, path: Path, allow_dev_pac: bool = False) -> bytes:
        path = Path(path)
        if not path.exists():
            raise VaultError(f"קובץ הגירסה לא נמצא: {path.name}")
        blob = path.read_bytes()
        if not blob.startswith(MAGIC):
            if allow_dev_pac or os.environ.get(config.DEV_ENV) == "1":
                return blob
            raise VaultError("קובץ הגירסה אינו בפורמט NFS2 מוגן.")
        if len(blob) < 5 + NONCE_LEN + 16:
            raise VaultError("קובץ הגירסה פגום או קטוע.")
        if blob[4] != VERSION:
            raise VaultError(
                "הגירסה הזו נעולה בכספת של הגרסה המקורית (NFS2). "
                "אי אפשר לפתוח אותה בלי מפתח השרת שלה — "
                "צריך קובץ .pac פתוח או גירסה שנארזה כאן.")
        nonce = blob[5:5 + NONCE_LEN]
        body = blob[5 + NONCE_LEN:]
        try:
            return AESGCM(self._derive()).decrypt(nonce, body, MAGIC + bytes([VERSION]))
        except Exception as exc:  # InvalidTag
            raise VaultError("פענוח הגירסה נכשל — המפתח אינו תואם.") from exc

    def encrypt_vault(self, pac: bytes, out_path: Path) -> Path:
        nonce = os.urandom(NONCE_LEN)
        body = AESGCM(self._derive()).encrypt(nonce, pac, MAGIC + bytes([VERSION]))
        out_path = Path(out_path)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_bytes(MAGIC + bytes([VERSION]) + nonce + body)
        return out_path


core = SecurityCore()
