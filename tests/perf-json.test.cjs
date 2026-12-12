'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {page,load}=require('./gauntlet-harness.cjs');

test('JSON paint reads once and still observes host edits to painted tokens',async t=>{
  const {w,d,p}=page(),code=d.querySelector('#json');
  code.innerHTML='<span class="line"><span> {"n":1}</span></span>';
  const line=code.firstChild;
  const {get,set}=Object.getOwnPropertyDescriptor(w.Node.prototype,'textContent');
  let reads=0,active=true;
  Object.defineProperty(code,'textContent',{get(){reads++;return get.call(this)},set});
  const stop=load(w).addons.renkEkleri.attach(d,()=>active);
  t.after(()=>{stop();w.close()});
  await p.run();
  assert.equal(code.querySelector('.rt-j-number').textContent,'1');
  assert.equal(get.call(code),' {"n":1}');
  assert.equal(reads,1);
  active=false;d.documentElement.dataset.hermesTheme='off';await p.run();
  assert.equal(code.firstChild,line);
  active=true;d.documentElement.dataset.hermesTheme='on';await p.run();
  code.querySelector('.rt-j-number').firstChild.data='x';await p.run();
  assert.equal(code.dataset.rtJson,undefined);
  assert.equal(code.textContent,' {"n":x}');
});
