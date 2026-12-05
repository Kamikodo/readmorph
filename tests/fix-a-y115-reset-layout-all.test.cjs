'use strict';
const test=require('node:test'), A=require('node:assert/strict'), {layoutControls}=require('./fix-a-harness.cjs');
// Y115: Reset layout returns every Layout tab setting to its default, but leaves Short answers and non-layout flags alone.
test('Y115: Reset layout clears corners, borders, shadows, density and scrollbar, keeps reading flags and Short answers',()=>{
  const geometry={radius:6,borderWidth:2,borderColor:'#010203',borderOpacity:40,shadowBlur:3,shadowDistance:5,shadowOpacity:30,inner:16,outer:26,
    scrollWidth:5,scrollThumb:'#223344',scrollTrack:'#445566',scrollOpacity:50,scrollRadius:4,scrollVisibility:'always',trackVisible:true};
  for(const [key,value] of Object.entries(geometry)){
    const one=layoutControls({unified:{nav:true,[key]:value}});A.equal(one.find('button','Reset layout').disabled,false,key);
  }
  const all=layoutControls({unified:{nav:true,focus:false,...geometry},layoutDraft:{a:false},spacing:'wide'});
  all.find('button','Reset layout').onClick();
  A.deepEqual(all.state.unified,{nav:true,focus:false});A.deepEqual(all.state.layoutDraft,{a:true,b:false});A.equal(all.state.spacing,'normal');
  A.equal(all.state.shortAnswersCalls,0);A.ok(all.render().some(n=>n.tag==='short-answers'));
  A.equal(all.find('button','Reset layout').disabled,true);
});
test('Y115 bundle: Reset layout then Save stores no geometry and keeps reading flags',async t=>{
  const {boot}=require('./fix-a-harness.cjs');
  const {d,raw,render,click}=boot(t,{'current-type':{theme:'Native',layout:{},unified:{radius:7,shadowBlur:3,inner:16,outer:26,focus:true}},kayitlar:[]});await render();
  await click('#rt-tab-Layout');
  const reset=[...d.querySelectorAll('.layout-reset button')];A.equal(reset.length,1);A.equal(reset[0].disabled,false);
  reset[0].id='fix-a-reset';await click('#fix-a-reset');await click('.rt-foot .primary');
  A.equal(JSON.stringify(raw.get('current-type').unified),'{"focus":true}');
});
