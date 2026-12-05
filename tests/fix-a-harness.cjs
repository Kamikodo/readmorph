'use strict';
// Shared fixtures for the fix-a-*.test.cjs files: the Layout controls with a stub kit, and the whole bundle mounted in jsdom.
const A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const source=part=>fs.readFileSync(path.join(__dirname,'../src',part),'utf8');

// Same boundary as tests/unified-geometry.test.cjs: real controls, stub widgets that keep their props.
function layoutControls({unified={},layoutDraft={},spacing='normal',defaults={a:true,b:false}}={}) {
  const normalize=v=>({...defaults,...(v||{})});
  const [controls,categoryReset]=Function('uiText','spacings','normalizeLayout',source('addons/unified-geometry.js')+source('panel/unified-geometry.js')+';return [unifiedLayoutControls,layoutCategoryReset]')(v=>v,[],normalize);
  const h=(tag,props,...children)=>({tag,props:props||{},children:children.flat(Infinity)});
  const ui=Object.fromEntries(['button','range','select','switch','color','group','segment'].map(tag=>[tag,props=>h(tag,props,props.children)]));
  const state={unified,layoutDraft:normalize(layoutDraft),spacing,shortAnswersCalls:0};
  const render=()=>{const list=[];(function visit(n){if(n&&typeof n==='object'){list.push(n);n.children.forEach(visit);}})(controls({h,ui,t:k=>k==='sampleLocale'?'en':k,
    draft:{unified:state.unified},current:true,layout:{spacing:state.spacing},layoutDraft:state.layoutDraft,layoutDirty:false,say(){},
    change:(key,v)=>{A.equal(key,'unified');state.unified=v;},
    setLayoutDraft:f=>{state.layoutDraft=typeof f==='function'?f(state.layoutDraft):f;},
    changeLayout:(k,v)=>{A.equal(k,'spacing');state.spacing=v;},
    shortAnswers:h('short-answers',{onChange:()=>state.shortAnswersCalls++})}));return list;};
  const find=(tag,label)=>render().find(n=>n.tag===tag&&(n.props.label===label||n.props['aria-label']===label))?.props;
  // The category reset the shell shows by the Layout title.
  const reset=()=>categoryReset({draft:{unified:state.unified},layout:{spacing:state.spacing},layoutDraft:state.layoutDraft,
    change:(key,v)=>{A.equal(key,'unified');state.unified=v;},setLayoutDraft:f=>{state.layoutDraft=typeof f==='function'?f(state.layoutDraft):f;},
    changeLayout:(k,v)=>{A.equal(k,'spacing');state.spacing=v;}});
  return {state,render,find,reset};
}

function boot(t,initial={},lang='en'){
  const desktop=require('node:module').createRequire(path.join(require('node:os').homedir(),'.hermes/hermes-agent/apps/desktop/package.json'));
  const React=desktop('react'), {JSDOM}=desktop('jsdom');
  const bundle=require('node:child_process').execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.join(__dirname,'..'),encoding:'utf8'});
  const chat='<section data-chat-surface data-session-anchor="session-tile:A" data-composer-target="tile:A"><div data-slot="aui_thread-viewport"><div data-slot="aui_thread-content"></div></div></section>';
  const w=new JSDOM(`<html lang="${lang}" data-hermes-theme="Native" style="--theme-foreground:#242424"><body>${chat}<main></main></body></html>`,{url:'https://fixture.invalid/#/A',runScripts:'outside-only',pretendToBeVisual:true}).window;
  global.window=w;global.document=w.document;global.IS_REACT_ACT_ENVIRONMENT=true;
  w.CSS??={};w.CSS.escape=v=>v;w.navigator.locks={request:async(k,f)=>f()};
  w.HTMLDialogElement.prototype.showModal??=function(){this.open=true;};w.HTMLDialogElement.prototype.close??=function(){this.open=false;};
  const d=w.document,raw=new Map(Object.entries(initial)),disposers=[];let page;
  const theme={themeName:'Native',mode:'light',resolvedMode:'light',theme:{colors:{background:'#ffffff',foreground:'#222222',card:'#eeeeee'}},availableThemes:[{name:'Native'}],setTheme(n){this.themeName=n;d.documentElement.dataset.hermesTheme=n;return true;}};
  const atom=v=>({get:()=>v}),storage={get:(k,f)=>raw.has(k)?raw.get(k):f,set:(k,v)=>raw.set(k,v),remove:k=>raw.delete(k)};
  class Context{#storage=storage;get storage(){return this.#storage;}register(){return ()=>{};}registerSettingsPage(p){page=p;}onDispose(f){disposers.push(f);}setTimeout(){return ()=>{};}rest(){return Promise.resolve({enabled:false});}}
  const ctx=Object.freeze(new Context());
  Object.assign(w,{h:React.createElement,useEffect:React.useEffect,useState:React.useState,useTheme:()=>theme,THEMES_AREA:'themes',host:{state:{focusedStoredSessionId:atom('A'),focusedSessionId:atom('runA'),focusedSessionOwner:atom({connectionId:'fixture',profile:'temp'})},settings:{get:()=>100,set(){},subscribe:()=>()=>{}}},requestTheme:n=>theme.setTheme(n)});
  const plugin=w.eval(bundle.replace(/^import .*;$/gm,'').replace('export default {','globalThis.plugin={')+'\nplugin');plugin.register(ctx);
  const root=desktop('react-dom/client').createRoot(d.querySelector('main'));
  t.after(async()=>{await React.act(()=>root.unmount());for(const f of disposers)f();w.close();delete global.document;delete global.window;});
  const act=f=>React.act(async()=>f());
  const render=()=>act(()=>root.render(page.render()));
  const click=async selector=>{const el=d.querySelector(selector);A.ok(el,selector);A.equal(el.disabled,false,selector);await act(()=>el.click());};
  const type=async(selector,value)=>{const el=d.querySelector(selector);A.ok(el,selector);
    Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(el,value);await act(()=>el.dispatchEvent(new w.Event('input',{bubbles:true})));};
  return {w,d,raw,render,click,type};
}
module.exports={layoutControls,boot};
