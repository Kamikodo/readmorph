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

test('cleanup removes only the <style> elements its own register() created, not another one holding the same id',async()=>{
  const {d,p}=page(),{plugin}=load(d.defaultView);
  const m=mount({d,w:d.defaultView,p},{plugin,initial:INITIAL});await p.run();
  const mine=[...d.querySelectorAll('style[id^="okuma-temasi-"]')];A.ok(mine.length>0,'the plugin was live');
  // Another generation's sheet under the same id, in place of the first one.
  const other=d.createElement('style');other.id=mine[0].id;mine[0].replaceWith(other);
  m.cleanup();await settle();
  A.deepEqual([...d.querySelectorAll('style[id^="okuma-temasi-"]')],[other]);
});

test('a unified-chat unsubscribe that throws: the other subscriptions and listeners still stop, and the error comes out',async()=>{
  const {d,p}=page(),{plugin}=load(d.defaultView);
  const m=mount({d,w:d.defaultView,p},{plugin,initial:INITIAL,oneBad:true,listen:'throws'});await p.run();
  A.ok(m.subs.open>1,'the plugin was live');
  A.throws(()=>m.cleanup(),/unsubscribe failed/);
  await settle();
  A.equal(m.subs.open,1,'only the faulty subscription is left');A.deepEqual(p.counts(),p.zero);A.deepEqual(p.listenerTypes(),[]);
});
