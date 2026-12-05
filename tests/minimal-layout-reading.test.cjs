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
  // V8.2: the registered layoutView mounts one owner, eight sibling groups. Group labels are translated by the real widget, so ids identify them here.
  const shared={uiText:v=>v,spacings:[],normalizeLayout:()=>({})};
  const controls=make(shared,read('addons/unified-geometry')+read('panel/unified-geometry')+';return unifiedLayoutControls');
  const env={h:(tag,props,...kids)=>tag===controls?tag(props):h(tag,props,...kids),t:k=>k==='sampleLocale'?lang:k,unifiedLayoutControls:controls,
    layout:{spacing:'normal'},changeLayout:(key,value)=>{env.layout[key]=value},layoutDraft:flags,setLayoutDraft:fn=>{flags=fn(flags)},say:()=>{},short:{},ShortAnswers:()=>{},layoutDirty:false,current:false,draft,change:(key,value)=>{draft[key]=value}};
  const layoutView=make(env,read('panel/views-layout')+';return layoutView');
  const nativePane=make({},read('panel/native-shell')+';return nativePane');
  const tree=walk(nativePane({layoutView,ui},'Layout'));
  const ids=['chat','code','tables','app','spacing','corners-borders','shadows','scrollbar'].map(id=>'layout-'+id);
  const sections=tree.filter(n=>n.tag==='group');A.deepEqual(sections.map(n=>n.props.id),ids);A.deepEqual(sections.map(n=>n.props.open),ids.map(id=>id==='layout-chat'));
  A.deepEqual(sections.slice(5).map(n=>n.props.label),lang==='tr'?['Köşeler ve kenarlıklar','Gölgeler','Kaydırma çubuğu']:['Corners & borders','Shadows','Scrollbar']);
  const switches=tree.filter(n=>n.tag==='switch'),byLabel=l=>switches.find(n=>n.props.label===l);
  const legacy=key=>({sidebarEdges:'Sidebar styling',chatScrollbar:'Chat scrollbar',menusDialogs:'Menus & dialogs'})[key]??key,names=groups.map(g=>legacy(g.key));
  // Chat scrollbar needs sidebar styling, which is off here: hidden, not disabled.
  for(const {key} of groups)A.equal(switches.filter(n=>n.props.label===legacy(key)).length,key==='chatScrollbar'?0:1,key);
  A.deepEqual(sections.map(s=>walk(s).filter(n=>n.tag==='switch'&&names.includes(n.props.label)).map(n=>n.props.label)),
    [['messageBubble','composer','smallImages','replyFooter'],['wrapCode'],['tableLines','stripedRows','tableCopy','wideTables'],['Sidebar styling','Menus & dialogs'],[],['roundedRoomy'],[],[]]);
  A.ok(walk(sections[4]).some(n=>n.props.label==='Content spacing'));
  A.equal(tree.filter(n=>n.tag===env.ShortAnswers).length,1);A.ok(!sections.some(s=>walk(s).some(n=>n.tag===env.ShortAnswers)));
  A.deepEqual(sections.map(s=>walk(s).filter(n=>n.tag==='range').length),[0,0,0,0,2,3,3,3]);
  A.equal(byLabel('Chat scrollbar'),undefined);A.equal(flags.chatScrollbar,undefined);byLabel('wrapCode').props.onChange(true);A.deepEqual(flags,{sidebarEdges:false,wrapCode:true,messageBubble:true});
  tree.find(n=>n.tag==='range'&&n.props.label===(lang==='tr'?'Köşe yarıçapı':'Corner radius')).props.onChange(17);
  A.deepEqual(draft.unified,{radius:17,nav:true,scrollWidth:10,trackVisible:true});
  // Reset layout lives by the category title now (layoutCategoryReset), not inside the pane.
  A.equal(tree.filter(n=>n.props.label==='Disable Codex style').length,1);A.equal(tree.filter(n=>n.props.label==='Reset layout').length,0);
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
