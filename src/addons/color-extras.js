const renkEkleri = (() => {
// Color extras that used to work only under an earlier private plugin's own theme: table header fill, JSON tokens and
// one-line bold headings. css() paints them with the palette it is given; attach() only marks the DOM.
const BOLD = 'strong, b, span[data-streamdown="strong"]';
const MD = '[data-chat-surface] .aui-md';
const CODE = "[data-slot='code-card'] code";
// Same composer skip in layout.mjs, color-extras.mjs and table-code.mjs (tests/composer-skip.test.mjs keeps them equal).
const SKIP = "[data-slot='composer-dock'], [data-slot='composer-rich-input'], [data-slot='composer-input'], textarea, [contenteditable]:not([contenteditable='false'])";
const tokens = { key: 'label', bool: 'label', string: 'inlineCode', number: 'link' };
// A 2px line under the header row in its own (heading) color, so the header reads as one band; graphite-colors.mjs writes the same rule for its fixed dark side.
const HEAD_LINE = '.aui-md-table thead th { border-bottom: 2px solid color-mix(in srgb, currentColor 60%, transparent) !important; }';
// Hermes paints every other language with fixed syntax colors (github-dark-dimmed / github-light-default, inline
// "color:light-dark(light, dark)"). Each of those colors is given a theme color; plain CSS, so long and streaming blocks cost no script.
// shortcut: keyed on Hermes' hex codes (written without '#'); if Hermes changes its Shiki themes the code quietly keeps Hermes' colors.
const shiki = [
  ['label', 'F47067 CF222E 8DDB8C 116329'], // keyword, storage, tag
  ['heading', 'DCBDFB 8250DF 316DCA'], // function and class names, markup heading
  ['inlineCode', '96D0FF 0A3069'], // string, regexp
  ['link', '6CB6FF 0550AE F69D50 953800'], // constant, number, property; variable and parameter
  ['muted', '768390 6E7781 57606A 59636E 9198A1', ' font-style: italic;'], // Shiki and Hermes 1.0.3 @pierre/highlights comments
  ['muted', 'ADBAC7 1F2328 24292F D1D7E0'], // plain code text (mostly punctuation): muted like JSON punctuation
];
const code = (root, p) => shiki.map(([role, hexes, extra = '']) => {
  const sel = hexes.split(' ').map(h => `span[style*="${h}" i]`).join(', ');
  return `${root} [data-chat-surface] [data-slot='code-card'] pre code :is(${sel}) { color: ${p.textRoles[role] ?? p[role]} !important;${extra} }`;
}).join('\n');

// root is the theme scope (":scope.dark", "[data-okuma-preview]"); text is the selector the text-role rules use,
// so the bold-line rule outranks the Bold color inside the same layer.
// layered false leaves the layer block out: a theme's block lives in the plugin's own sheet (theme-css textLayerCSS), with var() colors.
function css(root, p, text = `${root} ${MD}`, layered = true) {
  const r = p.textRoles;
  return `${layered ? layer(text, r.heading, p.surface) + '\n' : ''}${Object.entries(tokens).map(([k, role]) => `${root} [data-chat-surface] .rt-j-${k} { color: ${r[role]} !important; }`).join('\n')}
${root} [data-chat-surface] .rt-j-punct { color: ${p.muted} !important; }
${root} [data-chat-surface] .rt-j-comment { color: ${p.muted} !important; font-style: italic; }${p.codeColors === false ? '' : '\n' + code(root, p)}`;
}

const layer = (text, heading, surface) => `@layer okuma-yazi-renkleri {
:is(${text}) p.rt-bold-head > :is(${BOLD}):not(pre *) { color: ${heading} !important; }
:is(${text}) th { background: ${surface} !important; }
:is(${text}) [data-rt-table-tools] button { background: ${surface} !important; }
}`;

// Tables in any theme: header text in the heading color, hairlines in a pale tone of the text color, 5% of the text color
// on every second row (a soft stripe the user chose over the former 2%). Hermes draws no line between rows, so each body row gets one above it; the frame, the header and the preview's cells take the same tone.
function tables(root, p) {
  // 30% lines (about 1.7 to 2.7:1 on the page in the built-in palettes; 14% was 1.25 to 1.55).
  // A chosen Table lines color replaces it; --rt-line hands it to the edge of the column Wide tables pins (table-code).
  const T = `${root} ${MD}`, line = p.tableLine ?? `color-mix(in srgb, ${p.text} 30%, transparent)`, stripe = p.tableStripe ?? `color-mix(in srgb, ${p.text} 5%, transparent)`;
  // --rt-stripe: the same stripe for the first column that Wide tables scroll pins (table-code fills those cells solid).
  // Table rows: a chosen color paints the row solid. The variable is not !important, so Layout's Striped rows off (table-code) can clear it.
  return `${T} th { color: ${p.textRoles.heading} !important; }${p.tableLine ? `\n${T} .aui-md-table { --rt-line: ${line}; }` : ''}
${T} :is(.aui-md-table, thead, th, td) { border-color: ${line} !important; }
${T} ${HEAD_LINE}
${T} tbody tr { border-top: var(--rt-row-line, 1px) solid ${line} !important; }
${T} tbody tr:nth-child(even) { --rt-stripe: ${stripe}; background: var(--rt-stripe) !important; }`;
}

// Longest code block tried as JSON; a longer one keeps Hermes' own colors. Each new text is parsed up to three times
// (plain, line by line, without comments); 200 000 characters take a few ms (addons/test/table-code.test.mjs measures it).
const MAX_JSON = 200000;
// A dense array can fit the character limit yet produce nearly 200k DOM nodes.
// Stop before creating spans or spreading an unbounded array into replaceChildren.
// Thousands of spans in one newly visible block stall the renderer.
// Above this budget leave Hermes' original nodes and highlighting intact.
const MAX_JSON_PARTS = 1024;
// The end of the string that opens at i (past its closing quote).
const stringEnd = (text, i) => {
  let j = i + 1;
  while (j < text.length) { if (text[j] === '\\') { j += 2; continue; } if (text[j++] === '"') break; }
  return j;
};
const parses = text => { try { JSON.parse(text); return true; } catch { return false; } };
// JSON with // and /* */ comments and trailing commas, rewritten as plain JSON; null if it has none of them (or a comment never ends).
function loose(text) {
  const out = [];
  let changed = false, comma = -1;
  for (let i = 0; i < text.length;) {
    const ch = text[i], next = text[i + 1];
    if (ch === '"') { const j = stringEnd(text, i); out.push(text.slice(i, j)); comma = -1; i = j; continue; }
    if (ch === '/' && (next === '/' || next === '*')) {
      const end = next === '/' ? text.indexOf('\n', i) : text.indexOf('*/', i + 2);
      if (end < 0 && next === '*') return null;
      i = end < 0 ? text.length : end + (next === '*' ? 2 : 0); out.push(' '); changed = true; continue;
    }
    if ((ch === '}' || ch === ']') && comma >= 0) { out[comma] = ' '; changed = true; }
    if (ch === ',') comma = out.length; else if (!/\s/.test(ch)) comma = -1;
    out.push(ch); i += 1;
  }
  return changed ? out.join('') : null;
}
// JSON, JSON Lines (two or more lines, each a JSON object or array) or JSON with comments and trailing commas.
function isJson(text) {
  // An unfinished object/array cannot parse. A trailing comment is the
  // exception; keep it on the normal JSON-with-comments path.
  if (!/[}\]]$/.test(text.trimEnd()) && !/\/[/*]/.test(text)) return false;
  if (parses(text)) return true;
  const lines = text.split('\n').filter(l => l.trim());
  // Check the newest JSON line first without parsing it again on success.
  if (lines.length > 1 && lines.every(l => /^\s*[{[]/.test(l)) && lines.reverse().every(parses)) return true;
  if (!/\/[/*]|,\s*[}\]]/.test(text)) return false;
  const plain = loose(text);
  return plain !== null && parses(plain);
}

// [kind, text] pairs (kind '' is plain text). null keeps the host's original markup.
function jsonTokens(text) {
  if (text.length > MAX_JSON || !/^\s*[{[]/.test(text) || !isJson(text)) return null;
  const out = [];
  for (let i = 0; i < text.length;) {
    if (out.length >= MAX_JSON_PARTS) return null;
    const ch = text[i];
    if (/\s/.test(ch)) {
      const start = i++;
      while (i < text.length && /\s/.test(text[i])) i++;
      out.push(['', text.slice(start, i)]); continue;
    }
    if (ch === '"') {
      const j = stringEnd(text, i);
      out.push([/^\s*:/.test(text.slice(j)) ? 'key' : 'string', text.slice(i, j)]); i = j; continue;
    }
    if (ch === '/' && (text[i + 1] === '/' || text[i + 1] === '*')) {
      // isJson saw every block comment end; a line comment runs to the line break or the end.
      let j = text[i + 1] === '/' ? text.indexOf('\n', i) : text.indexOf('*/', i + 2) + 2;
      if (j < 0) j = text.length;
      out.push(['comment', text.slice(i, j)]); i = j; continue;
    }
    if ('{}[],:'.includes(ch)) { out.push(['punct', ch]); i++; continue; }
    const rest = text.slice(i);
    const word = /^-?\d+(\.\d+)?([eE][+-]?\d+)?/.exec(rest) ?? /^(true|false|null)/.exec(rest);
    if (word) { out.push([/^[tfn]/.test(word[0]) ? 'bool' : 'number', word[0]]); i += word[0].length; continue; }
    return null;
  }
  return out;
}

// A paragraph that is one bold element (a trailing colon aside) is used as a heading. CSS cannot see text nodes.
function isBoldHead(p) {
  const only = p.children.length === 1 && p.firstElementChild.matches(BOLD) ? p.firstElementChild : null;
  return Boolean(only) && /^[:：]?$/.test(p.textContent.trim().replace(only.textContent.trim(), ''));
}

// A paragraph outside lists that opens with a bold label ("Note: text", "Why? text"): that label element, else null.
function boldLabel(p, heading = isBoldHead(p)) {
  if (heading || !p.firstElementChild || p.closest('li')) return null;
  let lead = p.firstChild;
  while (lead?.nodeType === 3 && !lead.textContent.trim()) lead = lead.nextSibling;
  if (!lead || lead.nodeType !== 1 || !lead.matches(BOLD)) return null;
  return /[:：?？]$/.test(lead.textContent.trim()) || /^[:：?？]/.test(lead.nextSibling?.textContent || '') ? lead : null;
}

// themed(): true while a Reading Theme palette is applied; JSON keeps Hermes' own highlighting otherwise.
function attach(doc, themed = () => true) {
  const win = doc?.defaultView;
  if (!win?.MutationObserver || !doc.body) return () => {};
  const originals = new WeakMap(), ours = code => code.querySelector(':scope > [class^="rt-j-"]');
  // Only these inline plots change geometry. Zoom always uses the original source.
  function compactPlot(svg) {
    if (!svg.matches('.pele-xychart')) return;
    const titles = svg.querySelector('.pele-axis-titles'), vertical = titles?.querySelector('g[transform]');
    const horizontal = titles?.querySelector(':scope > text');
    const sales = vertical?.textContent.trim() === 'Satış sayısı' && svg.querySelector('.pele-bars rect') && !svg.querySelector('.pele-series:not(.pele-bars)');
    const orders = vertical?.textContent.trim() === 'Sipariş' && horizontal?.textContent.trim() === 'Hafta' && svg.querySelector('.pele-series.pele-line') && !svg.querySelector('.pele-series:not(.pele-line)');
    if (!sales && !orders) return;
    const axis = svg.querySelector('.pele-axis'), bounds = /^M[\d.-]+,([\d.-]+)V([\d.-]+)/.exec(axis?.getAttribute('d'));
    if (!bounds) return;
    const top = Number(bounds[1]), bottom = Number(bounds[2]), span = bottom - top, cut = span - 260;
    if (!(cut > 0)) return;
    const y = v => top + (v - top) * 260 / span;
    // Pele emits absolute M/L point pairs and V for the axis; relative h/v are fixed-length ticks.
    for (const path of svg.querySelectorAll('.pele-grid, .pele-axis, .pele-line path')) {
      path.setAttribute('d', path.getAttribute('d').replace(/([ML][\d.-]+,)([\d.-]+)|(?:V)([\d.-]+)/g,
        (_, x, py, vy) => x ? x + y(Number(py)) : 'V' + y(Number(vy))));
    }
    for (const dot of svg.querySelectorAll('.pele-line circle')) dot.setAttribute('cy', y(Number(dot.getAttribute('cy'))));
    for (const bar of svg.querySelectorAll('.pele-bars rect')) {
      bar.setAttribute('y', y(Number(bar.getAttribute('y'))));
      bar.setAttribute('height', Number(bar.getAttribute('height')) * 260 / span);
    }
    const labels = svg.querySelectorAll('.pele-axis-labels text'), firstTick = svg.querySelector('.pele-axis-labels text[text-anchor="end"]');
    const baseline = Number(firstTick?.getAttribute('y')) - bottom;
    for (const label of labels) {
      const py = Number(label.getAttribute('y'));
      label.setAttribute('y', label.getAttribute('text-anchor') === 'end' ? y(py - baseline) + baseline : py - cut);
    }
    vertical.setAttribute('transform', `translate(0,${-cut / 2}) ` + vertical.getAttribute('transform'));
    if (horizontal) horizontal.setAttribute('y', Number(horizontal.getAttribute('y')) - cut);
    const box = svg.viewBox.baseVal;
    box.height -= cut;
    svg.setAttribute('height', box.height);
  }
  const diagrams = new WeakMap();
  const chartSelector = ':is(button[aria-label="Open diagram"], [role="dialog"] .touch-none) img[src^="data:image/svg+xml;charset=utf-8,"][src*="--pele-bg"]';
  function paintDiagram(img, palette) {
    const prev = diagrams.get(img), source = img.src === prev?.painted ? prev.source : img.src;
    if (!palette) { if (img.src !== source) img.src = source; diagrams.delete(img); return; }
    if (prev?.painted === img.src && prev.palette === palette) return;
    const comma = source.indexOf(',');
    let xml;
    try { xml = new win.DOMParser().parseFromString(decodeURIComponent(source.slice(comma+1)), 'image/svg+xml'); } catch { return; }
    if (xml.documentElement.localName !== 'svg') return;
    const keys = ['bg','fg','muted','series-1','surface-alt'];
    palette.split(/\s+/).forEach((value,i) => xml.documentElement.style.setProperty('--pele-'+keys[i],value));
    xml.documentElement.style.setProperty('--pele-line',xml.documentElement.style.getPropertyValue('--pele-muted'));
    if (img.closest('button[aria-label="Open diagram"]')) compactPlot(xml.documentElement);
    const painted = source.slice(0,comma+1)+encodeURIComponent(new win.XMLSerializer().serializeToString(xml));
    diagrams.set(img,{source,painted,palette}); img.src = painted;
  }
  // The text each block last failed to parse with: the same text is not parsed again on the next sweep.
  const failed = new WeakMap(), freshPaint = new WeakSet();
  const recolor = code => {
    // The mark alone is not enough: the renderer may have redrawn the block since.
    if (code.closest('[data-okuma-preview]')) return;
    const text = code.textContent || '';
    if (code.dataset.rtJson === '1') {
      if (originals.get(code)?.text === text && ours(code)) return;
      // A recycled row changed our spans in place. Never restore the previous message.
      restore(code);
    }
    if (failed.get(code) === text) return;
    const parts = jsonTokens(text);
    if (!parts) { failed.set(code, text); return; }
    originals.set(code, {text, nodes:[...code.childNodes]});
    code.dataset.rtJson = '1';
    // Keep the parser's limit on individual tokens. Adjacent delimiters and
    // their whitespace can share one painted run without dropping any text.
    const nodes = [];
    for (let i = 0; i < parts.length; i++) {
      let [kind, raw] = parts[i];
      if (!kind) { nodes.push(doc.createTextNode(raw)); continue; }
      if (kind === 'punct') {
        while (i + 1 < parts.length && (!parts[i+1][0] || parts[i+1][0] === 'punct')) raw += parts[++i][1];
      }
      const s = doc.createElement('span'); s.className = 'rt-j-' + kind; s.textContent = raw; nodes.push(s);
    }
    freshPaint.add(nodes[0]);
    code.replaceChildren(...nodes);
  };

  // Leaving the Reading themes gives the block back as Hermes drew it.
  const restore = code => {
    if (code.dataset.rtJson !== '1') return;
    delete code.dataset.rtJson;
    if (ours(code)) {
      const old = originals.get(code), text = code.textContent;
      if (old?.text === text) code.replaceChildren(...old.nodes); else code.textContent = text;
    }
    originals.delete(code);
  };
  // Keep the original code intact until the turn approaches the viewport.
  // Restore synchronously on theme exit, even for distant turns.
  const turns = rtMeasureTurns(win, root => {
    if (themed()) rtEachBlock(root, CODE, recolor);
  }, {deferHistory:true});
  const sweep = root => {
    rtEachBlock(root, CODE, themed() ? code => {
      if (turns.measureNow(code)) recolor(code);
    } : restore);
    const images = root.querySelectorAll(chartSelector);
    if (images.length) { const palette = win.getComputedStyle(doc.documentElement).getPropertyValue('--rt-chart-colors').trim(); images.forEach(img=>paintDiagram(img,palette)); }
    rtEachBlock(root, `${MD} p`, p => {
      // Plain streamed paragraphs cannot have a bold label, even when split across many text nodes.
      const heading = isBoldHead(p);
      p.classList.toggle('rt-bold-head', heading);
      if (!p.firstElementChild) return;
      const label = boldLabel(p, heading);
      for (let el = p.firstElementChild; el; el = el.nextElementSibling)
        if (el !== label && el.classList.contains('rt-bold-label')) el.classList.remove('rt-bold-label');
      if (label && !label.classList.contains('rt-bold-label')) label.classList.add('rt-bold-label');
    });
  };
  // Recheck the live prefix even on tail edits: renderers reuse tokens. Never
  // skip leading siblings (even whitespace can be split across Shiki spans).
  const plainCodeEdit = (code, r) => {
    if (code.dataset.rtJson === '1') return false;
    let first = code.firstChild;
    for (let i = 0; i < 2 && first?.localName === 'span'; i++) first = first.firstChild;
    if (first?.nodeType !== 3 || !/^\s*[^\s{\[]/.test(first.substringData(0, 32))) return false;
    // Larger insertions may themselves contain blocks or diagrams to decorate.
    for (const node of r.addedNodes)
      if (node.nodeType === 1 && (node.localName !== 'span' || node.firstElementChild)) return false;
    return true;
  };
  const scans = rtSweeps(doc, SKIP, sweep, (el, r, add) => {
    // Diagram sources are attributes and need the complete chart selector.
    if (r.type === 'attributes') return false;
    const block = el.closest('p, code');
    if (block) {
      // No label or code to decorate during plain text streaming. A former
      // heading still needs one pass to remove its marker.
      if (block.localName === 'p' && !block.firstElementChild && !block.classList.contains('rt-bold-head')) return true;
      const paragraph = block.closest('p');
      if (!paragraph && block.localName === 'code' && plainCodeEdit(block, r)) return true;
      add(paragraph || block, true);
      return true;
    }
    // Other edits cannot alter a sibling paragraph or code block. Preserve
    // full scans for standalone diagram images (querySelectorAll excludes self).
    for (const node of r.addedNodes) if (node.nodeType === 1) {
      if (node.matches('img')) return false;
      add(node, true);
    }
    return true;
  });
  const mo = new win.MutationObserver(records => {
    for (const r of records) {
      // Consume only our replaceChildren record, not host edits in the same batch.
      if (r.type === 'childList' && freshPaint.delete(r.addedNodes[0])) continue;
      scans.change(r);
    }
  });
  mo.observe(doc.body, { childList: true, subtree: true, characterData: true, attributes:true, attributeFilter:['src'] });
  // A theme switch changes no chat content: watch the theme name itself, so JSON blocks follow at once.
  // Hermes re-writes the same theme name and mode while a session runs: only a changed value re-sweeps.
  const themeWatch = new win.MutationObserver(records => { if (records.some(r => r.oldValue !== r.target.getAttribute(r.attributeName))) scans.all(); });
  themeWatch.observe(doc.documentElement, { attributes: true, attributeOldValue: true, attributeFilter: ['data-hermes-theme','data-hermes-mode'] });
  scans.all();
  return () => {
    mo.disconnect(); themeWatch.disconnect(); turns.stop(); scans.stop();
    doc.querySelectorAll(`${rtSurface} ${CODE}`).forEach(restore);
    doc.querySelectorAll(`${rtSurface} ${chartSelector}`).forEach(img=>paintDiagram(img,''));
    doc.querySelectorAll(`${rtSurface} .rt-bold-label`).forEach(el => { el.classList.remove('rt-bold-label'); rtDropEmpty(el, 'class'); });
    doc.querySelectorAll(`${rtSurface} p.rt-bold-head`).forEach(p => { p.classList.remove('rt-bold-head'); rtDropEmpty(p, 'class'); });
  };
}

const renkEkleri = Object.freeze({ css, layer, tables, attach, jsonTokens, isBoldHead, boldLabel });

return renkEkleri;
})();
