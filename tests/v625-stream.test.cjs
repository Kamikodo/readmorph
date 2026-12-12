'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {page,load}=require('./gauntlet-harness.cjs');

test('stream changes do not read old code, labels or tables in the same reply',async t=>{
  const {w,d,p}=page(),{duzen,tabloKod,renkEkleri}=load(w).addons;
  const stops=[duzen.attach(d),tabloKod.attach(d),renkEkleri.attach(d)];
  t.after(()=>{for(const stop of stops)stop();w.close()});
  await p.run();
  const md=d.querySelector('.aui-md');
  let reads=0;
  for(const [selector,key] of [['#wrap','clientWidth'],['#scroller','scrollHeight'],['#head','textContent'],['#card-js code','textContent']]){
    const node=d.querySelector(selector),value=node[key];
    Object.defineProperty(node,key,{configurable:true,get(){reads++;return value}});
  }
  const para=w.document.createElement('p');
  md.append(para);
  para.innerHTML='<strong>Next:</strong> new';
  await p.run();
  assert.ok(para.querySelector('.rt-bold-label'));
  para.lastChild.data='';
  await p.run();
  assert.ok(para.classList.contains('rt-bold-head'));
  assert.ok(!para.querySelector('.rt-bold-label'));
  md.insertAdjacentHTML('beforeend','<div class="aui-md-table"><table><tbody><tr><td>Test</td></tr></tbody></table></div>');
  await p.run();
  const table=md.lastChild;
  assert.ok(table.querySelector('[data-rt-table-tools]'));
  table.querySelector('tbody').insertAdjacentHTML('beforeend','<tr><td>New</td></tr>');
  await p.run();
  assert.ok(table.hasAttribute('data-rt-pin'));
  assert.equal(reads,0);
});

test('multiple added blocks, recycled code and removed cards converge after streaming',async t=>{
  const {w,d,p}=page(),{duzen,renkEkleri}=load(w).addons;
  const stops=[duzen.attach(d),renkEkleri.attach(d)];
  t.after(()=>{stops.forEach(stop=>stop());w.close()});
  await p.run();
  const md=d.querySelector('.aui-md');
  md.insertAdjacentHTML('beforeend','<p><b>Head</b></p><p><strong>Hint:</strong> text</p><div data-slot="code-card"><pre><code>{"a":1}</code></pre></div>');
  const card=md.lastChild,code=card.querySelector('code');
  await p.run();
  assert.equal(code.dataset.rtJson,'1');
  assert.ok(card.previousElementSibling.querySelector('.rt-bold-label'));
  assert.ok(card.previousElementSibling.previousElementSibling.classList.contains('rt-bold-head'));
  code.textContent='plain';await p.run();
  assert.equal(code.dataset.rtJson,undefined);
  assert.ok(md.style.getPropertyValue('--rt-code-width'));
  card.remove();d.querySelector('#card-py').remove();await p.run();
  assert.equal(md.style.getPropertyValue('--rt-code-width'),'');
});
