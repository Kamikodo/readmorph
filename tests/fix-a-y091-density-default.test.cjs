'use strict';
const test=require('node:test'), A=require('node:assert/strict'), {layoutControls}=require('./fix-a-harness.cjs');
// Y091: with no density set, the Default density preset is selected.
test('Y091: nothing set selects Default; set values keep their own preset',()=>{
  const c=layoutControls(),seg=c.find('segment','Interface density presets');
  A.equal(seg.options.find(o=>o.value===seg.value)?.label,'Default');
  A.equal(layoutControls({unified:{inner:6,outer:12}}).find('segment','Interface density presets').value,6);
  A.equal(layoutControls({unified:{inner:29}}).find('segment','Interface density presets').value,undefined);
});
