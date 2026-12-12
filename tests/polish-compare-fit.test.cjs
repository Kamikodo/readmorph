'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'), path=require('node:path');
const {host,launch,expect,sha}=require('./polish-visual-host.cjs');
const {writeFileSync}=require('node:fs');

function tableState(table){
  return {rows:Array.from(table.rows,row=>Array.from(row.cells,cell=>cell.innerText.trim())),
    width:table.offsetWidth,available:table.parentElement.clientWidth,minWidth:getComputedStyle(table).minWidth};
}

function codeState(pre){
  const box=pre.getBoundingClientRect(),button=pre.querySelector('button').getBoundingClientRect();
  const walker=document.createTreeWalker(pre,NodeFilter.SHOW_TEXT),range=document.createRange();
  for(let node;node=walker.nextNode();){
    if(node.parentElement.closest('button'))continue;
    range.selectNodeContents(node);
    const rects=[...range.getClientRects()];
    if(!rects.length || rects.some(r=>r.bottom>box.bottom || r.top<box.top))return 'clipped: '+node.data;
    // Wrap off scrolls horizontally (RM-LAYOUT-02): text past the right edge must be reachable by scrolling to the end, never cut off.
    if(rects.some(r=>r.left<box.left || r.right>box.right)){
      const scrolls=/auto|scroll/.test(getComputedStyle(pre).overflowX)&&pre.scrollWidth>pre.clientWidth;if(!scrolls)return 'clipped: '+node.data;
      pre.scrollLeft=pre.scrollWidth;const end=Math.max(...[...range.getClientRects()].map(r=>r.right)),edge=pre.getBoundingClientRect().right;pre.scrollLeft=0;
      if(end>edge+1)return 'unreachable: '+node.data;
    }
    if(rects.some(r=>r.left<button.right && r.right>button.left && r.top<button.bottom && r.bottom>button.top))return 'copy button overlaps: '+node.data;
  }
  return pre.querySelector('.long-code').innerText.trim();
}

test('Held Compare shows the complete sample as Saved and release restores the draft preview',async()=>{
  const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8'});
  const open=host(bundle),browser=await launch();
  const out=process.env.COMPARE_EVIDENCE_DIR,hashes=[];
  try{for(const [lang,width,scheme] of [['en',1440,'light'],['en',1440,'dark'],['tr',320,'dark']]){
    const tr=lang==='tr',{p,close}=await open(browser,{scheme,lang,width});
    try{
      const button=name=>p.getByRole('button',{name,exact:true});
      await button('Beacon').click();await button(tr?'Koyu':scheme==='dark'?'Dark':'Light').click();
      await expect(button(tr?'Önizleme':'Preview')).toHaveCount(0);
      if(tr){const hide=button('Önizlemeyi gizle');await expect(hide).toHaveAttribute('aria-expanded','true');await hide.click();await expect(p.locator('#rt-preview')).toHaveCount(0);await button('Önizlemeyi göster').click();}
      if(!tr&&scheme==='dark'){await p.getByRole('tab',{name:'Typography',exact:true}).click();const scale=p.getByRole('spinbutton',{name:'Text size value'});await scale.fill('22.75');await scale.press('Enter');await expect(scale).toHaveValue('22.75');}
      // V6.4: the table and code are in the full example (Full example toggle); the default compact sample has neither.
      /* V6.11: the full example shows without a toggle. */await expect(p.locator('.rt-preview-bar .rt-full-toggle')).toHaveCount(0);
      const main=p.locator('#rt-preview > .rt-chat table'),before=await main.evaluate(tableState);

      const mainPre=p.locator('#rt-preview > .rt-chat pre'),code=await mainPre.textContent(),wrap=await mainPre.evaluate(e=>getComputedStyle(e).whiteSpace);
      assert.deepEqual(before.rows.map(row=>row.length),[4,4,4]);
      assert.deepEqual(before.rows.map(row=>row[3]),tr?['Sonuç','Yanıtın özeti','Ana adımlar']:['What you keep','Shape of the answer','Main steps']);
      // Held Compare shows Saved in the same preview (keyboard hold in Turkish, pointer in English): the same sample, painted as the saved look.
      const trigger=p.locator('.rt-preview-bar #compare');
      if(tr){await trigger.focus();await p.keyboard.down(' ');}else{const r=await trigger.boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();}
      await expect(trigger).toHaveAttribute('aria-pressed','true');await expect(p.locator('.rt-preview-workspace .preview')).toHaveCount(1);
      const card=p.locator('#rt-preview[data-rt-saved]'),table=card.locator('table'),pre=card.locator('pre');
      assert.equal(await pre.textContent(),code);
      assert.equal(await pre.evaluate(codeState),tr?'// Her bölümde tek bir fikre odaklanın.':'// Keep each section focused on a single idea.');
      await expect(table).toBeVisible();const state=await table.evaluate(tableState);
      // Saved is shown as the real preview: a saved Wide tables layout keeps its 640px table and scrolls, as the draft preview does.
      assert.deepEqual(state.rows,before.rows);assert.ok(state.available>0 && (state.width<=state.available||/^(640px|max\(640px)/.test(state.minWidth)),`${scheme}: table ${state.width}px, card space ${state.available}px`);
      if(out && !tr){
        const name=`05-${scheme}-Compare.jpg`;
        const jpg=await p.screenshot({path:path.join(out,name),type:'jpeg',quality:76,animations:'disabled'});
        hashes.push(`${sha(jpg)}  ${name}`);
      }
      if(tr)await p.keyboard.up(' ');else {await p.waitForTimeout(320);await p.mouse.up();}
      await expect(trigger).toHaveAttribute('aria-pressed','false');assert.deepEqual(await main.evaluate(tableState),before);
      assert.equal(await mainPre.evaluate(e=>getComputedStyle(e).whiteSpace),wrap);
      console.log(`${width} ${lang} ${scheme}: held Saved: complete code (scrolls when wrap is off), no copy overlap, four columns; released draft unchanged`);
    }finally{await close()}
  }}finally{await browser.close()}
  console.log(`bundle SHA-256 (--print-js): ${sha(bundle)}`);
  if(out)writeFileSync(path.join(out,'SHA256SUMS'),hashes.join('\n')+'\n');
});
