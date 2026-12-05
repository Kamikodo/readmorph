"""Zip the verified single-root plugin, without host timestamps or permissions."""
import hashlib
import os
import struct
import subprocess
import sys
import time
import zipfile
from pathlib import Path

if len(sys.argv) != 3:
    sys.exit('Kullanım: python3 scripts/zip.py paket-kökü yeni-paket.zip')
scripts = Path(__file__).resolve().parent
stage = Path(sys.argv[1]).absolute()
target = Path(sys.argv[2])
out = target.parent.resolve()/target.name
if any(out == tree or tree in out.parents for tree in (stage.resolve(), scripts.parent)):
    sys.exit('ZIP hedefi kaynak ve paket kökü dışında olmalı.')
if (out.parent/'SHA256SUMS').exists():
    sys.exit('Hedef klasörde SHA256SUMS zaten var; yeni bir klasör seç.')
subprocess.run(['node', scripts/'build.mjs', '--check', stage], check=True)
# Hermes re-copies the Desktop half only when plugin.js is newer than its last copy, so every entry carries
# a real, rising time: SOURCE_DATE_EPOCH or the last commit. Same commit, same bytes.
epoch = int(os.environ.get('SOURCE_DATE_EPOCH') or subprocess.run(
    ['git', 'log', '-1', '--format=%ct'], cwd=scripts.parent, check=True, capture_output=True, text=True).stdout)
stamp = time.gmtime(epoch)[:6]
# Info-ZIP extended timestamp (UTC mtime): unzip and Archive Utility set this exact time, whatever the time zone.
mtime = struct.pack('<HHBl', 0x5455, 5, 1, epoch)
with zipfile.ZipFile(out, 'x') as archive:
    for path in sorted(stage.rglob('*'), key=lambda p: p.relative_to(stage).as_posix()):
        if path.is_file():
            item = zipfile.ZipInfo(path.relative_to(stage).as_posix(), stamp)
            item.create_system = 3
            item.extra = mtime
            item.external_attr = 0o100644 << 16
            archive.writestr(item, path.read_bytes(), compress_type=zipfile.ZIP_STORED)
# Beside the ZIP, in the format `shasum -a 256 -c SHA256SUMS` checks.
with open(out.parent/'SHA256SUMS', 'x') as sums:
    sums.write(hashlib.sha256(out.read_bytes()).hexdigest() + '  ' + out.name + '\n')
print('ZIP: ' + out.name + ' (+ SHA256SUMS)')
