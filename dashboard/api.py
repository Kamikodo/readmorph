from pathlib import Path

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, StrictBool
from hermes_constants import get_hermes_home
from utils.files import atomic_write_text

router = APIRouter()
PACKAGE = Path(__file__).resolve().parents[1]


class Preference(BaseModel):
    model_config = ConfigDict(extra='forbid')
    enabled: StrictBool


def preference_file():
    home = get_hermes_home().resolve()
    if PACKAGE != home/'plugins'/'okuma-temasi':
        raise PermissionError('Eklenti etkin profilde kurulu değil.')
    path = home/'okuma-temasi-short-answers.json'
    if path.is_symlink():
        raise PermissionError('Bağlantılı tercih dosyası kullanılamaz.')
    return path


def enabled():
    try:
        data = preference_file().read_bytes()
    except FileNotFoundError:
        return False
    if data not in (b'true\n', b'false\n'):
        raise ValueError('Bozuk kısa yanıt tercihi.')
    return data == b'true\n'


@router.get('/short-answers')
def get_preference() -> Preference:
    try:
        return Preference(enabled=enabled())
    except PermissionError as exc:
        raise HTTPException(403, 'Etkin profilin tercihine erişilemiyor.') from exc


@router.put('/short-answers')
def put_preference(body: Preference) -> Preference:
    try:
        atomic_write_text(preference_file(), 'true\n' if body.enabled else 'false\n', mode=0o600, fsync_dir=True)
    except PermissionError as exc:
        raise HTTPException(403, 'Etkin profilin tercihine erişilemiyor.') from exc
    return body
