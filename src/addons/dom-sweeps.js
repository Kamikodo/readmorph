// No SDK row lifecycle: inspect added subtrees for a new chat, never cache a session's DOM.
const rtMessageGroup = '[data-slot="aui_message-group"]';
const rtThreadContent = '[data-slot="aui_thread-content"]';
const rtSurface = '[data-chat-surface]';
// On dispose: a style or class the addon emptied goes, so the element is as Hermes drew it.
// shortcut: a host attribute that was already empty before the addon wrote to it goes too; track the elements written to if that ever matters.
const rtDropEmpty = (el, name) => { if (el.getAttribute(name) === '') el.removeAttribute(name); };
// Local scans may start at the matching block itself, not just its parent.
function rtEachBlock(root, selector, visit) {
  if (root.matches(selector)) visit(root);
  root.querySelectorAll(selector).forEach(visit);
}
// A layout sweep reads all sibling cards before marking any of them. Keep
// both mutation and visibility batches local to a single transcript.
function rtBatchTurn(batches, turn) {
  const parent = turn.parentElement;
  if (!batches.has(parent)) batches.set(parent, []);
  batches.get(parent).push(turn);
}
function rtSweeps(doc, skip, sweep, markdownChange, batchGroups = false) {
  const win = doc.defaultView, pending = new Map();
  const user = "[data-slot='aui_user-message-root']";
  const group = rtMessageGroup;
  // Both controls live inside the surface but outside the transcript. Motion
  // updates the count and the timeline recycles ticks on nearly every frame.
  const scrollControls = 'button.thread-jump-button, [data-slot="thread-timeline"]';
  const assistant = '[data-role="assistant"], [data-slot="aui_assistant-message-root"]';
  const onlyControls = nodes => Array.prototype.every.call(nodes, node => node.matches?.(scrollControls));
  let frame = 0, timer = 0, last = -Infinity;
  const now = () => win.performance?.now?.() ?? Date.now();
  const flush = () => {
    frame = 0; last = now();
    // React can append many complete turns in one commit. Keep layout
    // reads together without scanning the older siblings or another pane.
    const batches = batchGroups && pending.size > 1 ? new Map() : null;
    for (const [root, streamed] of pending) {
      if (!root.isConnected || !root.closest(rtSurface)) continue;
      if (batches && !streamed && root.matches(group)) rtBatchTurn(batches, root);
      else {
        // The code renderer can also queue its markdown within a new group.
        // Its parent will already read the cards. Keep empty-reply cleanup.
        if (batches && root.matches('.aui-md') && pending.get(root.closest(group)) === false &&
            root.querySelector('[data-slot="code-card"]')) continue;
        sweep(root, streamed);
      }
    }
    if (batches) for (const rows of batches.values()) sweep(rows[0], false, rows);
    pending.clear();
  };
  // streamed: queued only by nodes added or removed inside the row (a stream); one other cause makes the sweep a full one.
  const add = (root, streamed = false) => {
    pending.set(root, streamed && pending.get(root) !== false);
    // A timer only exists for a stream-only batch. Each additional block
    // shares that deadline. A full scan still promotes the batch immediately.
    if (frame || (timer && streamed)) return;
    const wait = streamed ? Math.max(0, rtSweeps.STREAM_GAP - (now() - last)) : 0;
    if (wait > 0) { if (!timer) timer = win.setTimeout(() => { timer = 0; if (!frame) frame = win.requestAnimationFrame(flush); }, wait); return; }
    if (timer) { win.clearTimeout(timer); timer = 0; }
    frame = win.requestAnimationFrame(flush);
  };
  const all = () => doc.querySelectorAll(rtSurface).forEach(el => add(el));
  const change = r => {
    const el = r.target.nodeType === 1 ? r.target : r.target.parentElement;
    if (!el || el.closest(skip) || el.closest(scrollControls)) return;
    // Mount/unmount targets the parent. Keep mixed records: the same commit
    // may also have inserted a real message.
    if (r.type === 'childList' && (r.addedNodes.length || r.removedNodes.length) &&
        onlyControls(r.addedNodes) && onlyControls(r.removedNodes)) return;
    // Injected controls contain no message content. Removals still go through
    // the normal path so the plugin can repair controls replaced by the host.
    if (r.type === 'childList' && !r.removedNodes.length && r.addedNodes.length === 1 &&
        r.addedNodes[0].hasAttribute?.('data-rt-bubble-tools')) return;
    const surface = el.closest(rtSurface);
    if (!surface) {
      for (const node of r.addedNodes) if (node.nodeType === 1) {
        if (node.matches(rtSurface)) add(node); else node.querySelectorAll(rtSurface).forEach(el => add(el));
      }
      return;
    }
    // Hermes updates activity, errors and timestamps outside markdown, inside the reply.
    const row = el.closest(`.aui-md, ${user}, ${assistant}`);
    // A status label or timestamp ticking beside markdown has no content to
    // decorate. It must not promote the pending markdown timer to a full scan.
    // Keep structural changes and text inside code and tables on the normal path.
    if (row?.matches(assistant) && el.matches('span, time') &&
        (r.type === 'characterData' || (r.type === 'childList' &&
          [...r.addedNodes, ...r.removedNodes].every(n => n.nodeType === 3))) &&
        !el.closest('code, pre, .aui-md-table')) return;
    // Give each addon a chance to narrow the work while retaining the same
    // stream timer, disconnected-node checks and final flush.
    if (markdownChange && row?.matches('.aui-md') && markdownChange(el, r, add)) return;
    // Hermes wraps historical turns in independent groups, followed by a
    // composer spacer. Removing whole groups does not change their neighbours'
    // internal layout. Keep the conservative fallback for mixed changes.
    if (!row && el.matches(rtThreadContent) && r.type === 'childList' &&
        (r.addedNodes.length || r.removedNodes.length) &&
        [...r.addedNodes, ...r.removedNodes].every(n => n.matches?.(group))) {
      for (const node of r.addedNodes) add(node);
      return;
    }
    // A new assistant reply at the tail cannot split an image/auto-prompt pair.
    // Keep the initial pass immediate, but never re-read every previous code card and table.
    // A splice, a removal or an unknown wrapper still gets the full pass.
    if (!row && r.type === 'childList' && !r.nextSibling && !r.removedNodes.length &&
        r.addedNodes.length === 1 && r.addedNodes[0].matches?.(assistant)) {
      add(r.addedNodes[0]);
      return;
    }
    add(row || el.closest(group) || surface, (r.type === 'childList' || r.type === 'characterData') && Boolean(row?.matches('.aui-md')));
    // Auto-prompt visibility depends on the image in either neighbouring user row.
    if (row?.matches(user)) for (const n of [row.previousElementSibling,row.nextElementSibling]) if (n?.matches(user)) add(n);
  };
  return {all, change, stop(){ if (frame) win.cancelAnimationFrame(frame); if (timer) win.clearTimeout(timer); frame = timer = 0; pending.clear(); }};
}
// Milliseconds between two sweeps of a reply that is streaming.
rtSweeps.STREAM_GAP = 250;

// Measuring a descendant of a skipped Hermes turn forces Chrome to lay out
// its contents. Observe the turn itself and replay only dirty turns near view.
// Geometry reads stay synchronous for the live tail and hosts without IO.
function rtMeasureTurns(win, sweep, {deferHistory = false, batchGroups = false} = {}) {
  // During prepend Hermes temporarily renders old turns without the virtual
  // class to preserve its scroll anchor. Don't force their descendants open.
  const historical = turn => {
    for (let i = 0; i < 6; i++) {
      turn = turn.nextElementSibling;
      if (!turn?.matches(rtMessageGroup)) return false;
    }
    return true;
  };
  const visible = new WeakSet(), dirty = new WeakSet();
  let observer, stopped = false;
  // Scroll position depends on geometry, but not on JSON colours. Only queue
  // colour work, per chat, and discard turns that leave before scrolling ends.
  const scrolling = new Map();
  const doc = win.document;
  const onScroll = event => {
    const surface = event.target.closest?.(rtSurface);
    if (!surface) return;
    let state = scrolling.get(surface);
    if (!state) {
      state = {pending:new Set()};
      scrolling.set(surface, state);
    } else win.clearTimeout(state.timer);
    state.timer = win.setTimeout(() => {
      scrolling.delete(surface);
      for (const turn of state.pending) {
        if (turn.isConnected && visible.has(turn) && turn.closest(rtSurface) === surface &&
            dirty.delete(turn)) sweep(turn, false);
      }
    }, 100);
  };
  // The scroll that mounts history can precede its first observation.
  const watchScroll = deferHistory && win.IntersectionObserver;
  if (watchScroll) doc.addEventListener('scroll', onScroll, {capture:true, passive:true});
  const receive = entries => {
    if (stopped) return;
    const batches = batchGroups ? new Map() : null;
    for (const {target, isIntersecting} of entries) {
      if (!target.isConnected || !target.closest(rtSurface)) {
        observer.unobserve(target);
        visible.delete(target);
        dirty.delete(target);
      } else if (!isIntersecting) {
        visible.delete(target);
      } else {
        visible.add(target);
        const state = scrolling.get(target.closest(rtSurface));
        if (state && dirty.has(target)) state.pending.add(target);
        else if (dirty.delete(target)) {
          if (batches) rtBatchTurn(batches, target);
          else sweep(target, false);
        }
      }
    }
    if (batches) for (const rows of batches.values()) sweep(rows[0], false, rows);
  };
  const measureNow = (block, deferBackfill = false) => {
    if (!win.IntersectionObserver) return true;
    const turn = block.closest(rtMessageGroup);
    if (!turn) return true;
    if (visible.has(turn)) {
      const state = deferHistory && scrolling.get(turn.closest(rtSurface));
      if (!state) return true;
      dirty.add(turn);
      state.pending.add(turn);
      return false;
    }
    if (!(turn.classList.contains('[content-visibility:auto]') ||
        turn.style.contentVisibility === 'auto' || ((deferHistory || deferBackfill) && historical(turn)))) return true;
    if (!dirty.has(turn)) {
      dirty.add(turn);
      if (!observer) observer = new win.IntersectionObserver(receive, {rootMargin:'400px 0px'});
      observer.observe(turn);
    }
    return false;
  };
  return {measureNow, stop() {
    stopped = true;
    observer?.disconnect();
    if (watchScroll) doc.removeEventListener('scroll', onScroll, true);
    for (const state of scrolling.values()) win.clearTimeout(state.timer);
    scrolling.clear();
  }};
}
