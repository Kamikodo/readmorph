'use strict';
// V6 main sidebar, the Unified sidebar half (addons/unified-shell.js): NAV-01, NAV-14, NAV-16, CHR-04, CHR-05, RSP-01, RSP-02.
const {test}=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const src=p=>fs.readFileSync(path.join(__dirname,'../src',p+'.js'),'utf8');
const model=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','addons/unified-shell','theme-css'].map(src).join('\n');
const U=Function(model+'\nreturn unifiedShell;')();
const {makeDom,makeHost}=require('./nav-dom-mock.cjs');
const css=U.css({uiUnified:true}), media=css.slice(0,css.indexOf('\n}\n')), outside=css.slice(css.indexOf('\n}\n'));

test('NAV-01 / V6.2: seven labelled rows (V6.10 Inbox) on a 31px pitch for a fine pointer; touch keeps the taller rows; no More row',()=>{
  A.ok(css.includes('@media (hover: hover) and (pointer: fine) {.rm-nav {gap: 1px} :is(.rm-nav-b, [data-rm-nav-row]) {min-block-size: 1.875rem}}'));
  A.match(css,/:is\(\.rm-nav-b, \[data-rm-nav-row\]\) \{[^}]*min-block-size: max\(2rem, var\(--portal-sidebar-chat-row, 2rem\)\)/);
  A.deepEqual(U.items.map(i=>i.en),['Agents','Hermes Market','Library','Routines','Connections','Inbox','Plugins']);
  A.deepEqual(U.items.map(i=>i.action??i.route),['nav.profiles','nav.capabilities','nav.artifacts','nav.cron','/connections','/inbox','/settings?tab=plugins']);
  A.ok(!U.items.some(i=>i.id==='drawer'));
});

test('V6.2: another plugin\'s row ([data-rm-nav-row], its own page) shows only in the unified layout, after Readmorph\'s rows, with their look',()=>{
  A.match(outside,/\n\[data-rm-nav-row\] \{display: none\}\n\.portal-agent-header-slot > \[data-rm-nav-row\] \{order: 1;/);
  A.ok(media.includes('\n'+U.gate+'[data-rm-nav] .portal-agent-header-slot > [data-rm-nav-row] {display: flex}'));
  A.ok(css.includes(':is(.rm-nav-b, [data-rm-nav-row]):focus-visible {outline: 2px solid'));
  // A collapsed device unmounts the source. Only the registered Profile plugin gets a fallback.
  A.deepEqual(css.match(/kullanim-takvimi[\w-]*/g),['kullanim-takvimi-unified-row']);
  A.deepEqual(src('addons/unified-shell').match(/kullanim-takvimi[\w-]*/g),[
    'kullanim-takvimi-unified-row','kullanim-takvimi-profile',
    'kullanim-takvimi-unified-row','kullanim-takvimi-profile'
  ]);
});

test('RSP-01: the rows show only where the drawer replaces the rail (docked list, window >= 1024px, not Hermes\' layout)',()=>{
  A.match(outside,/\n\.rm-nav \{display: none;/);
  // V6.7: shown only while placed under New chat (data-rm-top), never by a hidden attribute.
  A.ok(media.startsWith('@media (min-width: 64rem) {')&&media.includes('\n'+U.gate+' .rm-nav[data-rm-top] {display: flex}'));
  A.equal((css.match(/\.rm-nav\[data-rm-top\] \{display: flex\}/g)||[]).length,1);A.doesNotMatch(css,/\.rm-nav:not\(\[hidden\]\)/);
});

test('CHR-05 / V6.2: no pointer opening while the rows are drawn; keyboard focus (:focus-visible) only, not any focus; closed, the drawer lies wholly off screen; focus and Readmorph\'s attribute open it; the alert mark stays',()=>{
  A.match(css,/\.portal-rail \{position: fixed; inset-block: 0; inset-inline-start: -5rem; [^{}]*inline-size: 5rem !important;/);
  A.ok(css.includes('&[data-collapsed="false"] {inline-size: 12.5rem !important; inset-inline-start: -12.5rem;'));
  A.ok(css.includes('&:has(:focus-visible):not(:has(.portal-rail-foot :focus-visible)), &:active:focus-within:not(:has(.portal-rail-foot :focus-within)), :root:not([data-rm-nav]) &:hover:not(:has(.portal-rail-foot:hover)), :root[data-rm-drawer] & {inset-inline-start: 0;'));
  A.doesNotMatch(media,/&:focus-within/,'a click or a programmatic focus inside the rail does not open it');
  // Hover opens it only while no row is drawn (no More row to click): every hover selector starts at :root:not([data-rm-nav]).
  for(const m of css.matchAll(/[^,{}']*&:hover[^,{]*/g))A.match(m[0].trim(),/^:root:not\(\[data-rm-nav\]\)/,m[0]);
  A.ok(css.includes(':root:not([data-rm-nav]):not([data-rm-drawer]) &:not(:hover):not(:has(:focus-visible)) {margin-inline-start: 6px}'));
  // No transform on the rail: it would become the containing block of the fixed foot and alert mark (acceptance review).
  A.doesNotMatch(css,/portal-rail[^{}]*\{[^}]*(?:translate|transform):/);A.doesNotMatch(css,/&[^{}]*\{(?:translate|transform):/);
  A.doesNotMatch(css,/transition-delay/);
  A.match(css,/:has\(\.portal-rail-group:not\(\.portal-rail-foot\) \[data-slot="rail-alert"\]\)[^{]*::after \{content: ""; position: fixed; inset-inline-start: 0;/);
});

test('CHR-04: only the four destinations the rows show leave the drawer, each only while its row is drawn and without an alert dot',()=>{
  const rule=css.match(/ (:root\[data-rm-nav~="profiles"\][^{]*)\{display: none\}/)[1].split(', ');
  A.equal(rule.length,5);
  A.deepEqual(rule.map(s=>s.match(/data-rm-nav~="(\w+)"/)[1]),['profiles','capabilities','artifacts','cron','connections']);
  for(const s of rule){A.ok(s.includes(' & .portal-rail-group:not(.portal-rail-foot) .portal-nav-row'),s);A.ok(s.trim().endsWith(':not(:has(.portal-nav-row-dot))'),s);}
  // Chats, Profile, plugin pages and the foot are never matched; Connections (Hermes' spot "capabilities") only by its own row (V6.2).
  A.doesNotMatch(rule.slice(0,4).join(),/data-nav-spot="(?:chat|capabilities|connections|plugin|notifications)"|portal-rail-foot \./);
  A.ok(rule[4].includes('.portal-nav-row[data-nav-spot="capabilities"]'));A.doesNotMatch(rule.join(),/data-nav-spot="(?:chat|plugin|notifications)"/);
  A.ok(rule[1].includes('.portal-nav-row:not([data-nav-spot]):has(> .portal-nav-row-icon > svg.codicon-plug)'),'Market by its glyph, never a plugin page');
  // Inside the wide-window gate only, and no new app-markup selector line.
  A.ok(media.includes('data-rm-nav~='));A.doesNotMatch(outside,/data-rm-nav~=/);
  // V6.6: plus six documented data-slot rules for the full-height list and its docked foot (unified-shell.test.cjs).
  const gutter=U.gate+"[data-rm-overlay][data-rm-settings] [data-overlay-surface][data-page-surface] main > [data-slot='settings-content'] > div {padding-inline-end: var(--rm-set-end)}";
  A.equal(css.split(gutter).length,2,'one settings-only gutter adjustment');
  A.equal(css.replace(gutter,'').split('\n').filter(l=>/\[data-slot/.test(l)).length,3+8+1); // Update reserves a third row.
});

test('RSP-02 and NAV-16: the foot is as wide as the chat list\'s rows at its real width, 4px over its floor (V6.3), its rule only over the rows',()=>{
  const foot=css.match(/& \.portal-rail-foot \{([^}]*)\}/)[1];
  A.ok(foot.includes('inline-size: calc(clamp(var(--sessions-pane-min-width, 17.5rem), var(--portal-sidebar-width, var(--sessions-pane-width, 17.5rem)), var(--sessions-pane-max-width, 23.75rem)) - 2 * var(--rm-foot-inset) + 6px)'));
  A.ok(foot.includes('inset-block-end: calc(var(--portal-workspace-inset-bottom, 0.375rem) + 0.25rem)'),'34px while the status bar is open (the frame line, above the bar\'s band); 10px when it is not');
  A.doesNotMatch(foot,/border-block-start|inset-block-end: 3rem|17\.5rem - 2/);
  A.ok(css.includes(':root[data-butterbar] & .portal-rail-foot {inset-block-end: calc(var(--portal-notice-strip-height, 1.5rem) + var(--portal-workspace-inset-bottom, 0.375rem) + 0.25rem)}'),'V6.3: rides up with the notice strip');
  A.ok(foot.includes('background: linear-gradient(var(--rm-foot-rule), var(--rm-foot-rule)) 0.1875rem 0 / calc(100% - 0.375rem) 1px no-repeat, var(--portal-sidebar-panel-background,'));
  A.ok(foot.includes('padding-block-start: calc(0.375rem + 1px)'),'the rows stay where the 1px border left them');
  A.ok(foot.includes('--nav-label-x: -0.25rem'),'NAV-08: foot labels on the label column');
});

// A page with a window: listeners on both, a root that answers matches(), a media query.
function live({wide=true,unifiedRoot=true,extra={}}={}){
  const attrs=new Map(),regs=[],ran=[],docL=[],winL=[],timers=[],p={};
  const root={hasAttribute:k=>attrs.has(k),setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k),getAttribute:()=>null,style:{setProperty(){},removeProperty(){}},matches:s=>s===U.gate&&unifiedRoot};
  const add=list=>(t,f,c)=>list.push([t,f,c]), del=list=>(t,f)=>{const i=list.findIndex(l=>l[0]===t&&l[1]===f);if(i>=0)list.splice(i,1);};
  const win={addEventListener:add(winL),removeEventListener:del(winL),matchMedia:q=>({matches:q==='(min-width: 64rem)'&&wide}),getComputedStyle:()=>({position:'static'})};
  // V6.7: querySelector answers Hermes' chat list column while one is set (p.column).
  const doc={defaultView:win,activeElement:null,querySelector:s=>s==='.portal-sidebar-content'?p.column||null:null,body:{},documentElement:root,head:{appendChild(el){el.remove=()=>{};return el;}},createElement:()=>({}),addEventListener:add(docL),removeEventListener:del(docL)};
  const ctx={runAction:id=>{ran.push(id);return {ok:true};},register:c=>{regs.push(c);return ()=>regs.splice(regs.indexOf(c),1);},...extra};
  const saved=globalThis.document,savedTimeout=globalThis.setTimeout;globalThis.document=doc;
  globalThis.setTimeout=f=>timers.push(f);
  const h=(type,props,...kids)=>({type,props:props||{},kids:kids.flat()});
  // React-like component host and element tree (tests/nav-dom-mock.cjs).
  const dom=makeDom(),{hooks,mount}=makeHost(dom);
  const shell=U.create({ctx,h,hooks,sheetId:'okuma-temasi-unified-shell',tr:()=>false,areas:{permanent:'titleBar.left',keybinds:'keybinds',palette:'palette'}});
  globalThis.document=saved;
  const flush=()=>{for(const f of timers.splice(0))f();};
  const key=(e)=>{for(const [t,f] of [...winL])if(t==='keydown')f(e);};
  return Object.assign(p,{attrs,regs,ran,docL,winL,shell,mount,flush,key,dom,restore:()=>{globalThis.setTimeout=savedTimeout;}});
}

test('CHR-04 live: data-rm-nav names the drawn rows\' destinations while a list is drawn, and nothing otherwise',t=>{
  const m=live();t.after(m.restore);
  m.shell.apply({uiUnified:true});A.equal(m.attrs.has('data-rm-nav'),false,'no list drawn yet');
  // V6.7: one list in the permanent titleBar.left slot; it names the rows only once placed under New chat.
  A.deepEqual(m.regs.filter(c=>c.id==='unified-nav').map(c=>c.area),['titleBar.left']);
  const C=m.regs[0].render().type,a=m.mount();
  a.draw(C);A.equal(m.attrs.has('data-rm-nav'),false,'no chat list column (a route page, a zero-width sidebar): not placed, nothing named');A.ok(!a.list.hasAttribute('data-rm-top'));
  a.gone();m.column=m.dom.column().col;const b=m.mount();
  b.draw(C);A.equal(m.attrs.get('data-rm-nav'),'profiles capabilities artifacts cron');A.ok(b.list.hasAttribute('data-rm-top'));
  b.gone();A.equal(m.attrs.has('data-rm-nav'),false,'unmounted: the drawer holds everything again');A.ok(!b.list.hasAttribute('data-rm-top'));
  const c0=m.mount();c0.draw(C);A.ok(m.attrs.has('data-rm-nav'));m.shell.apply({});A.equal(m.attrs.has('data-rm-nav'),false,'Unified off');
  m.shell.apply({uiUnified:true});A.ok(m.attrs.has('data-rm-nav'),'on again with the list still placed');
  m.shell.dispose();A.equal(m.attrs.size,0,'plugin disabled');c0.gone();A.equal(m.attrs.size,0);
  // A row whose action this Hermes does not list is not drawn, so its destination stays in the drawer.
  const some=live({extra:{listActions:()=>[{id:'nav.cron'},{id:'nav.profiles'}]}});t.after(some.restore);some.shell.apply({uiUnified:true});some.column=some.dom.column().col;
  some.mount().draw(some.regs[0].render().type);A.equal(some.attrs.get('data-rm-nav'),'profiles cron');
  // Where the drawer does not apply (narrow window, Hermes' layout), the list is not placed and nothing is named.
  for(const o of [{wide:false},{unifiedRoot:false}]){const n=live(o);t.after(n.restore);n.shell.apply({uiUnified:true});n.column=n.dom.column().col;
    const k=n.mount();k.draw(n.regs[0].render().type);A.equal(n.attrs.has('data-rm-nav'),false,JSON.stringify(o));A.ok(!k.list.hasAttribute('data-rm-top'),JSON.stringify(o));}
});

test('CHR-05 live: Hermes\' own rail key ([) opens and closes the drawer once Hermes has taken it, only where the drawer applies',t=>{
  const m=live();t.after(m.restore);m.shell.apply({uiUnified:true});
  A.deepEqual(m.winL.map(l=>[l[0],l[2]]),[['keydown',true],['hashchange',undefined],['popstate',undefined]]);
  const press=(o={})=>{const e={key:'[',defaultPrevented:false,...o};m.key(e);return e;};
  let e=press();e.defaultPrevented=true;m.flush();A.ok(m.attrs.has('data-rm-drawer'),'Hermes took the key: open');
  e=press();e.defaultPrevented=true;m.flush();A.ok(!m.attrs.has('data-rm-drawer'),'again: closed');
  press();m.flush();A.ok(!m.attrs.has('data-rm-drawer'),'Hermes did not take it (typing, a menu): nothing');
  for(const o of [{repeat:true},{metaKey:true},{ctrlKey:true},{altKey:true},{key:']'}]){e=press(o);e.defaultPrevented=true;m.flush();A.ok(!m.attrs.has('data-rm-drawer'),JSON.stringify(o));}
  m.shell.apply({});A.equal(m.winL.length,0,'off: the listener goes');
  const narrow=live({wide:false});t.after(narrow.restore);narrow.shell.apply({uiUnified:true});
  e={key:'[',defaultPrevented:true};narrow.key(e);narrow.flush();A.ok(!narrow.attrs.has('data-rm-drawer'),'narrow window: Hermes\' rail is back, no drawer');
  const native=live({unifiedRoot:false});t.after(native.restore);native.shell.apply({uiUnified:true});
  e={key:'[',defaultPrevented:true};native.key(e);native.flush();A.ok(!native.attrs.has('data-rm-drawer'),'Hermes\' layout (or a covered route): no drawer');
  // V6.2: no More row; Readmorph's shortcut still opens it.
  const r=live();t.after(r.restore);r.shell.apply({uiUnified:true});r.mount().draw(r.regs[0].render().type);
  r.regs[1].data.run();A.ok(r.attrs.has('data-rm-drawer'));
  r.shell.dispose();A.equal(r.winL.length,0);A.equal(r.docL.length,0);
});
