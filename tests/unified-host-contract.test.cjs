'use strict';
// Static reference only. Do not import/execute the renderer or open a profile.
const test=require('node:test'), A=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), {createRequire}=require('node:module');
const desktop=path.join(require('node:os').homedir(),'.hermes/hermes-agent/apps/desktop');
const {JSDOM}=createRequire(path.join(desktop,'package.json'))('jsdom');
const read=p=>fs.readFileSync(p,'utf8'), stock=p=>read(path.join(desktop,'src',p));
const dist=path.resolve(__dirname,'../../audits/v1.1.3/compat/aa-fix/volume/Hermes Agent Canary.app/Contents/Resources/app.asar.unpacked/dist');
const main=read(path.join(dist,'assets/main-DUT22O6Q.js')), sdk=read(path.join(dist,'assets/sdk-DDM-ZOFM.js'));
const attr=key=>{A.ok(main.includes(`"${key}":`),key);return key;};
const slot=name=>{A.ok(main.includes('"data-slot":`'+name+'`'),name);return `data-slot="${name}"`;};
const anchor=attr('data-session-anchor'), target=attr('data-composer-target');
const row=id=>`<div ${attr('data-message-id')}="${id}" data-role="assistant" ${slot('aui_assistant-message-root')}><div ${slot('aui_assistant-message-content')}><div class="aui-md prose"><p>${id}</p></div></div></div>`;
const pane=(a,c,id)=>`<div ${attr('data-chat-surface')} ${anchor}="${a}" ${target}="${c}"><div ${slot('aui_thread-viewport')}><div ${slot('aui_thread-content')}>${row(id)}</div></div><textarea></textarea></div>`;
const turn=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(t,portal=false,hash='/A') {
  const w=new JSDOM(pane('workspace','main','first')+pane('session-tile:B','tile:B','second'),{url:'https://fixture.invalid/#'+hash,runScripts:'outside-only'}).window;
  const d=w.document;if(portal)d.documentElement.dataset.shell='portal';
  const state={}; for(const [key,initial] of Object.entries({focusedStoredSessionId:'A',focusedSessionId:'runtime-A',activeSessionId:'runtime-A',focusedSessionOwner:{connectionId:'local',profile:'default'},busy:false,busyBySession:{}})) {
    let value=initial;const subs=new Set();state[key]={get:()=>value,listen:f=>(subs.add(f),()=>subs.delete(f)),set:v=>{value=v;for(const f of subs)f();}};
  }
  const create=w.eval(read(path.join(__dirname,'../src/addons/unified-chat.js'))+'\ncreateUnifiedChat');
  const chat=create({state},{});t.after(()=>{chat.dispose();w.close();});return {chat,state,w,d};
}
test('pinned two-shell assets and local source agree on owner, anchor, composer and root message identity',()=>{
  A.equal(JSON.parse(read(path.join(dist,'hermes-build.json'))).outputHash,'039f2842e0363a0b32640314770fe0d5e7560aa2f1651f0e2a0e7c8730096710');
  A.match(stock('sdk/index.ts'),/interface PluginFocusedSessionOwner\s*\{\s*connectionId: string\s*profile: string/);
  for(const k of ['activeSessionId','focusedSessionId','focusedStoredSessionId','focusedSessionOwner','busyBySession'])A.ok(sdk.includes(k+':'),k);
  A.match(sdk,/if\(\w+\.length>1\)return null;.{0,400}\.size===1\?.{0,40}:null/);
  A.match(main,/`workspace`:`session-tile:\$\{\w+\?\?``\}`/);A.match(main,/target:`tile:\$\{\w+\}`/);
  A.match(stock('app/chat/session-tile.tsx'),/target: `tile:\$\{storedSessionId\}`/);A.match(sdk,/attachments:\w+,target:`main`/);
  A.match(main,/"data-role":`assistant`,"data-slot":`aui_assistant-message-root`/);
  A.match(main,/\.div,\{\.\.\.\w+,ref:\w+,"data-message-id":\w+\}/);
  A.match(read(path.join(desktop,'node_modules/@assistant-ui/react/src/primitives/message/MessageRoot.tsx')),/data-message-id=\{messageId\}/);
  A.ok(sdk.includes('aui-md prose '));A.ok(stock('components/assistant-ui/thread/message-parts.tsx').includes("'data-slot': 'aui_reasoning-text'"));
  A.match(read(path.join(__dirname,'shell-panel.cjs')),/portal\?'portal':null/);
});
for(const portal of [false,true])test(`${portal?'Redesigned':'Classic'} shape: only the previously bound snapshot survives the Settings overlay`,t=>{
  const {chat,state,w,d}=fixture(t,portal);A.equal(chat.snapshot().responses[0].text,'first');
  state.focusedSessionId.set('runtime-B');state.focusedStoredSessionId.set('B');A.equal(chat.snapshot().responses[0].text,'second');
  w.location.hash='/settings?tab=plugins';d.querySelectorAll('p')[1].textContent='changed behind overlay';
  A.equal(chat.snapshot()?.responses[0].text,'second');state.focusedSessionOwner.set(null);A.equal(chat.snapshot(),null);
  state.focusedSessionOwner.set({connectionId:'local',profile:'default'});A.equal(chat.snapshot(),null);
});
test('cold Settings and runtime/stored mismatches never read background content',t=>{
  const {chat,w,state,d}=fixture(t,false,'/settings?tab=plugins');A.equal(chat.snapshot(),null);
  w.location.hash='/runtime-A';A.equal(chat.snapshot(),null);w.location.hash='/A';state.focusedSessionId.set('different');A.equal(chat.snapshot(),null);
  d.querySelectorAll('[data-chat-surface]')[1].setAttribute(anchor,'session-tile:runtime-B');state.focusedStoredSessionId.set('B');state.focusedSessionId.set('runtime-B');A.equal(chat.snapshot(),null);
});
test('parked panes and reasoning prose are not assistant answers',t=>{
  const {chat,d}=fixture(t);const root=d.querySelector('[data-chat-surface]'),answer=root.querySelector('.prose');
  const reasoning=answer.cloneNode(true);reasoning.dataset.slot='aui_reasoning-text';reasoning.textContent='not the answer';answer.before(reasoning);
  A.equal(chat.snapshot().responses[0].text,'first');root.parentNode.setAttribute('data-pane-hidden','');A.equal(chat.snapshot(),null);
});
test('stream deltas, composer churn and unrelated selections do not rediscover all panes or enumerate replies',async t=>{
  const {chat,d,w,state}=fixture(t);await turn();state.busy.set(true);
  let panes=0,replies=0;const query=d.querySelectorAll.bind(d),q=w.Element.prototype.querySelectorAll;
  d.querySelectorAll=s=>{if(s==='[data-chat-surface]')panes++;return query(s);};
  w.Element.prototype.querySelectorAll=function(s){if(s.includes('aui_assistant-message-root'))replies++;return q.call(this,s);};
  state.busyBySession.set({'runtime-A':true,'runtime-B':true});
  d.querySelector('p').firstChild.data='done';await turn();A.deepEqual([panes,replies],[0,0]);
  state.busyBySession.set({});
  state.busy.set(false);await turn();panes=0;replies=0;
  d.querySelector('textarea').className='updated';d.dispatchEvent(new w.Event('selectionchange'));await turn();A.deepEqual([panes,replies],[0,0]);
  w.location.hash='/settings';A.equal(chat.snapshot()?.responses[0].text,'done');
});
test('snapshot inspects prose only in the tail and the selected older reply',t=>{
  const {chat,d,w}=fixture(t),thread=d.querySelector('[data-slot="aui_thread-content"]');
  for(let i=0;i<32;i++){const item=thread.firstElementChild.cloneNode(true);item.dataset.messageId='test-'+i;item.querySelector('p').textContent=item.dataset.messageId;thread.append(item);}
  const range=d.createRange();range.selectNodeContents(thread.querySelector('p'));w.getSelection().addRange(range);
  let inspected=0;const q=w.Element.prototype.querySelectorAll;
  w.Element.prototype.querySelectorAll=function(s){if(s.includes('.aui-md.prose'))inspected++;return q.call(this,s);};
  const snap=chat.snapshot();A.equal(snap.selection,'first');A.equal(snap.responses.at(-1).text,'test-31');A.ok(inspected<=3,`inspected ${inspected} reply bodies`);
});
