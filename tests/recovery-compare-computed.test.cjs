'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),path=require('node:path');
const {host,launch,expect}=require('./polish-visual-host.cjs');

// Isolated fixture storage. Compare to this browser's system colors, not hard-coded RGB values.
function paint(card){
  const css=(selector,prop)=>getComputedStyle(selector?card.querySelector(selector):card)[prop];
  return [css(null,'backgroundColor'),css('.chat p','color'),css('.chat a','color'),css('.chat th','backgroundColor'),css('.chat pre','backgroundColor')];
}
test('Save and reverse System colors: only the matching side of a held Compare changes paint',async()=>{
  const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8'});
  const open=host(bundle),browser=await launch();
  try{
    const {p,close}=await open(browser,{scheme:'light'});
    try{
      await p.emulateMedia({forcedColors:'none'});assert.equal(await p.evaluate(()=>matchMedia('(forced-colors: active)').matches),false);
      const button=name=>p.getByRole('button',{name,exact:true});
      const save=async()=>{await button('Save').click();await expect(p.locator('.rt-foot [aria-live]')).toHaveText('Saved');};
      // [Saved, Draft] paint of the one preview: Saved while Compare is held. With nothing unsaved Compare is off and both are the draft.
      const cards=async()=>{
        const paper=p.locator('#rt-preview'),trigger=p.locator('#compare'),draft=await paper.evaluate(paint);
        if(await trigger.isDisabled())return [draft,draft];
        const text=await paper.locator('.rt-chat').innerText(),r=await trigger.boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();
        await expect(p.locator('#rt-preview[data-rt-saved]')).toHaveCount(1);assert.equal(await paper.locator('.rt-chat').innerText(),text);
        const saved=await paper.evaluate(paint);await p.mouse.up();await expect(p.locator('#rt-preview[data-rt-saved]')).toHaveCount(0);return [saved,draft];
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
