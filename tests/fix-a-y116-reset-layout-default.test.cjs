'use strict';
const test=require('node:test'), A=require('node:assert/strict'), {layoutControls}=require('./fix-a-harness.cjs');
// Y116: Reset layout compares with the defaults, not with the saved layout.
test('Y116: a saved non-default layout keeps Reset layout enabled; defaults disable it',()=>{
  const saved=layoutControls({layoutDraft:{a:false}});
  const reset=saved.reset();A.equal(reset.disabled,false);
  reset.run();A.deepEqual(saved.state.layoutDraft,{a:true,b:false});A.equal(saved.reset().disabled,true);
  A.equal(layoutControls({spacing:'wide'}).reset().disabled,false);
  A.equal(layoutControls().reset().disabled,true);
});
