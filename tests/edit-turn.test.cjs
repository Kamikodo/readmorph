'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {page, load, localState} = require('./gauntlet-harness.cjs');

// The host replaces the user row, but retains the turn while editing.
const turn = '<section data-slot="aui_message-group"><button class="composer-human-message"><span data-slot="aui_directive-chip" data-directive-id="pasted_content_1.txt"></span></button></section>';
const edit = '<form data-slot="aui_edit-composer-root"><div tabindex="0" role="textbox"></div></form>';
async function pressAndEdit(d,p) {
  const button=d.querySelector('button'), group=button.parentElement;
  button.click();
  group.innerHTML=edit;
  group.querySelector('[role=textbox]').focus();
  await p.run();
  group.replaceChildren(button);
}

test('paste waits for focus before reading the empty editor', async t => {
  const {w,d,p}=page(`<main data-chat-surface>${turn}</main>`);
  const reads=[],writes=[];
  w.hermesDesktop={readFileText:async path=>{reads.push(path);return {text:'fixture'};}};
  const stop=load(w).addons.duzen.attach(d,text=>writes.push(text),null,localState);
  t.after(()=>{stop();w.close();});
  const frame=()=>{for(const [id,job] of [...p.frames]){p.frames.delete(id);job.fn();}};
  d.querySelector('button').click();
  assert.deepEqual(reads,[]);
  frame();
  d.querySelector('section').innerHTML=edit;
  frame();
  assert.deepEqual(reads,[]);
  d.querySelector('[role=textbox]').focus();
  await p.run();
  assert.deepEqual(reads,['~/.hermes/composer-pastes/pasted_content_1.txt']);
  assert.deepEqual(writes,['fixture']);
});

test('a matching bubble outside a chat cannot start a file read', async t => {
  const {w,d,p} = page(turn);
  let reads = 0;
  w.hermesDesktop = {readFileText: async () => { reads++; return {text:'not a chat'}; }};
  const stop = load(w).addons.duzen.attach(d, () => {}, null, localState);
  t.after(() => { stop(); w.close(); });
  await pressAndEdit(d,p);
  assert.equal(reads, 0);
});

test('paste edit ignores traversal and unrelated folders before requesting any file', async t => {
  const {w,d,p} = page(`<main data-chat-surface>${turn}</main>`);
  const reads = [];
  w.hermesDesktop = {readFileText: async path => { reads.push(path); return {text:'example'}; }};
  const stop = load(w).addons.duzen.attach(d, () => {}, null, localState);
  t.after(() => { stop(); w.close(); });
  for (const dir of ['../attachments','/other','//remote/attachments','C:\\temp\\..\\composer-pastes',
    '/other/attachments','~/other/composer-pastes','/home/demo/../.hermes/attachments',
    '~/.hermes/composer-pastes','/home/demo/.hermes/attachments']) {
    d.querySelector('span').dataset.directiveId = dir + '/pasted_content_1.txt';
    await pressAndEdit(d,p);
  }
  assert.deepEqual(reads,['~/.hermes/composer-pastes/pasted_content_1.txt','~/.hermes/attachments/pasted_content_1.txt']);
});

test('paste edit binds reads and late replies to the local owner, never an arbitrary home',async t=>{
  const {w,d,p}=page(`<main data-chat-surface>${turn}</main>`);
  const reads=[],writes=[];
  let profile='team',connectionId='local',finish;
  const state={profile:{get:()=>profile},connectionId:{get:()=>connectionId},focusedSessionOwner:{get:()=>({profile,connectionId})}};
  w.hermesDesktop={readFileText:path=>{reads.push(path);return new Promise(resolve=>{finish=resolve;});}};
  const stop=load(w).addons.duzen.attach(d,text=>writes.push(text),null,state);
  t.after(()=>{stop();w.close();});
  const name='pasted_content_1.txt',dir='.hermes/profiles/team/composer-pastes/';
  const press=path=>{d.querySelector('span').dataset.directiveId=path;return pressAndEdit(d,p);};
  await press('~/.hermes/profiles/other/composer-pastes/'+name);
  await press('~/.hermes/attachments/'+name);
  connectionId='remote';await press(name);connectionId='local';
  assert.deepEqual(reads,[]);
  for(const scenario of ['other home','profile change','valid']){
    const section=d.querySelector('section');section.innerHTML=turn; profile='team';
    const before=reads.length;
    d.querySelector('span').dataset.directiveId='/home/demo/'+dir+name;
    d.querySelector('button').click();
    assert.equal(reads.length,before);
    const group=section.firstElementChild;group.innerHTML=edit;group.querySelector('[role=textbox]').focus();await p.run();
    assert.deepEqual(reads.slice(before),['~/'+dir+name]);
    if(scenario==='profile change')profile='other';
    finish({path:(scenario==='other home'?'/home/else/':'/home/demo/')+dir+name,text:scenario});await p.run();
  }
  assert.deepEqual(writes,['valid']);
});

test('only file references can start paste recovery',async t=>{
  const {w,d,p}=page(`<main data-chat-surface>${turn}</main>`);
  let reads=0;
  w.hermesDesktop={readFileText:async()=>{reads++;return {text:'example'};}};
  const state={...localState};
  const stop=load(w).addons.duzen.attach(d,()=>{},null,state);
  t.after(()=>{stop();w.close();});
  for(const ref of ['url','folder','session','tool']){
    d.querySelector('span').dataset.ref=ref;
    await pressAndEdit(d,p);
  }
  const chip=d.querySelector('span');
  chip.dataset.ref='file';
  chip.after(chip.cloneNode());
  delete chip.nextSibling.dataset.ref;
  await pressAndEdit(d,p);
  chip.nextSibling.remove();
  delete state.connectionId;
  await pressAndEdit(d,p);
  assert.equal(reads,0);
});

test('a failed paste warns once in the empty owning editor without disclosing the file',async t=>{
  const {w,d,p}=page(`<main data-chat-surface>${turn}</main>`);
  d.documentElement.lang='tr';
  let action;
  const notes=[];
  w.hermesDesktop={readFileText:async()=>{
    if(action==='read')throw Error('private path');
    return {text:'private body',truncated:action==='cut'};
  }};
  const stop=load(w).addons.duzen.attach(d,async()=>{
    if(action==='insert')throw Error('private details');
    return action==='ok';
  },null,localState,message=>notes.push(message));
  t.after(()=>{stop();w.close();});
  for(action of ['read','cut','insert','refused','ok','typed','dispose']){
    notes.length=0;
    const main=d.querySelector('main');main.innerHTML=turn;
    main.querySelector('span').dataset.ref='file';
    main.querySelector('button').click();
    main.querySelector('section').innerHTML=edit;
    const box=main.querySelector('[role=textbox]');box.focus();
    if(action==='typed')box.textContent='draft';
    if(action==='dispose')stop();
    await p.run();
    assert.deepEqual(notes,['ok','typed','dispose'].includes(action)?[]:['Yapıştırılan metin geri yüklenemedi. Metni yeniden yapıştırın.'],action);
  }
});

for (const scenario of ['no turn','other turn','replaced chat','switched tile','profile change','typed draft','dispose']) {
  test(`before paste read: ${scenario}`, async t => {
    const {w,d,p}=page(`<main data-chat-surface>${turn.repeat(2)}</main>`);
    const calls=[],state={...localState};
    w.hermesDesktop={readFileText:async()=>{calls.push('read');return {text:'fixture'};}};
    const stop=load(w).addons.duzen.attach(d,()=>calls.push('write'),null,state,()=>calls.push('warn'));
    t.after(()=>{stop();w.close();});
    const [a,b]=d.querySelectorAll('section');
    if(scenario==='no turn')a.removeAttribute('data-slot');
    a.querySelector('button').click();
    if(scenario==='replaced chat')a.remove();
    if(scenario==='switched tile')d.querySelector('main').dataset.sessionAnchor='session-tile:B';
    if(scenario==='profile change')state.profile={get:()=>'other'};
    const target=scenario==='other turn'||scenario==='replaced chat'?b:a;
    target.innerHTML=edit;
    const box=target.querySelector('[role=textbox]');box.focus();
    if(scenario==='typed draft')box.textContent='draft';
    if(scenario==='dispose')stop();
    await p.run();
    assert.deepEqual(calls,[]);
  });
}

for (const scenario of ['same turn','other turn','replaced chat','switched tile','moved editor','typed draft','lost focus','dispose']) {
  test(`delayed paste edit: ${scenario}`, async t => {
    const {w,d,p} = page(`<main data-chat-surface data-session-anchor="session-tile:A">${turn.repeat(2)}</main>`);
    let finish;
    const values = [];
    w.hermesDesktop = {readFileText: () => new Promise(resolve => { finish = resolve; })};
    const stop = load(w).addons.duzen.attach(d, text => values.push(text), null, localState, () => values.push('warn'));
    t.after(() => { stop(); w.close(); });
    const [a,b] = d.querySelectorAll('section');
    a.querySelector('button').click();
    a.innerHTML = edit;
    const box = a.querySelector('[role=textbox]');
    box.focus();
    await p.run();
    assert.equal(typeof finish,'function');
    if (scenario === 'replaced chat') a.remove();
    if (scenario === 'other turn' || scenario === 'replaced chat') { b.innerHTML=edit; b.querySelector('[role=textbox]').focus(); }
    if (scenario === 'lost focus') box.blur();
    if (scenario === 'dispose') stop();
    if (scenario === 'switched tile') d.querySelector('main').dataset.sessionAnchor = 'session-tile:B';
    if (scenario === 'moved editor') { b.append(box.parentElement); box.focus(); }
    if (scenario === 'typed draft') box.textContent = 'user draft';
    finish({text:'fixture paste'});
    await p.run();
    assert.deepEqual(values, scenario === 'same turn' ? ['fixture paste'] : []);
  });
}
