'use strict';
// V6.14: Hermes' own Settings beside the Unified list. With Hermes' compiled stylesheets (main + the agent-settings chunk) and the
// plugin's Unified CSS, a fixture of Hermes' general Settings markup and of an agent's Overview (classes and data-slots as in
// Hermes' source) gives both one column: the same text edge and card edge, at least the gap from the list's end, at 1100 / 1440 /
// 1800 wide. Without data-rm-settings (a plugin's page) Hermes' own gutter stays. Source checks: which routes keep the list and
// which get data-rm-settings.
const test=require('node:test'),A=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {launch}=require('./polish-visual-host.cjs');
const src=p=>fs.readFileSync(path.join(__dirname,'../src',p+'.js'),'utf8');
const model=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','addons/unified-shell','theme-css'].map(src).join('\n');
const U=Function(model+'\nreturn unifiedShell;')();
const dist=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/dist/assets');
const files=fs.existsSync(dist)?fs.readdirSync(dist):[];
// The built chunks that carry the rules (older builds' chunks can sit beside them).
const has=(re,mark)=>files.find(f=>re.test(f)&&fs.readFileSync(path.join(dist,f),'utf8').includes(mark));
const main=has(/^main-.*\.css$/,'--portal-settings-gutter'),agent=has(/^agent-settings-.*\.css$/,'.page-stage>.agent-page-scroll');
const section=has(/^page-section-.*\.css$/,'.portal-card{');
const skip=!(main&&agent)&&'Hermes desktop dist stylesheets not found';

const surface=inner=>`<div data-overlay-surface="" data-page-surface="" class="fixed z-50 bottom-0 start-(--global-nav-width) end-0 top-0 bg-background"><div class="relative h-full"><div data-glass-raised="" class="relative flex h-full flex-col overflow-hidden"><div class="min-h-0 flex flex-1 flex-col">${inner}</div></div></div></div>`;
const settings=surface(`<div data-slot="overlay-split" class="grid h-full min-h-0 grid-cols-[minmax(0,1fr)]"><main data-slot="overlay-main" class="mx-auto flex w-full flex-1 flex-col overflow-hidden max-w-[75rem] px-0 pb-0">
  <header class="portal-page-header" data-slot="settings-home-heading"><div class="portal-page-header-block"><div class="portal-page-header-title"><h1>Settings</h1></div></div></header>
  <section class="min-h-0 overflow-hidden" data-slot="settings-content"><div class="h-full min-h-0 overflow-y-auto pb-20"><div class="settings-home" data-slot="settings-home">
  <section class="portal-section global-settings-section" data-slot="portal-section"><div class="portal-card global-settings-card" data-slot="portal-card"><button class="global-settings-link-row settings-home-row" data-edge=""><svg class="settings-home-row-icon" viewBox="0 0 16 16"></svg><span class="global-settings-link-row-text"><span class="global-settings-link-row-title">General</span></span></button></div></section>
  </div></div></section></main></div>`);
const agentPage=surface(`<div class="management-panel agent-management page-stage flex h-full min-h-0 flex-col px-4 pb-4"><div class="agent-page-scroll" data-slot="page-scroll">
  <header class="portal-page-header" data-breadcrumb=""><div class="portal-page-header-block"><div class="portal-page-header-title"><h1>Hermes</h1></div></div></header>
  <div class="agent-overview-stack"><section class="portal-section agent-overview-section" data-slot="portal-section"><div class="portal-card agent-overview-card" data-slot="portal-card"><button class="agent-overview-row">Model</button></div></section></div>
  </div></div>`);

test('V6.14 Settings and an agent page share one column beside the list (fixture, 1100 / 1440 / 1800)',{skip},async t=>{
  const css=[main,section,agent].filter(Boolean).map(f=>fs.readFileSync(path.join(dist,f),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none')).join('\n')+'\n'+U.css({uiUnified:true});
  const browser=await launch({scrollbars:true});t.after(()=>browser.close());const p=await browser.newPage();
  const measure=async(html,width,attrs)=>{await p.setViewportSize({width,height:900});
    await p.setContent(`<!doctype html><html data-shell="portal" class="dark" ${attrs} style="--rm-list-end:281px"><head><style>${css}</style></head><body>${html}</body></html>`);
    return p.evaluate(()=>{const x=s=>Math.round(document.querySelector(s).getBoundingClientRect().left),r=s=>Math.round(document.querySelector(s).getBoundingClientRect().right);
      return {surface:x('[data-page-surface]'),h1:x('h1'),card:x('.portal-card'),cardEnd:r('.portal-card'),end:r('[data-page-surface]')}});};
  const on='data-rm-page="" data-rm-overlay="" data-rm-settings=""';
  for(const width of [1100,1440,1800]){
    const s=await measure(settings,width,on),a=await measure(agentPage,width,on);
    A.equal(s.surface,281,'page starts at the list end');A.equal(a.surface,281);
    A.ok(Math.abs(s.h1-a.h1)<=1,`${width}: same text edge ${s.h1} / ${a.h1}`);A.ok(Math.abs(s.card-a.card)<=1,`${width}: same card edge ${s.card} / ${a.card}`);
    A.ok(Math.abs(s.cardEnd-a.cardEnd)<=1,`${width}: same trailing edge ${s.cardEnd} / ${a.cardEnd}`);
    A.ok(Math.abs((s.end-s.cardEnd)-(s.card-281))<=16,`${width}: settings column centred ${JSON.stringify(s)}`);
    A.ok(s.card-281>=24,`${width}: card at least 24px from the list (${s.card-281})`);A.ok(s.h1>=s.card,`${width}: text inside the card`);
    // A plugin's page (no data-rm-settings): Hermes' own gutter and the agent stage's own padding are untouched.
    const sp=await measure(settings,width,'data-rm-page="" data-rm-overlay=""'),ap=await measure(agentPage,width,'data-rm-page="" data-rm-overlay=""');
    const hs=await measure(settings,width,'data-rm-page="" data-rm-overlay="" data-rm-x=""');A.deepEqual(sp,hs);A.equal(ap.surface,281);
  }
  // Narrow: the gap keeps the card off the list (1100 is the closest wide window to the list).
  const n=await measure(agentPage,1030,on);A.ok(n.card-281>=24,'1030: '+JSON.stringify(n));
});

test('V6.14 routes: every Settings page keeps the list; Hermes\' own (no plugin=) gets data-rm-settings; removed on dispose',()=>{
  const s=src('addons/unified-shell');
  A.match(s,/const onPage = \(\) => !!root\.hasAttribute\('data-route-covered'\) && !root\.hasAttribute\('data-rm-native'\) && root\.getAttribute\('data-shell'\) === 'portal'\n\s+&& win\?\.matchMedia\?\.\('\(min-width: 64rem\)'\)\?\.matches !== false;/);
  const m=/const hermesSettings = (hash => \{[^\n]*\});/.exec(s);A.ok(m);const hermes=Function('return '+m[1])();
  for(const h of ['#/settings','#/settings?tab=appearance','#/settings?tab=plugins','#/settings?agentProfile=default&connection=local','#/settings?agentProfile=a%20b&panel=settings&tab=agent%3Ainstructions'])A.equal(hermes(h),true,h);
  for(const h of ['#/settings?tab=plugins&plugin=okuma-temasi%3Aayarlar','#/settings?tab=plugins&plugin=other%3Apage','#/profiles','#/','#/settingsx'])A.equal(hermes(h),false,h);
  A.ok(s.includes("flag('data-rm-settings', overlay && hermesSettings(win?.location?.hash || ''))"));A.ok(s.includes("root?.removeAttribute('data-rm-settings')"));
  // The column CSS names no new Hermes markup hook (only the overlay's surface attributes, <main> and the agent stage's classes).
  const line=U.css({uiUnified:true}).split('\n').find(l=>l.includes('[data-rm-settings]'));A.ok(line);A.doesNotMatch(line,/\[data-(?:slot|tour|sidebar|testid|tree-)/);
});

test('Readmorph breadcrumb keeps 24px above it without changing other plugin pages',{skip},async t=>{
  const browser=await launch();t.after(()=>browser.close());
  const p=await browser.newPage();
  const base=fs.readFileSync(path.join(dist,main),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none');
  const panel=fs.readFileSync(path.join(__dirname,'../src/host-panel.css'),'utf8');
  const markup=surface(`<main data-slot="overlay-main" class="flex h-full flex-col overflow-hidden">
    <header class="portal-page-header" data-breadcrumb><div class="portal-page-header-block">
    <div>Settings › Plugins › Readmorph</div><div class="portal-page-header-title"><h1>Readmorph</h1></div></div></header>
    <section data-slot="settings-content"><div><div id="plugin"></div></div></section></main>`);
  for(const width of [580,1100,1534]){
    await p.setViewportSize({width,height:720});
    await p.setContent(`<!doctype html><html data-shell="portal"><style>${base}</style><body>${markup}</body></html>`);
    const top=()=>p.locator('.portal-page-header').evaluate(e=>e.getBoundingClientRect().top-e.parentElement.getBoundingClientRect().top);
    const native=await top();
    await p.addStyleTag({content:panel});
    A.equal(await top(),native,'other plugins retain native spacing');
    await p.locator('#plugin').evaluate(el=>el.className='rt-panel');
    A.equal(await top(),24,'Readmorph at '+width);
    if(width>=1024) A.equal(await top(),native,'matches Plugins list');
  }
});
