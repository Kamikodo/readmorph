"""İki sentetik Git revizyonunu gerçek CLI ile sınar. Yalnız kontrol.sh üzerinden."""

import os
import stat
import subprocess
import sys
from pathlib import Path

from ruamel.yaml import YAML
from candidate import assets, baseline, check_inventory, historical_js, BASE_COMMIT, PREVIOUS, RELEASE_112, CURRENT

yaml = YAML(typ='safe')

SRC = Path('/candidate')
HOME = Path('/tmp/qa-home')
BASE = HOME / '.hermes'
ID = 'okuma-temasi'
GIT = Path('/tmp') / (ID + '.git')

assert __debug__ and Path('/.dockerenv').is_file() and Path.home() == HOME and Path(os.environ['HERMES_HOME']) == BASE
assert not GIT.exists() and not HOME.exists(), 'Yeni tmpfs gerekli'
HOME.mkdir(mode=0o700)
os.chdir(HOME)


def run(*args, data=b'', env=None):
    r = subprocess.run(args, input=data, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=env, timeout=90)
    if r.returncode:
        raise RuntimeError(f'{args[0]} ({r.returncode}): {r.stdout.decode(errors="replace")[-1800:]}')
    return r.stdout.decode().strip()


assert sys.argv[1:] in ([], ['--no-install'])
historical_js(SRC)
historical_files = {
    BASE_COMMIT: assets(SRC, '1.1.0', commit=BASE_COMMIT),
    PREVIOUS: assets(SRC, '1.1.1', commit=PREVIOUS),
    RELEASE_112: assets(SRC, '1.1.2', commit=RELEASE_112),
}
build = SRC/'scripts/build.mjs'
built = subprocess.check_output(['node', build, '--print-js'])
expected = assets(SRC, CURRENT, built=built)
manifest = yaml.load((SRC/'plugin.yaml').read_bytes())
assert manifest['name'] == ID and str(manifest['version']) == CURRENT
assert manifest['author'] == 'Kamikodo' and manifest['license'] == 'GPL-3.0-only'
assert manifest['repository'] == 'https://github.com/kamikodo/readmorph' and 'Readmorph' in manifest['description']
assert manifest['provides_middleware'] == ['llm_request']
print(f'PASS 1.1.0 allowlist; pinned 1.1.1 and 1.1.2; generated {CURRENT}, backend and license pins')
for stage in (HOME/'stage1', HOME/'stage2'):
    run('node', build, stage)
    run('node', build, '--check', stage)
    check_inventory(stage, expected)
print(f'PASS iki temiz üretim: kaynaktan JS ve {len(expected)} paket dosyası bayt eşit')
print(run('node', SRC/'tests/bildirim.cjs', SRC/'desktop/plugin.js'))
if sys.argv[1:] == ['--no-install']:
    print(run('hermes', 'plugins', 'validate', HOME/'stage1'))
    sys.exit(0)
run('git', 'init', '--bare', '--initial-branch=main', GIT)


def revision(commit=None):
    # Only immutable release payloads and the actual new build enter the fixture.
    command = bytearray(b'commit refs/heads/main\ncommitter QA <qa@example.invalid> 1600000000 +0000\ndata 2\nQA\n')
    paths = [SRC/name for name in (expected if commit is None else historical_files[commit])]
    if commit != BASE_COMMIT:
        command.extend(b'from refs/heads/main^0\n')
    for path in sorted(paths):
        rel = path.relative_to(SRC).as_posix()
        assert path.is_file() and not any(c in rel for c in '\n\r\t"\\')
        assert path.resolve() == path
        data = baseline(SRC, rel, commit) if commit else path.read_bytes()
        mode = '100755' if path.stat().st_mode & stat.S_IXUSR else '100644'
        command.extend(f'M {mode} inline {rel}\ndata {len(data)}\n'.encode() + data + b'\n')
    run('git', '-C', GIT, 'fast-import', '--quiet', data=bytes(command) + b'\ndone\n')
    return run('git', '-C', GIT, 'rev-parse', 'HEAD')


def home(profile):
    return BASE/'profiles'/profile


def plugin(profile, *args):
    run('hermes', '-p', profile, 'plugins', *args)


def check(profile, commit, version):
    path = home(profile)/'plugins'/ID
    assert run('git', '-C', path, 'rev-parse', 'HEAD') == commit, (profile, version)
    assert yaml.load((path/'plugin.yaml').read_bytes())['version'] == version
    assert ID in yaml.load((home(profile)/'config.yaml').read_bytes())['plugins']['enabled']
    assets(path, version, built=built)


def pref(profile, mode):
    run(sys.executable, SRC/'tests/preference.py', mode, env={**os.environ, 'HERMES_HOME': str(home(profile))})


a, b = 'qa-a', 'qa-b'
old = revision(BASE_COMMIT)
for profile in (a, b):
    run('hermes', 'profile', 'create', profile, '--no-alias', '--no-skills', '--no-credentials')
    plugin(profile, 'install', GIT.as_uri(), '--enable')
    check(profile, old, '1.1.0')
pref(a, 'false')
pref(a, 'on')
pref(b, 'false')
print('PASS file:// kurulum: iki etkin profil, ayrı tercihler')
previous = revision(PREVIOUS)
assert previous != old
plugin(a, 'update', ID)
check(a, previous, '1.1.1')
pref(a, 'true')
published = revision(RELEASE_112)
plugin(a, 'update', ID)
check(a, published, '1.1.2')
pref(a, 'true')
new = revision()
assert new not in (published, previous, old)
plugin(a, 'update', ID)
check(a, new, CURRENT)
pref(a, 'true')
check(b, old, '1.1.0')
pref(b, 'false')
print('PASS update: yeni commit ve sürüm, A tercihi ve B profili korundu')
plugin(a, 'uninstall', ID)
assert not (home(a)/'plugins'/ID).exists()
assert ID not in (yaml.load((home(a)/'config.yaml').read_bytes()).get('plugins') or {}).get('enabled', [])
assert (home(a)/'okuma-temasi-short-answers.json').read_bytes() == b'true\n'
check(b, old, '1.1.0')
pref(b, 'false')
print('PASS uninstall: kod ve etkinleştirme kaldırıldı; tercih ve diğer profil korundu')
plugin(a, 'install', GIT.as_uri(), '--ref', previous, '--enable')
check(a, previous, '1.1.1')
pref(a, 'true')
pref(b, 'false')
print('PASS rollback: --ref ile eski commit ve tercih geri doğrulandı')
