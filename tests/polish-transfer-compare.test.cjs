const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const src = name => readFileSync(join(__dirname,'../src/panel',name+'.js'),'utf8');
const h = (type,props,...children) => ({type,props,children:children.flat(Infinity)});
const nodes = n => n?.type ? [n,...n.children.flatMap(nodes)] : [];
const state = initial => [typeof initial==='function'?initial():initial,()=>{}];

for(const tr of [false,true])test(`Theme files are a named group in the My themes row; only the labelled Import button activates the hidden input (${tr?'TR':'EN'})`,()=>{
  const ui={group:({label,open,children})=>h('details',{open},h('summary',{},label),children),button:({label,onClick,disabled})=>h('button',{type:'button',onClick,disabled},label)};
  const iconButton=({icon,label,onClick,disabled})=>h('button',{type:'button','data-icon':icon,'aria-label':tr?{'Import look (JSON)':'Görünümü içe aktar (JSON)','Export selected look':'Seçili görünümü dışa aktar'}[label]:label,onClick,disabled});
  // V6.4: Import and Export are text buttons (sdkButton) that keep their full accessible names.
  const sdkButton=({label,onClick,disabled,className,...p})=>h('button',{type:'button',className,'data-text':label,'aria-label':p['aria-label'],onClick,disabled},label);
  const transfer=Function('useState','useEffect','uiText','iconButton','sdkButton','icon','withTip','tipProps',src('unified-transfer')+'\nreturn unifiedTransferControls')(state,()=>{},s=>tr&&s==='Themes'?'Temalar':s,iconButton,sdkButton,()=>null,(tip,el)=>el,()=>({}));
  // The component returns the pieces of the My themes heading row: the actions group, then (only when present) the import review and a status line.
  const render=snapshot=>{const [group,...rest]=transfer({h,ui,store:{snapshot}});assert.deepEqual(rest.filter(Boolean),[],'nothing under the heading while no file is pending');return group;};
  const view=render({raw:[]});assert.equal(view.props.id,'theme-files');assert.ok(!nodes(view).some(n=>n.type==='details'),'no disclosure to open first');
  // V6: no heading of its own (it sits in the My themes row); the group keeps the name for Search and assistive technology.
  assert.ok(!nodes(view).some(n=>n.type==='h3'));assert.equal(view.props.role,'group');assert.equal(view.props['aria-label'],tr?'Tema dosyaları':'Theme files');
  const file=nodes(view).find(n=>n.props?.type==='file');assert.equal(file.props.hidden,true);
  const buttons=nodes(view).filter(n=>n.type==='button'),button=buttons.find(n=>n.props['data-text']===(tr?'İçe aktar':'Import'));assert.match(button.props.className,/\brt-text-action\b/);
  assert.equal(button.props.disabled,false);assert.equal(button.props['aria-label'],tr?'Görünümü içe aktar (JSON)':'Import look (JSON)');
  let clicked=0;file.props.ref({click(){clicked++;}});button.props.onClick();assert.equal(clicked,1);
  // Without an open personal look Export is laid out but disabled, and there is no download link.
  const exp=buttons.find(n=>n.props['data-text']===(tr?'Dışa aktar':'Export'));assert.equal(exp.props.disabled,true);assert.equal(exp.props['aria-label'],tr?'Seçili görünümü dışa aktar':'Export selected look');
  assert.ok(!nodes(view).some(n=>n.type==='a'));assert.equal(nodes(render(null)).find(n=>n.props?.['data-text']===(tr?'İçe aktar':'Import')).props.disabled,true);

});
