'use strict';
// Clarity (Workspace V4): a listed preset whose theme carries the V4 chrome colors, the system sans and the workspace tokens;
// no other family changes, and the workspace CSS reaches no app markup.
const {test}=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const src=p=>fs.readFileSync(path.join(__dirname,'../src',p+'.js'),'utf8');
const model=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','theme-css'].map(src).join('\n');
const api=Function(model+'\nreturn {preset,problem,makeTheme,themeNames,contrast,sidebarV6,normalizeUnified};')();
const markup=/\[data-(?:slot|tour|sidebar|testid|tree-[\w-]+|pane-host|titlebar-cluster)\b/;

test('Clarity: listed, valid, the V4 palettes and reading values',()=>{
  A.ok(api.themeNames.includes('Clarity'));
  const d=api.preset('Clarity');A.equal(api.problem(d),'');
  A.deepEqual([d.dark.bg,d.dark.surface,d.dark.text,d.dark.muted,d.dark.sidebar],['#181818','#202020','#ECECEC','#A4A4A4','#161616']);
  A.deepEqual([d.light.bg,d.light.surface,d.light.text,d.light.muted,d.light.sidebar],['#FDFDFD','#FFFFFF','#242424','#666666','#F7F7F7']);
  A.deepEqual([d.readingLayout.bodyFont,d.readingLayout.lineHeight,d.readingLayout.paragraphEm,d.readingLayout.lineWidthCh,d.readingLayout.bodyPx],['system',1.65,1.15,'max','']);
  for(const s of ['light','dark'])A.ok(api.contrast(d[s].textRoles.link,d[s].bg)>=4.5,s);
});

test('Clarity theme: chrome colors, system sans, workspace tokens only; other families untouched',()=>{
  const t=api.makeTheme({...api.preset('Clarity'),unified:{}},'okuma-temasi-a');
  A.deepEqual([t.colors.border,t.colors.accent,t.colors.sidebarBackground],['#DEDEDE','#E8E8E8','#F7F7F7']);
  A.deepEqual([t.darkColors.border,t.darkColors.accent,t.darkColors.sidebarBackground],['#303030','#2A2A2A','#161616']);
  A.match(t.typography.fontSans,/^-apple-system, BlinkMacSystemFont, system-ui/);
  for(const k of ['--portal-radius-frame: 8px','--portal-shadow-workspace: none','--portal-rail-glyph: 1.125rem',
    '--portal-composer-dock-fade: 0px','--portal-status-bar-height: 1.5rem','--portal-status-bar-open-inset: 2.375rem',
    '--portal-column-conversation: 48.125rem','--rm-sb-ready: #65B58D','--rm-sb-busy: #B93C42'])A.ok(t.customCSS.includes(k),k);
  // Hermes' Wide and Full reading widths stay the user's.
  A.match(t.customCSS,/:not\(\[data-portal-reading-width="wide"\], \[data-portal-reading-width="full"\]\) \{--portal-column-conversation/);
  const block=t.customCSS.split('\n').filter(l=>/radius-frame|column-conversation|--rm-sb-ready: #(65B58D|287B54)/.test(l)).join('\n');
  A.doesNotMatch(block,markup);A.doesNotMatch(block,/(?:^|[;{\s])(?:min-|max-)?width\s*:|display\s*:/);
  for(const f of api.themeNames.filter(n=>n!=='Clarity')){const o=api.makeTheme({...api.preset(f),unified:{}},'okuma-temasi-a');
    A.doesNotMatch(o.customCSS,/--portal-radius-frame|--portal-rail-width/,f);A.deepEqual(o.typography,{},f);}
});

test('Clarity V4 precision: unified canvas, selected fill, 44px composer through the existing composer selector, edge hidden with a focus frame',()=>{
  const t=api.makeTheme({...api.preset('Clarity'),unified:{}},'okuma-temasi-a'),css=t.customCSS;
  A.match(css,/:not\(\.dark\) \{--portal-skin-window: #FDFDFD; --portal-nav-fill-selected: #E8E8E8;/);
  A.match(css,/\.dark \{--portal-skin-window: #181818; --portal-nav-fill-selected: #2A2A2A;/);
  A.ok(css.includes(`[data-portal-composer] [data-slot='composer-surface'][data-slot] {padding: 3px; border-radius: 8px; box-shadow: none !important}`));
  A.match(css,/\[data-slot\]:focus-within \{box-shadow: none !important; border-color: color-mix\(in srgb, var\(--theme-foreground\) 55%, transparent\) !important\}/);
  A.match(css,/\.portal-composer-edge \{display: none\}/);
  // The composer selector is written once in the source (layout.js), shared by the Rounded composer group and Clarity.
  const layout=fs.readFileSync(path.join(__dirname,'../src/addons/layout.js'),'utf8');
  A.equal(layout.split("[data-portal-composer] [data-slot='composer-surface'][data-slot]").length-1,1);
  A.doesNotMatch(fs.readFileSync(path.join(__dirname,'../src/theme-css.js'),'utf8'),/\[data-portal-composer\]/);
});

test('Thin navigation icons: opt-in, eight Tabler masks keyed by Hermes glyph classes, glyph hidden only where matched, no markup attributes',()=>{
  A.equal(api.sidebarV6.navIcons({}),'');A.equal(api.sidebarV6.navIcons({sbNavIcons:false}),'');
  A.equal(api.sidebarV6.normalize({sbNavIcons:true}).navIcons,true);A.ok(api.sidebarV6.keys.includes('sbNavIcons'));
  const css=api.sidebarV6.navIcons({sbNavIcons:true});
  A.equal(Object.keys(api.sidebarV6.navIconSet).length,8);
  for(const cls of Object.keys(api.sidebarV6.navIconSet)){const g=cls.startsWith('codicon-')?`svg.codicon.${cls}`:`.${cls}`;
    A.ok(css.includes(`.portal-nav-row-icon > ${g} {visibility: hidden}`),cls);A.ok(css.includes(`.portal-nav-row-icon:has(> ${g})::before`),cls);}
  A.doesNotMatch(css,markup);A.doesNotMatch(css,/display\s*:\s*none/);
  A.equal((css.match(/mask: url\("data:image\/svg\+xml,/g)||[]).length,16);
  // Off by default in a stored look, and independent of Customize sidebar.
  const t=api.makeTheme({...api.preset('Calm'),unified:{sbNavIcons:true}},'okuma-temasi-a');A.match(t.customCSS,/portal-nav-row-icon/);
  A.doesNotMatch(api.makeTheme({...api.preset('Calm'),unified:{}},'okuma-temasi-a').customCSS,/portal-nav-row-icon/);
});
