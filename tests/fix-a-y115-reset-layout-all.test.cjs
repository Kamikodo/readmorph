'use strict';
const test=require('node:test'), A=require('node:assert/strict'), {layoutControls}=require('./fix-a-harness.cjs');
// Y115: Reset layout returns every Layout tab setting to its default, but leaves Short answers and non-layout flags alone.
test('Y115: Reset layout clears corners, borders, shadows, density and scrollbar, keeps the other settings and Short answers',()=>{
  const geometry={radius:6,borderWidth:2,borderColor:'#010203',borderOpacity:40,shadowBlur:3,shadowDistance:5,shadowOpacity:30,inner:16,outer:26,
    scrollWidth:5,scrollThumb:'#223344',scrollTrack:'#445566',scrollOpacity:50,scrollRadius:4,scrollVisibility:'always',trackVisible:true};
  for(const [key,value] of Object.entries(geometry)){
    const one=layoutControls({unified:{sbOn:true,[key]:value}});A.equal(one.reset().disabled,false,key);
  }
  const all=layoutControls({unified:{sbOn:true,sbStatus:false,...geometry},layoutDraft:{a:false},spacing:'wide'});
  A.equal(all.reset().label,'Reset layout');all.reset().run();
  A.deepEqual(all.state.unified,{sbOn:true,sbStatus:false});A.deepEqual(all.state.layoutDraft,{a:true,b:false});A.equal(all.state.spacing,'normal');
  A.equal(all.state.shortAnswersCalls,0);A.ok(all.render().some(n=>n.tag==='short-answers'));
  A.equal(all.reset().disabled,true);A.equal(all.find('button','Reset layout'),undefined);
});
test('Y115 bundle: Reset layout then Save stores no geometry and keeps the other settings',async t=>{
  const {boot}=require('./fix-a-harness.cjs');
  const {d,raw,render,click}=boot(t,{'current-type':{theme:'Native',layout:{},unified:{radius:7,shadowBlur:3,inner:16,outer:26,sbOn:true}},kayitlar:[]});await render();
  await click('#rt-tab-Layout');
  // V6.4: the category reset shows its full label as text (no separate aria-label).
  const reset=[...d.querySelectorAll('.rt-category-head button')].filter(b=>b.textContent.trim()==='Reset layout');A.equal(reset.length,1);A.equal(reset[0].disabled,false);
  A.equal([...d.querySelectorAll('#rt-pane-Layout button')].some(b=>b.textContent.trim()==='Reset layout'),false);
  reset[0].id='fix-a-reset';await click('#fix-a-reset');await click('.rt-foot .primary');
  A.equal(JSON.stringify(raw.get('current-type').unified),'{"sbOn":true}');
});
