'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const files = ['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps',
  'addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','theme-css'];
const layout = Function(files.map(f=>fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8')).join('\n')+'\nreturn appLayoutCSS')();
const css = layout({}), portal = layout({},true);
test('Code card hover stays local in Classic and Portal',()=>{
  for (const sheet of [css,portal]) {
    assert.match(sheet,/\[data-cs-code-expandable\]:hover/);
    assert.doesNotMatch(sheet,/code-card[^{}]*:has\([^{}]*:hover/);
  }
});
test('Only collapsed overflowing cards get hover feedback, including after resize',async()=>{
  const {page,load}=require('./gauntlet-harness.cjs');
  const {d,w,p}=page();
  const card=d.querySelector('#card-js'), scroller=d.querySelector('#scroller');
  let height=200;
  Object.defineProperty(scroller,'scrollHeight',{get:()=>height});
  const stop=load(w).addons.duzen.attach(d,()=>{});
  const check=async expected=>{
    w.dispatchEvent(new w.Event('resize'));
    await p.run();
    assert.equal(card.hasAttribute('data-cs-code-expandable'),expected);
    assert.equal(scroller.hasAttribute('data-cs-code-fade'),expected);
    assert.equal(d.querySelector('#card-py').hasAttribute('data-cs-code-expandable'),false);
  };
  await check(true);
  height=100;
  await check(false);
  height=200;
  card.querySelector('button').setAttribute('aria-expanded','true');
  await check(false);
  card.querySelector('button').setAttribute('aria-expanded','false');
  await check(true);
  stop();
  assert.equal(d.querySelector('[data-cs-code-expandable]'),null);
});
