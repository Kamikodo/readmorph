'use strict';
const test=require('node:test'),A=require('node:assert/strict');
const {page,load}=require('./gauntlet-harness.cjs');

test('older JSON stays intact until in view, uses current content and restores on theme exit',async t=>{
  const group='<div data-slot="aui_message-group"><div class="aui-md"><div data-slot="code-card"><code>{"id":1}</code></div></div></div>';
  const {w,d,p}=page('<div data-chat-surface>'+group.repeat(8)+'</div>');
  t.after(()=>w.close());
  const pending=new Set();
  let notify,active=true;
  w.IntersectionObserver=class {
    constructor(cb){notify=cb;}
    observe(el){pending.add(el);}
    unobserve(el){pending.delete(el);}
    disconnect(){pending.clear();}
  };
  const turns=[...d.querySelector('[data-chat-surface]').children];
  const codes=turns.map(n=>n.querySelector('code'));
  const stop=load(w).addons.renkEkleri.attach(d,()=>active);
  await p.run();
  A.deepEqual([...pending],turns.slice(0,2));
  A.equal(d.querySelectorAll('[data-rt-json]').length,6);
  codes[0].textContent='{"id":42}';
  await p.run();
  const original=codes[0].firstChild;
  A.equal(original.nodeType,3);
  notify([{target:turns[0],isIntersecting:true}]);
  await p.run();
  A.equal(codes[0].dataset.rtJson,'1');
  A.equal(codes[0].textContent,'{"id":42}');
  notify([{target:turns[0],isIntersecting:false}]);
  active=false;
  d.documentElement.dataset.hermesTheme='Original';
  await p.run();
  A.equal(codes[0].firstChild,original);
  A.equal(d.querySelectorAll('[data-rt-json]').length,0);
  stop();active=true;
  notify([{target:turns[1],isIntersecting:true}]);
  A.equal(pending.size,0);
  A.equal(d.querySelectorAll('[data-rt-json]').length,0);
});

test('scrolling before the first observation holds colour work until the visible turn settles',async t=>{
  const {w,d,p}=page('<main data-chat-surface><section data-slot="aui_message-group" style="content-visibility:auto"><div class="aui-md"><div data-slot="code-card"><code>{"id":1}</code></div></div></section></main>');
  w.IntersectionObserver=class {
    constructor(cb){this.cb=cb;}
    observe(target){queueMicrotask(()=>this.cb([{target,isIntersecting:true}]));}
    disconnect(){}
  };
  const stop=load(w).addons.renkEkleri.attach(d);
  t.after(()=>{stop();w.close();});
  d.querySelector('main').dispatchEvent(new w.Event('scroll'));
  for(const [id,job] of [...p.frames]){p.frames.delete(id);job.fn();}
  await Promise.resolve();
  A.equal(d.querySelector('code').dataset.rtJson,undefined);
  await p.run();
  A.equal(d.querySelector('code').dataset.rtJson,'1');
});

test('scrolling suppresses passing JSON turns only in the active chat and dispose cancels replay',async t=>{
  const group='<div data-slot="aui_message-group" class="[content-visibility:auto]"><div class="aui-md"><div data-slot="code-card"><code>{"id":2}</code></div></div></div>';
  const {w,d,p}=page(('<div data-chat-surface>'+group.repeat(3)+'</div>').repeat(2));
  t.after(()=>w.close());
  let notify;
  w.IntersectionObserver=class {
    constructor(cb){notify=cb;}
    observe(){}
    disconnect(){}
  };
  const stop=load(w).addons.renkEkleri.attach(d);
  await p.run();
  const [a,b]=d.querySelectorAll('[data-chat-surface]');
  const [pass,stay,later]=a.children;
  const scroll=()=>a.dispatchEvent(new w.Event('scroll'));
  const show=(target,isIntersecting=true)=>notify([{target,isIntersecting}]);
  const painted=node=>!!node.querySelector('[data-rt-json]');
  scroll();show(pass);scroll();show(stay);show(b.firstElementChild);
  A.equal(painted(a),false);
  A.ok(painted(b));
  show(pass,false);await p.run();
  A.equal(painted(pass),false);
  A.ok(painted(stay));
  scroll();show(later);stop();await p.run();
  A.equal(painted(a)||painted(b),false);
  A.equal(p.timers.size,0);
});
