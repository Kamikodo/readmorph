'use strict';
const test=require('node:test'), A=require('node:assert/strict'), {boot}=require('./fix-a-harness.cjs');
// Y167: with Readmorph off, Save is disabled and the status line says why (English and Turkish).
for(const [lang,reason] of [['en','Readmorph is off, so Save cannot apply changes.'],['tr','Readmorph kapalı; değişiklikleri uygulamak için önce açın.']])
  test(`Y167 ${lang}: Readmorph off disables Save and names the reason; on enables it again`,async t=>{
    const {d,render,click}=boot(t,{kayitlar:[],etkin:false},lang);await render();
    const save=()=>d.querySelector('.rt-foot .primary'),status=()=>d.querySelector('.rt-foot [role=status]').textContent;
    A.equal(d.querySelector('header [role=switch]').getAttribute('aria-checked'),'false');
    await click('[aria-label="Beacon"]');
    A.equal(save().disabled,true);A.equal(status(),reason);
    await click('header [role=switch]');
    A.equal(save().disabled,false);A.notEqual(status(),reason);
  });
