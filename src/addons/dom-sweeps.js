// No SDK row lifecycle: inspect added subtrees for a new chat, never cache a session's DOM.
const rtSurface = '[data-chat-surface]';
// On dispose: a style or class the addon emptied goes, so the element is as Hermes drew it.
// shortcut: a host attribute that was already empty before the addon wrote to it goes too; track the elements written to if that ever matters.
const rtDropEmpty = (el, name) => { if (el.getAttribute(name) === '') el.removeAttribute(name); };
function rtSweeps(doc, skip, sweep) {
  const win = doc.defaultView, pending = new Set();
  const user = "[data-slot='aui_user-message-root']";
  let frame = 0;
  const flush = () => {
    frame = 0;
    for (const root of pending) if (root.isConnected && root.closest(rtSurface)) sweep(root);
    pending.clear();
  };
  const add = root => {
    pending.add(root);
    if (!frame) frame = win.requestAnimationFrame(flush);
  };
  const all = () => doc.querySelectorAll(rtSurface).forEach(add);
  const change = r => {
    const el = r.target.nodeType === 1 ? r.target : r.target.parentElement;
    if (!el || el.closest(skip)) return;
    const surface = el.closest(rtSurface);
    if (!surface) {
      for (const node of r.addedNodes) if (node.nodeType === 1) {
        if (node.matches(rtSurface)) add(node); else node.querySelectorAll(rtSurface).forEach(add);
      }
      return;
    }
    const row = el.closest(`.aui-md, ${user}`);
    add(row || surface);
    // Auto-prompt visibility depends on the image in either neighbouring user row.
    if (row?.matches(user)) for (const n of [row.previousElementSibling,row.nextElementSibling]) if (n?.matches(user)) add(n);
  };
  return {all, change, stop(){ if (frame) win.cancelAnimationFrame(frame); pending.clear(); }};
}
