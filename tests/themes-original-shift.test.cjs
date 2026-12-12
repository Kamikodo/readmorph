'use strict';
// Choosing Hermes original must not move or resize anything in Themes: the mode reason is a tooltip, not a note that appears.
// RM_SHOTS=<dir> also saves dark screenshots of Themes (theme / Hermes original) and Compare (released / held).
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {execFileSync}=require('node:child_process'),{host,launch,expect}=require('./polish-visual-host.cjs');

test('Hermes original keeps every Themes box in place; held Compare keeps the preview boxes',async t=>{
  // RM_BUNDLE=<file> measures another bundle (e.g. the base) instead of the source build.
  const bundle=process.env.RM_BUNDLE?require('node:fs').readFileSync(process.env.RM_BUNDLE,'utf8'):execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8'});
  const browser=await launch();let fixture;t.after(async()=>{try{await fixture?.close();}finally{await browser.close();}});fixture=await host(bundle,true)(browser,{scheme:'dark'});const {p}=fixture;
  const shots=process.env.RM_SHOTS,shot=name=>shots&&p.screenshot({path:path.join(shots,name),animations:'disabled'});
  const button=name=>p.getByRole('button',{name,exact:true});
  // The Themes title row (mode control and lock reason) is measured with the view.
  const boxes=()=>p.locator('#rt-pane-Themes .rt-view').evaluate(v=>{const head=document.querySelector('.rt-category-head');return [head,...head.children,...v.children,v.querySelector('.native-theme'),...v.querySelectorAll('.rt-tile')].map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].join(',')});});
  await button('Beacon').click();const theme=await boxes();await shot('themes-theme-selected.png');
  await button('Hermes original').click();await expect(button('Hermes original')).toHaveAttribute('aria-pressed','true');
  const original=await boxes();await shot('themes-hermes-original-selected.png');
  t.diagnostic(`${theme.length} boxes compared`);assert.deepEqual(original,theme);
  const group=p.getByRole('group',{name:'Appearance mode'});await expect(group).toHaveAccessibleDescription('Hermes controls the mode for its original theme.');await expect(p.locator('#rt-original-mode')).toBeVisible();
  await button('Beacon').click();assert.deepEqual(await boxes(),theme);

  const preview=()=>p.locator('.rt-preview-workspace').evaluate(w=>[w,w.querySelector('#compare'),w.querySelector('.rt-saved-tag'),w.querySelector('#rt-preview')].map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].join(',')}));
  const released=await preview();await shot('compare-released-draft.png');
  const r=await button('Compare').boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();
  await expect(p.locator('#rt-preview[data-rt-saved]')).toHaveCount(1);assert.deepEqual(await preview(),released);await shot('compare-held-saved.png');
  await p.waitForTimeout(320);await p.mouse.up();await expect(p.locator('#rt-preview[data-rt-saved]')).toHaveCount(0);
  if(shots){await p.setViewportSize({width:390,height:844});const n=await button('Compare').boundingBox();await p.mouse.move(n.x+n.width/2,n.y+n.height/2);await p.mouse.down();
    await expect(p.locator('#rt-preview[data-rt-saved]')).toHaveCount(1);await shot('compare-held-saved-dar.png');await p.waitForTimeout(320);await p.mouse.up();}
});
