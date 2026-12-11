'use strict';
const test=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8');
const h=(tag,props,...children)=>({tag,props:props||{},children:children.flat(Infinity).filter(Boolean)});
const walk=n=>Array.isArray(n)?n.flatMap(walk):n?.children?[n,...n.children.flatMap(walk)]:[];
const ui=Object.fromEntries(['switch','range','color','select','segment','group','button'].map(tag=>[tag,p=>h(tag,p,p.children)]));
const make=(env,body)=>Function(...Object.keys(env),body)(...Object.values(env));

for(const lang of ['en','tr'])test('Layout: complete, unique control groups and independent drafts ('+lang+')',()=>{
  const groups=Function(read('addons/layout')+';return duzen.groups')(),draft={unified:{sbOn:true,scrollWidth:10,trackVisible:true},codexStyle:true};
  let flags={sidebarEdges:false,wrapCode:false,messageBubble:true};
  // V8.2: the registered layoutView mounts one owner, eight sibling groups. Group labels are translated by the real widget, so ids identify them here.
  const shared={uiText:v=>v,spacings:[],normalizeLayout:()=>({})};
  const controls=make(shared,read('addons/unified-geometry')+read('panel/unified-geometry')+';return unifiedLayoutControls');
  const env={h:(tag,props,...kids)=>tag===controls?tag(props):h(tag,props,...kids),t:k=>k==='sampleLocale'?lang:k,unifiedLayoutControls:controls,
    layout:{spacing:'normal'},changeLayout:(key,value)=>{env.layout[key]=value},layoutDraft:flags,setLayoutDraft:fn=>{flags=fn(flags)},say:()=>{},short:{},ShortAnswers:()=>{},layoutDirty:false,current:false,draft,change:(key,value)=>{draft[key]=value}};
  const layoutView=make(env,read('panel/views-layout')+';return layoutView');
  const nativePane=make({},read('panel/native-shell')+';return nativePane');
  const tree=walk(nativePane({layoutView,ui},'Layout'));
  const ids=['chat','code-tables','spacing','shape','scrollbar'].map(id=>'layout-'+id);
  const sections=tree.filter(n=>n.tag==='group');A.deepEqual(sections.map(n=>n.props.id),ids);A.deepEqual(sections.map(n=>n.props.open),ids.map(id=>id==='layout-chat'));
  A.deepEqual(sections.slice(3).map(n=>n.props.label),lang==='tr'?['Şekil','Kaydırma çubuğu']:['Shape','Scrollbar']);
  const switches=tree.filter(n=>n.tag==='switch'),byLabel=l=>switches.find(n=>n.props.label===l);
  const legacy=key=>({sidebarEdges:'Sidebar styling',chatScrollbar:'Chat scrollbar',menusDialogs:'Menus & dialogs'})[key]??key,names=groups.map(g=>legacy(g.key));
  // Chat scrollbar needs sidebar styling, which is off here: shown right under it, disabled, with its reason (V6 LA-05).
  for(const {key} of groups)A.equal(switches.filter(n=>n.props.label===legacy(key)).length,1,key);
  A.equal(byLabel('Chat scrollbar').props.disabled,true);A.ok(byLabel('Chat scrollbar').props.hint);A.ok(!byLabel('Sidebar styling').props.disabled);
  A.deepEqual(sections.map(s=>walk(s).filter(n=>n.tag==='switch'&&names.includes(n.props.label)).map(n=>n.props.label)),
    [['messageBubble','composer','smallImages','replyFooter','Menus & dialogs'],['wrapCode','tableLines','stripedRows','tableCopy','wideTables'],[],['roundedRoomy'],['Sidebar styling','Chat scrollbar']]);
  A.ok(walk(sections[2]).some(n=>n.props.label==='Content spacing'));
  A.equal(tree.filter(n=>n.tag===env.ShortAnswers).length,1);A.ok(!sections.some(s=>walk(s).some(n=>n.tag===env.ShortAnswers)));
  A.deepEqual(sections.map(s=>walk(s).filter(n=>n.tag==='range').length),[0,0,2,6,3]);
  A.equal(flags.chatScrollbar,undefined);byLabel('wrapCode').props.onChange(true);A.deepEqual(flags,{sidebarEdges:false,wrapCode:true,messageBubble:true});
  tree.find(n=>n.tag==='range'&&n.props.label===(lang==='tr'?'Köşe yarıçapı':'Corner radius')).props.onChange(17);
  A.deepEqual(draft.unified,{radius:17,sbOn:true,scrollWidth:10,trackVisible:true});
  // Reset layout lives by the category title now (layoutCategoryReset), not inside the pane.
  // V6 LA-07: Codex style is a switch (this look has it on); LA-02: no reset button inside the pane, each group carries its own reset.
  A.equal(tree.filter(n=>n.props.label==='Disable Codex style').length,0);A.equal(byLabel(lang==='tr'?'Codex biçimi':'Codex style').props.checked,true);
  A.equal(tree.filter(n=>n.tag==='button').length,0);A.ok(sections.every(n=>n.props.reset&&typeof n.props.reset.run==='function'));
});

