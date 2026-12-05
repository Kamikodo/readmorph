"""Pin both release payloads; use only the immutable 1.1.0 blob for its historic allowlist."""
import hashlib
import json
import subprocess
from pathlib import Path


def sha(data):
    return hashlib.sha256(data).hexdigest()


BASE_COMMIT = '2096f45cc9f69b94bf39f8d94a66131268a67b83'
PREVIOUS = '4c9bcf24cadb9543113268e56eb6df21056db3c8'
RELEASE_112 = '83c4206030348db0e0db539b6d63db560556814a'
RELEASE_113 = '47c05ee49a890f9fd8fcb9556aa5b802c9e976a1'
CURRENT = '1.1.4'
JS_HASH = {'1.1.0': '19cde4eec319ef8f496d5e8aa2b8fc488b90048fcd195a7b926aef008362d82d',
           '1.1.1': 'aa6c2d46b880d58acb8f26bb664adac19672af8df6541646bb5aca0e45edb432',
           '1.1.2': 'e4a9c890a28c84520530b3a71490874587100e7ef8728200d12bd2678a1c6d7f',
           '1.1.3': '8d4da1f0144847d6191b7e7d95e79b43f12c919fb54c456a1b671ffd9a94c765'}


def baseline(root, name, commit=BASE_COMMIT):
    return subprocess.check_output(['git', '-c', f'safe.directory={root}', '-C', root, 'cat-file', 'blob', f'{commit}:{name}'])


def historical_js(root):
    # Generated line, exact string and multiplicity; the final digest pins everything else.
    original = baseline(root, 'desktop/plugin.js')
    assert sha(original) == JS_HASH['1.1.0']
    lines = original.splitlines(keepends=True)

    def undo(n, new, old, count=1):
        new, old = new.encode(), old.encode()
        assert lines[n-1].count(new) == count, (n, new)
        lines[n-1] = lines[n-1].replace(new, old)

    undo(1, '// Readmorph — Kamikodo (kamikodo/readmorph)', '// Reading Theme — addons + src/model.mjs + src/panel.mjs')
    undo(3, '// SPDX-License-Identifier: GPL-3.0-only', '// SPDX-License-Identifier: MIT')
    undo(4, '// Third-party material retains its own terms; see THIRD_PARTY_NOTICES and licenses/Fira-Code-OFL-1.1.txt for the embedded Fira Code font.', '// The Fira Code font data embedded below (codeFontFiles) is not covered by the MIT license: it stays under its own license, the SIL Open Font License 1.1 (see OFL-FiraCode.txt).')
    undo(2045, 'licenses/Fira-Code-OFL-1.1.txt', 'OFL-FiraCode.txt')
    for n, count in [(1437, 2), (1456, 1), (1963, 1)]:
        undo(n, "'Readmorph quick settings'", "'Reading settings'", count)
    undo(1963, 'Readmorph hızlı ayarları', 'Okuma ayarları')
    for n in (1960, 2637):
        undo(n, 'Enable Readmorph', 'Enable reading theme')
    undo(1960, 'Readmorph’u etkinleştir', 'Okuma temasını etkinleştir')
    for n, count in [(1809, 1), (1960, 2), (1962, 2), (1964, 6), (1965, 6), (2041, 1),
                     (2244, 2), (2321, 1), (2637, 2), (2640, 1), (2644, 4), (2649, 1), (2653, 1), (2654, 1)]:
        undo(n, 'Readmorph', 'Reading Theme', count)
    assert sha(b''.join(lines)) == 'd86a9d9e7fb598d6f0a69b30d86bcdb20e10c03c3c5801257df8361285d4a01d', 'Desktop JS changed outside the allowlist'


def assets(root, version, *, commit=None, built=None):
    assert __debug__
    def read(name):
        return baseline(root, name, commit) if commit else (root/name).read_bytes()
    js = read('desktop/plugin.js')
    if version == CURRENT:
        assert built is not None and js == built and sha(js) not in JS_HASH.values(), 'release != generated JS'
        assert sha(js.replace(f'// Version: {CURRENT}'.encode(), b'// Version: 1.1.3', 1)) != JS_HASH['1.1.3'], 'only the version changed'
    else:
        assert sha(js) == JS_HASH[version]
    assert f'// Version: {version}'.encode() in js.splitlines()[:6]
    assert f'version: {version}' in read('plugin.yaml').decode().splitlines()
    hashes = {
        'sabit-kural.txt': 'f16e2beeba3004635b52c93cb63a897769aa37c72cdd46f553a15a0ff8befaae',
        '__init__.py': '717a9372a85e8f7529f6bf59a16f491676f9527607d616708316cc72c380484b',
        'dashboard/api.py': 'a8d8036ff03ebef4679c2bca453d5a57d1cea3b8c8b9d450df34f448a61339b9',
        'LICENSE-Reading-Theme-MIT': '6cac7954b3ad3d734f757b12a27cc2e18b29ff56bc9a4c12236bdc311e9f966d',
        'LICENSE': '3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986',
    }
    for name, digest in hashes.items():
        assert sha(read(name)) == digest, name
    notices = sorted(subprocess.check_output(['git', '-c', f'safe.directory={root}', '-C', root, 'ls-tree', '-r', '--name-only', commit, 'licenses']).decode().splitlines() if commit else (p.relative_to(root).as_posix() for p in (root/'licenses').iterdir()))
    historical = notices.copy()
    if version in ('1.1.2', '1.1.3', CURRENT):
        extra = 'licenses/Gruvbox-MIT.txt'
        assert extra in historical and sha(read(extra)) == '3fa52447dc67e19b24b67a6e2d29a1af070fca9bb79b4804f9a0b6c1e150398b', extra
        historical.remove(extra)
    sums = ''.join(f'{sha(read(name))}  {name}\n' for name in historical)
    assert len(historical) == 12 and sha(sums.encode()) == '39a2dd1bb6a0347d0ef0c6f147dd1127ad1ab59fd05cbbceb4aa7d7fb82c97c3', 'third-party texts'
    manifest = {'name':'okuma-temasi','label':'Readmorph','tab':{'hidden':True},'api':'api.py'}
    if version == CURRENT:
        manifest['version'] = CURRENT  # released manifests before 1.1.4 carry no version
    assert json.loads(read('dashboard/manifest.json')) == manifest
    assert read('VERSION').decode().strip() == version
    files = set(notices) | set(hashes) | {'plugin.yaml','VERSION','dashboard/manifest.json','desktop/plugin.js','README.md','CHANGELOG.md','CONTRIBUTING.md','SECURITY.md','THIRD_PARTY_NOTICES'}
    if version in ('1.1.2', '1.1.3', CURRENT):
        assert read('docs/INSTALL.md'), 'empty installation guide'
        files.add('docs/INSTALL.md')
    return files


def check_inventory(stage, expected):
    actual = {p.relative_to(stage).as_posix() for p in stage.rglob('*') if p.is_file()}
    assert actual == expected, f'missing={sorted(expected - actual)}, extra={sorted(actual - expected)}'


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    historical_js(root)
    assets(root, '1.1.0', commit=BASE_COMMIT)
    assets(root, '1.1.1', commit=PREVIOUS)
    assets(root, '1.1.2', commit=RELEASE_112)
    assets(root, '1.1.3', commit=RELEASE_113)
    assets(root, CURRENT, built=subprocess.check_output(['node', 'scripts/build.mjs', '--print-js'], cwd=root))
    print(f'PASS 1.1.0–1.1.3 immutable JS; {CURRENT} generated JS; backend, manifest and license pins')
