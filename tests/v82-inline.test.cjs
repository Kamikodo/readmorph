'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {execFileSync}=require('node:child_process'),{host,launch,expect}=require('./polish-visual-host.cjs');
const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8'});
// Compare is held with the pointer; the one preview shows Saved until release.
const hold=async p=>{const r=await p.locator('#compare').boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await expect(p.locator('#rt-preview[data-rt-saved]')).toHaveCount(1);};
const release=async p=>{await p.mouse.up();await expect(p.locator('#rt-preview[data-rt-saved]')).toHaveCount(0);};
test('Held Saved keeps the sample element and scroll; Draft follows live paint and scale; a collapsed preview opens',async t=>{
  const browser=await launch();const {p,close}=await host(bundle)(browser);t.after(async()=>{try{await close();}finally{await browser.close();}});
  const button=name=>p.getByRole('button',{name,exact:true}),live=p.locator('#rt-preview');
  // The compact sample fits at 900px; use a short viewport to exercise real scroll retention.
  await p.setViewportSize({width:1440,height:660});
  const stored=await p.evaluate(()=>qa.stored());await button('Calm').click();
  await p.getByRole('tab',{name:'Typography'}).click();const size=p.getByRole('spinbutton',{name:'Text size value'});await size.fill('175');await size.press('Enter');
  const stable=await live.locator('.rt-chat p').first().elementHandle(),scroll=await live.locator('.rt-chat').evaluate(e=>{e.scrollTop=43;return e.scrollTop;});assert.ok(scroll>0);
  const paint=e=>[getComputedStyle(e).backgroundColor,...['p','a','th','pre'].map(s=>{const css=getComputedStyle(e.querySelector('.rt-chat '+s));return [css.fontSize,css.color,css.backgroundColor]})];
  const colors=await live.evaluate(paint);await hold(p);await expect(p.getByRole('dialog')).toHaveCount(0);
  assert.equal(await stable.evaluate(e=>e.isConnected),true);assert.equal(await live.locator('.rt-chat').evaluate(e=>e.scrollTop),scroll);
  const saved=await live.evaluate(paint);assert.equal(parseFloat(colors[1][0])/parseFloat(saved[1][0]),1.75);assert.notDeepEqual(saved,colors);
  await release(p);assert.deepEqual(await live.evaluate(paint),colors);
  await p.setViewportSize({width:390,height:900});const collapse=p.locator('.rt-preview-collapse');
  if(await collapse.getAttribute('aria-expanded')==='true')await collapse.click();await expect(live).toHaveCount(0);
  await hold(p);await expect(collapse).toHaveAttribute('aria-expanded','true');await release(p);await expect(live).toBeVisible();
  assert.equal(await p.evaluate(()=>qa.stored()),stored);
});
test('Compare reads no chat text and writes nothing to look storage',async t=>{
  const browser=await launch();const {p,close}=await host(bundle)(browser);t.after(async()=>{try{await close();}finally{await browser.close();}});
  const marker='<i data-private-fixture>private fixture</i>';
  await p.evaluate(v=>{qa.openChat('B');document.querySelector('#fixture-B p').textContent=v;},marker);
  await p.evaluate(()=>qa.settingsPage());await p.locator('.rt-panel:not([inert])').waitFor();const before=await p.evaluate(()=>qa.stored());
  await p.getByRole('button',{name:'Beacon',exact:true}).click();await hold(p);
  await expect(p.locator('.rt-preview-workspace')).not.toContainText('private fixture');await release(p);
  await p.getByRole('button',{name:'Discard',exact:true}).click();assert.equal(await p.evaluate(()=>qa.stored()),before);
  await p.getByRole('button',{name:'Beacon',exact:true}).click();await p.getByRole('button',{name:'+ New theme'}).click();const name=p.getByRole('textbox',{name:'New theme name'});await name.fill('Fixture export');await name.press('Enter');
  await p.getByRole('button',{name:'Fixture export',exact:true}).click();const link=p.locator('#theme-files a[download]');await expect(link).toHaveCount(1);const exported=decodeURIComponent((await link.getAttribute('href')).split(',')[1]);assert.equal(JSON.parse(exported).name,'Fixture export');assert.ok(!exported.includes('private fixture'));assert.ok(!(await p.evaluate(()=>qa.stored())).includes('private fixture'));
});
test('Original glass and high contrast are scoped to the paper, including reading cleanup',async t=>{
  const browser=await launch();const {p,close}=await host(bundle)(browser,{scheme:'dark'});t.after(async()=>{try{await close();}finally{await browser.close();}});
  await p.evaluate(()=>{const el=document.documentElement;el.setAttribute('data-hermes-glass','');el.dataset.hermesGlassScope='sidebar';});
  await p.getByRole('tab',{name:'Reading',exact:true}).click();await p.getByRole('switch',{name:'Heading navigation'}).click();
  const live=p.locator('#rt-preview');await expect(live.locator('[data-rm-map]')).toHaveCount(1);await expect(live.locator('.rt-surface-clip')).toHaveCount(1);
  const original=await live.evaluate(e=>e.style.getPropertyValue('--rt-painted-bg'));assert.ok(original);
  // Held, the saved look (no heading navigation) takes the same paper: glass stays, the map is cleaned up; release brings it back.
  await hold(p);await expect(live.locator('.rt-surface-clip')).toHaveCount(1);assert.equal(await live.evaluate(e=>e.style.getPropertyValue('--rt-painted-bg')),original);
  await expect(live.locator('[data-rm-map]')).toHaveCount(0);await release(p);await expect(live.locator('[data-rm-map]')).toHaveCount(1);
  await p.getByRole('tab',{name:'Accessibility',exact:true}).click();await p.getByRole('switch',{name:'High contrast'}).click();await expect(live).toHaveAttribute('data-rm-contrast','');await expect(live.locator('.rt-surface-clip')).toHaveCount(0);
  const ink=await live.locator('.rt-chat a').evaluate(e=>getComputedStyle(e).color);
  await hold(p);await expect(live).not.toHaveAttribute('data-rm-contrast','');await expect(live.locator('.rt-surface-clip')).toHaveCount(1);await release(p);
  await expect(live).toHaveAttribute('data-rm-contrast','');assert.equal(await live.locator('.rt-chat a').evaluate(e=>getComputedStyle(e).color),ink);
  await expect(p.locator('.rt-panel [data-rm-map]')).toHaveCount(1);
});
