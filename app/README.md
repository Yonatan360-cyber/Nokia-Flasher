# Nokia Flash Studio — rebuilt source tree

This folder is a working rebuild of `NokiaFlashStudio.exe` (v3.0.1), made from
the original binary by capturing what it loads at runtime.

## What is byte-exact

| Part | Source | Status |
|---|---|---|
| `ui/index.html` | the exact HTML document the original loads (`data:text/html;base64,…` found in the WebView renderer) | identical, 298,272 bytes |
| `ui/app.css` | the `<style>` block of that document | identical |
| `ui/app.js` | the `<script>` block, de-obfuscated with webcrack | same code, readable names |
| `ui/app.obfuscated.js` | the original obfuscated script | identical |
| `data/models.json` | the shipped model list | identical |
| `data/initdata.json` | the exact object `get_init_data()` returned at runtime | identical values |
| `assets/` (63 files) | wallpapers, Nokia/Google/Samsung icon packs, boot animation | identical |
| `firmware/*.nfs2` | the two base firmware vaults | identical |
| `tools/` | UniSoc ResearchDownload (CmdDloader, DLFramework, ImageFiles, Setting, Log) | identical |
| `drivers/sprdvcom` | the USB driver | identical |
| `recovered/app_dll_strings.txt`, `app_docstrings.txt` | every string and docstring inside `app.dll` | raw evidence |

## What is rewritten

The original backend was Python compiled by Nuitka into machine code, so it
cannot be decompiled. These modules re-create the same interfaces and the same
JSON contract that the recovered UI expects:

* `main.py` — pywebview window, frameless, loads the recovered HTML.
* `nfs/api.py` — all 17 methods the UI calls: `get_init_data`,
  `check_readiness`, `install_driver`, `get_connected_ports`,
  `check_remote_gate`, `get_firmware_strings`, the three file pickers,
  `save_profile` / `load_profile`, `start_build_and_flash`, `cancel_flash`,
  `start_auto_update`, and the four window controls. Events go back to the UI
  through `window.onBackendEvent(name, payload)`.
* `nfs/runtime.py` — mirrors `tools/` and `drivers/` into
  `%LOCALAPPDATA%\Nokia Flash Studio\runtime_r3`, as the original did.
* `nfs/security_core.py` — NFS2 vault: AES-256-GCM with
  HKDF-SHA256(K1_local ‖ K2_server).
* `nfs/remote_guard.py` — the v3 lease client (4 endpoints, cached support
  text, feature flags, K2 session key).
* `nfs/driver_manager.py` — DriverStore check, `pnputil` install, SPRD COM
  port discovery.
* `nfs/flasher.py` — runs `CmdDloader.exe -pac … -Timeout 600 -Reset
  [-EraseUserNV]`, parses percent / IMEI / errors, pushes progress events.
* `nfs/pac_builder.py` — opens the vault in RAM, prepares a private work
  folder, applies the three `UMS9117.xml` NV hardenings, and wipes the PAC
  after the run.

## New in this build (not in the original)

A **firmware library** card was added to step 3 of the wizard:

* **צרוב קובץ מהמחשב** — pick any `.pac` file, it is checked (header, CRCs,
size) and then flashed.
* **בנה ושמור קושחה** — build a PAC from the image packs in
  `tools/ImageFiles` (or from a vault), save it, flash it later.
* Every firmware that is built or flashed is copied to
  `%LOCALAPPDATA%\Nokia Flash Studio\library` automatically, so the previous
  firmware is always available to restore.
* Each saved row has **צרוב** and **מחק**.

`nfs/pac_container.py` reads and writes the Unisoc PAC format (2124-byte
header, 2580-byte file table, CRC-16/ARC checks) so the app can build a
flashable file from separate partitions without any server key.

**Checked against the real loader:** `CmdDloader.exe -pac <built>.pac` accepts
the file, unpacks all 29 partitions, finds the XML and prints
`PACKET: NFS ; Version: NFS_REBUILD ; PACKAGE SIZE = 38.000MB`. It then stops
with `Connect DUT timeout` because no phone is attached - exactly as it should.
The PAC version string must be `BP_R1.0.0`, which is read from `PackInfo.csv`;
any other value is rejected with `Invalid Packet Version`.

Full read-back of a phone is not possible: `CmdDloader.exe` only offers
`-ReadNV` (NV and calibration), not a whole-flash dump. The app says this
plainly instead of pretending.

## Cloud Phone

Cloud Phone is CloudMosa's Puffin cloud browser. HMD shipped it pre-installed
as **Cloud Apps / Cloud Phone** on the 2024 S30+ models only:
Nokia 3210 (2024), 235 (2024), 215 (2024). It is part of the firmware, so it
cannot be installed on a 2020 phone - the 2020 firmware does not contain it.

This build adds a **Cloud Phone** toggle to the feature list. It appears only
for models that have `has_cloud_phone` (all 2024 models), and the `full`
preset enables it by default. On the phone the entry shows up in the menu as
the cloud-with-phone icon.

## Firmware resources (`nfs/sres.py`)

The `mmi_res` partition inside every image pack is a `sres0001` container.
`nfs/sres.py` reads it and exports what it finds:

* **1,538 ABMP icons** — small paletted sprites, not decodable yet,
* **22 SGIF boot animations** — header + real GIF89a, exported as working
  `.gif` files (240x320, 200x200, 240x60, 40x40 …),
* **22 SJPG wallpapers** — Spreadtrum used its own pixel coder here, so the
  raw blobs are exported as `.sjpg` and cannot be opened by a normal viewer.

Run `nfs.sres.summary(path)` for counts and `nfs.sres.extract(path, dir)` to
unpack.

## Known gaps (not reproduced)

These were binary patchers in the compiled build, and their file formats are
not documented anywhere in the binary:

1. **MMIRes Hebrew string splicing** (menu / power-off texts).
2. **SJPG wallpaper** injection (module 50 idx 0 on 2020, module 39 on 2024).
3. **SGIF boot animation** rebuild.
4. **ABMP icon** re-encoding for custom icons.

The build logs a Hebrew warning for each feature that would need them, and
still produces a flashable base firmware with the NV fixes.

Also: the two `.nfs2` vaults are sealed with the original server key (K2) and
a code-bound local key (K1). This rebuild can open only vaults it sealed
itself. Set `NFS_DEV=1` to allow a plain `.pac` in `firmware/`, and
`NFS_SKIP_GATE=1` to bypass the online gate while developing.

## Run

```
pip install -r requirements.txt
python main.py
```
or double-click `run.bat`.
