'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
let H, skip = false;
try {
  H = require('./preview-parity-harness.cjs');
  if (!H.available()) skip = 'needs Chrome and built Hermes CSS';
} catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; skip = e.message.split('\n')[0]; }

for (const scheme of ['dark','light']) test(`Saved theme typography follows the transcript (${scheme})`, {skip}, async t => {
  const browser = await require('./polish-visual-host.cjs').launch();
  t.after(() => browser.close());
  const f = await H.open(browser, H.bundleFromSrc(), {scheme});
  const {p} = f;
  try {
    await p.evaluate(() => { document.querySelector('#rt-ref-box').style.pointerEvents = 'none'; });
    const tab = name => p.getByRole('tab', {name, exact:true}).click();
    await tab('Themes');
    const tiles = p.locator('.rt-tile');
    const labels = await tiles.evaluateAll(els => els.map(e => e.ariaLabel));
    assert.ok(labels.includes('Calm') && labels.includes('Kamikodo') && labels.length >= 8);
    const diffs = [];
    for (const label of labels) {
      await p.locator(`.rt-tile[aria-label="${label}"]`).click();
      const old = await p.evaluate(() => document.documentElement.dataset.hermesTheme);
      await p.getByRole('button', {name:'Save', exact:true}).click();
      await p.waitForFunction(id => document.documentElement.dataset.hermesTheme !== id, old);
      await tab('Typography');
      await p.evaluate(() => document.fonts.ready);
      const m = await H.measure(p);
      const heading = ['fontSize','fontWeight','lineHeight','marginTop','marginBottom'];
      const cell = ['paddingTop','paddingLeft'];
      for (const [key,props] of Object.entries({h2:heading,h3:heading,p:['marginTop','marginBottom'],list:['pitch'],th:cell,td:cell})) {
        const {preview:a,reference:b} = m[key];
        for (const prop of props) if (!(Math.abs(parseFloat(a[prop])-parseFloat(b[prop])) <= .1))
          diffs.push(`${label} ${key}.${prop}: ${a[prop]} vs ${b[prop]}`);
      }
      await tab('Themes');
    }
    assert.deepEqual(diffs, []);
  } finally { await f.close(); }
});

for (const scheme of ['dark','light']) test(`Typography follows the host when Round code cards is off (${scheme})`, {skip}, async t => {
  const browser = await require('./polish-visual-host.cjs').launch();
  t.after(() => browser.close());
  const f = await H.open(browser, H.bundleFromSrc(), {scheme});
  const {p} = f;
  try {
    await p.evaluate(() => { document.querySelector('#rt-ref-box').style.pointerEvents = 'none'; });
    const tab = name => p.getByRole('tab', {name, exact:true}).click();
    await tab('Layout');
    await p.locator('#layout-shape:not([open]) > summary').click();
    await p.getByRole('switch', {name:'Round code cards'}).click();
    await p.getByRole('button', {name:'Save', exact:true}).click();
    await tab('Typography');
    await p.waitForFunction(() => getComputedStyle(document.querySelector('#rt-ref [data-slot="code-card"]')).borderTopLeftRadius === '10px');
    const m = await H.measure(p);
    const diffs = [];
    function pair(key, props) {
      const {preview:a,reference:b} = m[key];
      for (const prop of props) if (Math.abs(parseFloat(a[prop])-parseFloat(b[prop])) > 0.1 || !Number.isFinite(parseFloat(a[prop])+parseFloat(b[prop])))
        diffs.push(`${key}.${prop}: ${a[prop]} vs ${b[prop]}`);
    }
    for (const key of ['code block','table','inline code']) pair(key,['borderTopLeftRadius','width','height']);
    for (const key of ['inline code','th','td']) pair(key,['fontSize','fontWeight','lineHeight','paddingTop','paddingLeft']);
    // Compare every printed glyph relative to its card. Lexer span boundaries vary by version.
    const [sample,host] = await p.evaluate(() => ['#rt-v9-code','#rt-ref pre.shiki'].map(sel => {
      const e = document.querySelector(sel), walker = document.createTreeWalker(e,NodeFilter.SHOW_TEXT);
      const ends = [], start = (e.closest('[data-slot="code-card"]') || e).getBoundingClientRect().left;
      for (let t; t = walker.nextNode();) if (t.data.trim()) {
        const r = document.createRange();
        for (const {0:ch,index} of t.data.matchAll(/\S/gu)) {
          r.setStart(t,index); r.setEnd(t,index+ch.length);
          ends.push([ch,r.getBoundingClientRect().right-start]);
        }
      }
      return ends;
    }));
    assert.deepEqual(sample.map(t=>t[0]),host.map(t=>t[0]));
    const maxShift=Math.max(...host.map((t,i)=>Math.abs(sample[i][1]-t[1])));
    assert.ok(host.length && maxShift<=.02,'code glyph spacing: '+maxShift);
    assert.deepEqual(diffs, []);
  } finally { await f.close(); }
});
