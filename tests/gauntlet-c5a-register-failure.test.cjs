'use strict';
// A register() that throws partway (src/entry.mjs binds cleanup before the first resource): Hermes then runs only the
// ctx.onDispose cleanups (src/contrib/runtime-loader.ts failRegistration). Nothing may be left, and a later register() is not doubled.
const test=require('node:test'),A=require('node:assert/strict');
const {page,load,mount,settle,html,RESIDUE}=require('./gauntlet-harness.cjs');

const INITIAL={'current-type':{theme:'Native',layout:{spacing:'wide'},unified:{outer:12,focus:true}},kayitlar:[]};
// jsdom has no font loading: a FontFace and document.fonts that only count, so the embedded face is added and removed.
function fontPage(){const r=page();r.w.FontFace=class{constructor(family){this.family=family;}};r.d.fonts=new Set();return r;}
const sheets=d=>[...d.querySelectorAll('style')].map(s=>s.parentNode.tagName+'#'+s.id);

for(const [fail,where] of [['settings','after the font'],['register','after the style sheets'],['page','after the addons attach']]){
  test(`register() throwing ${where}: the onDispose cleanups leave nothing, and register() again is not doubled`,async()=>{
    const {w,d,p}=fontPage(),{plugin}=load(w),clean=html(d);
    const m=mount({w,d,p},{plugin,initial:INITIAL,fail});
    A.match(String(m.error),/injected/);A.ok(m.disposers.length>0,'cleanup was bound before the failure');
    A.ok(d.fonts.size===2,'the code font and the meter font were added before the failure');
    if(fail!=='settings')A.ok(sheets(d).length>0,'style sheets were live');
    for(const f of m.disposers)try{f();}catch{}// as the host: a throwing disposer does not stop the rest
    await p.run();await settle();
    A.equal(d.fonts.size,0);A.deepEqual(sheets(d),[]);A.deepEqual(p.counts(),p.zero);A.deepEqual(p.listenerTypes(),[]);A.equal(m.subs.open,0);
    A.ok(!RESIDUE.test(html(d)),'no attribute or class the plugin adds');A.equal(html(d),clean);
    const again=mount({w,d,p},{plugin,initial:INITIAL});await p.run();
    // The same resources as a first register() on a fresh page: nothing doubled.
    const fresh=fontPage(),first=mount(fresh,{plugin:load(fresh.w).plugin,initial:INITIAL});await fresh.p.run();
    A.equal(d.fonts.size,2);A.deepEqual(sheets(d),sheets(fresh.d));A.deepEqual(p.counts(),fresh.p.counts());first.cleanup();
    again.cleanup();await p.run();await settle();
    A.equal(d.fonts.size,0);A.deepEqual(sheets(d),[]);A.deepEqual(p.counts(),p.zero);
  });
}
