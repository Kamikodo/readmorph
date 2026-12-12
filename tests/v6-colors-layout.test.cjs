'use strict';
// V6 COLORS + LAYOUT package: role value at the row end (CO-01), one contrast row in both places (CO-04/CO-07), the editor's header,
// split sample and handles (CO-05/06/08/09), and the Layout tab's five groups (LA-01/02/05/07/08/09/10) with their segments inside the column.
const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const src=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');
const parts=['addons/text-colors.js','addons/reading-layout.js','addons/codex-style.js','addons/layout.js','addons/table-code.js','addons/graphite-colors.js','model.js','addons/sidebar-v6.js','theme-css.js','picker.js','panel/messages.js','panel/native-controls.js','panel/icons.js','panel/controls.js','panel/native-shell.js','panel/unified-compare.js','panel/contrast-view.js'];
const h=(type,props,...children)=>({type,props:props??{},children:children.flat(Infinity)});
const nodes=n=>n?.type?[n,...n.children.flatMap(nodes)]:[];
const text=n=>typeof n==='string'?n:[].concat(n?.children??[]).flat(Infinity).map(text).join('');
const load=(result,env={})=>Function(...Object.keys(env),parts.map(src).join('\n')+'\n'+result)(...Object.values(env));
const {preset}=load('return {preset}');

// V6.4: the row no longer draws the hex (rt-role-hex removed); the value stays in the row's tooltip and in the color picker.
test('CO-01: role rows show no hex; the value stays in the tooltip; the button keeps the role as its name',()=>{
  const vm=require('node:vm');
  const env={h,document:{documentElement:{lang:'en'}},current:false,draft:{codeColors:undefined},look:null,hermesBase:null,family:'Calm',preset:()=>null,side:'light',
    roleGroups:[['Surfaces',0,2]],allRoles:[['bg','Background'],['card','Card']],roleColor:k=>k==='bg'?'#a1b2c3':'var(--x)',openColor(){},set(){},say(){},setHexDraft(){},setOpacityDraft(){},commit(){},isTextRole:()=>false,tab:'Colors',folds:{}};
  const view=vm.runInNewContext([src('panel/messages.js'),src('panel/native-controls.js'),src('panel/icons.js'),src('panel/views.js'),src('panel/views-colors.js'),'const api={ui:nativeControls({h,range,setting,seg,group})};colorsView'].join('\n'),env);
  const tree=nodes(view()),bg=tree.find(n=>n.props['data-role']==='bg'),card=tree.find(n=>n.props['data-role']==='card');
  assert.ok(!nodes(bg).some(n=>n.props.className==='rt-role-hex'),'no hex in the row');
  assert.equal(bg.props.title,'Background · #a1b2c3','the value stays in the tooltip');
  assert.equal(nodes(bg).filter(n=>n.type==='button').length,1,'one control per role');
  assert.ok(nodes(bg).some(n=>n.props.className==='rt-role-name'&&n.children.includes('Background')));
  assert.equal(text(bg),'Background','the role is the button text (its name)');
  assert.ok(!nodes(card).some(n=>n.props.className==='rt-role-hex'));
});

test('CO-04: the contrast block is a section label, the warning row with Fix all, and one pair row with Edit color',()=>{
  const view=load('return unifiedContrastView',{h});
  const d=preset('Calm');d.light.textRoles.link='#F8F8F8';let fixed=0;
  const tree=nodes(view({h,draft:d,side:'light',openColor(){},hardToRead:['light:link'],fixAll:()=>fixed++}));
  const section=tree[0];assert.equal(section.props['aria-label'],'Advanced contrast');
  // V6.12: no hidden heading; without api.ui the rows sit unfolded in div.rt-lowest-rows. The pair is one line.
  assert.ok(!tree.some(n=>n.props.className==='sectionhead rt-visually-hidden'),'no hidden Lowest contrast heading');
  assert.equal(section.children.length,1);assert.equal(section.children[0].props.className,'rt-lowest-rows');
  // With the panel's controls the same rows are a fold, summary 'Lowest contrast · ratio · level', open by itself on failure.
  const group=({id,label,open,children})=>h('details',{id,open},h('summary',{},label),...children);
  const folded=nodes(view({h,ui:{group},draft:d,side:'light',openColor(){},hardToRead:['light:link'],fixAll(){}})),fold=folded.find(n=>n.type==='details');
  assert.equal(fold.props.id,'colors-contrast-fail');assert.equal(fold.props.open,true);assert.match(text(fold.children[0]),/^Lowest contrast · \d+\.\d\d:1 · .+$/);
  assert.deepEqual(folded.filter(n=>n.type==='button').map(b=>text(b)),['Fix all','Edit color']);assert.ok(nodes(fold).some(n=>n.props.className==='rt-contrast-warning'));
  const calm=nodes(view({h,ui:{group},draft:preset('Calm'),side:'light',openColor(){}})).find(n=>n.type==='details');
  assert.equal(calm.props.id,'colors-contrast');assert.equal(calm.props.open,false);assert.match(text(calm.children[0]),/^Lowest contrast · \d+\.\d\d:1 · AAA?$/);
  assert.ok(nodes(calm).some(n=>/\brt-contrast-edit\b/.test(n.props.className||'')),'Edit color inside the closed fold');
  assert.ok(tree.some(n=>/\brt-contrast-line\b/.test(n.props.className||'')),'pair row is the one-line rt-contrast-line');
  assert.equal(text(tree.find(n=>n.props.className==='rt-contrast-warning')),'1 contrast check needs attention');
  const buttons=tree.filter(n=>n.type==='button');assert.deepEqual(buttons.map(b=>text(b)),['Fix all','Edit color']);
  assert.match(buttons[0].props.className,/\brt-secondary\b/);assert.match(buttons[1].props.className,/\brt-text-action\b/);assert.match(buttons[1].props.className,/\brt-contrast-edit\b/);
  assert.match(buttons[1].props['aria-label'],/^Edit color · .+/,'Edit color keeps the role in its name');
  buttons[0].props.onClick();assert.equal(fixed,1);

  const status=tree.filter(n=>n.props.role==='status');assert.equal(status.length,1);assert.equal(status[0].props['aria-atomic'],true);
  // A passing pair: quiet ratio, its level, no warning.
  const ok=preset('Calm'),pass=nodes(view({h,draft:ok,side:'light',openColor(){}}));
  const ratio=pass.find(n=>n.props.className==='rt-ratio');assert.equal(ratio.props['data-pass'],'true');
  assert.match(text(pass.find(n=>n.props.role==='status')),/^.+ \/ .+ \d+\.\d\d:1 · AAA?$/);assert.ok(!pass.some(n=>n.props.className==='rt-contrast-warning'));
});

const pickerEnv=(k,d,extra={})=>({h,draft:d,side:'light',family:d.family,current:d.family==='Current',colorKey:k,roleColor:()=> '#F8F8F8',previousColor:'#224466',hexDraft:null,opacityDraft:null,colorFormat:'HEX',pickState:null,paletteBase:null,hardToRead:[],layoutDraft:{},surfacesFor:()=>[],say(){},closeColor(){},setColorFormat(){},section:(title,c)=>h('div',{className:'sectionhead'},title,c),...extra});
const picker=env=>nodes(load(src('panel/color-picker.js')+'\nreturn pickerView()',{lucideRotateCCW:[],...env}));
test('CO-05/06/07: one header row, the split sample first in the value row, and the Colors contrast row',()=>{
  const d=preset('Calm');d.light.textRoles.link='#F8F8F8';const tree=picker(pickerEnv('link',d,{hardToRead:['light:link']}));
  const head=tree.find(n=>n.props.className==='sectionhead'),back=tree.find(n=>n.props.id==='closePicker');
  assert.ok(nodes(head).includes(back)&&back.props.autoFocus);assert.ok(text(back).includes('Colors'));assert.equal(back.props['aria-label'],'Back to colors');
  assert.deepEqual(back.children.map(child=>child.props.key),['i','t'],'the back icon and caption keep their React keys');
  assert.ok(nodes(head).some(n=>n.props.id==='resetRole'));assert.ok(nodes(head).some(n=>n.props.id==='roleName'&&text(n)==='Links'));
  const row=tree.find(n=>n.props.className==='hexrow');assert.equal(row.children[0].props.className,'rt-split-swatch');
  const contrast=tree.find(n=>/\brt-contrast-row\b/.test(n.props.className??''));assert.match(contrast.props.className,/\bcontrast\b/);
  assert.equal(text(contrast.children[0]),'Links / Background 1.00:1 · Minimum 4.5:1 · Hard to read');
  assert.equal(tree.find(n=>n.props.id==='ratio').props['data-pass'],'false');assert.ok(tree.some(n=>n.props.id==='contrastHint'));
  assert.ok(nodes(contrast).some(n=>n.type==='button'&&text(n)==='Fix'&&/\brt-secondary\b/.test(n.props.className)));
  // Table lines: decorative, never marked as failing.
  const line=picker(pickerEnv('tableLine',preset('Calm')));assert.equal(line.find(n=>n.props.id==='ratio').props['data-pass'],'true');
  assert.ok(text(line.find(n=>/\brt-contrast-row\b/.test(n.props.className??''))).includes('Decorative line · no minimum'));
});

test('CO-08/09 and the Layout CSS: handles, plane height, group rules and segments that stay inside the column',()=>{
  const editor=src('panel/css/color-editor.css'),layout=src('panel/css/layout.css'),hue=load('return colorHue({h:200,s:1,v:1},()=>{})',{h});
  assert.equal(hue.props.style['--hue'],'hsl(200 100% 50%)');
  assert.match(editor,/input::-webkit-slider-thumb\{width:12px;height:12px;margin-top:-2px;border:2px solid white/);
  assert.match(editor,/\.rt-hue-strip\.rt-hue-strip input::-webkit-slider-thumb\{background:var\(--hue/);
  assert.match(editor,/#picker \.spectrum\{height:180px\}/);assert.match(editor,/@media\(max-height:560px\)\{#picker \.spectrum\{height:110px\}\}/);
  assert.match(layout,/\.rt-layout>\.rt-v9-fold:not\(:first-child\)\{margin-top:0\}/);
  assert.match(layout,/\.rt-layout>\.rt-v9-fold\[open\]\{margin-bottom:var\(--rt-space-1\)\}/);
  assert.match(layout,/\.rt-sdk-segment\{max-width:100%/);
  assert.ok(!/layout-reset|rt-geometry-reset/.test(layout+src('panel/unified-geometry.js')),'no compatibility note, no per-field reset');
});

test('LA-01: every stored layout key keeps exactly one switch; every geometry key keeps its control',()=>{
  const groups=Function(src('addons/layout.js')+';return duzen.groups')();
  const ui=Object.fromEntries(['switch','range','color','select','segment','group','button'].map(tag=>[tag,p=>h(tag,p,...[].concat(p.children??[]))]));
  const controls=Function('uiText','spacings','normalizeLayout',src('addons/unified-geometry.js')+src('panel/unified-geometry.js')+';return unifiedLayoutControls')(v=>v,[],()=>({}));
  const flags=Object.fromEntries(groups.map(g=>[g.key,true]));
  const tree=nodes(controls({h,ui,t:k=>k,draft:{unified:{scrollVisibility:'hover',trackVisible:true},codexStyle:true},change(){},current:false,layout:{spacing:'normal'},changeLayout(){},layoutDraft:flags,setLayoutDraft(){},say(){},shortAnswers:null}));
  const names={sidebarEdges:'Sidebar styling',chatScrollbar:'Chat scrollbar',menusDialogs:'Menus & dialogs'};
  for(const {key} of groups)assert.equal(tree.filter(n=>n.type==='switch'&&n.props.label===(names[key]??key)).length,1,key);
  const labels=tree.filter(n=>['range','color','select'].includes(n.type)).map(n=>n.props.label);
  for(const l of ['Padding','Outer spacing','Corner radius','Border width','Border color','Border opacity','Shadow blur','Shadow distance','Shadow opacity','Scrollbar width','Thumb color','Thumb radius','Thumb opacity','Track color','Visibility'])assert.equal(labels.filter(x=>x===l).length,1,l);
  // V6.12: Spacing and Shape each nest a 'Fine adjustments' fold right after their own group.
  assert.deepEqual(tree.filter(n=>n.type==='group').map(n=>n.props.id),['layout-chat','layout-code-tables','layout-spacing','layout-spacing-fine','layout-shape','layout-shape-fine','layout-scrollbar']);
  assert.deepEqual(tree.filter(n=>n.type==='group'&&/-fine$/.test(n.props.id)).map(n=>[n.props.label,!!n.props.open]),[['Fine adjustments',false],['Fine adjustments',false]]);
});

const chrome=[process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&fs.existsSync(p));
test('Layout at 330-540px columns: open groups stay inside the column, focus rings keep their room, group resets sit in the header',{skip:!chrome&&'No local Chromium'},async t=>{
  const {host,launch}=require('./polish-visual-host.cjs');
  const bundle=require('node:child_process').execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.join(__dirname,'..'),encoding:'utf8',maxBuffer:1<<26});
  const browser=await launch();t.after(()=>browser.close());
  for(const width of [410,860,1000,1440]){
    const {p,close}=await host(bundle,true)(browser,{width});
    try{
      await p.getByRole('tab',{name:'Layout',exact:true}).click();
      for(let i=0;i<8;i++){const s=p.locator('.pane.active details.rt-v9-fold:not([open]) > summary').first();if(!await s.count())break;await s.click();}
      await p.waitForTimeout(250);
      const r=await p.evaluate(()=>{const b=document.querySelector('.rt-body'),br=b.getBoundingClientRect(),cs=getComputedStyle(b);
        const L=br.left+parseFloat(cs.paddingLeft),R=br.left+b.clientWidth-parseFloat(cs.paddingRight);
        const out=[...b.querySelectorAll('.rt-layout *:not(svg *):not(.rt-caret)')].filter(e=>{const q=e.getBoundingClientRect(),bleed=e.matches('.setting,.range,summary')?parseFloat(cs.getPropertyValue('--rt-row-bleed')):0;return q.width>0&&(q.right>R+bleed+.5||q.left<L-bleed-.5);}).map(e=>e.className+'');
        const ring=[...b.querySelectorAll('button:not(:disabled),input:not([type=range]),summary,[role=slider]')].filter(e=>{const q=e.getBoundingClientRect();return q.width>0&&(q.left-4<br.left-.5||q.right+4>br.left+b.clientWidth+.5);}).map(e=>e.getAttribute('aria-label')||e.textContent);
        const clipped=[...b.querySelectorAll('.rt-sdk-segment button')].filter(e=>e.scrollWidth>e.clientWidth+.5).map(e=>e.textContent);
        const resets=[...b.querySelectorAll('.rt-fold-reset')].map(e=>{const s=e.parentElement.querySelector(':scope>summary').getBoundingClientRect(),q=e.getBoundingClientRect();return q.top>=s.top-.5&&q.bottom<=s.bottom+.5&&q.right<=s.right+.5;});
        const rules=[...b.querySelectorAll('.rt-layout>details')].map(d=>[d.open,getComputedStyle(d).borderTopWidth,getComputedStyle(d).borderBottomWidth]);
        return {col:R-L,out,ring,clipped,resets,rules,summary:b.querySelector('summary').getBoundingClientRect().height};});
      assert.deepEqual(r.out,[],width+': '+JSON.stringify(r));assert.deepEqual(r.ring,[],width+'');assert.deepEqual(r.clipped,[],width+'');
      assert.ok(r.resets.length===5&&r.resets.every(Boolean),width+': '+JSON.stringify(r.resets));assert.equal(r.summary,32);
      assert.ok(r.rules.every(([open,top,bottom])=>top==='0px'&&bottom==='0px'),JSON.stringify(r.rules));
      t.diagnostic(`${width}px window: ${Math.round(r.col)}px column`);
    }finally{await close();}
  }
});
