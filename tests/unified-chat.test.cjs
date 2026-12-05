'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {createRequire} = require('node:module');
// Reuse the reference Desktop test DOM; never boot Hermes or load a user profile.
const desktop = createRequire(path.join(os.homedir(), '.hermes/hermes-agent/apps/desktop/package.json'));
const {JSDOM} = desktop('jsdom');
const source = file => fs.readFileSync(path.join(__dirname, '../src', file), 'utf8');
const row = (id, html) => `<div data-role="assistant" data-message-id="${id}" data-slot="aui_assistant-message-root"><div data-slot="aui_assistant-message-content"><div class="aui-md prose">${html}</div></div></div>`;
const surface = (anchor, rows) => `<section data-chat-surface data-session-anchor="${anchor}" data-composer-target="${anchor==='workspace'?'main':'tile:'+anchor.slice(13)}"><div data-slot="aui_thread-viewport"><div data-slot="aui_thread-content">${rows}</div></div><textarea></textarea></section>`;
function atom(value){const subs=new Set();return {get:()=>value,listen:f=>(subs.add(f),()=>subs.delete(f)),set(v){value=v;for(const f of subs)f(v)},subs};}
const turn = () => new Promise(resolve=>setImmediate(resolve));
function setup(t, rows=row('m1','<h2>Topic</h2><p>First</p><h3>Detail</h3><pre>const a = 1;</pre><table><tr><th>Col</th></tr><tr><td>Cell</td></tr></table>')){
 const dom=new JSDOM(surface('workspace',rows)+surface('session-tile:B',row('m1','<p>Other</p>')),{url:'https://fixture.invalid/#/A',runScripts:'outside-only'});
 const w=dom.window,d=w.document;
 const state={focusedStoredSessionId:atom('A'),focusedSessionId:atom('rA'),activeSessionId:atom('rA'),focusedSessionOwner:atom({connectionId:'local',profile:'test'}),busyBySession:atom({}),busy:atom(false)};
 let cleanup;const create=w.eval(source('addons/unified-geometry.js')+'\n'+source('addons/unified-chat-reading.js')+'\n'+source('addons/unified-chat.js')+'\ncreateUnifiedChat');const chat=create({state},{onDispose:f=>cleanup=f});t.after(()=>{chat.dispose();w.close();});
 const root=d.querySelector('section'), qs=s=>root.querySelector(s);
 function key(el,key,altKey=false){el.focus();const e=new w.KeyboardEvent('keydown',{key,altKey,bubbles:true,cancelable:true});el.dispatchEvent(e);return e.defaultPrevented;}
 return {chat,state,w,d,root,qs,key,cleanup};
}
test('snapshot uses only proven rendered prose; bounded, independent copies and local selection',t=>{
 const {chat,w,d,root,qs,state}=setup(t,row('old','<p>older</p>')+row('middle','<p>middle</p>')+row('m','<p>Hello <em>there</em><span hidden>Hidden</span><button>Copy</button></p><p>'+ 'L'.repeat(32000)+'</p>'));
 const range=d.createRange();range.selectNodeContents(qs('em'));w.getSelection().addRange(range);
 const snap=chat.snapshot();assert.equal(snap.responses.length,2);assert.equal(snap.selection,'there');assert.equal(snap.responses.at(-1).id,'m');assert.match(snap.responses.at(-1).text,/Hello there/);assert.doesNotMatch(snap.responses.at(-1).text,/Hidden|Copy|Other/);assert.ok(snap.responses.at(-1).text.length<=12000);
 snap.responses[0].text='changed';assert.notEqual(chat.snapshot().responses[0].text,'changed');assert.equal(root.querySelector('[data-rm-reading]'),null);
 root.hidden=true;assert.equal(chat.snapshot(),null);root.hidden=false;state.focusedSessionOwner.set(null);assert.equal(chat.snapshot(),null);
});
test('split identity, ambiguous roots, settings cache and immediate invalidation', async t=>{
 const {chat,state,d,w,root}=setup(t);assert.equal(chat.snapshot().responses[0].id,'m1');
 state.focusedSessionId.set('rB');state.focusedStoredSessionId.set('B');assert.equal(chat.snapshot().responses[0].text,'Other');
 const tile=d.querySelectorAll('section')[1];const copy=tile.cloneNode(true);d.body.append(copy);assert.equal(chat.snapshot(),null);copy.remove();
 assert.equal(chat.snapshot().responses[0].text,'Other');w.location.hash='/settings';tile.remove();root.remove();await turn();assert.equal(chat.snapshot().responses[0].text,'Other');
 state.focusedSessionOwner.set({connectionId:'other',profile:'test'});assert.equal(chat.snapshot(),null);
});
test('reused DOM with an old owner is not evidence for the new session; preview and duplicate ids fail closed',t=>{
 const {chat,state,d,root}=setup(t);const initial=chat.snapshot();assert.ok(initial);state.focusedSessionOwner.set({connectionId:'other',profile:'test'});assert.equal(chat.snapshot(),null);
 const old=root.querySelector('[data-message-id]');old.replaceWith(old.cloneNode(true));assert.notEqual(chat.snapshot().sessionKey,initial.sessionKey);
 const next=root.querySelector('[data-message-id]');next.after(next.cloneNode(true));assert.equal(chat.snapshot(),null);root.setAttribute('data-okuma-preview','');next.nextSibling.remove();assert.equal(chat.snapshot(),null);assert.ok(d.body.contains(root));
});
test('a cancelled empty turn must not announce when unrelated history is loaded later',async t=>{
 const {chat,state,qs}=setup(t);chat.apply({announce:true});state.busy.set(true);state.busy.set(false);await turn();
 const clone=qs('[data-message-id]').cloneNode(true);clone.dataset.messageId='older';qs('[data-message-id]').before(clone);await turn();assert.equal(qs('[role=status]').textContent,'');
});
test('first turn announces once on the verified empty thread; no navigation action jumps to another split',async t=>{
 const {chat,state,root,d,qs}=setup(t,'');chat.apply({nav:true,announce:true});state.busy.set(true);
 const incoming=d.querySelector('[data-message-id]').cloneNode(true);incoming.dataset.messageId='first';qs('[data-slot="aui_thread-content"]').append(incoming);await turn();state.busy.set(false);await turn();
 assert.equal(qs('[role=status]').textContent,'Response activity ended.');const sourceButton=button(root,'Source passage');assert.ok(sourceButton);state.focusedSessionId.set('rB');state.focusedStoredSessionId.set('B');sourceButton.click();assert.ok(!root.contains(d.activeElement));assert.equal(root.querySelector('[data-rm-reading]'),null);
});
test('nav-only click remembers the original passage without taking focus; Back restores it',t=>{
 const {chat,d,qs}=setup(t);chat.apply({nav:true});qs('p').click();assert.notEqual(d.activeElement,qs('p'));const nav=qs('[data-rm-map]');nav.open=true;button(nav,'Topic').click();button(nav,'Back').click();assert.equal(d.activeElement,qs('p'));
});
test('panel uses draft-only changes, scoped resets, bilingual keyboard help and labelled controls',t=>{
 const {w,d}=setup(t),controls=w.eval(source('addons/unified-chat-reading.js')+'\n'+source('panel/unified-reading.js')+'\nunifiedReadingControls'),categoryReset=w.eval('readingCategoryReset');
 const h=(tag,props,...children)=>{const el=d.createElement(tag);for(const [k,v] of Object.entries(props||{})){if(k.startsWith('on'))el.addEventListener(k.slice(2).toLowerCase(),v);else if(k==='className')el.className=v;else if(k!=='key' && v!==false)el.setAttribute(k,String(v));}el.append(...children.flat(Infinity).filter(v=>v!=null && v!==false));return el;};
 // Unit boundary: dispatch the adapter callbacks; polish-responsive exercises its real DOM.
 const ui={switch:({label,checked,onChange})=>h('button',{role:'switch','aria-label':label,onClick:()=>onChange(!checked)},label),
  range:({label,max})=>h('input',{type:'range','aria-label':label,max}),group:({label,children})=>h('section',{'aria-label':label},children),
  button:({label,onClick})=>h('button',{onClick},label)};
 let result;const api={h,ui,draft:{unified:{radius:12,focus:true,ruler:true,announce:true}},change:(...args)=>result=args};const panel=controls(api,'Reading');
 assert.ok(panel.textContent.includes('Alt'));assert.equal(panel.querySelector('input[type=range]').getAttribute('max'),'95');panel.querySelector('[role=switch]').click();assert.equal(result[0],'unified');assert.equal(result[1].nav,true);assert.equal(result[1].radius,12);
 assert.equal(button(panel,'Reset reading'),undefined);assert.equal(categoryReset(api,'Reading').label,'Reset reading');categoryReset(api,'Reading').run();assert.deepEqual({...result[1]},{radius:12,announce:true});d.documentElement.lang='tr';const access=controls(api,'Accessibility');assert.ok(access.textContent.includes('Sistem renkleri'));assert.equal(access.querySelectorAll('[role=switch]').length,4);assert.equal(controls(api,'Themes'),null);
 assert.equal(categoryReset(api,'Accessibility').label,'Erişilebilirliği sıfırla');categoryReset(api,'Accessibility').run();assert.deepEqual({...result[1]},{radius:12,focus:true,ruler:true});
});
const button=(el,label)=>Array.from(el.querySelectorAll('button')).find(b=>b.textContent===label);
test('real headings, stable branches, source/back, code/table readers restore exact target; stale action refused',async t=>{
 const {chat,qs,d,root}=setup(t);chat.apply({nav:true});const nav=qs('[data-rm-map]');nav.open=true;
 const branch=nav.querySelector('details');branch.open=false;chat.apply({nav:true,focus:true});assert.equal(nav.querySelector('details').open,false);branch.open=true;
 button(nav,'Topic').click();assert.equal(d.activeElement,qs('h2'));button(nav,'Source passage').click();assert.equal(d.activeElement,qs('p'));button(nav,'Back').click();assert.equal(d.activeElement,qs('h2'));
 for(const [label,tag,body] of [['Code reader','pre','const a = 1;'],['Table reader','table','Cell']]){
   button(nav,label).click();const reader=qs('[data-rm-reader]');assert.ok(reader.textContent.includes(body));assert.equal(reader.contains(d.activeElement),true);button(reader,'Return to source').click();assert.equal(d.activeElement,qs(tag));
 }
 const old=button(nav,'Topic'),h=qs('h2');h.replaceWith(h.cloneNode(true));old.click();assert.equal(d.activeElement,qs('h2'));const row=qs('[data-message-id]');row.dataset.messageId='wrong';qs('textarea').focus();old.click();assert.equal(d.activeElement,qs('textarea'));await turn();
 row.remove();old.click();assert.ok(!root.contains(d.activeElement)||!d.activeElement.closest('[data-message-id]'));
});
test('busy freezes map, publishes once after real response; no token text in status',async t=>{
 const {chat,state,qs}=setup(t);chat.apply({nav:true,announce:true});const nav=qs('[data-rm-map]'),status=qs('[role=status]');
 const notices=[];const observer=new status.ownerDocument.defaultView.MutationObserver(()=>{if(status.textContent)notices.push(status.textContent)});observer.observe(status,{childList:true});t.after(()=>observer.disconnect());
 state.busy.set(true);const incoming=qs('[data-message-id]').cloneNode(true);incoming.dataset.messageId='m2';incoming.querySelector('h2').textContent='New title';qs('[data-slot="aui_thread-content"]').append(incoming);await turn();assert.equal(button(nav,'New title'),undefined);assert.equal(status.textContent,'');
 state.busy.set(false);await turn();assert.ok(button(nav,'New title'));state.busy.set(false);await turn();assert.deepEqual(notices,['Response activity ended.']);
});
test('paragraph/ruler and scoped keys; inputs, background and post-dispose events ignored',async t=>{
 const {chat,d,qs,state,root,key,cleanup}=setup(t,row('a','<p>One</p><p>Two</p>')+row('b','<p>Three</p>'));chat.apply({unified:{nav:true,focus:true,ruler:true,rulerPos:75,highContrast:true,reduceMotion:true,systemColors:true}});
 const p=qs('p');p.click();assert.equal(d.activeElement,p);assert.ok(p.hasAttribute('data-rm-paragraph'));assert.ok(key(p,'ArrowDown'));assert.equal(d.activeElement.textContent,'Two');assert.ok(key(d.activeElement,'ArrowDown',true));assert.equal(d.activeElement.closest('[data-message-id]').dataset.messageId,'b');
 assert.equal(key(qs('textarea'),'ArrowDown'),false);assert.equal(key(d.querySelectorAll('textarea')[1],'ArrowUp',true),false);assert.equal(qs('[data-rm-ruler]').style.top,'75%');assert.ok(root.hasAttribute('data-rm-contrast'));
 chat.apply({nav:true});assert.equal(qs('[data-rm-ruler]'),null);assert.equal(qs('[data-rm-paragraph]'),null);assert.ok(!root.hasAttribute('data-rm-contrast'));
 cleanup();chat.dispose();assert.equal(chat.snapshot(),null);assert.equal(qs('[data-rm-reading]'),null);assert.equal(root.hasAttribute('tabindex'),false);assert.equal(d.querySelector('[data-rm-paragraph]'),null);assert.ok(Object.values(state).every(a=>a.subs.size===0));
});
