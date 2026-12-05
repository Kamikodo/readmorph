'use strict';
// V3 shared icons: every name the areas need draws from Hermes' set when present and from the same-grid fallback otherwise.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=f=>fs.readFileSync(path.join(__dirname,'../src/panel',f+'.js'),'utf8');
const h=(type,props,...children)=>({type,props:props??{},children:children.flat(Infinity)});
const load=sdk=>vm.runInNewContext(src('messages')+src('native-controls')+src('icons')+'\n({icon,iconButton})',{h,document:{documentElement:{lang:'en'}},...(sdk?{sdk}:{})});
const names=['palette','type','pipette','layout','bookOpen','accessibility','monitor','sun','moon','search','reset','restore','copy','check','plus','trash','upload','import','download','export','chevron','chevronRight','compare','eye','eyeOff','hide','show','close'];
test('every icon name draws a 24-grid outline without the SDK set',()=>{
  const {icon}=load();
  for(const n of names){const el=icon(n,{size:14});A.equal(el.type,'svg',n);A.equal(el.props.viewBox,'0 0 24 24');A.equal(el.props.width,14);A.ok(el.children.length>0&&el.children.every(p=>p.type==='path'&&p.props.d),n);A.equal(el.props['aria-hidden'],'true');}
  A.throws(()=>icon('nope'),/Unknown icon/);
  A.equal(icon(18,'m15 6-6 6 6 6').children[0].props.d,'m15 6-6 6 6 6','raw paths still work');
});
test('Hermes icons win when the SDK has them; icon buttons are named, pressed and sized',()=>{
  const Palette=()=>null,{icon,iconButton}=load({icons:{Palette}});
  const el=icon('palette',{size:20});A.equal(el.type,Palette);A.equal(el.props.size,20);A.equal(el.props.className,'rt-ic');
  A.equal(icon('type').type,'svg');
  const b=iconButton({icon:'trash',label:'Delete',pressed:true,onClick(){}});
  A.equal(b.props['aria-label'],'Delete');A.equal(b.props['aria-pressed'],true);A.match(b.props.className,/rt-icon-button/);A.equal(b.props.title,'Delete');A.equal(b.children[0].props.width,16);
});
