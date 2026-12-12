"""Offline local-profile compression fallback. Run with the Hermes backend environment."""
import importlib.util
import sqlite3
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from fastapi import FastAPI
from fastapi.testclient import TestClient

spec = importlib.util.spec_from_file_location('readmorph_api', Path(__file__).resolve().parents[1]/'dashboard/api.py')
api = importlib.util.module_from_spec(spec)
spec.loader.exec_module(api)
app = FastAPI()
app.include_router(api.router)
client = TestClient(app)


def count(sid):
    response = client.post('/compression-count', json={'session_id': sid})
    assert response.status_code == 200
    return response.json()['count']


with TemporaryDirectory() as tmp:
    home = Path(tmp).resolve()
    api.PACKAGE = home/'plugins'/'okuma-temasi'
    api.get_hermes_home = lambda: home
    db = home/'state.db'
    assert count('a') is None and not db.exists()
    conn = sqlite3.connect(db)
    # Deliberately no content column. Exclude inactive rewinds and non-summary rows.
    conn.execute('CREATE TABLE messages(session_id, _compressed_summary, active, compacted)')
    conn.executemany('INSERT INTO messages VALUES(?,?,?,?)', [
        ('a', 1, 0, 1), ('a', 1, 0, 1), ('a', 1, 1, 0),
        ('a', 1, 0, 0), ('a', 0, 1, 0), ('b', 1, 1, 0)])
    conn.commit()
    conn.close()
    before = db.read_bytes()
    assert count('a') == 3 and count('b') == 1 and count("' OR 1=1") == 0
    assert db.read_bytes() == before
    pref = home/'okuma-temasi-short-answers.json'
    pref.symlink_to(db)
    assert client.get('/short-answers').status_code == 403
    assert count('a') == 3, 'unrelated preference errors must not disable the counter'
    pref.unlink()
    pref.write_bytes(b'broken')
    assert client.get('/short-answers').status_code == 422
    assert client.put('/short-answers', json={'enabled': True}).status_code == 200
    assert client.get('/short-answers').json() == {'enabled': True}
    with patch.object(api, 'atomic_write_text', side_effect=OSError('synthetic disk error')):
        response = client.put('/short-answers', json={'enabled': False})
        assert response.status_code == 503 and 'synthetic disk error' not in response.text
    assert client.get('/short-answers').json() == {'enabled': True}
    # Replacing a checked path during connect must not return the other file's count.
    other = home/'replacement.db'
    other.write_bytes(before)
    connect = sqlite3.connect
    def replace_during_open(*args, **kwargs):
        db.rename(home/'original.db')
        db.symlink_to(other)
        return connect(*args, **kwargs)
    with patch.object(sqlite3, 'connect', replace_during_open):
        assert count('a') is None
    db.unlink()
    (home/'original.db').rename(db)
    assert count('a') == 3
    assert db.read_bytes() == before
    api.get_hermes_home = lambda: home/'other'
    assert count('a') is None
print('Compression API checks passed')
