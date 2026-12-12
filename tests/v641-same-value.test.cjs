'use strict';
// V6.4.1: Hermes re-writes <html data-hermes-theme> (and data-hermes-mode) with the same value while a session runs. Measured live,
// each rewrite made the addons sweep every chat and rewrite each bold label's class. A same-value rewrite must cost nothing; a real
// change must still re-sweep.
const test=require('node:test'),A=require('node:assert/strict');
const {page,load,settle}=require('./gauntlet-harness.cjs');

async function attach(name){
  const pg=page(undefined,{style:'--rt-chart-colors:#111111 #222222 #333333 #444444 #555555'}),mods=load(pg.w).addons;
  const stop=name==='color-extras'?mods.renkEkleri.attach(pg.d):mods.duzen.attach(pg.d,()=>{});
  await pg.p.run();await settle();await pg.p.run();
  return {...pg,stop};
}
const watch=(d,w)=>{const seen=[];const mo=new w.MutationObserver(rs=>{for(const r of rs)if(r.type==='attributes'&&r.target!==d.documentElement)seen.push(r.attributeName);});mo.observe(d.body,{subtree:true,attributes:true});return {seen,mo};};

for(const name of ['color-extras','layout'])test(`${name}: a same-value theme rewrite starts no sweep; a changed one does`,async()=>{
  const {d,w,p,stop}=await attach(name);
  const root=d.documentElement,theme=root.getAttribute('data-hermes-theme')||'okuma-temasi-a';root.setAttribute('data-hermes-theme',theme);root.setAttribute('data-hermes-mode','dark');await p.run();await settle();await p.run();
  const before=p.frames.size;
  root.setAttribute('data-hermes-theme',theme);root.setAttribute('data-hermes-mode','dark');await settle();
  A.equal(p.frames.size,before,'no sweep queued for an unchanged value');
  root.setAttribute('data-hermes-theme',theme+'-x');await settle();
  A.ok(p.frames.size>before,'a changed theme name still queues a sweep');
  await p.run();stop();
});

test('color-extras: a sweep leaves an already marked bold label untouched',async()=>{
  const {d,w,p,stop}=await attach('color-extras');
  A.ok(d.querySelector('.rt-bold-label'),'the fixture has a bold label');
  const {seen,mo}=watch(d,w);
  // A reply edit queues a full sweep of its row (the label's own text is unchanged).
  d.querySelector('.rt-bold-label').closest('p').append(d.createTextNode(' more'));await settle();await p.run();await settle();
  mo.disconnect();
  A.deepEqual(seen.filter(n=>n==='class'),[],'no class attribute rewritten');
  stop();
});
