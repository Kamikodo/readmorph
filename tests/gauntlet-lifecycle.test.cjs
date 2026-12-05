'use strict';
// The whole plugin (register -> dispose) on a chat page: repeated cycles, double dispose, and a cleanup step that fails.
const test=require('node:test'),A=require('node:assert/strict');
const {page,load,mount,newReply,settle,html,emptyAttrs,RESIDUE,same,has}=require('./gauntlet-harness.cjs');

// A saved layout and a reading option, so register writes its <style> elements and attaches every addon and the reading helper.
const INITIAL={'current-type':{theme:'Native',layout:{spacing:'wide'},unified:{outer:12,focus:true}},kayitlar:[]};
const styles=d=>[...d.querySelectorAll('style')].map(s=>s.id||'(no id)').join(',');
const fresh=()=>{const pg=page(),{plugin}=load(pg.w);return {...pg,plugin,base:{html:html(pg.d),styles:styles(pg.d)}};};
const thread=d=>d.querySelector('[data-slot=aui_thread-content]');
// Hermes runs every ctx.onDispose callback; the value register returns is the same cleanup again.
const dispose=m=>{for(const f of m.disposers)f();};
const clean=({d,p},m,base)=>{
  A.deepEqual(p.counts(),p.zero);A.deepEqual(p.listenerTypes(),[]);A.equal(m.subs.open,0,'host subscriptions still open');
  A.equal(styles(d),base.styles);has(html(d),RESIDUE,false);
};

test('20 register/dispose rounds: every round ends with zero observers, listeners, timers, frames and subscriptions, and no growth in <style>',async()=>{
  const {d,p,plugin,base}=fresh(),twin=page(),active=[];
  for(let i=1;i<=20;i++){
    const m=mount({d,w:d.defaultView,p},{plugin,initial:INITIAL});await p.run();
    // Sweeping a reply measures it against the whole stylesheet, which costs ~70 ms here: new content on every fifth round.
    if(i%5===1){thread(d).insertAdjacentHTML('beforeend',newReply(i%9+1));thread(twin.d).insertAdjacentHTML('beforeend',newReply(i%9+1));await p.run();}
    active.push(JSON.stringify([p.counts(),m.subs.open,styles(d)]));
    A.ok(p.counts().observers>0&&m.subs.open>0&&p.counts().listeners>0,'round '+i+': the plugin was live');
    // Odd rounds the way Hermes disposes (every onDispose callback); even rounds with the returned cleanup alone, which must finish the job by itself.
    if(i%2)dispose(m);else m.cleanup();
    await settle();
    clean({d,p},m,base);
    // Old generations leave nothing for the next one to stack on: the live footprint is the same every round.
    A.equal(active[i-1],active[0],'round '+i+' footprint');
    same(emptyAttrs(html(d)),emptyAttrs(html(twin.d)),'round '+i+' DOM');
  }
});

test('double dispose: calling every cleanup again, and the returned one, throws nothing and changes nothing',async()=>{
  const {d,p,plugin,base}=fresh();
  const m=mount({d,w:d.defaultView,p},{plugin,initial:INITIAL});await p.run();
  A.ok(m.disposers.includes(m.cleanup),'the returned function is also the registered one');
  dispose(m);await settle();clean({d,p},m,base);const once=html(d);
  A.doesNotThrow(()=>{dispose(m);m.cleanup();m.cleanup();});await settle();
  clean({d,p},m,base);same(html(d),once);
});

// Finding: cleanup removes its <style> elements by id, so a late second call from an old generation removes the new generation's.
test('a stale second cleanup from an old generation leaves the new generation intact',{todo:'finding: cleanup removes <style> by id, so it also removes the next register()\'s styles'},async()=>{
  const {d,p,plugin}=fresh();
  const old=mount({d,w:d.defaultView,p},{plugin,initial:INITIAL});await p.run();dispose(old);
  const now=mount({d,w:d.defaultView,p},{plugin,initial:INITIAL});await p.run();
  const live=styles(d),counts=p.counts();A.notEqual(live,'');
  old.cleanup();await settle();
  A.equal(styles(d),live,'the new generation lost its <style> elements');A.deepEqual({...p.counts(),frames:0},{...counts,frames:0});
  dispose(now);
});

// Partial failure: one cleanup step throws. The steps after it should still run. Every case below shows they do not today.
const broken=[
  ['a host unsubscribe throws (chat text scale)',{subscribe:'throws'},(m)=>m.cleanup,'finding: contributions.js cleanup has no try/finally; the first throwing step skips the style removal and the addon stops'],
  ['a host atom.listen() returns no function (unified chat), only the returned cleanup runs',{oneBad:true,listen:'none'},(m)=>m.cleanup,'finding: unified-chat.js dispose calls each stop without a typeof check; the throw skips the rest of the cleanup'],
  ['a host atom.listen() returns no function (unified chat), callbacks run one by one',{oneBad:true,listen:'none'},(m)=>()=>{for(const f of m.disposers)try{f();}catch{}},'finding: unified-chat.js dispose stops at the first non-function, so its hashchange and selectionchange listeners and later subscriptions stay'],
];
for(const [what,opts,pick,finding] of broken){
  test(`partial failure: ${what}; the remaining cleanup still runs`,{todo:finding},async()=>{
    const {d,p,plugin,base}=fresh();
    const m=mount({d,w:d.defaultView,p},{plugin,initial:INITIAL,...opts});await p.run();
    try{pick(m)();}catch{}
    await settle();
    A.equal(styles(d),base.styles,'<style> left behind');A.deepEqual(p.counts(),p.zero);A.deepEqual(p.listenerTypes(),[]);
  });
}
test('partial failure: a faulty unified-chat unsubscribe throws at most once and the plugin cleanup still stops every observer, frame and style',async()=>{
  const {d,p,plugin,base}=fresh();
  const m=mount({d,w:d.defaultView,p},{plugin,initial:INITIAL,oneBad:true,listen:'none'});await p.run();
  const errors=[];for(const f of m.disposers)try{f();}catch(e){errors.push(e);}
  await settle();A.ok(errors.length<=1,'at most the faulty unsubscribe throws');
  A.equal(styles(d),base.styles);A.deepEqual({...p.counts(),listeners:0},{...p.zero});
});
test('partial failure: an addon stop that throws does not keep the other addons from stopping',{todo:'finding: the detach loop in cleanup has no try/catch, so one throwing stop leaves the next addons attached'},async()=>{
  const {d,w,p,plugin}=fresh();
  const m=mount({d,w,p},{plugin,initial:INITIAL});await p.run();
  // The layout addon is first in the loop and calls cancelAnimationFrame first; make that one call fail.
  w.cancelAnimationFrame=()=>{throw Error('boom');};
  try{m.cleanup();}catch{}
  await settle();
  // Layout's own observer may remain (its stop failed); the table and color addons must be gone.
  A.equal(p.counts().resizeObservers,0,'table-code stopped');A.ok(p.counts().observers<=1,'color-extras stopped: '+p.counts().observers+' observers left');
  A.ok(p.listenerTypes().filter(t=>t==='document:click').length<=1,'table-code click listener still attached');
});
