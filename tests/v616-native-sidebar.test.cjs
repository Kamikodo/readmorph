'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {host,launch}=require('./polish-visual-host.cjs');
const dist=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/dist/assets');
const sheet=fs.existsSync(dist)&&fs.readdirSync(dist).find(f=>/^main-.*\.css$/.test(f));
for(const scheme of ['dark','light'])test('Readmorph off restores both native sidebar columns / '+scheme,{skip:!sheet},async t=>{
  const browser=await launch();t.after(()=>browser.close());
  const {p,close}=await host(fs.readFileSync(path.join(__dirname,'../desktop/plugin.js'),'utf8'),true)(browser,{scheme,width:1440});
  try{
    const css=fs.readFileSync(path.join(dist,sheet),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none');
    await p.evaluate(css=>{
      const s=document.createElement('style');s.textContent=css;document.head.prepend(s);
      document.documentElement.dataset.shell='portal';document.body.setAttribute('data-page-surface','');
    },css);
    await p.locator('.rt-tile[aria-label="Calm"]').click();
    await p.locator('#rt-tab-Sidebar').click();
    for(const name of ['Unified sidebar','Customize sidebar']){
      const sw=p.getByRole('switch',{name,exact:true});
      if(await sw.getAttribute('aria-checked')!=='true')await sw.click();
    }
    const geometry=()=>p.locator('#rt-preview').evaluate(el=>{
      const sample=el.firstElementChild.getBoundingClientRect(),r=el.getBoundingClientRect();
      return [Math.round(sample.width),Math.round(el.querySelector('.rt-sb').getBoundingClientRect().width),Math.abs(sample.left-r.left-(r.right-sample.right))<=2];
    });
    assert.deepEqual(await geometry(),[280,280,true]);
    assert.deepEqual(await p.locator('.rt-sb-chip,.rt-sb-avatar').allTextContents(),['H','H']);
    const names=await p.locator('.rt-sb-navrow span').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().left));
    assert.ok(Math.max(...names)-Math.min(...names)<=1);
    const merge=p.getByRole('switch',{name:'Unified sidebar',exact:true}),lines=p.getByRole('switch',{name:'Line icons',exact:true});
    await merge.click();
    assert.deepEqual(await geometry(),[480,280,true]);
    const railMetrics=()=>p.locator('.rt-native-rail').evaluate(el=>{
      const [first,second]=el.querySelectorAll('.rt-native-dest');
      return [getComputedStyle(el.querySelector('.rt-native-brand')).fontSize,getComputedStyle(first).fontSize,
        first.querySelector('svg').getBoundingClientRect().width,second.getBoundingClientRect().top-first.getBoundingClientRect().top];
    });
    assert.deepEqual(await railMetrics(),['16px','13px',14,31]);
    const paths=()=>p.locator('.rt-native-dest').evaluateAll(nodes=>[nodes[1],nodes[4]].map(n=>n.querySelector('path').getAttribute('d')));
    const before=await paths();await lines.click();const after=await paths();
    assert.ok(before.every((path,i)=>path!==after[i]));
    await lines.click();await merge.click();
    await p.locator('.rt-foot .primary').click();
    const enabled=p.locator('.rt-panel>header [role=switch]');
    const native=p.locator('#rt-preview .rt-native-columns');
    const unified=p.locator('.rt-sb[data-unified] .rt-sb-nav-top');
    await unified.waitFor();
    assert.equal(await p.locator('.rt-view-seg,.rt-ov,.rt-sidebar #rt-hint-uiOverview').count(),0);
    const bar=p.locator('.rt-preview-bar');
    for(const width of [1023,1024,900,1440]){
      await p.setViewportSize({width,height:900});
      await (width>=1024?unified:native).waitFor();
      assert.equal(await bar.getAttribute('data-sidebar'),width>=1024?'single':'double');
      assert.equal(await merge.getAttribute('aria-checked'),'true');
      if(width<1024)assert.deepEqual(await railMetrics(),['16px','13px',14,31]);
    }
    await merge.click();await native.waitFor();
    await p.locator('#compare').click();await unified.waitFor();
    assert.equal(await bar.getAttribute('data-sidebar'),'single');
    await p.locator('#compare').click();await native.waitFor();
    assert.equal(await bar.getAttribute('data-sidebar'),'double');
    await merge.click();await unified.waitFor();
    const time=p.locator('.rt-sb-loose .rt-sb-meta');
    assert.equal(await time.evaluate(el=>el.offsetWidth),0);
    await p.locator('.rt-sb-loose .rt-sb-row').hover();
    assert.ok(await time.evaluate(el=>el.offsetWidth)>0);
    await enabled.click();await native.waitFor();
    assert.deepEqual(await railMetrics(),['20px','14px',16,34]);
    assert.equal(await p.evaluate(()=>document.documentElement.dataset.hermesTheme),'nous');
    assert.equal(await p.locator('.rt-sb-nav-top,.rt-sb-foot,.rt-sb[data-unified],#okuma-temasi-unified-shell,#okuma-temasi-sidebar-extras').count(),0);
    assert.deepEqual(await native.locator('.rt-native-dest').allTextContents(),['Chats','Agents','Connections','Hermes Market','Library','Routines','Inbox','Notifications','Settings']);
    assert.equal(await native.locator('.rt-native-dest[aria-current]').textContent(),'Chats');
    assert.equal(await native.locator('.rt-sb-row[aria-current]').count(),1);
    for(const width of [1440,900,390]){
      await p.setViewportSize({width,height:900});
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      const sizes=await native.evaluate(el=>{
        const rail=el.querySelector('.rt-native-rail').getBoundingClientRect(),list=el.querySelector('.rt-sb').getBoundingClientRect();
        return [rail.right<=list.left+1,rail.width>0,list.width>180,el.scrollWidth<=el.clientWidth+1];
      });
      assert.deepEqual(sizes,[true,true,true,true],String(width));
    }
    await p.setViewportSize({width:1440,height:900});
    await enabled.click();await unified.waitFor();assert.equal(await native.count(),0);
    assert.deepEqual(await p.locator('.rt-sb').evaluate(el=>['.rt-sb-heading','.rt-sb-navrow','.rt-sb-meta','.rt-sb-prow','.rt-sb-row','.rt-sb-foot .rt-sb-navrow'].map(s=>getComputedStyle(el.querySelector(s)).fontSize)),['15px','13px','12px','13px','13px','13px']);
    const slider=p.locator('.rt-sidebar input[type=range][aria-label="Font size"]');
    assert.equal(await slider.inputValue(),'13');
    for(const [key,n] of [['Home',11],['End',16],['ArrowLeft',15]]){
      await slider.press(key);
      assert.equal(await slider.inputValue(),String(n));
      assert.deepEqual(await p.locator('.rt-sb').evaluate(el=>['.rt-sb-heading','.rt-sb-navrow','.rt-sb-meta','.rt-sb-prow','.rt-sb-row','.rt-sb-foot .rt-sb-navrow'].map(s=>getComputedStyle(el.querySelector(s)).fontSize)),[n+2,n,n-1,n,n,n].map(x=>x+'px'));
    }
    await p.locator('.rt-foot .primary').click();
    await slider.press('Home');
    await p.getByRole('button',{name:'Discard',exact:true}).click();
    assert.equal(await slider.inputValue(),'15');
  }finally{await close()}
});
