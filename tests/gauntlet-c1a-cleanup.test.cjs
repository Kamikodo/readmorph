'use strict';
// Plugin cleanup (src/panel/contributions.js) when a step fails: the rest still runs and the failure is not lost.
const test=require('node:test'),A=require('node:assert/strict');
const {page,load,mount,settle}=require('./gauntlet-harness.cjs');

const INITIAL={'current-type':{theme:'Native',layout:{spacing:'wide'},unified:{outer:12,focus:true}},kayitlar:[]};

test('a throwing host unsubscribe: cleanup finishes every step, then throws that error once',async()=>{
  const {d,p}=page(),{plugin}=load(d.defaultView),base=d.querySelectorAll('style').length;
  const m=mount({d,w:d.defaultView,p},{plugin,initial:INITIAL,subscribe:'throws'});await p.run();
  A.ok(d.querySelectorAll('style').length>base,'the plugin was live');
  A.throws(()=>m.cleanup(),/unsubscribe failed/);
  await settle();
  A.equal(d.querySelectorAll('style').length,base);A.deepEqual(p.counts(),p.zero);A.deepEqual(p.listenerTypes(),[]);
});
