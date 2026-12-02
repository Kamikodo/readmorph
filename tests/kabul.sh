#!/usr/bin/env bash
# No installation, download or live profile. Both suites must finish successfully.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${QA_DESKTOP:?local prepared Desktop build required}" "${QA_PYTHON:?local prepared backend Python required}"
bash tests/kontrol.sh --no-install
node --test tests/saved-looks.cjs tests/reading-layout.cjs
node tests/electron.cjs
exec node tests/alpha-electron.cjs
