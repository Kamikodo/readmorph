'use strict';
// Sidebar category: Hermes' own Redesigned sidebar tokens from the draft's unified record, the same values for preview and theme.
const {test}=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const src=p=>fs.readFileSync(path.join(__dirname,'../src',p+'.js'),'utf8');
const model=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','theme-css'].map(src).join('\n');
const api=Function(model+'\nreturn {sidebarV6,normalizeUnified,makeTheme,preset,colors,contrast,themeNames,duzen};')();
const {sidebarV6:sb}=api;
const draft=(unified)=>({...api.preset(api.themeNames[0]),unified});
// The review cue `hermes plugins validate` raises for app markup (catalog rule 8): the Sidebar CSS must add none.
const markup=/\[data-(?:slot|tour|sidebar|testid|tree-[\w-]+|pane-host|titlebar-cluster)\b/;

test('off by default: no CSS, no tokens, no preview values',()=>{
  const d=draft({});
  A.equal(sb.css(d.unified,d.light,d.dark),'');
  A.equal(sb.vars(d.unified,d.light),null);
  A.deepEqual(sb.previewVars(d.unified,d.light),{});
  A.equal(sb.css({sbOn:false,sbDensity:'compact'},d.light,d.dark),'');
  A.doesNotMatch(api.makeTheme(d,'okuma-temasi-a').customCSS,/portal-sidebar/);
});

test('density, radius and the stored-value checks',()=>{
  const d=draft({});
  const def=sb.vars({sbOn:true},d.dark), compact=sb.vars({sbOn:true,sbDensity:'compact',sbRadius:10},d.dark);
  A.equal(def['--portal-sidebar-chat-row'],'1.875rem');A.equal(def['--rm-sb-project-row'],'2rem');A.equal(def['--portal-sidebar-chat-radius'],'6px');
  // Compact is the approved V7 rhythm: 30px projects, 28px chats.
  A.equal(compact['--portal-sidebar-chat-row'],'1.75rem');A.equal(compact['--rm-sb-project-row'],'1.875rem');
  A.equal(compact['--portal-sidebar-row-radius'],'10px');A.equal(compact['--portal-sidebar-chat-radius'],'10px');
  // An unreadable value paints the default, and the storage boundary refuses it.
  A.equal(sb.vars({sbOn:true,sbRadius:13,sbDensity:'tight'},d.dark)['--portal-sidebar-chat-radius'],'6px');
  A.deepEqual(api.normalizeUnified({sbOn:true,sbDensity:'compact',sbRadius:0,sbStatus:false}),{sbOn:true,sbDensity:'compact',sbRadius:0,sbStatus:false});
  for(const bad of [{sbOn:'yes'},{sbDensity:'tight'},{sbRadius:13},{sbRadius:2.5},{sbStatus:1}])A.throws(()=>api.normalizeUnified(bad),/unified/);
});

test('theme CSS: Redesign-keyed light and dark blocks, minimal surfaces, no app markup selectors',()=>{
  const d=draft({sbOn:true,sbDensity:'compact',sbRadius:4});
  const css=sb.css(d.unified,d.light,d.dark), theme=api.makeTheme(d,'okuma-temasi-a').customCSS;
  A.ok(theme.includes(css));
  A.match(css,/:scope:root\[data-shell="portal"\]:is\(\.dark,:not\(\.dark\)\) \{--portal-sidebar-chat-row: 1\.75rem;/);
  for (const [mode,palette] of [[':not(.dark)',d.light],['.dark',d.dark]]) {
    const selectors=[':is(.dark,:not(.dark))',mode].map(m=>':scope:root[data-shell="portal"]'+m+' {');
    const entries=css.split('\n').filter(l=>selectors.some(s=>l.startsWith(s))).flatMap(l=>l.split('{')[1].slice(0,-1).split('; ').map(t=>t.split(': ')));
    A.deepEqual(Object.fromEntries(entries),sb.vars(d.unified,palette));
  }
  // V7: transparent tools and ordering bar, one neutral New chat fill, sans heading, flat agent card.
  for(const k of ['--portal-sidebar-action: transparent','--portal-sidebar-agent-rule-open: transparent','--portal-sidebar-wordmark-size: 0.9375rem'])A.ok(css.includes(k),k);
  A.match(css,/\.portal-new-session \{--portal-sidebar-action: var\(--rm-sb-new-chat\)\}/);
  A.match(css,/\.portal-agent-outline \{--portal-text-brand: transparent\}/);
  A.match(css,/--portal-font-display: var\(--portal-font-body\)/);
  for(const k of ['--portal-sidebar-machine-fill: transparent','--portal-sidebar-agent-shadow: 0 0 transparent','--portal-sidebar-agent-texture-opacity: 0'])A.ok(css.includes(k),k);
  A.doesNotMatch(css,/gradient|glow|drop-shadow/);
  A.doesNotMatch(css,markup);
  // Width, resizing and folding stay Hermes': no pane width, sash or collapse token, no width on any sidebar box.
  A.doesNotMatch(css,/sessions-pane|(?:^|[;{\s])(?:min-|max-)?width\s*:/);
  // CSS only, and small: no observers or timers come with it.
  // V6 adds the head buttons, count inks and caret rule (about 1KB).
  A.ok(css.length<7800,String(css.length));
  // Type: tokens on the sidebar box only — system sans, 13px names (chats 400, projects 500), 12px labels and ages; row heights unchanged.
  A.match(css,/\.portal-sidebar \{font-family: var\(--rm-sb-font\); --portal-font-body: var\(--rm-sb-font\); --portal-font-display: var\(--portal-font-body\); --portal-weight-display: 600; --portal-type-ui-size: var\(--rm-sb-text\); --portal-sidebar-row-weight: 400; --portal-sidebar-label-size: var\(--rm-sb-small\); --portal-sidebar-caption: var\(--rm-sb-small\); --portal-weight-semibold/);
  A.match(css,/--portal-weight-semibold: 500; --portal-space-compact: 0\.5rem\}/);A.ok(css.includes('--portal-sidebar-count-fill: color-mix('),'neutral count fill');
  A.match(css,/\.portal-project-item \{--portal-sidebar-chat-row: var\(--rm-sb-project-row\); --portal-weight-semibold: 500\}/);
  for(const k of ['--rm-sb-text: 0.8125rem','--rm-sb-small: 0.75rem','--rm-sb-font: var(--rm-ui-font, Inter, -apple-system'])A.ok(css.includes(k),k);
  for(const line of css.split("\n").filter(l=>/--portal-(font-body|type-ui-size)/.test(l)))A.match(line,/\] \.portal-sidebar \{/,line);
  // Every rule is inside the Redesigned shell; Classic never matches.
  for(const line of css.split('\n'))A.ok(line.replace(/^@media \((?:hover: hover\) and \(pointer: fine|prefers-reduced-motion: no-preference)\) \{/,'').startsWith(':scope:root[data-shell="portal"]'),line);
  // The shorter New chat never applies to touch: Hermes' touch-target height stays.
  A.match(css,/@media \(hover: hover\) and \(pointer: fine\) \{[^\n]*\.portal-new-session \{--portal-row-panel: var\(--rm-sb-new-chat-h\)\} [^\n]*\.portal-new-session > button \{block-size: var\(--rm-sb-new-chat-h\)\}\}/);
  for(const k of ['--portal-sidebar-agent-fill-open: transparent','--portal-sidebar-agent-avatar: 1.75rem','--portal-sidebar-inset: 1.5rem','--portal-sidebar-bleed: 0.5rem'])A.ok(css.includes(k),k);
});

test('status colors: busy uses a visible accent or foreground, unread a green with 3:1 on the sidebar and on its hover and open-row fills; off leaves Hermes colors',()=>{
  const over=(fg,bg,a)=>[1,3,5].map(i=>Math.round(a*parseInt(fg.slice(i,i+2),16)+(1-a)*parseInt(bg.slice(i,i+2),16)));
  for(const name of api.themeNames)for(const side of ['light','dark']){
    const p=api.preset(name)[side], v=sb.vars({sbOn:true},p), c=api.colors(p), g=v['--rm-sb-ready'];
    const accentReadable=[c.sidebarBackground,over(c.foreground,c.sidebarBackground,.05),over(c.foreground,c.sidebarBackground,.11)].every(f=>api.contrast(c.primary,f)>=3);
    A.equal(v['--rm-sb-working'],accentReadable&&c.primary!==c.destructive?c.primary:c.foreground,name+' '+side);
    // Either a green that reads on all three fills a row can have, or the text color (the color of Hermes' own unread dot).
    A.ok(g===c.foreground||[c.sidebarBackground,over(c.foreground,c.sidebarBackground,.05),over(c.foreground,c.sidebarBackground,.11)].every(f=>api.contrast(g,f)>=3),name+' '+side+' '+g);
  }
  const d=draft({sbOn:true,sbStatus:false}), css=sb.css(d.unified,d.light,d.dark);
  A.doesNotMatch(css,/portal-indicator|--rm-sb-working|--rm-sb-ready/);
  const on=sb.css({sbOn:true},d.light,d.dark);
  A.match(on,/\.portal-sidebar \.portal-indicator-spin \{color: var\(--rm-sb-working\)\}/);
  // Green is Hermes' own unread dot (a finished turn not yet opened), recolored and nothing else: Hermes lights and clears it.
  A.match(on,/\.portal-sidebar \.portal-row-mark\[data-state="unread"\] > \.portal-indicator-dot--unread \{background: var\(--rm-sb-ready\)\}/);
  // A settled (idle) chat gets no mark from Readmorph, and no generated content is drawn in any row mark.
  A.doesNotMatch(on,/data-state="idle"|portal-row-mark[^{]*::before/);
  A.equal((on.match(/unread/g)||[]).length,2);
  A.doesNotMatch(on,/needs-input|attention|indicator-error|indicator-orbit/);
  A.doesNotMatch(on.split('\n').filter(l=>l.includes('unread')).join('\n'),markup);
});

test('1.3.1 options: off by default, each on its own, no app markup selectors, accessible names kept',()=>{
  const d=draft({}), base={sbOn:true,sbDensity:'compact',sbRadius:8}, css=u=>sb.css(u,d.light,d.dark);
  // Off unless stored true: a 1.3.0 record paints exactly what 1.3.0 painted.
  A.deepEqual([sb.normalize(base).hideCounts,sb.normalize(base).hideWorking,sb.normalize(base).sections],[false,false,false]);
  const plain=css(base);
  A.doesNotMatch(plain,/portal-project-count|portal-session-meta \{display|portal-collapsed-rollup|rm-sb-l-|--rm-sb-guide/);
  A.ok(plain.includes('.portal-project-chats::before {content: none}'));
  A.ok(plain.includes('.portal-session-item:is(:hover, :focus-within) > .portal-session-row .portal-session-meta > time {opacity: 1}'));
  A.ok(plain.includes('.portal-project-item:is(:hover, :focus-within) .portal-project-chevron {opacity: 1}'));
  A.ok(plain.includes('[data-tone="online"] .portal-status-value {color: var(--portal-sidebar-meta)}'));
  A.match(plain,/--rm-sb-indent: 0px/);
  // With the category off, the options paint nothing.
  A.equal(css({sbHideCounts:true,sbHideWorking:true,sbSections:true}),'');
  // Counts: visually hidden, never display:none, so the project button's text name keeps its count.
  const counts=css({...base,sbHideCounts:true});
  A.match(counts,/\.portal-project-count \{position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset\(50%\)/);
  A.doesNotMatch(counts,/portal-project-count \{[^}]*(display: none|visibility)/);
  // Working text: only running chats (working, stalled) and a folded project's running summary; the spinner glyph is never hidden.
  const working=css({...base,sbHideWorking:true});
  A.match(working,/\.portal-session-row:has\(> \.portal-row-mark:is\(\[data-state="working"\], \[data-state="stalled"\]\)\) > \.portal-session-meta \{display: none\}/);
  A.match(working,/\.portal-collapsed-rollup--project:is\(\[data-state="working"\], \[data-state="stalled"\]\) \.portal-type-slot \{display: none\}/);
  for(const line of working.split('\n').filter(l=>l.includes('display: none')))A.match(line,/ > \.portal-session-meta \{display: none\}$| \.portal-type-slot \{display: none\}$/,line);
  A.doesNotMatch(working.split("\n").filter(l=>l.includes("display: none")).join("\n"),/unread|needs-input|failed|delegating|background\b/);
  // Sections: generated text with an empty alternative (not content, not a heading), only above non-empty lists.
  const sections=css({...base,sbSections:true});
  A.match(sections,/\.portal-agent-projects:has\(\.portal-project-group\)::before \{content: var\(--rm-sb-l-projects\) \/ "";/);
  A.match(sections,/\.portal-agent-projects:has\(\.portal-project-group\) \+ \.portal-session-list:has\(\.portal-session-item\)::before \{content: var\(--rm-sb-l-chats\) \/ "";/);
  A.match(sections,/:scope:root\[data-shell="portal"\] \.portal-sidebar \{--rm-sb-l-projects: "Projects"; --rm-sb-l-chats: "Chats"\}/);
  A.match(sections,/:lang\(de\) \.portal-sidebar \{--rm-sb-l-projects: "Projekte"/);
  A.ok(sections.indexOf(':lang(zh-Hant)')>sections.indexOf(':lang(zh)'),'zh-Hant after zh');
  A.match(sections,/--rm-sb-indent: 0px/);A.match(sections,/\.portal-project-chats::before \{content: none\}/);
  A.doesNotMatch(sections.split('\n').filter(l=>/rm-sb-l-|portal-project-chats|portal-agent-projects/.test(l)).join('\n'),/role|aria-|heading/);
  // All together: no app markup selectors (rule 8), Redesign-scoped, no width, still small.
  const all=css({...base,sbHideCounts:true,sbHideWorking:true,sbSections:true});
  A.doesNotMatch(all,markup);A.doesNotMatch(all,/(?:^|[;{\s])(?:min-|max-)?width\s*:/);A.ok(all.length<11000,String(all.length));
  for(const line of all.split('\n'))A.ok(line.replace(/^@media \((?:hover: hover\) and \(pointer: fine|prefers-reduced-motion: no-preference)\) \{/,'').startsWith(':scope:root[data-shell="portal"]'),line);
  // Stored as booleans only; Reset sidebar clears them.
  A.deepEqual(api.normalizeUnified({sbHideCounts:true,sbHideWorking:false,sbSections:true}),{sbHideCounts:true,sbHideWorking:false,sbSections:true});
  for(const bad of [{sbHideCounts:1},{sbHideWorking:'yes'},{sbSections:null}])A.throws(()=>api.normalizeUnified(bad),/unified/);
  for(const k of ['sbHideCounts','sbHideWorking','sbSections'])A.ok(sb.keys.includes(k),k);
});

test('the preview gets the same values under panel-local names',()=>{
  const d=draft({sbOn:true,sbDensity:'compact',sbRadius:9});
  for(const side of ['light','dark']){
    const live=sb.vars(d.unified,d[side]), preview=sb.previewVars(d.unified,d[side]);
    A.equal(Object.keys(preview).length,Object.keys(live).length);
    for(const [k,v] of Object.entries(live))A.equal(preview[k.replace(/^--(?:portal-sidebar|portal-device|rm-sb)-/,'--rm-p-')],v,k);
    A.ok(Object.keys(preview).every(k=>k.startsWith('--rm-p-')));
  }
});

test('Layout → Sidebar styling leaves the Redesigned sidebar to this category and keeps Classic as it was',()=>{
  const v={...api.duzen.defaults,sidebarEdges:true}, classic=api.duzen.css(':root',v), portal=api.duzen.css(":root[data-shell='portal']",v,undefined,{portal:true});
  A.match(classic,/sessions-sidebar/);A.match(classic,/--ui-row-active-background/);
  A.doesNotMatch(portal,/sessions-sidebar|--ui-row-active-background|rounded-full/);
  // The chat edge stays in both shells.
  A.match(portal,/\[data-chat-surface\] \{\n  border-inline-start/);
});

test('V5: Hide filter summary and Compact device row are a preference of their own, never part of a look record',()=>{
  const sb=api.sidebarV6,x=sb.extras,P=api.preset('Clarity'),css=u=>sb.css(u,P.light,P.dark),R=':root[data-shell="portal"]';
  // On unless stored false; anything unreadable reads as both on.
  for(const raw of [undefined,null,{},[],'x',{hideFilterBar:true,compactDevice:1}])A.deepEqual(x.normalize(raw),{hideFilterBar:true,compactDevice:true});
  A.deepEqual(x.normalize({hideFilterBar:false}),{hideFilterBar:false,compactDevice:true});
  // Stored: only what is off; nothing at all while both are on.
  A.equal(x.stored(x.normalize({})),undefined);A.deepEqual(x.stored(x.normalize({compactDevice:false})),{compactDevice:false});
  A.deepEqual(x.stored({hideFilterBar:false,compactDevice:false}),{hideFilterBar:false,compactDevice:false});
  // Each rule on its own. The summary is clipped out of view, never display:none, and comes back while focus is inside it.
  const both=x.css(R,x.normalize({}));
  A.equal(both,R+' .portal-sidebar {--portal-sidebar-machine-head: 1.75rem}\n'+R+' .portal-sidebar .portal-sidebar-filter-bar:not(:focus-within) {position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap}');
  A.doesNotMatch(both,/display: none|visibility|:has\(/);
  A.equal(x.css(R,{hideFilterBar:false,compactDevice:true}),R+' .portal-sidebar {--portal-sidebar-machine-head: 1.75rem}');
  A.doesNotMatch(x.css(R,{hideFilterBar:true,compactDevice:false}),/machine-head/);A.equal(x.css(R,{hideFilterBar:false,compactDevice:false}),'');
  // The look record is as 1.3.1 knows it: the theme sheet has neither rule, the device row keeps the density's height,
  // and a record carrying either name is refused (so none can be written).
  const on=css({sbOn:true});A.doesNotMatch(on,/portal-sidebar-filter-bar/);A.match(on,/--portal-sidebar-machine-head: 2\.25rem/);
  A.match(css({sbOn:true,sbDensity:'compact'}),/--portal-sidebar-machine-head: 2rem/);
  for(const bad of [{sbHideFilterBar:false},{sbCompactDevice:false},{hideFilterBar:false}])A.throws(()=>api.normalizeUnified(bad),/unified/);
  for(const k of sb.keys)A.doesNotMatch(k,/FilterBar|CompactDevice/);
});

test('sidebar font sizes validate and scale heading, text and metadata together',()=>{
  for(const n of [10,17,12.5,'14'])A.throws(()=>api.normalizeUnified({sbFontSize:n}),/unified/);
  for(let n=11;n<=16;n++){
    const u=api.normalizeUnified({sbOn:true,sbFontSize:n}),d=draft(u);
    const vars=sb.vars(u,d.dark);
    A.equal(vars['--rm-sb-text'],n/16+'rem');
    A.equal(vars['--rm-sb-small'],(n-1)/16+'rem');
    A.equal(vars['--portal-sidebar-wordmark-size'],(n+2)/16+'rem');
    A.ok(sb.keys.includes('sbFontSize'));
  }
});
