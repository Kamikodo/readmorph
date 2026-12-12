"""Offline local-profile compression fallback. Run with the Hermes backend environment."""
import importlib.util
import sqlite3
from pathlib import Path
from tempfile import TemporaryDirectory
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
    api.get_hermes_home = lambda: home/'other'
    assert count('a') is None
print('Compression API checks passed')
