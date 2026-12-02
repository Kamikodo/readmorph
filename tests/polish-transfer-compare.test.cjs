const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const src = name => readFileSync(join(__dirname,'../src/panel',name+'.js'),'utf8');
const h = (type,props,...children) => ({type,props,children:children.flat(Infinity)});
const nodes = n => n?.type ? [n,...n.children.flatMap(nodes)] : [];
const state = initial => [typeof initial==='function'?initial():initial,()=>{}];

for(const tr of [false,true])test(`Theme files start closed; only the labelled import button activates the hidden input (${tr?'TR':'EN'})`,()=>{
  const ui={group:({label,open,children})=>h('details',{open},h('summary',{},label),children),button:({label,onClick,disabled})=>h('button',{type:'button',onClick,disabled},label)};
  const transfer=Function('useState','useEffect','uiText',src('unified-transfer')+'\nreturn unifiedTransferControls')(state,()=>{},s=>tr&&s==='Themes'?'Temalar':s);
  const render=snapshot=>transfer({h,ui,store:{snapshot}});
  const view=render({raw:[]});assert.equal(view.type,'details');assert.ok(!view.props.open);
  assert.deepEqual(nodes(view).find(n=>n.type==='summary').children,[tr?'Tema dosyaları':'Theme files']);
  const file=nodes(view).find(n=>n.props?.type==='file');assert.equal(file.props.hidden,true);
  const button=nodes(view).find(n=>n.type==='button');assert.equal(button.props.disabled,false);
  assert.deepEqual(button.children,[tr?'Görünümü içe aktar (JSON)':'Import look (JSON)']);
  let clicked=0;file.props.ref({click(){clicked++;}});button.props.onClick();assert.equal(clicked,1);
  assert.ok(!nodes(view).some(n=>n.type==='a'));assert.equal(nodes(render(null)).find(n=>n.type==='button').props.disabled,true);
});
