'use strict';
// Shared pieces of the gauntlet-*.test.cjs files: a jsdom page that counts every observer, listener, timer and frame the
// plugin leaves behind, a realistic chat DOM, and the bundle built from src/. Time is faked: nothing here waits.
const assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const desktop=require('node:module').createRequire(path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/package.json'));
const {JSDOM}=desktop('jsdom');
const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.join(__dirname,'..'),encoding:'utf8'});
const settle=()=>new Promise(setImmediate);

// Message DOM as Hermes draws it (selectors taken from the addons): a plain bubble, a pasted-text bubble, an image row with
// Hermes' auto prompt, a reply with a bold label, two code cards (one JSON), a chart image, a table, and a broken thumbnail.
const chatDom=()=>`<section data-chat-surface data-session-anchor="session-tile:A" data-composer-target="tile:A">
<div data-slot="aui_thread-viewport"><div data-slot="aui_thread-content">
 <div data-slot="aui_user-message-root" id="u-image"><span class="group/image"><button type="button"><img id="thumb" src="broken.png" alt=""></button></span><div data-slot="aui_directive-image"></div></div>
 <div data-slot="aui_user-message-root" id="u-auto"><button class="composer-human-message">What do you see in this image?</button></div>
 <div data-slot="aui_user-message-root" id="u-plain"><div data-slot="aui_user-bubble-actions"><div data-context-menu-skip>
  <div class="composer-human-message"><div class="sticky-human-clamp" data-clamped="true" style="line-height:20px"><span data-slot="aui_user-message-text">first line of a long message that is clamped</span></div></div>
  <div class="absolute bottom-2 right-0"><time>12:01</time></div></div></div></div>
 <div data-slot="aui_user-message-root" id="u-paste"><button class="composer-human-message"><span data-slot="aui_directive-chip" data-directive-id="pasted_content_ab-12.txt">Pasted text</span></button></div>
 <div data-slot="aui_assistant-message-root" data-role="assistant" data-message-id="m1"><div data-slot="aui_assistant-message-content"><div class="aui-md prose" id="reply">
  <p id="head"><strong>Summary</strong></p>
  <p id="label"><strong>Result:</strong> the answer follows.</p>
  <div data-slot="code-card" id="card-js"><div><button type="button" aria-expanded="false"></button></div><div class="overflow-y-auto" id="scroller"><pre><code id="json">{"name":"x","items":[1,2,{"ok":true}],"none":null}</code></pre></div></div>
  <div data-slot="code-card" id="card-py"><div><button type="button" aria-expanded="false"></button></div><div class="overflow-y-auto"><pre><code>print("a much wider second code card than the first one")</code></pre></div></div>
  <button aria-label="Open diagram"><img id="chart" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" style="--pele-bg:#fff"><rect/></svg>')}"></button>
  <div class="aui-md-table" id="wrap"><table><colgroup><col style="width:40%"><col style="width:60%"></colgroup><thead><tr><th>Name</th><th>Value</th></tr></thead><tbody><tr><td>a</td><td>1</td></tr></tbody></table></div>
 </div></div></div>
</div></div></section>
<div data-slot="composer-dock"><textarea id="box"></textarea></div><main></main>`;

const newReply=(n=1)=>`<div data-slot="aui_assistant-message-root" data-role="assistant" data-message-id="n${n}"><div data-slot="aui_assistant-message-content"><div class="aui-md prose">
 <p><strong>Note ${n}:</strong> more text</p><div data-slot="code-card"><div><button type="button" aria-expanded="false"></button></div><div class="overflow-y-auto"><pre><code>{"n":${n}}</code></pre></div></div>
 <div class="aui-md-table"><table><colgroup><col style="width:50%"><col style="width:50%"></colgroup><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>${n}</td><td>x</td></tr></tbody></table></div></div></div></div>
 <div data-slot="aui_user-message-root"><div data-slot="aui_user-bubble-actions"><div data-context-menu-skip><div class="composer-human-message"><div class="sticky-human-clamp" data-clamped="true" style="line-height:20px"><span data-slot="aui_user-message-text">question ${n}</span></div></div><div class="absolute bottom-2"><time>12:0${n%10}</time></div></div></div></div>`;

// A jsdom window whose observers, listeners, timers and frames are counted. Frames and timers run only when the test says so.
function page(html=chatDom(),{style=''}={}){
  const w=new JSDOM(`<html lang="en" data-hermes-theme="Native" style="${style}"><head></head><body>${html}</body></html>`,{url:'https://fixture.invalid/#/A',runScripts:'outside-only',pretendToBeVisual:true}).window;
  const d=w.document,p={fired:[],mo:new Set(),ro:new Set(),timers:new Map(),frames:new Map(),listeners:new Map(),id:0};
  // No layout engine here: give the measured boxes a size so every measuring branch runs.
  const rect=(width,height)=>({left:0,top:0,right:width,bottom:height,width,height,x:0,y:0});
  w.Element.prototype.getBoundingClientRect=function(){return rect(300,80);};
  w.Range.prototype.getClientRects=function(){return [rect(200,20)];};
  const px={clientWidth:v=>v.classList?.contains('aui-md-table')?800:300,offsetWidth:()=>120,scrollHeight:()=>50,clientHeight:()=>100};
  for(const [k,f] of Object.entries(px))Object.defineProperty(w.HTMLElement.prototype,k,{configurable:true,get(){return f(this);}});
  for(const name of ['complete'])Object.defineProperty(w.HTMLImageElement.prototype,name,{configurable:true,get(){return true;}});
  w.CSS??={};w.CSS.escape=v=>v;w.navigator.locks={request:async(k,f)=>f()};
  const RealMO=w.MutationObserver;
  w.MutationObserver=class extends RealMO{constructor(cb){super((...a)=>{p.fired.push('mutation');return cb(...a);});}
    observe(...a){p.mo.add(this);return super.observe(...a);}disconnect(){p.mo.delete(this);return super.disconnect();}};
  // Like a browser, observe() delivers one first notification later (here on the next microtask), batched per observer,
  // for targets still observed then. Entries carry the sizes a browser gives, from the faked box above.
  const entry=target=>{const r=target.getBoundingClientRect(),box=[{inlineSize:r.width,blockSize:r.height}];return {target,contentRect:r,borderBoxSize:box,contentBoxSize:box};};
  w.ResizeObserver=class{constructor(cb){this.cb=cb;this.seen=new Set();this.fresh=new Set();}
    observe(t){this.seen.add(t);p.ro.add(this);this.fresh.add(t);if(this.fresh.size>1)return;
      queueMicrotask(()=>{const e=[...this.fresh].filter(x=>this.seen.has(x));this.fresh.clear();if(!e.length)return;p.fired.push('resize-observer');this.cb(e.map(entry),this);});}
    unobserve(t){this.seen.delete(t);if(!this.seen.size)p.ro.delete(this);}disconnect(){this.seen.clear();p.ro.delete(this);}};
  p.resize=()=>{for(const o of [...p.ro]){p.fired.push('resize-observer');o.cb([...o.seen].map(entry),o);}};
  const timer=(table,kind)=>(fn,ms=0,...a)=>{const id=++p.id;table.set(id,{fn:()=>{p.fired.push(kind);return fn(...a);},ms});return id;};
  w.setTimeout=timer(p.timers,'timeout');w.clearTimeout=id=>p.timers.delete(id);
  w.setInterval=timer(p.timers,'interval');w.clearInterval=id=>p.timers.delete(id);
  w.requestAnimationFrame=timer(p.frames,'frame');w.cancelAnimationFrame=id=>p.frames.delete(id);
  // Run what is queued, as many rounds as new work keeps arriving (a sweep may queue the next frame).
  p.run=async()=>{for(let i=0;i<30;i++){await settle();const jobs=[...p.frames,...p.timers];if(!jobs.length)return;
    for(const [id,j] of jobs){p.frames.delete(id);p.timers.delete(id);j.fn();}}throw Error('frames and timers never settled');};
  const targets=new Set([w,d,d.documentElement,d.body]),proto=w.EventTarget.prototype,add=proto.addEventListener,remove=proto.removeEventListener;
  const key=(t,o)=>typeof o==='boolean'?o:!!o?.capture;
  // jsdom's selector engine wires its own focus and mouse listeners on the window at the first query; those are not ours.
  const ours=()=>!/node_modules/.test(new Error().stack.split('\n')[3]||'');
  proto.addEventListener=function(type,fn,o){if(targets.has(this)&&fn&&ours()){const l=p.listeners.get(this)??new Set();p.listeners.set(this,l);
    if(![...l].some(e=>e.type===type&&e.fn===fn&&e.cap===key(type,o)))l.add({type,fn,cap:key(type,o)});}return add.call(this,type,fn,o);};
  proto.removeEventListener=function(type,fn,o){const l=p.listeners.get(this);if(l)for(const e of l)if(e.type===type&&e.fn===fn&&e.cap===key(type,o))l.delete(e);return remove.call(this,type,fn,o);};
  // What is still live. Anything but zeros here after a dispose is a leak.
  p.counts=()=>({observers:p.mo.size,resizeObservers:p.ro.size,
    listeners:[...p.listeners.entries()].reduce((n,[t,l])=>n+l.size,0),timers:p.timers.size,frames:p.frames.size});
  p.listenerTypes=()=>[...p.listeners.entries()].flatMap(([t,l])=>[...l].map(e=>(t===w?'window':t===d?'document':t===d.documentElement?'html':'body')+':'+e.type));
  p.zero={observers:0,resizeObservers:0,listeners:0,timers:0,frames:0};
  // Styles that clamp or trim a property may leave an empty attribute behind; that is reported apart from real leftovers.
  p.html=()=>d.documentElement.outerHTML;
  p.clipboard=[];Object.defineProperty(w.navigator,'clipboard',{configurable:true,value:{writeText:t=>{p.clipboard.push(t);return Promise.resolve();}}});
  return {w,d,p};
}
// register() of the whole plugin on a page, with a host whose atoms and settings count their open subscriptions.
// `listen` and `subscribe` shape what the host's unsubscribe returns: 'ok' (a function), 'none' (undefined), 'throws'.
// `fail` makes one host call throw during register(): 'settings' (host.settings), 'register' (ctx.register), 'page' (registerSettingsPage); the error is returned.
function mount({w,d,p},{plugin,initial={},listen='ok',subscribe='ok',oneBad=false,files,fail}){
  const raw=new Map(Object.entries(initial)),disposers=[],subs={open:0,made:0};
  const unsub=mode=>{subs.open++;subs.made++;let done=false;
    if(mode==='none')return undefined;
    return ()=>{if(mode==='throws')throw Error('unsubscribe failed');if(!done){done=true;subs.open--;}};};
  let n=0;const atom=v=>({get:()=>v,listen:()=>unsub(oneBad&&n++>0?'ok':listen)});
  const theme={themeName:'Native',mode:'light',resolvedMode:'light',theme:{colors:{background:'#ffffff',foreground:'#222222',card:'#eeeeee'}},availableThemes:[{name:'Native'}],setTheme(x){this.themeName=x;d.documentElement.dataset.hermesTheme=x;return true;}};
  const storage={get:(k,f)=>raw.has(k)?raw.get(k):f,set:(k,v)=>raw.set(k,v),remove:k=>raw.delete(k)};
  class Context{#s=storage;get storage(){return this.#s;}register(){if(fail==='register')throw Error('injected');return ()=>{};}registerSettingsPage(pg){if(fail==='page')throw Error('injected');this.page=pg;}onDispose(f){disposers.push(f);}setTimeout(){return ()=>{};}rest(){return Promise.resolve({enabled:false});}}
  const ctx=new Context();if(files)ctx.files=files;
  Object.assign(w,{useTheme:()=>theme,THEMES_AREA:'themes',requestTheme:x=>theme.setTheme(x),
    host:{state:{focusedStoredSessionId:atom('A'),focusedSessionId:atom('runA'),focusedSessionOwner:atom({connectionId:'fixture',profile:'temp'})},
      get settings(){if(fail==='settings')throw Error('injected');return {get:()=>100,set(){},subscribe:()=>unsub(subscribe)};}}});
  let cleanup,error;try{cleanup=plugin.register(ctx);}catch(e){if(!fail)throw e;error=e;}
  return {ctx,cleanup,error,disposers,subs,raw,theme};
}
// Evaluate the whole bundle in the window; the addons are its top-level constants (duzen, tabloKod, renkEkleri).
function load(w){
  const {plugin,addons}=w.eval(bundle.replace(/^import .*;$/gm,'').replace('export default {','globalThis.plugin={')+'\n({plugin,addons:{duzen,tabloKod,renkEkleri}})');
  return {plugin,addons};
}
const html=d=>d.documentElement.outerHTML;
const emptyAttrs=s=>s.replace(/ (?:style|class)=""/g,'');
// Everything the plugin may add to the page, by name.
const RESIDUE=/data-rt-|data-cs-|data-rm-|--rt-|rt-j-|rt-bold|rt-geometry/;
// Short failure messages: pages are long, so name the first place two of them differ instead of printing both.
const same=(a,b,what='DOM')=>{if(a===b)return;let i=0;while(a[i]===b[i])i++;
  throw new assert.AssertionError({message:`${what} differs at ${i}:\n  got  ...${a.slice(Math.max(0,i-60),i+80)}\n  want ...${b.slice(Math.max(0,i-60),i+80)}`});};
const has=(s,re,yes=true)=>assert.ok(re.test(s)===yes,`page ${yes?'lacks':'still has'} ${re}`);
const localState={focusedSessionOwner:{get:()=>({connectionId:'local',profile:'default'})},profile:{get:()=>'default'},connectionId:{get:()=>null}};
module.exports={same,has,bundle,page,load,mount,chatDom,newReply,settle,html,emptyAttrs,RESIDUE,desktop,localState};
