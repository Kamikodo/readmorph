'use strict';
// Shared helpers for the SYNTHETIC bench: the offline fixture host of tests/unified-browser*.cjs, a deterministic chat,
// in-page timing instruments, the optional counting probe and the statistics. Nothing here writes outside --out.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {createRequire}=require('node:module');
const fixture=require('../unified-browser-host.cjs');
const {launch,sha}=require('../polish-visual-host.cjs');
const desktop=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop'),req=createRequire(desktop+'/package.json');
const root=path.resolve(__dirname,'../..'),origin='https://readmorph.invalid';

// Same runtime as polish-visual-host native=true: real React, ReactDOM, the nous preset and the SDK's native controls.
function assets(){
  const groups={button:'Button',input:'Input',switch:'Switch',checkbox:'Checkbox','segmented-control':'SegmentedControl',select:'Select, SelectContent, SelectItem, SelectTrigger, SelectValue'};
  const sdk=fs.readFileSync(desktop+'/src/sdk/index.ts','utf8');let exports='';
  if(sha(sdk)==='81ade79b42d5d32cff9d0d1835f6639ab45e247829d8590272feb72d64e61bc9')
    groups.select='Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue';
  for(const [file,names] of Object.entries(groups)){if(!sdk.replace(/\s+/g,' ').includes(`export { ${names} } from '@/components/ui/${file}'`))throw Error('SDK export missing: '+names);exports+=`export {${names}} from './src/components/ui/${file}';\n`;}
  const runtime=req('esbuild').buildSync({absWorkingDir:desktop,stdin:{resolveDir:desktop,contents:`import * as React from 'react';import * as DOM from 'react-dom/client';import {THEME_PRESET_PALETTES} from '@hermes/shared/theme-presets';export {React,DOM};export const nous=THEME_PRESET_PALETTES.nous;\n${exports}`},jsx:'automatic',bundle:true,format:'esm',platform:'browser',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'},write:false}).outputFiles[0].text;
  const bundle=fs.readFileSync(root+'/desktop/plugin.js','utf8');
  return {bundle,runtimeSha:sha(runtime),sdkSha:sha(sdk),files:{'/runtime.js':runtime,'/react.js':`import {React} from './runtime.js';export const {createElement,useEffect,useState,useRef,useMemo,useCallback,useLayoutEffect}=React;export default React;`,
    '/sdk.js':`export const {host,THEMES_AREA,PALETTE_AREA,requestTheme,useTheme}=window.qa.sdk;export {${Object.values(groups).join(',')}} from './runtime.js';`,'/plugin.js':bundle}};
}
const html='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><script type=importmap>{"imports":{"react":"/react.js","@hermes/plugin-sdk":"/sdk.js"}}</script><body></body>';

// Counting probe, installed before any page script. Wraps observers, listeners, timers and rAF; counts what is live and what fired.
// shortcut: {once:true} and AbortSignal listener removal are not tracked; the bundle uses neither today (grep 'once:' / 'signal').
const PROBE=`(()=>{const W=window,fired={},ms={},hit=(k,t)=>{fired[k]=(fired[k]||0)+1;ms[k]=(ms[k]||0)+t};
const time=(k,f,self,a)=>{const t=performance.now();try{return f.apply(self,a)}finally{hit(k,performance.now()-t)}};
const mos=new Set(),ros=new Map(),touts=new Set(),ivs=new Set(),rafs=new Set(),lis=new Map(),wrapped=new WeakMap();
const MO=W.MutationObserver;W.MutationObserver=class extends MO{constructor(cb){super(function(r,o){return time('mo',cb,this,[r,o])})}observe(...a){mos.add(this);return super.observe(...a)}disconnect(){mos.delete(this);return super.disconnect()}};
const RO=W.ResizeObserver,rs=o=>ros.get(o)||ros.set(o,new Set()).get(o);W.ResizeObserver=class extends RO{constructor(cb){super(function(e,o){return time('ro',cb,this,[e,o])})}observe(t,...a){rs(this).add(t);return super.observe(t,...a)}unobserve(t){rs(this).delete(t);return super.unobserve(t)}disconnect(){ros.delete(this);return super.disconnect()}};
const sT=W.setTimeout,cT=W.clearTimeout,sI=W.setInterval,cI=W.clearInterval,rA=W.requestAnimationFrame,cA=W.cancelAnimationFrame;
W.setTimeout=function(f,d,...a){if(typeof f!=='function')return sT.call(W,f,d,...a);const id=sT.call(W,function(){touts.delete(id);return time('timeout',f,this,a)},d);touts.add(id);return id};
W.clearTimeout=function(id){touts.delete(id);return cT.call(W,id)};
W.setInterval=function(f,d,...a){if(typeof f!=='function')return sI.call(W,f,d,...a);const id=sI.call(W,function(){return time('interval',f,this,a)},d);ivs.add(id);return id};
W.clearInterval=function(id){ivs.delete(id);return cI.call(W,id)};
W.requestAnimationFrame=function(f){const id=rA.call(W,function(t){rafs.delete(id);return time('raf',f,this,[t])});rafs.add(id);return id};
W.cancelAnimationFrame=function(id){rafs.delete(id);return cA.call(W,id)};
const P=EventTarget.prototype,add=P.addEventListener,rem=P.removeEventListener,cap=o=>typeof o==='object'&&o!==null?!!o.capture:!!o;
const key=(t,type,o)=>t===W?'window:'+type+'|'+cap(o):t===W.document?'document:'+type+'|'+cap(o):null;
P.addEventListener=function(type,f,o){if(typeof f!=='function')return add.call(this,type,f,o);let w=wrapped.get(f);if(!w){w=function(e){return time('event:'+e.type,f,this,[e])};wrapped.set(f,w)}
  const k=key(this,type,o);if(k){let s=lis.get(k);if(!s)lis.set(k,s=new Set());s.add(f)}return add.call(this,type,w,o)};
P.removeEventListener=function(type,f,o){const k=key(this,type,o);if(k)lis.get(k)?.delete(f);return rem.call(this,type,(typeof f==='function'&&wrapped.get(f))||f,o)};
W.__probe={snap:()=>({mo:mos.size,ro:[...ros.values()].filter(s=>s.size).length,listeners:Object.fromEntries([...lis].filter(([,s])=>s.size).map(([k,s])=>[k,s.size])),timeouts:touts.size,intervals:ivs.size,rafs:rafs.size,fired:{...fired},ms:{...ms}})};})();`;

// Runs in the page before the plugin. MO "first" is created before register and MO "last" after the plugin's observers (arm()),
// so mutation observers, which run in creation order, bracket the plugin's callbacks. rAF works the same way inside one frame.
function setupInPage({fixtureText}){return (async()=>{
  if(navigator.onLine)throw Error('not offline');
  const {React,DOM,nous}=await import('/runtime.js');
  window.qa=(0,eval)('('+fixtureText+')')(React,DOM,nous,{lang:'en',scheme:'light',shell:'Classic'});
  // Desktop's requestTheme returns whether the name resolved (src/themes/request.ts); the fixture's returns undefined, which the
  // plugin reads as a refusal and retries 40 × 250 ms. Give it the SDK's boolean so "on" is a settled state.
  const setTheme=qa.sdk.requestTheme;qa.sdk.requestTheme=n=>{try{setTheme(n);return true}catch{return false}};
  const b=window.bench={nous,marks:[],lt:[]},all={subtree:true,childList:true,attributes:true,characterData:true};
  b.first=new MutationObserver(()=>b.marks.push(['f',performance.now()]));b.first.observe(document.documentElement,all);
  new PerformanceObserver(l=>{for(const e of l.getEntries())b.lt.push(e.duration)}).observe({type:'longtask'});
  document.addEventListener('selectionchange',()=>{b.selFirst=performance.now()});
  const raf=()=>new Promise(r=>requestAnimationFrame(()=>r()));b.frames=async(n=2)=>{for(let i=0;i<n;i++)await raf()};
  b.arm=()=>{b.last?.disconnect();b.last=new MutationObserver(()=>{b.marks.push(['l',performance.now()]);b.onLast?.()});b.last.observe(document.documentElement,all);
    if(!b.selArmed){b.selArmed=true;document.addEventListener('selectionchange',()=>{b.selLast=performance.now();b.selDone?.()})}};
  // One step: total = from the change until the frame after it is rendered (incl. style, layout, ResizeObserver);
  // cb = plugin callback time = sum of first..last MO spans + the span of rAF callbacks registered before ours in that frame.
  // shortcut: an rAF a plugin schedules from a second MO round lands after our closing rAF; it stays in total, not in cb.
  b.step=fn=>new Promise(res=>{const m=b.marks;m.length=0;let ra=null,rl=null,armed=false;
    b.onLast=()=>{if(!armed){armed=true;requestAnimationFrame(()=>{rl=performance.now()})}};
    requestAnimationFrame(()=>{ra=performance.now();const ch=new MessageChannel();ch.port1.onmessage=()=>{const end=performance.now();b.onLast=null;
      let mo=0,start=null;for(const [k,t] of m){if(rl!=null&&t>ra&&t<rl)continue;if(k==='f')start=t;else if(start!=null){mo+=t-start;start=null}}
      res({total:end-t0,sync:t1-t0,cb:mo+(rl!=null?rl-ra:0),mo,raf:rl!=null?rl-ra:0})};ch.port2.postMessage(0)});
    const t0=performance.now();fn();const t1=performance.now();});
  b.load=async(register)=>{const t0=performance.now();const mod=(await import('/plugin.js')).default;const t1=performance.now();if(mod.id!=='okuma-temasi')throw Error('wrong plugin');b.plugin=mod;
    // The fixture seeds 'kayitlar':[], which reads as an existing profile; removed so register takes the fresh-install path and applies its first look (Calm).
    if(register){qa.ctx.storage.remove('kayitlar');mod.register(qa.ctx)}return {import:t1-t0,register:performance.now()-t1}};
  // A fresh ctx per register for the on/off cycle; the fixture's own ctx accepts one settings page only. Storage is shared, as a profile is.
  b.makeCtx=()=>{const offs=[],cleanups=[],c={...qa.ctx,register(item){const off=qa.ctx.register(item);offs.push(off);return off},registerSettingsPage(){},onDispose:f=>cleanups.push(f)};
    c.dispose=()=>{for(const f of cleanups)f();for(const f of offs)f?.()};return c};
  b.content=()=>document.querySelector('#fixture-A [data-slot="aui_thread-content"]');
  b.mountLong=htmlText=>{const t=document.createElement('template');t.innerHTML=htmlText;b.content().replaceChildren(t.content)};
  b.residue=()=>{let attrs=0,classes=0,vars=0;const names={};for(const el of document.querySelectorAll('*')){for(const a of el.attributes)if(/^data-(rt|rm|cs)-/.test(a.name)){attrs++;names[a.name]=(names[a.name]||0)+1}
      for(const c of el.classList)if(c.startsWith('rt-'))classes++;if(el.getAttribute('style')?.includes('--rt-'))vars++}
    return {styles:document.querySelectorAll('style').length,styleIds:[...document.querySelectorAll('style[id]')].map(s=>s.id),attrs,attrNames:names,classes,inlineVars:vars,fonts:document.fonts.size,theme:document.documentElement.dataset.hermesTheme,...(window.__probe?{probe:__probe.snap()}:{})}};
})();}

async function openPage(browser,A,{probe=false}={}){
  const ctx=await browser.newContext({offline:true,serviceWorkers:'block',locale:'en',colorScheme:'light',deviceScaleFactor:1,viewport:{width:1440,height:900}}),issues=[];
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===origin&&r.request().method()==='GET'&&(u.pathname==='/'||Object.hasOwn(A.files,u.pathname)))return r.fulfill({contentType:u.pathname==='/'?'text/html;charset=utf-8':'text/javascript;charset=utf-8',body:u.pathname==='/'?html:A.files[u.pathname]});issues.push('blocked '+u.href);return r.abort()});
  if(probe)await ctx.addInitScript(PROBE);
  const p=await ctx.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>issues.push(e.message));p.on('console',m=>{if(m.type()==='error')issues.push(m.text())});
  await p.goto(origin);const cdp=await ctx.newCDPSession(p);await cdp.send('Performance.enable');
  await p.evaluate(setupInPage,{fixtureText:fixture.toString()});
  const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  return {p,cdp,issues,metrics,close:()=>ctx.close()};
}

// Deterministic chat: index-based, no randomness. Markup follows Hermes' slots (code-card.tsx, markdown-table.tsx, user-message.tsx) closely enough for the sweeps' selectors.
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const words=['reading','column','palette','contrast','window','message','layout','render','token','stream','table','focus','margin','glyph','sample'];
const sentence=(i,n=14)=>{let s='';for(let k=0;k<n;k++)s+=(k?' ':'')+words[(i*7+k*3)%words.length];return s[0].toUpperCase()+s.slice(1)+'.';};
const codeCard=text=>`<div data-slot="code-card"><div data-slot="code-card-body"><div class="overflow-y-auto" style="max-height:121px;overflow-y:auto"><pre><code class="block whitespace-pre">${esc(text)}</code></pre></div><div><button type="button" aria-expanded="false">Expand</button></div></div></div>`;
const jsonText=k=>JSON.stringify({id:k,name:'item-'+k,tags:['a','b','c'].map(t=>t+k),nested:{ok:k%2===0,count:k*3,ratio:k/7}},null,2);
const jsText=k=>Array.from({length:8},(_,j)=>`const v${k}_${j} = compute(${k}, ${j}); // ${words[(k+j)%words.length]}`).join('\n');
const table=(k,rows=5)=>`<div class="aui-md-table"><table><thead><tr>${['Name','Value','Unit','Note'].map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${Array.from({length:rows},(_,r)=>`<tr><td>row ${k}.${r}</td><td>${(k*31+r*7)%997}</td><td>ms</td><td>${words[(k+r)%words.length]}</td></tr>`).join('')}</tbody></table></div>`;
function longChat(n=1000,collect){
  const out=[];let code=0,tables=0;
  for(let i=0;i<n;i++){
    if(i%2===0){out.push(`<div data-slot="aui_user-message-root"><div data-slot="aui_user-bubble-actions"><div data-context-menu-skip><button type="button" class="composer-human-message"><div data-slot="aui_user-message-text">${sentence(i,10)}</div></button><div class="absolute bottom-2"><time>12:${String(i%60).padStart(2,'0')}</time></div></div></div></div>`);continue;}
    const k=(i-1)/2;let body=`<p>${sentence(i)} ${sentence(i+1)}</p>`;
    if(k%4===1)body+=`<p><strong>Note:</strong> ${sentence(i+2,8)}</p>`;
    if(k%3===0)body+=`<ul>${[0,1,2].map(j=>`<li>${sentence(i+j,6)}</li>`).join('')}</ul>`;
    if(k%2===0){body+=codeCard(k%4===0?jsonText(k):jsText(k));code++;}
    if(k%5===0){body+=table(k);tables++;}
    body+=`<p>${sentence(i+3)}</p>`;
    if(collect)collect(body);
    out.push(`<div data-slot="aui_assistant-message-root" data-role="assistant" data-message-id="m${i}"><div data-slot="aui_assistant-message-content"><div class="aui-md prose">${body}</div></div></div>`);
  }
  return {html:out.join(''),messages:n,code,tables};
}

// Streaming plan, run in the page: 400 steps into one new assistant message. 0-99 paragraphs, 100-199 a growing code block,
// 200-299 a growing JSON block (textContent replaced each step, as a re-render does), 300-399 a growing table.
function streamInPage({steps,resume=false,activity=false}){return (async()=>{
  const b=window.bench,content=b.content(),msg=document.createElement('div');
  msg.innerHTML='<div data-slot="aui_assistant-message-root" data-role="assistant" data-message-id="stream"><div data-slot="aui_assistant-message-content"><div class="aui-md prose"></div></div></div>';
  qa.sdk.host.state.busy.set(true);if(!resume){content.append(msg.firstChild);await b.frames(2);}
  const prose=content.querySelector('[data-message-id="stream"] .prose'),W=['alpha','beta','gamma','delta','theta','kappa'];
  const json=k=>JSON.stringify({items:Array.from({length:k},(_,i)=>({id:i,label:'x'+i}))},null,2);
  const status=activity?prose.parentElement.querySelector('.aui-wait-label'):null;
  if(activity&&!status)throw Error('missing status fixture');
  let p,code,jcode,tbody;const lt0=b.lt.length,res=[];
  for(let i=0;i<steps;i++){const q=Math.floor(i/(steps/4)),j=i%(steps/4);
    res.push(await b.step(()=>{
      if(status)status.firstChild.data='Running '+i;
      if(q===0){if(j%10===0){p=document.createElement('p');prose.append(p)}p.append(' '+W[i%W.length]+i)}
      else if(q===1){if(j===0){prose.insertAdjacentHTML('beforeend','<div data-slot="code-card"><div data-slot="code-card-body"><div class="overflow-y-auto" style="max-height:121px;overflow-y:auto"><pre><code></code></pre></div><div><button type="button" aria-expanded="false">Expand</button></div></div></div>');code=prose.lastElementChild.querySelector('code')}code.append(`let v${j} = step(${j});\n`)}
      else if(q===2){if(j===0){prose.insertAdjacentHTML('beforeend','<div data-slot="code-card"><div data-slot="code-card-body"><div class="overflow-y-auto" style="max-height:121px;overflow-y:auto"><pre><code></code></pre></div><div><button type="button" aria-expanded="false">Expand</button></div></div></div>');jcode=prose.lastElementChild.querySelector('code')}
        const full=json(1+Math.floor(j/4)),last=j===steps/4-1;jcode.textContent=last?full:full.slice(0,Math.max(1,Math.floor(full.length*((j%4)+1)/5)))}
      else{if(j===0){prose.insertAdjacentHTML('beforeend','<div class="aui-md-table"><table><thead><tr><th>Step</th><th>Name</th><th>Value</th><th>Note</th></tr></thead><tbody></tbody></table></div>');tbody=prose.lastElementChild.querySelector('tbody')}
        tbody.insertAdjacentHTML('beforeend',`<tr><td>${j}</td><td>${W[j%W.length]}</td><td>${j*13%101}</td><td>row ${j}</td></tr>`)}
    }));}
  qa.sdk.host.state.busy.set(false);await b.frames(2);
  return {res,longtasks:b.lt.slice(lt0).filter(d=>d>50).length};
})();}

// Statistics over measured repetitions (warm-up excluded by the caller).
const sorted=a=>[...a].sort((x,y)=>x-y);
const median=a=>{const s=sorted(a),n=s.length;return n?(n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2):NaN};
const pct=(a,q)=>{const s=sorted(a);return s.length?s[Math.min(s.length-1,Math.max(0,Math.ceil(q*s.length)-1))]:NaN};
function stats(a){const n=a.length,mean=a.reduce((x,y)=>x+y,0)/n,sd=Math.sqrt(a.reduce((x,y)=>x+(y-mean)**2,0)/Math.max(1,n-1));
  return {n,median:median(a),p95:pct(a,.95),min:Math.min(...a),max:Math.max(...a),cv:mean?sd/Math.abs(mean):0};}
function slope(ys){const n=ys.length,xm=(n-1)/2,ym=ys.reduce((a,b)=>a+b,0)/n;let num=0,den=0;ys.forEach((y,x)=>{num+=(x-xm)*(y-ym);den+=(x-xm)**2});return den?num/den:0;}

module.exports={assets,openPage,launch,sha,longChat,streamInPage,stats,median,pct,slope,root,req,desktop};

if(require.main===module){// self-check: node tests/bench/lib.cjs
  const A=require('node:assert/strict');A.equal(median([3,1,2]),2);A.equal(median([4,1,2,3]),2.5);A.equal(pct([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20],.95),19);
  A.equal(slope([1,3,5,7]),2);A.equal(stats([2,2,2]).cv,0);const c=longChat(1000);A.equal(longChat(1000).html,c.html);A.equal(c.code,250);A.equal(c.tables,100);console.log('lib self-check ok',{code:c.code,tables:c.tables,bytes:c.html.length});
}
