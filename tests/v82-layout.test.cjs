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
  const model=w.eval([read('addons/layout'),read('addons/unified-geometry'),read('panel/messages'),read('sample'),read('panel/native-controls'),read('panel/icons'),read('panel/native-shell'),read('panel/unified-geometry'),
    'const layoutGroups=duzen.groups,normalizeLayout=duzen.normalize,spacings=[["normal","Normal"],["wide","Wide"]];',read('panel/short-answers'),
    `({defaults:duzen.defaults,groups:duzen.groups,syncShort,searchableSettings,revealSetting,Page({api}){const tab='Layout',[folds,setFolds]=useState({});${widgets}
      // Reset layout sits in the shell's category head, fed by layoutCategoryReset.
      return [h(CategoryHead,{key:'head',tab,reset:categoryReset(api,tab)}),h(unifiedLayoutControls,{key:'pane',...api,h,t:fallbackText(),ui:nativeControls({h,range,setting,seg,group}),shortAnswers:h(ShortAnswers,{state:shortState})})];}})`].join('\n'));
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
    // A two-state switch has no reset of its own; Customize scrollbar and Reset layout clear it.
    if(typeof value==='boolean'){A.ok(!d.querySelector(`[aria-label="Reset: ${label}"]`),label);continue;}
    await click(owned('Reset: '+label,i));A.deepEqual({...api.draft.unified},expected);api.draft.unified={...seed};await render();}
  A.deepEqual({...api.layoutDraft},{...model.defaults});A.equal(requests.length,1);
});
test('Spacing, Codex, koşullu scrollbar, kapsamlı reset ve bağımsız Short Answers PUT',async t=>{
  const {api,seed,model,by,d,click,requests,render}=await mount(t),groups=[...d.querySelectorAll('details')];
  A.equal(by('Content spacing').closest('details'),groups[4]);A.equal(by('Disable Codex style').closest('details'),groups[1]);
  api.current=true;await render();A.ok(!d.body.textContent.includes('Disable Codex style'));api.current=false;await render();await click(by('Disable Codex style'));A.equal(api.draft.codexStyle,false);
  const scroll=api.layoutDraft.chatScrollbar;await click(by('Sidebar styling'));A.ok(!d.querySelector('[aria-label="Chat scrollbar"]'));A.equal(api.layoutDraft.chatScrollbar,scroll);
  await click(by('Reset layout'));A.deepEqual({...api.layoutDraft},{...model.defaults});A.deepEqual(api.layout,{spacing:'normal',lineHeight:1.7});A.deepEqual({...api.draft.unified},{nav:true});api.draft.unified={...seed};await render();
  await click(by('Show track'));A.ok(!d.querySelector('[aria-label="Track color"]'));A.equal(api.draft.unified.scrollTrack,seed.scrollTrack);
  await click(by('Customize scrollbar'));A.ok(!d.querySelector('[aria-label="Scrollbar width"]'));A.equal(api.draft.unified.borderWidth,seed.borderWidth);
  const before=JSON.stringify([api.draft,api.layoutDraft,api.layout]);A.equal(requests.length,1);const short=by('Short answers');A.equal(short.closest('details'),null);await click(short);
  A.deepEqual(JSON.parse(JSON.stringify(requests[1])),['/short-answers',{method:'PUT',body:{enabled:true}}]);A.equal(JSON.stringify([api.draft,api.layoutDraft,api.layout]),before);
});
for(const native of [true,false])test(`Header, panel and immediate preference use ${native?'installed SDK Switch':'browser checkbox'}`,async t=>{
  const {host,launch,expect}=require('./polish-visual-host.cjs'),lang=native?'tr':'en';
  const bundle=require('node:child_process').execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.join(__dirname,'..'),encoding:'utf8'});
  const browser=await launch();t.after(()=>browser.close());const {p,close}=await host(bundle,native)(browser,{lang});
  try{
    const tab=name=>p.getByRole('tab',{name,exact:true}).click(),sw=name=>p.getByRole('switch',{name,exact:true});
    const expected=native?'[data-slot="switch"]':'input[type="checkbox"]',header=sw(native?'Readmorph’u etkinleştir':'Enable Readmorph');
    A.ok(await header.evaluate((n,s)=>n.matches(s),expected));await expect(header).toBeChecked();
    await expect(p.locator('.rt-panel > header .rt-command')).toHaveCount(0);
    for(const name of (native?['Tipografi','Okuma','Erişilebilirlik','Düzen']:['Typography','Reading','Accessibility','Layout'])){
      await tab(name);const switches=p.locator('.pane.active [role=switch]');A.ok(await switches.count());
      A.ok(await switches.evaluateAll((nodes,s)=>nodes.every(n=>n.matches(s)&&n.getAttribute('aria-label')),expected));
      if(name==='Reading'||name==='Okuma'){
        const fold=p.locator('#reading-shortcuts');A.equal(await fold.evaluate(d=>d.open),false);await fold.locator('summary').click();
        await expect(fold).toContainText(/Tab.*Alt.*←.*Escape/s);await expect(fold).toContainText(native?'Yazarken':'typing');await expect(p.locator('.pane.active h3')).toHaveCount(0);await expect(sw(native?'Başlık gezintisi':'Heading navigation')).toBeVisible();
        await expect(p.locator('.pane.active [type=range]')).toHaveCount(0);
      }else if(name==='Accessibility'||name==='Erişilebilirlik'){
        await expect(switches).toHaveCount(4);await expect(p.locator('.pane.active h3')).toHaveCount(0);
        await expect(sw(native?'Bitiş duyurusu':'Completion announcement')).toHaveAccessibleDescription(native?'Yanıt metni değil, yalnızca bitişi duyurulur.':'Announces completion, not response text.');
      }else if(name==='Layout'||name==='Düzen'){
        const folds=p.locator('.pane.active details');A.deepEqual(await folds.evaluateAll(els=>els.map(e=>e.open)),[true,false,false,false,false,false,false,false]);
        await expect(p.locator('.pane.active')).toContainText(native?'Hermes güncellemeleri düzen uyumluluğunu etkileyebilir.':'Hermes updates may affect layout compatibility.');
      }
    }
    const short=sw(native?'Kısa yanıtlar':'Short answers'),save=p.locator('.rt-foot .primary');await expect(short).not.toBeChecked();await expect(save).toBeDisabled();
    const before=await p.evaluate(()=>{const rest=qa.ctx.rest;qa.ctx.rest=async(...args)=>{window.shortCall=args;await new Promise(r=>window.confirmShort=r);return rest(...args)};return qa.stored()});
    await short.click();await expect(short).toBeDisabled();await expect(short).toHaveAttribute('aria-busy','true');await expect(short).not.toBeChecked();
    A.deepEqual(await p.evaluate(()=>window.shortCall),['/short-answers',{method:'PUT',body:{enabled:true}}]);await p.evaluate(()=>window.confirmShort());
    await expect(short).toBeChecked();await expect(short).toBeEnabled();await expect(save).toBeDisabled();A.equal(await p.evaluate(()=>qa.stored()),before);
  }finally{await close()}
});
