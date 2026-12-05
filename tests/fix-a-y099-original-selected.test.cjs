'use strict';
const test=require('node:test'), A=require('node:assert/strict'), {layoutControls}=require('./fix-a-harness.cjs');
// Y099: with no corner radius set, Original is the selected corner preset even when a border or shadow is set.
test('Y099: border-only or shadow-only shows Original selected; a radius shows its preset',()=>{
  for(const unified of [{},{borderWidth:2},{borderColor:'#010203'},{shadowOpacity:40},{shadowBlur:3,borderOpacity:10}])
    A.equal(layoutControls({unified}).find('segment','Corner radius presets').value,'original',JSON.stringify(unified));
  A.equal(layoutControls({unified:{radius:6,borderWidth:2}}).find('segment','Corner radius presets').value,6);
});
