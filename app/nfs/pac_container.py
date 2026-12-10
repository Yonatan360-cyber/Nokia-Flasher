"""Reader and writer for Unisoc/Spreadtrum PAC firmware containers.

Layout (all little endian, packed):
    header      2124 bytes, magic 0xFFFAFFFA at offset 2116,
                wCRC1 at 2120 (CRC-16/ARC over bytes 0..2119),
                wCRC2 at 2122 (CRC-16/ARC over bytes 2124..end)
    file table  file_count * 2580 bytes, starting at dir_offset (2124)
    data        images, addressed by (pac_offset, size) of each entry

Entry layout (2580 bytes):
    u32 struct_size
    u16 id[256]          512 bytes, UTF-16LE
    u16 name[256]        512 bytes, UTF-16LE
    u16 reserved[252]    504 bytes
    u32 size_high
    u32 pac_offset_high
    u32 size
    u32 type             0 = operation, 1 = file, 2 = xml, 0x101 = fdl
    u32 flash_use
    u32 pac_offset
    u32 omit_flag
    u32 addr_num
    u32 addr[5]
    u32 reserved2[249]   996 bytes
"""
from __future__ import annotations

import struct
from dataclasses import dataclass, field
from pathlib import Path

HEADER_SIZE = 2124
ENTRY_SIZE = 2580
PAC_MAGIC = 0xFFFAFFFA

TYPE_OP = 0
TYPE_FILE = 1
TYPE_XML = 2
TYPE_FDL = 0x101

# field offsets inside the header
H_VERSION = 0            # 48
H_PAC_SIZE = 48
H_FW_NAME = 52           # 512
H_FW_VERSION = 564       # 512
H_FILE_COUNT = 1076
H_DIR_OFFSET = 1080
H_ALIAS = 1104           # 200
H_MAGIC = 2116
H_CRC1 = 2120
H_CRC2 = 2122


_CRC16_ARC_TABLE = None

def _crc16_table() -> list[int]:
    global _CRC16_ARC_TABLE
    if _CRC16_ARC_TABLE is not None:
        return _CRC16_ARC_TABLE
    table = [0] * 256
    for i in range(256):
        crc = i
        for _ in range(8):
            crc = (crc >> 1) ^ 0xA001 if crc & 1 else crc >> 1
        table[i] = crc & 0xFFFF
    _CRC16_ARC_TABLE = table
    return table


def crc16_arc(data: bytes) -> int:
    crc = 0
    table = _crc16_table()
    for byte in data:
        crc = table[(crc ^ byte) & 0xFF] ^ (crc >> 8)
    return crc & 0xFFFF


def _u16(text: str, size: int) -> bytes:
    raw = text.encode("utf-16-le")[: size * 2]
    if len(raw) % 2:
        raw += b"\x00"
    return raw.ljust(size * 2, b"\x00")


def _from_u16(raw: bytes) -> str:
    return raw.decode("utf-16-le", "ignore").split("\x00", 1)[0]


@dataclass
class PacEntry:
    file_id: str
    name: str = ""
    data: bytes | None = None
    type: int = TYPE_FILE
    flash_use: int = 1
    addr: list[int] = field(default_factory=list)


@dataclass
class PacPackage:
    version: str = "SharkL2"
    product: str = ""
    firmware: str = ""
    alias: str = ""
    entries: list[PacEntry] = field(default_factory=list)


# ----------------------------------------------------------------------
def write_pac(pkg: PacPackage, path: Path) -> Path:
    entries = pkg.entries
    count = len(entries)

    data_offset = HEADER_SIZE + count * ENTRY_SIZE
    offsets: list[int] = []
    cursor = data_offset
    for entry in entries:
        offsets.append(cursor)
        if entry.data:
            cursor += len(entry.data)

    table = bytearray()
    for entry, file_offset in zip(entries, offsets):
        size = len(entry.data) if entry.data else 0
        chunk = bytearray()
        chunk += struct.pack("<I", ENTRY_SIZE)
        chunk += _u16(entry.file_id, 256)
        chunk += _u16(entry.name, 256)
        chunk += b"\x00" * 504
        chunk += struct.pack("<I", 0)                      # size_high
        chunk += struct.pack("<I", (file_offset >> 32) & 0xFFFFFFFF)
        chunk += struct.pack("<I", size)
        chunk += struct.pack("<I", entry.type)
        chunk += struct.pack("<I", entry.flash_use)
        chunk += struct.pack("<I", file_offset)
        chunk += struct.pack("<I", 0)                      # omit_flag
        addrs = (entry.addr + [0, 0, 0, 0, 0])[:5]
        chunk += struct.pack("<I", len(entry.addr))
        chunk += struct.pack("<5I", *addrs)
        chunk += b"\x00" * (249 * 4)
        assert len(chunk) == ENTRY_SIZE, len(chunk)
        table += chunk

    header = bytearray(HEADER_SIZE)
    header[H_VERSION:H_VERSION + 48] = _u16(pkg.version, 24)
    header[H_FW_NAME:H_FW_NAME + 512] = _u16(pkg.product, 256)
    header[H_FW_VERSION:H_FW_VERSION + 512] = _u16(pkg.firmware, 256)
    struct.pack_into("<I", header, H_FILE_COUNT, count)
    struct.pack_into("<I", header, H_DIR_OFFSET, HEADER_SIZE)
    header[H_ALIAS:H_ALIAS + 200] = _u16(pkg.alias, 100)
    struct.pack_into("<I", header, H_MAGIC, PAC_MAGIC)

    body = bytes(header) + bytes(table)
    payload = b"".join(e.data for e in entries if e.data)
    total = len(body) + len(payload)

    header = bytearray(body[:HEADER_SIZE])
    struct.pack_into("<I", header, H_PAC_SIZE, total)
    struct.pack_into("<H", header, H_CRC1, crc16_arc(bytes(header[:H_CRC1])))
    data_crc = crc16_arc(body[HEADER_SIZE:] + payload)
    struct.pack_into("<H", header, H_CRC2, data_crc)

    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "wb") as fh:
        fh.write(bytes(header))
        fh.write(body[HEADER_SIZE:])
        fh.write(payload)
    return path


def read_pac(path: Path) -> PacPackage:
    raw = Path(path).read_bytes()
    if len(raw) < HEADER_SIZE:
        raise ValueError("PAC too small")
    magic = struct.unpack_from("<I", raw, H_MAGIC)[0]
    if magic != PAC_MAGIC:
        raise ValueError(f"bad PAC magic {magic:#x}")
    pkg = PacPackage(
        version=_from_u16(raw[H_VERSION:H_VERSION + 48]),
        product=_from_u16(raw[H_FW_NAME:H_FW_NAME + 512]),
        firmware=_from_u16(raw[H_FW_VERSION:H_FW_VERSION + 512]),
        alias=_from_u16(raw[H_ALIAS:H_ALIAS + 200]),
    )
    count = struct.unpack_from("<I", raw, H_FILE_COUNT)[0]
    dir_offset = struct.unpack_from("<I", raw, H_DIR_OFFSET)[0] or HEADER_SIZE
    for i in range(count):
        base = dir_offset + i * ENTRY_SIZE
        if base + ENTRY_SIZE > len(raw):
            break
        file_id = _from_u16(raw[base + 4: base + 4 + 512])
        name = _from_u16(raw[base + 516: base + 516 + 512])
        size = struct.unpack_from("<I", raw, base + 1540)[0]
        ftype = struct.unpack_from("<I", raw, base + 1544)[0]
        flash_use = struct.unpack_from("<I", raw, base + 1548)[0]
        offset = struct.unpack_from("<I", raw, base + 1552)[0]
        addr_num = struct.unpack_from("<I", raw, base + 1560)[0]
        addr = list(struct.unpack_from("<5I", raw, base + 1564))
        data = raw[offset: offset + size] if size and offset else None
        pkg.entries.append(PacEntry(file_id=file_id, name=name, data=data, type=ftype,
                                    flash_use=flash_use, addr=addr[:addr_num]))
    return pkg


def verify_pac(path: Path) -> list[str]:
    """Returns a list of problems; empty list means the file is intact."""
    problems: list[str] = []
    raw = Path(path).read_bytes()
    if len(raw) < HEADER_SIZE:
        return ["file smaller than the header"]
    magic = struct.unpack_from("<I", raw, H_MAGIC)[0]
    if magic != PAC_MAGIC:
        problems.append(f"bad magic {magic:#x}")
    crc1 = struct.unpack_from("<H", raw, H_CRC1)[0]
    if crc1 != crc16_arc(raw[:H_CRC1]):
        problems.append("header CRC mismatch")
    crc2 = struct.unpack_from("<H", raw, H_CRC2)[0]
    if crc2 != crc16_arc(raw[HEADER_SIZE:]):
        problems.append("data CRC mismatch")
    declared = struct.unpack_from("<I", raw, H_PAC_SIZE)[0]
    if declared != len(raw):
        problems.append(f"pac_size {declared} != file size {len(raw)}")
    for entry in read_pac(path).entries:
        if entry.data is not None:
            continue
        if entry.type in (TYPE_FILE, TYPE_XML, TYPE_FDL):
            problems.append(f"entry {entry.file_id} has no data")
    return problems
