'use strict';
// V3: Typography and Colors reset from the category title. Draft only, off with nothing to reset and on Hermes original; Themes has none.
const test=require('node:test'), A=require('node:assert/strict'), {boot}=require('./fix-a-harness.cjs');

test('Typography and Colors category resets: draft-only, scoped, disabled when clean or on Hermes original',async t=>{
  const {w,d,raw,render,click,type}=boot(t,{kayitlar:[]});w.Element.prototype.scrollIntoView??=function(){};await render();
  // Themes' title row also holds the appearance-mode buttons; the category reset is the other button there.
  const head=()=>d.querySelector('.rt-category-head button:not(.rt-mode-seg button)');
  const act=f=>require('node:module').createRequire(require('node:path').join(require('node:os').homedir(),'.hermes/hermes-agent/apps/desktop/package.json'))('react').act(async()=>f());
  const press=async el=>{A.ok(el);A.equal(el.disabled,false);await act(()=>el.click());};
  const byLabel=(sel,name)=>[...d.querySelectorAll(sel)].find(b=>b.getAttribute('aria-label')===name||b.textContent.trim()===name);
  const stored=()=>JSON.stringify([...raw.entries()]);

  A.equal(head(),null,'Themes has no category reset');
  // Hermes original: both resets are shown but off.
  // V6.4: the reset uses a named icon.
  await click('#rt-tab-Typography');A.equal(head().textContent.trim(),'');A.equal(head().getAttribute('aria-label'),'Reset typography');A.ok(head().querySelector('svg'));A.equal(head().disabled,true);
  A.equal(d.querySelector('.rt-category-head .rt-category-title')?.textContent,'Reading');
  await click('#rt-tab-Colors');A.equal(head().getAttribute('aria-label'),'Reset colors');A.ok(head().querySelector('svg'));A.equal(head().disabled,true);


  await click('#rt-tab-Themes');await press(byLabel('.rt-tile','Beacon'));const before=stored();

  // Typography: off at the defaults; a changed width turns it on; pressing it returns the width and nothing is saved.
  await click('#rt-tab-Typography');A.equal(head().disabled,true);
  await press(byLabel('#rt-pane-Typography button','55ch'));A.equal(byLabel('#rt-pane-Typography button','55ch').getAttribute('aria-pressed'),'true');
  A.equal(head().disabled,false);
  // Search lists the reset from another category and opens it there.
  await click('#rt-tab-Themes');await press(byLabel('header button','Search settings'));
  const hit=[...d.querySelectorAll('.rt-results button')].find(b=>b.firstChild.textContent==='Reset typography');A.ok(hit,'Reset typography in Search');
  await press(hit);await render();A.equal(d.querySelector('#rt-tab-Typography').getAttribute('aria-selected'),'true');A.equal(d.activeElement,head());
  await press(head());
  A.equal(byLabel('#rt-pane-Typography button','75ch').getAttribute('aria-pressed'),'true');A.equal(head().disabled,true);A.equal(stored(),before);

  // Colors: one edited role turns it on; pressing it restores the preset color and leaves storage alone.
  await click('#rt-tab-Colors');A.equal(head().disabled,true);
  await press(d.querySelector('[data-role="link"]'));const field=d.querySelector('#picker .hexrow input'),preset=field.value;
  await type('#picker .hexrow input','#123456');await act(()=>field.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true})));
  await press(byLabel('#picker button','Back to colors'));A.equal(head().disabled,false);
  await press(head());A.equal(head().disabled,true);
  await press(d.querySelector('[data-role="link"]'));A.equal(d.querySelector('#picker .hexrow input').value,preset);A.equal(stored(),before);
});
