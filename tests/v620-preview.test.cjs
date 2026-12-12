'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {host,launch}=require('./polish-visual-host.cjs');
const dist=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/dist/assets');
const sheet=fs.existsSync(dist)&&fs.readdirSync(dist).find(f=>/^main-.*\.css$/.test(f));
for(const scheme of ['dark','light'])for(const hasTouch of [false,true])test('Project action lane / '+scheme+(hasTouch?' touch':' mouse'),{skip:!sheet},async t=>{
  const browser=await launch();t.after(()=>browser.close());
  const {p,close}=await host(fs.readFileSync(path.join(__dirname,'../desktop/plugin.js'),'utf8'),true)(browser,{scheme,width:1440,hasTouch});
  try{
    const css=fs.readFileSync(path.join(dist,sheet),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none');
    await p.evaluate(({css,scheme})=>{
      const s=document.createElement('style');s.textContent=css;document.head.prepend(s);
      document.documentElement.classList.toggle('dark',scheme==='dark');document.documentElement.dataset.shell='portal';document.body.setAttribute('data-page-surface','');
    },{css,scheme});
    await p.locator('.rt-tile[aria-label="Calm"]').click();
    await p.locator('#rt-tab-Sidebar').click();
    for(const name of ['Unified sidebar','Customize sidebar']){
      const sw=p.getByRole('switch',{name,exact:true});
      if(await sw.getAttribute('aria-checked')!=='true')await sw.click();
    }
    const row=p.locator('.rt-sb-prow'),measure=()=>row.evaluate(el=>{
      const caret=el.querySelector('.rt-sb-caret'),actions=el.querySelector('.rt-sb-project-actions');
      const rect=caret.getBoundingClientRect();
      return [rect.width,getComputedStyle(caret).opacity,getComputedStyle(el.querySelector('.rt-sb-count')).opacity,
        getComputedStyle(actions).opacity,rect.right<=actions.getBoundingClientRect().left];
    });
    for(const width of [1280,390]){
      await p.setViewportSize({width,height:900});
      await p.mouse.move(0,0);
      await row.scrollIntoViewIfNeeded();
      assert.ok(await row.evaluate(project=>{
        const rect=el=>el.getBoundingClientRect(),center=el=>rect(el).x+rect(el).width/2;
        return [...project.parentElement.querySelectorAll('.rt-sb-kids .rt-sb-row')].every(chat=>
          rect(chat).x===rect(project).x && rect(chat).width===rect(project).width &&
          rect(chat.querySelector('.rt-sb-title')).x===rect(project.querySelector('.rt-sb-title')).x &&
          center(chat.querySelector('.rt-sb-mark'))===center(project.firstElementChild));
      }),'project and chat columns align');
      if(hasTouch){
        assert.equal(await p.evaluate(()=>matchMedia('(pointer:coarse)').matches),true);
        assert.deepEqual(await measure(),[12,'1','1','1',true]);
        assert.equal(await row.locator('.rt-sb-project-actions svg').first().isVisible(),false);
        continue;
      }
      assert.deepEqual((await measure()).slice(0,4),[12,'0','1','0']);
      await row.hover();assert.deepEqual(await measure(),[12,'1','0','1',true]);
    }
    await p.locator('.rt-panel>header [role=switch]').click();
    if(hasTouch)assert.deepEqual(await measure(),[12,'1','1','1',true]);
    else {await row.hover();assert.deepEqual((await measure()).slice(0,4),[12,'0','0','1']);}
  }finally{await close()}
});
