'use strict';
// Y132/Y142: Reset reading / Reset accessibility are disabled until one of their own keys is stored.
const test=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const h=(tag,props,...children)=>({tag,props:props||{},children:children.flat(Infinity).filter(Boolean)});
const walk=n=>Array.isArray(n)?n.flatMap(walk):n?.children?[n,...n.children.flatMap(walk)]:[];
const ui=Object.fromEntries(['switch','range','group','button'].map(tag=>[tag,p=>h(tag,p,p.children)]));
const [controls,categoryReset]=Function('unifiedReadingText',fs.readFileSync(path.join(__dirname,'../src/panel/unified-reading.js'),'utf8')+';return [unifiedReadingControls,readingCategoryReset]')(en=>en);
// The reset lives by the category title now; the pane itself has no Reset button.
const reset=(tab,unified)=>{const changes=[];A.equal(walk(controls({h,ui,draft:{unified},change:()=>{}},tab)).some(n=>n.tag==='button'),false);
  const r=categoryReset({draft:{unified},change:(k,v)=>changes.push(v)},tab);return {disabled:!!r.disabled,click:()=>(r.run(),changes.pop())};};

test('Reset reading is disabled with nothing to reset and clears only reading keys',()=>{
  A.equal(reset('Reading',undefined).disabled,true);A.equal(reset('Reading',{highContrast:true,radius:12}).disabled,true);
  for(const k of ['nav','focus','ruler','rulerPos'])A.equal(reset('Reading',{[k]:k==='rulerPos'?40:true}).disabled,false,k);
  A.deepEqual(reset('Reading',{nav:true,rulerPos:40,highContrast:true}).click(),{highContrast:true});
});
test('Reset accessibility is disabled with nothing to reset and clears only accessibility keys',()=>{
  A.equal(reset('Accessibility',{}).disabled,true);A.equal(reset('Accessibility',{nav:true,focus:true}).disabled,true);
  for(const k of ['systemColors','highContrast','reduceMotion','announce'])A.equal(reset('Accessibility',{[k]:true}).disabled,false,k);
  A.deepEqual(reset('Accessibility',{announce:true,nav:true}).click(),{nav:true});
});
