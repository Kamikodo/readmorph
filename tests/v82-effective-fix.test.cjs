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
    assert.ok(parseFloat(status)>=4.5,status);assert.equal(await p.evaluate(()=>qa.stored()),stored);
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
test('Compare: Original Bold reset reads Draft, never the first (Saved) paper',async t=>{
  const {p,btn,tab,role,field,enter}=await fixture(t);
  await p.evaluate(async()=>{const {nous}=await import('/runtime.js');qa.ctx.register({area:'themes',data:{...nous,name:'rgb-host',colors:{...nous.colors,foreground:'rgb(10, 20, 30)'}}});qa.sdk.requestTheme('rgb-host');});
  await tab('Colors');await role('label');await enter('#C00000');await btn('Save').click();await role('label');
  await btn('Restore preset color').click();await btn('Compare').click();
  const format=p.locator('#picker select');await format.selectOption('RGB');await format.selectOption('HEX');
  await expect(p.locator('[data-rt-side="saved"] .chat b').first()).toHaveCSS('color','rgb(192, 0, 0)');
  await expect(p.locator('[data-rt-side="draft"] .chat b').first()).toHaveCSS('color','rgb(10, 20, 30)');
  assert.equal(await field.inputValue(),'#0A141E');
});
