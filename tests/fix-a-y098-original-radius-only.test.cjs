'use strict';
const test=require('node:test'), A=require('node:assert/strict'), {layoutControls}=require('./fix-a-harness.cjs');
// Y098: the Original corner preset resets only the corner radius.
test('Y098: Original keeps border and shadow settings',()=>{
  const c=layoutControls({unified:{nav:true,radius:6,borderWidth:2,borderColor:'#010203',shadowBlur:3,shadowOpacity:30}});
  c.find('segment','Corner radius presets').onChange('original');
  A.deepEqual(c.state.unified,{nav:true,borderWidth:2,borderColor:'#010203',shadowBlur:3,shadowOpacity:30});
});
