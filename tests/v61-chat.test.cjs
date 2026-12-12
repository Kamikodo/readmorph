'use strict';
const {withoutDensity,withoutActions}=require('./portal-density-contract.cjs');
const {withoutReserve,withoutFooterScope,localHooks,withPierreColors,withFramelessTables}=require('./v623-layout-delta.cjs');
// V6.1 CHAT package (catalog items 7 chat and tool activity, 8 Overview, 9 status bar, 10 composer).
// Items 7, 9 and 10 are Kamikodo's (family key Clarity): every other family's theme CSS stays byte-identical to the installed V6 build.
// Item 8 rides the Compact Overview switch (uiOverview), which belongs to no color theme. The browser test renders Hermes' real
// compiled stylesheet (dist/assets/main-*.css) with this plugin's sheets on a static fixture written with Hermes' own class names
// and attributes (read from its source), and measures computed sizes; it proves the cascade, not Hermes' live markup.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const {canon}=require('./selector-canon.cjs');
const root=path.join(__dirname,'..'),BASE=process.env.RT_V61_BASE||'0de96b9';
const files=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','addons/unified-shell','theme-css'];
const build=read=>Function(files.map(read).join('\n')+'\nreturn {preset,makeTheme,appLayoutCSS,familyNames,themeNames,unifiedShell};')();
const now=build(f=>fs.readFileSync(path.join(root,'src',f+'.js'),'utf8'));
let base,skipBase=false;
try{base=build(f=>execFileSync('git',['show',`${BASE}:src/${f}.js`],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']}));}catch(e){skipBase='needs the V6 build commit '+BASE;}
const css=(api,family)=>api.makeTheme({...api.preset(family),unified:{}},'okuma-temasi-a').customCSS;
const markup=/\[data-(?:slot|tour|sidebar|testid|tree-[\w-]+|pane-host|titlebar-cluster)\b/g;
const hooks=s=>(s.match(markup)||[]).length,hookLines=s=>s.split('\n').filter(l=>l.match(markup)).length;

// ── Source-level checks ─────────────────────────────────────────────────────────────────────────────────────────────────────────
test('item 7: scaffold lines 13px and meta 12px on the chat text scale, 28px rows, 16px icons; no :has(), no state attribute',()=>{
  const out=css(now,'Clarity');
  A.ok(out.includes('[data-conversation-scaffold] {--conversation-tool-font-size: calc(0.8125rem * var(--chat-text-scale, 1)); --portal-conversation-meta-size: calc(0.8125rem * var(--chat-text-scale, 1))}'));
  A.ok(out.includes('{--conversation-meta-scale: calc(1.2 * var(--chat-text-scale, 1))}'),'meta 10px x 1.2 = 12px, times the user\'s scale');
  A.ok(out.includes('[data-tool-group]:not([data-tool-summarized]) [data-tool-row]:not([data-tool-open]) > :first-child {display: flex; align-items: center; min-block-size: 1.75rem}'));
  A.ok(out.includes('[data-tool-group] {--tool-row-gap: 0px}'));
  A.ok(out.includes('[data-tool-row] > :first-child .place-items-center > :is(svg, i) {inline-size: 1rem; block-size: 1rem; font-size: 1rem !important}'));
  // Streaming: the new rules name only attributes written once per line, never :has(), aria-busy, data-state or data-streaming.
  const mine=out.split('\n').filter(l=>/data-conversation-scaffold|data-tool-(group|row)/.test(l));
  A.ok(mine.length>=7);for(const l of mine){A.doesNotMatch(l,/:has\(|aria-busy|data-state|data-streaming|data-status=/,l);A.equal(hooks(l),0,l);}
});

test('item 7: meta at 64% in both modes reaches 4.5:1 on Kamikodo\'s light and dark grounds (52% did not in light)',()=>{
  const lum=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(s=>s<=.04045?s/12.92:((s+.055)/1.055)**2.4).reduce((a,s,i)=>a+[.2126,.7152,.0722][i]*s,0);
  const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(t*parseInt(a.slice(i,i+2),16)+(1-t)*parseInt(b.slice(i,i+2),16)).toString(16).padStart(2,'0')).join('');
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  for(const s of ['light','dark']){const p=now.preset('Clarity')[s];
    for(const g of [p.bg,p.surface])A.ok(ratio(mix(p.text,g,.64),g)>=4.5,`${s} on ${g}: ${ratio(mix(p.text,g,.64),g).toFixed(2)}`);}
  for(const s of [':not(.dark)','.dark'])A.match(css(now,'Clarity').split('\n').find(l=>l.includes(`${s} {--portal-skin-window`)),/--rt-meta-mix: 64%/,s);
});

test('item 9: status readouts one text size, 16px icons and toggle glyph; colors and the 30px strip untouched',()=>{
  const out=css(now,'Clarity');
  A.match(out,/--portal-status-bar-floor: 0\.25rem; --portal-status-bar-open-inset: 1\.875rem; --portal-status-bar-rest-opacity: 0\.8; --portal-status-bar-glyph: 0\.75rem;/);
  const line=out.split('\n').find(l=>l.includes('[data-slot="portal-status-bar-chip"] > *'));
  // Descendants by tag (a list of `& tag`), not `& *`; the svg/.codicon rule after it unchanged.
  A.match(line,/ (?:& [a-z]+, )+& [a-z]+ \{font-size: inherit\} & :is\(svg, \.codicon\) \{flex: none; inline-size: 0\.75rem; block-size: 0\.75rem; font-size: 0\.75rem !important\}/);
  A.doesNotMatch(line,/& \* \{/);
  A.doesNotMatch(line,/color|background|opacity/);
  A.doesNotMatch(out,/--portal-type-micro-size\s*:/,'Hermes\' shared micro step is read, never set');
});

test('item 10: composer 12px padding, 28px lane by Hermes\' token, 8px gaps, 16px Send/Stop glyphs, nested in the card rule',()=>{
  const out=css(now,'Clarity'),card=out.split('\n').find(l=>l.includes("[data-slot='composer-surface'][data-slot] {padding:"));
  for(const k of ['padding: 12px','border-radius: var(--rt-composer-card-radius, 16px)','--composer-control-size: 1.75rem','--composer-input-min-height: 1.75rem',
    '& .portal-composer-field {min-block-size: var(--composer-control-size)}','& .portal-composer-model button {block-size: var(--composer-control-size)}',
    '.portal-composer-actions, .portal-composer-trail) {column-gap: 0.5rem}','& :is(.portal-composer-send, .portal-composer-stop, .portal-composer-talk) > :is(svg, i) {inline-size: 1rem; block-size: 1rem; font-size: 1rem !important}'])A.ok(card.includes(k),k);
  // Fills and state colors stay Hermes': nothing in the card rule paints a control.
  A.doesNotMatch(card.slice(card.indexOf('& ')),/background|color:|opacity|outline/);
  A.doesNotMatch(fs.readFileSync(path.join(root,'src/theme-css.js'),'utf8'),/\[data-portal-composer\]/,'the composer selector stays written once (layout.js)');
});

test('item 8: Compact Overview lists on 28px rows, 13px text, 12px labels, 16px glyphs, no meaningless decoration; switch-gated',()=>{
  const U=now.unifiedShell,on=U.css({uiOverview:true});
  A.ok(on.includes('.portal-overview {--overview-row-height: 1.75rem; --overview-section-size: 0.75rem; --portal-type-body-size: 0.8125rem}'));
  A.ok(on.includes(':is(.portal-overview-add, .portal-overview-new-routine) > svg {inline-size: 1rem; block-size: 1rem}'));
  A.ok(on.includes('.portal-overview-orb::after {content: none}'));A.ok(on.includes('.portal-overview-count {padding-inline: 0; background: none}'));
  A.doesNotMatch(on,/portal-overview-(status-dot|chevron|row-meta|filter-chip|heading-link)/,'status dots, chevrons, meta, filter chips and links untouched');
  A.equal(U.css({}),'');A.doesNotMatch(U.css({uiUnified:true}),/portal-overview/);A.equal(hooks(on),0);
});

test('apart from shared Portal density, syntax colors and message actions, other families byte-identical to the installed V6 build; bundle stays within the audited host selector budget',{skip:skipBase},()=>{
  // Up to the V6.4.1 selector rewrite (same rules as lists; tests/selector-canon.cjs), bodies byte-exact.
  for(const f of now.familyNames.filter(f=>f!=='Clarity'))A.equal(canon(withoutActions(withoutDensity(css(now,f)))),canon(withoutActions(withPierreColors(css(base,f)),true)),f);
  A.equal(withoutReserve(withoutFooterScope(now.appLayoutCSS(),2)),withFramelessTables(base.appLayoutCSS()),'only frameless tables, scoped reactions and reserved action heights change');
  const bundle=withoutFooterScope(withoutDensity(fs.readFileSync(path.join(root,'desktop/plugin.js'),'utf8'),'bundle'),1);
  const old=execFileSync('git',['show',`${BASE}:desktop/plugin.js`],{cwd:root,encoding:'utf8',maxBuffer:64<<20});
  // The chat package adds none. The one V6.1 line that does is the settings page column/title rule (items 1-2, src/host-panel.css):
  // two [data-slot='overlay-main'] occurrences on one line, the page column being the only element that carries Hermes' column variables.
  const lead=(bundle.match(/\[data-slot='overlay-main'\]:has\(\.rt-panel\)/g)||[]).length;A.equal(lead,2);
  // V6.5 (user-approved): the navigation list is placed after Hermes' New chat block, found by its one data-slot (unified-shell.js Nav).
  // Placement and the column watcher now share one anchorSelector declaration.
  const placed0=(bundle.match(/\[data-slot="new-session-split"\]/g)||[]).length;A.equal(placed0,1);
  // V6.6 (user-approved chrome): layout-cover x2, layout-tree, portal-status-bar, global-nav x2 and data-tree-split hooks in unified-shell.js.
  // V6.6.1: one more layout-tree hook (the top row's seams).
  const v66=(bundle.match(/\[data-slot=\\?"(?:layout-cover|layout-tree|portal-status-bar|global-nav)\\?"\]|\[data-tree-split\]/g)||[]).length-(old.match(/\[data-slot=\\?"(?:layout-cover|layout-tree|portal-status-bar|global-nav)\\?"\]|\[data-tree-split\]/g)||[]).length;
  // The preview bar's data-sidebar is plugin-owned. Count only its three scoped selectors.
  const preview=(bundle.match(/\.rt-preview-bar\[data-sidebar(?:=single|=double)?\]/g)||[]).length;A.equal(preview,3);
  const update=(bundle.match(/\[data-slot="global-nav-update"\]/g)||[]).length;A.equal(update,1);
  // The V6.18 panel resizes only SDK switches and thumbs. Guard the exact additions.
  const switches=s=>(s.match(/\[data-slot=switch(?:-thumb)?\]/g)||[]).length;
  const controls=switches(bundle)-switches(old);A.equal(controls,6);
  for(const hook of localHooks)A.equal(bundle.split(hook).length-old.split(hook).length,1,hook);
  const placed=placed0+v66+preview+update+controls+localHooks.length;
  A.ok(hooks(bundle)-lead-placed<=hooks(old),`occurrences ${hooks(bundle)} > ${hooks(old)}`);A.ok(hookLines(bundle)<=hookLines(old)+1+placed,'lines');
  // Four V6.23 hooks and the V6.32 timeline guard, all counted above.
  const backfill=`root.querySelector('[data-slot="code-card"]')`;
  A.equal(bundle.split(backfill).length,2);
  A.ok(hookLines(bundle.replace(backfill,''))<=144+localHooks.length);
});

// ── Real Chrome, Hermes' compiled CSS ───────────────────────────────────────────────────────────────────────────────────────────
let launch,skip=false,hermesCSS;
try{
  ({launch}=require('./polish-visual-host.cjs'));
  const dir=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/dist/assets'),f=fs.readdirSync(dir).find(n=>/^main-.*\.css$/.test(n));
  if(!f)throw Error('no compiled Hermes CSS');hermesCSS=fs.readFileSync(path.join(dir,f),'utf8');
  if(!fs.existsSync('/Applications/Google Chrome.app'))throw Error('Chrome');
  if(skipBase)throw Error(skipBase);
}catch(e){skip='needs Chrome, Playwright, Hermes\' compiled CSS and '+BASE+': '+String(e.message).split('\n')[0];}

const row=n=>`<div class="group/tool-block min-w-0 max-w-full overflow-hidden text-[length:var(--conversation-tool-font-size)] text-(--ui-text-tertiary)" data-conversation-scaffold="" data-slot="tool-block" data-tool-row="" id="row${n}">
 <div id="head${n}"><div class="group/disclosure-row relative flex w-full max-w-full min-w-0 text-(--ui-text-tertiary)" data-slot="disclosure-row">
  <button aria-expanded="false" class="flex min-w-0 max-w-fit items-start gap-1.5 text-left transition-colors" data-slot="disclosure-row-toggle" type="button" id="toggle${n}">
   <span class="flex min-w-0 flex-col gap-0.5"><span class="flex min-w-0 items-center gap-1.5">
    <span class="grid size-3.5 shrink-0 place-items-center self-center" data-slot="tool-glyph"><svg class="lucide size-3.5 shrink-0" id="icon${n}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/></svg></span>
    <span class="min-w-0 truncate" data-slot="tool-title" id="title${n}">Read file</span>
    <span class="shrink-0 text-[length:calc(0.625rem*var(--conversation-meta-scale,1))] tabular-nums text-(--conversation-scaffold-meta)" data-slot="tool-duration" id="dur${n}">1.2s</span>
   </span></span>
   <span class="flex h-(--conversation-line-height) shrink-0 items-center justify-center"><i class="codicon codicon-chevron-right" id="caret${n}" style="font-size:0.75rem"></i></span>
  </button></div></div></div>`;
const body=`<div data-chat-surface><div data-slot="aui_thread-content"><div data-slot="aui_assistant-message-content">
 <div class="grid grid-cols-1 min-w-0 max-w-full gap-(--tool-row-gap) overflow-hidden" data-tool-group="" id="group">${row(1)}${row(2)}</div>
 <div aria-label="Working" aria-live="polite" class="flex min-w-0 max-w-full items-center gap-1.5 self-start leading-(--conversation-line-height) text-(--conversation-scaffold-text)" data-conversation-scaffold="" data-slot="aui_turn-activity" role="status" id="activity">
  <span class="text-[length:var(--conversation-tool-font-size)] leading-(--conversation-line-height) text-(--conversation-scaffold-text)" id="actlabel">Working</span></div>
</div></div></div>
<div data-slot="composer-dock" data-redesigned-composer=""><div data-portal-composer=""><div data-slot="composer-surface" id="surface"><div data-slot="composer-fade">
 <div class="portal-composer-body" data-slot="portal-composer-body" data-empty="" id="body">
  <div class="portal-composer-add flex items-center" data-slot="composer-leading-actions"><button class="size-(--composer-control-size) shrink-0 rounded-md portal-composer-attach" id="attach" type="button"><i class="codicon codicon-add" style="font-size:1rem"></i></button></div>
  <div class="portal-composer-field" id="field"><div contenteditable="true" data-slot="composer-rich-input" id="input"></div></div>
  <div class="portal-composer-tools" data-slot="composer-tools" id="tools"><div class="portal-composer-model" data-slot="portal-composer-model-slot" id="modelslot">
   <button data-testid="model-pill" id="model" type="button">Fable</button><button data-testid="reasoning-pill" id="effort" type="button">Med</button></div>
   <div class="portal-composer-actions" id="actions"><div class="portal-composer-voice" data-slot="portal-composer-voice"><button class="size-(--composer-control-size) shrink-0 rounded-md portal-composer-mic" id="mic" type="button"><svg class="size-3.5" viewBox="0 0 24 24"></svg></button></div>
    <div class="portal-composer-trail flex items-center" data-slot="composer-trailing-actions" id="trail">
     <button class="size-(--composer-control-primary-size,var(--composer-control-size)) shrink-0 rounded-full p-0 portal-composer-stop" id="stop" type="button"><svg class="fill-current size-3" id="stopicon" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18"/></svg></button>
     <button class="size-(--composer-control-primary-size,var(--composer-control-size)) shrink-0 rounded-full p-0 portal-composer-send" disabled id="send" type="button"><i class="codicon codicon-arrow-up" id="sendicon" style="font-size:1rem"></i></button></div></div></div>
 </div></div></div></div></div>
<div data-slot="portal-status-bar" data-open="" id="bar"><div data-slot="portal-status-bar-items">
 <div data-slot="portal-status-bar-chip" data-status-item="running-timer"><div class="inline-flex h-full items-center gap-1 px-1.5 text-[0.6875rem] text-(--ui-text-tertiary)" id="run">
  <svg class="size-3 animate-spin" id="runicon" viewBox="0 0 24 24"></svg><span class="truncate" id="runlabel">Running</span><span class="truncate text-muted-foreground/80" id="rundetail"><span class="inline-flex"><span class="inline-block w-[1ch] text-center">5</span></span></span></div></div>
 <div data-slot="portal-status-bar-chip" data-status-item="workspace-cwd"><button class="inline-flex h-full items-center gap-1 rounded-none px-1.5 text-[0.6875rem] text-(--ui-text-tertiary)" id="cwd" type="button"><svg class="size-3.5" id="cwdicon" viewBox="0 0 24 24"></svg><span class="truncate">reading-theme</span></button></div>
 <div data-slot="portal-status-bar-chip" data-status-item="session-timer"><button class="inline-flex h-full items-center gap-1 px-1.5 text-[0.6875rem]" id="acct" type="button"><i class="codicon codicon-account" id="accticon" style="font-size:0.75rem"></i><span>me</span></button></div>
 <div data-slot="portal-status-bar-chip" data-status-item="version-client"><button class="inline-flex h-full items-center gap-1 px-1.5 text-[0.6875rem] text-primary" id="upd" type="button">Update</button></div>
</div><button data-slot="portal-status-bar-toggle" id="bartoggle" type="button"><span id="barglyph"></span></button></div>
<div class="portal-overview" id="ov"><div class="portal-overview-inner"><div class="portal-overview-agent"><span class="portal-overview-orb" id="orb"></span><h2 class="portal-overview-name">Ada</h2><p class="portal-overview-status" id="ovstatus"><span class="portal-overview-status-dot" data-status="ready" id="dot"></span><span class="portal-overview-status-word">Ready</span></p></div>
 <section class="portal-overview-section"><h3 class="portal-overview-section-label" id="label"><span class="portal-overview-section-lead"><span class="portal-overview-section-title">Items</span><span class="portal-overview-count" id="count">3</span></span></h3>
  <div class="portal-overview-card" id="ovcard"><button class="portal-overview-row" id="ovrow" type="button"><svg class="portal-overview-row-icon" id="ovicon" viewBox="0 0 24 24"></svg><span class="portal-overview-row-title" id="ovtitle">Thing</span><span class="portal-overview-row-meta" id="ovmeta">2m</span></button></div>
  <button class="portal-overview-add" id="ovadd" type="button"><svg id="ovaddicon" viewBox="0 0 24 24"></svg></button></section></div></div>`;

async function measure(page,api,family,dark,scale){
  const d=api.preset(family),p=dark?d.dark:d.light,theme=api.makeTheme({...d,unified:{uiOverview:true}},'okuma-temasi-a').customCSS;
  await page.setContent(`<!doctype html><html data-shell="portal" data-hermes-theme="okuma-temasi-a" class="${dark?'dark':''}" style="--ui-base:${p.text};--theme-foreground:${p.text};--chat-text-scale-relative:${scale}"><head>
<style>${hermesCSS}</style><style>${api.appLayoutCSS()}</style><style>${theme}</style><style>${api.unifiedShell.css({uiOverview:true})}</style></head><body style="width:900px">${body}</body></html>`);
  return page.evaluate(()=>{const $=id=>document.getElementById(id),cs=id=>getComputedStyle($(id)),h=id=>Math.round($(id).getBoundingClientRect().height*100)/100,w=id=>Math.round($(id).getBoundingClientRect().width*100)/100;
    // A rotated 12px square has a wider bounding box. Measure the spinner at zero degrees.
    for(const animation of $('runicon').getAnimations()){animation.pause();animation.currentTime=0;}
    return {title:cs('title1').fontSize,dur:cs('dur1').fontSize,durInk:cs('dur1').color,head:h('head1'),pitch:Math.round(($('row2').getBoundingClientRect().top-$('row1').getBoundingClientRect().top)*100)/100,
      icon:w('icon1'),caret:cs('caret1').fontSize,aria:$('toggle1').getAttribute('aria-expanded'),act:cs('actlabel').fontSize,actH:h('activity'),
      runLabel:cs('runlabel').fontSize,runDetail:cs('rundetail').fontSize,runIcon:w('runicon'),cwdIcon:w('cwdicon'),acct:cs('accticon').fontSize,upd:cs('upd').color,cwdInk:cs('cwd').color,
      barH:h('bar'),glyph:w('barglyph'),chipGap:cs('run').columnGap,
      pad:cs('surface').paddingTop,padX:cs('surface').paddingLeft,radius:cs('surface').borderTopLeftRadius,border:cs('surface').borderTopWidth,borderInk:cs('surface').borderTopColor,surfaceH:h('surface'),
      stop:[w('stop'),h('stop')],stopR:cs('stop').borderTopLeftRadius,stopIcon:w('stopicon'),send:[w('send'),h('send')],sendIcon:cs('sendicon').fontSize,sendOpacity:cs('send').opacity,
      attach:w('attach'),field:h('field'),model:[h('model'),cs('model').fontSize],effort:cs('effort').fontSize,gaps:[cs('actions').columnGap,cs('trail').columnGap,cs('tools').columnGap,cs('body').columnGap],
      ovRow:h('ovrow'),ovTitle:cs('ovtitle').fontSize,ovLabel:cs('label').fontSize,ovIcon:w('ovicon'),ovAdd:w('ovaddicon'),ovStatus:cs('ovstatus').fontSize,orbShadow:cs('orb').boxShadow,
      gloss:getComputedStyle($('orb'),'::after').content,countBg:cs('count').backgroundColor,countInk:cs('count').color,dot:cs('dot').backgroundColor,ovMeta:cs('ovmeta').fontSize,ovCard:cs('ovcard').backgroundColor};});
}
const px=v=>parseFloat(v),near=(a,b,msg)=>A.ok(Math.abs(px(a)-b)<0.05,`${msg}: ${a} vs ${b}`);

test('real Chrome + Hermes\' compiled CSS: Kamikodo computes items 7, 9, 10 (and 8 with Compact Overview); Velvet as the V6 build',{skip},async()=>{
  const browser=await launch();
  try{const page=await browser.newPage();
    for(const dark of [true,false])for(const scale of [1,1/1.1]){
      const k=await measure(page,now,'Clarity',dark,scale),kb=await measure(page,base,'Clarity',dark,scale),tag=`${dark?'dark':'light'} x${scale.toFixed(3)}`;
      if(process.env.V61_DUMP)console.log(tag,JSON.stringify({k,kb}));
      // 7. 13px label and 12px meta at the default scale, both following the user's scale (Hermes: 12px and 10px).
      near(k.title,13*scale,'title '+tag);near(k.dur,12*scale,'meta '+tag);near(k.act,13*scale,'activity '+tag);
      near(kb.title,12*scale,'base title');near(kb.dur,10*scale,'base meta');
      A.equal(k.head,28,'row '+tag);A.equal(k.pitch,28,'pitch '+tag);A.equal(k.icon,16,'icon');A.equal(kb.icon,14,'base icon');A.equal(k.actH,28,'activity row');
      A.equal(k.caret,'12px','caret unchanged');A.equal(k.aria,'false');
      // 9. One 12px text size (Running's label and timer too), 16px icons and glyph; the strip and every color as before.
      // V6.6: 11px text, 12px icons and glyph.
      for(const key of ['runLabel','runDetail'])A.equal(k[key],'11px',key+' '+tag);
      for(const key of ['runIcon','cwdIcon','glyph'])A.equal(k[key],12,key+' '+tag);A.equal(k.acct,'12px','codicon');
      A.equal(k.upd,kb.upd,'update ink');A.equal(k.cwdInk,kb.cwdInk,'chip ink');A.equal(k.barH,kb.barH,'bar height');A.equal(k.chipGap,'4px');
      // 10. 12px padding, 12px corners and the 1px frame kept, a 28px lane: 28px round Stop and Send with 16px glyphs, 8px gaps.
      A.equal(k.pad,'12px');A.equal(k.padX,'12px');A.equal(k.radius,'12px');A.equal(k.border,'1px');A.equal(k.borderInk,kb.borderInk,'frame ink');
      A.deepEqual(k.stop,[28,28]);A.deepEqual(k.send,[28,28]);A.equal(k.stopR,kb.stopR,'round');A.equal(k.stopIcon,16);A.equal(k.sendIcon,'16px');A.equal(k.sendOpacity,kb.sendOpacity,'disabled state');
      A.equal(k.attach,28);A.equal(k.field,28);A.deepEqual(k.model,[28,'13px']);A.equal(k.effort,'13px');A.deepEqual(k.gaps,['8px','8px','8px','8px']);
      A.equal(k.surfaceH,54,'empty card '+tag);A.deepEqual(kb.stop,[36,36],'base');
      // 8. Compact Overview (switch on): 28px rows, 13px text, 12px labels and status, 16px glyphs; decoration gone, meaning kept.
      A.equal(k.ovRow,28);A.equal(k.ovTitle,'13px');A.equal(k.ovLabel,'12px');A.equal(k.ovStatus,'12px');A.equal(k.ovIcon,16);A.equal(k.ovAdd,16);
      A.equal(k.orbShadow,'none');A.equal(k.gloss,'none');A.equal(k.countBg,'rgba(0, 0, 0, 0)');A.equal(k.countInk,kb.countInk,'count ink');
      A.equal(k.dot,kb.dot,'status dot');A.equal(k.ovMeta,'11px','V6.18 item metadata');A.notEqual(k.ovCard,kb.ovCard,'V6.18 softer card fill');
      // Velvet: items 7, 9, 10 are Kamikodo's; with the same Compact Overview CSS everything else computes as in the V6 build.
      const v=await measure(page,now,'Velvet',dark,scale),vb=await measure(page,base,'Velvet',dark,scale);
      for(const key of Object.keys(v).filter(x=>!x.startsWith('ov')&&!['orbShadow','gloss','countBg'].includes(x)))A.deepEqual(v[key],vb[key],`Velvet ${key} ${tag}`);
    }
  }finally{await browser.close();}
});
