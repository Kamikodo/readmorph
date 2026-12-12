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
  // V6.12.1: Short answers are not in Layout; Reset layout never touches them.
  A.equal(all.state.shortAnswersCalls,0);A.ok(!all.render().some(n=>n.tag==='short-answers'));
  const src=f=>require('node:fs').readFileSync(require('node:path').join(__dirname,'../src',f),'utf8');
  const controls=Function('uiText','spacings','normalizeLayout',src('addons/unified-geometry.js')+src('panel/unified-geometry.js')+';return unifiedLayoutControls')(v=>v,[],v=>({a:true,b:false,...(v||{})}));
  const h=(tag,props,...children)=>({tag,props:props||{},children:children.flat(Infinity)}),walk=n=>n&&typeof n==='object'?[n,...n.children.flatMap(walk)]:[];
  const ui=Object.fromEntries(['button','range','select','switch','color','group','segment'].map(tag=>[tag,props=>h(tag,props,props.children)]));
  const on=walk(controls({h,ui,t:k=>k==='sampleLocale'?'en':k,draft:{unified:all.state.unified},current:false,layout:{spacing:all.state.spacing},layoutDraft:all.state.layoutDraft,say(){},change(){},setLayoutDraft(){},changeLayout(){},
    shortOn:true,shortAnswers:h('short-answers',{onChange:()=>all.state.shortAnswersCalls++})}));
  A.ok(!on.some(n=>n.tag==='short-answers'||n.props.className==='immediate'),'no Short answers in Layout even with the old prop');
  A.equal(all.state.shortAnswersCalls,0);
  A.equal(all.reset().disabled,true);A.equal(all.find('button','Reset layout'),undefined);
});
test('Y115 bundle: Reset layout then Save stores no geometry and keeps the other settings',async t=>{
  const {boot}=require('./fix-a-harness.cjs');
  const {d,raw,render,click}=boot(t,{'current-type':{theme:'Native',layout:{},unified:{radius:7,shadowBlur:3,inner:16,outer:26,sbOn:true}},kayitlar:[]});await render();
  await click('#rt-tab-Layout');
  await click('.rt-more');
  const reset=[...d.querySelectorAll('.rt-menu-item')].filter(b=>b.textContent==='Reset layout');A.equal(reset.length,1);A.equal(reset[0].disabled,false);
  A.equal([...d.querySelectorAll('#rt-pane-Layout button')].some(b=>b.getAttribute('aria-label')==='Reset layout'),false);
  reset[0].id='fix-a-reset';await click('#fix-a-reset');await click('.rt-foot .primary');
  A.equal(JSON.stringify(raw.get('current-type').unified),'{"sbOn":true}');
});
