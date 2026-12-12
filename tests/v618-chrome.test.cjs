'use strict';
const {test}=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const src=p=>fs.readFileSync(path.join(__dirname,'../src',p+'.js'),'utf8');
const model=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','theme-css'].map(src).join('\n');
const api=Function(model+'\nreturn {preset,makeTheme,themeNames,contrast,blend};')();

const css=(family,on)=>api.makeTheme({...api.preset(family),unified:{uiOverview:on}},'okuma-temasi-a').customCSS;
test('Compact Overview items only in the active portal theme, independently of unified navigation',()=>{
  for(const family of api.themeNames){
    A.doesNotMatch(css(family,false),/portal-overview-row-meta|portal-overview-card/);
    const active=css(family,true);
    A.match(active,/^@scope \(:root\[data-hermes-theme="okuma-temasi-a"\]\)/);
    A.match(active,/button\.portal-overview-row > \.portal-overview-row-meta/);
    if(family!=='Clarity')A.doesNotMatch(active,/--rt-composer-focus/);
  }
});
test('Kamikodo focus is softer than 55% and keeps 3:1 against both surfaces',()=>{
  const d=api.preset('Clarity');
  for(const p of [d.dark,d.light]){
    const pct=Number(css('Clarity',true).match(new RegExp('--portal-skin-window: '+p.bg+';[^}]+--rt-composer-focus: (\\d+)%'))[1]);
    A.ok(pct<55);
    for(const bg of [p.bg,p.surface])A.ok(api.contrast(api.blend(p.text,bg,pct/100),bg)>=3);
  }
});
let launch,skip=false,hermes;
try{
  ({launch}=require('./polish-visual-host.cjs'));
  const dir=path.join(require('node:os').homedir(),'.hermes/hermes-agent/apps/desktop/dist/assets');
  hermes=fs.readFileSync(path.join(dir,fs.readdirSync(dir).find(f=>/^main-.*\.css$/.test(f))),'utf8');
  if(!fs.existsSync('/Applications/Google Chrome.app'))skip='Chrome unavailable';
}catch(e){skip=e.message.split('\n')[0]}
test('Chrome + Hermes CSS in dark and light: file, member status, focus, native restoration',{skip},async()=>{
  const browser=await launch();
  try{
    const page=await browser.newPage({offline:true});
    for(const side of ['dark','light']){
      const p=api.preset('Clarity')[side];
      await page.setContent(`<!doctype html><html data-shell="portal" class="${side}" style="--theme-background-seed:${p.bg};--ui-base:${p.text};--theme-foreground:${p.text}">
        <style>${hermes}</style><style>${css('Clarity',true)}</style><style>${css('Clarity',false).replace('okuma-temasi-a','okuma-temasi-b')}</style>
        <div class="portal-overview" style="width:240px"><section class="portal-overview-section" data-section="items">
        <h3 class="portal-overview-section-label"><span class="portal-overview-section-title" id="heading">Items</span></h3>
        <div><button class="portal-overview-filter-chip" id="filter">Files <span id="count">35</span></button></div>
        <div class="portal-overview-card" id="card">
        <button class="portal-overview-row" id="file"><span class="portal-overview-row-title" id="title">Example</span>
        <span class="portal-overview-row-meta" id="ext">a-very-long-domain.example.com</span></button>
        <div class="portal-overview-row portal-overview-member-row"><span class="portal-overview-row-meta" data-status-tone="working" id="member">Working</span></div>
        </div></section></div><div data-portal-composer><div data-slot="composer-surface" id="surface"><input>
        <div class="portal-composer-voice"><button class="portal-composer-mic" style="width:28px;height:28px" id="mic"></button>
        <button class="portal-composer-voice-toggle" id="toggle"></button></div></div></div></html>`);
      await page.focus('input');
      const state=name=>page.evaluate(name=>{
        document.documentElement.dataset.hermesTheme=name;
        const s=id=>getComputedStyle(document.getElementById(id));
        const rect=id=>document.getElementById(id).getBoundingClientRect();
        return {gap:s('file').columnGap,heading:s('heading').fontWeight,count:s('count').fontVariantNumeric,
          filter:rect('filter').height,title:rect('title').width,meta:rect('ext').width,
          toggle:[rect('toggle').width,rect('toggle').height,rect('toggle').left-rect('mic').right],card:s('card').backgroundColor,ext:s('ext').fontSize,member:[s('member').fontSize,s('member').color],focus:s('surface').borderColor};
      },name);
      const off=await state('native'),regular=await state('okuma-temasi-b'),on=await state('okuma-temasi-a');
      A.equal(on.gap,'8px'); A.equal(on.heading,'500'); A.equal(on.count,'tabular-nums');
      A.ok(on.filter>=24 && on.title>on.meta); A.ok(on.toggle[0]>=24 && on.toggle[1]>=24 && on.toggle[2]>=0,JSON.stringify(on));
      A.equal(on.ext,'11px'); A.deepEqual(on.member,regular.member); A.notEqual(on.card,regular.card);
      A.match(on.focus,/0\.(44|52)\)/);
      A.deepEqual(await state('native'),off);
    }
  }finally{await browser.close()}
});
