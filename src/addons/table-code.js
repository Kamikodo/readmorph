const tabloKod = (() => {
// Three layout features of the merged plugin: wrap long code lines, a copy button on tables, wide tables that
// scroll sideways. Same keys as the layout groups; a switched-off key emits nothing.
// attach() only adds a neutral, hidden button; css() decides whether it shows.
const TABLE = '[data-chat-surface] .aui-md-table';
// The composer, as color-extras names it, and Hermes' dock around it: a key there also changes the dock's strips and its hidden
// textarea. Typing adds no table and must not trigger a sweep. The dock holds no chat message.
// shortcut: a table that appears inside the dock gets its button only at the next change outside it; sweep the dock too if Hermes ever shows tables there.
// Same composer skip in layout.mjs, color-extras.mjs and table-code.mjs (tests/composer-skip.test.mjs keeps them equal).
const SKIP = "[data-slot='composer-dock'], [data-slot='composer-rich-input'], [data-slot='composer-input'], textarea, [contenteditable]:not([contenteditable='false'])";
const icons = { copy: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'], check: ['M5 12l5 5l10 -10'] };
// The preview renders the same button itself, so both places stay in step.
const buttons = Object.freeze([Object.freeze({ tool: 'copy', label: 'Copy table', paths: icons.copy })]);
const svg = paths => `<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths.map(d => `<path d="${d}"/>`).join('')}</svg>`;

function css(scope, value) {
  if (typeof scope !== 'string' || !scope.trim() || !value) return '';
  const S = scope.includes(',') ? `:is(${scope})` : scope, out = [], tools = `${S} [data-rt-table-tools]`;
  if (value.wrapCode === true) out.push(`${S} [data-chat-surface] [data-slot='code-card'] :is(pre, pre code) {
  white-space: pre-wrap !important;
  overflow-wrap: anywhere !important;
}`);
  // Striped rows off: the theme sets --rt-stripe without !important, so this plain-row value wins on the row and on the pinned first column.
  if (value.stripedRows === false) out.push(`${S} .aui-md tbody tr:nth-child(even) { --rt-stripe: transparent !important; }`);
  // The button floats over the table's top right corner and takes no room: no cell, column or row of its own, so the table
  // is laid out the same with the switch on and off. It is filled like the header and stays at the right edge of a table
  // that scrolls sideways, so header text never shows through it. It shows only while the pointer is on the table, the
  // keyboard focus is on it or its "copied" mark lasts; hidden, it covers no header text and takes no click (Tab still reaches it).
  // A screen with no hover (a phone or tablet on Hermes' web app) shows it all the time; the last header cell then keeps room for it at its end,
  // so the button does not cover that header's last words. shortcut: mid-scroll it still covers whichever header is at the right edge; move it out of the header row if that bothers.
  // z-index 2: above the fixed first column of Wide tables scroll.
  if (value.tableCopy === true) out.push(`${tools} {
  position: sticky;
  left: 0;
  z-index: 2;
  display: flex;
  justify-content: flex-end;
  height: 0;
}
${tools} button {
  flex: none;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 26px;
  margin-top: 2px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: var(--dt-card, Canvas);
  color: var(--dt-muted-foreground, GrayText);
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
}
${S} .aui-md-table:hover > [data-rt-table-tools] button, ${tools} button:is(:focus-visible, [data-copied]) { opacity: 1; pointer-events: auto; }
@media (hover: none) {
  ${tools} button { opacity: 1; pointer-events: auto; }
  ${S} .aui-md-table:has(> [data-rt-table-tools]) > table > thead > tr > th:last-child { padding-inline-end: calc(1em + 32px); }
}
${tools} button:is(:hover, :focus-visible, [data-copied]) { color: var(--dt-foreground, CanvasText); }
${tools} button > svg + svg, ${tools} button[data-copied] > svg:first-child { display: none; }
${tools} button[data-copied] > svg + svg { display: block; }
${tools} [data-rt-tool='copy'] { display: inline-flex !important; }`);
  // Hermes gives every scrollbar half a rem of room, which left an empty strip under a table that scrolls. The bar is
  // hidden; a thin thumb over the table's bottom edge shows under the pointer instead, and only while the table overflows
  // (the keyframes that show and move it need an active scroll timeline).
  // shortcut: the thumb cannot be dragged and has a fixed length; make it a real element with pointer handling if dragging is asked for.
  // The edge fade masks the whole box, Copy table included: a second, opaque layer over the button (30x26, 2px down) keeps the top right corner whole.
  // Only the right edge fades: the first column stays at the left edge while the rest scrolls under it, and a left fade would fade that column.
  // Instead, once the table is scrolled, a hairline on the column's right edge shows that text runs under it.
  // Its cells are filled solid in every theme: the chat ground (Hermes' --ui-bg-chrome stays opaque even under glass; the preview sets it too), with
  // the row stripe (color-extras's --rt-stripe) on top. A Reading theme's header fill (color-extras, layered !important) wins on the header cell.
  // Only a box that attach marked data-rt-pin (room enough for the rest, see PIN_BOX) pins its first column; elsewhere it scrolls with the others.
  // Row lines off: no line between body rows. The theme's line takes its width from --rt-row-line (color-extras, graphite-colors),
  // Hermes' own (a 1px bottom border on every row) is zeroed. The header line stays. As with Striped rows, off is what emits.
  if (value.tableLines === false) out.push(`${S} ${TABLE} { --rt-row-line: 0px; }
${S} ${TABLE} > table > tbody > tr { border-bottom-width: 0 !important; }`);
  // Every reply table, Wide tables on or off: as wide as its content and on the left, at most the message column, and a
  // wider one scrolls inside its own box (Hermes' box has overflow-x: auto). Hermes' w-full and 18rem floor would stretch a short one.
  // Hand-sized columns (table-fixed, percentages of the box) keep the full-width box. Not tied to a key: always emitted.
  out.push(`${S} ${TABLE} { border-width: 0 !important; padding: 0 !important; }
${S} ${TABLE}:not(:has(> table.table-fixed)) { width: fit-content; max-width: 100%; }
${S} ${TABLE} > table:not(.table-fixed) { width: auto !important; min-width: 0 !important; }`);
  const corner = value.tableCopy === true ? ', linear-gradient(black, black)' : '';
  if (value.wideTables === true) out.push(`${S} ${TABLE} { overflow-x: auto !important; max-width: 100%; }
${S} ${TABLE}::-webkit-scrollbar { display: none; }
${S} ${TABLE}[data-rt-pin] > table > :is(thead, tbody, tfoot) > tr > :first-child {
  position: sticky;
  left: 0;
  z-index: 1;
  background-color: var(--rt-stripe-ground, var(--ui-bg-chrome, var(--dt-background, Canvas)));
  background-image: linear-gradient(var(--rt-stripe, transparent), var(--rt-stripe, transparent));
  animation: rt-table-pin linear both;
  animation-timeline: scroll(nearest inline);
}
@keyframes rt-table-pin { from { box-shadow: none; } 1%, to { box-shadow: inset -1px 0 0 var(--rt-line, color-mix(in srgb, currentColor 22%, transparent)); } }
${S} ${TABLE}::after {
  content: '';
  position: sticky;
  left: 0;
  z-index: 2;
  display: block;
  height: 3px;
  margin-top: -3px;
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
  background: linear-gradient(currentColor, currentColor) 0 0 / 30% 100% no-repeat;
  transition: opacity 0.15s;
  animation: rt-table-thumb linear both;
  animation-timeline: scroll(nearest inline);
}
${S} ${TABLE}:hover::after { opacity: 0.4; }
@keyframes rt-table-thumb { from { visibility: visible; background-position-x: 0%; } to { visibility: visible; background-position-x: 100%; } }
${S} ${TABLE} { animation: rt-table-fade linear both; animation-timeline: scroll(self inline);${corner ? ` -webkit-mask-size: 100% 100%, 32px 30px; mask-size: 100% 100%, 32px 30px; -webkit-mask-position: 0 0, right top; mask-position: 0 0, right top; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat;` : ''} }
@keyframes rt-table-fade {
  0%, 99% { -webkit-mask-image: linear-gradient(to right, black calc(100% - 28px), transparent)${corner}; mask-image: linear-gradient(to right, black calc(100% - 28px), transparent)${corner}; }
  100% { -webkit-mask-image: linear-gradient(black, black)${corner}; mask-image: linear-gradient(black, black)${corner}; }
}
${S} ${TABLE} > table:not(.table-fixed) {
  width: max-content !important;
  max-width: none !important;
}
${S} ${TABLE} > table:not(.table-fixed) :is(th, td) { max-width: 24rem; }
${S} ${TABLE} > table.table-fixed {
  width: max(100%, calc(var(--rt-cols, 1) * 9rem), var(--rt-fixed-min, 0px)) !important;
  max-width: none !important;
}`);
  return out.join('\n');
}

// Rows as lines, cells separated by tabs: pastes into a sheet or a text file.
// A cell a sheet would run as a formula (=, @, or + / - not starting a number) gets a leading apostrophe, so it pastes as text.
const cellText = c => { const t = (c.textContent || '').replace(/\s+/g, ' ').trim(); return /^(?:[=@]|[+-](?![\d.]|$))/.test(t) ? "'" + t : t; };
const tableText = wrap => [...wrap.querySelectorAll('tr')].map(tr => [...tr.children].map(cellText).join('\t')).join('\n');
// The same rows as a bare HTML table. Cell text is escaped, so chat content never becomes markup; no formula apostrophe here.
const esc = s => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const tableHtml = wrap => '<table>' + [...wrap.querySelectorAll('tr')].map(tr => '<tr>' + [...tr.children].map(c => {
  const tag = c.tagName === 'TH' ? 'th' : 'td';
  return `<${tag}>${esc((c.textContent || '').replace(/\s+/g, ' ').trim())}</${tag}>`;
}).join('') + '</tr>').join('') + '</table>';

// The pending "copied" timer of each button: a second press starts the 1200 ms again.
function copyTable(button, wrap, win, copiedTimers, stopped) {
  const done = () => {
    if (stopped() || !button.isConnected) return;
    button.setAttribute('data-copied', ''); button.title = uiText('Copied'); button.setAttribute('aria-label', button.title);
    if (copiedTimers.has(button)) win.clearTimeout(copiedTimers.get(button));
    copiedTimers.set(button, win.setTimeout(() => { copiedTimers.delete(button); button.removeAttribute('data-copied'); button.title = uiText('Copy table'); button.setAttribute('aria-label', button.title); }, 1200));
  };
  // Both forms in one item where the clipboard takes them (a word processor or a mail pastes a table), else the plain text alone.
  // A missing or refused clipboard leaves the button as it was.
  const clip = win.navigator.clipboard, Item = win.ClipboardItem;
  if (!clip?.write && !clip?.writeText) return Promise.resolve();
  const text = tableText(wrap);
  const plain = () => !stopped() && clip.writeText(text);
  const rich = () => !stopped() && clip.write([new Item({
    'text/plain': new win.Blob([text], { type: 'text/plain' }),
    'text/html': new win.Blob([tableHtml(wrap)], { type: 'text/html' }),
  })]);
  return Promise.resolve().then(Item && clip.write ? () => Promise.resolve().then(rich).catch(plain) : plain).then(done, () => {});
}

// The table width at which every hand-sized column (Hermes keeps them as percentages) is at least Hermes' own drag floor
// (MIN_COLUMN_PX, 48px, in markdown-table.tsx) and as wide as its header text, so the wide-table rule never cuts a header.
// shortcut: a long header on a column dragged very narrow widens the table (it scrolls); cap it if such tables get too wide.
// Only the header's text runs are measured: the cell's or a wrapper's box grows with the table this width sets.
const textWidth = (th, doc) => {
  const walk = doc.createTreeWalker(th, 4 /* NodeFilter.SHOW_TEXT */), range = doc.createRange();
  let width = 0;
  while (walk.nextNode()) { range.selectNodeContents(walk.currentNode); for (const r of range.getClientRects()) width += r.width; }
  return width;
};
// A column drag changes the percentage, not the advance of a plain, unwrapped
// heading. Never reuse measurements for rich, wrapping or still-loading text.
const headerWidth = (th, cs, win, cache) => {
  const doc = win.document;
  if (th.childElementCount || cs.whiteSpace !== 'nowrap' || doc.fonts?.status === 'loading') {
    cache.delete(th);
    return textWidth(th, doc);
  }
  const key = [th.textContent, cs.font, cs.fontFamily, cs.fontSize, cs.fontWeight, cs.fontStyle,
    cs.fontStretch, cs.letterSpacing, cs.wordSpacing, cs.textTransform, cs.fontFeatureSettings,
    cs.fontVariationSettings, cs.fontKerning, cs.direction, cs.zoom];
  const old = cache.get(th);
  if (old && key.every((v,i) => v === old.key[i])) return old.width;
  const width = textWidth(th, doc);
  if (width > 0) cache.set(th, {key, width}); else cache.delete(th);
  return width;
};
const fixedMin = (table, win, cache) => {
  const heads = table.querySelectorAll(':scope > thead > tr:first-child > th');
  let min = 0;
  table.querySelectorAll(':scope > colgroup > col').forEach((col, i) => {
    const width = col.style.width, share = parseFloat(width) / 100, th = heads[i];
    if (!width.endsWith('%') || !(share > 0)) return;
    const cs = th && win.getComputedStyle(th);
    min = Math.max(min, Math.max(48, th ? headerWidth(th, cs, win, cache) + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) : 0) / share);
  });
  return Math.ceil(min);
};

// Wide tables scroll pins the first column only where the box leaves room for the rest: a box of 560 px or more, and 280 px
// past the first column (in a 377 px box a pinned 239 px first column covered what scrolls; at 609 px the same table reads well).
// Measured, not a container query: the box is as wide as its content, and inline-size containment would collapse a short table.
const PIN_BOX = 560, PIN_REST = 280;
const pin = wrap => {
  const area = wrap.clientWidth;
  const canPin = area >= PIN_BOX &&
    area - (wrap.querySelector(':scope > table > :is(thead, tbody) > tr > :first-child')?.offsetWidth || 0) >= PIN_REST;
  wrap.toggleAttribute('data-rt-pin', canPin);
};

// options(): the applied Layout switches, read at each sweep. The copy button is added only with Copy tables on; the pin and the
// hand-sized column widths are measured only with Scroll wide tables on (their rules exist only then). With both off a sweep does nothing.
// Without options every part runs.
function attach(doc, options) {
  const win = doc?.defaultView;
  if (!win?.MutationObserver || !doc.body) return () => {};
  const on = key => { const v = typeof options === 'function' ? options() : null; return !v || v[key] === true; };
  let active = true;
  const stopped = () => !active;
  let headerWidths = new WeakMap();
  const clearWidths = () => { headerWidths = new WeakMap(); };
  const copiedTimers = new Map(), observed = new WeakSet();
  // A window resize, or rows that widen the first column, change the room without a new table.
  const ro = win.ResizeObserver ? new win.ResizeObserver(entries => entries.forEach(({target}) => target.closest(rtSurface) && target.isConnected && on('wideTables') ? pin(target) : ro.unobserve(target))) : null;
  const make = () => {
    const box = doc.createElement('span');
    box.setAttribute('data-rt-table-tools', '');
    // Static markup: labels and icon paths are constants of this module.
    box.innerHTML = buttons.map(b => `<button type="button" data-rt-tool="${b.tool}" aria-label="${uiText(b.label)}" title="${uiText(b.label)}" style="display:none">${svg(b.paths)}${svg(icons.check)}</button>`).join('');
    return box;
  };
  const sweep = root => {
    const wide = on('wideTables'), copy = on('tableCopy');
    if (!wide && !copy) return;
    rtEachBlock(root, TABLE, wrap => {
      if (!turns.measureNow(wrap, true)) return;
      if (wide) {
      const table = wrap.querySelector(':scope > table'), cols = table?.querySelectorAll(':scope > colgroup > col').length;
      // Hand-sized columns use a fixed layout: the rule needs their count to know when the table stops fitting,
      // and the width below which a column would fall under Hermes' own floor or cut its header.
      if (cols) { wrap.style.setProperty('--rt-cols', cols); wrap.style.setProperty('--rt-fixed-min', fixedMin(table, win, headerWidths) + 'px'); }
      else if (wrap.style.getPropertyValue('--rt-cols')) { wrap.style.removeProperty('--rt-cols'); wrap.style.removeProperty('--rt-fixed-min'); }
      // A new box is pinned by the observer's first report, after the frame's own layout and before it is painted; measured here it laid the page out once more.
      if (!ro || observed.has(wrap)) pin(wrap); else observed.add(wrap);
      ro?.observe(wrap);
      }
      if (!copy || wrap.closest('[data-okuma-preview]') || wrap.querySelector(':scope > [data-rt-table-tools]')) return;
      wrap.prepend(make());
    });
  };
  const turns = rtMeasureTurns(win, sweep);
  const scans = rtSweeps(doc, SKIP, sweep, (el, r, add) => {
    const table = el.closest('.aui-md-table');
    if (table) add(table, r.type === 'childList');
    else for (const node of r.addedNodes) if (node.nodeType === 1) add(node, true);
    return true;
  });
  // Text and code tokens outside tables need no table sweep. Size changes from
  // neighbouring content are covered by ResizeObserver. A column drag edits only style.
  const touchesTable = r => {
    if (r.type === 'attributes') return r.target.nodeName === 'COL';
    // Ignore the tools we just prepended, but restore them if Hermes removes them.
    if (!r.removedNodes.length && r.addedNodes.length === 1 &&
        r.addedNodes[0].hasAttribute?.('data-rt-table-tools')) return false;
    if (r.target.closest('.aui-md-table')) return true;
    for (const node of r.addedNodes) if (node.nodeType === 1 &&
      (node.classList.contains('aui-md-table') || node.querySelector('.aui-md-table'))) return true;
    return false;
  };
  const mo = new win.MutationObserver(records => {
    if (!on('wideTables') && !on('tableCopy')) return;
    for (const r of records) if (touchesTable(r)) scans.change(r);
  });
  // One listener serves the chat's button and the preview's.
  const onClick = e => {
    const button = e.target.closest?.('[data-rt-table-tools] [data-rt-tool]'), wrap = button?.closest('.aui-md-table');
    if (!wrap?.closest(`${rtSurface}, [data-okuma-preview]`)) return;
    e.preventDefault(); e.stopPropagation();
    copyTable(button, wrap, win, copiedTimers, stopped);
  };
  doc.fonts?.addEventListener?.('loadingdone', clearWidths);
  doc.addEventListener('click', onClick, true);
  mo.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  scans.all();
  return () => {
    active = false;
    doc.fonts?.removeEventListener?.('loadingdone', clearWidths);
    for (const timer of copiedTimers.values()) win.clearTimeout(timer);
    copiedTimers.clear();
    mo.disconnect(); turns.stop(); ro?.disconnect(); doc.removeEventListener('click', onClick, true); scans.stop();
    doc.querySelectorAll(TABLE).forEach(el => {
      if (el.style.getPropertyValue('--rt-cols')) { el.style.removeProperty('--rt-cols'); el.style.removeProperty('--rt-fixed-min'); rtDropEmpty(el, 'style'); }
      el.removeAttribute('data-rt-pin');
    });
    doc.querySelectorAll(`${TABLE} > [data-rt-table-tools]:not([data-okuma-preview] *)`).forEach(el => el.remove());
  };
}

const tabloKod = Object.freeze({ buttons, css, attach, tableText, tableHtml });

return tabloKod;
})();
