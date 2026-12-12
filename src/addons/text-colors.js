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
