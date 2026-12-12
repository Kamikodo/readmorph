'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const src=name=>fs.readFileSync(path.join(__dirname,'../src/panel',name+'.js'),'utf8');
const prefix=fs.readFileSync(path.join(__dirname,'../src/entry.mjs'),'utf8').split('export default {')[0].replace(/^import .*$/gm,'').replace(/^\/\/ @part (.+)\.js$/gm,(_,f)=>src('../'+f));
const h=(type,props,...children)=>({type,props,children:children.flat(Infinity)});
const nodes=n=>n?.type?[n,...n.children.flatMap(nodes)]:[];
for(const lang of ['en','tr'])test(lang+': Themes keeps the saved name, selected state and native action',()=>{
  const Button=Symbol('Button'),name='Dark',draft={family:'Current'},row={id:'fixture-1',name,draft},calls=[];
  const colors=vm.runInNewContext(prefix+'\n({hex,contrast,legibleInk,mixHex,liveToken})');
  const originalTokens={background:'#FAFAFA',foreground:'#112233',primary:'#3366AA'};
  const tree=nodes(panel(lang,{...colors,nativeMode:'light',tokensFor:mode=>{assert.equal(mode,'light');return originalTokens;},appearance:{theme:{colors:originalTokens}},sdk:{Button},draft,look:row,store:{rows:[row],conflicts:[]},mode:'light',modePaths:{light:[]},icon:()=>null,themeTiles:[],seenRetired:[],cardColors:null,lookDrafts:new Map(),selected:'look:'+name,roleColor:()=>'#ffffff',side:'light',rememberLook(){},openLook:r=>calls.push(r.id),say(){}}).themes());
  const original=tree.find(n=>n.type===Button&&n.props.className==='native-theme');assert.ok(original,'native original-theme button');assert.equal(original.props['aria-label'],lang==='tr'?'Özgün Hermes':'Hermes original');
  const tile=tree.find(n=>n.props['aria-label']===name);assert.equal(tile.props['aria-pressed'],true);assert.ok(nodes(tile).some(n=>n.props.className==='rt-check'),'selected tile has the check');
  assert.ok(!nodes(original).some(n=>n.props.className==='rt-check'),'unselected original has no check');
  assert.equal(nodes(tile).find(n=>n.props.className==='swatch').props.style.background,originalTokens.background);
  tile.props.onClick();assert.deepEqual(calls,[row.id]);assert.ok(tree.some(n=>n.props.id==='saveLook'));assert.ok(tree.some(n=>n.props.id==='savedList'));
});
for(const lang of ['en','tr'])test(lang+': Colors names the role group and opens the unchanged role key',()=>{
  const opened=[];const tree=nodes(panel(lang,{side:'dark',roleGroups:[['Text',0,1]],allRoles:[['label','Bold']],hardToRead:[],roleColor:()=>'#0080ff',openColor:k=>opened.push(k)}).colorsView());
  // V6.12: the tab first says which palette the roles edit (render-scope `side`).
  const palette=tree.find(n=>n.props.className==='rt-palette-side');assert.equal(palette.props['data-side'],'dark');assert.deepEqual(palette.children,[lang==='tr'?'Koyu':'Dark']);
  const light=nodes(panel(lang,{side:'light',roleGroups:[],allRoles:[],hardToRead:[],roleColor:()=>'#000'}).colorsView()).find(n=>n.props.className==='rt-palette-side');assert.deepEqual(light.children,[lang==='tr'?'Açık':'Light']);
  const group=tree.find(n=>n.type==='section');assert.ok(group,'named color section');const heading=nodes(group).find(n=>n.props.id===group.props['aria-labelledby']);assert.deepEqual(heading.children,[lang==='tr'?'Metin':'Text']);
  const role=tree.find(n=>n.props['data-role']==='label');assert.ok(nodes(role).some(n=>n.children?.includes?.(lang==='tr'?'Kalın metin':'Bold')));role.props.onClick();assert.deepEqual(opened,['label']);
});
for(const lang of ['en','tr'])test(lang+': JSON preview keeps field differences folded without hiding confirmation',()=>{
  const pending={row:{name:'Dark'},diff:[{field:'draft.scale',before:100,after:105}],conflict:false};let i=0;
  const env={h,document:{documentElement:{lang}},useEffect(){},useState:()=>[[pending,'',false,{}][i++],()=>{}],iconButton:({label})=>h('button',{'aria-label':label}),sdkButton:({label,...p})=>h('button',{'aria-label':p['aria-label'],className:p.className},label),icon:()=>null,withTip:(tip,el)=>el,tipProps:()=>({})};
  const transfer=vm.runInNewContext(src('messages')+src('unified-transfer')+'\nunifiedTransferControls',env);
  const ui={group:({id,label,open,children})=>h('details',{id,open},h('summary',{},label),children),button:({label})=>h('button',{},label)};
  const tree=transfer({h,ui,store:{snapshot:{raw:[]}}}).filter(Boolean).flatMap(nodes),detail=tree.find(n=>n.type==='details'&&n.props.id!=='theme-files');assert.ok(detail,'difference disclosure');assert.ok(!detail.props.open);
  assert.ok(nodes(detail).some(n=>n.children.includes((lang==='tr'?'Fark: ':'Differences: ')+'1')));assert.ok(nodes(detail).some(n=>n.children.includes('draft.scale: 100 → 105')));
  // V6.4: the Import trigger is now a text button too (named 'Import look (JSON)'); the confirmation is the unnamed ui.button.
  const confirm=tree.find(n=>n.type==='button'&&!n.props['aria-label']&&n.children.includes(lang==='tr'?'İçe aktar':'Import'));
assert.ok(confirm&&!nodes(detail).includes(confirm));
});
for(const lang of ['en','tr'])test(lang+': Advanced picker retains alpha, keyboard editing and Escape on a named role',()=>{
  const changes=[],events=[];
  const setup=(draft='preset(family)')=>`const naming=null,armed=null,DAMAGED='bad',store={conflicts:[]},current=false,look=null,hermesBase=null,side='dark',family='Beacon',draft=${draft},colorKey='tableStripe',previousColor='#22446680',roleColor=()=>previousColor,hardToRead=[],pickState=null,hexDraft=null,opacityDraft=null,colorFormat='HEX',setHexDraft=()=>{},setOpacityDraft=()=>{},setPickState=()=>{},say=()=>{};`;
  const open=draft=>vm.runInNewContext([prefix,'{',setup(draft),src('views'),src('views-colors'),src('color-picker'),'pickerView();}'].join('\n'),{h,document:{documentElement:{lang}},setColor:(...a)=>changes.push(a),closeColor:()=>events.push('close')});
  const view=open();
  const tree=nodes(view),fields=tree.find(n=>n.props.className==='hexrow');assert.equal(fields.props['aria-labelledby'],'roleName');
  const wording=tree.flatMap(n=>n.children.filter(c=>typeof c==='string')).join(' ');
  assert.match(wording,lang==='tr'?/Gövde metni \/ Tablo satırları/:/Body text \/ Table rows/);
  // A passing ratio (15.73:1 here) shows alone; the 4.5:1 minimum appears only when the pair is hard to read.
  assert.equal(wording.match(/\d+[.,]\d+:1/g).length,1,'one measured ratio, no minimum while readable');
  const hard=nodes(open("(d=>(d.dark.tableStripe='#F0F0F0',d))(preset(family))")).flatMap(n=>n.children.filter(c=>typeof c==='string')).join(' ');
  assert.equal(hard.match(/\d+[.,]\d+:1/g).length,2,'measured ratio plus the minimum when hard to read');
  assert.ok(tree.find(n=>n.props.id==='closePicker').props.autoFocus);assert.ok(tree.find(n=>n.props.id==='roleName').children.includes(lang==='tr'?'Tablo satırları':'Table rows'));
  const alpha=tree.find(n=>n.props['aria-label']===(lang==='tr'?'Opaklık':'Opacity'));assert.equal(alpha.props.value,50);alpha.props.onChange({target:{value:'100'}});assert.deepEqual(changes.pop(),['tableStripe','#224466']);
  const plane=tree.find(n=>n.props.className==='spectrum');plane.props.onKeyDown({key:'ArrowUp',preventDefault(){}});assert.match(changes.pop()[1],/^#[0-9A-F]{6}80$/);
  assert.deepEqual(nodes(fields).filter(n=>n.type==='option').map(n=>n.children[0]),['HEX','RGB','HSL']);view.props.onKeyDown({key:'Escape',preventDefault:()=>events.push('prevent'),stopPropagation:()=>events.push('stop')});assert.deepEqual(events,['prevent','stop','close']);
});
function panel(lang,extra={}) {
  const env={h,document:{documentElement:{lang}},naming:null,armed:null,DAMAGED:'damaged',store:{rows:[],conflicts:[]},hermesBase:null,look:null,current:true,
    tab:'Typography',folds:{},layout:{bodyFont:'keep',codeFont:'keep',lineHeight:1.5,paragraphEm:.75,codeSize:100,lineWidthCh:65,ligatures:'off'},line:1.5,percent:100,textBasePx:()=>14,scaleFromPx:(v,b)=>v*100/b,bodyFonts:[['keep','Default']],codeFonts:[['keep','Default']],lineWidths:[[55,'55ch'],[65,'65ch'],[75,'75ch']],fontEdit:null,...extra};
  return vm.runInNewContext([src('messages'),src('native-controls'),src('icons'),src('views'),src('views-themes'),src('views-typography'),src('views-colors'),src('color-picker'),'const api={ui:nativeControls({h,range,setting,seg,group})};({themes,typography,colorsView,pickerView})'].join('\n'),env);
}
for(const lang of ['en','tr'])test(lang+': Typography uses the shared switch and preserves the numeric editor and reading widths',()=>{
  const changes=[],changeLayout=(...a)=>changes.push(a),sdk={Switch:Symbol('Switch')};
  const tree=nodes(panel(lang,{sdk,changeLayout}).typography());
  const sw=tree.find(n=>n.type===sdk.Switch);assert.ok(sw,'SDK Switch');assert.equal(sw.props['aria-label'],lang==='tr'?'Bitişik harfler':'Ligatures');
  sw.props.onCheckedChange(true);assert.deepEqual(changes.pop(),['ligatures','on']);
  const fallback=nodes(panel(lang,{changeLayout}).typography()).find(n=>n.props.role==='switch');fallback.props.onChange({target:{checked:true}});assert.deepEqual(changes.pop(),['ligatures','on']);
  const gap=tree.find(n=>n.props.type==='range'&&n.props['aria-label']===(lang==='tr'?'Paragraf aralığı':'Paragraph gap'));
  assert.equal(gap.props['aria-valuetext'],(lang==='tr'?'0,75':'0.75')+'em');gap.props.onChange({target:{value:'0.8'}});assert.deepEqual(changes.pop(),['paragraphEm',.8]);
  const num=tree.find(n=>n.props.type==='number'&&n.props.defaultValue===.75);num.props.onBlur({target:{valueAsNumber:9}});assert.deepEqual(changes.pop(),['paragraphEm',1.5]);
  const empty={valueAsNumber:NaN,value:''};num.props.onBlur({target:empty});assert.equal(empty.value,.75);
  for(const width of [55,65,75]){const b=tree.find(n=>n.children.includes(width+'ch'));b.props.onClick();assert.deepEqual(changes.pop(),['lineWidthCh',width]);}
});
