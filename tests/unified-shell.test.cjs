'use strict';
// Unified sidebar and Compact Overview (addons/unified-shell.js): off unless stored true, independent of each other and of the
// color theme; the CSS is gated to the docked chat list in a wide Redesigned window; the live part adds one style sheet, one
// navigation list, a shortcut and two palette commands, and takes all of it away again.
const {test}=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const src=p=>fs.readFileSync(path.join(__dirname,'../src',p+'.js'),'utf8');
const model=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','addons/unified-shell','theme-css'].map(src).join('\n');
const api=Function(model+'\nreturn {preset,makeTheme,themeNames,normalizeUnified,unifiedShell,sidebarV6};')();
const {makeDom,makeObservers,makeHost}=require('./nav-dom-mock.cjs');
const U=api.unifiedShell, markup=/\[data-(?:slot|tour|sidebar|testid|tree-[\w-]+|pane-host|titlebar-cluster)\b/;

test('settings: both off by default, each on its own, stored as booleans in the unified record',()=>{
  A.deepEqual(U.normalize(undefined),{unified:false,overview:false});A.deepEqual(U.normalize({uiUnified:'yes',uiOverview:1}),{unified:false,overview:false});
  A.deepEqual(U.normalize({uiUnified:true}),{unified:true,overview:false});A.deepEqual(U.normalize({uiOverview:true}),{unified:false,overview:true});
  A.deepEqual(api.normalizeUnified({uiUnified:true,uiOverview:true}),{uiUnified:true,uiOverview:true});
  A.throws(()=>api.normalizeUnified({uiUnified:'on'}),/unified/);
  A.equal(U.css({}),'');A.equal(U.css({sbOn:true,sbNavIcons:true}),'');
  // No preset turns them on, and no theme's own CSS carries them: they do not belong to a color theme.
  for(const f of api.themeNames){const d=api.preset(f);A.ok(!d.unified?.uiUnified&&!d.unified?.uiOverview,f);
    A.doesNotMatch(api.makeTheme({...d,unified:{uiUnified:true,uiOverview:true}},'okuma-temasi-a').customCSS,/global-nav|portal-overview-agent|rm-nav/,f);}
});

test('Unified sidebar CSS: gated to the docked chat list in a wide Redesigned window; exactly three rules name Hermes markup; no :has() starts at the document',()=>{
  const css=U.css({uiUnified:true}),lines=css.split('\n');
  A.ok(lines[0]==='@media (min-width: 64rem) {');
  const host=lines.filter(l=>markup.test(l));
  // V6.6 (user-approved chrome): seven more, each a documented data-slot or Hermes' sidebar classes: the frame's floor (2, notice strip),
  // the columns right of the list (1), the status bar's end at the list (1), the foot's dock (2), V6.6.1 the top row's two seams at rest (1), V6.7.1 the frame's edge on its three inset sides (1) and V6.10 the chat list's column on a page (the same line). (The 14px icons rule names Hermes' sidebar classes only.)
  const v66=host.filter(l=>/layout-cover|layout-tree|data-slot=\"portal-status-bar\"|portal-sidebar-head|portal-new-session-icon|rail-foot \{inset-block-end: calc\(var\(--portal-(?:status-bar-floor|notice-strip-height, 1\.5rem\) \+ var\(--portal-status-bar-floor)/.test(l));A.equal(v66.length,8,v66.join('\n').slice(0,400));
  const gutter=U.gate+"[data-rm-overlay][data-rm-settings] [data-overlay-surface][data-page-surface] main > [data-slot='settings-content'] > div {padding-inline-end: var(--rm-set-end)}";
  A.equal(css.split(gutter).length,2,'one settings-only gutter adjustment');
  A.equal(host.filter(line=>line.trim()!==gutter).length-v66.length,4,'rail drawer, alert mark, reduced motion, update row');
  // V6.6.1: only the top row's sash hairline, only at rest, never with more contrast or forced colors; the sash itself is not styled.
  A.ok(lines.includes('  '+U.gate+' [data-slot="layout-tree"] {border-block-color: transparent; border-inline-end-color: transparent}')||css.includes(U.gate+' [data-slot="layout-tree"] {border-block-color: transparent; border-inline-end-color: transparent}'),'V6.7.1 frame edge');
  A.ok(css.includes(U.gate+'[data-rm-page] [data-slot="layout-tree"] > [data-tree-split] > div[style*="display: none"]:has(> [data-zone-pane="sessions"]) {display: flex !important; flex: 0 0 var(--rm-list-w, var(--portal-sidebar-width, 17.5rem));'),'V6.10 page column');
  A.doesNotMatch(css,/data-rm-market|data-rm-agents/);
  const seam=lines.filter(l=>l.includes('data-sash-overlap'));A.equal(seam.length,1);
  A.ok(seam[0].startsWith('@media not ((prefers-contrast: more) or (forced-colors: active)) {'+U.gate+' [data-slot="layout-tree"] > [data-tree-split] > * > [data-sash-overlap="trailing"]:not(:hover, :focus-visible, :active) > span:first-child {opacity: 0}}'),seam[0]);
  // Keep :has() off the root: a change elsewhere in the document does not re-test it.
  for(const l of lines)for(const m of l.matchAll(/([^\s{}]*):has\(/g))A.doesNotMatch(m[1],/^(?::root|html|body)?(?:\[[^\]]*\]|:not\([^)]*\))*$/,l.slice(0,90));
  // Five for the drawer (open on keyboard focus: :has(:focus-visible) and the foot's exception; the 6px edge's focus exception; hover
  // while no row is drawn; the alert mark); five more, each starting at a rail row, keep a duplicate with an alert dot (CHR-04 + Connections),
  // and one finds Market by its glyph.
  // V6.2 acceptance D1: one more keeps a Tab-opened drawer in place during a pointer press inside it.
  // V6.10: one more, starting at the frame row's column (the chat list's column on a page); one more (the other columns under an overlay).
  A.equal((css.match(/:has\(/g)||[]).length,19); // Profile registration is scoped to head.
  // Every rule that reaches Hermes' rail, chat list or tokens is under the gate: docked list, no covering page, not the native override.
  for(const l of lines.filter(l=>/global-nav|\.portal-sidebar|\.portal-rail|--portal-rail-width/.test(l)))A.ok(l.replace(/^@media[^{]+\{/,'').startsWith(U.gate),l.slice(0,80));
  // V6.10: or any page but Settings (Readmorph's own data-rm-page).
  A.equal(U.gate,':root[data-shell="portal"]:is([data-sessions-docked]:not([data-route-covered]), [data-rm-page]):not([data-rm-native])');
  // V6.10 overlay (data-rm-overlay): the covered layout painted, its other columns out of paint/focus/AT, the page from the list's end.
  for(const r of ['[data-rm-overlay] [data-slot="layout-cover"] {content-visibility: visible}','[data-rm-overlay] [data-slot="layout-tree"] > [data-tree-split] > div:not(:has(> [data-zone-pane="sessions"])) {visibility: hidden}','[data-rm-overlay] [data-overlay-surface][data-page-surface] {inset-inline-start: var(--rm-list-end, 17.5rem) !important}'])A.ok(css.includes(U.gate+r),r);
  A.ok(css.includes(U.gate+' {--portal-rail-width: 0px !important; --portal-rail-popover-offset: var(--portal-space-tight, 0.25rem) !important}'));
  // The drawer sets its width against Hermes' inline width, and gives the rail's own rows the real rail width back (the root's is 0).
  A.match(css,/\.portal-rail \{position: fixed; [^{}]*inline-size: 5rem !important; min-inline-size: 5rem; --portal-rail-width: 5rem;/);
  A.ok(css.includes('&[data-collapsed="false"] {inline-size: 12.5rem !important; inset-inline-start: -12.5rem; --portal-rail-width: 12.5rem}'));
  // Hermes' own canvas color behind the open drawer, in every look.
  A.ok(css.includes('background: var(--portal-surface-canvas, Canvas);'));A.doesNotMatch(css,/--theme-background|--theme-ring/);
  // The rail is moved, never removed: no visibility:hidden anywhere, and display:none only on Readmorph's own list, another plugin's row outside the layout (V6.2), and on a rail
  // destination the visible rows already show (V6 CHR-04), so its tray, update row and status source stay mounted.
  // V6.10: the only exceptions are the overlay rules (the cover painted again, the frame row's other columns hidden under the page).
  A.doesNotMatch(css.split('\n').filter(l=>!l.includes('[data-rm-overlay] [data-slot="layout-cover"]')).join('\n'),/visibility:\s*hidden|content-visibility/);
  A.doesNotMatch(css,/global-nav[^{}]*\{[^}]*visibility/,'never on the rail');
  for(const m of css.matchAll(/([^{}]*)\{display: none/g))A.match(m[1].trim(),/^\.rm-nav$|\[data-tone="online"\] > \.portal-machine-status \.portal-status-value$|:has\(\.rm-nav.*profile-shortcut.*profile|^\[data-rm-nav-row\]$|:root\[data-rm-nav~="connections"\] & /,m[1].slice(-80));
  // It opens on keyboard focus inside it and on Readmorph's own attribute, never under the pointer (V6 CHR-05); the foot never opens it.
  A.ok(css.includes('&:has(:focus-visible):not(:has(.portal-rail-foot :focus-visible)), &:active:focus-within:not(:has(.portal-rail-foot :focus-within)), :root:not([data-rm-nav]) &:hover:not(:has(.portal-rail-foot:hover)), :root[data-rm-drawer] & {inset-inline-start: 0;'));A.doesNotMatch(lines.filter(l=>l.includes('.portal-rail')).join(''),/:is\(:hover, :focus-within\)/);A.doesNotMatch(css,/transition-delay: 120ms/);
  // The foot: labelled rows drawn by Hermes' own rail styles, the same for a folded and an opened-out rail; no box is forced on its buttons.
  A.match(css,/& \.portal-rail-foot \{position: fixed; [^{}]*inline-size: calc\(clamp\(var\(--sessions-pane-min-width, 17\.5rem\), var\(--portal-sidebar-width, var\(--sessions-pane-width, 17\.5rem\)\), var\(--sessions-pane-max-width, 23\.75rem\)\) - 2 \* var\(--rm-foot-inset\) \+ 6px\); [^{}]*background: linear-gradient\([^{}]*var\(--portal-sidebar-panel-background, [^{}]*--nav-p: 1; --nav-glyph-size: 16px; --nav-label-opacity: 1; [^{}]*\}/);A.doesNotMatch(css,/portal-rail-foot \.portal-nav-row \{/);A.ok(css.includes('& .portal-rail-foot .portal-nav-row-label {font-size: var(--rm-sb-text, 0.8125rem)}'));
  // Readmorph's list: one row per destination, as tall as Hermes' own rows (32px in Kamikodo), 14px icon, 13px text in the interface face.
  A.ok(css.includes('.rm-nav {display: none; flex-direction: column;'));A.ok(css.includes(U.gate+' .rm-nav[data-rm-top] {display: flex}'));A.match(css,/:is\(\.rm-nav-b, \[data-rm-nav-row\]\) \{[^}]*min-block-size: max\(2rem, var\(--portal-sidebar-chat-row, 2rem\)\);[^}]*font: 400 var\(--rm-sb-text, 0\.8125rem\)\/1\.2 var\(--portal-font-body,/);A.ok(css.includes('.rm-nav-b svg, [data-rm-nav-row] svg {inline-size: 0.875rem; block-size: 0.875rem; flex: none'));A.ok(css.includes('.rm-nav-b span, [data-rm-nav-row] span {min-inline-size: 0;'));
  // V6.4.1: the icon/label rules are lists ending in the tag (same matching, same 0,1,1 specificity), not :is(...) before it.
  A.doesNotMatch(css,/\[data-rm-nav-row\]\) (?:svg|span) \{/);
  // Closed, the 6px edge does not act as Hermes' resize handle.
  A.ok(css.includes('& > .portal-nav-resize-handle {pointer-events: none}'));
  A.match(css,/@media \(prefers-reduced-motion: reduce\) \{[^}]+\{transition: none\}\}/);
  // Compact Overview is not part of it.
  A.doesNotMatch(css,/portal-overview/);
});

test('Compact Overview CSS: 32px avatar, 15px name at 600, on its own switch; no data-slot selector',()=>{
  const css=U.css({uiOverview:true});
  A.doesNotMatch(css,markup);A.doesNotMatch(css,/global-nav|rm-nav|portal-sidebar/);
  A.ok(css.includes('.portal-overview-agent:has(> .portal-overview-orb) {display: grid; grid-template-columns: 2rem minmax(0, 1fr);'));
  A.ok(css.includes('> .portal-overview-orb {grid-row: 1 / span 2; inline-size: 2rem; block-size: 2rem;'));
  A.ok(css.includes('> .portal-overview-name {font-family: var(--portal-font-body); font-size: 0.9375rem; font-weight: 600;'));
  for(const l of css.split('\n'))A.ok(l.startsWith(':root[data-shell="portal"] .portal-overview'),l.slice(0,60));
  // Only the single-agent header: a group chat's avatar stack keeps Hermes' header layout. V6.1's list rules (rows, text, icons,
  // decoration) start at the pane itself and set no layout of the header.
  const lists=css.split('\n').filter(l=>l.startsWith(':root[data-shell="portal"] .portal-overview {')||l.startsWith(':root[data-shell="portal"] .portal-overview :')||l.startsWith(':root[data-shell="portal"] .portal-overview .'));
  A.equal(lists.length,5);
  for(const l of css.split('\n').filter(l=>!lists.includes(l)))A.match(l,/:has\(> \.portal-overview-(orb|agent > \.portal-overview-orb)\)/,l.slice(0,90));
  for(const l of lists)A.doesNotMatch(l,/:has\(|grid|display|inline-size: 2rem|font-size: 0\.9375rem/,l.slice(0,90));
  const both=U.css({uiUnified:true,uiOverview:true});A.ok(both.includes('portal-overview-agent')&&both.includes('global-nav'));
});

// A page that only counts: a head that holds style elements, root attributes, listeners.
// V6.7: querySelector answers Hermes' chat list column (p.column, none by default) and records every selector asked for.
function page(){
  const attrs=new Map(),heads=[],listeners=[],host=new Map(),asked=[],p={};
  const root={hasAttribute:k=>attrs.has(k),setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k),getAttribute:k=>host.get(k)??null,style:{setProperty(){},removeProperty(){}}};
  const doc={defaultView:{getComputedStyle:el=>({position:el.fixed?'fixed':'static'})},activeElement:null,querySelector:s=>{asked.push(s);return s==='.portal-sidebar-content'?p.column||null:null;},body:{},documentElement:root,head:{appendChild(el){heads.push(el);el.remove=()=>heads.splice(heads.indexOf(el),1);return el;}},createElement:()=>({}),
    addEventListener:(t,f)=>listeners.push([t,f]),removeEventListener:(t,f)=>{const i=listeners.findIndex(l=>l[0]===t&&l[1]===f);if(i>=0)listeners.splice(i,1);}};
  return Object.assign(p,{attrs,heads,listeners,doc,host,asked});
}
function live(extra={},opts={}){
  const p=page(),regs=[],ran=[],went=[];
  const ctx={runAction:id=>{ran.push(id);return {ok:true};},register:c=>{regs.push(c);return ()=>regs.splice(regs.indexOf(c),1);},...extra};
  const saved=globalThis.document;globalThis.document=p.doc;
  const h=(type,props,...kids)=>({type,props:props||{},kids:kids.flat()});
  // A component host that keeps state between draws (tests/nav-dom-mock.cjs): draw(C) calls C again after a state change, like
  // React does; mount() is one place the component is drawn, with its own state and list/wrapper elements; gone() unmounts it.
  const dom=makeDom(),{hooks,mount}=makeHost(dom);
  const one=mount(),draw=C=>one.draw(C);
  const navigate='navigate' in opts?opts.navigate:(path=>went.push(path));
  const shell=U.create({ctx,navigate,h,hooks,sheetId:'okuma-temasi-unified-shell',tr:()=>false,areas:{permanent:'titleBar.left',keybinds:'keybinds',palette:'palette'}});
  globalThis.document=saved;
  return Object.assign(p,{regs,ran,went,shell,draw,mount,one,dom});
}

test('live: each enable releases its own viewport listener on disable or dispose',()=>{
  const m=live(),active=new Map();
  m.doc.defaultView.matchMedia=()=>({
    matches:true,
    addEventListener(type,fn){A.equal(type,'change');active.set(this,fn);},
    removeEventListener(type,fn){A.equal(type,'change');if(active.get(this)===fn)active.delete(this);}
  });
  for(let i=0;i<3;i++){
    m.shell.apply({uiUnified:true});A.equal(active.size,1);
    if(i===2)m.shell.dispose();else m.shell.apply({});
    A.equal(active.size,0);
  }
});

test('live: one scheduled route refresh per covered rail click',()=>{
  const m=live(),frames=[];
  m.doc.defaultView.requestAnimationFrame=fn=>frames.push(fn);
  m.shell.apply({uiUnified:true});
  const click=m.listeners.find(([name])=>name==='click')[1];
  const pick=fixed=>click({target:{closest:()=>({fixed})},detail:1});
  pick(false);A.equal(frames.length,0);
  pick(true);A.equal(frames.length,1);
  m.attrs.set('data-route-covered','');
  pick(false);A.equal(frames.length,2);
  pick(true);A.equal(frames.length,3);
  const cancelled=[];
  m.doc.defaultView.cancelAnimationFrame=id=>cancelled.push(id);
  frames[0]();A.equal(frames.length,4);
  m.shell.dispose();
  A.deepEqual(cancelled,[2,3,4]);
  m.attrs.set('data-rm-page','');
  frames.slice(1).forEach(fn=>fn());
  A.ok(m.attrs.has('data-rm-page'));A.equal(frames.length,4);
});

test('live: off adds nothing; on adds one sheet, the navigation row, a shortcut without a default key and two palette commands; off again leaves nothing',()=>{
  const m=live();
  m.shell.apply({});A.equal(m.heads.length,0);A.equal(m.regs.length,0);A.equal(m.listeners.length,0);
  m.shell.apply({uiUnified:true});
  A.equal(m.heads.length,1);A.equal(m.heads[0].id,'okuma-temasi-unified-shell');A.equal(m.heads[0].textContent,U.css({uiUnified:true}));
  A.deepEqual(m.regs.map(c=>c.area),['titleBar.left','keybinds','palette','palette']);
  // V6.7: one registration of the list, in Hermes' permanent titleBar.left slot, with a top-level render (no per-agent data).
  A.equal(m.regs[0].id,'unified-nav');A.equal(typeof m.regs[0].render,'function');A.ok(!('data' in m.regs[0]));
  A.deepEqual(m.regs[1].data.defaults,[]);A.equal(m.regs[1].data.category,'Readmorph');
  A.deepEqual(m.listeners.map(l=>l[0]).sort(),['click','keydown','pointerdown']);
  m.shell.apply({uiUnified:true});A.equal(m.heads.length,1);A.equal(m.regs.length,4,'the same settings again change nothing');
  m.shell.apply({uiUnified:true,uiOverview:true});A.equal(m.heads.length,1);A.ok(m.heads[0].textContent.includes('portal-overview-agent'));
  m.shell.apply({});A.equal(m.heads.length,0);A.equal(m.regs.length,0);A.equal(m.listeners.length,0);A.equal(m.attrs.size,0);
});

test('live: Compact Overview alone adds only its sheet; an unsupported host (no runAction) gets nothing',()=>{
  const m=live();m.shell.apply({uiOverview:true});
  A.equal(m.heads.length,1);A.doesNotMatch(m.heads[0].textContent,/global-nav/);A.equal(m.regs.length,0);A.equal(m.listeners.length,0);
  const old=live({runAction:undefined});old.shell.apply({uiUnified:true,uiOverview:true});
  A.equal(old.heads.length,0);A.equal(old.regs.length,0);A.equal(old.listeners.length,0);
});

test('live: the rows run Hermes\' documented actions and host.navigate; the drawer opens from the shortcut and the palette, and closes on Escape, an outside press and a navigation action',()=>{
  const m=live();m.shell.apply({uiUnified:true});
  const row=m.regs[0].render();const view=()=>m.draw(row.type).kids[0],nav=view();
  // V6.5/V6.7: the list sits in a wrapper that stays in Hermes' slot while the list itself is placed under New chat; never hidden.
  A.equal(m.draw(row.type).props.className,'rm-nav-home');
  A.equal(nav.props.role,'group');A.equal(nav.props['aria-label'],'Navigation');A.equal(nav.props.className,'rm-nav');A.ok(!('hidden' in nav.props));
  // One row per destination: an icon hidden from assistive technology and a visible label, which is the button's name.
  // V6.2: no More row; Connections and V6.10 Inbox (host.navigate) and Search (the command palette) are rows of their own.
  const buttons=nav.kids;A.deepEqual(buttons.map(b=>b.kids[1].kids[0]),['Profile','Agents','Hermes Market','Library','Routines','Connections','Inbox','Plugins']);
  for(const b of buttons){A.equal(b.type,'button');A.equal(b.props.type,'button');A.ok(!('aria-label' in b.props));A.equal(b.kids[0].type,'svg');A.equal(b.kids[0].props['aria-hidden'],true);A.equal(b.kids[1].type,'span');}
  for(const b of buttons)A.ok(!('aria-expanded' in b.props),'no row opens the drawer');
  const click=b=>b.props.onClick({stopPropagation(){}});
  for(const b of buttons)click(b);
  A.deepEqual(m.ran,['nav.profiles','nav.capabilities','nav.artifacts','nav.cron']);A.deepEqual(m.went,['/connections','/inbox','/settings?tab=plugins']);
  // A Hermes that lists its actions: a row whose action is not listed is left out; Connections and Inbox need host.navigate only.
  const some=live({listActions:()=>[{id:'nav.cron'},{id:'nav.profiles'}]});some.shell.apply({uiUnified:true});
  A.deepEqual(some.draw(some.regs[0].render().type).kids[0].kids.map(b=>b.kids[1].kids[0]),['Profile','Agents','Routines','Connections','Inbox','Plugins']);
  const nonav=live({},{navigate:null});nonav.shell.apply({uiUnified:true});
  A.ok(!nonav.draw(nonav.regs[0].render().type).kids[0].kids.some(b=>['Connections','Inbox'].includes(b.kids[1].kids[0])),'no host.navigate, no Connections or Inbox row');
  const broken=live({listActions:()=>{throw Error('x')}});broken.shell.apply({uiUnified:true});
  A.equal(broken.draw(broken.regs[0].render().type).kids[0].kids.length,8,'an unreadable list leaves every row');
  const open=()=>m.attrs.has('data-rm-drawer'),fire=(t,e)=>{for(const [type,f] of [...m.listeners])if(type===t)f(e);};
  m.regs[1].data.run();A.ok(open());m.regs[1].data.run();A.ok(!open());
  m.regs[1].data.run();A.ok(open());fire('keydown',{key:'a'});A.ok(open());fire('keydown',{key:'Escape'});A.ok(!open());
  m.regs[2].data.run();A.ok(open());
  fire('pointerdown',{clientX:60,target:{}});A.ok(open(),'a press inside the drawer keeps it');
  fire('pointerdown',{clientX:400,target:{closest:s=>s==='.rm-nav'?{}:null}});A.ok(open(),'a press on Readmorph\'s own row is the button\'s job');
  // The drawer is 80px wide while Hermes' rail is folded: a chat row at 120px is outside it.
  fire('pointerdown',{clientX:120,target:{closest:()=>null}});A.ok(!open());
  // 200px while the rail is opened out.
  m.host.set('data-global-nav-collapsed','false');m.regs[2].data.run();fire('pointerdown',{clientX:120,target:{closest:()=>null}});A.ok(open());
  fire('pointerdown',{clientX:260,target:{closest:()=>null}});A.ok(!open());m.host.delete('data-global-nav-collapsed');
  // A destination picked in the rail closes it; a click on the rail's empty ground does not, and neither does a button of the
  // chat list, which now lies where the rail was.
  const rail={fixed:true},side={fixed:false},inRail=nav=>({closest:s=>s==='button, a'?{}:s==='nav'?nav:null});
  m.regs[2].data.run();fire('click',{clientX:40,target:{closest:s=>s==='nav'?rail:null}});A.ok(open());fire('click',{clientX:40,detail:1,target:inRail(side)});A.ok(open());fire('click',{clientX:40,target:inRail(rail)});A.ok(!open());
  // The sheet keeps the drawer open while focus is in the rail. A pointer pick gives the focus up, so the drawer goes; a keyboard
  // pick (detail 0) keeps it; Escape gives it up; focus on a control outside the drawer's box is never touched.
  const blurred=[],at=(nav,name)=>({closest:s=>s==='nav'?nav:null,blur:()=>blurred.push(name)}),pick=(detail,nav=rail)=>fire('click',{clientX:40,detail,target:inRail(nav)});
  m.doc.activeElement=at(rail,'rail');pick(1);A.deepEqual(blurred,['rail'],'pointer pick, drawer opened by hover or focus');
  pick(0);A.deepEqual(blurred,['rail'],'keyboard pick keeps focus');
  m.doc.activeElement=at(side,'chat');pick(1);A.deepEqual(blurred,['rail'],'focus outside the rail is left alone');
  m.doc.activeElement=at(side,'chat2');pick(1,side);A.deepEqual(blurred,['rail'],'a click in the chat list, where the rail used to be, takes no focus away');
  m.doc.activeElement=at(rail,'rail2');m.regs[2].data.run();fire('keydown',{key:'Escape'});A.ok(!open());A.deepEqual(blurred,['rail','rail2']);
  fire('keydown',{key:'Escape'});A.deepEqual(blurred,['rail','rail2'],'Escape with the drawer not opened by Readmorph is Hermes\' own');m.doc.activeElement=null;
  m.regs[2].data.run();click(buttons[1]);A.ok(!open(),'a navigation action closes it');
  // The palette's layout command switches Hermes' own layout on and off without touching the setting.
  m.regs[3].data.run();A.ok(m.attrs.has('data-rm-native'));m.regs[3].data.run();A.ok(!m.attrs.has('data-rm-native'));
  m.regs[3].data.run();m.regs[2].data.run();m.shell.dispose();
  A.equal(m.attrs.size,0);A.equal(m.heads.length,0);A.equal(m.regs.length,0);A.equal(m.listeners.length,0);
});

test('live (V6.7): one list, placed right after Hermes\' New chat block while Unified applies, back in its wrapper otherwise; nothing left after unmount, off or dispose',()=>{
  const mo=makeObservers(),savedMO=globalThis.MutationObserver;globalThis.MutationObserver=mo.MO;
  try{
    const m=live();m.shell.apply({uiUnified:true});A.equal(m.regs.filter(c=>c.id==='unified-nav').length,1,'a single registration');
    const C=m.regs[0].render().type,{col,anchor}=m.dom.column();m.column=col;
    const out=m.draw(C),list=m.one.list,wrap=m.one.wrap;
    A.equal(out.kids[0].props.role,'group');A.equal(out.kids[0].props['aria-label'],'Navigation');A.equal(out.kids[0].kids.length,8);
    // Placed: moved after the anchor (one after() call), marked, and the rows' destinations named on the root.
    A.deepEqual(m.dom.log.filter(l=>l[0]==='after'),[['after','anchor','list']]);
    A.equal(anchor.nextElementSibling,list);A.equal(list.parentNode,col);A.ok(list.hasAttribute('data-rm-top'));
    A.equal(m.attrs.get('data-rm-nav'),'profiles capabilities artifacts cron connections inbox');
    // Bounded scope: two selectors, the column (placement) and V6.10 the chat list (the shell's page check); the root watched for
    // its layout attributes only, the column for its own children only.
    A.ok(m.asked.includes('.portal-sidebar-content')&&m.asked.every(q=>q==='.portal-sidebar-content'||q==='.portal-sidebar'),m.asked.join());
    const obs=()=>mo.made.flatMap(o=>o.targets);
    // V6.8: plus the shell's own page watch (two root attributes). V6.10: the mock has no '.portal-sidebar', so no cover watch.
    A.equal(obs().length,3,'two root watches, one column watch');for(const [,opts] of obs())A.ok(!opts.subtree,'never subtree');
    A.deepEqual(obs().filter(([t])=>t===m.doc.documentElement).map(o=>o[1]),[{attributes:true,attributeFilter:['data-route-covered','data-sessions-docked']},{attributes:true,attributeFilter:['data-shell','data-sessions-docked','data-route-covered','data-rm-native','data-rm-nav','data-rm-page','data-rm-overlay']}]);
    A.deepEqual(obs().find(([t])=>t===col)[1],{childList:true});
    // Drawn again with nothing changed: no further move.
    m.draw(C);A.equal(m.dom.log.filter(l=>l[0]==='after').length,1,'not moved again');
    // Hermes drops the New chat block (the column's children change): back into its wrapper, unmarked, no rows named.
    m.dom.detach(anchor);mo.fire(t=>t===col);m.draw(C);
    A.equal(list.parentNode,wrap);A.ok(!list.hasAttribute('data-rm-top'));A.equal(m.attrs.has('data-rm-nav'),false);
    A.ok(obs().some(([t])=>t===col),'keep watching for New chat after search closes');
    // No column at all (a route page, a zero-width sidebar): not placed.
    m.column=null;mo.fire(t=>t===m.doc.documentElement);m.draw(C);
    A.equal(list.parentNode,wrap);A.ok(!list.hasAttribute('data-rm-top'));A.equal(m.attrs.has('data-rm-nav'),false);
    // The column comes back (a root layout attribute changed): placed again.
    m.column=m.dom.column().col;mo.fire(t=>t===m.doc.documentElement);m.draw(C);A.ok(list.hasAttribute('data-rm-top'));A.ok(m.attrs.has('data-rm-nav'));
    // Unmount: the list goes back into its wrapper, the root is cleared, every observer is disconnected.
    m.one.gone();A.equal(list.parentNode,wrap);A.ok(!list.hasAttribute('data-rm-top'));A.equal(m.attrs.has('data-rm-nav'),false);
    A.equal(obs().length,1,'every list observer disconnected (the shell\'s page watch stays until off)');
    m.shell.apply({});A.equal(obs().length,0,'off: nothing watched');m.shell.apply({uiUnified:true});
    // A wrapper React already took away: the list removes itself.
    const n=m.mount();m.column=m.dom.column().col;n.draw(C);A.ok(n.list.hasAttribute('data-rm-top'));n.wrap.isConnected=false;n.gone();A.equal(n.list.parentNode,null);
    // Unified off while a list is placed, then on again and dispose: nothing left.
    const k=m.mount();m.column=m.dom.column().col;k.draw(C);A.ok(m.attrs.has('data-rm-nav'));
    m.shell.apply({});A.equal(m.attrs.size,0);A.equal(m.regs.length,0);k.gone();
    m.shell.apply({uiUnified:true});m.shell.dispose();A.equal(m.attrs.size,0);A.equal(m.regs.length,0);A.equal(m.heads.length,0);
    // Where Unified does not apply (a narrow window), the column is not even asked for.
    const q=live();q.doc.defaultView.matchMedia=()=>({matches:false});q.shell.apply({uiUnified:true});q.column=q.dom.column().col;
    const qa=q.asked.length;q.draw(q.regs[0].render().type);A.equal(q.asked.length,qa);A.ok(!q.one.list.hasAttribute('data-rm-top'));A.equal(q.attrs.has('data-rm-nav'),false);
    // A host without the permanent area: no list registration (the shortcut is still there).
    const r=[],bp=page(),sd=globalThis.document;globalThis.document=bp.doc;const bare=U.create({ctx:{runAction:()=>({ok:true}),register:c=>{r.push(c);return ()=>{};}},navigate:null,h:()=>null,hooks:{},sheetId:'x',tr:()=>false,areas:{keybinds:'keybinds'}});globalThis.document=sd;
    bare.apply({uiUnified:true});A.deepEqual(r.map(c=>c.id),['unified-drawer-key']);bare.dispose();
  }finally{globalThis.MutationObserver=savedMO;}
});

test('bundle: the sheet id is this plugin\'s, the slot is Hermes\' documented one, and the committed settings drive it',()=>{
  const js=fs.readFileSync(path.join(__dirname,'../desktop/plugin.js'),'utf8');
  A.ok(js.includes("sheetId:nameOf('unified-shell')"));A.ok(js.includes("areas:{permanent:typeof TITLEBAR_AREAS==='object'&&TITLEBAR_AREAS?.left?TITLEBAR_AREAS.left:'titleBar.left',"));A.doesNotMatch(js,/groupHeader/);
  A.ok(js.includes('shell.apply(active?.unified??{});'));A.ok(js.includes('run(()=>shell?.dispose());'));
  // V6.7: the query and watches of Hermes' markup are bounded: one querySelector (the chat list column), no getElementBy*, and the
  // observers use an attribute filter or {childList: true} only, never a subtree; each is disconnected in the cleanup.
  const part=src('addons/unified-shell');A.doesNotMatch(part,/getElementBy|querySelectorAll|subtree\s*:/);
  A.deepEqual(part.match(/querySelector\b[^(]*\([^)]*\)/g),["querySelector?.('.portal-sidebar')","querySelector?.('[data-overlay-surface]')","querySelector?.('.portal-sidebar-content')","querySelector(profileSource)","querySelector('style#kullanim-takvimi-unified-row')"]);
  A.deepEqual(part.match(/\.observe\([^;]*?\}\)/g),[".observe(root, {attributes: true, attributeFilter: ['data-route-covered', 'data-sessions-docked']})",".observe(cover, {attributes: true, attributeFilter: ['data-route-covered']})",'.observe(layer, {childList: true})','.observe(el, {childList: true})','.observe(root, {attributes: true, attributeFilter: LAYOUT_ATTRS})','.observe(col, {childList: true})']);
  A.ok(part.includes("const LAYOUT_ATTRS = ['data-shell', 'data-sessions-docked', 'data-route-covered', 'data-rm-native', 'data-rm-nav', 'data-rm-page', 'data-rm-overlay'];"));
  A.ok(part.includes("return () => { rootWatch?.disconnect(); columnWatch?.disconnect(); wide?.removeEventListener?.('change', bump); me.watchColumn = null; };"));
  // V6.5: the only placement is Readmorph's own list, after New chat and back into its own wrapper.
  // V6.7: placed again on each trigger (layout effect keyed on [tick]), a focused row keeps focus.
  A.match(part,/\}, \[tick\]\);/);A.match(part,/had\?\.focus\?\.\(\{preventScroll: true\}\)/);
  A.deepEqual(part.match(/\b\w+\.(?:appendChild|after)\([^)]*\)/g),['anchor.after(x)','wrap.appendChild(x)','wrap.appendChild(el)','head.appendChild(sheet)']);
  // V6.9/V6.10: under an overlay the cover's inert/aria-hidden are lifted and the other columns take them, marked data-rm-held and given back;
  // the cover gets Hermes' attributes back only while Hermes still covers it.
  A.ok(part.includes("cover.removeAttribute('inert'); cover.removeAttribute('aria-hidden');"));
  A.ok(part.includes("el.setAttribute('data-rm-held', ''); el.setAttribute('inert', ''); el.setAttribute('aria-hidden', 'true');"));
  A.ok(part.includes("if (cover.isConnected && cover.getAttribute('data-route-covered') === 'true') { cover.setAttribute('inert', ''); cover.setAttribute('aria-hidden', 'true'); }"));
  // No selector tests the whole document with :has().
  A.doesNotMatch(part,/\$\{gate\}:has\(|:root[^ ,{]*:has\(/);
});

test('100 overlay cycles restore each sibling’s original inert and aria-hidden state',()=>{
  const m=live(),el=m.dom.el,cover=el('cover'),col=el('sessions'),busy=el('busy'),chat=el('chat');
  cover.setAttribute('data-slot','layout-cover');cover.setAttribute('data-route-covered','true');
  busy.setAttribute('inert','');busy.setAttribute('aria-hidden','false');
  cover.children=[col,busy,chat];col.parentElement=cover;col.getBoundingClientRect=()=>({right:280});
  m.doc.querySelector=s=>s==='.portal-sidebar'?{closest:()=>({parentElement:col})}:null;
  m.host.set('data-shell','portal');m.attrs.set('data-route-covered','');
  for(let i=0;i<100;i++){
    m.shell.apply({uiUnified:true});
    A.ok(m.attrs.has('data-rm-overlay'));A.ok(chat.hasAttribute('inert'));A.equal(busy.getAttribute('aria-hidden'),'true');
    m.shell.apply({});
    A.ok(!chat.hasAttribute('inert'));A.ok(!chat.hasAttribute('aria-hidden'));
    A.ok(busy.hasAttribute('inert'));A.equal(busy.getAttribute('aria-hidden'),'false');
    A.ok(!busy.hasAttribute('data-rm-held'));A.equal(m.listeners.length,0);A.equal(m.heads.length,0);
  }
  m.shell.dispose();
});

test('a queued rail key cannot toggle a new generation after off/on',()=>{
  const m=live(),queue=[],cancelled=[],win=m.doc.defaultView;
  let key;
  win.addEventListener=(name,fn)=>{if(name==='keydown')key=fn;};
  const {setTimeout,clearTimeout}=globalThis;
  try{
    globalThis.setTimeout=fn=>queue.push(fn);
    globalThis.clearTimeout=id=>cancelled.push(id);
    m.shell.apply({uiUnified:true});
    key({key:'[',defaultPrevented:true});
    m.shell.apply({});m.shell.apply({uiUnified:true});
    queue[0]();
    A.equal(m.attrs.has('data-rm-drawer'),false);
    key({key:'[',defaultPrevented:true});
    m.shell.dispose();
    A.deepEqual(cancelled,[1,2]);
  }finally{Object.assign(globalThis,{setTimeout,clearTimeout});}
});

test('unified off releases the cached list width, even while Overview stays enabled',()=>{
  const m=live(),style=new Map(),col={getBoundingClientRect:()=>({width:302})};
  m.doc.documentElement.style={setProperty:(k,v)=>style.set(k,v),removeProperty:k=>style.delete(k)};
  m.doc.querySelector=s=>s==='.portal-sidebar'?{closest:()=>({parentElement:col})}:null;
  m.shell.apply({uiUnified:true});A.equal(style.get('--rm-list-w'),'302px');
  m.shell.apply({uiOverview:true});A.equal(style.size,0);
  m.shell.dispose();
});

test('Overview toggles keep the existing navigation mount and commands',()=>{
  const m=live();
  m.shell.apply({uiUnified:true});
  const saved=m.regs.slice();
  for(const uiOverview of [true,false]){
    m.shell.apply({uiUnified:true,uiOverview});
    A.equal(m.regs.length,4);
    saved.forEach((entry,i)=>A.equal(m.regs[i],entry));
  }
  m.shell.dispose();A.equal(m.regs.length,0);
});
