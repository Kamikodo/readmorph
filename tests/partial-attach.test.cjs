'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {page, load, mount, RESIDUE, html} = require('./gauntlet-harness.cjs');

test('disposing a partial helper registration also detaches earlier helpers', async t => {
  const pg = page(), {w,d,p} = pg;
  t.after(() => w.close());
  const {plugin} = load(w);
  const Observer = w.ResizeObserver;
  w.ResizeObserver = class { constructor() {
    assert.ok(d.querySelector('[data-rt-bubble-tools]'), 'message helper attached before failure');
    throw Error('table observer unavailable');
  } };
  const m = mount(pg, {plugin, initial:{kayitlar:[]}, fail:'observer'});
  assert.match(String(m.error), /table observer unavailable/);
  // Registration can roll back immediately or through the host's onDispose callbacks.
  for (const stop of m.disposers) stop();
  await p.run();
  assert.deepEqual(p.counts(), p.zero);
  assert.doesNotMatch(html(d), RESIDUE);
  w.ResizeObserver = Observer;
  const next = mount(pg, {plugin, initial:{kayitlar:[]}});
  await p.run();
  assert.equal(d.querySelectorAll('[data-rt-bubble-tools]').length, 1);
  next.cleanup();
  await p.run();
  assert.deepEqual(p.counts(), p.zero);
});
