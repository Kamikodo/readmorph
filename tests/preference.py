"""Kurulu profilin gerçek API ve Hermes istek ara katmanı; model çağrısı yok."""
import copy
import importlib
import os
import sys
from pathlib import Path

from fastapi import FastAPI
from fastapi.testclient import TestClient
from hermes_cli.middleware import apply_llm_request_middleware as apply

home = Path(os.environ['HERMES_HOME'])
assert __debug__ and Path('/.dockerenv').is_file() and home.parent == Path('/tmp/qa-home/.hermes/profiles')
package = home / 'plugins/okuma-temasi'
sys.path.insert(0, str(package.parent))
api = importlib.import_module('okuma-temasi.dashboard.api')
assert Path(api.__file__).resolve() == package / 'dashboard/api.py'
app = FastAPI()
app.include_router(api.router)
client = TestClient(app)
route = '/short-answers'
rule = (package / 'sabit-kural.txt').read_text()


def expect(value):
    response = client.get(route)
    assert response.status_code == 200 and response.json() == {'enabled': value}


def put(value):
    response = client.put(route, json={'enabled': value})
    assert response.status_code == 200 and response.json() == {'enabled': value}
    expect(value)


def matrix():
    user = [{'role': 'user', 'content': 'QA'}]
    for mode, field, prefix in [
        ('codex_responses', 'instructions', 'base'),
        ('chat_completions', 'messages', [{'role': 'developer', 'content': 'base'}, *user]),
        ('anthropic_messages', 'system', 'base'),
        ('anthropic_messages', 'system', [{'type': 'text', 'text': 'base', 'cache_control': {'type': 'ephemeral'}}]),
    ]:
        req = {field: prefix, 'model': 'qa'}
        if field != 'messages':
            req['input' if field == 'instructions' else 'messages'] = user
        original = copy.deepcopy(req)
        for i, on in enumerate((False, True, False)):
            put(on)
            def payload(platform, turn):
                return apply(req, platform=platform, api_mode=mode, model='qa', session_id='qa', turn_id=turn).payload
            turn = f'{mode}-{type(prefix).__name__}-{i}'
            if i == 1:
                assert payload('cli', turn) == original
            got = payload('desktop', turn)
            want = copy.deepcopy(original)
            if on:
                if field == 'messages':
                    want[field][0]['content'] += '\n\n' + rule
                elif isinstance(prefix, str):
                    want[field] += '\n\n' + rule
                else:
                    want[field].append({'type': 'text', 'text': rule})
                put(False)
                assert payload('desktop', turn) == want  # Aynı tur tercihi sabit kalır.
            assert got == want and req == original, (mode, field, i)
    print('PASS B: 4 istek biçimi OFF/ON/OFF, tur sabitliği, CLI kapsam dışı')


action = sys.argv[1]
if action == 'matrix':
    expect(False)
    for body in ({}, {'enabled': 'false'}, {'enabled': True, 'extra': 1}):
        assert client.put(route, json=body).status_code == 422
        expect(False)
    matrix()
elif action == 'on':
    put(True)
elif action in ('true', 'false'):
    expect(action == 'true')
else:
    raise ValueError(action)
