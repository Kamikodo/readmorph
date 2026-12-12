'use strict';
const test=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const desktop=require('node:module').createRequire(path.join(process.env.QA_DESKTOP||path.join(require('node:os').homedir(),'.hermes/hermes-agent/apps/desktop'),'package.json'));
const React=desktop('react'), {JSDOM}=desktop('jsdom');
const read=f=>fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8');
// V6 LA-01: five groups; App's switches moved to Chat (Menus & dialogs) and Scrollbar (Sidebar styling, beside Chat scrollbar).
const labels=['Chat','Code & tables','Spacing','Shape','Scrollbar'];
const flags=[['messageBubble','composer','smallImages','replyFooter','menusDialogs'],['wrapCode','tableLines','stripedRows','tableCopy','wideTables'],[],['roundedRoomy'],['sidebarEdges','chatScrollbar']];
const resets=['Reset chat','Reset code & tables','Reset spacing','Reset shape','Reset scrollbar'];
const fields=[[],[],[['inner','Padding',17],['outer','Outer spacing',24]],
  [['radius','Corner radius',12],['borderWidth','Border width',2],['borderColor','Border color','#123456'],['borderOpacity','Border opacity',50],
   ['shadowBlur','Shadow blur',15],['shadowDistance','Shadow distance',8],['shadowOpacity','Shadow opacity',45]],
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
// V6.12: the five owning groups are the tab's top-level folds; the 'Fine adjustments' folds nest inside Spacing and Shape.
const topGroups=d=>[...d.querySelectorAll('details')].filter(el=>!el.parentElement.closest('details'));
const fineFolds=d=>['layout-spacing-fine','layout-shape-fine'].map(id=>d.getElementById(id));
for(const lang of ['en','tr'])test('Beş kardeş grup; yalnız Chat açık; arama kapalı gruptaki alana odaklanır: '+lang,async t=>{
  const {d,model,by}=await mount(t,lang),groups=topGroups(d),fine=fineFolds(d);
  A.deepEqual(groups.map(el=>el.querySelector('summary').textContent),lang==='en'?labels:['Sohbet','Kod ve tablolar','Aralık','Şekil','Kaydırma çubuğu']);
  A.ok(groups.every(el=>el.parentElement===groups[0].parentElement&&el.classList.contains('rt-v9-fold')));A.deepEqual(groups.map(el=>el.open),[true,false,false,false,false]);
  // V6.12: Spacing and Shape each nest one closed 'Fine adjustments' fold; there are no other folds on the tab.
  A.equal(d.querySelectorAll('details').length,7);A.deepEqual(fine.map(el=>[el.parentElement,el.querySelector(':scope>summary').textContent,el.open]),[[groups[2],lang==='en'?'Fine adjustments':'İnce ayarlar',false],[groups[3],lang==='en'?'Fine adjustments':'İnce ayarlar',false]]);
  const target=by(lang==='en'?'Shadow blur':'Gölge bulanıklığı');A.equal(target.closest('details'),fine[1]);A.ok(groups[3].contains(target));target.scrollIntoView=()=>{};
  await React.act(()=>model.revealSetting(target));A.equal(d.activeElement,target);A.ok(groups[3].open);A.ok(fine[1].open,'search opens the nested fold too');
});
test('13 eski ve 16 geometri alanı yalnız kendi grubundan kendi taslağına yazar; her değer grubunun reset ikonuyla varsayılana döner',async t=>{
  const {api,model,d,seed,by,click,render,requests}=await mount(t);
  // A value belongs to its group directly or through the group's own nested 'Fine adjustments' fold.
  const groups=topGroups(d),owned=(label,index)=>{const el=by(label),fold=el.closest('details');A.ok(fold===groups[index]||fold.parentElement===groups[index]&&fold.id.endsWith('-fine'),label);return el;};
  const names={sidebarEdges:'Sidebar styling',menusDialogs:'Menus & dialogs',chatScrollbar:'Chat scrollbar'};
  for(const [i,keys] of flags.entries())for(const k of keys){const label=names[k]||model.groups.find(g=>g.key===k).label;
    const before={...api.layoutDraft};await click(owned(label,i));A.deepEqual({...api.layoutDraft},{...before,[k]:!before[k]});await click(owned(label,i));}
  A.deepEqual(api.draft.unified,seed);
  for(const [i,rows] of fields.entries())for(const [k,label] of rows){owned(label,i);A.notEqual(seed[k],undefined);}
  // LA-02: no per-field or group-end resets remain.
  A.equal(d.querySelectorAll('[aria-label^="Reset: "],[aria-label="Reset border"],[aria-label="Reset shadow"]').length,0);
  A.deepEqual({...api.layoutDraft},{...model.defaults});
  // Every value keeps a way back to default: its group's reset icon (right after the summary) clears exactly that group's fields and switches.
  const flipped=Object.fromEntries(Object.entries(model.defaults).map(([k,v])=>[k,!v]));
  for(const [i,label] of resets.entries()){
    api.draft.unified={...seed};api.layoutDraft={...flipped};api.layout={spacing:'wide',lineHeight:1.7};await render();
    const reset=by(label);A.equal(reset.closest('details'),groups[i],label);A.equal(reset.getAttribute('aria-label'),label);A.ok(reset.querySelector('svg'));A.equal(reset.previousElementSibling.tagName,'SUMMARY',label);
    const owned=fields[i].map(([k])=>k),before={...api.draft.unified};await click(reset);
    A.deepEqual({...api.draft.unified},Object.fromEntries(Object.entries(before).filter(([k])=>!owned.includes(k))),label);
    A.deepEqual({...api.layoutDraft},{...flipped,...Object.fromEntries(flags[i].map(k=>[k,model.defaults[k]]))},label);
    A.equal(api.layout.spacing,i===2?'normal':'wide',label);
    A.ok([...groups[i].querySelectorAll('button.rt-fold-reset')].find(e=>e.getAttribute('aria-label')===label).disabled,label+' is disabled once its group is at default');}

  A.equal(requests.length,1);
});
test('Spacing, Codex, koşullu scrollbar, kapsamlı reset ve bağımsız Short Answers PUT',async t=>{
  const {api,seed,model,by,d,click,requests,render,rows}=await mount(t),groups=topGroups(d);
  A.equal(by('Content spacing').closest('details'),groups[2]);
  // LA-07: Codex style is a switch in Code & tables; the saved look's value keeps it in place, so it turns back on where it was turned off.
  api.codexSaved=true;await render();const codex=()=>d.querySelector('[role=switch][aria-label="Codex style"]');
  A.equal(by('Codex style').closest('details'),groups[1]);A.equal(codex().getAttribute('aria-checked'),'true');
  api.current=true;await render();A.equal(codex(),null);api.current=false;await render();
  await click(codex());A.equal(api.draft.codexStyle,false);A.equal(codex().getAttribute('aria-checked'),'false');await click(codex());A.equal(api.draft.codexStyle,true);
  // A look that never had it is not offered the retired style.
  api.codexSaved=false;api.draft={...api.draft,codexStyle:false};await render();A.equal(codex(),null);api.draft={...api.draft,codexStyle:true};await render();
  A.ok(!d.body.textContent.includes('Disable Codex style'));
  // LA-05: Chat scrollbar sits right under Sidebar styling; with styling off it stays, dimmed, with its reason, and keeps its value.
  const chat=()=>d.querySelector('[role=switch][aria-label="Chat scrollbar"]'),scroll=api.layoutDraft.chatScrollbar;
  A.equal(chat().closest('details'),groups[4]);A.ok(!chat().disabled);
  await click(by('Sidebar styling'));A.ok(chat().disabled);A.equal(api.layoutDraft.chatScrollbar,scroll);
  A.equal(d.getElementById(chat().getAttribute('aria-describedby')).textContent,'Turn on Sidebar styling to use this.');
  await click(by('Sidebar styling'));A.ok(!chat().disabled);A.equal(chat().getAttribute('aria-describedby'),null);
  await click(by('Reset layout'));A.deepEqual({...api.layoutDraft},{...model.defaults});A.deepEqual(api.layout,{spacing:'normal',lineHeight:1.7});A.deepEqual({...api.draft.unified},{nav:true});api.draft.unified={...seed};await render();
  await click(by('Show track'));A.ok(!d.querySelector('[aria-label="Track color"]'));A.equal(api.draft.unified.scrollTrack,seed.scrollTrack);
  await click(by('Customize scrollbar'));A.ok(!d.querySelector('[aria-label="Scrollbar width"]'));A.equal(api.draft.unified.borderWidth,seed.borderWidth);
  // V6.12.1: Short answers are never a Layout row (on or off; the old shortOn prop is ignored); Layout makes no Short answers request.
  for(const on of [false,true]){api.shortOn=on;await render();A.equal(d.querySelector('section.immediate'),null);A.equal(rows().filter(r=>r.label==='Short answers').length,0);}
  A.equal(requests.length,1);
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
    for(const name of (native?['Tipografi','Düzen']:['Typography','Layout'])){
      await tab(name);const switches=p.locator('.pane.active [role=switch]');A.ok(await switches.count());
      A.ok(await switches.evaluateAll((nodes,s)=>nodes.every(n=>n.matches(s)&&n.getAttribute('aria-label')),expected));
      if(name==='Layout'||name==='Düzen'){
        // V6.12: five groups plus the two nested 'Fine adjustments' folds (inside Spacing and Shape), all closed but Chat.
        const folds=p.locator('.pane.active details');A.deepEqual(await folds.evaluateAll(els=>els.map(e=>e.open)),[true,false,false,false,false,false,false]);
        A.deepEqual(await folds.evaluateAll(els=>els.filter(e=>e.parentElement.closest('details')).map(e=>e.id)),['layout-spacing-fine','layout-shape-fine']);
        // LA-09: no standing compatibility note. V6.12: with Short answers off, the Replies section is not drawn.
        await expect(p.locator('.pane.active')).not.toContainText(native?'Hermes güncellemeleri düzen uyumluluğunu etkileyebilir.':'Hermes updates may affect layout compatibility.');
        await expect(p.locator('.pane.active .immediate')).toHaveCount(0);await expect(sw(native?'Kısa yanıtlar':'Short answers')).toHaveCount(0);
      }
    }
    // Layout has a scoped reset first, separate from Restore defaults.
    const resets=native?['Düzeni sıfırla','Varsayılanları geri yükle…']:['Reset layout','Restore defaults…'];
    const more=p.locator('header .rt-more'),items=()=>p.locator('.rt-menu [role=menuitem]').allTextContents();
    await more.click();A.deepEqual(await items(),resets);await p.keyboard.press('Escape');
    // Short answers turned on elsewhere (the host's stored setting); a reopened panel reads it. V6.12.1: still no Layout row; the More menu offers
    // to turn them off, and nothing is written until that item is chosen.
    await p.evaluate(async()=>{await qa.ctx.rest('/short-answers',{method:'PUT',body:{enabled:true}});qa.openChat();qa.settingsPage();});
    await p.locator('.rt-panel:not([inert])').waitFor();await tab(native?'Düzen':'Layout');
    await expect(p.locator('.pane.active .immediate')).toHaveCount(0);await expect(sw(native?'Kısa yanıtlar':'Short answers')).toHaveCount(0);
    const save=p.locator('.rt-foot .primary');await expect(save).toBeDisabled();
    const before=await p.evaluate(()=>{window.shortCalls=[];const rest=qa.ctx.rest;qa.ctx.rest=async(...args)=>{window.shortCalls.push(args);return rest(...args)};return qa.stored()});
    const off=native?'Kısa yanıtları kapat':'Turn off Short answers';
    await more.click();A.deepEqual(await items(),[...resets,off]);
    await p.keyboard.press('Escape');A.deepEqual(await p.evaluate(()=>window.shortCalls),[],'opening and closing the menu writes nothing');
    await more.click();await p.locator('.rt-menu .rt-short-off').click();
    await expect(p.locator('.rt-menu')).toHaveCount(0);A.equal(await p.evaluate(()=>document.activeElement?.classList.contains('rt-more')),true,'focus back on More');
    await expect.poll(()=>p.evaluate(()=>JSON.stringify(window.shortCalls))).toBe(JSON.stringify([['/short-answers',{method:'PUT',body:{enabled:false}}]]));
    // Confirmed off: the item leaves the menu; the look's draft and stored data are untouched, Save stays off.
    await p.waitForTimeout(150);await more.click();A.deepEqual(await items(),resets);await p.keyboard.press('Escape');
    await expect(save).toBeDisabled();A.equal(await p.evaluate(()=>qa.stored()),before);
  }finally{await close()}
});
