'use strict';
// One canonical text for CSS written before and after the V6.4.1 selector rewrite (lists instead of a trailing :is(), * or a
// per-side ::selection rule). Only selector preludes are rewritten; every declaration body stays byte-exact, so a changed value
// or an added/removed rule still shows. Used on BOTH sides of a byte comparison.
//  (a) status chip: `& * {font-size: inherit}` and `& span, & div, ... {font-size: inherit}` -> `CHIP {font-size: inherit}`
//  (b) selection: `<root> [data-chat-surface] ::selection {background:A;color:B}` and `<root> {--rt-sel-bg:A;--rt-sel-ink:B}`
//      -> `SEL(<root>,A,B)`; the merged `... ::selection {background:var(--rt-sel-bg);color:var(--rt-sel-ink)}` line is dropped
//  (c) every other selector list: padding tokens :not([data-rt-never]) / :not(rt-never) removed, :is() lists expanded (cartesian),
//      whitespace collapsed, items sorted and joined with ', '.
const PAD = [':not([data-rt-never])', ':not(rt-never)'];

// Split on commas at paren/bracket depth 0, outside strings.
function topLevel(s) {
  const out = []; let d = 0, q = '', cur = '';
  for (const ch of s) {
    if (q) { if (ch === q) q = ''; cur += ch; continue; }
    if (ch === '"' || ch === "'") q = ch;
    else if (ch === '(' || ch === '[') d++;
    else if (ch === ')' || ch === ']') d--;
    if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch;
  }
  return [...out, cur];
}

// Expand the first depth-0 :is(...) into its items, recursively, until none is left at depth 0.
function expand(sel) {
  let d = 0, q = '';
  for (let i = 0; i < sel.length; i++) {
    const ch = sel[i];
    if (q) { if (ch === q) q = ''; continue; }
    if (ch === '"' || ch === "'") { q = ch; continue; }
    if (!d && sel.startsWith(':is(', i)) {
      let e = i + 4, k = 1;
      for (; e < sel.length && k; e++) { if (sel[e] === '(') k++; else if (sel[e] === ')') k--; }
      const pre = sel.slice(0, i), post = sel.slice(e), inner = sel.slice(i + 4, e - 1);
      return topLevel(inner).flatMap(x => expand(pre + x.trim() + post));
    }
    if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--;
  }
  return [sel];
}

const norm = s => s.replace(/\s+/g, ' ').trim();
function canonSelector(prelude) {
  let s = prelude;
  for (const p of PAD) s = s.split(p).join('');
  return topLevel(s).flatMap(x => expand(norm(x))).map(norm).sort();
}

function canonSelectors(text) {
  let start = 0, q = '', d = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === q) q = ''; continue; }
    if (ch === '/' && text[i + 1] === '*') { const e = text.indexOf('*/', i + 2); i = e < 0 ? text.length : e + 1; start = i + 1; continue; }
    if (ch === '"' || ch === "'") { q = ch; continue; }
    if (ch === '(' || ch === '[') { d++; continue; }
    if (ch === ')' || ch === ']') { d--; continue; }
    if (d) continue;
    if (ch === '}' || ch === ';') { start = i + 1; continue; }
    if (ch !== '{') continue;
    const prelude = text.slice(start, i), lead = prelude.match(/^\s*/)[0], trail = prelude.match(/\s*$/)[0], core = prelude.trim();
    if (core && !core.startsWith('@') && !core.startsWith('<')) {
      const list = canonSelector(core);
      const chip = text.startsWith('{font-size: inherit}', i) && list.every(x => x === '& *' || /^& [a-z]+$/.test(x));
      text = text.slice(0, start) + lead + (chip ? 'CHIP' : list.join(', ')) + trail + text.slice(i);
      i = start + lead.length + (chip ? 4 : list.join(', ').length) + trail.length;
    }
    start = i + 1;
  }
  return text;
}

function canonCSS(text) {
  let s = text;
  // (b) selection, both forms -> SEL(root,A,B); the merged rule line (and the line it adds) dropped.
  s = s.replace(/^[^\n{}]*\[data-chat-surface\] ::selection \{background:var\(--rt-sel-bg\);color:var\(--rt-sel-ink\)\}\n/gm, '');
  // When both sides are fixed Graphite the merged rule is '' and only its line break is left: blank lines carry no CSS, so
  // runs of them count as one line break on both sides.
  s = s.replace(/\n{2,}/g, '\n');
  s = s.replace(/([^\n{}]*?) \[data-chat-surface\] ::selection \{background:([^;{}]*);color:([^;{}]*)\}/g, (m, r, a, b) => `SEL(${r},${a},${b});`);
  s = s.replace(/([^\n{}]*?) \{--rt-sel-bg:([^;{}]*);--rt-sel-ink:([^;{}]*)\}/g, (m, r, a, b) => `SEL(${r},${a},${b});`);
  return canonSelectors(s);
}

// For an HTML document, only the text of <style> elements is CSS.
function canon(text) {
  if (/<style\b/i.test(text)) return text.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (m, a, b, c) => a + canonCSS(b) + c);
  return canonCSS(text);
}

module.exports = { canon, canonCSS, canonSelector };
