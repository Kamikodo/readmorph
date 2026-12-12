'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {host,launch}=require('./polish-visual-host.cjs');
const dist=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/dist/assets');
const sheet=fs.existsSync(dist)&&fs.readdirSync(dist).find(f=>/^main-.*\.css$/.test(f));
for(const scheme of ['dark','light'])test('Panel hover, switch geometry and hints / '+scheme,{skip:!sheet},async t=>{
  const browser=await launch();t.after(()=>browser.close());
  const {p,close}=await host(fs.readFileSync(path.join(__dirname,'../desktop/plugin.js'),'utf8'),true,true)(browser,{scheme,width:1440});
  try{
    const css=fs.readFileSync(path.join(dist,sheet),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none');
    await p.evaluate(({css,scheme})=>{
      const s=document.createElement('style');s.textContent=css;document.head.prepend(s);
      document.documentElement.classList.toggle("dark",scheme==="dark");
      document.documentElement.dataset.shell='portal';document.body.setAttribute('data-page-surface','');
    },{css,scheme});
    await p.locator('.rt-tile[aria-label="Calm"]').click();
    await p.locator('#rt-tab-Sidebar').click();
    const sw=p.getByRole('switch',{name:'Unified sidebar',exact:true}),rows=p.locator('.rt-sidebar .setting');
    for(const state of ['true','false']){
      if(await sw.getAttribute('aria-checked')!==state)await sw.click();
      await p.waitForTimeout(250);
      assert.deepEqual(await sw.evaluate(el=>{
        const r=el.getBoundingClientRect(),k=el.firstElementChild.getBoundingClientRect();
        return [r.width,r.height,k.width,k.height,Math.round(k.left-r.left),Math.round(k.top-r.top)];
      }),[32,18,14,14,state==='true'?16:2,2]);
    }
    await rows.nth(1).hover();
    assert.deepEqual(await rows.evaluateAll(els=>els.slice(0,2).map(e=>getComputedStyle(e).backgroundColor==='rgba(0, 0, 0, 0)')),[true,false]);
    await p.mouse.move(0,0);await p.waitForTimeout(550);
    const tip=p.locator('.rt-tip[data-state$="open"]');
    await rows.first().hover();await p.waitForTimeout(250);assert.equal(await tip.count(),0);
    await tip.waitFor();assert.ok((await tip.boundingBox()).y>=(await rows.first().boundingBox()).y+31);
    assert.equal(await tip.evaluate(e=>getComputedStyle(e).fontSize),'12px');
    await p.mouse.move(0,0);
    // Clicking the caption or the space before the switch toggles exactly once.
    await rows.first().locator('.rt-setting-label').click();
    assert.equal(await sw.getAttribute('aria-checked'),'true');
    await rows.first().click({position:{x:245,y:16}});
    assert.equal(await sw.getAttribute('aria-checked'),'false');
    await sw.press('Space');
    assert.equal(await sw.getAttribute('aria-checked'),'true');
    const customize=p.getByRole('switch',{name:'Customize sidebar',exact:true});
    if(await customize.getAttribute('aria-checked')!=='true')await customize.click();
    assert.deepEqual(await p.locator('.rt-sidebar>.rt-v9-fold>summary').evaluateAll(els=>els.map(e=>getComputedStyle(e).fontSize)),['14px','14px']);
    const more=p.locator('.rt-more');
    await more.click();
    const focused=()=>p.locator('.rt-menu [role=menuitem]').evaluateAll(nodes=>nodes.indexOf(document.activeElement));
    await p.locator('.rt-menu [role=menuitem]:focus').waitFor();
    const last=await p.locator('.rt-menu [role=menuitem]').count()-1;
    assert.ok(last>=1);
    for(const [key,index] of [['ArrowUp',last],['ArrowDown',0],['End',last],['Home',0],['ArrowDown',1]]){
      await p.keyboard.press(key);assert.equal(await focused(),index);
    }
    await p.keyboard.press('Escape');
    assert.equal(await more.evaluate(el=>el===document.activeElement),true);
    for(const width of [1280,1024,768,390,340]){
      await p.setViewportSize({width,height:800});
      const box=await p.locator('.rt-enable [role=switch]').boundingBox();
      assert.ok(box.x+box.width<=width,width+' '+JSON.stringify(box));
    }
  }finally{await close()}
});
