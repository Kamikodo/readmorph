'use strict';
const test = require('node:test'), A = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {launch} = require('./polish-visual-host.cjs');
const dist = path.join(os.homedir(), '.hermes/hermes-agent/apps/desktop/dist/assets');
const sheet = fs.readdirSync(dist).find(f => /^main-.*\.css$/.test(f));
const hostCSS = fs.readFileSync(path.join(dist,sheet),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none');
const source = ['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout',
  'addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','addons/unified-shell','theme-css']
  .map(f=>fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8')).join('\n');
const {sidebarV6:sb,unifiedShell,d} = Function(source+'\nreturn {sidebarV6,unifiedShell,d:preset(themeNames[0])}')();
const row = '<button class="portal-nav-row"><span class="portal-nav-row-icon"><svg class="codicon codicon-plug"></svg></span><span class="portal-nav-row-label">Hermes Market</span></button>';
const chat = meta => `<div class="portal-session-item" data-session-key data-actions><div role="button" tabindex="0" class="portal-session-row">
  <span class="portal-session-title">Long title of the chat that needs every pixel available</span><span class="portal-session-meta">${meta}</span></div></div>`;
for (const unified of [false,true]) test('Hermes expanded rail and trailing ages, unified='+unified, async t=>{
  const browser = await launch(); t.after(()=>browser.close());
  const p = await browser.newPage({offline:true, viewport:{width:1280,height:800}});
  await p.setContent(`<!doctype html><html data-shell="portal" data-sessions-docked ${unified?'data-rm-nav="profiles"':''}>
    <body style="display:flex"><nav data-slot="global-nav" data-expanded="true" data-collapsed="false" class="portal-rail portal-global-nav" style="width:200px;--nav-p:1;--nav-label-opacity:1;--nav-glyph-size:16px;--nav-search-opacity:1">
    <div class="portal-nav-header"><span class="portal-nav-wing-badge"></span><span class="portal-nav-brand">Hermes Agent</span><button class="portal-nav-search-btn"></button></div>
    <div class="portal-rail-group">${row.repeat(2)}</div></nav>
    <aside class="portal-sidebar" style="width:272px"><div class="portal-agent-sessions">
    ${chat('<time>3h</time>')}${chat('<span>Working</span>')}${chat('<span>Hermes</span><span class="portal-session-meta-sep">·</span><time>3h</time>')}
    </div></aside></body></html>`);
  await p.addStyleTag({content:hostCSS});
  const measure = ()=>p.evaluate(()=>{
    const [a,b]=document.querySelectorAll('.portal-nav-row'), brand=document.querySelector('.portal-nav-brand'), icon=document.querySelector('.portal-nav-row-icon');
    return [getComputedStyle(brand).fontSize,brand.scrollWidth<=brand.clientWidth,getComputedStyle(a).fontSize,
      icon.offsetWidth,getComputedStyle(icon,'::before').width,b.offsetTop-a.offsetTop];
  });
  const native = await measure();
  const style=await p.addStyleTag({content:'@scope (:root) {'+sb.css({sbOn:true},d.light,d.dark)+sb.navIcons({sbNavIcons:true})+'}'+unifiedShell.css({uiUnified:unified})});
  if(!unified) A.deepEqual(await measure(),['16px',true,'13px',14,'14px',31]);
  const item = p.locator('.portal-session-row').first();
  const sizes=()=>item.evaluate(el=>[el.firstElementChild.offsetWidth,getComputedStyle(el.querySelector('time')).opacity,getComputedStyle(el.lastElementChild).position]);
  const [wide,opacity,position]=await sizes();
  A.equal(opacity,'0'); A.equal(position,'absolute');
  for(const i of [1,2]) A.notEqual(await p.locator('.portal-session-meta').nth(i).evaluate(el=>getComputedStyle(el).position),'absolute');
  await item.hover({timeout:2500});
  const hovered=await sizes();
  A.equal(hovered[1],'1'); A.ok(wide-hovered[0]>=24);
  await p.mouse.move(900,300); await item.focus(); A.deepEqual(await sizes(),hovered);
  await style.evaluate(el=>el.remove());
  A.deepEqual(await measure(),native);
});
