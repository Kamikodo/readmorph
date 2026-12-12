'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {page,load} = require('./gauntlet-harness.cjs');

test('shared widths across replies: reset together, measure together, publish together', async t => {
  const {w,d,p} = page('<section data-chat-surface><main data-slot="aui_thread-content"></main></section>');
  const stop = load(w).addons.duzen.attach(d,()=>{});
  t.after(()=>{ stop(); w.close(); });
  const card = '<div data-slot="code-card"><pre><code>line</code></pre></div>';
  const rows = Array.from({length:8}, (_,i) => {
    const row = d.createElement('div');
    row.dataset.slot = 'aui_message-group';
    row.innerHTML = `<div class="aui-md">${card}${card}</div>`;
    return row;
  });
  const replies = rows.map(row=>row.firstElementChild);
  let base = 200;
  const widths = () => replies.map(md=>md.style.getPropertyValue('--rt-code-width'));
  const reads = [];
  replies.forEach((md,i) => {
    for (const [j,card] of [...md.children].entries()) card.getBoundingClientRect = () => {
      reads.push(widths().filter(Boolean).length);
      return {width:base+i+j};
    };
  });
  d.querySelector('main').append(...rows);
  for (const size of [200,120]) {
    base = size;
    if (size === 120) {
      for (const md of replies) md.querySelector('code').textContent = 'x';
      w.dispatchEvent(new w.Event('resize'));
    }
    await p.run();
    assert.deepEqual(widths(),replies.map((_,i)=>`${base+i+1}px`));
    assert.deepEqual(reads.splice(0),Array(16).fill(0),'no other reply has a forced width during natural measurement');
  }
});
