'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {execFileSync}=require('node:child_process'),{host,launch,expect}=require('./polish-visual-host.cjs');
const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8'});
const paper=side=>`[data-rt-side="${side}"] .rt-compare-paper`;
test('Inline Saved survives inspector edits; Draft follows live paint, scale and narrow selection',async t=>{
  const browser=await launch();const {p,close}=await host(bundle)(browser);t.after(async()=>{try{await close();}finally{await browser.close();}});
  const button=name=>p.getByRole('button',{name,exact:true}),panel=p.locator('.rt-preview-workspace');
  // The compact sample fits at 900px; use a short viewport to exercise real scroll retention.
  await p.setViewportSize({width:1440,height:660});
  const stored=await p.evaluate(()=>qa.stored());await button('Calm').click();await button('Compare').click();
  await expect(panel.locator('.rt-compare-grid')).toBeVisible();await expect(p.getByRole('dialog')).toHaveCount(0);
  const saved=p.locator(paper('saved')),draft=p.locator(paper('draft'));
  for(const card of [saved,draft])await expect(card).toBeVisible();
  const a=await saved.boundingBox(),b=await draft.boundingBox();assert.ok(b.x>=a.x+a.width-1 && Math.abs(a.width-b.width)<2);
  const stable=await saved.locator('.rt-chat p').first().elementHandle(),scroll=await saved.locator('.rt-chat').evaluate(e=>{e.scrollTop=43;return e.scrollTop;});assert.ok(scroll>0);
  await p.getByRole('tab',{name:'Typography'}).click();const size=p.getByRole('spinbutton',{name:'Text size value'});await size.fill('175');await size.press('Enter');
  assert.equal(await stable.evaluate(e=>e.isConnected),true);assert.equal(await saved.locator('.rt-chat').evaluate(e=>e.scrollTop),scroll);
  const paint=e=>[getComputedStyle(e).backgroundColor,...['p','a','th','pre'].map(s=>{const css=getComputedStyle(e.querySelector('.rt-chat '+s));return [css.fontSize,css.color,css.backgroundColor]})];
  const colors=await draft.evaluate(paint);assert.equal(parseFloat(colors[1][0])/parseFloat((await saved.evaluate(paint))[1][0]),1.75);await p.keyboard.press('Escape');await expect(button('Compare')).toBeFocused();assert.deepEqual(await p.locator('#rt-preview').evaluate(paint),colors);
  await button('Compare').click();await p.setViewportSize({width:390,height:900});const collapse=p.locator('.rt-preview-collapse');
  if(await collapse.getAttribute('aria-expanded')==='false')await collapse.click();
  const sides=panel.locator('.rt-compare-sides');for(const [name,active,other] of [['Saved',saved,draft],['Draft',draft,saved]]){await sides.getByRole('button',{name,exact:true}).click();await expect(active).toBeVisible();await expect(other).toBeHidden();}
  await collapse.click();await expect(panel.locator('.rt-compare-grid')).toBeHidden();await expect(size).toBeVisible();assert.equal(await p.evaluate(()=>qa.stored()),stored);
});
test('Focused response stays literal, never enters look storage, and is not replaced across sessions',async t=>{
  const browser=await launch();const {p,close}=await host(bundle)(browser);t.after(async()=>{try{await close();}finally{await browser.close();}});
  const marker='<i data-private-fixture>private fixture</i>';
  await p.evaluate(v=>{qa.openChat('B');document.querySelector('#fixture-B p').textContent=v;},marker);
  await p.evaluate(()=>qa.settingsPage());await p.locator('.rt-panel:not([inert])').waitFor();const before=await p.evaluate(()=>qa.stored());
  await p.getByRole('button',{name:'Compare',exact:true}).click();const region=p.locator('.rt-compare-content');
  for(const k of ['saved','draft'])await expect(p.locator(paper(k))).toContainText(marker);
  await expect(region.locator('[data-private-fixture]')).toHaveCount(0);assert.equal(await p.evaluate(()=>qa.stored()),before);
  await p.getByRole('button',{name:'Beacon',exact:true}).click();await p.getByRole('button',{name:'+ New theme'}).click();const name=p.getByRole('textbox',{name:'New theme name'});await name.fill('Fixture export');await name.press('Enter');
  await p.getByRole('button',{name:'Fixture export',exact:true}).click();const link=p.locator('#theme-files a[download]');await expect(link).toHaveCount(1);const exported=decodeURIComponent((await link.getAttribute('href')).split(',')[1]);assert.equal(JSON.parse(exported).name,'Fixture export');assert.ok(!exported.includes('private fixture'));assert.ok(!(await p.evaluate(()=>qa.stored())).includes('private fixture'));
  await p.evaluate(()=>qa.focusChat('A'));await expect(region.locator('.rt-compare-paper')).toHaveCount(0);
  await expect(region).not.toContainText('Passage-A');await region.getByRole('combobox').selectOption('sample');await expect(region.locator('.rt-compare-paper')).toHaveCount(2);
});
test('Original glass and high contrast are scoped to the paper, including reading cleanup',async t=>{
  const browser=await launch();const {p,close}=await host(bundle)(browser,{scheme:'dark'});t.after(async()=>{try{await close();}finally{await browser.close();}});
  await p.evaluate(()=>{const el=document.documentElement;el.setAttribute('data-hermes-glass','');el.dataset.hermesGlassScope='sidebar';});
  await p.getByRole('tab',{name:'Reading',exact:true}).click();await p.getByRole('switch',{name:'Heading map and navigation'}).click();
  const live=p.locator('#rt-preview');await expect(live.locator('[data-rm-map]')).toHaveCount(1);await expect(live.locator('.rt-surface-clip')).toHaveCount(1);
  const original=await live.evaluate(e=>e.style.getPropertyValue('--rt-painted-bg'));assert.ok(original);
  await p.getByRole('button',{name:'Compare',exact:true}).click();const saved=p.locator(paper('saved')),draft=p.locator(paper('draft'));
  for(const card of [saved,draft]){await expect(card.locator('.rt-surface-clip')).toHaveCount(1);assert.equal(await card.evaluate(e=>e.style.getPropertyValue('--rt-painted-bg')),original);}
  await expect(saved.locator('[data-rm-map]')).toHaveCount(0);await expect(draft.locator('[data-rm-map]')).toHaveCount(1);
  await p.getByRole('tab',{name:'Accessibility',exact:true}).click();await p.getByRole('switch',{name:'High contrast'}).click();await expect(draft).toHaveAttribute('data-rm-contrast','');await expect(saved).not.toHaveAttribute('data-rm-contrast','');await expect(draft.locator('.rt-surface-clip')).toHaveCount(0);
  const ink=await draft.locator('.rt-chat a').evaluate(e=>getComputedStyle(e).color);await p.keyboard.press('Escape');await expect(live).toHaveAttribute('data-rm-contrast','');assert.equal(await live.locator('.rt-chat a').evaluate(e=>getComputedStyle(e).color),ink);
  await expect(p.locator('.rt-panel [data-rm-map]')).toHaveCount(1);
});
