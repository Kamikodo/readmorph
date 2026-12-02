from contextvars import ContextVar
from pathlib import Path
from hermes_constants import get_hermes_home
from .dashboard.api import enabled

RULE = Path(__file__).with_name('sabit-kural.txt').read_text(encoding='utf-8')
# Normal Desktop runs each prompt on its own worker and invokes request middleware inline.
_snapshot = ContextVar('okuma_temasi_turn', default=None)


def short_answers(request, platform, api_mode, session_id='', turn_id='', task_id='', **_):
    if not session_id or not turn_id or platform != 'desktop' or api_mode not in ('codex_responses', 'chat_completions', 'anthropic_messages'):
        return None
    # Compaction may rotate session_id, but the loop keeps its task_id and turn_id.
    key = (get_hermes_home().resolve(), task_id or session_id, turn_id)
    snapshot = _snapshot.get()
    if snapshot is None or snapshot[0] != key:
        try:
            snapshot = (key, enabled())
        except PermissionError:
            return None
        except (OSError, ValueError):
            _snapshot.set((key, False))
            raise  # Report the read failure through Hermes; don't switch styles mid-turn.
        _snapshot.set(snapshot)
    if not snapshot[1]:
        return None
    if api_mode == 'anthropic_messages':
        system = request.get('system', '')
        if isinstance(system, list):
            # Preserve the host's cached prefix and its cache-control blocks.
            system = [*system, {'type': 'text', 'text': RULE}]
        elif isinstance(system, str):
            system += ('\n\n' if system else '') + RULE
        else:
            return None
        return {'request': {**request, 'system': system}}
    if api_mode == 'codex_responses':
        base = request.get('instructions') or ''
        return {'request': {**request, 'instructions': base + ('\n\n' if base else '') + RULE}}
    messages = list(request['messages'])
    if messages and messages[0].get('role') in ('system', 'developer') and isinstance(messages[0].get('content'), str):
        messages[0] = {**messages[0], 'content': messages[0]['content'] + '\n\n' + RULE}
    else:
        messages.insert(0, {'role':'system', 'content':RULE})
    return {'request': {**request, 'messages':messages}}


def register(ctx):
    ctx.register_middleware('llm_request', short_answers)
