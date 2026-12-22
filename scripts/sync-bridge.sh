#!/bin/sh
# Sync bridge sources without replacing the Phase 0-safe bridge stub.
set -eu
cd "$(dirname "$0")/.."
mkdir -p watch-vela-app/src/lib
found=0
for source in interconnect-bridge/*.js; do
  [ -f "$source" ] || continue
  found=1
  name=$(basename "$source")
  if [ "$name" = "bridge.js" ]; then
    # Keep src/lib/bridge.js as the no-native-API Phase 0 stub.
    cp "$source" watch-vela-app/src/lib/bridge-native.js
  else
    cp "$source" watch-vela-app/src/lib/
  fi
done
if [ "$found" -ne 1 ]; then
  echo "No JavaScript bridge files found in interconnect-bridge/" >&2
  exit 1
fi
echo "synced interconnect bridge sources into watch-vela-app/src/lib/ (native bridge isolated as bridge-native.js)"
