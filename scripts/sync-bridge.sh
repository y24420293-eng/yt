#!/bin/sh
# Copies the bridge into the Vela project. Run after editing interconnect-bridge/.
set -e
cd "$(dirname "$0")/.."
cp interconnect-bridge/*.js watch-vela-app/src/lib/
echo "synced $(ls watch-vela-app/lib | wc -l) files"
