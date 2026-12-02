'use strict';
// Serialized into the isolated document. This is a mock SDK, NOT a mocked Page or a Hermes shell.
module.exports = function fixture(React, DOM, nous, {lang, scheme, shell}) {
  const html=document.documentElement, mount=document.createElement('div'), chats=document.createElement('div');
  html.lang=lang;if(shell==='Redesigned')html.dataset.shell='portal';
  document.body.style.cssText='margin:0;background:var(--theme-background-seed);color:var(--theme-foreground);font-family:system-ui';
  mount.style.cssText='height:100vh;overflow:auto';document.body.append(mount,chats);
  function atom(value){const subs=new Set();const listen=f=>(subs.add(f),()=>subs.delete(f));return {get:()=>value,listen,subscribe:f=>{f(value);return listen(f)},stage:v=>{value=v},emit:()=>{for(const f of subs)f(value)},set:v=>{value=v;for(const f of subs)f(v)}}}
  const state={};for(const [k,v] of Object.entries({activeSessionId:'runtime-A',focusedSessionId:'runtime-A',focusedStoredSessionId:'A',focusedSessionOwner:{connectionId:'fixture',profile:'qa'},busyBySession:{},busy:false}))state[k]=atom(v);
  const scale=atom(100),changes=atom(0),settings={get:k=>k==='chatTextScale'?scale.get():undefined,set:(k,v)=>{if(k!=='chatTextScale')throw Error(k);scale.set(v)},subscribe:(k,fn)=>scale.listen(fn)};
  const host={state,settings},themes=new Map([['nous',{...nous,name:'nous',label:'Nous',typography:{}}]]);let themeName='nous',mode='system',page,root,short=false;
  const tick=()=>changes.set(changes.get()+1),resolved=()=>mode==='system'?scheme:mode;
  const sheet=document.createElement('style');document.head.append(sheet);
  function paint(){const theme=themes.get(themeName);if(!theme)throw Error('Unknown fixture theme: '+themeName);const c=resolved()==='dark'?{...theme.colors,...theme.darkColors}:theme.colors;
    for(const [k,v] of Object.entries(c))html.style.setProperty('--dt-'+k.replace(/[A-Z]/g,l=>'-'+l.toLowerCase()),v);
    for(const [k,v] of Object.entries({'theme-foreground':c.foreground,'theme-primary':c.primary,'theme-secondary':c.secondary,'theme-background-seed':c.background,'theme-card-seed':c.card,'theme-sidebar-seed':c.sidebarBackground||c.background,'theme-elevated-seed':c.popover}))html.style.setProperty('--'+k,v);
    html.dataset.hermesTheme=themeName;html.classList.toggle('dark',resolved()==='dark');html.style.colorScheme=resolved();sheet.textContent=theme.customCSS||'';tick();}
  paint();const setTheme=n=>{themeName=n;paint()},setMode=m=>{mode=m;paint()};
  const sdk={host,THEMES_AREA:'themes',PALETTE_AREA:'palette',requestTheme:setTheme,useTheme(){React.useSyncExternalStore(changes.listen,changes.get);const th=themes.get(themeName);return {themeName,mode,resolvedMode:resolved(),theme:{...th,colors:resolved()==='dark'?{...th.colors,...th.darkColors}:th.colors},availableThemes:[...themes.values()],setTheme,setMode}}};
  const mem=new Map([['kayitlar',[]]]),cleanups=new Set();
  const ctx={storage:{get:(k,d)=>mem.has(k)?structuredClone(mem.get(k)):d,set:(k,v)=>mem.set(k,structuredClone(v)),remove:k=>mem.delete(k)},
    rest:async(url,opts)=>{if(url!=='/short-answers')throw Error('Unexpected REST');if(opts?.method==='PUT')short=opts.body.enabled;return {enabled:short}},
    register(item){if(item.area==='themes')themes.set(item.data.name,item.data);return ()=>{if(item.area==='themes')themes.delete(item.data.name)}},
    registerSettingsPage(s){if(page||s.id!=='ayarlar'||typeof s.render!=='function')throw Error('Unexpected Page registration');page=s},onDispose:f=>cleanups.add(f)};
  const route=r=>{location.hash=r};
  // Offer one coherent identity snapshot; atom delivery timing is not a tested SDK feature.
  function focusChat(id){state.focusedStoredSessionId.stage(id);state.focusedSessionId.stage('runtime-'+id);state.focusedStoredSessionId.emit();state.focusedSessionId.emit()}
  function openChat(id='A',length=1){if(root){root.unmount();root=null}mount.hidden=true;chats.hidden=false;route('/'+id);chats.replaceChildren();
    for(const name of ['A','B']){const tile=document.createElement('section');tile.dataset.chatSurface='';tile.dataset.sessionAnchor=name==='A'?'workspace':'session-tile:B';tile.dataset.composerTarget=name==='A'?'main':'tile:B';tile.id='fixture-'+name;
      tile.innerHTML=`<div data-slot="aui_thread-viewport"><div data-slot="aui_thread-content"><div data-slot="aui_assistant-message-root" data-role="assistant" data-message-id="same-id"><div data-slot="aui_assistant-message-content"><div class="aui-md prose"><h2>Topic-${name}</h2><p>Passage-${name}</p><pre>Code-${name}</pre><table><tr><td>Table-${name}</td></tr></table></div></div></div></div></div><textarea aria-label="Fixture composer"></textarea>`;
      const body=tile.querySelector('.prose');if(name==='A')for(let i=1;i<length;i++){const p=document.createElement('p');p.textContent=`Fixture paragraph ${i}. `+'Synthetic text. '.repeat(12);body.append(p)}chats.append(tile)}focusChat(id);}
  function settingsPage(){route('/settings?tab=plugins');chats.hidden=true;mount.hidden=false;root=DOM.createRoot(mount);const el=page.render();if(!React.isValidElement(el))throw Error('Registered render did not return React element');root.render(el)}
  return {sdk,ctx,openChat,settingsPage,focusChat,version:React.version,dom:DOM.version,stored:()=>JSON.stringify([[...mem],{...localStorage},themeName,mode,scale.get()]),
    dispose(){root?.unmount();for(const f of cleanups)f()}};
};
