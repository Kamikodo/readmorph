'use strict';
// Keyboard focus after an action that removes, disables or remounts its own control (offline fixture host, source bundle).
const test=require('node:test'),assert=require('node:assert/strict');
const {host,launch,expect,sha}=require('./polish-visual-host.cjs');
const bundle=require('node:child_process').execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:require('node:path').join(__dirname,'..'),encoding:'utf8'});
const open=host(bundle);
console.log('bundle sha256: '+sha(bundle));
async function fixture(t){
  const browser=await launch();let fixture;t.after(async()=>{try{await fixture?.close();}finally{await browser.close();}});fixture=await open(browser);const {p}=fixture;
  const btn=name=>p.getByRole('button',{name,exact:true}),tab=name=>p.getByRole('tab',{name}).click(),role=k=>p.locator(`[data-role="${k}"]`);
  const field=p.locator('aside #picker').getByRole('textbox'),enter=async v=>{await field.fill(v);await field.press('Enter');};
  const size=p.getByRole('spinbutton',{name:'Text size value'}),idle=()=>p.locator('.rt-panel:not([inert])').waitFor();
  const where=()=>p.evaluate(()=>{const a=document.activeElement;if(a===document.body)return 'BODY';const r=a.getBoundingClientRect();
    return a.localName+' "'+(a.getAttribute('aria-label')||a.textContent||'').trim().slice(0,40)+'" connected='+a.isConnected+' visible='+(a.checkVisibility({visibilityProperty:true})&&r.width>0&&r.top>=0&&r.bottom<=innerHeight)+' inUsablePanel='+!!a.closest('.rt-panel:not([inert])');});
  // The printed line is the evidence: BODY before the fix, the connected and visible target after it.
  const lands=async(tag,target)=>{try{await expect(target).toBeFocused();await expect(target).toBeInViewport();assert.match(await where(),/connected=true visible=true inUsablePanel=true$/);}finally{console.log(tag+': '+await where());}};
  const keys=async name=>{await btn(name).focus();await p.keyboard.press('Enter');};
  return {p,btn,tab,role,field,enter,size,idle,where,lands,keys};
}
test('Enter in a number field keeps the keyboard in that field; a pointer blur still commits and keeps its own target',async t=>{
  const {p,btn,tab,size,lands}=await fixture(t);await btn('Calm').click();await tab('Typography');
  const slider=p.getByRole('slider',{name:'Text size',exact:true});
  await size.fill('16.25');await size.press('Enter');await lands('focus.afterNumberEnter',size);await expect(size).toHaveValue('16.25');await expect(slider).toHaveValue('16.25');
  await p.keyboard.press('Tab');await lands('focus.afterNumberEnter+Tab',slider);
  // The field is no longer remounted, so a value that changes elsewhere (slider, Discard) must still reach it.
  await p.keyboard.press('ArrowRight');const moved=await slider.inputValue();assert.notEqual(moved,'16.25');await expect(size).toHaveValue(moved);
  await size.focus();await size.press('Enter');await lands('focus.afterNumberEnter(unchanged)',size);
  const gap=p.getByRole('spinbutton',{name:'Paragraph gap value'});await size.fill('19.5');await gap.click();await lands('focus.afterNumberPointerBlur',gap);await expect(slider).toHaveValue('19.5');
  await btn('Discard').click();await expect(slider).not.toHaveValue('19.5');await expect(size).toHaveValue(await slider.inputValue());
});
test('keyboard Save hands focus to a target on the active tab once the panel is usable; pointer Save still saves in one click',async t=>{
  const {p,btn,tab,role,enter,size,idle,where,lands,keys}=await fixture(t),status=p.locator('.rt-foot [role=status]'),scale=()=>p.evaluate(()=>JSON.parse(qa.stored()).at(-1));
  await btn('Calm').click();await tab('Typography');await size.fill('16.25');await size.press('Enter');
  await keys('Save');await idle();await lands('focus.afterSave(Typography)',p.getByRole('tab',{name:'Typography'}));await expect(status).toHaveText('Saved');assert.equal(await scale(),125);
  await tab('Themes');await btn('Beacon').click();await keys('Save');await idle();await lands('focus.afterSave(Themes)',p.locator('.rt-tile[aria-pressed=true]'));
  await tab('Colors');await role('link').click();await enter('#0A58CA');await keys('Save');await idle();await lands('focus.afterSave(open picker)',role('link'));
  await tab('Typography');await size.fill('19.5');await btn('Save').click({force:true});await expect.poll(scale).toBe(150);await idle();await expect(status).toHaveText('Saved');
  await expect(btn('Save')).toBeDisabled();await expect(p.getByRole('tab',{name:'Typography'})).not.toBeFocused();console.log('focus.afterSave(pointer, unsaved number): '+await where()+' · scale '+await scale());
});
test('keyboard Fix and Fix all hand focus to a visible control of their own section',async t=>{
  const {p,btn,tab,role,field,enter,lands,keys}=await fixture(t);
  await btn('Beacon').click();await tab('Colors');await role('inlineCode').click();await enter('#FEFEFE');
  await keys('Fix');await expect(btn('Fix')).toHaveCount(0);await lands('focus.afterFix',field);assert.notEqual(await field.inputValue(),'#FEFEFE');
  await enter('#FEFEFE');await btn('Back to colors').click();await expect(role('inlineCode')).toBeFocused();
  await keys('Fix all');await expect(btn('Fix all')).toHaveCount(0);await lands('focus.afterFixAll(Beacon inlineCode)',role('inlineCode'));
  await btn('Discard').click();await tab('Themes');await btn('Calm').click();await tab('Colors');await role('bg').click();await enter('#262626');await btn('Back to colors').click();await expect(role('bg')).toBeFocused();
  await keys('Fix all');await expect(btn('Fix all')).toHaveCount(0);await lands('focus.afterFixAll(Calm bg)',p.locator('.pane.active .rolegrid .role:focus'));
});
test('focus the user has already moved is left alone, and no timer or window/document listener outlives the actions',async t=>{
  const {p,btn,tab,role,enter,size,idle,where}=await fixture(t);
  await p.evaluate(()=>{const timers=new Set(),listeners={},set=window.setTimeout,clear=window.clearTimeout,probe=window.probe={timers,listeners,made:0,intervals:0};
    window.setTimeout=(fn,ms,...a)=>{probe.made++;const id=set(()=>{timers.delete(id);fn(...a);},ms);timers.add(id);return id;};
    window.clearTimeout=id=>{timers.delete(id);clear(id);};const every=window.setInterval;window.setInterval=(...a)=>{probe.intervals++;return every(...a);};
    const globals=[window,document,document.documentElement,document.body];
    for(const [name,step] of [['addEventListener',1],['removeEventListener',-1]]){const real=EventTarget.prototype[name];
      EventTarget.prototype[name]=function(type,...a){if(globals.includes(this)){listeners[type]=(listeners[type]??0)+step;if(!listeners[type])delete listeners[type];}return real.call(this,type,...a);};}
    document.body.append(Object.assign(document.createElement('button'),{id:'host-button',textContent:'Host control'}));});
  const settled=()=>expect.poll(()=>p.evaluate(()=>probe.timers.size)).toBe(0);
  // A click with detail 0 is what Enter or Space on a button produces; the user then moves on in the same task, before any hand-off can run.
  await btn('Beacon').click();await tab('Colors');await role('inlineCode').click();await enter('#FEFEFE');
  await p.evaluate(()=>{const fix=[...document.querySelectorAll('#picker .contrast button')].at(-1);fix.focus();fix.click();document.querySelector('#closePicker').focus();});
  await expect(btn('Fix')).toHaveCount(0);await settled();await expect(btn('Back to colors')).toBeFocused();console.log('focus.movedAfterFix: '+await where());
  await enter('#FEFEFE');await btn('Back to colors').click();await expect(role('inlineCode')).toBeFocused();
  await p.evaluate(()=>{const all=document.querySelector('.rt-fix-all');all.focus();all.click();document.querySelector('[data-role="text"]').focus();});
  await expect(btn('Fix all')).toHaveCount(0);await settled();await expect(role('text')).toBeFocused();console.log('focus.movedAfterFixAll: '+await where());
  await tab('Typography');await size.fill('16.25');
  await p.evaluate(()=>{document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));document.querySelector('[role=tab][aria-selected=true]').focus();});
  await expect(size).toHaveValue('16.25');await settled();await expect(p.getByRole('tab',{name:'Typography'})).toBeFocused();console.log('focus.movedAfterNumberEnter: '+await where());
  await p.evaluate(()=>{const save=document.querySelector('.rt-foot button.primary');save.focus();save.click();document.querySelector('#host-button').focus();});
  await expect(p.locator('.rt-foot [role=status]')).toHaveText('Saved');await idle();await settled();await expect(p.locator('#host-button')).toBeFocused();console.log('focus.movedAfterSave: '+await where());
  const left=await p.evaluate(()=>({timers:probe.timers.size,intervals:probe.intervals,listeners:probe.listeners,made:probe.made}));console.log('host.leftBehind: '+JSON.stringify(left));
  assert.ok(left.made>0,'the probe saw the panel timers');assert.deepEqual({...left,made:0},{timers:0,intervals:0,listeners:{},made:0});
});
