'use strict';
const {test,before,after}=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {host,launch,expect}=require('./polish-visual-host.cjs');
const source=file=>fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8');
// Mount the production chat adapter and preview binding; the fixture supplies only SDK state and surfaces.
const open=host(`import {createElement as h} from 'react';import {host} from '@hermes/plugin-sdk';
${['addons/unified-geometry','addons/unified-chat-reading','addons/unified-chat','panel/native-shell'].map(source).join('\n')}
export default {id:'okuma-temasi',register(ctx){const chat=createUnifiedChat(host,ctx);window.applyReading=prefs=>chat.apply(prefs);
ctx.registerSettingsPage({id:'ayarlar',render:()=>h('main',{className:'rt-panel'},h('section',{id:'rt-preview','data-okuma-preview':'',style:{position:'relative',margin:21,width:420,height:240}},h('article',{className:'rt-chat','data-message-id':'readmorph-sample'},h('p',{},'Fixture text'))))});window.sampleReading=bindSampleReading;}}`);
let browser;before(async()=>{browser=await launch();});after(()=>browser?.close());
async function reading(t){const {p,close}=await open(browser);t.after(close);return p;}
async function enterChat(p,prefs){await p.evaluate(prefs=>{qa.openChat('B');applyReading(prefs)},prefs);return p.locator('#fixture-B');}
for(const kind of ['button','summary'])test('duplicate heading: '+kind+' follows the original DOM target, never its twin',async t=>{
  const p=await reading(t),tile=await enterChat(p,{nav:true});
  const same=tile.locator(`details[data-branch] > ${kind}`).filter({hasText:'Topic-B'});
  await tile.locator('.prose').evaluate(el=>{const h=el.querySelector('h2').cloneNode(true);h.id='original-second';el.append(h);});
  await tile.locator('[data-rm-map] > summary').click();await expect(same).toHaveCount(2);await same.nth(1).focus();
  await tile.evaluate(el=>{qa.sdk.host.state.busy.set(true);el.querySelector('.prose').append(document.createElement('h3'));});
  await expect(same.nth(1)).toBeFocused();await p.evaluate(()=>qa.sdk.host.state.busy.set(false));await expect(same.nth(1)).toBeFocused();
  await tile.evaluate(el=>el.querySelector('.prose').prepend(el.querySelector('#original-second')));await expect(same.first()).toBeFocused();
  if(kind==='button'){await p.keyboard.press('Enter');await expect(tile.locator('#original-second')).toBeFocused();await same.first().focus();}
  await tile.evaluate(el=>{qa.sdk.host.state.busy.set(true);const old=el.querySelector('#original-second');old.replaceWith(old.cloneNode(true));qa.sdk.host.state.busy.set(false);});
  await expect(same.first()).not.toBeFocused();await expect(same.last()).not.toBeFocused();
  await same.last().focus();await tile.evaluate(el=>{qa.sdk.host.state.busy.set(true);el.querySelector('textarea').focus();el.querySelector('h2').after(document.createElement('h3'));qa.sdk.host.state.busy.set(false);});await expect(tile.locator('textarea')).toBeFocused();
  await same.last().focus();await tile.evaluate(el=>{document.activeElement.addEventListener('blur',()=>el.querySelector('textarea').focus(),{once:true});el.querySelector('.prose').append(document.createElement('h3'));});await expect(tile.locator('textarea')).toBeFocused();
});
test('ruler coordinates stay inside preview and only the active chat surface',async t=>{
  const p=await reading(t),prefs={focus:true,ruler:true,rulerPos:95};await p.evaluate(prefs=>{window.stopSample=sampleReading(document.querySelector('#rt-preview'),prefs);},prefs);
  async function measure(root,label){const m=await root.evaluate(el=>{const line=el.querySelector('[data-rm-ruler]'),a=el.getBoundingClientRect(),b=line.getBoundingClientRect();return {local:line.offsetParent===el,x:b.x-a.x-el.clientLeft,y:b.y-a.y-el.clientTop,w:b.width,h:b.height,width:el.clientWidth,height:el.clientHeight};});console.log(label,JSON.stringify(m));assert.equal(m.local,true);assert.ok(Math.abs(m.y-.95*m.height)<1);assert.ok(Math.abs(m.x)<1 && Math.abs(m.w-m.width)<1);assert.equal(m.h,2);}
  await measure(p.locator('#rt-preview'),'preview');await p.evaluate(()=>stopSample());const tile=await enterChat(p,prefs);await tile.evaluate(el=>{el.style.cssText='margin:47px 0 0 61px;width:403px;height:291px;border:3px solid;box-sizing:content-box';});await expect(tile.locator('[data-rm-ruler]')).toHaveCount(1);await measure(tile,'static tile');
  const other=p.locator('#fixture-A');await expect(other.locator('[data-rm-ruler]')).toHaveCount(0);
  // The host ChatSurface (app/chat/index.tsx) already supplies relative on the workspace and tiles.
  await other.evaluate(el=>{el.style.cssText='position:relative;width:381px;height:207px';location.hash='/A';qa.focusChat('A');});await expect(other.locator('[data-rm-ruler]')).toHaveCount(1);await measure(other,'host-relative workspace');await expect(tile).toHaveCSS('position','static');await expect(tile.locator('[data-rm-ruler]')).toHaveCount(0);
  await p.evaluate(()=>qa.focusChat('B'));await expect(other.locator('[data-rm-ruler]')).toHaveCount(0);await expect(other).toHaveCSS('position','relative');
});
for(const [lang,labels] of [['en',['Navigation','Focus','Accessibility','Display','Screen reader']],['tr',['Gezinme','Odak','Erişilebilirlik','Görünüm','Ekran okuyucu']]])test('direct reading and accessibility sections: '+lang,async t=>{
  const h=(tag,props,...children)=>({tag,children:children.flat(Infinity)}),ui={group:({children})=>children,switch:()=>h('switch'),button:()=>h('button')};
  const render=Function('unifiedReadingText',source('panel/unified-reading')+';return unifiedReadingControls')((en,tr)=>lang==='en'?en:tr);
  function all(n){return [n,...(n?.children??[]).flatMap(all)];}
  for(const [tab,expected] of [['Reading',labels.slice(0,2)],['Accessibility',labels.slice(3)]]){const tree=all(render({h,ui,draft:{}},tab));assert.deepEqual(tree.filter(n=>/^h[1-6]$/.test(n?.tag)).map(n=>n.children[0]),expected);assert.equal(tree.filter(n=>n?.tag==='switch').length,tab==='Reading'?2:4);}
});
