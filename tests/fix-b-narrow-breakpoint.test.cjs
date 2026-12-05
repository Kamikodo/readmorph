'use strict';
// G162: the "Hide preview" button appears exactly where the stylesheet stacks the preview above the inspector.
const test=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');

test('compare view narrow threshold equals the single-column container breakpoint',()=>{
  const js=+read('panel/unified-compare.js').match(/const narrowPanel=(\d+);/)[1];
  A.match(read('panel/unified-compare.js'),/contentRect\.width<=narrowPanel/);
  const css=read('host-panel.css'),stack=css.match(/@container rt-panel \(max-width:(\d+)px\)\{\s*header\{[^}]*\}\s*\.rt-work\{grid-template-columns:minmax\(0,1fr\);/);
  A.ok(stack,'single-column .rt-work rule');A.equal(js,+stack[1]);
  A.equal(+css.match(/@container rt-panel \((\d+)px < width <= 1100px\)/)[1],js,'two-column range starts above the same width');
});
