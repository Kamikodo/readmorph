// Readmorph — Kamikodo (kamikodo/readmorph)
// Copyright (C) 2026 Kamikodo (https://github.com/Kamikodo)
// SPDX-License-Identifier: GPL-3.0-only
// Third-party material retains its own terms; see THIRD_PARTY_NOTICES and licenses/Fira-Code-OFL-1.1.txt for the embedded Fira Code font.
// Version: 1.4.3
// Build: 9084aaf814f3
const yaziRenkleri = (() => {
const fields = Object.freeze({
  heading: 'Headings', label: 'Bold', link: 'Links', inlineCode: 'Code',
});
const roleKeys = Object.keys(fields);

function guideMode(base, textRoles, error) {
  return Object.freeze({ ...base, textRoles: Object.freeze(textRoles),
    accent: textRoles.heading, focus: textRoles.heading, error, success: textRoles.inlineCode });
}
const guide = Object.freeze({
  family: 'Reading Guide',
  light: guideMode({ bg: '#F7F6F2', surface: '#EEEDE8', text: '#24272B', muted: '#484D54' },
    { heading: '#124D72', label: '#704000', link: '#76225F', inlineCode: '#185837' }, '#892927'),
  dark: guideMode({ bg: '#181818', surface: '#2A2A2A', text: '#E6EAF0', muted: '#B7BBC2' },
    { heading: '#88D8FF', label: '#FFCA80', link: '#FFB8F2', inlineCode: '#A0EBB4' }, '#FF9B96'),
});

function luminance(hex) {
  const channel = offset => {
    const s = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

const names = { bg: 'Background', surface: 'Card', text: 'Text', muted: 'Secondary', accent: 'Accent',
  ...fields, focus: 'Focus', error: 'Errors', success: 'Success' };
const isHex = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const formatMessage = k => `${names[k]}: enter an opaque #RRGGBB color.`;

// Do not report a contrast ratio for an invalid color or surface.
function validate(palette) {
  const sides = ['bg', 'surface'];
  const inks = ['text', 'muted', 'accent', ...roleKeys,
    ...['focus', 'error', 'success'].filter(k => Object.hasOwn(palette ?? {}, k))];
  const light = {}, ratios = {}, errors = [];
  for (const field of [...sides, ...inks]) {
    const color = Object.hasOwn(fields, field) ? palette?.textRoles?.[field] : palette?.[field];
    if (isHex(color)) light[field] = luminance(color);
    else errors.push({ kind: 'format', field, message: formatMessage(field) });
  }
  const canSave = errors.length === 0;
  for (const field of inks) {
    const a = light[field];
    if (a === undefined) continue;
    ratios[field] = {};
    for (const surface of sides) {
      const b = light[surface];
      if (b === undefined) continue;
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      ratios[field][surface] = ratio;
      if (ratio < 4.5) errors.push({ kind: 'contrast', field, surface, ratio,
        message: `${names[field]} / ${names[surface]}: contrast is below 4.5:1. Change the color or surface before applying.` });
    }
  }
  return { canSave, canApply: errors.length === 0, errors, ratios };
}

// Original swatches: 75% guide ink and 25% family accent, adjusted toward
// the body color until contrast reaches 7:1 on both surfaces. Codex is the exception:
// it keeps the Codex app's own inks, which clear 4.5:1 but not 7:1 (dark link 6.52:1).
const legacyRoles = {
  Codex: { light:'#175076 #292929 #175076 #242424', dark:'#A9D4FA #ECECEC #C9A8EF #B6DDC7' },
  Graphite: { light: '#175076 #5D4722 #623069 #1C5548', dark: '#8BD2F9 #E5C79A #E5BAF0 #9DE0C1' },
  Ink: { light: '#164F78 #5C4522 #612F69 #1A554A', dark: '#89D2FB #E2C89C #E2BAF1 #9BE1C3' },
  Sand: { light: '#2C4B5B #6D3F08 #772B4D #30522F', dark: '#A0D0DD #F9C67E #F9B8D4 #B2DFA5' },
  Sage: { light: '#155266 #5A4A13 #60335A #1A5539', dark: '#89D7EA #E2CC8B #E2BFE1 #9BE5B2' },
  Lilac: { light: '#284C76 #6A4122 #732C68 #2C5149', dark: '#97CCF9 #F1C29A #F1B4EF #A9DBC1' },
  'High Contrast': { light: '#0E4A72 #54401C #592963 #125245', dark: '#8EDBFA #E7D09B #E7C3F0 #A0E9C2' },
};

function defaults(family, mode) {
  if (mode !== 'light' && mode !== 'dark') throw new RangeError('Choose light or dark mode.');
  if (family === guide.family) return { ...guide[mode].textRoles };
  if (!Object.hasOwn(legacyRoles, family)) throw new RangeError('Unknown preset family.');
  const row = legacyRoles[family][mode].split(' ');
  return Object.fromEntries(roleKeys.map((field, i) => [field, row[i]]));
}

// Both modes must pass validation before these styles can be applied to the desktop.
function colorsOf(value) {
  const colors = {};
  for (const field of roleKeys) {
    const color = value?.[field];
    if (!isHex(color)) throw new TypeError(formatMessage(field));
    colors[field] = color;
  }
  return colors;
}
const css = (scope, value) => layer(scope, colorsOf(value));
// The layered rules alone; colors are taken as given (a validated hex, or a var() that stands for one).
function layer(scope, colors) {
  // Lists, not :is(...) as the last compound: such a rule is tried on every element of the page at each style recalc (harness:
  // the costliest Readmorph selectors on a long chat). B keeps the specificity :is() took from span[data-streamdown].
  const s = `:is(${scope})`, B = ':not([data-rt-never])', headings = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'], bold = [`strong${B}`, `b${B}`, 'span[data-streamdown="strong"]'];
  const each = (pre, list, post) => list.map(x => `${pre}${x}${post}`).join(',\n');
  return `@layer okuma-yazi-renkleri {
${each(`${s} `, headings, ':not(pre *)')},
${s} li:not(pre *)::marker { color: ${colors.heading} !important; }
${each(`${s} `, bold, ':not(pre *)')} { color: ${colors.label} !important; font-weight: var(--rt-strong-weight, 700) !important; }
${s} code:not(pre *) { color: ${colors.inlineCode} !important; }
${s} a:any-link:not(pre *),
${each(`${s} a:any-link `, [...headings.map(h => h + B), ...bold, `code${B}`], ':not(pre *)')} { color: ${colors.link} !important; text-decoration: underline !important; }
}`;
}

const yaziRenkleri = Object.freeze({ fields, guide, defaults, validate, css, colorsOf, layer });

return yaziRenkleri;
})();
const okumaDuzeni = (() => {
// Storage, migration and applying the draft belong to the caller.
const bodyFamilies = {
  serif:'serif',
  system: 'system-ui, sans-serif',
  arial: 'Arial, system-ui, sans-serif',
  georgia: 'Georgia, system-ui, sans-serif',
};
const codeFamilies = {
  'menlo-system': 'Menlo, ui-monospace, monospace',
  courier: '"Courier New", Courier, monospace',
  system: 'ui-monospace, monospace',
};

// Quoted into CSS, so only characters that cannot end the string or the declaration are allowed.
const customFont = /^custom:([\p{L}\p{N}][\p{L}\p{N} ._-]{0,39})$/u;
const customFontName = value => typeof value === 'string' ? customFont.exec(value)?.[1] : undefined;
const familyOf = (table, value, fallback) => table[value] ?? (customFontName(value) && `"${customFontName(value)}", ${fallback}`);
const bodyStack = value => familyOf(bodyFamilies, value, 'var(--dt-font-sans, system-ui), sans-serif');
const codeStack = value => familyOf(codeFamilies, value, 'var(--dt-font-mono, ui-monospace), monospace');


const number = (label, initial, limits) =>
  Object.freeze({ label, type: 'number', default: initial, ...limits });
const select = (label, initial, options) =>
  Object.freeze({ label, type: 'select', default: initial, options: Object.freeze(options) });

const controls = Object.freeze({
  bodyPx: number('Body text size', '', { min: 16, max: 24 }),
  // Wide caps above the panel range: only hand-edited extremes reset, older stored values survive.
  lineHeight: number('Line height', '', { minExclusive: 0, max: 3 }),
  lineWidthCh: number('Target line length', 75, { min: 55, max: 75 }),
  paragraphEm: number('Space after paragraphs', 0.75, { min: 0, max: 3 }),
  textAlign: select('Text alignment', 'left', ['left']),
  bodyFont: select('Body font', 'keep', ['keep', ...Object.keys(bodyFamilies)]),
  codeFont: select('Code font', 'keep', ['keep', ...Object.keys(codeFamilies)]),
  // Added later: each default is the look from before the field existed (Hermes' spacing, code at its own size, ligatures as the font draws them).
  spacing: select('Letter and word spacing', 'normal', ['normal', 'wide']),
  codeSize: number('Code block text size', 100, { min: 70, max: 125 }),
  ligatures: select('Code ligatures', 'on', ['on', 'off']),
});
const defaults = Object.freeze(Object.fromEntries(Object.entries(controls).map(([k, f]) => [k, f.default])));

/** Fill missing or invalid fields independently. */
function normalize(value) {
  const input = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return Object.fromEntries(Object.entries(controls).map(([key, field]) => {
    const v = Object.hasOwn(input, key) ? input[key] : undefined;
    const valid = field.type === 'select' ? field.options.includes(v) || (['bodyFont', 'codeFont'].includes(key) && !!customFontName(v)) :
      (key === 'lineWidthCh' && v === 'max') || Number.isFinite(v) && v >= (field.min ?? -Infinity) && v <= (field.max ?? Infinity) &&
      v > (field.minExclusive ?? -Infinity);
    return [key, valid ? v : field.default];
  }));
}

const prose = '[data-slot="aui_assistant-message-content"] > .aui-md.prose';
const userText = '[data-slot="aui_user-message-text"] [data-slot="aui_user-inline-text"]';
const codeBlocks = ['pre', '[data-slot="code-card"]', '[data-streamdown="code-block"]'];
const structures = ['pre', 'table', ...codeBlocks.slice(1)];
// Hermes draws a mermaid fence as an svg data picture inside its click-to-zoom box.
const diagram = 'div[class*="group/zoomable"]:has(> button img[src^="data:image/svg+xml"])';
const outsideOf = blocks => `:not(${blocks.map(s => `${s} *`).join(', ')})`;
const proseText = `${prose} :is(p, li)${outsideOf(structures)}`;
const proseHeadings = `${prose} :is(h1, h2, h3, h4, h5, h6)${outsideOf(structures)}`;
// The same as lists ending in a tag (a rule ending in :is(...) is tried on every element at each style recalc). B adds 0,1,0 and
// T 0,0,1 (both match every element), so each item keeps the specificity the :is() of its rule gave it.
const B = ':not([data-rt-never])', T = ':not(rt-never)';
const proseTexts = ['p', 'li'].map(t => `${prose} ${t}${outsideOf(structures)}`);
const proseHeadingList = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map(t => `${prose} ${t}${outsideOf(structures)}`);
const under = (chat, items) => items.map(s => `${chat} ${s}`).join(', ');
const headingScale = [1.5, 1.3, 1.15, 1], h1to4 = ':is(h1, h2, h3, h4)';

/** The caller supplies the scope surrounding the chat surface. typeOnly may be {lineWidth,paragraph} to opt those rules in.
 *  type: a family's own {headingScale, weight, strong, listGapEm}; without one the shared values apply. */
function css(scope, value, typeOnly=false, type={}) {
  if (typeof scope !== 'string' || !scope.trim()) throw new TypeError('A theme or preview scope is required.');
  const { bodyPx, lineHeight, lineWidthCh, paragraphEm, textAlign, bodyFont, codeFont, spacing, codeSize, ligatures } = normalize(value);
  const chat = `:is(${scope}) [data-chat-surface]`;
  // Heading sizes follow the prose's saved size or Hermes' own size.
  const textSize = bodyPx ? 'var(--okuma-duzeni-body-size)' : 'var(--conversation-text-font-size, 13px)';
  // One heading scale (h1 1.5, h2 1.3, h3 1.15, h4 1 × the prose size) and a top gap in em, so both follow Size.
  // Hermes' own themes without a saved size keep Hermes' headings.
  // A family may bring its own scale and weights (type: {headingScale, weight, strong}); without one, nothing below changes.
  const headings = (bodyPx || !typeOnly) && [...(type.headingScale || headingScale).map((k, i) =>
    `${chat} ${prose} h${i + 1}${outsideOf(structures)} { font-size: calc(${textSize} * ${k});${type.strong ? ` font-weight: ${type.strong}; line-height: 1.3;` : ''} }`),
    `${chat} ${prose} ${h1to4}${outsideOf(structures)} { margin-block: 0 0.35em; }`,
    // The first line of a reply stays flush; a heading right under another one keeps only a small gap.
    `${chat} ${prose} :not(${h1to4}) + ${h1to4}${outsideOf(structures)} { margin-top: 1.4em; }`].join('\n');

  // An absent declaration leaves the host cascade (including heading and code sizes) intact.
  const body = [bodyPx && `--okuma-duzeni-body-size: calc(${bodyPx}px * var(--chat-text-scale, 1)); font-size: var(--okuma-duzeni-body-size);`,
    bodyStack(bodyFont) && `font-family: ${bodyStack(bodyFont)};`, lineHeight && `line-height: ${lineHeight};`, type.weight && `font-weight: ${type.weight};`, type.strong && `--rt-strong-weight: ${type.strong};`,
    !typeOnly && `text-align: ${textAlign};`,
    // Wide: the WCAG 1.4.12 text spacing values.
    spacing === 'wide' && 'letter-spacing: 0.12em; word-spacing: 0.16em;'].filter(Boolean).join(' ');
  const codeText = under(`${chat} :is(${prose}, ${userText})`, ['pre', 'code']);
  const code = [codeStack(codeFont) && `font-family: ${codeStack(codeFont)};`,
    bodyPx && 'font-size: max(1em, var(--okuma-duzeni-body-size));'].filter(Boolean).join(' ');
  return [body && `${under(chat, [prose + B + T, ...proseTexts, userText + B + B + T])} { ${body} }`,
    code && `${under(chat, [`${prose} code${outsideOf(codeBlocks)}`, `${userText} code${B}${B}`])} { ${code} }`,
    codeStack(codeFont) && `${chat} ${prose} pre code { font-family: ${codeStack(codeFont)}; }`,
    // Code keeps its own spacing: wider letters would push lines sideways and turn ligatures off.
    spacing === 'wide' && `${codeText} { letter-spacing: normal; word-spacing: normal; }`,
    ligatures === 'off' && `${codeText} { font-variant-ligatures: none; }`,
    // A share of the size the code block has today; the card's width stays tied to the prose size (rule below).
    codeSize !== 100 && `${chat} ${prose} pre code { font-size: ${codeSize / 100}em; }`,
    (!typeOnly || typeOnly.lineWidth) && `${under(chat, [...proseTexts.map(s => `${s}:not(:has(${structures.join(', ')}))`), ...proseHeadingList.map(s => s + B)])} {
  max-width: ${lineWidthCh === 'max' ? '100%' : `min(100%, ${lineWidthCh}ch)`};
  min-width: 0;
  overflow-wrap: anywhere;
}`,
    // No percentage here: a fit-content box ignores a child's percentage cap when it sizes itself and would span the column.
    // The box's own max-width: 100% keeps the text inside narrow areas.
    (!typeOnly || typeOnly.lineWidth) && `${chat} ${userText} {
  max-width: ${lineWidthCh === 'max' ? '100%' : `${lineWidthCh}ch`};
  min-width: 0;
  overflow-wrap: anywhere;
}`,
    // The user's box hugs its text whatever Message bubble says, so a limited line width leaves no empty half (Hermes' box is w-full).
    (!typeOnly || typeOnly.lineWidth) && `${chat} :where([data-slot="aui_user-bubble-actions"] .composer-human-message) { width: fit-content; max-width: 100%; }`,
    // Resolve ch on the prose before the smaller code-card font inherits the length. Tables keep the full column.
    (!typeOnly || typeOnly.lineWidth) && lineWidthCh !== 'max' && `${chat} ${prose} { --rt-prose-width: ${lineWidthCh}ch; }
${chat} ${prose} [data-slot="code-card"] { max-width: min(100%, var(--rt-prose-width)) !important;
  min-width: min(var(--rt-code-width, 0px), 100%, var(--rt-prose-width)) !important; }`,
    // An alert box (> [!NOTE]) ends where the text ends, like a code card (its stripe is a color, so it lives in the theme's CSS).
    (!typeOnly || typeOnly.lineWidth) && lineWidthCh !== 'max' && `${chat} ${prose} [data-slot="aui_markdown-alert"] { max-width: min(100%, var(--rt-prose-width)); }`,
    // A mermaid diagram (an svg picture) has no 33dvh height cap and starts on the text's left edge; a wide one may run past the text up to the full column, as wide tables do.
    (!typeOnly || typeOnly.lineWidth) && `${chat} ${prose} ${diagram} > button > div { padding-inline: 0; }
${chat} ${prose} ${diagram} img { max-height: none; margin-inline: 0 auto; }`,
    (!typeOnly || typeOnly.paragraph) && `${chat} ${prose} p${outsideOf(structures)} { margin-block: 0 ${paragraphEm}em; }`,
    // Only the space between list items (Hermes' prose gives 0.5em); a list's top and bottom and the paragraph gap stay.
    // A family may set its own (type.listGapEm): Kamikodo keeps a list's items together at 0.25em, as Calm does.
    !typeOnly && `${chat} ${prose} li + li${outsideOf(structures)} { margin-top: ${type.listGapEm ?? 0.75}em; }`,
    headings].filter(Boolean).join('\n');
}

const okumaDuzeni = Object.freeze({ defaults, controls, normalize, css, customFontName, headingScale });

return okumaDuzeni;
})();
const codexBicimi = (() => {
const codexBicimi = Object.freeze({
  defaultValue: false,
  description: 'This option depends on Hermes internals and may stop taking effect after an update. If it does, nothing breaks.',
  // Keep bubble and composer rules scoped when the caller supplies several roots.
  css(scope, value) {
    if (value !== true || typeof scope !== 'string' || !scope.trim()) return '';
    if (scope.includes(',')) scope = `:is(${scope})`;

    const user = `${scope} [data-slot="aui_user-message-root"]`;
    const reply = `${scope} [data-slot="aui_assistant-message-content"]`;
    const bubble = `${user} [data-slot="aui_user-bubble-actions"] [data-context-menu-skip] > .composer-human-message`;
    // The action row has no slot: match its position, sibling and contents together.
    const row = 'div.absolute.right-2.bottom-2';
    const control = ':is(time[datetime], button[type="button"][aria-label])';
    const code = `${reply} [data-slot="code-card"]`;
    const fence = `${user} [data-slot="aui_user-message-text"] > [data-slot="aui_user-fence"]`;
    const table = `${reply} .aui-md-table`;
    const composer = `${scope} [data-slot="composer-root"] [data-slot="composer-surface"]`;
    const unfocused = [bubble, code, fence, table, composer].map(s => `${s}:not(:focus-within)`).join(',\n');

    return `${bubble} {
  box-sizing: border-box;
  width: fit-content;
  max-width: 78%;
  margin-inline-start: auto;
  overflow-wrap: anywhere;
  border-radius: 0.75rem;
}
${bubble}:has(~ ${row} ${control}) { padding-right: 0.75rem; }
${bubble} ~ ${row}:has(${control}) {
  position: static;
  width: fit-content;
  max-width: 100%;
  margin-inline-start: auto;
  margin-top: 0.25rem;
  justify-content: flex-end;
  flex-wrap: wrap;
}
${code},
${fence} { border-radius: 0.75rem; }
${table} { border-radius: 0.5rem; }
${table} > table :is(th, td) { padding: 0.7em 1em; overflow-wrap: break-word; }
${composer} { border-radius: 1.25rem; }
${composer} > [data-slot="composer-fade"] { padding: 0.5rem 0.75rem; }
${unfocused} { border: 1px solid var(--dt-border, currentColor); box-shadow: none; }`;
  },
});

return codexBicimi;
})();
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
const duzen = (() => {
// The layout features of an earlier private plugin, grouped behind ten switches, Row lines and Striped rows, plus Chat scrollbar, which only keeps one rule of Sidebar and edges away. A switched-off group emits nothing,
// so Hermes' own look stays. Storage, the settings panel and the <style> element belong to the caller.
const groups = [
  ['messageBubble','Chat','Rounded messages','Yuvarlak mesajlar','Places action icons under the rounded bubble.','İşlem simgelerini yuvarlak balonun altına alır.'],
  ['composer','Chat','Rounded composer','Yuvarlak mesaj kutusu','Rounds the message box and adds a shadow.','Mesaj kutusuna yuvarlak köşeler ve gölge ekler.'],
  ['smallImages','Chat','Compact images','Küçük resimler','Shows images in messages as small squares.','Mesajlardaki resimleri küçük kareler olarak gösterir.'],
  ['replyFooter','Chat','Left-align reply details','Yanıt ayrıntılarını sola hizala','Aligns the time and action icons under each reply.','Her yanıtın altındaki saati ve işlem simgelerini hizalar.'],
  ['roundedRoomy','Code and tables','Round code cards','Kod kartlarını yuvarla','Adds rounded corners and more space inside code cards.','Kod kartlarına yuvarlak köşeler ve iç boşluk ekler.'],
  ['wrapCode','Code and tables','Wrap code','Uzun kod satırlarını alt satıra geçir','Wraps long lines instead of scrolling sideways.','Uzun satırları yatay kaydırmak yerine alt satıra geçirir.'],
  ['tableCopy','Code and tables','Copy tables','Tabloları kopyala','Adds a copy button to each table.','Her tabloya kopyalama düğmesi ekler.'],
  ['wideTables','Code and tables','Scroll wide tables','Geniş tabloları kaydır','Lets wide tables scroll sideways.','Geniş tabloların yatay kaydırılmasını sağlar.'],
  ['tableLines','Code and tables','Separate table rows','Tablo satırlarını ayır','Draws a thin line under each row.','Her satırın altına ince bir çizgi ekler.'],
  ['stripedRows','Code and tables','Stripe table rows','Satırları dönüşümlü renklendir','Gives every other table row a soft tint.','Tablo satırlarını birer atlayarak hafifçe renklendirir.'],
  ['sidebarEdges','App','Soften sidebar edges','Kenar çubuğunu yumuşat','Softens sidebar rows and adds a divider beside the chat.','Kenar çubuğu satırlarını yumuşatır ve sohbetin yanına çizgi ekler.'],
  ['chatScrollbar','App','Show chat scrollbar','Kaydırma çubuğunu göster','Keeps the thin Hermes scrollbar beside the chat.','Sohbetin yanında Hermes’in ince kaydırma çubuğunu korur.'],
  ['menusDialogs','App','Round menus and dialogs','Menü ve iletişim kutularını yuvarla','Rounds menus and dialogs and adds a thin border.','Menü ve iletişim kutularına yuvarlak köşeler ve ince çerçeve ekler.'],
].map(([key, section, label, trLabel, hint, trHint]) => Object.freeze({key, section, label, trLabel, hint, trHint}));

// Chat scrollbar starts off: a record saved before it existed keeps the chat scrollbar hidden under Sidebar and edges, as it was.
const defaults = Object.freeze(Object.fromEntries(groups.map(g => [g.key, g.key !== 'wrapCode' && g.key !== 'chatScrollbar'])));

const normalize = value => {
  const v = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return Object.fromEntries(groups.map(({ key }) => [key, typeof v[key] === 'boolean' ? v[key] : defaults[key]]));
};

// Caller colours go straight into declarations: only a hex colour or an rgb()/hsl() of plain numbers is taken.
const colour = (colours, name, fallback) => {
  const v = typeof colours?.[name] === 'string' ? colours[name].trim() : '';
  return /^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(?:rgb|hsl)a?\([\d.%\s,/]+\))$/i.test(v) ? v : fallback;
};

// The row under the user's own bubble (Hermes: the time and the stop/restore button).
const ROW = "[data-slot='aui_user-bubble-actions'] [data-context-menu-skip] > div[class*='bottom-2']:last-child";
const TOOLS = 'data-rt-bubble-tools';
// Tabler outlines, the ones Hermes draws under a reply.
const ICONS = {
  copy: ['M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667l0 -8.666', 'M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1'],
  check: ['M5 12l5 5l10 -10'],
  edit: ['M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4', 'M13.5 6.5l4 4'],
};
// In row order, after the time: copy, then edit; Hermes' own restore button stays last.
const bubbleTools = [{ tool: 'copy', label: 'Copy message', paths: ICONS.copy }, { tool: 'edit', label: 'Edit message', paths: ICONS.edit }];
// The bubble while its message is edited (Hermes: user-edit-composer.tsx): no bubble-actions wrapper there, so the bubble rules above do not reach it.
const EDIT = "[data-slot='aui_edit-composer-root'] .composer-human-message-container";
const svg = paths => `<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths.map(d => `<path d="${d}"/>`).join('')}</svg>`;

// wrapCode, tableCopy, wideTables and tableLines are built elsewhere.
// The Redesigned composer card, written once: the Rounded composer group below and the Clarity theme (theme-css.js) both use it.
const PORTAL_SURFACE = "[data-portal-composer] [data-slot='composer-surface'][data-slot]";
const restoreButton = portal => portal ? "button[data-slot='tooltip-trigger']" : 'button:has(> .codicon)';
const rules = {
  messageBubble: ({ rule, muted, fgStrong, portal }) => [
    rule([".composer-human-message"], `border-radius: 0.75rem;
  padding: 0.625rem 0.875rem;
  box-shadow: none;
  line-height: var(--dt-line-height);`),
    rule(["[data-slot='aui_user-message-root'] [data-slot='aui_user-bubble-actions']"], `width: fit-content;
  max-width: 78%;
  margin-inline-start: auto;
  overflow-wrap: anywhere;`),
    rule(["[data-slot='aui_user-message-root'] [data-slot='aui_user-bubble-actions'] .composer-human-message"], `border: none;
  width: fit-content;
  margin-inline-start: auto;
  --human-msg-line-height: var(--dt-line-height);`),
    // A clamped bubble (Hermes: .sticky-human-clamp) would take its width from the hidden lines; attach measures the lines in view.
    rule(["[data-slot='aui_user-message-root'] [data-slot='aui_user-bubble-actions'] .composer-human-message[style*='--rt-clamp-width']:has(.sticky-human-clamp[data-clamped='true'])"],
      'width: min(var(--rt-clamp-width), 100%);'),
    // The clamp is four lines tall whatever they hold; attach takes off the empty lines at its end (a paragraph break under the last line in view).
    rule([".composer-human-message[style*='--rt-clamp-height'] .sticky-human-clamp[data-clamped='true']"], 'max-height: var(--rt-clamp-height);'),
    rule(["[data-slot='aui_user-message-root']"], 'position: static !important; top: auto !important; padding-bottom: 0 !important;'),
    // About 10px of clear space from the bubble to the time and the icons: Hermes' row is 32px tall and centers the 15px time and
    // the 14px icons 8 to 9px below its top, so the row itself starts 1px under the bubble.
    // Keep the same line height while a long thread's distant rows have no tool buttons.
    rule([ROW], `position: static !important;
  min-height: ${portal ? '1.75rem' : '0.875rem'};
  display: flex !important;
  width: max-content !important;
  margin-inline-start: auto !important;
  margin-top: 0.0625rem !important;
  justify-content: flex-end !important;
  align-items: center !important;
  gap: 0.375rem !important;
  padding-left: 0 !important;
  background: transparent !important;`),
    // No bottom margin on the bubble: the row sits right under it, and the Layout tab's outer spacing (a 20px bottom margin on every
    // card, unified-geometry.js) would collapse with the row's own margin and put the row 20px away instead.
    rule(["[data-slot='aui_user-bubble-actions'] [data-context-menu-skip] > .composer-human-message"], 'padding-right: 0.875rem !important; margin-block-end: 0 !important;'),
    // Restore is the native Tip trigger. Stop has no Tip, and our controls
    // live inside the tools span. Avoid a descendant search on each button.
    // 0.75 (was 0.5): the dimmed icons keep 3:1 or more on every built-in palette; 0.5 gave 2.0 to 3.3.
    rule([`${ROW} ${restoreButton(portal)}`], `color: ${muted} !important;
  opacity: ${portal ? 1 : 0.75};
  background: transparent !important;`),
    rule([`${ROW} ${restoreButton(portal)}:hover`,
      `${ROW} ${restoreButton(portal)}:focus-visible`], `color: ${fgStrong} !important;
  opacity: 1;`),
    // Spaced as Hermes spaces the icons under a reply (assistant-message.tsx: gap-1.5, a button as large as its 14px icon, the time with mr-1 px-0.5).
    ...(portal ? [
      // Redesigned shell: the same toolbar as under a reply (see theme-css messageActionsCSS): 28px targets 2px apart, 14px icons, an 8% chip under the pointer.
      rule([ROW], 'gap: 0.125rem !important;'),
      rule([`${ROW} :is(button, [data-rt-bubble-tool])`], 'box-sizing: border-box !important; width: 1.75rem !important; height: 1.75rem !important; padding: 0 !important; margin: 0 !important; border-radius: 0.375rem !important;'),
      rule([`${ROW} :is(button, [data-rt-bubble-tool]):hover`], `background: color-mix(in srgb, ${fgStrong} 8%, transparent) !important;`),
    ] : [
    rule([`${ROW} button`], 'height: 0.875rem !important; width: 0.875rem !important;'),
    // Each icon gets a 22px press area (icon stays 14px; negative margins keep the row's spacing) and a soft chip under the pointer.
    rule([`${ROW} :is(button, [data-rt-bubble-tool])`], `box-sizing: content-box !important; padding: 0.25rem !important; margin: -0.25rem !important; border-radius: 0.375rem !important;`),
    rule([`${ROW} :is(button, [data-rt-bubble-tool]):hover`], `background: color-mix(in srgb, ${fgStrong} 10%, transparent) !important;`),
    ]),
    rule([`${ROW} > time`], 'margin: 0 0.25rem 0 0 !important; padding: 0 0.125rem !important;'),
    // The plugin's own icons in that row (attach adds them hidden, right after the time): same look as the row's other icons.
    rule([`${ROW} > [${TOOLS}]`], 'display: contents !important;'),
    rule([`${ROW} [data-rt-bubble-tool]`], `display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 0.25rem;
  color: ${muted} !important;
  opacity: ${portal ? 1 : 0.75};
  background: transparent !important;
  cursor: pointer;
  pointer-events: auto;`),
    rule([`${ROW} [data-rt-bubble-tool]:hover`, `${ROW} [data-rt-bubble-tool]:focus-visible`], `color: ${fgStrong} !important;
  opacity: 1;`),
    // Hermes opens the edit only from a bubble with an aria-label (a read-only window has none): no pencil without it.
    rule([`[data-slot='aui_user-bubble-actions'] [data-context-menu-skip]${portal
      ? " > div:last-child:not(button.composer-human-message[aria-label] ~ div)"
      : ":not(:has(> button.composer-human-message[aria-label]))"} [data-rt-bubble-tool='edit']`], 'display: none !important;'),
    // While edited the bubble stays where it was: on the right, as wide as its text, and grows only downwards. Its 1px frame comes off the padding.
    // shortcut: a clamped bubble whose hidden lines are longer than the ones in view gets wider here (CSS cannot know the old width); carry the width over in attach if that shows.
    // The text inside keeps the resting bubble's line height: Hermes' own 1.3 here made the box 1.45px lower at its default 110% chat text.
    rule([EDIT], `width: fit-content !important;
  max-width: 78%;
  margin-inline-start: auto;
  overflow-wrap: anywhere;
  --human-msg-line-height: var(--dt-line-height);`),
    // An empty edit box (Hermes opens a message that was only an attachment with no text) keeps Hermes' own full width: text-wide it is 56px and cuts the "Edit message" hint.
    rule([`${EDIT}:has([role='textbox'][data-empty])`], `width: 100% !important;
  max-width: none;`),
    // The edit is a form whose only box is the full-width message row, and a press anywhere in that form puts the caret back in the text (ComposerPrimitive.Root),
    // so the edit never loses focus and stays open. The row beside the bubble lets presses through: they land outside the form and Hermes closes the edit as for any other press outside.
    rule(["[data-slot='aui_edit-composer-root'] > [data-slot='aui_user-message-root']"], 'pointer-events: none;'),
    rule([EDIT], 'pointer-events: auto;'),
    rule([`${EDIT} > .composer-human-message`], 'padding: calc(0.625rem - 1px) calc(0.875rem - 1px) !important;'),
    // The send arrow sits on the right of the last line again (Hermes' own pr-7 column), so a short message's box is only as tall as its text.
    // Hermes drops the time row while editing: its room (0.5625rem gap + 1.25rem row) stays under the box, outside it, so the chat below does not jump up.
    rule(["[data-slot='aui_edit-composer-root'] > [data-slot='aui_user-message-root']"], 'padding-bottom: calc(0.5625rem + 1.25rem) !important;'),
    // Forced colors drop the bubble's fill, and its frame is off above: a 1px system-colored frame keeps the prompt apart from the reply.
    `@media (forced-colors: active) {\n${rule(['.composer-human-message'], 'border: 1px solid CanvasText !important;')}\n}`,
  ],
  composer: ({ rule, dark, fg }) => [
    rule([''], `--composer-surface-pad-x: 0.75rem;
  --composer-surface-pad-y: 0.5rem;
  --cs-shadow-composer: 0 1px 2px 0 rgb(0 0 0 / 0.04), 0 6px 16px -4px rgb(0 0 0 / 0.08);
  --cs-shadow-composer-focus: 0 2px 4px 0 rgb(0 0 0 / 0.06), 0 10px 24px -6px rgb(0 0 0 / 0.12);`),
    `${dark} {
  --cs-shadow-composer: 0 1px 2px 0 rgb(0 0 0 / 0.4), 0 6px 16px -4px rgb(0 0 0 / 0.45);
  --cs-shadow-composer-focus: 0 2px 4px 0 rgb(0 0 0 / 0.5), 0 10px 24px -6px rgb(0 0 0 / 0.55);
}`,
    // An opaque ground the chat's own colour (--dt-background, as the status row below uses), so chat text scrolled behind the composer does not show through it.
    rule(["[data-slot='composer-surface']"], `border-radius: 1.25rem;
  background-color: var(--dt-background);
  border: 1px solid var(--cs-composer-border, var(--ui-stroke-secondary)) !important;
  box-shadow: var(--cs-shadow-composer);
  transition: border-color 150ms ease, box-shadow 150ms ease, opacity 150ms ease-out;`),
    rule(["[data-slot='composer-surface']:hover"], `border-color: color-mix(in srgb, ${fg} 16%, var(--cs-composer-border, var(--ui-stroke-secondary))) !important;`),
    rule(["[data-slot='composer-surface']:focus-within"], `border-color: color-mix(in srgb, ${fg} 28%, var(--cs-composer-border, var(--ui-stroke-secondary))) !important;
  box-shadow: var(--cs-shadow-composer-focus);`),
    // Redesigned shell: Hermes' composer is already one rounded card (--portal-radius-composer) that squares the corner it shares with the
    // status stack. Take the larger corner through that token and add the shadow; its fill, frame, edge and docking stay Hermes' own.
    // The repeated [data-slot] matches Hermes' dark-mode shadow rule (0,5,0 !important) so the scoped rule wins the tie.
    // A family may give its own corner (--rt-composer-radius, theme-css.js clarity): the card, Hermes' token and the completion list share it.
    // --rt-composer-card-radius exists only while this group is on, so a family's own card rule can follow it then and keep its own value otherwise.
    rule(["[data-redesigned-composer] [data-slot='composer-surface']"], '--portal-radius-composer: var(--rt-composer-radius, 1.25rem); --rt-composer-card-radius: var(--rt-composer-radius, 1.25rem);'),
    rule([PORTAL_SURFACE], 'box-shadow: var(--cs-shadow-composer) !important;'),
    rule([PORTAL_SURFACE + ':focus-within'], 'box-shadow: var(--cs-shadow-composer-focus) !important;'),
    rule(["[data-slot='composer-rich-input']:is(:empty, [data-empty])::before"], `color: color-mix(in srgb, ${fg} 80%, transparent) !important;`),
    // The completion list over the composer ("/", "@", ":" and the "?" hint; Hermes: app/chat/composer/completion-drawer.tsx) wears the composer's
    // corner, fill, frame and shadow, instead of Hermes' small corner, bright border and faint shadow. The 6px padding keeps the first row clear of the 20px corner.
    rule(["[data-slot='composer-completion-drawer']"], `border-radius: var(--rt-composer-radius, 1.25rem);
  padding: 0.375rem;
  border-color: var(--cs-composer-border, var(--ui-stroke-secondary));
  background-color: var(--composer-fill, color-mix(in srgb, var(--dt-card) 72%, transparent));
  box-shadow: var(--cs-shadow-composer);`),
    // Row corner: concentric with the list's would be 13px (20 - 1 border - 6 padding); one less, as in the menus.
    rule(["[data-slot='composer-completion-drawer'] button"], 'border-radius: var(--rt-composer-row-radius, 0.75rem);'),
    // The status card above the composer (Hermes: app/chat/composer/status-stack/index.tsx): no card, whatever rows it holds (queue, subagents,
    // goal, the usage-stats question), so they stay plain rows on the chat's own ground and the composer keeps its four round corners.
    // The ground is opaque and square so chat text scrolling behind the row ends at a straight line instead of showing through the label.
    // --dt-background is the colour Hermes paints the chat side of <body> with; --ui-chat-surface-background is transparent in Hermes' themes.
    // The subagent row (subagent-section.tsx) also loses its agent glyph: only the caret, the label and the spinner stay.
    rule(["[data-slot='composer-status-stack'] > div"], `background: var(--dt-background) !important;
  border-color: transparent !important;
  border-radius: 0 !important;
  margin-block-end: var(--rt-status-gap, 0px);
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;`),
    rule(["[data-slot='composer-status-stack'] [data-slot='composer-subagents'] .status-section-icon"], 'display: none !important;'),
    // Hermes lifts every trailing button of a status row by 0.125rem (status-stack.css) to line an icon button up with the first text line; a micro
    // text button already has the label's 1rem line, so the lift put "Share with Nous / No thanks / Details" (and the free-tier strip's buttons) above the label.
    rule(["[data-slot='composer-status-stack'] .status-row-actions > button[data-size='micro']"], 'margin-top: 0;'),
  ],
  smallImages: ({ rule, portal }) => [
    // Attach marks the automatic question bubble and its root
    rule(['[data-cs-auto-prompt]'], 'display: none !important; margin-bottom: 0 !important;'),
    rule(['[data-cs-auto-root]'], 'padding-bottom: 0.125rem !important;'),
    rule(["[data-slot='aui_directive-image'] img", "[data-slot='aui_embedded-image'] img"], `display: block;
  width: 64px !important;
  height: 64px !important;
  max-width: none !important;
  max-height: none !important;
  object-fit: cover !important;
  border-radius: var(--rt-card-radius, 12px) !important;`),
    // Attach marks the holder of an image that failed to load
    rule(['[data-cs-broken-image]'], 'display: none !important;'),
    rule(["span[class~='group/image'] > button.absolute", "[data-slot='dialog-content'][data-variant='media-lightbox'] .fixed.bottom-4"], 'display: none !important;'),
    rule(["[data-slot='aui_user-bubble-actions'] [data-context-menu-skip] > .composer-human-message:empty"], 'display: none !important;'),
    rule(["[data-slot='aui_user-message-root'] + div.mb-2.flex-wrap"], `justify-content: flex-end;
  order: -1;
  margin-bottom: 0.25rem !important;`),
    // Portal adds the turn gap minus prompt clearance between siblings and
    // restores the clearance inside the prompt. Only offset that one seam.
    ...(portal ? [rule([
      ".composer-human-ai-pair-container > [data-role='user']:not([data-cs-auto-root]) + div.mb-2.flex-wrap:has(img)",
      ".composer-human-ai-pair-container > .contents > [data-cs-edit-images]",
    ], 'margin-bottom: calc(8px - var(--portal-conversation-turn-gap, 4px)) !important; gap: 8px;')] : []),
    // With the automatic question hidden, the time/icon row sits under the picture as under a bubble: 12px to the 14px icons
    // (3px here + Hermes' 6px flex gap + the 20px row's 3px centering); the bubble's own row margin and the root's 4px top padding go.
    rule(['[data-cs-auto-root]'], 'padding-top: 0 !important;'),
    rule([`[data-cs-auto-root] ${ROW}`], 'margin-top: 0 !important;'),
    rule(['[data-cs-auto-root] + div.mb-2.flex-wrap'], 'margin-bottom: 0.1875rem !important;'),
  ],
  replyFooter: ({ rule, fg, muted }) => [
    rule([''], `--conversation-scaffold-text: color-mix(in srgb, ${fg} 74%, transparent);
  --conversation-scaffold-meta: color-mix(in srgb, ${fg} var(--rt-meta-mix, 52%), transparent);`),
    rule(['[data-conversation-scaffold]'], `font-family: var(--dt-font-sans);
  color: color-mix(in srgb, ${fg} 78%, transparent);`),
    rule(['[data-conversation-scaffold] code', "[data-conversation-scaffold] [data-slot='aui_turn-duration']"], 'font-family: var(--dt-font-mono);'),
    rule(['[data-conversation-scaffold] code'], `background: color-mix(in srgb, ${fg} 6%, transparent);
  padding: 0.05em 0.35em;
  border-radius: 0.25rem;`),
    rule(["[data-slot='aui_turn-duration']"], `font-size: var(--conversation-caption-font-size);
  color: var(--ui-text-tertiary);
  margin-right: 0 !important;`),
    rule(["[data-slot='aui_msg-actions']", "[data-slot='aui_msg-actions'] .aui-message-actions-desktop"], 'justify-content: flex-start !important;'),
    // The optional reaction button follows the action bar. A general sibling
    // ending in an unqualified :last-child invalidated the entire transcript.
    rule(["[data-slot='aui_msg-actions']:last-child", "[data-slot='aui_msg-footer'] [data-slot='aui_msg-reactions']:last-child"], 'margin-right: auto !important;'),
    rule(["[data-slot='aui_msg-actions'] time"], `color: ${muted} !important; opacity: 1 !important;`),
    // 12px from the reply's last element to the 14px icon boxes, as under the user's bubble: 9px here, and the 20px row centers them 3px lower.
    // The last element's own space below it (Space after paragraphs) would come on top of that.
    rule(["[data-slot='aui_msg-actions']"], 'padding-top: 0.5625rem !important;'),
    rule(["[data-slot='aui_assistant-message-content'] > .aui-md:last-child > div > :last-child"], 'margin-bottom: 0 !important;'),
  ],
  roundedRoomy: ({ rule, fg, dark }) => [
    // A family may round its cards its own way (--rt-card-radius, theme-css.js clarity); the table keeps its 8px.
    rule([CARD, "[data-slot='aui_user-fence']", "[data-slot='aui_assistant-message-content'] .aui-md [data-streamdown='code-block']"], 'border-radius: var(--rt-card-radius, 0.75rem);'),
    // Forced colors: the hairline above becomes a system color; a real 1px frame makes the card's edge explicit there too.
    `@media (forced-colors: active) {\n${rule([CARD], 'border: 1px solid CanvasText;')}\n}`,
    // A hairline frame, as Graphite has, so a card whose fill sits near the page still reads as a box (Graphite keeps its own !important frame).
    // Drawn inside the box: Hermes' reply container cuts what lies outside it, which took the left line and the bottom line of a reply's last card.
    rule(["[data-chat-surface] [data-slot='code-card']"], `outline: 1px solid color-mix(in srgb, ${fg} 12%, transparent); outline-offset: -1px;`),
    // Dark: 18%. The line now lies on the card's own fill; where that is darker than the page (Slate, Ember) 12% reads weaker than the outside line did.
    `${dark} [data-chat-surface] [data-slot='code-card'] {\n  outline-color: color-mix(in srgb, ${fg} 18%, transparent);\n}`,
    rule(["[data-slot='aui_assistant-message-content'] .aui-md :where(:not(pre) > code)", "[data-slot='aui_user-inline-code']"], `border-radius: 0.25rem;
  padding: 0.08em 0.3em;
  font-size: 0.88em;
  border: none;
  background: color-mix(in srgb, ${fg} 5%, transparent);`),

    // Attach marks the scroller of a closed code card
    rule(["[data-chat-surface] [data-slot='code-card'] [class*='pointer-events-none'][class*='bottom-0']"], 'background-image: none !important;'),
    // A closed card shows 15 lines (Hermes: 7.5rem, about 5); lh is the code's own line height, 1.25rem the code's padding above and below.
    // A card that fits has nothing hidden: attach marks its arrow and the arrow's bar goes. The fade covers the last 2.5 lines, not 30% of 15.
    rule([`${CARD} [class*='max-h-[7.5rem]']`], 'max-height: calc(15lh + 1.25rem) !important;'),
    rule([`${CARD} div:has(> button[data-cs-code-fits][aria-expanded='false'])`], 'display: none;'),
    rule(["[data-chat-surface] [data-slot='code-card'] [data-cs-code-fade]"], `-webkit-mask-image: linear-gradient(to bottom, black max(70%, 100% - 2.5lh), transparent);
  mask-image: linear-gradient(to bottom, black max(70%, 100% - 2.5lh), transparent);`),
    // A closed card that holds more than it shows has no text and no arrow; a click anywhere on its code opens it (attach).
    // The hand and a stronger frame on hover say so. The arrow stays in the page for the keyboard and shows while it has focus;
    // an open card keeps Hermes' arrow, which closes it.
    rule([`${CARD} [data-cs-code-fade]`, `${CARD} [data-cs-code-fade] *`], 'cursor: pointer;'),
    rule([`${CARD}[data-cs-code-expandable]:hover`], `outline-color: color-mix(in srgb, ${fg} 40%, transparent) !important;`),
    rule([`${CARD} [data-cs-code-fade] ~ div > button[aria-expanded='false']:not(:focus-visible)`], 'opacity: 0;'),
    rule(['[data-chat-surface] .aui-md .aui-md-table'], 'border-radius: 8px;'),
    rule(['[data-chat-surface] .aui-md table'], 'border-collapse: collapse;'),
    // A saved Body text size (Reading layout's --okuma-duzeni-body-size) is followed by table text too; otherwise Hermes' 13px scale.
    // Roomier cells (about 9/13 px at 13px text) and digits of one width, so the figures of a column line up.
    rule(['[data-chat-surface] .aui-md :is(th, td)'], `font-size: var(--okuma-duzeni-body-size, calc(13px * var(--conversation-text-scale, 1)));
  line-height: calc(var(--okuma-duzeni-body-size, calc(13px * var(--conversation-text-scale, 1))) * 19 / 13);
  padding: 0.7em 1em;
  font-variant-numeric: tabular-nums;
  overflow-wrap: break-word;`),
    rule(['[data-chat-surface] .aui-md th'], 'text-align: start; font-weight: 600;'),
    rule(["[data-slot='aui_markdown-alert'] > :first-child + p > br:first-child"], 'display: none;'),
    rule(["[data-chat-surface] [data-slot='code-card'] [class*='max-h-[40dvh]']"], 'max-height: none !important;'),
    rule(["[data-chat-surface] [data-slot='code-card'] [data-slot='code-card-body'] pre"], 'padding-right: 2rem !important;'),
    // A reply's code card is as wide as its longest line; Hermes' max-width: 100% still caps it. The longest line now always ends beside the
    // copy button (20px wide, 16px from the edge), so the room for it grows from 2rem to 2.5rem.
    rule(["[data-chat-surface] .aui-md [data-slot='code-card']"], 'width: fit-content; max-width: 100%;'),
    rule(["[data-chat-surface] .aui-md [data-slot='code-card'] [data-slot='code-card-body'] pre:not(pre pre)"], 'padding-right: 2.5rem !important;'),
    // The cards of one reply share the width of its widest card (attach measures it), so their right edges line up; a single card keeps its own width.
    rule(["[data-chat-surface] .aui-md[style*='--rt-code-width'] [data-slot='code-card']"], 'min-width: min(var(--rt-code-width), 100%);'),
    // Marks that have a text form and a color emoji form (the "ℹ" of a test log) are drawn as text, in the code's own color. An emoji with no text form stays in color.
    rule(["[data-chat-surface] [data-slot='code-card'] pre"], 'font-variant-emoji: text;'),
  ],
  // In the Redesigned shell the Sidebar category owns the sidebar: its corners, row fills and status colors are left out there.
  sidebarEdges: ({ rule, fg, v, portal }) => [
    ...(portal ? [] : [rule(["[data-tour='sessions-sidebar'] :is([class*='ui-row-active-background'], [class*='ui-row-open-background'])",
      "[data-tour='sessions-sidebar'] button:not([data-row-actions] button)",
      "[data-tour='sessions-sidebar'] [data-working='true']", '.arc-border.arc-row'], 'border-radius: 0.5rem;'),
    rule([''], `--ui-row-active-background: color-mix(in srgb, ${fg} 7%, transparent);
  --ui-row-open-background: color-mix(in srgb, ${fg} 4%, transparent);`),
    // Red reads as an error, so working and stalled keep Hermes' own accent. The other dots are drawn from the theme's
    // text color (--ui-base): mixed with it, amber and Hermes' success green reach 3:1 on light and dark sidebars alike,
    // and the outline of a running background job is a step darker than a draft's. Idle (the project color) is left alone.
    rule(['.size-1\\.5.rounded-full.bg-amber-500'], 'background-color: color-mix(in oklab, var(--color-amber-500) 45%, var(--ui-base, currentColor)) !important;'),
    rule(['.size-1\\.5.rounded-full.bg-\\(--ui-success\\)'], 'background-color: color-mix(in oklab, var(--ui-success) 50%, var(--ui-base, currentColor)) !important;'),
    rule(['.size-1\\.5.rounded-full.border-\\(--ui-text-tertiary\\)'], 'border-color: color-mix(in srgb, var(--ui-base, currentColor) 85%, transparent) !important;'),
    rule(['.size-1\\.5.rounded-full.border-\\(--ui-text-quaternary\\)'], 'border-color: color-mix(in srgb, var(--ui-base, currentColor) 62%, transparent) !important;')]),
    // A family may widen the rail so each mark is a wider target (--rt-timeline-width; the mark itself: theme-css.js appLayoutCSS).
    rule(['.thread-timeline-ticks'], 'width: var(--rt-timeline-width, 1.25rem) !important;'),
    // With Chat scrollbar on these two are left out, so Hermes' own thin scrollbar shows again under the pointer.
    ...(v.chatScrollbar ? [] : [rule(["[data-slot='aui_thread-viewport']"], 'scrollbar-width: none;'),
      rule(["[data-slot='aui_thread-viewport']::-webkit-scrollbar"], 'display: none;')]),
    rule(['[data-chat-surface]'], `border-inline-start: 1px solid color-mix(in srgb, ${fg} 12%, transparent) !important;`),
    rule(["[data-slot='tooltip-content'][style*='text-align: right']"], 'text-align: left !important;'),
  ],
  // A family may hand the corners back to Hermes' tokens (--rt-menu-radius / --rt-menu-row-radius, theme-css.js clarity).
  // Menus follow the Mac's own: a 1rem corner and one faint hairline (a second 1px ring in the shadow, both in the full border color, read as a thick bright frame).
  menusDialogs: ({ rule, dark, fg }) => [
    rule([''], `--cs-shadow-menu: 0 2px 4px -1px rgb(0 0 0 / 0.08);
  --cs-shadow-dialog: 0 8px 16px 0 rgb(0 0 0 / 0.07), 0 2px 6px 0 rgb(0 0 0 / 0.05), 0 0 0 1px var(--dt-border);
  --cs-row-mix: 30%;`),
    `${dark} {
  --cs-row-mix: 23.5%;
  --cs-shadow-menu: 0 2px 4px -1px rgb(0 0 0 / 0.2);
  --cs-shadow-dialog: 0 8px 16px 0 rgb(0 0 0 / 0.35), 0 2px 8px 0 rgb(0 0 0 / 0.2), 0 0 0 1px var(--dt-border);
}`,
    rule(["[data-slot='dialog-overlay']"], 'background: rgb(0 0 0 / 0.3);'),
    `${dark} [data-slot='dialog-overlay'] { background: rgb(0 0 0 / 0.5); }`,
    rule(["[data-slot='dialog-content']"], `border-radius: 0.75rem;
  border: 1px solid var(--dt-border);
  box-shadow: var(--cs-shadow-dialog);`),
    rule(["[data-slot='dropdown-menu-content']", "[data-slot='dropdown-menu-sub-content']", "[data-slot='context-menu-content']",
      "[data-slot='context-menu-sub-content']", "[data-slot='select-content']", "[data-slot='popover-content']", "[data-slot='command']"], `border-radius: var(--rt-menu-radius, 1rem);
  border: 1px solid color-mix(in srgb, ${fg} 14%, transparent);
  box-shadow: var(--cs-shadow-menu);`),
    // The ⌘K window and the session picker draw their own box around the list: that box takes the corner and hairline, the list inside has none (two frames, the square one showing past the round one).
    rule(["[role='dialog']:not([data-slot]):has(> [data-slot='command'])"], `border-radius: var(--rt-menu-radius, 1rem);
  border: 1px solid color-mix(in srgb, ${fg} 14%, transparent);`),
    rule(["[role='dialog']:not([data-slot]) > [data-slot='command']"], 'border-radius: 0; border: 0; box-shadow: none;'),
    // Row corner: concentric with the menu's would be 11px (16 - 1 border - 4 padding); one less, so a 24px row is not a pill.
    rule(["[data-slot='dropdown-menu-item']", "[data-slot='dropdown-menu-checkbox-item']", "[data-slot='dropdown-menu-radio-item']", "[data-slot='dropdown-menu-sub-trigger']",
      "[data-slot='context-menu-item']", "[data-slot='context-menu-checkbox-item']", "[data-slot='context-menu-sub-trigger']", "[data-slot='select-item']", "[data-slot='command-item']"], 'border-radius: var(--rt-menu-row-radius, 0.625rem);'),
    // The row under the pointer or keys: Hermes' fill (a faint step, ~1.02-1.3:1 from its neighbour) is lifted to the match color (--ui-accent) at 23.5% dark / 30% light over the list,
    // ≥1.4:1 from the neighbour row with the text still ≥4.5:1 (Slate dark caps the dark step); the match letters on that row move 75% to the text color so they still read on their own tint
    // (Slate dark: 30% gave 4.48:1, 25% gives 4.50:1; Hermes' medium weight still sets them apart).
    rule([":is([data-slot='command-item'][data-selected='true'], :is([data-slot^='dropdown-menu-'], [data-slot^='context-menu-'], [data-slot='select-item']):not([data-variant='destructive']):is([data-highlighted], [data-state='open'][data-slot$='sub-trigger']))"],
      'background-color: color-mix(in srgb, var(--ui-accent) var(--cs-row-mix), transparent);'),
    rule([":is([data-slot='command-item'][data-selected='true'], [data-highlighted]) mark"], `color: color-mix(in srgb, var(--ui-accent) 25%, ${fg});`),
    rule(["[data-slot='tooltip-content']"], 'border-radius: 0.5rem;'),
    // The bubble of a message line keeps its text on one line, cut with an ellipsis at Hermes' own width (Hermes wraps it to two lines there), so it covers less of the chat.
    // It lives with the bubble's other rule, not in Sidebar and edges: with that switch off the bubble was back on two lines.
    rule(["[data-slot='tooltip-content'][style*='text-align: right'] [data-slot='tooltip-label']"], 'white-space: nowrap; overflow: hidden; text-overflow: ellipsis;'),
    // The Settings window (and Command Center, the other window with a left list) follows the menus: frame as a dialog, rows of the left list as the sidebar's, controls a step less.
    // Reading Theme's own page keeps its corners.
    rule(["[data-glass-raised]:has([data-tour='overlay-nav'])"], 'border-radius: 0.75rem;'),
    rule(["[data-tour='overlay-nav'] button.row-hover"], 'border-radius: 0.5rem;'),
    rule(["[data-glass-raised]:has([data-tour='overlay-nav']) :is([data-slot='select-trigger'], [data-slot='input'], [data-slot='textarea'], [data-slot='button']):not(.rt-panel *)"], 'border-radius: 0.375rem;'),
  ],
};

const css = (scope, value, colours, {portal = false} = {}) => {
  if (typeof scope !== 'string' || !scope.trim()) return '';
  const S = scope.includes(',') ? `:is(${scope})` : scope;
  const v = normalize(value);
  const ctx = {
    // '' targets the scope root itself (where the earlier plugin used :root).
    rule: (selectors, body) => `${selectors.map(s => s ? `${S} ${s}` : S).join(',\n')} {\n  ${body}\n}`,
    dark: `:is(:is(${scope}).dark, .dark :is(${scope}))`,
    fg: colour(colours, 'text', 'var(--theme-foreground, currentColor)'),
    fgStrong: colour(colours, 'text', 'var(--color-foreground)'),
    muted: colour(colours, 'muted', 'var(--color-muted-foreground)'),
    v, portal,
  };
  return groups.filter(g => v[g.key] && rules[g.key]).map(g => rules[g.key](ctx).join('\n')).join('\n');
};

// Features 13, 15, 18 and 5a need the DOM. Only neutral data-cs-* markers are set here; css() decides
// whether they change anything. attach() skips the parts whose option is off (see its options argument);
// the panel starts the helpers afresh when a Layout save changes one of those options.
const MARKERS = ['data-cs-auto-prompt', 'data-cs-auto-root', 'data-cs-broken-image', 'data-cs-code-fade', 'data-cs-code-expandable', 'data-cs-code-fits'];
const FITS = 'data-cs-code-fits';
const AUTO = 'What do you see in this image?';
const THUMB = "span[class~='group/image'] > button > img";
const CARD_SLOT = "[data-slot='code-card']", CARD = `[data-chat-surface] ${CARD_SLOT}`;
const CLOSED = ":scope > div > button[aria-expanded='false']";
const CLAMP = '--rt-clamp-width', CLAMP_H = '--rt-clamp-height', CODE_W = '--rt-code-width';
// Typing must not trigger a sweep on every key.
// Same composer skip in layout.mjs, color-extras.mjs and table-code.mjs (tests/composer-skip.test.mjs keeps them equal).
// The plugin's own setting sheets (panel/apply.js): a Save of wrap, padding or a Hermes theme's code size rewrites only these.
const SETTING_SHEETS = ['duzen', 'current-type', 'default-width', 'chat-scale'].map(s => 'okuma-temasi-' + s);
const SKIP = "[data-slot='composer-dock'], [data-slot='composer-rich-input'], [data-slot='composer-input'], textarea, [contenteditable]:not([contenteditable='false'])";

// options(): the applied Layout switches, read at each sweep. A part of the sweep runs only while the option that shows its result is on:
// Small images (the auto-prompt marks), Rounded and roomy (the code fade), Message bubble (the bubble tools and the clamp width).
// The code-card width stays: Typography's line width uses it too; it reads nothing for a reply with fewer than two code cards.
// Without options (a caller that passes none) every part runs.
const attach = (doc, insert, options, state, warn) => {
  const win = doc?.defaultView;
  if (!win?.MutationObserver || !doc.body) return () => {};
  const on = key => { const v = typeof options === 'function' ? options() : null; return !v || v[key] !== false; };
  const hideHolder = img => img.closest("span[class~='group/image']")?.setAttribute('data-cs-broken-image', '');
  // Long threads: leave remote rows in Hermes' hands. An observer serves every
  // viewport without reading coordinates or walking the transcript on scroll.
  let toolObserver;
  const scrolling = new Map();
  // Throttle the browser's intersection checks as well as our DOM writes.
  // Both delays run in parallel. Keyboard and pointer activation bypass both.
  const scrollDelay = 80;
  // The first history window itself can contain dozens of offscreen rows.
  const eagerLimit = 24, events = ['focusin','focusout','pointerover'];
  const longThreads = new WeakSet(), watched = new WeakSet(), nearby = new WeakSet(), mounted = new WeakMap();
  const placeTools = row => {
    const time = row.querySelector(':scope > time'), old = row.querySelector(`:scope > [${TOOLS}]`);
    // A time drawn after the tools were placed: the tools move behind it. In place already, nothing is touched (a move would wake the observer again).
    if (old) { mounted.set(row, old); if (time && time.nextElementSibling !== old) time.after(old); return; }
    const box = doc.createElement('span');
    box.setAttribute(TOOLS, ''); box.setAttribute('style', 'display:none');
    // Static markup: labels and icon paths are constants of this module.
    box.innerHTML = bubbleTools.map(b => `<button type="button" data-rt-bubble-tool="${b.tool}" aria-label="${uiText(b.label)}" title="${uiText(b.label)}">${svg(b.paths)}</button>`).join('');
    mounted.set(row, box);
    if (time) time.after(box); else row.prepend(box);
  };
  const dropTools = row => {
    mounted.get(row)?.remove();
    mounted.delete(row);
  };
  const activation = e => {
    const row = e.target.closest?.("[data-slot='aui_user-bubble-actions']")?.querySelector(ROW);
    if (!row || !watched.has(row) || !row.closest(rtSurface) || !on('messageBubble')) return;
    if (e.type === 'focusout') {
      if (!nearby.has(row) && !row.contains(e.relatedTarget)) dropTools(row);
    } else placeTools(row);
  };
  // Coalesce changes during fast scrolling. Rows that cross the whole viewport
  // before scrolling settles never allocate buttons or trigger another layout.
  const syncTools = row => {
    if (nearby.has(row) && row.isConnected && row.closest(rtSurface) && row.matches(ROW)) {
      if (on('messageBubble')) placeTools(row);
    } else if (mounted.has(row) && !row.contains(doc.activeElement)) dropTools(row);
  };
  const onScroll = e => {
    const surface = e.target.closest?.(rtSurface);
    if (!surface) return;
    const batch = scrolling.get(surface) || {rows:new Set()};
    scrolling.set(surface, batch);
    win.clearTimeout(batch.timer);
    batch.timer = win.setTimeout(() => {
      scrolling.delete(surface);
      for (const row of batch.rows) if (row.closest(rtSurface) === surface) syncTools(row);
    }, scrollDelay);
  };
  const startToolObserver = () => {
    toolObserver = new win.IntersectionObserver(entries => {
      if (stopped) return;
      for (const {target:row, isIntersecting} of entries) {
        const batch = scrolling.get(row.closest(rtSurface));
        if (isIntersecting) nearby.add(row);
        else {
          nearby.delete(row);
          batch?.rows.delete(row);
          if (!mounted.has(row)) continue;
        }
        if (batch) batch.rows.add(row);
        else syncTools(row);
      }
    }, {rootMargin:'400px 0px', delay:scrollDelay});
    doc.addEventListener('scroll', onScroll, {capture:true, passive:true});
    for (const event of events) doc.addEventListener(event, activation, true);
  };
  const sweep = (scope, streamed, siblings) => {
    const findAll = selector => siblings
      ? siblings.flatMap(group => [...group.querySelectorAll(selector)])
      : scope.querySelectorAll(selector);
    const images = on('smallImages'), roomy = on('roundedRoomy'), bubbles = on('messageBubble');
    if (images) findAll('.composer-human-message').forEach(el => {
      // Hidden only beside an image (Hermes adds this text only with one); a changed text or a gone image takes the mark off again.
      const root = el.closest("[data-slot='aui_user-message-root']"), image = s => Boolean(s?.querySelector("[data-slot='aui_directive-image']"));
      const auto = (el.textContent || '').trim() === AUTO && (image(root?.previousElementSibling) || image(root?.nextElementSibling));
      el.toggleAttribute('data-cs-auto-prompt', auto);
      root?.toggleAttribute('data-cs-auto-root', auto && image(root.nextElementSibling));
    });
    // All cards are read first, then marked: a mark set between two reads made the next read lay the page out again.
    const scrollers = [], cardsInScope = findAll(CARD);
    const allCards = Array.prototype.filter.call(cardsInScope, card => turns.measureNow(card, true));
    // Mark the card during the existing sweep. A descendant :has(:hover) invalidates
    // styles throughout long transcripts as code passes under a stationary pointer.
    const expandable = new Set();
    if (roomy) allCards.forEach(card => card.querySelectorAll("[class*='overflow-y-auto']").forEach(scroller => {
      const closed = scroller.parentElement?.querySelector(CLOSED);
      // Hermes shows its arrow past 121px; a closed card whose code all shows (Rounded and roomy's 15 lines) gets no fade and no arrow.
      const fits = Boolean(closed) && scroller.scrollHeight <= scroller.clientHeight + 1;
      if (closed && !fits) expandable.add(card);
      scrollers.push([scroller, closed, fits]);
    }));
    if (roomy) for (const card of allCards) card.toggleAttribute('data-cs-code-expandable', expandable.has(card));
    for (const [scroller, closed, fits] of scrollers) {
      if (closed && closed.hasAttribute(FITS) !== fits) closed.toggleAttribute(FITS, fits);
      scroller.toggleAttribute('data-cs-code-fade', Boolean(closed) && !fits);
    }
    if (bubbles) {
      const rows = findAll(ROW);
      const surface = rows.length && scope.closest(rtSurface);
      // Backfill can arrive one group per mutation. The list length is a
      // cheap hint even when this sweep only sees a single user row.
      if (surface && win.IntersectionObserver && !longThreads.has(surface) &&
          (rows.length > eagerLimit || scope.closest(rtThreadContent)?.childElementCount > eagerLimit)) {
        longThreads.add(surface);
        if (!toolObserver) startToolObserver();
      }
      // New turns in a long transcript often arrive one at a time.
      const long = surface && longThreads.has(surface);
      for (const row of rows) {
        if (!toolObserver || (!long && !watched.has(row))) placeTools(row);
        else if (!watched.has(row)) {
          watched.add(row);
          toolObserver.observe(row);
        } else if (nearby.has(row) || mounted.has(row)) {
          const batch = scrolling.get(surface);
          if (batch) batch.rows.add(row);
          else placeTools(row);
        }
      }
    }
    // --rt-clamp-width: the widest line in view of a clamped bubble plus the bubble's own padding. Measured once per text, column width and font.
    // shortcut: a bubble with a code fence is left alone (the fence is a full-width block); measure it too if such bubbles look too wide.
    if (bubbles) findAll(".composer-human-message .sticky-human-clamp[data-clamped='true']").forEach(clamp => {
      if (!turns.measureNow(clamp)) return;
      const bubble = clamp.closest('.composer-human-message'), root = bubble.closest("[data-slot='aui_user-message-root']") || bubble;
      const cs = win.getComputedStyle(bubble), key = [clamp.textContent, root.clientWidth, cs.fontSize, cs.fontFamily].join('|');
      if (clampKeys.get(bubble) === key) return;
      clampKeys.set(bubble, key);
      bubble.style.removeProperty(CLAMP); bubble.style.removeProperty(CLAMP_H);
      if (clamp.querySelector("[data-slot='aui_user-fence']")) return;
      const box = clamp.getBoundingClientRect(), range = doc.createRange(), walker = doc.createTreeWalker(clamp, 4);
      let left = Infinity, right = -Infinity, bottom = -Infinity;
      while (walker.nextNode()) {
        range.selectNodeContents(walker.currentNode);
        // Only lines wholly in view: the sliver of the next line is not read.
        for (const r of range.getClientRects()) {
          if (!r.width || r.bottom > box.bottom + 1) continue;
          left = Math.min(left, r.left); right = Math.max(right, r.right); bottom = Math.max(bottom, r.bottom);
        }
      }
      if (right > left) bubble.style.setProperty(CLAMP, Math.ceil(right - left + bubble.getBoundingClientRect().width - box.width) + 'px');
      // Whole empty lines below the last line that is wholly in view come off the clamp's height (Hermes' clamp ends a sliver into the next line).
      const line = parseFloat(win.getComputedStyle(clamp).lineHeight);
      const empty = Math.floor((box.bottom - bottom) / line), kept = box.height - empty * line;
      if (empty >= 1 && kept >= line) bubble.style.setProperty(CLAMP_H, kept.toFixed(2) + 'px');
    });
    // --rt-code-width: the widest code card of a reply. Measured once per set of cards, column width, code style and setting sheets.
    // While a reply streams its sweeps come at most four a second (rtSweeps.STREAM_GAP), and one follows the last token.
    const replies = new Map();
    if (!cardsInScope.length && scope.matches('.aui-md')) replies.set(scope, []);
    allCards.forEach(card => {
      const md = card.closest('.aui-md');
      if (!md || !md.closest(rtSurface)) return;
      if (!replies.has(md)) replies.set(md, []);
      replies.get(md).push(card);
    });
    // Reset, measure and publish across the whole batch. Publishing one reply's
    // minimum before reading its neighbour would force another layout per reply.
    if (!replies.size) return;
    const measurements = [];
    // Reuse this sweep's full text, even when the previous widest card shrank.
    const source = (card, full) => {
      const text = card.querySelector('pre')?.textContent || '';
      return {card, text, rest: full.replace(text, '')};
    };
    replies.forEach((cards, md) => {
      // The first card's code font, wrap and padding: a look switch (a Save of code size or padding on a Readmorph theme) changes these and nothing else in the key.
      const style = c => { const pre = win.getComputedStyle(c.querySelector('pre code') || c.querySelector('pre') || c), box = win.getComputedStyle(c); return [pre.fontSize, pre.fontFamily, pre.whiteSpace, box.paddingLeft, box.paddingRight]; };
      // Single cards have no shared width. Keep no per-reply entry for them.
      if (cards.length < 2) {
        codeKeys.delete(md);
        if (md.style.getPropertyValue(CODE_W)) md.style.removeProperty(CODE_W);
        return;
      }
      const frame = [sheetGen, md.clientWidth, ...style(cards[0])].join('|');
      // Keep card boundaries: streamed source may itself contain the separator.
      const texts = cards.map(c => c.textContent || ''), was = codeKeys.get(md);
      if (was?.frame === frame && was.texts.length === texts.length && texts.every((s,i) => s === was.texts[i])) return;
      // Streamed into the widest card (its code only appended, the rest of the card and every style unchanged since it was measured): the width
      // it set is still the floor, so the cards are read as they stand. Taking the width off to read them laid the whole chat out twice more per step.
      // Any other trigger (resize, html style, a setting sheet, a header change) takes the width off and measures afresh.
      const index = streamed === true && was?.gen === styleGen && was.frame === frame ? cards.indexOf(was.card) : -1;
      const candidate = index < 0 ? null : source(was.card, texts[index]);
      const kept = candidate && candidate.text.startsWith(was.text) && candidate.rest === was.rest;
      measurements.push({md, cards, texts, frame, candidate, floor:kept ? was.card : null});
    });
    for (const {md, floor} of measurements) if (!floor) md.style.removeProperty(CODE_W);
    for (const item of measurements) {
      const {md, cards, texts, frame, floor} = item;
      let card = floor, width = floor ? floor.getBoundingClientRect().width : 0;
      for (const c of cards) { if (c === floor) continue; const w = c.getBoundingClientRect().width; if (w > width) { width = w; card = c; } }
      const widest = !card ? {card, text:'', rest:''} : item.candidate?.card === card ? item.candidate : source(card, texts[cards.indexOf(card)]);
      codeKeys.set(md, { texts, frame, gen: styleGen, ...widest });
      item.width = Math.ceil(width) + 'px';
    }
    for (const {md, width} of measurements) if (md.style.getPropertyValue(CODE_W) !== width) md.style.setProperty(CODE_W, width);
  };
  // Bumped by any change to <head> (style sheets: settings, looks, theme), to html's attributes (chat text scale, theme, color mode) and by a font load.
  let styleGen = 0, sheetGen = 0;
  const clampKeys = new WeakMap(), codeKeys = new WeakMap();
  const turns = rtMeasureTurns(win, sweep, {batchGroups:true});
  const scans = rtSweeps(doc, SKIP, sweep, (el, r) => {
    // Shared widths depend on all cards, but ordinary text and table updates
    // outside cards cannot change the set of cards or their code.
    if (r.type !== 'childList' || el.closest(CARD_SLOT)) return false;
    for (const nodes of [r.addedNodes, r.removedNodes]) for (const node of nodes)
      if (node.nodeType === 1 && (node.matches(CARD_SLOT) || node.querySelector(CARD_SLOT))) return false;
    return true;
  }, true);
  // Hermes replaces the prompt and its sibling attachments with a contents
  // form. Only mirror already decoded thumbnails removed from that same turn.
  // A canvas keeps blob previews alive without re-fetching or editing the draft.
  const keepEditImages = (pair, row) => {
    const form = pair.querySelector(':scope > .contents');
    if (!form || form.querySelector('[data-cs-edit-images]') || !form.querySelector(EDIT)) return;
    const strip = doc.createElement('div');
    strip.setAttribute('data-cs-edit-images', '');
    strip.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;pointer-events:none';
    for (const img of row.querySelectorAll(THUMB)) {
      if (!img.complete || !img.naturalWidth || !img.naturalHeight) continue;
      const canvas = doc.createElement('canvas'), ctx = canvas.getContext('2d');
      if (!ctx) continue;
      canvas.width = canvas.height = 128;
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      ctx.drawImage(img, (img.naturalWidth-side)/2, (img.naturalHeight-side)/2, side, side, 0, 0, 128, 128);
      if (img.classList.contains('border')) canvas.className = 'border border-(--ui-stroke-tertiary)';
      canvas.style.cssText = 'flex:none;width:64px;height:64px;border-radius:var(--rt-card-radius,12px)';
      canvas.setAttribute('role','img');
      if (img.alt) canvas.setAttribute('aria-label',img.alt);
      strip.append(canvas);
    }
    if (strip.childElementCount) form.prepend(strip);
  };
  const mo = new win.MutationObserver(records => { for (const r of records) {
    if (r.type === 'childList' && r.removedNodes.length && r.target.classList?.contains('composer-human-ai-pair-container') &&
        doc.documentElement.dataset.shell === 'portal' && on('smallImages') && r.target.closest(rtSurface)) {
      for (const node of r.removedNodes) if (node.matches?.('div.mb-2.flex-wrap')) keepEditImages(r.target, node);
    }
    // html's attributes re-written with the same value (Hermes does so with its theme while a session runs) change nothing.
    if (r.target === doc.documentElement && r.type === 'attributes' && r.oldValue === r.target.getAttribute(r.attributeName)) continue;
    if (r.target === doc.documentElement && r.attributeName === 'style') { styleGen++; scans.all(); }
    else if (r.target === doc.documentElement || doc.head?.contains(r.target)) {
      styleGen++;
      // A setting sheet rewritten by a Save, or a look switch that leaves html's style as it was (a Save of code size on a Readmorph theme), starts no other sweep.
      const own = [r.target, ...r.addedNodes, ...r.removedNodes].some(n => SETTING_SHEETS.includes(n.id));
      if (own) sheetGen++;
      if (own || r.attributeName === 'data-hermes-theme') scans.all();
    }
    else scans.change(r);
  }});
  // error does not bubble; listen in the capture phase.
  const onError = e => { const t = e.target; if (t instanceof win.HTMLImageElement && t.closest(rtSurface) && t.matches(THUMB)) hideHolder(t); };
  doc.addEventListener('error', onError, true);
  // The whole message as Hermes holds it (the text prop of the React node that drew it); failing that, the text as drawn, which also has a clamped bubble's hidden lines.
  const bubbleText = bubble => {
    const el = bubble.querySelector("[data-slot='aui_user-message-text']") || bubble, key = Object.keys(el).find(k => k.startsWith('__reactFiber$'));
    for (let f = key && el[key], i = 0; f && i < 4; f = f.return, i++) if (typeof f.memoizedProps?.text === 'string' && f.memoizedProps.text) return f.memoizedProps.text;
    return el.innerText ?? el.textContent ?? '';
  };
  const copiedTimers = new Map();
  let stopped = false;
  const copyBubble = (button, bubble) => {
    const text = bubbleText(bubble), clipboard = win.navigator?.clipboard;
    if (!text || !clipboard) return;
    const show = (name, copied) => { button.innerHTML = svg(ICONS[name]); button.toggleAttribute('data-copied', copied); };
    // A refused clipboard leaves the button as it was.
    Promise.resolve(clipboard.writeText(text)).then(() => {
      if (stopped || !button.isConnected) return;
      show('check', true);
      win.clearTimeout(copiedTimers.get(button));
      copiedTimers.set(button, win.setTimeout(() => {
        copiedTimers.delete(button); show('copy', false);
      }, 1500));
    }, () => {});
  };
  // Hermes opens a message that was only a pasted-text chip for edit with an empty box (its edit draws typed text only). The box is filled here with the pasted text,
  // read from the file the chip names. The chips are read at the press: the bubble is gone once the edit is open.
  // Never insert a partial paste or expose a path, content or host error in a notification.
  // A chip is display data. Only Desktop can resolve the local user's home;
  // never pass a home prefix from the message to the filesystem bridge.
  const pasteHome = () => {
    const owner = state?.focusedSessionOwner?.get?.(), profile = state?.profile?.get?.();
    const connection = state?.connectionId?.get?.();
    if (owner?.connectionId !== 'local' || (connection !== null && connection !== 'local') ||
        !profile || owner.profile !== profile || !/^[\w-]+$/.test(profile)) return null;
    return profile === 'default' ? '.hermes' : `.hermes/profiles/${profile}`;
  };
  const pastePath = (id, home) => {
    const path = id.replaceAll('\\', '/');
    if (/[\x00-\x1f]/.test(path) || path.includes('//') || /(?:^|\/)\.{1,2}(?:\/|$)/.test(path)) return false;
    const parts = path.split('/');
    const name = parts.pop(), folder = parts.length ? parts.pop() : 'composer-pastes';
    if (!/^pasted_content_[\w-]+\.txt$/.test(name) || !['composer-pastes','attachments'].includes(folder)) return false;
    const root = parts.join('/'), absolute = /^(?:[A-Za-z]:)?\//.test(path);
    if (absolute ? !root.endsWith('/' + home) : parts.length && root !== home && root !== '~/' + home) return false;
    return {local:`~/${home}/${folder}/${name}`, expected:absolute ? path : null};
  };
  let fillRun = 0, editFrame = 0;
  const fillEdit = bubble => {
    win.cancelAnimationFrame(editFrame);
    const surface = bubble.closest(rtSurface);
    const run = ++fillRun, chips = [...bubble.querySelectorAll("[data-slot='aui_directive-chip'][data-directive-id]")];
    // Accept legacy untyped chips only as a set, never mixed with typed references.
    if (!chips.length || !(chips.every(c => c.dataset.ref === 'file') || chips.every(c => !c.hasAttribute('data-ref')))) return;
    const read = win.hermesDesktop?.readFileText;
    const home = pasteHome(), paths = home && chips.map(c => pastePath(c.dataset.directiveId, home));
    if (!paths || !paths.every(Boolean)) return;
    // Hermes reuses the surface across chats, but replaces the user row inside a stable turn.
    const turn = bubble.closest(rtMessageGroup), scope = turn || surface, anchor = surface.dataset.sessionAnchor;
    const editor = "[data-slot='aui_edit-composer-root'] [role='textbox']";
    const owns = box => turn && pasteHome() === home && turn.isConnected && surface.dataset.sessionAnchor === anchor && box.closest(rtMessageGroup) === turn &&
      box.closest(rtSurface) === surface && doc.activeElement === box && box.matches(editor);
    const readText = () => typeof insert !== 'function' || typeof read !== 'function' ? Promise.resolve('') : Promise.all(paths.map(async ({local, expected}) => {
      const file = await read(local);
      return expected && file?.path?.replaceAll('\\','/') !== expected ? null : file;
    }))
      .then(files => files.every(f => typeof f?.text === 'string' && f.text.trim() && !f.truncated) ? files.map(f => f.text).join('\n\n') : '', () => '');
    let tries = 60;
    const step = () => {
      if (run !== fillRun || !scope.isConnected) return;
      const box = doc.activeElement;
      // Inserted text goes to the composer Hermes last focused: wait until that is the edit box, or the text would land in the main one.
      if (!box?.matches(editor)) { if (tries--) editFrame = win.requestAnimationFrame(step); return; }
      const empty = () => run === fillRun && owns(box) && !box.textContent;
      if (!empty()) return;
      readText().then(async value => {
        if (!empty()) return;
        if (value) {
          try { if (await insert(value) !== false) return; } catch { /* rejected by the host */ }
        }
        if (empty()) warn?.(uiText('Could not restore pasted text. Paste it again.'));
      }).catch(() => {});
    };
    editFrame = win.requestAnimationFrame(step);
  };
  const onClick = e => {
    if (!e.target.closest?.(rtSurface)) return;
    const t = e.target, tool = t?.closest?.(`[${TOOLS}] [data-rt-bubble-tool]`);
    if (tool) {
      e.preventDefault(); e.stopPropagation();
      const bubble = tool.closest('[data-context-menu-skip]')?.querySelector('.composer-human-message');
      const kind = tool.getAttribute('data-rt-bubble-tool');
      if (bubble && kind === 'copy') copyBubble(tool, bubble);
      // Hermes' own edit, opened the way a press on the bubble opens it (pointerdown tells the thread, click opens; a selection would cancel it).
      // pointerType mouse: any other press starts the long-press timer of Hermes' context menu, which opens 700 ms later and closes the edit.
      if (bubble && kind === 'edit') {
        win.getSelection?.()?.removeAllRanges?.();
        bubble.dispatchEvent(new win.PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'mouse' }));
        bubble.click();
      }
      return;
    }
    // Every way into Hermes' edit is a click on the bubble (the press, Enter on it, the pencil above).
    const pressed = t?.closest?.('button.composer-human-message');
    if (pressed) fillEdit(pressed);
    // A click anywhere on the code of a closed card opens it, as its arrow does. Not while text is selected (a drag that ends there),
    // not on a button or a link. The fade is drawn only with Rounded and roomy on, so the computed mask says whether the switch is on.
    const scroller = t?.closest?.('[data-cs-code-fade]');
    if (!scroller || e.button || t.closest('button, a') || win.getSelection?.()?.isCollapsed === false) return;
    const cs = win.getComputedStyle(scroller);
    if ((cs.maskImage || cs.webkitMaskImage || 'none') === 'none') return;
    scroller.parentElement?.querySelector(CLOSED)?.click();
  };
  doc.addEventListener('click', onClick, true);
  // Images that broke before the plugin loaded.
  doc.querySelectorAll(`${rtSurface} ${THUMB}`).forEach(img => { if (img.getAttribute('src') && img.complete && img.naturalWidth === 0) hideHolder(img); });
  doc.querySelectorAll(rtSurface).forEach(surface => sweep(surface, false));
  mo.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-expanded', 'data-clamped'] });
  // Hermes writes the chat text scale (--chat-text-scale) into html's style: measure again when it changes. One observer, so undo's disconnect drops this too.
  if (doc.documentElement) mo.observe(doc.documentElement, { attributes: true, attributeOldValue: true });
  if (doc.head) mo.observe(doc.head, { childList: true, subtree: true, characterData: true, attributes: true });
  // A font that finishes loading changes widths with no mutation; the next streamed sweep must measure afresh.
  const fontsLoaded = () => { styleGen++; };
  doc.fonts?.addEventListener?.('loadingdone', fontsLoaded);
  win.addEventListener?.('resize', scans.all);
  return () => {
    stopped = true;
    ++fillRun;
    win.cancelAnimationFrame(editFrame);
    for (const timer of copiedTimers.values()) win.clearTimeout(timer);
    copiedTimers.clear();
    mo.disconnect();
    turns.stop();
    if (toolObserver) {
      toolObserver.disconnect();
      for (const batch of scrolling.values()) win.clearTimeout(batch.timer);
      scrolling.clear();
      doc.removeEventListener('scroll', onScroll, true);
      for (const event of events) doc.removeEventListener(event, activation, true);
    }
    win.removeEventListener?.('resize', scans.all);
    doc.fonts?.removeEventListener?.('loadingdone', fontsLoaded);
    doc.querySelectorAll(`${rtSurface} .composer-human-message[style*='--rt-clamp-']`).forEach(el => { el.style.removeProperty(CLAMP); el.style.removeProperty(CLAMP_H); rtDropEmpty(el, 'style'); });
    doc.querySelectorAll(`${rtSurface} .aui-md[style*='${CODE_W}']`).forEach(el => { el.style.removeProperty(CODE_W); rtDropEmpty(el, 'style'); });
    doc.removeEventListener('error', onError, true);
    doc.removeEventListener('click', onClick, true);
    doc.querySelectorAll(`${rtSurface} [${TOOLS}]`).forEach(el => el.remove());
    doc.querySelectorAll(`${rtSurface} [data-cs-edit-images]`).forEach(el => el.remove());
    scans.stop();
    for (const name of MARKERS) doc.querySelectorAll(`${rtSurface} [${name}]`).forEach(el => el.removeAttribute(name));
  };
};

const duzen = Object.freeze({ groups: Object.freeze(groups), defaults, normalize, css, attach, portalSurface: PORTAL_SURFACE });

return duzen;
})();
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
const graphiteRenkleri = (() => {
// The fixed colors an earlier private plugin's theme painted over its gray palette.
// Only the untouched Graphite palette uses them; every other theme keeps its own colors.
const BOLD = 'strong, b, span[data-streamdown="strong"]';
const blue = { dark: '#339CFF', light: '#0285FF' }, bubble = { dark: '#202020', light: '#F3F3F3' }, hairline = { dark: '#2A2A2A', light: '#E7E7E7' };
// Dark code card fill; the model judges code comment contrast on this same color.
const codeCard = '#242424';

// Inside the chat column; the settings preview shows these too. One rule per line.
// line: a chosen Table lines color; without one the lines stay 30% of each cell's own color.
// stripe: a chosen Table rows color; without one the fixed 5% white stripe.
function chat(root, side, heading, line, stripe) {
  const ln = line ?? 'color-mix(in srgb, currentColor 30%, transparent)';
  const MD = `${root} [data-chat-surface] .aui-md`, CARD = `${root} [data-chat-surface] [data-slot='code-card']`;
  const out = [
    // [5] bubble fill, [8] selection: 22% of the palette's blue instead of a solid accent.
    `${root} [data-slot='aui_user-message-root'] [data-slot='aui_user-bubble-actions'] { --dt-user-bubble: color-mix(in srgb, ${bubble[side]} var(--user-bubble-keep, 100%), transparent); }`,
    `${root} [data-chat-surface] ::selection { background: color-mix(in srgb, ${blue[side]} 22%, transparent); }`,
    // A paragraph that opens with a bold label ("Note: ...") shows the label in the heading color.
    `${MD} p > :is(${BOLD}).rt-bold-label { color: ${heading} !important; }`,
  ];
  // The chat colors are dark tones: on the light palette they would fall below 4.5:1, so light keeps the theme's own.
  if (side === 'dark') out.push(
    `${MD} { color: #E6EAF0; }`,
    `${MD} th { color: #88D8FF !important; }`,
    // The navy band behind quotes is Graphite's own look, kept on purpose (a user decision); no other theme has it.
    `${MD} blockquote { background: #1B2A3A !important; color: #E6EAF0 !important; }`,
    `${MD} blockquote::before { background: #58A6FF !important; }`,
    `${MD} :is(table, th, td) { border-color: ${ln} !important; }`,
    ...(line ? [`${MD} .aui-md-table { border-color: ${line} !important; --rt-line: ${line}; }`] : []),
    // The header line of every other theme (color-extras.mjs), in the header's own color.
    `${MD} .aui-md-table thead th { border-bottom: 2px solid color-mix(in srgb, currentColor 60%, transparent) !important; }`,
    // Hermes draws no line between rows; the general table rule that adds one is not used on this side. Lines from the text color, as in every other theme (was #30363D, 1.5:1).
    `${MD} tbody tr { border-top: var(--rt-row-line, 1px) solid ${ln} !important; }`,
    // Table rows: a chosen color replaces the fixed stripe (5% white, as 5% of the text elsewhere); --rt-stripe also fills the column Wide tables scroll pins.
    `${MD} tbody tr:nth-child(even) { --rt-stripe: ${stripe ?? 'rgba(255, 255, 255, 0.05)'}; background: var(--rt-stripe) !important; }`,
    `${MD} :not(pre) > code { background: ${codeCard} !important; }`,
    // The frame is drawn inside the card (offset -1px): Hermes' reply container cuts what lies outside it.
    `${CARD} { background-color: ${codeCard} !important; outline: 1px solid #3A3A3A !important; outline-offset: -1px !important; --expandable-fade-from: ${codeCard} !important; }`,
    `${CARD} :is(pre, code) { color: #E6EAF0 !important; }`,
    `${MD} ins { color: #3FB950 !important; }`,
    `${MD} del { color: #F85149 !important; }`,
    // [34] the user's own bubble, measured on the old Mac.
    `${root} [data-slot='aui_user-message-root'] .composer-human-message { background-color: #2A2A2A !important; }`,
  );
  return out.join('\n');
}

// Around the chat: composer hairline [9], working dot [24] and, dark only, the measured Mac backgrounds [34] and the divider [30].
// sidebar: a chosen Sidebar color takes the sidebar's share of the fixed #181818; without one the rules are the same as before.
function app(root, side, sidebar) {
  const sb = sidebar ?? '#181818';
  const out = [
    `${root} { --cs-composer-border: ${hairline[side]}; }`,
  ];
  if (side === 'dark') out.push(
    `${root}, ${root} body { ${['--ui-bg-sidebar', '--ui-sidebar-surface-background', '--dt-sidebar-bg', '--theme-sidebar-seed', '--theme-neutral-sidebar', '--ui-chat-surface-background', '--ui-editor-surface-background', '--ui-terminal-surface-background'].map(v => `${v}: ${v.includes('sidebar') ? sb : '#181818'} !important;`).join(' ')} }`,
    `${root} body, ${root} [data-chat-surface], ${root} [data-slot='aui_thread-viewport'] { background-color: #181818 !important; }`,
    sidebar ? `${root} [class*='ui-sidebar-surface-background'] { background-color: ${sb} !important; }\n${root} [class*='ui-editor-surface-background'] { background-color: #181818 !important; }`
      : `${root} :is([class*='ui-sidebar-surface-background'], [class*='ui-editor-surface-background']) { background-color: #181818 !important; }`,
    `${root} [data-tree-group]:has([data-terminal-slot]) [data-panel-header], ${root} [data-tree-group]:has([data-terminal-slot]) [data-zone-tabstrip] { background-color: #151515 !important; --pane-tab-active-bg: #151515 !important; }`,
    `${root} [data-slot='composer-root'] { --composer-fill: #1a1a1c !important; }`,
    // Sidebar and chat share one background here, so the divider belongs to the theme and stays when "Sidebar and edges" is off.
    `${root} [data-chat-surface] { border-inline-start: 1px solid rgba(255, 255, 255, 0.18) !important; }`,
    // Divider at 0.18 (was 0.10), the only separation while sidebar and chat share #181818.
  );
  return out.join('\n');
}

const graphiteRenkleri = Object.freeze({ chat, app, codeCard });

return graphiteRenkleri;
})();
// The live meter is authoritative. Use retained local summaries only when Hermes
// omits the count. No transcript scan, polling, or observers on streamed text.
function attachCompressionMeter(host,ctx){
  const state=host?.state,doc=globalThis.document;
  if(!doc?.head||!state?.focusedStoredSessionId?.get||!state.focusedUsage?.get||!ctx?.rest)return ()=>{};
  const stops=[];
  let key,timer,serial=0,closed=false,lastUsed,localCount,button,hint;
  const style=doc.createElement('style');
  style.id='okuma-temasi-compressions';
  const root=':root[data-shell="portal"]';
  const chip='[data-status-item="context-usage"] > button';
  const detail=chip+' > span + span';
  const tr=panelLocale()==='tr';
  // A no-op animation notifies us when Hermes mounts a new chip. Observe only
  // that button, including breakdown updates independent of focusedUsage.
  style.textContent=`
    @keyframes rmMeterMount {from {} to {}}
    ${root} ${chip} {animation:rmMeterMount 1ms}
    ${root} ${chip}[data-rm-meter] {gap:8px}
    ${root} ${detail}[data-rm-percent] {
      display:inline-flex;align-items:center;gap:0;font-size:0!important;color:inherit;
    }
    ${root} ${detail}[data-rm-percent] > span {
      position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden;
    }
    ${root} ${detail}[data-rm-percent]::before {
      content:"";width:clamp(28px,6vw,64px);height:4px;border-radius:4px;
      background:linear-gradient(to right,var(--rm-fill) var(--rm-used),transparent var(--rm-used)),color-mix(in srgb,currentColor 21%,transparent);
    }
    ${root} ${detail}[data-rm-percent]::after {
      content:attr(data-rm-percent) / "";margin-inline-start:8px;font-size:11px;
    }
    ${root} ${chip}[data-rm-count]::after {
      content:"×" attr(data-rm-count);padding-inline-start:16px;flex:none;font-size:11px;font-variant-numeric:tabular-nums;
      background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23909090' stroke-width='1.3' stroke-linejoin='round'%3E%3Cpath d='M1 5 8 1.5 15 5 8 8.5ZM1 8l7 3.5L15 8M1 11l7 3.5 7-3.5'/%3E%3C/svg%3E") left center/12px 12px no-repeat;
    }
    ${root} ${chip}[data-rm-count]:has(> span + span > span)::after {
      content:"×" attr(data-rm-count) / "";
    }`;
  doc.head.appendChild(style);
  const panel=doc.createElement('style');
  doc.head.appendChild(panel);
  function reset(b){
    if(!b)return;
    if(hint&&b.title===hint)b.removeAttribute('title');
    hint=null;
    b.removeAttribute('data-rm-meter');
    b.removeAttribute('data-rm-count');
    for(const el of b.querySelectorAll('[data-rm-percent]')){
      el.removeAttribute('data-rm-percent');
      el.style.removeProperty('--rm-used');
      el.style.removeProperty('--rm-fill');
    }
  }
  function render(){
    if(!button)return;
    const el=button.querySelector(':scope > span + span');
    const group=el?.firstElementChild;
    const match=/^\[[█░]+\] (~?)(\d{1,3})%$/.exec((group||el)?.firstChild?.nodeValue||'');
    if(!match||+match[2]>100){reset(button);return;}
    const pct=+match[2];
    button.dataset.rmMeter='';
    el.dataset.rmPercent=match[1]+pct+'%';
    el.style.setProperty('--rm-used',pct+'%');
    el.style.setProperty('--rm-fill',pct>=90?'#ee8282':pct>=70?'#edb867':'#9fbeeb');
    const count=group?Number(group.lastElementChild?.textContent):localCount;
    if(hint&&button.title===hint)button.removeAttribute('title');
    hint=null;
    if(Number.isSafeInteger(count)&&count>0){
      button.dataset.rmCount=String(count);
      if(!button.title){
        hint=tr?count+' sıkıştırma':count+(count===1?' compression':' compressions');
        button.title=hint;
      }
    }else button.removeAttribute('data-rm-count');
  }
  const observer=new MutationObserver(render);
  function bind(b){
    if(b===button)return;
    observer.disconnect();reset(button);button=b;
    if(button){observer.observe(button,{childList:true,characterData:true,subtree:true});render();}
  }
  function mounted(e){if(e.animationName==='rmMeterMount'&&e.target.matches(chip))bind(e.target);}
  doc.addEventListener('animationstart',mounted);
  bind(doc.querySelector(chip));
  function paint(count){
    localCount=Number.isSafeInteger(count)&&count>0?count:null;
    panel.textContent=localCount?`${root} [data-slot="context-usage-panel"] > p:has(> span:only-child)::after {
      content:"${tr?'Sıkıştırma':'Compressions'}: ${count}";color:var(--muted-foreground,inherit);font-variant-numeric:tabular-nums;
    }`:'';
    render();
  }
  function clear(){paint(null);}
  function target(){
    const id=state.focusedStoredSessionId.get(),owner=state.focusedSessionOwner?.get?.();
    const connection=state.connectionId?.get?.()||'local',profile=state.profile?.get?.()||'default';
    if(!id||!owner||owner.profile!==profile||owner.connectionId!==connection||
       connection!=='local'||state.focusedUsage.get()?.compressions!=null)return null;
    return {id,key:JSON.stringify([profile,id,state.focusedSessionId?.get?.()])};
  }
  function sync(force=false){
    if(closed)return;
    const next=target(),used=state.focusedUsage.get()?.context_used;
    const changed=next?.key!==key,shrank=used!=null&&lastUsed!=null&&used<lastUsed;
    lastUsed=used;
    if(!changed&&!force&&!shrank)return;
    if(changed){clear();key=next?.key;}
    clearTimeout(timer);
    const ticket=++serial;
    if(!next)return;
    timer=setTimeout(async()=>{
      try{
        if(closed||ticket!==serial||target()?.key!==next.key)return;
        const data=await ctx.rest('/compression-count',{method:'POST',body:{session_id:next.id},timeoutMs:3000});
        if(!closed&&ticket===serial&&target()?.key===next.key)paint(data?.count);
      }catch{} // Older or unavailable profile backend: keep Hermes' own display.
    },180);
  }
  const refresh=e=>{if(e.target?.closest?.('[data-status-item="context-usage"]'))sync(true);};
  for(const name of ['focusedStoredSessionId','focusedSessionId','focusedSessionOwner','profile','connectionId','focusedUsage']){
    const atom=state[name];
    if(atom?.listen)stops.push(atom.listen(()=>sync()));
  }
  doc.addEventListener('click',refresh,true);
  sync();
  return ()=>{closed=true;clearTimeout(timer);bind(null);style.remove();panel.remove();doc.removeEventListener('animationstart',mounted);doc.removeEventListener('click',refresh,true);for(const stop of stops)stop?.();};
}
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
// Paint projection only. The storage/import boundary must reject an invalid record, not save this projection.
const unifiedGeometry = (() => {
  // min, max, slider step, control value before the first edit (not written to a draft).
  const ranges = {radius:[0,28,1,8], borderWidth:[0,5,1,1], borderOpacity:[0,100,1,23],
    shadowBlur:[0,30,1,0], shadowOpacity:[0,100,5,20], shadowDistance:[0,20,1,4],
    inner:[4,30,1,12], outer:[8,40,1,20], scrollWidth:[2,16,1,4], scrollOpacity:[10,100,5,45], scrollRadius:[0,12,1,8]};
  const colors = {borderColor:'#818a84', scrollThumb:'#a4a6b8', scrollTrack:'#282a36'};
  const visibility = ['always','hover','scroll'];
  const scrollKeys = ['scrollWidth','scrollThumb','scrollTrack','scrollOpacity','scrollRadius','scrollVisibility','trackVisible'];
  function normalize(raw) {
    const v = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return v;
    for (const [key,[min,max,step]] of Object.entries(ranges)) {
      const n=raw[key];
      if (Object.hasOwn(raw,key) && Number.isInteger(n) && n>=min && n<=max && (n-min)%step===0) v[key]=n;
    }
    for (const key of Object.keys(colors)) if (Object.hasOwn(raw,key) && typeof raw[key]==='string' && /^#[\da-f]{6}$/i.test(raw[key])) v[key]=raw[key];
    if (Object.hasOwn(raw,'scrollVisibility') && visibility.includes(raw.scrollVisibility)) v.scrollVisibility=raw.scrollVisibility;
    if (Object.hasOwn(raw,'trackVisible') && typeof raw.trackVisible==='boolean') v.trackVisible=raw.trackVisible;
    return v;
  }
  const owner='data-rt-geometry-root', scrolling='data-rt-geometry-scrolling';
  const attached=new WeakMap(); let nextId=0;
  const excluded = '[hidden],[inert],[aria-hidden="true"]';
  const chat = '[data-chat-surface]', preview = '[data-okuma-preview]';
  // Hermes' chat scroller, named once (the customized scrollbar's target, its scroll watch and the scrollbar rebuild).
  const viewport = '[data-slot="aui_thread-viewport"]';
  function css(target, raw, spacing) {
    if (target!=='preview' && target!=='chat') return '';
    const v=normalize(raw), sample=target==='preview', root=sample?preview:chat;
    const scope=`:scope${root}:not(:where(${excluded})):not(:where(${excluded}${sample?'':',.rt-panel,'+preview}) *)`;
    const card=sample?`${scope} > .rt-chat > :is(.question,pre,.tablewrap), ${scope} > .composer`:
      `${scope} :is([data-slot="code-card"], [data-slot="composer-surface"], [data-slot="aui_user-bubble-actions"] .composer-human-message, .aui-md .aui-md-table)`;
    const get=k=>v[k] ?? ranges[k][3];
    const tint=(key,alpha)=>{
      const rgb=(v[key] ?? colors[key]).slice(1).match(/../g).map(n=>parseInt(n,16));
      return `rgba(${rgb.join(',')},${get(alpha)/100})`;
    };
    const lines=[], props=[];
    if (v.radius!==undefined) props.push(`border-radius: ${v.radius}px`);
    const border=v.borderWidth!==undefined || v.borderColor!==undefined || v.borderOpacity!==undefined;
    if (border) props.push(`border: ${get('borderWidth')}px solid ${tint('borderColor','borderOpacity')}`);
    if (v.shadowBlur!==undefined || v.shadowDistance!==undefined || v.shadowOpacity!==undefined)
      props.push(`box-shadow: 0 ${get('shadowDistance')}px ${get('shadowBlur')}px rgba(0,0,0,${get('shadowOpacity')/100})`);
    if (v.inner!==undefined) props.push(`padding: ${v.inner}px`);
    if (v.outer!==undefined) props.push(`margin-block-end: ${v.outer+(spacing==='wide'?8:0)}px`);
    if (props.length) lines.push(`${card} { ${props.join('; ')} }`);
    // Only this legacy composer border is itself !important. Don't promote any other property or surface.
    if (!sample && border) lines.push(`${scope} [data-slot="composer-surface"] {border: ${get('borderWidth')}px solid ${tint('borderColor','borderOpacity')} !important}`);
    if (scrollKeys.some(k=>Object.hasOwn(v,k))) {
      const bar=scope+(sample?' > .rt-chat':' '+viewport), mode=v.scrollVisibility ?? 'hover';
      const thumb=tint('scrollThumb','scrollOpacity'), track=v.trackVisible?(v.scrollTrack ?? colors.scrollTrack):'transparent';
      const shown=bar+(mode==='hover'?':is(:hover,:focus-within)':mode==='scroll'?`[${scrolling}]`:'');
      // Blink does not re-resolve a scrollbar part when :hover/:focus-within of its scroll container changes, so the state
      // switches plain custom properties on the container and the parts only read them.
      lines.push(`@supports selector(::-webkit-scrollbar) {
${bar} {scrollbar-width:auto;scrollbar-color:auto;--rm-scroll-thumb:transparent;--rm-scroll-track:transparent}
${shown} {--rm-scroll-thumb:${thumb};--rm-scroll-track:${track}}
${bar}::-webkit-scrollbar {display:block;width:${get('scrollWidth')}px;height:${get('scrollWidth')}px}
${bar}::-webkit-scrollbar-thumb {border-radius:${get('scrollRadius')}px;background:var(--rm-scroll-thumb)}
${bar}::-webkit-scrollbar-track {background:var(--rm-scroll-track)}
}
@supports not selector(::-webkit-scrollbar) {
${bar} {scrollbar-width:${get('scrollWidth')<=6?'thin':'auto'};scrollbar-color:transparent transparent}
${shown} {scrollbar-color:${thumb} ${track}}
}`);
    }
    // Standalone css() is an implicit @scope stylesheet: render it directly under its target only.
    return lines.length?`@scope to (${excluded}, ${chat}, ${preview}, .rt-panel) {\n${lines.join('\n')}\n}`:'';
  }
  const noop=()=>{};
  function apply(root, raw, spacing) {
    attached.get(root)?.();
    if (!root?.ownerDocument?.head) return noop;
    // An open SDK list marks everything outside it aria-hidden. Only the panel's own sample keeps its owner under such an
    // ancestor: the stylesheet above still withholds paint until the mark lifts, and nothing re-applies afterwards.
    const own=root.matches(preview) && !root.closest(chat) && root.closest('.rt-panel');
    if (own ? root.matches(excluded) || root.closest('[hidden],[inert]') : root.closest(excluded)) return noop;
    const target=root.matches(preview)?'preview':root.matches(chat) && !root.closest(`.rt-panel,${preview}`)?'chat':null;
    const text=css(target,raw,spacing);
    if (!text || root.hasAttribute(owner)) return noop;
    const id=String(++nextId), doc=root.ownerDocument, win=doc.defaultView;
    const sheet=doc.createElement('style');
    sheet.textContent=text.replace('@scope to',`@scope ([${owner}="${id}"]) to`);
    root.setAttribute(owner,id);doc.head.appendChild(sheet);
    const bars=()=>target==='preview'?[...root.children].filter(e=>e.matches('.rt-chat')):[...root.querySelectorAll(viewport)];
    const rebuild=()=>{for(const el of bars()){const top=el.scrollTop,left=el.scrollLeft,v=el.style.getPropertyValue('overflow'),p=el.style.getPropertyPriority('overflow');
      el.style.setProperty('overflow','hidden','important');void el.offsetWidth;if(v)el.style.setProperty('overflow',v,p);else el.style.removeProperty('overflow');el.scrollTop=top;el.scrollLeft=left;}};
    if(scrollKeys.some(k=>Object.hasOwn(normalize(raw),k)))rebuild();
    const timers=new Map(), onScroll=e=>{
      const el=e.target;
      if (!el.matches?.(target==='preview'?'.rt-chat':viewport) || el.closest(`${preview},${chat}`)!==root || el.closest(excluded)) return;
      if (target==='preview' && el.parentElement!==root) return;
      if (el.hasAttribute(scrolling) && !timers.has(el)) return;
      if (el.getAttribute(scrolling)!==id) el.setAttribute(scrolling,id);win.clearTimeout(timers.get(el));
      timers.set(el,win.setTimeout(()=>{if(el.getAttribute(scrolling)===id) el.removeAttribute(scrolling);timers.delete(el);},700));
    };
    const listen=raw?.scrollVisibility==='scroll';
    if (listen) root.addEventListener('scroll',onScroll,true);
    const dispose=()=>{
      if (attached.get(root)!==dispose) return;
      attached.delete(root);sheet.remove();if(root.getAttribute(owner)===id) root.removeAttribute(owner);if(scrollKeys.some(k=>Object.hasOwn(normalize(raw),k)))rebuild();
      if(listen) root.removeEventListener('scroll',onScroll,true);
      for(const [el,timer] of timers){win.clearTimeout(timer);if(el.getAttribute(scrolling)===id) el.removeAttribute(scrolling);}timers.clear();
    };
    attached.set(root,dispose);return dispose;
  }
  return {ranges, colors, visibility, scrollKeys, normalize, css, apply};
})();
// @part at module scope, after addons/unified-geometry.js. colors() and contrast() from model.js are called only at paint time.
// The Sidebar category for the Redesigned shell (V7 look). It changes Hermes' own sidebar tokens
// (app/redesign/tokens/sidebar.css in Hermes 1.0.0), sets a few of them again on sidebar containers, and colors two live status glyphs.
// Those token and class names are not SDK surface: if Hermes renames one, that part falls back to Hermes' own value.
// Nothing here queries, observes or rewrites the sidebar; it is CSS in the theme's own customCSS.
const sidebarV6 = (() => {
  const densities = ['default', 'compact'];
  // rem, per density: chat rows, project rows, pinned rows, an agent's branch rows, flat rows, an open machine's heading.
  // Compact is the approved V7 rhythm (30px projects, 28px chats) and keeps the 28px chats a 1.2.x Compact record already had.
  const rows = {default:{chat:1.875, project:2, pin:2, branch:1.875, row:2, head:2.25}, compact:{chat:1.75, project:1.875, pin:1.875, branch:1.75, row:1.75, head:2}};
  const RADIUS = 6, MAX_RADIUS = 12;
  // Compact device row: 28px, the height of Hermes' own status button in that row (measured live), so nothing in it is clipped.
  const DEVICE = 1.75;
  // Two space savers, kept apart from every look: a look record with a key an older Readmorph does not know is refused by it,
  // so these live in a storage key of their own ('sidebar-extras') that older builds never read. Both are on unless stored false;
  // the stored value holds only what is off, and nothing is stored while both are on.
  const clip = 'position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap';
  const extras = {
    key: 'sidebar-extras',
    normalize: raw => { const v = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}; return {hideFilterBar: v.hideFilterBar !== false, compactDevice: v.compactDevice !== false}; },
    stored: v => { const out = {}; if (!v.hideFilterBar) out.hideFilterBar = false; if (!v.compactDevice) out.compactDevice = false; return Object.keys(out).length ? out : undefined; },
    // Filter summary ("Ordering: Created · Reset to defaults"): Hermes shows it only while the list is filtered or reordered. It is a
    // summary, not the control: filters, ordering and Reset are in Hermes' Filters menu, whose icon stays lit. Out of view it is still
    // read (role=status) and its Reset button still takes keyboard focus, which brings the line back (measured live: 36px freed).
    // Device row: Hermes' own height token, set on the sidebar box so it wins over the theme's value on the root.
    css: (root, v) => [
      ...(v.compactDevice ? [`${root} .portal-sidebar {--portal-sidebar-machine-head: ${DEVICE}rem}`] : []),
      ...(v.hideFilterBar ? [`${root} .portal-sidebar .portal-sidebar-filter-bar:not(:focus-within) {${clip}}`] : [])
    ].join('\n')
  };
  // Unread (a finished turn the user has not opened): the first green that keeps 3:1 (WCAG non-text contrast) against the sidebar
  // ground and against a row's hover and selected fills on it, else the text color, which is the color of Hermes' own unread dot.
  // A dark ground tries the lighter greens first, a light ground the deeper ones. The value keeps its 1.3.x name, --rm-sb-ready.
  // The two deepest light greens are for tinted light sidebars (Midnight, Ember), where the first one falls short on the open-row fill.
  const greens = {light:['#1F883D', '#2DA44E', '#3FB950', '#1A7F37', '#116329'], dark:['#3FB950', '#56D364', '#2DA44E']};
  // The fills a row can sit on: the bare sidebar, hover (5% text) and the open row (11% text), as vars() sets them below.
  const rowGrounds = (ground, text) => [ground, ...[.05, .11].map(a => blend(text, ground, a).map(Math.round))];
  function normalize(raw) {
    const v = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    return {on:v.sbOn === true, density:densities.includes(v.sbDensity) ? v.sbDensity : 'default',
      fontSize:Number.isInteger(v.sbFontSize) && v.sbFontSize >= 11 && v.sbFontSize <= 16 ? v.sbFontSize : 13,
      radius:Number.isInteger(v.sbRadius) && v.sbRadius >= 0 && v.sbRadius <= MAX_RADIUS ? v.sbRadius : RADIUS, status:v.sbStatus !== false,
      // 1.3.1, all off unless stored true: hide project counts, hide the Working text, section labels with nesting guides.
      hideCounts:v.sbHideCounts === true, hideWorking:v.sbHideWorking === true, sections:v.sbSections === true, navIcons:v.sbNavIcons === true};
  }
  // Section labels in Hermes' own words for its interface languages (Hermes 1.0.0 `projects.sectionLabel`, `sessions`).
  const labels = {en:['Projects', 'Chats'], de:['Projekte', 'Chats'], es:['Proyectos', 'Chats'], fr:['Projets', 'Chats'], ja:['プロジェクト', 'チャット'],
    ru:['Проекты', 'Чаты'], zh:['项目', '对话'], 'zh-Hant':['專案', '對話'], ar:['المشاريع', 'المحادثات']};
  function inks(p) {
    const c = colors(p), ground = c.sidebarBackground;
    const grounds = rowGrounds(ground, c.foreground);
    const ready = greens[isDark(ground) ? 'dark' : 'light'].find(g => grounds.every(f => contrast(g, f) >= 3)) ?? c.foreground;
    // V6 (NAV-04): the device row dot uses the unread green, but only where it reads as 12px text (4.5:1) on
    // the bare sidebar and hover fill. Connected text uses the metadata tone. Pending and offline stay Hermes'.
    const online = ready !== c.foreground && grounds.slice(0, 2).every(f => contrast(ready, f) >= 4.5) ? ready : null;
    const busy = c.primary !== c.destructive && grounds.every(f => contrast(c.primary, f) >= 3) ? c.primary : c.foreground;
    return {text:c.foreground, busy, ready, online};
  }
  // One palette side -> custom properties. The preview and the theme both use this, so they get the same values.
  function vars(raw, p) {
    const v = normalize(raw);
    if (!v.on || !p) return null;
    const r = rows[v.density], {text, busy, ready, online} = inks(p), mix = n => `color-mix(in srgb, ${text} ${n}%, transparent)`;
    return {
      '--portal-sidebar-chat-row':r.chat+'rem', '--portal-sidebar-pin-row':r.pin+'rem', '--portal-sidebar-branch-row':r.branch+'rem',
      '--portal-sidebar-row':r.row+'rem', '--portal-sidebar-machine-head':r.head+'rem', '--rm-sb-project-row':r.project+'rem',
      '--portal-sidebar-row-radius':v.radius+'px', '--portal-sidebar-chat-radius':v.radius+'px', '--portal-sidebar-chat-fill-gap':'2px',
      // Compact sans-serif heading on a shorter head: 15px (V6 NAV-12; it was 17px, the largest frame text in the window).
      '--rm-sb-heading':(v.fontSize+2)/16+'rem', '--portal-sidebar-wordmark-size':(v.fontSize+2)/16+'rem', '--portal-sidebar-wordmark-line':'1.5rem', '--portal-sidebar-wordmark-tracking':'-0.01em',
      // V6 NAV-07, one left line: every fill starts 16px into the sidebar and every first glyph or word 24px in. Fills: New chat
      // (the 16px gutter: 24px text inset less the 8px bleed), the agent card and its rows (no extra agent inset). First items:
      // "Chats" (head start), the section caption and the device dot (gutter + bleed), New chat's icon (its 8px pad), the avatar
      // (the card's 8px start pad). The head's buttons end on the fills' right edge (16px).
      '--portal-sidebar-head-top':'1rem', '--portal-sidebar-head-bottom':'0.75rem', '--portal-sidebar-head-start':'1.5rem', '--portal-sidebar-head-end':'1rem',
      '--portal-sidebar-inset':'1.5rem', '--portal-sidebar-bleed':'0.5rem', '--portal-sidebar-actions-gap':'0.5rem', '--portal-sidebar-agent-inset':'0rem',
      '--portal-sidebar-action-pad':'0.5rem', '--portal-sidebar-agent-pad-start':'0.5rem',
      // V6 NAV-08, one label column: 6px after a 16px icon (New chat; Readmorph's navigation rows and foot do the same) is where
      // Hermes puts a project's name, 8px after its 14px folder. V6 NAV-09, one caret column: the agent card's caret and the
      // project chevrons both centre 15px in from the row end (the card keeps 3px past its caret, the room its clipped box needs
      // for the 3px focus ring). The device caret is set by no token and stays 12px in.
      '--portal-sidebar-action-gap':'0.375rem', '--portal-sidebar-agent-pad-end':'0.6875rem',
      // Tighter sections, a shorter device status slot.
      '--portal-sidebar-section-gap':'0.25rem', '--portal-sidebar-label-top':'0.375rem', '--portal-sidebar-label-bottom':'0.25rem',
      '--portal-device-status-slot':'5rem', '--rm-sb-new-chat-h':'1.75rem',
      // Transparent tools and ordering bar; New chat keeps one neutral fill (set again on its own box below). V6 NAV-13: the shortcut
      // keycaps lose their fill and read as plain quiet text; the rim (the picker's divider, the search field's outline) stays.
      '--portal-sidebar-action':'transparent', '--rm-sb-new-chat':mix(6), '--portal-sidebar-action-key':'transparent', '--portal-sidebar-action-rim':mix(10),
      // Less indentation, readable titles, a quiet open-chat fill.
      '--portal-sidebar-chat-start':'0.5rem', '--portal-sidebar-chat-end':'0.5625rem', '--portal-sidebar-branch-indent':'1rem', '--rm-sb-indent':'0px',
      '--portal-sidebar-chat-ink':mix(80),
      '--portal-sidebar-hover':mix(5), '--portal-sidebar-press':mix(7), '--portal-sidebar-row-selected':mix(11), '--portal-sidebar-row-selected-ink':text,
      // Flat agent card: no fill, rule, shadow or texture.
      // A neutral count pill instead of the brand-tinted one (its number keeps Hermes' brand ink).
      '--portal-sidebar-card':mix(4), '--portal-sidebar-machine-fill':'transparent', '--portal-sidebar-count-fill':mix(8),
      '--portal-sidebar-agent-fill':'transparent', '--portal-sidebar-agent-fill-open':'transparent', '--portal-sidebar-agent-hover':mix(5),
      '--portal-sidebar-agent-avatar':'1.75rem', '--portal-sidebar-agent-pad-block':'0.5rem',
      '--portal-sidebar-agent-rule':'transparent', '--portal-sidebar-agent-rule-open':'transparent',
      '--portal-sidebar-agent-shadow':'0 0 transparent', '--portal-sidebar-agent-texture-opacity':'0',
      // Type: the system sans (Inter where the system has it), 13px names (chats 400, projects 500), 12px labels and ages.
      '--rm-sb-font':'var(--rm-ui-font, Inter, -apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif)',
      '--rm-sb-text':v.fontSize/16+'rem', '--rm-sb-small':(v.fontSize-1)/16+'rem',
      ...(v.status ? {'--rm-sb-ready':ready, '--rm-sb-working':busy, ...(online ? {'--portal-sidebar-green':online} : {})} : {}),
      // Sections: one separator above loose chats.
      ...(v.sections ? {'--rm-sb-guide':mix(14)} : {})
    };
  }
  // Hermes puts actions over the trailing metadata on hover,
  // so make room for those buttons before revealing the chevron and timestamp.
  const details = bar => [
    `${bar} .portal-project-chats::before {content: none}`,
    `@media (hover: hover) and (pointer: fine) {${bar} {`
      + ' & .portal-project-item .portal-project-chevron, & .portal-session-item .portal-session-meta > time {opacity: 0}'
      + ' & .portal-project-item:is(:hover, :focus-within) > .portal-project-row:not(.is-renaming) {padding-inline-end: 4.5rem}'
      + ' & .portal-project-item:is(:hover, :focus-within) .portal-project-chevron {opacity: 1}'
      + ' & .portal-session-item:is(:hover, :focus-within) > .portal-session-row .portal-session-meta > time {opacity: 1}'
      + ' & .portal-session-item:is(:hover, :focus-within) > .portal-session-row:has(.portal-session-meta > time) {padding-inline-end: 2.5rem}}}',
  ].join('\n');
  const decl = o => Object.entries(o).map(([k, x]) => `${k}: ${x}`).join('; ');
  // Called inside the theme's @scope (:root[data-hermes-theme=…]). Empty while the category is off: Hermes' sidebar is untouched.
  function css(raw, light, dark) {
    const root = ':scope:root[data-shell="portal"]';
    const day = vars(raw, light), night = vars(raw, dark);
    if (!day && !night) return '';
    // Emit shared dimensions once, retaining the specificity of both palette selectors.
    const common = {};
    if (day && night) for (const k of Object.keys(day)) {
      if (day[k] !== night[k]) continue;
      common[k] = day[k]; delete day[k]; delete night[k];
    }
    const blocks = [[':is(.dark,:not(.dark))', common], [':not(.dark)', day], ['.dark', night]]
      .filter(([,tokens]) => tokens && Object.keys(tokens).length)
      .map(([mode,tokens]) => `${root}${mode} {${decl(tokens)}}`);
    const bar = root+' .portal-sidebar', v = normalize(raw);
    // Visually hidden, still read: a project button without a live summary takes its name from its text, count included.
    const hidden = 'position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap';
    const projects = `${bar} .portal-agent-projects:has(.portal-project-group)`;
    // Label boxes: generated text only, with an empty alternative so it is not read as content and never claims heading semantics.
    const label = 'display: block; padding: var(--portal-sidebar-label-top, 0.375rem) var(--portal-sidebar-bleed, 0.5rem) var(--portal-sidebar-label-bottom, 0.25rem); '
      +'color: var(--portal-sidebar-meta); font-family: var(--rm-sb-font); font-size: var(--rm-sb-small); font-weight: 500; '
      +'line-height: 1rem; pointer-events: none';
    // Expanded native rail only. Keep the folded icon targets and Unified drawer as Hermes renders them.
    const rail = root+':not([data-rm-nav]) .portal-rail[data-expanded="true"]';
    return [...blocks,
      `${rail} {`
        + ' & .portal-nav-header {gap: 0.375rem; padding-inline-start: 0.25rem}'
        + ' & .portal-nav-brand {font: 600 1rem/1.4 var(--rm-sb-font); letter-spacing: -0.035em}'
        + ' & .portal-nav-row {--nav-glyph-size: 0.875rem; font-family: var(--rm-sb-font); font-size: var(--rm-sb-text); gap: 0.5rem}'
        + ' & .portal-nav-row-icon::before {inline-size: 0.875rem; block-size: 0.875rem}'
        + ' @media (hover: hover) and (pointer: fine) {& .portal-rail-group {gap: 1px} & .portal-nav-row {block-size: 1.875rem}}}',
      // Free the age and its leading margin without hiding pinned profiles, badges or live status.
      `@media (hover: hover) and (pointer: fine) {${bar} .portal-session-item:not(:hover, :focus-within) .portal-session-meta {`
        + ' &:has(> time:only-child), & > time, & > .portal-session-meta-sep:has(+ time) {position: absolute; clip-path: inset(50%); pointer-events: none}}}',
      // Tokens set again on sidebar boxes only: the heading's display face becomes the body sans, New chat keeps its fill,
      // project rows get their own height, chat marks share the folder column.
      // Type tokens set on the sidebar box only (Hermes 1.0.0 type and sidebar tokens; the rest of Hermes keeps Mona Sans and 14px).
      `${bar} {font-family: var(--rm-sb-font); --portal-font-body: var(--rm-sb-font); --portal-font-display: var(--portal-font-body); --portal-weight-display: 600; `
        +`--portal-type-ui-size: var(--rm-sb-text); --portal-sidebar-row-weight: 400; --portal-sidebar-label-size: var(--rm-sb-small); --portal-sidebar-caption: var(--rm-sb-small); `
        // The open chat and other semibold sidebar text at 500 (its fill marks it); the ordering bar's gaps (its only users here) at 8px so "Ordering: …" fits.
        +`--portal-weight-semibold: 500; --portal-space-compact: 0.5rem}`,
      `${bar} .portal-new-session {--portal-sidebar-action: var(--rm-sb-new-chat)}`,
      // A 32px New chat for a fine pointer only: touch keeps Hermes' own touch-target height.
      // V6.1: Hermes' Button draws New chat at its own 32px (h-8) inside the row, so the button itself takes the row height too.
      `@media (hover: hover) and (pointer: fine) {${bar} .portal-new-session {--portal-row-panel: var(--rm-sb-new-chat-h)} ${bar} .portal-new-session > button {block-size: var(--rm-sb-new-chat-h)}}`,
      // V6 NAV-12: the head's icon buttons (Mark all read, Filters, Search) at 28px for a fine pointer; touch keeps Hermes' target.
      `@media (hover: hover) and (pointer: fine) {${bar} {--portal-sidebar-search-button: 1.75rem}}`,
      // V6 NAV-05: the Agents count and a running chat's status ("3 subagents", "Working") in the meta grey, like every other
      // count; the spinner, unread, needs-input and error inks are not these elements and keep their colors.
      `${bar} :is(.portal-section-count, .portal-type-seg[data-tone="brand"]) {--portal-text-brand: var(--portal-sidebar-meta)}`,
      // V6 NAV-10: one caret rule, as on projects: closed points to the text's end, open points down. Hermes flips the device and
      // agent carets vertically (open points up) with an inline transform; this wins over it. Name and aria-expanded are Hermes'.
      // An undocumented class: if it goes, nothing matches and Hermes' own flip shows.
      `${bar} .portal-caret-flip {transform: rotate(-90deg) !important}`,
      `${bar} .portal-caret-flip:dir(rtl) {transform: rotate(90deg) !important}`,
      `${bar} [aria-expanded="true"] > .portal-caret-flip {transform: none !important}`,
      `@media (prefers-reduced-motion: no-preference) {${bar} .portal-caret-flip {transition: transform var(--portal-motion-fast, 120ms) ease}}`,
      // The open agent's 1px brand outline is a decorative SVG stroked with the brand token; a clear token there leaves the card flat.
      `${bar} .portal-agent-outline {--portal-text-brand: transparent}`,
      `${bar} .portal-project-item {--portal-sidebar-chat-row: var(--rm-sb-project-row); --portal-weight-semibold: 500}`,
      `${bar} { & .portal-project-chats {padding-inline-start: var(--rm-sb-indent)}`
      // Center the native dot without resizing its spinner or the unread glyph.
        + ` & .portal-agent-sessions .portal-session-row {gap: 0.5rem; & > .portal-row-mark {margin-inline: calc((14px - var(--portal-sidebar-dot)) / 2)}}`
      // Ages and statuses at 400 (they inherit 500 from the page otherwise).
        + ` & .portal-session-meta {font-weight: 400}}`,
      details(bar),
      `${bar} [data-tone="online"] .portal-status-value {color: var(--portal-sidebar-meta)}`,
      // Status: only two colors. Busy recolors Hermes' spinner (working, stalled). Unread recolors the dot Hermes itself draws on a
      // chat whose turn finished while it was not open: Hermes lights it, clears it when the chat is opened and keeps it across
      // restarts; this rule only makes that dot green. A settled (idle) chat gets no mark from Readmorph (1.3.1 drew a green one
      // there). Hermes uses the same unread state for "Mark as unread", and never lights it for the chat being watched.
      // Needs-input, background, delegating, draft and errors keep Hermes' own glyphs, as do motion and each row's accessible name.
      ...(v.status ? [`${bar} .portal-indicator-spin {color: var(--rm-sb-working)}`,
        `${bar} .portal-row-mark[data-state="unread"] > .portal-indicator-dot--unread {background: var(--rm-sb-ready)}`] : []),
      ...(v.hideCounts ? [`${bar} .portal-project-count {${hidden}}`] : []),
      // Working text: only a running chat's (working, stalled) and a folded project's running summary. The spinner stays, and so does
      // each row's accessible name ("…, Working"); subagent and background counts, needs-input, unread, error and ages are untouched.
      ...(v.hideWorking ? [`${bar} .portal-session-row:has(> .portal-row-mark:is([data-state="working"], [data-state="stalled"])) > .portal-session-meta {display: none}`,
        `${bar} .portal-collapsed-rollup--project:is([data-state="working"], [data-state="stalled"]) .portal-type-slot {display: none}`] : []),
      // Sections: Projects above a non-empty project list, Chats above the agent's other chats when both lists show, a separator above loose chats.
      ...(v.sections ? [
        ...Object.entries(labels).map(([lang, [p, c]], i) => `${root}${i ? `:lang(${lang})` : ''} .portal-sidebar {--rm-sb-l-projects: "${p}"; --rm-sb-l-chats: "${c}"}`),
        `${projects}::before {content: var(--rm-sb-l-projects) / ""; ${label}}`,
        `${projects} + .portal-session-list:has(.portal-session-item)::before {content: var(--rm-sb-l-chats) / ""; ${label}; margin-block-start: 0.5rem; padding-block-start: 0.625rem; border-block-start: 1px solid var(--rm-sb-guide)}`,
      ] : [])
    ].join('\n');
  }
  // The preview cannot use Hermes' names: the live document's own values would leak into it. Same values, panel-local names.
  const previewVars = (raw, p) => Object.fromEntries(Object.entries(vars(raw, p) ?? {}).map(([k, x]) => [k.replace(/^--(?:portal-sidebar|portal-device|rm-sb)-/, '--rm-p-'), x]));
  // Thin navigation icons (opt-in, separate from Customize sidebar): Tabler 3.49.0 outlines (MIT, licenses/Tabler-Icons-MIT.txt) drawn as a
  // currentColor mask over Hermes' pixel glyph in the rail's icon box. Each icon is matched by the glyph Hermes draws there (its codicon
  // class, or the robot mask), so the label, action, state colors, focus ring, alert dot and hit target all stay Hermes'. These are Hermes 1.0.0
  // class names, not a documented hook: if one changes, that rule matches nothing and Hermes' own glyph shows.
  const navIconSet = {
    'codicon-comment-discussion': ['M21 14l-3 -3h-7a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1h9a1 1 0 0 1 1 1v10', 'M14 15v2a1 1 0 0 1 -1 1h-7l-3 3v-10a1 1 0 0 1 1 -1h2'], // messages
    'portal-rail-robot': ['M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4', 'M12 2v2', 'M9 12v9', 'M15 12v9', 'M5 16l4 -2', 'M15 14l4 2', 'M9 18h6', 'M10 8v.01', 'M14 8v.01'], // robot
    'codicon-symbol-misc': ['M7 12l5 5l-1.5 1.5a3.536 3.536 0 1 1 -5 -5l1.5 -1.5', 'M17 12l-5 -5l1.5 -1.5a3.536 3.536 0 1 1 5 5l-1.5 1.5', 'M3 21l2.5 -2.5', 'M18.5 5.5l2.5 -2.5', 'M10 11l-2 2', 'M13 14l-2 2'], // plug-connected
    'codicon-plug': ['M3 21l18 0', 'M3 7v1a3 3 0 0 0 6 0v-1m0 1a3 3 0 0 0 6 0v-1m0 1a3 3 0 0 0 6 0v-1h-18l2 -4h14l2 4', 'M5 21l0 -10.15', 'M19 21l0 -10.15', 'M9 21v-4a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v4'], // building-store
    'codicon-files': ['M5 5a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -14', 'M9 5a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -14', 'M5 8h4', 'M9 16h4', 'M13.803 4.56l2.184 -.53c.562 -.135 1.133 .19 1.282 .732l3.695 13.418a1.02 1.02 0 0 1 -.634 1.219l-.133 .041l-2.184 .53c-.562 .135 -1.133 -.19 -1.282 -.732l-3.695 -13.418a1.02 1.02 0 0 1 .634 -1.219l.133 -.041', 'M14 9l4 -1', 'M16 16l3.923 -.98'], // books
    'codicon-clock': ['M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0', 'M12 7v5l3 3'], // clock
    'codicon-bell': ['M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6', 'M9 17v1a3 3 0 0 0 6 0v-1'], // bell
    'codicon-settings-gear': ['M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065', 'M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0'], // settings
  };
  const headIconSet = {
    'codicon-check-all': ['M7 12l5 5l10 -10', 'M2 12l5 5m5 -5l5 -5'], // checks
    'codicon-list-filter': ['M4 6h16', 'M7 12h10', 'M10 18h4'], // filter lines (as in the Sidebar tab's sample)
  };
  // 16-unit drawings for small controls. Other paths adapted from Tabler Icons
  // 3.49.0 (MIT, licenses/Tabler-Icons-MIT.txt) on its native 24-unit grid.
  const smallGlyphs = {
    'arrow-bar-up': 'M2.5 2h11M8 14V5m-4 4 4-4 4 4',
    'arrow-bar-down': 'M2.5 14h11M8 2v9m-4-4 4 4 4-4',
    'arrow-up-box': 'M2 2h12v12H2zM8 11V5L5 8m3-3 3 3',
    'app-windows': 'M1.5 2.5h13v11h-13zM2 6h12M9.5 4.25h.1M12 4.25h.1',
    'settings-2': 'M2 5h6m4 0h2M2 11h2m4 0h6M12 5a2 2 0 1 0-4 0 2 2 0 1 0 4 0M8 11a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
    'delete': 'M1.5 8l4-5h9v10h-9zM7 6l4 4m0-4-4 4',
    'menu': 'M2 4h12M2 8h12M2 12h12',
    'arrow-bar-left': 'M2.5 2.5v11 M14 8H5m4-4L5 8l4 4',
    'arrow-bar-right': 'M13.5 2.5v11 M2 8h9L7 4m4 4-4 4',
    'audio-waveform': 'M2 7v2m3-5v8m3-10v12m3-9v6m3-4v2',
    'check': 'M2.5 8l3.5 3.5 7.5-7.5',
    'check-double': 'M1.5 8l3 3L11 4.5M7 9l2 2 5.5-6.5',
    'chevron-down': 'M4 6l4 4 4-4',
    'chevron-left': 'M10 4L6 8l4 4',
    'chevron-right': 'M6 4l4 4-4 4',
    'chevron-up': 'M4 10l4-4 4 4',
    'circle-square': 'M2 2h8v8H2zM10 6a4.5 4.5 0 1 1-4 4',
    'close': 'M3 3l10 10M3 13L13 3',
    'comment-text': 'M2 2.5h12v9H7L3 14v-2.5H2zM5 6h6M5 8.5h4',
    'filter': 'M2 4h12M4 8h8M6 12h4',
    'grid-3x3': 'M2 2h12v12H2zM6 2v12M10 2v12M2 6h12M2 10h12',
    'mic': 'M5.75 4a2.25 2.25 0 0 1 4.5 0v4a2.25 2.25 0 0 1-4.5 0zM3 7.5a5 5 0 0 0 10 0M8 12.5v2',
    'minus': 'M2.5 8h11',
    'more-horizontal': 'M3 8h.1M8 8h.1M13 8h.1',
    'more-vertical': 'M8 3v.1M8 8v.1M8 13v.1',
    'plus': 'M2.5 8h11M8 2.5v11',
    'search': 'M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0M10.5 10.5l3 3',
    'section-copy': 'M3 10H2V2h8v1M6 6h8v8H6z',
    'sidebar-right': 'M1.75 2.75h12.5v10.5H1.75zM9.75 3v10',
    'square-cursor': 'M6 13H2V2h11v4M7 7l7 3-3 1-1 3z',
    'volume-x': 'M2 6h3l4-3v10l-4-3H2zM11 6l3 4m0-4-3 4',
  };
  const tablerGlyphs = {
    'a-arrow-up': 'M4 19v-10.5a3.5 3.5 0 1 1 7 0v10.5 M4 13h7 M18 9v6 M21 12h-6',
    'algorithm': 'M3 17a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2l0 -2 M15 17a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2l0 -2 M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2l0 -2 M6 15v-1a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v1 M12 9l0 3',
    'archive': 'M3 6a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2 M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-10 M10 12l4 0',
    'arrow-down': 'M12 5l0 14 M18 13l-6 6 M6 13l6 6',
    'arrow-left': 'M5 12l14 0 M5 12l6 6 M5 12l6 -6',
    'arrow-right': 'M5 12l14 0 M13 18l6 -6 M13 6l6 6',
    'arrow-right-box': 'M12 16l4 -4l-4 -4 M8 12h8 M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14',
    'arrow-up': 'M12 5l0 14 M18 11l-6 -6 M6 11l6 -6',
    'arrows-horizontal': 'M7 8l-4 4l4 4 M17 8l4 4l-4 4 M3 12l18 0',
    'article': 'M3 6a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2l0 -12 M7 8h10 M7 12h10 M7 16h10',
    'at-sign': 'M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0 M16 12v1.5a2.5 2.5 0 0 0 5 0v-1.5a9 9 0 1 0 -5.5 8.28',
    'attachment': 'M15 7l-6.5 6.5a1.5 1.5 0 0 0 3 3l6.5 -6.5a3 3 0 0 0 -6 -6l-6.5 6.5a4.5 4.5 0 0 0 9 9l6.5 -6.5',
    'bell': 'M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6 M9 17v1a3 3 0 0 0 6 0v-1',
    'bell-off': 'M9.346 5.353c.21 -.129 .428 -.246 .654 -.353a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3m-1 3h-13a4 4 0 0 0 2 -3v-3a6.996 6.996 0 0 1 1.273 -3.707 M9 17v1a3 3 0 0 0 6 0v-1 M3 3l18 18',
    'bell-ring': 'M10 5a2 2 0 0 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6 M9 17v1a3 3 0 0 0 6 0v-1 M21 6.727a11.05 11.05 0 0 0 -2.794 -3.727 M3 6.727a11.05 11.05 0 0 1 2.792 -3.727',
    'blocks': 'M14 4a1 1 0 0 1 1 -1h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1l0 -5 M3 14h12a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2h3a2 2 0 0 1 2 2v12',
    'book-open': 'M19 4v16h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h12 M19 16h-12a2 2 0 0 0 -2 2 M9 8h6',
    'bookmark': 'M18 7v14l-6 -4l-6 4v-14a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4',
    'bookmark-filled': 'M14 2a5 5 0 0 1 5 5v14a1 1 0 0 1 -1.555 .832l-5.445 -3.63l-5.444 3.63a1 1 0 0 1 -1.55 -.72l-.006 -.112v-14a5 5 0 0 1 5 -5h4z',
    'box': 'M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5 M12 12l8 -4.5 M12 12l0 9 M12 12l-8 -4.5',
    'braces': 'M7 4a2 2 0 0 0 -2 2v3a2 3 0 0 1 -2 3a2 3 0 0 1 2 3v3a2 2 0 0 0 2 2 M17 4a2 2 0 0 1 2 2v3a2 3 0 0 0 2 3a2 3 0 0 0 -2 3v3a2 2 0 0 1 -2 2',
    'bug': 'M9 9v-1a3 3 0 0 1 6 0v1 M8 9h8a6 6 0 0 1 1 3v3a5 5 0 0 1 -10 0v-3a6 6 0 0 1 1 -3 M3 13l4 0 M17 13l4 0 M12 20l0 -6 M4 19l3.35 -2 M20 19l-3.35 -2 M4 7l3.75 2.4 M20 7l-3.75 2.4',
    'bulletlist': 'M9 6l11 0 M9 12l11 0 M9 18l11 0 M5 6l0 .01 M5 12l0 .01 M5 18l0 .01',
    'calendar': 'M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12 M16 3v4 M8 3v4 M4 11h16 M11 15h1 M12 15v3',
    'camera': 'M5 7h1a2 2 0 0 0 2 -2a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-9a2 2 0 0 1 2 -2 M9 13a3 3 0 1 0 6 0a3 3 0 0 0 -6 0',
    'cancel': 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M18.364 5.636l-12.728 12.728',
    'chart-line': 'M4 19l16 0 M4 15l4 -6l4 2l4 -5l4 4',
    'checkbox-on': 'M9 11l3 3l8 -8 M20 12v6a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h9',
    'circle': 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0',
    'circle-info': 'M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0 M12 9h.01 M11 12h1v4h1',
    'circle-question': 'M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0 M12 16v.01 M12 13a2 2 0 0 0 .914 -3.782a1.98 1.98 0 0 0 -2.414 .483',
    'clipboard': 'M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2 M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2',
    'clock': 'M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0 M12 7v5l3 3',
    'cloud': 'M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878',
    'cloud-server': 'M6.657 16c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878 M12 16v5 M16 16v4a1 1 0 0 0 1 1h4 M8 16v4a1 1 0 0 1 -1 1h-4',
    'code': 'M7 8l-4 4l4 4 M17 8l4 4l-4 4 M14 4l-4 16',
    'coins': 'M9 14c0 1.657 2.686 3 6 3s6 -1.343 6 -3s-2.686 -3 -6 -3s-6 1.343 -6 3 M9 14v4c0 1.656 2.686 3 6 3s6 -1.344 6 -3v-4 M3 6c0 1.072 1.144 2.062 3 2.598s4.144 .536 6 0c1.856 -.536 3 -1.526 3 -2.598c0 -1.072 -1.144 -2.062 -3 -2.598s-4.144 -.536 -6 0c-1.856 .536 -3 1.526 -3 2.598 M3 6v10c0 .888 .772 1.45 2 2 M3 11c0 .888 .772 1.45 2 2',
    'collapse': 'M15 19v-2a2 2 0 0 1 2 -2h2 M15 5v2a2 2 0 0 0 2 2h2 M5 15h2a2 2 0 0 1 2 2v2 M5 9h2a2 2 0 0 0 2 -2v-2',
    'colors-swatch': 'M11 7l6 6 M4 16l11.7 -11.7a1 1 0 0 1 1.4 0l2.6 2.6a1 1 0 0 1 0 1.4l-11.7 11.7h-4v-4',
    'comment': 'M3 20l1.3 -3.9c-2.324 -3.437 -1.426 -7.872 2.1 -10.374c3.526 -2.501 8.59 -2.296 11.845 .48c3.255 2.777 3.695 7.266 1.029 10.501c-2.666 3.235 -7.615 4.215 -11.574 2.293l-4.7 1',
    'compass': 'M8 16l2 -6l6 -2l-2 6l-6 2 M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M12 3l0 2 M12 19l0 2 M3 12l2 0 M19 12l2 0',
    'computer': 'M3 4a1 1 0 0 1 1 -1h16a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-16a1 1 0 0 1 -1 -1v-12 M3 13h18 M8 21h8 M10 17l-.5 4 M14 17l.5 4',
    'copy': 'M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667l0 -8.666 M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1',
    'copy-x': 'M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667l0 -8.666 M4.012 16.737a2 2 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1 M11.5 11.5l4.9 5 M16.5 11.5l-5.1 5',
    'corner-down-left': 'M18 6v6a3 3 0 0 1 -3 3h-10l4 -4m0 8l-4 -4',
    'corner-down-right': 'M6 6v6a3 3 0 0 0 3 3h10l-4 -4m0 8l4 -4',
    'corner-up-left': 'M18 18v-6a3 3 0 0 0 -3 -3h-10l4 -4m0 8l-4 -4',
    'cpu': 'M5 6a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -12 M9 9h6v6h-6l0 -6 M3 10h2 M3 14h2 M10 3v2 M14 3v2 M21 10h-2 M21 14h-2 M14 21v-2 M10 21v-2',
    'credit-card': 'M3 8a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -8 M3 10l18 0 M7 15l.01 0 M11 15l2 0',
    'database': 'M4 6a8 3 0 1 0 16 0a8 3 0 1 0 -16 0 M4 6v6a8 3 0 0 0 16 0v-6 M4 12v6a8 3 0 0 0 16 0v-6',
    'date-time': 'M11.795 21h-6.795a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v4 M14 18a4 4 0 1 0 8 0a4 4 0 1 0 -8 0 M15 3v4 M7 3v4 M3 11h16 M18 16.496v1.504l1 1',
    'debug': 'M9 9v-1a3 3 0 0 1 6 0v1 M8 9h8a6 6 0 0 1 1 3v3a5 5 0 0 1 -10 0v-3a6 6 0 0 1 1 -3 M3 13l4 0 M17 13l4 0 M12 20l0 -6 M4 19l3.35 -2 M20 19l-3.35 -2 M4 7l3.75 2.4 M20 7l-3.75 2.4',
    'dock': 'M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12 M4 15l16 0',
    'dog': 'M11 5h2 M19 12c-.667 5.333 -2.333 8 -5 8h-4c-2.667 0 -4.333 -2.667 -5 -8 M11 16c0 .667 .333 1 1 1s1 -.333 1 -1h-2 M12 18v2 M10 11v.01 M14 11v.01 M5 4l6 .97l-6.238 6.688a1.021 1.021 0 0 1 -1.41 .111a.953 .953 0 0 1 -.327 -.954l1.975 -6.815 M19 4l-6 .97l6.238 6.688c.358 .408 .989 .458 1.41 .111a.953 .953 0 0 0 .327 -.954l-1.975 -6.815',
    'download': 'M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2 M7 11l5 5l5 -5 M12 4l0 12',
    'external-link': 'M12 6h-6a2 2 0 0 0 -2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-6 M11 13l9 -9 M15 4h5v5',
    'eye': 'M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0 M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6',
    'eye-off': 'M10.585 10.587a2 2 0 0 0 2.829 2.828 M16.681 16.673a8.717 8.717 0 0 1 -4.681 1.327c-3.6 0 -6.6 -2 -9 -6c1.272 -2.12 2.712 -3.678 4.32 -4.674m2.86 -1.146a9.055 9.055 0 0 1 1.82 -.18c3.6 0 6.6 2 9 6c-.666 1.11 -1.379 2.067 -2.138 2.87 M3 3l18 18',
    'file': 'M14 3v4a1 1 0 0 0 1 1h4 M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2',
    'file-text': 'M14 3v4a1 1 0 0 0 1 1h4 M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2 M9 9l1 0 M9 13l6 0 M9 17l6 0',
    'fire': 'M12 10.941c2.333 -3.308 .167 -7.823 -1 -8.941c0 3.395 -2.235 5.299 -3.667 6.706c-1.43 1.408 -2.333 3.294 -2.333 5.588c0 3.704 3.134 6.706 7 6.706c3.866 0 7 -3.002 7 -6.706c0 -1.712 -1.232 -4.403 -2.333 -5.588c-2.084 3.353 -3.257 3.353 -4.667 2.235',
    'flag': 'M5 5a5 5 0 0 1 7 0a5 5 0 0 0 7 0v9a5 5 0 0 1 -7 0a5 5 0 0 0 -7 0v-9 M5 21v-7',
    'folder': 'M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2',
    'folder-plus': 'M12 19h-7a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2h4l3 3h7a2 2 0 0 1 2 2v3.5 M16 19h6 M19 16v6',
    'forward': 'M15 14l4 -4l-4 -4 M19 10h-11a4 4 0 1 0 0 8h1',
    'gear': 'M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065 M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0',
    'gift': 'M3 9a1 1 0 0 1 1 -1h16a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-16a1 1 0 0 1 -1 -1l0 -2 M12 8l0 13 M19 12v7a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-7 M7.5 8a2.5 2.5 0 0 1 0 -5a4.8 8 0 0 1 4.5 5a4.8 8 0 0 1 4.5 -5a2.5 2.5 0 0 1 0 5',
    'git-branch': 'M5 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M5 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M15 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M7 8l0 8 M9 18h6a2 2 0 0 0 2 -2v-5 M14 14l3 -3l3 3',
    'git-commit': 'M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M12 3l0 6 M12 15l0 6',
    'git-merge': 'M5 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M5 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M15 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M7 8l0 8 M7 8a4 4 0 0 0 4 4h4',
    'git-pull-request': 'M4 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M4 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M16 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M6 8l0 8 M11 6h5a2 2 0 0 1 2 2v8 M14 9l-3 -3l3 -3',
    'globe': 'M7 9a4 4 0 1 0 8 0a4 4 0 0 0 -8 0 M5.75 15a8.015 8.015 0 1 0 9.25 -13 M11 17v4 M7 21h8',
    'grid-2x2-2': 'M4 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4 M14 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4 M4 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4 M14 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4',
    'hash': 'M5 9l14 0 M5 15l14 0 M11 4l-4 16 M17 4l-4 16',
    'headphone': 'M4 15a2 2 0 0 1 2 -2h1a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2l0 -3 M15 15a2 2 0 0 1 2 -2h1a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2l0 -3 M4 15v-3a8 8 0 0 1 16 0v3',
    'heart': 'M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572',
    'home': 'M5 12l-2 0l9 -9l9 9l-2 0 M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7 M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6',
    'icon-category': 'M4 4h6v6h-6l0 -6 M14 4h6v6h-6l0 -6 M4 14h6v6h-6l0 -6 M14 17a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
    'image': 'M15 8h.01 M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12 M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5 M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3',
    'inbox': 'M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12 M4 13h3l3 3h4l3 -3h3',
    'invert': 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M12 17a5 5 0 0 0 0 -10v10',
    'joystick': 'M12 5h3.5a5 5 0 0 1 0 10h-5.5l-4.015 4.227a2.3 2.3 0 0 1 -3.923 -2.035l1.634 -8.173a5 5 0 0 1 4.904 -4.019h3.4 M14 15l4.07 4.284a2.3 2.3 0 0 0 3.925 -2.023l-1.6 -8.232 M8 9v2 M7 10h2 M14 10h2',
    'key': 'M16.555 3.843l3.602 3.602a2.877 2.877 0 0 1 0 4.069l-2.643 2.643a2.877 2.877 0 0 1 -4.069 0l-.301 -.301l-6.558 6.558a2 2 0 0 1 -1.239 .578l-.175 .008h-1.172a1 1 0 0 1 -.993 -.883l-.007 -.117v-1.172a2 2 0 0 1 .467 -1.284l.119 -.13l.414 -.414h2v-2h2v-2l2.144 -2.144l-.301 -.301a2.877 2.877 0 0 1 0 -4.069l2.643 -2.643a2.877 2.877 0 0 1 4.069 0 M15 9h.01',
    'keyboard': 'M2 8a2 2 0 0 1 2 -2h16a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2l0 -8 M6 10l0 .01 M10 10l0 .01 M14 10l0 .01 M18 10l0 .01 M6 14l0 .01 M18 14l0 .01 M10 14l4 .01',
    'layout': 'M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12 M4 9l16 0',
    'letter-a-circle': 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M10 16v-6a2 2 0 1 1 4 0v6 M10 13h4',
    'library': 'M5 5a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -14 M9 5a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -14 M5 8h4 M9 16h4 M13.803 4.56l2.184 -.53c.562 -.135 1.133 .19 1.282 .732l3.695 13.418a1.02 1.02 0 0 1 -.634 1.219l-.133 .041l-2.184 .53c-.562 .135 -1.133 -.19 -1.282 -.732l-3.695 -13.418a1.02 1.02 0 0 1 .634 -1.219l.133 -.041 M14 9l4 -1 M16 16l3.923 -.98',
    'lightbulb': 'M3 12h1m8 -9v1m8 8h1m-15.4 -6.4l.7 .7m12.1 -.7l-.7 .7 M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0 -1 3a2 2 0 0 1 -4 0a3.5 3.5 0 0 0 -1 -3 M9.7 17l4.6 0',
    'link': 'M9 15l6 -6 M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464 M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463',
    'list-box': 'M13 5h8 M13 9h5 M13 15h8 M13 19h5 M3 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4 M3 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4',
    'lock': 'M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-6 M11 16a1 1 0 1 0 2 0a1 1 0 0 0 -2 0 M8 11v-4a4 4 0 1 1 8 0v4',
    'login': 'M15 8v-2a2 2 0 0 0 -2 -2h-7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2 -2v-2 M21 12h-13l3 -3 M11 15l-3 -3',
    'mail': 'M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10 M3 7l9 6l9 -6',
    'mail-open': 'M3 9l9 6l9 -6l-9 -6l-9 6 M21 9v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10 M3 19l6 -6 M15 13l6 6',
    'map-pin': 'M9 11a3 3 0 1 0 6 0a3 3 0 0 0 -6 0 M17.657 16.657l-4.243 4.243a2 2 0 0 1 -2.827 0l-4.244 -4.243a8 8 0 1 1 11.314 0',
    'message': 'M8 9h8 M8 13h6 M18 4a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-5l-5 3v-3h-2a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3h12',
    'message-plus': 'M8 9h8 M8 13h6 M12.01 18.594l-4.01 2.406v-3h-2a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v5.5 M16 19h6 M19 16v6',
    'message-text': 'M8 9h8 M8 13h6 M9 18h-3a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-3l-3 3l-3 -3',
    'mic-off': 'M3 3l18 18 M9 5a3 3 0 0 1 6 0v5a3 3 0 0 1 -.13 .874m-2 2a3 3 0 0 1 -3.87 -2.872v-1 M5 10a7 7 0 0 0 10.846 5.85m2 -2a6.967 6.967 0 0 0 1.152 -3.85 M8 21l8 0 M12 17l0 4',
    'minus-box': 'M9 12h6 M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14',
    'modem': 'M6 9a6 6 0 1 0 12 0a6 6 0 0 0 -12 0 M12 3c1.333 .333 2 2.333 2 6s-.667 5.667 -2 6 M12 3c-1.333 .333 -2 2.333 -2 6s.667 5.667 2 6 M6 9h12 M3 20h7 M14 20h7 M10 20a2 2 0 1 0 4 0a2 2 0 0 0 -4 0 M12 15v3',
    'monitor': 'M3 5a1 1 0 0 1 1 -1h16a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-16a1 1 0 0 1 -1 -1v-10 M7 20h10 M9 16v4 M15 16v4',
    'moon': 'M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454l0 .008',
    'move': 'M18 9l3 3l-3 3 M15 12h6 M6 9l-3 3l3 3 M3 12h6 M9 18l3 3l3 -3 M12 15v6 M15 6l-3 -3l-3 3 M12 3v6',
    'note': 'M13 20l7 -7 M13 20v-6a1 1 0 0 1 1 -1h6v-7a2 2 0 0 0 -2 -2h-12a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h7',
    'notebook': 'M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-11a1 1 0 0 1 -1 -1v-14a1 1 0 0 1 1 -1m3 0v18 M13 8l2 0 M13 12l2 0',
    'package': 'M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5 M12 12l8 -4.5 M12 12l0 9 M12 12l-8 -4.5 M16 5.25l-8 4.5',
    'pause': 'M6 6a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -12 M14 6a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -12',
    'pen-square': 'M7 7h-1a2 2 0 0 0 -2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2 -2v-1 M20.385 6.585a2.1 2.1 0 0 0 -2.97 -2.97l-8.415 8.385v3h3l8.385 -8.415 M16 5l3 3',
    'pencil': 'M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4 M13.5 6.5l4 4',
    'play': 'M7 4v16l13 -8l-13 -8',
    'plug': 'M9.785 6l8.215 8.215l-2.054 2.054a5.81 5.81 0 1 1 -8.215 -8.215l2.054 -2.054 M4 20l3.5 -3.5 M15 4l-3.5 3.5 M20 9l-3.5 3.5',
    'plus-box': 'M9 12h6 M12 9v6 M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14',
    'power': 'M7 6a7.75 7.75 0 1 0 10 0 M12 4l0 8',
    'proportions': 'M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12 M12 4l0 16',
    'qr-code': 'M4 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4 M7 17l0 .01 M14 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4 M7 7l0 .01 M4 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4 M17 7l0 .01 M14 14l3 0 M20 14l0 .01 M14 14l0 3 M14 20l3 0 M17 17l3 0 M20 17l0 3',
    'radio': 'M18.364 19.364a9 9 0 1 0 -12.728 0 M15.536 16.536a5 5 0 1 0 -7.072 0 M11 13a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
    'redo': 'M15 14l4 -4l-4 -4 M19 10h-11a4 4 0 1 0 0 8h1',
    'refresh': 'M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4 M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4',
    'robot': 'M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4 M12 2v2 M9 12v9 M15 12v9 M5 16l4 -2 M15 14l4 2 M9 18h6 M10 8v.01 M14 8v.01',
    'save': 'M6 4h10l4 4v10a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2 M10 14a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M14 4l0 4l-6 0l0 -4',
    'scale': 'M4 8v-2a2 2 0 0 1 2 -2h2 M4 16v2a2 2 0 0 0 2 2h2 M16 4h2a2 2 0 0 1 2 2v2 M16 20h2a2 2 0 0 0 2 -2v-2',
    'script': 'M17 20h-11a3 3 0 0 1 0 -6h11a3 3 0 0 0 0 6h1a3 3 0 0 0 3 -3v-11a2 2 0 0 0 -2 -2h-10a2 2 0 0 0 -2 2v8',
    'section': 'M20 20h.01 M4 20h.01 M8 20h.01 M12 20h.01 M16 20h.01 M20 4h.01 M4 4h.01 M8 4h.01 M12 4h.01 M16 4l0 .01 M4 9a1 1 0 0 1 1 -1h14a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-14a1 1 0 0 1 -1 -1l0 -6',
    'send': 'M10 14l11 -11 M21 3l-6.5 18a.55 .55 0 0 1 -1 0l-3.5 -7l-7 -3.5a.55 .55 0 0 1 0 -1l18 -6.5',
    'server': 'M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-2 M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2 M7 8l0 .01 M7 16l0 .01',
    'settings-cog': 'M12.003 21c-.732 .001 -1.465 -.438 -1.678 -1.317a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c.886 .215 1.325 .957 1.318 1.694 M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0 M17.001 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M19.001 15.5v1.5 M19.001 21v1.5 M22.032 17.25l-1.299 .75 M17.27 20l-1.3 .75 M15.97 17.25l1.3 .75 M20.733 20l1.3 .75',
    'share': 'M3 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M15 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M15 18a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M8.7 10.7l6.6 -3.4 M8.7 13.3l6.6 3.4',
    'shield': 'M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3',
    'sliders-horizontal': 'M12 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M4 6l8 0 M16 6l4 0 M6 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M4 12l2 0 M10 12l10 0 M15 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M4 18l11 0 M19 18l1 0',
    'smartphone': 'M6 5a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2v-14 M11 4h2 M12 17v.01',
    'smile': 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M9 10l.01 0 M15 10l.01 0 M9.5 15a3.5 3.5 0 0 0 5 0',
    'sort-horizontal': 'M21 17l-18 0 M6 10l-3 -3l3 -3 M3 7l18 0 M18 20l3 -3l-3 -3',
    'sparkle': 'M21 12c-6.597 0 -9 2.403 -9 9c0 -6.597 -2.403 -9 -9 -9c6.597 0 9 -2.403 9 -9c0 6.597 2.403 9 9 9',
    'square': 'M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14',
    'square-alert': 'M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14 M12 8v4 M12 16h.01',
    'star': 'M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873l-6.158 -3.245',
    'star-filled': 'M8.243 7.34l-6.38 .925l-.113 .023a1 1 0 0 0 -.44 1.684l4.622 4.499l-1.09 6.355l-.013 .11a1 1 0 0 0 1.464 .944l5.706 -3l5.693 3l.1 .046a1 1 0 0 0 1.352 -1.1l-1.091 -6.355l4.624 -4.5l.078 -.085a1 1 0 0 0 -.633 -1.62l-6.38 -.926l-2.852 -5.78a1 1 0 0 0 -1.794 0l-2.853 5.78z',
    'stop': 'M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14',
    'stop-solid': 'M19 2h-14a3 3 0 0 0 -3 3v14a3 3 0 0 0 3 3h14a3 3 0 0 0 3 -3v-14a3 3 0 0 0 -3 -3z',
    'sun': 'M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0 M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7',
    'target': 'M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0 M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0 M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0',
    'terminal': 'M5 7l5 5l-5 5 M12 19l7 0',
    'test-tube': 'M20 8.04l-12.122 12.124a2.857 2.857 0 1 1 -4.041 -4.04l12.122 -12.124 M7 13h8 M19 15l1.5 1.6a2 2 0 1 1 -3 0l1.5 -1.6 M15 3l6 6',
    'text-colums': 'M4 6l5.5 0 M4 10l5.5 0 M4 14l5.5 0 M4 18l5.5 0 M14.5 6l5.5 0 M14.5 10l5.5 0 M14.5 14l5.5 0 M14.5 18l5.5 0',
    'tools': 'M3 21h4l13 -13a1.5 1.5 0 0 0 -4 -4l-13 13v4 M14.5 5.5l4 4 M12 8l-5 -5l-4 4l5 5 M7 8l-1.5 1.5 M16 12l5 5l-4 4l-5 -5 M16 17l-1.5 1.5',
    'trash': 'M4 7l16 0 M10 11l0 6 M14 11l0 6 M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12 M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3',
    'tv': 'M3 9a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2l0 -9 M16 3l-4 4l-4 -4',
    'undo': 'M9 14l-4 -4l4 -4 M5 10h11a4 4 0 1 1 0 8h-1',
    'unlink': 'M17 22v-2 M9 15l6 -6 M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464 M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463 M20 17h2 M2 7h2 M7 2v2',
    'unlock': 'M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2l0 -6 M11 16a1 1 0 1 0 2 0a1 1 0 1 0 -2 0 M8 11v-5a4 4 0 0 1 8 0',
    'upload': 'M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2 M7 9l5 -5l5 5 M12 4l0 12',
    'user': 'M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0 M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2',
    'user-minus': 'M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0 M6 21v-2a4 4 0 0 1 4 -4h4c.348 0 .686 .045 1.009 .128 M16 19h6',
    'user-plus': 'M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0 M16 19h6 M19 16v6 M6 21v-2a4 4 0 0 1 4 -4h4',
    'users': 'M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0 M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2 M16 3.13a4 4 0 0 1 0 7.75 M21 21v-2a4 4 0 0 0 -3 -3.85',
    'volume-2': 'M15 8a5 5 0 0 1 0 8 M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5',
    'warning-diamond': 'M12 9v4 M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0 M12 16h.01',
    'window-frame': 'M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10 M6 8h.01 M9 8h.01',
    'zap': 'M13 3l0 7l6 0l-8 11l0 -7l-6 0l8 -11',
    'zap-filled': 'M13 2l.018 .001l.016 .001l.083 .005l.011 .002h.011l.038 .009l.052 .008l.016 .006l.011 .001l.029 .011l.052 .014l.019 .009l.015 .004l.028 .014l.04 .017l.021 .012l.022 .01l.023 .015l.031 .017l.034 .024l.018 .011l.013 .012l.024 .017l.038 .034l.022 .017l.008 .01l.014 .012l.036 .041l.026 .027l.006 .009c.12 .147 .196 .322 .218 .513l.001 .012l.002 .041l.004 .064v6h5a1 1 0 0 1 .868 1.497l-.06 .091l-8 11c-.568 .783 -1.808 .38 -1.808 -.588v-6h-5a1 1 0 0 1 -.868 -1.497l.06 -.091l8 -11l.01 -.013l.018 -.024l.033 -.038l.018 -.022l.009 -.008l.013 -.014l.04 -.036l.028 -.026l.008 -.006a1 1 0 0 1 .402 -.199l.011 -.001l.027 -.005l.074 -.013l.011 -.001l.041 -.002z',
    'zoom-in': 'M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0 M7 10l6 0 M10 7l0 6 M21 21l-6 -6',
    'zoom-out': 'M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0 M7 10l6 0 M21 21l-6 -6',
  };
  // Hermes keeps its SVG element, hit target, accessible name, RTL reflection
  // and animation. Only replace the paths in known, static Pixelarticons.
  // The loader and GitHub mark intentionally retain their original artwork.
  let glyphSheet;
  function lineIconsCSS() {
    if (glyphSheet) return glyphSheet;
    const rules = [], mapped = [];
    for (const glyphs of [smallGlyphs, tablerGlyphs]) {
      const small = glyphs === smallGlyphs;
      for (const [name, d] of Object.entries(glyphs)) {
        const solid = name.endsWith('-filled') || name === 'stop-solid';
        const weight = name.startsWith('more-') ? 2.4 : name.startsWith('chevron-') ? 1.65 : small ? 1.5 : 2.25;
        // Dispatch once on the SVG. Two shared path selectors keep the renderer
        // from testing hundreds of ancestor chains on every path in the chat.
        const icon = '[data-pixel-icon="' + name + '"]';
        mapped.push(icon);
        rules.push(`svg${icon} {--rm-glyph:path("${d}");--rm-weight:${weight};--rm-scale:${small ? 'scale(1.5)' : 'none'};--rm-fill:${solid?'currentColor':'none'};--rm-stroke:${solid?'none':'currentColor'}}`);
      }
    }
    glyphSheet = `
@supports (d:path("M0 0L1 1")) {
  ${rules.join('\n')}
  :scope:root[data-shell="portal"] {
    & svg[data-icon-set="pixel"]:not(.animate-spin,.codicon-modifier-spin) {
      &:is(${mapped.join(',')}) {
        & > path:first-child {d:var(--rm-glyph);fill:var(--rm-fill);stroke:var(--rm-stroke);stroke-linecap:round;stroke-linejoin:round;stroke-width:var(--rm-weight);transform-origin:0 0;transform:var(--rm-scale)}
        & > path ~ path {visibility:hidden}
      }
    }
    & .rm-nav-b svg {stroke-width:2.4}
  }
}`;
    return glyphSheet;
  }
  const navMask = (paths, weight=1.75) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${paths.map(d => `<path d="${d}"/>`).join('')}</svg>`)}")`;
  function navIcons(raw) {
    if (raw?.sbNavIcons !== true) return '';
    const box = ':scope:root[data-shell="portal"] .portal-nav-row-icon';
    const glyph = cls => (cls.startsWith('codicon-') ? `svg.codicon.${cls}` : `.${cls}`);
    return lineIconsCSS() + '\n' + Object.entries(navIconSet).map(([cls, paths]) => {
      const m = navMask(paths);
      return `${box}:has(> ${glyph(cls)}) {position: relative}\n${box} > ${glyph(cls)} {visibility: hidden}\n`
        + `${box}:has(> ${glyph(cls)})::before {content: ""; position: absolute; inset: 0; margin: auto; inline-size: 1.125rem; block-size: 1.125rem; `
        + `background-color: currentColor; -webkit-mask: ${m} center / contain no-repeat; mask: ${m} center / contain no-repeat; pointer-events: none}`;
    }).join('\n')
      // V6.6: the chat list header's Mark all as read and Filters glyphs as the same thin outlines, 14px in their 28px buttons; the
      // foot's (Notifications, Settings) 14px too. Matched by Hermes' codicon classes, like the rail's (not a documented hook).
      + '\n' + Object.entries(headIconSet).map(([cls, paths]) => { const m = navMask(paths,2.4), b = `:scope:root[data-shell="portal"] .portal-sidebar-head button:has(> svg.codicon.${cls})`;
        return `${b} {position: relative}\n${b} > svg {visibility: hidden}\n${b}::before {content: ""; position: absolute; inset: 0; margin: auto; inline-size: 0.875rem; block-size: 0.875rem; background-color: currentColor; -webkit-mask: ${m} center / contain no-repeat; mask: ${m} center / contain no-repeat; pointer-events: none}`; }).join('\n')
      + `\n:scope:root[data-shell="portal"] .portal-rail-foot .portal-nav-row-icon:has(> svg.codicon)::before {inline-size: 0.875rem; block-size: 0.875rem}`;
  }
  return {details, densities, RADIUS, MAX_RADIUS, DEVICE, extras, keys:['sbOn', 'sbDensity', 'sbFontSize', 'sbRadius', 'sbStatus', 'sbHideCounts', 'sbHideWorking', 'sbSections', 'sbNavIcons'], normalize, vars, css, previewVars, navIcons, navIconSet};
})();
// @part at module scope, after addons/sidebar-v6.js (it reuses that part's icon outlines).
// Unified sidebar and Compact Overview: two opt-in layout options for the Redesigned interface, both off unless stored true and
// neither tied to a color theme. Everything here is Hermes' own interface, moved or resized by CSS in one style sheet this plugin
// adds and removes; nothing in Hermes is queried, observed, re-parented or rewritten. One exception (V6.5, user-approved): the
// navigation list, Readmorph's own element, is placed right after Hermes' New chat block (see Nav below).
//
// Unified sidebar. Hermes' navigation rail leaves the layout and becomes a drawer over the left edge: it opens when keyboard focus
// enters it, from Readmorph's More row, shortcut and palette command, and on Hermes' own rail key ([). The pointer no longer opens
// it at the window edge (V6 CHR-05): the closed drawer lies wholly off screen, so a resize or a move to the sidebar never trips it,
// and the 3px alert mark at the edge still says when a destination in it carries Hermes' alert dot. The rail stays
// mounted, so its notification tray, update row, Settings menu, alert dots, other plugins' pages and the status bar's data source
// all keep working. Its foot (notifications, update, Settings) stays on screen at the bottom of the chat list as labelled rows.
// Where it applies: only while the chat list is docked at the left (Hermes' own data-sessions-docked root attribute) in a window
// at least 1024px wide. On a page, with the list hidden, in a narrow window or in the Classic interface, Hermes' own layout shows,
// and Readmorph's navigation rows are not drawn there either (V6 RSP-01), so no destination shows twice.
// While the rows are drawn, the drawer leaves out the four destinations they already show (V6 CHR-04: Agents, Hermes Market,
// Library, Routines); Chats, Profile, Connections and other plugins' pages stay, as does any destination carrying an alert dot.
// Notifications and Settings are the foot itself (one copy, at the bottom of the list). The rows tell the sheet which of them are
// drawn through this plugin's data-rm-nav root attribute, so when no row is drawn (no agent open, a row's action missing, the
// option off, a narrow window) the drawer holds everything again.
// No rule tests the whole document with :has(): the two :has() here start at the rail, so only changes inside the rail re-test them.
//
// Host names this depends on (Hermes 1.0.0; checked against 1.0.2).
// Documented in the SDK guide: the sidebar.profileGroup.header slot, ctx.runAction and its action ids, the keybind and palette areas.
// Everything else is Hermes' own markup and tokens, named nowhere in the guide. Each may stop matching in a later Hermes, and then
// Hermes' own look shows for that part:
//   data-slot values: global-nav, rail-alert (the guide names data-slot as its hook convention, not these two values);
//   attributes: data-shell, data-sessions-docked, data-route-covered, data-global-nav-collapsed and data-butterbar on the root, data-collapsed on the rail,
//     data-nav-spot on a rail destination;
//   element: the rail is recognised from script only as a <nav> that this sheet has made position: fixed;
//   tokens: --portal-sidebar-width, --sessions-pane-width, --sessions-pane-min-width, --sessions-pane-max-width, --portal-workspace-inset-bottom, --portal-notice-strip-height,
//     --portal-sidebar-panel-background, --portal-sidebar-gutter, --portal-sidebar-agent-inset, --portal-sidebar-chat-row, --portal-rail-width, --portal-rail-popover-offset, --portal-space-tight, --portal-surface-canvas, --portal-sidebar-head-top,
//     --window-native-top, --portal-status-attention, --portal-sidebar-hover, --portal-focus-ring-color, --portal-font-body,
//     --portal-border-subtle, --portal-sidebar-chat-start, --portal-sidebar-chat-title, --portal-sidebar-chat-end, and the rail's own
//     --nav-p, --nav-glyph-size, --nav-label-opacity, --nav-label-x, --nav-count-opacity, --nav-unread-opacity, --nav-row-radius;
//   classes: .portal-rail, .portal-rail-foot, .portal-rail-group, .portal-nav-row, .portal-nav-row-icon, .portal-nav-row-dot, .codicon-plug, .portal-nav-row-label, .portal-nav-resize-handle, .portal-sidebar,
//     .portal-overview-inner, .portal-overview-agent, .portal-overview-orb, .portal-overview-name, .portal-overview-status.
const unifiedShell = (() => {
  const keys = ['uiUnified', 'uiOverview'];
  const normalize = raw => ({unified: raw?.uiUnified === true, overview: raw?.uiOverview === true});
  // data-rm-native is this plugin's own attribute: the palette command sets it to show Hermes' layout without changing the setting.
  // V6.10: or any page but Settings (data-rm-page, this plugin's own attribute, below): beside a page Hermes collapses the chat list
  // (its column display: none, list still mounted), over a route overlay it covers the whole layout (inert). With Unified the
  // list stays: the page takes the rest of the frame (an overlay starts at the list's end) and only the list is uncovered.
  const gate = ':root[data-shell="portal"]:is([data-sessions-docked]:not([data-route-covered]), [data-rm-page]):not([data-rm-native])';
  const shellCSS = ['@media (min-width: 64rem) {',
    // 1. The rail's column closes. Hermes derives its rail popovers' offset from that width; it keeps the small gap Hermes uses beside the rail.
    `${gate} {--portal-rail-width: 0px !important; --portal-rail-popover-offset: var(--portal-space-tight, 0.25rem) !important}`,
    // 2. The rail as a drawer: out of the layout and wholly off screen while closed; open while a control inside it has keyboard
    //    focus (:focus-visible: a click, a programmatic focus or a focus restored by a closing menu does not open it), or while
    //    Readmorph's data-rm-drawer attribute is set (Hermes' [ key, Readmorph's shortcut and palette command). Its foot stays at the bottom of the chat list.
    `${gate} [data-slot="global-nav"].portal-rail {position: fixed; inset-block: 0; inset-inline-start: -5rem; z-index: 40; inline-size: 5rem !important; min-inline-size: 5rem; --portal-rail-width: 5rem; background: transparent; transition: inset-inline-start 140ms ease;`
      // Hermes writes the rail's width inline (80px folded, 200 to 240px opened out), so the drawer's width is set here against it;
      // the rail's own rows size themselves from --portal-rail-width, which is 0 on the root, so the rail gets its real width back.
      + ' &[data-collapsed="false"] {inline-size: 12.5rem !important; inset-inline-start: -12.5rem; --portal-rail-width: 12.5rem}'
      + ' & > :not(.portal-rail-foot) {opacity: 0}'
      + ' & > .portal-nav-resize-handle {pointer-events: none}'
      // No More row drawn (data-rm-nav absent: every agent card closed, no agent, a row's action missing): 6px of the closed drawer stay at the
      // window edge and it opens on hover there, as before V6, so a pointer can still reach it. A margin, not a transform: a transform would
      // make the rail the containing block of its fixed-position foot and alert mark and move them off screen.
      + ' :root:not([data-rm-nav]):not([data-rm-drawer]) &:not(:hover):not(:has(:focus-visible)) {margin-inline-start: 6px}'
      // :active:focus-within keeps a drawer opened by Tab in place while a pointer press moves focus to another of its rows.
      + ' &:has(:focus-visible):not(:has(.portal-rail-foot :focus-visible)), &:active:focus-within:not(:has(.portal-rail-foot :focus-within)), :root:not([data-rm-nav]) &:hover:not(:has(.portal-rail-foot:hover)), :root[data-rm-drawer] & {inset-inline-start: 0; background: var(--portal-surface-canvas, Canvas); box-shadow: 0.5rem 0 1.75rem rgb(0 0 0 / 0.28);'
      + ' & > :not(.portal-rail-foot) {opacity: 1} & > .portal-nav-resize-handle {pointer-events: auto}}'
      // A destination Readmorph's rows already show (data-rm-nav lists the ones drawn) is left out of the drawer, unless it carries
      // Hermes' alert dot. Matched by Hermes' data-nav-spot (Market has none: by its glyph); if those names go, nothing is left out.
      + ' :root[data-rm-nav~="profiles"] & .portal-rail-group:not(.portal-rail-foot) .portal-nav-row[data-nav-spot="profiles"]:not(:has(.portal-nav-row-dot)),'
      + ' :root[data-rm-nav~="capabilities"] & .portal-rail-group:not(.portal-rail-foot) .portal-nav-row:not([data-nav-spot]):has(> .portal-nav-row-icon > svg.codicon-plug):not(:has(.portal-nav-row-dot)),'
      + ' :root[data-rm-nav~="artifacts"] & .portal-rail-group:not(.portal-rail-foot) .portal-nav-row[data-nav-spot="artifacts"]:not(:has(.portal-nav-row-dot)),'
      + ' :root[data-rm-nav~="cron"] & .portal-rail-group:not(.portal-rail-foot) .portal-nav-row[data-nav-spot="cron"]:not(:has(.portal-nav-row-dot)),'
      // Connections: Hermes marks its rail row with the spot "capabilities" (its splash spotlight), Market has none.
      + ' :root[data-rm-nav~="connections"] & .portal-rail-group:not(.portal-rail-foot) .portal-nav-row[data-nav-spot="capabilities"]:not(:has(.portal-nav-row-dot)) {display: none}'
      // The foot starts where the chat list's rows start (the list's own gutter and agent inset, which differ between themes) and
      // is as wide as those rows at the chat list's own width (Hermes' --portal-sidebar-width once the person has sized it, else its
      // default, held to its limits), with the chat list's ground, so a third or fourth row (update, sign-in) covers the list's end
      // cleanly. Its rows end 4px over the list's floor, which Hermes raises while the status bar is open (--portal-workspace-inset-bottom),
      // so the group's 3px focus margin ends on the chat frame's bottom line (V6.3: 4px lower than V6). Lower would reach the status
      // bar's band, where the bar's width (its chips) is not known to CSS: at 1024px its chips can reach under the foot.
      // Hermes' rail groups keep 3px around their rows for focus rings (padding 0.1875rem, margin -0.1875rem): the +1px is the frame's
      // stroke, the +6px those two pads, and the top rule is drawn only over the rows' own width.
      // The foot as labelled rows, drawn by Hermes the way it draws its opened-out rail (32px rows, 16px icons, labels): the rail's
      // own --nav-* values are set on the foot, so the result is the same whether the person keeps the rail folded or opened out.
      // Its labels sit 4px nearer their icons, on the sidebar's one label column (V6 NAV-08).
      + ' & .portal-rail-foot {position: fixed; --rm-foot-inset: calc(var(--portal-sidebar-gutter, 0.75rem) + var(--portal-sidebar-agent-inset, 0.25rem)); --rm-foot-rule: var(--portal-border-subtle, color-mix(in srgb, currentColor 12%, transparent)); inset-inline-start: calc(var(--rm-foot-inset) + 1px); inset-block-end: calc(var(--portal-workspace-inset-bottom, 0.375rem) + 0.25rem); inline-size: calc(clamp(var(--sessions-pane-min-width, 17.5rem), var(--portal-sidebar-width, var(--sessions-pane-width, 17.5rem)), var(--sessions-pane-max-width, 23.75rem)) - 2 * var(--rm-foot-inset) + 6px); z-index: 1; padding-block-start: calc(0.375rem + 1px); background: linear-gradient(var(--rm-foot-rule), var(--rm-foot-rule)) 0.1875rem 0 / calc(100% - 0.375rem) 1px no-repeat, var(--portal-sidebar-panel-background, var(--portal-surface-canvas, Canvas));'
      + ' --nav-p: 1; --nav-glyph-size: 16px; --nav-label-opacity: 1; --nav-label-x: -0.25rem; --nav-count-opacity: 1; --nav-unread-opacity: 0; --nav-row-radius: 6px}'
      + ' & .portal-rail-foot .portal-nav-row-label {font-size: var(--rm-sb-text, 0.8125rem)}'
      // A notice strip at the window's floor (data-butterbar) lifts the frame and the status bar by its height; the foot rides up
      // with them, so it never covers the strip or meets the bar (V6.3).
      + ' :root[data-butterbar] & .portal-rail-foot {inset-block-end: calc(var(--portal-notice-strip-height, 1.5rem) + var(--portal-workspace-inset-bottom, 0.375rem) + 0.25rem)}}',
    // 3. The chat list: its heading clears the window buttons that sat over the rail, and its end leaves room for the foot's two rows.
    `${gate} .portal-sidebar {--portal-sidebar-head-top: max(1rem, var(--window-native-top, 0px)); padding-block-end: 5.5rem}`,
    // A third footer row needs another row plus its gap and focus clearance.
    `${gate} .portal-rail:has(.portal-rail-foot > [data-slot="global-nav-update"]) ~ * .portal-sidebar {padding-block-end: 8rem}`,
    // 4. A mark at the window's edge while a destination in the closed drawer carries Hermes' alert dot. It starts at the rail,
    //    not at the document, and goes while the drawer is open (the dots themselves show then).
    `${gate}:not([data-rm-drawer]) [data-slot="global-nav"].portal-rail:has(.portal-rail-group:not(.portal-rail-foot) [data-slot="rail-alert"]):not(:hover, :focus-within)::after {content: ""; position: fixed; inset-inline-start: 0; inset-block-start: calc(50% - 0.75rem); inline-size: 3px; block-size: 1.5rem; border-start-end-radius: 2px; border-end-end-radius: 2px; background: var(--portal-status-attention, currentColor)}`,
    '@media (prefers-reduced-motion: reduce) {' + `${gate} [data-slot="global-nav"].portal-rail {transition: none}` + '}',
    // 5. Readmorph's navigation rows show only here, beside the drawer; elsewhere Hermes' rail shows them (V6 RSP-01).
    `${gate} .rm-nav[data-rm-top] {display: flex}`,
    // V6.6: while the status bar is open, the frame reaches the window's floor (4px, as at its top) instead of stopping 30px above
    // it, so the chat list, its ground and its edge run to the bottom. The columns right of the list keep the 30px for the bar (its
    // chips stay where they were), and the bar never reaches over the list: it ends at the list's edge. A notice strip lifts the
    // frame by its height, as Hermes does. Short windows, a raised keyboard and the folded bar keep Hermes' own floor.
    `${gate}:not([data-viewport-short]):not([data-virtual-keyboard=\"open\"])[data-portal-status-bar] [data-slot="layout-cover"] {margin-block-end: var(--portal-status-bar-floor, 0.25rem)}`,
    `${gate}:not([data-viewport-short]):not([data-virtual-keyboard=\"open\"])[data-portal-status-bar][data-butterbar] [data-slot="layout-cover"] {margin-block-end: calc(var(--portal-notice-strip-height, 1.5rem) + var(--portal-status-bar-floor, 0.25rem))}`,
    `${gate}:not([data-viewport-short]):not([data-virtual-keyboard=\"open\"])[data-portal-status-bar] [data-slot="layout-tree"] > [data-tree-split] > :not(:first-child) {padding-block-end: calc(var(--portal-workspace-inset-bottom) - var(--portal-status-bar-floor, 0.25rem))}`,
    `${gate}:not([data-viewport-short]):not([data-virtual-keyboard=\"open\"])[data-portal-status-bar] [data-slot="portal-status-bar"] {max-inline-size: calc(100vw - clamp(var(--sessions-pane-min-width, 17.5rem), var(--portal-sidebar-width, var(--sessions-pane-width, 17.5rem)), var(--sessions-pane-max-width, 23.75rem)) - var(--portal-workspace-inset-end, 0.375rem) - 0.75rem)}`,
    // V6.6.1: the two seams of the frame's top row (list | chat, chat | right panel) show no line at rest. Hermes draws each as
    // the 1px first span of its resize sash (portal-shell.css sets it to the divider ink at full opacity; nothing else strokes the
    // seam). The sash, its 8px grab area, cursor, keyboard focus and the hover band are untouched; the line comes back on hover,
    // on keyboard focus and while it is pressed. Nested splits (inside a column) keep theirs. Not with more contrast or forced colors.
    `@media not ((prefers-contrast: more) or (forced-colors: active)) {${gate} [data-slot="layout-tree"] > [data-tree-split] > * > [data-sash-overlap="trailing"]:not(:hover, :focus-visible, :active) > span:first-child {opacity: 0}}`,
    // V6.7.1: the frame's 1px edge only where it meets the window. Hermes insets the frame 4px from the window's top, end and
    // bottom (flush at its start), and the system draws the window's own edge there too, so those three sides showed two
    // parallel lines. The 1px stays (geometry unchanged), drawn in no color on those sides; the start side, flush with the window, keeps it.
    // (The page rules share this line: one line per frame hook in the bundle.) On a page: the chat list's column, collapsed by Hermes
    // for the route (inline display: none), is shown at the width it had beside the chat (measured below). Under an overlay
    // (data-rm-overlay): the covered layout is painted again, its columns other than the list's hidden (visibility: out of paint,
    // focus and the accessibility tree), and Hermes' page starts at the list's end.
    `${gate} [data-slot="layout-tree"] {border-block-color: transparent; border-inline-end-color: transparent} ${gate}[data-rm-page] [data-slot="layout-tree"] > [data-tree-split] > div[style*="display: none"]:has(> [data-zone-pane="sessions"]) {display: flex !important; flex: 0 0 var(--rm-list-w, var(--portal-sidebar-width, 17.5rem)); min-inline-size: var(--sessions-pane-min-width, 14.8125rem); max-inline-size: var(--sessions-pane-max-width, 22.5rem)} ${gate}[data-rm-overlay] [data-slot="layout-cover"] {content-visibility: visible} ${gate}[data-rm-overlay] [data-slot="layout-tree"] > [data-tree-split] > div:not(:has(> [data-zone-pane="sessions"])) {visibility: hidden} ${gate}[data-rm-overlay] [data-overlay-surface][data-page-surface] {inset-inline-start: var(--rm-list-end, 17.5rem) !important}`,
    // V6.14: Hermes' own Settings beside the list (data-rm-settings): general Settings, its sub-pages and an agent's pages share one
    // responsive column, Hermes' settings column (40/52/58rem by window), centred in the page's width and at least --rm-set-gap from
    // the list's edge at the card's outer edge (the cards keep Hermes' bleed: the text, header, breadcrumb and row icons sit one
    // settings inset inside it). General Settings: its column gutter (its <main>, the only one on the page); an agent's pages: the
    // stage's paddings and the same single scrollbar gutter as Settings. Count that gutter once at the trailing edge.
    `${gate}[data-rm-overlay][data-rm-settings] [data-overlay-surface][data-page-surface] {
      --rm-set-gap: clamp(1.5rem, 3.5vw, 3rem);
      --rm-set-g: max(var(--rm-set-gap), (100% - var(--portal-settings-column, 40rem)) / 2);
      --rm-set-pad: calc(var(--rm-set-g) + var(--portal-settings-inset, 1.5rem));
      --rm-set-end: calc(var(--rm-set-pad) - var(--portal-page-scrollbar-gutter, 0.5rem));
    }
    ${gate}[data-rm-overlay][data-rm-settings] [data-overlay-surface][data-page-surface] main {--portal-settings-gutter: var(--rm-set-g)}
    ${gate}[data-rm-overlay][data-rm-settings] [data-overlay-surface][data-page-surface] main > [data-slot='settings-content'] > div {padding-inline-end: var(--rm-set-end)}
    ${gate}[data-rm-overlay][data-rm-settings] [data-overlay-surface][data-page-surface] .agent-management.page-stage {--page-stage-pad-start: var(--rm-set-pad); --page-stage-pad-end: var(--rm-set-end)}
    ${gate}[data-rm-overlay][data-rm-settings] [data-overlay-surface][data-page-surface] .agent-management.page-stage > .agent-page-scroll {scrollbar-gutter: stable}`,
    // The foot (Update when shown, Notifications, Settings last) docks 8px over the list's floor.
    `${gate}:not([data-viewport-short]):not([data-virtual-keyboard=\"open\"])[data-portal-status-bar] [data-slot="global-nav"].portal-rail .portal-rail-foot {inset-block-end: calc(var(--portal-status-bar-floor, 0.25rem) + 0.5rem)}`,
    `${gate}:not([data-viewport-short]):not([data-virtual-keyboard=\"open\"])[data-portal-status-bar][data-butterbar] [data-slot="global-nav"].portal-rail .portal-rail-foot {inset-block-end: calc(var(--portal-notice-strip-height, 1.5rem) + var(--portal-status-bar-floor, 0.25rem) + 0.5rem)}`,
    // Plugins is inside Settings. Keep the footer trigger neutral until hovered or opened.
    `${gate}[data-rm-plugins][data-rm-nav] .portal-rail-foot .portal-nav-row[aria-current="page"]:not(:hover, [aria-expanded="true"]) {background-color: transparent; font-weight: inherit}`,
    // Unified only. New chat is an action. Keep Hermes' button hover, press and focus.
    `${gate} .portal-sidebar {--portal-type-ui-size: var(--rm-sb-text, 0.8125rem); --portal-sidebar-caption: var(--rm-sb-small, 0.75rem); --portal-sidebar-label-size: var(--rm-sb-small, 0.75rem); --portal-sidebar-wordmark-size: var(--rm-sb-heading, 0.9375rem); --rm-sb-new-chat: transparent; --portal-sidebar-action-pad: 0.5rem; --portal-sidebar-action-gap: 0.5rem}`,
    `${gate} .portal-sidebar .portal-new-session {background: transparent; border-radius: 9px}`,
    `@media (hover: hover) and (pointer: fine) {${gate}[data-rm-nav] .portal-sidebar .portal-new-session {--portal-row-panel: 1.875rem; --rm-sb-new-chat-h: 1.875rem} ${gate}[data-rm-nav] .portal-sidebar .portal-new-session > button {block-size: 1.875rem}}`,
    sidebarV6.details(gate+' .portal-sidebar'),
    // V6.6: New chat's icon and the header's buttons' icons 14px, like the rows under them (the buttons keep their 28px).
    `${gate} .portal-new-session-icon, ${gate} .portal-sidebar-head button > svg {inline-size: 0.875rem; block-size: 0.875rem}`,
    // A row another plugin contributes for its own page in the same slot (contract: a <button data-rm-nav-row="<id>"> with a 16px
    // icon and a label, drawn in the first group only; it hides itself while :root has no data-rm-nav). Shown only here, after
    // Readmorph's rows, with their look; Hermes' slot (.portal-agent-header-slot) is a flex column, the row a direct child of it.
    `${gate}[data-rm-nav] .portal-agent-header-slot > [data-rm-nav-row] {display: flex}`,
    // The Profile plugin keeps its registration style mounted when the device group unmounts.
    `${gate}[data-rm-nav] > head:has(> style#kullanim-takvimi-unified-row) + body .rm-nav[data-rm-top] > [data-rm-nav-row="profile-shortcut"] {display: flex}`,
    `${gate}[data-rm-nav] .portal-sidebar [data-tone="online"] > .portal-machine-status {width: 1.75rem}`,
    `${gate}[data-rm-nav] .portal-sidebar [data-tone="online"] > .portal-machine-status .portal-status-value {display: none}`,
    `${gate}[data-rm-nav] .portal-sidebar:has(.portal-agent-header-slot > button[data-rm-nav-row="profile"]) .rm-nav[data-rm-top] > [data-rm-nav-row="profile-shortcut"] {display: flex}`,
    `${gate}[data-rm-nav] .portal-sidebar:has(.rm-nav[data-rm-top] > [data-rm-nav-row="profile-shortcut"]) .portal-agent-header-slot > button[data-rm-nav-row="profile"] {display: none}`,
    '}',
    // Fine pointers: 30px row + 1px gap. Keep the touch targets taller.
    // A 14px icon plus 8px gap puts each label at the project name's text edge.
    '.rm-nav-home {display: contents}',
    // Cancel only the column gap between New chat and the list, keeping the header and sections intact.
    '.rm-nav[data-rm-top] {margin-inline: 0; margin-block-start: calc(2px - var(--portal-sidebar-actions-gap, 0px)); padding-block: 0 0.5rem}',
    '@media (hover: hover) and (pointer: fine) {.rm-nav[data-rm-top] {margin-block-start: calc(1px - var(--portal-sidebar-actions-gap, 0px))}}',
    '.rm-nav {display: none; flex-direction: column; gap: 2px; margin-inline: calc(-1 * var(--portal-sidebar-chat-title, 0px)) calc(-1 * var(--portal-sidebar-chat-end, 0px)); padding-block: 0.5rem 0.375rem}',
    ':is(.rm-nav-b, [data-rm-nav-row]) {display: flex; align-items: center; gap: 0.5rem; inline-size: 100%; min-block-size: max(2rem, var(--portal-sidebar-chat-row, 2rem)); padding: 0 0.5rem; border: 0; border-radius: 9px; background: none; color: inherit; font: 400 var(--rm-sb-text, 0.8125rem)/1.2 var(--portal-font-body, system-ui, sans-serif); letter-spacing: 0; text-align: start; cursor: pointer}',
    // Another plugin's row (see rule 5): hidden outside the unified layout; inside it, it continues Readmorph's list (same column
    // and width, directly under its last row).
    '[data-rm-nav-row] {display: none}',
    '.portal-agent-header-slot > [data-rm-nav-row] {order: 1; inline-size: auto; margin-inline: calc(-1 * var(--portal-sidebar-chat-title, 0px)) calc(-1 * var(--portal-sidebar-chat-end, 0px)); margin-block: calc(-0.375rem - var(--portal-sidebar-row-gap, 0px)) 0.375rem}',
    '.portal-agent-header-slot > [data-rm-nav-row][aria-current="page"] {background: var(--portal-sidebar-row-selected, color-mix(in srgb, currentColor 10%, transparent))}',
    '@media (hover: hover) and (pointer: fine) {.rm-nav {gap: 1px} :is(.rm-nav-b, [data-rm-nav-row]) {min-block-size: 1.875rem}}',
    '@media (forced-colors: none) and (prefers-contrast: no-preference) {.rm-nav-b:not(:hover, :focus-visible, [aria-current]) {color: color-mix(in srgb, currentColor 88%, transparent)}}',
    ':is(.rm-nav-b, [data-rm-nav-row]):hover {background: var(--portal-sidebar-hover, color-mix(in srgb, currentColor 8%, transparent))}',
    ':is(.rm-nav-b, [data-rm-nav-row]):focus-visible {outline: 2px solid var(--portal-focus-ring-color, Highlight); outline-offset: -2px}',
    '[data-rm-nav-row="profile-shortcut"][aria-current="page"], .rm-nav-b[aria-current="page"] {background: color-mix(in srgb, currentColor 10%, transparent); color: var(--portal-sidebar-row-selected-ink, inherit); font-weight: 500}',
    '@media (forced-colors: active) {.rm-nav-b[aria-current="page"] {outline: 2px solid Highlight; outline-offset: -2px}}',
    // Lists, not :is(...) before the last tag: the browser then skips them quickly for spans and svgs outside the rows.
    // Keep the 14px glyphs on the leading edge.
    '.rm-nav-b svg, [data-rm-nav-row] svg {inline-size: 0.875rem; block-size: 0.875rem; flex: none}',
    '.rm-nav-b span, [data-rm-nav-row] span {min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap}',
    '@media (forced-colors: active) {:is(.rm-nav-b, [data-rm-nav-row]) {color: ButtonText} :is(.rm-nav-b, [data-rm-nav-row]):hover {outline: 1px solid Highlight; outline-offset: -1px} :is(.rm-nav-b, [data-rm-nav-row]):focus-visible {outline-color: Highlight}}'
  ].join('\n');
  // Compact Overview: the right panel's agent header as one row (32px avatar, 15px name, status under the name), top aligned.
  const ov = ':root[data-shell="portal"] .portal-overview-agent:has(> .portal-overview-orb)';
  const overviewCSS = [
    ':root[data-shell="portal"] .portal-overview-inner:has(> .portal-overview-agent > .portal-overview-orb) {margin-block: 0 auto; gap: 1rem}',
    `${ov} {display: grid; grid-template-columns: 2rem minmax(0, 1fr); column-gap: 0.625rem; row-gap: 0.125rem; align-items: center; text-align: start}`,
    `${ov} > .portal-overview-orb {grid-row: 1 / span 2; inline-size: 2rem; block-size: 2rem; box-shadow: none}`,
    `${ov} > .portal-overview-orb > * {inline-size: 100% !important; block-size: 100% !important}`,
    `${ov} > .portal-overview-name {font-family: var(--portal-font-body); font-size: 0.9375rem; font-weight: 600; line-height: 1.25; letter-spacing: 0}`,
    `${ov} > .portal-overview-status {margin: 0; justify-self: start}`,
    // V6.1: the panel's lists on the design system's sizes, through Hermes' own Overview tokens on the pane: 28px rows (Hermes: 36px,
    // 28px with its Compact spacing, the floor kept here), 13px text (body step 14px) and 12px section labels and status line (13px).
    // Icons 16px: the rows' and the warning mark already are; the section's + and New routine glyphs were 14px.
    // Decoration without meaning goes: the avatar's gloss and drop shadows, and the count's tinted pill (the number keeps its brand
    // ink). Cards, links, status dots and words, counts, chevrons, filter chips and their pressed state stay as Hermes draws them.
    ':root[data-shell="portal"] .portal-overview {--overview-row-height: 1.75rem; --overview-section-size: 0.75rem; --portal-type-body-size: 0.8125rem}',
    ':root[data-shell="portal"] .portal-overview :is(.portal-overview-add, .portal-overview-new-routine) > svg {inline-size: 1rem; block-size: 1rem}',
    ':root[data-shell="portal"] .portal-overview :is(.portal-overview-orb, .portal-overview-orb-more) {box-shadow: none}',
    ':root[data-shell="portal"] .portal-overview .portal-overview-orb::after {content: none}',
    ':root[data-shell="portal"] .portal-overview .portal-overview-count {padding-inline: 0; background: none}'
  ].join('\n');
  const css = raw => { const v = normalize(raw); return [v.unified ? shellCSS : '', v.overview ? overviewCSS : ''].filter(Boolean).join('\n'); };
  // Rows of Readmorph's navigation list: each runs one of Hermes' documented app actions; the last opens the drawer with the rest
  // (other plugins' pages, Connections). Hermes has no action that opens the chat list itself or its Connections page (nav.messaging
  // opens another page), so neither has a row, and search is the icon in the list's own head. A row whose action this Hermes does not list (ctx.listActions) is left out, not faked.
  const set = sidebarV6.navIconSet;
  const items = [
    // Agents: the page behind the rail's robot button (Hermes' PROFILES_ROUTE), which nav.profiles opens.
    // spot: the rail destination the row stands for (Hermes' rail area ids), named in data-rm-nav while the row is drawn.
    {id: 'agents', en: 'Agents', tr: 'Ajanlar', action: 'nav.profiles', spot: 'profiles', paths: set['portal-rail-robot']},
    {id: 'market', en: 'Hermes Market', tr: 'Hermes Market', action: 'nav.capabilities', spot: 'capabilities', paths: set['codicon-plug']},
    {id: 'library', en: 'Library', tr: 'Kitaplık', action: 'nav.artifacts', spot: 'artifacts', paths: set['codicon-files']},
    {id: 'routines', en: 'Routines', tr: 'Rutinler', action: 'nav.cron', spot: 'cron', paths: set['codicon-clock']},
    // Connections: Hermes' rail row goes to its CONNECTIONS_ROUTE (/connections, the same in 1.0.0 and 1.0.2); no app action opens it,
    // so the row uses the documented host.navigate verb, and is left out when the host has none.
    {id: 'connections', en: 'Connections', tr: 'Bağlantılar', route: '/connections', spot: 'connections', paths: set['codicon-symbol-misc']},
    // V6.10 Inbox: Hermes' rail row goes to its INBOX_ROUTE (/inbox); no app action opens it (nav.messaging is Messaging), so the row
    // uses host.navigate, as Connections does.
    {id: 'inbox', en: 'Inbox', tr: 'Gelen kutusu', route: '/inbox', spot: 'inbox', paths: ['M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z', 'M4 13h3l3 3h4l3 -3h3']},
    // V6.11 Plugins: Hermes' Settings ▸ Plugins, the list of installed plugins (its own route, /settings?tab=plugins, as Hermes' model
    // settings link to it), not the Market. Search stays the icon in the list's own head.
    {id: 'plugins', en: 'Plugins', tr: 'Eklentiler', route: '/settings?tab=plugins', paths: ['M4 7h3a1 1 0 0 0 1 -1v-1a2 2 0 0 1 4 0v1a1 1 0 0 0 1 1h3a1 1 0 0 1 1 1v3a1 1 0 0 0 1 1h1a2 2 0 0 1 0 4h-1a1 1 0 0 0 -1 1v3a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-1a2 2 0 0 0 -4 0v1a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1h1a2 2 0 0 0 0 -4h-1a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1']}
  ];
  // The live part: the style sheet, the navigation row, the shortcut and the palette commands. apply(raw) is called with the
  // committed settings whenever they or the theme change; dispose() leaves nothing behind.
  function create({ctx, navigate, h, hooks, sheetId, areas, tr}) {
    const doc = globalThis.document, root = doc?.documentElement, T = (en, t) => (tr() ? t : en);
    let sheet = null, stops = [], listening = false, shown = '', pageWatch = null, held = null, sizeWatch = null, pageSwap = null, coverWatch = null;
    const watchers = new Set(), routeWatchers = new Set();
    const supported = () => !!root && typeof ctx.runAction === 'function' && typeof ctx.register === 'function';
    const drawerOpen = () => !!root?.hasAttribute('data-rm-drawer');
    const setDrawer = open => { if (!root) return; if (open) root.setAttribute('data-rm-drawer', ''); else root.removeAttribute('data-rm-drawer'); for (const tell of watchers) tell(); };
    // The drawer's width as the sheet sets it (80px, or 200px while Hermes' rail is opened out), measured from the side it is on.
    const inDrawer = e => { const wide = root.getAttribute('data-global-nav-collapsed') === 'false' ? 200 : 80, rtl = doc.dir === 'rtl' || root.getAttribute('dir') === 'rtl';
      return (rtl ? (globalThis.innerWidth ?? 0) - e.clientX : e.clientX) <= wide; };
    // Close on Escape, on a press outside the drawer, and after a button or link inside it was used: Hermes' router gives no event
    // to listen for, and picking a destination is what the drawer is for.
    // The sheet also keeps the drawer open while focus is inside the rail, and a mouse click leaves focus on the button it hit.
    // So after a pointer pick, and on Escape, focus is taken off a control that sits in the rail; a keyboard pick
    // (Enter or Space: a click with detail 0) keeps its focus, and the drawer with it, until the person moves on.
    // The rail, told from the chat list by what this sheet did to it: a <nav> that is position: fixed. No Hermes name is asked for.
    const railOf = el => { const nav = el?.closest?.('nav'); return nav && doc.defaultView?.getComputedStyle?.(nav).position === 'fixed' ? nav : null; };
    const release = () => { const el = doc.activeElement; if (el && el !== doc.body && railOf(el)) el.blur?.(); };
    const onKey = e => { if (e.key !== 'Escape') return; if (drawerOpen()) setDrawer(false); else return; release(); };
    const onDown = e => { if (drawerOpen() && !inDrawer(e) && !e.target?.closest?.('.rm-nav')) setDrawer(false); };
    // Hermes' own rail key ([) toggles its rail on window, in the capture phase, and stops the event there, so it never reaches
    // the document. This listener sits on the same window and reads, once the key has been dispatched, whether Hermes took it
    // (it prevents the default when it does: not while typing, in a menu or dialog). Then the drawer opens or closes with it, while
    // the unified layout applies; Hermes' own fold or unfold of the rail goes ahead as always.
    const win = doc?.defaultView;
    const unifiedNow = () => root?.matches?.(gate) !== false && win?.matchMedia?.('(min-width: 64rem)')?.matches !== false;
    const railTimers = new Set();
    const onRailKey = e => {
      if (e.key !== '[' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const id = setTimeout(() => {
        if (railTimers.delete(id) && e.defaultPrevented && listening && unifiedNow()) setDrawer(!drawerOpen());
      }, 0);
      railTimers.add(id);
    };
    // V6.11: while a page is open, a click (pointer or keyboard) anywhere may move Hermes' router, which fires no event: the page is
    // read again after it (one check per click, nothing else).
    const onClick = e => {
      const railPick = e.target?.closest?.('button, a') && railOf(e.target);
      if (railPick) { if (drawerOpen()) setDrawer(false); if (e.detail > 0) release(); }
      if (railPick || root?.hasAttribute('data-route-covered')) nextFrame(onRoute);
    };
    // matchMedia returns a new event target per call. Remove on the same target we subscribed to.
    let layoutMedia;
    function listen(on) {
      if (on === listening || !doc) return;
      listening = on;
      const f = on ? 'addEventListener' : 'removeEventListener';
      doc[f]('keydown', onKey, true); doc[f]('pointerdown', onDown, true); doc[f]('click', onClick);
      win?.[f]?.('keydown', onRailKey, true); win?.[f]?.('hashchange', onRoute); win?.[f]?.('popstate', onRoute);
      win?.navigation?.[f]?.('currententrychange', updateSelection);
      pageWatch?.disconnect(); pageWatch = null;
      if (on && root && globalThis.MutationObserver) { pageWatch = new globalThis.MutationObserver(syncMarket); pageWatch.observe(root, {attributes: true, attributeFilter: ['data-route-covered', 'data-sessions-docked']}); }
      if (on) layoutMedia = win?.matchMedia?.('(min-width: 64rem)');
      layoutMedia?.[f]?.('change', syncMarket);
      if (!on) {
        layoutMedia = null;
        root?.style.removeProperty('--rm-list-w');
        for (const id of railTimers) clearTimeout(id);
        railTimers.clear();
        for (const id of routeFrames) win?.cancelAnimationFrame?.(id);
        routeFrames.clear();
      }
      syncMarket();
    }
    // V6.10: a page is open (Hermes' root carries data-route-covered: a workspace page beside the chat, or a route overlay over the
    // whole layout), the chat list is mounted (one the person hid is unmounted: then nothing comes back), the window is wide, the
    // shell is the redesign and Settings is not the page (it keeps Hermes' own layout). Read on the router's own events, on apply,
    // when Hermes flips the root's page attributes or the layout cover's own (its router moves by pushState, which fires no event),
    // and when it swaps one overlay page for another. Root attributes: data-rm-page, and data-rm-overlay while an overlay is held.
    const flag = (name, want) => { if (want !== root.hasAttribute(name)) { if (want) root.setAttribute(name, ''); else root.removeAttribute(name); } };
    const listColumn = () => doc.querySelector?.('.portal-sidebar')?.closest('[data-zone-pane="sessions"]')?.parentElement || null;
    const coverOf = col => { for (let n = col?.parentElement; n && n !== doc.body; n = n.parentElement) if (n.getAttribute('data-slot') === 'layout-cover') return n; return null; };
    // V6.14 (user-approved): Settings keeps the list too, like every page: Hermes' own settings, their sub-pages, an agent's pages
    // (/settings?agentProfile=<id> and its panels) and the plugin pages. Hermes' own settings content (not a plugin's page, which
    // carries plugin=<id>: Readmorph's panel and other plugins' keep their own look) gets one column measure (data-rm-settings, below).
    // The parameters are read, not assumed.
    const hermesSettings = hash => { const m = /^#\/settings(?:\/[^?]*)?(?:\?(.*))?$/.exec(hash); if (!m) return false; try { return !new URLSearchParams(m[1] || '').get('plugin'); } catch { return false; } };
    const onPage = () => !!root.hasAttribute('data-route-covered') && !root.hasAttribute('data-rm-native') && root.getAttribute('data-shell') === 'portal'
        && win?.matchMedia?.('(min-width: 64rem)')?.matches !== false;
    // Over an overlay the cover's inert and aria-hidden are lifted and the other columns of the frame row take them instead (marked
    // data-rm-held, given back on leaving); the hidden chat stays out of reach. Leaving for Settings puts the cover's own attributes
    // back; leaving for a chat or a page leaves them to Hermes, which uncovers. The page's start follows the list's end.
    const unhold = () => { if (!held) return; const {cover, sibs} = held; held = null; sizeWatch?.disconnect(); sizeWatch = null; root.style.removeProperty('--rm-list-end');
      for (const [el, aria, wasInert] of sibs) if (el.hasAttribute('data-rm-held')) { el.removeAttribute('data-rm-held'); if (!wasInert) el.removeAttribute('inert'); if (aria === null) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', aria); }
      if (cover.isConnected && cover.getAttribute('data-route-covered') === 'true') { cover.setAttribute('inert', ''); cover.setAttribute('aria-hidden', 'true'); } };
    const hold = (col, cover) => {
      if (held && held.cover !== cover) unhold();
      if (!held) { held = {cover, sibs: []}; const measure = () => root.style.setProperty('--rm-list-end', Math.round(col.getBoundingClientRect().right) + 'px'); measure();
        if (globalThis.ResizeObserver) { sizeWatch = new globalThis.ResizeObserver(measure); sizeWatch.observe(col); } }
      cover.removeAttribute('inert'); cover.removeAttribute('aria-hidden');
      for (const el of col.parentElement.children) if (el !== col && !el.hasAttribute('data-rm-held')) { held.sibs.push([el, el.getAttribute('aria-hidden'), el.hasAttribute('inert')]); el.setAttribute('data-rm-held', ''); el.setAttribute('inert', ''); el.setAttribute('aria-hidden', 'true'); } };
    // Watches, each on one element's own attributes or children (never a subtree), only while listening: the layout cover's
    // data-route-covered, and while the root is covered the overlay layer's and its page surface's children.
    const watchCover = cover => { if (coverWatch?.cover === cover) return; coverWatch?.disconnect(); coverWatch = null; if (!cover || !globalThis.MutationObserver) return;
      coverWatch = new globalThis.MutationObserver(onRoute); coverWatch.cover = cover; coverWatch.observe(cover, {attributes: true, attributeFilter: ['data-route-covered']}); };
    const watchPages = on => { const layer = on ? doc.querySelector?.('[data-overlay-surface]')?.parentElement : null;
      if (layer && pageSwap?.layer === layer) return; pageSwap?.disconnect(); pageSwap = null; if (!layer || !globalThis.MutationObserver) return;
      pageSwap = new globalThis.MutationObserver(onRoute); pageSwap.layer = layer; pageSwap.observe(layer, {childList: true});
      for (const el of layer.children) if (el.hasAttribute('data-overlay-surface')) pageSwap.observe(el, {childList: true}); };
    const syncMarket = () => { if (!root) return;
      const col = listening ? listColumn() : null, cover = col && coverOf(col), page = !!col && !!col.parentElement && onPage();
      watchCover(listening ? cover : null); watchPages(listening && root.hasAttribute('data-route-covered'));
      // Beside a chat: the list's width, for the page to show it at.
      if (col && !page && !root.hasAttribute('data-route-covered')) { const w = Math.round(col.getBoundingClientRect().width); if (w > 0) root.style.setProperty('--rm-list-w', w + 'px'); }
      updateSelection();
      flag('data-rm-page', page);
      const overlay = page && !!cover && cover.getAttribute('data-route-covered') === 'true';
      if (overlay) hold(col, cover); else unhold(); flag('data-rm-overlay', overlay); flag('data-rm-settings', overlay && hermesSettings(win?.location?.hash || '')); };
    // A queued check from an old instance must never clear the new instance's route flags.
    const routeFrames = new Set();
    const nextFrame = fn => {
      if (!listening || !win?.requestAnimationFrame) return;
      const id = win.requestAnimationFrame(() => { if (routeFrames.delete(id) && listening) fn(); });
      routeFrames.add(id);
    };
    const onRoute = () => { if (listening) { syncMarket(); nextFrame(syncMarket); } };
    const run = id => { try { return ctx.runAction(id); } catch { return {ok: false}; } };
    const known = (() => { try { const list = ctx.listActions?.(); return Array.isArray(list) ? new Set(list.map(a => a?.id)) : null; } catch { return null; } })();
    const rows = items.filter(it => it.route ? !!navigate : (!it.action || !known || known.has(it.action)));
    // The rail destinations the rows show, on the root while a list is drawn (the sheet then leaves them out of the drawer).
    const spots = rows.map(it => it.spot).filter(Boolean).join(' ');
    // V6.7: one list, rendered by a component in Hermes' titleBar.left slot. The SDK documents titleBar.* as permanent mount points
    // (mounted on every route, parked hidden and inert in the redesign), so the list exists whether or not an agent card is open;
    // the collapse arrow folds the agent's chats only. Hermes offers no slot under New chat, so the list (one element, Readmorph's
    // own) is placed right after Hermes' New chat block of the chat list column while the unified layout applies, and goes back
    // into its own wrapper otherwise and before React removes it. It is placed again only when something that can move it
    // changes: the root's layout attributes, the column's own children (not its subtree), or the window crossing the wide width.
    const anchorSelector = '[data-slot="new-session-split"], .portal-new-session, .portal-sidebar-search-row';
    const LAYOUT_ATTRS = ['data-shell', 'data-sessions-docked', 'data-route-covered', 'data-rm-native', 'data-rm-nav', 'data-rm-page', 'data-rm-overlay'];
    // The instance whose list is placed (a re-registration mounts the new one before the old one's cleanup runs).
    let placed = null;
    // Written only when it differs, so the root watch below (which also covers data-rm-nav, for another instance's cleanup during a
    // plugin reload) does not wake itself.
    const markRows = () => { if (!root) return; const want = placed && spots && listening ? spots : null;
      if (want && root.getAttribute('data-rm-nav') !== want) root.setAttribute('data-rm-nav', want); else if (!want && root.hasAttribute('data-rm-nav')) root.removeAttribute('data-rm-nav'); };
    // Read the committed HashRouter URL, including deep links and history traversal.
    const currentRow = () => {
      const [path, query] = (win?.location?.hash || '').slice(1).split('?');
      const page = path.split('/')[1];
      if (page === 'settings') {
        const params = new URLSearchParams(query);
        if (params.get('agentProfile')) return 'agents';
        return params.get('tab') === 'plugins' || params.get('plugin') ? 'plugins' : null;
      }
      if (page === 'kullanim-takvimi-profile') return 'profile';
      if (page === 'agents') return 'agents';
      return page ? rows.find(it => it.spot === page)?.id ?? null : null;
    };
    const updateSelection = () => {
      const id = listening ? currentRow() : null;
      flag('data-rm-plugins', id === 'plugins');
      for (const update of routeWatchers) update(id);
    };
    // Keep Profile's React button mounted in its own slot. Forward only when it exists.
    const profileSource = '.portal-agent-header-slot > button[data-rm-nav-row="profile"]';
    const navRows = [{id:'profile', en:'Profile', tr:'Profil', paths:['M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0','M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2']}, ...rows];
    const Nav = () => { const [me] = hooks.useState(() => ({})), [open, setOpen] = hooks.useState(drawerOpen()), [tick, setTick] = hooks.useState(0);
      const [current, setCurrent] = hooks.useState(currentRow);
      hooks.useEffect(() => {
        routeWatchers.add(setCurrent); setCurrent(currentRow());
        return () => routeWatchers.delete(setCurrent);
      }, []);
      const list = hooks.useRef?.(null), home = hooks.useRef?.(null);
      hooks.useEffect(() => { const tell = () => setOpen(drawerOpen()); watchers.add(tell); return () => { watchers.delete(tell); }; }, []);
      // Triggers, set up once per mount and released at unmount.
      hooks.useEffect(() => {
        const bump = () => setTick(n => n + 1), MO = globalThis.MutationObserver;
        const rootWatch = MO && root ? new MO(bump) : null; rootWatch?.observe(root, {attributes: true, attributeFilter: LAYOUT_ATTRS});
        const wide = win?.matchMedia?.('(min-width: 64rem)'); wide?.addEventListener?.('change', bump);
        const columnWatch = MO ? new MO(() => { const el = list?.current; if (!el || !el.isConnected || !el.hasAttribute('data-rm-top') || !el.previousElementSibling?.matches?.(anchorSelector)) bump(); }) : null;
        me.watchColumn = col => { columnWatch?.disconnect(); if (col) columnWatch?.observe(col, {childList: true}); };
        bump(); // once the watches run, a check for anything that changed before them (another instance's cleanup during a reload)
        return () => { rootWatch?.disconnect(); columnWatch?.disconnect(); wide?.removeEventListener?.('change', bump); me.watchColumn = null; };
      }, []);
      // A focused row keeps focus when the list moves.
      const place = (el, to) => { const had = el.contains(doc.activeElement) ? doc.activeElement : null; to(el); had?.focus?.({preventScroll: true}); };
      (hooks.useLayoutEffect || hooks.useEffect)(() => {
        const el = list?.current, wrap = home?.current;
        if (!el || !wrap) return;
        const column = unifiedNow() ? doc.querySelector?.('.portal-sidebar-content') : null;
        const anchor = column && [...column.children].find(c => c.matches(anchorSelector));
        if (anchor) { if (anchor.nextElementSibling !== el) place(el, x => anchor.after(x)); el.setAttribute('data-rm-top', ''); }
        else { el.removeAttribute('data-rm-top'); if (el.parentNode !== wrap) place(el, x => wrap.appendChild(x)); }
        me.watchColumn?.(column);
        if (anchor) placed = me; else if (placed === me) placed = null; markRows();
      }, [tick]);
      // Unmount (dispose, plugin reload): the list goes back into its wrapper first, so React removes what it rendered.
      (hooks.useLayoutEffect || hooks.useEffect)(() => () => { const el = list?.current, wrap = home?.current; if (placed === me) { placed = null; markRows(); }
        if (!el) return; el.removeAttribute('data-rm-top'); if (wrap && el.parentNode !== wrap) { if (wrap.isConnected) wrap.appendChild(el); else el.remove(); } }, []);
      return h('div', {ref: home, className: 'rm-nav-home'}, h('div', {ref: list, className: 'rm-nav', role: 'group', 'aria-label': T('Navigation', 'Gezinme')}, navRows.map(it => h('button', {
      key: it.id, type: 'button', ...(it.id === 'profile' ? {'data-rm-nav-row':'profile-shortcut'} : {className:'rm-nav-b'}), 'aria-current': current === it.id ? 'page' : undefined,
      onClick: e => { e.stopPropagation(); setDrawer(false);
        if (it.id === 'profile') {
          const source = e.currentTarget?.closest('.portal-sidebar')?.querySelector(profileSource);
          if (source) source.click();
          else if (e.currentTarget?.ownerDocument?.head?.querySelector('style#kullanim-takvimi-unified-row')) navigate?.('/kullanim-takvimi-profile');
        }
        else if (it.route) { try { navigate(it.route); } catch {} } else run(it.action); nextFrame(onRoute); }
    }, h('svg', {viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true},
      ...it.paths.map((d, i) => h('path', {key: i, d}))), h('span', null, T(it.en, it.tr)))))); };
    function contribute(on) {
      for (const stop of stops.splice(0)) try { stop(); } catch {}
      if (!on) return;
      const add = c => { try { const stop = ctx.register(c); if (typeof stop === 'function') stops.push(stop); } catch {} };
      if (areas.permanent) add({id: 'unified-nav', area: areas.permanent, render: () => h(Nav)});
      if (areas.keybinds) add({id: 'unified-drawer-key', area: areas.keybinds, data: {id: 'okuma-temasi.drawer', label: T('Readmorph: show navigation', 'Readmorph: gezinmeyi göster'), category: 'Readmorph', defaults: [], run: () => setDrawer(!drawerOpen())}});
      if (areas.palette) {
        add({id: 'unified-drawer-cmd', area: areas.palette, data: {id: 'okuma-temasi.drawer', label: T('Readmorph: show navigation', 'Readmorph: gezinmeyi göster'), keywords: ['navigation', 'rail', 'drawer', 'sidebar'], run: () => setDrawer(!drawerOpen())}});
        add({id: 'unified-native-cmd', area: areas.palette, data: {id: 'okuma-temasi.native-layout', label: T('Readmorph: switch between Hermes’ layout and Unified sidebar', 'Readmorph: Hermes yerleşimi ile Tek kenar çubuğu arasında geç'), keywords: ['original', 'layout', 'rail', 'unified'],
          run: () => { setDrawer(false); if (root.hasAttribute('data-rm-native')) root.removeAttribute('data-rm-native'); else root.setAttribute('data-rm-native', ''); }}});
      }
    }
    function apply(raw) {
      const v = normalize(raw), ok = supported(), text = ok ? css({uiUnified: v.unified, uiOverview: v.overview}) : '';
      const unified = ok && v.unified, key = text + '|' + unified;
      if (key === shown) return;
      shown = key;
      if (!text) { sheet?.remove(); sheet = null; }
      else if (doc?.head) { if (!sheet) { sheet = doc.createElement('style'); sheet.id = sheetId; doc.head.appendChild(sheet); } sheet.textContent = text; }
      if (!unified) { setDrawer(false); root?.removeAttribute('data-rm-native'); }
      // Overview is CSS-only. Keep the active list, keyboard focus and commands intact.
      if (unified !== listening) { listen(unified); contribute(unified); }
      markRows();
    }
    function dispose() { shown = ''; watchers.clear(); routeWatchers.clear(); placed = null; unhold(); pageSwap?.disconnect(); pageSwap = null; coverWatch?.disconnect(); coverWatch = null; root?.removeAttribute('data-rm-page'); root?.removeAttribute('data-rm-overlay'); root?.removeAttribute('data-rm-settings'); sheet?.remove(); sheet = null; listen(false); contribute(false); setDrawer(false); markRows(); root?.removeAttribute('data-rm-native'); }
    return {apply, dispose};
  }
  return {keys, normalize, css, create, items, gate};
})();


// Hermes stores percentages. Keep exact preset values and support pixel edits in both shells.
const textBasePx=()=>globalThis.document?.documentElement?.dataset?.shell==='portal'?14:13;
const scaleFromPx=(px,base)=>+(px*100/base).toFixed(8);
const scales=new Set();
for(const base of [13,14]){
  // 0.05 px in Classic preserves its 125% (16.25 px) and 175% (22.75 px) presets.
  const ticks=base===13?20:10;
  for(let i=base*ticks*.8;i<=base*ticks*1.75;i++)scales.add(scaleFromPx(i/ticks,base));
}
const roles = ['bg', 'surface', 'text', 'muted', 'accent'];
const families = {
  "Graphite": "F5F5F3 E9E9E6 232426 4F5358 245B88 181818 2A2A2A E6E6E6 B5B5B5 95BFE8",
  "Ink": "F1F5F9 E3EAF1 1C2939 495968 205488 17212B 23313E E0EAF2 B1C0CE 8BC1EF",
  "Sand": "FAF3E5 EEE5D3 332C24 5F5446 794516 231E19 342C25 EFE5D4 C6B6A1 E8B978",
  "Sage": "EFF5EF E0EAE1 203228 485B50 1D664B 17231E 24342C DFEBE1 AFBFB3 8BD2AC",
  "Lilac": "F5F1F8 EBE3F0 312638 60526A 684A83 251F2B 332B3C ECE3F1 C1B2CB C5A9E6",
  "High Contrast": "F8FAFC EDF2F6 12181E 364047 003F70 101418 1B2229 F2F6F9 C8D5DD 9FE3EB"
};
// Current built-in themes, colors inspired by MIT- and Apache-2.0-licensed editor palettes (see README).
// Order per mode: background, card, text, secondary, heading, bold, link, inline code, accent; then the palette's red for errors.
const themes = {
  // Calm: headings and bold stay the text color; only links and code carry color (blue and amber stay apart under color blindness).
  Calm: { dark: '1B1C1F 25262A E3E3E3 A1A1AA E3E3E3 E3E3E3 8AB4F8 D9B77E 8AB4F8 F28B82', light: 'FAF9F6 F1EFEA 262626 5F5F5F 262626 262626 0B57D0 8A5A00 0B57D0 B3261E' },
  Slate: { dark: '282C34 21252B ABB2BF 959CA9 56B6C2 E5C07B C678DD 98C379 61AFEF E06C75', light: 'FAFAFA EFEFF1 383A42 62656F 016A97 855A00 A626A4 2B732A 2D62D7 CA1243' },
  Pastel: { dark: '24273A 1E2030 CAD3F5 A5ADCB ED8796 F5A97F B7BDF8 8BD5CA 8AADF4 ED8796', light: 'EFF1F5 E6E9EF 4C4F69 5C5F77 C00D34 A84200 4453CF 0B6A70 1C5EE2 D20F39' },
  // Bold takes the palette's orange, so it no longer matches the error red.
  Midnight: { dark: '1A1B26 16161E C0CAF5 8189B3 7AA2F7 FF9E64 73DACA E0AF68 BB9AF7 F7768E', light: 'E1E2E7 D0D5E3 343B58 4E5578 1F4FAF 8F4700 0A6050 6B5020 6E41AE B00F3C' },
  Ember: { dark: '282828 1D2021 EBDBB2 A89984 FE8019 FABD2F 83A598 8EC07C FE8019 FB4934', light: 'FBF1C7 F2E5BC 3C3836 665C54 AF3A03 845508 076678 346648 AF3A03 9D0006' },
  Moss: { dark: '2D353B 232A2E D3C6AA 9DA9A0 A7C080 E69875 7FBBB3 D699B6 83C092 E67E80', light: 'FDF6E3 F4F0D9 4A555C 5C6A72 4B6600 A04600 1F6A91 A33C84 2D785A F85552' },
  Velvet: { dark: '282A36 21222C F8F8F2 9EA8C7 BD93F9 FFB86C FF79C6 50FA7B BD93F9 FF5555', light: 'F8F8F2 EEEDE5 282A36 5A5F7D 6B3AC4 9A4A00 B0246F 18712F 6B3AC4 D52753' },
  Beacon: { dark: '0D1117 161B22 F0F6FC B1BAC4 F2CC60 FFFFFF 79C0FF 7EE787 58A6FF FF7B72', light: 'FFFFFF F6F8FA 0D1117 454C55 704A00 A40E26 0550AE 0F5A24 0969DA CF222E' },
  // The gray palette of the former layout plugin, listed as "Graphite". Its key differs from the earlier 'Graphite' family below,
  // which saved looks and Custom still use. Light accent and link use that palette's focus blue: its button blue reads at 3.6:1 on white.
  'Graphite Gray': { dark: '181818 212121 F5F5F5 9B9B9B 88D8FF FFCA80 FFB8F2 A0EBB4 339CFF E5484D', light: 'FFFFFF F7F7F7 1A1A1A 6F6F6F 124D72 704000 76225F 185837 0169CC C93A36' },
  // Contrast: every text color reads above 7:1 on its grounds. Dark starts at #101010, not black, so a darker sidebar tone or a dark Card still stands apart from the chat.
  Contrast: { dark: '101010 121212 FFFFFF D0D0D0 FFFFFF FFFFFF 9CDCFE FFD479 6CB6FF FF8A80', light: 'FFFFFF F2F2F2 000000 3A3A3A 000000 000000 0A3D91 5C3A00 0A3D91 8E0000' },
  // Clarity (Workspace V4): neutral grays for the grounds, text and secondary text; headings, bold, links and inline code take Velvet's
  // four text colors (fields 5-8, the same values as the Velvet line above). The accent stays the quiet blue and red is the busy red,
  // so focus rings, Save and the status colors do not change. Code comments and punctuation keep Clarity's gray (the secondary text).
  Clarity: { dark: '181818 202020 ECECEC A4A4A4 BD93F9 FFB86C FF79C6 50FA7B 9DB9E2 E47979', light: 'FDFDFD FFFFFF 242424 666666 6B3AC4 9A4A00 B0246F 18712F 2D5C99 B93C42' },
};
// Optional roles a built-in theme sets beyond its ten colors.
// Kamikodo's (family key Clarity) reading values, applied when its card is picked (Discard undoes it): system sans at Hermes' size, 1.65 lines,
// 1.15em paragraphs (17.7px at the default size), prose lines at Readmorph's 75 characters (Wide). Only a fresh pick of the card
// takes these: a stored look keeps the width it stored ('max' included), and a stored look without one never falls back to this.
const clarityReading = { bodyFont: 'system', lineHeight: 1.65, paragraphEm: 1.15, lineWidthCh: 75 };
// Kamikodo's conversation type, beyond the Typography tab's own fields. The body stays Hermes' own conversation size (15.4px at
// Hermes' default Text size: 14px x 1.1), so no size is stored in a look and none can follow the user into another theme. Headings
// are shares of that size: 26 / 24 / 20px at the default (h4 at the body size), and Text size moves them with the body. Regular
// text is 400, headings and bold 600. Not a setting: it belongs to the family, like its colors.
const kamikodoType = { headingScale: [1.69, 1.56, 1.3, 1], weight: 400, strong: 600 };
const themeExtras = { Clarity: { dark: { sidebar: '#161616' }, light: { sidebar: '#F7F7F7' } } };
// The listed themes, in card order. Pastel, Moss and Contrast left the list; their palettes stay above, so applied and saved themes that use them keep loading.
const themeNames = ['Calm','Beacon','Slate','Velvet','Midnight','Ember','Graphite Gray','Clarity'];
const retiredThemes = ['Pastel','Moss','Contrast'];
// The name a card, the Hermes theme label and notices show. The stored family key never changes: 'Clarity' is shown as Kamikodo.
const themeLabel = family => family === 'Graphite Gray' ? 'Graphite' : family === 'Clarity' ? 'Kamikodo' : family;
const paletteOf = codes => {
  const [bg,surface,text,muted,heading,label,link,inlineCode,accent,red] = codes.split(' ').map(c=>'#'+c);
  // Highlight, selection and focus derive from the accent; errors use the palette's red, moved only as far as 4.5:1 needs.
  return {bg,surface,text,muted,accent,textRoles:{heading,label,link,inlineCode},error:fixInkOn(red,[bg,surface])};
};
function themePart(family, side) { return {...paletteOf(themes[family][side]), ...themeExtras[family]?.[side]}; }
// Colors a built-in theme shipped with earlier. When a theme's colors change, its old line goes here with both sides written out
// (the unchanged side as it was that day), so a later change to that side does not stop old records from being recognized.
// applied records from before the `builtIn` mark hold a copy of the palette and are recognized by it.
const formerThemes = { Midnight: [{ dark: '1A1B26 16161E C0CAF5 8189B3 7AA2F7 F7768E 73DACA E0AF68 BB9AF7 F7768E', light: 'E1E2E7 D0D5E3 343B58 4E5578 1F4FAF B00F3C 0A6050 6B5020 6E41AE B00F3C' }], Beacon: [{ dark: '0D1117 161B22 F0F6FC B1BAC4 F2CC60 FF8E85 79C0FF 7EE787 58A6FF FF7B72', light: 'FFFFFF F6F8FA 0D1117 454C55 704A00 A40E26 0550AE 0F5A24 0969DA CF222E' }] };
// The draft of the applied record. A built-in theme the user did not edit follows the theme to its current colors. Records say so with `builtIn`;
// a record from before that mark counts only while it holds a former palette exactly and no saved theme has those colors. Any other record keeps its colors.
// JSON with object keys sorted: two values that differ only in key order give the same text.
const stableJSON=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(n=>[n,x[n]])):x);
const unifiedRanges={radius:[0,28],borderWidth:[0,5],borderOpacity:[0,100],shadowBlur:[0,30],shadowOpacity:[0,100,5],shadowDistance:[0,20],inner:[4,30],outer:[8,40],scrollWidth:[2,16],scrollOpacity:[10,100,5],scrollRadius:[0,12],sbRadius:[0,12],sbFontSize:[11,16]};
// Settings of the Reading and Accessibility tabs, which are gone. A stored record may still carry them: they are dropped on
// reading, never refused, so an applied look, the saved themes and a look file from an older Readmorph keep loading. Nothing is
// written back on load; the next Save stores the record without them. An older Readmorph reads such a record as these switches off.
const retiredUnifiedKeys=['nav','focus','ruler','rulerPos','systemColors','highContrast','reduceMotion','announce'];
const withoutRetiredUnified=rec=>dataObject(rec?.unified)&&retiredUnifiedKeys.some(k=>Object.hasOwn(rec.unified,k))?{...rec,unified:Object.fromEntries(Object.entries(rec.unified).filter(([k])=>!retiredUnifiedKeys.includes(k)))}:rec;
const dataObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.prototype.toString.call(v)==='[object Object]';
function normalizeUnified(raw){
  if(raw===undefined)return {};
  if(!dataObject(raw))throw Error('unified');
  const result={};
  for(const [k,v] of Object.entries(raw)){
    if(retiredUnifiedKeys.includes(k))continue;
    let valid=false;
    if(Object.hasOwn(unifiedRanges,k)){const [lo,hi,step=1]=unifiedRanges[k];valid=Number.isInteger(v)&&v>=lo&&v<=hi&&(v-lo)%step===0;}
    else if(['borderColor','scrollThumb','scrollTrack'].includes(k))valid=hex(v);
    else if(k==='scrollVisibility')valid=['always','hover','scroll'].includes(v);
    else if(k==='sbDensity')valid=['default','compact'].includes(v);
    else if(['trackVisible','sbOn','sbStatus','sbHideCounts','sbHideWorking','sbSections','sbNavIcons','uiUnified','uiOverview'].includes(k))valid=typeof v==='boolean';
    if(!valid)throw Error('unified');result[k]=v;
  }
  return result;
}
function appliedDraft(record, savedRows = []) {
  const d = readDraft(record?.draft), t = themes[d?.family];
  if (!t) return d;
  const same = (a, b) => stableJSON(a) === stableJSON(b);
  const former = () => (formerThemes[d.family] ?? []).some(f => ['light','dark'].every(s => same(d[s], paletteOf(f[s] ?? t[s]))))
    && !savedRows.some(r => r.draft.family === d.family && same([r.draft.light,r.draft.dark], [d.light,d.dark]));
  return (Object.hasOwn(record,'builtIn') ? record.builtIn === true : former()) ? {...d, light:themePart(d.family,'light'), dark:themePart(d.family,'dark')} : d;
}
const codexSwatches = 'F7F7F7 EAEAEA 222224 545456 225EA0 19191A 302F35 E5E5E9 A1A1A8 8CD2F2';
// Earlier families stay valid so saved and applied looks keep loading with their own colors.
const familyNames = [...themeNames, ...retiredThemes, ...Object.keys(families), yaziRenkleri.guide.family,'Codex'];
const presetNames = ['Current', ...familyNames];
function preset(family, scale=110, mode='system') {
  const common = {family,scale,mode,
    readingLayout:okumaDuzeni.normalize(),codexStyle:codexBicimi.defaultValue};
  // Hermes' own theme starts at the Wide line width too, applied as a type-only rule.
  if (family === 'Current') return {...common,typeLayout:{lineWidth:true}};
  if (themes[family]) return {...common,...(family==='Clarity'?{readingLayout:okumaDuzeni.normalize(clarityReading)}:{}),light:themePart(family,'light'),dark:themePart(family,'dark')};
  const codes = (family==='Codex'?codexSwatches:families[family])?.split(' ');
  const part = (side, offset) => {
    const base = family === yaziRenkleri.guide.family ? yaziRenkleri.guide[side] :
      Object.fromEntries(roles.map((r,i)=>[r,'#'+codes[offset+i]]));
    const p={...base, textRoles:yaziRenkleri.defaults(family, side)};
    if(family==='Codex' && side==='dark')return {...p,highlight:'#29394D',selection:'#385A85',focus:'#6EA9E7',error:'#F19A8E'};
    return p;
  };
  return {...common,light:part('light',0),dark:part('dark',5)};
}

// Read old family keys without writing to storage or translating custom record names.
const oldFamilies = new Map(Object.entries({Grafit:'Graphite', Mürekkep:'Ink', Kum:'Sand', Adaçayı:'Sage',
  Leylak:'Lilac', 'Yüksek ayrım':'High Contrast', 'Okuma Rehberi':'Reading Guide'}));
function readDraft(d) {
  if(!storedDraftFieldsOK(d))return undefined;
  d=withoutRetiredUnified(d);
  const family = oldFamilies.get(d?.family) ?? d?.family ?? 'Graphite';
  // Hermes' own theme has no palette to repair, but its reading layout is filled in like every other family's.
  if (d && family === 'Current') return {...d, readingLayout:okumaDuzeni.normalize(d.readingLayout ?? {lineWidthCh:65})};
  if (!d || !familyNames.includes(family)) return d;
  const part = side => {
    const p = d[side];
    // A current theme's record without the error role takes the theme's red (moved only if its own surfaces need it), so it reads like one saved today.
    if (p && themes[family]) return p.error ? p : {...p, error:fixInkOn(themePart(family,side).error,[p.bg,p.surface].filter(hex))};
    // Only the earlier families ever stored palettes without text roles.
    if (!p || Object.hasOwn(p,'textRoles')) return p;
    const textRoles = yaziRenkleri.defaults(family, side);
    for (const e of yaziRenkleri.validate({...p,textRoles}).errors) {
      if (e.kind === 'contrast' && Object.hasOwn(textRoles,e.field)) textRoles[e.field] = e.field === 'link' ? p.accent : p.text;
    }
    return {...p,textRoles};
  };
  return {...d, family, light:part('light'), dark:part('dark'),
    // Records from before reading layout existed were migrated at 65ch; keep them there.
    readingLayout:okumaDuzeni.normalize(d.readingLayout ?? {lineWidthCh:65}), codexStyle:d.codexStyle === true};
}
const graphite = (scale=110, mode='system')=>preset('Graphite',scale,mode);
const hex = v => typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v);
const rgbaColor=v=>hex(v)||(typeof v==='string'&&/^#[\da-f]{8}$/i.test(v));
// Only CSS overlays, never theme seeds or derived inks, accept transparency.
const alphaRole=k=>['highlight','tableStripe','tableLine'].includes(k);
const roleHex=(k,v)=>alphaRole(k)?rgbaColor(v):hex(v);
const alphaByte=c=>c.length===9?parseInt(c.slice(7),16):255;
const rgbaHex=([r,g,b,a=255])=>'#'+(a===255?[r,g,b]:[r,g,b,a]).map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
function contrast(a, b) {
  if(!(hex(b)||Array.isArray(b))||!(rgbaColor(a)||Array.isArray(a)))return NaN;
  if(typeof a==='string'&&a.length===9)a=blend(a,b,alphaByte(a)/255).map(Math.round);
  const luminance = color => (Array.isArray(color)?color:rgbChannels(color)).reduce((sum, byte, i) => {
    const s = byte / 255;
    return sum + [0.2126, 0.7152, 0.0722][i] * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
  }, 0);
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const rgbChannels=c=>Array.isArray(c)?c:c.slice(1,7).match(/../g).map(v=>parseInt(v,16));
const blend=(fg,bg,a)=>{const base=rgbChannels(bg);return rgbChannels(fg).map((v,i)=>a*v+(1-a)*base[i]);};
// Is this ground on the dark side? One formula for every place that decides it.
const isDark=c=>{const [r,g,b]=rgbChannels(c).map(v=>v/255);return .2126*r+.7152*g+.0722*b<=.5;};
// The same names the color list shows (panel colorRoles), so a message points at the field the user sees.
const fieldNames = { bg: 'Background', surface: 'Card', text: 'Text', muted: 'Secondary', accent: 'Accent' };
function shapeProblem(d, forApply=false, text=s=>s) {
  try{normalizeUnified(d?.unified);}catch{return text('Layout')+': '+text('enter a valid value.');}
  if (!d || !scales.has(d.scale) || !['system','light','dark'].includes(d.mode)) return text('Invalid chat scale or appearance mode.');
  if(d.family==='Current'&&['light','dark'].some(s=>d[s]!=null&&!hex(d[s]?.textRoles?.label)))return text('Bold')+': '+text('enter a #RRGGBB color.');
  for (const side of d.family==='Current' ? [] : ['light','dark']) {
    const p = d[side], name = side === 'light' ? 'Light' : 'Dark';
    for (const k of roles) if (!hex(p?.[k])) return `${text(name)} · ${text(fieldNames[k])}: ${text('enter a #RRGGBB color.')}`;
    for(const [k,label] of [['selection','Selection'],['highlight','Highlight'],['sidebar','Sidebar'],['tableLine','Table lines'],['tableStripe','Table rows']])if(Object.hasOwn(p,k)&&!roleHex(k,p[k]))return `${text(name)} · ${text(label)}: ${text('Enter a valid color.')}`;
    const err = yaziRenkleri.validate(p).errors.find(e => forApply || e.kind === 'format');
    if (err?.kind==='format') return `${text(name)} · ${text(fieldNames[err.field]??yaziRenkleri.fields[err.field]??({focus:'Focus',error:'Errors',success:'Success'})[err.field])}: ${text('enter an opaque #RRGGBB color.')}`;
    if (err) return `${name} · ${err.message}` + (err.kind === 'contrast' ? ` (${err.ratio.toFixed(2)}:1)` : '');
  }
  for (const [k, v] of Object.entries(okumaDuzeni.normalize(d.readingLayout))) {
    // The panel's own names, so the message points at a row the user can see.
    if (d.readingLayout?.[k] !== v) return `${text(({lineHeight:'Line spacing',lineWidthCh:'Line width',paragraphEm:'Paragraph gap',bodyFont:'Font',codeFont:'Code font',spacing:'Spacing',codeSize:'Code size',ligatures:'Ligatures'})[k]??okumaDuzeni.controls[k].label)}: ${text('enter a valid value.')}`;
  }
  // Absent means code colors from the theme; the only stored value is false (Hermes' own code colors).
  if(Object.hasOwn(d,'codeColors')&&d.codeColors!==false)return text('Code colors')+': '+text('enter a valid value.');
  // The earlier sans, mono, base and leading fields no longer reach the theme, so they are not checked; old records keep loading.
  if(!presetNames.includes(d.family??'Graphite'))return text('Invalid family.');
  return '';
}
// Where chat text is judged: the seeds as given (Hermes paints the sidebar with one unmixed) and the mixed chat background and card it paints (hostPaint's --ui-bg-chrome and --ui-bg-editor).
const textGrounds=p=>{const dark=isDark(p.bg);return [p.bg,p.surface,mixHex(dark?'#0D0D0E':'#F3F3F3',p.bg,dark?.74:.92),codeCardBg(p)];};
// The readability rules problem() (Apply) and readabilityIssues() (Fix all) both judge by.
const textLow=p=>textGrounds(p).some(bg=>contrast(blend(p.text,bg,.94),bg)<4.5);
// A set Highlight replaces the accent mix on screen: only the painted one is judged.
const rowLow=p=>!rgbaColor(p.highlight)&&contrast(p.text,blend(p.accent,p.surface,.08))<4.5;
const overlayRatio=(ink,fill,ground)=>hex(fill)?contrast(ink,fill):rgbaColor(fill)&&hex(ground)?contrast(ink,blend(fill,ground,alphaByte(fill)/255).map(Math.round)):NaN;
const groundLow=(p,k,ground=chatGround(p),ink=p.text)=>overlayRatio(ink,p[k],ground)<4.5;
function problem(d) {
  const invalid=shapeProblem(d,true);if(invalid || d.family==='Current')return invalid;
  for(const side of ['light','dark']){const p=d[side],name=side==='light'?'Light':'Dark';
    if(textLow(p))return `${name}: rendered chat text contrast is below 4.5:1. Change the text or surface color.`;
    if(rowLow(p))return `${name}: highlighted row contrast is below 4.5:1. Change the text, accent or card color.`;
    const paint=palettePaint(p,d.family,side);
    if(groundLow(p,'highlight',paint.ground))return `${name}: highlight contrast is below 4.5:1.`;
    if(groundLow(p,'sidebar'))return `${name}: sidebar contrast is below 4.5:1. Change the text or sidebar color.`;
    if(groundLow(p,'tableStripe',paint.ground,paint.rowInk))return `${name}: table row contrast is below 4.5:1. Change the text or table rows color.`;
  }
  return '';
}
// Hermes fills loading boxes, hovered rows and the selected ⌘K row with `accent`: a faint step from the background, never the palette accent,
// and only as strong as lets the ⌘K match color (midground) still read at 4.5:1 on it; if no step toward the text does, it steps away from the text instead.
// The palette's accent stays on primary (buttons), ring (focus) and composerRing (composer border).
const softFill=p=>{const mark=p.selection??p.accent,tones=[p.text,legibleInk(p.text)].flatMap(to=>[.1,.08,.06,.05,.04].map(t=>mixHex(p.bg,to,t)));return tones.find(c=>contrast(mark,c)>=4.5)??tones[4];};
// Hermes paints the sidebar seed exactly as given (the chat background is mixed 74% / 92% with its neutral chrome). The sidebar gets the Card color,
// unless Card sits within 8/255 of that painted chat background: then one tone (12/255) darker than the chat, or lighter when there is no room below.
// A chosen Sidebar is painted exactly, also lighter than the chat; without one the tone below stays as it was.
function sidebarTone(p) {
  if (hex(p.sidebar)) return p.sidebar;
  const dark=isDark(p.bg), chat=rgbChannels(mixHex(dark?'#0D0D0E':'#F3F3F3',p.bg,dark?.74:.92));
  // On the dark side the sidebar is never lighter than the chat; a lighter Card gives way to one tone (12/255) darker than the chat.
  const lum=c=>{const [a,b2,c2]=rgbChannels(c);return .2126*a+.7152*b2+.0722*c2;};
  if (dark && lum(p.surface)>.2126*chat[0]+.7152*chat[1]+.0722*chat[2] && Math.min(...chat)>=12) return '#'+chat.map(v=>(v-12).toString(16).padStart(2,'0')).join('').toUpperCase();
  if (Math.max(...rgbChannels(p.surface).map((v,i)=>Math.abs(v-chat[i])))>=8) return p.surface;
  const step=Math.min(...chat)>=12?-12:12;
  return '#'+chat.map(v=>Math.min(255,v+step).toString(16).padStart(2,'0')).join('').toUpperCase();
}
function colors(p) {
  const ink = legibleInk(p.accent);
  const danger = p.error || ['#AD2137','#FFADB9'].find(c=>[p.bg,p.surface].every(bg=>contrast(c,bg)>=4.5)) || p.accent;
  const dangerInk=legibleInk(danger);
  return { background:p.bg, foreground:p.text, card:p.surface, cardForeground:p.text,
    muted:p.surface, mutedForeground:p.muted, popover:p.surface, popoverForeground:p.text,
    primary:p.accent, primaryForeground:ink, secondary:p.surface, secondaryForeground:p.text,
    accent:softFill(p), accentForeground:p.text, border:p.muted, input:p.muted, ring:p.focus??p.accent,
    midground:p.selection??p.accent, midgroundForeground:p.selection?legibleInk(p.selection):ink, composerRing:p.focus??p.accent,
    destructive:danger, destructiveForeground:dangerInk, sidebarBackground:sidebarTone(p),
    sidebarBorder:p.muted, userBubble:p.surface, userBubbleBorder:p.muted };
}
const cleanName=n=>typeof n==='string' && !/[\u0000-\u001f\u007f]/u.test(n) ? n.trim().normalize('NFC') : '';
// Same name under the Turkish rule (İ/i, I/ı) or the general one (LIGHT/light): either way the user sees one name.
const sameName=(a,b)=>a.toLowerCase()===b.toLowerCase()||a.toLocaleLowerCase('tr')===b.toLocaleLowerCase('tr');
const dataKeys=(v,keys)=>dataObject(v)&&Object.keys(v).every(k=>keys.includes(k));
const draftFields=['family','mode','scale','light','dark','readingLayout','codexStyle','typeLayout','codeColors','unified'];
const paletteFields=[...roles,'textRoles','error','success','focus','selection','highlight','sidebar','tableLine','tableStripe'];
const validFlags=(v,keys)=>dataKeys(v,keys)&&Object.values(v).every(x=>typeof x==='boolean');
const layoutRecordOK=l=>validFlags(l,Object.keys(layoutDefaults));
function storedDraftFieldsOK(d){
  if(!dataKeys(d,[...draftFields,'sans','mono','base','leading']))return false;
  if(Object.hasOwn(d,'family')&&typeof d.family!=='string'||Object.hasOwn(d,'codexStyle')&&typeof d.codexStyle!=='boolean')return false;
  if(Object.hasOwn(d,'typeLayout')&&!validFlags(d.typeLayout,['lineWidth','paragraph']))return false;
  if(Object.hasOwn(d,'readingLayout')){const l=d.readingLayout;if(!dataObject(l))return false;
    const normalized=okumaDuzeni.normalize(l);if(!Object.entries(l).every(([k,v])=>Object.hasOwn(normalized,k)&&normalized[k]===v))return false;}
  for(const s of ['light','dark'])if(Object.hasOwn(d,s)){
    const p=d[s];if(!dataKeys(p,d.family==='Current'?['textRoles']:paletteFields))return false;
    if(!Object.entries(p).every(([k,v])=>k==='textRoles'?dataKeys(v,d.family==='Current'?['label']:Object.keys(yaziRenkleri.fields))&&Object.values(v).every(hex):roleHex(k,v)))return false;
  }
  try{normalizeUnified(d.unified);return true;}catch{return false;}
}
function validAppearanceRecord(key,r){
  if(key==='geri')return dataKeys(r,['before','last','off'])&&[r.before,r.last].every(a=>dataKeys(a,['theme','mode','scale'])&&appearanceOK(a))&&(!Object.hasOwn(r,'off')||typeof r.off==='boolean');
  if(key==='current-type')return dataKeys(r,['theme','layout','bold','explicit','unified'])&&typeof r.theme==='string'&&storedDraftFieldsOK({readingLayout:r.layout,...(r.explicit===undefined?{}:{typeLayout:r.explicit}),unified:r.unified})&&(r.bold===undefined||dataKeys(r.bold,['light','dark'])&&Object.values(r.bold).every(hex));
  return key==='uygulanan'&&dataKeys(r,['slot','draft','builtIn','inheritedType','native'])&&['a','b'].includes(r.slot)&&(!Object.hasOwn(r,'builtIn')||typeof r.builtIn==='boolean')&&[r.inheritedType,r.native].every(v=>v===undefined||dataObject(v))&&!shapeProblem(readDraft(r.draft))&&r.draft.family!=='Current';
}

function readRecords(raw){
  const rows=[],conflicts=[];let damaged=!Array.isArray(raw);
  for(const [at,r] of (Array.isArray(raw)?raw:[]).entries()){
    if(!sound(r)){damaged=true;continue;}
    const name=cleanName(r.name),draft=readDraft(r.draft);
    if(rows.some(item=>sameName(item.name,name))){conflicts.push({at,name,raw:r});continue;}
    rows.push({name,draft,...(r.id === undefined ? {} : {id:r.id}),...(r.layout?{layout:normalizeLayout(r.layout)}:{})});
  }
  return {rows,damaged,conflicts};
}
function saveRecord(records,n,draft,action){
  const name=cleanName(n),rows=[...records];
  if(!name||shapeProblem(draft))return {rows,error:'Enter a name and complete all color fields.'};
  const i=rows.findIndex(r=>sameName(r.name,name));
  if(i<0)rows.push({name,draft});
  else if(action==='copy'){
    let k=2;
    while(rows.some(r=>sameName(r.name,`${name} (${k})`)))k++;
    rows.push({name:`${name} (${k})`,draft});
  }
  else return {rows,collision:true};
  return {rows};
}
// Works on the raw list so a delete never rewrites or drops records this version skipped as damaged.
// Only the record the list shows (readRecords' pick: the first valid one with that name) is touched; a hidden record with the same name stays as it is.
function sound(r){return dataKeys(r,['id','name','draft','layout'])&&!!cleanName(r.name)&&(r.id===undefined||typeof r.id==='string'&&!!r.id)&&(!Object.hasOwn(r,'layout')||layoutRecordOK(r.layout))&&!shapeProblem(readDraft(r.draft));}
const shownAt=(raw,name)=>raw.findIndex(r=>sound(r)&&sameName(cleanName(r.name),name));
function removeRecord(raw,name){if(!Array.isArray(raw))return [];const at=shownAt(raw,name);return raw.filter((_,i)=>i!==at);}
// Where removeRecord takes the shown record from, so Undo can put the same object back there.
const recordAt=(raw,name)=>Array.isArray(raw)?shownAt(raw,name):-1;
// Only rows no version of this panel can read go; a valid record hidden behind one of the same name is kept.
// Unknown schema/fields may belong to a newer plugin. Never clean those up.
const keepRow=r=>sound(r)||dataObject(r)&&(!dataKeys(r,['id','name','draft','layout'])||dataObject(r.draft)&&!storedDraftFieldsOK(r.draft)||dataObject(r.layout)&&!dataKeys(r.layout,Object.keys(layoutDefaults)));
const removeDamaged=raw=>Array.isArray(raw)?raw.filter(keepRow):[];
const hasDamaged=raw=>Array.isArray(raw)&&!raw.every(keepRow);
const appearanceOK=a=>!!a && typeof a.theme==='string' && ['system','light','dark'].includes(a.mode) && scales.has(a.scale);
function restorable(current,ledger,available){const r={};if(!appearanceOK(ledger?.before)||!appearanceOK(ledger?.last))return r;for(const k of ['theme','mode','scale'])if(current[k]===ledger.last[k] && (k!=='theme'||!available||available.includes(ledger.before[k])))r[k]=ledger.before[k];return r;}
const previewRoot = '[data-okuma-preview]';

const legibleInk=c=>contrast(c,'#FFFFFF')>=contrast(c,'#000000')?'#FFFFFF':'#000000';
const highlightColor=p=>p.highlight??mixHex(p.surface,p.accent,.08);
// Table rows: the color the list shows when none is chosen; the chat paints the same 5% of the text color over its own ground.
const stripeColor=p=>p.tableStripe??mixHex(p.bg,p.text,.05);
// The chosen Table lines color, or the solid tone the theme's line (30% of the text color) shows on the chat ground,
// so saving the shown default leaves the line as it was. The ground is hostPaint's --dt-background; fixed Graphite dark: #E6EAF0 cells on #181818.
const chatGround=p=>isDark(p.bg)?mixHex('#0D0D0E',p.bg,.74):mixHex('#F3F3F3',p.bg,.92);
const tableLineColor=(p,fixedDark)=>p.tableLine??(fixedDark?mixHex('#181818','#E6EAF0',.3):mixHex(chatGround(p),p.text,.3));
const textScope = root => `${root} [data-chat-surface] :is([data-slot="aui_assistant-message-content"] .aui-md.prose, [data-slot="aui_user-message-text"])`;
// B10: Hermes' prose gives kbd a fixed near-black ink (unreadable on dark); it takes the text color instead, its keycap tinted from that color.
// A task item shows its checkbox, not a bullet; the list keeps its indent so mixed lists stay aligned.
const kbdTaskCSS = root => `${root} [data-chat-surface] .aui-md kbd:not(pre *) {color:inherit;background:color-mix(in srgb, currentColor 10%, transparent);border:.07em solid color-mix(in srgb, currentColor 65%, transparent);border-bottom-width:.14em;border-radius:.3em;box-shadow:none;padding:.05em .4em}
${root} [data-chat-surface] .aui-md li.task-list-item {list-style:none}\n`;
// The former Codex theme's fixed colors belong to the untouched Graphite palette only; each mode is judged on its own.
const fixedGraphite = (d, side) => { const p = d[side], g = d.family === 'Graphite Gray' && themePart('Graphite Gray', side);
  return !!g && [...roles,'error'].every(k => p[k] === g[k]) && Object.keys(g.textRoles).every(k => p.textRoles?.[k] === g.textRoles[k]) && !['highlight','selection','focus'].some(k => k in p); };
// side: 'light' or 'dark' when that mode shows the fixed Graphite colors; their selection tone replaces the solid one and dark keeps its own table colors.
// A theme's own text-role rules are var() colors in the plugin's layer sheet (textLayerCSS); the theme sets the vars. The preview keeps its rules inline.
const layerVar = k => `--rt-yr-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}`;
const layerVars = Object.fromEntries([...Object.keys(yaziRenkleri.fields), 'surface'].map(k => [k, `var(${layerVar(k)})`]));
const textLayer = (root, p, own) => own ? `${root} {${Object.entries({...yaziRenkleri.colorsOf(p.textRoles), surface:p.surface}).map(([k, v]) => `${layerVar(k)}:${v}`).join(';')}}` : yaziRenkleri.css(textScope(root), p.textRoles);
const textCSS = (root, p, side, own) => textLayer(root, p, own)+'\n'+renkEkleri.css(root, p, textScope(root), !own)+(side==='dark'?'':'\n'+renkEkleri.tables(root, p))+`\n${root} [data-chat-surface] pre code {color:${p.textRoles.inlineCode}}\n${root} [data-chat-surface] :is(mark,[data-highlighted]) {background:${highlightColor(p)};color:${p.text}}\n`+`\n${root} [data-chat-surface] blockquote:not(pre *) {color:${p.muted}}\n`+kbdTaskCSS(root)
  // A stripe on an alert box's left in the color Hermes gives that alert's title (each kind has its own light and dark tint).
  +`${root} [data-chat-surface] [data-slot="aui_markdown-alert"] {position:relative;overflow:hidden;padding-inline-start:calc(0.75rem + 0.3em)}\n${root} [data-chat-surface] [data-slot="aui_markdown-alert"] > :first-child::before {content:"";position:absolute;inset-block:0;inset-inline-start:0;width:0.3em;background:currentColor}\n`
  // The user's bubble is the chat ground with a share of the text color, so it stands apart on every palette (Hermes' own mix lands on the ground on some). Fixed Graphite's rule below comes later and wins.
  +`${root} [data-slot='aui_user-message-root'] [data-slot='aui_user-bubble-actions'] {--dt-user-bubble: color-mix(in srgb, color-mix(in srgb, ${p.text} ${isDark(p.bg)?10:8}%, var(--ui-chat-surface-background)) var(--user-bubble-keep, 100%), transparent)}\n`
  +(side?graphiteRenkleri.chat(root, side, p.textRoles.heading, p.tableLine, p.tableStripe):`${root} {--rt-sel-bg:${p.selection??p.accent};--rt-sel-ink:${legibleInk(p.selection??p.accent)}}`);
// The chat's selection, from --rt-sel-bg/--rt-sel-ink. One rule for both sides: a ::selection rule is tried on every element at each
// style recalc, so two cost twice. :is(.dark, :not(.dark)) keeps the specificity the per-side rules had. A fixed Graphite side
// keeps its own rule (graphite-colors.js), so then only the other side gets one.
const selectionCSS = d => { const g = side => fixedGraphite(d, side), rule = root => `${root} [data-chat-surface] ::selection {background:var(--rt-sel-bg);color:var(--rt-sel-ink)}`;
  return !g('light') && !g('dark') ? rule(':scope:is(.dark, :not(.dark))') : !g('light') ? rule(':scope:not(.dark)') : !g('dark') ? rule(':scope.dark') : ''; };
const sideCSS = (root, d, side, wholeApp) => { const p=d[side],fixed = fixedGraphite(d, side) && side;
  let css=(wholeApp?`${root} [data-slot="aui_assistant-message-content"] .aui-md p:not(blockquote p) {color:${p.text}}\n`:'') + textCSS(root, d.codeColors===false?{...p,codeColors:false}:p, fixed, wholeApp) + (fixed && wholeApp ? '\n' + graphiteRenkleri.app(root, side, p.sidebar) : '');
  // The table and pinned cell share an opaque underlay; the chosen stripe paints once on each.
  if(p.tableStripe?.length===9){const {ground,rowInk}=palettePaint(p,d.family,side),table=`${root} [data-chat-surface] .aui-md-table`;
    css+=`\n${table} table {--rt-stripe-ground:${ground};background-color:${ground}}\n${table} tbody td {color:${rowInk}}`;}
  return css;
};
// Kamikodo's list items sit 0.25em apart (as Calm's do), so a list reads as one block between its 1.15em paragraphs.
const layoutCSS = (root, d) => okumaDuzeni.css(root, d.readingLayout, false, d.family === 'Clarity' ? {...kamikodoType, listGapEm: 0.25} : {}) + '\n' + codexBicimi.css(root, d.codexStyle);
const boldCSS=(root,color)=>hex(color)?`${root} [data-chat-surface] .aui-md.prose :is(strong, b, span[data-streamdown="strong"]):not(pre *) {color:${color} !important}`:'';
// The layout groups (ten, plus Chat scrollbar) are one setting for every theme, not part of a look.
const layoutGroups = duzen.groups, layoutDefaults = duzen.defaults, normalizeLayout = duzen.normalize;
const groupsCSS = (scope, value, inks) => [duzen.css(scope, value, inks), tabloKod.css(scope, duzen.normalize(value))].filter(Boolean).join('\n');
// SDK Select and Popover content can be portalled past the panel. Exclude their owned roots too.
// The tags Hermes' status readouts are made of (a tag not listed keeps Hermes' own size).
const chipTags = ['span', 'div', 'button', 'time', 'small', 'strong', 'b', 'i', 'em', 'kbd', 'code', 'a', 'p', 'svg', 'img', 'abbr', 'label', 'output', 'data'];
const panelBoundaries = `.rt-panel, ${previewRoot}, .rt-select-layer, .rt-color-layer`;
// Chrome rebuilds its cascade-layer map, every font and the whole page layout whenever a sheet that holds a layer changes, and Hermes rewrites a
// theme's customCSS on every switch. So the layered rules of this plugin's themes sit once in a sheet of its own that never changes, for the given theme names.
const textLayerCSS = names => `@scope (:root:is(${names.map(n => `[data-hermes-theme="${n}"]`).join(', ')})) to (${panelBoundaries}) {
${[':scope:not(.dark)', ':scope.dark'].map(root => yaziRenkleri.layer(textScope(root), layerVars) + '\n' + renkEkleri.layer(textScope(root), layerVars.heading, layerVars.surface)).join('\n')}
}`;
// Portal repeats the layout at higher specificity except for Classic sidebar accents.
// chatScrollbar controls sidebarEdges' viewport rules; it emits no rules of its own.
const portalBaseCSS = (scope, value) => {
  const v = normalizeLayout(value);
  const sidebar = Object.fromEntries(layoutGroups.map(({key}) => [key, key === 'sidebarEdges' && v.sidebarEdges]));
  sidebar.chatScrollbar = v.chatScrollbar;
  return [duzen.css(scope, sidebar), tabloKod.css(scope, v)].filter(Boolean).join('\n');
};
// displayLayout passes a boolean on each shell change; callers without a shell still get both variants.
const appLayoutCSS = (value, portal) => `@property --rt-prose-width { syntax: "<length>"; inherits: true; initial-value: 0px; }
@scope (:root) to (${panelBoundaries}) {
${portal === true ? portalBaseCSS(':where(:scope)', value) : groupsCSS(':where(:scope)', value)}
/* Redesigned shell: Hermes prefixes its rules with :root[data-shell='portal']; the same prefix restores Classic's precedence. */
${portal === false ? '' : duzen.css(":where(:scope):root[data-shell='portal']", value, undefined, {portal:true})}
/* Let content receive the pointer outside a mark; keep the host button, keyboard and wheel handlers. */
[data-slot='thread-timeline'] {pointer-events:none !important}
.thread-timeline-tick {left:auto;right:.25rem;width:max-content;min-inline-size:var(--rt-timeline-target, auto);padding-inline:2px;pointer-events:auto}
[data-delegate-card] > div {border-radius:1rem !important}
/* Desktop puts the model and final duration in one text node. Let a long model wrap rather than ellipsizing the seconds. */
[data-delegate-card] [data-conversation-scaffold] > button ~ span {color:var(--theme-foreground)}
[data-delegate-card] [data-conversation-scaffold] > button + span:not(.ml-auto) {min-inline-size:0;max-inline-size:60%;overflow-wrap:anywhere;text-wrap:pretty;text-align:end}
[data-delegate-card] [data-conversation-scaffold] > span:nth-last-child(2) {margin-inline-start:auto}
[data-delegate-card] [data-conversation-scaffold] > span:nth-last-child(2) + :last-child {margin-inline-start:0}
}`;
// A fresh install starts on Calm; any earlier state of this plugin means the user already has a look to keep.
const firstRunFamily = get => ['uygulanan','kayitlar','geri','current-type','custom-colors','duzen','etkin'].some(k => get(k) != null) ? null : themeNames[0];
const mixHex=(a,b,t)=>'#'+rgbChannels(a).map((v,i)=>Math.round(v+(rgbChannels(b)[i]-v)*t).toString(16).padStart(2,'0')).join('').toUpperCase();
// The same limits problem() enforces, per role, so the UI can name and fix each one.
// Reference patch: a plain assistant message, not a mark nested inside an arbitrary image or card.
function palettePaint(p,family,side){
  if(family==='Calm')return side==='dark'?{ground:'#202224',rowInk:'#E3E4E4'}:{ground:'#F8F8F8',rowInk:'#2D3032'};
  if(side==='dark'&&fixedGraphite({family,[side]:p},side))return {ground:'#181818',rowInk:'#E6EAF0'};
  return {ground:chatGround(p),rowInk:p.text};
}
function readabilityIssues(p,family,side){
  const {errors}=yaziRenkleri.validate(p);if(errors.some(e=>e.kind==='format'))return [];
  const bad=new Set(errors.map(e=>e.field));
  if(textLow(p)||rowLow(p))bad.add('text');
  const paint=palettePaint(p,family,side);
  for(const k of ['highlight','sidebar','tableStripe'])if(groundLow(p,k,paint.ground,k==='tableStripe'?paint.rowInk:p.text))bad.add(k);
  return [...bad];
}
const inkTarget=surfaces=>{const worst=c=>Math.min(...surfaces.map(s=>contrast(c,s)));return worst('#FFFFFF')>=worst('#000000')?'#FFFFFF':'#000000';};
function fixInkOn(color,surfaces){
  if(!surfaces.length)return color;
  const ink=inkTarget(surfaces);
  for(let t=0;t<1;t+=.05){const c=mixHex(color,ink,t);if(surfaces.every(s=>contrast(c,s)>=4.5))return c;}
  return ink;
}
// Keep the seed guards as well as every failing painted pair (not just the current minimum).
function repairChecks(d,side,layout){
  const bad=new Map(readabilityIssues(d[side],d.family,side).map(edit=>[edit,{edit,ratio:0}]));
  if(typeof previewWorstPair==='function')previewWorstPair(d,side,layout,null,pair=>{
    const key=pair.ink+'/'+pair.bg;if(pair.ratio<Math.min(4.5,bad.get(key)?.ratio??Infinity))bad.set(key,pair);
  });
  return bad;
}
const relevantCheck=(c,k)=>!k||[c.edit,c.ink,c.bg].includes(k)||(!c.bg&&['bg','surface'].includes(k));
function fixPalette(palette,only,family,side,d=preset(family),layout){
  let p=palette,bad=repairChecks({...d,[side]:p},side,layout);
  const base=themePart(family,side);
  while(bad.size){
    // A changed seed can flip the code card from light to dark while Calm's paper stays light.
    const targets=Array.from(bad).filter(([,c])=>relevantCheck(c,only));if(!targets.length)break;
    const surfaces=['bg','surface'],edits=targets.map(([,c])=>c.edit);
    const keys=new Set(only?[only,...(surfaces.includes(only)?edits:[])]:[...surfaces.filter(k=>p[k]!==base[k]),...edits]);
    let changed=false;
    for(const k of keys){
      const nested=Object.hasOwn(p.textRoles,k),start=nested?p.textRoles[k]:p[k]??({sidebar:sidebarTone,highlight:highlightColor,tableStripe:stripeColor,error:p=>colors(p).destructive,selection:p=>p.accent}[k]?.(p));
      if(!rgbaColor(start))continue;
      for(let step=1;step<=20&&!changed;step++)for(const end of ['#000000','#FFFFFF']){
        const v=mixHex(start,end,step/20)+start.slice(7),q=nested?{...p,textRoles:{...p.textRoles,[k]:v}}:{...p,[k]:v};
        const next=repairChecks({...d,[side]:q},side,layout);
        // Termination: each accepted edit clears a check without creating or worsening another.
        if(!targets.some(([id])=>!next.has(id))||Array.from(next).some(([id,c])=>!bad.has(id)||c.ratio<bad.get(id).ratio))continue;
        p=q;bad=next;changed=true;break;
      }
      if(changed)break;
    }
    if(!changed)break;
  }
  return p;
}
// Hermes paints a theme through these mixes (applyTheme + styles.css); the preview needs the same result.
const chromePaint=bg=>isDark(bg)?`color-mix(in srgb, ${bg} 74%, #0d0d0e)`:`color-mix(in srgb, ${bg} 92%, #f3f3f3)`;
function hostPaint(p){
  const dark=isDark(p.bg);
  const [card,bubble,neutralCard,code]=dark?[38,46,'#161618','#ffffff']:[22,0,'#fcfcfc','#141414'];
  const bg=chromePaint(p.bg),editor=`color-mix(in srgb, ${p.surface} ${card}%, ${neutralCard})`,userBubble=`color-mix(in srgb, ${p.surface} ${bubble}%, ${neutralCard})`;
  const foreground=`color-mix(in srgb, ${p.text} 94%, transparent)`,c=colors(p);
  return {'--ui-base':p.text,'--ui-bg-chrome':bg,'--ui-chat-surface-background':bg,'--dt-background':bg,'--ui-bg-editor':editor,'--dt-card':editor,
    '--ui-chat-bubble-background':userBubble,'--dt-user-bubble':userBubble,'--ui-text-primary':foreground,'--dt-foreground':foreground,
    '--ui-text-tertiary':`color-mix(in srgb, ${p.text} 54%, transparent)`,'--dt-muted-foreground':`color-mix(in srgb, ${p.text} 54%, transparent)`,
    '--dt-border':c.border,'--dt-user-bubble-border':c.userBubbleBorder,'--dt-input':c.input,'--dt-ring':c.ring,'--dt-primary':c.primary,'--dt-primary-foreground':c.primaryForeground,
    '--dt-destructive':c.destructive,'--ui-inline-code-background':`color-mix(in srgb, ${code} ${dark?7:5}%, transparent)`,'--ui-inline-code-foreground':`color-mix(in srgb, ${code} 88%, transparent)`};
}
// Hermes' theme list names an untouched built-in theme by its card name; edited colors (a chosen Sidebar included) read as Custom.
const untouched = d => themes[d.family] && ['light','dark'].every(s => stableJSON(d[s]) === stableJSON(themePart(d.family, s)));
const readingThemeLabel = (d, name) => 'Readmorph · ' + (name.endsWith('grafit') ? 'Graphite' : untouched(d) ? themeLabel(d.family) : 'Custom');
// Hermes paints its whole interface with these colors: below 3:1 the settings screen itself becomes unreadable.
// Judged on the seed and on the chat background Hermes actually paints from it (textGrounds' third ground, hostPaint's --ui-bg-chrome).
const applyProblem=d=>shapeProblem(d)||(d.family!=='Current'&&['light','dark'].some(s=>![d[s].bg,chatGround(d[s])].every(bg=>contrast(d[s].text,bg)>=3))?'Main text and background are below 3:1.':'');
// Hermes' highlighter colors comments #768390 (github-dark-dimmed) / #57606A (github-light-default). On some palettes'
// painted code card (same mix as hostPaint's --ui-bg-editor) that is just under 4.5:1: lift only that ink, only as far as needed.
const codeComment={dark:'#768390',light:'#57606A'};
const codeCardBg=p=>isDark(p.bg)?mixHex('#161618',p.surface,.38):mixHex('#FCFCFC',p.surface,.22);
const commentCSS=(root,p,side,bg=codeCardBg(p))=>{const c=codeComment[side];if(contrast(c,bg)>=4.5)return '';
  return `${root} [data-chat-surface] [data-slot="code-card"] pre span:is([style*="${c}" i],[style*="rgb(${rgbChannels(c).join(', ')})"]) {color:${fixInkOn(c,[bg])} !important}`;};
// Hermes' Glass mode (its default) makes the sidebar transparent over the chat field; this keeps the sidebar painted with its own seed.
const sidebarCSS=':scope [data-tour="sessions-sidebar"] {--ui-sidebar-surface-background: var(--ui-bg-sidebar)}';
// Message actions in the redesigned shell: one quiet toolbar under replies and beside prompts. 28px targets with 6px corners, no resting plate,
// a light fill under the pointer, the theme's accent for the keyboard ring. Fine pointers only: touch keeps Hermes' larger targets and layout.
// Kamikodo's ring stands 2px off the button, the one focus ring of the design system (outline 2px, offset 2px); other families keep 1px.
// Under forced colors (Kamikodo) the hover fill is dropped by the system, so a 1px Highlight line marks the button under the pointer.
// Reorder only when the optional branch control precedes Copy. The icon is
// stable across locales. Keep native buttons, tooltips and streaming states.
const messageActionsCSS = d => {
  const thread = ":scope:root[data-shell='portal'] [data-slot='aui_thread-content']";
  const actions = "[data-slot='aui_msg-actions']", tail = "[data-slot='aui_user-bubble-tail']";
  const desktop = actions + ' .aui-message-actions-desktop';
  const button = `${thread} :is(${desktop} > button, ${tail} button)`;
  return `/* Redesigned shell: message actions */
${thread} :is(${actions}, [data-slot='aui_user-bubble-actions']) {--portal-focus-ring-color: var(--dt-primary); --portal-text-brand: var(--dt-primary)}
${thread} :is(${actions} time, [data-slot='timeline-timestamp']) {color: var(--ui-text-tertiary); font-variant-numeric: tabular-nums}
@media (hover: hover) and (pointer: fine) {
${thread} ${actions} {padding-block-start: 0 !important; min-height: 1.75rem !important}
${thread} :is(${desktop}, ${tail})[class] {gap: 0 !important; reading-flow: flex-visual}
${thread} ${desktop} {margin-inline-start: -0.25rem}
${thread} ${desktop} > button:has(> svg[data-pixel-icon="git-branch"]) + button {order: -1 !important}
${thread} ${desktop} > time {order: 1; margin: 0; padding-inline: 0.375rem 0}
${thread} ${tail} > time {padding-inline: 0 0.25rem !important}
${thread} :is(${desktop}, ${tail}) > time {font-size: 0.75rem !important; line-height: 1.25rem !important; font-variant-numeric: tabular-nums}
${thread} :is(${desktop}, ${tail}) > time {color: color-mix(in srgb, var(--ui-text-primary, var(--dt-foreground)) 60%, transparent) !important}
${button}:is([aria-label],button):not(:hover,:focus-visible,:active) {color: color-mix(in srgb, var(--ui-text-primary, var(--dt-foreground)) 63%, transparent) !important}
${button} svg {width: 0.9375rem !important; height: 0.9375rem !important; stroke-width: 1.75; --rm-weight: 1.75}
${button} svg[data-pixel-icon="audio-waveform"] {--rm-scale: none; --rm-glyph: path("M3 9h4l5-5v16l-5-5H3z M16 9a5 5 0 0 1 0 6 M19 6a9 9 0 0 1 0 12")}
${button} {box-sizing: border-box; width: 1.75rem; height: 1.75rem; min-width: 1.75rem; min-height: 1.75rem; padding: 0; border-radius: 0.375rem; background: transparent; color: var(--ui-text-tertiary); opacity: 1}
${button}:not(:disabled):hover {background: color-mix(in srgb, var(--ui-text-primary) 8%, transparent); color: var(--ui-text-primary)}
${button}:not(:disabled):active {background: color-mix(in srgb, var(--ui-text-primary) 12%, transparent)}
${button}:focus-visible {outline: 2px solid var(--dt-primary); outline-offset: ${d.family === 'Clarity' ? 2 : 1}px; background: color-mix(in srgb, var(--ui-text-primary) 8%, transparent); color: var(--ui-text-primary)}
${button}:disabled {opacity: 0.4}
}
${d.family === 'Clarity' ? `@media (forced-colors: active) {\n${button}:not(:disabled):hover {outline: 1px solid Highlight; outline-offset: -1px}\n}\n` : ''}/* End of message actions */`; };
const calmReadingCSS = d => `
:scope {--rt-chart-colors:#F8F8F8 #2D3032 #595D60 #496775 #ECEEEF;--rt-paper:#F8F8F8;--rt-ink:#2D3032;--rt-note:#595D60;--rt-link:#395B70;--rt-band:#ECEEEF}
:scope.dark {--rt-chart-colors:#202224 #E3E4E4 #BBC0C2 #A4C1CE #2B2E30;--rt-paper:#202224;--rt-ink:#E3E4E4;--rt-note:#BBC0C2;--rt-link:#A9C7D6;--rt-band:#2B2E30}
[data-slot="aui_thread-viewport"], [data-slot="aui_assistant-message-content"], img[src^="data:image/svg+xml"][src*="--pele-bg"] {background-color:var(--rt-paper)!important}
[data-slot="aui_assistant-message-content"] {color:var(--rt-ink)!important;
  & :is(li,td,th,strong), & table * {color:var(--rt-ink)!important}
  & :is(th,thead) {background-color:var(--rt-band)!important}
  & a, & a * {color:var(--rt-link)!important;text-decoration-line:underline!important}
  ${d.readingLayout.paragraphEm===okumaDuzeni.defaults.paragraphEm?`& .aui-md p {margin-block:.25em!important}
  & .aui-md p:has(>strong:only-child) {margin-block:.75em .28em!important}`:''}
  & .aui-md ol {margin-block:.25em .6em!important}
  & .aui-md li + li {margin-block-start:.25em!important}
  & .aui-md .aui-md-table :is(td,th) {padding:.35em .5em!important;vertical-align:top;font-variant-numeric:tabular-nums}
  & button[aria-label="Open diagram"] > div {padding-block-start:0!important}
  & button[aria-label="Open diagram"] img {margin-block:0!important}
}
${['light','dark'].filter(side=>d[side].text===themePart('Calm',side).text).map(side=>`:scope${side==='dark'?'.dark':':not(.dark)'} :where([data-slot="aui_assistant-message-content"]) p {color:var(--rt-ink)!important}`).join('\n')}
${['light','dark'].filter(side=>!d[side].tableStripe).map(side=>`:scope${side==='dark'?'.dark':':not(.dark)'} [data-slot="aui_assistant-message-content"] tbody tr:nth-child(even) {background-color:var(--rt-band)!important}`).join('\n')}
:where([data-chat-surface]) span.truncate > span[class~="text-muted-foreground/80"] {color:var(--rt-note)!important}
[role="dialog"]:has(.touch-none img[src^="data:image/svg+xml"][src*="--pele-bg"]) {width:98vw!important;max-width:98vw!important;height:96dvh!important;max-height:96dvh!important;
  & .touch-none .absolute.inset-0 {grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
  & .origin-center img {width:98vw!important;height:auto!important;max-width:none!important;max-height:none!important}
}`;
// Clarity Workspace V4. Only the Clarity family gets it, so no other look changes. Hermes' own theme colors carry the chrome
// (hairline border, selected and hovered rows) and the system sans; the workspace shape is Hermes 1.0.0 redesign tokens set on
// the root, never a selector into its markup. A token Hermes renames simply stops applying and its own value shows.
const clarity = {
  chrome: { dark: { border: '#303030', selected: '#2A2A2A', meta: '#919191', ready: '#65B58D', busy: '#E47979' },
    light: { border: '#DEDEDE', selected: '#E8E8E8', meta: '#707070', ready: '#287B54', busy: '#B93C42' } },
  font: '-apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  colors(d, side) {
    const c = colors(d[side]), k = clarity.chrome[side];
    return { ...c, border: k.border, input: k.border, sidebarBorder: k.border, userBubbleBorder: k.border, accent: k.selected };
  },
  css(d) {
    if (d.family !== 'Clarity') return '';
    const root = ':scope:root[data-shell="portal"]';
    // Per side: the window canvas (rails and band) in the theme's background, as Hermes' own Noir theme does (themes/presets.ts), so the
    // workspace no longer sits on a second color; the selected tab and nav row fill in the V4 Selected gray; sidebar meta and status colors.
    // The chat list's open row (Hermes' --portal-sidebar-row-selected) takes the same Selected gray as the tab and the rail, so one
    // selected state has one tone. The reply footer's and the work log's meta (time, Worked for, a tool's duration and count) at 64% of
    // the text color, Hermes' own tertiary share, instead of 52%: light 3.3:1 → about 4.7:1 (V6 A11-01), dark 4.9:1 → about 6.8:1 (V6.1),
    // so both modes keep one meta ink. It applies while the Layout tab's Reply footer group is on (layout.js reads --rt-meta-mix).
    // V6.18: keep the focus frame distinct on both the chat and composer grounds, including edited palettes.
    const side = s => { const k = clarity.chrome[s], p = d[s];
      const focus = [44, 52, 60, 72, 85].find(n => [p.bg,p.surface].every(bg => contrast(blend(p.text,bg,n/100),bg) >= 3.1)) ?? 100;
      return `--portal-skin-window: ${d[s].bg}; --portal-nav-fill-selected: ${k.selected}; --portal-sidebar-row-selected: var(--portal-nav-fill-selected); --portal-sidebar-meta: ${k.meta}; --rm-sb-ready: ${k.ready}; --rm-sb-busy: ${k.busy}; --rt-meta-mix: 64%; --rt-composer-focus: ${focus}%`; };
    // Hermes' green accent reads the same raw green for its fill, with a dark ink on it; Kamikodo's deeper light green would drop that
    // pair to 3.7:1, so the Ready green is left alone while green is the picked accent.
    const ready = s => `--portal-raw-green: ${clarity.chrome[s].ready}`;
    // Hermes' brand color (selected chips, switches, primary buttons, small brand text, the focus ring) is its accent, a saturated
    // blue unless the person picked another in Hermes. While it is that default, Clarity's own accent stands in, with the ink on it
    // taken from whichever of the theme's background and text reads better. A picked accent is the person's choice and stays.
    const brand = s => { const a = d[s].accent, on = contrast(d[s].bg, a) >= contrast(d[s].text, a) ? d[s].bg : d[s].text;
      return `--portal-raw-accent: ${a}; --portal-raw-accent-on: ${on}; --portal-raw-accent-ink-light: ${a}; --portal-raw-accent-ink-dark: ${a}`; };
    const card = `${root} ${duzen.portalSurface}`;
    return [
      // One flat workspace: an 8px frame with no shadow, 4px window gaps (the drag strip and resize edges stay Hermes').
      `${root} {--portal-radius-frame: 8px; --portal-shadow-workspace: none; --portal-shadow-workspace-highlight: none; `
        + `--portal-workspace-inset-top: 0.25rem; --portal-workspace-inset-end: 0.25rem; `
        // 36px rail buttons and 18px glyphs; the rail width is Hermes' (it sets it on the page itself).
        + `--portal-rail-button: 2.25rem; --portal-rail-glyph: 1.125rem; `
        // Menus round like the frame, the composer and popovers (8px; Hermes draws menus, tooltips, banners and cards at 4px), and
        // a control (a menu row, a button, a chat tab) at 4px, which sits evenly inside a menu's 4px padding.
        + `--portal-radius-card: 8px; --portal-radius-control: 4px; `
        // Rows of the chat list that read Hermes' row token (projects, pins, Show more, the device heading, the empty project's New
        // row, the import banner) round like its chat rows and the rail's rows: 6px. Hermes takes this token from the control
        // radius above (4px). The Sidebar tab's own Corner radius still wins: sidebar-v6.js sets the token with a stronger selector.
        + `--portal-sidebar-row-radius: 6px; `
        // No fade above the composer (its corners and padding are set on Hermes' own element, out of a token's reach).
        + `--portal-composer-dock-fade: 0px; `
        // Status bar: chips on a 22px line (24px drawn with their frame) 8px apart, centered in a 30px floor under the frame (4px below and above).
        // Its text is Hermes' 12px micro step, as the sidebar's ages and counts are.
        // At rest the bar steps back to 80% so the conversation leads; the pointer or the keyboard brings it to full, as in Hermes.
        // V6.1: the bar's toggle glyph 16px (Hermes: 13px), the size of every readout's icon (rule 3 below).
        + `--portal-status-bar-height: 1.375rem; --portal-status-bar-gap: 0.5rem; --portal-status-bar-floor: 0.25rem; --portal-status-bar-open-inset: 1.875rem; --portal-status-bar-rest-opacity: 0.8; --portal-status-bar-glyph: 0.75rem; `
        // The bar over the chat column and every panel (tabs, the side-panel toggle, View): 36px instead of 48px. Hermes' tabs are
        // 32px tall on their own (no token), so this is the shortest bar that still holds them. Hermes' layout
        // editor places its edit veil by a fixed 48px, so in layout-edit mode a 12px strip under the bar stays uncovered.
        + `--portal-chat-bar-height: 2.25rem; `
        // One typeface for the interface: Hermes draws its body text in Mona Sans, its titles in Oswald and its signal text (status
        // bar, tags, keycaps) in the mono face; here all three are the theme's system sans, as the conversation already is. A font
        // the person chose in Hermes' Appearance still leads. Code keeps the mono face (--portal-font-mono is not touched).
        + `--portal-font-body: var(--dt-font-chosen, ${clarity.font}), ${clarity.font}; --portal-font-display: var(--dt-font-chosen, ${clarity.font}), ${clarity.font}; `
        + `--portal-font-signal: var(--dt-font-chosen, ${clarity.font}), ${clarity.font}; --rm-ui-font: var(--dt-font-chosen, ${clarity.font}), ${clarity.font}; `
        // One weight ladder: regular 400, medium 500, semibold 600 (Hermes shifts each a step up for Mona Sans on dark grounds).
        + `--portal-weight-regular: 400; --portal-weight-medium: 500; --font-weight-normal: 400; --font-weight-medium: 500; `
        // V5: flat readouts. The open bar's chips lose their fill (text, values and controls unchanged); the folded toggle keeps its own surface.
        + `--portal-status-chip-fill: transparent; `
        // Corners of the Layout tab's groups while they are on (layout.js reads these; a group that is off draws nothing, as before):
        // Round code cards and Compact images 8px like a table; Rounded composer 12px for the card and the completion list (rows at
        // the 4px control corner); Round menus and dialogs hands menus, popovers and their rows to Hermes' own tokens (8px and 4px above).
        + `--rt-card-radius: 8px; --rt-composer-radius: 12px; --rt-composer-row-radius: var(--portal-radius-control); `
        + `--rt-menu-radius: var(--portal-radius-card); --rt-menu-row-radius: var(--portal-radius-control); `
        // Rounded composer's plain status row (Goal done, the queue) stands 4px off the composer, so its text is about 8px above the card.
        // Soften sidebar edges' timeline rail is 28px wide with 24px-wide marks (the drawn line keeps its size and place).
        + `--rt-status-gap: 0.25rem; --rt-timeline-width: 1.75rem; --rt-timeline-target: 1.5rem}`,
      // Reading width 770px for Hermes' Comfortable width; Wide and Full stay the user's choice.
      `${root}:not([data-portal-reading-width="wide"], [data-portal-reading-width="full"]) {--portal-column-conversation: 48.125rem}`,
      `${root}:not(.dark) {${side('light')}}`, `${root}.dark {${side('dark')}}`,
      `${root}:not([data-portal-accent]):not(.dark) {${brand('light')}}`, `${root}:not([data-portal-accent]).dark {${brand('dark')}}`,
      // Hermes' Ready dots (the agent overview, a live screen) read its one raw green, a neon; they take Kamikodo's green instead.
      `${root}:not([data-portal-accent="green"]):not(.dark) {${ready('light')}}`, `${root}:not([data-portal-accent="green"]).dark {${ready('dark')}}`,
      // The composer card (the Rounded composer group's selector, layout.js): 16px corners, no shadow (padding and lane: V6.1 below).
      // Focus is a clearly
      // stronger frame (55% text color), since the gradient edge that also signalled focus is hidden below.
      // No bottom margin either: the Layout tab's outer spacing (unified-geometry.js) would put its 20px under the card, where
      // nothing follows it, and push the composer away from the status bar.
      // Corners: 12px while Rounded composer is on (the group's own token, one value for card, Hermes' token and the completion list),
      // 16px as before while it is off. The model and effort pickers: 13px (Hermes' body step is 14px) in one ink, Effort's 72%; the
      // tokens are set on the card, so nothing outside it changes.
      // V6.1: 12px padding around a 28px lane (Hermes' --composer-control-size, 36px): every icon button, Send, Stop and the one-line
      // editor are 28px, so the empty card is 54px with its frame, Hermes' own resting height; the editor still grows with the draft.
      `${card} {padding: 12px; border-radius: var(--rt-composer-card-radius, 16px); box-shadow: none !important; margin-block-end: 0 !important; `
        + `--composer-control-size: 1.75rem; --composer-input-min-height: 1.75rem; `
        + `--portal-type-body-size: 0.8125rem; --portal-raw-ink-90: color-mix(in srgb, var(--portal-text-primary) 72%, transparent); `
        // The card's lanes by class, nested in the card's rule (Hermes has no token for them; if it renames a class its own size and
        // spacing show): the editor's line follows the lane, the model and effort pills fit it, 8px between controls (Hermes: 2 to 4px),
        // and Send / Stop / Talk draw a 16px glyph in their 28px circle. Fills, hover, pressed, disabled and the focus ring stay Hermes'.
        + `& .portal-composer-field {min-block-size: var(--composer-control-size)} `
        + `& .portal-composer-model button {block-size: var(--composer-control-size)} `
        + `& :is(.portal-composer-body, .portal-composer-add, .portal-composer-tools, .portal-composer-model, .portal-composer-actions, .portal-composer-trail) {column-gap: 0.5rem} `
        + `& :is(.portal-composer-send, .portal-composer-stop, .portal-composer-talk) > :is(svg, i) {inline-size: 1rem; block-size: 1rem; font-size: 1rem !important} `
        // + and the microphone draw 16px too (live: + 23px from Hermes' scale(20/14) on a 16px codicon, the microphone 14px).
        + `& .portal-composer-attach .codicon-add {scale: 1 !important} & :is(.portal-composer-attach, .portal-composer-mic) :is(svg, .codicon) {inline-size: 1rem; block-size: 1rem; font-size: 1rem !important}}`,
      // V6.1 chat and tool activity: the transcript's scaffold lines (a tool call, a thinking header, the live activity line, Worked
      // for) in 13px text with 12px durations and counts, both at Hermes' default text scale and multiplied by the person's chat text
      // scale exactly as Hermes' own 12px and 10px are (--chat-text-scale); the work log's rows 28px with no extra gap between them
      // (Hermes: about 16px rows 6px apart), the live line 28px too, and a tool's icon 16px (Hermes: 14px). Hooks are attributes Hermes
      // writes once per line (data-conversation-scaffold, data-tool-group, data-tool-row, role) and one Tailwind class for the icon cell;
      // no :has(), nothing that re-matches while a reply streams. Disclosure, aria-expanded and the open card stay Hermes'.
      `${root} [data-conversation-scaffold] {--conversation-tool-font-size: calc(0.8125rem * var(--chat-text-scale, 1)); --portal-conversation-meta-size: calc(0.8125rem * var(--chat-text-scale, 1))}`,
      `${root} [data-conversation-scaffold] > :first-child, ${root} [data-conversation-scaffold][role="status"] {--conversation-meta-scale: calc(1.2 * var(--chat-text-scale, 1))}`,
      `${root} [data-tool-group] {--tool-row-gap: 0px}`,
      `${root} [data-tool-group]:not([data-tool-summarized]) [data-tool-row]:not([data-tool-open]) > :first-child {display: flex; align-items: center; min-block-size: 1.75rem}`,
      `${root} [data-conversation-scaffold][role="status"] {min-block-size: 1.75rem}`,
      `${root} [data-tool-row] > :first-child .place-items-center {inline-size: 1rem; block-size: 1rem}`,
      `${root} [data-tool-row] > :first-child .place-items-center > :is(svg, i) {inline-size: 1rem; block-size: 1rem; font-size: 1rem !important}`,
      // Three rules that reach Hermes' markup, because it has no token for them. Each names one documented data-slot hook, changes
      // size (and, for the status readouts, the font) only, and stops applying (Hermes' own look shows) if Hermes renames the hook.
      // 1. Tabs in every tab strip: 28px tall in 13px text, the size Hermes' own terminal tabs already have (chat tabs: 32px, 14px).
      `${root} [data-zone-tabstrip] [data-slot="pane-tab"] {block-size: 1.75rem !important; font-size: 0.8125rem}`,
      // 2. The composer's floor inside the frame: 8px instead of 12px, so the card sits 12px above the status bar (it was 40px).
      `${root} [data-slot="composer-dock"] {--portal-composer-dock-floor: 0.5rem !important}`,
      // 3. Status bar readouts: Hermes' own 12px micro step (no size here), in the interface font with even digits.
      // The family names Readmorph's two-glyph meter font first: Hermes writes the context meter as block characters, and that font
      // draws them as a thin bar on a hairline track. The numbers and every other character use the interface font; if the font
      // is missing, the interface font draws the blocks at their usual full height.
      // V6.1: one size inside every readout, Running's timer included (whatever text size an item's own element asks for), 4px from
      // icon to text, and every icon 16px (Hermes mixes 12, 14 and 15px). Colors are not touched: the update pill's brand ink, a
      // warning's or the running spinner's own color stay. Nested, so the bar's one data-slot hook is still named once.
      // V6.6: 11px text and 12px icons (the size Hermes gives them, size-3), one size in every readout.
      `${root} [data-slot="portal-status-bar-chip"] > * {font-family: "Readmorph Meter", var(--portal-font-signal); font-variant-numeric: tabular-nums; font-size: 0.6875rem; gap: 0.25rem; `
        // Its descendants by tag, not `& *`, which was tried on every element of the page at each style recalc.
        + `${chipTags.map(t => '& ' + t).join(', ')} {font-size: inherit} & :is(svg, .codicon) {flex: none; inline-size: 0.75rem; block-size: 0.75rem; font-size: 0.75rem !important} `
        // Keep Hermes' native usage bar, percentage and optional layers/count together.
        + `[data-status-item="context-usage"] > & > span + span {flex: none; white-space: nowrap; & > span {gap: 0.375rem} & > span > span {gap: 0.125rem}}}`,
      // The native split trigger borrows space from the mic via a negative margin. Keep both hit areas independent.
      `${card} .portal-composer-voice .portal-composer-voice-toggle {margin-inline-start: 0; min-inline-size: 1.5rem; min-block-size: 1.5rem}`,
      `${card}:focus-within {box-shadow: none !important; border-color: color-mix(in srgb, var(--theme-foreground) var(--rt-composer-focus), transparent) !important}`,
      // Hermes' gradient edge under the composer (class, not a documented hook): hidden; if Hermes renames it, the edge simply shows again.
      `${root} .portal-composer-edge {display: none}`,
      // CHR-02: chat tab bar tools without a resting fill (hover/pressed unchanged); class only, native fill if renamed.
      `${root} .portal-chat-bar-tools {--portal-surface-chrome: transparent}`
      // The pickers' arrow keeps Hermes' own ink (no extra opacity): at 70% it fell to about 1.9:1.
    ].join('\n');
  }
};
// Only compact Overview item buttons carry file/link metadata. Member status words share the class but live in member rows.
const compactItemsCSS = d => d.unified?.uiOverview === true ? `
:scope:root[data-shell="portal"] .portal-overview .portal-overview-card {
  background-color: color-mix(in srgb, var(--portal-surface-card) 55%, transparent);
  & > button.portal-overview-row {gap: .5rem}
  & > button.portal-overview-row > .portal-overview-row-meta {font-size: .6875rem; font-weight: 400; color: var(--portal-text-secondary);
    max-inline-size: 32%; overflow: hidden; text-overflow: ellipsis}
}
:scope:root[data-shell="portal"] .portal-overview .portal-overview-section[data-section="items"] {
  & .portal-overview-section-title {font-weight: 500; color: var(--portal-text-secondary)}
  & .portal-overview-filter-chip {min-block-size: 1.5rem}
  & .portal-overview-filter-chip > span, & .portal-overview-count {font-variant-numeric: tabular-nums}
}` : '';
// Page and popup density lives inside the active theme scope. Keep touch targets,
// chat typography, sidebar preferences and the editor's preview independent.
const portalDensityCSS = `
@media (pointer:fine) {
  :scope:root[data-shell="portal"] {
    & :is([data-page-surface], [data-slot="dialog-content"]):not(:has(.rt-panel)) {
      --portal-type-display-xl-size:1.75rem;
      --portal-type-ui-size:.8125rem;
      --portal-type-body-size:.8125rem;
      --portal-page-title-block:3.5rem;
      --portal-page-header-gap:1rem;
      --portal-settings-row-pad:.5rem;
      --portal-settings-row-label-size:.8125rem;
      --portal-settings-h1-line:2.125rem;
      --portal-settings-h1-tracking:-.035em;
      --portal-dialog-action-height:2rem;
      --capabilities-gap-section:1.75rem;
      --capabilities-gap-lead:.75rem;
      --capabilities-gap-heading:.875rem;
      --capabilities-gap-controls:.75rem;

      & :is(.portal-page-header-title,.portal-page-header-name) > h1,
      & .conn-title {letter-spacing:-.035em}
      & :is(.conn-search,.conn-filter-btn,[data-slot="search-field"][data-variant="box"],
        [data-slot="select-trigger"],:is(button,a)[data-size]:is([data-size="default"],[data-size="lg"])[data-variant]:not(
        [data-variant="link"],[data-variant="text"],[data-variant="textStrong"],[data-variant="ghost"],[data-slot="page-toolbar"] *)) {
        min-height:2rem; font-size:.8125rem; gap:.5rem
      }
      & :is([data-slot="search-field"],.conn-search) input {font-size:.8125rem}
      & :is(.portal-page-header,.conn-toolbar,[data-slot="dialog-footer"]) button[data-size="default"] {
        padding-inline:.75rem
      }
      & :is(.global-settings-link-row,.agent-directory-card,.conn-app-trigger,.routines-row) {gap:.625rem}
      & :is(.agent-directory-sections,.conn-sections) {gap:1.625rem}
      & .global-settings-section {gap:.5rem}
      & .settings-home {gap:1.625rem}
      & .settings-home-search {height:2rem}
      & .settings-home-row {min-height:calc(3.375rem - 2 * var(--portal-row-trim,0px))}
      & .settings-home-row-icon {width:.875rem;height:.875rem}
      & .global-settings-link-row-description {font-size:.75rem}
      & [data-slot="segmented-control"] {min-height:2rem;padding:2px}
      & [data-slot="segmented-control"] > button {min-height:1.625rem}
      & :is(.global-settings-card,.agent-settings-card) button:is([data-size="sm"],[data-size="xs"])[data-variant]:not(
        [data-variant="ghost"],[data-variant="text"],[data-variant="textStrong"],[data-variant="link"]) {min-height:2rem}
      & .agent-directory-card > .portal-agent-orb {width:2.5rem!important;height:2.5rem!important}
      & .agent-directory-card:only-child {grid-column:1 / -1}
      & :is(.conn-logo-tile,.conn-skeleton-tile) {width:2.5rem;height:2.5rem}
      & .library-grid {gap:.75rem;grid-template-columns:repeat(auto-fill,minmax(min(100%,9.5rem),1fr))}
      & .inbox-body ul > li > button {padding:.5625rem .75rem;gap:.5rem}
      & .catalog-bento {gap:.875rem}
      & [data-catalog-card][data-catalog-variant="hero"] {
        padding:1rem;gap:.5rem;min-height:10.75rem;
        & .catalog-card-copy button > .catalog-card-title {font-size:1.5rem;line-height:1.2}
        & .catalog-card-image {object-position:center}
      }
      & [data-catalog-skeleton] .catalog-skeleton-hero {height:10.75rem}
      & [data-catalog-variant="showcase"] .catalog-card-title,
      & [data-catalog-variant="default"] .catalog-card-title {font-size:.9375rem}
      & [data-catalog-variant="showcase"]:not([data-catalog-editorial-art]) .catalog-card-image {aspect-ratio:2.4/1}
      & [data-slot="dialog-title"] {font-size:1.375rem;letter-spacing:-.025em}
      & [data-slot="dialog-footer"] {gap:.5rem}
    }
    /* Only the identity sheet. Keep the host titlebar inset and scroll owner. */
    & .agent-sheet:has(> .agent-sheet-body > .agent-name-color-card) {
      width:min(28rem,100vw);
      padding-inline:clamp(1rem,4vw,1.5rem);
      & .agent-sheet-header {padding-inline:1rem;margin-block-end:1.25rem;gap:.25rem}
      & .agent-sheet-title {font-size:1.375rem;letter-spacing:-.025em;line-height:1.25}
      & .agent-sheet-body {gap:.75rem}
      & .agent-name-color-card {padding:.75rem 1rem;gap:.75rem;flex-shrink:0}
      & .agent-name-row {min-height:2.5rem}
      & .agent-avatar-setting-actions {gap:.5rem}
      & .agent-sheet-swatches {
        grid-template-columns:repeat(8,2rem);
        justify-content:space-between;gap:.625rem;padding-block:.25rem;
        @media (max-width:26rem) {grid-template-columns:repeat(4,2rem);justify-content:space-around}
      }
    }
    & [data-slot="dialog-content"]:not([class~="p-0"],:has(.rt-panel,[cmdk-root])) {--dialog-body-gap:.625rem;--dialog-body-padding:.875rem}
    & :is([data-slot="dropdown-menu-item"],[data-slot="dropdown-menu-checkbox-item"],
      [data-slot="dropdown-menu-radio-item"],[data-slot="dropdown-menu-sub-trigger"],
      [data-slot="context-menu-item"],[data-slot="context-menu-checkbox-item"],
      [data-slot="context-menu-sub-trigger"],[data-slot="select-item"]) {
      font-size:.8125rem;gap:.5rem;min-height:max(1.5rem,calc(1.875rem - 2 * var(--portal-row-trim,0px)));
      padding-block:.1875rem;
      & > :is(svg,.codicon):first-child {width:.875rem;height:.875rem;font-size:.875rem}
      &:is([data-highlighted],[data-state="open"]):not([data-variant="destructive"],[data-disabled]) {
        background-color:var(--portal-nav-fill-selected,var(--portal-surface-floating-hover))
      }
    }
    & :is([data-slot="context-menu-checkbox-item"],[data-slot="dropdown-menu-checkbox-item"]) {
      &[data-state="unchecked"]::before, &[data-state="checked"] > span:last-child {width:.875rem;height:.875rem}
      &[data-state="unchecked"] {padding-inline-end:2rem}
    }
    & :is([data-slot="context-menu-separator"],[data-slot="dropdown-menu-separator"]) {
      background-color:var(--portal-stroke-divider)
    }
    & .hermes-floating-surface[role="dialog"] > [cmdk-root] [cmdk-input] {font-size:.8125rem}
    & .hermes-floating-surface[role="dialog"] > [cmdk-root] [data-slot="command-input-wrapper"] {height:2.25rem}
  }
}`;

function makeTheme(d, name, lenient=false) {
  const isClarity = d.family === 'Clarity';
  return (lenient?applyProblem(d):problem(d)) || d.family === 'Current' ? null : { name, label:readingThemeLabel(d, name),
    description:'A reading palette for light and dark modes.', typography:isClarity?{fontSans:clarity.font}:{},
    colors:isClarity?clarity.colors(d,'light'):colors(d.light), darkColors:isClarity?clarity.colors(d,'dark'):colors(d.dark),
    // Keep the applied theme out of the draft preview.
    customCSS:`@scope (:root[data-hermes-theme="${name}"]) to (${panelBoundaries}) {\n${sideCSS(':scope:not(.dark)', d, 'light', true)}\n${sideCSS(':scope.dark', d, 'dark', true)}\n${selectionCSS(d)}\n${commentCSS(':scope:not(.dark)', d.light, 'light')}\n${commentCSS(':scope.dark', d.dark, 'dark', fixedGraphite(d,'dark')?graphiteRenkleri.codeCard:undefined)}\n${layoutCSS(':scope', d)}\n${sidebarCSS}\n${d.family==='Calm'?calmReadingCSS(d):''}\n${sidebarV6.css(d.unified, d.light, d.dark)}\n${sidebarV6.navIcons(d.unified)}\n${clarity.css(d)}${compactItemsCSS(d)}\n${messageActionsCSS(d)}\n${portalDensityCSS}\n}` };
}

// Hue survives black, white and grays, where the color alone no longer carries it.
function toHsv(color,keepHue=0){
 const rgb=rgbChannels(color).map(b=>b/255),[r,g,b]=rgb,max=Math.max(...rgb),delta=max-Math.min(...rgb);
 const h=delta?((max===r?(g-b)/delta:max===g?2+(b-r)/delta:4+(r-g)/delta)*60+360)%360:keepHue;
 return {h,s:max?delta/max:0,v:max};
}
function fromHsv({h,s,v}){
 const channel=n=>{const k=(n+h/60)%6;return Math.round(255*v*(1-s*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0');};
 return ('#'+[5,3,1].map(channel).join('')).toUpperCase();
}

// Parse at the input boundary. Elsewhere a color is always RGB bytes plus an optional non-FF alpha byte.
function colorText(raw,short=false){
 const text=String(raw??'').trim();if(text.length>96)return null;
 let digits=text.replace(/^#/,'');
 if(short&&/^[\da-f]{3,4}$/i.test(digits))digits=[...digits].map(x=>x+x).join('');
 if(/^(?:[\da-f]{6}|[\da-f]{8})$/i.test(digits))return rgbaHex(digits.match(/../g).map(x=>parseInt(x,16)));
 const m=/^(rgb|hsl)(a?)\(([^()]*)\)$/i.exec(text);if(!m)return null;
 const body=m[3].trim(),comma=body.includes(','),parts=comma?body.split(/\s*,\s*/):body.split(/\s*\/\s*/);
 const channels=comma?parts.slice(0,3):parts[0].split(/\s+/),alpha=comma?parts[3]:parts[1];
 if(channels.length!==3||parts.length>(comma?4:2)||(m[2]&&alpha===undefined))return null;
 const number=(s,unit='')=>{if(unit&&!s.endsWith(unit))return NaN;const n=unit?s.slice(0,-unit.length):s;return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(n)?Number(n):NaN;};
 const percent=s=>number(s,'%')/100,unit=n=>n>=0&&n<=1;
 const a=alpha===undefined?1:alpha.endsWith('%')?percent(alpha):number(alpha);if(!unit(a))return null;
 let rgb;
 if(m[1].toLowerCase()==='rgb'){
   const fractions=channels.map(s=>s.endsWith('%')?percent(s):number(s)/255);if(!fractions.every(unit))return null;
   rgb=fractions.map(n=>Math.round(255*n));
 }else{
   const [h,s,l]=[number(channels[0].replace(/deg$/i,'')),...channels.slice(1).map(percent)];
   if(!Number.isFinite(h)||!unit(s)||!unit(l))return null;
   const v=l+s*Math.min(l,1-l);rgb=rgbChannels(fromHsv({h:(h%360+360)%360,s:v?2*(1-l/v):0,v}));
 }
 return rgbaHex([...rgb,Math.round(a*255)]);
}
// The input and the Save action use the same verdict; closing the editor discards only unfinished input.
function pickerDraftProblem(key,raw,opacity){
  if(!key)return '';
  if(opacity!==null&&!validOpacity(opacity))return 'Enter 0–100%.';
  if(raw===null)return '';
  const value=colorText(raw,true);
  return roleHex(key,value)?'':value?'This role requires an opaque color.':'Enter a valid color.';
}
function formatColor(c,format){
 if(format==='HEX')return c.toUpperCase();
 const rgb=rgbChannels(c),a=alphaByte(c),fmt=n=>Number(n.toFixed(4));
 const name=format.toLowerCase()+(a===255?'':'a');let fields=rgb;
 if(format==='HSL'){
   const {h,s,v}=toHsv(c),l=v*(1-s/2),d=Math.min(l,1-l);
   fields=[fmt(h),fmt((d?(v-l)/d:0)*100)+'%',fmt(l*100)+'%'];
 }
 return name+'('+[...fields,...(a===255?[]:[fmt(a/255)])].join(', ')+')';
}

const codeFontFiles = {"Fira Code":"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"};
// Two glyphs only (U+2588 full block, U+2591 light shade), drawn as a thin bar and a hairline track; made by scripts/make-meter-font.py.
// Hermes writes its context meter as text in those two characters; a theme that names this family first on the status bar gets a
// thin meter, and every other character falls through to the next font. Nothing uses it unless a theme rule names it.
const meterFontFile = "AAEAAAAKAIAAAwAgT1MvMoKrhAQAAACsAAAAYGNtYXAlrCW8AAABDAAAADRnbHlmB3wNUgAAAUAAAABIaGVhZGF2Q6EAAAGIAAAANmhoZWEFegGUAAABwAAAACRobXR4BwgAAAAAAeQAAAAMbG9jYQASACQAAAHwAAAACG1heHAABQAFAAAB+AAAACBuYW1lEfIp+gAAAhgAAAEAcG9zdP+fADMAAAMYAAAAIAADAlgBkAAFAAACigJYAAAASwKKAlgAAAFeADIBLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABSRE1GAEAliCWRAyD/OAAAAyAAyAAAAAAAAAAAAfQCvAAAACAAAAAAAAEAAwABAAAADAAEACgAAAAGAAQAAQACJYglkf//AAAliCWR///aedpxAAEAAAAAAAAAAQAAAL4CWAH+AAMAAAEBAQEAAAAAAlgAAAC+AUAAAP7AAAAAAQAAASwCWAGQAAMAAAEBAQEAAAAAAlgAAAEsAGQAAP+cAAAAAQAAAAEAAEawTCtfDzz1AAsD6AAAAAAAAAAAAAAAAAAAAAAAAAC+AlgB/gAAAAgAAgAAAAAAAAABAAADIP84AAACWAAAAAACWAABAAAAAAAAAAAAAAAAAAAAAwJYAAACWAAAAlgAAAAAAAAAEgAkAAEAAAADAAQAAQAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAGAE4AAwABBAkAAQAeAAAAAwABBAkAAgAOAB4AAwABBAkAAwAmACwAAwABBAkABAAeAFIAAwABBAkABQAWAHAAAwABBAkABgAsAIYAUgBlAGEAZABtAG8AcgBwAGgAIABNAGUAdABlAHIAUgBlAGcAdQBsAGEAcgBSAGUAYQBkAG0AbwByAHAAaAAgAE0AZQB0AGUAcgAgADEALgAwAFIAZQBhAGQAbQBvAHIAcABoACAATQBlAHQAZQByAFYAZQByAHMAaQBvAG4AIAAxAC4AMABSAGUAYQBkAG0AbwByAHAAaABNAGUAdABlAHIALQBSAGUAZwB1AGwAYQByAAMAAAAAAAD/nAAyAAAAAQAAAAAAAAAAAAAAAAAAAAA=";
// Static visual assets only: the reference script and its storage are never loaded.
const v9CSS="@scope (.rt-panel){\n  /* Panel interface: header, workspace, side panel and its controls. These follow the Hermes colors. */\n  *{box-sizing:border-box}:scope{color-scheme:inherit;--line:var(--ui-stroke-tertiary,color-mix(in srgb,var(--ink) 13%,var(--panel)));--accent:var(--dt-primary,var(--theme-primary,Highlight));--well:var(--ui-bg-quaternary,color-mix(in srgb,var(--ink) 5%,var(--panel)));--active:var(--ui-bg-tertiary,color-mix(in srgb,var(--ink) 16%,var(--panel)));--rt-disabled:.5;margin:0;background:var(--ui);color:var(--ink);font:13px/1.5 -apple-system,BlinkMacSystemFont,\"Inter\",\"Segoe UI\",sans-serif;--rt-control-radius:6px;--rt-icon-radius:4px;--rt-control-height:24px;--rt-control-gap:8px;--rt-focus:var(--accent);--rt-track:var(--ui-stroke-tertiary,color-mix(in srgb,var(--muted) 35%,var(--panel)));container:rt-panel / inline-size;width:100%;min-width:0}button:where(:not([data-slot],.rt-sdk-segment button)),input,select{font:inherit;color:inherit}button:where(:not([data-slot],.rt-sdk-segment button)){cursor:pointer;background:none;border:0;padding:0}:is(button,input,select,summary,.spectrum):where(:not([data-slot],.rt-sdk-search input)):focus-visible{outline:2px solid var(--rt-focus);outline-offset:2px}button:where(:not([data-slot])):hover{color:var(--ink)}button:where(:not([data-slot],.rt-sdk-segment button)):disabled{cursor:default;opacity:var(--rt-disabled)}h1{font-size:19px;font-weight:620;letter-spacing:-.5px;margin:0}header .spacer{flex:1}.quiet{font-size:12px;color:var(--muted)}.pane{display:none;min-height:0;overflow:auto;flex:1;scrollbar-width:thin;scrollbar-color:transparent transparent;padding:16px}.pane.active{display:block}.sectionhead button{font-size:12px;font-weight:400;color:var(--muted)}.seg{display:flex;padding:2px;border-radius:6px;gap:1px}.seg button{flex:1;padding:4px 9px;color:var(--muted);border-radius:4px;font-size:13px;white-space:nowrap}.setting select{max-width:166px;border:0;background:transparent;text-align:right;color:var(--ink);padding:5px 0;cursor:pointer}.setting option{background:var(--panel)}input[type=range]{width:100%;height:22px;margin:0;appearance:none;background:transparent;cursor:pointer}input[type=range]::-webkit-slider-runnable-track{height:2px;background:#55575f;border-radius:1px}input[type=range]::-webkit-slider-thumb{appearance:none;width:10px;height:10px;border-radius:50%;background:#e6e8ec;margin-top:-4px}input[type=range]::-moz-range-track{height:2px;background:#55575f}input[type=range]::-moz-range-thumb{width:10px;height:10px;background:#e6e8ec;border:0;border-radius:50%}.rt-actions{flex-wrap:wrap}.rt-foot [data-save-error]{color:var(--dt-destructive,CanvasText)}.primary:not([data-slot]){font-weight:500;padding:5px 14px;border-radius:var(--rt-control-radius)}/* The rim comes from the theme, not the color, so dark colors still read on a dark surface. */\n  :is(.color-dot,.rt-color-trigger i){width:15px;height:15px;border:1px solid color-mix(in srgb,var(--ui-stroke-primary,var(--line)),var(--ink) 35%);border-radius:50%;flex-shrink:0}.rt-checker{--checks:repeating-conic-gradient(#dedede 0 25%,#888 0 50%) 0 0/8px 8px;background:linear-gradient(var(--overlay),var(--overlay)),var(--checks)}.hint{font-size:12px;line-height:1.45;margin:3px 0 10px}.pane:hover,.pane:focus-within{scrollbar-color:#55585f transparent}.pane::-webkit-scrollbar{width:3px}.pane::-webkit-scrollbar-thumb{background:#55585f;border-radius:3px}.meta svg,.details svg,button svg{vertical-align:middle}.numeric{display:grid;grid-template-columns:var(--rt-number-width,58px) 23px;gap:4px;flex:none;align-items:center;font-size:12px;color:var(--muted)}.numeric input{text-align:right;font-variant-numeric:tabular-nums;appearance:textfield}.numeric>input{grid-area:1/1;width:100%;min-height:28px;color:var(--ink);background:var(--well);border:1px solid var(--line);border-radius:var(--rt-control-radius);padding:3px 5px}.numeric:has(>[data-slot]){display:block;width:var(--rt-number-box)}.rt-suffix{display:flex;gap:2px;font-variant-numeric:tabular-nums}/* Keep the full number field clickable when a localized decimal fills its suffix. */\n  .rt-typography .rt-suffix{position:relative;align-items:center}.rt-typography .rt-suffix .localized-number{position:absolute;inset-inline-end:calc(100% + var(--rt-space-1,4px))}.rt-suffix .localized-number{color:var(--ink);padding:0}.localized-number{grid-area:1/1;pointer-events:none;text-align:end;padding-inline-end:6px;color:var(--ink);font-variant-numeric:tabular-nums}.numeric .unit{grid-column:2;text-align:start;white-space:nowrap}.numeric:has(.localized-number) input:not(:focus){color:transparent}.numeric:focus-within .localized-number{display:none}.numeric input::-webkit-inner-spin-button{appearance:none}.range input[type=range]{min-height:var(--rt-control-height)}.range input[type=range]::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:linear-gradient(to right,var(--accent) var(--fill),var(--rt-track) var(--fill))}.range input[type=range]::-webkit-slider-thumb{background:var(--accent);width:12px;height:12px;margin-top:-4px;border:1px solid var(--panel)}.range input[type=range]::-moz-range-track{height:4px;border-radius:2px;background:var(--rt-track)}.range input[type=range]::-moz-range-progress{height:4px;border-radius:2px;background:var(--accent)}.range input[type=range]::-moz-range-thumb{background:var(--accent)}[hidden]{display:none!important}dialog{background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:9px;padding:20px;width:min(330px,90vw)}dialog h3{margin:0 0 8px;font-size:14px}#hexError{margin:5px 0}#resetRole:disabled{opacity:.35;cursor:default}#layout .hint{font-size:12px}:is(.numeric>input,.font-name:not([data-slot])):is(:hover,:focus-visible){border-color:var(--muted)}  .rt-ic{fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.rt-hint{display:block;color:var(--muted);font-size:12px}.range input[type=number]{appearance:textfield}.rt-color-row{display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:var(--rt-control-gap);color:var(--muted)}.rt-color-row .rt-color-trigger{display:inline-flex;align-items:center;gap:6px;min-height:var(--rt-control-height);border-radius:var(--rt-control-radius);font-variant-numeric:tabular-nums}.rt-color-trigger i{display:inline-block}.rt-color-row>.rt-color-layer{flex-basis:100%}.rt-preview-workspace{container:rt-preview / inline-size;min-width:0;min-height:0;display:flex;flex-direction:column}.rt-preview-workspace > #rt-preview{flex:1;min-height:0}/* No visible effect: leftovers of the old floating color editor, sticky side panel and four-column tab grid. Kept only so computed styles stay as they were. */\n  .popover{z-index:8;overscroll-behavior:contain;border:0}.rt-side{top:16px}@container rt-panel (max-width:760px){.rt-side{top:auto;width:100%}}\n\n  /* Preview sample: the example conversation. Only .preview owns the draft palette. */\n  .preview{--bg:#101114;--card:#191b20;--sidebar:#14161a;--tablelines:#44474f;--tablerows:#20232a;--text:#e8eaf0;--secondary:#a5adb9;--headings:#f1cb68;--bold:#fff;--links:#79baff;--code:#8ada99;--accent:#58a6ff;--highlight:#253347;--selection:#58a6ff;--errors:#ff7b72;background:var(--bg);color:var(--text);border-radius:8px;min-width:0;display:flex;flex-direction:column;background-color:var(--rt-painted-bg,var(--bg));padding:0 16px;overflow:hidden}.chat{width:100%;margin:0 auto;flex:1;font-size:15px;line-height:1.7;--pg:12px;max-width:var(--rt-preview-measure,75ch);overflow:auto;min-height:0;scrollbar-width:thin;scrollbar-color:#50535b transparent;padding:0 5px 8px 2px}.question{background:var(--card);width:fit-content;max-width:94%;margin-left:auto;padding:9px 15px;border-radius:10px}.meta{color:var(--secondary);font-size:11px;text-align:right;margin:5px 0 14px}.chat h2{font-size:var(--rt-h2-size,1.4em);line-height:var(--rt-h2-line,1.3);margin:0 0 .35em;letter-spacing:-.025em;color:var(--headings);font-weight:var(--rt-strong-weight,var(--rt-heading-weight,650))}/* The settings chrome resets smoothing to auto; the transcript uses grayscale on macOS. */\n  .preview .chat{-webkit-font-smoothing:antialiased}.chat p{margin:var(--rt-paragraph-margin,0 0 var(--pg))}.preview:has(>.rt-surface-clip){position:relative;isolation:isolate}.rt-surface-clip{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;z-index:-1;--rt-chrome:var(--rt-painted-bg,var(--bg));--rt-direction:to right}:dir(rtl)>.rt-surface-clip{--rt-direction:to left}.rt-surface-clip::before{content:\"\";position:absolute;left:var(--rt-origin-x);top:var(--rt-origin-y);width:100vw;height:100vh;will-change:transform;background:linear-gradient(var(--rt-direction),color-mix(in srgb,var(--rt-chrome) var(--translucency-glass-keep,100%),transparent) var(--glass-rail-edge,0px),var(--rt-chrome) var(--glass-rail-edge,0px))}.chat :is(p,li,h2,th,td,pre,code,.question){-webkit-text-fill-color:var(--rt-body-fill,currentColor)}.chat :is(a,b,pre span,pre i,button){-webkit-text-fill-color:currentColor}.chat b{color:var(--bold);font-weight:var(--rt-strong-weight,700)}.chat a{color:var(--links);text-decoration:underline}.chat h3{font-size:var(--rt-h3-size,1.2em);font-weight:var(--rt-strong-weight,var(--rt-heading-weight,650));line-height:var(--rt-h3-line,1.3);color:var(--headings);margin:1.4em 0 .35em}.chat ul{margin:.7rem 0 1.25em}/* The Layout tab deliberately overflows to demonstrate scrolling; Typography uses the chat's intrinsic table width. */\n  .preview .chat[data-typography] .tablewrap{position:relative;width:fit-content;max-width:100%;border-color:var(--rt-table-frame,var(--tablelines));margin:.7rem 0 .5rem}.preview .chat[data-typography] table{width:auto;min-width:0;font-size:inherit}.preview .chat[data-typography] th{border-bottom:2px solid color-mix(in srgb,currentColor 60%,transparent);white-space:nowrap}.chat[data-typography] tbody tr:last-child td{border-bottom:0}.chat[data-typography] #rt-v9-copyTable{position:absolute;right:0;top:2px}@media (hover:hover){.chat[data-typography] .tablewrap:not(:hover,:focus-within) .copybtn{opacity:0;pointer-events:none}}.preview[data-layout-flags~=roundedRoomy] .chat[data-typography] p code{background:color-mix(in srgb,var(--text) 5%,transparent)}.chat li::marker{color:var(--headings)}code{color:var(--code);font-size:.91em;background:var(--card);padding:2px 4px;border-radius:3px}pre{margin:12px 0;background:var(--card);padding:14px 16px;line-height:1.65;position:relative;overflow:auto;font-size:.88em;border-radius:0;white-space:pre-wrap}pre span{color:var(--code)}pre i{font-style:normal;color:var(--links)}.tablewrap{overflow:auto;border-width:0!important;padding:0!important}table{border-collapse:collapse;width:100%;font-size:.9em;text-align:left}th,td{vertical-align:top;padding:7px 9px}th{font-weight:550;color:var(--rt-header-ink,var(--headings));background:var(--rt-header,var(--card));border-bottom:1px solid var(--tablelines)}td{color:var(--rt-row-ink,inherit);border-bottom:1px solid var(--tablelines)}tr:nth-child(even) td{background:var(--tablerows)}.details{color:var(--secondary);font-size:11px;margin:9px 0}.examples{display:flex;flex-wrap:wrap;align-items:center;font-size:11px;margin:6px 0;gap:8px}.examples span{padding:3px 6px;border-radius:3px}.composer{display:flex;align-items:center;justify-content:space-between;border:1px solid var(--tablelines);border-radius:12px;color:var(--secondary);font-size:13px;margin-top:8px;padding:7px 10px;flex:none}.send{border-radius:50%;width:27px;height:27px;background:var(--accent);color:var(--bg);display:grid;place-items:center;font-size:18px}.copybtn{float:right;font-size:11px;color:var(--secondary)}/* Lists as the chat spaces them: Hermes' prose indent (1.625em + .375em) and .5em item margins, with the family's gap between\n     items on top (Kamikodo and Calm .25em, others .75em); adjacent margins collapse as they do there. */\n  .chat :is(ul,ol){padding-left:1.625em}.chat li{padding:0 0 0 .375em;margin:.5em 0}.chat li+li{margin-top:var(--rt-li-gap,.75em)}.chat pre{padding:10px 12px;margin:10px 0}.attachment{display:flex;align-items:center;gap:10px;margin:7px 0 10px;color:var(--secondary);font-size:11px}.attachment svg{width:170px;height:60px;border:1px solid var(--tablelines);border-radius:5px;flex-shrink:0}.attachment .label{line-height:1.4}@container rt-panel (max-width:760px){.preview{padding:0 4px}.chat{overflow-wrap:anywhere}}.chat .long-code{display:none;color:inherit;font-size:inherit}.chat[data-kind=Code] .long-code{display:inline}.chat[data-kind=Text]>pre,.chat[data-kind=Text]>.tablewrap,.chat[data-kind=Text]>.attachment,.chat[data-kind=Text]>.examples,.chat[data-kind=Code]>:not(.question,.meta,pre,.details),.chat[data-kind=Tables]>:not(.question,.meta,.tablewrap,.details),.chat[data-kind=Images]>:not(.question,.meta,.attachment,.details){display:none}.chat[data-kind=Images] .attachment svg{width:min(100%,340px);height:auto}.chat[data-kind=Images] .attachment.small svg{width:140px}.chat[data-kind=Tables] table{min-width:0}.sidebar-styled>.rt-chat{border-inline-start:1px solid color-mix(in srgb,var(--text) 12%,transparent)}.preview{position:relative}.rt-menu-sample{position:absolute;inset-inline-end:24px;bottom:64px;z-index:1;display:flex;flex-direction:column;min-width:9rem;padding:4px;border-radius:6px;background:var(--card);color:var(--text);font-size:12px;line-height:1;box-shadow:0 4px 12px rgb(0 0 0/.25);pointer-events:none}.rt-menu-sample span{padding:6px 8px;border-radius:4px}.rt-menu-sample span:first-child{background:color-mix(in srgb,var(--text) 9%,transparent)}.menus-styled .rt-menu-sample{border-radius:1rem;border:1px solid color-mix(in srgb,var(--text) 14%,transparent);box-shadow:0 2px 4px -1px rgb(0 0 0/.2)}.menus-styled .rt-menu-sample span{border-radius:10px}.chat .attachment{margin-top:12px}.attachment.small svg{width:64px;height:64px;object-fit:cover;overflow:hidden}.chat .meta{display:flex;align-items:center;justify-content:flex-end;gap:7px}.chat.round-bubbles .meta{margin-right:7px}.chat:not(.round-bubbles) .meta{margin-top:-24px;margin-bottom:12px;transform:translateY(-7px);padding-right:6px}/* The time and actions (about 84px at their fixed 11px size, plus the 6px end padding) sit beside the prompt. The bubble reserves 96px for them\n     and its width cap leaves that room: 94% plus a 76px margin over-constrained a long prompt, the browser dropped the margin and the time\n     landed on the bubble's text; 76px was also narrower than the time and icons themselves. */\n  .chat:not(.round-bubbles) .question{margin-right:96px;max-width:calc(94% - 96px)}.chat .attachment .label{font-size:11px}.chat:not(.show-scrollbar){scrollbar-width:none}.chat.show-scrollbar{scrollbar-width:thin;scrollbar-color:var(--secondary) transparent}.chat .examples{gap:8px;margin:10px 0 12px;align-items:center}.chat .examples .preview-note{display:block;flex-basis:100%;padding:7px 10px;border-radius:4px;font-size:12px}.chat .attachment .label span{opacity:.8}.chat .details{margin-top:10px}.preview .chat{scrollbar-gutter:stable;overflow-anchor:none}/* The sample scrolls under the composer like a chat: its last 16px fade out, and 16px of end padding lets the reply footer clear the fade\n     at the bottom, so no line is cut flat against the composer. */\n  .preview .chat{padding-bottom:12px}/* A long code line scrolls sideways, as in Hermes. macOS overlay scrollbars hid that it continues, so it read as cut off: a styled 6px bar\n     (the ::-webkit-scrollbar form, which Chromium draws even with overlay scrollbars) shows it. Chromium ignores that form while\n     scrollbar-color is set, and the chat's scrollbar-color is inherited, so the code block resets it to auto. */\n  .preview .chat pre{scrollbar-color:auto;scrollbar-width:auto}.preview .chat pre::-webkit-scrollbar{width:6px;height:6px}.preview .chat pre::-webkit-scrollbar-track{background:transparent}.preview .chat pre::-webkit-scrollbar-thumb{border-radius:3px;background:color-mix(in srgb,var(--text) 30%,transparent)}.preview .chat .long-code{display:inline}.preview .chat pre,.chat code{font-family:var(--rt-mono);font-variant-ligatures:var(--rt-lig)}.preview .chat pre{background:var(--rt-code-card,var(--card));font-size:var(--rt-code-size);line-height:1.625;white-space:pre;border-radius:0}/* Hermes' copy icon is in the muted ink (host-panel.css gives the button the text color). */\n  .preview .chat .copybtn{color:var(--secondary)}.chat p code{background:var(--rt-inline-bg,var(--card));font-size:var(--rt-inline-size);padding:1px .1875rem;border-radius:.25rem}.chat pre span:not(.long-code){color:var(--rt-syntax)}.chat pre i{color:var(--rt-keyword)}.preview .chat pre{color:var(--rt-plain,var(--secondary));-webkit-text-fill-color:currentColor}.preview .chat pre span.plain{color:inherit}.preview .chat pre span.binding{color:var(--rt-binding,var(--links))}.preview .chat pre span.param{color:var(--rt-param,var(--links))}.preview .chat pre span.fn{color:var(--rt-fn,var(--headings))}.preview .chat pre .long-code{color:var(--rt-comment,var(--secondary));font-style:var(--rt-comment-style,italic)}.preview .chat pre .copybtn{position:absolute;right:1rem;top:.375rem;height:1.25rem;padding:0 .25rem;background:transparent;opacity:0;transition:opacity .15s}.preview .chat pre:hover .copybtn,.preview .chat pre .copybtn:focus-visible{opacity:1}/* With the layout override off, Hermes still gives cards and tables native corners. */\n  .preview:not([data-layout-flags~=roundedRoomy]) .chat[data-typography] pre{max-height:7.5rem;box-sizing:border-box}.preview:where(:not([data-layout-flags~=roundedRoomy])) .chat pre{border-radius:.625rem}.preview:where(:not([data-layout-flags~=roundedRoomy])) .tablewrap{border-radius:.375rem}.preview:where(:not([data-layout-flags~=roundedRoomy])) .chat[data-typography] :is(th,td){padding:var(--rt-cell-padding,.375rem .625rem);line-height:1.375}.preview:where(:not([data-layout-flags~=roundedRoomy])) .chat[data-typography] th{font-size:var(--rt-caption-size);font-weight:500;line-height:calc(24 / 14)}/* Rounded and roomy, as layout.js roundedRoomy draws the chat: the card's 12px corner (its padding stays Hermes' 10px 12px),\n     inline code at .88em with .08em .3em padding, tables with an 8px corner and cells at the chat's 13px scale (or the saved size),\n     19/13 lines, .7em 1em padding and a 600 header. */\n  .preview[data-layout-flags~=roundedRoomy] pre{border-radius:.75rem}.preview[data-layout-flags~=roundedRoomy] .chat p code{font-size:.88em;padding:.08em .3em;border-radius:.25rem}.preview[data-layout-flags~=roundedRoomy] .tablewrap{border-radius:8px}.preview[data-layout-flags~=roundedRoomy] .chat :is(th,td){font-size:var(--rt-cell-size,1em);line-height:calc(var(--rt-cell-size,1em) * 19 / 13);padding:var(--rt-cell-padding,.7em 1em)}.preview[data-layout-flags~=roundedRoomy] .chat th{font-weight:600}.preview[data-layout-flags~=wrapCode] pre{white-space:pre-wrap;overflow-wrap:anywhere}.preview:not([data-layout-flags~=messageBubble]) .question,.preview:not([data-layout-flags~=composer]) .composer{border-radius:3px}.preview[data-layout-flags~=composer] .composer{border-radius:12px;box-shadow:0 2px 8px #0002}.preview:not([data-layout-flags~=replyFooter]) .details{text-align:right}.preview:not([data-layout-flags~=smallImages]) .attachment.small svg{width:170px;height:60px}.preview:not([data-layout-flags~=tableLines]) td{border-bottom:none}.preview[data-layout-flags~=stripedRows] tbody tr:nth-child(even) td{background:var(--tablerows)}.preview:not([data-layout-flags~=tableCopy]) #rt-v9-copyTable{display:none}.preview[data-layout-flags~=wideTables] table{min-width:max(640px,calc(100% + 6rem))}/* The example block under the sample: the highlight note, a sentence with selected words, and a tool row with an error. */\n  .chat .examples{display:block;font-size:inherit}.chat .examples .preview-note{background:var(--highlight);color:var(--text)}.chat .examples .rt-ex-text{margin:var(--pg) 0 6px}.chat .examples .rt-ex-sel{padding:1px 2px;border-radius:2px;background:var(--selection);color:var(--rt-selection-ink,var(--bg));-webkit-text-fill-color:currentColor}.chat .examples .rt-ex-tool{display:flex;align-items:center;min-height:24px;font-size:12px}.chat .examples .rt-ex-err{padding:0;color:var(--errors);-webkit-text-fill-color:currentColor}.composer svg{margin-left:auto}.preview[data-rt-codex] .chat :is(pre,.question){border-radius:.75rem}.preview[data-rt-codex] .tablewrap{border-radius:.5rem}.preview[data-rt-codex] .tablewrap :is(th,td){padding:.7em 1em}\n}\n/* SDK PopoverContent is portalled outside .rt-panel; style only our own editor. */\n@scope (.rt-color-layer){\n  .rt-color-fields{display:grid;gap:8px;min-width:0;padding:4px;color:var(--theme-foreground,CanvasText)}.rt-ic{fill:none;stroke:currentColor;stroke-width:1.6}\n}\n/* Shared by both color editors: Colors (.popover, in the panel) and Layout (.rt-color-layer, maybe portalled). */\n@scope (.popover,.rt-color-layer){\n  .spectrum{position:relative;width:100%;height:140px;border-radius:4px;cursor:crosshair;touch-action:none}.point{position:absolute;width:12px;height:12px;border:2px solid white;border-radius:50%;box-shadow:0 0 0 1px black;transform:translate(-50%,-50%);pointer-events:none}:is(.rt-hue-strip,.opacity-strip){position:relative;height:8px;border-radius:4px}.rt-hue-strip{background:linear-gradient(to right,red,#ff0,lime,cyan,blue,magenta,red)}:is(.rt-hue-strip,.opacity-strip) input{position:absolute;top:50%;left:0;transform:translateY(-50%);width:100%;height:24px;margin:0;appearance:none;background:transparent;cursor:pointer}:is(.rt-hue-strip,.opacity-strip) input::-webkit-slider-runnable-track{height:8px;background:transparent}/* A light rim and dark center remain distinguishable over a spectrum or checkerboard. */\n  :is(.rt-hue-strip,.opacity-strip) input::-webkit-slider-thumb{appearance:none;box-sizing:border-box;width:14px;height:14px;margin-top:-3px;border:2px solid white;border-radius:50%;background:#202020;box-shadow:0 0 0 1px #202020}:is(.spectrum,input[type=range]):focus-visible{outline:2px solid var(--rt-focus,var(--dt-ring,Highlight));outline-offset:2px}/* Format, then the value with its actions; together they move below the format only when the row is too narrow (visual order = keyboard order). */\n  .hexrow{display:flex;flex-wrap:wrap;align-items:center;gap:4px}.rt-code{display:flex;flex:1 1 min(100%,13rem);align-items:center;gap:4px;min-width:0}.hexrow input{flex:1;min-width:0;font:12px/1rem ui-monospace,monospace}:is(.hexrow,.opacity-row) :is(input,select,[data-slot=select-trigger]){min-height:28px}.hexrow [data-slot=select-trigger]{width:auto}@media(max-height:560px){.spectrum{height:110px}}\n}";
// Markup is a build-time constant from the reference conversation, with no script or event handlers. No user or storage content is interpolated.
const hostPanelCSS=`@scope (.rt-panel){
.rt-view>.sectionhead{margin-bottom:10px}.rt-view>.seg button{min-height:24px}
.look-name{display:flex;flex-wrap:wrap;gap:6px;align-items:center;flex:1 1 200px;min-width:0}.look-name input:not([data-slot]),.font-options{background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:var(--rt-control-radius)}.look-name input{flex:1 1 90px;min-width:0}.look-name input:not([data-slot]){padding:4px 6px}.look-name small{flex-basis:100%;font-weight:400}
:scope{-webkit-font-smoothing:auto;--rt-tabs-h:44px;--rt-gutter:clamp(10px,1.5cqi,24px);--ui:var(--ui-bg-chrome,var(--theme-background-seed,Canvas));--panel:var(--ui-bg-editor,var(--theme-card-seed,Canvas));--ink:var(--ui-text-primary,var(--theme-foreground,CanvasText));--muted:var(--ui-text-secondary,var(--dt-muted-foreground,GrayText))}.seg button[aria-pressed=true]{box-shadow:none;text-decoration:underline;text-underline-offset:.2em}.chat ul{list-style:disc outside}.chat li{display:list-item}.wide-spacing :is(.question,p,li,h2){letter-spacing:.12em;word-spacing:.16em}.wide-spacing :is(code,pre){letter-spacing:normal;word-spacing:normal}.details svg,.rt-restore svg{display:inline;vertical-align:middle}.composer .send svg{margin:0}header button:is([aria-haspopup=dialog],.rt-restore):not([data-slot]){min-width:28px;min-height:28px;display:grid;place-items:center;border-radius:6px}#rt-preview .rt-chat{box-sizing:content-box;width:stretch}

  .preview[data-layout-flags~=wideTables] .tablewrap{overflow-x:auto}.preview:not([data-layout-flags~=stripedRows]) tbody tr:nth-child(even) td{background:transparent}.preview .examples span{border-radius:3px}header button .rt-ic{display:block;width:16px;height:16px;margin:auto}:is(.popover .hexrow,.popover .opacity-row,.look-name,.rt-color-fields) input[aria-invalid=true]{border-color:var(--dt-destructive,MarkText);border-style:dashed}.role,.hexrow button,.hint,.contrast,.readability,.readability button{color:var(--muted)}.role:is(:hover,.active),.seg{background:var(--well)}.seg button:is(.active,[aria-pressed=true]){background:var(--active);color:var(--ink)}.rt-color-row,.role{min-height:35px}.rt-color-trigger{font:12px ui-monospace,monospace;font-variant-numeric:tabular-nums}:is(.inspector,header) button:not([data-slot]):hover{color:var(--ink)}button.primary:not([data-slot]){background:var(--accent);color:var(--dt-primary-foreground,var(--panel))}

  /* The top row (tabs and tools) and the work area share one 1200px column and one inline gutter: --rt-gutter, which is 0 in the redesigned
     shell so every text edge meets Hermes' own page title (below), and a small inset elsewhere. One hairline under the top row. */
  header{display:flex;align-items:center;flex-wrap:nowrap;gap:8px;position:relative;min-height:var(--rt-tabs-h);max-width:1200px;margin:auto;padding:0 var(--rt-gutter);border-bottom:1px solid var(--line)}header h1{font-size:19px;line-height:1.25}header .rt-restore{margin-inline-start:0}/* Settings at the left, preview at the right, about 45/55; the settings column never drops under 330px. Each column keeps 16px to the
     hairline between them (the settings rows pad themselves, shell.css). */
  .rt-work{display:grid;align-items:stretch;margin:auto;max-width:1200px;padding:12px var(--rt-gutter);gap:0;grid-template-columns:minmax(330px,45fr) minmax(0,55fr);grid-template-rows:minmax(0,1fr);height:min(100dvh - 30px - var(--rt-tabs-h),var(--rt-work-h,100dvh))}.rt-preview-workspace{padding-inline-start:var(--rt-space-4)}/* The inspector is part of the panel, not a card of its own: a hairline separates it from the preview. */
  .rt-side{container:rt-inspector / inline-size;display:flex;flex-direction:column;min-width:0;min-height:0;background:transparent;border:0;border-inline-end:1px solid var(--line);border-radius:0}.rt-tabs[data-pointer] button:focus-visible{outline:none}.rt-foot{display:flex;flex:none;flex-wrap:wrap;align-items:center;font-size:12px;color:var(--muted)}.rt-actions{display:flex;align-items:center;gap:8px;margin-inline-start:auto}.rt-actions button:not([data-slot]){min-height:28px}.rt-actions .primary:not([data-slot]){min-width:57px}/* Native <dialog>: an SDK Dialog portals out of this scoped style and away from the settings it searches. The skin follows Hermes DialogContent. */
  .rt-dialog{margin:auto;padding:16px;border:1px solid var(--stroke-nous,var(--line));border-radius:var(--radius-xl,12px);background:var(--ui-chat-bubble-background,var(--panel));box-shadow:var(--shadow-nous,none);color:var(--ink);width:min(38rem,94%);max-height:84dvh;overflow:auto}dialog::backdrop{background:rgb(0 0 0 / .22);backdrop-filter:blur(2px)}.rt-dialog-head,.rt-results button{display:flex;align-items:center;justify-content:space-between;gap:12px}.rt-dialog-head h2{font-size:15px;font-weight:600}.rt-dialog input[type=search]{width:100%;background:var(--ui);color:var(--ink);padding:6px;border:1px solid var(--line)}.rt-results{padding:0;list-style:none}.rt-results button{min-height:32px;padding:0 8px;width:100%;border-radius:6px;font-size:13px;text-align:start}.rt-results small{flex:none;font-size:12px;color:var(--muted)}.rt-results button[data-active]{background:var(--rt-hover,var(--well))}@media(forced-colors:active){.rt-results button[data-active]{outline:1px solid Highlight;outline-offset:-1px}}.preview .copybtn{background:var(--card);color:var(--text)}#rt-preview{position:relative}@container rt-panel (max-width:760px){
    header{gap:4px}  .rt-work{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(110px,36%) minmax(200px,1fr);min-height:350px;padding:8px var(--rt-gutter);gap:8px}  .rt-preview-workspace{padding-inline-start:0}  .rt-work:has(>.rt-preview-workspace[data-expanded=false]){grid-template-rows:auto minmax(200px,1fr)}  .rt-side{border-inline-end:0;border-top:1px solid var(--line)}}@container rt-inspector (max-width:375px){
    .rt-body{--rt-number-width:54px}}.setting [role=switch]{flex:none;margin-inline-start:auto}:is(.setting,header) input[role=switch]{margin-block:0;margin-inline-end:0;accent-color:var(--accent)}@media(prefers-reduced-motion:reduce){:scope *{animation:none!important;transition:none!important;scroll-behavior:auto!important}}@media(prefers-contrast:more){
    :is(.rt-side,header,.rt-dialog){--muted:var(--ink);--line:var(--ink);--rt-focus:var(--ink)}}@media(forced-colors:active){
    .rt-tabs button.active{border-color:Highlight}  /* The SDK marks the chosen segment with fill and shadow only, which forced colors drop. */
    .rt-sdk-segment button[aria-pressed=true]{text-decoration:underline;text-underline-offset:.2em}  :is(.popover,.look-name,.rt-color-fields) input[aria-invalid=true]{border:2px dashed CanvasText}  :is(.rt-side,header,.rt-dialog,.rt-preview-workspace) :focus-visible{outline:2px solid Highlight}  .range input[type=range]{appearance:auto;accent-color:auto}  .range input[type=range]::-webkit-slider-thumb{appearance:auto}  [data-slot=switch-thumb]{border:1px solid ButtonText}}
}
@media(forced-colors:none){
  @scope (.dark .rt-panel){
    /* Labels use the shared row ink in every category. */
    .rt-side{--rt-setting-ink:color-mix(in srgb,var(--ink) 65%,var(--muted))}}
}
/* Portal draws its own "Readmorph" page title; ours would be a second heading on screen and for screen readers. */
:root[data-shell='portal'] .rt-panel>header>h1{display:none}
/* V5: Hermes centres a settings page in an 880px column. The panel keeps that column's left edge (level with Hermes' page title;
   --rt-gutter is 0 here, so the tabs, the setting labels and the signature start on that same edge)
   and grows to the right into the page's free margin, up to 1200px, leaving 40px before the window edge. Only the panel's own box
   is sized; if Hermes' page geometry differs, the min() falls back to the column it is given. The negative end margin keeps the
   column's scroll width unchanged, so the page never gains a horizontal scrollbar. */
:root[data-shell='portal'] .rt-panel{--rt-gutter:0px;--rt-panel-w:var(--rt-page-w,min(1200px,max(100%,100% + (100vw - var(--portal-rail-width,80px) - 100%) / 2 - 40px)));
  box-sizing:border-box;width:var(--rt-panel-w);max-width:none;margin-inline-end:calc(100% - var(--rt-panel-w))}
/* V6.1: Readmorph's page gets its own Settings column. Hermes centres Settings in a 640px column (its --portal-settings-column); here the column
   is 1200px (the panel's own maximum) plus Hermes' insets, still centred, so the gutters left and right are equal and the panel fills the column (it no longer
   bleeds into the right gutter: --rt-page-w). The page title, Hermes' H1, is 24px/500 without display tracking, with 24px above the breadcrumb, matching the Plugins list.
   The :has() starts at the page column (never at the root). If Hermes renames the slot, its own column and title return. */
:root[data-shell='portal'] [data-page-surface] [data-slot='overlay-main']:has(.rt-panel){--portal-settings-column:calc(75rem + 2 * var(--portal-settings-inset,1.5rem));--portal-page-top-breadcrumb:1.5rem;--rt-page-w:100%} :root[data-shell='portal'] [data-page-surface] [data-slot='overlay-main']:has(.rt-panel) h1:not(.rt-panel h1){font-size:1.5rem;font-weight:500;line-height:1.25;letter-spacing:0}
/* Portal draws a segmented control on a page at its 36px page scale (3px track padding, 28px options) with rules that outrank the panel's
   scoped ones. Readmorph's own segments (class given by the panel) keep the panel's 28px control height: a 2px track and 24px options. */
:root[data-shell='portal'] .rt-panel .rt-sdk-segment.rt-sdk-segment{min-height:28px;padding:2px}
:root[data-shell='portal'] .rt-panel .rt-sdk-segment.rt-sdk-segment>button{min-height:24px;font-weight:500}
/* Readmorph's tooltips (class from withTip): Hermes draws an inverted bubble, white on a dark panel. Here they take the floating surface of the
   current theme with its ink and hairline, like a popover. Unlayered, so this beats the bubble's Tailwind fill; the doubled class beats its arrow fill. */
.rt-tip,.rt-tip .tooltip-bubble-label{font-size:12px;line-height:1.4;max-inline-size:min(18rem,calc(100vw - 24px));white-space:normal;overflow-wrap:anywhere}
.rt-tip{background:var(--portal-surface-elevated,var(--dt-popover,Canvas));color:var(--ui-text-primary,var(--dt-popover-foreground,CanvasText));
  box-shadow:0 0 0 1px var(--portal-stroke-floating,var(--ui-stroke-tertiary,transparent))}
.rt-tip.rt-tip svg{fill:var(--portal-surface-elevated,var(--dt-popover,Canvas))}
@media(forced-colors:active){.rt-tip{border:1px solid CanvasText}}
`;
// V3 area sheets, after the old ones; their order is the cascade order.
const v3CSS="@scope (.rt-panel){\n  /* Shared scale for every area. Colors stay the panel aliases (--ink, --muted, --line, --accent, --well), which follow Hermes' --ui-* values. */\n  :scope{\n    --rt-space-1:calc(4px * var(--spacing-mul,1));--rt-space-2:calc(8px * var(--spacing-mul,1));--rt-space-3:calc(12px * var(--spacing-mul,1));\n    --rt-space-4:calc(16px * var(--spacing-mul,1));--rt-space-6:calc(24px * var(--spacing-mul,1));\n    --rt-row-height:calc(var(--rt-field-height,28px) + var(--rt-space-1));--rt-setting-height:var(--rt-row-height);--rt-icon-size:16px;--rt-hit:28px;\n    /* Icons are 16px; only the disclosure caret is 12px. */\n    /* The preview composer's outer height (27px send button, 7px padding, 1px border each side); the Save row matches it so the two line up. */\n    --rt-composer-h:43px;\n    /* Radius family: controls (fields, segmented tracks, buttons, icon-button and row hover surfaces) 6px; small samples, strips and segments inside a track 4px; cards 8px. */\n    --rt-radius-control:6px;--rt-radius-icon:var(--rt-icon-radius);--rt-radius-card:8px;\n    --rt-text-xs:.6875rem;--rt-text-sm:.75rem;--rt-text-md:.8125rem;--rt-text-lg:.9375rem;\n    --rt-text:var(--ink);--rt-text-muted:var(--muted);--rt-text-faint:var(--ui-text-tertiary,var(--muted));\n    --rt-row-fill:color-mix(in srgb,var(--rt-text) 6%,transparent);\n    --rt-divider:var(--ui-stroke-quaternary,var(--line));--rt-hover:var(--ui-row-hover-background,var(--well));--rt-selected:var(--active)}\n\n  /* Keep the panel close to Hermes' page surface. Desaturate only checked switches, preserving brand actions and focus. */\n  @media (forced-colors:none) and (prefers-contrast:no-preference){\n    :scope{background-color:color-mix(in srgb,var(--ui) 40%,var(--theme-background-seed,var(--ui-bg-editor,var(--ui))))}  :scope [role=switch]{--portal-surface-brand:color-mix(in oklch,var(--rt-brand) 72%,var(--rt-text-muted));accent-color:var(--portal-surface-brand)}}\n\n  /* Type scale: labels 13/400, control text 13/500, section labels 12/500 muted in sentence case, hints 12/400 muted, the signature 11/400.\n     Section labels share one look everywhere, the one Hermes gives its own sidebar headings. */\n  .sectionhead{display:flex;align-items:center;justify-content:space-between;gap:var(--rt-space-2);margin:var(--rt-space-4) 0 var(--rt-space-1);font-size:var(--rt-text-sm);font-weight:500;color:var(--rt-text-muted)}.sectionhead:first-child{margin-top:0}.sectionhead :is(h2,h3){margin:0;font:inherit;color:inherit}\n\n  /* Setting row: label left, control right, one line, 32px (a 28px control and 2px above and below); the optional hint sits small and faint under the label. */\n  .setting{display:flex;align-items:center;justify-content:space-between;gap:var(--rt-space-3);min-height:var(--rt-setting-height);padding-block:calc(var(--rt-space-1) / 2);font-size:var(--rt-text-md);color:var(--rt-text)}.setting>:last-child{flex:none}/* A label beside a segmented choice stays on one line; when both do not fit, the choice moves under it. */\n  .setting:has(>[role=group]>.rt-sdk-segment){flex-wrap:wrap;row-gap:var(--rt-space-1)}.setting:has(>[role=group]>.rt-sdk-segment)>:first-child{white-space:nowrap}.rt-setting-label{display:grid;gap:2px;min-width:0}.rt-setting-hint{font-size:var(--rt-text-sm);line-height:1.45;color:var(--rt-text-muted)}/* Color setting rows (Layout) read like every other setting row: ink label, row height; the value stays muted. */\n  .rt-color-row{min-height:var(--rt-row-height);font-size:var(--rt-text-md);color:var(--rt-text)}.rt-color-row .rt-color-trigger{color:var(--rt-text-muted)}\n\n  /* Range: label, slider and value on one row when the inspector is wide enough; label and value over the slider when it is narrow. */\n  .range{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:\"label value\" \"slider slider\";align-items:center;column-gap:var(--rt-space-3);min-height:var(--rt-setting-height);padding-block:calc(var(--rt-space-1) / 2);font-size:var(--rt-text-md)}.range .labels{display:contents}.range .labels>label{grid-area:label;color:var(--rt-text);min-width:0}.range .numeric{grid-area:value}.range input[type=range]{grid-area:slider;min-width:0}@container rt-inspector (width > 375px){\n    .range{grid-template-columns:minmax(0,1fr) minmax(0,1.2fr) auto;grid-template-areas:\"label slider value\"}}\n\n  /* Group: a plain disclosure, no divider or card; groups are 8px apart. Any number may be open. */\n  .rt-v9-fold:not(:first-child){margin-top:var(--rt-space-2)}.rt-v9-fold>summary{display:flex;align-items:center;justify-content:space-between;gap:var(--rt-space-2);min-height:var(--rt-row-height);list-style:none;cursor:pointer;font-size:var(--rt-text-md);font-weight:500;color:var(--rt-text);border-radius:var(--rt-radius-control)}.rt-v9-fold>summary::-webkit-details-marker{display:none}.rt-v9-fold[open]{padding-bottom:var(--rt-space-2)}.rt-caret{flex:none;color:var(--rt-text-muted)}.rt-v9-fold>summary>svg.rt-caret{transition:transform .12s}.rt-v9-fold[open]>summary>svg.rt-caret{transform:rotate(90deg)}\n\n  @media (prefers-reduced-motion:reduce){.rt-v9-fold>summary>svg.rt-caret{transition:none}}\n}\n/* One field look everywhere, also in the color editor when it is portalled out of the panel. */\n@scope (.rt-panel,.rt-color-layer,.rt-select-layer){\n  /* Fields, segmented tracks and the Themes mode switch share one surface; in the redesigned shell it is Portal's own field (Portal also skins the SDK controls). */\n  :scope{--rt-field-height:28px;--rt-field-bg:var(--portal-surface-field,var(--ui-bg-quaternary,var(--well)));--rt-field-bg-hover:var(--ui-bg-tertiary,var(--active));\n    --rt-field-edge:var(--portal-stroke-field,var(--ui-stroke-quaternary,transparent));--rt-field-edge-hover:var(--ui-stroke-secondary,var(--line));--rt-field-focus:var(--dt-composer-ring,var(--accent));\n    /* Portal's control scalars inside Readmorph's own UI. Portal styles SDK fields and segments with rules that outrank ours and read these variables:\n       its 3px/2px corners made segments read as square blocks and its 24% field stroke drew hard number-field edges. The design's 6px control and\n       4px inner corners, and a 12% stroke (the field fill still marks the box; hover and focus keep their stronger edges), apply instead.\n       Its control text follows its 14px body step; inside Readmorph's UI that step is 13px, the size of the labels beside the controls. */\n    --portal-radius-control:6px;--portal-radius-chip:4px;--portal-type-body-size:.8125rem;--portal-type-ui-size:.8125rem;--portal-stroke-field:color-mix(in srgb,var(--ui-text-primary,CanvasText) 12%,transparent);\n    /* Chosen segment: the page ink at 12% over the field, so it reads as a lighter pill in dark themes and a darker one in light themes. */\n    --rt-segment-selected:color-mix(in srgb,var(--ui-text-primary,CanvasText) 12%,transparent);--rt-segment-track:color-mix(in srgb,var(--ui-text-primary,CanvasText) 6%,transparent);\n    /* The redesigned shell paints SDK switches, the primary button, chosen segments and focus rings with its own brand blue.\n       Inside Readmorph's own UI they follow the theme's accent (Hermes' primary) instead; the rest of Hermes keeps its brand color. */\n    --rt-brand:var(--dt-primary,var(--accent,Highlight));\n    --portal-surface-brand:var(--rt-brand);--portal-surface-brand-hover:color-mix(in srgb,var(--rt-brand) 88%,var(--ui-text-primary,CanvasText));\n    --portal-surface-brand-pressed:color-mix(in srgb,var(--rt-brand) 80%,var(--ui-text-primary,CanvasText));\n    --portal-text-on-brand:var(--dt-primary-foreground,Canvas);--portal-text-brand:var(--rt-brand);--portal-focus-ring-color:var(--rt-brand);\n    --portal-surface-brand-selected:color-mix(in srgb,var(--rt-brand) 16%,transparent);--portal-surface-control-toggled:color-mix(in srgb,var(--rt-brand) 16%,transparent)}\n\n  /* Field surface: a light fill and a faint edge instead of Hermes' recessed outline; focus keeps Hermes' own ring color.\n     The chrome is the SDK group when the Input has a prefix or suffix, else the input itself (data-slot=input); plain inputs are the no-SDK fallback. */\n  :is([data-slot=input-group],input[data-slot=input]:not([data-slot=input-group] *),.numeric>input,.font-name:not([data-slot])){border:1px solid var(--rt-field-edge);border-radius:var(--rt-radius-control,6px);background:var(--rt-field-bg);box-shadow:none;font-weight:500;font-variant-numeric:tabular-nums;transition:border-color .15s,background-color .15s}:is([data-slot=input-group],input[data-slot=input]:not([data-slot=input-group] *),.numeric>input,.font-name:not([data-slot])):hover{border-color:var(--rt-field-edge-hover);background:var(--rt-field-bg-hover)}:is([data-slot=input-group]:focus-within,input[data-slot=input]:not([data-slot=input-group] *):focus,.numeric>input:focus,.font-name:not([data-slot]):focus){border-color:var(--rt-field-focus);background:var(--rt-field-bg)}:is([data-slot=input-group]:has(>input[aria-invalid=true]),input[data-slot=input][aria-invalid=true]:not([data-slot=input-group] *)){border-color:var(--dt-destructive,MarkText)}/* The input inside a group draws nothing itself (Tailwind does this in Hermes; stated here so no second edge can appear). */\n  [data-slot=input-group]>input{flex:1;min-width:0;border:0;background:transparent;box-shadow:none;outline:none;padding:0}[data-slot=input-group]{display:flex;align-items:center;gap:var(--rt-space-1)}.numeric [data-slot=input-group]>input{color:var(--rt-text)}:is(.numeric,.font-picker,.look-name) :is([data-slot=input-group],input[data-slot=input]:not([data-slot=input-group] *)){min-height:var(--rt-field-height)}/* Number fields: value right-aligned, the unit in a fixed slot after it so values line up across rows. */\n  .rt-suffix{gap:var(--rt-space-1)}.rt-suffix .unit{min-width:1.5em;text-align:start}\n\n  /* Segmented control (SDK and the plain fallback): the track is a field fill (28px, 6px corners); the chosen option is a 4px pill. */\n  /* One edge only: the track is a plain field fill with no ring, the chosen option a neutral raised pill (no accent hairline, no shadow).\n     Portal paints SDK segments with higher-specificity rules that read its own variables, so those variables are set here instead of fighting the rules:\n     its track ring and the chosen option's brand hairline become transparent, its brand tint becomes the neutral pill. */\n  /* The Themes mode switch (Readmorph's own pressed icon buttons) reads the same Portal variables for its pressed look. */\n  .rt-mode-seg{--portal-text-brand:transparent;--portal-surface-brand-selected:var(--rt-segment-selected);--portal-surface-control-toggled:var(--rt-segment-selected);--portal-radius-control:4px}/* Track: 6% page ink, so it still reads on a light panel (Portal's field fill is 2% there); the chosen pill is 12%. */\n  :is(.rt-sdk-segment,.seg){--portal-stroke-field:transparent;--portal-text-brand:transparent;--portal-surface-brand-selected:var(--rt-segment-selected);\n    --portal-surface-field:var(--rt-segment-track);\n    box-sizing:border-box;min-height:var(--rt-field-height);padding:2px;border-radius:var(--rt-radius-control,6px);background:var(--rt-segment-track);box-shadow:none}:is(.rt-sdk-segment,.seg) button{border:0;border-radius:var(--rt-radius-icon,4px);font-size:var(--rt-text-md,.8125rem);font-weight:500}:is(.rt-sdk-segment,.seg) button:not(.active,[aria-pressed=true]){background:transparent;color:var(--rt-text-muted,var(--ui-text-secondary))}:is(.rt-sdk-segment,.seg) button:is(.active,[aria-pressed=true]){background:var(--rt-segment-selected);color:var(--rt-text,var(--ui-text-primary));box-shadow:none}/* Switch knob: Hermes draws the checked knob in the theme's on-accent ink, which is near black on light accents (harsh in dark themes).\n     Readmorph's switches keep a light knob, as Portal does on its brand track; a hairline keeps it distinct on pale accents.\n     :scope and the paired track raise this above Portal's rule (0,4,0) without !important. */\n  :scope [data-slot=switch][data-state=checked]>[data-slot=switch-thumb][data-state=checked]{background:#fff;box-shadow:0 0 0 .5px rgb(0 0 0/.18)}/* Off switch: no outline, the same pill as on with a neutral 22% ink track. The knob (Hermes' foreground ink) carries the state against it in light and dark.\n     The role attribute only lifts this above Portal's unchecked rule (0,3,0). */\n  :scope [role=switch][data-slot=switch][data-state=unchecked]{border-color:transparent;background:color-mix(in srgb,var(--ui-text-primary,CanvasText) 22%,transparent)}:scope [role=switch][data-slot=switch][data-state=unchecked]:hover:not(:disabled){background:color-mix(in srgb,var(--ui-text-primary,CanvasText) 30%,transparent)}/* Icon-only buttons, panel and color editor alike: a 28px ghost box (at least), 6px hover surface, muted glyph, visible keyboard ring.\n     Areas only add a pressed look; the glyph size comes from icon() (see icons.js). */\n  .rt-icon-button{display:inline-grid;place-items:center;flex:none;min-width:var(--rt-hit,28px);min-height:var(--rt-hit,28px);padding:0;border:0;border-radius:var(--rt-radius-control,6px);color:var(--rt-text-muted,var(--ui-text-secondary,currentColor));background:transparent;box-shadow:none}.rt-icon-button:not(:disabled,[aria-disabled=true],[aria-pressed=true]):hover{color:var(--rt-text,var(--ui-text-primary,currentColor));background:var(--rt-hover,var(--ui-row-hover-background))}.rt-icon-button:disabled{opacity:var(--rt-disabled,.5)}.rt-icon-button:focus-visible{outline:2px solid var(--rt-focus,var(--dt-ring,Highlight));outline-offset:2px}.rt-icon-button .rt-ic{display:block}/* Secondary button, one look wherever the panel offers a second action (Use 110%, Fix all, Edit color, the import review):\n     a neutral fill, 28px, 13/500, 6px corners, no outline. Hold to compare (preview.css) draws the same.\n     Portal paints these SDK buttons from its control variables (fill, hover, pressed, a 1px stroke), so the look is set through them too. */\n  :is(.rt-secondary,.rt-recommend,.rt-import-actions button){--portal-surface-control:var(--rt-segment-track);--portal-surface-control-hover:var(--rt-segment-selected);--portal-surface-control-pressed:var(--rt-segment-selected);--portal-stroke-control:transparent;height:var(--rt-hit,28px);min-height:var(--rt-hit,28px);padding:0 var(--rt-space-3,12px);border:0;border-radius:var(--rt-radius-control,6px);font-size:var(--rt-text-md,.8125rem);font-weight:500;line-height:1;color:var(--rt-text,var(--ui-text-primary));background:var(--rt-segment-track);box-shadow:none}:is(.rt-secondary,.rt-recommend,.rt-import-actions button):not(:disabled):hover{background:var(--rt-segment-selected)}:is(.rt-secondary,.rt-recommend,.rt-import-actions button):focus-visible{outline:2px solid var(--rt-focus,var(--dt-ring,Highlight));outline-offset:2px}@media (forced-colors:active){:is(.rt-secondary,.rt-recommend,.rt-import-actions button){border:1px solid ButtonText}}@media (prefers-reduced-motion:reduce){:is([data-slot=input-group],input[data-slot=input]){transition:none}}@media (prefers-contrast:more){:scope{--rt-field-edge:var(--ink,CanvasText);--rt-field-edge-hover:var(--ink,CanvasText)}}\n}\n"+"@scope (.rt-panel){\n  /* One top row: the category tabs at the left; Search, Restore and the on/off switch (with its visible caption) at the right.\n     One hairline under it. The signature sits in the footer. */\n  .rt-tools{display:flex;flex:none;align-items:center;gap:var(--rt-space-1)}.rt-tools .rt-icon-button{width:var(--rt-hit);height:var(--rt-hit)}.rt-byline{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--rt-text-xs);line-height:1.25;color:var(--rt-text-faint)}.rt-enable{display:inline-flex;align-items:center;gap:var(--rt-space-2);margin-inline-start:var(--rt-space-2);font-size:var(--rt-text-md);color:var(--rt-text-muted)}\n\n  /* Category tabs: as wide as their labels, left-aligned, 16px apart; the first label starts on the content edge.\n     The chosen one is a 2px underline in the text color, as wide as its label, on the row's hairline (a border, so forced colors keep it).\n     The tabs keep their names at every width: when they do not fit beside the tools the row scrolls sideways (arrow keys and focus bring a tab\n     into view); 4px of padding (taken back by the margin) leaves room for the focus ring. */\n  .rt-tabs{display:flex;flex:0 1 auto;align-items:center;gap:var(--rt-space-4);box-sizing:border-box;height:var(--rt-tabs-h);min-width:0;margin-inline:-4px;padding-inline:4px;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x mandatory;scroll-padding-inline:4px}/* A row that scrolls stops on whole tab names. */\n  .rt-tabs>button{scroll-snap-align:start}.rt-tabs button{position:relative;display:flex;flex:none;align-items:center;justify-content:center;height:var(--rt-hit);min-width:0;padding:0;border:0;border-radius:var(--rt-radius-icon);color:var(--rt-text-muted);background:transparent;font-size:var(--rt-text-md);font-weight:500}.rt-tabs button:hover{color:var(--rt-text);background:transparent}.rt-tabs button.active{color:var(--rt-text);background:transparent}.rt-tabs button.active::after{content:\"\";position:absolute;inset-inline:0;bottom:calc((var(--rt-hit) - var(--rt-tabs-h)) / 2);border-bottom:2px solid currentColor}.rt-tabs button:focus-visible{outline:2px solid var(--rt-focus);outline-offset:2px}.rt-tabs .rt-ic{display:none;flex:none}.rt-tab-label{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.25}@container rt-panel (max-width:620px){\n    /* A narrow top row: the tabs close up to 12px and the switch drops its caption (its name stays), so tabs and tools fit down to about 420px. */\n    .rt-tabs{flex:1 1 0;gap:var(--rt-space-3)}.rt-enable-caption{display:none}header .spacer{display:none}  /* Where the panel draws its own title (not in the redesigned shell), the title takes a line of its own above the row. */\n    header{flex-wrap:wrap}header h1{flex-basis:100%;padding-top:var(--rt-space-2)}}\n\n  @container rt-panel (max-width:460px){\n    /* Let keyboard focus reveal the whole tab even when it falls between snap points. */\n    .rt-tabs{gap:clamp(6px, calc(10cqi - 33px), 8px);scroll-snap-type:none}  .rt-tabs button{font-size:var(--rt-text-sm)}  .rt-tools{gap:2px}  .rt-enable{margin-inline-start:2px}}/* Appearance and Reading align with the preview bar. A standalone category reset fits in the toolbar. */\n  .rt-tools>.rt-category-head{height:var(--rt-hit);padding:0}.rt-category-head{display:flex;flex:none;align-items:center;justify-content:flex-end;gap:var(--rt-space-2);height:calc(var(--rt-space-2) + var(--rt-hit));padding:0 var(--rt-space-4) var(--rt-space-2) 0}/* The colour editor brings its own header row ('‹ Colors / Role'), 28px with 8px under it like this one, so the body does not move. */\n  .rt-category-head.rt-head-folded{height:0;padding:0;overflow:hidden}.rt-head-folded~.rt-body #picker>.sectionhead{margin-bottom:calc(var(--rt-space-2) - var(--rt-space-3))}.rt-category-head .rt-reset{height:var(--rt-hit);min-height:var(--rt-hit);padding:0 var(--rt-space-2);border:0;border-radius:var(--rt-radius-control);font-size:var(--rt-text-sm);font-weight:500;line-height:1;color:var(--rt-text-muted);background:transparent;box-shadow:none}.rt-category-head .rt-reset:not(:disabled):hover{color:var(--rt-text);background:var(--rt-hover)}.rt-category-head .rt-reset:focus-visible{outline:2px solid var(--rt-focus);outline-offset:2px}/* Preserve the label edge while making room for the row highlight and the outer keyboard ring. */\n  .rt-body{--rt-row-bleed:6px;--rt-ring-space:calc(var(--rt-row-bleed) + 4px);scrollbar-gutter:stable;margin:-4px 0 0 calc(-1 * var(--rt-ring-space));padding:4px var(--rt-space-4) var(--rt-space-4) var(--rt-ring-space);--rt-number-box:calc(var(--rt-number-width,58px) + 27px)}/* Hermes' own field holds the unit inside the box: 76px fits the longest value (\"1.15 em\") with the field's own padding. */\n  :scope[data-rt-kit=sdk] .rt-body{--rt-number-box:76px}\n\n  /* Footer: fixed under the scrolling settings, one hairline above it; the signature at the left, Discard and Save at the right, level with\n     the preview's composer (same bottom edge). Both buttons are 28px with 6px corners; Save is the accent-filled primary, Discard a quiet\n     text button with a hover fill. Routine status is for screen readers only; a problem the user must act on sits before the buttons. */\n  .rt-foot{gap:var(--rt-space-1) var(--rt-space-3);box-sizing:border-box;min-height:var(--rt-composer-h);padding:0 var(--rt-space-4) 0 0;border-top:1px solid var(--rt-divider)}.rt-status{flex:1 1 0;min-width:0;font-size:var(--rt-text-sm);line-height:1.35;overflow-wrap:anywhere}.rt-actions{gap:var(--rt-space-2)}.rt-actions button{height:var(--rt-hit);min-height:var(--rt-hit);padding:0 var(--rt-space-3);border:0;border-radius:var(--rt-radius-control);font-size:var(--rt-text-md);font-weight:500;line-height:1}.rt-actions .rt-discard{color:var(--rt-text-muted);background:transparent;box-shadow:none}.rt-actions .rt-undo{color:var(--rt-text-muted);background:transparent;box-shadow:none}.rt-actions :is(.rt-discard,.rt-undo):not(:disabled):hover{color:var(--rt-text);background:var(--rt-hover)}.rt-actions .primary{min-width:64px;padding-inline:var(--rt-space-4);color:var(--portal-text-on-brand,var(--dt-primary-foreground,#fcfcfc));background:var(--portal-surface-brand,var(--accent));box-shadow:none}.rt-actions .primary:not(:disabled):hover{background:var(--portal-surface-brand-hover,color-mix(in srgb,var(--accent) 88%,var(--rt-text)))}/* Disabled: neutral, never a faded accent. Save keeps a quiet neutral fill so the pair does not change width; the ink says it is off. */\n  /* Portal fades a disabled button to 40% and fills the primary from its brand variables, with rules that outrank these; the same result is\n     reached through its own variables, set on the row and on the disabled primary only. */\n  .rt-actions{--portal-opacity-disabled:1;--rt-off-ink:color-mix(in srgb,var(--rt-text) 40%,transparent)}.rt-actions button:disabled{opacity:1;cursor:default;color:var(--rt-off-ink)}.rt-actions .primary:disabled{--portal-surface-brand:var(--rt-segment-track);--portal-text-on-brand:var(--rt-off-ink);color:var(--rt-off-ink);background:var(--rt-segment-track)}.rt-actions button:focus-visible{outline:2px solid var(--rt-focus);outline-offset:2px}/* V6.12: the More menu under its button and the confirmation's actions. */\n  .rt-more-wrap{position:relative;display:inline-flex}.rt-menu{position:absolute;inset-inline-end:0;top:calc(100% + var(--rt-space-1));z-index:30;min-inline-size:12rem;padding:var(--rt-space-1);border:1px solid var(--rt-field-edge,var(--line));border-radius:var(--rt-radius-control);background:var(--dt-popover,var(--panel));box-shadow:0 8px 24px rgb(0 0 0/.28)}.rt-menu-item{display:flex;align-items:center;inline-size:100%;min-block-size:var(--rt-hit);padding:0 var(--rt-space-2);border:0;border-radius:var(--rt-radius-icon);background:transparent;color:var(--rt-text);font:inherit;font-size:var(--rt-text-md);text-align:start;cursor:pointer;white-space:nowrap}.rt-menu-item:is(:hover,:focus-visible):not([aria-disabled=true]){background:var(--rt-hover)}.rt-menu-item:focus-visible{outline:2px solid var(--rt-focus);outline-offset:-2px}.rt-menu-item[aria-disabled=true]{opacity:var(--rt-disabled);cursor:default}.rt-dialog-text{max-inline-size:28rem;margin:var(--rt-space-3) 0;font-size:var(--rt-text-md);line-height:1.45;color:var(--rt-text-muted)}.rt-dialog-actions{display:flex;justify-content:flex-end;gap:var(--rt-space-2)}@media(forced-colors:active){.rt-menu{border-color:CanvasText}.rt-menu-item:focus-visible{outline-color:Highlight}}.rt-visually-hidden{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}\n\n  @container rt-inspector (max-width:375px){\n    :is(.rt-category-head,.rt-body,.rt-foot){padding-inline-end:var(--rt-space-3)}}/* Stacked (narrow panel): no hairline beside the settings, so they run to the panel's edge like the preview above them. */\n  @container rt-panel (max-width:760px){\n    :is(.rt-category-head,.rt-foot){padding-inline-end:0}  /* Match the start edge without adding horizontal overflow to a full-width settings page. */\n    .rt-body{--rt-row-bleed:3px;margin-inline-end:calc(-1 * var(--rt-ring-space));padding-inline-end:var(--rt-ring-space)}}\n\n  @media (forced-colors:active){\n    .rt-tabs button.active{outline:1px solid Highlight;outline-offset:-1px}  .rt-actions .primary{color:HighlightText;background:Highlight}  .rt-actions .primary:disabled{color:GrayText;background:Canvas;border:1px solid GrayText}  .rt-actions .rt-discard{border:1px solid ButtonText}}\n}\n"+"@scope (.rt-panel){\n  /* Preview bar: no band of its own; it sits on the panel ground above the paper. */\n  .rt-preview-bar{display:flex;flex:none;align-items:center;flex-wrap:wrap;gap:var(--rt-space-1) var(--rt-space-2);padding:0 0 var(--rt-space-2)}/* Narrow panel: the preview's Hide/Show icon is a plain icon button on the same bar as Hold to compare. */\n  .rt-preview-collapse{border:0;background:transparent;color:var(--muted)}.rt-preview-collapse:hover{color:var(--ink);background:var(--rt-hover)}.rt-compare-hold{display:flex;align-items:center;gap:var(--rt-space-2);margin-inline-start:auto}/* The shared secondary button: a neutral fill, no outline (the transparent 1px border only carries the forced-colors edge), so the width never changes; only fill and ink do. No long-press menu or text selection on touch. */\n  .rt-compare-toggle{display:inline-flex;align-items:center;gap:var(--rt-space-1);min-height:var(--rt-hit);padding:0 var(--rt-space-3);border:1px solid transparent;border-radius:var(--rt-radius-control);background:var(--rt-segment-track);color:var(--ink);font-size:var(--rt-text-md);font-weight:500;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}.rt-compare-toggle .rt-ic{flex:none;color:var(--muted)}.rt-compare-toggle:hover:not(:disabled){background:var(--rt-segment-selected)}.rt-compare-toggle[aria-pressed=true]{background:var(--rt-segment-selected)}.rt-compare-toggle[aria-pressed=true] .rt-ic{color:var(--accent)}.rt-compare-toggle:disabled{opacity:1;background:var(--rt-segment-track);color:color-mix(in srgb,var(--rt-text) 40%,transparent);cursor:default}.rt-compare-toggle:disabled .rt-ic{color:inherit}/* The hidden copy of the label reserves the tag's width, so showing it moves nothing. */\n  .rt-saved-tag{display:inline-grid;color:var(--ink);font-size:var(--rt-text-sm);font-weight:550}.rt-saved-tag>*,.rt-saved-tag::after{grid-area:1/1}.rt-saved-tag::after{content:attr(data-label);visibility:hidden}@media(forced-colors:active){.rt-compare-toggle[aria-pressed=true]{border-color:Highlight}}/* Workspace sample (every chat preview): Hermes' chat tabs above the reply (32px tabs, 3px corners, the open one on a quiet fill), in the draft palette. No status row:\n     one under the composer would lift it above Save and Discard. */\n  /* Clarity's composer as the theme draws it in Hermes: a 44px card with 8px corners and no shadow. */\n  .preview[data-rt-family=Clarity][data-okuma-preview] .composer{box-sizing:border-box;min-height:44px;padding:3px 3px 3px 12px;border-radius:16px;box-shadow:none}/* The sample composer's fixed parts, in the secondary ink: + at the start; the two pickers and the microphone before Send. Decorative. */\n  .composer .rt-cp{display:inline-flex;flex:none;align-items:center;gap:var(--rt-space-2);color:var(--secondary)}.composer .rt-cp svg{margin:0}.composer .rt-cp-text{flex:1;min-width:0;margin-inline:var(--rt-space-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.composer .rt-cp-pick{font-size:12px;font-weight:500;line-height:1}.composer .rt-cp+.send{margin-inline-start:var(--rt-space-2)}@container rt-preview (max-width:380px){.composer .rt-cp-pick{display:none}}/* Sidebar sample (Sidebar category). --rm-p-* are the values the theme writes as Hermes' --portal-sidebar-*; unset, Hermes 1.0.0's own. */\n  .rt-sb{--rm-ink:color-mix(in srgb,var(--text) 5%,transparent);display:flex;flex-direction:column;gap:2px;inline-size:min(100%,17.5rem);margin:0 auto var(--rt-space-2);padding:var(--rt-space-2);border-radius:10px;background:var(--sidebar);color:var(--text);font-family:var(--portal-font-body,system-ui,sans-serif);font-size:14px;line-height:20px}.rt-sb ul{margin:0;padding:0;list-style:none}.rt-sb-head{display:flex;align-items:center;justify-content:space-between;padding:var(--rm-p-head-top,14px) 6px var(--rm-p-head-bottom,12px)}.rt-sb-heading{font-family:var(--portal-font-display,sans-serif);font-size:var(--rm-p-wordmark-size,1.75rem);line-height:var(--rm-p-wordmark-line,2rem);letter-spacing:var(--rm-p-wordmark-tracking,-1px);font-weight:300}.rt-sb[style*=\"--rm-p-wordmark-size\"] .rt-sb-heading{font-family:var(--portal-font-body,system-ui,sans-serif);font-weight:600}.rt-sb-tools{display:flex;gap:4px}.rt-sb-tool{display:grid;place-items:center;inline-size:28px;block-size:28px;border-radius:var(--rm-p-row-radius,3px);background:var(--rm-p-action,var(--rm-ink));color:var(--secondary)}.rt-sb-new{display:flex;align-items:center;gap:10px;min-block-size:var(--rm-p-new-chat-h,2.5rem);padding-inline:12px;border-radius:var(--rm-p-row-radius,3px);background:var(--rm-p-new-chat,var(--rm-ink));font-weight:500}.rt-sb-key{padding:0 5px;border-radius:3px;background:var(--rm-p-action-key,var(--rm-ink));color:var(--secondary);font:11px/18px var(--rt-mono,monospace)}/* Ordering bar, Agents heading and device row: Hermes' 12px meta lines above the agent card; the reset link and connection state are its quiet emphasis. */\n  .rt-sb-order,.rt-sb-section,.rt-sb-device{display:flex;align-items:center;gap:6px;min-block-size:28px;padding-inline:6px;font-size:12px;line-height:16px;color:var(--secondary)}.rt-sb-order{justify-content:space-between}.rt-sb-order-reset{color:var(--text);font-weight:500}.rt-sb-icon.rt-sb-caret{inline-size:12px;block-size:12px}.rt-sb-device{min-block-size:var(--rm-p-machine-head,2.5rem);color:var(--text);font-weight:400}/* Connection state: Hermes' green, or the unread green where the theme binds it (--rm-p-green). */\n  .rt-sb-dot.rt-sb-online{background:var(--rm-p-green,#3fb950)}.rt-sb-connected{color:var(--rm-p-green,#3fb950);font-weight:400}.rt-sb-section .rt-sb-count{margin-inline-start:auto}.rt-sb[data-styled] .rt-sb-connected{color:var(--secondary)}.rt-sb[data-styled] :is(.rt-sb-chip,.rt-sb-avatar){display:grid;place-items:center;color:var(--text);background:color-mix(in srgb,var(--accent) 20%,var(--sidebar));font-weight:600;font-size:13px;line-height:1}.rt-sb[data-styled] .rt-sb-chip{font-size:10px}.rt-sb-chip{flex:none;inline-size:16px;block-size:16px;border-radius:50%;background:var(--accent)}.rt-sb-key+.rt-sb-key{margin-inline-start:-6px}:is(.rt-sb-agent,.rt-sb-prow,.rt-sb-device)>.rt-sb-caret{flex:none;color:var(--secondary)}.rt-sb-agent>.rt-sb-agent-text{flex:1}.rt-sb-agent{display:flex;align-items:center;gap:12px;margin-block:6px 2px;padding:var(--rm-p-agent-pad-block,12px) 12px var(--rm-p-agent-pad-block,12px) 6px;border-radius:9px;border:1px solid var(--rm-p-agent-rule-open,color-mix(in srgb,var(--text) 22%,transparent));background:var(--rm-p-agent-fill-open,var(--card));box-shadow:var(--rm-p-agent-shadow,0 1px 4px rgb(0 0 0 / .2))}.rt-sb-avatar{flex:none;inline-size:var(--rm-p-agent-avatar,2rem);block-size:var(--rm-p-agent-avatar,2rem);border-radius:50%;background:var(--accent)}.rt-sb-agent-text{display:flex;flex-direction:column;min-inline-size:0;font-weight:600}.rt-sb-agent-text small{color:var(--secondary);font-size:12px;font-weight:400;line-height:16px}.rt-sb-prow,.rt-sb-row{display:flex;align-items:center;gap:8px;padding-inline:var(--rm-p-chat-start,12px) var(--rm-p-chat-end,10px)}.rt-sb-prow{position:relative;min-block-size:var(--rm-p-project-row,2.5rem);border-radius:var(--rm-p-row-radius,3px);font-weight:600}.rt-sb-row{position:relative;min-block-size:var(--rm-p-chat-row,2.5rem);border-radius:var(--rm-p-chat-radius,6px);color:var(--rm-p-chat-ink,color-mix(in srgb,var(--text) 62%,transparent));font-weight:500}.rt-sb-prow:hover,.rt-sb-row:hover{background:var(--rm-p-hover,color-mix(in srgb,var(--text) 4%,transparent))}.rt-sb-row[aria-current]{background:var(--rm-p-row-selected,color-mix(in srgb,var(--text) 5%,transparent));color:var(--rm-p-row-selected-ink,var(--text));font-weight:600}.rt-sb .rt-sb-kids{position:relative;padding-inline-start:var(--rm-p-indent,.75rem)}.rt-sb-label{padding:var(--rm-p-label-top,6px) var(--rm-p-chat-start,12px) var(--rm-p-label-bottom,4px);color:var(--secondary);font-size:12px;font-weight:500;line-height:16px}/* The category's type, as the theme sets it for Hermes' sidebar: system sans, 13px names (chats 400, projects 500). */\n  .rt-sb[style*=\"--rm-p-font\"]{font-family:var(--rm-p-font)}.rt-sb[style*=\"--rm-p-font\"] .rt-sb-row{font-size:var(--rm-p-text);font-weight:400}.rt-sb[style*=\"--rm-p-font\"] .rt-sb-row[aria-current]{font-weight:500}.rt-sb-label:has(+ .rt-sb-loose){margin-block-start:8px;padding-block-start:10px;border-block-start:1px solid var(--rm-p-guide,transparent)}.rt-sb[style*=\"--rm-p-font\"] .rt-sb-prow{font-size:var(--rm-p-text);font-weight:500}.rt-sb[style*=\"--rm-p-font\"] :is(.rt-sb-count,.rt-sb-meta){font-size:var(--rm-p-small)}.rt-sb-label:not(:first-child){margin-block-start:2px}.rt-sb-icon{flex:none;inline-size:14px;block-size:14px;color:var(--secondary)}.rt-sb-title{flex:1;min-inline-size:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rt-sb-count,.rt-sb-meta{color:var(--secondary);font-size:12px;font-variant-numeric:tabular-nums}.rt-sb-mark{display:grid;flex:none;place-items:center;inline-size:10px;block-size:10px}.rt-sb[data-styled] .rt-sb-mark{inline-size:14px}.rt-sb-spin{inline-size:10px;block-size:10px;color:var(--rm-p-working,var(--accent));animation:rt-sb-spin 1.2s linear infinite}/* The device row's dot. A settled chat has no mark, as in Hermes. */\n  .rt-sb-dot{inline-size:5px;block-size:5px;border-radius:50%;background:var(--rm-p-ready,transparent)}/* Unread: Hermes' own 5px dot in the text color; green with Status colors on. */\n  .rt-sb-unread{inline-size:5px;block-size:5px;border-radius:50%;background:var(--rm-p-ready,var(--text))}@keyframes rt-sb-spin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.rt-sb-spin{animation:none}}.rt-sb-project-actions{position:absolute;inset-inline-end:6px;display:flex;gap:2px;pointer-events:none}.rt-sb-project-actions .rt-sb-icon{margin-inline:5px}@media(hover:none),(pointer:coarse){\n    .rt-sb-prow{padding-inline-end:2.5rem}  .rt-sb-project-actions>:first-child{display:none}}@media(hover:hover) and (pointer:fine){\n    .rt-sb-prow:not(:hover,:focus-within) .rt-sb-project-actions,\n    .rt-sb-prow:is(:hover,:focus-within) .rt-sb-count,\n    .rt-sb:not([data-styled]) .rt-sb-prow:is(:hover,:focus-within) .rt-sb-caret,\n    .rt-sb[data-styled] .rt-sb-prow:not(:hover,:focus-within) .rt-sb-caret{opacity:0}  .rt-sb[data-styled] .rt-sb-prow:is(:hover,:focus-within){padding-inline-end:4.5rem}  .rt-sb[data-styled] .rt-sb-row:not(:hover,:focus-within,[data-state=busy]) .rt-sb-meta{display:none}}.rt-sb[data-unified]>.rt-sb-new{padding-inline:8px;gap:8px;min-block-size:30px;border-radius:9px;background:transparent}.rt-sb:is([data-unified],[style*=\"--rm-p-font\"]){font-size:var(--rm-p-text,13px)}.rt-sb:is([data-unified],[style*=\"--rm-p-font\"]) .rt-sb-device{font-size:var(--rm-p-text,13px)}.rt-sb:is([data-unified],[style*=\"--rm-p-font\"]) :is(.rt-sb-section,.rt-sb-label,.rt-sb-agent-text small,.rt-sb-connected,.rt-sb-order){font-size:var(--rm-p-small,12px)}.rt-sb-nav{display:flex;flex-direction:column;gap:1px;padding:0 0 8px;margin-block-start:-1px}.rt-sb-navrow{display:flex;align-items:center;gap:8px;min-block-size:30px;padding:0 8px;border-radius:9px;font-size:var(--rm-p-text,13px);font-weight:400;color:var(--text)}@media(forced-colors:none) and (prefers-contrast:no-preference){.rt-sb-nav-top .rt-sb-navrow{color:color-mix(in srgb,var(--text) 88%,transparent)}}.rt-sb-navrow .rt-sb-icon,.rt-sb[data-unified] :is(.rt-sb-new,.rt-sb-tool) .rt-sb-icon{inline-size:14px;block-size:14px;color:inherit}.rt-sb-foot .rt-sb-navrow{min-block-size:32px;gap:8px;border-radius:6px}@media not ((hover:hover) and (pointer:fine)){.rt-sb-nav{gap:2px;margin-block-start:0}.rt-sb-nav .rt-sb-navrow{min-block-size:max(32px,var(--rm-p-chat-row,32px))}.rt-sb[data-unified]>.rt-sb-new{min-block-size:var(--portal-row-panel,40px)}}.rt-sb-foot{display:flex;flex-direction:column;gap:2px;margin-block-start:6px;padding:6px 0 0;border-block-start:1px solid color-mix(in srgb,var(--text) 10%,transparent)}/* Like the chat sample, the sidebar sample scrolls inside the preview when the preview is shorter than it (the one-column layout). */\n  /* Native preview uses a separate navigation rail and chat list. Only the sample scrolls. */\n  .rt-native-columns{display:grid;margin-inline:auto;grid-template-columns:minmax(9.75rem,12.5rem) minmax(0,17.5rem);inline-size:min(100%,30rem);min-block-size:0;overflow:auto;scrollbar-width:thin;color:var(--text);background:var(--bg);border-radius:10px;font:14px/1.4 var(--portal-font-body,system-ui,sans-serif)}.rt-native-rail{display:flex;flex-direction:column;padding:18px 12px 8px;gap:2px;min-inline-size:0}.rt-native-brand,.rt-native-dest{display:flex;align-items:center;padding-inline:8px;gap:10px;min-block-size:32px;color:color-mix(in srgb,var(--text) 74%,transparent)}.rt-native-brand{font:500 20px/1.2 var(--portal-font-display,system-ui,sans-serif);color:var(--text);margin-block-end:10px}.rt-native-brand span,.rt-native-dest span{white-space:nowrap;text-overflow:ellipsis;overflow:hidden}.rt-native-rail .rt-sb-icon{inline-size:16px;block-size:16px;color:inherit}.rt-native-brand .rt-sb-icon{background:var(--accent);color:var(--bg);padding:3px;inline-size:21px;block-size:27px}.rt-native-dest[aria-current]{border-radius:6px;background:color-mix(in srgb,var(--text) 10%,transparent);color:var(--text);font-weight:600}.rt-native-bottom{display:grid;gap:2px;margin-block-start:auto;padding-block-start:18px}.rt-native-columns:not([data-original]) .rt-native-brand{font:600 16px/1.4 var(--portal-font-body,system-ui,sans-serif);letter-spacing:-.035em}.rt-native-columns:not([data-original]) .rt-native-dest{font-size:var(--rm-p-text,13px);gap:8px}.rt-native-columns:not([data-original]) .rt-native-dest .rt-sb-icon{inline-size:14px;block-size:14px}@media(hover:hover) and (pointer:fine){\n    .rt-native-columns:not([data-original]) :is(.rt-native-rail,.rt-native-bottom){gap:1px}  .rt-native-columns:not([data-original]) .rt-native-dest{min-block-size:30px}}.rt-native-columns>.rt-sb{inline-size:100%;min-inline-size:0;margin:0;border-inline-start:1px solid var(--line);border-radius:0;box-shadow:none}.rt-native-columns[data-original]>.rt-sb{padding:12px 16px;gap:6px;background:var(--portal-sidebar-panel-background,var(--sidebar))}.rt-native-columns[data-original] .rt-sb-heading{font-size:var(--portal-sidebar-wordmark-size,32px);font-weight:500}.rt-native-columns[data-original] .rt-sb-new{background:var(--portal-sidebar-action,var(--rm-ink))}.rt-native-columns[data-original] :is(.rt-sb-key,.rt-sb-chip){display:none}.rt-native-columns[data-original] .rt-sb-order{flex-direction:column;align-items:start;background:var(--rm-ink);padding:6px 12px;border-radius:4px}.rt-native-columns[data-original] .rt-sb-order-reset{align-self:end}.rt-native-columns[data-original] .rt-sb-agent{background:var(--portal-sidebar-agent-fill-open,var(--card));border-color:var(--portal-sidebar-agent-rule-open,var(--line))}.rt-native-columns[data-original] .rt-sb-device{background:var(--portal-sidebar-machine-fill,var(--rm-ink));border-radius:10px 10px 0 0;font-size:14px}.rt-native-columns[data-original] .rt-sb-connected{font-size:12px}.rt-native-columns[data-original] .rt-sb-avatar{background:linear-gradient(145deg,var(--accent) 25%,var(--text) 47%,var(--accent) 65%)}.rt-native-columns[data-original] .rt-sb-section{font-size:14px;margin-block-start:8px}.rt-native-columns[data-collapsed]{inline-size:min(100%,calc(56px + 17.5rem));grid-template-columns:56px minmax(0,17.5rem)}.rt-native-columns[data-collapsed] .rt-native-rail span{display:none}@container rt-preview (max-width:430px){\n    .rt-native-columns{grid-template-columns:52px minmax(0,1fr)}  .rt-native-rail{padding-inline:8px}  .rt-native-rail span{display:none}  .rt-native-columns[data-original]>.rt-sb{padding-inline:8px}  .rt-native-columns[data-original] .rt-sb-heading{font-size:22px}}.preview>.rt-sb{flex-shrink:1;min-height:0;overflow:auto;scrollbar-width:thin}.rt-sb>*{flex-shrink:0}@media(prefers-contrast:more),(forced-colors:active){.preview>:is(.rt-sb,.rt-native-columns){border:1px solid CanvasText}}@media(forced-colors:active){.rt-sb{box-shadow:none;border:1px solid CanvasText}.rt-sb-row[aria-current]{outline:1px solid Highlight}}\n}\n"+"@scope (.rt-panel){\n  /* Appearance mode in the Themes title row: a 28px icon segment on the shared field track, so the row stays 36px like every other category.\n     A short lock note sits just left of it on one line; the full reason is its tooltip and the group's description. */\n  .rt-mode-seg{display:inline-flex;flex:none;box-sizing:border-box;height:var(--rt-hit);padding:0;gap:0;border-radius:var(--rt-radius-control);background:var(--rt-segment-track)}.rt-mode-seg .rt-icon-button{min-width:0;min-height:0;width:calc(var(--rt-hit) - 4px);height:100%;border-radius:var(--rt-radius-icon)}.rt-mode-seg .rt-icon-button[aria-pressed=true]{background:var(--rt-segment-selected);color:var(--rt-text)}.rt-mode-seg [aria-disabled=true]{opacity:var(--rt-disabled);cursor:default}/* A fixed 28px box whether or not the reason is shown, so choosing Hermes original moves nothing; the tooltip carries any line that does not fit. */\n  /* Appearance: the label on the left (the control keeps its own name, \"Appearance mode\"), the control on the right. */\n  .rt-mode-label{flex:none;margin-inline-end:auto;font-size:var(--rt-text-md);font-weight:400;color:var(--rt-text)}.rt-mode-hint{flex:1;display:flex;align-items:center;justify-content:flex-end;min-width:0;height:var(--rt-hit);margin:0;overflow:hidden;white-space:nowrap;font-size:var(--rt-text-sm);line-height:1.25;text-align:end;color:var(--rt-text-muted)}\n\n  /* Theme cards: three equal columns at every inspector width. Hermes original is the first card of the 3×3 block and speaks the same selection language: one accent ring. */\n  .rt-tiles,#savedList{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--rt-space-2);margin:0}.rt-tiles-more,#savedList:not(:empty){margin-top:var(--rt-space-2)}#savedList:empty{display:none}/* .native-theme is Hermes' Button: its own padding, fill, ring and icon sizing are reset so it draws exactly like a card. */\n  :is(.theme,.native-theme){display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:var(--rt-space-1);min-width:0;width:100%;height:auto;margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none;color:var(--rt-text-muted);font-size:var(--rt-text-sm);font-weight:400;line-height:1.3;text-align:center;white-space:nowrap;overflow:visible;text-overflow:ellipsis}:is(.theme,.native-theme):hover{background:none;color:var(--rt-text)}:is(.theme,.native-theme)[aria-pressed=true]{color:var(--rt-text)}/* The card uses the theme ground, with a neutral name and a contrasting selection mark. */\n  /* The card button does not clip (overflow visible): the swatch fills it, and its focus ring is drawn 2px outside it. */\n  .swatch{position:relative;display:block;box-sizing:border-box;height:64px;padding:var(--rt-space-2);border:1px solid var(--line);border-radius:var(--rt-radius-card);text-align:start}.swatch strong{display:block;overflow:hidden;font-size:var(--rt-text-md);font-weight:600;line-height:16px;letter-spacing:0;text-overflow:ellipsis;white-space:nowrap}.swatch i{display:block;width:62%;height:1px;margin-top:6px;background:currentColor;opacity:.55}.swatch i:last-of-type{width:42%}/* Headings, links and inline code. */\n  .swatch .rt-dots{position:absolute;inset-inline-start:var(--rt-space-2);inset-block-end:var(--rt-space-2);display:flex;gap:4px}.swatch .rt-dots b{inline-size:8px;block-size:8px;border-radius:50%}@media(forced-colors:active){.swatch .rt-dots{display:none}}:is(.theme,.native-theme)[aria-pressed=true] .swatch{border-color:var(--rt-card-mark,var(--accent))}.swatch:has(.rt-check) strong{padding-inline-end:18px}.rt-tiles .swatch .rt-check,#savedList .swatch .rt-check{color:var(--rt-card-mark,var(--accent))}:is(.theme,.native-theme):focus-visible{outline:none;box-shadow:none}:is(.theme,.native-theme):focus-visible .swatch{outline:2px solid var(--rt-focus);outline-offset:2px}/* New-theme name row: Create and Cancel are 28px with the 6px control corner, level with the name field. */\n  .look-name button{min-height:var(--rt-hit);border-radius:var(--rt-radius-control)}.personal-card{min-width:0}.personal-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n\n  /* My themes: one heading row, actions as 16px icons on the right (Delete, 8px, Import, Export, New); 24px from the block above. */\n  .inline-looks>.sectionhead{flex-wrap:wrap;min-height:var(--rt-row-height);margin:var(--rt-space-6) 0 var(--rt-space-1)}.rt-look-actions .delete-theme{margin-inline-end:var(--rt-space-1)}.inline-looks #savedList:not(:empty){margin-top:var(--rt-space-2)}.rt-look-actions{display:flex;align-items:center;gap:var(--rt-space-1);margin-inline-start:auto}/* Import, Export, New and Delete: one plain icon-button look in every state; disabled is faint. */\n  .rt-look-actions .rt-armed,.rt-look-actions .rt-armed:hover{color:var(--dt-destructive,MarkText);background:var(--rt-hover)}.rt-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}.rt-import-review{flex-basis:100%;margin-top:var(--rt-space-2);font-size:var(--rt-text-md);font-weight:400;color:var(--rt-text)}.rt-import-review p{margin:var(--rt-space-1) 0 var(--rt-space-2)}.rt-import-actions{display:flex;flex-wrap:wrap;gap:var(--rt-space-2)}.rt-file-status{flex-basis:100%;margin:var(--rt-space-2) 0 0;font-size:var(--rt-text-sm);font-weight:400;color:var(--rt-text-muted)}\n\n  @media(forced-colors:active){\n    :is(.theme,.native-theme)[aria-pressed=true] .swatch{border-color:Highlight;box-shadow:none}  /* The selection's inner outline only while the card has no keyboard focus: the focus ring (2px, outside) wins. */\n    :is(.theme,.native-theme)[aria-pressed=true]:not(:focus-visible) .swatch{outline:1px solid Highlight;outline-offset:-2px}  .rt-mode-seg [aria-pressed=true]{outline:1px solid Highlight}}\n}\n"+"@scope (.rt-panel){\n  /* Font picker: the shared field look (tokens.css); the suggestion list is a plain popover under it. */\n  .font-picker{position:relative;width:150px;max-width:100%}.font-name{width:100%}.font-name:not([data-slot]){color:var(--ink);text-align:start;padding:4px 8px}.font-picker .font-name{padding-inline-end:26px;text-overflow:ellipsis}.font-picker::after{content:'';position:absolute;pointer-events:none;inset-inline-end:11px;top:50%;inline-size:6px;block-size:6px;border:solid var(--rt-text-muted);border-width:0 1px 1px 0;transform:translateY(-75%) rotate(45deg)}.font-name::placeholder{color:var(--muted)}.font-options{position:absolute;inset-inline:0;top:calc(100% + var(--rt-space-1));z-index:2;width:auto;padding:var(--rt-space-1);background:var(--dt-popover,var(--panel));border:1px solid var(--ui-stroke-secondary,var(--line));border-radius:var(--rt-radius-control);box-shadow:none}.font-options [role=option]{display:flex;align-items:center;min-height:var(--rt-hit);padding:0 var(--rt-space-2);border-radius:var(--rt-radius-icon);font-size:var(--rt-text-sm);color:var(--rt-text);text-align:start;cursor:pointer}.font-options [role=option]:hover{background:var(--rt-hover)}.font-options [aria-selected=true]{background:var(--rt-selected)}.font-status{margin:0 0 var(--rt-space-1);text-align:start;font-size:var(--rt-text-sm)}\n\n  /* Wide inspector: every row shares one grid (label · slider · value) so fonts, sliders and values line up. */\n  @container rt-inspector (width > 375px){\n    .rt-typography{--rt-type-columns:minmax(0,1fr) minmax(0,1.2fr) var(--rt-number-box)}  .rt-typography .range{grid-template-columns:var(--rt-type-columns)}  .rt-typography .setting:has(>.font-picker){display:grid;grid-template-columns:var(--rt-type-columns)}  .rt-typography .setting>.font-picker{grid-column:2/-1;width:auto}}\n}\n"+"@scope (.rt-panel){\n  /* Role list: three groups, one two-column grid of equal rows. Heading to rows 8px, group to group 16px, the same in every group. */\n  .color-group{margin:0 0 var(--rt-space-4)}.color-group>.sectionhead{margin:0 0 var(--rt-space-2)}.color-group h3{margin:0;font:inherit;color:inherit}.rolegrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 var(--rt-space-2)}/* No start padding: each dot lines up with the group heading, and the hover/selected surface stays inside the content edge. */\n  .role{display:flex;align-items:center;gap:var(--rt-space-2);min-width:0;min-height:var(--rt-row-height);padding:0 var(--rt-space-2) 0 0;border-radius:var(--rt-radius-control);text-align:start;font-size:var(--rt-text-md);color:var(--rt-text);background:none}.role:hover{background:var(--rt-hover)}/* Focus returns here when the editor closes, so the last edited role stays marked. */\n  .role:focus{background:var(--rt-selected)}.role:focus-visible{outline:2px solid var(--rt-focus);outline-offset:2px}/* CO-01: the role's sample is a 16px square (4px corners) with a 25% ink rim (light on dark, dark on light), not a radio-like dot; the value sits at the row end. */\n  .role .color-dot{width:16px;height:16px;border:0;border-radius:var(--rt-radius-icon);box-shadow:inset 0 0 0 1px color-mix(in srgb,currentColor 25%,transparent)}.role .rt-role-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.role .rt-role-hex{flex:none;font:var(--rt-text-xs)/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--rt-text-muted)}\n\n  /* CO-02: after the role groups, Code colors is an ordinary setting row 16px below them; the contrast block opens with the same section label. */\n  .rt-colors>.setting{margin:0 0 var(--rt-space-4)}/* The two quiet lines (native note, contrast unavailable) share one helper style. */\n  :is(.readability,.rt-lowest-empty p){margin:0;font-size:var(--rt-text-sm);line-height:var(--rt-hit);color:var(--rt-text-muted)}.rt-lowest>.sectionhead{margin:0 0 var(--rt-space-2)}.rt-lowest h3{margin:0;font:inherit;color:inherit}.rt-lowest .rt-contrast-warning{margin:0;min-width:0;font-size:var(--rt-text-sm);color:var(--rt-text)}.rt-lowest .rt-contrast-pair{margin:0;font-size:var(--rt-text-md);line-height:var(--rt-hit);color:var(--rt-text-muted)}/* CO-04/CO-07 (also the color editor): the pair, then \"ratio · level\" as the row's hint; one secondary button at the end.\n     The ratio keeps the hint's ink unless it fails, then it takes the native error ink. */\n  .rt-contrast-row{gap:var(--rt-space-2)}.rt-contrast-row>.rt-setting-label{min-width:0}.rt-contrast-row .rt-ratio{font-variant-numeric:tabular-nums}.rt-contrast-row .rt-ratio[data-pass=false]{color:var(--dt-destructive,CanvasText);font-weight:500}.rt-contrast-row>button,.rt-contrast-attention>button{flex:none}\n}\n"+"@scope (.rt-panel){\n  /* Colors editor: one column on the shared scale. Header, spectrum, hue, opacity, value row (split sample first), contrast. */\n  #picker{display:flex;flex-direction:column;gap:var(--rt-space-3)}#picker>*{margin:0}#picker .sectionhead{margin:0;gap:var(--rt-space-1);min-height:var(--rt-hit)}/* CO-05: '‹ Colors / Role' in one row. Back is the arrow plus the quiet tab name (28px, 13/400 muted); the separator is muted; the role name\n     13/600 in body ink takes the rest and ellipsizes; the role's reset stays at the row end. */\n  #picker #closePicker{order:-1;display:inline-flex;align-items:center;gap:2px;height:var(--rt-hit);min-height:var(--rt-hit);padding:0 var(--rt-space-1) 0 2px;border:0;border-radius:var(--rt-radius-control);font-size:var(--rt-text-md);font-weight:400;color:var(--rt-text-muted);background:transparent}#picker #closePicker:hover{color:var(--rt-text);background:var(--rt-hover)}#picker #closePicker:focus-visible{outline:2px solid var(--rt-focus);outline-offset:2px}#picker .rt-crumb{display:flex;flex:1;align-items:center;gap:var(--rt-space-1);min-width:0}#picker .rt-crumb-sep{flex:none;color:var(--rt-text-muted)}#picker #roleName{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--rt-text-md);font-weight:600;color:var(--rt-text)}/* CO-09: a taller saturation plane in the Colors editor (Layout's popover keeps 140px); a short window keeps the 110px rule. */\n  #picker .spectrum{height:180px}@media(max-height:560px){#picker .spectrum{height:110px}}.opacity-row{display:flex;align-items:center;gap:var(--rt-space-2);font-size:var(--rt-text-sm);color:var(--rt-text)}.opacity-strip{flex:1;min-width:35px;background:linear-gradient(to right,transparent,var(--overlay)),var(--checks)}.opacity-row input[type=number]{flex:none;width:4.5em;text-align:end}.opacity-row:has(:disabled) .opacity-strip{opacity:.5}#picker #hexError{font-size:var(--rt-text-sm);color:var(--dt-destructive,CanvasText)}/* CO-07: the contrast row is the Colors tab's (colors.css .rt-contrast-row). */\n}\n/* Both editors; Layout's may be portalled out of .rt-panel, so the shared variables need fallbacks here. */\n@scope (.popover,.rt-color-layer){\n  /* One radius family (4px) for every sample and strip; one 28px height for every control in the value row. */\n  .spectrum{border-radius:var(--rt-radius-icon,4px)}:is(.rt-hue-strip,.opacity-strip){border-radius:var(--rt-radius-icon,4px)}.hexrow{gap:var(--rt-space-1,4px)}.rt-code{gap:var(--rt-space-1,4px)}:is(.hexrow,.opacity-row) :is(input,select,[data-slot=select-trigger]){min-height:var(--rt-hit,28px)}/* CO-08: the strip handles speak the plane point's language: 12px, a 2px white rim, a 1px dark ring, filled with the chosen hue\n     (opacity: the chosen color). The strips stay 8px. */\n  :is(.rt-hue-strip,.opacity-strip):is(.rt-hue-strip,.opacity-strip) input::-webkit-slider-thumb{width:12px;height:12px;margin-top:-2px;border:2px solid white;box-shadow:0 0 0 1px black}.rt-hue-strip.rt-hue-strip input::-webkit-slider-thumb{background:var(--hue,#808080)}.opacity-strip.opacity-strip input::-webkit-slider-thumb{background:var(--overlay,#808080)}/* CO-06: previous | current in one 28px sample at the start of the value row. */\n  .rt-split-swatch{display:flex;flex:none;width:var(--rt-hit,28px);height:var(--rt-hit,28px);overflow:hidden;border-radius:var(--rt-radius-icon,4px);outline:1px solid color-mix(in srgb,currentColor 25%,transparent);outline-offset:-1px}.rt-split-swatch>.rt-checker{flex:1;width:auto;height:auto;border:0;border-radius:0}\n}\n"+"@scope (.rt-panel){\n  /* Disclosure groups use space alone. Keep rules for changes of scope, such as saved themes and contrast. */\n  .rt-layout>.rt-v9-fold:not(:first-child){margin-top:0}.rt-layout>.rt-v9-fold[open]{margin-bottom:var(--rt-space-1)}/* LA-02: the group reset sits in the open header, before the caret: a 28px icon box with a 16px glyph, centred in the 32px row.\n     It follows the summary in the DOM (a button inside a summary is not allowed), so a closed group never shows it. */\n  .rt-layout .rt-v9-fold.rt-has-reset{position:relative}.rt-layout .rt-v9-fold.rt-has-reset>summary{padding-inline-end:calc(var(--rt-hit) + var(--rt-space-2) + var(--rt-row-bleed))}.rt-layout .rt-v9-fold.rt-has-reset>summary>.rt-caret{position:absolute;inset-inline-end:0;top:calc((var(--rt-row-height) - 12px) / 2)}.rt-layout .rt-v9-fold>.rt-fold-reset{position:absolute;top:calc((var(--rt-row-height) - var(--rt-hit)) / 2);inset-inline-end:calc(12px + var(--rt-space-2))}/* Preset rows: the label, then the segments; in a narrow column the segments take a line of their own and shrink to it (never past the column). */\n  .rt-layout :is(.rt-density-presets,.rt-geometry-presets){flex-wrap:wrap;row-gap:var(--rt-space-1)}.rt-layout :is(.rt-density-presets,.rt-geometry-presets)>:last-child{margin-inline-start:auto;min-width:0;max-width:100%}.rt-layout :is(.rt-density-presets,.rt-geometry-presets) .rt-sdk-segment{max-width:100%;grid-auto-columns:minmax(0,auto)}.rt-layout :is(.rt-density-presets,.rt-geometry-presets) .rt-sdk-segment>button{min-width:0;overflow:hidden;white-space:nowrap}@container rt-inspector (max-width:375px){\n    .rt-layout :is(.rt-density-presets,.rt-geometry-presets)>:last-child{flex-basis:100%}  .rt-layout :is(.rt-density-presets,.rt-geometry-presets) .rt-sdk-segment{width:100%;grid-auto-columns:minmax(0,1fr)}  .rt-layout.rt-layout :is(.rt-density-presets,.rt-geometry-presets) .rt-sdk-segment.rt-sdk-segment>button{padding-inline:2px}}/* The narrowest columns (330-350px): 'Comfortable' needs 12px text to keep its full word inside a quarter of the row. */\n  @container rt-inspector (max-width:350px){.rt-layout.rt-layout .rt-density-presets .rt-sdk-segment.rt-sdk-segment>button{font-size:var(--rt-text-sm)}}/* LA-08: Replies, its own section after the groups: a section label 16px below the last group, then the Short answers row. */\n  .immediate{margin-top:var(--rt-space-4)}.immediate>.sectionhead{margin:0 0 var(--rt-space-2)}.immediate h3{margin:0;font:inherit;color:inherit}.immediate [role=alert]{display:block;margin-block:var(--rt-space-1);color:var(--rt-text)}/* Sidebar tab: one line per setting. A row's hint is its tooltip; the text stays in the row for assistive technology. */\n  .rt-sidebar .rt-setting-hint{position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}.rt-sidebar>.rt-hint{margin:0 0 var(--rt-space-2);font-size:var(--rt-text-sm);color:var(--rt-text-muted)}\n}\n"+"@scope (.rt-panel){\n  /* V6.4 minimal tabs (design/minimal-tabs, design/typography-minimal). Last in the panel sheet, so it wins over the earlier files by order.\n     One heading scale: a group title 13/600 in the text ink (Surfaces, Text, Accents); a section title 15/600 (Reading, Code, Style,\n     Chat list, App layout, My themes, Preview) with a hairline above it when it follows other settings. */\n  .sectionhead{font-size:var(--rt-text-md);font-weight:600;color:var(--rt-text)}:is(.rt-category-title,.rt-preview-title){margin:0;font-size:var(--rt-text-lg);font-weight:600;line-height:1.3;color:var(--rt-text)}.rt-category-head .rt-category-title{margin-inline-end:auto}.rt-type-code>.sectionhead,.inline-looks>.sectionhead{font-size:var(--rt-text-lg)}.rt-sidebar>.rt-v9-fold>summary{font-size:.875rem}.inline-looks>.sectionhead{margin-top:0}:is(.rt-type-code,.inline-looks){margin-top:var(--rt-space-4);padding-top:var(--rt-space-3);border-top:1px solid var(--rt-divider)}.rt-type-code>.sectionhead{margin-top:0}\n\n  /* Text actions (Import, Export, New theme, Use 110%, Edit color, Full example, Hold to compare): one quiet\n     text button, 28px tall, the muted ink, the text ink on hover; disabled is faint. Hermes' Button keeps its own focus ring. */\n  :is(.rt-text-action,.rt-reset,.rt-fold-reset,.rt-compare-toggle){display:inline-flex;align-items:center;gap:var(--rt-space-1);min-height:var(--rt-hit);height:var(--rt-hit);padding:0 var(--rt-space-2);border:0;border-radius:var(--rt-radius-control);background:transparent;box-shadow:none;color:var(--rt-text-muted);font-size:var(--rt-text-sm);font-weight:500;white-space:nowrap}:is(.rt-text-action,.rt-reset,.rt-fold-reset,.rt-compare-toggle):not(:disabled):hover{background:var(--rt-hover);color:var(--rt-text)}:is(.rt-text-action,.rt-reset,.rt-fold-reset,.rt-compare-toggle):disabled{background:transparent;color:color-mix(in srgb,var(--rt-text-muted) 55%,transparent)}:is(.rt-text-action,.rt-fold-reset,.rt-compare-toggle):focus-visible{outline:2px solid var(--rt-focus);outline-offset:1px}.rt-compare-toggle[aria-pressed=true],.rt-full-toggle[aria-pressed=true]{background:var(--rt-hover);color:var(--rt-text)}.rt-compare-toggle .rt-ic{display:none}:scope :is(.rt-reset,.rt-fold-reset).rt-icon-button{inline-size:var(--rt-hit);padding:0;pointer-events:auto}:scope .rt-icon-button:is(.rt-reset,.rt-fold-reset):disabled{color:var(--rt-text-muted);opacity:.65}.rt-body :is(.setting,.range,.rt-v9-fold>summary){\n    margin-inline:calc(-1 * var(--rt-row-bleed));padding-inline:var(--rt-row-bleed);border-radius:var(--rt-radius-control)}.rt-body :is(.setting,.range label,.rt-setting-label,.rt-role-name){font-weight:400}.rt-body .rt-v9-fold>summary{font-weight:600}.rt-body label.setting:has([role=switch]:enabled){cursor:pointer}.rt-body label.setting:has([role=switch]:disabled){cursor:default}.rt-sidebar>.rt-v9-fold:first-of-type{margin-block-start:var(--rt-space-2)}.rt-body .role{margin-inline-start:calc(-1 * var(--rt-row-bleed));padding-inline-start:var(--rt-row-bleed)}.rt-body :is(.setting,.range,.rt-v9-fold>summary):is(:focus-visible,:has(:focus-visible)){\n    outline:1px solid var(--rt-focus,var(--dt-ring,Highlight));outline-offset:-1px}@media(forced-colors:none) and (prefers-contrast:no-preference){\n    .rt-side{border-color:var(--rt-divider)}  .rt-sidebar .range{--rt-track:color-mix(in srgb,var(--rt-text) 11%,transparent)}  .rt-sidebar .numeric{--portal-stroke-field:color-mix(in srgb,var(--rt-text) 9%,transparent);--rt-field-edge:var(--portal-stroke-field)}}/* Keep the hit area inside a 32px row, independent of the smaller visual track. */\n  :scope [role=switch][data-slot=switch]{position:relative;box-sizing:border-box;width:32px;height:18px;padding:0 1px;border-width:1px}:scope [role=switch][data-slot=switch]::after{content:\"\";position:absolute;inset:-5px 0}:scope [role=switch][data-slot=switch]>[data-slot=switch-thumb]{width:14px;height:14px;translate:0 0}:scope [role=switch][data-slot=switch][data-state=checked]>[data-slot=switch-thumb]{translate:14px 0}@media(hover:hover){\n    .rt-body :is(.setting,.range,.rt-v9-fold>summary):hover{background-color:var(--rt-row-fill)}}.rt-layout .rt-v9-fold>.rt-fold-reset{inset-inline-end:calc(12px + var(--rt-space-2))}\n\n  /* Preview bar: \"Preview\" at the start, then Hold to compare at the end. */\n  .rt-preview-bar{min-height:calc(var(--rt-hit) + var(--rt-space-2))}:scope:has(.rt-native-columns[data-collapsed]) .rt-preview-bar[data-sidebar=double]{inline-size:min(100%,calc(56px + 17.5rem))}.rt-preview-title{margin-inline-end:auto}/* Keep Compare stationary during a hold. Match the saved width when pinned. */\n  .rt-preview-bar[data-sidebar]{inline-size:min(100%,30rem);margin-inline:auto}.rt-preview-bar[data-sidebar=single]{inline-size:min(100%,17.5rem)}.rt-compare-hold{margin-inline-start:0}\n\n  /* Compact preview: a card as tall as its sample (the full example keeps the full-height paper). */\n  .rt-preview-workspace>#rt-preview[data-rt-compact]{flex:0 1 auto}.preview[data-rt-compact]:not([data-rt-compact=sidebar]){padding:var(--rt-space-5,20px) var(--rt-space-6,24px);border:1px solid var(--line);border-radius:9px}.preview[data-rt-compact]:not([data-rt-compact=sidebar]) .chat{flex:0 1 auto;padding-bottom:0}.preview[data-rt-compact]:not([data-rt-compact=sidebar]) .question{margin-bottom:var(--rt-space-6,24px)}.preview[data-rt-compact]:not([data-rt-compact=sidebar]) .composer{margin:var(--rt-space-4) 0 0}.preview[data-rt-compact] .chat>:last-child{margin-bottom:0}.preview[data-rt-compact=sidebar]{flex:0 1 auto;padding:0;background:transparent}\n\n  /* Themes: Appearance as a text segment; cards with the name in the theme's text ink, a check when selected, three colors. */\n  /* V6.11.2: icon-only segments (14px outline glyph), square in the track. */\n  /* V6.12: each option is a 28px target; the selected fill stays 24px inside it (::before), the glyph 14px. */\n  .rt-mode-seg .rt-mode-option{position:relative;display:inline-flex;align-items:center;justify-content:center;inline-size:var(--rt-hit);block-size:var(--rt-hit);padding:0;border:0;border-radius:var(--rt-radius-icon);background:transparent;color:var(--rt-text-muted);font-size:var(--rt-text-sm);font-weight:500;cursor:pointer}.rt-mode-seg .rt-mode-option::before{content:'';position:absolute;inset:2px;border-radius:var(--rt-radius-icon)}.rt-mode-seg .rt-mode-option>svg{position:relative}.rt-mode-seg .rt-mode-option[aria-pressed=true]{color:var(--rt-text)}.rt-mode-seg .rt-mode-option[aria-pressed=true]::before{background:var(--rt-segment-selected)}.rt-mode-seg .rt-mode-option:focus-visible{outline:2px solid var(--rt-focus);outline-offset:1px}.swatch strong{font-weight:500}.swatch .rt-check{position:absolute;inset-block-start:var(--rt-space-2);inset-inline-end:var(--rt-space-2);display:flex;color:var(--accent)}.swatch .rt-check svg{inline-size:14px;block-size:14px}.swatch .rt-dots{gap:5px}:is(.theme,.native-theme)[aria-pressed=true] .swatch{box-shadow:none}@container rt-inspector (max-width:360px){.rt-tiles,#savedList{grid-template-columns:repeat(2,minmax(0,1fr))}}.rt-look-actions{gap:2px}\n\n  /* Typography: \"Hermes default · Use 110%\" in the slider's column under Text size. */\n  .rt-typography .rt-size-hint{min-height:0;margin-top:-2px}.rt-size-hint-body{display:flex;align-items:center;gap:var(--rt-space-1);font-size:var(--rt-text-sm);color:var(--rt-text-muted)}.rt-size-hint .rt-recommend{--portal-surface-control:transparent;background:transparent;padding-inline:var(--rt-space-1);text-decoration:underline;text-underline-offset:3px}@container rt-inspector (width > 375px){\n    .rt-typography .rt-size-hint{display:grid;grid-template-columns:var(--rt-type-columns)}  .rt-typography .rt-size-hint>.rt-size-hint-body{grid-column:2/-1}}\n\n  /* Colors: role rows without the hex (the picker edits it); the lowest pair on one line with Edit color at the end. */\n  .rt-lowest{margin-top:var(--rt-space-3);padding-top:var(--rt-space-2);border-top:1px solid var(--rt-divider)}.rt-contrast-line>.rt-setting-label{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 var(--rt-space-1);font-size:var(--rt-text-sm);color:var(--rt-text-muted)}.rt-contrast-line .rt-contrast-name::after{content:\" ·\"}.rt-contrast-line .rt-setting-hint{font-size:inherit}\n}\n";
// Lucide 0.577.0 rotate-ccw; shared by the sample and both settings reset buttons.
const lucideRotateCCW=['M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8','M3 3v5h5'];
// V6.4: the short samples the settings tabs show by default (Full example shows v9Sample). Fixed markup only.
function v9Compact(tr, kind) {
  const q=`<div class="question">${tr?'Notlarımı nasıl daha okunur yapabilirim?':'How can I make my notes easier to read?'}</div>`;
  const head=`<h2>${tr?'Notlarınızı kolay taranır yapın':'Make your notes easier to scan'}</h2>`;
  const p1=`<p>${tr?'Her fikre kısa bir başlık verin. Ana noktayı ilk cümlede söyleyin ki sonra kolay bulunsun.':'Use a short heading for each idea. Keep the main point in the first sentence so it is easy to find later.'}</p>`;
  const p2=`<p><b>${tr?'Deneyin:':'Try this:'}</b> ${tr?'Paragraflar arasında biraz boşluk bırakın; satır yüksekliğini değiştirirken metnin nasıl durduğuna bakın.':'Leave a little space between paragraphs. Notice how the text feels as you adjust the line height.'}</p>`;
  const link=`<p><b>${tr?'Deneyin:':'Try this:'}</b> ${tr?'kısa bir örnek için':'Open the'} <a href="#">${tr?'okuma kılavuzunu':'reading guide'}</a> ${tr?'açın.':'for a short example.'}</p>`;
  const code=`<pre id="rt-v9-code"><i>const</i> notes = <span>"${tr?'Okuma kılavuzu':'Reading guide'}"</span>;<br><i>const</i> ready = notes !== <span>""</span>;</pre>`;
  const table=`<div class="tablewrap"><table><thead><tr><th>${tr?'Tur':'Pass'}</th><th>${tr?'Ne okunur?':'What to read'}</th><th>${tr?'Süre':'Time'}</th></tr></thead><tbody><tr><td>${tr?'İlk':'First'}</td><td>${tr?'Başlıklar':'Headings'}</td><td>1 ${tr?'dk':'min'}</td></tr><tr><td>${tr?'İkinci':'Second'}</td><td>${tr?'Listeler':'Lists'}</td><td>2 ${tr?'dk':'min'}</td></tr></tbody></table></div>`;
  const details=`<div class="details">12:04 &nbsp; ${tr?'Kopyala':'Copy'}</div>`;
  const colors=`<h2>${tr?'Okuma notları':'Reading notes'}</h2><p>${tr?'Bir noktayı vurgulamak için':'Use'} <b>${tr?'kalın metin':'bold text'}</b>${tr?', kılavuzu açmak için bir':' to emphasize a point and a'} <a href="#">${tr?'bağlantı':'link'}</a>${tr?' kullanın;':' to open the guide;'} <code>formatNotes()</code>.</p>`;
  const muted=`<div class="details">${tr?'Bir dakika önce düzenlendi':'Last edited a minute ago'}</div>`;
  const image=`<div class="attachment small" id="rt-v9-attachment"><svg aria-label="${tr?'Örnek resim':'Example message image'}" role="img" viewBox="0 0 170 60" preserveAspectRatio="xMidYMid slice"><rect fill="var(--card)" height="60" width="170"></rect><rect fill="var(--sidebar)" height="60" width="42"></rect><g opacity=".8" stroke="var(--secondary)" stroke-width="1.5"><path d="M8 12h25M8 20h19M8 28h23"></path><path d="M53 25h100M53 33h78"></path></g><rect fill="var(--headings)" height="5" rx="2" width="50" x="53" y="11"></rect></svg><span class="label">notes-layout.svg</span></div>`;
  const examples={'colors-selection':`<p class="rt-ex-text">${tr?'Bir alıntı için':'To quote a line,'} <span class="rt-ex-sel">${tr?'metni seçin':'select the text'}</span> ${tr?'.':'first.'}</p>`,
    'colors-error':`<div class="rt-ex-tool"><span class="rt-ex-err">${tr?'Örnek hata · Başlık eksik':'Example error · Missing title'}</span></div>`,
    'colors-highlight':`<div class="examples"><span class="preview-note">${tr?'İpucu: <b>Anahtar terimleri görünür tutun.</b>':'Tip: <b>Keep key terms visible.</b>'}</span></div>`,'colors-table':table,'colors-code':code};
  if(kind==='type')return q+head+p1+p2;
  if(kind==='type-code')return q+`<p>${tr?'Kod yazı tipi ve boyutu:':'Code font and size:'}</p>`+code;
  if(kind==='layout')return q+`<h2>${tr?'Sade bir okuma düzeni':'A simple reading layout'}</h2><p>${tr?'Her fikre kendi paragrafını verin.':'Give each idea its own paragraph. Keep the sentence that says what to do next.'}</p>`+image+details;
  if(kind==='layout-code')return q+code+table+details;
  if(kind.startsWith('colors'))return `<div class="question">${tr?'Bu renkler birlikte nasıl görünüyor?':'How do these colors look together?'}</div>`+colors+(examples[kind]??'')+muted;
  return q+head+`<p>${tr?'Tek bir net başlıkla başlayın. Ana noktayı ilk cümlede söyleyin.':'Start with one clear heading. Keep the main point in the first sentence.'}</p>`+link;
}
// Only fixed example markup goes into the preview, never REST or translation-service HTML.
const usePierreSample=()=>typeof sdk!=='undefined' && !!sdk.SelectGroup;
function v9Sample(tr, short, showWrap=false) {
  const svg=(size,body)=>`<svg aria-hidden="true" fill="none" height="${size}" width="${size}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" viewBox="0 0 24 24">${body}</svg>`;
  const copy='<rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>';
  const icons=svg(12,copy)+' &nbsp; '+svg(12,lucideRotateCCW.map(d=>`<path d="${d}"></path>`).join(''));
  const question=`<div class="question">${tr?'Teknik notlarımı nasıl daha okunur hâle getirebilirim?':'How can I make technical notes easier to read?'}</div><div class="meta">12:03 &nbsp; ${icons}</div>`;
  const details=`<div class="details">${tr?'12 sn':'12s'} &nbsp; 12:04 &nbsp; ${icons}</div>`;
  if(short===null) return question+'<p>'+(tr?'Yanıt uzunluğu henüz doğrulanmadı.':'The reply length has not been confirmed.')+'</p>';
  if(short) return question+'<p>'+(tr?'Her fikre bir başlık verin; örneğini hemen altına yazın.':'Give each idea a heading and put its example directly underneath.')+'</p>'+details;
  const intro=tr
    ? '<h2>Notların ana fikrini öne çıkarın</h2><p>Metni kısa bölümlere ayırın. Her başlık, altındaki bölümün ne anlattığını söylesin.</p><p><b>Deneyin:</b> <a href="#">okuma kılavuzuna</a> bakın ve notları aynı biçime getirmek için <code>formatNotes()</code> kullanın.</p><ul><li>Başlığı okuyunca bölümün konusu anlaşılmalı.</li><li>Açıklamalar kısa ve somut olmalı.</li><li>Örnek, açıkladığı fikrin hemen altında yer almalı.</li></ul>'
    : '<h2>Make your notes easier to scan</h2><p>Use short sections, clear headings and examples that support the text.</p><p><b>Try this:</b> follow the <a href="#">reading guide</a> and use <code>formatNotes()</code> for consistent notes.</p><ul><li>Use headings to find the main ideas.</li><li>Keep explanations short and concrete.</li><li>Put examples next to the relevant text.</li></ul>';
  // Hermes' copy icon is 12px (size-3).
  const copyButton=(id,title)=>`<button class="copybtn" id="rt-v9-copy${id}" title="${title}">${svg(12,copy)}</button>`;
  // Layout needs an unbroken line long enough to demonstrate horizontal scrolling.
  const next=showWrap?'':'<br>  ';
  // Hermes 1.0.3 shipped the new lexer alongside the expanded Select kit.
  // This is only a hint for the static preview. Chat matches the actual token colors.
  const pierre=usePierreSample();
  // Match the lexer's runs (including spaces) to avoid subpixel drift across long lines.
  const plain=value=>`<span class="plain">${value}</span>`;
  const decl=name=>`<i>const </i>${plain(name+' ')}<i>= </i>`;
  const param='<span class="param">word </span><i>=&gt; </i>'+plain('word')+'.';
  const breakLine=showWrap?'':'<br>'+plain('  ');
  const binding=name=>`<i>const</i><span class="binding"> ${name}</span><i> =</i>`;
  const arg='<span class="param">word</span><i> =&gt;</i> word';
  const example=pierre?[
    decl('notes')+`<span>"${tr?'Okuma kılavuzu':'Reading guide'}"</span>;`,
    decl('ready')+`notes <i>!== </i><span>""</span>; <span class="long-code">// ${tr?'Her bölümde tek bir fikre odaklanın.':'Keep each section focused on a single idea.'}</span>`,
    decl('outline')+plain('notes')+'.<span class="fn">split</span>(<span>" "</span>)',
    `.<span class="fn">map</span>(${param}<span class="fn">trim</span>${plain('()')}.<span class="fn">normalize</span>(<span>"NFC"</span>))`,
    `.<span class="fn">filter</span>(${param}${plain('length ')}<i>&gt; </i><span class="binding">0</span>)`,
    '.<span class="fn">join</span>(<span>" · "</span>'+plain(')')+';'
  ]:null;
  const body=pierre
    ? example.slice(0,2).join('<br>')+'<br>'+example.slice(2).join(breakLine)
    : `${binding('notes')}<span> "${tr?'Okuma kılavuzu':'Reading guide'}"</span>;<br>${binding('ready')} notes <i>!==</i><span> ""</span>; <span class="long-code">// ${tr?'Her bölümde tek bir fikre odaklanın.':'Keep each section focused on a single idea.'}</span><br>${binding('outline')} notes.<span class="fn">split</span>(<span>" "</span>)${next}.<span class="fn">map</span>(${arg}.<span class="fn">trim</span>().<span class="fn">normalize</span>(<span>"NFC"</span>))${next}.<span class="fn">filter</span>(${arg}.<span class="binding">length</span><i> &gt;</i><span class="binding"> 0</span>)${next}.<span class="fn">join</span>(<span>" · "</span>);`;
  const code=`<pre id="rt-v9-code">${copyButton('Code',tr?'Kodu kopyala':'Copy code')}${body}</pre>`;
  const tableHead=tr?'<th>Tur</th><th>Ne okunur?</th><th>Süre</th><th>Sonuç':'<th>Pass</th><th>What to read</th><th>Time</th><th>What you keep';
  const rows=tr?'<tr><td>İlk</td><td>Başlıklar ve ilk cümleler</td><td>1 dk</td><td>Yanıtın özeti</td></tr><tr><td>İkinci</td><td>Kalın etiketler ve liste maddeleri</td><td>2 dk</td><td>Ana adımlar</td></tr>':'<tr><td>First</td><td>Headings and first sentences</td><td>1 min</td><td>Shape of the answer</td></tr><tr><td>Second</td><td>Bold labels and list items</td><td>2 min</td><td>Main steps</td></tr>';
  const table=`<div class="tablewrap"><table><thead><tr>${tableHead} ${copyButton('Table',tr?'Tabloyu kopyala':'Copy table')}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  const attachment=`<div class="attachment small" id="rt-v9-attachment"><svg aria-label="${tr?'Kenar çubuğu ve içerik örneği':'Example message image showing a sidebar and content'}" role="img" viewBox="0 0 170 60" preserveAspectRatio="xMidYMid slice"><rect fill="var(--card)" height="60" width="170"></rect><rect fill="var(--sidebar)" height="60" width="42"></rect><g opacity=".8" stroke="var(--secondary)" stroke-width="1.5"><path d="M8 12h25M8 20h19M8 28h23M8 36h16"></path><path d="M53 25h100M53 33h78M53 41h91"></path></g><rect fill="var(--headings)" height="5" rx="2" width="50" x="53" y="11"></rect></svg><span class="label">notes-layout.svg<br><span>${tr?'Örnek belge düzeni':'Example document layout'}</span></span></div>`;
  const examples=`<div class="examples"><span class="preview-note">${tr?'İpucu: <b>Anahtar terimleri görünür tutun.</b>':'Tip: <b>Keep key terms visible.</b>'}</span><p class="rt-ex-text">${tr?'Bir alıntıyı kopyalamak için <span class="rt-ex-sel">metni seçin</span>.':'To quote a line, <span class="rt-ex-sel">select the text</span> first.'}</p><div class="rt-ex-tool"><span class="rt-ex-err">${tr?'Örnek hata · Başlık eksik':'Example error · Missing title'}</span></div></div>`;
  // V6.13: a second, short turn (a real chat goes on), so the sample overflows its paper and the scrollbar settings have a thumb.
  const follow=`<div class="question rt-follow">${tr?'Bunu bir kontrol listesine çevirir misin?':'Can you turn this into a checklist?'}</div><div class="meta">12:05 &nbsp; ${icons}</div>`
    +(tr?'<ol><li>Her bölüme bir başlık verin.</li><li>Açıklamayı iki cümlede tutun.</li><li>Örneği açıklamanın hemen altına koyun.</li><li>Tablo ve kodu kopyalanabilir bırakın.</li><li>Son okumada yalnız başlıkları tarayın.</li></ol>'
      :'<ol><li>Give each section a heading.</li><li>Keep the explanation to two sentences.</li><li>Put the example right under it.</li><li>Leave tables and code copyable.</li><li>On the last pass, scan the headings only.</li></ol>')
    +(tr?'<p>Listeyi bir sonraki notunuzun başına koyun; her maddeyi bitirdikçe işaretleyin.</p>':'<p>Put the list at the top of your next note and tick each item as you finish it.</p>')
    +`<div class="details">${tr?'4 sn':'4s'} &nbsp; 12:05 &nbsp; ${icons}</div>`;
  const check=tr?'<h3>Sonucu kontrol edin</h3><p>Yalnızca başlıkları okuyun. Bölümü anlatmayanları düzeltin.</p>':'<h3>Check the result</h3><p>Read only the headings once more and fix the ones that do not say what follows.</p>';
  return question+intro+code+table+check+attachment+examples+details+follow;
}
import { createElement as h, useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as sdk from '@hermes/plugin-sdk';

const nameOf = s => `okuma-temasi-${s}`;
// English source labels, Turkish equivalents. Call only for plugin-owned copy, never stored values.
const panelTR = {
  'Select or type':'Seç veya yaz', 'Selection text':'Seçim metni', 'Button text':'Düğme metni', 'Hermes syntax':'Hermes sözdizimi', 'Inline code background':'Satır içi kod zemini',
  'Minimum 4.5:1':'Alt sınır 4,5:1', 'Decorative line · no minimum':'Dekoratif çizgi · alt sınır yok',
  'Saved themes are unavailable. Reopen settings after checking your backup.':'Kayıtlı temalar okunamıyor. Yedeğinizi kontrol ettikten sonra ayarları yeniden açın.',
  'Enter 0–100%.':'%0–100 arasında bir değer girin.',
  '{0} degrees':'{0} derece', '{0}% saturation, {1}% brightness':'%{0} doygunluk, %{1} parlaklık',
  'Left and right adjust saturation; up and down adjust brightness. Alternatively enter a HEX color.':'Sol ve sağ oklarla doygunluğu, yukarı ve aşağı oklarla parlaklığı ayarlayın. Alternatif olarak bir HEX rengi girin.',
  'Eyedropper unavailable':'Damlalık kullanılamıyor', 'Eyedropper unavailable; enter a HEX color':'Damlalık kullanılamıyor; bir HEX rengi girin', 'Original palette unavailable for this mode.':'Bu modda özgün palet kullanılamıyor.', 
  'Enter a valid HEX color, e.g. #58A6FF.':'Geçerli bir HEX rengi girin; örneğin #58A6FF.', 'Copy color':'Rengi kopyala', 'Copied':'Kopyalandı', 'Copy table':'Tabloyu kopyala', 'Copy message':'Mesajı kopyala', 'Edit message':'Mesajı düzenle',
  'Preview reading palettes, check contrast and apply a look to your desktop.':'Okuma paletlerini önizleyin, kontrastı denetleyin ve seçtiğiniz görünümü masaüstüne uygulayın.',
  'Theme records':'Tema kayıtları', 'Palette bank':'Palet arşivi', 'Applied theme':'Uygulanan tema', 'Restore point':'Geri yükleme noktası', 'Saved look':'Kayıtlı görünüm', 'Custom colors':'Özel renkler', 'Theme registration':'Tema kaydı', 'Text scale':'Metin ölçeği', 'Previous theme':'Önceki tema',
  'Accessibility':'Erişilebilirlik','Close':'Kapat','Search settings':'Ayarlarda ara','No matching settings':'Eşleşen ayar yok','Draft':'Taslak',
  'Themes':'Temalar', 'Typography':'Tipografi', 'Colors':'Renkler', 'Layout':'Düzen',
  'Appearance':'Görünüm', 'Appearance mode':'Görünüm modu', 'System':'Sistem', 'Light':'Açık', 'Dark':'Koyu',
  'Hermes original':'Özgün Hermes', 'My themes':'Temalarım', '+ New theme':'+ Yeni tema', 'New theme':'Yeni tema',
  'Theme name':'Tema adı', 'New theme name':'Yeni tema adı', 'Create':'Oluştur', 'Cancel':'İptal', 'Confirm':'Onayla',
  'Delete {0}':'{0} temasını sil', '{0} deleted':'{0} silindi', 'Custom':'Özel', 'Custom (palette)':'Özel (palet)',
  'Remove':'Kaldır', 'Remove damaged records':'Bozuk kayıtları kaldır', 'Press again to remove damaged records':'Bozuk kayıtları kaldırmak için tekrar basın',
  'Damaged records were skipped. Valid records were kept.':'Bozuk kayıtlar atlandı. Geçerli kayıtlar korundu.', '⚠ Damaged records skipped':'⚠ Bozuk kayıtlar atlandı', '. Valid records were kept.':'. Geçerli kayıtlar korundu.',
  'Recommended size':'Önerilen boyut', 'Use {0} px':'{0} px kullan', '110% is Hermes’ default text size; headings and spacing are drawn for it.':'%110, Hermes’in varsayılan metin boyutudur; başlıklar ve aralıklar buna göre çizilir.',
  'Reading':'Okuma', 'Body font':'Gövde yazı tipi', 'Text size':'Metin boyutu', 'Line height':'Satır yüksekliği', 'Paragraph gap':'Paragraf aralığı',
  'Reading width':'Okuma genişliği', 'Code':'Kod', 'Code font':'Kod yazı tipi', 'Code size':'Kod boyutu', 'Ligatures':'Bitişik harfler',
  'Default':'Varsayılan', 'Font appears available':'Yazı tipi kullanılabilir görünüyor', 'Font not detected · fallback may be used':'Yazı tipi bulunamadı · yedek yazı tipi kullanılabilir', '{0} value':'{0} değeri',
  'Narrow, 55 characters':'Dar, 55 karakter', 'Medium, 65 characters':'Orta, 65 karakter', 'Wide, 75 characters':'Geniş, 75 karakter', 'Max, full chat width':'En geniş, sohbet alanının tamamı', 'Max':'En geniş',
  'Surfaces':'Yüzeyler', 'Text':'Metin', 'Accents':'Vurgular', 'Background':'Arka plan', 'Card':'Kart', 'Sidebar':'Kenar çubuğu', 'Table lines':'Tablo çizgileri', 'Table rows':'Tablo satırları',
  'Body text':'Gövde metni', 'Secondary':'İkincil metin', 'Headings':'Başlıklar', 'Bold':'Kalın metin', 'Links':'Bağlantılar', 'Inline code':'Satır içi kod', 'Accent':'Vurgu rengi', 'Highlight':'Vurgulama', 'Selection':'Seçim', 'Errors':'Hatalar',
  'Native colors · Bold is editable':'Özgün renkler · Kalın metin rengi düzenlenebilir', '{0} contrast checks need attention':'{0} kontrast denetimi düzeltme gerektiriyor', 'Fix all':'Tümünü düzelt', 'Code colors':'Kod renkleri', 'Theme':'Tema',
  'Opacity':'Opaklık','Opacity (%)':'Opaklık (%)','Color format':'Renk biçimi','Current color':'Geçerli renk','RGB color':'RGB rengi','HSL color':'HSL rengi','Enter a valid color.':'Geçerli bir renk girin.','This role requires an opaque color.':'Bu rol opak renk gerektirir.',
  'Saturation and brightness':'Doygunluk ve parlaklık', 'Color editor':'Renk düzenleyici', 'Back to colors':'Renklere dön', 'Restore preset color':'Hazır rengi geri yükle', 'Hue':'Renk tonu', 'Previous color':'Önceki renk', 'HEX color':'HEX rengi', 'Eyedropper':'Damlalık', 'Fix':'Düzelt',
  'On the chat background':'Sohbet zemini üzerinde','Change opacity or the text color.':'Opaklığı veya metin rengini değiştirin.',
  'From the current Hermes theme':'Geçerli Hermes temasından', 'Contrast {0}:1 on the background (a line, no minimum)':'Arka planla kontrast {0}:1 (çizgi için alt sınır yok)',
  'Contrast':'Kontrast', 'Lowest contrast':'En düşük kontrast', '{0} {1}:1 (needs 4.5:1), {2}':'{0} {1}:1 (gereken 4,5:1), {2}', 'Hard to read':'Okunması zor', 'Very easy to read':'Çok kolay okunuyor', 'Easy to read':'Kolay okunuyor', 'Contrast unavailable':'Kontrast hesaplanamadı',
  'Chat':'Sohbet', 'Tables':'Tablolar', 'App':'Uygulama', 'Content spacing':'İçerik aralığı', 'Wide':'Geniş', 'Sidebar styling':'Kenar çubuğu biçimi', 'Chat scrollbar':'Sohbet kaydırma çubuğu', 'Menus & dialogs':'Menüler ve iletişim kutuları', 'Reset layout':'Düzeni sıfırla', 'Layout compatibility may change after Hermes updates.':'Hermes güncellemelerinden sonra düzen uyumluluğu değişebilir.', 'Disable Codex style':'Codex stilini kapat',
  'Live preview':'Canlı önizleme', 'Readmorph off: Hermes appearance':'Readmorph kapalı: Hermes görünümü', 'Back to edits':'Düzenlemeye dön', 'Reply to Hermes ':'Hermes’e yanıt yaz ', 'Settings':'Ayarlar', 'Enabled':'Etkin', 'Enable Readmorph':'Readmorph’u etkinleştir', 'Readmorph settings':'Readmorph ayarları',
  'Restore defaults':'Varsayılanları geri yükle', 'Undo':'Geri al', 'Discard':'Vazgeç', 'Save':'Kaydet', 'Saved':'Kaydedildi', 'Restored':'Geri yüklendi', 'Unsaved changes':'Kaydedilmemiş değişiklikler', 'No changes':'Değişiklik yok', 'Command palette unavailable':'Komut menüsü kullanılamıyor', 'Copy unavailable':'Kopyalanamıyor', 'Open command menu':'Komut menüsünü aç',
  'Choose a theme':'Bir tema seçin', 'Back to settings':'Ayarlara dön', 'Available Hermes themes':'Kullanılabilir Hermes temaları', 'Your previous theme is no longer available.':'Önceki temanız artık kullanılamıyor.', 'Readmorph is off, so Save cannot apply changes.':'Readmorph kapalı; değişiklikleri uygulamak için önce açın.', 'This version of Hermes does not support chat scaling.':'Bu Hermes sürümü sohbet metnini ölçeklendirmeyi desteklemiyor.',
  'Font':'Yazı tipi', 'Line width':'Satır genişliği', 'Readmorph: open settings':'Readmorph: ayarları aç',
  '{0} theme applied. To undo, open Settings ▸ Plugins ▸ Readmorph and press Restore defaults.':'{0} teması uygulandı. Geri almak için Ayarlar ▸ Eklentiler ▸ Readmorph bölümünde Varsayılanları geri yükle’ye basın.',
  'Text size (%): choose {0}.':'Metin boyutu (%): şu değerlerden birini seçin: {0}.', 'Invalid chat scale or appearance mode.':'Sohbet ölçeği veya görünüm modu geçersiz.', 'Invalid family.':'Tema ailesi geçersiz.', 'Line spacing':'Satır aralığı', 'Spacing':'Aralık', 'Reset':'Sıfırla', '110% is Hermes’ default size.':'%110, Hermes’in varsayılan boyutudur.', 'Focus':'Odak', 'Success':'Başarı', 'enter an opaque #RRGGBB color.':'opak bir #RRGGBB rengi girin.', 'enter a #RRGGBB color.':'#RRGGBB biçiminde bir renk girin.', 'enter a valid value.':'geçerli bir değer girin.',
  // V6.4
  'Preview':'Önizleme', 'Full example':'Tam örnek', 'Short example':'Kısa örnek', 'Overview':'Genel Bakış', 'Hermes default':'Hermes varsayılanı',
  'Import':'İçe aktar', 'Export':'Dışa aktar', 'Style':'Görünüm', 'Preview view':'Önizleme görünümü',
  // V6.12
  'More actions':'Diğer işlemler', 'Restore defaults…':'Varsayılanları geri yükle…', 'Restore defaults?':'Varsayılanlar geri yüklensin mi?',
  'Theme, mode, text size and type edits go back to how they were before Readmorph. Saved themes are kept. Undo stays available for a few seconds.':'Tema, mod, metin boyutu ve yazı ayarları Readmorph öncesindeki hâline döner. Kayıtlı temalar korunur. Birkaç saniye boyunca geri alabilirsiniz.',
  'Palette':'Palet', 'Fine adjustments':'İnce ayarlar', 'Chat list':'Sohbet listesi', 'App layout':'Uygulama yerleşimi', 'Applies immediately':'Hemen uygulanır',
  'Could not restore pasted text. Paste it again.':'Yapıştırılan metin geri yüklenemedi. Metni yeniden yapıştırın.',
  'Turn off Short answers':'Kısa yanıtları kapat', 'Check Short answers again':'Kısa yanıtları yeniden denetle'
};
const panelLocale=()=>/^tr(?:-|$)/i.test(globalThis.document?.documentElement?.lang || globalThis.navigator?.language || 'en')?'tr':'en';
function uiText(source,...values){
  const text=panelLocale()==='tr' && Object.hasOwn(panelTR,source)?panelTR[source]:source;
  return values.length?text.replace(/\{(\d+)\}/g,(_,i)=>values[i]):text;
}
Object.assign(panelTR,{
});
Object.assign(panelTR,{
});
Object.assign(panelTR,{
  'Delete theme':'Temayı sil',
  'Press again to delete {0}':'{0} temasını silmek için tekrar basın',
  'Theme files':'Tema dosyaları',
  'Import look (JSON)':'Görünümü içe aktar (JSON)',
  'Export selected look':'Seçili görünümü dışa aktar'
});
Object.assign(panelTR,{
  'Reset typography':'Tipografiyi sıfırla'
});
Object.assign(panelTR,{
  'Below AA':'AA altında', 'Restore preset colors':'Hazır renkleri geri yükle', 'Reset colors':'Renkleri sıfırla',
  '{0} contrast check needs attention':'{0} kontrast denetimi düzeltme gerektiriyor',
  'Native colors. Bold is editable.':'Özgün renkler. Kalın metin rengi düzenlenebilir.'
});
Object.assign(panelTR,{
});
Object.assign(panelTR,{
});
// Public namespace only; no deep imports. Some older desktops ship only part of the UI kit.
const sdkKit=()=>typeof sdk==='undefined'?{}:sdk;
const hasSelectKit=kit=>['Select','SelectValue','SelectItem','SelectContent','SelectTrigger'].every(k=>kit[k]);
// The hint moves to the SDK tooltip; without one it stays the browser's title.
const tipProps=tip=>tip&&!sdkKit().Tip?{title:tip}:{};
// rt-tip: Tip passes className to its TooltipContent (SDK prop). The bubble portals out of the panel, so host-panel.css styles it by this plugin-owned class.
const withTip=(tip,el,key)=>tip&&sdkKit().Tip?h(sdkKit().Tip,{key,label:tip,className:'rt-tip',delayDuration:500,...(key==='uiUnified'||key?.startsWith?.('sb')?{side:'bottom',align:'start',sideOffset:4}:{})},el):el;
function sdkButton({label,children,tip,variant='ghost',size='sm',key,...props}){
  const kit=sdkKit(),text=tip&&uiText(tip);
  return withTip(text,h(kit.Button||'button',{type:'button',key,...props,...tipProps(text),...(kit.Button?{variant,size}:{})},children??uiText(label)),key);
}
function nativeSwitch(h,{label,checked,onChange,disabled,busy,describedBy}){
  const kit=sdkKit();
  const props={'aria-label':uiText(label),'aria-describedby':describedBy,'aria-busy':busy||undefined,checked,disabled:disabled||busy};
  return kit.Switch?h(kit.Switch,{...props,onCheckedChange:onChange}):h('input',{...props,type:'checkbox',role:'switch','aria-checked':checked,onChange:e=>onChange(e.target.checked)});
}
function nativeControls({h,range,setting,seg,group}){
  const kit=sdkKit();
  return {
    range:({label,value,min,max,step,unit,onChange,disabled})=>range(label,value,min,max,step,unit,onChange,disabled),
    switch:props=>setting(props.label,nativeSwitch(h,props),props.hint,props.describedBy,true),
    // reset: an icon-only reset whose label becomes its name and tooltip.
    button:({label,onClick,disabled,pressed,className,variant,reset})=>sdkButton({label,key:label,className,disabled,onClick,'aria-pressed':pressed,variant:pressed?'secondary':variant,
      ...(reset?{size:'icon-xs','aria-label':uiText(label),tip:label,children:icon(16,...lucideRotateCCW)}:{})}),
    group:({id,label,children,open=false,reset})=>group({id,label,reset},open,...(Array.isArray(children)?children:[children])),
    // disabledReason: id of the note that says why the choice is locked.
    segment:({label,value,options,onChange,disabledReason,sizing})=>kit.SegmentedControl?h('div',{role:'group','aria-label':uiText(label),'aria-describedby':disabledReason||undefined},h(kit.SegmentedControl,{className:'rt-sdk-segment',sizing,disabled:!!disabledReason,value:String(value),options:options.map(o=>({id:String(o.value),label:uiText(o.label)})),onChange:id=>onChange(options.find(o=>String(o.value)===id).value)})):seg(label,value,options.map(o=>[o.value,o.label,,o.description]),onChange,disabledReason),
    select:({label,value,options,onChange,disabled,placeholder})=>{
      const choose=id=>{const option=options.find(o=>String(o.value)===id);if(option)onChange(option.value);};
      const plain=h('select',{'aria-label':uiText(label),value,disabled,onChange:e=>choose(e.target.value)},[...(placeholder?[{value:'',label:placeholder}]:[]),...options].map(o=>h('option',{key:o.value,value:o.value},uiText(o.label))));
      return setting(label,hasSelectKit(kit)&&options.every(o=>String(o.value)!=='')?h(NativeSelect,{kit,label,value,options,choose,disabled,plain,placeholder}):plain);
    },
    color:props=>h(NativeColor,{key:props.label,...props,kit})
  };
}
function NativeSelect({kit,label,value,options,choose,disabled,plain,placeholder}){
  const [node,ref]=useState(null);
  // SDK portals know SDK dialogs, not the browser's top layer. Never portal out of a native dialog.
  return h('span',{ref},node&&!node.closest('dialog')?h(kit.Select,{value:String(value),disabled,onValueChange:choose},
    h(kit.SelectTrigger,{'aria-label':uiText(label)},h(kit.SelectValue,{placeholder:placeholder&&uiText(placeholder)})),h(kit.SelectContent,{className:'rt-select-layer'},options.map(o=>h(kit.SelectItem,{key:o.value,value:String(o.value)},uiText(o.label))))):plain);
}
function colorWithAlpha(color,alpha){return rgbaHex([...rgbChannels(color),alpha]);}
// Both color editors: Hermes field and format list; plain elements on desktops without them.
function colorField(props){const kit=sdkKit();return h(kit.Input||'input',kit.Input?{size:'xs',...props}:props);}
// SDK portals know SDK dialogs, not the browser's top layer: inside a native dialog keep the plain list.
function colorFormatList(value,choose,disabled,portal=true){
  const kit=sdkKit(),label=uiText('Color format'),formats=['HEX','RGB','HSL'];
  return portal&&hasSelectKit(kit)?h(kit.Select,{value,disabled,onValueChange:choose},
    h(kit.SelectTrigger,{size:'xs','aria-label':label},h(kit.SelectValue)),h(kit.SelectContent,{className:'rt-select-layer'},formats.map(f=>h(kit.SelectItem,{key:f,value:f},f)))):
    h('select',{'aria-label':label,value,disabled,onChange:e=>choose(e.target.value)},formats.map(f=>h('option',{key:f,value:f},f)));
}
// Same HSV pointer capture, two-axis keyboard editing and achromatic hue memory for both editors.
function colorPlane(color,hsv,pick){
  const clamp=n=>Math.max(0,Math.min(1,n));
  const pointer=e=>{const r=e.currentTarget.getBoundingClientRect();pick({h:hsv.h,s:clamp((e.clientX-r.left)/r.width),v:1-clamp((e.clientY-r.top)/r.height)});};
  const key=e=>{const step=e.shiftKey?.05:.01,d={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,step],ArrowDown:[0,-step]}[e.key];if(!d)return;e.preventDefault();pick({h:hsv.h,s:clamp(hsv.s+d[0]),v:clamp(hsv.v+d[1])});};
  const sat=Math.round(hsv.s*100),brightness=Math.round(hsv.v*100);
  return h('div',{className:'spectrum',tabIndex:0,role:'slider','aria-label':uiText('Saturation and brightness'),'aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':sat,'aria-valuetext':uiText('{0}% saturation, {1}% brightness',sat,brightness),'aria-description':uiText('Left and right adjust saturation; up and down adjust brightness. Alternatively enter a HEX color.'),style:{background:`linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(${hsv.h} 100% 50%))`},onKeyDown:key,onPointerDown:e=>{if(e.button!==0)return;e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);pointer(e);},onPointerMove:e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))pointer(e);}},h('span',{className:'point',style:{left:hsv.s*100+'%',top:(1-hsv.v)*100+'%',background:color}}));
}
// --hue fills the handle with the chosen hue (CO-08).
function colorHue(hsv,pick){return h('div',{className:'hue rt-hue-strip',style:{'--hue':`hsl(${Math.round(hsv.h)%360} 100% 50%)`}},h('input',{type:'range','aria-label':uiText('Hue'),min:0,max:359,value:Math.round(hsv.h)%360,onChange:e=>pick({...hsv,h:+e.target.value})}));}
function colorDrop(alpha,update,say,disabled){
  const available=typeof globalThis.EyeDropper==='function';
  // iconButton's box and look; the tooltip says when this desktop has no EyeDropper.
  return sdkButton({className:'rt-icon-button',size:'icon-xs','aria-label':uiText('Eyedropper'),tip:available?'Eyedropper':'Eyedropper unavailable',disabled:disabled||!available,onClick:async e=>{const trigger=e.currentTarget;try{const {sRGBHex}=await new EyeDropper().open();if(trigger.isConnected&&hex(sRGBHex))update(colorWithAlpha(sRGBHex,alpha));}catch(error){if(error?.name!=='AbortError')say('Eyedropper unavailable');}},children:icon('pipette',{size:16})});
}
function NativeColor({label,value,onChange,disabled,kit}){
  const [node,ref]=useState(null),[open,setOpen]=useState(false);
  const popup=kit.Popover&&kit.PopoverContent&&kit.PopoverTrigger&&node&&!node.closest('dialog');
  const trigger=h('button',{type:'button',className:'rt-color-trigger','aria-label':uiText(label),disabled,'aria-expanded':!disabled&&open,...(!popup?{onClick:()=>setOpen(!open)}:{})},h('i',{className:'rt-checker','aria-hidden':true,style:{'--overlay':value}}),value);
  const editor=open&&!disabled&&h(NativeColorFields,{value,onChange,portal:!node?.closest('dialog')});
  // An open format list closes itself first and marks the key handled.
  const inlineEscape=e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.stopPropagation();setOpen(false);node.querySelector('button').focus();}};
  return h('div',{className:'rt-color-row',ref},h('span',{},uiText(label)),
    popup?h(kit.Popover,{open:!!editor,modal:false,onOpenChange:setOpen},h(kit.PopoverTrigger,{asChild:true},trigger),
      editor&&h(kit.PopoverContent,{className:'rt-color-layer','aria-label':uiText(label)},editor)):trigger,
    !popup&&editor&&h('div',{className:'rt-color-layer',role:'region','aria-label':uiText(label),onKeyDown:inlineEscape},editor));
}
function NativeColorFields({value,onChange,portal}){
  const [format,setFormat]=useState('HEX'),[text,setText]=useState(null),[last,setLast]=useState(null),[notice,say]=useState('');
  const hsv=last?.color===value?last:toHsv(value,last?.h),alpha=alphaByte(value);
  const update=v=>{setText(null);say('');if(v.toUpperCase()!==value.toUpperCase())onChange(v);};
  const pick=next=>{const color=colorWithAlpha(fromHsv(next),alpha);setLast({...next,color});update(color);};
  // Geometry colors are opaque; opacity already has a separate setting. An RGBA input retains its alpha.
  const parsed=colorText(text,true),invalid=text!==null&&(!parsed||(value.length!==9&&!hex(parsed)));
  const commit=()=>{if(text!==null&&!invalid)update(parsed);};
  return h('div',{className:'rt-color-fields'},colorPlane(value,hsv,pick),colorHue(hsv,pick),h('div',{className:'hexrow'},
    colorFormatList(format,f=>{setFormat(f);setText(null);},false,portal),
    h('span',{className:'rt-code'},colorField({'aria-label':uiText(format+' color'),value:text??formatColor(value,format),spellCheck:false,maxLength:96,'aria-invalid':invalid,onChange:e=>setText(e.target.value),onBlur:commit,onKeyDown:e=>{if(e.key==='Enter')commit();}}),colorDrop(alpha,update,say))),
    (invalid||notice)&&h('p',{role:'alert'},uiText(invalid?'Enter a valid color.':notice)));
}
// One icon family for the panel: Tabler outlines on the 24 grid, round caps and joins, one 1.6 stroke (.rt-ic and the svg attributes agree).
// Each entry is [Hermes icon name for the same glyph (reference only), ...paths].
const iconSet={
  palette:['Palette','M12 21a9 9 0 0 1 0-18c4.97 0 9 3.58 9 8c0 1.06-.47 2.08-1.32 2.83c-.84.75-1.99 1.17-3.18 1.17h-2.5a2 2 0 0 0-1 3.75a1.3 1.3 0 0 1-1 2.25','M7.5 10.5h.01','M12 7.5h.01','M16.5 10.5h.01'],
  type:[,'M4 7V5h16v2','M12 5v14','M9 19h6'],
  pipette:[,'M11 7l6 6','M4 16L15.7 4.3a1 1 0 0 1 1.4 0l2.6 2.6a1 1 0 0 1 0 1.4L8 20H4z'],
  layout:['LayoutDashboard','M5 4h4a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1','M5 16h4a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1','M15 12h4a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1','M15 4h4a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1'],
  sidebar:['LayoutSidebar','M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z','M9 4v16'],
  monitor:['Monitor','M3 5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z','M7 20h10','M9 16v4','M15 16v4'],
  sun:['Sun','M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0','M3 12h1m8-9v1m8 8h1m-9 8v1M5.6 5.6l.7.7m12.1-.7l-.7.7m0 11.4l.7.7m-12.1-.7l-.7.7'],
  moon:['Moon','M12 3h.39a7.5 7.5 0 0 0 7.92 12.45a9 9 0 1 1-8.31-12.45z'],
  search:['Search','M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0','M21 21l-6-6'],
  reset:[,'M3.06 13a9 9 0 1 0 .49-4.09','M3 4v5h5'],
  copy:['Copy','M7 9.67A2.67 2.67 0 0 1 9.67 7h8.66A2.67 2.67 0 0 1 21 9.67v8.66A2.67 2.67 0 0 1 18.33 21H9.67A2.67 2.67 0 0 1 7 18.33z','M4.01 16.74A2 2 0 0 1 3 15V5c0-1.1.9-2 2-2h10c.75 0 1.16.39 1.5 1'],
  check:['Check','M5 12l5 5L20 7'],
  plus:['Plus','M12 5v14','M5 12h14'],
  trash:['Trash2','M4 7h16','M10 11v6','M14 11v6','M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12','M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3'],
  upload:['Upload','M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2','M7 9l5-5l5 5','M12 4v12'],
  download:['Download','M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2','M7 11l5 5l5-5','M12 4v12'],
  chevron:['ChevronDown','M6 9l6 6l6-6'],
  chevronRight:['ChevronRight','M9 6l6 6l-6 6'],
  chevronLeft:['ChevronLeft','M15 6l-6 6l6 6'],
  compare:[,'M4 8h16','M16 4l4 4l-4 4','M20 16H4','M8 12l-4 4l4 4'],
  eye:['Eye','M10 12a2 2 0 1 0 4 0a2 2 0 0 0-4 0','M21 12c-2.4 4-5.4 6-9 6c-3.6 0-6.6-2-9-6c2.4-4 5.4-6 9-6c3.6 0 6.6 2 9 6'],
  eyeOff:['EyeOff','M10.59 10.59a2 2 0 0 0 2.83 2.83','M16.68 16.67A8.7 8.7 0 0 1 12 18c-3.6 0-6.6-2-9-6c1.27-2.12 2.71-3.68 4.32-4.67m2.86-1.15A9 9 0 0 1 12 6c3.6 0 6.6 2 9 6c-.67 1.11-1.38 2.07-2.14 2.87','M3 3l18 18'],
  close:['X','M18 6L6 18','M6 6l12 12'],
  more:['Ellipsis','M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0','M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0','M18 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0']
};
Object.assign(iconSet,{restore:iconSet.reset,import:iconSet.upload,export:iconSet.download,hide:iconSet.eyeOff,show:iconSet.eye});
// icon('palette',{size:16}) by name; icon(14,'M…',…) with raw paths stays for the older call sites.
// The rt-size-N class carries 'size-' so Hermes' Button rule [&_svg:not([class*='size-'])] (12/14px) leaves the requested size alone.
function icon(name,...rest){
  if(typeof name!=='string')return h('svg',{'aria-hidden':'true',className:'rt-ic rt-size-'+name,width:name,height:name,viewBox:'0 0 24 24'},rest.map(d=>h('path',{key:d,d})));
  const {size=16,className,key}=rest[0]??{},entry=iconSet[name];
  if(!entry)throw Error('Unknown icon: '+name);
  // Always the outline paths: on Hermes 1.0.0 sdk.icons is the filled pixel set (data-icon-set="pixel"), which drew some panel glyphs heavy and
  // stepped next to the outline ones it lacks. The first entry (Hermes' name for the same glyph) stays as a reference only.
  const [,...paths]=entry,cls='rt-ic rt-size-'+size+(className?' '+className:'');
  return h('svg',{key,'aria-hidden':'true',className:cls,width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.6,strokeLinecap:'round',strokeLinejoin:'round'},paths.map(d=>h('path',{key:d,d})));
}
// Icon-only button: the label is its accessible name and tooltip; 16px glyph. size 'sm' is the 32px native box, 'xs' a 24px box kept at 28px by .rt-icon-button.
function iconButton({icon:name,label,onClick,pressed,disabled,size='sm',className,iconSize,...props}){
  return sdkButton({...props,className:'rt-icon-button'+(className?' '+className:''),size:size==='xs'?'icon-xs':'icon-sm',variant:pressed?'secondary':'ghost',
    'aria-label':uiText(label),'aria-pressed':pressed,tip:label,disabled,onClick,children:icon(name,{size:iconSize??16})});
}
// With a variant the SDK Button draws it; callers without one (the color editor's Fix) keep the plain button.
const button = (label,onClick,disabled=false,className,variant) => variant?sdkButton({label,onClick,disabled,className,variant}):h('button',{type:'button',onClick,disabled,className},uiText(label));
const backButton=close=>h('button',{type:'button',className:'rt-back','aria-label':uiText('Back to settings'),onClick:close},icon(16,'m15 6-6 6 6 6'));
const validOpacity=s=>s!==null&&s!==''&&Number.isFinite(+s)&&+s>=0&&+s<=100;
const themeTiles=themeNames.map(n=>[n,themeLabel(n)]);
const tabNames=['Themes','Typography','Colors','Layout','Sidebar'];
const paletteKey=d=>stableJSON([d.light,d.dark]);
const colorRoles=[['bg','Background'],['surface','Card'],['text','Body text'],['muted','Secondary'],['heading','Headings'],['label','Bold'],['link','Links'],['inlineCode','Inline code'],['accent','Accent']];
const extraRoles=[['highlight','Highlight'],['selection','Selection'],['error','Errors']];
// Sidebar is the third Page row; unset, the sidebar keeps the tone sidebarTone gives it. Table lines is the fourth; unset, the theme's 30% text line. Table rows is the fifth: the ground of every other table row.
const allRoles=[...colorRoles.slice(0,2),['sidebar','Sidebar'],['tableLine','Table lines'],['tableStripe','Table rows'],...colorRoles.slice(2),...extraRoles];
// The Colors section shows allRoles in three columns, each under its title: [title, from, to].
const roleGroups=[['Surfaces',0,5],['Text',5,11],['Accents',11,15]];
const liveToken={bg:'background',surface:'card',sidebar:'sidebarBackground',tableLine:'border',tableStripe:'card',text:'foreground',muted:'mutedForeground',accent:'primary',heading:'foreground',label:'foreground',link:'primary',inlineCode:'foreground',highlight:'midground',selection:'midground',focus:'ring',error:'destructive'};
const isTextRole=k=>Object.hasOwn(yaziRenkleri.fields,k);
const bodyFonts=[['keep','Default'],['arial','Arial'],['georgia','Georgia'],['custom:Inter','Inter'],['serif','System Serif'],['system','System Sans']];
// Saved as custom:<name>, so a version without the bundled files still reads the record.
const codeFonts=[['keep','Default'],['custom:Fira Code','Fira Code'],['custom:JetBrains Mono','JetBrains Mono'],['menlo-system','Menlo'],['custom:Consolas','Consolas'],['system','Monospace']];
const retiredCodeFonts={courier:'Courier New'};
const spacings=[['normal','Normal'],['wide','Wide']],ligatureModes=[['on','On'],['off','Off']],codeColorModes=[['theme','From theme'],['hermes','Hermes']];

const lineWidths=[[55,'55ch',,'Narrow, 55 characters'],[65,'65ch',,'Medium, 65 characters'],[75,'75ch',,'Wide, 75 characters'],['max','Max',,'Max, full chat width']];
const modePaths = {system:['M3 5h18v12H3z','M8 21h8','M12 17v4'],light:['M12 3v2','M12 19v2','M3 12h2','M19 12h2','m5.6 5.6 1.4 1.4','m17 17 1.4 1.4','m5.6 18.4 1.4-1.4','m17 7 1.4-1.4','M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z'],dark:['M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z']};
const layoutFlags={lineWidthCh:'lineWidth',paragraphEm:'paragraph'};
const samePalette=(a,b)=>paletteKey(a)===paletteKey(b);
const cleanFontName=raw=>raw.replace(/[^\p{L}\p{N} ._-]/gu,'').replace(/^[^\p{L}\p{N}]+/u,'').replace(/\s+/g,' ').slice(0,40);
let fontCanvas;
// A family exists when text measures differently from at least one generic fallback.
function fontExists(name){
  fontCanvas??=globalThis.document?.createElement?.('canvas');const ctx=fontCanvas?.getContext?.('2d');if(!ctx)return false;
  return ['monospace','serif','sans-serif'].some(base=>{ctx.font=`72px ${base}`;const plain=ctx.measureText('mmmmmmmmlliWQ0123').width;ctx.font=`72px "${name}", ${base}`;return ctx.measureText('mmmmmmmmlliWQ0123').width!==plain;});
}
const lookState=d=>stableJSON([d.family,d.light,d.dark,d.readingLayout,d.codexStyle,d.codeColors,d.typeLayout,d.mode,d.scale,d.unified]);
const cssHex=v=>{const c=v?.match(/^rgb\((\d+), (\d+), (\d+)\)$/)?.slice(1).map(Number)??v?.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)\)$/)?.slice(1).map(x=>Math.round(x*255));return c?'#'+c.map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase():null;};
const afterPaint=fn=>globalThis.setTimeout?.(fn,0);
const panelBody=()=>globalThis.document?.querySelector?.('.rt-panel .rt-body');
const focusIn=selector=>globalThis.document?.querySelector?.('.rt-panel '+selector)?.focus({preventScroll:true});
// A control that leaves the page hands focus on, but only while focus is nowhere (same rule as closeColor).
const refocus=selector=>afterPaint(()=>{const doc=globalThis.document,a=doc?.activeElement;if(!a||a===doc.body||!a.isConnected)doc?.querySelector?.('.rt-panel '+selector)?.focus({preventScroll:true});});
// A click with detail 0 came from Enter, Space or assistive technology rather than a pointer.
const byKeys=e=>e?.detail===0;
// The armed key of Remove; no saved name can hold a control character (cleanName), so it never meets a theme's delete.
const DAMAGED='\u0000damaged';
// Module scope, after controls.js. No host state lives in the shell.
function nativeTabs(tab,pick,iconOnly=false){
  const count=tabNames.length,i=tabNames.indexOf(tab);
  // A lone modifier key after a click makes Chromium match :focus-visible; keep the ring for real keyboard use only.
  const pointer=(e,on)=>{if(on)e.currentTarget.dataset.pointer='';else delete e.currentTarget.dataset.pointer;};
  return h('div',{className:'tabs rt-tabs',role:'tablist','aria-label':uiText('Settings'),onPointerDown:e=>pointer(e,true),
    onBlur:e=>{if(!e.currentTarget.contains(e.relatedTarget))pointer(e,false);},onKeyDown:e=>{
    if(!['Shift','Control','Alt','Meta','CapsLock'].includes(e.key))pointer(e,false);
    const to={ArrowRight:(i+1)%count,ArrowLeft:(i+count-1)%count,Home:0,End:count-1}[e.key];
    if(to!=null){e.preventDefault();pick(tabNames[to]);const next=e.currentTarget.children[to];next.focus();next.scrollIntoView?.({block:'nearest',inline:'nearest'});}
  }},tabNames.map(n=>withTip(iconOnly&&uiText(n),h('button',{key:n,type:'button',role:'tab',id:'rt-tab-'+n,className:tab===n?'active':'','aria-label':uiText(n),...tipProps(iconOnly&&uiText(n)),'aria-selected':tab===n,'aria-controls':'rt-pane-'+n,tabIndex:tab===n?0:-1,onClick:()=>pick(n)},icon(tabIcons[n],{size:16}),h('span',{className:'rt-tab-label','aria-hidden':true},uiText(n))),n)));
}
const tabIcons={Themes:'palette',Typography:'type',Colors:'pipette',Layout:'layout',Sidebar:'sidebar'};
// The chosen tab is the visible title; the category's heading is kept for assistive technology only. A category that has its own reset ({label, disabled, run}) shows it as a small "Reset" text button (its full name is the accessible name and tooltip); Themes has none, and the open color editor keeps only its role reset.
const categoryReset=(api,tab)=>tab==='Layout'?layoutCategoryReset(api):tab==='Typography'?api.typographyReset?.()??null:tab==='Colors'&&!api.colorKey?api.colorsReset?.()??null:null;
// data-rt-category lets Search index the reset icon with its category. tools: controls that belong to the whole category (Themes' appearance mode), laid out where a reset would sit.
// V6.4: the reset says what it resets ("Reset typography"); Typography and Sidebar name their first group in this row (Reading, Style).
const categoryTitles={Typography:'Reading'};
function CategoryHead({tab,reset,tools,folded}){
  const title=!tools&&categoryTitles[tab];
  return h('div',{className:folded?'rt-category-head rt-head-folded':'rt-category-head','data-rt-category':tab},h('h2',{className:'rt-visually-hidden'},uiText(tab)),title&&h('h3',{className:'rt-category-title'},uiText(title)),tools,reset&&iconButton({icon:'reset',size:'xs',label:reset.label,className:'rt-reset',disabled:reset.disabled,onClick:reset.run}));
}
const previewFont=(v,mono)=>({arial:'Arial',georgia:'Georgia',serif:'serif','menlo-system':'Menlo',courier:'Courier New',system:mono?'monospace':'system-ui'})[v]??(okumaDuzeni.customFontName(v)?JSON.stringify(okumaDuzeni.customFontName(v))+','+(mono?'monospace':'sans-serif'):mono?'var(--dt-font-mono,monospace)':'var(--dt-font-sans,system-ui)');
function nativePreviewModel(d,mode,scale,{nativeMode,resolvedMode,tokensFor,inheritedLine}){
  const native=d.family==='Current',side=native?nativeMode:mode==='system'?resolvedMode:mode,p=d[side],tokens=native&&tokensFor(side),type=d.readingLayout;
  const color=k=>{
    if(native){const token=liveToken[k],value=tokens?.[token];
      if(k==='label'&&p?.textRoles?.label)return p.textRoles.label;
      if(k==='bg'&&!value)return 'var(--theme-background-seed,Canvas)';
      return value||(tokens?(k==='sidebar'?tokens.background:k==='highlight'||k==='selection'?tokens.ring:tokens.foreground):`var(--dt-${token.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())},CanvasText)`);
    }
    if(isTextRole(k))return p.textRoles[k];
    return p[k]??{sidebar:sidebarTone(p),tableLine:tableLineColor(p,side==='dark'&&fixedGraphite(d,side)),tableStripe:stripeColor(p),highlight:highlightColor(p),selection:p.accent,error:colors(p).destructive}[k];
  };
  const names=['bg','card','sidebar','tablelines','tablerows','text','secondary','headings','bold','links','code','accent','highlight','selection','errors'];
  const style=Object.fromEntries(allRoles.map(([k],i)=>['--'+names[i],color(k)]));
  const fixed=!native&&fixedGraphite(d,side),fixedDark=fixed&&side==='dark',calm=d.family==='Calm';
  const paint=native?null:palettePaint(p,d.family,side),ground=paint?.ground??(hex(tokens?.background)?chatGround({bg:tokens.background}):style['--bg']);
  const band=side==='dark'?'#2B2E30':'#ECEEEF',card=fixedDark?graphiteRenkleri.codeCard:!native?codeCardBg(p):hex(tokens?.background)&&hex(tokens?.card)?codeCardBg({bg:tokens.background,surface:tokens.card}):style['--card'];
  if(native)style['--rt-body-fill']='color-mix(in srgb,currentColor 94%,transparent)';
  else {
    if(calm&&p.text===themePart('Calm',side).text)style['--text']=paint.rowInk;
    style['--tablerows']=p.tableStripe??(calm?band:mixHex(ground,fixedDark?'#FFFFFF':p.text,.05));
    if(fixedDark)style['--sidebar']=p.sidebar??ground;
    if(fixed)style['--selection']=side==='dark'?'#339CFF38':'#0285FF38';
  }
  Object.assign(style,{colorScheme:side,'--rt-painted-bg':ground,'--rt-row-ink':paint?.rowInk??style['--text'],
    '--rt-code-card':card,'--rt-inline-bg':native?'var(--ui-inline-code-background,var(--card))':fixedDark?card:isDark(p.bg)?mixHex(ground,'#FFFFFF',.07):mixHex(ground,'#141414',.05),
    '--rt-header':calm?band:style['--card'],'--rt-header-ink':calm?paint.rowInk:style['--headings'],
    '--rt-selection-ink':native?(tokens?.midgroundForeground??'var(--dt-midground-foreground,HighlightText)'):fixed?p.text:legibleInk(style['--selection']),
    // Hermes' code card text is 0.7rem × the chat text scale in either shell, then the Code size share (reading-layout.js).
    '--rt-mono':previewFont(type.codeFont,true),'--rt-code-size':`calc(${0.7*16*scale/100}px * ${type.codeSize/100})`,'--rt-inline-size':'.9em','--rt-lig':type.ligatures==='off'?'none':'normal',
    '--rt-syntax':style['--code'],'--rt-keyword':style['--bold']});
  if(native||d.codeColors===false)Object.assign(style,{
    '--rt-syntax':'light-dark(#0a3069,#96d0ff)','--rt-keyword':'light-dark(#cf222e,#f47067)',
    '--rt-binding':'light-dark(#0550ae,#6cb6ff)','--rt-param':'light-dark(#953800,#f69d50)',
    '--rt-fn':'light-dark(#8250df,#dcbdfb)','--rt-plain':usePierreSample()?'light-dark(#1f2328,#d1d7e0)':'light-dark(#1f2328,#adbac7)',
    '--rt-comment':usePierreSample()?'light-dark(#59636e,#9198a1)':'light-dark(#57606a,#768390)','--rt-comment-style':'normal'});
  if(previewSystemColors(d))Object.assign(style,{'--bg':'Canvas','--rt-painted-bg':'Canvas','--card':'Canvas','--rt-code-card':'Canvas','--rt-inline-bg':'Canvas','--rt-header':'Canvas','--tablerows':'Canvas','--sidebar':'Canvas',
    '--text':'CanvasText','--secondary':'CanvasText','--headings':'CanvasText','--bold':'CanvasText','--code':'CanvasText','--rt-row-ink':'CanvasText','--rt-header-ink':'CanvasText','--rt-syntax':'CanvasText','--rt-keyword':'CanvasText','--rt-body-fill':'currentColor','--links':'LinkText','--accent':'Highlight','--selection':'Highlight','--rt-selection-ink':'HighlightText','--highlight':'Mark','--errors':'CanvasText','--tablelines':'CanvasText'});
  // Table cells under Rounded and roomy: the saved body size or Hermes' 13px, times the chat text scale (layout.js roundedRoomy).
  style['--rt-cell-size']=`calc(${type.bodyPx||13}px * ${scale/100})`;
  style['--rt-caption-size']=`calc(.75rem * ${scale/100})`;
  const chatStyle={fontSize:`calc(${(type.bodyPx||textBasePx())+'px'} * ${scale/100})`,lineHeight:type.lineHeight||inheritedLine,'--rt-preview-measure':type.lineWidthCh==='max'?'none':type.lineWidthCh+'ch',fontFamily:previewFont(type.bodyFont,false),'--pg':type.paragraphEm+'em',
    // The transcript uses the shared heading scale except for Kamikodo. Leave host themes alone.
    ...(!native&&d.family!=='Clarity'?{'--rt-h2-size':okumaDuzeni.headingScale[1]+'em','--rt-h3-size':okumaDuzeni.headingScale[2]+'em',
      '--rt-h2-line':4/3,'--rt-h3-line':1.6,'--rt-heading-weight':600}:{}),
    ...(calm?{'--rt-li-gap':'.25em','--rt-cell-padding':'.35em .5em',
      ...(type.paragraphEm===okumaDuzeni.defaults.paragraphEm?{'--rt-paragraph-margin':'.25em 0'}:{})}:{}),
    ...(d.family==='Clarity'?{fontWeight:kamikodoType.weight,'--rt-h2-size':kamikodoType.headingScale[1]+'em','--rt-h3-size':kamikodoType.headingScale[2]+'em','--rt-table-frame':p.tableLine??'color-mix(in srgb,var(--text) 30%,transparent)','--rt-li-gap':'.25em','--rt-strong-weight':kamikodoType.strong}:{'--rt-strong-weight':'initial'})};
  return {style,chatStyle,native,tokens};
}
// The system's forced colors (Windows High Contrast): the sample shows system inks, and the contrast checker gives no ratio.
function previewSystemColors(){return !!globalThis.matchMedia?.('(forced-colors: active)').matches;}
function validPreviewPalette(p){return !!p&&yaziRenkleri.validate(p).canSave&&['highlight','selection','sidebar','tableStripe','tableLine'].every(k=>!(k in p)||roleHex(k,p[k]));}
// Compare and the editor inspect the same paint tokens as the sample, not the palette seeds.
function previewWorstPair(d,side,layout,role,visit){
  if(d.family==='Current'||previewSystemColors(d)||!validPreviewPalette(d[side]))return null;
  const {style:s}=nativePreviewModel(d,side,d.scale,{}),ground=s['--rt-painted-bg'],card=s['--rt-code-card'],text=s['--text'];
  let worst=null;
  const add=(ink,bg,fg,fill,edit=ink)=>{
    if(role&&role!==ink&&role!==bg&&role!==edit)return;
    const ratio=overlayRatio(fg,fill,ground);
    if(!Number.isFinite(ratio))return;
    const pair={ink,bg,ratio,edit};visit?.(pair);if(!worst||ratio<worst.ratio)worst=pair;
  };
  add('text','bg',text,ground);
  add('text','bg',blend(d[side].text,ground,.94),ground);
  add('text','surface',blend(d[side].text,card,.94),card);
  for(const [k,v] of [['muted','--secondary'],['heading','--headings'],['label','--bold'],['link','--links'],['error','--errors']])add(k,'bg',s[v],ground);
  add('heading','surface',s['--rt-header-ink'],s['--rt-header']);
  add('inlineCode','Inline code background',s['--code'],s['--rt-inline-bg']);
  if(d.codeColors!==false){for(const [k,v] of [['heading','--headings'],['label','--bold'],['link','--links'],['inlineCode','--code'],['muted','--secondary']])add(k,'surface',s[v],card);}
  else for(const v of ['--rt-syntax','--rt-keyword'])add('Hermes syntax','surface',s[v],card,'surface');
  add('text','sidebar',text,s['--sidebar'],'sidebar');
  add('text','highlight',text,s['--highlight'],'highlight');
  if(layout?.stripedRows!==false)add('text','tableStripe',s['--rt-row-ink'],s['--tablerows'],'tableStripe');
  add('Selection text','selection',s['--rt-selection-ink'],s['--selection'],'selection');
  add('Button text','accent',legibleInk(s['--accent']),s['--accent'],'accent');
  // Decorative lines have a ratio in their own editor, never a text minimum.
  if(role==='tableLine')add(role,'bg',s['--tablelines'],ground);
  return worst;
}
function nativePane(api,tab){
  switch(tab){
    case 'Themes': return [api.themes(parts=>h(unifiedTransferControls,{...api,key:'transfer',...parts}))];
    case 'Typography': return api.typography();
    case 'Colors': return api.colorKey?api.pickerView():[api.colorsView(),h(unifiedContrastView,{...api,key:'contrast'})];
    case 'Layout': return api.layoutView(api.ui);
    case 'Sidebar': return sidebarControls(api);
    default: return null;
  }
}
function revealSetting(target){
  const closed=[];
  for(let d=target.closest('details');d;d=d.parentElement.closest('details'))if(!d.open)closed.unshift(d);
  for(const d of closed){d.querySelector(':scope > summary').click();d.open=true;}
  target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});
}
// Index only settings controls (never preview text). Re-resolve after the selected pane commits.
function searchableSettings(root){
  const rows=[];
  for(const pane of root.querySelectorAll('[data-rt-category]')){
    const tab=pane.dataset.rtCategory;
    const controls='summary,button:not(:disabled),input:not(:disabled),select:not(:disabled),a[download]';
    for(const node of pane.querySelectorAll(controls+',section[aria-label],[role="group"][aria-label]')){
      const hidden=node.closest('[hidden]');if(hidden&&hidden!==pane)continue;
      if(node.closest('[data-rt-category]')!==pane)continue; // a nested category (the head) indexes its own controls
      // The numeric editor and slider in a range change the same setting.
      if(node.type==='number'&&node.matches('.range .numeric input')&&node.closest('.range').querySelector(':scope > input[type=range]:enabled'))continue;
      const target=node.matches(controls)?node:node.querySelector(controls);
      if(!target)continue;
      const label=(node.getAttribute('aria-label')||node.labels?.[0]?.textContent||node.title||node.textContent||'').trim();
      if(label)rows.push({tab,label,node:target});
    }
  }
  return rows;
}
// V6.12: the top row's More (…) menu. Its one written item, Restore defaults…, asks first in a dialog (Cancel has the focus); nothing is
// restored by a single press. Escape, a press outside or Tab away close the menu and give the focus back to More.
// V6.12.1: while Short answers are on (their own stored setting), the menu also offers to turn them off; nothing changes until chosen.
// If the change cannot be confirmed, the item offers to read the setting again. Either way the focus goes back to More.
function RestoreMenu({layoutReset,sidebarReset,canRestore,onConfirm,short,onShortOff,onShortRead}){
  const [open,setOpen]=useState(false),[asking,setAsking]=useState(false),[trigger,setTrigger]=useState(null),[menu,setMenu]=useState(null);
  const close=(back=true)=>{setOpen(false);if(back)trigger?.focus?.({preventScroll:true});};
  useEffect(()=>{if(!open||!menu)return;menu.querySelector('[role=menuitem]')?.focus();const doc=menu.ownerDocument,away=e=>{if(!menu.contains(e.target)&&!trigger?.contains?.(e.target))setOpen(false);};
    doc.addEventListener('pointerdown',away,true);return ()=>doc.removeEventListener('pointerdown',away,true);},[open,menu,trigger]);
  const keys=e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return;}
    if(e.key==='Tab'){setOpen(false);return;}
    if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key)||e.altKey||e.metaKey||e.ctrlKey)return;
    e.preventDefault();e.stopPropagation();
    const items=Array.from(e.currentTarget.querySelectorAll('[role=menuitem]')),n=items.length;
    const i=items.indexOf(e.currentTarget.ownerDocument.activeElement);
    const next=e.key==='Home'?0:e.key==='End'?n-1:(i+n+(e.key==='ArrowDown'?1:-1))%n;
    items[next]?.focus();
  };
  return h('span',{className:'rt-more-wrap'},
    iconButton({icon:'more',label:'More actions',iconSize:16,className:'quiet rt-restore rt-more','aria-haspopup':'menu','aria-expanded':open,onClick:e=>{setTrigger(e.currentTarget);setOpen(!open);}}),
    open&&h('div',{ref:setMenu,role:'menu',className:'rt-menu','aria-label':uiText('More actions'),onKeyDown:keys},
      layoutReset&&h('button',{type:'button',role:'menuitem',className:'rt-menu-item rt-layout-reset','aria-disabled':layoutReset.disabled||undefined,onClick:()=>{if(layoutReset.disabled)return;close();layoutReset.run();}},uiText(layoutReset.label)),
      sidebarReset&&h('button',{type:'button',role:'menuitem',className:'rt-menu-item rt-sidebar-reset','aria-disabled':sidebarReset.disabled||undefined,onClick:()=>{if(sidebarReset.disabled)return;close();sidebarReset.run();}},sidebarReset.label),
      h('button',{type:'button',role:'menuitem',className:'rt-menu-item rt-restore-item','aria-disabled':!canRestore||undefined,onClick:()=>{if(!canRestore)return;setOpen(false);setAsking(true);}},uiText('Restore defaults…')),
      short?.enabled===true&&h('button',{type:'button',role:'menuitem',className:'rt-menu-item rt-short-off','aria-disabled':short.busy||undefined,onClick:()=>{if(short.busy)return;close();onShortOff?.();}},uiText('Turn off Short answers')),
      short?.error==='saveError'&&h('button',{type:'button',role:'menuitem',className:'rt-menu-item rt-short-read',onClick:()=>{close();onShortRead?.();}},uiText('Check Short answers again'))),
    asking&&h(NativeDialog,{title:'Restore defaults?',trigger,initialFocus:'.rt-cancel',onDismiss:()=>setAsking(false)},
      h('p',{className:'rt-dialog-text'},uiText('Theme, mode, text size and type edits go back to how they were before Readmorph. Saved themes are kept. Undo stays available for a few seconds.')),
      h('div',{className:'rt-dialog-actions'},sdkButton({label:'Cancel',className:'rt-cancel',variant:'ghost',onClick:()=>setAsking(false)}),
        sdkButton({label:'Restore defaults',className:'rt-confirm-restore',variant:'default',onClick:()=>{setAsking(false);onConfirm();}}))));
}
function NativeDialog({title,onDismiss,trigger,children,initialFocus}){
  const [node,setNode]=useState(null);
  useEffect(()=>{if(!node)return;node.showModal();if(initialFocus)node.querySelector(initialFocus)?.focus();return ()=>{node.close();if(trigger?.isConnected)trigger.focus({preventScroll:true});};},[node,trigger,initialFocus]);
  function wrapTab(e){
    // Redesigned handles Escape on window and prevents the browser's native dialog cancel.
    if(e.key==='Escape'){e.stopPropagation();return;}
    if(e.key!=='Tab'||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return;
    const stops=Array.from(node.querySelectorAll('button,input,select,textarea,a[href],[tabindex]')).filter(el=>el.tabIndex>=0&&!el.matches(':disabled')&&!el.closest('[hidden],[inert],[aria-hidden="true"]')&&el.getClientRects().length&&getComputedStyle(el).visibility==='visible');
    const first=stops[0],last=stops.at(-1),edge=e.shiftKey?first:last;
    if(edge&&node.ownerDocument.activeElement===edge){e.preventDefault();(e.shiftKey?last:first).focus();}
  }
  return h('dialog',{className:'rt-dialog',ref:setNode,'aria-modal':true,'aria-label':uiText(title),onKeyDown:wrapTab,onCancel:e=>{e.preventDefault();onDismiss();}},
    h(typeof sdk!=='undefined'&&sdk.DialogHeader||'div',{className:'rt-dialog-head flex-row'},h('h2',{},uiText(title)),sdkButton({size:'icon-xs','aria-label':uiText('Close'),onClick:onDismiss,children:icon(16,'M18 6 6 18','m6 6 12 12')})),children);
}
// extra: settings that only the active category draws (its reset icon, Themes' mode), listed for every category; picking one opens it there.
function NativeSettingsSearch({root,pick,extra=[]}){
  const [query,setQuery]=useState(''),[rows,setRows]=useState([]),[at,setAt]=useState(0),[list,setList]=useState(null);
  useEffect(()=>{const found=searchableSettings(root);setRows([...found,...extra.filter(e=>!found.some(r=>r.tab===e.tab&&r.label===e.label))]);},[root]);
  useEffect(()=>{list?.querySelector?.('[data-active]')?.scrollIntoView?.({block:'nearest'});},[list,at,query]);
  const locale=panelLocale(),normalize=value=>value.normalize('NFC').toLocaleLowerCase(locale);
  const text=normalize(query.trim()), matches=rows.filter(r=>!text||normalize(r.label).includes(text)||normalize(uiText(r.tab)).includes(text));
  const Field=sdkKit().SearchField,cur=Math.min(at,matches.length-1),type=v=>{setQuery(v);setAt(0);};
  // Like Hermes' command palette: Up and Down move the chosen row (it wraps), Enter in the field opens it. The rows stay buttons, so Tab and a click work as before.
  const [moved,setMoved]=useState(false);
  const keys=e=>{
    if(e.nativeEvent?.isComposing||e.keyCode===229)return;
    if((e.key==='ArrowDown'||e.key==='ArrowUp')&&matches.length){e.preventDefault();setMoved(true);setAt((cur+(e.key==='ArrowDown'?1:matches.length-1))%matches.length);}
    else if(e.key==='Enter'&&e.target.tagName==='INPUT'&&matches.length){e.preventDefault();const m=matches[cur];pick(m.tab,m.label,m.node);}
  };
  return h('div',{onKeyDown:keys},Field?h(Field,{variant:'box',containerClassName:'rt-sdk-search','aria-label':uiText('Search settings'),placeholder:uiText('Search settings'),value:query,onChange:type}):h('input',{type:'search','aria-label':uiText('Search settings'),placeholder:uiText('Search settings'),value:query,onChange:e=>type(e.target.value)}),
    moved&&matches.length>0&&h('p',{role:'status',className:'rt-sr'},matches[cur].label+', '+uiText(matches[cur].tab)+' · '+(cur+1)+'/'+matches.length),
    matches.length?h('ul',{className:'rt-results',ref:setList},matches.map(({tab,label,node},i)=>h('li',{key:i},h('button',{type:'button','data-active':i===cur||undefined,'aria-current':i===cur?'true':undefined,onPointerMove:()=>{if(i!==cur)setAt(i);},onClick:()=>pick(tab,label,node)},label,h('small',{},uiText(tab)))))):h('p',{role:'status'},uiText('No matching settings')));
}
// Module-scope @part after panel/controls.js. Both views are read-only projections.
const unifiedCopy=(api,en,tr)=>api.t?.('sampleLocale')==='tr'?tr:en;

// Only shipped fixture variants are cached. Stable __html props keep the DOM
// (including reading targets and selections) intact while the inspector edits a draft.
const previewFixtures=new Map();
// V6.13 earlier: while a Scrollbar setting is in use, the conversation's earlier turn comes first, so the paper scrolls in a tall window too.
function previewFixture(tr,short,compact,earlier=false,showWrap=false){
  const key=[tr,short,compact,earlier,showWrap].join(':');
  if(!previewFixtures.has(key))previewFixtures.set(key,{__html:compact&&short!==null&&!short?v9Compact(tr,compact):(earlier?v9Compact(tr,'type')+v9Compact(tr,'layout'):'')+v9Sample(tr,short,showWrap)});
  return previewFixtures.get(key);
}
// V6.4: the compact sample a category shows (V6.11: unused by the panel, which always shows the full example; kept for its callers). ctx: the setting in use (code, chat) or, in Colors, the open role.
const compactKind=(tab,ctx)=>tab==='Typography'?(ctx==='code'?'type-code':'type'):tab==='Layout'?(ctx==='code'?'layout-code':'layout'):tab==='Colors'?
  ({tableLine:'colors-table',tableStripe:'colors-table',selection:'colors-selection',error:'colors-error',highlight:'colors-highlight',surface:'colors-code',inlineCode:'colors-code'})[ctx]||'colors':'themes';
// One paper: the Draft, or the Saved look while Compare is held. Same element either way, so the scroll position stays.
function UnifiedPaper({api,saved,children}){
  const {h}=api,d=saved?api.saved:api.displayed;
  const layout=saved?normalizeLayout(api.appliedLayout):api.previewLayout;
  const mode=saved?d.mode:api.previewMode,scale=saved?api.scale:api.previewScale,side=mode==='system'?api.appearance.resolvedMode:mode;
  const env={nativeMode:saved?side:api.nativeMode,resolvedMode:api.appearance.resolvedMode,tokensFor:saved?api.savedTokensFor:api.tokensFor,inheritedLine:api.inheritedLine};
  const valid=d.family==='Current'||validPreviewPalette(d[side]),pv=valid?nativePreviewModel(d,mode,scale,env):{},prefs=d.unified,prefsKey=JSON.stringify(prefs),spacing=d.readingLayout.spacing;
  const compact=!api.full&&api.tab!=='Sidebar'&&compactKind(api.tab,api.previewContext);
  const missing=!valid||(pv.native&&!pv.tokens&&(saved||api.nativeMissing)),html=missing?null:previewFixture(api.t('sampleLocale')==='tr',api.short?.enabled,compact,api.tab==='Layout'&&api.previewContext==='scrollbar',api.tab==='Layout');
  const [node,setNode]=useState(null),[clip,setClip]=useState(null);
  useEffect(()=>{if(node&&!api.busy)return unifiedGeometry.apply(node,prefs,spacing);},[node,prefsKey,spacing,api.busy]);
  useEffect(()=>{if(!clip)return;let frame=0,last='';const now=()=>{frame=0;const {x,y}=clip.getBoundingClientRect(),key=x+','+y;if(key===last)return;last=key;clip.style.setProperty('--rt-origin-x',-x+'px');clip.style.setProperty('--rt-origin-y',-y+'px');};
    const align=()=>{if(!frame)frame=requestAnimationFrame(now);};
    now();const observer=new ResizeObserver(align);observer.observe(clip);window.addEventListener('resize',align);document.addEventListener('scroll',align,{capture:true,passive:true});
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('resize',align);document.removeEventListener('scroll',align,{capture:true});};},[clip]);
  const glass=pv.tokens&&!previewSystemColors(d)&&globalThis.document?.documentElement?.dataset.hermesGlassScope==='sidebar'&&document.documentElement.hasAttribute('data-hermes-glass');
  const chat={'data-typography':api.tab==='Typography'?'':undefined,className:'chat rt-chat'+(spacing==='wide'?' wide-spacing':'')+(layout.messageBubble?' round-bubbles':'')+(!layout.sidebarEdges||layout.chatScrollbar?' show-scrollbar':''),style:pv.chatStyle};
  return h('section',{id:'rt-preview',ref:setNode,className:'preview'+(layout.sidebarEdges?' sidebar-styled':'')+(layout.menusDialogs?' menus-styled':''),'data-okuma-preview':'','data-rt-saved':saved||undefined,'data-rt-compact':compact||(api.tab==='Sidebar'?'sidebar':undefined),'data-layout-flags':Object.keys(layout).filter(k=>layout[k]).join(' '),'data-rt-codex':d.codexStyle?'true':undefined,'data-rt-family':d.family==='Clarity'?'Clarity':undefined,
    style:pv.style},
    glass&&h('div',{className:'rt-surface-clip','aria-hidden':true,ref:setClip}),
    // The Sidebar category previews a sidebar sample instead of the reply; Compare still swaps Draft and Saved.
    api.tab==='Sidebar'?h(SidebarSample,{api,d,side}):html?h('div',{...chat,'data-message-id':'readmorph-sample',onClick:api.sampleClick,dangerouslySetInnerHTML:html}):h('div',chat,uiText('Original palette unavailable for this mode.')),
    // V6.13: Round menus and dialogs has nothing to show in a reply: while a Chat setting in Layout is in use, a small message menu
    // (decorative, aria-hidden) floats above the composer, as Hermes' menus do.
    api.readingEnabled&&api.tab==='Layout'&&api.previewContext==='chat'&&h('div',{className:'rt-menu-sample','aria-hidden':true},[unifiedCopy(api,'Copy','Kopyala'),unifiedCopy(api,'Retry','Yeniden dene'),unifiedCopy(api,'Branch from here','Buradan dallandır')].map((n,i)=>h('span',{key:i},n))),
    // The composer shows with the full example and in Layout (where its corners are a setting).
    api.tab==='Sidebar'||compact&&!compact.startsWith('layout')?null:children);
}

// Must equal the single-column breakpoint in host-panel.css: @container rt-panel (max-width:760px).
const narrowPanel=760;
const holdKey=e=>e.key===' '||e.key==='Enter';
function unifiedCompareView(api) {
  const {h,root,dirty}=api,[mobile,setMobile]=useState(false),[expanded,setExpanded]=useState(true),[held,setHeld]=useState(false),full=true;
  useEffect(()=>{if(!root||typeof ResizeObserver==='undefined')return;const observer=new ResizeObserver(([entry])=>setMobile(entry.contentRect.width<=narrowPanel));observer.observe(root);return ()=>observer.disconnect();},[root]);
  // The shell uses the viewport, independent of the panel's own column breakpoint.
  const [wide,setWide]=useState(()=>globalThis.matchMedia?.('(min-width: 64rem)')?.matches!==false);
  useEffect(()=>{
    if(api.tab!=='Sidebar')return;
    const media=(root?.ownerDocument?.defaultView??globalThis).matchMedia?.('(min-width: 64rem)');
    if(!media)return;
    const sync=()=>setWide(media.matches);
    sync();media.addEventListener?.('change',sync);
    return ()=>media.removeEventListener?.('change',sync);
  },[root,api.tab]);
  // A short click pins the saved paper. Holding the pointer or Space is temporary.
  const [pinned,setPinned]=useState(false),[gesture]=useState(()=>({start:null,skip:false}));
  const visible=!mobile||expanded,saved=(held||pinned)&&!!dirty;
  // Keep the compare target under the pointer until release. A pinned comparison follows the saved layout.
  const single=d=>wide&&d?.unified?.uiUnified===true;
  const sidebarSingle=single(saved?api.saved:api.displayed);
  const press=()=>{setExpanded(true);setHeld(true);},release=()=>setHeld(false);
  const cancel=()=>{gesture.skip=true;gesture.start=null;release();setPinned(false);};
  const toggle=()=>{setExpanded(true);setPinned(v=>!v);};
  useEffect(()=>{
    if(!held&&!pinned)return;
    const win=root?.ownerDocument?.defaultView,escape=e=>{if(e.key==='Escape')cancel();};
    win?.addEventListener('blur',cancel);win?.addEventListener('keydown',escape);
    return ()=>{win?.removeEventListener('blur',cancel);win?.removeEventListener('keydown',escape);};
  },[held,pinned,root]);
  useEffect(()=>{if(!dirty)cancel();},[dirty]);
  const hint=unifiedCopy(api,'Click to toggle the saved view, or hold to peek. Escape returns to the draft.','Kayıtlı görünüm için tıkla veya basılı tut. Esc ile taslağa dön.');
  const label=unifiedCopy(api,'Saved','Kayıtlı'),idle=!dirty&&unifiedCopy(api,'No unsaved changes to compare','Karşılaştıracak kaydedilmemiş değişiklik yok');
  return h('section',{className:'rt-preview-workspace','aria-label':uiText('Live preview'),'data-expanded':visible},
    h('div',{className:'rt-preview-bar','data-sidebar':api.tab==='Sidebar'?(single(pinned&&dirty?api.saved:api.displayed)?'single':'double'):undefined,role:'group','aria-label':uiText('Live preview')},
      h('h2',{className:'rt-preview-title'},uiText('Preview')),
      !api.readingEnabled&&!saved&&h('span',{className:'modebadge'},uiText('Readmorph off: Hermes appearance')),
      mobile&&iconButton({icon:expanded?'eyeOff':'eye',className:'rt-preview-collapse','aria-expanded':expanded,onClick:()=>setExpanded(!expanded),label:expanded?unifiedCopy(api,'Hide preview','Önizlemeyi gizle'):unifiedCopy(api,'Show preview','Önizlemeyi göster')}),
      // The wrapper carries the disabled reason (a disabled button gets no hover). The tag keeps its width while empty, so nothing moves.
      h('span',{className:'rt-compare-hold',title:idle||undefined},
        h('span',{className:'rt-saved-tag','data-label':label},h('span',{role:'status'},saved?label:'')),
        h('button',{type:'button',id:'compare',className:'rt-compare-toggle','aria-pressed':saved,'aria-description':idle||undefined,disabled:!dirty,
          title:dirty?hint:undefined,
          onPointerDown:e=>{if(e.button||e.isPrimary===false)return;gesture.start=e.timeStamp;gesture.skip=false;e.currentTarget.setPointerCapture?.(e.pointerId);press();},
          onPointerUp:e=>{if(e.button||e.isPrimary===false)return;
            const r=e.currentTarget.getBoundingClientRect?.();
            gesture.skip=gesture.start==null||e.timeStamp-gesture.start>=300||!!r&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);
            gesture.start=null;release();},
          onClick:e=>{if(!e.detail||!gesture.skip)toggle();},
          onPointerCancel:cancel,onLostPointerCapture:()=>{if(gesture.start!=null)cancel();},onBlur:cancel,onContextMenu:e=>e.preventDefault(),
          onKeyDown:e=>{if(holdKey(e)){e.preventDefault();if(!e.repeat){if(e.key==='Enter')toggle();else press();}}},
          onKeyUp:e=>{if(holdKey(e)){e.preventDefault();release();}}},icon('compare',{size:16}),unifiedCopy(api,'Compare','Karşılaştır')))),
    visible&&h(UnifiedPaper,{api:{...api,full,sidebarSingle},saved},api.composer));
}
// Module-scope @part after panel/unified-compare.js. Read-only projection; unifiedCopy comes from unified-compare.js.
const unifiedWorstPair=previewWorstPair;
const contrastRole=k=>uiText(allRoles.find(([key])=>key===k)?.[1]??k);
const contrastPairLabel=pair=>contrastRole(pair.ink)+' / '+contrastRole(pair.bg);
// WCAG level for normal text: 7:1 AAA, 4.5:1 AA.
const contrastLevel=ratio=>ratio>=7?'AAA':ratio>=4.5?'AA':uiText('Below AA');
// CO-04/CO-07: one contrast row for the Colors tab and the color editor. A setting row: the pair at the start with "ratio · note" under it
// (a status, so a change is announced), one action at the end. The ratio takes the error ink only when it fails (below AA).
// note: the level, or the editor's own minimum / decorative text; noteId names that note (the editor's #contrastHint).
function contrastRow(h,{pair,ratio,fail,note,noteId,ratioId,action,className=''}){
  return h('div',{className:'setting rt-contrast-row'+(className?' '+className:'')},
    h('div',{className:'rt-setting-label',role:'status','aria-atomic':true},h('span',{className:'rt-contrast-name'},contrastPairLabel(pair)),' ',
      h('small',{className:'rt-setting-hint'},h('span',{id:ratioId,className:'rt-ratio','data-pass':String(!fail)},ratio.toFixed(2)+':1'),' · ',h('span',{id:noteId},note))),
    action);
}
// The plugin's secondary button (neutral fill, 28px, 13/500) for the row's action.
const contrastAction=(label,onClick,props={})=>sdkButton({label,variant:'outline',...props,className:'rt-secondary'+(props.className?' '+props.className:''),onClick});
// Append beside colorsView(): the section label, the warning with Fix all when checks fail, then the lowest pair with Edit color.
// hardToRead and fixAll are the Colors draft's own checks and handler; this only shows them.
function unifiedContrastView(api) {
  const {h,draft,side,openColor,refocus,hardToRead=[],fixAll}=api, pair=unifiedWorstPair(draft,side,api.layoutDraft);
  const edit=pair&&unifiedCopy(api,'Edit color','Rengi düzenle'),attention=hardToRead.length>0&&!!fixAll;
  const region=unifiedCopy(api,'Advanced contrast','Gelişmiş kontrast');
  // Nothing measured (Hermes original, an invalid color): one quiet line instead of a heading over "unavailable".
  if(!pair&&!attention)return h('section',{className:'rt-lowest rt-lowest-empty','aria-label':region},h('p',{role:'status','aria-atomic':true},uiText('Contrast unavailable')));
  const name=pair&&edit+' · '+contrastRole(pair.edit);
  // V6.4: one line, "Errors / Background · 6.36:1 · AA" and Edit color; the heading stays for Search and assistive technology.
  // V6.12: "Lowest contrast · 6.36:1 · AA" is a fold; it opens by itself when a check fails, so Fix all and Edit color are in reach.
  const failing=attention||!!pair&&pair.ratio<4.5,summary=uiText('Lowest contrast')+(pair?' · '+pair.ratio.toFixed(2)+':1 · '+contrastLevel(pair.ratio):'');
  // A host without the panel's controls (api.ui) gets the rows unfolded, as before.
  const fold=api.ui?.group??(({children})=>h('div',{className:'rt-lowest-rows'},...children));
  return h('section',{className:'rt-lowest','aria-label':region},fold({id:failing?'colors-contrast-fail':'colors-contrast',label:summary,open:failing,children:[
    attention&&h('div',{className:'setting rt-contrast-attention'},h('p',{className:'rt-contrast-warning'},uiText(hardToRead.length===1?'{0} contrast check needs attention':'{0} contrast checks need attention',hardToRead.length)),
      contrastAction('Fix all',fixAll,{className:'rt-fix-all'})),
    pair?contrastRow(h,{pair,ratio:pair.ratio,fail:pair.ratio<4.5,note:contrastLevel(pair.ratio),className:'rt-contrast-line',
      // The edited role stays in the button's name and tooltip.
      action:sdkButton({label:edit,className:'rt-contrast-edit rt-text-action','aria-label':name,tip:name,onClick:()=>{openColor(pair.edit);refocus?.('.spectrum');}})}):
      h('p',{className:'rt-contrast-pair',role:'status','aria-atomic':true},uiText('Contrast unavailable'))]}));
}
// Legacy JSON has no missing/invalid distinction. Only replace an observed array;
// the first save anywhere else publishes a new file, never a legacy set/remove.
function showLookSnapshot(s){const result=readRecords(s.raw);return {...result,damaged:result.damaged||s.legacy!==undefined,snapshot:s};}
function createLookStore(ctx,protectedAppearance=()=>false){
  const key='kayitlar',files=ctx.files;
  let prefix;
  const lock=fn=>globalThis.navigator?.locks?.request('okuma-temasi:saved-looks',fn)??Promise.reject(Error(key));
  async function filePrefix(){
    // Desktop's data folder is per userData/plugin, not per renderer origin.
    if(!prefix){const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(location.origin));
      prefix='looks-v1-'+Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');}
    return prefix+'-';
  }
  function validRows(rows){return Array.isArray(rows)&&rows.every((r,i)=>sound(r)&&typeof r.id==='string'&&r.id&&r.name===cleanName(r.name)&&!rows.slice(0,i).some(q=>q.id===r.id||sameName(q.name,r.name)));}
  async function read(){
    const slots=[];
    if(files){const start=await filePrefix(),list=await files.list(files.dataFolder);
      if(!list.ok||list.truncated!==false)throw Error(key);
      for(const {name:path,isDirectory} of list.entries){if(!path.startsWith(start))continue;
      if(isDirectory)throw Error(key);
      const data=await files.readText(files.dataFolder,path);if(!data.ok)throw Error(key);
      const payload=JSON.parse(data.text);if(!payload||Object.keys(payload).some(k=>!['revision','rows'].includes(k)))throw Error(key);
      const {revision,rows}=payload;
      if(!Number.isSafeInteger(revision)||revision<1||path!==start+revision+'.json'||!validRows(rows))throw Error(key);
      slots.push({revision,raw:rows,path});
    }}
    const missing=Symbol(),legacy=ctx.storage.get(key,missing);
    if(Array.isArray(legacy)){if(slots.length)throw Error(key);return {source:'legacy',raw:legacy};}
    if(!files)throw Error(key);
    slots.sort((a,b)=>a.revision-b.revision);
    return {source:'files',legacy:legacy===missing?undefined:stableJSON(legacy),raw:[],revision:0,...slots.at(-1),obsolete:slots.slice(0,-2)};
  }
  const matches=(a,b)=>a&&b&&a.source===b.source&&a.revision===b.revision&&a.legacy===b.legacy&&stableJSON(a.raw)===stableJSON(b.raw);
  const unconfirmed=()=>Object.assign(Error(key),{lookUnconfirmed:true});
  async function write(before,rows){
    const current=await read();if(protectedAppearance()||!matches(before,current))throw Error('stale');
    if(!Array.isArray(rows)||!rows.every(r=>sound(r)||before.raw.some(old=>stableJSON(old)===stableJSON(r))))throw Error(key);
    if(current.source==='legacy'){
      // No async gap between the final legacy check and set. A failed read-back is
      // unknown, never permission to compensate this key with set or remove.
      if(stableJSON(ctx.storage.get(key,null))!==stableJSON(before.raw))throw Error('stale');
      ctx.storage.set(key,rows);
      const actual=ctx.storage.get(key,null);if(stableJSON(actual)!==stableJSON(rows)){if(stableJSON(actual)===stableJSON(before.raw))throw Error(key);throw unconfirmed();}
      return {source:'legacy',raw:rows};
    }
    const revision=current.revision+1;if(!Number.isSafeInteger(revision)||!validRows(rows))throw Error(key);
    const path=await filePrefix()+revision+'.json';
    const text=JSON.stringify({revision,rows});
    const result=await files.writeText(files.dataFolder,path,text,{exclusive:true});
    if(!result.ok)throw unconfirmed();
    let after;try{after=await read();if(after.legacy!==current.legacy||after.revision!==revision||stableJSON(after.raw)!==stableJSON(rows))throw Error(key);}catch{throw unconfirmed();}
    // Only after the new snapshot is confirmed. A refused cleanup leaves extra
    // history, not a missing look or an obstacle to the next exclusive create.
    for(const old of after.obsolete){try{const data=await files.readText(files.dataFolder,old.path);
      if(data.ok&&stableJSON(JSON.parse(data.text))===stableJSON({revision:old.revision,rows:old.raw}))await files.trash(files.dataFolder,old.path);}catch{}}
    return after;
  }
  return {read,write,lock,matches};
}

// Wrap ctx.storage once, at register entry, before apply.js (including its transaction/Undo).
// The SDK fallback means either absent OR invalid JSON. Never initialize that legacy key.
// A single origin-local product record, not a backup, has an unambiguous null getItem result.
function createAppearanceStorage(sdk,area){
  const keys=['geri','uygulanan','current-type'],missing=Symbol(),blocked=Symbol();
  if(area===undefined)try{area=globalThis.localStorage;}catch{area=null;}
  const path=k=>'readmorph.appearance.v1.'+k;
  function inspect(k){
    try{const legacy=sdk.get(k,missing),text=area?area.getItem(path(k)):null;
      if(legacy!==missing){if(text!==null||!validAppearanceRecord(k,legacy))return blocked;return {source:'legacy',value:legacy};}
      if(text===null)return {source:'primary'};
      const record=JSON.parse(text);if(!dataKeys(record,['version','value'])||record.version!==1||!validAppearanceRecord(k,record.value))return blocked;
      return {source:'primary',value:record.value};
    }catch{return blocked;}
  }
  const signature=s=>s===blocked?blocked:stableJSON(s),seen=new Map(keys.map(k=>[k,signature(inspect(k))]));
  function write(k,value){
    if(!seen.has(k))return value===undefined?sdk.remove(k):sdk.set(k,value);
    const s=inspect(k);if(s===blocked||signature(s)!==seen.get(k)||value!==undefined&&!validAppearanceRecord(k,value))throw Error(k);
    if(s.source==='legacy'){if(value===undefined)sdk.remove(k);else sdk.set(k,value);}
    else if(!area)throw Error(k);
    else if(value===undefined)area.removeItem(path(k));else area.setItem(path(k),JSON.stringify({version:1,value}));
    const actual=inspect(k);if(actual===blocked||stableJSON(actual.value)!==stableJSON(value))throw Error(k);
    seen.set(k,signature(actual));
  }
  return {get(k,f){if(!seen.has(k))return sdk.get(k,f);const s=inspect(k);return s===blocked||s.value===undefined?f:s.value;},
    set:(k,v)=>write(k,v),remove:k=>write(k,undefined),
    // First-run auto-apply must not interpret an unreadable key as a fresh installation.
    appearanceBlocked:()=>keys.some(k=>inspect(k)===blocked),
    appearanceStale:()=>keys.some(k=>signature(inspect(k))!==seen.get(k))};
}
// @part at module scope after model, messages and look-store. Mount with h(unifiedTransferControls, api).
const lookFileLimit=131072, lookFileFormat='readmorph.saved-look';
function transferableLook(row){
  const name=cleanName(row?.name),draft=readDraft(row?.draft);
  if(!name||name.length>40||shapeProblem(draft)||!dataKeys(row.draft,draftFields)||row.layout!==undefined&&!layoutRecordOK(row.layout))throw Error('look');
  return {name,draft,...(row.layout===undefined?{}:{layout:row.layout})};
}
function exportLookJSON(row){
  // Inert, retired typography keys are not part of the portable appearance contract.
  if(!storedDraftFieldsOK(row?.draft))throw Error('look');
  const draft=Object.fromEntries(draftFields.filter(k=>Object.hasOwn(row.draft,k)).map(k=>[k,row.draft[k]]));
  const json=JSON.stringify({format:lookFileFormat,version:1,...transferableLook({...row,draft})},null,2);
  if(new TextEncoder().encode(json).length>lookFileLimit)throw Error('size');return json;
}
function parseLookJSON(text){
  if(typeof text!=='string'||text.length>lookFileLimit||new TextEncoder().encode(text).length>lookFileLimit)throw Error('size');
  const row=JSON.parse(text);
  if(!dataKeys(row,['format','version','name','draft','layout'])||row.format!==lookFileFormat||row.version!==1||!dataKeys(row.draft,draftFields)||!Object.hasOwn(row.draft,'family')||shapeProblem(row.draft))throw Error('look');
  return transferableLook(row);
}
const lookMatches=(raw,name)=>raw.filter(r=>sameName(cleanName(r?.name),name));
function previewLookImport(row,raw,current){
  const matches=lookMatches(raw,row.name),existing=matches.find(r=>sound(r));
  const before=existing?{draft:readDraft(existing.draft),layout:existing.layout}:current,diff=[];
  function compare(field,a,b){if(stableJSON(a)===stableJSON(b))return;
    if(dataObject(a)||dataObject(b)){for(const k of new Set([...Object.keys(a??{}),...Object.keys(b??{})]))compare(field+'.'+k,a?.[k],b?.[k]);}
    else diff.push({field,before:a,after:b});}
  compare('draft',before?.draft,row.draft);compare('layout',before?.layout&&normalizeLayout(before.layout),row.layout&&normalizeLayout(row.layout));
  return {diff,conflict:matches.length>0,replaceable:matches.length===1&&!!existing};
}
function importLookRows(raw,row,action){
  if(action==='cancel')return raw;
  row=transferableLook(row);const hits=lookMatches(raw,row.name);
  if(action==='replace'&&hits.length===1&&sound(hits[0]))return raw.map(r=>r===hits[0]?{...row,id:r.id??globalThis.crypto.randomUUID()}:r);
  if(action!=='copy'&&!(action==='add'&&!hits.length))throw Error('conflict');
  let name=row.name;
  for(let i=2;lookMatches(raw,name).length;i++){const suffix=` (${i})`;name=row.name.slice(0,40-suffix.length).replace(/[\uD800-\uDBFF]$/,'')+suffix;}
  return [...raw,{...row,name,id:globalThis.crypto.randomUUID()}];
}
function unifiedTransferControls({h,ui,store,lookStore,setStore,draft,percent,mode,layoutDraft,look,nameForm,before,after}){
  const [pending,preview]=useState(null),[message,tell]=useState(''),[busy,setBusy]=useState(false),[job]=useState(()=>({generation:0}));
  useEffect(()=>()=>{job.generation++;},[job]);
  const tr=uiText('Themes')==='Temalar',label=(en,turkish)=>tr?turkish:en;
  const unavailable=label('File unavailable, unsupported, or larger than 128 KiB.','Dosya okunamadı, desteklenmiyor veya 128 KiB sınırını aşıyor.');
  let json;if(look)try{json=exportLookJSON(look);}catch{}
  async function choose(e){const file=e.target.files?.[0];e.target.value='';const generation=++job.generation;preview(null);tell('');if(!file)return;
    try{if(file.size>lookFileLimit)throw Error('size');const row=parseLookJSON(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()));
      if(generation===job.generation)preview({row,base:store.snapshot,...previewLookImport(row,store.snapshot.raw,{draft:{...draft,scale:percent??draft.scale,mode:mode??draft.mode},layout:layoutDraft})});}
    catch{if(generation===job.generation)tell(unavailable);}}
  async function confirm(action){if(!pending||busy)return;const {base,row}=pending;setBusy(true);const generation=++job.generation;
    try{const result=await lookStore.lock(async()=>{if(generation!==job.generation)throw Error('cancelled');return lookStore.write(base,importLookRows(base.raw,row,action));});
      if(generation===job.generation){setStore(showLookSnapshot(result));tell(label('Look imported.','Görünüm içe aktarıldı.'));}}
    catch{if(generation===job.generation)tell(label('Import not confirmed. Reopen settings before retrying.','İçe aktarım doğrulanamadı. Yeniden denemeden önce ayarları yeniden açın.'));}
    finally{if(generation===job.generation){preview(null);setBusy(false);}}}
  const button=(label,onClick,disabled=false,variant)=>ui.button({label,disabled:busy||disabled,onClick,variant});
  // Drawn inside the My themes heading row: Import and Export between the theme actions the Themes view passes in (before: Delete; after: New),
  // or the new-theme name form in their place. The import review and its status follow as full-width lines (the heading row wraps), only while
  // there is something to show. The group keeps the name "Theme files" for Search and assistive technology.
  const title=label('Theme files','Tema dosyaları');
  return [nameForm||h('div',{key:'files',id:'theme-files',className:'rt-look-actions rt-theme-files',role:'group','aria-label':title},
      before,h('input',{key:'file',type:'file',hidden:true,ref:node=>{job.input=node;},accept:'.json,application/json',disabled:busy||!store.snapshot,onChange:choose}),
      sdkButton({key:'import',label:label('Import','İçe aktar'),className:'rt-text-action','aria-label':label('Import look (JSON)','Görünümü içe aktar (JSON)'),disabled:busy||!store.snapshot,onClick:()=>job.input?.click()}),
      // Export looks like Import in every state; the hidden link carries the file and is clicked for it.
      sdkButton({key:'export',label:label('Export','Dışa aktar'),className:'rt-text-action','aria-label':label('Export selected look','Seçili görünümü dışa aktar'),disabled:!json,onClick:()=>job.link?.click()}),
      json&&h('a',{key:'link',hidden:true,tabIndex:-1,ref:node=>{job.link=node;},download:'readmorph-look.json',href:'data:application/json;charset=utf-8,'+encodeURIComponent(json)}),after),
    pending&&h('div',{key:'review',className:'rt-import-review',style:{overflowWrap:'anywhere'}},h('strong',{},pending.row.name),h('p',{},pending.conflict?label('Name already in use.','Bu ad kullanımda.'):label('Compared with the open draft.','Açık taslakla karşılaştırıldı.')),
      pending.diff.length?ui.group({id:'theme-file-differences',label:label('Differences: ','Fark: ')+pending.diff.length,children:h('ul',{},pending.diff.map(d=>h('li',{key:d.field},`${d.field}: ${d.before??'—'} → ${d.after??'—'}`)))}):h('p',{className:'rt-hint'},label('Differences: 0','Fark: 0')),
      h('div',{className:'rt-import-actions'},pending.conflict?button(label('Keep both','İkisini koru'),()=>confirm('copy')):button(label('Import','İçe aktar'),()=>confirm('add')),
        pending.conflict&&button(label('Replace','Üzerine yaz'),()=>confirm('replace'),!pending.replaceable),button(uiText('Cancel'),()=>{job.generation++;preview(null);}))),
    message&&h('p',{key:'status',role:'status',className:'rt-file-status'},message)];
}
// @part at module scope, after panel/unified-transfer.js. The Sidebar category: its values live in the draft's unified record,
// so Save, Discard, Compare, Restore defaults, Saved Looks and look files carry them like every other setting.
// In the Redesigned shell this category owns the sidebar; Layout → Sidebar styling keeps only its chat edge and scrollbar there.
const sidebarCopy=(api,en,tr)=>api.t?.('sampleLocale')==='tr'?tr:en;
const redesignedShell=()=>globalThis.document?.documentElement?.dataset.shell==='portal';
function sidebarControls(api){
  const {h,ui,draft,change}=api,T=(en,tr)=>sidebarCopy(api,en,tr),raw=draft.unified||{},v=sidebarV6.normalize(raw),u=unifiedShell.normalize(raw);
  const put=(key,value)=>change('unified',{...raw,[key]:value});
  // The 1.3.1 options are stored only while on, so a look with them off stays readable by 1.3.0.
  const flag=(key,on)=>{const next={...raw};if(on)next[key]=true;else delete next[key];change('unified',next);};
  const x=sidebarV6.extras.normalize(api.extras);
  const note=(id,en,tr)=>h('p',{key:id,id,className:'rt-hint'},T(en,tr));
  const sw=(key,en,tr,checked,onChange,hintEn,hintTr)=>{
    const hint=T(hintEn,hintTr),row=ui.switch({label:T(en,tr),checked,onChange,hint,describedBy:'rt-hint-'+key});
    return withTip(hint,h('div',{key,...tipProps(hint)},row),key);
  };
  return h('div',{className:'rt-layout rt-sidebar'},
    !redesignedShell()&&note('rt-sb-shell','Applies in the Redesigned interface.','Yeni arayüzde uygulanır.'),
    sw('uiUnified','Unified sidebar','Tek kenar çubuğu',u.unified,on=>flag('uiUnified',on),'Merge navigation into Chats at 1024px and wider.','1024 px ve üzeri pencerelerde menü ve sohbetler birleşir.'),
    sw('sbNavIcons','Line icons','Çizgi ikonlar',v.navIcons,on=>flag('sbNavIcons',on),'Use line icons in navigation, menus and chat controls.','Menülerde, gezinmede ve sohbet düğmelerinde çizgi simgeler kullanır.'),
    draft.family==='Current'&&note('rt-sb-original','Choose a Readmorph theme to apply these.','Bunları uygulamak için bir Readmorph teması seçin.'),
    sw('sbOn','Customize sidebar','Kenar çubuğunu özelleştir',v.on,on=>put('sbOn',on),'Adjust sidebar text, rows and corners.','Yazı boyutunu, satırları ve köşeleri ayarlayın.'),
    ...(v.on?[
      h('div',{key:'density',className:'setting'},T('Row height','Satır yüksekliği'),ui.segment({label:T('Row height','Satır yüksekliği'),value:v.density,
        options:[{value:'default',label:T('Default','Varsayılan')},{value:'compact',label:T('Compact','Sıkı')}],onChange:value=>put('sbDensity',value)})),
      ui.range({label:T('Font size','Yazı boyutu'),value:v.fontSize,min:11,max:16,step:1,unit:'px',onChange:n=>put('sbFontSize',n)}),
      ui.range({label:T('Corner radius','Köşe yarıçapı'),value:v.radius,min:0,max:sidebarV6.MAX_RADIUS,step:1,unit:'px',onChange:n=>put('sbRadius',n)}),
      ui.group({id:'sidebar-list',label:T('Chat list','Sohbet listesi'),children:[
      sw('sbStatus','Status colors','Durum renkleri',v.status,on=>put('sbStatus',on),'Green dot on unread chats, accent spinner while busy.','Okunmamış sohbette yeşil nokta, çalışırken vurgu renkli gösterge.'),
      sw('sbSections','Section labels','Bölüm etiketleri',v.sections,on=>flag('sbSections',on),'Show Projects and Chats headings.','Projeler ve Sohbetler başlıklarını gösterir.'),
      // V6.4: said the affirmative way, the switch shows the opposite of the stored hide flag (stored values unchanged).
      sw('sbHideCounts','Project counts','Proje sayıları',!v.hideCounts,on=>flag('sbHideCounts',!on),'Show the number of chats in each project.','Her projedeki sohbet sayısını gösterir.'),
      sw('sbHideWorking','“Working” text','“Çalışıyor” yazısı',!v.hideWorking,on=>flag('sbHideWorking',!on),'The spinner stays visible when the label is off.','Yazı gizlense de çalışma göstergesi görünür.')]}),
      ui.group({id:'sidebar-advanced',label:T('Advanced','Gelişmiş'),children:[
      note('rt-sb-rows','After you save the sidebar, these two settings apply instantly across themes.','Kenar çubuğunu kaydettikten sonra bu iki ayar tüm temalarda anında uygulanır.'),
      sw('sbHideFilterBar','Filter summary','Filtre özeti',!x.hideFilterBar,on=>api.changeExtras('hideFilterBar',!on),'Show active filters and sort order above chats.','Etkin filtreleri ve sıralamayı listenin üstünde gösterir.'),
      sw('sbCompactDevice','Compact device row','Sıkı cihaz satırı',x.compactDevice,on=>api.changeExtras('compactDevice',on),'Use a 28px row and keep the connection status.','Bağlantı durumunu 28 px yüksekliğinde gösterir.')]})
    ]:[]))
}
// The draft reset in More actions. Clears only this category's keys.
function sidebarCategoryReset({draft,change},api){
  const raw=draft.unified||{},T=(en,tr)=>sidebarCopy(api,en,tr);
  return {label:T('Reset sidebar','Kenar çubuğunu sıfırla'),disabled:![...sidebarV6.keys,'uiUnified'].some(k=>Object.hasOwn(raw,k)),
    run:()=>{const next={...raw};for(const key of [...sidebarV6.keys,'uiUnified'])delete next[key];change('unified',next);}};
}
// The preview's sidebar: a fixed sample in the panel, painted from the same values the theme writes for Hermes' sidebar.
// Each state is spelled out for assistive technology, as Hermes puts it in each row's name.
// Profile's own row (kullanim-takvimi registers it in Hermes' sidebar slot, [data-rm-nav-row]) is in the page: the sample lists it too.
const profileRowPresent=()=>!!globalThis.document?.querySelector?.('[data-rm-nav-row="profile"]');
function SidebarSample({api,d,side}){
  const {h}=api,T=(en,tr)=>sidebarCopy(api,en,tr),p=d.family==='Current'?null:d[side];
  // The 1.3.1 options as the theme applies them: only with the category on and a Readmorph palette.
  const o=sidebarV6.normalize(d.unified),live=o.on&&!!p,hideCounts=live&&o.hideCounts,hideWorking=live&&o.hideWorking,sections=live&&o.sections,x=sidebarV6.extras.normalize(api.extras),hideFilterBar=live&&x.hideFilterBar;
  const uni=api.sidebarSingle??unifiedShell.normalize(d.unified).unified;
  const label=text=>sections&&h('div',{className:'rt-sb-label','aria-hidden':true},text);
  const count=n=>h('span',{className:hideCounts?'rt-sb-count rt-visually-hidden':'rt-sb-count'},n);
  const svg=(cls,...paths)=>h('svg',{className:cls,viewBox:'0 0 24 24','aria-hidden':true},...paths.map((d,i)=>h('path',{key:i,d,fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round'})));
  const spin=h('svg',{className:'rt-sb-spin',viewBox:'0 0 10 10'},h('circle',{cx:5,cy:5,r:4,fill:'none',stroke:'currentColor',strokeOpacity:.25,strokeWidth:1.6}),
    h('path',{d:'M5 1a4 4 0 0 1 4 4',fill:'none',stroke:'currentColor',strokeLinecap:'round',strokeWidth:1.6}));
  const status={busy:T('Working','Çalışıyor'),ready:T('Ready','Hazır'),unread:T('Unread','Okunmamış')};
  const row=(title,state,current,meta)=>h('li',{key:title,className:'rt-sb-row','data-state':state,'aria-current':current?'page':undefined},
    // As in Hermes: a settled chat has no mark, a busy one the spinner, an unread finished one the dot (green with Status colors).
    h('span',{className:'rt-sb-mark','aria-hidden':true},state==='busy'?spin:state==='unread'?h('span',{className:'rt-sb-unread'}):null),
    h('span',{className:'rt-sb-title'},title),meta&&h('span',{className:'rt-sb-meta','aria-hidden':true},meta),state&&h('span',{className:'rt-visually-hidden'},', '+status[state]));
  // Pixel-style samples for the rail and tools when Readmorph's outline set is off.
  const pixel={
    chats:'M3 4H21V16H9L4 20V16H3Z',agents:'M4 8H20V18H4ZM12 8V4M8 12V14M16 12V14M1 11V15M23 11V15',
    connections:'M2 13H9V20H2ZM15 4H22V11H15ZM9 16H18V11',market:'M7 3V8M17 3V8M4 8H20V13H17V16H7V13H4ZM12 16V22',
    library:'M3 4H8V20H3ZM11 4H15V20H11ZM18 4L22 20',routines:'M6 3H18V6H21V18H18V21H6V18H3V6H6ZM12 7V12H16',
    inbox:'M3 4H21V20H3ZM3 13H9V16H15V13H21',notifications:'M6 17V7H9V4H15V7H18V17M3 17H21M10 20H14',
    settings:'M4 4V20M12 4V20M20 4V20M1 9H7M9 15H15M17 7H23',filter:'M3 4H21V7L14 14V19L10 21V14L3 7Z',read:'M2 12L7 17L16 7M9 12L14 17L23 7'
  };
  const glyph=(id,paths)=>!o.navIcons&&pixel[id]?[pixel[id]]:paths;
  const folder=svg('rt-sb-icon','M4 5h5l2 2h9v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z');
  const tool=(label,...paths)=>h('span',{className:'rt-sb-tool',title:label,'aria-hidden':true},svg('rt-sb-icon',...paths));
  // Clarity sets its own status colors on the live sidebar (theme-css.js clarity.css); the sample shows those, not the general pick.
  const own=d.family==='Clarity'&&live&&o.status?clarity.chrome[side]:null;
  const styled=live||uni;
  const sample=h('nav',{key:'sb',className:'rt-sb','data-unified':uni||undefined,'data-styled':styled||undefined,'aria-label':T('Sidebar preview','Kenar çubuğu önizlemesi'),style:{...sidebarV6.previewVars(d.unified,p),...(uni&&!live?{'--rm-p-text':'13px','--rm-p-small':'12px','--rm-p-wordmark-size':'15px'}:{}),...(live&&x.compactDevice?{'--rm-p-machine-head':sidebarV6.DEVICE+'rem'}:{}),...(own?{'--rm-p-ready':own.ready}:{})}},
    h('div',{className:'rt-sb-head'},h('span',{className:'rt-sb-heading'},T('Chats','Sohbetler')),h('span',{className:'rt-sb-tools'},
      !uni&&tool(T('Mark all read','Tümünü okundu işaretle'),...glyph('read',['M2 12l5 5m0-5 5 5L22 7M7 17 17 7'])),tool(T('Filter','Filtre'),...glyph('filter',['M4 6h16','M7 12h10','M10 18h4'])),tool(T('Search','Ara'),'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z','m20 20-4-4'))),
    h('div',{className:'rt-sb-new'},svg('rt-sb-icon','M4 4h16v13H9l-5 4z'),h('span',{className:'rt-sb-title'},T('New chat','Yeni sohbet')),h('span',{className:'rt-sb-chip','aria-hidden':true},styled?'H':null),h('kbd',{className:'rt-sb-key'},'⌘'),h('kbd',{className:'rt-sb-key'},'N')),
    // V6.5: Readmorph's rows right under New chat, as in the sidebar.
    uni&&h('div',{className:'rt-sb-nav rt-sb-nav-top','aria-hidden':true},unifiedShell.items.map(it=>h('span',{key:it.id,className:'rt-sb-navrow'},svg('rt-sb-icon',...it.paths),h('span',{},T(it.en,it.tr))))),
    // The filter summary, the Agents heading and the device row, as Hermes draws them above the agent card (static sample text).
    // The summary is shown as when the list is reordered; Hide filter summary takes it out of the sample as it does in Hermes.
    !hideFilterBar&&h('div',{className:'rt-sb-order'},h('span',{},T('Ordering: Created','Sıralama: Oluşturma')),h('span',{className:'rt-sb-order-reset'},T('Reset to defaults','Varsayılana dön'))),
    h('div',{className:'rt-sb-section'},T('Agents','Ajanlar'),h('span',{className:'rt-sb-count','aria-hidden':true},'1'),svg('rt-sb-icon rt-sb-caret','m6 9 6 6 6-6')),
    h('div',{className:'rt-sb-device'},h('span',{className:'rt-sb-dot rt-sb-online','aria-hidden':true}),h('span',{className:'rt-sb-title'},T('This device','Bu cihaz')),!uni&&h('span',{className:'rt-sb-connected'},T('Connected','Bağlı')),svg('rt-sb-icon rt-sb-caret','m6 9 6 6 6-6')),
    h('div',{className:'rt-sb-agent'},h('span',{className:'rt-sb-avatar','aria-hidden':true},styled?'H':null),h('span',{className:'rt-sb-agent-text'},h('span',{className:'rt-sb-title'},'Hermes'),h('small',{},T('1 project · 4 chats','1 proje · 4 sohbet'))),svg('rt-sb-icon rt-sb-caret','m6 9 6 6 6-6')),
    uni&&profileRowPresent()&&h('div',{className:'rt-sb-nav','aria-hidden':true},h('span',{key:'profile',className:'rt-sb-navrow'},svg('rt-sb-icon','M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0','M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2'),h('span',{},'Profile'))),
    label(T('Projects','Projeler')),
    h('div',{className:'rt-sb-project'},h('div',{className:'rt-sb-prow'},folder,h('span',{className:'rt-sb-title'},'Readmorph'),count('3'),svg('rt-sb-icon rt-sb-caret','m6 9 6 6 6-6'),
      // Static examples of the two trailing project actions, never real commands.
      h('span',{className:'rt-sb-project-actions','aria-hidden':true},
        svg('rt-sb-icon','M5 12h14M12 5v14'),svg('rt-sb-icon','M12 5v1M12 11.5v1M12 18v1'))),
      h('ul',{className:'rt-sb-kids'},row(T('Sidebar polish','Kenar çubuğu cilası'),'ready',true),row(T('Release notes','Sürüm notları'),'busy',false,hideWorking?null:T('Working','Çalışıyor')),row(T('Market cover','Market kapağı'),'unread',false,'6h'))),
    // A chat outside any project, as Hermes lists them under the projects.
    label(T('Chats','Sohbetler')),
    h('ul',{className:'rt-sb-loose'},row(T('Draft review','Taslak inceleme'),'ready',false,'3d')),
    // Hermes' rail foot, as Unified sidebar keeps it under the list.
    uni&&h('div',{className:'rt-sb-foot','aria-hidden':true},h('span',{className:'rt-sb-navrow'},svg('rt-sb-icon',...glyph('notifications',sidebarV6.navIconSet['codicon-bell'])),h('span',{},T('Notifications','Bildirimler'))),h('span',{className:'rt-sb-navrow'},svg('rt-sb-icon',...glyph('settings',sidebarV6.navIconSet['codicon-settings-gear'])),h('span',{},T('Settings','Ayarlar')))));
  if(uni||!redesignedShell())return sample;
  // Native Hermes has a rail beside Chats. Use illustrative content, never the user's chat or project names.
  const glyphs=sidebarV6.navIconSet;
  const destination=(key,name,paths)=>h('div',{className:'rt-native-dest',key,title:name,'aria-current':key==='chats'?'page':undefined},
    svg('rt-sb-icon',...glyph(key,paths)),h('span',{},name));
  const collapsed=globalThis.document?.documentElement?.dataset.globalNavCollapsed==='true';
  return h('div',{className:'rt-native-columns',style:live?{'--rm-p-text':o.fontSize+'px'}:undefined,'data-collapsed':collapsed||undefined,'data-original':!live||undefined},
    h('nav',{className:'rt-native-rail','aria-label':T('Navigation preview','Gezinme önizlemesi')},
      h('div',{className:'rt-native-brand'},svg('rt-sb-icon','M5 20L16 4H7l-3 8h5l-4 8','M14 9h6l-8 11'),h('span',{},'Hermes Agent')),
      destination('chats',T('Chats','Sohbetler'),glyphs['codicon-comment-discussion']),
      ['agents','connections','market','library','routines','inbox'].map(id=>{
        const it=unifiedShell.items.find(item=>item.id===id);
        return destination(id,T(it.en,it.tr),it.paths);
      }),
      h('div',{className:'rt-native-bottom'},
        destination('notifications',T('Notifications','Bildirimler'),glyphs['codicon-bell']),
        destination('settings',T('Settings','Ayarlar'),glyphs['codicon-settings-gear']))),
    sample);
}
// Top-level @part, after addons/unified-geometry.js. No draft writes on mount.
// The Layout category reset the shell shows by the title: {label, disabled, run}. Short answers and reading flags stay.
function layoutCategoryReset({draft,change,layout,changeLayout,layoutDraft,setLayoutDraft}) {
  const g=unifiedGeometry;
  const owned=['uiOverview','radius','borderWidth','borderColor','borderOpacity','shadowBlur','shadowDistance','shadowOpacity','inner','outer',...g.scrollKeys];
  return {label:'Reset layout',disabled:JSON.stringify(normalizeLayout(layoutDraft))===JSON.stringify(normalizeLayout())&&layout.spacing==='normal'&&!owned.some(k=>Object.hasOwn(draft.unified||{},k)),
    run:()=>{setLayoutDraft(normalizeLayout());changeLayout('spacing','normal');const next={...draft.unified};for(const key of owned)delete next[key];change('unified',next);}};
}
// LA-01: five groups (Chat, Code & tables, Spacing, Shape, Scrollbar); every setting and stored key stays, only the grouping changed.
// LA-02: no per-field or group-end resets. Each group has one reset icon in its open header (draft only, Save applies it); the tab reset stays by the title.
function unifiedLayoutControls({h,t,ui,draft,change,current,layout,changeLayout,layoutDraft,setLayoutDraft,say,codexSaved=false}) {
  const g=unifiedGeometry, v=g.normalize(draft.unified), tr=t?.('sampleLocale')==='tr';
  const text=(en,turkish)=>tr?turkish:en;
  const border=['borderWidth','borderColor','borderOpacity'], shadow=['shadowBlur','shadowDistance','shadowOpacity'];
  const density=['inner','outer'];
  const has=keys=>keys.some(k=>Object.hasOwn(v,k));
  function update(values,remove=[]) {
    const checked=g.normalize(values);
    if (Object.keys(checked).length!==Object.keys(values).length) return;
    const next={...draft.unified,...checked};for(const key of remove) delete next[key];
    change('unified',next);
  }
  const set=(key,value)=>update({[key]:value});
  // A group's reset: its switches back to their defaults, its unified keys removed, Content spacing back to Normal. Disabled when all are at default.
  const defaults=normalizeLayout();
  const groupReset=(en,turkish,{flags=[],keys=[],spacing=false})=>({label:text(en,turkish),
    disabled:flags.every(k=>layoutDraft[k]===defaults[k])&&!has(keys)&&!(spacing&&layout.spacing!=='normal'),
    run:()=>{say('');if(flags.some(k=>layoutDraft[k]!==defaults[k]))setLayoutDraft(l=>({...l,...Object.fromEntries(flags.map(k=>[k,defaults[k]]))}));
      if(spacing&&layout.spacing!=='normal')changeLayout('spacing','normal');if(has(keys))update({},keys);}});
  const group=(id,label,reset,...children)=>ui.group({id:'layout-'+id,label,children,open:id==='chat',reset});
  const switchLabel=key=>({sidebarEdges:'Sidebar styling',chatScrollbar:'Chat scrollbar',menusDialogs:'Menus & dialogs'})[key]??t(key);
  // LA-05: Chat scrollbar only works with sidebar styling. It sits right under it and stays visible, dimmed with a one-line reason while that is off; its value is kept.
  const needsSidebar=key=>key==='chatScrollbar'&&!layoutDraft.sidebarEdges;
  const legacy=key=>ui.switch({label:switchLabel(key),checked:layoutDraft[key],disabled:needsSidebar(key)||undefined,
    ...(needsSidebar(key)&&{hint:text('Turn on Sidebar styling to use this.','Kullanmak için Kenar çubuğu biçimini açın.'),describedBy:'rt-hint-chatScrollbar'}),
    onChange:on=>{say('');setLayoutDraft(l=>({...l,[key]:on}));}});
  function range(key,en,turkish) {
    const [min,max,step,initial]=g.ranges[key], value=v[key]??initial, label=text(en,turkish);
    return ui.range({label,value,min,max,step,unit:key.endsWith('Opacity')?'%':'px',onChange:n=>set(key,n)});
  }
  function color(key,en,turkish) {
    const label=text(en,turkish);return ui.color({label,value:v[key]??g.colors[key],onChange:hex=>set(key,hex)});
  }
  const options=rows=>rows.map(([value,en,turkish])=>({value,label:text(en,turkish)}));
  const presets=(name,shown,label,value,rows,onChange)=>h('div',{className:'setting rt-'+name+'-presets'},shown,ui.segment({label,value,options:options(rows),onChange}));
  const spacing=[[6,12,'Compact','Sıkı'],[12,20,'Default','Varsayılan'],[16,26,'Comfortable','Rahat'],[20,32,'Spacious','Ferah']];
  const vis=text('Visibility','Görünürlük'), track=text('Show track','Rayı göster'), advanced=has(g.scrollKeys);
  const chatFlags=['messageBubble','composer','smallImages','replyFooter','menusDialogs'], codeFlags=['wrapCode','tableLines','stripedRows','tableCopy','wideTables'];
  // LA-07: Codex style is a switch where it can be turned back on. It shows for a look that has it (now or as saved); it is not offered to every look.
  const codex=!current&&(draft.codexStyle===true||codexSaved)&&ui.switch({label:text('Codex style','Codex biçimi'),checked:draft.codexStyle===true,onChange:on=>{say('');change('codexStyle',on);}});
  return h('div',{className:'rt-layout'},
    group('chat','Chat',groupReset('Reset chat','Sohbeti sıfırla',{flags:chatFlags}),...chatFlags.map(legacy)),
    group('code-tables',text('Code & tables','Kod ve tablolar'),groupReset('Reset code & tables','Kod ve tabloları sıfırla',{flags:codeFlags}),legacy('wrapCode'),codex,legacy('tableLines'),legacy('stripedRows'),legacy('tableCopy'),legacy('wideTables')),
    group('spacing','Spacing',groupReset('Reset spacing','Aralığı sıfırla',{keys:density,spacing:true}),
      h('div',{className:'setting'},uiText('Content spacing'),ui.segment({label:'Content spacing',value:layout.spacing,
        options:spacings.map(([value,label])=>({value,label})),onChange:n=>changeLayout('spacing',n)})),
      presets('density',text('Density','Yoğunluk'),text('Interface density presets','Arayüz yoğunluğu seçenekleri'),spacing.find(([i,o])=>(v.inner??g.ranges.inner[3])===i&&(v.outer??g.ranges.outer[3])===o)?.[0],
        spacing.map(([i,,en,turkish])=>[i,en,turkish]),inner=>{const pair=spacing.find(([i])=>inner===i);if(pair)update({inner,outer:pair[1]});}),
      // V6.12: the presets first; the two values behind them in a fold.
      ui.group({id:'layout-spacing-fine',label:text('Fine adjustments','İnce ayarlar'),children:[range('inner','Padding','İç boşluk'),range('outer','Outer spacing','Dış boşluk')]})),
    group('shape',text('Shape','Şekil'),groupReset('Reset shape','Şekli sıfırla',{flags:['roundedRoomy'],keys:['radius',...border,...shadow]}),legacy('roundedRoomy'),
      presets('geometry',text('Corners','Köşeler'),text('Corner radius presets','Köşe yarıçapı seçenekleri'),v.radius??'original',
        [['original','Original','Özgün'],[0,'Square','Kare'],[6,'Soft','Yumuşak'],[14,'Rounded','Yuvarlak']],n=>n==='original'?update({},['radius']):set('radius',n)),
      ui.group({id:'layout-shape-fine',label:text('Fine adjustments','İnce ayarlar'),children:[
      range('radius','Corner radius','Köşe yarıçapı'),range('borderWidth','Border width','Kenarlık kalınlığı'),color('borderColor','Border color','Kenarlık rengi'),range('borderOpacity','Border opacity','Kenarlık opaklığı'),
      range('shadowBlur','Shadow blur','Gölge bulanıklığı'),range('shadowDistance','Shadow distance','Gölge mesafesi'),range('shadowOpacity','Shadow opacity','Gölge opaklığı')]})),
    group('scrollbar',text('Scrollbar','Kaydırma çubuğu'),groupReset('Reset scrollbar','Kaydırma çubuğunu sıfırla',{flags:['sidebarEdges','chatScrollbar'],keys:g.scrollKeys}),legacy('sidebarEdges'),legacy('chatScrollbar'),
      ui.switch({label:text('Customize scrollbar','Kaydırma çubuğunu özelleştir'),checked:advanced,onChange:on=>on?set('scrollVisibility','hover'):update({},g.scrollKeys)}),
      advanced && range('scrollWidth','Scrollbar width','Çubuk genişliği'),advanced && color('scrollThumb','Thumb color','Tutamak rengi'),
      advanced && range('scrollRadius','Thumb radius','Tutamak yarıçapı'),advanced && range('scrollOpacity','Thumb opacity','Tutamak opaklığı'),
      advanced && ui.switch({label:track,checked:v.trackVisible===true,onChange:on=>set('trackVisible',on)}),
      advanced && v.trackVisible && color('scrollTrack','Track color','Ray rengi'),
      advanced && ui.select({label:vis,value:v.scrollVisibility??'hover',onChange:mode=>set('scrollVisibility',mode),
        options:options([['always','Always','Her zaman'],['hover','On hover','Üzerine gelince'],['scroll','On scroll','Kaydırırken']])})),
    ui.switch({label:text('Compact Overview','Sıkı Genel Bakış'),checked:draft.unified?.uiOverview===true,
      hint:text('Condense the agent header and lists in the right panel.','Sağ paneldeki ajan başlığını ve listeleri sıkıştırır.'),describedBy:'rt-hint-uiOverview',
      onChange:on=>{const next={...draft.unified};if(on)next.uiOverview=true;else delete next.uiOverview;change('unified',next);}}),
    // V6.12.1: Short answers are not a Layout row at all. Their own stored setting and the agent's behavior are unchanged; while they
    // are on, the More (…) menu offers to turn them off.
  );
}
export default {
  id:'okuma-temasi', name:'Readmorph', get description(){return uiText('Preview reading palettes, check contrast and apply a look to your desktop.');},
  register(ctx) {
    const storage=createAppearanceStorage(ctx.storage);
    const appearanceProtected=()=>storage.appearanceBlocked()||storage.appearanceStale();
    // The offline VM exposes host bindings as globals; Desktop supplies the module namespace.
    const {host,useTheme,THEMES_AREA,requestTheme,PALETTE_AREA,KEYBINDS_AREA,TITLEBAR_AREAS}=typeof sdk!=='undefined' && sdk.host ? sdk : globalThis;
    // Fira Code ships inside the plugin (woff2, OFL 1.1: licenses/Fira-Code-OFL-1.1.txt), so it works when not installed and nothing is fetched.
    // Added here, not at module load, so cleanup can take it out and the next register adds it again.
    // shortcut: a saved JetBrains Mono relies on the face Hermes itself bundles (its styles.css @font-face); add its file here if Hermes drops it.
    const faces=[];
    // Hermes runs ctx.onDispose cleanups on disable/reload; a returned function alone left the width rule behind.
    // A step that throws (a host unsubscribe, an addon stop) must not skip the rest; the first error is thrown after all ran.
    // Bound before the first resource, so a register() that throws midway leaves nothing behind (Hermes then runs only ctx.onDispose cleanups).
    // What it reads is declared with var further down: undefined until created, never a TDZ error, so it touches only what exists.
    // Once only: the value returned is also an onDispose callback, and a late call must not touch the next register().
    let disposed=false;
    const cleanup=()=>{if(disposed)return;disposed=true;let failure;const run=f=>{try{f();}catch(e){failure??=e;}};
      run(()=>globalThis.window?.removeEventListener('storage',storageChanged));run(()=>themeObserver?.disconnect());run(()=>unifiedChat?.dispose());run(()=>shell?.dispose());run(()=>stopFirst?.());run(()=>stopScale?.());
      for(const sheet of Object.values(ownSheets??{}))sheet.remove();for(const stop of detach??[])run(stop);
      if(shortRequest){clearTimeout(shortRequest.timer);shortRequest=null;}
      for(const face of faces)run(()=>globalThis.document?.fonts?.delete?.(face));
      // The panel's own short timers would otherwise fire into a page that is gone.
      for(const t of [deleteTimer,undoTimer,savedTimer])globalThis.clearTimeout?.(t);
      if(failure)throw failure;};
    ctx.onDispose?.(cleanup);
    if(typeof FontFace==='function'&&globalThis.document?.fonts)for(const [family,file] of Object.entries(codeFontFiles)){
      // fromBase64 decodes natively (~0.1 ms vs ~3 ms for the per-character copy); same bytes, older engines take the fallback.
      try{const face=new FontFace(family,Uint8Array.fromBase64?.(file)??Uint8Array.from(atob(file),c=>c.charCodeAt(0)));document.fonts.add(face);faces.push(face);}catch{}
    }
    if(typeof FontFace==='function'&&globalThis.document?.fonts){
      try{const face=new FontFace('Readmorph Meter',Uint8Array.fromBase64?.(meterFontFile)??Uint8Array.from(atob(meterFontFile),c=>c.charCodeAt(0)),{unicodeRange:'U+2588, U+2591'});document.fonts.add(face);faces.push(face);}catch{}
    }
    const settings = host.settings;
    const lookStore=createLookStore(ctx,appearanceProtected);
    var unifiedChat=createUnifiedChat(host,ctx);
    // Unified sidebar and Compact Overview (addons/unified-shell.js). The slot name is Hermes' documented sidebar.profileGroup.header.
    var shell=unifiedShell.create({ctx,navigate:typeof host?.navigate==='function'?p=>host.navigate(p):null,h:(...a)=>h(...a),hooks:{useState:(...a)=>useState(...a),useEffect:(...a)=>useEffect(...a),useLayoutEffect:(...a)=>useLayoutEffect(...a),useRef:(...a)=>useRef(...a)},sheetId:nameOf('unified-shell'),tr:()=>panelLocale()==='tr',
      areas:{permanent:typeof TITLEBAR_AREAS==='object'&&TITLEBAR_AREAS?.left?TITLEBAR_AREAS.left:'titleBar.left',keybinds:typeof KEYBINDS_AREA==='string'?KEYBINDS_AREA:null,palette:typeof PALETTE_AREA==='string'?PALETTE_AREA:null}});
    const supported = !!(settings?.get && settings?.set && settings?.subscribe);
    const hostScale = () => supported ? settings.get('chatTextScale') : 100;
    // On/Off (stored apart from every look): Off keeps every stored choice and takes the plugin off the page. Anything but a stored false is On, so an upgrade starts On.
    let readingOn = !appearanceProtected()&&storage.get('etkin',true)!==false;
    const shortMessages={
      en:{shortAnswers:'Short answers',lookHint:'Changes how your chat looks.',shortHint:'Applies immediately',unknown:'Unknown',reading:'Reading…',readError:'Could not read the short answers setting.',saveError:'Could not confirm the short answers change.',retry:'Read again'},
      tr:{shortAnswers:'Kısa yanıtlar',lookHint:'Sohbetinizin görünümünü değiştirir.',shortHint:'Hemen uygulanır, Kaydet gerekmez.',unknown:'Bilinmiyor',reading:'Okunuyor…',readError:'Kısa yanıtlar ayarı okunamadı.',saveError:'Kısa yanıtlar değişikliği doğrulanamadı.',retry:'Yeniden oku'}
    };
    for(const g of layoutGroups){shortMessages.en[g.key]=g.label;shortMessages.tr[g.key]=g.trLabel;shortMessages.en[g.key+'Hint']=g.hint;shortMessages.tr[g.key+'Hint']=g.trHint;}
    Object.assign(shortMessages.en,{sampleLocale:'en'});
    Object.assign(shortMessages.tr,{sampleLocale:'tr'});
    Object.assign(shortMessages.en,{savedBut:'Saved, not applied',notApplied:'Not applied',partialSave:'Rollback not confirmed',contrastReason:'Main text and background are below 3:1.',missingReason:'Your previous theme is no longer available.',typeReason:'This host cannot apply type changes.',rename:'Rename',conflict:'Conflicting name',notSaved:'Not saved'});
    Object.assign(shortMessages.tr,{savedBut:'Kaydedildi, uygulanmadı',notApplied:'Uygulanmadı',partialSave:'Geri alındığı doğrulanamadı',contrastReason:'Ana metin ve arka plan kontrastı 3:1 altında.',missingReason:'Önceki tema artık kullanılamıyor.',typeReason:'Bu sürüm yazı ayarlarını uygulayamıyor.',rename:'Yeniden adlandır',conflict:'Çakışan ad',notSaved:'Kaydedilmedi'});
    ctx.i18n?.register?.(shortMessages);
    const fallbackText=()=>{
      const tr=/^tr(?:-|$)/i.test(globalThis.document?.documentElement?.lang || globalThis.navigator?.language || 'en');
      return key=>shortMessages[tr?'tr':'en'][key];
    };
    const useShortText=ctx.i18n?.register && typeof sdk!=='undefined' && sdk.usePluginI18n || fallbackText;
    // Share the lock across page mounts: reopening Settings must not race an unfinished PUT.
    const shortListeners=new Set();
    var shortState={enabled:null,busy:false,error:null}, shortRequest;
    function showShort(next){shortState=next;for(const notify of shortListeners)notify(next);}
    async function syncShort(write=false){
      if(shortState.busy || (write && (shortState.enabled===null || shortState.error)))return;
      const enabled=shortState.enabled, wanted=!enabled;
      const request=shortRequest={};
      const finish=(value,error)=>{
        // A timed-out request may still settle after a newer read or after disposal.
        if(shortRequest!==request)return;
        globalThis.clearTimeout?.(request.timer);shortRequest=null;showShort({enabled:value,busy:false,error});
      };
      const fail=()=>finish(null,write?'saveError':'readError');
      if(typeof globalThis.setTimeout!=='function'){fail();return;}
      request.timer=setTimeout(fail,10000);
      showShort({enabled:write?enabled:null,busy:true,error:null});
      try{
        const reply=write ? await ctx.rest('/short-answers',{method:'PUT',body:{enabled:wanted}}) : await ctx.rest('/short-answers');
        if(typeof reply?.enabled!=='boolean' || reply.ok===false || (write && reply.enabled!==wanted))throw Error('Unexpected short answers state');
        finish(reply.enabled,null);
      }catch{fail();}
    }
    function ShortAnswers({state}){
      const t=useShortText('okuma-temasi'), label=t('shortAnswers');

      const caption=h('span',{className:'rt-setting-label'},label,h('small',{id:'rt-short-hint',className:'rt-setting-hint'},t('shortHint')));
      if(state.enabled===null||state.error)return h('div',{},h('div',{className:'setting'},caption,h('span',{role:'status'},t(state.busy?'reading':'unknown'))),
        state.error&&h('span',{role:'alert'},t(state.error)),state.error&&button(t('retry'),()=>syncShort(),false,'rt-outline','outline'));
      return h('label',{className:'setting'},caption,nativeSwitch(h,{label,describedBy:'rt-short-hint',checked:state.enabled,busy:state.busy,onChange:()=>syncShort(true)}));
    }
    // Desktop accepts only these presets. Intermediate percentages belong to Readmorph,
    // not the host setting. A different host size takes precedence over the saved override.
    // The <style> elements this register() created, by id: cleanup removes these, not whatever holds the id by then.
    var ownSheets={};
    // Writes an own <style> only when its text changes (a rewrite re-parses the sheet and restyles the whole page), and tracks it
    // even when an earlier register() left it, so cleanup removes it.
    function ownSheet(doc,id,text){let sheet=doc.getElementById(id);if(!sheet){sheet=doc.createElement('style');sheet.id=id;sheet.textContent=text;doc.head.appendChild(sheet);}else if(sheet.textContent!==text)sheet.textContent=text;ownSheets[id]=sheet;return sheet;}
    const hostSizes=[90,100,110,125,150,175],scaleId=nameOf('chat-scale');
    function localScale(record){return readingOn&&record?.base===hostScale()&&scales.has(record.value)&&!hostSizes.includes(record.value)?record.value:null;}
    const scaleRecord=()=>storage.get('chat-scale',null),readScale=()=>localScale(scaleRecord())??hostScale();
    function displayScale(record){const value=localScale(record),doc=globalThis.document,old=doc?.getElementById(scaleId);
      if(!value){old?.remove();return;}if(!doc?.head)throw Error('scale');
      ownSheet(doc,scaleId,`[data-slot="aui_thread-content"], [data-slot="composer-rich-input"] {--chat-text-scale:${value/100}}`);}
    displayScale(scaleRecord());
    var stopScale=supported?settings.subscribe('chatTextScale',()=>displayScale(scaleRecord())):null;
    function changeScale(store,step,value){
      if(!scales.has(value))throw Error('scale');
      const base=hostScale(),old=scaleRecord(),next=hostSizes.includes(value)?null:{base,value};
      // Register the display inverse first so it runs after SDK and storage compensation.
      step('scale',()=>{},()=>displayScale(old));
      if(old||next)store('chat-scale',next??undefined);
      if(!next&&value!==base){const set=v=>{settings.set('chatTextScale',v);return hostScale()===v;};step('scale',()=>set(value),()=>set(base));}
      displayScale(next);
    }
    const publish = (slot,d,inheritedType) => {
      const data = makeTheme(d,nameOf(slot),true);
      if (!data) throw Error('Cannot register a theme that fails validation.');
      if (inheritedType) data.typography={...inheritedType,...data.typography};
      return ctx.register({id:slot,area:THEMES_AREA,data});
    };
    // The text-role layer of every theme publish() registers (textLayerCSS): one sheet for this register(), on or off, removed by cleanup.
    if(globalThis.document?.head){const sheet=globalThis.document.createElement('style');sheet.id=nameOf('yazi-katmani');sheet.textContent=textLayerCSS(['grafit','a','b'].map(nameOf));ownSheets[sheet.id]=globalThis.document.head.appendChild(sheet);}
    // Hermes' own theme list offers the same Graphite the panel's card applies.
    publish('grafit',preset('Graphite Gray'));
    let applied = !appearanceProtected()&&storage.get('uygulanan',null), removeApplied;
    if(applied){const legacy=storage.get('kayitlar',null);
      // An unmarked older palette cannot be inferred to be built-in from unreadable records.
      applied={...applied,draft:!Object.hasOwn(applied,'builtIn')&&!Array.isArray(legacy)?readDraft(applied.draft):appliedDraft(applied,readRecords(legacy).rows)};}
    if (applied && ['a','b'].includes(applied.slot) && !applyProblem(applied.draft) && applied.draft.family!=='Current') removeApplied = publish(applied.slot,applied.draft,applied.inheritedType);
    else applied = null;

    // Type-only edits must not replace the host theme (or its other plugins' selectors).
    const typeId=nameOf('current-type');
    function displayType(value) {
      const doc=globalThis.document, old=doc?.getElementById(typeId);
      if (!value||!readingOn) {old?.remove();return;}
      if (!doc?.head || typeof value.theme!=='string') return;
      const css=[okumaDuzeni.css(':scope',value.layout,value.explicit||true),boldCSS(':scope.dark',value.bold?.dark),boldCSS(':scope:not(.dark)',value.bold?.light)].filter(Boolean).join('\n');
      if (!css) {old?.remove();return;}
      ownSheet(doc,typeId,`@scope (:root[data-hermes-theme="${CSS.escape(value.theme)}"]) to (${previewRoot}) {\n${css}\n}`);
    }
    // Default Wide column for Hermes themes without saved type edits; Reading Theme themes carry their own width.
    const defaultWidthId=nameOf('default-width');
    function displayDefaultWidth(){
      const doc=globalThis.document;if(!doc?.head)return;const old=doc.getElementById(defaultWidthId);if(!readingOn){old?.remove();return;}
      const skip=currentType?`:not([data-hermes-theme="${CSS.escape(currentType.theme)}"])`:'';
      ownSheet(doc,defaultWidthId,`@scope (:root:not([data-hermes-theme^="okuma-temasi-"])${skip}) to (${previewRoot}) {\n${okumaDuzeni.css(':scope',okumaDuzeni.defaults,{lineWidth:true})}\n}`);
    }
    let currentType=appearanceProtected()?null:withoutRetiredUnified(storage.get('current-type',null));
    if (currentType) displayType(currentType);
    displayDefaultWidth();

    // The command palette is a floating dialog outside the panel. Keep model pickers,
    // embedded command menus, identifiers and keyboard shortcuts in their native styles.
    const paletteId=nameOf('palette-type');
    function displayPalette(){
      const doc=globalThis.document;
      if(!doc?.head)return;
      if(!readingOn){doc.getElementById(paletteId)?.remove();return;}
      const palette=':root[data-shell="portal"] .hermes-floating-surface[role="dialog"] > [cmdk-root]';
      ownSheet(doc,paletteId,`
        ${palette} [cmdk-list] {scroll-padding-block:4px}
        ${palette} [cmdk-item] {font-size:0.8125rem;border-radius:6px;gap:0.5rem;padding-inline:0.5rem}
        ${palette} [cmdk-item] > :is(svg,i)[class~="size-3.5"]:first-child,
        ${palette} > :has(> [cmdk-input]) > svg:first-child {width:0.875rem;height:0.875rem}
        ${palette} [cmdk-item][aria-selected=true] {background-color:var(--portal-nav-fill-selected,var(--portal-surface-floating-hover))}
        @media (hover:hover) and (pointer:fine) {
          ${palette} [cmdk-item] {min-height:calc(1.9375rem - 2 * var(--portal-row-trim,0px))}
        }
        @media (prefers-contrast:more),(forced-colors:active) {
          ${palette} [cmdk-item][aria-selected=true] {outline:2px solid currentColor;outline-offset:-2px}
        }
        ${palette} [cmdk-item] > span[class~="-ml-1"] {font-size:0.75rem}
        ${palette} [cmdk-group-heading] {padding-inline:0.5rem;font-size:0.75rem;letter-spacing:normal;text-transform:none}
      `);
    }
    displayPalette();

    // Sidebar space savers (sidebarV6.extras): a preference of their own, applied when changed. Their sheet is on the page only
    // while a Readmorph look with Customize sidebar is the one applied; cleanup removes it with the other sheets.
    const extrasId=nameOf('sidebar-extras');let sidebarExtras=sidebarV6.extras.normalize(storage.get(sidebarV6.extras.key,null));
    function displayExtras(on){const doc=globalThis.document,old=doc?.getElementById(extrasId),text=on?sidebarV6.extras.css(':root[data-shell="portal"]',sidebarExtras):'';
      if(!text){old?.remove();return;}if(!doc?.head)return;
      ownSheet(doc,extrasId,text);}
    // Stores first (and reads back), then shows: a refused write changes nothing on the page.
    // One switch at a time, on top of what is stored now (another window may have changed the other one since this one loaded).
    function setSidebarExtras(key,on){const v={...sidebarV6.extras.normalize(storage.get(sidebarV6.extras.key,null)),[key]:on===true},record=sidebarV6.extras.stored(v);
      if(record)storage.set(sidebarV6.extras.key,record);else storage.remove(sidebarV6.extras.key);
      if(stableJSON(sidebarV6.extras.stored(sidebarV6.extras.normalize(storage.get(sidebarV6.extras.key,null))))!==stableJSON(record))throw Error(sidebarV6.extras.key);
      sidebarExtras=v;syncUnified();return v;}
    // Only committed preferences follow the theme; editing a draft paints the preview alone.
    const themeRoot=globalThis.document?.documentElement;
    function syncUnified(theme=themeRoot?.dataset?.hermesTheme){
      const active=readingOn&&!appearanceProtected()&&theme&&(applied&&nameOf(applied.slot)===theme?applied.draft:currentType?.theme===theme?currentType:null);
      unifiedChat.apply(active?.unified??{},(active?.readingLayout??active?.layout)?.spacing);
      shell.apply(active?.unified??{});
      displayExtras(!!active&&!!applied&&active===applied.draft&&sidebarV6.normalize(active.unified).on);
    }
    var themeObserver=themeRoot&&typeof MutationObserver==='function'?new MutationObserver(records=>{
      if(records.some(r=>r.attributeName==='data-shell'&&r.oldValue!==themeRoot.getAttribute('data-shell')))displayLayout();
      if(records.some(r=>r.attributeName!=='data-shell'&&r.oldValue!==themeRoot.getAttribute('data-hermes-theme')))syncUnified();
    }):null;
    themeObserver?.observe(themeRoot,{attributes:true,attributeOldValue:true,attributeFilter:['data-hermes-theme','data-shell']});syncUnified();

    // A Hermes theme as the panel's Current family, with this plugin's saved type edits for it.
    function baseDraft(theme,mode){const d=preset('Current',readScale(),mode);
      if(currentType?.theme===theme){d.readingLayout=okumaDuzeni.normalize(currentType.layout);if(currentType.explicit)d.typeLayout=currentType.explicit;else delete d.typeLayout;for(const s of ['light','dark'])if(hex(currentType.bold?.[s]))d[s]={textRoles:{label:currentType.bold[s]}};}return d;}
    // The Desktop theme list has names, not palettes. Keep the host colors with the look that displaced them.
    let lastNative;
    function observeNative(ui){
      if(!ui?.theme?.colors||ui.themeName.startsWith('okuma-temasi-'))return;
      const name=ui.themeName,side=ui.resolvedMode;
      lastNative={...(lastNative?.name===name?lastNative:{}),name,...(ui.theme.darkColors?{dark:ui.theme.darkColors}:{}),[side]:ui.theme.colors};
    }
    function nativeFor(name){return lastNative?.name===name?lastNative:applied?.native?.name===name?applied.native:undefined;}
    // Register each inverse before attempting its step; some hosts silently drop storage writes.
    const absent=Symbol('missing'),pendingStores=new Map(),get=k=>storage.get(k,absent);
    // A refused compensation is not a new baseline. Preserve the old value until a user retry,
    // but never overwrite a value another writer changed in the meantime.
    const priorValue=(k,fallback)=>{const actual=get(k),pending=pendingStores.get(k),v=pending&&stableJSON(actual)===stableJSON(pending.seen)?pending.old:actual;return v===absent?fallback:v;};
    function transaction(run,report,finish){
      const undo=[];
      const step=(key,apply,revert)=>{undo.push([key,revert]);if(apply()===false)throw Error(key);};
      const put=(k,v)=>{if(v===absent)storage.remove(k);else storage.set(k,v);if(stableJSON(get(k))!==stableJSON(v))throw Error(k);};
      for(const [k,{old,seen}] of pendingStores)try{if(stableJSON(get(k))===stableJSON(seen))put(k,old);pendingStores.delete(k);}catch{report([...pendingStores.keys()]);return false;}
      const store=(k,v)=>{const old=get(k);step(k,()=>put(k,v===undefined?absent:v),()=>{if(stableJSON(get(k))!==stableJSON(old))try{put(k,old);}catch(e){pendingStores.set(k,{old,seen:get(k)});throw e;}});};
      function rollback(error){const failed=error?.lookUnconfirmed?['kayitlar']:[];for(const [key,back] of undo.reverse())try{if(back()===false)failed.push(key);}catch{failed.push(key);}
        report(failed);return false;}
      try{run(store,step);return finish?finish().then(()=>true,rollback):true;}catch(e){return rollback(e);}
    }
    const part=k=>uiText(({kayitlar:'Theme records','palette-bank':'Palette bank',duzen:'Layout',uygulanan:'Applied theme',geri:'Restore point','current-type':'Typography','saved-look':'Saved look','custom-colors':'Custom colors','theme registration':'Theme registration',theme:'Theme',scale:'Text scale',mode:'Appearance mode','previous theme':'Previous theme'})[k]??k);
    const failureText=(t,failed)=>failed.length?t('partialSave')+': '+failed.map(k=>`${k} (${part(k)})`).join(', '):t('notSaved');
    function changeType(step,type){const old=currentType,show=v=>{currentType=v;displayType(v);displayDefaultWidth();};step('current-type',()=>show(type),()=>show(old));}
    function changeHost(store,step,ui,curr,goal){
      if(goal.theme!==curr.theme){const select=n=>typeof requestTheme==='function'?requestTheme(n):ui.setTheme(n);step('theme',()=>select(goal.theme),()=>select(curr.theme));}
      if(goal.scale!==curr.scale)changeScale(store,step,goal.scale);
      if(goal.mode!==curr.mode)step('mode',()=>ui.setMode(goal.mode),()=>ui.setMode(curr.mode));
    }
    let lastMode='system';
    // Layout groups: one setting and one rule set for every theme, Hermes' own included.
    const layoutId=nameOf('duzen');let appliedLayout=normalizeLayout(storage.get('duzen',null));
    function displayLayout(){const doc=globalThis.document;if(!doc?.head)return;const old=doc.getElementById(layoutId);if(!readingOn){old?.remove();return;}ownSheet(doc,layoutId,appLayoutCSS(appliedLayout,doc.documentElement?.dataset?.shell==='portal'));}
    displayLayout();
    var detach=[];
    function stopHelpers(){
      let failure;
      for(const stop of detach.splice(0))try{stop();}catch(e){failure??=e;}
      if(failure)throw failure;
    }
    function attachAll(){
      // Keep each disposer as soon as its helper starts, including on a settings restart.
      const doc=globalThis.document;
      try{
        detach.push(attachCompressionMeter(host,ctx));
        detach.push(duzen.attach(doc,text=>host.composer?.insertText?.(null,text) ?? false,()=>appliedLayout,host.state,
          message=>host.notify?.({kind:'error',title:'Readmorph',message})));
        detach.push(tabloKod.attach(doc,()=>appliedLayout));
        detach.push(renkEkleri.attach(doc,()=>!!doc?.documentElement?.dataset?.hermesTheme?.startsWith('okuma-temasi-')));
      }catch(e){stopHelpers();throw e;}
    }
    if(readingOn)attachAll();
    // The page helpers read the Layout switches below; a save that changes one of them starts the helpers afresh.
    const scanKeys=['smallImages','roundedRoomy','messageBubble','tableCopy','wideTables'];
    function restartHelpers(was,now){if(!readingOn||!scanKeys.some(k=>Boolean(was?.[k])!==Boolean(now?.[k])))return;stopHelpers();attachAll();}
    // Every page effect follows readingOn: the style sheets come back from what is stored, the DOM helpers start again.
    function setEffects(on,theme){readingOn=on;if(!on)stopFirst();displayScale(scaleRecord());displayType(currentType);displayDefaultWidth();displayPalette();displayLayout();stopHelpers();if(on)attachAll();syncUnified(theme);}
    // A fresh install starts on Calm. Hermes may not have painted its own theme yet, so wait for it: that name is what Restore returns to.
    const firstFamily=()=>!appearanceProtected()&&firstRunFamily(k=>storage.get(k,null));
    let firstStopped=false,cancelFirst;
    var stopFirst=()=>{firstStopped=true;cancelFirst?.();};
    function storageChanged(){if(readingOn&&appearanceProtected())setEffects(false);}
    globalThis.window?.addEventListener('storage',storageChanged);
    if(!applied&&typeof requestTheme==='function'&&firstFamily()){
      const later=(fn,ms)=>{if(ctx.setTimeout){const cancel=ctx.setTimeout(fn,ms);cancelFirst=typeof cancel==='function'?cancel:null;}
        else{const id=globalThis.setTimeout?.(fn,ms);cancelFirst=()=>globalThis.clearTimeout?.(id);}};
      // Once the root exists only its theme attribute matters. Old hosts without observers keep one cancellable timer.
      const waitChange=fn=>{const root=globalThis.document?.documentElement;
        if(!root||typeof MutationObserver!=='function'){later(fn,1000);return;}
        const observer=new MutationObserver(()=>{observer.disconnect();fn();});
        observer.observe(root,{attributes:true,attributeFilter:['data-hermes-theme']});cancelFirst=()=>observer.disconnect();};
      const themeNow=()=>globalThis.document?.documentElement?.dataset?.hermesTheme;
      let refusals=0;
      const start=()=>{if(firstStopped||!readingOn||applied)return;
        const family=firstFamily(),theme=themeNow();if(!family)return;if(!theme){waitChange(start);return;}
        const size=readScale(),scale=scales.has(size)?size:100,mode=lastMode,before={theme,mode,scale},last={...before,theme:nameOf('a')};
        const entry={slot:'a',draft:preset(family,scale,mode),builtIn:true,native:nativeFor(theme)},ledger={before,last};
        // Only a fresh store reaches this point. Verify both records before requesting a visible change.
        const matches=(key,value)=>JSON.stringify(storage.get(key,null))===JSON.stringify(value);
        let remove,accepted=false;
        try{storage.set('geri',ledger);if(!matches('geri',ledger))return;
          storage.set('uygulanan',entry);if(!matches('uygulanan',entry))return;
          remove=publish('a',entry.draft);accepted=requestTheme(last.theme);
        }catch{return;}finally{if(!accepted){remove?.();if(!appearanceProtected()){if(matches('uygulanan',entry))storage.remove('uygulanan');if(matches('geri',ledger))storage.remove('geri');}}}
        if(!accepted){if(++refusals<=40)later(start,250);return;}applied=entry;removeApplied=remove;
        // Desktop accepts the request before React paints it. Do not announce a look that never appeared.
        const confirm=()=>{if(firstStopped||!readingOn||applied!==entry)return;
          if(themeNow()!==last.theme){if(themeNow()===before.theme)waitChange(confirm);return;}
          if(matches('geri',ledger)&&matches('uygulanan',entry))try{host.notify?.({kind:'info',placement:'default',title:'Readmorph',message:uiText('{0} theme applied. To undo, open Settings ▸ Plugins ▸ Readmorph and press Restore defaults.',themeLabel(family))});}catch{}};
        confirm();};
      later(start,300);}
    // Unsaved edits per saved theme; session only, stored records stay as they are until Save.
    const lookDrafts=new Map();
    // Themes that left the list (Pastel, Moss) and were open in this session: each keeps its own card. Nothing is stored for it.
    const seenRetired=new Set();
    var mainScroll=0,deleteTimer,undoTimer,savedTimer,customColors=storage.get('custom-colors',null);
    if(customColors&&(!familyNames.includes(customColors.family)||shapeProblem({...graphite(),family:customColors.family,light:customColors.light,dark:customColors.dark})))customColors=null;
    // A stored Hermes base that is not a full pair of palettes is dropped, as a damaged Custom record is above.
    if(customColors?.hermesBase!=null&&shapeProblem({...graphite(),family:customColors.family,light:customColors.hermesBase.light,dark:customColors.hermesBase.dark}))customColors={...customColors,hermesBase:null};

    // Store only palette differences; older hosts still read the complete applied and named records.
    const readPaletteBank=()=>Object.fromEntries(Object.entries(storage.get('palette-bank',{})??{}).filter(([f,p])=>themeNames.includes(f)&&p?.light&&p?.dark&&!shapeProblem({...preset(f),light:p.light,dark:p.dark})));
    function Page() {
      const t=useShortText('okuma-temasi');
      const [short,showShortState]=useState({enabled:null,busy:true,error:null});
      useEffect(()=>{shortListeners.add(showShortState);if(shortState.busy)showShortState(shortState);else void syncShort();return ()=>shortListeners.delete(showShortState);},[]);
      const appearance = useTheme();observeNative(appearance);lastMode=appearance.mode;
      const [,setScale] = useState(readScale);
      const scale=readScale();
      const [editedScale,setEditedScale]=useState(null);
      const nativeSaved=(theme,mode)=>({...baseDraft(theme,mode),...(currentType?.theme===theme&&currentType.unified?{unified:currentType.unified}:{})});
      const initial = () => applied && appearance.themeName===nameOf(applied.slot)
        ? {...applied.draft,scale:readScale(),mode:appearance.mode} : nativeSaved(appearance.themeName,appearance.mode);
      const [draft,set] = useState(initial),[bank,setBank]=useState(readPaletteBank);
      const [fontEdit,setFontEdit]=useState(null),[fontDraft,setFontDraft]=useState(''),[armed,setArmed]=useState(null),[undo,setUndo]=useState(null),[hermesBase,setHermesBase]=useState(null),[pinCustom,setPinCustom]=useState(false);
      const [colorKey,setColorKey]=useState(null),[pickState,setPickState]=useState(null),[hexDraft,setHexDraft]=useState(null);
      const [naming,setNaming]=useState(false),[sideFlash,setSideFlash]=useState(0);
      const [tab,setTab]=useState('Themes'),[layoutDraft,setLayoutDraft]=useState(appliedLayout),[orphan,setOrphan]=useState(null);
      const [editedType,setEditedType]=useState(false),[editedMode,setEditedMode]=useState(false);
      const [folds,setFolds]=useState({}),[colorFormat,setColorFormat]=useState('HEX'),[opacityDraft,setOpacityDraft]=useState(null),[previousColor,setPreviousColor]=useState('');
      const fold=(name,...children)=>h('details',{key:name,className:'rt-fold',open:!!folds[name]},h('summary',{onClick:e=>{e.preventDefault();setFolds(f=>({...f,[name]:!f[name]}));}},name,name==='Fonts'?h('small',{},'Body & code'):name==='Colors'?h('small',{},'15 roles'):null),...children);
      const [notice,say] = useState('');
      // Sidebar space savers: applied and stored when switched, apart from the draft (Save and Discard do not touch them).
      const [extras,showExtras]=useState(sidebarExtras);
      const changeExtras=(key,on)=>{try{showExtras(setSidebarExtras(key,on));say('');}catch{say('Not saved');}};
      // "Saved" leaves the status line after 1.5 seconds; any notice that came after it stays.
      const saySaved=()=>{say('Saved');globalThis.clearTimeout?.(savedTimer);savedTimer=globalThis.setTimeout?.(()=>say(n=>n==='Saved'?'':n),1500);};
      const [title,setTitle]=useState(''),[fallback,setFallback]=useState('');
      const [store,setStore]=useState(()=>({...readRecords([]),loading:true})),[saving,setSaving]=useState(false);
      const showRecords=showLookSnapshot;
      const findLook=(d,rows=store.rows)=>{const identity=storage.get('saved-look',null);
        if(typeof identity?.id==='string'&&identity.theme===appearance.themeName){const hits=rows.filter(r=>r.id===identity.id);return hits.length===1?hits[0].name:null;}
        const hits=rows.filter(r=>lookState(r.draft)===lookState(d));return hits.length===1?hits[0].name:null;};
      const [activeLook,setActiveLook]=useState(()=>findLook(draft));
      useEffect(()=>{let live=true;lookStore.read().then(s=>{if(live){const records=showRecords(s);setStore(records);setActiveLook(findLook(draft,records.rows));}},()=>{if(live)setStore({...readRecords([]),unavailable:true});});return ()=>{live=false;};},[]);
      const now=()=>({theme:appearance.themeName,mode:appearance.mode,scale:readScale()});
      // New never overwrites: a taken name becomes "Name (2)". Damaged rows stay in storage untouched.
      function createLook(){if(naming?.conflict){renameConflict(naming.conflict);return;}commitLook(null,true);}
      function restoreState(){const ledger=priorValue('geri',null),curr=now(),names=appearance.availableThemes.map(t=>t.name);
        return {ledger,curr,target:{...curr,...restorable(curr,ledger,names)},missing:!!ledger&&ledger.last?.theme===curr.theme&&!names.includes(ledger.before?.theme)};}
      const {ledger,target}=restoreState();
      const baseline=appearance.availableThemes.find(t=>t.name===target.theme);
      function restoreOwned({ledger,curr,target,missing}){
        if(!transaction((store,step)=>{
          if(ledger)store('geri',undefined);
          if(currentType)store('current-type',undefined);
          changeHost(store,step,appearance,curr,target);
          if(currentType)changeType(step,null);
        },reportFailure))return false;
        syncUnified(target.theme);setFallback(missing?'select':'');say(missing?'Your previous theme is no longer available. Choose another from the list.':'');return true;
      }
      // On/Off acts at once, apart from the draft and Save. Off: Hermes gets its own theme, mode and size back and every page rule goes; nothing stored is deleted.
      // On picks up where Off left: geri.off marks that Off took the applied look off the screen, so only then does On put it back.
      const [,redrawReading]=useState(0),readingEnabled=readingOn;
      function toggleReading(){return lockedAppearance(()=>{
        const previous=readingOn,on=!previous,curr=now(),ledger=storage.get('geri',null),slot=applied?nameOf(applied.slot):null,ownTheme=t=>t.startsWith('okuma-temasi-');let next=curr,newLedger;
        if(on&&ledger?.off&&slot&&appearanceOK(ledger.last)){next={theme:slot,mode:ledger.last.mode,scale:ledger.last.scale};
          // What Hermes shows now is what the next Off or Restore returns to: the user may have changed it while Off.
          newLedger={before:appearanceOK(curr)&&!ownTheme(curr.theme)?curr:ledger.before,last:next};}
        else if(!on&&ledger&&slot&&curr.theme===slot&&curr.theme===ledger.last?.theme){next={...curr,...restorable(curr,ledger,appearance.availableThemes.map(t=>t.name))};newLedger={...ledger,off:true};}
        if(!transaction((put,step)=>{if(newLedger)put('geri',newLedger);put('etkin',on);step('etkin',()=>setEffects(on,next.theme),()=>setEffects(previous,curr.theme));changeHost(put,step,appearance,curr,supported?next:{...next,scale:curr.scale});},reportFailure))return;
        // Off with one of this plugin's themes still on screen (no earlier Hermes theme known, or it is gone): the user picks a Hermes theme.
        const stuck=!on&&ownTheme(next.theme);setFallback(stuck?'select':'');
        // An untouched draft follows the look now on screen; edits stay for Save.
        if(!dirty){const d=next.theme===slot?{...applied.draft,mode:next.mode,scale:next.scale}:nativeSaved(next.theme,next.mode);set(d);setEditedType(false);setEditedMode(false);setEditedScale(null);setActiveLook(findLook(d));setHermesBase(null);setPinCustom(false);}
        say(stuck?'Your previous theme is no longer available. Choose another from the list.':'');redrawReading(n=>n+1);
      });}
      // Save would bring the look back while Off; the words match the status line's alert rule (cannot).
      const offSave=()=>{if(readingOn)return false;say('Readmorph is off, so Save cannot apply changes. Turn it on first.');return true;};

      useEffect(()=>supported ? settings.subscribe('chatTextScale',setScale) : undefined,[]);
      // Size the work area to the settings scroller so the page never scrolls outside: the preview and the settings column each scroll on their own.
      useEffect(()=>{
        const doc=globalThis.document,panel=doc?.querySelector?.('.rt-panel');if(!panel||typeof ResizeObserver!=='function')return;
        let scroller=panel.parentElement;while(scroller&&scroller!==doc.body&&!/auto|scroll/.test(getComputedStyle(scroller).overflowY))scroller=scroller.parentElement;
        if(!scroller||scroller===doc.body)return;
        // The settings scrollport ends above the window bottom. Measure from the unscrolled top of the work area (header and tabs above it may wrap), leaving 16px below.
        const fit=()=>{const work=panel.querySelector(':scope > .rt-work');if(!work)return;
          const origin=work.getBoundingClientRect().top+scroller.scrollTop;
          const bottom=scroller.getBoundingClientRect().top+scroller.clientTop+scroller.clientHeight;
          const height=Math.max(240,Math.floor(bottom-origin)-16)+'px';
          if(panel.style.getPropertyValue('--rt-work-h')!==height)panel.style.setProperty('--rt-work-h',height);};
        fit();const watch=new ResizeObserver(fit);watch.observe(scroller);watch.observe(panel);
        return ()=>watch.disconnect();
      },[]);
      const change = (k,v) => {if(k==='unified'){try{v=normalizeUnified(v);}catch{say('Not saved');return;}}
        set(d=>{const next={...d,[k]:v};if(k==='unified'&&!Object.keys(v).length)delete next.unified;return next;});say('');};
      const family = draft.family || 'Graphite', current=family==='Current';
      const withCurrent=(b)=>{if(!themeNames.includes(family)||activeLook||hermesBase)return b;const n={...b};if(samePalette(draft,preset(family)))delete n[family];else n[family]={light:draft.light,dark:draft.dark};return n;};
      const rememberPalette=()=>{const n=withCurrent(bank);setBank(n);return n;};
      const resetPalette = f => {const {light,dark}=rememberPalette()[f]??preset(f);set(d=>{const {typeLayout,...rest}=d;return {...rest,family:f,light,dark,...(f==='Clarity'?{readingLayout:okumaDuzeni.normalize({...rest.readingLayout,...clarityReading})}:{})};});setHermesBase(null);setPinCustom(false);setActiveLook(null);say('');};
      const changeLayout=(k,v)=>{setEditedType(true);say('');set(d=>{const next={...d,readingLayout:{...d.readingLayout,[k]:v}};if(d.family==='Current'&&layoutFlags[k])next.typeLayout={...d.typeLayout,[layoutFlags[k]]:true};return next;});};
      const percent=editedScale??scale;
      const mode=current?target.mode:editedMode?draft.mode:appearance.mode;
      const nativeMode=target.mode==='system'?(appearance.mode==='system'?appearance.resolvedMode:globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light'):target.mode;
      const side=current?nativeMode:(mode==='system'?appearance.resolvedMode:mode);
      const tokensFor=s=>nativeFor(target.theme)?.[s]??(baseline?.colors?(s==='dark'?{...baseline.colors,...baseline.darkColors}:baseline.colors):undefined);
      const liveColors=tokensFor(side);
      const previewColor=(selector,property)=>{const node=root?.querySelector(`#rt-preview:not([data-rt-saved]) ${selector}`);return node?cssHex(globalThis.getComputedStyle(node)[property]):null;};
      const currentInks=current?Object.fromEntries(['light','dark'].filter(s=>draft[s]).map(s=>[s,draft[s].textRoles?.label])):{};
      const surfacesFor=s=>{const tokens=tokensFor(s);if(!hex(tokens?.background)||!hex(tokens?.card)||globalThis.document?.documentElement?.hasAttribute('data-hermes-glass'))return [];
        return [chatGround({bg:tokens.background}),codeCardBg({bg:tokens.background,surface:tokens.card})];};
      const shapeBad=!!shapeProblem(draft);
      const hardToRead=shapeBad?[]:current?Object.entries(currentInks).filter(([s,c])=>hex(c)&&surfacesFor(s).some(bg=>contrast(c,bg)<4.5)).map(([s])=>s+':label')
        :['light','dark'].flatMap(s=>[...new Set(Array.from(repairChecks(draft,s,layoutDraft).values(),c=>s+':'+c.edit))]);
      const entryProblem=pickerDraftProblem(colorKey,hexDraft,opacityDraft);
      const appearanceUnsafe=appearanceProtected();
      const blocker=appearanceUnsafe?(uiText('Themes')==='Temalar'?'Görünüm kaydı okunamıyor veya başka bir pencerede değişti. Kayıt korunuyor.':'Appearance data is unreadable or changed in another window. The record is protected.'):entryProblem?uiText(entryProblem):!scales.has(percent)?uiText('Invalid chat scale or appearance mode.'):shapeProblem(draft,false,uiText);
      // A keyboard Save disables its own button and the panel is inert until the write settles, so the effect hands focus on once the panel is usable.
      // The browser can still report the disabled Save as active for a frame; it is released first so the hand-off sees focus as nowhere.
      const [handoff,setHandoff]=useState(null);
      useEffect(()=>{if(handoff&&!saving&&!store.loading){setHandoff(null);const a=document.activeElement;if(a?.matches(':disabled'))a.blur();refocus(handoff);}},[handoff,saving,store.loading]);
      const saveChanges=async e=>{const keys=byKeys(e),k=colorKey,ok=await commitLook(look);if(ok&&k)closeColor();
        if(keys)setHandoff(ok&&k?`[data-role="${k}"]`:tab==='Themes'?'.rt-tile[aria-pressed=true], .rt-panel .rt-add':'[role=tab][aria-selected=true]');
        else refocus('.rt-tile[aria-pressed=true], .rt-panel .rt-add');};
      // Each step keeps its inverse until the last read-back and host change succeed.
      // If the host also refuses compensation, name the unconfirmed pieces instead of claiming a rollback.
      const reportFailure=failed=>say(failed.length?failureText(t,failed):'Not saved');
      function lockedAppearance(fn){return lookStore.lock(()=>{if(appearanceProtected())throw Error('stale');return fn();}).catch(()=>{reportFailure([]);return false;});}
      function saveGroup(run,records=true){
        if(!records)return lockedAppearance(()=>{let written=false;return transaction((put,step)=>run((k,v)=>{put(k,v);written=true;},step),reportFailure)&&written;});
        setSaving(true);
        return lookStore.lock(async()=>{const before=await lookStore.read();if(appearanceProtected()||!lookStore.matches(before,store.snapshot))throw Error('stale');let next;
          // Publish the list last: no other host failure can trigger a list rollback.
          return transaction((put,step)=>run((k,v)=>{if(k==='kayitlar')next=v;else put(k,v);},step,before.raw),reportFailure,
            async()=>{const result=await lookStore.write(before,next);setStore(showRecords(result));});
        }).catch(()=>{reportFailure([]);return false;}).finally(()=>setSaving(false));
      }
      async function commitLook(entry,creating=false){
        if(!supported||blocker||offSave())return false;
        const next={...draft,mode,scale:percent},changeTheme=themeDirty||creating,curr=now();
        let newRows,record,newApplied,remove,type=currentType,goal={...curr},reason='';
        if(changeTheme){if(applyProblem(draft))reason=t('contrastReason');else if(current&&restoreState().missing)reason=t('missingReason');
          else if(current&&editedType&&!globalThis.document?.head)reason=t('typeReason');}
        globalThis.clearTimeout?.(undoTimer);setUndo(null);
        if(reason&&!entry&&!creating){say(t('notApplied')+': '+reason);return false;}
        const editsList=!!((entry&&(changeTheme||layoutDirty))||creating);
        const ok=await saveGroup((store,step,raw)=>{
          if(editsList){
            if(creating){const res=saveRecord(raw.map(r=>({name:cleanName(r?.name)})),title,next);if(res.error||res.collision)throw Error('name');record={...res.rows.at(-1),layout:layoutDraft,id:globalThis.crypto.randomUUID()};newRows=[...raw,record];}
            else {const at=recordAt(raw,entry.name);if(at<0||entry.id!==raw[at].id||cleanName(raw[at].name)!==entry.name||lookState(readDraft(raw[at].draft))!==lookState(entry.draft))throw Error('stale');
              record={...raw[at],id:entry.id||globalThis.crypto.randomUUID(),draft:next,layout:layoutDraft};newRows=raw.slice();newRows[at]=record;}
            store('kayitlar',newRows);if(creating)return;}
          if(!creating&&!reason){const n=withCurrent(bank);if(stableJSON(n)!==stableJSON(readPaletteBank()))store('palette-bank',n);}
          if(reason)return; // A valid named draft can be kept even when the host cannot display it.
          if(layoutDirty)store('duzen',layoutDraft);
          if(!changeTheme){if(layoutDirty)showLayout();return;}
          function showLayout(){const before=appliedLayout;const next=layoutDraft;step('duzen',()=>{appliedLayout=next;displayLayout();restartHelpers(before,next);},()=>{appliedLayout=before;displayLayout();restartHelpers(next,before);});}
          if(current){const switching=curr.theme!==target.theme;goal={...(switching?target:curr),scale:percent};
            const beforeScale=appearanceOK(ledger?.before)&&curr.scale===ledger.last?.scale?ledger.before.scale:curr.scale;
            if(switching||editedScale!==null){if(beforeScale!==percent)store('geri',{before:{...goal,scale:beforeScale},last:goal});else if(ledger)store('geri',undefined);}
            if(editedType||stableJSON(currentType?.theme===goal.theme?currentType.unified:undefined)!==stableJSON(next.unified)){
              const bold=Object.fromEntries(['light','dark'].filter(s=>draft[s]).map(s=>[s,draft[s].textRoles?.label]));
              type=okumaDuzeni.css(':scope',draft.readingLayout,draft.typeLayout||true)||Object.keys(bold).length||next.unified?{theme:goal.theme,layout:draft.readingLayout,bold,...(draft.typeLayout?{explicit:draft.typeLayout}:{}),...(next.unified?{unified:next.unified}:{})}:null;store('current-type',type??undefined);}
          }else{const slot=applied?.slot==='a'?'b':'a',inheritedType=baseline?.typography??(applied&&curr.theme===nameOf(applied.slot)?applied.inheritedType:undefined);
            newApplied={slot,draft:next,inheritedType,builtIn:!creating&&selected===family,native:nativeFor(target.theme)};goal={theme:nameOf(slot),mode,scale:percent};
            store('geri',{before:{...curr,...restorable(curr,ledger)},last:goal});store('uygulanan',newApplied);
            type=null;}
          if(record)store('saved-look',{theme:goal.theme,id:record.id});else if(storage.get('saved-look',null))store('saved-look',undefined);
          if(customDraft&&!creating)store('custom-colors',customDraft);
          if(newApplied)step('theme registration',()=>{remove=publish(newApplied.slot,next,newApplied.inheritedType);},()=>remove?.());
          if(goal.theme!==curr.theme)step('theme',()=>appearance.setTheme(goal.theme),()=>appearance.setTheme(curr.theme));
          if(goal.scale!==curr.scale)changeScale(store,step,goal.scale);
          if(goal.mode!==curr.mode)step('mode',()=>appearance.setMode(goal.mode),()=>appearance.setMode(curr.mode));
          if(currentType!==type){if(newApplied)store('current-type',undefined);changeType(step,type);}
          if(layoutDirty)showLayout();
          if(newApplied&&removeApplied){const old=applied;step('previous theme',()=>removeApplied(),()=>{removeApplied=publish(old.slot,old.draft,old.inheritedType);});}
        },editsList);
        if(!ok){syncUnified(curr.theme);return false;}
        if(!creating)setBank(readPaletteBank());
        if(newRows){lookDrafts.delete(entry?.name);setActiveLook(cleanName(record.name));if(creating){setNaming(false);setTitle('');setHermesBase(null);setPinCustom(false);afterPaint(()=>focusIn('#savedList .rt-tile[aria-pressed=true]'));saySaved();return true;}}
        if(reason){say(t('savedBut')+': '+reason);return false;}
        if(newApplied){applied=newApplied;removeApplied=remove;}
        if(changeTheme)syncUnified(goal.theme);
        if(changeTheme&&customDraft&&!creating){customColors=customDraft;setPendingCustom(null);}
        setEditedType(false);setEditedMode(false);setEditedScale(null);setFallback('');saySaved();return true;
      }
      const layout=draft.readingLayout;
      const rememberLook=()=>{if(!look)return;if(lookEdited)lookDrafts.set(look.name,{...draft,mode,scale:percent});else lookDrafts.delete(look.name);};
      const openLook=r=>{rememberPalette();if(r.layout)setLayoutDraft(r.layout);const d=lookDrafts.get(r.name)??r.draft;set({...d});setEditedScale(d.scale!==readScale()?d.scale:null);setEditedType(true);setEditedMode(true);setActiveLook(r.name);setHermesBase(null);setPinCustom(false);setTitle('');setNaming(false);};
      // Back to what the desktop shows: the applied look, or Hermes' own theme.
      const toApplied=rows=>{const d=initial();set(d);setEditedType(false);setEditedMode(false);setEditedScale(null);setActiveLook(findLook(d,rows));setHermesBase(null);setPinCustom(false);};
      const discard=()=>{if(colorKey)closeColor();setBank(readPaletteBank());setPendingCustom(null);setFontEdit(null);setTitle('');setNaming(false);setLayoutDraft(appliedLayout);refocus('.rt-tile[aria-pressed=true], .rt-panel .rt-add');
        if(look&&lookEdited){lookDrafts.delete(look.name);openLook(look);say('');return;}
        toApplied(store.rows);say('');};
      const inheritedLine=baseline?.typography?.lineHeight??1.5;
      const look=activeLook?store.rows.find(r=>r.name===activeLook):null,lookEdited=!!look&&lookState({...draft,mode,scale:percent})!==lookState(look.draft);
      const layoutDirty=JSON.stringify(layoutDraft)!==JSON.stringify(appliedLayout);
      const pendingFontReset=fontEdit!==null&&!fontDraft.trim()&&layout[fontEdit]!=='keep';
      const saved=initial(),themeDirty=lookEdited||JSON.stringify({...draft,mode,scale:percent})!==JSON.stringify({...saved,scale}),dirty=pendingFontReset||themeDirty||layoutDirty||stableJSON(bank)!==stableJSON(readPaletteBank())||(colorKey&&(hexDraft!==null||opacityDraft!==null));
      const line=Number(layout.lineHeight||inheritedLine);

      const roleColor=k=>{
        if(current)return (k==='label'&&draft[side]?.textRoles?.label)||liveColors?.[liveToken[k]]||`var(--dt-${liveToken[k].replace(/[A-Z]/g,c=>'-'+c.toLowerCase())})`;
        const p=draft[side];if(isTextRole(k))return p.textRoles[k];
        return p[k]??{highlight:highlightColor(p),sidebar:sidebarTone(p),tableLine:tableLineColor(p,side==='dark'&&fixedGraphite(draft,side)),tableStripe:stripeColor(p),selection:p.accent,focus:p.accent,error:colors(p).destructive}[k];
      };
      const hermesPalette=s=>{const g=preset('Graphite')[s],t=tokensFor(s)??{},pick=(k,f)=>hex(t[k])?t[k].toUpperCase():f,bold=draft[s]?.textRoles?.label;
        return {bg:pick('background',g.bg),surface:pick('card',g.surface),text:pick('foreground',g.text),muted:pick('mutedForeground',g.muted),accent:pick('primary',g.accent),textRoles:{heading:pick('foreground',g.textRoles.heading),label:hex(bold)?bold:pick('foreground',g.textRoles.label),link:pick('primary',g.textRoles.link),inlineCode:pick('foreground',g.textRoles.inlineCode)}};};
      const hermesColors=()=>({light:hermesPalette('light'),dark:hermesPalette('dark')});
      // Custom needs a stored family; Graphite stays valid in older versions and is never shown as a card.
      const toCustom=(d,colors)=>{const {typeLayout,...rest}=d;return {...rest,family:'Graphite',...colors};};
      const backToHermes=d=>({...baseDraft(target.theme,target.mode),readingLayout:d.readingLayout,...(d.unified?{unified:d.unified}:{}),...(hermesBase.typeLayout?{typeLayout:hermesBase.typeLayout}:{})});
      const [colorEdits,setColorEdits]=useState(0);
      const commit=fn=>{say('');setPinCustom(false);set(d=>{const next=fn(d);return hermesBase&&samePalette(next,hermesBase)?backToHermes(next):next;});setColorEdits(n=>n+1);};
      const setColor=(k,v)=>{
        if(current&&k==='label'){say('');setEditedType(true);set(d=>({...d,[side]:{textRoles:{label:v}}}));return;}
        const colors=current?hermesColors():null;if(colors)setHermesBase({...colors,typeLayout:draft.typeLayout});
        commit(d0=>{const d=d0.family==='Current'?toCustom(d0,colors??hermesColors()):d0;return isTextRole(k)?{...d,[side]:{...d[side],textRoles:{...d[side].textRoles,[k]:v}}}:{...d,[side]:{...d[side],[k]:v}};});
      };
      // The picker is a page of its own in the panel; the settings page gets its scroll position back when the picker closes.
      const openColor=k=>{setOpacityDraft(null);setPreviousColor(roleColor(k));afterPaint(()=>{const chat=document.querySelector('.rt-panel #rt-preview:not([data-rt-saved]) .chat'),node=chat?.querySelector(({sidebar:'.attachment',tableLine:'table',tableStripe:'tbody',text:'p',muted:'.details',heading:'h2',label:'p b',link:'a',inlineCode:'p code',surface:'pre',highlight:'.preview-note',selection:'.rt-ex-sel',error:'.rt-ex-err'})[k]??'h2');if(node){const a=chat.getBoundingClientRect(),b=node.getBoundingClientRect();if(b.top<a.top||b.bottom>a.bottom)chat.scrollTop+=b.top-a.top-24;}});if(!colorKey){mainScroll=panelBody()?.scrollTop??0;afterPaint(()=>{const body=panelBody();if(body)body.scrollTop=0;});}setColorKey(k);setHexDraft(null);};
      const closeColor=()=>{const k=colorKey;setColorKey(null);setHexDraft(null);
        // Focus goes back to the color's button only while it is nowhere: a field the user reached in the meantime keeps it.
        afterPaint(()=>{const body=panelBody();if(body)body.scrollTop=mainScroll;const a=document.activeElement;if(!a||a===document.body||!a.isConnected)body?.querySelector(`[data-role="${k}"]`)?.focus({preventScroll:true});});};
      const repair=(sides,only)=>{const next={...draft};let remaining=false;
        for(const s of sides){next[s]=fixPalette(draft[s],only,family,s,draft,layoutDraft);
          remaining||=Array.from(repairChecks(next,s,layoutDraft).values()).some(c=>relevantCheck(c,only));}
        if(sides.some(s=>next[s]!==draft[s]))commit(()=>next);
        const warning='Auto-fix cannot clear every contrast check; adjust the text or surface color.';
        if(remaining)panelTR[warning]='Otomatik düzeltmeden sonra düşük kontrast kaldı; metin veya zemin rengini değiştirin.';
        say(remaining?warning:'');};
      const fixAll=e=>{say('');if(current){setEditedType(true);set(d=>{const n={...d};for(const s of ['light','dark'])if(hex(d[s]?.textRoles?.label))n[s]={textRoles:{label:fixInkOn(d[s].textRoles.label,surfacesFor(s))}};return n;});}
        else repair(['light','dark']);
        // Fix all leaves the page once every check passes; a keyboard press then lands on the first color it was offered for.
        if(byKeys(e))refocus(`[data-role="${(hardToRead.find(x=>x.startsWith(side+':'))??hardToRead[0])?.split(':')[1]}"]`);};

      const onPreset=!current&&!look&&samePalette(draft,preset(family));
      // A deleted theme that is still applied keeps showing its colors but belongs to no card, so it never becomes Custom.
      if(!look&&retiredThemes.includes(family))seenRetired.add(family);
      // A theme that is being named is the selected one; its changes stay on its own card and never become Custom colors.
      const selected=naming?'new':pinCustom?'Custom':look?'look:'+look.name:current?null:onPreset&&(themeTiles.some(t=>t[0]===family)||seenRetired.has(family))?family:orphan===paletteKey(draft)?null:'Custom';
      // Open the selected My colors card with its remembered palette, without applying it or resetting typography.
      useEffect(()=>{if(selected!=='Custom'||!customColors||samePalette(draft,customColors))return;
        const {family,light,dark,hermesBase}=customColors;setPinCustom(true);setHermesBase(hermesBase??null);
        set(d=>({...d,family,light,dark}));},[]);
      const customDraft=selected==='Custom'&&!current?{family,light:draft.light,dark:draft.dark,hermesBase}:null;
      const [pendingCustom,setPendingCustom]=useState(null);
      const cardColors=pendingCustom??customColors??customDraft;
      useEffect(()=>{if(colorEdits&&customDraft)setPendingCustom(customDraft);},[colorEdits]);
      // Each card shows three of the theme's colors as dots (background, text, accent) above its name; the frame marks the selected one.
      const disarm=()=>{globalThis.clearTimeout?.(deleteTimer);setArmed(null);};
      const canRestore=supported&&!appearanceUnsafe&&(!!ledger||!!currentType);
      // Restore runs after the More menu's confirmation; for at least 10 s Undo puts back the theme, mode, size, type edits and the open draft. Saved themes are never touched.
      function pressRestore(){if(!canRestore)return;return lockedAppearance(()=>{
        const state=restoreState(),snap={at:state.curr,after:state.target,ledger:state.ledger,type:currentType,fallback,ui:[draft,editedType,editedMode,editedScale,activeLook,colorKey,hermesBase,pinCustom]};
        if(!restoreOwned(state))return;disarm();rememberLook();set(baseDraft(state.target.theme,state.target.mode));setEditedType(false);setEditedMode(false);setEditedScale(null);setActiveLook(null);setColorKey(null);setHermesBase(null);setPinCustom(false);setFontEdit(null);
        // V6.12: 10 s, and never while the focus is on Undo itself (it waits until the focus leaves).
        globalThis.clearTimeout?.(undoTimer);setUndo(snap);const expire=()=>{if(globalThis.document?.activeElement?.classList?.contains('rt-undo')){undoTimer=globalThis.setTimeout?.(expire,2000);return;}setUndo(null);};undoTimer=globalThis.setTimeout?.(expire,10000);
        // Undo is at the far end of the panel; keyboard users get there at once, and back to Restore when it goes.
        afterPaint(()=>focusIn('.rt-undo'));});}
      function undoRestore(){const s=undo;if(!s)return;return lockedAppearance(()=>{globalThis.clearTimeout?.(undoTimer);const curr=now(),goal={...curr};
        for(const k of ['theme','mode','scale'])if(curr[k]===s.after[k])goal[k]=s.at[k];
        if(!transaction((store,step)=>{
          for(const [key,value] of [['geri',s.ledger],['current-type',s.type]])if(value){if(storage.get(key,null)!==null)throw Error(key);store(key,value);}
          changeHost(store,step,appearance,curr,goal);if(s.type)changeType(step,s.type);
        },reportFailure))return;
        syncUnified(goal.theme);setUndo(null);
        const [d,type,mode,size,active,key,base,pin]=s.ui;set(d);setEditedType(type);setEditedMode(mode);setEditedScale(size);setActiveLook(active);setColorKey(key);setHermesBase(base);setPinCustom(pin);setFallback(s.fallback);say('');afterPaint(()=>focusIn('.rt-restore'));});}
      async function pressDelete(name){
        globalThis.clearTimeout?.(deleteTimer);
        if(armed!==name){setArmed(name);deleteTimer=globalThis.setTimeout?.(()=>setArmed(null),3000);return;}
        setArmed(null);let before,at,raw;
        if(!await saveGroup((store,step,list)=>{before=list;at=recordAt(before,name);const row=before?.[at];
          if(at<0||row.id!==look?.id||cleanName(row.name)!==name||lookState(readDraft(row.draft))!==lookState(look.draft))throw Error('stale');
          raw=removeRecord(before,name);store('kayitlar',raw);}))return;
        // Undo puts back the stored record itself at its own place and the panel as it was. The applied theme is never touched by a delete, so it is still applied after Undo.
        const snap={deleted:{name,at,entry:before[at],kept:lookDrafts.get(name),after:raw},ui:[draft,editedType,editedMode,editedScale,activeLook,colorKey,orphan]};
        lookDrafts.delete(name);
        // Custom keeps its own colors: the panel returns to the applied look instead of adopting the deleted one.
        if(activeLook===name){setOrphan(look?paletteKey(look.draft):null);setColorKey(null);toApplied(readRecords(raw).rows);}
        say('');globalThis.clearTimeout?.(undoTimer);
        if(at<0){setUndo(null);refocus('.rt-tile[aria-pressed=true], .rt-panel .rt-add');return;}
        // The delete is already stored: when the 5 s run out or the panel closes, it simply stays. Focus goes to Undo, and on to the selected card when Undo goes (as for Restore).
        setUndo(snap);undoTimer=globalThis.setTimeout?.(()=>{const onUndo=globalThis.document?.activeElement?.classList?.contains('rt-undo');setUndo(null);if(onUndo)afterPaint(()=>focusIn('.rt-tile[aria-pressed=true], .rt-panel .rt-add'));},5000);
        afterPaint(()=>focusIn('.rt-undo'));
      }
      async function undoDelete(){const s=undo?.deleted;if(!s)return;let next;
        if(!await saveGroup((store,step,list)=>{if(stableJSON(list)!==stableJSON(s.after))throw Error('stale');next=[...list.slice(0,s.at),s.entry,...list.slice(s.at)];store('kayitlar',next);}))return;
        globalThis.clearTimeout?.(undoTimer);setUndo(null);
        if(s.kept)lookDrafts.set(s.name,s.kept);
        const [d,type,mode,size,active,key,orph]=undo.ui;set(d);setEditedType(type);setEditedMode(mode);setEditedScale(size);setActiveLook(active);setColorKey(key);setOrphan(orph);say('');
        afterPaint(()=>focusIn('.rt-tile[aria-pressed=true], .rt-panel .rt-add'));
      }
      // Two presses, as for a delete. Only rows no version can read leave storage (removeDamaged).
      async function pressRemoveDamaged(){
        globalThis.clearTimeout?.(deleteTimer);
        if(armed!==DAMAGED){setArmed(DAMAGED);deleteTimer=globalThis.setTimeout?.(()=>setArmed(null),3000);return;}
        setArmed(null);
        // An open delete Undo would put its record back at a place this shifts, so that delete becomes final first.
        if(undo?.deleted){globalThis.clearTimeout?.(undoTimer);setUndo(null);}
        if(!await saveGroup((store,step,raw)=>store('kayitlar',removeDamaged(raw))))return;
        refocus('.rt-tile[aria-pressed=true], .rt-panel .rt-add');
      }
      const pickCustom=()=>{rememberLook();say('');setActiveLook(null);setPinCustom(true);
        const c=cardColors;setHermesBase(c.hermesBase??null);set(d=>{const {typeLayout,...rest}=d;return {...rest,family:c.family,light:c.light,dark:c.dark};});};
      // Two rows of presets, then retired and custom themes before New.
      const paletteName=store.rows.some(r=>r.name==='Custom')?'Custom (palette)':'Custom';
      const taken=(raw,name,at)=>raw.some((r,i)=>i!==at&&sameName(cleanName(r?.name),name));
      async function renameConflict(c){let next;const name=cleanName(title);
        if(!await saveGroup((store,step,raw)=>{if(!name||stableJSON(raw[c.at])!==stableJSON(c.raw)||taken(raw,name,c.at))throw Error('stale');
          next=raw.slice();next[c.at]={...raw[c.at],name};store('kayitlar',next);}))return;
        setNaming(false);setTitle('');saySaved();}
      const duplicate=!!naming&&!!store.snapshot&&taken(store.snapshot.raw,cleanName(title),naming.conflict?.at);
      const nameReady=!!cleanName(title)&&!duplicate&&(naming?.conflict||(!shapeBad&&scales.has(percent)));

      const section=(text,after)=>h('div',{className:'sectionhead'},typeof text==='string'?uiText(text):text,after);
      const seg=(label,value,opts,choose,disabledReason)=>h('div',{className:'seg',role:'group','aria-label':uiText(label),'aria-describedby':disabledReason||undefined},opts.map(([v,text,,desc])=>h('button',{key:v,type:'button',className:value===v?'active':'','aria-pressed':value===v,'aria-label':typeof text==='string'?undefined:uiText(desc),title:desc&&uiText(desc),disabled:!!disabledReason,onClick:disabledReason?undefined:()=>choose(v)},typeof text==='string'?uiText(text):text)));
      // hint: optional small line under the label; without it the row is the label and the control, as before. hintId names it for aria-describedby.
      // A switch row is one native label, so the text and empty space activate the same control.
      const setting=(label,control,hint,hintId,isSwitch=false)=>{
        const text=typeof label==='string'?uiText(label):label;
        return h(isSwitch?'label':'div',{className:'setting'},
          hint?h('span',{className:'rt-setting-label'},text,h('small',{className:'rt-setting-hint',id:hintId},typeof hint==='string'?uiText(hint):hint)):text,control);
      };
      // reset ({label,disabled,run}): the group's own reset, an icon right after the summary (never inside it), so it shows only while the group is open.
      const group=(spec,open,...children)=>{const {id,label,reset}=typeof spec==='string'?{label:spec}:spec,key=id??(tab+label),shown=folds[key]??open;return h('details',{key,id,className:'rt-v9-fold'+(reset?' rt-has-reset':''),open:shown},h('summary',{onClick:e=>{e.preventDefault();setFolds(f=>({...f,[key]:!(f[key]??open)}));}},uiText(label),icon('chevronRight',{size:12,className:'rt-caret'})),
        reset&&iconButton({icon:'reset',size:'xs',key:'reset',label:reset.label,className:'rt-fold-reset',disabled:reset.disabled,onClick:reset.run}),...children);};
      const range=(label,value,min,max,step,unit,update,disabled=false,resolve=n=>n)=>{
        const lang=panelLocale(),formatted=value.toLocaleString(lang),id='rt-range-'+label.replace(/\s+/g,'-');
        const commit=e=>{const input=e.target,n=input.valueAsNumber;
          const next=!Number.isFinite(n)||n===value?value:resolve(+Math.min(max,Math.max(min,min+Math.round((n-min)/step)*step)).toFixed(2));
          input.value=next;if(next!==value)update(next);
        };
        const Field=sdkKit().Input,shown=step<1&&h('span',{className:'localized-number','aria-hidden':true},formatted),unitText=unit&&h('span',{className:'unit',id:id+'-unit'},unit);
        // Never remounted, so Enter commits and the keyboard stays here; the field takes the stored value only when that changes, which keeps a draft through unrelated renders.
        const field={ref:node=>{if(node&&node.rtValue!==value)node.value=node.rtValue=value;},type:'number',lang,disabled,min,max,step,defaultValue:value,'aria-label':uiText('{0} value',uiText(label)),'aria-describedby':unit?id+'-unit':undefined,onBlur:commit,onKeyDown:e=>{if(e.key==='Enter')commit(e);}};
        return h('div',{className:'range'},h('div',{className:'labels'},h('label',{htmlFor:id},uiText(label)),h('div',{className:'numeric'},
          // SDK field: the locale-formatted value shows in the suffix beside the unit while the raw digits stay transparent.
          ...(Field?[h(Field,{...field,size:'sm',suffix:(shown||unitText)&&h('span',{className:'rt-suffix'},shown,unitText)})]:[h('input',field),shown,unitText]))),
          h('input',{id,type:'range',disabled,'aria-label':uiText(label),'aria-valuetext':formatted+(unit??''),min,max,step,value,style:{'--fill':(max>min?100*(value-min)/(max-min):0)+'%'},onChange:e=>update(resolve(+e.target.value))}));
      };
      const font=(key,label,opts)=>{
        const value=layout[key],display=opts.find(([v])=>v===value)?.[1]??okumaDuzeni.customFontName(value)??retiredCodeFonts[value]??'Default';
        const open=fontEdit===key,id='rt-font-'+key,storedText=value==='keep'?'':display,text=open?fontDraft:storedText,at=opts.findIndex(([,s])=>s.toLowerCase()===(text||'Default').toLowerCase());
        // Said only when there is something to say: a chosen font the system does not have.
        const missing=value!=='keep'&&value!=='system'&&value!=='serif'&&!fontExists(display);
        const begin=()=>{if(!open){setFontDraft(storedText);setFontEdit(key);}};
        const finish=raw=>{const s=cleanFontName(raw).trim(),v=s===storedText?value:opts.find(([,n])=>n.toLowerCase()===s.toLowerCase())?.[0]??(s?'custom:'+s:'keep');if(v!==value)changeLayout(key,v);setFontEdit(null);};
        return h('div',{},setting(h('label',{htmlFor:id},uiText(label)),h('div',{className:'font-picker'},h(sdkKit().Input||'input',{id,className:'font-name',...(sdkKit().Input?{size:'sm'}:{}),role:'combobox','aria-autocomplete':'list','aria-expanded':open,'aria-controls':open?id+'-list':undefined,'aria-activedescendant':open&&at>=0?id+'-'+at:undefined,'aria-describedby':missing?id+'-status':undefined,autoComplete:'off',placeholder:uiText('Select or type'),title:uiText('Select or type'),value:text,
          onFocus:begin,onClick:begin,onChange:e=>{setFontDraft(cleanFontName(e.target.value));setFontEdit(key);},onBlur:e=>{if(open)finish(e.target.value);},onKeyDown:e=>{
            if(e.nativeEvent?.isComposing)return;
            if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setFontEdit(key);const [v,n]=opts[e.key==='ArrowDown'?(at+1)%opts.length:(at<=0?opts.length-1:at-1)];setFontDraft(v==='keep'?'':n);}
            else if(open&&e.key==='Enter'){e.preventDefault();finish(text);}else if(open&&e.key==='Escape'){e.preventDefault();e.stopPropagation();setFontEdit(null);}
          }}),open&&h('div',{id:id+'-list',className:'font-options',role:'listbox','aria-label':uiText(label)},opts.map(([v,n],i)=>h('div',{key:v,id:id+'-'+i,role:'option','aria-selected':at===i,onMouseDown:e=>e.preventDefault(),onClick:()=>finish(v==='keep'?'':n)},v==='keep'?uiText('Default'):n))))),missing&&h('p',{id:id+'-status',className:'hint font-status'},uiText('Font not detected · fallback may be used')));
      };
      const nameForm=naming&&h('form',{key:'name',className:'look-name','aria-label':naming.conflict?t('rename'):uiText('New theme'),onSubmit:e=>{e.preventDefault();if(nameReady)createLook();},onKeyDown:e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();stopNaming();}}},
        h(sdkKit().Input||'input',{id:'rt-new-name',autoFocus:true,maxLength:24,...(sdkKit().Input?{size:'sm'}:{}),placeholder:uiText('Theme name'),'aria-label':uiText('New theme name'),'aria-invalid':duplicate,'aria-describedby':duplicate?'rt-name-error':undefined,value:title,onChange:e=>setTitle(e.target.value)}),
        sdkButton({type:'submit',className:'rt-secondary',variant:'outline',disabled:!nameReady,children:naming.conflict?t('rename'):uiText('Create')}),button('Cancel',()=>stopNaming(),false,undefined,'ghost'),
        duplicate?h('small',{role:'alert',id:'rt-name-error'},t('conflict')):notice==='Not saved'&&h('small',{role:'alert'},t('notSaved')));
      // The notice and its Remove have a row of their own under the title, so Restore defaults is never squeezed; the row is there only while damage is.
      const removeArmed=armed===DAMAGED,removeLabel=removeArmed?uiText('Press again to remove damaged records'):uiText('Remove damaged records');
      const damagedRow=store.unavailable?h('p',{role:'alert'},uiText('Saved themes are unavailable. Reopen settings after checking your backup.')):store.damaged&&h('div',{className:'rt-damaged'},h('small',{role:'status',className:'rt-warn rt-skipped',title:uiText('Damaged records were skipped. Valid records were kept.')},uiText('⚠ Damaged records skipped'),h('span',{style:{position:'absolute',width:1,height:1,overflow:'hidden',clip:'rect(0 0 0 0)',whiteSpace:'nowrap'}},uiText('. Valid records were kept.'))),
        store.snapshot&&hasDamaged(store.snapshot.raw)&&withTip(removeLabel,h('button',{type:'button',className:'rt-removebad','data-armed':removeArmed,'aria-label':removeLabel,...tipProps(removeLabel),onClick:pressRemoveDamaged,onPointerLeave:disarm,onBlur:disarm},uiText('Remove'))));
      const conflictRows=store.conflicts.map(c=>h('div',{key:c.at,className:'rt-damaged'},h('span',{},t('conflict')+': '+c.name),naming?.conflict===c?nameForm:button(t('rename'),()=>{say('');setNaming({conflict:c});setTitle(c.name);})));
      // Current-family cards always represent the original theme, even while editing a different palette.
      const swatch=(p,on,name)=>{
        const original=p?null:tokensFor(nativeMode);
        const bg=p?.bg??original?.background,known=hex(bg);
        const dots=['heading','link','inlineCode'].map(k=>p?p.textRoles[k]:original?.[liveToken[k]]);
        const ink=known?legibleInk(bg):null,neutral=ink==='#FFFFFF'?'#EEEEF0':'#202125';
        const style={background:known?bg:'var(--rt-field-bg)',color:known?(contrast(neutral,bg)>=4.5?neutral:ink):'var(--rt-text)'};
        if(on&&known){
          const brand=appearance.theme?.colors?.primary;
          const accent=hex(brand)?brand:(ink==='#FFFFFF'?'#A4C5F5':'#345E99');
          style['--rt-card-mark']=[accent,mixHex(accent,ink,.35),mixHex(accent,ink,.7),ink].find(c=>contrast(c,bg)>=3);
        }
        return h('span',{key:'swatch',className:'swatch','aria-hidden':true,style},
          h('strong',{},name),on&&h('span',{className:'rt-check'},icon('check',{size:14})),
          known&&dots.every(hex)&&h('span',{key:'dots',className:'rt-dots'},dots.map((color,i)=>h('b',{key:i,style:{background:color}}))));
      };
      const tile=(id,name,d,click)=>{const on=selected===id;return h('button',{key:id,type:'button',className:'theme rt-tile'+(on?' active':''),'aria-pressed':on,'aria-label':name,onClick:click},swatch(d.family==='Current'?null:d[side],on,name));};
      const native=()=>{rememberPalette();rememberLook();const base=baseDraft(target.theme,target.mode);set({...base,readingLayout:draft.readingLayout,...(draft.unified?{unified:draft.unified}:{})});setActiveLook(null);setPinCustom(false);setHermesBase(null);setEditedType(stableJSON(base.readingLayout)!==stableJSON(draft.readingLayout));say('');};
      // Monitor/Sun/Moon sit at the right of the Themes title row (the shell draws it); the lock reason shares that row, so neither state adds or removes a line.
      // Locked segments stay focusable (aria-disabled) so keyboard and tooltip users still meet the reason.
      const modeIcons={system:'monitor',light:'sun',dark:'moon'};
      // One short visible line; the full reason is the tooltip and, via the hidden span, the group's description.
      const themeMode=()=>{const tr=panelLocale()==='tr',originalNote=current?(tr?'Özgün temanın görünüm modunu Hermes belirler.':'Hermes controls the mode for its original theme.'):'';
        return [h('span',{key:'label',className:'rt-mode-label','aria-hidden':true},uiText('Appearance')),h('p',{key:'note',id:'rt-original-mode',className:'hint rt-mode-hint',title:originalNote||undefined},current?[h('span',{key:'short','aria-hidden':true},tr?'Modu Hermes belirler':'Mode set by Hermes'),h('span',{key:'full',className:'rt-sr'},originalNote)]:''),
          h('div',{key:'mode',role:'group',className:'rt-mode-seg','aria-label':uiText('Appearance mode'),'aria-describedby':current?'rt-original-mode':undefined},
            Object.keys(modePaths).map(v=>{const name=uiText(v[0].toUpperCase()+v.slice(1));return withTip(name,h('button',{key:v,type:'button',className:'rt-mode-option','aria-label':name,...tipProps(name),'aria-pressed':mode===v,'aria-disabled':current||undefined,onClick:current?undefined:()=>{setEditedMode(true);change('mode',v);}},icon(modeIcons[v],{size:14})),v);}))];};
      // files: the shell passes a maker for the theme-file actions (Import, Export and the import review), which join the My themes heading row.
      const themes=files=>{
        const open=store.rows.find(r=>look?.name===r.name),deleteArmed=!!open&&armed===open.name,deleteLabel=open?uiText(deleteArmed?'Press again to delete {0}':'Delete {0}',open.name):uiText('Delete theme');
        // Hermes original and eight presets are one 3×3 block. A retired theme (Pastel, Moss, Contrast) shows in the row block
        // below only while it is the selected theme, so the selection is never invisible. Custom is the first card of My themes.
        const main=themeTiles,more=[...seenRetired].map(v=>tile(v,v,{...preset(v),...bank[v]},()=>{rememberLook();resetPalette(v);}));
        return h('div',{className:'rt-view rt-themes-view'},
        h('div',{className:'themes rt-tiles'},
          sdkButton({key:'native',className:'native-theme','aria-pressed':current&&selected===null,'aria-label':uiText('Hermes original'),onClick:native,children:[swatch(null,current&&selected===null,uiText('Hermes original'))]}),
          main.map(([v,n])=>tile(v,n,{...preset(v),...bank[v]},()=>{rememberLook();resetPalette(v);}))),
        more.length>0&&h('div',{className:'themes rt-tiles rt-tiles-more'},more),damagedRow,conflictRows,
        // My themes: one heading row. Delete (only while a personal theme is open; first in the group, so nothing after it moves), then Import and
        // Export, then New. The import review opens under the heading (the heading row wraps). While a new theme is named, the name form takes the row.
        h('div',{className:'inline-looks'},section('My themes',(make=>files?files(make):make.nameForm||h('div',{className:'rt-look-actions'},make.before,make.after))({nameForm:naming&&!naming.conflict?nameForm:null,
            before:open&&iconButton({key:'delete',icon:'trash',label:deleteLabel,size:'xs',className:'delete-theme'+(deleteArmed?' rt-armed':''),disabled:!!naming,onClick:()=>pressDelete(open.name)}),
            after:[iconButton({key:'new',icon:'plus',label:'New theme',size:'xs',id:'saveLook',className:'new-theme rt-add',disabled:store.unavailable||store.loading,onClick:()=>{setNaming({draft,editedScale,editedType,editedMode,activeLook,hermesBase,pinCustom});setTitle('');}}),
              h('span',{key:'status',role:'status',className:'rt-sr'},deleteArmed?deleteLabel:'')]})),
          h('div',{id:'savedList'},cardColors&&h('div',{key:'custom-palette',className:'personal-card'},tile('Custom',uiText(paletteName),cardColors,pickCustom)),store.rows.map(r=>h('div',{key:r.id,className:'personal-card'},tile('look:'+r.name,r.name,look?.name===r.name?draft:lookDrafts.get(r.name)??r.draft,()=>{rememberLook();openLook(r);say('');}))))))};
      const basePx=textBasePx(),pxStep=basePx===14 ? .1 : .05;
      const toPx=scale=>+(Math.round(scale*basePx/100/pxStep)*pxStep).toFixed(2);
      const defaultPx=toPx(110).toLocaleString(panelLocale());
      const typography=()=>h('div',{className:'rt-typography'},
        font('bodyFont','Body font',bodyFonts),
        range('Text size',toPx(percent),toPx(80),toPx(175),pxStep,'px',v=>setEditedScale(scaleFromPx(v,basePx))),
        // Keep the default action in place when the slider moves.
        h('div',{className:'setting rt-size-hint'},h('span',{'aria-hidden':true}),h('div',{className:'rt-size-hint-body'},h('span',{className:'rt-setting-hint',id:'rt-hint-recommend'},uiText('Hermes default')),sdkButton({label:uiText('Use {0} px',defaultPx),className:'rt-recommend rt-text-action','aria-describedby':'rt-hint-recommend',disabled:percent===110,onClick:e=>{const size=e?.currentTarget?.closest?.('.setting')?.previousElementSibling?.querySelector?.('input,button');setEditedScale(110);size?.focus?.();}}))),
        range('Line height',line,Math.min(1.2,line),Math.max(2.2,line),.05,'×',v=>changeLayout('lineHeight',v)),
        range('Paragraph gap',layout.paragraphEm,Math.min(.5,layout.paragraphEm),Math.max(1.5,layout.paragraphEm),.05,'em',v=>changeLayout('paragraphEm',v)),
        setting('Reading width',api.ui.segment({label:'Reading width',sizing:'content',value:layout.lineWidthCh,options:lineWidths.map(([value,label,,description])=>({value,label,description})),onChange:v=>changeLayout('lineWidthCh',v)})),
        // V6.12: Code is a fold (closed until opened; Search opens it to reach a code setting).
        h('div',{className:'rt-type-code'},api.ui.group({id:'type-code',label:'Code',children:[font('codeFont','Code font',codeFonts),
          range('Code size',layout.codeSize,Math.min(75,layout.codeSize),125,5,'%',v=>changeLayout('codeSize',v)),
          api.ui.switch({label:'Ligatures',checked:layout.ligatures==='on',onChange:on=>changeLayout('ligatures',on?'on':'off')})]})));
      // Category reset for the title: the fields on this tab back to the model defaults, in the draft only. Text size is Hermes' own scale, not a model field, so it stays.
      const typeKeys=['bodyFont','lineHeight','paragraphEm','lineWidthCh','codeFont','codeSize','ligatures'];
      const typographyReset=()=>({label:'Reset typography',disabled:current||typeKeys.every(k=>okumaDuzeni.normalize(layout)[k]===okumaDuzeni.defaults[k]),
        run:()=>{setEditedType(true);say('');setFontEdit(null);set(d=>({...d,readingLayout:{...d.readingLayout,...Object.fromEntries(typeKeys.map(k=>[k,okumaDuzeni.defaults[k]]))}}));}});
      // CO-01: a role's value, read-only, at the row end (11px quiet mono). Not part of the button's name, which stays the role (search, assistive technology); the tooltip keeps the value.
      const roleValueText=value=>/^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value??'')&&h('span',{className:'rt-role-hex','aria-hidden':true},value.toUpperCase());
      const paletteBase=hermesBase??look?.draft??(current?null:preset(family));
      // V6.12: which palette the roles edit (the light or the dark one) is said first.
      const colorsView=()=>h('div',{className:'rt-colors'},setting('Palette',h('span',{className:'rt-palette-side','data-side':side},uiText(side==='dark'?'Dark':'Light'))),roleGroups.map(([title,a,b])=>h('section',{className:'color-group',key:title,'aria-labelledby':'rt-colors-'+a},section(h('h3',{id:'rt-colors-'+a},uiText(title))),
        h('div',{className:'rolegrid'},allRoles.slice(a,b).map(([k,n])=>{const tip=uiText(n)+' · '+roleColor(k);return withTip(tip,h('button',{type:'button',className:'role',key:k,'data-role':k,...tipProps(tip),onClick:()=>openColor(k)},h('span',{className:'color-dot','aria-hidden':true,style:{background:roleColor(k)}}),h('span',{className:'rt-role-name'},uiText(n))),k);})))),
        !current&&setting('Code colors',api.ui.segment({label:'Code colors',value:draft.codeColors===false?'hermes':'theme',options:[{value:'theme',label:'Theme'},{value:'hermes',label:'Hermes'}],onChange:v=>set(d=>{const {codeColors,...rest}=d;return v==='hermes'?{...rest,codeColors:false}:rest;})})),
        current&&h('div',{className:'readability'},uiText('Native colors. Bold is editable.')));
      // Category reset for the title: every role back to the selected theme's preset color on this side, like each role's Restore preset color. Draft only.
      const colorsReset=()=>{const keys=allRoles.map(([k])=>k),own=(o,k)=>isTextRole(k)?o?.[side]?.textRoles?.[k]:o?.[side]?.[k];
        return {label:'Reset colors',disabled:current||!paletteBase||keys.every(k=>own(draft,k)===own(paletteBase,k)),
          run:()=>{say('');setHexDraft(null);setOpacityDraft(null);commit(d=>{const q={...d[side],textRoles:{...d[side].textRoles}};
            for(const k of keys){const b=own(paletteBase,k);if(isTextRole(k))q.textRoles[k]=b;else if(b===undefined)delete q[k];else q[k]=b;}return {...d,[side]:q};});}};};
      const layoutView=ui=>h(unifiedLayoutControls,{h,t,ui,draft,change,current,layout,changeLayout,
        layoutDraft,setLayoutDraft,layoutDirty,say,
        // LA-07: the saved look's Codex style keeps its switch in place after it is turned off in the draft.
        codexSaved:typeof saved!=='undefined'&&saved?.codexStyle===true,
        });
      const pickerView=()=>{
        const k=colorKey,name=allRoles.find(r=>r[0]===k)[1],stored=roleColor(k),color=rgbaColor(stored)?stored:(cssHex(stored)??previewColor('.chat b','color')??'#808080');
        const alpha=alphaByte(color),opacity=Math.round(alpha/255*100),editableAlpha=!current&&alphaRole(k);
        const update=value=>{setHexDraft(null);setOpacityDraft(null);if(value.toUpperCase()!==stored.toUpperCase())setColor(k,value);};
        const scaleKey=side+k,hsv=pickState?.key===scaleKey&&pickState.hex===color?pickState:toHsv(color,pickState?.h);
        const pick=next=>{const value=colorWithAlpha(fromHsv(next),alpha);setPickState({...next,key:scaleKey,hex:value});update(value);};
        const onHex=e=>setHexDraft(e.target.value);
        const leaveHex=()=>{if(hexDraft!==null){const v=colorText(hexDraft,true);if(roleHex(k,v))update(v);}};
        const hexError=pickerDraftProblem(k,hexDraft,null),invalid=!!hexError,opacityError=pickerDraftProblem(k,null,opacityDraft);
        const changeOpacity=raw=>{if(!validOpacity(raw))return;update(colorWithAlpha(color,Math.round(Number(raw)/100*255)));};
        const info=current&&k!=='label',surfaces=current?surfacesFor(side):[];
        // Original is owned by Hermes. Only report a known text ink on known opaque surfaces.
        const pair=!current?previewWorstPair(draft,side,typeof layoutDraft==='undefined'?undefined:layoutDraft,k):
          hex(stored)&&['text','muted','heading','label','link','inlineCode','error'].includes(k)?surfaces.map((bg,i)=>({ink:k,bg:i?'surface':'bg',ratio:contrast(stored,bg)})).sort((a,b)=>a.ratio-b.ratio)[0]:null;
        const ratio=invalid||opacityError||previewSystemColors(draft)?NaN:pair?.ratio??NaN;
        const bad=info?ratio<4.5:(!current&&k!=='tableLine'&&ratio<4.5)||hardToRead.includes(side+':'+k)||(!current&&['bg','surface'].includes(k)&&hardToRead.some(x=>x.startsWith(side+':')));
        const measured=Number.isFinite(ratio),hint=k==='tableLine'?uiText('Decorative line · no minimum'):ratio<4.5?uiText('Minimum 4.5:1')+' · '+uiText('Hard to read'):'';
        // Fix leaves the picker once the color passes; a keyboard press then lands on the field that shows the repaired value.
        const fixHere=e=>{say('');setHexDraft(null);if(current){setEditedType(true);set(d=>({...d,[side]:{textRoles:{label:fixInkOn(color,surfacesFor(side))}}}));}else repair([side],k);if(byKeys(e))refocus('#picker .hexrow input');};
        const baseValue=paletteBase?(isTextRole(k)?paletteBase[side]?.textRoles?.[k]:paletteBase[side]?.[k]):undefined;
        const atBase=current?(k!=='label'||!hex(draft[side]?.textRoles?.label)):(isTextRole(k)?draft[side].textRoles[k]:draft[side][k])===baseValue;
        const resetColor=()=>{say('');setHexDraft(null);setOpacityDraft(null);if(current){setEditedType(true);set(d=>{const n={...d};delete n[side];return n;});return;}
          commit(d=>{const q={...d[side],textRoles:{...d[side].textRoles}};if(isTextRole(k))q.textRoles[k]=baseValue;else if(baseValue===undefined)delete q[k];else q[k]=baseValue;return {...d,[side]:q};});};

        // An open format list closes itself first and marks the key handled.
        const backOnEscape=e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();e.stopPropagation();closeColor();}};
        // CO-06: one 28px sample split in two (previous | current) at the start of the value row; each half keeps its name and value as text.
        const half=(id,label,value)=>h('span',{id,className:'rt-checker',role:'img','aria-label':uiText(label)+': '+value,style:{'--overlay':value}});
        const sample=h('span',{className:'rt-split-swatch',title:uiText('Previous color')+' · '+uiText('Current color')},half('previousSwatch','Previous color',previousColor),half('currentSwatch','Current color',stored));
        const shownColor=rgbaColor(stored)?formatColor(stored,colorFormat):stored;

        const copy=async()=>{try{await navigator.clipboard.writeText(shownColor);}catch{say('Copy unavailable');}};
        // Back keeps a plain title: it takes focus on open, where a focus tooltip would pop up every time.
        return h('div',{className:'popover open',id:'picker',role:'region','aria-label':uiText('Color editor'),onKeyDown:backOnEscape},
          // CO-05: one header row, '‹ Colors / Role': Back (arrow and the quiet tab name) takes focus on open, the role name, its reset at the row end.
          section(h('span',{className:'rt-crumb'},h('span',{className:'rt-crumb-sep','aria-hidden':true},'/'),h('span',{id:'roleName'},uiText(name))),[sdkButton({key:'back',id:'closePicker',autoFocus:true,className:'rt-crumb-back','aria-label':uiText('Back to colors'),title:uiText('Back to colors'),onClick:closeColor,children:[icon('chevronLeft',{size:16,key:'i'}),h('span',{key:'t','aria-hidden':true},uiText('Colors'))]}),iconButton({key:'reset',id:'resetRole',icon:'reset',label:'Restore preset color',size:'xs',disabled:info||atBase,onClick:resetColor})]),
          !info&&h('div',{className:'picker-area'},colorPlane(color,hsv,pick)),
          !info&&colorHue(hsv,pick),
          editableAlpha&&h('div',{className:'opacity-row'},h('span',{},uiText('Opacity')),h('div',{className:'opacity-strip rt-checker',style:{'--overlay':color.slice(0,7)}},h('input',{type:'range','aria-label':uiText('Opacity'),'aria-valuetext':opacity+'%',min:0,max:100,value:opacity,onChange:e=>changeOpacity(e.target.value)})),
            colorField({type:'number','aria-label':uiText('Opacity (%)'),'aria-invalid':!!opacityError,'aria-describedby':opacityError?'opacityError':undefined,min:0,max:100,step:'any',value:opacityDraft??opacity,onChange:e=>setOpacityDraft(e.target.value),onBlur:()=>changeOpacity(opacityDraft),onKeyDown:e=>{if(e.key==='Enter')changeOpacity(opacityDraft);}}),'%'),
          editableAlpha&&opacityError&&h('p',{id:'opacityError',role:'alert',tabIndex:0},uiText(opacityError)),
          info&&h('p',{className:'hint'},uiText('Native colors · Bold is editable')),
          h('div',{className:'hexrow',role:'group','aria-labelledby':'roleName'},sample,
            colorFormatList(colorFormat,f=>{setColorFormat(f);setHexDraft(null);},!rgbaColor(stored)&&info),
            h('span',{className:'rt-code'},colorField({'aria-label':uiText(colorFormat+' color'),spellCheck:false,readOnly:info,maxLength:96,'aria-invalid':invalid,'aria-describedby':invalid?'hexError':undefined,value:hexDraft??(info?shownColor:formatColor(color,colorFormat)),onChange:onHex,onBlur:leaveHex,onKeyDown:e=>{if(e.key==='Enter')leaveHex();}}),
            colorDrop(alpha,update,say,info),
            iconButton({icon:'copy',label:'Copy color',size:'xs',disabled:!rgbaColor(stored)||invalid,onClick:copy}))),
          invalid&&h('p',{id:'hexError',role:'alert',tabIndex:0},uiText(hexError)),
          // CO-07: the Colors tab's contrast row (pair, then ratio · level or the minimum note); Fix at the row end.
          measured?contrastRow(h,{pair,ratio,fail:k!=='tableLine'&&ratio<4.5,className:'contrast',ratioId:'ratio',noteId:hint?'contrastHint':undefined,
            note:hint?hint+(bad&&editableAlpha&&alpha<255?' '+uiText('Change opacity or the text color.'):''):contrastLevel(ratio),action:bad&&!info&&contrastAction('Fix',fixHere)}):
            h('div',{className:'setting rt-contrast-row contrast'},h('span',{role:'status'},uiText('Contrast unavailable')),bad&&!info&&contrastAction('Fix',fixHere)));
      };
      const fallbackView=()=>h('div',{className:'rt-view'},h('div',{className:'rt-viewhead'},backButton(()=>setFallback('')),h('h2',{},uiText('Choose a theme'))),h('p',{className:'rt-note'},uiText('Your previous theme is no longer available.')),
        api.ui.select({label:'Available Hermes themes',value:'',placeholder:'Choose a theme',options:appearance.availableThemes.filter(t=>!t.name.startsWith('okuma-temasi-')).map(t=>({value:t.name,label:t.label})),onChange:v=>{if(v){appearance.setTheme(v);setFallback('');}}}));

      // Giving up a new theme also takes back what was changed while it was being named, so the theme chosen before is selected again. naming holds the state New was pressed in.
      const stopNaming=()=>{const was=naming;setNaming(false);setTitle('');refocus('.rt-add');if(!was||was.conflict)return;set(was.draft);setEditedScale(was.editedScale);setEditedType(was.editedType);setEditedMode(was.editedMode);setActiveLook(was.activeLook);setHermesBase(was.hermesBase);setPinCustom(was.pinCustom);};
      // Another tab hides the color page, so it closes instead of waiting for an Escape the user cannot see act. An open name field and its selection wait on Themes.
      const goTab=n=>{if(n!==tab){if(fallback)setFallback('');setColorKey(null);setHexDraft(null);setFocusCtx('');const body=panelBody();if(body)body.scrollTop=0;}setTab(n);};
      // V6.4: the compact preview follows the setting in use (code settings show code, Code & tables a table); Colors follows the open role.
      const [focusCtx,setFocusCtx]=useState('');
      const ctxOf=node=>node?.closest?.('.rt-type-code,#layout-code-tables')?'code':node?.closest?.('#layout-chat')?'chat':node?.closest?.('#layout-scrollbar')?'scrollbar':'';
      const followCtx=e=>{const c=ctxOf(e.target);if(c!==focusCtx)setFocusCtx(c);};
      const [root,setRoot]=useState(null),[search,setSearch]=useState(null),[destination,setDestination]=useState(null);
      // V6.12: stacked (narrow panel) the preview comes first in the document as well as on screen, so Tab follows what is seen.
      const [stacked,setStacked]=useState(false);
      useEffect(()=>{if(!root||typeof ResizeObserver==='undefined')return;const o=new ResizeObserver(([e])=>setStacked(e.contentRect.width<=760));o.observe(root);return ()=>o.disconnect();},[root]);
      useEffect(()=>{
        if(!destination||!root)return;
        const {node,label,tab}=destination;
        const target=node?.isConnected?node:searchableSettings(root).find(r=>r.tab===tab&&r.label===label)?.node;
        if(target)revealSetting(target);
        else if(tab==='Layout'&&label===uiText('Reset layout'))root.querySelector('.rt-more')?.click();
        setDestination(null);
      },[destination,root]);

      const unsupported=supported?'':uiText('This version of Hermes does not support chat scaling.');
      const applyWarning=notice.startsWith(t('savedBut')+':'),saveError=notice==='Not saved'||notice.startsWith(t('partialSave')+':');
      const savedNow=notice==='Saved'||saveError||applyWarning||notice.startsWith(t('notApplied')+':');
      const alertNotice=/cannot|no longer|Enter a name/.test(notice)?notice.split(/(?<=\.)\s/)[0]:'';
      // Only states that need attention are shown; an idle panel has an empty status line.
      const restoredNow=!!undo&&!undo.deleted&&!fallback,deletedNow=undo?.deleted?uiText('{0} deleted',undo.deleted.name):'';
      const localBlocker=tab==='Colors'&&!fallback&&entryProblem&&blocker===uiText(entryProblem);
      const statusText=saveError?(notice==='Not saved'?t('notSaved'):notice):blocker&&!localBlocker?blocker:restoredNow?uiText('Restored'):deletedNow||(savedNow||notice==='Copy unavailable'||notice==='Eyedropper unavailable'?uiText(notice):'')||uiText(alertNotice)||unsupported||(dirty?uiText(readingEnabled?'Unsaved changes':'Readmorph is off, so Save cannot apply changes.'):'');
      const displayed=readingEnabled?draft:preset('Current',target.scale,target.mode);
      const sampleClick=e=>{if(e.target.closest('a'))e.preventDefault();const btn=e.target.closest('.copybtn');if(!btn)return;const text=btn.closest('pre,table')?.innerText;if(text)globalThis.navigator?.clipboard?.writeText(text).catch(()=>say('Copy unavailable'));};
      const api={h,t,draft,saved,change,extras,changeExtras,host,ctx,lookStore,store,setStore,showRecords,
        side,openColor,refocus,layoutDraft,appliedLayout,look,mode,percent,scale,appearance,tokensFor,fontFamily:previewFont,inheritedLine,sampleClick,short,
        themes,typography,layoutView,colorsView,pickerView,colorKey,hardToRead,fixAll,typographyReset,colorsReset,current,layout,changeLayout,setLayoutDraft,layoutDirty,say,icon,iconButton,setting,section,ui:nativeControls({h,range,setting,seg,group})};
      const preview=h(unifiedCompareView,{...api,key:'preview',tab,root,dirty,readingEnabled,displayed,nativeMode,previewContext:tab==='Colors'?colorKey||'':focusCtx,nativeMissing:target.theme!==appearance.themeName,busy:saving||store.loading,
        previewMode:readingEnabled?mode:target.mode,previewLayout:readingEnabled?layoutDraft:{},previewScale:readingEnabled?percent:target.scale,
        savedTokensFor:s=>nativeFor(appearance.themeName)?.[s]??(s===appearance.resolvedMode?appearance.theme?.colors:undefined),
        composer:h('div',{className:'composer'},h('span',{className:'rt-cp','aria-hidden':true},icon('plus',{size:16})),h('span',{className:'rt-cp-text'},uiText('Reply to Hermes ')),
          h('span',{className:'rt-cp','aria-hidden':true},h('span',{className:'rt-cp-pick'},'Model'),h('span',{className:'rt-cp-pick'},'Med'),icon(16,'M12 4a3 3 0 0 0-3 3v4a3 3 0 0 0 6 0V7a3 3 0 0 0-3-3z','M6 11a6 6 0 0 0 12 0','M12 17v3')),
          h('span',{className:'send'},icon(14,'M12 19V5m-6 6 6-6 6 6')))});
      // One top row: the title (hidden where Portal draws its own page title), the category tabs, then Search, Restore and the on/off switch (with its visible caption) at the end.
      // A reset without a title belongs beside Search. Keep the same category node for keyboard search and focus.
      const head=h(CategoryHead,{tab,reset:tab==='Layout'?null:categoryReset(api,tab),tools:tab==='Themes'&&!fallback?themeMode():null,folded:tab==='Layout'||tab==='Sidebar'||tab==='Colors'&&!!colorKey&&!fallback});
      const toolbarHead=tab==='Colors'&&!colorKey;
      const header=h('header',{},h('h1',{},'Readmorph'),nativeTabs(tab,goTab),h('span',{className:'spacer'}),h('div',{className:'rt-tools'},toolbarHead&&head,
        iconButton({icon:'search',label:'Search settings',iconSize:16,'aria-haspopup':'dialog',onClick:e=>setSearch(e.currentTarget)}),
        h(RestoreMenu,{layoutReset:tab==='Layout'?layoutCategoryReset(api):null,sidebarReset:tab==='Sidebar'?sidebarCategoryReset(api,api):null,canRestore,onConfirm:pressRestore,short,onShortOff:()=>{if(short?.enabled===true)syncShort(true);},onShortRead:()=>syncShort()}),
        h('span',{className:'rt-enable'},h('span',{className:'rt-enable-caption','aria-hidden':true},uiText('Enabled')),nativeSwitch(h,{label:'Enable Readmorph',checked:readingEnabled,busy:saving||store.loading,onChange:toggleReading}))));
      // Routine states (unsaved, saved, restored) are announced but not shown; problems the user must act on stay visible.
      // V6.12: an unsaved draft is shown too, in the signature's place; a problem still comes first (statusText puts it first).
      const statusShown=!!statusText&&![uiText('Saved'),uiText('Restored'),deletedNow].includes(statusText);
      // The footer closes the settings column, level with the preview's composer: the signature, then a problem the user must act on, then Discard and Save.
      const footer=h('footer',{className:'foot rt-foot'},!statusShown&&h('span',{className:'rt-byline'},'Designed by Kamikodo'),h('span',{className:statusShown?'quiet rt-status':'quiet rt-status rt-visually-hidden',role:'status','aria-live':'polite','aria-atomic':true,tabIndex:saveError||blocker&&statusText===blocker?0:undefined,'data-save-error':saveError||undefined},statusText),
        h('div',{className:'rt-actions'},undo&&button('Undo',undo.deleted?undoDelete:undoRestore,false,'rt-undo','ghost'),button('Discard',discard,!dirty,'rt-discard','ghost'),button('Save',saveChanges,!dirty||!!blocker||!supported||applyWarning||!readingEnabled,'primary','default')));
      const inspector=h('aside',{key:'inspector',className:'inspector rt-side',onFocusCapture:followCtx,onPointerDownCapture:followCtx,onKeyDown:e=>{if(e.key==='Escape'&&colorKey){e.stopPropagation();closeColor();}}},!toolbarHead&&head,
        tabNames.map(n=>h('div',{key:n,id:'rt-pane-'+n,'data-rt-category':n,className:n===tab?'pane active rt-body':'pane',hidden:n!==tab,role:'tabpanel','aria-labelledby':'rt-tab-'+n},
          ...[].concat((n===tab||search)&&(fallback&&n===tab?fallbackView():nativePane(api,n))))),footer);
      return h('section',{ref:setRoot,dir:'ltr','aria-label':uiText('Readmorph settings'),className:'rt-panel','data-rt-kit':sdkKit().Input?'sdk':undefined,inert:saving||store.loading?true:undefined,'aria-busy':saving||store.loading||undefined},
        // The top row runs across the whole panel; settings (first, at the left) and the preview scroll on their own below them.
        // Stacked (narrow panel), the preview is drawn above the settings (CSS order) so a change stays in view.
        h('style',{},v9CSS+hostPanelCSS+v3CSS),header,h('main',{className:'work rt-work'},...(stacked?[preview,inspector]:[inspector,preview])),

        search&&root&&h(NativeDialog,{title:'Search settings',initialFocus:'input',trigger:search,onDismiss:()=>setSearch(null)},h(NativeSettingsSearch,{root,extra:[...tabNames.flatMap(n=>{const r=categoryReset(api,n);return r&&!r.disabled?[{tab:n,label:uiText(r.label)}]:[];}),...(fallback?[]:['Appearance mode','System','Light','Dark'].map(l=>({tab:'Themes',label:uiText(l)})))],pick:(n,label,node)=>{setSearch(null);goTab(n);setDestination({tab:n,label,node});}})));
    }
    // icon: a Codicon name for the Settings ▸ Plugins rail (Hermes shows a plug without it).
    ctx.registerSettingsPage?.({id:'ayarlar',title:'Readmorph',icon:'book',render:()=>h(Page)});
    if(typeof PALETTE_AREA==='string')ctx.register({id:'palette-open',area:PALETTE_AREA,data:{id:'okuma-temasi.open',
      get label(){return uiText('Readmorph: open settings');},keywords:['reading','theme','settings'],run:()=>host.navigate?.('/settings?tab=plugins&plugin=okuma-temasi')}});
    return cleanup;
  }
};
