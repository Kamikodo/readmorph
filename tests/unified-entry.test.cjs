'use strict';
const test=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path');
const desktop=require('node:module').createRequire(path.join(require('node:os').homedir(),'.hermes/hermes-agent/apps/desktop/package.json'));
const React=desktop('react'), {JSDOM}=desktop('jsdom');
// Without an explicit package, derive the bundle from the current sources; the checked-in desktop/plugin.js may be stale.
const bundle=process.env.READMORPH_PACKAGE?fs.readFileSync(path.join(process.env.READMORPH_PACKAGE,'desktop/plugin.js'),'utf8'):require('node:child_process').execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.join(__dirname,'..'),encoding:'utf8'});
const chat='<section data-chat-surface data-session-anchor="session-tile:A" data-composer-target="tile:A"><div data-slot="aui_thread-viewport"><div data-slot="aui_thread-content"></div></div></section>';
function boot(t,initial={}){
  const w=new JSDOM('<html data-hermes-theme="Native" style="--theme-foreground:#242424"><body>'+chat+'<main></main></body></html>',{url:'https://fixture.invalid/#/A',runScripts:'outside-only',pretendToBeVisual:true}).window;
  global.window=w;global.document=w.document;global.IS_REACT_ACT_ENVIRONMENT=true;
  w.CSS??={};w.CSS.escape=v=>v;w.navigator.locks={request:async(k,f)=>f()};
  // Check real React mounts, not the modal focus management missing from jsdom.
  w.HTMLDialogElement.prototype.showModal??=function(){this.open=true;};w.HTMLDialogElement.prototype.close??=function(){this.open=false;};
  const d=w.document,raw=new Map(Object.entries(initial)),written=[],requests=[],timers=[],disposers=[];let page;
  const theme={themeName:'Native',mode:'light',resolvedMode:'light',theme:{colors:{background:'#ffffff',foreground:'#222222',card:'#eeeeee'}},availableThemes:[{name:'Native'}],setTheme(n){this.themeName=n;d.documentElement.dataset.hermesTheme=n;return true;}};
  const atom=v=>({get:()=>v}),storage={get:(k,f)=>raw.has(k)?raw.get(k):f,set:(k,v)=>{written.push(k);raw.set(k,v);},remove:k=>{written.push(k);raw.delete(k);}};
  class Context{#storage=storage;get storage(){return this.#storage;}register(){A.equal(this,ctx);return ()=>{};}registerSettingsPage(p){page=p;}onDispose(f){disposers.push(f);}setTimeout(f){timers.push(f);return ()=>{};}rest(){A.equal(this,ctx);return Promise.resolve({enabled:false});}}
  const ctx=Object.freeze(new Context());Object.assign(w,{h:React.createElement,useEffect:React.useEffect,useState:React.useState,useTheme:()=>theme,THEMES_AREA:'themes',host:{state:{focusedStoredSessionId:atom('A'),focusedSessionId:atom('runA'),focusedSessionOwner:atom({connectionId:'fixture',profile:'temp'})},settings:{get:()=>100,set(){},subscribe:()=>()=>{}}},requestTheme:n=>{requests.push(n);return theme.setTheme(n);}});
  const plugin=w.eval(bundle.replace(/^import .*;$/gm,'').replace('export default {','globalThis.plugin={')+'\nplugin');plugin.register(ctx);
  const root=desktop('react-dom/client').createRoot(d.querySelector('main'));
  t.after(async()=>{await React.act(()=>root.unmount());for(const f of disposers)f();w.close();delete global.document;delete global.window;});
  const render=()=>React.act(async()=>root.render(page.render()));const click=async selector=>{const el=d.querySelector(selector);A.ok(el,selector);A.equal(el.disabled,false,selector);await React.act(async()=>el.click());};
  return {w,d,raw,written,requests,timers,render,click,disposers,theme};
}
test('bundle: registered React page saves only on Save; active chat follows off/on, Restore/Undo, redraw and disposal',async t=>{
  const {d,w,raw,render,click,disposers}=boot(t,{kayitlar:[]});await render();
  A.equal(d.querySelectorAll('[role=tab]').length,5);A.equal(d.querySelector('#rt-tab-Reading, #rt-tab-Accessibility'),null);for(const n of ['Typography','Colors','Layout','Sidebar','Themes'])await click('#rt-tab-'+n);
  // Compare is one hold button on the single preview; with nothing unsaved there is nothing to compare.
  A.equal(d.querySelector('#compare').disabled,true);A.equal(d.querySelectorAll('.rt-preview-workspace .preview').length,1);A.ok(d.querySelector('.rt-preview-workspace > #rt-preview'));
  A.equal(d.querySelector('.rt-preview-workspace select, .rt-preview-workspace h3:not(.chat > h3), dialog[open]'),null);
  await click('header [aria-label="Search settings"]');A.ok(d.querySelector('dialog .rt-results button'));await click('dialog .rt-dialog-head button');
  const root=()=>d.querySelector('[data-chat-surface]'),active=()=>!!d.querySelector('[data-rm-reading],[data-rm-map],[data-rm-scope]');
  await click('#rt-tab-Layout');await click('#layout-shape .rt-geometry-presets button:nth-child(3)');await click('.rt-foot .primary');
  A.equal(active(),false);A.ok(root().hasAttribute('data-rt-geometry-root'));A.ok(w.localStorage.getItem('readmorph.appearance.v1.current-type'));A.equal(raw.has('current-type'),false);
  // V6.12: Restore is More → Restore defaults… → confirm; opening the menu or the dialog alone restores nothing.
  const restore=async()=>{
    await click('header .rt-more');A.equal(d.querySelector('header .rt-more').getAttribute('aria-expanded'),'true');A.ok(root().hasAttribute('data-rt-geometry-root'),'menu open: nothing restored');
    await click('.rt-menu [role=menuitem].rt-restore-item');A.ok(d.querySelector('dialog.rt-dialog .rt-confirm-restore'));A.equal(d.activeElement,d.querySelector('dialog.rt-dialog .rt-cancel'),'Cancel has the first focus');
    A.ok(root().hasAttribute('data-rt-geometry-root'),'dialog open: nothing restored');await click('dialog.rt-dialog .rt-confirm-restore');
    A.equal(d.querySelector('dialog.rt-dialog'),null);A.ok(d.activeElement?.matches('.rt-foot .rt-undo'),'after restore, Undo has the focus: '+d.activeElement?.outerHTML?.slice(0,80));
  };
  for(const [sel,on] of [['header [role=switch]',false],['header [role=switch]',true],[restore,false],['.rt-undo',true]]){await(typeof sel==='function'?sel():click(sel));const name=typeof sel==='function'?'restore':sel;A.equal(active(),false,name);A.equal(root().hasAttribute('data-rt-geometry-root'),on,name);}
  const old=root(),next=d.createRange().createContextualFragment(chat); // Fixed test markup, not session content.
  old.replaceWith(next);await new Promise(setImmediate);A.equal(old.hasAttribute('data-rt-geometry-root'),false);A.ok(root().hasAttribute('data-rt-geometry-root'));
  root().dataset.sessionAnchor='session-tile:B';await new Promise(setImmediate);A.equal(root().hasAttribute('data-rt-geometry-root'),false);A.equal(active(),false);
  root().dataset.sessionAnchor='session-tile:A';await new Promise(setImmediate);for(const f of disposers)f();A.equal(active(),false);A.equal(root().hasAttribute('data-rt-geometry-root'),false);
});
test('bundle: a refused theme switch rolls back storage and keeps the committed live effects',async t=>{
  const type={theme:'Native',layout:{},unified:{radius:7,focus:true}},before=JSON.stringify(type);
  const {d,raw,w,render,click,theme}=boot(t,{'current-type':type,kayitlar:[]});await render();
  await click('[aria-label="Beacon"]');
  theme.setTheme=n=>n==='Native';await click('.rt-foot .primary');
  A.match(d.querySelector('.rt-foot').textContent,/Not saved/);A.equal(JSON.stringify(raw.get('current-type')),before);A.equal(w.localStorage.length,0);
  const root=d.querySelector('[data-chat-surface]');A.equal(root.hasAttribute('data-rm-scope'),false);A.ok(root.hasAttribute('data-rt-geometry-root'));
});
test('bundle: saved legacy appearance at boot; another window invalidates the live look',async t=>{
  const type={theme:'Native',layout:{spacing:'wide'},unified:{outer:12,focus:true}};
  const {d,w,render,click,raw,written}=boot(t,{'current-type':type,kayitlar:[]});const root=d.querySelector('[data-chat-surface]');
  A.ok(root.hasAttribute('data-rt-geometry-root'));A.equal(root.hasAttribute('data-rm-scope'),false);A.deepEqual(written,[]);
  A.ok(Array.from(d.head.querySelectorAll('style')).some(s=>s.textContent.includes('margin-block-end: 20px')));
  await render();await click('#rt-tab-Layout');await click('#layout-shape .rt-geometry-presets button:nth-child(3)');
  raw.set('current-type',{...type,unified:{radius:1}});w.dispatchEvent(new w.StorageEvent('storage'));
  A.equal(root.hasAttribute('data-rt-geometry-root'),false);
  await click('.rt-foot .primary');A.deepEqual(written,[]);A.deepEqual(raw.get('current-type').unified,{radius:1});
});
for(const state of ['blocked','stale','fresh'])test('bundle: first-run timer and storage — '+state,t=>{
  const {d,w,requests,written,raw,timers}=boot(t,state==='blocked'?{geri:{version:99}}:{});
  if(state==='stale')raw.set('geri',{before:{theme:'Native',mode:'light',scale:100},last:{theme:'Native',mode:'light',scale:100}});
  for(const f of timers.slice())f();A.deepEqual(written,[]);
  A.equal(requests.length,state==='fresh'?1:0);A.equal(w.localStorage.length,state==='fresh'?2:0);
  if(state==='blocked'){A.equal(d.getElementById('okuma-temasi-default-width'),null);A.deepEqual(raw.get('geri'),{version:99});}
});

// Sidebar space savers: stored apart from every look, applied when switched, shown only with an applied Readmorph look that customizes the sidebar.
test('bundle: sidebar space savers apply at once, are stored in their own key, and never enter a look record',async t=>{
  const {d,w,raw,render,click,disposers}=boot(t,{kayitlar:[]});await render();
  const sheet=()=>d.getElementById('okuma-temasi-sidebar-extras'),sw=n=>`#rt-pane-Sidebar [role=switch][aria-label="${n}"], #rt-pane-Sidebar input[aria-label="${n}"]`;
  const tick=()=>new Promise(setImmediate),looks=()=>JSON.stringify([...raw])+JSON.stringify(Object.fromEntries(Array.from({length:w.localStorage.length},(_,i)=>[w.localStorage.key(i),w.localStorage.getItem(w.localStorage.key(i))])));
  A.equal(sheet(),null);
  await click('[aria-label="Beacon"]');await click('#rt-tab-Sidebar');await click(sw('Customize sidebar'));
  // A draft paints the preview only: nothing on the page before Save.
  A.equal(sheet(),null);A.ok(d.querySelector(sw('Filter summary')));A.equal(d.querySelector('.rt-sb-order'),null,'preview: summary out');
  await click('.rt-foot .primary');await tick();
  A.match(sheet().textContent,/machine-head: 1\.75rem/);A.match(sheet().textContent,/portal-sidebar-filter-bar:not\(:focus-within\)/);
  A.equal(raw.has('sidebar-extras'),false,'nothing stored while both are on');A.doesNotMatch(looks(),/FilterBar|CompactDevice|hideFilterBar|compactDevice/);
  // Switched off: stored and applied at once, and Save has nothing to do.
  await click(sw('Filter summary'));
  A.equal(JSON.stringify(raw.get('sidebar-extras')),JSON.stringify({hideFilterBar:false}));A.doesNotMatch(sheet().textContent,/filter-bar/);A.match(sheet().textContent,/machine-head/);
  A.equal(d.querySelector('.rt-foot .primary').disabled,true);A.ok(d.querySelector('.rt-sb-order'),'preview: summary back');
  await click(sw('Compact device row'));A.equal(JSON.stringify(raw.get('sidebar-extras')),JSON.stringify({hideFilterBar:false,compactDevice:false}));A.equal(sheet(),null);
  // The look records hold neither name, whatever the switches say.
  A.doesNotMatch(looks().replace(/\["sidebar-extras",\{[^}]*\}\]/,''),/FilterBar|CompactDevice|hideFilterBar|compactDevice/);
  await click(sw('Filter summary'));await click(sw('Compact device row'));A.equal(raw.has('sidebar-extras'),false);A.ok(sheet());
  // Readmorph off takes the sheet away and on brings it back; disposal removes it.
  await click('header [role=switch], header input[type=checkbox]');await tick();A.equal(sheet(),null);
  await click('header [role=switch], header input[type=checkbox]');await tick();A.ok(sheet());
  for(const f of disposers)f();A.equal(sheet(),null);
});
test('bundle: a stored space-saver preference is read at boot, writes nothing, and paints nothing without a customized sidebar',async t=>{
  const {d,raw,written,render,click}=boot(t,{'sidebar-extras':{hideFilterBar:false},kayitlar:[]});
  A.equal(d.getElementById('okuma-temasi-sidebar-extras'),null);A.deepEqual(written,[]);
  await render();await click('[aria-label="Beacon"]');await click('#rt-tab-Sidebar');
  const sw=n=>d.querySelector(`#rt-pane-Sidebar [role=switch][aria-label="${n}"], #rt-pane-Sidebar input[aria-label="${n}"]`),on=e=>(e.getAttribute('aria-checked')??String(e.checked))==='true';
  await click('#rt-pane-Sidebar [role=switch][aria-label="Customize sidebar"], #rt-pane-Sidebar input[aria-label="Customize sidebar"]');
  A.equal(on(sw('Filter summary')),true,'V6.4: affirmative switch, shown on while hideFilterBar is stored false');A.equal(on(sw('Compact device row')),true);A.equal(JSON.stringify(raw.get('sidebar-extras')),JSON.stringify({hideFilterBar:false}));
  // Discard, Reset sidebar and Restore defaults are about the look: none of them touches this preference.
  const kept=()=>A.equal(JSON.stringify(raw.get('sidebar-extras')),JSON.stringify({hideFilterBar:false}));
  await click('.rt-foot .rt-discard');kept();
  // Discard took the unsaved theme choice back too: choose it again, customize the sidebar and save, so the look is the applied one.
  await click('#rt-tab-Themes');await click('[aria-label="Beacon"]');await click('#rt-tab-Sidebar');
  await click('#rt-pane-Sidebar [role=switch][aria-label="Customize sidebar"], #rt-pane-Sidebar input[aria-label="Customize sidebar"]');await click('.rt-foot .primary');await new Promise(setImmediate);kept();
  A.match(d.getElementById('okuma-temasi-sidebar-extras').textContent,/machine-head/);A.doesNotMatch(d.getElementById('okuma-temasi-sidebar-extras').textContent,/filter-bar/);
  await click('.rt-more');{const r=[...d.querySelectorAll('.rt-menu button')].find(b=>b.textContent.trim()==='Reset sidebar');A.ok(r,'Reset sidebar shows its label');r.id='ue-reset-sidebar';}await click('#ue-reset-sidebar');kept();await click('.rt-foot .rt-discard');kept();
  // Another window turned the other switch off meanwhile: switching one here keeps that, instead of writing this window's old value back.
  raw.set('sidebar-extras',{hideFilterBar:false,compactDevice:false});
  await click('#rt-pane-Sidebar [role=switch][aria-label="Filter summary"], #rt-pane-Sidebar input[aria-label="Filter summary"]');
  A.equal(JSON.stringify(raw.get('sidebar-extras')),JSON.stringify({compactDevice:false}));A.equal(d.getElementById('okuma-temasi-sidebar-extras').textContent.includes('machine-head'),false);
  await click('.rt-restore');await new Promise(setImmediate);A.equal(JSON.stringify(raw.get('sidebar-extras')),JSON.stringify({compactDevice:false}));
});
