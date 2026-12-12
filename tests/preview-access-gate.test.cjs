'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
let H, skip = false;
try {
  H = require('./preview-parity-harness.cjs');
  if (!H.available()) skip = 'needs Chrome and built Hermes CSS';
} catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; skip = e.message.split('\n')[0]; }
// Measure the last character's Range, not the pre's padding or scroll position.
function lastGlyph(selector) {
  const pre = document.querySelector(selector);
  const walker = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT);
  let last;
  for (let n; (n = walker.nextNode()); ) {
    if (n.data.trim() && !n.parentElement.closest('button')) last = n;
  }
  const range = document.createRange();
  const end = last.data.trimEnd().length;
  range.setStart(last, end - 1);
  range.setEnd(last, end);
  const r = range.getBoundingClientRect();
  if (!r.width || !r.height) throw Error(`Missing final glyph: ${selector}`);
  let top = 0, bottom = innerHeight, left = 0, right = innerWidth;
  for (let el = pre; el; el = el.parentElement) {
    const css = getComputedStyle(el), box = el.getBoundingClientRect();
    if (css.overflowY !== 'visible') {
      top = Math.max(top, box.top + el.clientTop);
      bottom = Math.min(bottom, box.top + el.clientTop + el.clientHeight);
    }
    if (css.overflowX !== 'visible') {
      left = Math.max(left, box.left + el.clientLeft);
      right = Math.min(right, box.left + el.clientLeft + el.clientWidth);
    }
  }
  return Math.max(0, top - r.top, r.bottom - bottom, left - r.left, r.right - right);
}

for (const scheme of ['dark', 'light']) test(`Kamikodo ${scheme}: Tab/End reveals final code glyph`, {skip}, async t => {
  const [, preview, chat] = H.PAIRS.find(([name]) => name === 'code text');
  const targets = {preview, chat};
  const browser = await require('./polish-visual-host.cjs').launch();
  t.after(() => browser.close());
  const f = await H.open(browser, H.bundleFromSrc(), {scheme});
  const p = f.p;
  try {
    await p.evaluate(() => { document.querySelector('#rt-ref-box').style.pointerEvents = 'none'; });
    const tab = name => p.getByRole('tab', {name, exact:true}).click();
    await tab('Layout');
    const folded = p.locator('#layout-shape:not([open]) > summary');
    if (await folded.isVisible()) await folded.click();
    const roomy = p.getByRole('switch', {name:'Round code cards'});
    if (await roomy.isChecked()) {
      await roomy.click();
      await p.getByRole('button', {name:'Save', exact:true}).click();
    }
    await tab('Typography');
    await p.waitForFunction(({preview, chat}) => [preview, chat].every(s => {
      for (let el = document.querySelector(s); el; el = el.parentElement) {
        if (el.scrollHeight > el.clientHeight && el.matches('pre, [data-slot="code-card"] *')) return true;
      }
      return false;
    }), targets);
    const results = {};
    for (const [name, selector] of Object.entries(targets)) {
      results[name] = {initial: await p.evaluate(lastGlyph, selector), attempts: []};
    }
    for (const [name, result] of Object.entries(results)) {
      assert.ok(result.initial > 1, `${name}: fixture must start with the last glyph clipped`);
    }
    const seen = await p.evaluateHandle(() => new Set());
    for (;;) {
      await p.keyboard.press('Tab');
      const stop = await p.evaluate(({seen, targets}) => {
        const el = document.activeElement;
        if (seen.has(el)) return null;
        seen.add(el);
        const name = Object.keys(targets).find(k => {
          const pre = document.querySelector(targets[k]);
          return pre.contains(el) || (el.contains(pre) && el.closest('[data-slot="code-card"]'));
        });
        return {name, tag: el.localName};
      }, {seen, targets});
      if (!stop) break;
      if (!stop.name) continue;
      const result = results[stop.name], selector = targets[stop.name];
      const beforeEnd = await p.evaluate(lastGlyph, selector);
      await p.keyboard.press('End');
      try {
        await p.waitForFunction(`(${lastGlyph})(${JSON.stringify(selector)}) <= 1`, undefined, {timeout: 2000});
      } catch (err) {
        if (err.name !== 'TimeoutError') throw err;
      }
      result.attempts.push({focus: stop.tag, beforeEnd, clippedPx: await p.evaluate(lastGlyph, selector)});
    }
    for (const [name, result] of Object.entries(results)) t.diagnostic(`${name} ${JSON.stringify(result)}`);
    const failed = Object.keys(results).filter(k => !results[k].attempts.some(a => a.clippedPx <= 1));
    assert.deepEqual(failed, [], 'Final glyph still clipped after a full Tab cycle and End');
  } finally { await f.close(); }
});
