'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {page, load} = require('./gauntlet-harness.cjs');

const group = '<div data-slot="aui_message-group"></div>';
const card = `<div data-slot="code-card"><div class="overflow-y-auto"><pre><code>line</code></pre></div>
  <div><button aria-expanded="false"></button></div></div>`;

// During prepend Hermes mounts the new rows without content-visibility:auto for
// one paint. The code renderer also mutates the nested markdown in that commit.
async function prepend(t, count, observe = true) {
  const {w,d,p} = page(`<section data-chat-surface><main data-slot="aui_thread-content">${group.repeat(8)}</main></section>`);
  const list = d.querySelector('main'), targets = new Set(), events = [];
  let receive;
  if (observe) w.IntersectionObserver = class {
    constructor(cb) { receive = cb; }
    observe(row) { targets.add(row); }
    unobserve(row) { targets.delete(row); }
    disconnect() { targets.clear(); }
  };
  const stop = load(w).addons.duzen.attach(d,()=>{});
  t.after(()=>{stop();w.close();});
  const rows = Array.from({length:count},()=>{
    const row = d.createElement('div');
    row.dataset.slot = 'aui_message-group';
    row.innerHTML = `<div class="aui-md">${card}</div>`;
    const box = row.querySelector('.overflow-y-auto'), button = row.querySelector('button');
    Object.defineProperty(box,'scrollHeight',{get(){events.push('read');return box.querySelector('code').textContent.length * 10;}});
    const toggle = button.toggleAttribute.bind(button);
    button.toggleAttribute = (...args)=>{events.push('write');return toggle(...args);};
    return row;
  });
  list.prepend(...rows);
  for (const row of rows) row.querySelector('code').append('!');
  await p.run();
  const show = (items,isIntersecting=true)=>receive(items.map(target=>({target,isIntersecting})));
  return {rows,targets,events,show,w,p,list};
}

test('prepend waits for proximity even before virtualization and reads visible cards in one batch',async t=>{
  const {rows,targets,events,show,p} = await prepend(t,106);
  assert.equal(events.length,0,'no offscreen geometry reads or arrow writes');
  assert.equal(targets.size,106);
  show(rows.slice(-2));await p.run();
  assert.deepEqual(events,['read','read','write','write']);
  assert.equal(rows.filter(row=>row.querySelector('[data-cs-code-fits]')).length,2);
});

test('new historical tables wait for proximity before allocating controls or observing size',async t=>{
  const {w,d,p}=page(`<section data-chat-surface><main data-slot="aui_thread-content">${group.repeat(8)}</main></section>`);
  let receive;
  const observed=new Set();
  w.IntersectionObserver=class {constructor(cb){receive=cb;}observe(){} disconnect(){}};
  w.ResizeObserver=class {observe(el){observed.add(el);}disconnect(){observed.clear();}};
  const stop=load(w).addons.tabloKod.attach(d);
  t.after(()=>{stop();w.close();});
  const row=d.createElement('div');row.dataset.slot='aui_message-group';
  row.innerHTML='<div class="aui-md"><div class="aui-md-table"><table></table></div></div>';
  d.querySelector('main').prepend(row);await p.run();
  assert.equal(observed.size,0);
  assert.equal(row.querySelector('[data-rt-table-tools]'),null);
  receive([{target:row,isIntersecting:true}]);await p.run();
  assert.equal(observed.size,1);
  assert.equal(row.querySelectorAll('[data-rt-table-tools]').length,1);
});

test('without intersection support a nested markdown change does not defeat the prepend batch',async t=>{
  const {events} = await prepend(t,35,false);
  assert.deepEqual(events,[...Array(35).fill('read'),...Array(35).fill('write')]);
});

test('deferred cards use the latest stream, expansion and resize state on re-entry',async t=>{
  const {rows,events,show,w,p} = await prepend(t,8);
  const row = rows[0], button = row.querySelector('button'), code = row.querySelector('code');
  show([row]);await p.run();
  assert.ok(button.hasAttribute('data-cs-code-fits'));
  show([row],false);events.length=0;
  code.append('an updated block');
  w.dispatchEvent(new w.Event('resize'));await p.run();
  assert.deepEqual(events,[]);
  show([row]);await p.run();
  assert.ok(row.querySelector('[data-cs-code-fade]'));
  assert.ok(!button.hasAttribute('data-cs-code-fits'));
  button.setAttribute('aria-expanded','true');await p.run();
  assert.equal(row.querySelector('[data-cs-code-fade]'),null);
  button.setAttribute('aria-expanded','false');await p.run();
  assert.ok(row.querySelector('[data-cs-code-expandable]'));
  code.textContent='short';await p.run();
  assert.ok(button.hasAttribute('data-cs-code-fits'));
});
