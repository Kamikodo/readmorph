'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {page,load}=require('./gauntlet-harness.cjs');

test('plain paragraph tokens do not schedule decoration, but bold transitions still do',async t=>{
  const {w,d,p}=page(),{renkEkleri}=load(w).addons;
  const stop=renkEkleri.attach(d);
  t.after(()=>{stop();w.close()});
  const para=d.createElement('p');d.querySelector('.aui-md').append(para);
  await p.run();p.fired.length=0;
  for(let i=0;i<20;i++){para.append(' word');await p.run();}
  assert.equal(p.fired.filter(k=>k==='frame').length,0);
  para.innerHTML='<strong>Note</strong>';await p.run();
  assert.ok(para.classList.contains('rt-bold-head'));
  para.textContent='plain again';await p.run();
  assert.ok(!para.classList.contains('rt-bold-head'));
});

test('incomplete JSON skips the parser but complete JSON, lines and trailing comments still work',t=>{
  const {w}=page(),{jsonTokens}=load(w).addons.renkEkleri;
  t.after(()=>w.close());
  const parse=w.JSON.parse;
  let attempts=0;
  w.JSON.parse=(...args)=>{attempts++;return parse(...args)};
  try {
    assert.equal(jsonTokens('{"values":[1,2,3,   '),null);
    assert.equal(attempts,0);
    assert.ok(jsonTokens('{}\n[]'));
    assert.equal(attempts,3,'one document attempt and one per JSON line');
    for(const text of ['{"values":[1,2,3]}  ','[]\n{}','{} // note','[1,] /* note */']) assert.ok(jsonTokens(text));
  } finally {w.JSON.parse=parse;}
});

test('JSON keeps token colours and original text without per-delimiter nodes',async t=>{
  const {w,d,p}=page(),code=d.querySelector('#card-js code');
  const text=' {"a": [\n  {"n": 2}, {}\n ], "b": true}  ';
  code.textContent=text;
  const original=code.firstChild,stop=load(w).addons.renkEkleri.attach(d);
  t.after(()=>w.close());
  await p.run();
  assert.equal(code.textContent,text);
  assert.equal(code.querySelectorAll('.rt-j-key').length,3);
  assert.equal(code.querySelector('.rt-j-number').textContent,'2');
  assert.equal(code.querySelector('.rt-j-bool').textContent,'true');
  assert.equal(code.querySelectorAll('.rt-j-punct').length,6);
  stop();assert.equal(code.firstChild,original);
});

test('a partial JSON stream colors on completion without a scroll',async t=>{
  const {w,d,p}=page(),stop=load(w).addons.renkEkleri.attach(d);
  t.after(()=>{stop();w.close()});
  const code=d.querySelector('#card-js code');
  code.textContent='{"items":[';await p.run();
  assert.equal(code.dataset.rtJson,undefined);
  code.append('1]}');await p.run();
  assert.equal(code.dataset.rtJson,'1');
  assert.equal(code.textContent,'{"items":[1]}');
});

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
