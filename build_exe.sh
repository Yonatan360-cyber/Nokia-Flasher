#!/bin/bash
set -e
cd "$(dirname "$0")"
python -m PyInstaller --noconfirm --windowed --onefile --name NokiaFlashPro \
  --icon app/app_icon.ico \
  --add-data "app/ui;ui" \
  --add-data "app/data;data" \
  --add-data "app/assets;assets" \
  --add-data "app/firmware;firmware" \
  --add-data "app/tools;tools" \
  --add-data "app/drivers;drivers" \
  --hidden-import webview \
  --hidden-import nfs \
  --hidden-import nfs.api \
  --hidden-import nfs.compat \
  --hidden-import nfs.config \
  --hidden-import nfs.driver_manager \
  --hidden-import nfs.flasher \
  --hidden-import nfs.image_utils \
  --hidden-import nfs.library \
  --hidden-import nfs.local_server \
  --hidden-import nfs.pac_builder \
  --hidden-import nfs.pac_container \
  --hidden-import nfs.remote_guard \
  --hidden-import nfs.runtime \
  --hidden-import nfs.security_core \
  --hidden-import nfs.sres \
  --hidden-import nfs.media_embed \
  --paths app/nfs \
  --hidden-import sprd_abm \
  --hidden-import sres_pack \
  --hidden-import sjpg_wrap \
  --collect-all webview \
  app/main.py
# Copy result to Downloads
cp -f dist/NokiaFlashPro.exe /c/Users/yonat/Downloads/NokiaFlashPro.exe
echo "Built and copied to Downloads."
