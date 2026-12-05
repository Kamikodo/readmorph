const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = file => fs.readFileSync(path.join(__dirname, '../src', file), 'utf8');
const parts = ['addons/text-colors.js','addons/reading-layout.js','addons/codex-style.js','addons/layout.js','addons/table-code.js','addons/graphite-colors.js','addons/unified-geometry.js','model.js','theme-css.js','sample.js','panel/messages.js','panel/native-controls.js','panel/controls.js'];
const h = (type, props, ...children) => ({type, props:props || {}, children:children.flat(Infinity)});
const nodes = n => n && typeof n === 'object' ? [n,...n.children.flatMap(nodes)] : [];
const text = n => typeof n === 'string' ? n : n?.children?.map(text).join('') || '';
function subject(hooks={}) {
  const module = 'panel/unified-compare.js';
  assert.ok(fs.existsSync(path.join(__dirname,'../src',module)), 'compare and contrast module exists');
  return Function('h','useState','useEffect', [...parts,'panel/native-shell.js',module].map(src).join('\n') + '\nreturn {preset, compare:unifiedCompareView, nativePane, NativeDialog, UnifiedPaper, unifiedGeometry, unifiedContrastView};')(h,hooks.state,hooks.effect);
}
test('minimum measured text pair opens its own editor; invalid and system colors report no ratio', () => {
  const {preset, unifiedContrastView} = subject(); const draft = preset('Beacon',100,'light');
  // Actual mixed background is not the white seed.
  draft.light.textRoles.link='#FEFEFE'; let edited, focused;
  const view = () => unifiedContrastView({h,draft,side:'light',openColor:k=>edited=k,refocus:s=>focused=s});
  const tree=view(); assert.match(text(tree),/1\.00:1/); assert.match(text(tree),/Links.*Background/);
  nodes(tree).find(n=>n.type==='button').props.onClick(); assert.equal(edited,'link'); assert.ok(focused);
  draft.unified={systemColors:true}; assert.doesNotMatch(text(view()),/\d:\d/);
  draft.unified={}; draft.light.text='invalid'; assert.doesNotMatch(text(view()),/\d:\d/);
});

test('stripe alpha composites onto Calm paper beneath the table, not the seed or card', () => {
  const {preset,unifiedContrastView}=subject(), draft=preset('Calm',100,'light');
  draft.light.bg='#B4DF98'; draft.light.surface='#EDEEF0'; draft.light.tableStripe='#000000D0';
  const view=()=>unifiedContrastView({h,draft,side:'light'});
  // #000000D0 over #F8F8F8 → RGB(46,46,46); Calm cell ink is RGB(45,48,50).
  const lin=x=>((x/255+.055)/1.055)**2.4;
  const expected=(.2126*lin(45)+.7152*lin(48)+.0722*lin(50)+.05)/(lin(46)+.05);
  assert.ok(text(view()).includes(expected.toFixed(2)+':1 · Body text / Table rows'));
  draft.light.tableStripe='#00000000'; assert.doesNotMatch(text(view()),/Body text \/ Table rows/);
});

test('94% body ink is judged on the mixed chat ground, not a raw seed',()=>{
  const {preset,unifiedContrastView}=subject(),d=preset('Beacon',100,'light');
  // Light chrome is 92% #FFFFFF over #F3F3F3 = #FEFEFE.
  d.light.sidebar='#FFFFFF';d.light.highlight='#FFFFFF';d.light.text='#F0F0F0';
  const lin=x=>((x/255+.055)/1.055)**2.4,expected=(lin(254)+.05)/(lin(.94*240+.06*254)+.05);
  // Isolate body on chat from the independently painted editor card.
  d.light.surface='#101010'; d.light.tableStripe='#000000';
  assert.ok(text(unifiedContrastView({h,draft:d,side:'light'})).includes(expected.toFixed(2)+':1 · Body text / Background'));
});

function mount() {
  let index=0; const slots=[];
  const hooks={state(initial){const i=index++; if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial; return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},effect(){}};
  const {compare,preset}=subject(hooks);
  const first='first\n\n<img src=x onerror=bad()>', second='different response';
  let snap={sessionKey:'A',responses:[{id:'1',text:first},{id:'2',text:second}],selection:'<img src=x onerror=bad()>'};
  const api={h,ui:{select:props=>h('native-select',props,props.options.map(o=>o.label))}, saved:preset('Beacon',100,'dark'),draft:preset('Calm',125,'light'),unifiedChat:{snapshot:()=>snap},appearance:{resolvedMode:'light'},appliedLayout:{wrapCode:false},layoutDraft:{wrapCode:true}};
  api.saved.unified={radius:2};api.draft.unified={radius:16}; api.draft.readingLayout.bodyFont='georgia';
  Object.assign(api,{mode:'light',percent:125,scale:100,t:()=> 'en',setComparing:c=>api.comparing=c,tokensFor:()=>null,inheritedLine:1.5});
  const trigger={focus(){}};function launcher(){index=0;return compare(api);}
  const launch=nodes(launcher()).find(n=>n.props.id==='compare');assert.ok(launch);assert.equal(nodes(launcher()).some(n=>n.type.name==='UnifiedCompareContent'),false);
  launch.props.onClick({currentTarget:trigger});
  function render(){const child=nodes(launcher()).find(n=>n.type.name==='UnifiedCompareContent');assert.equal(child.props.initial.trigger,trigger);return child.type(child.props);}
  const source=()=>nodes(render()).find(n=>n.type==='native-select').props;
  const select=v=>source().onChange(v);
  const papers=()=>nodes(render()).filter(n=>n.type.name==='UnifiedPaper');
  const columns=()=>papers().map(n=>n.type(n.props));
  return {snap,replace:v=>snap=v,api,first,second,render,source,select,columns,papers};
}
test('native content selector and plain Saved / Draft headings follow the panel language',()=>{
  const ui=mount();
  for(const tr of [false,true]){ui.api.t=()=>tr?'tr':'en';
    assert.equal(ui.source().label,tr?'İçerik kaynağı':'Content source');assert.equal(ui.source().value,'selection');
    assert.deepEqual(nodes(ui.render()).filter(n=>n.type==='h3').map(text),tr?['Kayıtlı','Taslak']:['Saved','Draft']);
  }
});
test('one verified passage or chosen response goes to both panes as literal text; session/id loss never substitutes another response',()=>{
  const ui=mount();const assertBoth=value=>{const cols=ui.columns(); assert.equal(cols.length,2);for(const c of cols){assert.ok(text(c).includes(value));assert.equal(nodes(c).some(n=>n.props.dangerouslySetInnerHTML),false);}};
  assertBoth(ui.snap.selection);assert.ok(!text(ui.render()).includes('first\n'));
  const {options}=ui.source();ui.select(options.find(n=>n.label==='Response 1').value);assertBoth(ui.first);
  ui.select(options.find(n=>n.label==='Response 2').value);assertBoth(ui.second);
  ui.replace({...ui.snap,responses:[ui.snap.responses[0]]});assert.equal(ui.columns().length,0);
  ui.replace({...ui.snap,sessionKey:'B'});assert.equal(ui.columns().length,0);assert.ok(!text(ui.render()).includes(ui.second));
});
test('null or duplicate identity fails closed; a lost DOM selection belongs only to the verified original response',()=>{
  const ui=mount();ui.render();ui.replace({...ui.snap,selection:''});assert.equal(ui.columns().length,2);
  ui.replace({...ui.snap,selection:'',responses:[{id:'99',text:ui.first}]});assert.equal(ui.columns().length,0);
  ui.replace({...ui.snap,responses:[ui.snap.responses[0],ui.snap.responses[0]]});assert.equal(ui.columns().length,0);
  ui.replace(null);assert.equal(ui.columns().length,0);assert.match(text(ui.render()),/Focused conversation unavailable/);
  ui.select('sample');assert.equal(ui.columns().length,2);assert.equal(ui.source().value,'sample');assert.equal(nodes(ui.render()).some(n=>n.props.role==='status'),false);
});
test('explicit sample has local colors, typography, geometry and legacy flags; native dialog closes and restores focus',()=>{
  const ui=mount();ui.select('sample');const [a,b]=ui.columns();
  assert.equal(a.props.style.colorScheme,'dark');assert.equal(b.props.style.colorScheme,'light');assert.notEqual(a.props.style['--text'],b.props.style['--text']);
  for(const col of [a,b])assert.ok(nodes(col).some(n=>n.props.dangerouslySetInnerHTML));
  // Geometry now installs scoped sheets via the paper's effect, not an inline <style> child.
  const sheets=[];for(const {props} of ui.papers()){
    let i=0;const effects=[],root={};const env=subject({state:()=>[i++===0?root:null,()=>{}],effect:f=>effects.push(f)});
    env.unifiedGeometry.apply=(node,prefs,spacing)=>{assert.equal(node,root);sheets.push(env.unifiedGeometry.css('preview',prefs,spacing));};
    env.UnifiedPaper(props);effects[0]();
  }assert.match(sheets[0],/border-radius: 2px/);assert.match(sheets[1],/border-radius: 16px/);
  assert.doesNotMatch(a.props['data-layout-flags'],/wrapCode/);assert.match(b.props['data-layout-flags'],/wrapCode/);
  ui.api.draft.codexStyle=true;assert.ok(ui.columns()[1].props['data-rt-codex']);assert.ok(!ui.columns()[0].props['data-rt-codex']);
  const body=c=>nodes(c).find(n=>n.props.className?.includes('rt-chat'));assert.notEqual(body(a).props.style.fontSize,body(b).props.style.fontSize);assert.notEqual(body(a).props.style.fontFamily,body(b).props.style.fontFamily);
  assert.equal(nodes(ui.render()).some(n=>n.type==='dialog'||n.type.name==='NativeDialog'),false,'Compare must not open a modal');
  let cleanup,dismissed=false;const events=[],dialog={showModal:()=>events.push('modal'),close:()=>events.push('close')};
  const {NativeDialog}=subject({state:()=>[dialog,()=>{}],effect:f=>cleanup=f()});
  const wrapper=NativeDialog({title:'Search settings',children:null,trigger:{isConnected:true,focus:()=>events.push('focus')},onDismiss:()=>dismissed=true});
  wrapper.props.onCancel({preventDefault(){}});assert.equal(dismissed,true);cleanup();assert.deepEqual(events,['modal','close','focus']);
});

test('Colors retains its original Fix all alongside contrast, not a substitute handler',()=>{
  const {nativePane,unifiedContrastView}=subject();let fixed=0;
  const fix=h('button',{onClick:()=>fixed++},'Fix all'),api={colorsView:()=>fix};
  const [legacy,advanced]=nativePane(api,'Colors');assert.equal(legacy,fix);assert.equal(advanced.type,unifiedContrastView);
  legacy.props.onClick();assert.equal(fixed,1);
});
