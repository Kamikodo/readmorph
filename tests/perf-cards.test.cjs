'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {page,load} = require('./gauntlet-harness.cjs');

test('read each card and pre at most once when JSON replaces the widest source', async t => {
  const {w,d,p} = page();
  const md = d.querySelector('#reply'), json = d.querySelector('#json');
  const cards = [...md.querySelectorAll('[data-slot="code-card"]')];
  const width = () => md.style.getPropertyValue('--rt-code-width');
  let natural = 260;
  cards.forEach((card,i) => {
    card.getBoundingClientRect = () => ({width:Math.max(i ? 180 : natural, parseFloat(width()) || 0)});
  });
  const stop = load(w).addons.duzen.attach(d);
  t.after(() => {stop(); w.close();});
  assert.equal(width(),'260px');
  const get = Object.getOwnPropertyDescriptor(w.Node.prototype,'textContent').get;
  const reads = [];
  for (const node of [...cards,...md.querySelectorAll('[data-slot="code-card"] pre')]) {
    Object.defineProperty(node,'textContent',{get(){reads.push(node); return get.call(this);}});
  }
  natural = 210;
  json.textContent = '{"x":1}';
  await p.run();
  assert.equal(width(),'210px');
  assert.equal(reads.length,3);
  assert.equal(new Set(reads).size,3);
  reads.length = 0;
  cards[1].remove();
  await p.run();
  assert.equal(width(),'');
  assert.equal(reads.length,0);
});
