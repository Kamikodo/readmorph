'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {page,load}=require('./gauntlet-harness.cjs');

test('plain JS and Shiki streams skip frames and whole-code reads',async t=>{
  const {w,d,p}=page(),code=d.querySelector('#json'),shiki=d.querySelector('#card-py code');
  code.textContent='  const x = 1;';
  shiki.innerHTML='<span class="line"><span>function f()</span></span>';
  const stop=load(w).addons.renkEkleri.attach(d);
  t.after(()=>{stop();w.close()});
  await p.run();p.fired.length=0;
  const {get}=Object.getOwnPropertyDescriptor(w.Node.prototype,'textContent');
  let reads=0;
  for(const el of [code,shiki]) Object.defineProperty(el,'textContent',{get(){reads++;return get.call(this)}});
  for(let i=0;i<5;i++){
    code.append(' x++;');await p.run();
    code.firstChild.appendData(' ');await p.run();
    const token=d.createElement('span');token.textContent=' x';
    shiki.firstChild.append(token);await p.run();
    token.firstChild.data=' y';await p.run();
  }
  assert.deepEqual({frames:p.fired.filter(k=>k==='frame').length,reads},{frames:0,reads:0});
});

test('recycled Shiki prefix, late JSON, theme and disposal retain live nodes',async t=>{
  const {w,d,p}=page(),code=d.querySelector('#json');
  t.after(()=>w.close());
  code.innerHTML='<span class="line"><span>let a</span></span>';
  const line=code.firstChild,first=line.firstChild;
  let themed=true;
  const stop=load(w).addons.renkEkleri.attach(d,()=>themed);
  await p.run();
  line.append('\n{"a":\n');await p.run();
  first.firstChild.data='  ';await p.run();
  line.append('bad}');await p.run();
  assert.equal(code.dataset.rtJson,undefined);
  line.lastChild.data='1}';await p.run();
  assert.equal(code.dataset.rtJson,'1');
  themed=false;d.documentElement.dataset.hermesTheme='off';await p.run();
  assert.equal(code.firstChild,line);
  themed=true;d.documentElement.dataset.hermesTheme='on';await p.run();
  assert.equal(code.dataset.rtJson,'1');
  code.textContent='const next = 2';await p.run();
  assert.equal(code.dataset.rtJson,undefined);
  code.firstChild.data='[2]';const current=code.firstChild;await p.run();
  assert.equal(code.dataset.rtJson,'1');
  stop();await p.run();assert.equal(code.firstChild,current);
  assert.deepEqual(p.counts(),p.zero);
});
