'use strict';
const test=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8');
const h=(tag,props,...children)=>({tag,props:props||{},children:children.flat(Infinity).filter(Boolean)});
const walk=n=>Array.isArray(n)?n.flatMap(walk):n?.children?[n,...n.children.flatMap(walk)]:[];
const ui=Object.fromEntries(['switch','range','color','select','segment','group','button'].map(tag=>[tag,p=>h(tag,p,p.children)]));
const make=(env,body)=>Function(...Object.keys(env),body)(...Object.values(env));

for(const lang of ['en','tr'])test('Layout: complete, unique control groups and independent drafts ('+lang+')',()=>{
  const groups=Function(read('addons/layout')+';return duzen.groups')(),draft={unified:{nav:true,scrollWidth:10,trackVisible:true},codexStyle:true};
  let flags={sidebarEdges:false,wrapCode:false,messageBubble:true};
  const env={h,t:k=>k==='sampleLocale'?lang:k,uiText:v=>v,group:(spec,open,...kids)=>ui.group({label:spec.label??spec,open,children:kids}),
    toggle:(label,checked,onClick,disabled)=>h('switch',{label,checked,onClick,disabled}),setting:(label,child)=>h('label',{label},child),seg:()=>h('segment'),button:label=>h('button',{label}),
    layoutGroups:groups,layout:{spacing:'normal'},spacings:[],layoutDraft:flags,setLayoutDraft:fn=>{flags=fn(flags)},say:()=>{},short:{},ShortAnswers:()=>{},layoutDirty:false,current:false,draft};
  const views=read('panel/views'),layoutView=make(env,views.slice(views.indexOf('const layoutView='))+';return layoutView');
  const controls=Function(read('addons/unified-geometry')+read('panel/unified-geometry')+';return unifiedLayoutControls')();
  const nativePane=make({unifiedLayoutControls:controls,h:(tag,props)=>tag(props)},read('panel/native-shell')+';return nativePane');
  const tree=walk(nativePane({...env,layoutView,ui,change:(key,value)=>{draft[key]=value}},'Layout'));
  const labels=lang==='tr'?['Sohbet','Görünüm','Davranış']:['Conversation','Appearance','Behavior'];
  const sections=tree.filter(n=>labels.includes(n.props.label));A.deepEqual(sections.map(n=>n.props.label),labels);
  const switches=tree.filter(n=>n.tag==='switch'),byLabel=l=>switches.find(n=>n.props.label===l);
  for(const {key} of groups){const label=({sidebarEdges:'Sidebar styling',chatScrollbar:'Chat scrollbar',menusDialogs:'Menus & dialogs'})[key]??key;A.equal(switches.filter(n=>n.props.label===label).length,1,key);}
  A.ok(walk(sections[0]).some(n=>n.props.label==='Content spacing'));A.ok(walk(sections[2]).some(n=>n.tag===env.ShortAnswers));
  A.deepEqual(walk(sections[1]).map(n=>n.props['data-rt-geometry-group']).filter(Boolean),['radius','border','shadow','density','scrollbar']);
  A.ok(byLabel('Chat scrollbar').props.disabled);byLabel('wrapCode').props.onClick();A.deepEqual(flags,{sidebarEdges:false,wrapCode:true,messageBubble:true});
  tree.find(n=>n.tag==='range'&&n.props.label===(lang==='tr'?'Köşe yarıçapı':'Corner radius')).props.onChange(17);
  A.deepEqual(draft.unified,{radius:17,nav:true,scrollWidth:10,trackVisible:true});
  for(const label of ['Reset layout','Disable Codex style'])A.equal(tree.filter(n=>n.props.label===label).length,1);
});

test('Reading reveals ruler controls without erasing the saved position; Accessibility has four direct switches',()=>{
  const reading=make({unifiedReadingText:en=>en},read('panel/unified-reading')+';return unifiedReadingControls');
  const draft={unified:{focus:false,ruler:true,rulerPos:68,announce:true}};const api={h,ui,draft,change:(_,next)=>{draft.unified=next}};
  const view=()=>walk(reading(api,'Reading')),field=name=>view().find(n=>n.props.label===name);
  A.ok(!field('Ruler position'));field('Paragraph focus').props.onChange(true);A.equal(field('Ruler position').props.value,68);
  field('Reading ruler').props.onChange(false);A.ok(!field('Ruler position'));A.equal(draft.unified.rulerPos,68);
  const access=walk(reading(api,'Accessibility'));A.equal(access.filter(n=>n.tag==='switch').length,4);A.ok(!access.some(n=>n.tag==='group'));
});

test('Preview map starts with compact branches below the header; chat keeps its original map and focus target',t=>{
  const desktop=require('node:module').createRequire(path.join(process.env.QA_DESKTOP||path.join(require('node:os').homedir(),'.hermes/hermes-agent/apps/desktop'),'package.json'));
  const w=new (desktop('jsdom').JSDOM)('<div class="rt-panel"><section data-okuma-preview><header></header><article class="rt-chat" data-message-id="a"><h2>Title</h2><p>Text</p></article></section></div><section><article data-message-id="a"><h2>Title</h2><p>Text</p></article></section>',{runScripts:'outside-only'}).window;
  t.after(()=>w.close());const create=w.eval(read('addons/unified-chat-reading')+'\ncreateUnifiedReading');
  for(const root of w.document.querySelectorAll('section')){const row=root.querySelector('article'),sample=root.hasAttribute('data-okuma-preview');
    const owner=create(root,{nav:true},{rows:()=>[{id:'a',el:row,parts:[row]}],text:(el,n)=>el.textContent.slice(0,n),live:el=>row.contains(el),valid:()=>true,busy:()=>false});
    const map=root.querySelector('[data-rm-map]'),branch=map.querySelector('details');A.equal(map.nextElementSibling,row);A.equal(branch.open,!sample);
    map.open=true;branch.open=true;const next=w.document.createElement('p');next.textContent='Next';row.append(next);owner.refresh();A.ok(map.querySelector('details').open);
    map.querySelector('details[data-branch] button').click();A.equal(w.document.activeElement,row.querySelector('h2'));owner.dispose();
  }
});
