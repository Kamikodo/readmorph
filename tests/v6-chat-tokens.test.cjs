'use strict';
const {withoutDensity,withoutActions}=require('./portal-density-contract.cjs');
const {withoutReserve,withoutFooterScope,localHooks,withPierreColors,withFramelessTables}=require('./v623-layout-delta.cjs');
// V6 chat + app-chrome tokens (catalog CH-01, CH-03, CH-06, CH-07, CM-01, AG-02, A11-01..05, CHR-03, CHR-07, CHR-08).
// Every change is Kamikodo's (family key Clarity): other families' theme CSS stays byte-identical to the V6 base, and the shared
// Layout sheet differs only by var() hooks whose fallbacks are the base's own values (so computed styles cannot change without Kamikodo).
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {canon}=require('./selector-canon.cjs');
const root=path.join(__dirname,'..'),BASE=process.env.RT_V6_BASE||'8cede43';
const files=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','theme-css'];
const names='preset,problem,makeTheme,themeNames,familyNames,readDraft,appliedDraft,readRecords,storedDraftFieldsOK,validAppearanceRecord,shapeProblem,appLayoutCSS,okumaDuzeni,duzen,clarityReading,layoutDefaults';
const build=read=>Function(files.map(read).join('\n')+`\nreturn {${names}};`)();
const now=build(f=>fs.readFileSync(path.join(root,'src',f+'.js'),'utf8'));
let base,skipBase=false;
try{base=build(f=>execFileSync('git',['show',`${BASE}:src/${f}.js`],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']}));}catch(e){skipBase=`needs the V6 base commit ${BASE}`;}
const css=(api,family,extra={})=>api.makeTheme({...api.preset(family),unified:{},...extra},'okuma-temasi-a').customCSS;
const markup=/\[data-(?:slot|tour|sidebar|testid|tree-[\w-]+|pane-host|titlebar-cluster)\b/g;

// ── CH-01: the 75ch default reaches only fresh picks ────────────────────────────────────────────────────────────────────────────
test('CH-01: a fresh Kamikodo pick reads at 75ch; 75 is a value every build already accepts',()=>{
  A.equal(now.preset('Clarity').readingLayout.lineWidthCh,75);
  A.equal(now.clarityReading.lineWidthCh,75);
  // The card pick (drafts.js resetPalette) lays clarityReading over whatever the draft held: the stored 'max' does not survive a fresh pick.
  A.equal(now.okumaDuzeni.normalize({...now.okumaDuzeni.normalize({lineWidthCh:'max'}),...now.clarityReading}).lineWidthCh,75);
  const out=css(now,'Clarity');
  A.match(out,/max-width: min\(100%, 75ch\);/);A.match(out,/--rt-prose-width: 75ch;/);
  // Tables keep the full column: the measure reaches prose outside tables and code (structures are excluded).
  A.match(out,/:not\(pre \*, table \*, \[data-slot="code-card"\] \*, \[data-streamdown="code-block"\] \*\)/);
});

test('CH-01: a stored Kamikodo look with Max keeps Max (applied record and saved theme), and renders it',()=>{
  const draft={...now.preset('Clarity'),readingLayout:now.okumaDuzeni.normalize({bodyFont:'system',lineHeight:1.65,paragraphEm:1.15,lineWidthCh:'max'})};
  const applied={slot:'a',draft,builtIn:true};
  A.ok(now.validAppearanceRecord('uygulanan',applied));
  const d=now.appliedDraft(applied,[]);A.equal(d.readingLayout.lineWidthCh,'max');
  const out=now.makeTheme(d,'okuma-temasi-a').customCSS;
  A.doesNotMatch(out,/75ch|--rt-prose-width: /);A.match(out,/max-width: 100%;/);
  const {rows,damaged}=now.readRecords([{name:'Mine',draft}]);A.equal(damaged,false);A.equal(rows[0].draft.readingLayout.lineWidthCh,'max');
});

test('CH-01: records reach the same reading layout in this build and the base (no fallback reaches clarityReading)',{skip:skipBase},()=>{
  const p=now.preset('Clarity'),{readingLayout,...noLayout}=p;
  const records=[{...p,readingLayout:{...readingLayout,lineWidthCh:'max'}},{...p,readingLayout:{...readingLayout,lineWidthCh:55}},
    noLayout,{...p,readingLayout:{bodyFont:'system'}},{...p,readingLayout:{}}];
  for(const r of records){
    const a=now.readDraft(structuredClone(r)).readingLayout,b=base.readDraft(structuredClone(r)).readingLayout;
    A.deepEqual(a,b,JSON.stringify(r.readingLayout));
    A.deepEqual(now.appliedDraft({slot:'a',draft:structuredClone(r),builtIn:true},[]).readingLayout,base.appliedDraft({slot:'a',draft:structuredClone(r),builtIn:true},[]).readingLayout);
  }
  // Without a stored layout a record keeps the 65ch migration value, as before; with a partial one the control's own 75.
  A.equal(now.readDraft(structuredClone(noLayout)).readingLayout.lineWidthCh,65);
  A.equal(now.readDraft({...p,readingLayout:{bodyFont:'system'}}).readingLayout.lineWidthCh,75);
});

test('CH-01: a look this build writes is accepted by the base build\'s validation; same keys as before',{skip:skipBase},()=>{
  const fresh=now.preset('Clarity'),old=base.preset('Clarity');
  A.deepEqual(Object.keys(fresh).sort(),Object.keys(old).sort());A.deepEqual(Object.keys(fresh.readingLayout).sort(),Object.keys(old.readingLayout).sort());
  A.ok(base.storedDraftFieldsOK(structuredClone(fresh)));A.equal(base.shapeProblem(base.readDraft(structuredClone(fresh))),'');
  A.ok(base.validAppearanceRecord('uygulanan',{slot:'a',draft:structuredClone(fresh),builtIn:true}));
  A.equal(base.readRecords([{name:'New',draft:structuredClone(fresh)}]).damaged,false);
  A.equal(base.readDraft(structuredClone(fresh)).readingLayout.lineWidthCh,75);
});

test('CHR-02: Kamikodo clears only the chat tab bar tools group\'s resting chrome fill; other families do not',()=>{
  A.match(css(now,'Clarity'),/ \.portal-chat-bar-tools \{--portal-surface-chrome: transparent\}/);
  A.doesNotMatch(css(now,'Clarity'),/--portal-surface-chrome-(?:hover|pressed)/,'hover and pressed keep Hermes\' fills');
  for(const f of now.familyNames.filter(f=>f!=='Clarity'))A.doesNotMatch(css(now,f),/portal-chat-bar-tools/,f);
});

// ── Other families: byte-identical theme CSS ────────────────────────────────────────────────────────────────────────────────────
test('every family but Kamikodo: apart from shared Portal density, Hermes 1.0.3 syntax colors and message actions, theme CSS byte-identical to the V6 base',{skip:skipBase},()=>{
  for(const f of now.familyNames.filter(f=>f!=='Clarity'&&now.themeNames.concat(['Pastel','Moss','Contrast']).includes(f))){
    const expected=withPierreColors(css(base,f));
    A.equal(canon(withoutActions(withoutDensity(css(now,f)))),canon(withoutActions(expected,true)),f); // up to the V6.4.1 selector rewrite (tests/selector-canon.cjs)
    // With Customize sidebar on, the sidebar package (NAV items) changes every family on purpose; tests/v6-sidebar-*.test.cjs cover that output.
  }
});

// The Layout sheet is one for every theme. Replacing each new var(--rt-…, fallback) with its fallback and dropping the forced-colors
// blocks and the two hook declarations that do nothing on their own gives the base sheet back, character for character.
const NEW_HOOKS=['--rt-card-radius','--rt-composer-radius','--rt-composer-row-radius','--rt-menu-radius','--rt-menu-row-radius','--rt-status-gap','--rt-meta-mix','--rt-timeline-width'];
function baseShape(sheet){
  let s=sheet;
  for(const v of NEW_HOOKS)s=s.split(`var(${v}, `).map((part,i)=>{if(!i)return part;const j=part.indexOf(')');return part.slice(0,j)+part.slice(j+1);}).join('');
  s=s.replace(/ --rt-composer-card-radius: [^;]+;/g,'').replace(/min-inline-size:var\(--rt-timeline-target, auto\);/g,'')
    .replace(/\n\s*margin-block-end: 0px;/g,'').replace(/\n@media \(forced-colors: active\) \{\n[^{}]*\{[^{}]*\}\n\}/g,'');
  return s;
}
test('Layout sheet: only frameless tables, scoped reactions and reserved action heights, var() hooks and forced-colors blocks differ from the V6 base (default, all on, all off, portal copy)',{skip:skipBase},()=>{
  const all=Object.fromEntries(Object.keys(now.layoutDefaults).map(k=>[k,true])),none=Object.fromEntries(Object.keys(now.layoutDefaults).map(k=>[k,false]));
  for(const v of [undefined,all,none]){
    const a=now.appLayoutCSS(v),old=base.appLayoutCSS(v);
    const b=withFramelessTables(old);
    A.equal(baseShape(v===none?a:withoutReserve(withoutFooterScope(a,2))),b);
    // All groups off: only the timeline mark's hook (an always-on rule of the sheet, fallback auto) is left of this package.
    if(v===none)A.equal(a.replace('min-inline-size:var(--rt-timeline-target, auto);',''),b,'all groups off');
  }
  const sheet=now.appLayoutCSS();
  for(const v of NEW_HOOKS)A.ok(sheet.includes(`var(${v}, `),v);
  // Forced colors: the bubble and the code card get a system-colored frame, only inside the media query.
  A.equal((sheet.match(/@media \(forced-colors: active\)/g)||[]).length,4,'two rules, Classic and the portal copy');
  const outside=sheet.replace(/@media \(forced-colors: active\) \{\n[^{}]*\{[^{}]*\}\n\}/g,'');
  A.equal((outside.match(/CanvasText/g)||[]).length,(base?base.appLayoutCSS():outside).match(/CanvasText/g)?.length??0,'no CanvasText outside the media query beyond the base\'s own');
});

// ── Kamikodo's own CSS ──────────────────────────────────────────────────────────────────────────────────────────────────────────
test('Kamikodo: the Layout hooks it sets, by token on the root; corners while a group is on, its old values while off',()=>{
  const out=css(now,'Clarity'),rootLine=out.split('\n').find(l=>l.includes('--portal-radius-frame'));
  for(const k of ['--rt-card-radius: 8px','--rt-composer-radius: 12px','--rt-composer-row-radius: var(--portal-radius-control)',
    '--rt-menu-radius: var(--portal-radius-card)','--rt-menu-row-radius: var(--portal-radius-control)','--rt-status-gap: 0.25rem',
    '--rt-timeline-width: 1.75rem','--rt-timeline-target: 1.5rem'])A.ok(rootLine.includes(k),k);
  A.doesNotMatch(rootLine,markup);
  // The composer card follows Rounded composer only while that group is on (it alone sets --rt-composer-card-radius).
  A.match(out,/border-radius: var\(--rt-composer-card-radius, 16px\)/);
  const layout=now.appLayoutCSS();
  A.match(layout,/--portal-radius-composer: var\(--rt-composer-radius, 1\.25rem\); --rt-composer-card-radius: var\(--rt-composer-radius, 1\.25rem\);/);
  A.doesNotMatch(now.appLayoutCSS({composer:false}),/--rt-composer-card-radius/);
  for(const f of now.themeNames.filter(n=>n!=='Clarity'))A.doesNotMatch(css(now,f),/--rt-(card|composer|menu|status|timeline|meta)-/,f);
});

test('CH-03: Kamikodo list items 0.25em apart; paragraphs keep 1.15em; other families keep 0.75em',()=>{
  const out=css(now,'Clarity');
  A.match(out,/ li \+ li:not\([^)]*\) \{ margin-top: 0\.25em; \}/);A.match(out,/ p:not\([^)]*\) \{ margin-block: 0 1\.15em; \}/);
  A.doesNotMatch(out,/li \+ li[^{]*\{[^}]*:has\(/);
  for(const f of ['Velvet','Calm','Beacon'])A.match(css(now,f),/ li \+ li:not\([^)]*\) \{ margin-top: 0\.75em; \}/,f);
});

test('A11-01 / V6.1 item 7: Kamikodo meta at 64% in light and dark; it reaches 4.5:1 on the light ground',()=>{
  const out=css(now,'Clarity');
  const light=out.split('\n').find(l=>/:not\(\.dark\) \{--portal-skin-window/.test(l)),dark=out.split('\n').find(l=>/\.dark \{--portal-skin-window/.test(l));
  A.match(light,/--rt-meta-mix: 64%/);A.match(dark,/--rt-meta-mix: 64%/);
  const p=now.preset('Clarity').light,mix=(a,b,t)=>[1,3,5].map(i=>Math.round(t*parseInt(a.slice(i,i+2),16)+(1-t)*parseInt(b.slice(i,i+2),16)));
  const lum=c=>c.map(v=>v/255).map(s=>s<=.04045?s/12.92:((s+.055)/1.055)**2.4).reduce((a,s,i)=>a+[.2126,.7152,.0722][i]*s,0);
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  const ground=[0xFC,0xFC,0xFC];
  A.ok(ratio(mix(p.text,'#FCFCFC',.64),ground)>=4.5,'64%: '+ratio(mix(p.text,'#FCFCFC',.64),ground).toFixed(2));
  A.ok(ratio(mix(p.text,'#FCFCFC',.52),ground)<4.5,'52% was below');
});

test('A11-02 / A11-04: Kamikodo message actions ring 2px off the button; forced-colors hover line; others keep 1px and no block',()=>{
  const out=css(now,'Clarity');
  A.match(out,/:focus-visible \{outline: 2px solid var\(--dt-primary\); outline-offset: 2px;/);
  A.match(out,/@media \(forced-colors: active\) \{\n[^\n]*button\):not\(:disabled\):hover \{outline: 1px solid Highlight; outline-offset: -1px\}\n\}/);
  for(const f of ['Velvet','Calm']){const o=css(now,f);A.match(o,/outline-offset: 1px;/,f);A.doesNotMatch(o,/forced-colors/,f);}
});

test('A11-03, CHR-07, CHR-08, CHR-03, CM-01: Kamikodo token edits',()=>{
  const out=css(now,'Clarity');
  A.doesNotMatch(out,/portal-composer-pill-caret/,'no opacity on the pickers\' arrow');
  // V6.6 (user request): status readouts 11px, icons 12px.
  A.match(out,/portal-status-bar-chip"\] > \* \{[^{]*font-size: 0\.6875rem;/,'status readouts 11px');
  A.match(out,/\[data-slot="portal-status-bar-chip"\] > \* \{font-family: "Readmorph Meter"/);
  A.match(out,/--portal-status-bar-floor: 0\.25rem; --portal-status-bar-open-inset: 1\.875rem;/);
  // Composer 12px above the bar: 8px dock floor + (30 - 4 - 22)px under the frame = 12px, as with 4 + (36 - 7 - 22) + 1 before.
  A.match(out,/--portal-composer-dock-floor: 0\.5rem !important/);
  for(const s of [':not(.dark)','.dark'])A.ok(out.includes(`${s} {--portal-skin-window`)&&out.split('\n').find(l=>l.includes(`${s} {--portal-skin-window`)).includes('--portal-sidebar-row-selected: var(--portal-nav-fill-selected)'),s);
  A.match(out,/--portal-type-body-size: 0\.8125rem; --portal-raw-ink-90: color-mix\(in srgb, var\(--portal-text-primary\) 72%, transparent\); /);
});

test('counted markup hooks: only the audited Portal density, chat, navigation, preview and SDK switch deltas since V6.6',()=>{
  const bundle=withoutFooterScope(withoutDensity(fs.readFileSync(path.join(root,'desktop/plugin.js'),'utf8'),'bundle'),1);
  // V6.6 (8733a3d) had 245 hooks. Normalize only these reviewed changes, then verify
  // the entire sorted V6.6 inventory even when running from a source ZIP without Git.
  const delta={
    ...Object.fromEntries(localHooks.map(key=>[key,1])),
    '[data-slot="code-card"]':1, // Detect code cards in backfilled turns.
    "[data-slot='aui_msg-actions']":-3, // One shared selector in messageActionsCSS.
    '[data-slot="aui_thread-viewport"]':-1, // Shared viewport constant.
    '[data-slot="layout-cover"]':1,'[data-slot="layout-tree"]':4,'[data-tree-split]':3,
    '[data-slot="global-nav-update"]':1, // Leave clearance above Settings.
    '[data-slot=switch]':4,'[data-slot=switch-thumb]':2, // Smaller SDK switches.
    '[data-sidebar=double]':1,'[data-sidebar]':1,'[data-sidebar=single]':1 // Preview bar only.
  };
  const hooks=bundle.match(new RegExp(markup.source+'[^\\]]*\\]','g'))||[];
  A.equal(hooks.length,(bundle.match(markup)||[]).length,'incomplete markup selector');
  for(const [key,count] of Object.entries(delta)){
    if(count<0)hooks.push(...Array(-count).fill(key));
    for(let i=0;i<count;i++){
      const at=hooks.indexOf(key);A.notEqual(at,-1,key);hooks.splice(at,1);
    }
  }
  A.ok(hooks.length<=250,'V6.6 budget exceeded: '+hooks.length);
  A.equal(require('node:crypto').createHash('sha256').update(hooks.sort().join('\n')).digest('hex'),
    '9a7d26bfadce8bbf0ef842d1c715d587f98145467306fa830702d7b291cf34b4','unexpected markup inventory change');
});
