const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = file => fs.readFileSync(path.join(__dirname, '../src', file), 'utf8');
const parts = ['addons/text-colors.js','addons/reading-layout.js','addons/codex-style.js','addons/layout.js','addons/table-code.js','addons/graphite-colors.js','addons/unified-geometry.js','model.js','addons/sidebar-v6.js','theme-css.js','sample.js','panel/messages.js','panel/native-controls.js','panel/icons.js','panel/controls.js'];
const h = (type, props, ...children) => ({type, props:props || {}, children:children.flat(Infinity)});
const nodes = n => n && typeof n === 'object' ? [n,...n.children.flatMap(nodes)] : [];
const text = n => typeof n === 'string' ? n : n?.children?.map(text).join('') || '';
function subject(hooks={}) {
  const module = 'panel/unified-compare.js';
  assert.ok(fs.existsSync(path.join(__dirname,'../src',module)), 'compare and contrast module exists');
  return Function('h','useState','useEffect', [...parts,'panel/native-shell.js',module,'panel/contrast-view.js'].map(src).join('\n') + '\nreturn {preset, compare:unifiedCompareView, nativePane, NativeDialog, UnifiedPaper, unifiedGeometry, unifiedContrastView};')(h,hooks.state,hooks.effect);
}
test('minimum measured text pair opens its own editor; invalid colors and forced colors report no ratio', () => {
  const {preset, unifiedContrastView} = subject(); const draft = preset('Beacon',100,'light');
  // Actual mixed background is not the white seed.
  draft.light.textRoles.link='#FEFEFE'; let edited, focused;
  const view = () => unifiedContrastView({h,draft,side:'light',openColor:k=>edited=k,refocus:s=>focused=s});
  const tree=view(); assert.match(text(tree),/1\.00:1/); assert.match(text(tree),/Links.*Background/);
  nodes(tree).find(n=>n.type==='button').props.onClick(); assert.equal(edited,'link'); assert.ok(focused);
  globalThis.matchMedia=()=>({matches:true}); try { assert.doesNotMatch(text(view()),/\d:\d/); } finally { delete globalThis.matchMedia; }
  // The switch an older Readmorph stored no longer changes the answer.
  draft.unified={systemColors:true}; assert.match(text(view()),/1\.00:1/);
  draft.unified={}; draft.light.text='invalid'; assert.doesNotMatch(text(view()),/\d:\d/);
});

test('stripe alpha composites onto Calm paper beneath the table, not the seed or card', () => {
  const {preset,unifiedContrastView}=subject(), draft=preset('Calm',100,'light');
  draft.light.bg='#B4DF98'; draft.light.surface='#EDEEF0'; draft.light.tableStripe='#000000D0';
  const view=()=>unifiedContrastView({h,draft,side:'light'});
  // #000000D0 over #F8F8F8 → RGB(46,46,46); Calm cell ink is RGB(45,48,50).
  const lin=x=>((x/255+.055)/1.055)**2.4;
  const expected=(.2126*lin(45)+.7152*lin(48)+.0722*lin(50)+.05)/(lin(46)+.05);
  assert.ok(text(view()).includes('Body text / Table rows '+expected.toFixed(2)+':1'));
  draft.light.tableStripe='#00000000'; assert.doesNotMatch(text(view()),/Body text \/ Table rows/);
});

test('94% body ink is judged on the mixed chat ground, not a raw seed',()=>{
  const {preset,unifiedContrastView}=subject(),d=preset('Beacon',100,'light');
  // Light chrome is 92% #FFFFFF over #F3F3F3 = #FEFEFE.
  d.light.sidebar='#FFFFFF';d.light.highlight='#FFFFFF';d.light.text='#F0F0F0';
  const lin=x=>((x/255+.055)/1.055)**2.4,expected=(lin(254)+.05)/(lin(.94*240+.06*254)+.05);
  // Isolate body on chat from the independently painted editor card.
  d.light.surface='#101010'; d.light.tableStripe='#000000';
  assert.ok(text(unifiedContrastView({h,draft:d,side:'light'})).includes('Body text / Background '+expected.toFixed(2)+':1'));
});

function mount() {
  let index=0; const slots=[],effects=[];
  const hooks={state(initial){const i=index++; if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial; return [slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v];},effect(f){effects.push(f);}};
  const {compare,preset}=subject(hooks);
  const api={h,saved:preset('Beacon',100,'dark'),appearance:{resolvedMode:'light'},appliedLayout:{wrapCode:false},previewLayout:{wrapCode:true},dirty:true};
  api.displayed=preset('Calm',125,'light');api.saved.unified={radius:2};api.displayed.unified={radius:16};api.displayed.readingLayout.bodyFont='georgia';
  Object.assign(api,{previewMode:'light',previewScale:125,scale:100,t:()=>'en',tokensFor:()=>null,inheritedLine:1.5});
  const view=()=>{index=0;effects.length=0;const tree=compare(api);for(const f of effects)f();return tree;};
  const button=()=>nodes(view()).find(n=>n.props.id==='compare');
  const paper=()=>nodes(view()).find(n=>n.type.name==='UnifiedPaper');
  // Rendered paper: the section the preview shows, Saved while held.
  const shown=()=>{const n=paper();index=0;return n.type(n.props);};
  const event=(extra={})=>{const e={button:0,pointerId:7,key:'',repeat:false,prevented:false,captured:null,preventDefault(){this.prevented=true;},currentTarget:{setPointerCapture:id=>e.captured=id},...extra};return e;};
  return {api,view,button,paper,shown,event};
}
test('Compare is one button: no Saved / Draft switch, no content source, no response picker',()=>{
  const ui=mount();
  for(const tr of [false,true]){ui.api.t=()=>tr?'tr':'en';const tree=nodes(ui.view()),all=text(ui.view());
    // V6.4: the bar also carries the Full example toggle (a view switch, not a Saved / Draft switch); Compare is still the one compare button.
    const buttons=tree.filter(n=>n.type==='button');assert.equal(buttons.length,2);
    const full=buttons.find(n=>/\brt-full-toggle\b/.test(n.props.className||''));assert.ok(full,'Full example toggle');assert.equal(full.props['aria-pressed'],false);
    assert.equal(buttons.filter(n=>n!==full&&n.props.id==='compare').length,1);assert.equal(text(ui.button()),tr?'Basılı tutup karşılaştır':'Hold to compare');

    assert.equal(tree.some(n=>n.type==='select'||n.type==='native-select'||n.type==='h3'),false);
    assert.doesNotMatch(all,/Built-in sample|Selected passage|Response|Content source|Yerleşik örnek|Yanıt|Draft|Taslak/);
    assert.equal(tree.filter(n=>n.type.name==='UnifiedPaper').length,1);
    assert.equal(ui.button().props.type,'button');
  }
});
// V6.4 Full example is a toggle (aria-pressed). Its name must stay the same in both states, or a screen reader hears
// "Short example, pressed" while the FULL example is shown. Fails today: unified-compare.js swaps the label to 'Short example'.
test('Full example toggle: pressing shows the full sample and keeps one constant name with aria-pressed',()=>{
  const ui=mount(),full=()=>nodes(ui.view()).find(n=>n.type==='button'&&/\brt-full-toggle\b/.test(n.props.className||''));
  assert.equal(full().props['aria-pressed'],false);assert.equal(text(full()),'Full example');
  full().props.onClick();
  assert.equal(full().props['aria-pressed'],true);assert.equal(ui.shown().props['data-rt-compact'],undefined,'full sample shown');
  assert.equal(text(full()),'Full example','a pressed toggle keeps its name; only aria-pressed changes');
});
test('holding shows Saved; pointer up, cancel, lost capture and blur all return to Draft',()=>{

  const ui=mount();const props=()=>ui.button().props;
  assert.equal(props()['aria-pressed'],false);assert.equal(ui.paper().props.saved,false);assert.equal(ui.shown().props['data-rt-saved'],undefined);
  for(const end of ['onPointerUp','onPointerCancel','onLostPointerCapture','onBlur']){
    const down=ui.event();props().onPointerDown(down);assert.equal(down.captured,7,'the press keeps its pointer');
    assert.equal(props()['aria-pressed'],true);assert.equal(ui.paper().props.saved,true);assert.equal(ui.shown().props['data-rt-saved'],true);
    assert.equal(text(nodes(ui.view()).find(n=>n.props.role==='status')),'Saved','the Saved tag beside Compare says which look is shown');
    props()[end](ui.event());assert.equal(props()['aria-pressed'],false,end);assert.equal(ui.paper().props.saved,false,end);
  }
  props().onPointerDown(ui.event({button:2}));assert.equal(props()['aria-pressed'],false,'a right press does not hold');
  const menu=ui.event();props().onContextMenu(menu);assert.ok(menu.prevented,'no long-press menu');
});
test('Space and Enter hold while down; repeats do nothing; keyup and window blur release',()=>{
  const ui=mount();const props=()=>ui.button().props;
  for(const key of [' ','Enter']){
    const down=ui.event({key});props().onKeyDown(down);assert.ok(down.prevented);assert.equal(props()['aria-pressed'],true);
    props().onKeyDown(ui.event({key,repeat:true}));assert.equal(props()['aria-pressed'],true);
    const up=ui.event({key});props().onKeyUp(up);assert.ok(up.prevented);assert.equal(props()['aria-pressed'],false);
  }
  props().onKeyDown(ui.event({key:'a'}));assert.equal(props()['aria-pressed'],false);
  // Window blur: the effect listens only while held, on the panel's window.
  const listeners={};ui.api.root={ownerDocument:{defaultView:{addEventListener:(t,f)=>listeners[t]=f,removeEventListener(){}}}};
  props().onPointerDown(ui.event());ui.view();assert.equal(typeof listeners.blur,'function');listeners.blur();assert.equal(props()['aria-pressed'],false);
});
test('with nothing unsaved Compare is disabled and a hold cannot show Saved',()=>{
  const ui=mount();ui.api.dirty=false;assert.equal(ui.button().props.disabled,true);
  const wrap=nodes(ui.view()).find(n=>n.props.className==='rt-compare-hold');assert.equal(wrap.props.title,'No unsaved changes to compare');assert.equal(ui.button().props['aria-description'],'No unsaved changes to compare');
  ui.button().props.onPointerDown(ui.event());assert.equal(ui.button().props['aria-pressed'],false);assert.equal(ui.paper().props.saved,false);
  ui.api.dirty=true;ui.view();assert.equal(ui.button().props['aria-pressed'],false,'the hold ended when nothing was left to compare');assert.equal(ui.button().props.disabled,false);
});
test('Saved and Draft papers keep their own colors, typography, geometry and legacy flags',()=>{
  const ui=mount();const draft=ui.shown();ui.button().props.onPointerDown(ui.event());const saved=ui.shown();
  assert.equal(saved.props.style.colorScheme,'dark');assert.equal(draft.props.style.colorScheme,'light');assert.notEqual(saved.props.style['--text'],draft.props.style['--text']);
  for(const col of [saved,draft]){assert.ok(nodes(col).some(n=>n.props.dangerouslySetInnerHTML));assert.equal(col.props.id,'rt-preview');}
  const sheets=[];for(const on of [true,false]){
    let i=0;const effects=[],root={};const env=subject({state:()=>[i++===0?root:null,()=>{}],effect:f=>effects.push(f)});
    env.unifiedGeometry.apply=(node,prefs,spacing)=>{assert.equal(node,root);sheets.push(env.unifiedGeometry.css('preview',prefs,spacing));};
    env.UnifiedPaper({api:ui.api,saved:on});effects[0]();
  }assert.match(sheets[0],/border-radius: 2px/);assert.match(sheets[1],/border-radius: 16px/);
  assert.doesNotMatch(saved.props['data-layout-flags'],/wrapCode/);assert.match(draft.props['data-layout-flags'],/wrapCode/);
  const body=c=>nodes(c).find(n=>n.props.className?.includes('rt-chat'));assert.notEqual(body(saved).props.style.fontSize,body(draft).props.style.fontSize);assert.notEqual(body(saved).props.style.fontFamily,body(draft).props.style.fontFamily);
  assert.equal(nodes(ui.view()).some(n=>n.type==='dialog'||n.type.name==='NativeDialog'),false,'Compare must not open a modal');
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
