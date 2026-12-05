'use strict';
const test=require('node:test'), A=require('node:assert/strict'), {boot}=require('./fix-a-harness.cjs');
// Y176: switching tabs keeps the New theme name field open and keeps the theme chosen while naming.
test('Y176: another tab keeps the name field, its text and the selection made while naming',async t=>{
  const {d,render,click,type}=boot(t,{kayitlar:[]});await render();
  const status=()=>d.querySelector('.rt-foot [role=status]').textContent;
  await click('.rt-add');await type('form.look-name input','Mine');await click('[aria-label="Beacon"]');
  A.equal(status(),'Unsaved changes');
  await click('#rt-tab-Typography');await click('#rt-tab-Themes');
  A.ok(d.querySelector('form.look-name'),'name field stays open');A.equal(d.querySelector('form.look-name input').value,'Mine');
  A.equal(status(),'Unsaved changes');
  // Cancel still takes the selection back, as before.
  await click('form.look-name button:not([type=submit])');A.equal(d.querySelector('form.look-name'),null);A.equal(status(),'');
});
