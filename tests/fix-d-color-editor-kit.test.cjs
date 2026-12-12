'use strict';
// Color editor controls: Hermes kit when present, plain elements otherwise; an Escape already handled by an open list does not close the editor.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=name=>fs.readFileSync(path.join(__dirname,'../src/panel',name+'.js'),'utf8');
const h=(type,props,...children)=>({type,props:props||{},children:children.flat(Infinity)});
const nodes=n=>n?.type?[n,...n.children.flatMap(nodes)]:[];
const load=sdk=>vm.runInNewContext(src('messages')+src('native-controls')+src('icons')+'\n({iconButton,colorField,colorFormatList,nativeControls})',{h,document:{documentElement:{lang:'en'}},...(sdk?{sdk}:{})});

test('kit present: ghost icon button, small field and Select with the three formats',()=>{
  const sdk=Object.fromEntries(['Button','Input','Select','SelectValue','SelectItem','SelectContent','SelectTrigger'].map(k=>[k,Symbol(k)]));
  const {iconButton,colorField,colorFormatList}=load(sdk),picked=[];
  const b=iconButton({icon:'copy',label:'Copy color',size:'xs'});assert.equal(b.type,sdk.Button);assert.deepEqual([b.props.size,b.props.variant,b.props['aria-label']],['icon-xs','ghost','Copy color']);
  assert.equal(colorField({'aria-label':'HEX color'}).props.size,'xs');
  const list=colorFormatList('HEX',f=>picked.push(f),false);assert.equal(list.type,sdk.Select);list.props.onValueChange('RGB');assert.deepEqual(picked,['RGB']);
  assert.equal(nodes(list).find(n=>n.type===sdk.SelectTrigger).props['aria-label'],'Color format');
  assert.deepEqual(nodes(list).filter(n=>n.type===sdk.SelectItem).map(n=>n.props.value),['HEX','RGB','HSL']);
  assert.equal(colorFormatList('HEX',()=>{},false,false).type,'select','no portal out of a native dialog');
});

test('partial Hermes Select kit falls back in both controls',()=>{
  const names=['Select','SelectValue','SelectItem','SelectContent','SelectTrigger'];
  for(const missing of names){
    const sdk=Object.fromEntries(names.filter(k=>k!==missing).map(k=>[k,Symbol(k)]));
    const {colorFormatList,nativeControls}=load(sdk);
    const controls=nativeControls({h,setting:(_,control)=>control});
    assert.equal(colorFormatList('RGB',()=>{},false).type,'select',missing);
    assert.equal(controls.select({label:'Size',options:[{label:'Small',value:1}],value:1}).type,'select',missing);
  }
});

test('kit absent: plain button, input and select keep their names',()=>{
  const {iconButton,colorField,colorFormatList}=load(),picked=[];
  const b=iconButton({icon:'copy',label:'Copy color',size:'xs'});assert.equal(b.type,'button');assert.equal(b.props.size,undefined);assert.equal(b.props['aria-label'],'Copy color');
  assert.equal(colorField({type:'number'}).type,'input');
  const list=colorFormatList('HSL',f=>picked.push(f),true);assert.equal(list.props.disabled,true);list.props.onChange({target:{value:'HEX'}});assert.deepEqual(picked,['HEX']);
});

test('Escape handled by an open format list stays in the editor; a plain Escape still goes back',()=>{
  const prefix=fs.readFileSync(path.join(__dirname,'../src/entry.mjs'),'utf8').split('export default {')[0].replace(/^import .*$/gm,'').replace(/^\/\/ @part (.+)\.js$/gm,(_,f)=>src('../'+f));
  const setup=`const naming=null,armed=null,DAMAGED='bad',store={conflicts:[]},current=false,look=null,hermesBase=null,side='dark',family='Beacon',draft=preset(family),colorKey='tableStripe',previousColor='#22446680',roleColor=()=>previousColor,hardToRead=[],pickState=null,hexDraft=null,opacityDraft=null,colorFormat='HEX',setHexDraft=()=>{},setOpacityDraft=()=>{},setPickState=()=>{},say=()=>{};`;
  const closed=[],view=vm.runInNewContext([prefix,'{',setup,src('views'),src('views-colors'),src('color-picker'),'pickerView();}'].join('\n'),{h,document:{documentElement:{lang:'en'}},setColor(){},closeColor:()=>closed.push(1)});
  view.props.onKeyDown({key:'Escape',defaultPrevented:true,preventDefault(){},stopPropagation(){}});assert.equal(closed.length,0);
  view.props.onKeyDown({key:'Escape',defaultPrevented:false,preventDefault(){},stopPropagation(){}});assert.equal(closed.length,1);
});
