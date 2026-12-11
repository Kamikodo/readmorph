'use strict';
// Consistency polish for Kamikodo in the Redesigned interface: one row radius in the chat list, the composer picker arrow in Hermes' own ink,
// and Compact Overview shown in the Sidebar tab's preview. Tokens only; no new markup hook.
const {test}=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const theme=read('src/theme-css.js'), tab=read('src/panel/sidebar-tab.js'), preview=read('src/panel/css/preview.css'), bundle=read('desktop/plugin.js');

test('chat list rows round like chat and rail rows: Hermes\' row token is 6px, beside the 4px control radius',()=>{
  A.match(theme,/--portal-radius-card: 8px; --portal-radius-control: 4px; `\n(?:\s*\/\/.*\n)+\s*\+ `--portal-sidebar-row-radius: 6px; `/);
  A.equal(theme.split('--portal-sidebar-row-radius').length-1,1,'set once, as a token');
  // The Sidebar tab's Corner radius still sets the same token on the list itself, so the person's own value wins there.
  A.match(read('src/addons/sidebar-v6.js'),/'--portal-sidebar-row-radius':v\.radius\+'px'/);
});

// V6 A11-03: the 70% opacity on the pickers' arrow is gone (it fell to about 1.9:1); the arrow keeps Hermes' own ink and turn.
test('the composer pickers\' arrow keeps Hermes\' own ink: no opacity, turn or color rule from the theme',()=>{
  A.doesNotMatch(theme,/portal-composer-pill-caret \{/);
  A.doesNotMatch(bundle,/portal-composer-pill-caret \{[^}]*(?:opacity|transform|rotate|display|color)/);
});

// V6.4: the Overview sample is its own view (the preview's Sidebar / Overview segment); Compact Overview on draws the one 32px row,
// off draws Hermes' own two lines (rt-ov-native).
test('the Sidebar preview shows Compact Overview as one 32px row (20px avatar, 13px semibold name) only while its switch is on',()=>{
  A.match(tab,/if\(view!=='overview'\)return sample;/);
  A.match(tab,/className:'rt-ov'\+\(shellOptions\.overview\?'':' rt-ov-native'\),'aria-hidden':true/);
  A.doesNotMatch(tab,/rt-sb-pair/);

  A.match(preview,/\.rt-ov-agent\{[^}]*min-block-size:32px/);A.match(preview,/\.rt-ov-avatar\{[^}]*inline-size:20px;block-size:20px/);
  A.match(preview,/\.rt-ov-name\{[^}]*font-size:13px;font-weight:600/);
  // The live rule it mirrors (unified-shell.js): 2rem orb, 0.9375rem / 600 name.
  const shell=read('src/addons/unified-shell.js');
  A.match(shell,/portal-overview-orb \{grid-row: 1 \/ span 2; inline-size: 2rem; block-size: 2rem/);A.match(shell,/portal-overview-name \{[^}]*font-size: 0\.9375rem; font-weight: 600/);
  for(const s of ['rt-ov-agent','--portal-sidebar-row-radius: 6px'])A.ok(bundle.includes(s),'bundle: '+s);
});
