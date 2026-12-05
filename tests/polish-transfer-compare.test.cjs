const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const src = name => readFileSync(join(__dirname,'../src/panel',name+'.js'),'utf8');
const h = (type,props,...children) => ({type,props,children:children.flat(Infinity)});
const nodes = n => n?.type ? [n,...n.children.flatMap(nodes)] : [];
const state = initial => [typeof initial==='function'?initial():initial,()=>{}];

for(const tr of [false,true])test(`Theme files is one heading row; only the labelled import icon activates the hidden input (${tr?'TR':'EN'})`,()=>{
  const ui={group:({label,open,children})=>h('details',{open},h('summary',{},label),children),button:({label,onClick,disabled})=>h('button',{type:'button',onClick,disabled},label)};
  const iconButton=({icon,label,onClick,disabled})=>h('button',{type:'button','data-icon':icon,'aria-label':tr?{'Import look (JSON)':'Görünümü içe aktar (JSON)','Export selected look':'Seçili görünümü dışa aktar'}[label]:label,onClick,disabled});
  const transfer=Function('useState','useEffect','uiText','iconButton','icon','withTip','tipProps',src('unified-transfer')+'\nreturn unifiedTransferControls')(state,()=>{},s=>tr&&s==='Themes'?'Temalar':s,iconButton,()=>null,(tip,el)=>el,()=>({}));
  const render=snapshot=>transfer({h,ui,store:{snapshot}});
  const view=render({raw:[]});assert.equal(view.props.id,'theme-files');assert.ok(!nodes(view).some(n=>n.type==='details'),'no disclosure to open first');
  // V3: the title is a heading, and the section keeps the name for Search.
  assert.ok(nodes(view).find(n=>n.type==='h3').children.includes(tr?'Tema dosyaları':'Theme files'));assert.equal(view.props['aria-label'],tr?'Tema dosyaları':'Theme files');
  const file=nodes(view).find(n=>n.props?.type==='file');assert.equal(file.props.hidden,true);
  const buttons=nodes(view).filter(n=>n.type==='button'),button=buttons.find(n=>n.props['data-icon']==='upload');
  assert.equal(button.props.disabled,false);assert.equal(button.props['aria-label'],tr?'Görünümü içe aktar (JSON)':'Import look (JSON)');
  let clicked=0;file.props.ref({click(){clicked++;}});button.props.onClick();assert.equal(clicked,1);
  // Without an open personal look Export is laid out but disabled, and there is no download link.
  const exp=buttons.find(n=>n.props['data-icon']==='download');assert.equal(exp.props.disabled,true);assert.equal(exp.props['aria-label'],tr?'Seçili görünümü dışa aktar':'Export selected look');
  assert.ok(!nodes(view).some(n=>n.type==='a'));assert.equal(nodes(render(null)).find(n=>n.props?.['data-icon']==='upload').props.disabled,true);
});
