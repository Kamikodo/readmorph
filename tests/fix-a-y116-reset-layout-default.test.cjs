'use strict';
const test=require('node:test'), A=require('node:assert/strict'), {layoutControls}=require('./fix-a-harness.cjs');
// Y116: Reset layout compares with the defaults, not with the saved layout.
test('Y116: a saved non-default layout keeps Reset layout enabled; defaults disable it',()=>{
  const saved=layoutControls({layoutDraft:{a:false}});
  const reset=saved.find('button','Reset layout');A.equal(reset.disabled,false);
  reset.onClick();A.deepEqual(saved.state.layoutDraft,{a:true,b:false});A.equal(saved.find('button','Reset layout').disabled,true);
  A.equal(layoutControls({spacing:'wide'}).find('button','Reset layout').disabled,false);
  A.equal(layoutControls().find('button','Reset layout').disabled,true);
});
