#!/bin/bash
# Install Zepp's watch simulator (Active 2, the closest 466 px model). Takes about a minute; safe to run again.
# Needs Ubuntu 24.04 and network access to npm, PyPI, GitHub, upload-cdn.zepp.com and upload-cdn.huami.com.
set -e
SUDO=$([ "$(id -u)" = 0 ] || echo sudo)
if ! dpkg -s libvte-2.91-0 libaio1t64 xvfb xdotool > /dev/null 2>&1; then
  $SUDO apt-get update -q > /dev/null
  $SUDO apt-get install -yq libvte-2.91-0 libaio1t64 libsdl2-2.0-0 libgtk-3-0t64 libpixman-1-0 xvfb xdotool > /dev/null
fi
command -v zeus > /dev/null || npm install -g @zeppos/zeus-cli@1.10.3 > /dev/null
python3 -c 'import PIL' 2> /dev/null || pip install -q --break-system-packages pillow
if [ ! -d /tmp/devkit ]; then
  git clone -q https://github.com/raetha/zepp-devkit /tmp/devkit
  git -C /tmp/devkit checkout -q 4a94bd3af6bb55675e5f7a65b51234c14d1a5fc1
fi
# let several watches run side by side, each on its own port
sed -i 's/^const PORT = 7833;/const PORT = Number(process.env.ZEPP_EMU_PORT || 7833);/' /tmp/devkit/zepp_devkit/emu/emu.mjs
# prepare.py writes with the zip entry it reads again later, which moves the entry: some packages then look damaged
sed -i 's/out.writestr(info, dz.read(info))/out.writestr(info.filename, dz.read(info))/' /tmp/devkit/zepp_devkit/emu/prepare.py
mkdir -p /tmp/p && cd /tmp/p
[ -d node_modules/ws ] || { npm init -y > /dev/null; npm install ws > /dev/null; }
ZEPP_EMU_DIR=/tmp/emu ZEPP_EMU_MODEL='Active 2' node /tmp/devkit/zepp_devkit/emu/emu.mjs setup
