#!/usr/bin/env bash
# Daima yalıtılmış konteyner; ana makinede Hermes çağırılmaz.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd -P)
image=sha256:dd85b1b127bbb5461e8af2d7520e5adf6f06e0f64785f0048911a8a640dc1191
exec docker run --rm --pull=never --network none --read-only --user hermes --cap-drop ALL \
  --security-opt no-new-privileges --tmpfs /tmp:rw,nosuid,nodev --tmpfs /opt/data \
  --mount "type=bind,src=$root,dst=/candidate,readonly" \
  -e HOME=/tmp/qa-home -e HERMES_HOME=/tmp/qa-home/.hermes \
  -e PYTHONDONTWRITEBYTECODE=1 -e HERMES_DISABLE_LAZY_INSTALLS=1 \
  -e UV_OFFLINE=1 -e UV_NO_SYNC=1 -e UV_PYTHON_DOWNLOADS=never -e PIP_NO_INDEX=1 \
  -e GIT_CONFIG_NOSYSTEM=1 -e GIT_TERMINAL_PROMPT=0 -e GIT_ALLOW_PROTOCOL=file \
  --entrypoint python3 "$image" -u /candidate/tests/lifecycle.py "$@"
