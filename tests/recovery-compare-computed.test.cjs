'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),path=require('node:path');
const {host,launch,expect}=require('./polish-visual-host.cjs');

// Isolated fixture storage. Compare to this browser's system colors, not hard-coded RGB values.
function paint(card){
  const css=(selector,prop)=>getComputedStyle(selector?card.querySelector(selector):card)[prop];
  return [css(null,'backgroundColor'),css('.chat p','color'),css('.chat a','color'),css('.chat th','backgroundColor'),css('.chat pre','backgroundColor')];
}
test('Save and reverse System colors: only the matching Compare card changes paint',async()=>{
  const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8'});
  const open=host(bundle),browser=await launch();
  try{
    const {p,close}=await open(browser,{scheme:'light'});
    try{
      await p.emulateMedia({forcedColors:'none'});assert.equal(await p.evaluate(()=>matchMedia('(forced-colors: active)').matches),false);
      const button=name=>p.getByRole('button',{name,exact:true});
      const save=async()=>{await button('Save').click();await expect(p.locator('.rt-foot [aria-live]')).toHaveText('Saved');};
      const cards=async()=>{
        await button('Compare').click();const dialog=p.locator('.rt-compare-content'),papers=dialog.locator('.rt-compare-paper');
        await expect(dialog.getByRole('combobox')).toHaveValue('sample');await expect(papers).toHaveCount(2);
        const [a,b]=await papers.all();assert.equal(await a.locator('.rt-chat').innerText(),await b.locator('.rt-chat').innerText());
        const colors=[await a.evaluate(paint),await b.evaluate(paint)];await p.keyboard.press('Escape');await expect(dialog).not.toBeVisible();return colors;
      };
      await button('Beacon').click();await button('Light').click();await save();
      const [beacon,second]=await cards();assert.deepEqual(second,beacon);
      const system=await p.evaluate(()=>{
        const probe=document.createElement('span');probe.style.colorScheme='light';document.body.append(probe);
        const color=value=>{probe.style.color=value;return getComputedStyle(probe).color;};
        const out=['Canvas','CanvasText','LinkText','Canvas','Canvas'].map(color);probe.remove();return out;
      });
      assert.notDeepEqual(beacon,system);
      await p.getByRole('tab',{name:'Accessibility',exact:true}).click();const toggle=p.getByRole('switch',{name:'System colors',exact:true});
      await toggle.click();await expect(toggle).toHaveAttribute('aria-checked','true');
      const forward=await cards();console.log('Draft system:',JSON.stringify(forward));assert.deepEqual(forward,[beacon,system]);
      await save();await toggle.click();await expect(toggle).toHaveAttribute('aria-checked','false');
      const reverse=await cards();console.log('Saved system:',JSON.stringify(reverse));assert.deepEqual(reverse,[system,beacon]);
    }finally{await close();}
  }finally{await browser.close();}
});
