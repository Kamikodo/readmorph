const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {host,launch}=require('./polish-visual-host.cjs');
const open=host(execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{encoding:'utf8',maxBuffer:8e6}));
// The DOM value is always ASCII. Read the actual Chromium number editor instead.
async function editorTexts(page){
  const cdp=await page.context().newCDPSession(page);
  try {
    const {root}=await cdp.send('DOM.getDocument',{depth:-1,pierce:true});
    function texts(node){return (node.nodeType===3?node.nodeValue:'')+(node.children||[]).map(texts).join('');}
    function visit(node){return node.attributes?.includes('inner-spin-button')?[]:
      node.nodeName==='INPUT'&&node.attributes.includes('number')?[node.shadowRoots.map(texts).join('')]:[...(node.children||[]),...(node.shadowRoots||[])].flatMap(visit);}
    return visit(root);
  }finally{await cdp.detach();}
}
(async()=>{const browser=await launch();try{for(const lang of ['en','tr']){
  const {p,close}=await open(browser,{lang,width:720});try{
    await p.getByRole('tab',{name:lang==='en'?'Typography':'Tipografi'}).click();
    const texts=await editorTexts(p); console.log(lang,await p.evaluate(()=>[document.documentElement.lang,navigator.language]),texts);
    const values=p.locator('.localized-number:visible');
    const expected=lang==='en'?['13','1.5','0.75']:['13','1,5','0,75'];
    assert.deepEqual(await values.allTextContents(),expected);
    const gap=p.getByRole('spinbutton').nth(2);
    assert.equal(await gap.locator('..').textContent(),expected[2]+'em');
    await gap.press('ArrowUp');await gap.press('Enter');assert.equal(await gap.inputValue(),'0.8');
    await gap.fill('9');await gap.press('Enter');assert.equal(await gap.inputValue(),'1.5');
    await gap.fill('');await gap.press('Tab');assert.equal(await gap.inputValue(),'1.5');
    for(const label of ['55ch','65ch','75ch']){
      const b=p.getByRole('button',{name:label,exact:true});await b.click();assert.equal(await b.getAttribute('aria-pressed'),'true');
      assert(await b.evaluate(el=>el.clientWidth>=el.scrollWidth&&el.closest('.setting').clientWidth>=el.closest('.setting').scrollWidth));
    }
    console.log(`${lang}: ${expected.join(' / ')}; em, spinbutton, ArrowUp, Enter, clamp, empty reset, 55ch/65ch/75ch OK`);
  }finally{await close();}
}}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
