'use strict';
// V6 chat tokens in real Chrome: Hermes' own redesign CSS (tokens, composer, floating menus, timeline, status stack; read from the
// installed Hermes source) plus this plugin's Layout sheet and theme CSS, on a small static portal fixture. Computed values for Kamikodo
// are the catalog's; Velvet (and Kamikodo with a Layout group off) computes exactly what the V6 base build computes.
// This is a fixture, not Hermes' chat: it proves the cascade (tokens, var() hooks, specificity), not Hermes' real markup.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..'),BASE=process.env.RT_V6_BASE||'8cede43',H=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/src');
const files=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','theme-css'];
const build=read=>Function(files.map(read).join('\n')+'\nreturn {preset,makeTheme,appLayoutCSS};')();
let launch,now,base,skip=false;
try{
  ({launch}=require('./polish-visual-host.cjs'));
  now=build(f=>fs.readFileSync(path.join(root,'src',f+'.js'),'utf8'));
  base=build(f=>execFileSync('git',['show',`${BASE}:src/${f}.js`],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']}));
  if(!fs.existsSync('/Applications/Google Chrome.app'))throw Error('Chrome');
}catch(e){skip='needs Chrome, Playwright, the Hermes source and '+BASE+': '+String(e.message).split('\n')[0];}

const hermesCSS=()=>['app/redesign/tokens/raw.css','app/redesign/tokens/color.css','app/redesign/tokens/type.css','app/redesign/tokens/space.css','app/redesign/tokens/shape.css',
  'app/redesign/tokens/bridge.css','app/redesign/tokens/sidebar.css','app/redesign/portal-composer.css','app/redesign/portal-floating.css',
  'components/assistant-ui/thread/timeline.css','components/chat/status-stack.css'].map(f=>fs.readFileSync(path.join(H,f),'utf8')).join('\n');
const body=`<div data-chat-surface><div data-slot="aui_thread-content">
 <div data-slot="aui_assistant-message-content"><div class="aui-md prose"><p id="p1">One</p><ul><li>a</li><li id="li2">b</li></ul>
  <div data-slot="code-card" id="card"><div data-slot="code-card-body"><pre><code>x</code></pre></div></div></div></div>
 <div data-slot="aui_msg-actions"><div class="aui-message-actions-desktop"><button id="act">c</button></div></div>
 <span data-slot="aui_directive-image"><img id="img" alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></span>
</div></div>
<div data-redesigned-composer><div data-slot="composer-status-stack"><div id="stack">Goal done</div></div>
 <div data-portal-composer><div data-slot="composer-surface" id="surface"><div class="portal-composer-tools">
  <button data-testid="model-pill" id="model">Fable 5.2<span class="portal-composer-pill-caret" id="caret">v</span></button><button data-testid="reasoning-pill" id="effort">Med</button></div></div></div></div>
<div data-slot="composer-completion-drawer" id="drawer"><button id="drow">/x</button></div>
<div data-slot="dropdown-menu-content" id="menu"><div data-slot="dropdown-menu-item" id="mitem">Item</div></div>
<div data-slot="popover-content" id="pop">Pop</div>
<div class="thread-timeline-ticks" id="ticks"><div class="thread-timeline-track"><button class="thread-timeline-tick" id="tick"><span data-slot="timeline-bar" id="bar"></span></button></div></div>`;

async function measure(page,api,family,layout,dark){
  const theme=api.makeTheme({...api.preset(family),unified:{}},'okuma-temasi-a').customCSS;
  await page.setContent(`<!doctype html><html data-shell="portal" data-hermes-theme="okuma-temasi-a" class="${dark?'dark':''}" style="--ui-base:${dark?'#ECECEC':'#242424'};--theme-foreground:${dark?'#ECECEC':'#242424'}"><head>
<style>${hermesCSS()}</style><style>${api.appLayoutCSS(layout)}</style><style>${theme}</style></head><body>${body}</body></html>`);
  return page.evaluate(()=>{const g=(id,p)=>getComputedStyle(document.getElementById(id))[p];
    const r=getComputedStyle(document.documentElement);
    return {surface:g('surface','borderTopLeftRadius'),drawer:g('drawer','borderTopLeftRadius'),drow:g('drow','borderTopLeftRadius'),menu:g('menu','borderTopLeftRadius'),
      mitem:g('mitem','borderTopLeftRadius'),pop:g('pop','borderTopLeftRadius'),card:g('card','borderTopLeftRadius'),img:g('img','borderTopLeftRadius'),li2:g('li2','marginTop'),liFont:g('li2','fontSize'),
      p1:g('p1','marginBottom'),stack:g('stack','marginBottom'),model:g('model','fontSize'),effort:g('effort','fontSize'),modelInk:g('model','color'),effortInk:g('effort','color'),
      caret:g('caret','opacity'),ticks:g('ticks','width'),tick:g('tick','minWidth'),bar:g('bar','width'),actOffset:g('act','outlineOffset'),
      meta:r.getPropertyValue('--conversation-scaffold-meta').trim(),floor:r.getPropertyValue('--portal-status-bar-floor').trim(),inset:r.getPropertyValue('--portal-status-bar-open-inset').trim()};});
}

test('Kamikodo computes the catalog values; with a group off and in Velvet it computes the base build\'s values',{skip},async()=>{
  const browser=await launch();
  try{
    const page=await browser.newPage();
    for(const dark of [true,false]){
      const k=await measure(page,now,'Clarity',undefined,dark),kb=await measure(page,base,'Clarity',undefined,dark);
      // CH-06: cards 8px (code card, image), composer card and completion list 12px, list rows at the 4px control corner.
      A.equal(k.card,'8px');A.equal(k.img,'8px');A.equal(k.surface,'12px');A.equal(k.drawer,'12px');A.equal(k.drow,'4px');
      A.deepEqual([kb.card,kb.img,kb.surface,kb.drawer],['12px','12px','16px','20px'],'base');
      // CH-07: menus and their rows on Hermes' tokens (8px card, 4px control), the popover too.
      A.equal(k.menu,'8px');A.equal(k.mitem,'4px');A.equal(k.pop,'8px');A.deepEqual([kb.menu,kb.mitem],['16px','10px'],'base');
      // CH-03: 0.25em list gap; paragraph gap unchanged.
      A.ok(Math.abs(parseFloat(k.li2)/parseFloat(k.liFont)-0.25)<0.01,k.li2+' / '+k.liFont);A.ok(Math.abs(parseFloat(kb.li2)/parseFloat(kb.liFont)-0.75)<0.01,'base 0.75em');A.equal(k.p1,kb.p1);
      // AG-02: 4px under the plain status row.
      A.equal(k.stack,'4px');A.equal(kb.stack,'0px');
      // CM-01: both pickers 13px in one ink; A11-03: the arrow keeps Hermes' own opacity.
      A.equal(k.model,'13px');A.equal(k.effort,'13px');A.equal(k.modelInk,k.effortInk);A.equal(kb.model,'14px');A.notEqual(kb.modelInk,kb.effortInk);
      A.equal(k.caret,'1');A.equal(kb.caret,'0.7');
      // A11-05: 28px rail, 24px marks; the drawn line keeps its size.
      A.equal(k.ticks,'28px');A.equal(k.tick,'24px');A.equal(k.bar,kb.bar);A.equal(kb.ticks,'20px');
      // CHR-08: a 30px floor strip, bar centered (4px).
      A.equal(k.floor,'0.25rem');A.equal(k.inset,'1.875rem');
      // A11-01 (light) and V6.1 item 7 (dark): meta 64% in both modes; the base had 52%.
      A.match(k.meta,/64%/);A.match(kb.meta,/52%/);
      // Kamikodo with Rounded composer, Round code cards, Compact images and Round menus off: everything as in the base.
      const off={composer:false,roundedRoomy:false,smallImages:false,menusDialogs:false};
      const ko=await measure(page,now,'Clarity',off,dark),kob=await measure(page,base,'Clarity',off,dark);
      for(const key of ['surface','drawer','drow','menu','mitem','pop','card','img','stack'])A.equal(ko[key],kob[key],'off '+key);
      A.equal(ko.surface,'16px');
      // Velvet: every measured value as in the base.
      const v=await measure(page,now,'Velvet',undefined,dark),vb=await measure(page,base,'Velvet',undefined,dark);
      A.deepEqual(v,vb,'Velvet '+(dark?'dark':'light'));
    }
  }finally{await browser.close();}
});

test('Portal desktop actions keep visual and keyboard order with optional branch', {skip},async()=>{
  const browser=await launch();
  try{
    const p=await browser.newPage();
    const control=id=>`<button aria-label="${id}" id="${id}"><svg data-pixel-icon="${id}"></svg></button>`;
    for(const dark of [true,false]){
      await measure(p,now,'Clarity',{},dark);
      await p.evaluate(html=>document.querySelector('[data-slot=aui_thread-content]').innerHTML=html,
        `<div data-slot="aui_msg-actions"><div class="aui-message-actions-desktop" style="display:flex;align-items:center">
        <time>5:28 AM</time>${['git-branch','copy','audio-waveform','refresh'].map(control).join('')}</div></div>
        <div data-slot="aui_user-bubble-actions"><div data-context-menu-skip><div data-slot="aui_user-bubble-tail" class="bottom-2">
        <time>5:27 AM</time><span data-rt-bubble-tools>${control('user-copy')}${control('edit')}</span></div></div></div>`);
      const row=selector=>p.locator(selector).evaluate(e=>[...e.querySelectorAll('time,button')].map(b=>{
        const r=b.getBoundingClientRect(),s=getComputedStyle(b);
        return {id:b.id||'time',x:r.x,size:b.querySelector('svg')?.getBoundingClientRect().width||s.fontSize,color:s.color};
      }).sort((a,b)=>a.x-b.x));
      A.equal(await p.locator('[data-slot=aui_msg-actions]').evaluate(e=>getComputedStyle(e).paddingTop),'0px');
      A.equal(await p.locator('#copy svg').evaluate(e=>getComputedStyle(e).strokeWidth),'1.75px');
      const reply=await row('.aui-message-actions-desktop'),prompt=await row('[data-slot=aui_user-bubble-tail]');
      A.deepEqual(reply.map(b=>b.id),['copy','git-branch','audio-waveform','refresh','time']);
      A.deepEqual(prompt.map(b=>b.id),['time','user-copy','edit']);
      for(const list of [reply,prompt]){
        const icons=list.filter(b=>b.id!=='time');
        A.equal(list.find(b=>b.id==='time').size,'12px');
        icons.forEach((b,i)=>{A.equal(b.size,15);A.equal(b.x-icons[0].x,28*i);A.equal(b.color,reply[0].color)});
      }
      await p.keyboard.press('Tab');
      A.equal(await p.evaluate(()=>document.activeElement.id),'copy');
      await p.locator('#git-branch').evaluate(b=>b.remove());
      A.deepEqual((await row('.aui-message-actions-desktop')).map(b=>b.id),['copy','audio-waveform','refresh','time']);
    }
  }finally{await browser.close()}
});
