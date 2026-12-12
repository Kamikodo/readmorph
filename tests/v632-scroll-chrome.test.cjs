'use strict';
const test=require('node:test'), A=require('node:assert/strict');
const {page,load}=require('./gauntlet-harness.cjs');

test('jump counter and timeline virtualization never rescan the transcript in either direction',async t=>{
  const {w,d,p}=page(), {duzen,tabloKod,renkEkleri}=load(w).addons;
  const stops=[duzen.attach(d),tabloKod.attach(d),renkEkleri.attach(d)];
  t.after(()=>{stops.forEach(stop=>stop());w.close()});
  await p.run();
  const surface=d.querySelector('[data-chat-surface]');
  let reads=0;
  for(const [selector,key] of [['#wrap','clientWidth'],['#scroller','scrollHeight'],['#head','textContent'],['#json','textContent']]){
    const node=d.querySelector(selector),value=node[key];
    Object.defineProperty(node,key,{configurable:true,get(){reads++;return value}});
  }
  // The counter and timeline sit inside the chat but outside the transcript.
  const jump=d.createElement('button'), rail=d.createElement('div');
  jump.className='thread-jump-button';
  jump.innerHTML='<span aria-hidden="true"><span>1</span> messages</span>';
  rail.dataset.slot='thread-timeline';
  rail.innerHTML='<div data-slot="thread-timeline-ticks"><div class="thread-timeline-track"></div></div>';
  const count=jump.querySelector('span span'), track=rail.querySelector('.thread-timeline-track');
  const start=p.id;
  surface.append(jump,rail);await p.run();
  for(const n of [2,3,4,5,4,3,2,1]){
    // Motion writes textContent. Reduced motion can change an existing text node.
    if(n%2)count.textContent=String(n);else count.firstChild.data=String(n);
    await p.run();
    const tick=d.createElement('button');
    tick.className='thread-timeline-tick';tick.dataset.timelineIndex=String(n);
    track.replaceChildren(tick);await p.run();
  }
  rail.remove();jump.remove();await p.run();
  A.equal(reads,0,'old cards, labels and tables were untouched');
  A.equal(p.id,start,'chrome alone schedules no sweep');
  const fresh=d.createElement('div');
  fresh.dataset.slot='aui_assistant-message-root';
  fresh.innerHTML='<div class="aui-md"><p><strong>Real:</strong> new</p><div data-slot="code-card"><code>{"id":2}</code></div></div>';
  surface.append(jump,fresh);await p.run();
  A.ok(fresh.querySelector('.rt-bold-label'));
  A.equal(fresh.querySelector('code').dataset.rtJson,'1');
});
