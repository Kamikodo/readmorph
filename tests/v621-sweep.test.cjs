'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {JSDOM}=require('node:module').createRequire(path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/package.json'))('jsdom');
const sweeps=Function(fs.readFileSync(path.join(__dirname,'../src/addons/dom-sweeps.js'),'utf8')+'\nreturn rtSweeps;')();

test('a tail reply gets an immediate local sweep while a splice, removal or unknown row rechecks the chat',()=>{
  const reply='<div data-role="assistant"><div class="aui-md"><p>Reply</p></div></div>';
  const {window:w}=new JSDOM('<section data-chat-surface><main>'+reply.repeat(1000)+'</main></section>');
  const main=w.document.querySelector('main'),surface=main.parentElement;
  let frame;
  w.requestAnimationFrame=fn=>{frame=fn;return 1};
  const calls=[],scan=sweeps(w.document,'textarea',(root,streamed)=>calls.push([root,streamed]));
  const mo=new w.MutationObserver(()=>{});mo.observe(main,{childList:true,subtree:true});
  const check=(target,count)=>{
    mo.takeRecords().forEach(scan.change);
    assert.ok(frame);frame();frame=null;
    assert.equal(calls.length,1);
    const [root,streamed]=calls.pop();
    assert.equal(root,target);assert.equal(streamed,false);
    assert.equal(root.querySelectorAll('.aui-md').length,count);
  };
  main.insertAdjacentHTML('beforeend',reply);check(main.lastElementChild,1);
  main.insertAdjacentHTML('afterbegin',reply);check(surface,1002);
  main.firstElementChild.remove();check(surface,1001);
  main.append(w.document.createElement('div'));check(surface,1001);
  main.insertAdjacentHTML('beforeend',reply);scan.all(); // Full sweep must never be lost.
  mo.takeRecords().forEach(scan.change);frame();assert.ok(calls.some(([root])=>root===surface));
  mo.disconnect();scan.stop();w.close();
});

test('split text, headings, label punctuation and reused paragraphs keep their styling',async t=>{
  const {page,load,settle}=require('./gauntlet-harness.cjs');
  const {d,w,p}=page('<section data-chat-surface><div class="aui-md"><p>old</p><ul><li><p><strong>Note:</strong> x</p></li></ul></div></section>');
  const colors=load(w).addons.renkEkleri;
  const stop=colors.attach(d);t.after(()=>{stop();w.close()});
  const paragraph=d.querySelector('p'),strong=d.createElement('strong');
  const flush=async()=>{await settle();await p.run();await settle()};
  strong.textContent='Note';
  paragraph.replaceChildren(' ','  ',strong,'：',' more');
  await flush();
  assert.ok(strong.classList.contains('rt-bold-label'));
  assert.ok(!d.querySelector('li strong').classList.contains('rt-bold-label'));
  paragraph.prepend('prefix');
  await flush();assert.ok(!strong.classList.contains('rt-bold-label'));
  paragraph.replaceChildren(strong,':');await flush();
  assert.ok(paragraph.classList.contains('rt-bold-head'));
  paragraph.replaceChildren('Plain',' stream');await flush();
  assert.ok(!paragraph.classList.contains('rt-bold-head'));
});

test('activity changes stay in one assistant row and text-node streams share the trailing sweep',()=>{
  const {window:w}=new JSDOM('<section data-chat-surface><div data-slot="aui_assistant-message-root"><div class="aui-md"><p>abc</p></div><span>Running</span></div></section>');
  const d=w.document,reply=d.querySelector('[data-slot]'),md=d.querySelector('.aui-md'),text=d.querySelector('p').firstChild;
  let frame,timer;
  w.requestAnimationFrame=fn=>{frame=fn;return 1};
  w.setTimeout=fn=>{timer=fn;return 1};
  const calls=[],scan=sweeps(d,'textarea',(root,streamed)=>calls.push([root,streamed]));
  const mo=new w.MutationObserver(()=>{});mo.observe(reply,{childList:true,characterData:true,subtree:true});
  d.querySelector('span').textContent='Done';
  mo.takeRecords().forEach(scan.change);
  assert.equal(frame,undefined,'status text alone does not scan the reply');
  d.querySelector('span').append(d.createElement('b'));
  mo.takeRecords().forEach(scan.change);frame();frame=null;
  assert.deepEqual(calls.pop(),[reply,false]);
  text.appendData('d');text.appendData('e');
  mo.takeRecords().forEach(scan.change);
  const pending=timer;
  d.querySelector('span').firstChild.data='Next';
  mo.takeRecords().forEach(scan.change);
  assert.equal(timer,pending,'status update retains the existing stream deadline');
  assert.equal(frame,null);timer();frame();
  assert.deepEqual(calls,[[md,true]]);
  mo.disconnect();scan.stop();w.close();
});

test('Hermes can insert a new group before the composer spacer without rescanning history',()=>{
  const {window:w}=new JSDOM('<section data-chat-surface><main data-slot="aui_thread-content"><div data-slot="aui_message-group"></div><footer></footer></main></section>');
  const main=w.document.querySelector('main'),calls=[];
  let frame;
  w.requestAnimationFrame=fn=>{frame=fn;return 1};
  const scan=sweeps(w.document,'textarea',root=>calls.push(root));
  const mo=new w.MutationObserver(()=>{});mo.observe(main,{childList:true,subtree:true});
  main.lastChild.insertAdjacentHTML('beforebegin','<div data-slot="aui_message-group"><div data-slot="aui_turn-pair"></div></div>');
  const group=main.children[1];
  mo.takeRecords().forEach(scan.change);frame();
  group.firstElementChild.append('Running');
  mo.takeRecords().forEach(scan.change);frame();
  assert.deepEqual(calls,[group,group]);
  mo.disconnect();scan.stop();w.close();
});

test('only plain label and timestamp updates bypass the assistant scan',()=>{
  const {window:w}=new JSDOM('<section data-chat-surface><div data-role="assistant"><time>0</time><span>old</span><pre><code><span>A</span></code></pre><div class="aui-md-table"><span>A</span></div></div></section>');
  const d=w.document,reply=d.querySelector('[data-role]'),calls=[];
  let frame;
  w.requestAnimationFrame=fn=>{frame=fn;return 1};
  const scan=sweeps(d,'textarea',root=>calls.push(root));
  const mo=new w.MutationObserver(()=>{});mo.observe(reply,{childList:true,characterData:true,subtree:true});
  const flush=()=>{mo.takeRecords().forEach(scan.change);frame?.();frame=undefined;};
  d.querySelector('time').firstChild.data='1';
  d.querySelector('span').textContent='new';
  flush();assert.equal(calls.length,0);
  for(const selector of ['code span','.aui-md-table span']){
    d.querySelector(selector).firstChild.data='B';
    flush();assert.equal(calls.pop(),reply);
  }
  d.querySelector('span').insertAdjacentHTML('beforeend','<em>ready</em>');
  flush();assert.equal(calls.pop(),reply);
  mo.disconnect();scan.stop();w.close();
});

test('backfill batches only connected siblings in the same pane and leaves mixed changes on the full path',()=>{
  const pane='<section data-chat-surface><main data-slot="aui_thread-content"></main></section>';
  const {window:w}=new JSDOM(pane+pane);
  const [a,b]=w.document.querySelectorAll('main'),calls=[];
  let frame;
  w.requestAnimationFrame=fn=>{frame=fn;return 1};
  const scan=sweeps(w.document,'textarea',(root,stream,rows)=>calls.push(rows||[root]),null,true);
  const mo=new w.MutationObserver(()=>{});
  mo.observe(w.document.body,{childList:true,subtree:true});
  const flush=()=>{mo.takeRecords().forEach(scan.change);frame();};
  for(const list of [a,b,a,b,a])list.insertAdjacentHTML('beforeend','<div data-slot="aui_message-group"></div>');
  a.firstChild.remove();flush();
  assert.deepEqual(calls,[[...a.children],[...b.children]]);
  calls.length=0;
  a.replaceChildren(w.document.createElement('footer'));flush();
  assert.deepEqual(calls,[[a.parentElement]]);
  mo.disconnect();scan.stop();w.close();
});
