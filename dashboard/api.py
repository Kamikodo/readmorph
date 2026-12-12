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


class CompressionQuery(BaseModel):
    model_config = ConfigDict(extra='forbid')
    session_id: str


@router.post('/compression-count')
def compression_count(query: CompressionQuery):
    """Count retained summary markers in this profile, never read the message body."""
    import sqlite3
    from contextlib import closing

    sid = query.session_id
    if not sid or len(sid) > 256 or any(ord(c) < 32 for c in sid):
        raise HTTPException(400, 'Invalid session id')
    try:
        db = preference_file().parent / 'state.db'
        if db.is_symlink() or not db.is_file():
            return {'count': None}
        with closing(sqlite3.connect(db.as_uri() + '?mode=ro', uri=True, timeout=0.15)) as conn:
            row = conn.execute(
                'SELECT COUNT(*) FROM messages WHERE session_id = ? '
                'AND _compressed_summary = 1 AND (active = 1 OR compacted = 1)',
                (sid,),
            ).fetchone()
            return {'count': row[0]}
    except (OSError, sqlite3.Error):
        return {'count': None}
