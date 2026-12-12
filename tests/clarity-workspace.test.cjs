'use strict';
// Clarity (Workspace V4): a listed preset whose theme carries the V4 chrome colors, the system sans and the workspace tokens;
// no other family changes, and the workspace CSS reaches no app markup.
const {test}=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const src=p=>fs.readFileSync(path.join(__dirname,'../src',p+'.js'),'utf8');
const model=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps','addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','theme-css'].map(src).join('\n');
const api=Function(model+'\nreturn {preset,problem,makeTheme,themeNames,contrast,sidebarV6,normalizeUnified,themeLabel,kamikodoType};')();
const markup=/\[data-(?:slot|tour|sidebar|testid|tree-[\w-]+|pane-host|titlebar-cluster)\b/;

test('Clarity: listed, valid, the V4 palettes and reading values',()=>{
  A.ok(api.themeNames.includes('Clarity'));
  const d=api.preset('Clarity');A.equal(api.problem(d),'');
  A.deepEqual([d.dark.bg,d.dark.surface,d.dark.text,d.dark.muted,d.dark.sidebar],['#181818','#202020','#ECECEC','#A4A4A4','#161616']);
  A.deepEqual([d.light.bg,d.light.surface,d.light.text,d.light.muted,d.light.sidebar],['#FDFDFD','#FFFFFF','#242424','#666666','#F7F7F7']);
  A.deepEqual([d.readingLayout.bodyFont,d.readingLayout.lineHeight,d.readingLayout.paragraphEm,d.readingLayout.lineWidthCh,d.readingLayout.bodyPx],['system',1.65,1.15,75,'']);
  for(const s of ['light','dark'])A.ok(api.contrast(d[s].textRoles.link,d[s].bg)>=4.5,s);
});

test('Clarity text colors: Velvet\'s heading, bold, link and inline code; grounds, text, secondary, accent and red stay Clarity\'s',()=>{
  const c=api.preset('Clarity'),v=api.preset('Velvet');
  for(const s of ['light','dark']){
    A.deepEqual(c[s].textRoles,v[s].textRoles,s);
    for(const k of ['bg','surface','text','muted','accent'])A.notEqual(c[s][k],v[s][k],s+' '+k);
  }
  A.deepEqual(c.dark.textRoles,{heading:'#BD93F9',label:'#FFB86C',link:'#FF79C6',inlineCode:'#50FA7B'});
  A.deepEqual(c.light.textRoles,{heading:'#6B3AC4',label:'#9A4A00',link:'#B0246F',inlineCode:'#18712F'});
  A.deepEqual([c.dark.accent,c.light.accent],['#9DB9E2','#2D5C99']);
  // 4.5:1 on the Clarity grounds the text sits on in the redesigned Hermes. Its reply fill is 5% (dark) or 2% (light) of the text color
  // over the chat ground (inline code, code cards, table stripes, the user's bubble), and inline code inside the bubble stacks that
  // fill twice. The dark values match a measurement in the running app; the light ones follow Hermes' light-mode rule.
  const over=(fg,bg,a)=>'#'+[1,3,5].map(i=>Math.round(a*parseInt(fg.slice(i,i+2),16)+(1-a)*parseInt(bg.slice(i,i+2),16)).toString(16).padStart(2,'0')).join('');
  for(const s of ['light','dark']){
    const p=c[s],a=s==='dark'?.05:.02,fill=over(p.text,p.bg,a),grounds=[p.bg,p.surface,fill,over(p.text,fill,a)];
    for(const [role,ink] of Object.entries(p.textRoles))for(const g of grounds)A.ok(api.contrast(ink,g)>=4.5,`${s} ${role} ${ink} on ${g}: ${api.contrast(ink,g).toFixed(2)}`);
  }
});

test('Clarity theme: chrome colors, system sans, workspace tokens only; other families untouched',()=>{
  const t=api.makeTheme({...api.preset('Clarity'),unified:{}},'okuma-temasi-a');
  A.deepEqual([t.colors.border,t.colors.accent,t.colors.sidebarBackground],['#DEDEDE','#E8E8E8','#F7F7F7']);
  A.deepEqual([t.darkColors.border,t.darkColors.accent,t.darkColors.sidebarBackground],['#303030','#2A2A2A','#161616']);
  A.match(t.typography.fontSans,/^-apple-system, BlinkMacSystemFont, system-ui/);
  for(const k of ['--portal-radius-frame: 8px','--portal-shadow-workspace: none','--portal-rail-glyph: 1.125rem',
    '--portal-composer-dock-fade: 0px','--portal-status-bar-height: 1.375rem','--portal-status-bar-open-inset: 1.875rem','--portal-chat-bar-height: 2.25rem',
    '--portal-column-conversation: 48.125rem','--rm-sb-ready: #65B58D','--rm-sb-busy: #B93C42'])A.ok(t.customCSS.includes(k),k);
  // Hermes' Wide and Full reading widths stay the user's.
  A.match(t.customCSS,/:not\(\[data-portal-reading-width="wide"\], \[data-portal-reading-width="full"\]\) \{--portal-column-conversation/);
  const block=t.customCSS.split('\n').filter(l=>/radius-frame|column-conversation|--rm-sb-ready: #(65B58D|287B54)/.test(l)).join('\n');
  A.doesNotMatch(block,markup);A.doesNotMatch(block,/(?:^|[;{\s])(?:min-|max-)?width\s*:|(?:^|[;{\s])display\s*:/);
  for(const f of api.themeNames.filter(n=>n!=='Clarity')){const o=api.makeTheme({...api.preset(f),unified:{}},'okuma-temasi-a');
    A.doesNotMatch(o.customCSS,/--portal-radius-frame|--portal-rail-width/,f);A.deepEqual(o.typography,{},f);}
});

test('Clarity V4 precision: unified canvas, selected fill, 54px composer (V6.1: 12px padding, 28px lane) through the existing composer selector, edge hidden with a focus frame',()=>{
  const t=api.makeTheme({...api.preset('Clarity'),unified:{}},'okuma-temasi-a'),css=t.customCSS;
  A.match(css,/:not\(\.dark\) \{--portal-skin-window: #FDFDFD; --portal-nav-fill-selected: #E8E8E8;/);
  A.match(css,/\.dark \{--portal-skin-window: #181818; --portal-nav-fill-selected: #2A2A2A;/);
  // V6 CH-06/CM-01: the corner follows Rounded composer while it is on (12px), 16px as before while it is off; the pickers' tokens ride on the card.
  A.ok(css.includes(`[data-portal-composer] [data-slot='composer-surface'][data-slot] {padding: 12px; border-radius: var(--rt-composer-card-radius, 16px); box-shadow: none !important; margin-block-end: 0 !important; --composer-control-size: 1.75rem; --composer-input-min-height: 1.75rem; --portal-type-body-size: 0.8125rem; --portal-raw-ink-90: color-mix(in srgb, var(--portal-text-primary) 72%, transparent); & .portal-composer-field {min-block-size: var(--composer-control-size)} `));
  A.match(css,/\[data-slot\]:focus-within \{box-shadow: none !important; border-color: color-mix\(in srgb, var\(--theme-foreground\) var\(--rt-composer-focus\), transparent\) !important\}/);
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
  // V6.6: plus the chat list header's two (Mark all as read, Filters).
  A.equal((css.match(/mask: url\("data:image\/svg\+xml,/g)||[]).length,20);
  // Off by default in a stored look, and independent of Customize sidebar.
  const t=api.makeTheme({...api.preset('Calm'),unified:{sbNavIcons:true}},'okuma-temasi-a');A.match(t.customCSS,/portal-nav-row-icon/);
  A.doesNotMatch(api.makeTheme({...api.preset('Calm'),unified:{}},'okuma-temasi-a').customCSS,/portal-nav-row-icon/);
});

test('Clarity chrome polish: Hermes\' default brand and Ready green take Clarity\'s colors, menus round to 8px, the status bar centers and rests at 80%',()=>{
  const d=api.preset('Clarity'),css=api.makeTheme(d,'t').customCSS,line=re=>(css.match(re)||[])[0]||'';
  const over=(fg,bg,a)=>'#'+[1,3,5].map(i=>Math.round(a*parseInt(fg.slice(i,i+2),16)+(1-a)*parseInt(bg.slice(i,i+2),16)).toString(16).padStart(2,'0')).join('');
  A.match(css,/--portal-radius-card: 8px; --portal-radius-control: 4px; /);
  // 22px bar centered in a 30px floor (4 + 22 + 4; V6 CHR-08, was 36px).
  A.match(css,/--portal-status-bar-height: 1\.375rem; --portal-status-bar-gap: 0\.5rem; --portal-status-bar-floor: 0\.25rem; --portal-status-bar-open-inset: 1\.875rem; --portal-status-bar-rest-opacity: 0\.8; /);
  // Hermes' micro text step is shared by badges, counts and shortcuts: it is not changed for the bar.
  A.doesNotMatch(css,/--portal-type-micro-size/);
  for(const [s,gate,ready,on] of [['light',':not(.dark)','#287B54','#FDFDFD'],['dark','.dark','#65B58D','#181818']]){
    const p=d[s],a=p.accent;
    // Only while Hermes' accent is its default (no attribute): a picked accent stays the person's.
    const rule=line(new RegExp(String.raw`:scope:root\[data-shell="portal"\]:not\(\[data-portal-accent\]\)${gate.replace(/[.()]/g,'\\$&')} \{[^}]*\}`));
    A.equal(rule.slice(rule.indexOf('{')),`{--portal-raw-accent: ${a}; --portal-raw-accent-on: ${on}; --portal-raw-accent-ink-light: ${a}; --portal-raw-accent-ink-dark: ${a}}`,s);
    // The Ready green, except while Hermes' accent is green (its fill reads the same raw token with a dark ink on it).
    A.ok(css.includes(`:scope:root[data-shell="portal"]:not([data-portal-accent="green"])${gate} {--portal-raw-green: ${ready}}`),s);
    A.equal((css.match(/--portal-raw-green/g)||[]).length,2);
    // Ink on the brand fill, brand text on the grounds it appears on, brand text on a selected chip (25% dark, 12% light over the
    // sidebar), and the resting status bar's text (80% of the text color over the window ground): all 4.5:1 or more.
    A.ok(api.contrast(on,a)>=4.5,s+' on-brand '+api.contrast(on,a));
    for(const g of [p.bg,p.surface,p.sidebar,over(a,p.sidebar,s==='dark'?.25:.12)])A.ok(api.contrast(a,g)>=4.5,`${s} brand text on ${g}: ${api.contrast(a,g).toFixed(2)}`);
    A.ok(api.contrast(over(p.text,p.bg,.8),p.bg)>=7,s+' status bar at rest');
    // The Ready dot (not text): 3:1 on the sidebar and on a card.
    for(const g of [p.sidebar,p.bg,over(p.text,p.bg,.04)])A.ok(api.contrast(ready,g)>=3,`${s} ready on ${g}`);
  }
  // None of it reaches app markup, and no other family gets it.
  for(const l of css.split('\n').filter(l=>/portal-raw-accent|portal-radius-card|portal-raw-green/.test(l)))A.doesNotMatch(l,markup);
  A.doesNotMatch(api.makeTheme(api.preset('Velvet'),'t').customCSS,/portal-raw-accent|portal-radius-card|portal-raw-green|rest-opacity/);
});

test('Kamikodo: the visible name of the Clarity family; nine main cards; its conversation type',()=>{
  // The stored key stays Clarity (records, saved looks and the family checks keep working); only the label changes.
  A.ok(api.themeNames.includes('Clarity'));A.ok(!api.themeNames.includes('Kamikodo'));
  A.equal(api.themeLabel('Clarity'),'Kamikodo');A.equal(api.themeLabel('Graphite Gray'),'Graphite');A.equal(api.themeLabel('Velvet'),'Velvet');
  A.equal(api.makeTheme({...api.preset('Clarity'),unified:{}},'okuma-temasi-a').label,'Readmorph · Kamikodo');
  A.deepEqual(['Hermes original',...api.themeNames.filter(n=>n!=='Contrast').map(api.themeLabel)],['Hermes original','Calm','Beacon','Slate','Velvet','Midnight','Ember','Graphite','Kamikodo']);
  // The body stays Hermes' own conversation size (14px x its Text size; 15.4px at Hermes' default 110%), so the preset stores no size
  // and nothing can follow the user into another theme. Headings are shares of it: 26 / 24 / 20px at the default.
  const d=api.preset('Clarity'),css=api.makeTheme({...d,unified:{}},'t').customCSS,r=d.readingLayout,hermesDefault=14*1.1;
  A.deepEqual([r.bodyPx,r.lineHeight,r.paragraphEm],['',1.65,1.15]);
  A.deepEqual(api.kamikodoType.headingScale.slice(0,3).map(k=>Math.round(k*hermesDefault)),[26,24,20]);
  const para=hermesDefault*r.paragraphEm;A.ok(para>=16&&para<=20,'paragraph gap '+para);
  A.doesNotMatch(css,/--okuma-duzeni-body-size:/);
  for(const [h,k] of [['h1',1.69],['h2',1.56],['h3',1.3]])A.ok(css.includes(` ${h}:not(pre *, table *, [data-slot="code-card"] *, [data-streamdown="code-block"] *) { font-size: calc(var(--conversation-text-font-size, 13px) * ${k}); font-weight: 600; line-height: 1.3; }`),h);
  // Regular 400 and the bold weight travel with the family's own text rule, in both interfaces (not with the Redesign-only tokens).
  A.match(css,/\{ font-family: system-ui, sans-serif; line-height: 1\.65; font-weight: 400; --rt-strong-weight: 600; text-align: left; \}/);
  A.equal((css.match(/--rt-strong-weight/g)||[]).length,1);
  // Picking another card after Kamikodo keeps only fields the Typography tab shows and resets; no hidden size goes along.
  const carried=api.makeTheme({...api.preset('Velvet'),readingLayout:d.readingLayout,unified:{}},'t').customCSS;
  A.doesNotMatch(carried,/--okuma-duzeni-body-size|font-weight: 600; line-height: 1\.3|--rt-strong-weight|font-weight: 400;/);
  // Another family keeps the shared scale and weights.
  const v=api.makeTheme({...api.preset('Velvet'),unified:{}},'t').customCSS;
  A.doesNotMatch(v,/font-weight: 600; line-height: 1\.3|--rt-strong-weight|font-weight: 400;/);A.match(v,/h1:not\([^)]*\) \{ font-size: calc\([^;]* \* 1\.5\); \}/);
});

test('thin navigation icons keep the 1.3.1 drawing: an 18px mask with a 1.75 stroke',()=>{
  const css=api.sidebarV6.navIcons({sbNavIcons:true});
  A.match(css,/inline-size: 1\.125rem; block-size: 1\.125rem; /);A.ok(css.includes(encodeURIComponent('stroke-width="1.75"')));
  A.doesNotMatch(css,/inline-size: 1rem/);A.equal(api.sidebarV6.navIcons({}),'');
});

test('Kamikodo interface type and compact rules: one family and weight ladder by token; exactly three host hooks, size only; other families have none',()=>{
  const css=api.makeTheme({...api.preset('Clarity'),unified:{}},'okuma-temasi-a').customCSS;
  // Body, display and signal text all take the system sans; a font chosen in Hermes' Appearance still leads; the mono token is untouched.
  for(const k of ['--portal-font-body','--portal-font-display','--portal-font-signal','--rm-ui-font'])A.ok(css.includes(k+': var(--dt-font-chosen, -apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif), -apple-system'),k);
  A.doesNotMatch(css,/--portal-font-mono\s*:/);
  A.ok(css.includes('--portal-weight-regular: 400; --portal-weight-medium: 500; --font-weight-normal: 400; --font-weight-medium: 500; '));
  // The three rules that name Hermes markup: tabs, the composer floor, status readouts. Nothing else new names a data-slot.
  const hooks=css.split('\n').filter(l=>/data-slot="(pane-tab|composer-dock|portal-status-bar-chip)"/.test(l));
  A.deepEqual(hooks.map(l=>l.slice(l.indexOf('] [')+2)),[
    '[data-zone-tabstrip] [data-slot="pane-tab"] {block-size: 1.75rem !important; font-size: 0.8125rem}',
    '[data-slot="composer-dock"] {--portal-composer-dock-floor: 0.5rem !important}',
    '[data-slot="portal-status-bar-chip"] > * {font-family: "Readmorph Meter", var(--portal-font-signal); font-variant-numeric: tabular-nums; font-size: 0.6875rem; gap: 0.25rem; & span, & div, & button, & time, & small, & strong, & b, & i, & em, & kbd, & code, & a, & p, & svg, & img, & abbr, & label, & output, & data {font-size: inherit} & :is(svg, .codicon) {flex: none; inline-size: 0.75rem; block-size: 0.75rem; font-size: 0.75rem !important} [data-status-item="context-usage"] > & > span + span {flex: none; white-space: nowrap; &:not(:has(> span)) {inline-size: 1px; block-size: 1px; margin-inline-start: calc(-0.25rem - 1px); overflow: hidden; clip-path: inset(50%)} &:has(> span) {font-size: 0; overflow: visible; margin-inline-start: 0.125rem; & > span {gap: 0} & > span > span {font-size: 0.6875rem; gap: 0.125rem}}}}']);
  // Size only: nothing is taken out of the page or the accessibility tree (V6.3's context detail is clipped, not hidden; V6.12.2 shows the
  // compression icon and count and collapses only the bar text, which stays in the button's name).
  for(const l of hooks){A.match(l,/^:scope:root\[data-shell="portal"\]|^:root\[data-shell="portal"\]|data-shell="portal"/,l);A.doesNotMatch(l,/display|visibility|content\s*:|position|order\s*:|aria-hidden/,l);}
  for(const f of api.themeNames.filter(n=>n!=='Clarity')){const o=api.makeTheme({...api.preset(f),unified:{}},'okuma-temasi-a').customCSS;
    A.doesNotMatch(o,/data-slot="pane-tab"|data-slot="composer-dock"|portal-status-bar-chip|Readmorph Meter|--portal-font-signal|--rm-ui-font:|--portal-weight-regular/,f);}
});

test('meter font: a valid TrueType file that maps only the two block characters',()=>{
  const fs=require('node:fs'),path=require('node:path'),b=fs.readFileSync(path.join(__dirname,'..','src/fonts/ReadmorphMeter.ttf'));
  A.equal(b.readUInt32BE(0),0x00010000);A.ok(b.length<2000,'small');
  const n=b.readUInt16BE(4),tab={};for(let i=0;i<n;i++){const o=12+16*i;tab[b.toString('latin1',o,o+4)]=[b.readUInt32BE(o+8),b.readUInt32BE(o+12)];}
  for(const t of ['cmap','glyf','head','hhea','hmtx','loca','maxp','name','post','OS/2'])A.ok(tab[t],t);
  A.equal(b.readUInt16BE(tab.maxp[0]+4),3,'.notdef and two glyphs');
  const sub=tab.cmap[0]+12,segs=b.readUInt16BE(sub+6)/2,ends=[...Array(segs)].map((_,i)=>b.readUInt16BE(sub+14+2*i));
  A.deepEqual(ends,[0x2588,0x2591,0xFFFF]);
  // Whole-file checksum, as the format requires.
  let sum=0;for(let i=0;i<b.length;i+=4)sum=(sum+b.readUInt32BE(i))>>>0;A.equal(sum,0xB1B0AFBA);
  const js=fs.readFileSync(path.join(__dirname,'..','desktop/plugin.js'),'utf8');A.ok(js.includes(JSON.stringify(b.toString('base64'))),'the bundle carries these bytes');
  A.match(js,/new FontFace\('Readmorph Meter',[^;]+\{unicodeRange:'U\+2588, U\+2591'\}\);document\.fonts\.add\(face\);faces\.push\(face\)/);
});
