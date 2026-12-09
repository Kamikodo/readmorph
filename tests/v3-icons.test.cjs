'use strict';
// V3 shared icons: every name the areas need draws one 24-grid outline family.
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
// Hermes 1.0.0's sdk.icons is its filled pixel set; the panel keeps one outline family even when the SDK offers the same name.
test('the outline family is used even when the SDK has the icon; icon buttons are named, pressed and sized',()=>{
  const Palette=()=>null,{icon,iconButton}=load({icons:{Palette}});
  const el=icon('palette',{size:20});A.equal(el.type,'svg');A.equal(el.props.width,20);A.equal(el.props.className,'rt-ic rt-size-20');A.equal(el.props.fill,'none');A.equal(el.props.strokeWidth,1.6);
  A.equal(icon('type').type,'svg');
  const b=iconButton({icon:'trash',label:'Delete',pressed:true,onClick(){}});
  A.equal(b.props['aria-label'],'Delete');A.equal(b.props['aria-pressed'],true);A.match(b.props.className,/rt-icon-button/);A.equal(b.props.title,'Delete');A.equal(b.children[0].props.width,16);
});
// Hermes' Button (apps/desktop/src/components/ui/button.tsx) shrinks inner SVGs via [&_svg:not([class*='size-'])]:size-3.5, icon-xs to size-3.
// Every panel glyph must carry 'size-' in its class so that rule skips it and the requested size stands.
test("icon button glyphs escape Hermes' Button svg shrink rule and keep the size family",()=>{
  const shrunk=svg=>!String(svg.props.className??'').includes('size-');
  for(const sdk of [undefined,{icons:{Trash2:()=>null,Search:()=>null}}]){
    const {icon,iconButton}=load(sdk);
    for(const [b,px] of [[iconButton({icon:'trash',label:'Delete',size:'xs'}),16],[iconButton({icon:'reset',label:'Reset'}),16],[iconButton({icon:'search',label:'Search',iconSize:18}),18]]){
      const svg=b.children[0];A.equal(shrunk(svg),false);A.equal(svg.props.width??svg.props.size,px);
    }
    A.equal(shrunk(icon(14,'M6 9l6 6l6-6')),false,'raw-path icons too');
  }
});
