'use strict';
const test=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const desktop=require('node:module').createRequire(path.join(process.env.QA_DESKTOP||path.join(require('node:os').homedir(),'.hermes/hermes-agent/apps/desktop'),'package.json'));
const React=desktop('react'), {JSDOM}=desktop('jsdom');
const read=f=>fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8');
const labels=['Chat','Code','Tables','App','Spacing','Corners & borders','Shadows','Scrollbar'];
const flags=[['messageBubble','composer','smallImages','replyFooter'],['wrapCode'],['tableLines','stripedRows','tableCopy','wideTables'],['sidebarEdges','menusDialogs'],[],['roundedRoomy'],[],['chatScrollbar']];
const fields=[[],[],[],[],[['inner','Padding',17],['outer','Outer spacing',24]],
  [['radius','Corner radius',12],['borderWidth','Border width',2],['borderColor','Border color','#123456'],['borderOpacity','Border opacity',50]],
  [['shadowBlur','Shadow blur',15],['shadowDistance','Shadow distance',8],['shadowOpacity','Shadow opacity',45]],
  [['scrollWidth','Scrollbar width',8],['scrollThumb','Thumb color','#123456'],['scrollRadius','Thumb radius',3],['scrollOpacity','Thumb opacity',30],['scrollTrack','Track color','#123456'],['trackVisible','Show track',true],['scrollVisibility','Visibility','scroll']]];
async function mount(t,lang='en'){
  const w=new JSDOM(`<html lang="${lang}"><main data-rt-category="Layout"></main></html>`,{runScripts:'outside-only'}).window;
  global.window=w;global.document=w.document;global.IS_REACT_ACT_ENVIRONMENT=true;
  const d=w.document,requests=[],ctx={rest:async(url,req)=>{requests.push([url,req]);return {enabled:req?.body.enabled??false};}};
  Object.assign(w,{h:React.createElement,useState:React.useState,ctx});
  const views=read('panel/views'), widgets=views.slice(views.indexOf('const seg='),views.indexOf('const font='));
  const model=w.eval([read('addons/layout'),read('addons/unified-geometry'),read('panel/messages'),read('panel/native-controls'),read('panel/native-shell'),read('panel/unified-geometry'),
    'const layoutGroups=duzen.groups,normalizeLayout=duzen.normalize,spacings=[["normal","Normal"],["wide","Wide"]];',read('panel/short-answers'),
    `({defaults:duzen.defaults,groups:duzen.groups,syncShort,searchableSettings,revealSetting,Page({api}){const tab='Layout',[folds,setFolds]=useState({});${widgets}
      return unifiedLayoutControls({...api,h,t:fallbackText(),ui:nativeControls({h,range,toggle,setting,seg,group}),shortAnswers:h(ShortAnswers,{state:shortState})});}})`].join('\n'));
  const seed={nav:true,...Object.fromEntries(fields.flat().map(([k,,v])=>[k,v]))};
  const api={draft:{unified:{...seed},codexStyle:true},layout:{spacing:'wide',lineHeight:1.7},layoutDraft:{...model.defaults},layoutDirty:true,current:false,say(){},
    setLayoutDraft(next){api.layoutDraft=typeof next==='function'?next(api.layoutDraft):next;},change(k,v){api.draft={...api.draft,[k]:v};},changeLayout(k,v){api.layout={...api.layout,[k]:v};}};
  const root=desktop('react-dom/client').createRoot(d.querySelector('main'));
  t.after(async()=>{await React.act(()=>root.unmount());w.close();delete global.window;delete global.document;});
  await model.syncShort();const render=()=>React.act(()=>root.render(React.createElement(model.Page,{api})));await render();
  const rows=()=>Array.from(model.searchableSettings(d));
  const by=label=>{const found=rows().filter(r=>r.label===label);A.equal(found.length,1,label);return found[0].node;};
  const click=async el=>{A.ok(!el.disabled);await React.act(()=>el.click());await render();};
  return {d,api,model,render,rows,by,click,requests,seed};
}
for(const lang of ['en','tr'])test('Sekiz kardeş grup; yalnız Chat açık; arama kapalı gruptaki alana odaklanır: '+lang,async t=>{
  const {d,model,by}=await mount(t,lang),groups=[...d.querySelectorAll('details')];
  A.deepEqual(groups.map(el=>el.querySelector('summary').textContent),lang==='en'?labels:['Sohbet','Kod','Tablolar','Uygulama','Aralık','Köşeler ve kenarlıklar','Gölgeler','Kaydırma çubuğu']);
  A.ok(groups.every(el=>el.parentElement===groups[0].parentElement&&el.classList.contains('rt-v9-fold')));A.deepEqual(groups.map(el=>el.open),[true,false,false,false,false,false,false,false]);
  const target=by(lang==='en'?'Shadow blur':'Gölge bulanıklığı');A.equal(target.closest('details'),groups[6]);target.scrollIntoView=()=>{};
  await React.act(()=>model.revealSetting(target));A.equal(d.activeElement,target);A.ok(groups[6].open);
});
test('13 eski ve 16 geometri alanı yalnız kendi grubundan kendi taslağına yazar',async t=>{
  const {api,model,d,seed,by,click,render,requests}=await mount(t);
  const groups=[...d.querySelectorAll('details')],owned=(label,index)=>{const el=by(label);A.equal(el.closest('details'),groups[index],label);return el;};
  const names={sidebarEdges:'Sidebar styling',menusDialogs:'Menus & dialogs',chatScrollbar:'Chat scrollbar'};
  for(const [i,keys] of flags.entries())for(const k of keys){const label=names[k]||model.groups.find(g=>g.key===k).label;
    const before={...api.layoutDraft};await click(owned(label,i));A.deepEqual({...api.layoutDraft},{...before,[k]:!before[k]});await click(owned(label,i));}
  A.deepEqual(api.draft.unified,seed);
  for(const [i,rows] of fields.entries())for(const [k,label] of rows){owned(label,i);const { [k]:value,...expected }=seed;A.notEqual(value,undefined);
    await click(owned('Reset: '+label,i));A.deepEqual({...api.draft.unified},expected);api.draft.unified={...seed};await render();}
  A.deepEqual({...api.layoutDraft},{...model.defaults});A.equal(requests.length,1);
});
test('Spacing, Codex, koşullu scrollbar, kapsamlı reset ve bağımsız Short Answers PUT',async t=>{
  const {api,seed,model,by,d,click,requests,render}=await mount(t),groups=[...d.querySelectorAll('details')];
  A.equal(by('Content spacing').closest('details'),groups[4]);A.equal(by('Disable Codex style').closest('details'),groups[1]);
  api.current=true;await render();A.ok(!d.body.textContent.includes('Disable Codex style'));api.current=false;await render();await click(by('Disable Codex style'));A.equal(api.draft.codexStyle,false);
  await click(by('Sidebar styling'));A.ok(d.querySelector('[aria-label="Chat scrollbar"]').disabled);
  await click(by('Reset layout'));A.deepEqual({...api.layoutDraft},{...model.defaults});A.deepEqual(api.layout,{spacing:'normal',lineHeight:1.7});A.deepEqual(api.draft.unified,seed);
  await click(by('Show track'));A.ok(!d.querySelector('[aria-label="Track color"]'));A.equal(api.draft.unified.scrollTrack,seed.scrollTrack);
  await click(by('Customize scrollbar'));A.ok(!d.querySelector('[aria-label="Scrollbar width"]'));A.equal(api.draft.unified.borderWidth,seed.borderWidth);
  const before=JSON.stringify([api.draft,api.layoutDraft,api.layout]);A.equal(requests.length,1);const short=by('Short answers');A.equal(short.closest('details'),null);await click(short);
  A.deepEqual(JSON.parse(JSON.stringify(requests[1])),['/short-answers',{method:'PUT',body:{enabled:true}}]);A.equal(JSON.stringify([api.draft,api.layoutDraft,api.layout]),before);
});
