// No SDK row lifecycle: inspect added subtrees for a new chat, never cache a session's DOM.
const rtSurface = '[data-chat-surface]';
// On dispose: a style or class the addon emptied goes, so the element is as Hermes drew it.
// shortcut: a host attribute that was already empty before the addon wrote to it goes too; track the elements written to if that ever matters.
const rtDropEmpty = (el, name) => { if (el.getAttribute(name) === '') el.removeAttribute(name); };
function rtSweeps(doc, skip, sweep) {
  const win = doc.defaultView, pending = new Map();
  const user = "[data-slot='aui_user-message-root']";
  let frame = 0, timer = 0, last = -Infinity;
  const now = () => win.performance?.now?.() ?? Date.now();
  const flush = () => {
    frame = 0; last = now();
    for (const [root, streamed] of pending) if (root.isConnected && root.closest(rtSurface)) sweep(root, streamed);
    pending.clear();
  };
  // streamed: queued only by nodes added or removed inside the row (a stream); one other cause makes the sweep a full one.
  const add = (root, streamed = false) => {
    pending.set(root, streamed && pending.get(root) !== false);
    if (frame) return;
    // Only streamed rows waiting: the sweep waits until STREAM_GAP has passed since the last one (at once after a pause).
    let streaming = true; for (const s of pending.values()) if (s !== true) { streaming = false; break; }
    const wait = streaming ? Math.max(0, rtSweeps.STREAM_GAP - (now() - last)) : 0;
    if (wait > 0) { if (!timer) timer = win.setTimeout(() => { timer = 0; if (!frame) frame = win.requestAnimationFrame(flush); }, wait); return; }
    if (timer) { win.clearTimeout(timer); timer = 0; }
    frame = win.requestAnimationFrame(flush);
  };
  const all = () => doc.querySelectorAll(rtSurface).forEach(el => add(el));
  const change = r => {
    const el = r.target.nodeType === 1 ? r.target : r.target.parentElement;
    if (!el || el.closest(skip)) return;
    const surface = el.closest(rtSurface);
    if (!surface) {
      for (const node of r.addedNodes) if (node.nodeType === 1) {
        if (node.matches(rtSurface)) add(node); else node.querySelectorAll(rtSurface).forEach(el => add(el));
      }
      return;
    }
    const row = el.closest(`.aui-md, ${user}`);
    add(row || surface, r.type === 'childList' && Boolean(row?.matches('.aui-md')));
    // Auto-prompt visibility depends on the image in either neighbouring user row.
    if (row?.matches(user)) for (const n of [row.previousElementSibling,row.nextElementSibling]) if (n?.matches(user)) add(n);
  };
  return {all, change, stop(){ if (frame) win.cancelAnimationFrame(frame); if (timer) win.clearTimeout(timer); frame = timer = 0; pending.clear(); }};
}
// Milliseconds between two sweeps of a reply that is streaming.
rtSweeps.STREAM_GAP = 250;
