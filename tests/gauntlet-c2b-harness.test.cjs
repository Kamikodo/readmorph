'use strict';
// The harness ResizeObserver gives the first notification a browser gives: later, once per observer, only for targets still observed.
const test=require('node:test'),A=require('node:assert/strict');
const {page,settle}=require('./gauntlet-harness.cjs');

test('fake ResizeObserver: one batched first notification after observe(), none for targets dropped before it',async()=>{
  const {w,d,p}=page('<div id="a"></div><div id="b"></div><div id="c"></div>'),calls=[];
  const ro=new w.ResizeObserver(e=>calls.push(e.map(x=>x.target.id)));
  ro.observe(d.getElementById('a'));ro.observe(d.getElementById('b'));ro.observe(d.getElementById('c'));ro.unobserve(d.getElementById('c'));
  A.deepEqual(calls,[],'not synchronous');await settle();A.deepEqual(calls,[['a','b']]);
  ro.observe(d.getElementById('c'));await settle();A.deepEqual(calls,[['a','b'],['c']]);
  const gone=new w.ResizeObserver(()=>calls.push('late'));gone.observe(d.getElementById('a'));gone.disconnect();await settle();
  A.equal(calls.length,2,'a disconnected observer stays quiet');A.deepEqual(p.fired.filter(f=>f==='resize-observer').length,2);ro.disconnect();
});
