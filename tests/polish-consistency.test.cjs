'use strict';
// Consistency polish for Kamikodo in the Redesigned interface: one row radius in the chat list, a readable picker arrow in the composer,
// and Compact Overview shown in the Sidebar tab's preview. Tokens and one opacity only; no new markup hook.
const {test}=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const theme=read('src/theme-css.js'), tab=read('src/panel/sidebar-tab.js'), preview=read('src/panel/css/preview.css'), bundle=read('desktop/plugin.js');

test('chat list rows round like chat and rail rows: Hermes\' row token is 6px, beside the 4px control radius',()=>{
  A.match(theme,/--portal-radius-card: 8px; --portal-radius-control: 4px; `\n(?:\s*\/\/.*\n)+\s*\+ `--portal-sidebar-row-radius: 6px; `/);
  A.equal(theme.split('--portal-sidebar-row-radius').length-1,1,'set once, as a token');
  // The Sidebar tab's Corner radius still sets the same token on the list itself, so the person's own value wins there.
  A.match(read('src/addons/sidebar-v6.js'),/'--portal-sidebar-row-radius':v\.radius\+'px'/);
});

test('the composer pickers\' arrow is drawn at 70% through the existing composer selector, opacity only',()=>{
  A.match(theme,/`\$\{card\} \.portal-composer-pill-caret \{opacity: 0\.7\}`/);
  A.equal(theme.split('portal-composer-pill-caret').length-1,1);
  A.doesNotMatch(theme,/portal-composer-pill-caret \{[^}]*(?:transform|rotate|display|color)/,'the open picker\'s turn and the ink stay Hermes\'');
});

test('the Sidebar preview shows Compact Overview as one 32px row (20px avatar, 13px semibold name) only while its switch is on',()=>{
  A.match(tab,/if\(!shellOptions\.overview\)return sample;/);
  A.match(tab,/className:'rt-ov','aria-hidden':true/);
  A.match(preview,/\.rt-ov-agent\{[^}]*min-block-size:32px/);A.match(preview,/\.rt-ov-avatar\{[^}]*inline-size:20px;block-size:20px/);
  A.match(preview,/\.rt-ov-name\{[^}]*font-size:13px;font-weight:600/);
  // The live rule it mirrors (unified-shell.js): 2rem orb, 0.9375rem / 600 name.
  const shell=read('src/addons/unified-shell.js');
  A.match(shell,/portal-overview-orb \{grid-row: 1 \/ span 2; inline-size: 2rem; block-size: 2rem/);A.match(shell,/portal-overview-name \{[^}]*font-size: 0\.9375rem; font-weight: 600/);
  for(const s of ['rt-ov-agent','portal-composer-pill-caret {opacity: 0.7}','--portal-sidebar-row-radius: 6px'])A.ok(bundle.includes(s),'bundle: '+s);
});
