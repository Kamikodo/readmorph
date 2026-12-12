'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {host, launch} = require('./polish-visual-host.cjs');
const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
const dist = path.join(os.homedir(), '.hermes/hermes-agent/apps/desktop/dist/assets');
const sheet = fs.readdirSync(dist).find(f => /^main-.*\.css$/.test(f));
const source = ['sidebar-v6','unified-shell'].map(f => read('src/addons/'+f+'.js')).join('\n');
const routes = ['/profiles','/capabilities','/artifacts','/cron','/connections','/inbox','/settings?tab=plugins'];
for (const scheme of ['dark','light']) test('Unified active page and sidebar type / '+scheme, async t => {
  const browser = await launch(); t.after(() => browser.close());
  const {p,close} = await host(read('desktop/plugin.js'))(browser,{scheme});
  try {
    await p.addStyleTag({content:fs.readFileSync(path.join(dist,sheet),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none')});
    await p.evaluate(async ({source,routes,scheme}) => {
      const {React,DOM} = await import('/runtime.js');
      const U = Function(source+'\nreturn unifiedShell')();
      const root = document.documentElement;
      root.dataset.shell='portal'; root.dataset.sessionsDocked=''; root.classList.toggle('dark',scheme==='dark');
      document.body.insertAdjacentHTML('afterbegin',`<div id="mount"></div><div data-zone-pane="sessions"><aside class="portal-sidebar" style="width:272px">
        <div class="portal-sidebar-content flex flex-col"><div class="portal-new-session" data-slot="new-session-split"><button class="portal-new-session-main flex"><svg class="portal-new-session-icon"></svg><span class="portal-new-session-label">New chat</span></button></div>
        <span class="portal-session-title">Example</span><span class="portal-session-meta">3h</span></div></aside></div>`);
      const container=document.querySelector('#mount');
      const pane=container.nextElementSibling;
      const mount=DOM.createRoot(container);
      const navigate=route=>history.pushState(null,'','#'+route);
      const ctx={register:c=>{mount.render(React.createElement(React.Fragment,null,c.render(),React.createElement('div',{dangerouslySetInnerHTML:{__html:pane.outerHTML}})));pane.remove();return ()=>mount.unmount()},
        runAction:id=>navigate(routes[['nav.profiles','nav.capabilities','nav.artifacts','nav.cron'].indexOf(id)])};
      window.shell=U.create({ctx,navigate,h:React.createElement,hooks:React,sheetId:'test',areas:{permanent:'titleBar.left'},tr:()=>false});
      shell.apply({uiUnified:true});
    },{source,routes,scheme});
    const rows=p.locator('.rm-nav-b');
    await rows.first().waitFor();
    const check=async index=>{
      await p.waitForFunction(i=>[...document.querySelectorAll('.rm-nav-b')].every((e,j)=>e.matches('[aria-current="page"]')===(i===j)),index);
      assert.equal(await p.locator('.rm-nav-b[aria-current="page"]').count(),index<0?0:1);
    };
    assert.equal(await rows.count(),7); await check(6); // host opens Settings > Plugins
    const profile=p.locator('[data-rm-nav-row="profile-shortcut"]');
    assert.equal(await profile.isVisible(),false);
    await p.evaluate(()=>{
      const slot=document.createElement('div');slot.className='portal-agent-header-slot';
      const button=document.createElement('button');button.dataset.rmNavRow='profile';
      button.onclick=()=>history.pushState(null,'','#/kullanim-takvimi-profile');
      slot.append(button);document.querySelector('.portal-sidebar-content').append(slot);
    });
    assert.equal(await p.locator('[data-rm-nav-row="profile"]').isVisible(),false);
    assert.equal(await profile.evaluate(el=>el.parentElement.firstElementChild===el && el.nextElementSibling.textContent==='Agents'),true);
    const columns=await p.evaluate(()=>['.portal-new-session-main','[data-rm-nav-row="profile-shortcut"]','.rm-nav-b'].map(s=>{
      const row=document.querySelector(s);
      return ['svg','span'].map(child=>row.querySelector(child).getBoundingClientRect().x);
    }));
    assert.deepEqual(columns[0],columns[1]);
    assert.deepEqual(columns[0],columns[2]);
    await profile.click();await check(-1);
    assert.equal(await profile.getAttribute('aria-current'),'page');
    await rows.first().click();await check(0);
    assert.equal(await profile.getAttribute('aria-current'),null);
    await p.evaluate(()=>{
      const style=document.createElement('style');
      style.id='kullanim-takvimi-unified-row';
      document.head.append(style);
      document.querySelector('.portal-agent-header-slot').remove();
      document.querySelector('.portal-sidebar').insertAdjacentHTML('beforeend',
        '<div data-tone="online"><button class="portal-machine-status"><span class="portal-status-value">Connected</span></button></div>');
    });
    const status=p.locator('.portal-status-value');
    assert.equal(await status.isVisible(),false);
    for(const tone of ['offline','pending']){
      await status.evaluate((el,t)=>el.parentElement.parentElement.dataset.tone=t,tone);
      assert.equal(await status.isVisible(),true);
    }
    await profile.click();await check(-1);
    assert.equal(new URL(p.url()).hash,'#/kullanim-takvimi-profile');
    await p.locator('#kullanim-takvimi-unified-row').evaluate(el=>el.remove());
    assert.equal(await profile.isVisible(),false);
    for (let i=0;i<routes.length;i++){
      await rows.nth(i).click();
      assert.equal(new URL(p.url()).hash,'#'+routes[i]); await check(i);
    }
    await p.goBack(); await check(5);
    await p.evaluate(()=>history.replaceState(null,'','#/settings?agentProfile=default')); await check(0);
    await p.mouse.move(800,500);
    const sizes=()=>p.evaluate(()=>['.portal-new-session button','.rm-nav-b','.portal-session-title','.portal-session-meta'].map(s=>getComputedStyle(document.querySelector(s)).fontSize));
    assert.deepEqual(await sizes(),['13px','13px','13px','12px']);
    const custom=await p.addStyleTag({content:':root {--rm-sb-text: 1rem; --rm-sb-small: 0.9375rem}'});
    assert.deepEqual(await sizes(),['16px','16px','16px','15px']);
    await custom.evaluate(el=>el.remove());
    const metrics=await rows.evaluateAll(nodes=>nodes.map(el=>{
      const rect=node=>node.getBoundingClientRect(), style=getComputedStyle(el);
      return [rect(el).top-rect(nodes[0]).top,rect(el).height,rect(el.querySelector('span')).left-rect(el.querySelector('svg')).right,style.borderRadius];
    }));
    assert.deepEqual(metrics,Array.from({length:7},(_,i)=>[31*i,30,8,'9px']));
    // Both Hermes' native gap and Readmorph's themed gap must yield the same first interval.
    for (const gap of ['12px','8px']) {
      const first=await p.evaluate(gap=>{
        const column=document.querySelector('.portal-sidebar-content');
        column.style.setProperty('--portal-sidebar-actions-gap',gap);
        const box=sel=>column.querySelector(sel).getBoundingClientRect();
        const start=box('.portal-new-session'), button=box('.portal-new-session-main'), agents=box('.rm-nav-b');
        return [start.height,button.height,agents.top-start.bottom,agents.top-start.top];
      },gap);
      assert.deepEqual(first,[30,30,1,31]);
    }
    const ink=await rows.evaluateAll(nodes=>nodes.slice(0,2).map(el=>getComputedStyle(el).color));
    assert.notEqual(ink[0],ink[1]);
    const bg=s=>p.locator(s).first().evaluate(e=>getComputedStyle(e).backgroundColor);
    assert.equal(await bg('.portal-new-session'),'rgba(0, 0, 0, 0)');
    assert.notEqual(await bg('.rm-nav-b[aria-current]'),await bg('.rm-nav-b:not([aria-current])'));
    await p.evaluate(()=>history.pushState(null,'','#/settings')); await check(-1);
    await p.evaluate(()=>history.pushState(null,'','#/example-chat')); await check(-1);
    await p.locator('.portal-sidebar-content').evaluate(el=>el.insertAdjacentHTML('beforeend',`
      <div class="portal-project-item"><button class="portal-project-row" aria-expanded="true"><span class="portal-project-name">Project</span><svg class="portal-project-chevron"></svg></button>
        <div class="portal-project-actions"><button style="width:28px">+</button><button style="width:28px">…</button></div></div>
      <div class="portal-project-chats"><div class="portal-session-item" data-actions><button class="portal-session-row"><span class="portal-session-title">Example chat</span><span class="portal-session-meta"><time>3h</time></span></button><button class="portal-row-action">…</button></div></div>`));
    assert.equal(await p.locator('.portal-project-chats').evaluate(el=>getComputedStyle(el,'::before').content),'none');
    for(const [row,detail,actions] of [['.portal-project-row','.portal-project-chevron','.portal-project-actions'],['.portal-session-row','.portal-session-meta time','.portal-row-action']]){
      const opacity=()=>p.locator(detail).evaluate(el=>getComputedStyle(el).opacity);
      await p.mouse.move(800,500);await rows.first().focus();assert.equal(await opacity(),'0');
      await p.locator(row).hover();assert.equal(await opacity(),'1');
      const box=await p.locator(detail).boundingBox(), tools=await p.locator(actions).boundingBox();
      assert.ok(box.x+box.width<=tools.x,'metadata clears actions '+detail);
      await p.mouse.move(800,500);await p.locator(row).focus();assert.equal(await opacity(),'1');
    }
    const anchor=p.locator('.portal-new-session');
    await anchor.evaluate(el=>{window.newChat=el;const search=document.createElement('div');search.className='portal-sidebar-search-row';el.replaceWith(search)});
    await p.locator('.portal-sidebar-search-row + .rm-nav').waitFor();
    await p.locator('.portal-sidebar-search-row').evaluate(el=>el.remove());
    await rows.first().waitFor({state:'hidden'});
    await p.locator('.portal-sidebar-content').evaluate(el=>el.prepend(window.newChat));
    await p.locator('.portal-new-session + .rm-nav').waitFor();
    assert.equal(await rows.count(),7);
    await p.evaluate(()=>{
      document.documentElement.dataset.portalStatusBar='';
      const mount=document.querySelector('#mount');
      mount.insertAdjacentHTML('beforebegin','<nav data-slot="global-nav" class="portal-rail"><div class="portal-rail-group portal-rail-foot"><button class="portal-nav-row">Notifications</button><button class="portal-nav-row">Settings</button></div></nav>');
    });
    const reserve=()=>p.locator('.portal-sidebar').evaluate(el=>parseFloat(getComputedStyle(el).paddingBottom));
    assert.equal(await reserve(),88);
    await p.locator('.portal-rail-foot').evaluate(el=>el.firstChild.insertAdjacentHTML('afterend','<button class="portal-nav-row" data-slot="global-nav-update">Update</button>'));
    const occupied=await p.locator('.portal-rail-foot').evaluate(el=>innerHeight-el.getBoundingClientRect().top);
    assert.ok(await reserve()>=occupied,'update stays clear of the chat list');
    await p.locator('[data-slot="global-nav-update"]').evaluate(el=>el.remove());
    assert.equal(await reserve(),88);
    await p.setViewportSize({width:960,height:800}); await rows.first().waitFor({state:'hidden'});
    await p.evaluate(()=>shell.dispose());
  } finally {await close()}
});
