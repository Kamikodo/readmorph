'use strict';
// V6.12.2: the compact status bar's context readout (Kamikodo). Hermes' own compiled stylesheet and markup written with its class
// names and structure (app/shell/statusbar-controls.tsx content, context-usage-panel.tsx ContextMeterDetail): no compression (bar
// text only), no detail at all, 1 and 12345 compressions, beside the cache-hit readout; wide and narrow bar. The token count and
// the layers icon + count must both show and be told apart; the bar and percent never show, yet stay in the button's name.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.join(__dirname,'..');
const files=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','addons/unified-shell','theme-css'];
const api=Function(files.map(f=>fs.readFileSync(path.join(root,'src',f+'.js'),'utf8')).join('\n')+'\nreturn {preset,makeTheme,appLayoutCSS};')();
let launch,skip=false,hermesCSS;
try{({launch}=require('./polish-visual-host.cjs'));const dir=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/dist/assets'),f=fs.readdirSync(dir).find(n=>/^main-.*\.css$/.test(n));
  if(!f)throw Error('no compiled Hermes CSS');hermesCSS=fs.readFileSync(path.join(dir,f),'utf8');if(!fs.existsSync('/Applications/Google Chrome.app'))throw Error('Chrome');}
catch(e){skip='needs Chrome, Playwright and Hermes\' compiled CSS: '+String(e.message).split('\n')[0];}

const BAR='\u2588\u2588\u2591\u2591\u2591 42%';
const detail=n=>n==null?'':n===0?`<span class="truncate text-muted-foreground/80">${BAR}</span>`:
  `<span class="truncate text-muted-foreground/80"><span class="inline-flex items-center gap-1.5">${BAR}<span class="inline-flex items-center gap-0.5 tabular-nums" data-testid="context-meter-compressions"><i aria-hidden="true" class="codicon codicon-layers" style="font-size:0.6875rem"></i>${n}</span></span></span>`;
const chip=(id,n)=>`<div data-slot="portal-status-bar-chip" data-status-item="context-usage"><button aria-haspopup="menu" class="inline-flex h-full items-center gap-1 px-1.5 text-[0.6875rem] text-(--ui-text-tertiary)" id="${id}" type="button"><span class="truncate">12.3k</span>${detail(n)}</button></div>`;
const cases=[['none',null],['zero',0],['one',1],['many',12345]];
const page=(width)=>`<div data-slot="portal-status-bar" data-open="" style="width:${width}px"><div data-slot="portal-status-bar-items">
 <div data-slot="portal-status-bar-chip" data-status-item="prompt-cache"><button class="inline-flex h-full items-center gap-1 px-1.5 text-[0.6875rem]" id="cache" type="button"><span class="truncate">87% cache</span></button></div>
 ${cases.map(([id,n])=>chip(id,n)).join('\n ')}</div></div>`;

test('V6.12.2 context readout: token count, and the compression icon and count when there are any',{skip},async()=>{
  const d=api.preset('Clarity'),theme=api.makeTheme({...d,unified:{}},'okuma-temasi-a').customCSS;
  A.ok(!/context-meter-compressions|data-testid/.test(theme),'no new markup hook named');
  const browser=await launch();
  try{const p=await browser.newPage();
    for(const width of [900,420]){
      await p.setContent(`<!doctype html><html data-shell="portal" data-hermes-theme="okuma-temasi-a" class="dark" style="--theme-foreground:${d.dark.text}"><head><style>${hermesCSS}</style><style>${theme}</style></head><body>${page(width)}</body></html>`);
      const m=await p.evaluate(()=>{const R=e=>e.getBoundingClientRect(),out={};
        for(const id of ['none','zero','one','many']){const b=document.getElementById(id),[label,det]=b.children,count=det?.querySelector(':scope > span > span'),icon=count?.querySelector('.codicon');
          const vis=e=>{const r=R(e);return r.width>1&&r.height>1};
          out[id]={label:[vis(label),getComputedStyle(label).fontSize],detail:det?Math.round(R(det).width):null,
            count:count?{vis:vis(count),size:getComputedStyle(count).fontSize,fits:count.scrollWidth<=count.clientWidth+1&&R(count).right<=R(b).right+0.5,text:count.textContent,
              icon:Math.round(R(icon).width),gap:Math.round(R(icon).left-R(label).right),hit:(()=>{const r=R(count),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!e&&b.contains(e)})()}:null,
            barShown:det?(!count?R(det).width>1:(()=>{const t=document.createRange();const n=[...(count?count.parentElement:det).childNodes].find(x=>x.nodeType===3);t.selectNodeContents(n);const r=t.getBoundingClientRect();return r.width>1})()):false};}
        out.cache=[R(document.getElementById('cache')).width>10,getComputedStyle(document.getElementById('cache')).fontSize];return out;});
      const w=String(width);
      // No detail, and no compression: Hermes' own behavior (token count only; nothing drawn in place of a count).
      A.deepEqual(m.none,{label:[true,'11px'],detail:null,count:null,barShown:false},w);
      A.deepEqual({...m.zero,detail:m.zero.detail<=1},{label:[true,'11px'],detail:true,count:null,barShown:false},w);
      // With compressions: the layers icon (12px) and the count at the readout's 11px, apart from the token count, inside the button.
      for(const [id,n] of [['one','1'],['many','12345']]){const c=m[id];
        A.deepEqual({label:c.label,bar:c.barShown,vis:c.count.vis,size:c.count.size,fits:c.count.fits,text:c.count.text,icon:c.count.icon,hit:c.count.hit},
          {label:[true,'11px'],bar:false,vis:true,size:'11px',fits:true,text:n,icon:12,hit:true},id+' '+w);
        A.ok(c.count.gap>=4&&c.count.gap<=8,id+' gap '+c.count.gap);}
      A.deepEqual(m.cache,[true,'11px'],'cache-hit readout untouched');
      // The button's name still has the percent and the count (nothing removed from the accessibility tree).
      for(const [id,re] of [['zero',/12\.3k.*42%/],['one',/12\.3k.*42%.*1/],['many',/12\.3k.*42%.*12345/]])
        A.match(await p.locator('#'+id).evaluate(e=>e.textContent),re);
      A.equal(await p.getByRole('button',{name:/42%.*12345/}).count(),1);
    }
  }finally{await browser.close();}
});
