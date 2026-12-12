'use strict';
// V6.12.2: the compact status bar's context readout (Kamikodo). Hermes' own compiled stylesheet and markup written with its class
// names and structure (app/shell/statusbar-controls.tsx content, context-usage-panel.tsx ContextMeterDetail): no compression (bar
// text only), no detail at all, 1, 2, 3 and 12345 compressions, beside the cache-hit readout; wide and narrow bar. The token count and
// the layers icon + count must both show and be told apart; the bar and percent must remain visible and accessible.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.join(__dirname,'..');
const files=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','addons/unified-shell','theme-css'];
const api=Function(files.map(f=>fs.readFileSync(path.join(root,'src',f+'.js'),'utf8')).join('\n')+'\nreturn {preset,makeTheme,appLayoutCSS};')();
let launch,skip=false,hermesCSS;
try{({launch}=require('./polish-visual-host.cjs'));const dir=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/dist/assets'),f=fs.readdirSync(dir).find(n=>/^main-.*\.css$/.test(n));
  if(!f)throw Error('no compiled Hermes CSS');hermesCSS=fs.readFileSync(path.join(dir,f),'utf8');if(!fs.existsSync('/Applications/Google Chrome.app'))throw Error('Chrome');}
catch(e){skip='needs Chrome, Playwright and Hermes\' compiled CSS: '+String(e.message).split('\n')[0];}

const BAR='[████░░░░░░] 42%';
const detail=n=>n==null?'':n===0?`<span class="truncate text-muted-foreground/80">${BAR}</span>`:
  `<span class="truncate text-muted-foreground/80"><span class="inline-flex items-center gap-1.5">${BAR}<span class="inline-flex items-center gap-0.5 tabular-nums" data-testid="context-meter-compressions"><i aria-hidden="true" class="codicon codicon-layers" style="font-size:0.6875rem"></i>${n}</span></span></span>`;
const chip=(id,n)=>`<div data-slot="portal-status-bar-chip" data-status-item="context-usage"><button aria-haspopup="menu" class="inline-flex h-full items-center gap-1 px-1.5 text-[0.6875rem] text-(--ui-text-tertiary)" id="${id}" type="button"><span class="truncate">185.2k/1M</span>${detail(n)}</button></div>`;
const cases=[['none',null],['zero',0],['one',1],['two',2],['three',3],['many',12345]];
const page=(width,id,n)=>`<div data-slot="portal-status-bar" data-open="" style="width:${width}px"><div data-slot="portal-status-bar-items">
 <div data-slot="portal-status-bar-chip" data-status-item="prompt-cache"><button class="inline-flex h-full items-center gap-1 px-1.5 text-[0.6875rem]" id="cache" type="button"><span class="truncate">87% cache</span></button></div>
 ${chip(id,n)}</div></div>`;

test('V6.12.2 context readout: token count, and the compression icon and count when there are any',{skip},async()=>{
  const d=api.preset('Clarity'),theme=api.makeTheme({...d,unified:{}},'okuma-temasi-a').customCSS;
  A.ok(!/context-meter-compressions|data-testid/.test(theme),'no new markup hook named');
  const browser=await launch();
  try{const p=await browser.newPage();
    for(const width of [900,420])for(const [id,n] of cases){
      await p.setViewportSize({width:Math.max(width,1024),height:720});
      await p.setContent(`<!doctype html><html data-shell="portal" data-hermes-theme="okuma-temasi-a" class="dark" style="--theme-foreground:${d.dark.text}"><head><style>${hermesCSS}</style><style>${theme}</style></head><body>${page(width,id,n)}</body></html>`);
      const button=p.locator('#'+id),label=id+' at '+width;
      const state=await button.evaluate(b=>{
        const [tokens,detail]=b.children,count=detail?.querySelector(':scope > span > span'),icon=count?.querySelector('.codicon');
        const rect=e=>e.getBoundingClientRect();
        const visible=e=>rect(e).width>1&&rect(e).height>1&&rect(e).right<=innerWidth&&rect(e).left>=0;
        const range=document.createRange();
        if(detail)range.selectNodeContents((count?.parentElement??detail).firstChild);
        const bar=range.getBoundingClientRect();
        return {
          tokens:visible(tokens)&&tokens.scrollWidth<=tokens.clientWidth+1,
          bar:!!detail&&visible(detail)&&bar.width>30&&bar.height>1&&bar.right<=rect(b).right+1&&detail.scrollWidth<=detail.clientWidth+1,
          icon:icon&&visible(icon)?Math.round(rect(icon).width):null,
          count:count&&visible(count)?count.textContent:null,
          gap:icon?rect(icon).left-bar.right:null,
          hit:!count||b.contains(document.elementFromPoint(rect(count).left+2,rect(count).top+5)),
          cache:getComputedStyle(document.getElementById('cache')).fontSize
        };
      });
      A.equal(state.tokens,true,label);
      A.equal(state.bar,n!==null,label);
      A.equal(state.icon,n?12:null,label);
      A.equal(state.count,n?String(n):null,label);
      if(n)A.ok(state.gap>=4&&state.gap<=8,label+' gap '+state.gap);
      A.equal(state.hit,true,label);
      A.equal(state.cache,'11px',label);
      const name='185.2k/1M'+(n===null?'':' '+BAR)+(n?' '+n:'');
      A.equal(await p.getByRole('button',{name,exact:true}).count(),1,label);
    }
  }finally{await browser.close();}
});

test('Portal gauge tracks the displayed percentage, remounts and restores the native chip',{skip},async t=>{
  const browser=await launch();t.after(()=>browser.close());
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  p.setDefaultTimeout(4000);
  const theme=api.makeTheme({...api.preset('Clarity'),unified:{}},'okuma-temasi-a').customCSS;
  await p.setContent(`<html data-shell="portal" data-hermes-theme="okuma-temasi-a" class="dark"><head><style>${hermesCSS}</style><style>${theme}</style></head><body></body></html>`);
  await p.evaluate(code=>{
    window.stopGauge=Function('panelLocale',code+';return attachCompressionMeter')(()=> 'en')(
      {state:{focusedStoredSessionId:{get:()=>null},focusedUsage:{get:()=>({compressions:5})}}},{rest:()=>{}});
  },fs.readFileSync(path.join(root,'src/addons/compression-meter.js'),'utf8'));
  for(const width of [1280,420]){
    await p.setViewportSize({width,height:800});
    await p.evaluate(html=>document.body.innerHTML=html,width===420?chip('meter',5):page(width,'meter',5));
    const meter=p.locator('#meter[data-rm-count="5"]');
    await meter.waitFor();
    A.equal(await meter.getAttribute('title'),'5 compressions');
    for(const n of [0,7,69,70,89,90,100]){
      const state=await meter.evaluate(async(b,n)=>{
        const el=b.children[1];
        el.firstElementChild.firstChild.nodeValue='[█░░░░░░░░░] ~'+n+'%';
        await Promise.resolve();
        const bar=getComputedStyle(el,'::before');
        return [bar.width,bar.height,bar.backgroundImage,el.dataset.rmPercent,getComputedStyle(b,'::after').content,
          b.children[0].scrollWidth<=b.children[0].clientWidth+1,b.getBoundingClientRect().right<=innerWidth+1];
      },n);
      A.deepEqual(state.slice(0,2),[width===420?'28px':'64px','4px']);
      A.ok(state[2].includes(n>=90?'238, 130, 130':n>=70?'237, 184, 103':'159, 190, 235'),state[2]);
      A.ok(state[4].startsWith('"×5"'));A.ok(state[2].includes(n+'%'));
      A.equal(state[3],'~'+n+'%');A.deepEqual(state.slice(5),[true,true]);
    }
    await meter.evaluate(b=>b.children[1].textContent='[░░░░░░░░░░] 0%');
    A.equal(await p.locator('#meter').getAttribute('data-rm-count'),null);
  }
  await p.evaluate(()=>stopGauge());
  A.equal(await p.locator('[data-rm-meter],[data-rm-percent],#okuma-temasi-compressions').count(),0);
});
