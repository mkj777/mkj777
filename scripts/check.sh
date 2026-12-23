#!/usr/bin/env bash
# Prüft alles, was ohne GitHub läuft: baut Bilder und README aus Beispieldaten.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -d node_modules/opentype.js ] || { echo "check.sh: Pakete fehlen: pnpm install" >&2; exit 2; }
node --test
