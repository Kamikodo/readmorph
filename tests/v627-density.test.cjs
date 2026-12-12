'use strict';
const {test}=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const src=p=>fs.readFileSync(path.join(__dirname,'../src',p+'.js'),'utf8');
const model=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','theme-css'].map(src).join('\n');
const api=Function(model+'\nreturn {preset,makeTheme,themeNames,contrast,blend};')();
let launch,skip=false,hermes;
try{
  ({launch}=require('./polish-visual-host.cjs'));
  const dir=path.join(require('node:os').homedir(),'.hermes/hermes-agent/apps/desktop/dist/assets');
  hermes=fs.readFileSync(path.join(dir,fs.readdirSync(dir).find(f=>/^main-.*\.css$/.test(f))),'utf8');
  for(const file of fs.readdirSync(dir).filter(f=>/^(agent-settings|artifacts|routines|sdk|settings-card)-.*\.css$/.test(f)))hermes+='\n'+fs.readFileSync(path.join(dir,file),'utf8');
  if(!fs.existsSync('/Applications/Google Chrome.app'))skip='Chrome unavailable';
}catch(e){skip=e.message.split('\n')[0]}
const markup=`
  <section data-page-surface>
    <div class="portal-page-header-title"><h1 id="title">Connections</h1>
    <button data-size="default" data-variant="secondary" id="action">Create agent</button></div>
    <div data-slot="search-field" data-variant="box" id="search"><input placeholder="Search"></div>
    <div class="agent-directory-grid"><button class="agent-directory-card"><span style="width:50px;height:50px" id="orb" class="portal-agent-orb"></span>Hermes</button></div>
    <div class="conn-app-row"><div id="tile" class="conn-logo-tile"></div>Connected</div>
    <div class="settings-home" id="home"><button class="settings-home-search" id="homeSearch">Search</button></div>
    <div data-slot="segmented-control" id="segments"><button>All</button></div>
    <div class="global-settings-card"><button class="global-settings-link-row settings-home-row" id="settings"><span class="global-settings-link-row-text"><span class="global-settings-link-row-title">Appearance</span><span class="global-settings-link-row-description" id="description">Light and dark modes</span></span></button></div>
    <div class="inbox-body"><ul><li><button id="inbox">Updates</button></li></ul></div>
    <div id="library" class="library-grid"><div class="library-card">Image</div></div>
    <button id="routine" class="routines-row">Routine</button>
    <article data-catalog-card data-catalog-variant="hero" id="hero"><div class="catalog-card-copy"><button><span class="catalog-card-title" id="feature">Hermes Memory Wiki</span></button></div></article>
  </section>
  <div data-slot="context-menu-content"><div data-slot="context-menu-item" id="item"><svg id="icon" width="16" height="16"></svg>New chat</div>
    <div data-slot="context-menu-checkbox-item" data-state="checked">Workspace<span id="check"></span></div></div>
  <div data-slot="dropdown-menu-item" id="drop">Settings</div>
  <div data-slot="dialog-content"><h2 data-slot="dialog-title" id="dialog">Add section</h2><div data-slot="dialog-footer"><button data-variant="ghost" data-size="default" id="cancel">Cancel</button></div></div>
  <div role="dialog" class="hermes-floating-surface"><div cmdk-root><div data-slot="command-input-wrapper"><input cmdk-input id="cmd"></div></div></div>
  <section data-page-surface><div class="rt-panel"><h1 id="editor">Editor</h1></div></section>
  <div class="portal-sidebar"><div data-slot="search-field" data-variant="box" id="side"></div></div>
  <div data-chat-surface><h1 id="chat">Chat</h1></div>`;
test('Portal density: both themes, narrow and wide, restores native sizes',{skip},async()=>{
  const b=await launch();
  try {
    const p=await b.newPage({offline:true});
    const css=api.makeTheme(api.preset('Clarity'),'okuma-temasi-a').customCSS;
    for(const mode of ['dark','light'])for(const width of [560,1440]){
      await p.setViewportSize({width,height:900});
      await p.setContent(`<!doctype html><html data-shell="portal" class="${mode}"><style>${hermes}</style><style>${css}</style><body>${markup}</body></html>`);
      const measure=theme=>p.evaluate(theme=>{
        document.documentElement.dataset.hermesTheme=theme;
        const sizes={};
        for(const [prop,ids] of Object.entries({fontSize:'description title feature item cmd dialog editor chat',width:'tile orb icon check',minHeight:'segments cancel action search drop side hero',paddingTop:'routine inbox settings',gap:'library home',height:'homeSearch'})){
          for(const id of ids.split(' '))sizes[id]=getComputedStyle(document.getElementById(id))[prop];
        }
        return sizes;
      },theme);
      const off=await measure('native'),on=await measure('okuma-temasi-a');
      A.deepEqual(await measure('native'),off);
      A.deepEqual(on,{description:'12px',segments:'32px',cancel:'32px',home:'26px',homeSearch:'32px',title:'28px',feature:'24px',item:'13px',cmd:'13px',dialog:'22px',editor:off.editor,chat:off.chat,
        tile:'40px',orb:'40px',icon:'14px',check:'14px',action:'32px',search:'32px',drop:'30px',side:off.side,hero:'172px',
        routine:'8px',inbox:'9px',settings:'8px',library:'12px'});
    }
  }finally{await b.close()}
});

test('Name & color fits all eight swatches, leaves sibling sheets alone and restores native layout',{skip},async()=>{
  const b=await launch();
  try{
    const p=await b.newPage({offline:true});
    const css=api.makeTheme(api.preset('Clarity'),'okuma-temasi-a').customCSS;
    for(const mode of ['light','dark']){
      await p.setContent(`<!doctype html><html data-shell="portal" class="${mode}"><style>${hermes}</style><style>${css}</style>
        <section data-page-surface class="agent-sheet"><header class="agent-sheet-header"><h1 class="agent-sheet-title">Name &amp; color</h1></header>
        <div class="agent-sheet-body"><section class="agent-sheet-card agent-name-color-card">
        <div class="agent-name-row">Hermes</div><div class="agent-sheet-swatches">
        ${Array.from({length:8},(_,i)=>'<button class="agent-sheet-swatch" '+(i?'':'data-selected')+'></button>').join('')}
        </div></section></div></section><section class="agent-sheet" data-page-surface id="other"></section>`);
      for(const width of [320,416,417,560,1440,1800]){
        await p.setViewportSize({width,height:700});
        const measure=theme=>p.evaluate(theme=>{
          document.documentElement.dataset.hermesTheme=theme;
          const sheet=document.querySelector('.agent-sheet'),card=sheet.querySelector('section');
          const rect=card.getBoundingClientRect(),buttons=[...sheet.querySelectorAll('button')];
          const boxes=buttons.map(e=>e.getBoundingClientRect());
          return {width:sheet.offsetWidth,other:document.querySelector('#other').offsetWidth,
            title:getComputedStyle(sheet.querySelector('h1')).fontSize,rows:new Set(boxes.map(r=>r.y)).size,
            fits:boxes.every(r=>r.width===32&&r.height===32&&r.left>=rect.left+4&&r.right<=rect.right-4),
            outline:getComputedStyle(buttons[0]).outlineWidth};
        },theme);
        const off=await measure('native'),on=await measure('okuma-temasi-a');
        A.deepEqual(on,{width:Math.min(width,448),other:off.other,title:'22px',rows:width<=416?2:1,fits:true,outline:'2px'});
        A.deepEqual(await measure('native'),off);
      }
    }
  }finally{await b.close()}
});
