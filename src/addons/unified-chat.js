// @part at module scope. The host owns its route, thread and composer at all times.
// This part only finds the one chat the person is looking at, so the Layout tab's geometry (addons/unified-geometry.js) is painted
// on that chat and on no other. It reads no reply text, keeps nothing about a conversation, and listens to no selection or key.
function createUnifiedChat(host, ctx) {
  const doc = globalThis.document, win = doc?.defaultView, state = host?.state || {};
  const get = name => state[name]?.get?.();
  const surface = '[data-chat-surface]';
  const omitted = '[hidden],[inert],[aria-hidden="true"],[data-pane-hidden],[data-okuma-preview],.rt-panel';
  // Attributes first, which cost nothing; the rendered-visibility check, which makes the browser work out styles, only when two
  // surfaces claim the same chat.
  const marked = el => el?.isConnected && !el.closest(omitted);
  const shown = el => (el.checkVisibility ? el.checkVisibility({visibilityProperty:true,opacityProperty:true}) : true);
  const idString = s => typeof s === 'string' && s.trim().length > 0;
  const stops = [];
  let identity = '', root = null, dead = false, directory;
  function owner() {
    const stored = get('focusedStoredSessionId'), runtime = get('focusedSessionId'), o = get('focusedSessionOwner');
    if (![stored,runtime,o?.connectionId,o?.profile].every(idString)) return null;
    return {stored,runtime,key:JSON.stringify([o.connectionId,o.profile,stored,runtime])};
  }
  function route() { return (win?.location.hash.replace(/^#/, '') || win?.location.pathname || '').split(/[?#]/,1)[0]; }
  function locate(o) {
    if (!doc || !o || /^\/settings(?:\/|$)/.test(route())) return null;
    let tiles = Array.from(doc.querySelectorAll(surface)).filter(el => {
      if (!marked(el) || el.hasAttribute('data-chat-unfocused') || el.closest('[data-setup-chat]')) return false;
      const anchor = el.dataset.sessionAnchor, target = el.dataset.composerTarget;
      if (anchor === 'session-tile:'+o.stored && target === 'tile:'+o.stored) return true;
      return anchor === 'workspace' && target === 'main' && get('activeSessionId') === o.runtime && route() === '/'+encodeURIComponent(o.stored);
    });
    if (tiles.length > 1) tiles = tiles.filter(shown);
    return tiles.length === 1 ? tiles[0] : null;
  }
  let geometry, geometryPrefs, spacing, painted='';
  function paintGeometry(){const key=root&&geometryPrefs?JSON.stringify([geometryPrefs,spacing]):'';if(geometry&&key===painted)return;geometry?.();painted=key;geometry=key?unifiedGeometry.apply(root,geometryPrefs,spacing):null;}
  function detach() { geometry?.();geometry=null; painted=''; root=null; }
  function sync() {
    if (dead) return;
    const o = owner();
    if (identity !== (o?.key || '')) { detach(); identity=o?.key || ''; }
    const next = locate(o);
    if (next !== root) { detach(); root=next; if (root) paintGeometry(); }
  }
  function apply(value, contentSpacing) {
    if (dead) return;
    sync(); geometryPrefs=value?.unified ?? value ?? {};spacing=contentSpacing;paintGeometry();
  }
  // A host listen() may return no function or a stop that throws; the other stops still run, then the first error is thrown.
  function dispose(){if(dead)return;dead=true;directory?.disconnect();detach();let failure;for(const stop of stops)if(typeof stop==='function')try{stop();}catch(e){failure??=e;}if(failure)throw failure;}
  if(doc && win) {
    for(const name of ['focusedStoredSessionId','focusedSessionId','focusedSessionOwner','activeSessionId']) {
      const atom=state[name];
      if(atom?.listen) stops.push(atom.listen(sync)); else if(atom?.subscribe) stops.push(atom.subscribe(sync));
    }
    // Observe shell replacement/visibility, not text deltas across background tiles.
    if(win.MutationObserver && doc.body){directory=new win.MutationObserver(records=>{
      if(records.some(r=>r.type==='attributes' ? r.target.matches(surface) || r.target.contains(root) || r.target.querySelector(surface) : [...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1 && (n.matches(surface)||n.querySelector(surface))))) sync();
    });directory.observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-session-anchor','data-composer-target','data-chat-unfocused','data-chat-surface','data-pane-hidden','hidden','inert','aria-hidden']});}
    win.addEventListener('hashchange',sync);
    stops.push(()=>win.removeEventListener('hashchange',sync));sync();
  }
  ctx?.onDispose?.(dispose);
  return {apply,dispose};
}
