const hizliMenu = (() => {
// The "Aa" quick menu: Size, Font, Line width and Theme in a small box under a titlebar button.
// No state of its own: every value comes from get(key) on each render and every change goes to set(key, value),
// so the Settings page and this box always show the same saved values. The caller re-renders after a change.
// Option lists come from the caller in the panel's own shape: [value, text, font?, aria?].
// Keys passed to get/set: 'size', 'font', 'lineWidth', 'theme'.
// The box opens to the right: the button sits in Hermes' left titlebar cluster (titleBar.center).
const hizliMenu = Object.freeze({
  // shortcut: <details> opens and closes without React state, but Escape and an outside click do not close it; add a useState toggle if users ask.
  render(h, opts) {
    const label=opts.text?.('Readmorph quick settings')??'Readmorph quick settings';
    return h('details', { className: 'rt-hm', style: { position: 'relative' } },
      h('summary', { 'aria-label': label, title: label, style: { listStyle: 'none', cursor: 'default', width: 24, height: 24, display: 'grid', placeItems: 'center', borderRadius: 4, fontSize: 12, fontWeight: 600 } }, 'Aa'),
      hizliMenu.box(h, opts));
  },
  box(h, { text=s=>s, get, set, error, sizes, fonts, lineWidths, themes }) {
    const row = (label, control) => h('div', { key: label, className: 'rt-hm-row', style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 } }, h('span', {}, text(label)), control);
    // A select keeps the option's own value type (55 stays a number); a saved value missing from the list is shown, not replaced.
    const select = (key, label, options) => {
      const value = get(key), list = options.some(o => o[0] === value) || value == null ? options : [[value, String(value)], ...options];
      return h('select', { 'aria-label': text(label), value: value == null ? '' : String(value), onChange: e => { const o = list.find(o => String(o[0]) === e.target.value); if (o) set(key, o[0]); } },
        value == null && h('option', { value: '', disabled: true }, '—'),
        list.map(([v, name]) => h('option', { key: String(v), value: String(v) }, key==='font'&&v==='keep'?text(name):name)));
    };
    const size = get('size');
    // Steps are found from the saved value, so a size Settings set between steps still moves to its neighbour.
    const down = [...sizes].reverse().find(s => s < size), up = sizes.find(s => s > size);
    const step = (caption, aria, to) => h('button', { type: 'button', 'aria-label': text(aria), disabled: to === undefined, onClick: () => set('size', to) }, caption);
    const width = get('lineWidth');
    return h('div', { className: 'rt-hm-box', role: 'group', 'aria-label': text('Readmorph quick settings'), style: { position: 'absolute', top: '100%', left: 0, zIndex: 80, minWidth: 240, display: 'grid', gap: 8, padding: 10, borderRadius: 8, border: '1px solid var(--dt-border, currentColor)', background: 'var(--dt-popover, var(--dt-card, Canvas))', color: 'var(--dt-foreground, CanvasText)', fontSize: 13 } },
      row('Size', h('span', { style: { display: 'flex', alignItems: 'center', gap: 6 } }, step('A−', 'Smaller text', down), h('output', { 'aria-live': 'polite' }, size + '%'), step('A+', 'Larger text', up))),
      row('Font', select('font', 'Font', fonts)),
      row('Line width', h('div', { role: 'group', 'aria-label': text('Line width'), style: { display: 'flex', gap: 2 } },
        lineWidths.map(([v, caption, , aria]) => h('button', { key: String(v), type: 'button', 'aria-pressed': v === width, 'aria-label': text(aria), title: text(aria), onClick: () => set('lineWidth', v) }, text(caption))))),
      row('Theme', select('theme', 'Theme', themes)),error && h('span',{role:'alert'},error));
  },
});

return hizliMenu;
})();
