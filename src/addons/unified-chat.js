// @part at module scope. The host owns its route, thread and composer at all times.
function createUnifiedChat(host, ctx) {
  const doc = globalThis.document, win = doc?.defaultView, state = host?.state || {};
  const get = name => state[name]?.get?.();
  const surface = '[data-chat-surface]', viewport = '[data-slot="aui_thread-viewport"] > [data-slot="aui_thread-content"]';
  const message = '[data-slot="aui_assistant-message-root"][data-role="assistant"][data-message-id]';
  const prose = ':scope > [data-slot="aui_assistant-message-content"] > .aui-md.prose';
  const omitted = '[hidden],[inert],[aria-hidden="true"],[data-pane-hidden],[data-slot="aui_reasoning-text"],[data-okuma-preview],.rt-panel,[data-rm-reading],script,style,button,input,textarea,select,svg,[contenteditable]:not([contenteditable="false"])';
  const live = el => {
    if(!el?.isConnected || el.closest(omitted))return false;
    if(el.checkVisibility)return el.checkVisibility({visibilityProperty:true,opacityProperty:true});
    for(let n=el;n;n=n.parentElement){const css=win.getComputedStyle(n);if(css.display==='none' || css.visibility==='hidden' || css.visibility==='collapse' || css.opacity==='0')return false;}
    return true;
  };
  const all = (el, selector) => Array.from(el.querySelectorAll(selector));
  const idString = s => typeof s === 'string' && s.trim().length > 0;
  const stops = [], rowOwner = new WeakMap();
  let identity = '', serial = 0, root = null, memory = null, dead = false, settings = {}, reading = null, observer, directory;
  function owner() {
    const stored = get('focusedStoredSessionId'), runtime = get('focusedSessionId'), o = get('focusedSessionOwner');
    if (![stored,runtime,o?.connectionId,o?.profile].every(idString)) return null;
    return {stored,runtime,key:JSON.stringify([o.connectionId,o.profile,stored,runtime])};
  }
  function route() { return (win?.location.hash.replace(/^#/, '') || win?.location.pathname || '').split(/[?#]/,1)[0]; }
  function locate(o) {
    if (!doc || !o || /^\/settings(?:\/|$)/.test(route())) return null;
    const tiles = all(doc,surface).filter(el => {
      if (!live(el) || el.hasAttribute('data-chat-unfocused') || el.closest('[data-setup-chat]')) return false;
      const anchor = el.dataset.sessionAnchor, target = el.dataset.composerTarget;
      if (anchor === 'session-tile:'+o.stored && target === 'tile:'+o.stored) return true;
      return anchor === 'workspace' && target === 'main' && get('activeSessionId') === o.runtime && route() === '/'+encodeURIComponent(o.stored);
    });
    return tiles.length === 1 ? tiles[0] : null;
  }
  function rows(tailOnly=false, range=null) {
    if (!root) return [];
    const threads = all(root,viewport).filter(el => el.closest(surface) === root && live(el));
    if (threads.length !== 1) return [];
    // The tail path checks visibility only for rows it claims or reads; a row this identity already claimed and does not read
    // needs no check. Same rows, same claims as checking every row first (a selection drag or a theme switch rescans each time).
    const seen = new Map(), shown = el => { if (!seen.has(el)) seen.set(el,live(el)); return seen.get(el); };
    let items = all(threads[0],message).filter(el => el.closest(surface) === root && !el.parentElement.closest('[data-message-id]'));
    if (!tailOnly) items = items.filter(shown);
    const byId = new Map(), duplicates = new Set();
    for (const el of items) { const id = el.dataset.messageId; (byId.get(id) ?? byId.set(id,[]).get(id)).push(el); }
    for (const [id,els] of byId) if (els.length > 1 && els.filter(shown).length > 1) duplicates.add(id);
    const result=[];
    for (const el of (tailOnly ? items.reverse() : items)) {
      const id = el.dataset.messageId, mine = rowOwner.get(el);
      if (!idString(id) || duplicates.has(id) || (mine!==undefined && mine!==identity)) continue;
      const older=tailOnly && result.length===2, used=!older || (range && el.contains(range.commonAncestorContainer));
      if ((mine!==identity || used) && !shown(el)) continue;
      rowOwner.set(el,identity);
      if (!used) continue;
      const parts = all(el,prose).filter(p => p.closest('[data-message-id]') === el && live(p));
      if (!parts.length) continue;
      if (!older) result.push({id,el,parts});
      else if (parts.some(p=>p.contains(range.commonAncestorContainer))) result[1]={id,el,parts};
    }
    return tailOnly ? result.reverse() : result;
  }
  // Read rendered text only: no hidden fallback text, attributes, copied HTML or tool controls.
  function text(node, limit, range) {
    let out = '';
    const walker = doc.createTreeWalker(node, 5, {acceptNode(n) {
      if (range && !range.intersectsNode(n)) return 2;
      return n.nodeType === 1 && (!live(n) || n.matches('[data-message-id]')) ? 2 : 1;
    }});
    let n;
    while (out.length < limit && (n=walker.nextNode())) {
      if (n.nodeType === 1) { if (/^(P|H[1-6]|PRE|LI|TR|DIV|BR)$/.test(n.tagName) && out) out+='\n'; continue; }
      const start = range?.startContainer === n ? range.startOffset : 0;
      const end = range?.endContainer === n ? range.endOffset : n.length;
      out += n.substringData(start, Math.min(limit-out.length, end-start));
    }
    return node.localName==='pre' ? out : out.trim();
  }
  function capture() {
    const responses = []; let selection = '';
    const sel = doc.getSelection(), range = sel?.rangeCount === 1 && !sel.isCollapsed ? sel.getRangeAt(0) : null;
    for (const {id,parts} of rows(true,range)) {
      let value = '';
      for (const part of parts) {
        if (range && part.contains(range.startContainer) && part.contains(range.endContainer)) selection = text(part,4000,range);
        if (value.length < 12000) value += (value?'\n':'') + text(part,12000-value.length);
      }
      if (value.trim()) responses.push({id,text:value.slice(0,12000)});
    }
    memory = responses.length ? {sessionKey:'focused:'+serial,responses,selection} : null;
  }
  let geometry, geometryPrefs, spacing;
  function paintGeometry(){geometry?.();geometry=root&&geometryPrefs?unifiedGeometry.apply(root,geometryPrefs,spacing):null;}
  function detach() { observer?.disconnect(); geometry?.();geometry=null;reading?.dispose(); reading=null; root=null; }
  function sync() {
    if (dead) return;
    const o = owner();
    if (identity !== (o?.key || '')) { detach(); memory=null; identity=o?.key || ''; serial++; }
    const next = locate(o);
    if (next !== root) { detach(); root=next; if (root) {observeRoot();paintGeometry();} }
    // Settings overlays a still-mounted workspace. Never sample behind it.
    if (!root && !(o && /^\/settings(?:\/|$)/.test(route()))) memory=null;
  }
  function observeRoot() {
    if (!win.MutationObserver) return;
    observer = new win.MutationObserver(records => {
      if (busy() || !records.some(r => {
        const el=r.target.nodeType===1 ? r.target : r.target.parentElement;
        if (!el || el.closest('[data-rm-reading]')) return false;
        if (el.closest(viewport) || (r.type==='attributes' && (r.attributeName==='data-slot' || el.querySelector(viewport)))) return true;
        return [...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1 && (n.matches('[data-slot="aui_thread-content"]') || n.querySelector('[data-slot="aui_thread-content"]')));
      })) return;
      sync(); if (root) {
        if(reading && !hasThread()){reading.dispose();reading=null;}
        else if(reading)reading.refresh();else attachReading();
        capture();
      }
    });
    observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['data-slot','data-role','data-message-id','class','hidden','inert','aria-hidden']});
    attachReading();
    if (!busy()) capture();
  }
  function busy() {const r=get('focusedSessionId'), flags=get('busyBySession');return get('busy')===true || flags?.[r]===true;}
  function hasThread(){return root && all(root,viewport).filter(el=>el.closest(surface)===root && live(el)).length===1;}
  function attachReading() {
    if (!root || !Object.values(settings).some(v=>v===true) || !hasThread()) return;
    const here=root;
    reading = createUnifiedReading(here,settings,{rows,text,live,busy,valid:()=>!dead && owner()?.key===identity && locate(owner())===here});
  }
  let wasBusy=busy();
  function update() {
    sync(); const working=busy();
    if(reading)reading.turn(working);else if(!working)attachReading();
    if(wasBusy && !working && root)capture();
    wasBusy=working;
  }
  function selectionChange(){
    if(!root || busy() || /^\/settings(?:\/|$)/.test(route()))return;
    const sel=doc.getSelection();
    if(sel?.isCollapsed || !root.contains(sel?.anchorNode) || !root.contains(sel?.focusNode)){if(memory)memory.selection='';return;}
    sync();if(root)capture();
  }
  function snapshot() {
    sync(); if (dead) return null;
    if (root) capture();
    return memory && {...memory,responses:memory.responses.map(r=>({...r}))};
  }
  function apply(value, contentSpacing) {
    if (dead) return;
    const next = value?.unified ?? value ?? {}, prefs={};
    for (const key of ['nav','focus','ruler','systemColors','highContrast','reduceMotion','announce']) if(next[key]===true) prefs[key]=true;
    if(Number.isFinite(next.rulerPos) && next.rulerPos>=5 && next.rulerPos<=95) prefs.rulerPos=next.rulerPos;
    sync(); settings=prefs;geometryPrefs=next;spacing=contentSpacing;paintGeometry();
    if(reading && Object.values(prefs).some(v=>v===true)) reading.configure(prefs);
    else {reading?.dispose();reading=null;attachReading();}
  }
  // A host listen() may return no function or a stop that throws; the other stops still run, then the first error is thrown.
  function dispose(){if(dead)return;dead=true;directory?.disconnect();detach();let failure;for(const stop of stops)if(typeof stop==='function')try{stop();}catch(e){failure??=e;}memory=null;if(failure)throw failure;}
  if(doc && win) {
    for(const name of ['focusedStoredSessionId','focusedSessionId','focusedSessionOwner','activeSessionId','busy','busyBySession']) {
      const atom=state[name], changed=name==='busyBySession' || name==='busy' ? ()=>{if(busy()!==wasBusy)update();} : update;
      if(atom?.listen) stops.push(atom.listen(changed)); else if(atom?.subscribe) stops.push(atom.subscribe(changed));
    }
    // Observe shell replacement/visibility, not text deltas across background tiles.
    if(win.MutationObserver && doc.body){directory=new win.MutationObserver(records=>{
      if(records.some(r=>r.type==='attributes' ? r.target.matches(surface) || r.target.contains(root) || r.target.querySelector(surface) : [...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1 && (n.matches(surface)||n.querySelector(surface))))) update();
    });directory.observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-session-anchor','data-composer-target','data-chat-unfocused','data-chat-surface','data-pane-hidden','hidden','inert','aria-hidden']});}
    win.addEventListener('hashchange',update);doc.addEventListener('selectionchange',selectionChange);
    stops.push(()=>win.removeEventListener('hashchange',update),()=>doc.removeEventListener('selectionchange',selectionChange));sync();
  }
  ctx?.onDispose?.(dispose);
  return {apply,dispose,snapshot};
}
