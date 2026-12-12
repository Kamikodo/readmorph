'use strict';
const test=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=f=>fs.readFileSync(path.join(__dirname,'../src/panel',f+'.js'),'utf8');
const h=(tag,props,...children)=>({tag,props:props||{},children:children.flat(Infinity).filter(x=>x!=null&&x!==false)});
function fixture(extra={}){
  const env={h,themeNames:[],layoutGroups:[],uiText:x=>x,stableJSON:JSON.stringify,...extra};
  const shell=path.join(__dirname,'../src/panel/native-shell.js');
  return vm.createContext(Object.assign(env,{code:source('../sample')+'\n'+source('native-controls')+'\n'+source('icons')+'\n'+source('controls')+(fs.existsSync(shell)?'\n'+source('native-shell'):'')}));
}
const run=(env,expr)=>vm.runInContext(env.code+'\n'+expr,env);
test('five direct categories use roving focus including the last tab',()=>{
 const env=fixture(),names=run(env,'tabNames');A.deepEqual(Array.from(names),['Themes','Typography','Colors','Layout','Sidebar']);
 const selected=[],focused=[],tabs=vm.runInContext('nativeTabs("Themes",pick)',Object.assign(env,{pick:t=>selected.push(t)}));
 for(const key of ['ArrowLeft','End','Home','ArrowRight'])tabs.props.onKeyDown({key,preventDefault(){},currentTarget:{dataset:{},children:names.map(n=>({focus:()=>focused.push(n)}))}});
 A.deepEqual(selected,['Sidebar','Sidebar','Themes','Typography']);A.deepEqual(focused,selected);
});
test('search opens the closed groups outside-in, including a group result, then focuses the target',()=>{
 const log=[],detail=(name,parent)=>{const d={open:false,parentElement:{closest:()=>parent},querySelector:()=>({click(){d.open=true;log.push(name)}})};return d};
 const outer=detail('Layout',null),inner=detail('Scrollbar',outer),target={closest:()=>inner,focus:()=>log.push('focus'),scrollIntoView:()=>log.push('scroll')};
 run(fixture({target}),'revealSetting(target)');A.deepEqual(log,['Layout','Scrollbar','focus','scroll']);
});
test('search indexes Padding and the Scrollbar group even on an inactive layout pane',()=>{
 const pane={dataset:{rtCategory:'Layout'}},item=(name,control=true)=>({getAttribute:()=>name,closest:()=>pane,matches:()=>control});const padding=item('Padding'),scrollbar=item('Advanced Scrollbar'),group=item('Interface Density',false);group.querySelector=()=>padding;
 pane.querySelectorAll=()=>[padding,group,scrollbar];const env=fixture({root:{querySelectorAll:()=>[pane]}}),results=run(env,'searchableSettings(root)');
 A.deepEqual(Array.from(results,r=>r.label),['Padding','Interface Density','Advanced Scrollbar']);A.equal(results[1].node,padding);A.equal(results[2].node,scrollbar);A.equal(results[0].tab,'Layout');
});
test('search indexes each composite range once without merging independent settings',()=>{
 const desktop=require('node:module').createRequire(path.join(require('node:os').homedir(),'.hermes/hermes-agent/apps/desktop/package.json'));
 const {JSDOM}=desktop('jsdom');
 const range=name=>`<div class="range"><div class="labels"><label class="numeric"><input type="number" aria-label="${name} value"></label></div><input type="range" aria-label="${name}"></div>`;
 const root=new JSDOM(`<main data-rt-category="Layout" hidden>${range('Padding')}${range('Outer spacing')}<input type="number" aria-label="Column count"></main><main data-rt-category="Reading">${range('Padding')}</main>`).window.document;
 const rows=run(fixture({root}),'searchableSettings(root)');
 A.deepEqual(Array.from(rows,r=>[r.tab,r.label,r.node.type]),[['Layout','Padding','range'],['Layout','Outer spacing','range'],['Layout','Column count','number'],['Reading','Padding','range']]);
});
test('NativeSettingsSearch uses the panel language for labels, queries and translated tabs',()=>{
 const desktop=require('node:module').createRequire(path.join(require('node:os').homedir(),'.hermes/hermes-agent/apps/desktop/package.json'));
 const {JSDOM}=desktop('jsdom');
 const {document}=new JSDOM(`<html lang="tr"><main data-rt-category="Layout"><div class="range"><label class="numeric"><input type="number" aria-label="İç boşluk değeri"></label><input type="range" aria-label="İç boşluk"></div><button>Isı</button></main><main data-rt-category="Accessibility"><button>Çizgi</button></main></html>`).window;
 let query='',rows=[];
 const env=fixture({document,root:document,navigator:{language:'en-US'},useState:initial=>Array.isArray(initial)?[rows,v=>{rows=v}]:initial===''?[query,v=>{query=v}]:[initial,()=>{}],useEffect:fn=>fn()});
 env.code=source('messages')+'\n'+env.code;
 const render=run(env,'() => NativeSettingsSearch({root})');
 function results(value){
   render().children[0].props.onChange({target:{value}});
   const list=render().children[1];
   return list.tag==='ul'?list.children.map(li=>li.children[0].children[0]):[];
 }
 for(const q of ['iç boşluk','İÇ BOŞLUK','I\u0307C\u0327 BOS\u0327LUK'])A.deepEqual(results(q),['İç boşluk'],q);
 A.deepEqual(results('ısı'),['Isı']);A.deepEqual(results('isi'),[]);
 A.deepEqual(results('ERİŞİLEBİLİRLİK'),['Çizgi']);
 document.documentElement.lang='en';document.querySelector('button').textContent='Inner spacing';
 A.deepEqual(results('INNER SPACING'),['Inner spacing']);A.deepEqual(results('ACCESSIBILITY'),['Çizgi']);
});
test('native category routes keep old settings and mount the feature views',()=>{
 // V8.2: Layout has one owner; the route hands the shared kit to layoutView and adds no sibling view.
 const part=()=>'', fn=n=>()=>n, kit={}, api={tab:'Themes',ui:kit,themes:files=>['legacy themes',files({})],typography:fn('font and scale'),colorsView:fn('picker roles'),layoutView:ui=>{A.equal(ui,kit);return 'unified layout'}};
 const env=fixture({api,unifiedTransferControls:part,unifiedContrastView:part,unifiedLayoutControls:part});run(env,'0');
 for(const [tab,label] of [['Themes','legacy themes'],['Typography','font and scale'],['Colors','picker roles'],['Layout','unified layout']]){env.tab=tab;const view=vm.runInContext('nativePane(api,tab)',env);A.ok([view].flat(Infinity).some(v=>v===label));if(tab==='Themes'||tab==='Colors')A.ok([view].flat(Infinity).some(v=>v?.tag===part));if(tab==='Layout')A.equal(view,label);}
 // A category that no longer exists (a stale route) draws nothing.
 for(const tab of ['Reading','Accessibility']){env.tab=tab;A.equal(vm.runInContext('nativePane(api,tab)',env),null);}
});
test('modal uses the native focus boundary, Escape dismisses and close restores the opener',()=>{
 const log=[],node={showModal:()=>log.push('modal'),close:()=>log.push('close')},trigger={isConnected:true,focus:()=>log.push('return')};let cleanup;
 const env=fixture({trigger,useState:()=>[node,()=>{}],useEffect:fn=>{cleanup=fn()},dismiss:()=>log.push('dismiss')});
 const dialog=run(env,'NativeDialog({title:"Search settings",trigger,onDismiss:dismiss})');A.equal(dialog.tag,'dialog');A.equal(dialog.props['aria-modal'],true);dialog.props.onCancel({preventDefault(){}});cleanup();A.deepEqual(log,['modal','dismiss','close','return']);
});
// Exercise the registered Page, not a copy of its inspector. Expand source fragments only in this VM.
test('registered Page opens actual TR controls, retains 175%, dispatches geometry edits, and keeps its signature',()=>{
 const read=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');let entry=read('entry.mjs');
 const helpers=['addons/unified-geometry.js','addons/unified-chat.js','panel/unified-geometry.js','panel/unified-transfer.js','panel/unified-compare.js','panel/native-shell.js'];
 const extra=helpers.filter(f=>!entry.includes('// @part '+f+'\n')).map(read).join('\n');
 entry=entry.replace(/^\/\/ @part (.+)$/gm,(_,f)=>read(f)+(f==='panel/controls.js'?'\n'+extra:'')).replace(/^import .*$/gm,'').replace('export default {','globalThis.plugin={');
 let cursor=0,page;const state=[],noop=()=>{},env={h,navigator:{language:'tr'},host:{settings:{get:()=>175,set:noop,subscribe:()=>noop}},THEMES_AREA:'themes',useTheme:()=>({themeName:'host',mode:'light',resolvedMode:'light',availableThemes:[]}),useState:init=>{const i=cursor++;if(!(i in state))state[i]=typeof init==='function'?init():init;return [state[i],v=>{state[i]=typeof v==='function'?v(state[i]):v}]},useEffect:noop};
 const hostTheme=env.useTheme();hostTheme.theme={colors:{background:'#fafafa',foreground:'#202020',card:'#eeeeee',primary:'#8833bb'}};env.useTheme=()=>hostTheme;
 vm.runInNewContext(entry,env);env.plugin.register({storage:{get:(k,f)=>f},register:()=>noop,registerSettingsPage:p=>page=p.render().tag});
 const walk=n=>n&&typeof n==='object'?[n,...n.children.flatMap(walk)]:[];
 const text=n=>typeof n==='string'?n:n?.children?.map(text).join('')||'';
 const render=()=>{cursor=0;return page()},tab=name=>{let r=render();walk(r).find(n=>n.props.role==='tab'&&n.props['aria-label']===name).props.onClick();return render()};
 let tree=render();A.equal(tree.props.dir,'ltr');A.ok(text(tree).includes('Özgün Hermes'));
 // Clean (before any edit): the signature is in the footer, not the header, and the empty status is announce-only.
 {const f0=walk(tree).find(n=>n.tag==='footer'),s0=walk(f0).find(n=>n.props.role==='status');A.ok(text(f0).includes('Designed by Kamikodo'));A.ok(!text(walk(tree).find(n=>n.tag==='header')).includes('Designed by Kamikodo'));A.match(s0.props.className,/\brt-visually-hidden\b/);}tree=tab('Tipografi');A.equal(walk(tree).find(n=>n.props['aria-label']==='Metin boyutu değeri').props.defaultValue,22.75);
 tree=tab('Renkler');A.equal(walk(tree).filter(n=>n.props['data-role']).length,15);
 tree=tab('Düzen');const geom=walk(tree).find(n=>n.tag?.name==='unifiedLayoutControls');let view=geom.tag(geom.props);walk(view).find(n=>n.props['aria-label']==='İç boşluk').props.onChange({target:{value:'21'}});
 tree=tab('Kenar çubuğu');A.equal(walk(tree).some(n=>n.props.role==='tab'&&['Okuma','Erişilebilirlik'].includes(n.props['aria-label'])),false);A.equal(walk(tree).filter(n=>n.props.role==='tab').length,5);
 const foot=walk(tree).find(n=>n.tag==='footer'),head=walk(tree).find(n=>n.tag==='header');A.ok(!text(head).includes('Designed by Kamikodo'));
 // V6.12: a dirty draft shows 'Kaydedilmemiş değişiklikler' visibly in the signature's place (no byline while a status is visible).
 {const status=walk(foot).find(n=>n.props.role==='status');A.equal(text(status),'Kaydedilmemiş değişiklikler');A.ok(!/\brt-visually-hidden\b/.test(status.props.className),status.props.className);A.ok(!text(foot).includes('Designed by Kamikodo'));}
 tree=tab('Temalar');walk(tree).find(n=>n.props['aria-label']==='Beacon').props.onClick();
 const launcher=()=>{const comp=walk(render()).find(n=>n.tag?.name==='unifiedCompareView');return comp.tag(comp.props)};
 // Compare only switches the one preview between Draft and Saved; it reads no chat text.
 A.equal(walk(render()).find(n=>n.tag?.name==='unifiedCompareView').props.unifiedChat,undefined);let launch=launcher();
 const named=(tree,name)=>walk(tree).filter(n=>n.tag?.name===name),paper=tree=>named(tree,'UnifiedPaper').map(n=>n.props.saved);
 A.equal(launch.props.className,'rt-preview-workspace');A.deepEqual(paper(launch),[false]);
 // V6.4: the bar also has the Full example view toggle (not a Saved / Draft switch); it is checked apart from Compare.
 const fullToggle=view=>walk(view).filter(n=>n.tag==='button'&&/\brt-full-toggle\b/.test(n.props.className||''));
 const toggles=view=>walk(view).filter(n=>n.tag==='button'&&!fullToggle(view).includes(n)).map(n=>[n.props.id,n.props['aria-pressed'],n.props.disabled]);
 A.equal(fullToggle(launch).length,0,'V6.11: the full example shows without a toggle');
 A.deepEqual(toggles(launch),[['compare',false,false]]);

 const compare=()=>walk(launch).find(n=>n.props.id==='compare').props;
 compare().onPointerDown({button:0,pointerId:1,timeStamp:100,currentTarget:{}});launch=launcher();
 A.deepEqual(toggles(launch),[['compare',true,false]]);A.deepEqual(paper(launch),[true]);A.equal(named(launch,'NativeDialog').length,0);
 const [one]=named(launch,'UnifiedPaper'),look=saved=>one.tag({...one.props,saved});A.equal(one.props.api.previewScale,175);
 A.ok([look(true),look(false)].every(n=>n.props.id==='rt-preview'));A.notEqual(look(true).props.style['--bg'],look(false).props.style['--bg']);
 compare().onPointerUp({button:0,pointerId:1,timeStamp:450,currentTarget:{}});compare().onClick({detail:1});launch=launcher();A.deepEqual(toggles(launch),[['compare',false,false]]);A.deepEqual(paper(launch),[false]);
});
test('saved and draft preview styles resolve independently including native colors and type scale',()=>{
 const model=(bg,bodyFont)=>({family:'Current',mode:'light',readingLayout:{bodyFont,codeFont:'system',codeSize:100,lineWidthCh:65,paragraphEm:1},light:{textRoles:{label:bg}}});
 const env=fixture({textBasePx:()=>13,a:model('#113355','arial'),b:model('#eeccaa','georgia'),options:{nativeMode:'light',resolvedMode:'light',tokensFor:()=>({background:'#123456',card:'#334455',foreground:'#efeefe'}),inheritedLine:1.5},hex:()=>false,okumaDuzeni:{customFontName:()=>null}});
 const [a,b]=run(env,'[nativePreviewModel(a,"light",100,options),nativePreviewModel(b,"light",175,options)]');A.notEqual(a.style['--bold'],b.style['--bold']);A.equal(a.chatStyle.fontFamily,'Arial');A.equal(b.chatStyle.fontFamily,'Georgia');A.match(b.chatStyle.fontSize,/1\.75/);A.equal(a.style['--bg'],'#123456');
});
