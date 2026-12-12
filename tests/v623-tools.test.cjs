'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {page, load} = require('./gauntlet-harness.cjs');

const tools = '[data-rt-bubble-tools]';
function thread(n, observe=true) {
  const messages = Array.from({length:n}, (_,i) => `<div data-slot="aui_user-message-root">
    <div data-slot="aui_user-bubble-actions"><div data-context-menu-skip>
      <button class="composer-human-message" aria-label="Edit">Message ${i}</button>
      <div class="bottom-2"><time>12:05</time><button>Restore</button></div>
    </div></div></div>`).join('');
  const {w,d,p} = page(`<section data-chat-surface>${messages}</section>`);
  const rows = [...d.querySelectorAll('.bottom-2')], targets = new Set();
  let callback;
  if (observe) w.IntersectionObserver = class {
    constructor(cb, options) { assert.equal(options.delay,80); callback=cb; }
    observe(row) { targets.add(row); }
    disconnect() { targets.clear(); }
  };
  const stop = load(w).addons.duzen.attach(d,()=>{});
  const visible = (row, isIntersecting) => callback([{target:row,isIntersecting}]);
  return {w,d,p,rows,targets,visible,stop};
}

test('Long thread mounts only nearby bubble actions and releases distant ones', async () => {
  const {w,d,p,rows,targets,visible,stop}=thread(100);
  assert.equal(targets.size,100);
  assert.equal(d.querySelectorAll(tools).length,0);
  const first=rows[0],last=rows.at(-1);
  visible(first,true);
  visible(last,true);
  await p.run();
  assert.equal(d.querySelectorAll(tools).length,2);
  const copy=first.querySelector('[data-rt-bubble-tool=copy]');
  copy.focus();
  copy.click();
  visible(first,false);
  visible(last,false);
  await p.run();
  assert.deepEqual(p.clipboard,['Message 0']);
  assert.equal(d.activeElement,copy);
  assert.equal(d.querySelectorAll(tools).length,1);
  last.previousElementSibling.focus();
  await p.run();
  assert.equal(first.querySelector(tools),null);
  assert.ok(last.querySelector(tools),'focus prepares actions before a viewport callback');
  visible(last,true);
  const edit=last.querySelector('[data-rt-bubble-tool=edit]');
  edit.focus();
  assert.equal(d.activeElement,edit);
  let edited=0;
  last.previousElementSibling.addEventListener('click',()=>edited++);
  edit.click();
  assert.equal(edited,1);
  const another=rows[10];
  another.previousElementSibling.dispatchEvent(new w.Event('pointerover',{bubbles:true}));
  const box=another.querySelector(tools);
  assert.ok(box,'hover prepares actions before a viewport callback');
  visible(another,true);
  another.append(another.querySelector('time'));
  w.dispatchEvent(new w.Event('resize'));
  await p.run();
  assert.equal(another.querySelector('time').nextElementSibling,box);
  assert.equal(another.querySelectorAll(tools).length,1);
  assert.equal(d.querySelectorAll(tools).length,2);
  stop();
  visible(first,true);
  await p.run();
  assert.equal(targets.size,0);
  assert.equal(d.querySelectorAll(tools).length,0);
  assert.deepEqual(p.counts(),p.zero);
});

test('Short threads and browsers without IntersectionObserver keep actions immediately',()=>{
  for (const [n,observe] of [[4,true],[100,false]]) {
    const {d,stop,targets}=thread(n,observe);
    assert.equal(targets.size,0);
    assert.equal(d.querySelectorAll(tools).length,n);
    stop();
    assert.equal(d.querySelectorAll(tools).length,0);
  }
});

test('Fast scroll defers DOM changes, ignores passing rows and still honors keyboard and pointer input',async()=>{
  const {w,d,p,rows,visible,stop}=thread(100);
  const scroll=()=>d.querySelector('[data-chat-surface]').dispatchEvent(new w.Event('scroll'));
  const [old,passing,next,focus,hover]=rows;
  visible(old,true);
  await p.run();
  scroll();
  visible(old,false);
  visible(passing,true);
  scroll();
  visible(passing,false);
  visible(next,true);
  assert.equal(p.timers.size,1);
  assert.equal([...p.timers.values()][0].ms,80);
  w.dispatchEvent(new w.Event('resize'));
  for(const [id,job] of [...p.frames]){p.frames.delete(id);job.fn();}
  assert.ok(old.querySelector(tools));
  assert.equal(next.querySelector(tools),null);
  assert.equal(passing.querySelector(tools),null);
  focus.previousElementSibling.focus();
  assert.ok(focus.querySelector(tools));
  hover.previousElementSibling.dispatchEvent(new w.Event('pointerover',{bubbles:true}));
  assert.ok(hover.querySelector(tools));
  await p.run();
  assert.equal(old.querySelector(tools),null);
  assert.equal(passing.querySelector(tools),null);
  assert.ok(next.querySelector(tools));
  scroll();
  visible(old,true);
  stop();
  await p.run();
  assert.equal(d.querySelectorAll(tools).length,0);
  assert.deepEqual(p.counts(),p.zero);
});

// Hermes grows the history window by inserting sibling groups before the live tail.
const historyGroup = `<div data-slot="aui_message-group"><div data-slot="aui_user-message-root">
  <div data-slot="aui_user-bubble-actions"><div data-context-menu-skip>
    <button class="composer-human-message" aria-label="Edit">Earlier message</button>
    <div class="bottom-2"><time>12:05</time><button>Restore</button></div>
  </div></div></div></div>`;
function historyWindow(n) {
  const {w,d,p}=page(`<section data-chat-surface><div data-slot="aui_thread-content">${historyGroup.repeat(n)}</div></section>`);
  const surface=d.querySelector('[data-chat-surface]'),list=surface.firstElementChild,targets=new Set();
  let receive;
  w.IntersectionObserver=class {
    constructor(cb){receive=cb;}
    observe(row){targets.add(row);}
    unobserve(row){targets.delete(row);}
    disconnect(){targets.clear();}
  };
  const stop=load(w).addons.duzen.attach(d,()=>{});
  return {surface,list,p,targets,stop,show:row=>receive([{target:row,isIntersecting:true}])};
}

test('History prepended to a short chat defers offscreen tools when it crosses the long-thread threshold',async t=>{
  const {list,p,targets,stop,show}=historyWindow(1);
  t.after(stop);
  const tail=list.lastElementChild;
  assert.ok(tail.querySelector(tools));
  list.insertAdjacentHTML('afterbegin',historyGroup.repeat(99));
  await p.run();
  const added=[...list.children].filter(group=>group!==tail);
  assert.equal(added.filter(group=>group.querySelector(tools)).length,0);
  const rows=added.map(group=>group.querySelector('.bottom-2'));
  assert.ok(rows.every(row=>targets.has(row)));
  show(rows[0]);
  await p.run();
  assert.ok(rows[0].querySelector(tools));
  assert.equal(added.filter(group=>group.querySelector(tools)).length,1);
});

test('scrolling one transcript cannot delay visible tools in another',async t=>{
  const {w,d,p,rows,visible,stop}=thread(100);
  t.after(()=>{stop();w.close();});
  const other=d.createElement('section');other.dataset.chatSurface='';d.body.append(other);
  other.dispatchEvent(new w.Event('scroll'));
  visible(rows[0],true);
  assert.ok(rows[0].querySelector(tools));
  await p.run();
});

test('A 37-group first window does not inject actions into every distant message',async t=>{
  const {list,p,targets,stop,show}=historyWindow(37);
  t.after(stop);
  assert.equal(list.querySelectorAll(tools).length,0);
  const row=list.lastElementChild.querySelector('.bottom-2');
  assert.ok(targets.has(row));
  show(row);await p.run();
  assert.equal(list.querySelectorAll(tools).length,1);
});

test('Releasing a history group avoids a full chat scan and preserves the live tail',async t=>{
  const {surface,list,p,stop}=historyWindow(5);
  t.after(stop);
  const tail=list.lastElementChild,box=tail.querySelector(tools);
  assert.ok(box);
  const query=surface.querySelectorAll.bind(surface),scans=[];
  surface.querySelectorAll=selector=>{scans.push(selector);return query(selector);};
  list.firstElementChild.remove();
  await p.run();
  assert.deepEqual(scans,[]);
  assert.equal(tail.querySelector(tools),box);
});
