'use strict';
// V6 main sidebar, the Customize sidebar half (addons/sidebar-v6.js): NAV-04, NAV-05, NAV-07, NAV-08, NAV-09, NAV-10, NAV-12, NAV-13.
// Every change is a Hermes token (or a rule on one undocumented class with a native fallback), only while Customize sidebar is on.
const {test}=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const src=p=>fs.readFileSync(path.join(__dirname,'../src',p+'.js'),'utf8');
const model=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','theme-css'].map(src).join('\n');
const api=Function(model+'\nreturn {sidebarV6,preset,colors,contrast,themeNames,blend,makeTheme};')();
const sb=api.sidebarV6, markup=/\[data-(?:slot|tour|sidebar|testid|tree-[\w-]+|pane-host|titlebar-cluster)\b/;
const hex=a=>'#'+a.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
const P=api.preset('Clarity'), css=u=>sb.css(u,P.light,P.dark);

test('NAV-04: the device row green is the unread green where it reads as 12px text (4.5:1 on the sidebar and its hover fill), else Hermes\' own',()=>{
  let bound=0;
  for(const name of api.themeNames)for(const side of ['light','dark']){
    const p=api.preset(name)[side], c=api.colors(p), v=sb.vars({sbOn:true},p), g=v['--portal-sidebar-green'];
    if(g===undefined)continue;
    bound++;
    A.equal(g,v['--rm-sb-ready'],name+' '+side+': dot, text and unread are one green');
    for(const f of [c.sidebarBackground,hex(api.blend(c.foreground,c.sidebarBackground,.05))])A.ok(api.contrast(g,f)>=4.5,`${name} ${side} ${g} on ${f}: ${api.contrast(g,f).toFixed(2)}`);
  }
  // Every dark palette and Midnight light (a deep green on its tinted ground) are bound; the other light palettes keep Hermes' tone.
  A.equal(bound,9);
  for(const name of api.themeNames)A.ok(sb.vars({sbOn:true},api.preset(name).dark)['--portal-sidebar-green'],name);
  // Status colors off: Hermes' green everywhere. Pending and offline tones are never set.
  for(const name of api.themeNames)A.equal(sb.vars({sbOn:true,sbStatus:false},api.preset(name).dark)['--portal-sidebar-green'],undefined);
  A.doesNotMatch(css({sbOn:true}),/--portal-sidebar-orange|--portal-status-pending|--portal-status-online/);
});

test('NAV-05: the Agents count and a running chat\'s status in the meta grey; spinner, unread, needs-input and error inks untouched',()=>{
  const on=css({sbOn:true});
  A.ok(on.includes(' .portal-sidebar :is(.portal-section-count, .portal-type-seg[data-tone="brand"]) {--portal-text-brand: var(--portal-sidebar-meta)}'));
  const line=on.split('\n').find(l=>l.includes('portal-section-count'));
  A.doesNotMatch(line,/attention|unread|needs-input|error|indicator|hidden-dot/);
  A.doesNotMatch(on,/\.portal-sidebar \{[^}]*--portal-text-brand/,'never on the whole sidebar (the hidden agents\' unread dot reads it)');
});

test('NAV-07/08/09/12/13: one left line, one label column, one caret column, a 15px heading with 28px buttons, plain keycaps',()=>{
  const v=sb.vars({sbOn:true},P.dark), px=k=>parseFloat(v[k])*16;
  // Fills at 16px: New chat on the gutter, the agent card and its rows with no extra inset.
  A.equal(px('--portal-sidebar-inset')-px('--portal-sidebar-bleed'),16);A.equal(px('--portal-sidebar-agent-inset'),0);
  // First items at 24px: Chats, section caption and device dot (gutter + bleed), New chat's icon, the avatar.
  A.equal(px('--portal-sidebar-head-start'),24);A.equal(px('--portal-sidebar-inset'),24);A.equal(16+px('--portal-sidebar-action-pad'),24);A.equal(16+px('--portal-sidebar-agent-pad-start'),24);
  A.equal(px('--portal-sidebar-head-end'),16,'the head\'s buttons end on the fills\' edge');
  // Labels: 6px after a 16px icon (New chat) = a project's 8px after its 14px folder.
  A.equal(16+px('--portal-sidebar-action-gap'),14+8);
  // Carets: the agent card's 24px caret and the 12px project chevron share a centre; the card keeps 3px for the focus ring.
  const agentCaret=px('--portal-sidebar-agent-pad-end')-8+12, chevron=px('--portal-sidebar-chat-end')+6;
  A.equal(agentCaret,chevron);A.ok(px('--portal-sidebar-agent-pad-end')-8>=3);
  A.equal(v['--portal-sidebar-wordmark-size'],'0.9375rem');
  A.equal(v['--portal-sidebar-action-key'],'transparent');A.match(v['--portal-sidebar-action-rim'],/^color-mix/,'the rim outlines the search field: kept');
  const on=css({sbOn:true});
  A.ok(on.includes('@media (hover: hover) and (pointer: fine) {:scope:root[data-shell="portal"] .portal-sidebar {--portal-sidebar-search-button: 1.75rem}}'));
  A.doesNotMatch(on.split('\n').filter(l=>l.includes('search-button')&&!l.startsWith('@media (hover: hover) and (pointer: fine)')).join('\n'),/search-button/,'touch keeps Hermes\' target');
  // The preview gets every new value under its own names.
  for(const k of ['--rm-p-inset','--rm-p-agent-inset','--rm-p-action-pad','--rm-p-action-gap','--rm-p-agent-pad-start','--rm-p-agent-pad-end','--rm-p-head-start','--rm-p-green'])A.ok(k in sb.previewVars({sbOn:true},P.dark),k);
});

test('NAV-10: carets point to the text\'s end when closed and down when open, by aria-expanded; name and state stay Hermes\'',()=>{
  const on=css({sbOn:true}), lines=on.split('\n').filter(l=>l.includes('portal-caret-flip'));
  A.equal(lines.length,4);
  A.ok(lines.includes(':scope:root[data-shell="portal"] .portal-sidebar .portal-caret-flip {transform: rotate(-90deg) !important}'));
  A.ok(lines.includes(':scope:root[data-shell="portal"] .portal-sidebar .portal-caret-flip:dir(rtl) {transform: rotate(90deg) !important}'));
  A.ok(lines.includes(':scope:root[data-shell="portal"] .portal-sidebar [aria-expanded="true"] > .portal-caret-flip {transform: none !important}'));
  // The open rule comes after the closed ones (same specificity), motion only without reduced motion, no app markup selector.
  A.ok(on.indexOf('[aria-expanded="true"] > .portal-caret-flip')>on.indexOf('.portal-caret-flip:dir(rtl)'));
  A.ok(lines.some(l=>l.startsWith('@media (prefers-reduced-motion: no-preference) {')&&l.includes('transition: transform')));
  for(const l of lines)A.doesNotMatch(l,markup);
  A.doesNotMatch(on,/aria-label|role=/);
});

test('V6 changes are off with Customize sidebar off, and the theme sheet adds no app markup selector',()=>{
  A.equal(css({}),'');A.equal(sb.vars({},P.dark),null);
  const theme=api.makeTheme({...P,unified:{sbOn:false}},'okuma-temasi-a').customCSS;
  A.doesNotMatch(theme,/portal-caret-flip|search-button|--portal-sidebar-green|portal-section-count/);
  A.doesNotMatch(css({sbOn:true,sbSections:true,sbHideCounts:true,sbHideWorking:true}),markup);
});

// Each Hermes token Readmorph sets is defined in Hermes' token sheet and read by Hermes' own CSS (a renamed one would be dead).
const hermes=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/src');
test('every V6 Hermes token is defined and read in Hermes\' source',{skip:!fs.existsSync(hermes)&&'Hermes source not present'},()=>{
  const read=f=>fs.readFileSync(path.join(hermes,f),'utf8');
  const tokens=read('app/redesign/tokens/sidebar.css'), sheets=['app/chat/sidebar/portal/portal-sidebar.css','app/redesign/tokens/sidebar.css'].map(read).join('\n');
  for(const k of ['--portal-sidebar-green','--portal-sidebar-head-start','--portal-sidebar-head-end','--portal-sidebar-inset','--portal-sidebar-agent-inset','--portal-sidebar-action-pad','--portal-sidebar-action-gap','--portal-sidebar-agent-pad-start','--portal-sidebar-agent-pad-end','--portal-sidebar-chat-end','--portal-sidebar-wordmark-size','--portal-sidebar-search-button','--portal-sidebar-action-key']){
    A.match(tokens,new RegExp('^\\s*'+k+':','m'),k+' defined');A.ok(sheets.includes('var('+k+')'),k+' read');
  }
  A.ok(read('app/chat/sidebar/portal/portal-sidebar.css').includes('.portal-caret-flip'));
  A.ok(read('app/chat/sidebar/portal/portal-sidebar-indicators.css').includes(".portal-type-seg[data-tone='brand'] {\n  color: var(--portal-text-brand);"));
});
