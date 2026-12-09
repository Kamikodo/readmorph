'use strict';
// Clarity (Workspace V4): a listed preset whose theme carries the V4 chrome colors, the system sans and the workspace tokens;
// no other family changes, and the workspace CSS reaches no app markup.
const {test}=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const src=p=>fs.readFileSync(path.join(__dirname,'../src',p+'.js'),'utf8');
const model=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','theme-css'].map(src).join('\n');
const api=Function(model+'\nreturn {preset,problem,makeTheme,themeNames,contrast};')();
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
