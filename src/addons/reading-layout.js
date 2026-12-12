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
