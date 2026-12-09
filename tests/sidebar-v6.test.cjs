'use strict';
// Sidebar category: Hermes' own Redesigned sidebar tokens from the draft's unified record, the same values for preview and theme.
const {test}=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const src=p=>fs.readFileSync(path.join(__dirname,'../src',p+'.js'),'utf8');
const model=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','theme-css'].map(src).join('\n');
const api=Function(model+'\nreturn {sidebarV6,normalizeUnified,makeTheme,preset,colors,contrast,themeNames};')();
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
  A.equal(def['--portal-sidebar-chat-row'],'2rem');A.equal(def['--portal-sidebar-pin-row'],'2rem');A.equal(def['--portal-sidebar-chat-radius'],'6px');
  A.equal(compact['--portal-sidebar-chat-row'],'1.75rem');A.equal(compact['--portal-sidebar-pin-row'],'1.875rem');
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
  A.match(css,/:scope:root\[data-shell="portal"\]:not\(\.dark\) \{--portal-sidebar-chat-row: 1\.75rem;/);
  A.match(css,/:scope:root\[data-shell="portal"\]\.dark \{--portal-sidebar-chat-row: 1\.75rem;/);
  for(const k of ['--portal-sidebar-machine-fill: transparent','--portal-sidebar-agent-shadow: 0 0 transparent','--portal-sidebar-agent-texture-opacity: 0'])A.ok(css.includes(k),k);
  A.doesNotMatch(css,/gradient|glow|drop-shadow/);
  A.doesNotMatch(css,markup);
  // Width, resizing and folding stay Hermes': no pane width, sash or collapse token, no width on any sidebar box.
  A.doesNotMatch(css,/sessions-pane|(?:^|[;{\s])(?:min-|max-)?width\s*:/);
  // CSS only, and small: no observers or timers come with it.
  A.ok(css.length<3000,String(css.length));
  // Every rule is inside the Redesigned shell; Classic never matches.
  for(const line of css.split('\n'))A.ok(line.startsWith(':scope:root[data-shell="portal"]'),line);
});

test('status colors: busy is the palette red, ready a green with 3:1 on the sidebar; off leaves Hermes colors',()=>{
  for(const name of api.themeNames)for(const side of ['light','dark']){
    const p=api.preset(name)[side], v=sb.vars({sbOn:true},p), c=api.colors(p);
    A.equal(v['--rm-sb-busy'],c.destructive,name+' '+side);
    A.ok(v['--rm-sb-ready']===c.foreground||api.contrast(v['--rm-sb-ready'],c.sidebarBackground)>=3,name+' '+side);
  }
  const d=draft({sbOn:true,sbStatus:false}), css=sb.css(d.unified,d.light,d.dark);
  A.doesNotMatch(css,/portal-indicator|--rm-sb-busy|--rm-sb-ready/);
  A.match(sb.css({sbOn:true},d.light,d.dark),/\.portal-sidebar \.portal-indicator-spin \{color: var\(--rm-sb-busy\)\}/);
});

test('the preview gets the same values under panel-local names',()=>{
  const d=draft({sbOn:true,sbDensity:'compact',sbRadius:9});
  for(const side of ['light','dark']){
    const live=sb.vars(d.unified,d[side]), preview=sb.previewVars(d.unified,d[side]);
    A.equal(Object.keys(preview).length,Object.keys(live).length);
    for(const [k,v] of Object.entries(live))A.equal(preview[k.replace(/^--(?:portal-sidebar|rm-sb)-/,'--rm-p-')],v,k);
    A.ok(Object.keys(preview).every(k=>k.startsWith('--rm-p-')));
  }
});
