#!/bin/sh
# Copies the bridge into the Vela project. Run after editing interconnect-bridge/.
set -eu
cd "$(dirname "$0")/.."
mkdir -p watch-vela-app/src/lib
set -- interconnect-bridge/*.js
if [ ! -f "$1" ]; then
  echo "No JavaScript bridge files found in interconnect-bridge/" >&2
  exit 1
fi
cp "$@" watch-vela-app/src/lib/
echo "synced $(find watch-vela-app/src/lib -maxdepth 1 -type f -name '*.js' | wc -l | tr -d ' ') bridge files into watch-vela-app/src/lib/"
