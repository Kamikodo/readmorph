'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const desktop=require('node:module').createRequire(path.join(process.env.QA_DESKTOP||path.join(require('node:os').homedir(),'.hermes/hermes-agent/apps/desktop'),'package.json'));
const React=desktop('react'),{createRoot}=desktop('react-dom/client'),{JSDOM}=desktop('jsdom');
const src=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');
// Run the working source, never a previously bundled panel or a real settings store.
const entry=src('entry.mjs').replace(/^\/\/ @part (.+)$/gm,(_,f)=>src(f)).replace(/^import .*$/gm,'').replace('export default {','globalThis.plugin={');
for(const lang of ['en','tr'])test(`Compare and footer in the registered source page (${lang})`,async t=>{
  const tr=lang==='tr',w=new JSDOM(`<html lang="${lang}"><body><main></main></body></html>`,{url:'https://fixture.invalid',runScripts:'outside-only',pretendToBeVisual:true}).window,d=w.document;
  global.window=w;global.document=d;global.IS_REACT_ACT_ENVIRONMENT=true;
  const root=createRoot(d.querySelector('main')),stops=[],raw=new Map([['kayitlar',[]]]);let page;
  t.after(async()=>{await React.act(()=>root.unmount());for(const stop of stops)stop();w.close();delete global.window;delete global.document;delete global.IS_REACT_ACT_ENVIRONMENT;});
  w.CSS??={};w.CSS.escape=v=>v;w.navigator.locks={request:async(k,f)=>f()};
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};
  const theme={themeName:'Native',mode:'light',resolvedMode:'light',theme:{colors:{background:'#fff',foreground:'#222',card:'#eee'}},availableThemes:[{name:'Native'}],setTheme:n=>n==='Native'};
  Object.assign(w,{h:React.createElement,useState:React.useState,useEffect:React.useEffect,useTheme:()=>theme,THEMES_AREA:'themes',requestTheme:theme.setTheme,host:{settings:{get:()=>100,set(){},subscribe:()=>()=>{}}}});
  w.eval(entry);w.plugin.register({storage:{get:(k,f)=>raw.has(k)?raw.get(k):f,set:(k,v)=>raw.set(k,v),remove:k=>raw.delete(k)},register:()=>()=>{},registerSettingsPage:p=>page=p,onDispose:f=>stops.push(f),rest:async()=>({enabled:false})});
  await React.act(async()=>root.render(page.render()));
  const el=s=>{const node=d.querySelector(s);assert.ok(node,s);return node;},click=async s=>{const node=el(s);assert.ok(!node.disabled,s);await React.act(async()=>node.click());};
  const save=el('.rt-foot .primary'),discard=el('.rt-discard'),status=el('.rt-foot [role=status]');
  assert.equal(save.textContent,tr?'Kaydet':'Save');assert.equal(discard.textContent,tr?'Vazgeç':'Discard');assert.ok(save.disabled&&discard.disabled);
  assert.equal(el('.rt-panel .rt-foot>.rt-byline').textContent,'Designed by Kamikodo');assert.equal(el('.rt-panel>header').querySelector('.rt-byline'),null);assert.ok(el('.rt-side').contains(el('.rt-foot')));assert.equal(status.getAttribute('aria-live'),'polite');assert.equal(status.getAttribute('aria-atomic'),'true');
  assert.equal(status.textContent,'');
  await click('[aria-label="Beacon"]');assert.equal(status.textContent,tr?'Kaydedilmemiş değişiklikler':'Unsaved changes');
  // Held Compare shows the saved look in the same preview, with a small tag; release goes back to the draft. Mouse and keyboard.
  const compare=el('#compare'),fire=async(type,init={})=>React.act(async()=>compare.dispatchEvent(new w.MouseEvent(type,{bubbles:true,button:0,...init}))),key=async(type,k)=>React.act(async()=>compare.dispatchEvent(new w.KeyboardEvent(type,{key:k,bubbles:true})));
  const state=()=>[compare.getAttribute('aria-pressed'),el('#rt-preview').hasAttribute('data-rt-saved'),el('.rt-saved-tag').textContent];
  assert.equal(compare.textContent,tr?'Basılı tutup karşılaştır':'Hold to compare');assert.equal(compare.disabled,false);assert.deepEqual(state(),['false',false,'']);
  assert.equal(d.querySelectorAll('.rt-preview-workspace .preview').length,1);assert.equal(d.querySelector('.rt-preview-workspace select, .rt-preview-workspace h3, dialog[open]'),null);
  await fire('pointerdown');assert.deepEqual(state(),['true',true,tr?'Kayıtlı':'Saved']);assert.equal(el('.rt-saved-tag [role=status]').textContent,tr?'Kayıtlı':'Saved');
  await fire('pointerup');assert.deepEqual(state(),['false',false,'']);
  await key('keydown',' ');assert.deepEqual(state(),['true',true,tr?'Kayıtlı':'Saved']);await key('keyup',' ');assert.deepEqual(state(),['false',false,'']);
  await click('.rt-discard');assert.ok(save.disabled&&discard.disabled);assert.equal(compare.disabled,true);
  await click('[aria-label="Beacon"]');await click('.rt-foot .primary');assert.equal(status.textContent,tr?'Kaydedilmedi':'Not saved');assert.ok(status.hasAttribute('data-save-error'));
});
