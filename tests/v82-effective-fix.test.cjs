'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {host,launch,expect}=require('./polish-visual-host.cjs');
const bundle=require('node:child_process').execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:require('node:path').join(__dirname,'..'),encoding:'utf8'});
const open=host(bundle);
async function fixture(t){
  const browser=await launch();let fixture;t.after(async()=>{try{await fixture?.close();}finally{await browser.close();}});fixture=await open(browser);const {p}=fixture;
  const btn=name=>p.getByRole('button',{name,exact:true}),tab=name=>p.getByRole('tab',{name}).click(),role=k=>p.locator(`[data-role="${k}"]`).click();
  const field=p.locator('aside #picker').getByRole('textbox'),enter=async v=>{await field.fill(v);await field.press('Enter');};
  return {p,btn,tab,role,field,enter};
}
for(const action of ['Fix','Fix all'])for(const [theme,key,value] of [['Beacon','inlineCode','#FEFEFE'],['Calm','bg','#262626']]){
  test(`${theme} ${key}: ${action} repairs the painted sample without saving`,async t=>{
    const {p,btn,tab,role,enter}=await fixture(t);await btn(theme).click();await tab('Colors');
    const stored=await p.evaluate(()=>qa.stored());await role(key);await enter(value);
    if(action==='Fix all')await btn('Back to colors').click();await btn(action).click();
    if(action==='Fix')await btn('Back to colors').click();
    const status=await p.locator('section[aria-label="Advanced contrast"] [role=status]').textContent();
    assert.ok(parseFloat(status.match(/(\d+\.\d+):1/)[1])>=4.5,status);assert.equal(await p.evaluate(()=>qa.stored()),stored);
    if(theme==='Calm')await expect(p.locator('#rt-preview .chat p').first()).toHaveCSS('color','rgb(45, 48, 50)');
  });
}
test('Calm: a painted-only highlight failure offers both actions and preserves the alpha byte',async t=>{
  const {p,btn,tab,role,field,enter}=await fixture(t);await btn('Calm').click();await tab('Colors');await role('highlight');await enter('#26262680');
  await expect(p.locator('#ratio')).toHaveText('4.11:1');await expect(btn('Fix')).toBeVisible();await btn('Back to colors').click();
  await btn('Fix all').click();await role('highlight');assert.match(await field.inputValue(),/^#[0-9A-F]{6}80$/);assert.ok(parseFloat(await p.locator('#ratio').textContent())>=4.5);
});
test('Fix keeps an unrepairable transparent fill, its measurement and its warning',async t=>{
  const {p,btn,tab,role,field,enter}=await fixture(t);await btn('Calm').click();await tab('Colors');
  await role('text');await enter('#F8F8F8');await btn('Back to colors').click();await role('highlight');await enter('#12345600');
  await btn('Fix').click();assert.equal(await field.inputValue(),'#12345600');await expect(p.locator('#ratio')).toHaveText('1.00:1');
  await expect(btn('Fix')).toBeVisible();await expect(p.locator('.rt-foot [role=status]')).toContainText('cannot');
});
test('source bundle: opacity at 100%, one local error and an independent save blocker',async t=>{
  const {p,btn,tab,role}=await fixture(t),status=p.locator('.rt-foot [role=status]');
  await btn('Calm').click();await tab('Colors');await role('link');
  await expect(p.getByRole('slider',{name:'Opacity',exact:true})).toHaveCount(0);await btn('Back to colors').click();await role('highlight');
  const value=p.getByRole('spinbutton',{name:'Opacity (%)'}),slider=p.getByRole('slider',{name:'Opacity',exact:true});
  await value.fill('100');await value.press('Enter');await expect(slider).toHaveValue('100');await slider.press('ArrowLeft');await expect(value).toHaveValue('99');
  await value.fill('101');await expect(value).toHaveAccessibleDescription('Enter 0–100%.');await expect(p.getByText('Enter 0–100%.',{exact:true})).toHaveCount(1);await expect(btn('Save')).toBeDisabled();
  await p.evaluate(()=>localStorage.setItem('readmorph.appearance.v1.geri','invalid fixture record'));await value.fill('102');
  await expect(status).toContainText('The record is protected.');await expect(btn('Save')).toBeDisabled();
});
test('Compare: Original Bold reset reads Draft, never the held Saved look',async t=>{
  const {p,btn,tab,role,field,enter}=await fixture(t);
  await p.evaluate(async()=>{const {nous}=await import('/runtime.js');qa.ctx.register({area:'themes',data:{...nous,name:'rgb-host',colors:{...nous.colors,foreground:'rgb(10, 20, 30)'}}});qa.sdk.requestTheme('rgb-host');});
  await tab('Colors');await role('label');await enter('#C00000');await btn('Save').click();await role('label');
  await btn('Restore preset color').click();const bold=p.locator('#rt-preview .chat b').first();await expect(bold).toHaveCSS('color','rgb(10, 20, 30)');
  const r=await btn('Compare').boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await expect(bold).toHaveCSS('color','rgb(192, 0, 0)');await p.waitForTimeout(320);await p.mouse.up();
  const format=p.locator('#picker select');await format.selectOption('RGB');await format.selectOption('HEX');
  await expect(bold).toHaveCSS('color','rgb(10, 20, 30)');assert.equal(await field.inputValue(),'#0A141E');
});
