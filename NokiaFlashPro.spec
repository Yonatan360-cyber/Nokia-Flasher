# -*- mode: python ; coding: utf-8 -*-
from PyInstaller.utils.hooks import collect_all

datas = [('app/ui', 'ui'), ('app/data', 'data'), ('app/assets', 'assets'), ('app/firmware', 'firmware'), ('app/tools', 'tools'), ('app/drivers', 'drivers')]
binaries = []
hiddenimports = ['webview', 'nfs', 'nfs.api', 'nfs.compat', 'nfs.config', 'nfs.driver_manager', 'nfs.flasher', 'nfs.image_utils', 'nfs.library', 'nfs.local_server', 'nfs.pac_builder', 'nfs.pac_container', 'nfs.remote_guard', 'nfs.runtime', 'nfs.security_core', 'nfs.sres', 'nfs.media_embed', 'sprd_abm', 'sres_pack', 'sjpg_wrap']
tmp_ret = collect_all('webview')
datas += tmp_ret[0]; binaries += tmp_ret[1]; hiddenimports += tmp_ret[2]


a = Analysis(
    ['app\\main.py'],
    pathex=['app/nfs'],
    binaries=binaries,
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name='NokiaFlashPro',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=['app\\app_icon.ico'],
)
