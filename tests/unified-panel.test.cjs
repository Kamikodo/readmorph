'use strict';
const test=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=f=>fs.readFileSync(path.join(__dirname,'../src/panel',f+'.js'),'utf8');
const h=(tag,props,...children)=>({tag,props:props||{},children:children.flat(Infinity).filter(x=>x!=null&&x!==false)});
function fixture(extra={}){
  const env={h,themeNames:[],layoutGroups:[],uiText:x=>x,stableJSON:JSON.stringify,...extra};
  const shell=path.join(__dirname,'../src/panel/native-shell.js');
  return vm.createContext(Object.assign(env,{code:source('native-controls')+'\n'+source('controls')+(fs.existsSync(shell)?'\n'+source('native-shell'):'')}));
}
const run=(env,expr)=>vm.runInContext(env.code+'\n'+expr,env);
test('six direct categories use roving focus including the last tab',()=>{
 const env=fixture(),names=run(env,'tabNames');A.deepEqual(Array.from(names),['Themes','Typography','Colors','Layout','Reading','Accessibility']);
 const selected=[],focused=[],tabs=vm.runInContext('nativeTabs("Themes",pick)',Object.assign(env,{pick:t=>selected.push(t)}));
 for(const key of ['ArrowLeft','End','Home','ArrowRight'])tabs.props.onKeyDown({key,preventDefault(){},currentTarget:{dataset:{},children:names.map(n=>({focus:()=>focused.push(n)}))}});
 A.deepEqual(selected,['Accessibility','Accessibility','Themes','Typography']);A.deepEqual(focused,selected);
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
 const env=fixture({document,root:document,navigator:{language:'en-US'},useState:initial=>Array.isArray(initial)?[rows,v=>{rows=v}]:[query,v=>{query=v}],useEffect:fn=>fn()});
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
 const part=()=>'', fn=n=>()=>n, kit={}, api={tab:'Themes',ui:kit,themes:fn('legacy themes'),typography:fn('font and scale'),colorsView:fn('picker roles'),layoutView:ui=>{A.equal(ui,kit);return 'unified layout'}};
 const env=fixture({api,unifiedTransferControls:part,unifiedContrastView:part,unifiedLayoutControls:part,unifiedReadingControls:part});run(env,'0');
 for(const [tab,label] of [['Themes','legacy themes'],['Typography','font and scale'],['Colors','picker roles'],['Layout','unified layout']]){env.tab=tab;const view=vm.runInContext('nativePane(api,tab)',env);A.ok([view].flat(Infinity).some(v=>v===label));if(tab==='Themes'||tab==='Colors')A.ok(view.some(v=>v?.tag===part));if(tab==='Layout')A.equal(view,label);}
 for(const tab of ['Reading','Accessibility']){env.tab=tab;const v=vm.runInContext('nativePane(api,tab)',env);A.equal(v.props.tab,tab);}
});
test('modal uses the native focus boundary, Escape dismisses and close restores the opener',()=>{
 const log=[],node={showModal:()=>log.push('modal'),close:()=>log.push('close')},trigger={isConnected:true,focus:()=>log.push('return')};let cleanup;
 const env=fixture({trigger,useState:()=>[node,()=>{}],useEffect:fn=>{cleanup=fn()},dismiss:()=>log.push('dismiss')});
 const dialog=run(env,'NativeDialog({title:"Search settings",trigger,onDismiss:dismiss})');A.equal(dialog.tag,'dialog');A.equal(dialog.props['aria-modal'],true);dialog.props.onCancel({preventDefault(){}});cleanup();A.deepEqual(log,['modal','dismiss','close','return']);
});
test('preview reading adapter never reads the host and disposes its one sample binding',()=>{
 const chat={isConnected:true},root={isConnected:true,querySelector:s=>s===':scope > .rt-chat'?chat:null},calls=[];
 const env=fixture({root,createUnifiedReading:(r,p,o)=>{A.equal(r,root);A.equal(o.rows()[0].el,chat);A.equal(o.busy(),false);calls.push(p);return {dispose:()=>calls.push('disposed')}}});
 run(env,'bindSampleReading(root,{}); bindSampleReading(root,{radius:12}); bindSampleReading(root,{focus:true})()');A.equal(calls.length,2);A.equal(calls[0].focus,true);A.equal(calls[1],'disposed');
});
// Exercise the registered Page, not a copy of its inspector. Expand source fragments only in this VM.
test('registered Page opens actual TR controls, retains 175%, dispatches geometry/reading edits, and keeps its signature',()=>{
 const read=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');let entry=read('entry.mjs');
 const helpers=['addons/unified-geometry.js','addons/unified-chat-reading.js','addons/unified-chat.js','panel/unified-reading.js','panel/unified-geometry.js','panel/unified-transfer.js','panel/unified-compare.js','panel/native-shell.js'];
 const extra=helpers.filter(f=>!entry.includes('// @part '+f+'\n')).map(read).join('\n');
 entry=entry.replace(/^\/\/ @part (.+)$/gm,(_,f)=>read(f)+(f==='panel/controls.js'?'\n'+extra:'')).replace(/^import .*$/gm,'').replace('export default {','globalThis.plugin={');
 let cursor=0,page;const state=[],noop=()=>{},env={h,navigator:{language:'tr'},host:{settings:{get:()=>175,set:noop,subscribe:()=>noop}},THEMES_AREA:'themes',useTheme:()=>({themeName:'host',mode:'light',resolvedMode:'light',availableThemes:[]}),useState:init=>{const i=cursor++;if(!(i in state))state[i]=typeof init==='function'?init():init;return [state[i],v=>{state[i]=typeof v==='function'?v(state[i]):v}]},useEffect:noop};
 const hostTheme=env.useTheme();hostTheme.theme={colors:{background:'#fafafa',foreground:'#202020',card:'#eeeeee',primary:'#8833bb'}};env.useTheme=()=>hostTheme;
 vm.runInNewContext(entry,env);env.plugin.register({storage:{get:(k,f)=>f},register:()=>noop,registerSettingsPage:p=>page=p.render().tag});
 const walk=n=>n&&typeof n==='object'?[n,...n.children.flatMap(walk)]:[];
 const text=n=>typeof n==='string'?n:n?.children?.map(text).join('')||'';
 const render=()=>{cursor=0;return page()},tab=name=>{let r=render();walk(r).find(n=>n.props.role==='tab'&&text(n)===name).props.onClick();return render()};
 let tree=render();A.equal(tree.props.dir,'ltr');A.ok(text(tree).includes('Özgün Hermes'));tree=tab('Tipografi');A.equal(walk(tree).find(n=>n.props['aria-label']==='Metin boyutu değeri').props.defaultValue,175);
 tree=tab('Renkler');A.equal(walk(tree).filter(n=>n.props['data-role']).length,15);
 tree=tab('Düzen');const geom=walk(tree).find(n=>n.tag?.name==='unifiedLayoutControls');let view=geom.tag(geom.props);walk(view).find(n=>n.props['aria-label']==='İç boşluk').props.onChange({target:{value:'21'}});
 tree=tab('Okuma');let part=walk(tree).find(n=>n.tag?.name==='NativeReadingPane');view=part.tag(part.props);
 const focus=walk(view).find(n=>n.props['aria-label']==='Paragraf odağı');A.equal(focus.props.type,'checkbox');A.equal(focus.props.checked,false);focus.props.onChange({target:{checked:true}});
 tree=tab('Erişilebilirlik');part=walk(tree).find(n=>n.tag?.name==='NativeReadingPane');A.equal(part.props.draft.unified.inner,21);A.equal(part.props.draft.unified.focus,true);A.ok(text(part.tag(part.props)).includes('Sistem renkleri'));
 const foot=walk(tree).find(n=>n.tag==='footer');A.ok(text(foot).includes('Designed by Kamikodo'));A.ok(text(foot).includes('Kaydedilmemiş değişiklikler'));
 tree=tab('Temalar');walk(tree).find(n=>n.props['aria-label']==='Beacon').props.onClick();
 const launcher=()=>{const comp=walk(render()).find(n=>n.tag?.name==='unifiedCompareView');return comp.tag(comp.props)};
 // The Page closes over its own unifiedChat (entry.mjs); count on the object the mounted Compare view receives, not on a VM global it never reads.
 let reads=0;walk(render()).find(n=>n.tag?.name==='unifiedCompareView').props.unifiedChat.snapshot=()=>{reads++;return null};let launch=launcher();A.equal(reads,0,'do not capture session text while Compare is closed');
 const named=(tree,name)=>walk(tree).filter(n=>n.tag?.name===name),paper=tree=>named(tree,'UnifiedPaper').map(n=>n.props.kind);
 A.equal(launch.props.className,'rt-preview-workspace');A.deepEqual(paper(launch),['preview']);
 const toggles=view=>walk(view).filter(n=>n.tag==='button').map(n=>[n.props.id,n.props['aria-pressed']]);
 A.deepEqual(toggles(launch),[['compare',false]]);
 const focused=[],trigger={isConnected:true,focus:()=>focused.push('compare')};
 walk(launch).find(n=>n.props.id==='compare').props.onClick({currentTarget:trigger});launch=launcher();A.deepEqual(focused,['compare']);
 // Inline Compare replaces the single preview inside the workspace; it is never a modal.
 const [content]=named(launch,'UnifiedCompareContent');A.equal(named(launch,'NativeDialog').length,0);A.deepEqual(paper(launch),[]);A.equal(content.props.initial.trigger,trigger);A.equal(content.props.percent,175);
 const grid=content.tag(content.props),sides=walk(grid).filter(n=>n.props['data-rt-side']);A.deepEqual(sides.map(n=>[n.props['data-rt-side'],n.props['data-rt-active']]),[['saved',false],['draft',true]]);
 const columns=named(grid,'UnifiedPaper').map(n=>n.tag(n.props));A.equal(columns.length,2);A.ok(columns.every(n=>n.props.className.includes('rt-compare-paper')&&n.props.id===undefined));A.notEqual(columns[0].props.style['--bg'],columns[1].props.style['--bg']);
 A.deepEqual(toggles(launch),[['compare',true]]);const beforeClose=reads;
 walk(launch).find(n=>n.props.id==='compare').props.onClick({currentTarget:trigger});launch=launcher();A.deepEqual(toggles(launch),[['compare',false]]);A.equal(reads,beforeClose);
 A.equal(named(launch,'UnifiedCompareContent').length,0);A.deepEqual(paper(launch),['preview']);A.ok(reads>0);const closed=reads;launcher();A.equal(reads,closed,'no capture after Compare closes');
});
test('saved and draft preview styles resolve independently including native colors and type scale',()=>{
 const model=(bg,bodyFont)=>({family:'Current',mode:'light',readingLayout:{bodyFont,codeFont:'system',codeSize:100,lineWidthCh:65,paragraphEm:1},light:{textRoles:{label:bg}}});
 const env=fixture({a:model('#113355','arial'),b:model('#eeccaa','georgia'),options:{nativeMode:'light',resolvedMode:'light',tokensFor:()=>({background:'#123456',card:'#334455',foreground:'#efeefe'}),inheritedLine:1.5},hex:()=>false,okumaDuzeni:{customFontName:()=>null}});
 const [a,b]=run(env,'[nativePreviewModel(a,"light",100,options),nativePreviewModel(b,"light",175,options)]');A.notEqual(a.style['--bold'],b.style['--bold']);A.equal(a.chatStyle.fontFamily,'Arial');A.equal(b.chatStyle.fontFamily,'Georgia');A.match(b.chatStyle.fontSize,/1\.75/);A.equal(a.style['--bg'],'#123456');
});
