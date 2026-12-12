'use strict';
// Scrollbar Visibility picked through the real SDK Select (offline fixture host, source bundle, installed desktop SDK components).
// While its list is open the SDK marks everything outside it aria-hidden; the sample must still own the newly chosen geometry.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {host,launch,expect,sha}=require('./polish-visual-host.cjs');
const bundle=require('node:child_process').execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.join(__dirname,'..'),encoding:'utf8'});
console.log('bundle sha256: '+sha(bundle));
const clear='rgba(0, 0, 0, 0)',thumb='rgba(164, 166, 184, 0.6)',track='rgb(40, 42, 54)';

test('real SDK Visibility selection keeps the sample scrollbar geometry painted; a held Compare shows the saved one and Customize off restores native',async t=>{
  const browser=await launch();let fixture;t.after(async()=>{try{await fixture?.close();}finally{await browser.close();}});
  fixture=await host(bundle,true)(browser);const {p}=fixture,side=p.locator('.rt-side'),main='#rt-preview > .rt-chat';
  const sw=name=>side.getByRole('switch',{name,exact:true}).click(),num=async(name,v)=>{const i=side.getByRole('spinbutton',{name:name+' value',exact:true});await i.fill(String(v));await i.press('Enter');};
  // [owner id, classic scrollbar-width, ::-webkit-scrollbar width, thumb radius, thumb color, track color]
  const read=sel=>p.evaluate(sel=>{const c=document.querySelector(sel),ps=part=>getComputedStyle(c,'::-webkit-scrollbar'+part);
    return [c.parentElement.getAttribute('data-rt-geometry-root'),getComputedStyle(c).scrollbarWidth,ps('').width,ps('-thumb').borderTopLeftRadius,ps('-thumb').backgroundColor,ps('-track').backgroundColor];},sel);
  const paints=(sel,width,...colors)=>expect.poll(async()=>{const [owner,...rest]=await read(sel);return [owner!==null,...rest];}).toEqual([true,'auto',width,'3px',...colors]);
  const box=side.getByRole('combobox',{name:'Visibility',exact:true}),list=p.getByRole('listbox');
  const openList=async()=>{await box.click();await list.waitFor();};
  const pick=async name=>{await openList();await p.getByRole('option',{name,exact:true}).click();await list.waitFor({state:'detached'});await p.mouse.move(1,1);};

  await p.getByRole('button',{name:'Calm',exact:true}).click();await p.getByRole('tab',{name:'Layout',exact:true}).click();
  // V6.4: the full example (Full example toggle) is the scrolling sample with a link to focus.
  /* V6.11: the full example shows without a toggle. */await expect(p.locator('.rt-preview-bar .rt-full-toggle')).toHaveCount(0);

  await side.locator('details:not([open]) > summary',{hasText:/^\s*Scrollbar\s*$/}).click();await sw('Chat scrollbar');await p.mouse.move(1,1);
  const native=await read(main);assert.equal(native[0],null);
  await sw('Customize scrollbar');await num('Scrollbar width',12);await num('Thumb radius',3);await num('Thumb opacity',60);await sw('Show track');
  const save=p.locator('.rt-foot').getByRole('button',{name:'Save',exact:true});await save.click();await expect(save).toBeDisabled();await p.locator('.rt-panel:not([inert])').waitFor();
  await p.mouse.move(1,1);await paints(main,'12px',clear,clear);

  // The precondition of the regression: the open list hides the preview from assistive technology, not from the eye.
  await openList();assert.equal(await p.locator('#rt-preview').evaluate(el=>!!el.closest('[aria-hidden="true"]')),true);
  await p.getByRole('option',{name:'Always',exact:true}).click();await list.waitFor({state:'detached'});await p.mouse.move(1,1);
  await paints(main,'12px',thumb,track);
  await openList();await p.keyboard.press('Escape');await list.waitFor({state:'detached'});await p.mouse.move(1,1);await paints(main,'12px',thumb,track);

  await pick('On scroll');await paints(main,'12px',clear,clear);
  await p.locator(main).evaluate(el=>el.dispatchEvent(new Event('scroll')));await paints(main,'12px',thumb,track);await paints(main,'12px',clear,clear);

  // Blink keeps a scrollbar part's style when only :hover/:focus-within of its scroll container changes, so each state is
  // entered from the unpainted one: a real pointer over the sample content, then keyboard focus inside it.
  await pick('On hover');await paints(main,'12px',clear,clear);
  const content=await p.locator(main).boundingBox();await p.mouse.move(content.x+content.width/2,content.y+content.height/2,{steps:4});
  assert.equal(await p.locator(main).evaluate(el=>el.matches(':hover')&&!el.matches(':focus-within')),true);
  await paints(main,'12px',thumb,track);await p.mouse.move(1,1);await paints(main,'12px',clear,clear);
  await p.locator(main+' a').first().focus();assert.equal(await p.locator(main).evaluate(el=>el.matches(':focus-within')&&!el.matches(':hover')),true);
  await paints(main,'12px',thumb,track);await p.evaluate(()=>document.activeElement.blur());await paints(main,'12px',clear,clear);

  // Held Compare shows the saved scrollbar in the same scroller; release returns to the live draft.
  await pick('Always');await num('Scrollbar width',9);await p.mouse.move(1,1);await paints(main,'9px',thumb,track);
  const r=await p.locator('#compare').boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await paints(main,'12px',clear,clear);
  await p.waitForTimeout(320);await p.mouse.up();await p.mouse.move(1,1);await paints(main,'9px',thumb,track);

  await sw('Customize scrollbar');await p.mouse.move(1,1);await expect.poll(()=>read(main)).toEqual(native);
  assert.equal(await p.locator('[data-rt-geometry-root],[data-rt-geometry-scrolling]').count(),0);
  await p.locator('.rt-foot').getByRole('button',{name:'Discard',exact:true}).click();await paints(main,'12px',clear,clear);
});

test('a transient aria-hidden ancestor: only the panel sample accepts new preferences, every other root is still rejected, cleanup is complete',async t=>{
  const browser=await launch();t.after(()=>browser.close());const p=await browser.newPage();
  const sample=id=>`<section data-okuma-preview id="${id}"><div class="rt-chat"></div></section>`;
  await p.setContent(`<!doctype html><style>.rt-chat{height:30px;overflow:auto}</style>
    <div id="layer"><div class="rt-panel">${sample('own')}</div>
      <section data-chat-surface id="chat"><div data-slot="aui_thread-viewport"></div>${sample('inChat')}</section><section data-chat-surface data-okuma-preview id="both"></section></div>
    <div hidden>${sample('hidden')}</div><div inert>${sample('inert')}</div>${sample('self').replace('<section','<section aria-hidden="true"')}`);
  await p.addScriptTag({content:fs.readFileSync(path.join(__dirname,'../src/addons/unified-geometry.js'),'utf8')});
  const m=await p.evaluate(()=>{
    const g=unifiedGeometry,by=id=>document.getElementById(id),layer=by('layer'),own=by('own'),head=document.head.childElementCount;
    const width=()=>getComputedStyle(own.firstElementChild,'::-webkit-scrollbar').width,state=()=>[own.hasAttribute('data-rt-geometry-root'),document.head.childElementCount-head,width()];
    const hide=on=>on?layer.setAttribute('aria-hidden','true'):layer.removeAttribute('aria-hidden'),out={};
    g.apply(own,{scrollWidth:5});out.before=state();
    hide(true);const dispose=g.apply(own,{scrollWidth:9,scrollVisibility:'always'});out.during=state();
    out.rejected=['chat','inChat','both','hidden','inert','self'].map(id=>{g.apply(by(id),{scrollWidth:9});return by(id).hasAttribute('data-rt-geometry-root');});
    hide(false);out.after=state();
    hide(true);dispose();out.disposed=state();hide(false);out.restored=state();
    return out;});
  assert.deepEqual(m.before,[true,1,'5px']);
  assert.deepEqual(m.during,[true,1,'auto'],'new preferences are owned while hidden, and still not painted on hidden content');
  assert.deepEqual(m.rejected,[false,false,false,false,false,false]);
  assert.deepEqual(m.after,[true,1,'9px'],'painted as soon as the mark lifts, without another apply');
  assert.deepEqual(m.disposed,[false,0,'auto']);assert.deepEqual(m.restored,[false,0,'auto']);
});
