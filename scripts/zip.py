"""Zip the verified single-root plugin, without host timestamps or permissions."""
import subprocess
import sys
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
subprocess.run(['node', scripts/'build.mjs', '--check', stage], check=True)
with zipfile.ZipFile(out, 'x') as archive:
    for path in sorted(stage.rglob('*'), key=lambda p: p.relative_to(stage).as_posix()):
        if path.is_file():
            item = zipfile.ZipInfo(path.relative_to(stage).as_posix(), (1980, 1, 1, 0, 0, 0))
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            archive.writestr(item, path.read_bytes(), compress_type=zipfile.ZIP_STORED)
print('ZIP: ' + out.name)
