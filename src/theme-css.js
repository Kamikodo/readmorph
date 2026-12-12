// A task item shows its checkbox, not a bullet; the list keeps its indent so mixed lists stay aligned.
const kbdTaskCSS = root => `${root} [data-chat-surface] .aui-md kbd:not(pre *) {color:inherit;background:color-mix(in srgb, currentColor 10%, transparent);border:.07em solid color-mix(in srgb, currentColor 65%, transparent);border-bottom-width:.14em;border-radius:.3em;box-shadow:none;padding:.05em .4em}
${root} [data-chat-surface] .aui-md li.task-list-item {list-style:none}\n`;
// The former Codex theme's fixed colors belong to the untouched Graphite palette only; each mode is judged on its own.
const fixedGraphite = (d, side) => { const p = d[side], g = d.family === 'Graphite Gray' && themePart('Graphite Gray', side);
  return !!g && [...roles,'error'].every(k => p[k] === g[k]) && Object.keys(g.textRoles).every(k => p.textRoles?.[k] === g.textRoles[k]) && !['highlight','selection','focus'].some(k => k in p); };
// side: 'light' or 'dark' when that mode shows the fixed Graphite colors; their selection tone replaces the solid one and dark keeps its own table colors.
// A theme's own text-role rules are var() colors in the plugin's layer sheet (textLayerCSS); the theme sets the vars. The preview keeps its rules inline.
const layerVar = k => `--rt-yr-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}`;
const layerVars = Object.fromEntries([...Object.keys(yaziRenkleri.fields), 'surface'].map(k => [k, `var(${layerVar(k)})`]));
const textLayer = (root, p, own) => own ? `${root} {${Object.entries({...yaziRenkleri.colorsOf(p.textRoles), surface:p.surface}).map(([k, v]) => `${layerVar(k)}:${v}`).join(';')}}` : yaziRenkleri.css(textScope(root), p.textRoles);
const textCSS = (root, p, side, own) => textLayer(root, p, own)+'\n'+renkEkleri.css(root, p, textScope(root), !own)+(side==='dark'?'':'\n'+renkEkleri.tables(root, p))+`\n${root} [data-chat-surface] pre code {color:${p.textRoles.inlineCode}}\n${root} [data-chat-surface] :is(mark,[data-highlighted]) {background:${highlightColor(p)};color:${p.text}}\n`+`\n${root} [data-chat-surface] blockquote:not(pre *) {color:${p.muted}}\n`+kbdTaskCSS(root)
  // A stripe on an alert box's left in the color Hermes gives that alert's title (each kind has its own light and dark tint).
  +`${root} [data-chat-surface] [data-slot="aui_markdown-alert"] {position:relative;overflow:hidden;padding-inline-start:calc(0.75rem + 0.3em)}\n${root} [data-chat-surface] [data-slot="aui_markdown-alert"] > :first-child::before {content:"";position:absolute;inset-block:0;inset-inline-start:0;width:0.3em;background:currentColor}\n`
  // The user's bubble is the chat ground with a share of the text color, so it stands apart on every palette (Hermes' own mix lands on the ground on some). Fixed Graphite's rule below comes later and wins.
  +`${root} [data-slot='aui_user-message-root'] [data-slot='aui_user-bubble-actions'] {--dt-user-bubble: color-mix(in srgb, color-mix(in srgb, ${p.text} ${isDark(p.bg)?10:8}%, var(--ui-chat-surface-background)) var(--user-bubble-keep, 100%), transparent)}\n`
  +(side?graphiteRenkleri.chat(root, side, p.textRoles.heading, p.tableLine, p.tableStripe):`${root} {--rt-sel-bg:${p.selection??p.accent};--rt-sel-ink:${legibleInk(p.selection??p.accent)}}`);
// The chat's selection, from --rt-sel-bg/--rt-sel-ink. One rule for both sides: a ::selection rule is tried on every element at each
// style recalc, so two cost twice. :is(.dark, :not(.dark)) keeps the specificity the per-side rules had. A fixed Graphite side
// keeps its own rule (graphite-colors.js), so then only the other side gets one.
const selectionCSS = d => { const g = side => fixedGraphite(d, side), rule = root => `${root} [data-chat-surface] ::selection {background:var(--rt-sel-bg);color:var(--rt-sel-ink)}`;
  return !g('light') && !g('dark') ? rule(':scope:is(.dark, :not(.dark))') : !g('light') ? rule(':scope:not(.dark)') : !g('dark') ? rule(':scope.dark') : ''; };
const sideCSS = (root, d, side, wholeApp) => { const p=d[side],fixed = fixedGraphite(d, side) && side;
  let css=(wholeApp?`${root} [data-slot="aui_assistant-message-content"] .aui-md p:not(blockquote p) {color:${p.text}}\n`:'') + textCSS(root, d.codeColors===false?{...p,codeColors:false}:p, fixed, wholeApp) + (fixed && wholeApp ? '\n' + graphiteRenkleri.app(root, side, p.sidebar) : '');
  // The table and pinned cell share an opaque underlay; the chosen stripe paints once on each.
  if(p.tableStripe?.length===9){const {ground,rowInk}=palettePaint(p,d.family,side),table=`${root} [data-chat-surface] .aui-md-table`;
    css+=`\n${table} table {--rt-stripe-ground:${ground};background-color:${ground}}\n${table} tbody td {color:${rowInk}}`;}
  return css;
};
// Kamikodo's list items sit 0.25em apart (as Calm's do), so a list reads as one block between its 1.15em paragraphs.
const layoutCSS = (root, d) => okumaDuzeni.css(root, d.readingLayout, false, d.family === 'Clarity' ? {...kamikodoType, listGapEm: 0.25} : {}) + '\n' + codexBicimi.css(root, d.codexStyle);
const boldCSS=(root,color)=>hex(color)?`${root} [data-chat-surface] .aui-md.prose :is(strong, b, span[data-streamdown="strong"]):not(pre *) {color:${color} !important}`:'';
// The layout groups (ten, plus Chat scrollbar) are one setting for every theme, not part of a look.
const layoutGroups = duzen.groups, layoutDefaults = duzen.defaults, normalizeLayout = duzen.normalize;
const groupsCSS = (scope, value, inks) => [duzen.css(scope, value, inks), tabloKod.css(scope, duzen.normalize(value))].filter(Boolean).join('\n');
// SDK Select and Popover content can be portalled past the panel. Exclude their owned roots too.
// The tags Hermes' status readouts are made of (a tag not listed keeps Hermes' own size).
const chipTags = ['span', 'div', 'button', 'time', 'small', 'strong', 'b', 'i', 'em', 'kbd', 'code', 'a', 'p', 'svg', 'img', 'abbr', 'label', 'output', 'data'];
const panelBoundaries = `.rt-panel, ${previewRoot}, .rt-select-layer, .rt-color-layer`;
// Chrome rebuilds its cascade-layer map, every font and the whole page layout whenever a sheet that holds a layer changes, and Hermes rewrites a
// theme's customCSS on every switch. So the layered rules of this plugin's themes sit once in a sheet of its own that never changes, for the given theme names.
const textLayerCSS = names => `@scope (:root:is(${names.map(n => `[data-hermes-theme="${n}"]`).join(', ')})) to (${panelBoundaries}) {
${[':scope:not(.dark)', ':scope.dark'].map(root => yaziRenkleri.layer(textScope(root), layerVars) + '\n' + renkEkleri.layer(textScope(root), layerVars.heading, layerVars.surface)).join('\n')}
}`;
// Portal emits its own full bubble rules below. Keep the Classic copy out
// of that window so its relational selectors never run on scrolling turns.
const appLayoutCSS = (value, portal = false) => `@property --rt-prose-width { syntax: "<length>"; inherits: true; initial-value: 0px; }
@scope (:root) to (${panelBoundaries}) {
${groupsCSS(':where(:scope)', portal ? {...value, messageBubble:false} : value)}
/* Redesigned shell: Hermes prefixes its rules with :root[data-shell='portal']; the same prefix restores Classic's precedence. */
${duzen.css(":where(:scope):root[data-shell='portal']", value, undefined, {portal:true})}
/* Let content receive the pointer outside a mark; keep the host button, keyboard and wheel handlers. */
[data-slot='thread-timeline'] {pointer-events:none !important}
.thread-timeline-tick {left:auto;right:.25rem;width:max-content;min-inline-size:var(--rt-timeline-target, auto);padding-inline:2px;pointer-events:auto}
[data-delegate-card] > div {border-radius:1rem !important}
/* Desktop puts the model and final duration in one text node. Let a long model wrap rather than ellipsizing the seconds. */
[data-delegate-card] [data-conversation-scaffold] > button ~ span {color:var(--theme-foreground)}
[data-delegate-card] [data-conversation-scaffold] > button + span:not(.ml-auto) {min-inline-size:0;max-inline-size:60%;overflow-wrap:anywhere;text-wrap:pretty;text-align:end}
[data-delegate-card] [data-conversation-scaffold] > span:nth-last-child(2) {margin-inline-start:auto}
[data-delegate-card] [data-conversation-scaffold] > span:nth-last-child(2) + :last-child {margin-inline-start:0}
}`;
// A fresh install starts on Calm; any earlier state of this plugin means the user already has a look to keep.
const firstRunFamily = get => ['uygulanan','kayitlar','geri','current-type','custom-colors','duzen','etkin'].some(k => get(k) != null) ? null : themeNames[0];
const mixHex=(a,b,t)=>'#'+rgbChannels(a).map((v,i)=>Math.round(v+(rgbChannels(b)[i]-v)*t).toString(16).padStart(2,'0')).join('').toUpperCase();
// The same limits problem() enforces, per role, so the UI can name and fix each one.
// Reference patch: a plain assistant message, not a mark nested inside an arbitrary image or card.
function palettePaint(p,family,side){
  if(family==='Calm')return side==='dark'?{ground:'#202224',rowInk:'#E3E4E4'}:{ground:'#F8F8F8',rowInk:'#2D3032'};
  if(side==='dark'&&fixedGraphite({family,[side]:p},side))return {ground:'#181818',rowInk:'#E6EAF0'};
  return {ground:chatGround(p),rowInk:p.text};
}
function readabilityIssues(p,family,side){
  const {errors}=yaziRenkleri.validate(p);if(errors.some(e=>e.kind==='format'))return [];
  const bad=new Set(errors.map(e=>e.field));
  if(textLow(p)||rowLow(p))bad.add('text');
  const paint=palettePaint(p,family,side);
  for(const k of ['highlight','sidebar','tableStripe'])if(groundLow(p,k,paint.ground,k==='tableStripe'?paint.rowInk:p.text))bad.add(k);
  return [...bad];
}
const inkTarget=surfaces=>{const worst=c=>Math.min(...surfaces.map(s=>contrast(c,s)));return worst('#FFFFFF')>=worst('#000000')?'#FFFFFF':'#000000';};
function fixInkOn(color,surfaces){
  if(!surfaces.length)return color;
  const ink=inkTarget(surfaces);
  for(let t=0;t<1;t+=.05){const c=mixHex(color,ink,t);if(surfaces.every(s=>contrast(c,s)>=4.5))return c;}
  return ink;
}
// Keep the seed guards as well as every failing painted pair (not just the current minimum).
function repairChecks(d,side,layout){
  const bad=new Map(readabilityIssues(d[side],d.family,side).map(edit=>[edit,{edit,ratio:0}]));
  if(typeof previewWorstPair==='function')previewWorstPair(d,side,layout,null,pair=>{
    const key=pair.ink+'/'+pair.bg;if(pair.ratio<Math.min(4.5,bad.get(key)?.ratio??Infinity))bad.set(key,pair);
  });
  return bad;
}
const relevantCheck=(c,k)=>!k||[c.edit,c.ink,c.bg].includes(k)||(!c.bg&&['bg','surface'].includes(k));
function fixPalette(palette,only,family,side,d=preset(family),layout){
  let p=palette,bad=repairChecks({...d,[side]:p},side,layout);
  const base=themePart(family,side);
  while(bad.size){
    // A changed seed can flip the code card from light to dark while Calm's paper stays light.
    const targets=Array.from(bad).filter(([,c])=>relevantCheck(c,only));if(!targets.length)break;
    const surfaces=['bg','surface'],edits=targets.map(([,c])=>c.edit);
    const keys=new Set(only?[only,...(surfaces.includes(only)?edits:[])]:[...surfaces.filter(k=>p[k]!==base[k]),...edits]);
    let changed=false;
    for(const k of keys){
      const nested=Object.hasOwn(p.textRoles,k),start=nested?p.textRoles[k]:p[k]??({sidebar:sidebarTone,highlight:highlightColor,tableStripe:stripeColor,error:p=>colors(p).destructive,selection:p=>p.accent}[k]?.(p));
      if(!rgbaColor(start))continue;
      for(let step=1;step<=20&&!changed;step++)for(const end of ['#000000','#FFFFFF']){
        const v=mixHex(start,end,step/20)+start.slice(7),q=nested?{...p,textRoles:{...p.textRoles,[k]:v}}:{...p,[k]:v};
        const next=repairChecks({...d,[side]:q},side,layout);
        // Termination: each accepted edit clears a check without creating or worsening another.
        if(!targets.some(([id])=>!next.has(id))||Array.from(next).some(([id,c])=>!bad.has(id)||c.ratio<bad.get(id).ratio))continue;
        p=q;bad=next;changed=true;break;
      }
      if(changed)break;
    }
    if(!changed)break;
  }
  return p;
}
// Hermes paints a theme through these mixes (applyTheme + styles.css); the preview needs the same result.
const chromePaint=bg=>isDark(bg)?`color-mix(in srgb, ${bg} 74%, #0d0d0e)`:`color-mix(in srgb, ${bg} 92%, #f3f3f3)`;
function hostPaint(p){
  const dark=isDark(p.bg);
  const [card,bubble,neutralCard,code]=dark?[38,46,'#161618','#ffffff']:[22,0,'#fcfcfc','#141414'];
  const bg=chromePaint(p.bg),editor=`color-mix(in srgb, ${p.surface} ${card}%, ${neutralCard})`,userBubble=`color-mix(in srgb, ${p.surface} ${bubble}%, ${neutralCard})`;
  const foreground=`color-mix(in srgb, ${p.text} 94%, transparent)`,c=colors(p);
  return {'--ui-base':p.text,'--ui-bg-chrome':bg,'--ui-chat-surface-background':bg,'--dt-background':bg,'--ui-bg-editor':editor,'--dt-card':editor,
    '--ui-chat-bubble-background':userBubble,'--dt-user-bubble':userBubble,'--ui-text-primary':foreground,'--dt-foreground':foreground,
    '--ui-text-tertiary':`color-mix(in srgb, ${p.text} 54%, transparent)`,'--dt-muted-foreground':`color-mix(in srgb, ${p.text} 54%, transparent)`,
    '--dt-border':c.border,'--dt-user-bubble-border':c.userBubbleBorder,'--dt-input':c.input,'--dt-ring':c.ring,'--dt-primary':c.primary,'--dt-primary-foreground':c.primaryForeground,
    '--dt-destructive':c.destructive,'--ui-inline-code-background':`color-mix(in srgb, ${code} ${dark?7:5}%, transparent)`,'--ui-inline-code-foreground':`color-mix(in srgb, ${code} 88%, transparent)`};
}
// Hermes' theme list names an untouched built-in theme by its card name; edited colors (a chosen Sidebar included) read as Custom.
const untouched = d => themes[d.family] && ['light','dark'].every(s => stableJSON(d[s]) === stableJSON(themePart(d.family, s)));
const readingThemeLabel = (d, name) => 'Readmorph · ' + (name.endsWith('grafit') ? 'Graphite' : untouched(d) ? themeLabel(d.family) : 'Custom');
// Hermes paints its whole interface with these colors: below 3:1 the settings screen itself becomes unreadable.
// Judged on the seed and on the chat background Hermes actually paints from it (textGrounds' third ground, hostPaint's --ui-bg-chrome).
const applyProblem=d=>shapeProblem(d)||(d.family!=='Current'&&['light','dark'].some(s=>![d[s].bg,chatGround(d[s])].every(bg=>contrast(d[s].text,bg)>=3))?'Main text and background are below 3:1.':'');
// Hermes' highlighter colors comments #768390 (github-dark-dimmed) / #57606A (github-light-default). On some palettes'
// painted code card (same mix as hostPaint's --ui-bg-editor) that is just under 4.5:1: lift only that ink, only as far as needed.
const codeComment={dark:'#768390',light:'#57606A'};
const codeCardBg=p=>isDark(p.bg)?mixHex('#161618',p.surface,.38):mixHex('#FCFCFC',p.surface,.22);
const commentCSS=(root,p,side,bg=codeCardBg(p))=>{const c=codeComment[side];if(contrast(c,bg)>=4.5)return '';
  return `${root} [data-chat-surface] [data-slot="code-card"] pre span:is([style*="${c}" i],[style*="rgb(${rgbChannels(c).join(', ')})"]) {color:${fixInkOn(c,[bg])} !important}`;};
// Hermes' Glass mode (its default) makes the sidebar transparent over the chat field; this keeps the sidebar painted with its own seed.
const sidebarCSS=':scope [data-tour="sessions-sidebar"] {--ui-sidebar-surface-background: var(--ui-bg-sidebar)}';
// Message actions in the redesigned shell: one quiet toolbar under replies and beside prompts. 28px targets with 6px corners, no resting plate,
// a light fill under the pointer, the theme's accent for the keyboard ring. Fine pointers only: touch keeps Hermes' larger targets and layout.
// Kamikodo's ring stands 2px off the button, the one focus ring of the design system (outline 2px, offset 2px); other families keep 1px.
// Under forced colors (Kamikodo) the hover fill is dropped by the system, so a 1px Highlight line marks the button under the pointer.
// Reorder only when the optional branch control precedes Copy. The icon is
// stable across locales. Keep native buttons, tooltips and streaming states.
const messageActionsCSS = d => {
  const thread = ":scope:root[data-shell='portal'] [data-slot='aui_thread-content']";
  const actions = "[data-slot='aui_msg-actions']", tail = "[data-slot='aui_user-bubble-tail']";
  const desktop = actions + ' .aui-message-actions-desktop';
  const button = `${thread} :is(${desktop} > button, ${tail} button)`;
  return `/* Redesigned shell: message actions */
${thread} :is(${actions}, [data-slot='aui_user-bubble-actions']) {--portal-focus-ring-color: var(--dt-primary); --portal-text-brand: var(--dt-primary)}
${thread} :is(${actions} time, [data-slot='timeline-timestamp']) {color: var(--ui-text-tertiary); font-variant-numeric: tabular-nums}
@media (hover: hover) and (pointer: fine) {
${thread} ${actions} {padding-block-start: 0 !important; min-height: 1.75rem !important}
${thread} :is(${desktop}, ${tail})[class] {gap: 0 !important; reading-flow: flex-visual}
${thread} ${desktop} {margin-inline-start: -0.25rem}
${thread} ${desktop} > button:has(> svg[data-pixel-icon="git-branch"]) + button {order: -1 !important}
${thread} ${desktop} > time {order: 1; margin: 0; padding-inline: 0.375rem 0}
${thread} ${tail} > time {padding-inline: 0 0.25rem !important}
${thread} :is(${desktop}, ${tail}) > time {font-size: 0.75rem !important; line-height: 1.25rem !important; font-variant-numeric: tabular-nums}
${thread} :is(${desktop}, ${tail}) > time {color: color-mix(in srgb, var(--ui-text-primary, var(--dt-foreground)) 60%, transparent) !important}
${button}:is([aria-label],button):not(:hover,:focus-visible,:active) {color: color-mix(in srgb, var(--ui-text-primary, var(--dt-foreground)) 63%, transparent) !important}
${button} svg {width: 0.9375rem !important; height: 0.9375rem !important; stroke-width: 1.75; --rm-weight: 1.75}
${button} svg[data-pixel-icon="audio-waveform"] {--rm-scale: none; --rm-glyph: path("M3 9h4l5-5v16l-5-5H3z M16 9a5 5 0 0 1 0 6 M19 6a9 9 0 0 1 0 12")}
${button} {box-sizing: border-box; width: 1.75rem; height: 1.75rem; min-width: 1.75rem; min-height: 1.75rem; padding: 0; border-radius: 0.375rem; background: transparent; color: var(--ui-text-tertiary); opacity: 1}
${button}:not(:disabled):hover {background: color-mix(in srgb, var(--ui-text-primary) 8%, transparent); color: var(--ui-text-primary)}
${button}:not(:disabled):active {background: color-mix(in srgb, var(--ui-text-primary) 12%, transparent)}
${button}:focus-visible {outline: 2px solid var(--dt-primary); outline-offset: ${d.family === 'Clarity' ? 2 : 1}px; background: color-mix(in srgb, var(--ui-text-primary) 8%, transparent); color: var(--ui-text-primary)}
${button}:disabled {opacity: 0.4}
}
${d.family === 'Clarity' ? `@media (forced-colors: active) {\n${button}:not(:disabled):hover {outline: 1px solid Highlight; outline-offset: -1px}\n}\n` : ''}/* End of message actions */`; };
const calmReadingCSS = d => `
:scope {--rt-chart-colors:#F8F8F8 #2D3032 #595D60 #496775 #ECEEEF;--rt-paper:#F8F8F8;--rt-ink:#2D3032;--rt-note:#595D60;--rt-link:#395B70;--rt-band:#ECEEEF}
:scope.dark {--rt-chart-colors:#202224 #E3E4E4 #BBC0C2 #A4C1CE #2B2E30;--rt-paper:#202224;--rt-ink:#E3E4E4;--rt-note:#BBC0C2;--rt-link:#A9C7D6;--rt-band:#2B2E30}
[data-slot="aui_thread-viewport"], [data-slot="aui_assistant-message-content"], img[src^="data:image/svg+xml"][src*="--pele-bg"] {background-color:var(--rt-paper)!important}
[data-slot="aui_assistant-message-content"] {color:var(--rt-ink)!important;
  & :is(li,td,th,strong), & table * {color:var(--rt-ink)!important}
  & :is(th,thead) {background-color:var(--rt-band)!important}
  & a, & a * {color:var(--rt-link)!important;text-decoration-line:underline!important}
  ${d.readingLayout.paragraphEm===okumaDuzeni.defaults.paragraphEm?`& .aui-md p {margin-block:.25em!important}
  & .aui-md p:has(>strong:only-child) {margin-block:.75em .28em!important}`:''}
  & .aui-md ol {margin-block:.25em .6em!important}
  & .aui-md li + li {margin-block-start:.25em!important}
  & .aui-md .aui-md-table :is(td,th) {padding:.35em .5em!important;vertical-align:top;font-variant-numeric:tabular-nums}
  & button[aria-label="Open diagram"] > div {padding-block-start:0!important}
  & button[aria-label="Open diagram"] img {margin-block:0!important}
}
${['light','dark'].filter(side=>d[side].text===themePart('Calm',side).text).map(side=>`:scope${side==='dark'?'.dark':':not(.dark)'} :where([data-slot="aui_assistant-message-content"]) p {color:var(--rt-ink)!important}`).join('\n')}
${['light','dark'].filter(side=>!d[side].tableStripe).map(side=>`:scope${side==='dark'?'.dark':':not(.dark)'} [data-slot="aui_assistant-message-content"] tbody tr:nth-child(even) {background-color:var(--rt-band)!important}`).join('\n')}
:where([data-chat-surface]) span.truncate > span[class~="text-muted-foreground/80"] {color:var(--rt-note)!important}
[role="dialog"]:has(.touch-none img[src^="data:image/svg+xml"][src*="--pele-bg"]) {width:98vw!important;max-width:98vw!important;height:96dvh!important;max-height:96dvh!important;
  & .touch-none .absolute.inset-0 {grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
  & .origin-center img {width:98vw!important;height:auto!important;max-width:none!important;max-height:none!important}
}`;
// Clarity Workspace V4. Only the Clarity family gets it, so no other look changes. Hermes' own theme colors carry the chrome
// (hairline border, selected and hovered rows) and the system sans; the workspace shape is Hermes 1.0.0 redesign tokens set on
// the root, never a selector into its markup. A token Hermes renames simply stops applying and its own value shows.
const clarity = {
  chrome: { dark: { border: '#303030', selected: '#2A2A2A', meta: '#919191', ready: '#65B58D', busy: '#E47979' },
    light: { border: '#DEDEDE', selected: '#E8E8E8', meta: '#707070', ready: '#287B54', busy: '#B93C42' } },
  font: '-apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  colors(d, side) {
    const c = colors(d[side]), k = clarity.chrome[side];
    return { ...c, border: k.border, input: k.border, sidebarBorder: k.border, userBubbleBorder: k.border, accent: k.selected };
  },
  css(d) {
    if (d.family !== 'Clarity') return '';
    const root = ':scope:root[data-shell="portal"]';
    // Per side: the window canvas (rails and band) in the theme's background, as Hermes' own Noir theme does (themes/presets.ts), so the
    // workspace no longer sits on a second color; the selected tab and nav row fill in the V4 Selected gray; sidebar meta and status colors.
    // The chat list's open row (Hermes' --portal-sidebar-row-selected) takes the same Selected gray as the tab and the rail, so one
    // selected state has one tone. The reply footer's and the work log's meta (time, Worked for, a tool's duration and count) at 64% of
    // the text color, Hermes' own tertiary share, instead of 52%: light 3.3:1 → about 4.7:1 (V6 A11-01), dark 4.9:1 → about 6.8:1 (V6.1),
    // so both modes keep one meta ink. It applies while the Layout tab's Reply footer group is on (layout.js reads --rt-meta-mix).
    // V6.18: keep the focus frame distinct on both the chat and composer grounds, including edited palettes.
    const side = s => { const k = clarity.chrome[s], p = d[s];
      const focus = [44, 52, 60, 72, 85].find(n => [p.bg,p.surface].every(bg => contrast(blend(p.text,bg,n/100),bg) >= 3.1)) ?? 100;
      return `--portal-skin-window: ${d[s].bg}; --portal-nav-fill-selected: ${k.selected}; --portal-sidebar-row-selected: var(--portal-nav-fill-selected); --portal-sidebar-meta: ${k.meta}; --rm-sb-ready: ${k.ready}; --rm-sb-busy: ${k.busy}; --rt-meta-mix: 64%; --rt-composer-focus: ${focus}%`; };
    // Hermes' green accent reads the same raw green for its fill, with a dark ink on it; Kamikodo's deeper light green would drop that
    // pair to 3.7:1, so the Ready green is left alone while green is the picked accent.
    const ready = s => `--portal-raw-green: ${clarity.chrome[s].ready}`;
    // Hermes' brand color (selected chips, switches, primary buttons, small brand text, the focus ring) is its accent, a saturated
    // blue unless the person picked another in Hermes. While it is that default, Clarity's own accent stands in, with the ink on it
    // taken from whichever of the theme's background and text reads better. A picked accent is the person's choice and stays.
    const brand = s => { const a = d[s].accent, on = contrast(d[s].bg, a) >= contrast(d[s].text, a) ? d[s].bg : d[s].text;
      return `--portal-raw-accent: ${a}; --portal-raw-accent-on: ${on}; --portal-raw-accent-ink-light: ${a}; --portal-raw-accent-ink-dark: ${a}`; };
    const card = `${root} ${duzen.portalSurface}`;
    return [
      // One flat workspace: an 8px frame with no shadow, 4px window gaps (the drag strip and resize edges stay Hermes').
      `${root} {--portal-radius-frame: 8px; --portal-shadow-workspace: none; --portal-shadow-workspace-highlight: none; `
        + `--portal-workspace-inset-top: 0.25rem; --portal-workspace-inset-end: 0.25rem; `
        // 36px rail buttons and 18px glyphs; the rail width is Hermes' (it sets it on the page itself).
        + `--portal-rail-button: 2.25rem; --portal-rail-glyph: 1.125rem; `
        // Menus round like the frame, the composer and popovers (8px; Hermes draws menus, tooltips, banners and cards at 4px), and
        // a control (a menu row, a button, a chat tab) at 4px, which sits evenly inside a menu's 4px padding.
        + `--portal-radius-card: 8px; --portal-radius-control: 4px; `
        // Rows of the chat list that read Hermes' row token (projects, pins, Show more, the device heading, the empty project's New
        // row, the import banner) round like its chat rows and the rail's rows: 6px. Hermes takes this token from the control
        // radius above (4px). The Sidebar tab's own Corner radius still wins: sidebar-v6.js sets the token with a stronger selector.
        + `--portal-sidebar-row-radius: 6px; `
        // No fade above the composer (its corners and padding are set on Hermes' own element, out of a token's reach).
        + `--portal-composer-dock-fade: 0px; `
        // Status bar: chips on a 22px line (24px drawn with their frame) 8px apart, centered in a 30px floor under the frame (4px below and above).
        // Its text is Hermes' 12px micro step, as the sidebar's ages and counts are.
        // At rest the bar steps back to 80% so the conversation leads; the pointer or the keyboard brings it to full, as in Hermes.
        // V6.1: the bar's toggle glyph 16px (Hermes: 13px), the size of every readout's icon (rule 3 below).
        + `--portal-status-bar-height: 1.375rem; --portal-status-bar-gap: 0.5rem; --portal-status-bar-floor: 0.25rem; --portal-status-bar-open-inset: 1.875rem; --portal-status-bar-rest-opacity: 0.8; --portal-status-bar-glyph: 0.75rem; `
        // The bar over the chat column and every panel (tabs, the side-panel toggle, View): 36px instead of 48px. Hermes' tabs are
        // 32px tall on their own (no token), so this is the shortest bar that still holds them. Hermes' layout
        // editor places its edit veil by a fixed 48px, so in layout-edit mode a 12px strip under the bar stays uncovered.
        + `--portal-chat-bar-height: 2.25rem; `
        // One typeface for the interface: Hermes draws its body text in Mona Sans, its titles in Oswald and its signal text (status
        // bar, tags, keycaps) in the mono face; here all three are the theme's system sans, as the conversation already is. A font
        // the person chose in Hermes' Appearance still leads. Code keeps the mono face (--portal-font-mono is not touched).
        + `--portal-font-body: var(--dt-font-chosen, ${clarity.font}), ${clarity.font}; --portal-font-display: var(--dt-font-chosen, ${clarity.font}), ${clarity.font}; `
        + `--portal-font-signal: var(--dt-font-chosen, ${clarity.font}), ${clarity.font}; --rm-ui-font: var(--dt-font-chosen, ${clarity.font}), ${clarity.font}; `
        // One weight ladder: regular 400, medium 500, semibold 600 (Hermes shifts each a step up for Mona Sans on dark grounds).
        + `--portal-weight-regular: 400; --portal-weight-medium: 500; --font-weight-normal: 400; --font-weight-medium: 500; `
        // V5: flat readouts. The open bar's chips lose their fill (text, values and controls unchanged); the folded toggle keeps its own surface.
        + `--portal-status-chip-fill: transparent; `
        // Corners of the Layout tab's groups while they are on (layout.js reads these; a group that is off draws nothing, as before):
        // Round code cards and Compact images 8px like a table; Rounded composer 12px for the card and the completion list (rows at
        // the 4px control corner); Round menus and dialogs hands menus, popovers and their rows to Hermes' own tokens (8px and 4px above).
        + `--rt-card-radius: 8px; --rt-composer-radius: 12px; --rt-composer-row-radius: var(--portal-radius-control); `
        + `--rt-menu-radius: var(--portal-radius-card); --rt-menu-row-radius: var(--portal-radius-control); `
        // Rounded composer's plain status row (Goal done, the queue) stands 4px off the composer, so its text is about 8px above the card.
        // Soften sidebar edges' timeline rail is 28px wide with 24px-wide marks (the drawn line keeps its size and place).
        + `--rt-status-gap: 0.25rem; --rt-timeline-width: 1.75rem; --rt-timeline-target: 1.5rem}`,
      // Reading width 770px for Hermes' Comfortable width; Wide and Full stay the user's choice.
      `${root}:not([data-portal-reading-width="wide"], [data-portal-reading-width="full"]) {--portal-column-conversation: 48.125rem}`,
      `${root}:not(.dark) {${side('light')}}`, `${root}.dark {${side('dark')}}`,
      `${root}:not([data-portal-accent]):not(.dark) {${brand('light')}}`, `${root}:not([data-portal-accent]).dark {${brand('dark')}}`,
      // Hermes' Ready dots (the agent overview, a live screen) read its one raw green, a neon; they take Kamikodo's green instead.
      `${root}:not([data-portal-accent="green"]):not(.dark) {${ready('light')}}`, `${root}:not([data-portal-accent="green"]).dark {${ready('dark')}}`,
      // The composer card (the Rounded composer group's selector, layout.js): 16px corners, no shadow (padding and lane: V6.1 below).
      // Focus is a clearly
      // stronger frame (55% text color), since the gradient edge that also signalled focus is hidden below.
      // No bottom margin either: the Layout tab's outer spacing (unified-geometry.js) would put its 20px under the card, where
      // nothing follows it, and push the composer away from the status bar.
      // Corners: 12px while Rounded composer is on (the group's own token, one value for card, Hermes' token and the completion list),
      // 16px as before while it is off. The model and effort pickers: 13px (Hermes' body step is 14px) in one ink, Effort's 72%; the
      // tokens are set on the card, so nothing outside it changes.
      // V6.1: 12px padding around a 28px lane (Hermes' --composer-control-size, 36px): every icon button, Send, Stop and the one-line
      // editor are 28px, so the empty card is 54px with its frame, Hermes' own resting height; the editor still grows with the draft.
      `${card} {padding: 12px; border-radius: var(--rt-composer-card-radius, 16px); box-shadow: none !important; margin-block-end: 0 !important; `
        + `--composer-control-size: 1.75rem; --composer-input-min-height: 1.75rem; `
        + `--portal-type-body-size: 0.8125rem; --portal-raw-ink-90: color-mix(in srgb, var(--portal-text-primary) 72%, transparent); `
        // The card's lanes by class, nested in the card's rule (Hermes has no token for them; if it renames a class its own size and
        // spacing show): the editor's line follows the lane, the model and effort pills fit it, 8px between controls (Hermes: 2 to 4px),
        // and Send / Stop / Talk draw a 16px glyph in their 28px circle. Fills, hover, pressed, disabled and the focus ring stay Hermes'.
        + `& .portal-composer-field {min-block-size: var(--composer-control-size)} `
        + `& .portal-composer-model button {block-size: var(--composer-control-size)} `
        + `& :is(.portal-composer-body, .portal-composer-add, .portal-composer-tools, .portal-composer-model, .portal-composer-actions, .portal-composer-trail) {column-gap: 0.5rem} `
        + `& :is(.portal-composer-send, .portal-composer-stop, .portal-composer-talk) > :is(svg, i) {inline-size: 1rem; block-size: 1rem; font-size: 1rem !important} `
        // + and the microphone draw 16px too (live: + 23px from Hermes' scale(20/14) on a 16px codicon, the microphone 14px).
        + `& .portal-composer-attach .codicon-add {scale: 1 !important} & :is(.portal-composer-attach, .portal-composer-mic) :is(svg, .codicon) {inline-size: 1rem; block-size: 1rem; font-size: 1rem !important}}`,
      // V6.1 chat and tool activity: the transcript's scaffold lines (a tool call, a thinking header, the live activity line, Worked
      // for) in 13px text with 12px durations and counts, both at Hermes' default text scale and multiplied by the person's chat text
      // scale exactly as Hermes' own 12px and 10px are (--chat-text-scale); the work log's rows 28px with no extra gap between them
      // (Hermes: about 16px rows 6px apart), the live line 28px too, and a tool's icon 16px (Hermes: 14px). Hooks are attributes Hermes
      // writes once per line (data-conversation-scaffold, data-tool-group, data-tool-row, role) and one Tailwind class for the icon cell;
      // no :has(), nothing that re-matches while a reply streams. Disclosure, aria-expanded and the open card stay Hermes'.
      `${root} [data-conversation-scaffold] {--conversation-tool-font-size: calc(0.8125rem * var(--chat-text-scale, 1)); --portal-conversation-meta-size: calc(0.8125rem * var(--chat-text-scale, 1))}`,
      `${root} [data-conversation-scaffold] > :first-child, ${root} [data-conversation-scaffold][role="status"] {--conversation-meta-scale: calc(1.2 * var(--chat-text-scale, 1))}`,
      `${root} [data-tool-group] {--tool-row-gap: 0px}`,
      `${root} [data-tool-group]:not([data-tool-summarized]) [data-tool-row]:not([data-tool-open]) > :first-child {display: flex; align-items: center; min-block-size: 1.75rem}`,
      `${root} [data-conversation-scaffold][role="status"] {min-block-size: 1.75rem}`,
      `${root} [data-tool-row] > :first-child .place-items-center {inline-size: 1rem; block-size: 1rem}`,
      `${root} [data-tool-row] > :first-child .place-items-center > :is(svg, i) {inline-size: 1rem; block-size: 1rem; font-size: 1rem !important}`,
      // Three rules that reach Hermes' markup, because it has no token for them. Each names one documented data-slot hook, changes
      // size (and, for the status readouts, the font) only, and stops applying (Hermes' own look shows) if Hermes renames the hook.
      // 1. Tabs in every tab strip: 28px tall in 13px text, the size Hermes' own terminal tabs already have (chat tabs: 32px, 14px).
      `${root} [data-zone-tabstrip] [data-slot="pane-tab"] {block-size: 1.75rem !important; font-size: 0.8125rem}`,
      // 2. The composer's floor inside the frame: 8px instead of 12px, so the card sits 12px above the status bar (it was 40px).
      `${root} [data-slot="composer-dock"] {--portal-composer-dock-floor: 0.5rem !important}`,
      // 3. Status bar readouts: Hermes' own 12px micro step (no size here), in the interface font with even digits.
      // The family names Readmorph's two-glyph meter font first: Hermes writes the context meter as block characters, and that font
      // draws them as a thin bar on a hairline track. The numbers and every other character use the interface font; if the font
      // is missing, the interface font draws the blocks at their usual full height.
      // V6.1: one size inside every readout, Running's timer included (whatever text size an item's own element asks for), 4px from
      // icon to text, and every icon 16px (Hermes mixes 12, 14 and 15px). Colors are not touched: the update pill's brand ink, a
      // warning's or the running spinner's own color stay. Nested, so the bar's one data-slot hook is still named once.
      // V6.6: 11px text and 12px icons (the size Hermes gives them, size-3), one size in every readout.
      `${root} [data-slot="portal-status-bar-chip"] > * {font-family: "Readmorph Meter", var(--portal-font-signal); font-variant-numeric: tabular-nums; font-size: 0.6875rem; gap: 0.25rem; `
        // Its descendants by tag, not `& *`, which was tried on every element of the page at each style recalc.
        + `${chipTags.map(t => '& ' + t).join(', ')} {font-size: inherit} & :is(svg, .codicon) {flex: none; inline-size: 0.75rem; block-size: 0.75rem; font-size: 0.75rem !important} `
        // V6.3: the context readout shows its token count only. Hermes' trailing `[bar] N%` repeats what its panel shows; it is clipped
        // to 1px, not removed, so the button's name still reads it and the panel (percent, compressions) is unchanged. The negative
        // margin takes back the 4px gap. Hermes' item id, not a documented hook: if Hermes renames it, the bar and percent show again.
        // V6.12.2: after a compression Hermes wraps the bar with its own layers icon and count (ContextMeterDetail: a span holding the
        // bar text and one inner span). Then only the bar text is collapsed (font size 0: still read in the button's name) and the
        // icon and count keep the readout's size beside the token count. No compression: Hermes draws no count, and the clip stays.
        + `[data-status-item="context-usage"] > & > span + span {flex: none; white-space: nowrap; &:not(:has(> span)) {inline-size: 1px; block-size: 1px; margin-inline-start: calc(-0.25rem - 1px); overflow: hidden; clip-path: inset(50%)} `
        + `&:has(> span) {font-size: 0; overflow: visible; margin-inline-start: 0.125rem; & > span {gap: 0} & > span > span {font-size: 0.6875rem; gap: 0.125rem}}}}`,
      // The native split trigger borrows space from the mic via a negative margin. Keep both hit areas independent.
      `${card} .portal-composer-voice .portal-composer-voice-toggle {margin-inline-start: 0; min-inline-size: 1.5rem; min-block-size: 1.5rem}`,
      `${card}:focus-within {box-shadow: none !important; border-color: color-mix(in srgb, var(--theme-foreground) var(--rt-composer-focus), transparent) !important}`,
      // Hermes' gradient edge under the composer (class, not a documented hook): hidden; if Hermes renames it, the edge simply shows again.
      `${root} .portal-composer-edge {display: none}`,
      // CHR-02: chat tab bar tools without a resting fill (hover/pressed unchanged); class only, native fill if renamed.
      `${root} .portal-chat-bar-tools {--portal-surface-chrome: transparent}`
      // The pickers' arrow keeps Hermes' own ink (no extra opacity): at 70% it fell to about 1.9:1.
    ].join('\n');
  }
};
// Only compact Overview item buttons carry file/link metadata. Member status words share the class but live in member rows.
const compactItemsCSS = d => d.unified?.uiOverview === true ? `
:scope:root[data-shell="portal"] .portal-overview .portal-overview-card {
  background-color: color-mix(in srgb, var(--portal-surface-card) 55%, transparent);
  & > button.portal-overview-row {gap: .5rem}
  & > button.portal-overview-row > .portal-overview-row-meta {font-size: .6875rem; font-weight: 400; color: var(--portal-text-secondary);
    max-inline-size: 32%; overflow: hidden; text-overflow: ellipsis}
}
:scope:root[data-shell="portal"] .portal-overview .portal-overview-section[data-section="items"] {
  & .portal-overview-section-title {font-weight: 500; color: var(--portal-text-secondary)}
  & .portal-overview-filter-chip {min-block-size: 1.5rem}
  & .portal-overview-filter-chip > span, & .portal-overview-count {font-variant-numeric: tabular-nums}
}` : '';
// Page and popup density lives inside the active theme scope. Keep touch targets,
// chat typography, sidebar preferences and the editor's preview independent.
const portalDensityCSS = `
@media (pointer:fine) {
  :scope:root[data-shell="portal"] {
    & :is([data-page-surface], [data-slot="dialog-content"]):not(:has(.rt-panel)) {
      --portal-type-display-xl-size:1.75rem;
      --portal-type-ui-size:.8125rem;
      --portal-type-body-size:.8125rem;
      --portal-page-title-block:3.5rem;
      --portal-page-header-gap:1rem;
      --portal-settings-row-pad:.5rem;
      --portal-settings-row-label-size:.8125rem;
      --portal-settings-h1-line:2.125rem;
      --portal-settings-h1-tracking:-.035em;
      --portal-dialog-action-height:2rem;
      --capabilities-gap-section:1.75rem;
      --capabilities-gap-lead:.75rem;
      --capabilities-gap-heading:.875rem;
      --capabilities-gap-controls:.75rem;

      & :is(.portal-page-header-title,.portal-page-header-name) > h1,
      & .conn-title {letter-spacing:-.035em}
      & :is(.conn-search,.conn-filter-btn,[data-slot="search-field"][data-variant="box"],
        [data-slot="select-trigger"],:is(button,a)[data-size]:is([data-size="default"],[data-size="lg"])[data-variant]:not(
        [data-variant="link"],[data-variant="text"],[data-variant="textStrong"],[data-variant="ghost"],[data-slot="page-toolbar"] *)) {
        min-height:2rem; font-size:.8125rem; gap:.5rem
      }
      & :is([data-slot="search-field"],.conn-search) input {font-size:.8125rem}
      & :is(.portal-page-header,.conn-toolbar,[data-slot="dialog-footer"]) button[data-size="default"] {
        padding-inline:.75rem
      }
      & :is(.global-settings-link-row,.agent-directory-card,.conn-app-trigger,.routines-row) {gap:.625rem}
      & :is(.agent-directory-sections,.conn-sections) {gap:1.625rem}
      & .global-settings-section {gap:.5rem}
      & .settings-home {gap:1.625rem}
      & .settings-home-search {height:2rem}
      & .settings-home-row {min-height:calc(3.375rem - 2 * var(--portal-row-trim,0px))}
      & .settings-home-row-icon {width:.875rem;height:.875rem}
      & .global-settings-link-row-description {font-size:.75rem}
      & [data-slot="segmented-control"] {min-height:2rem;padding:2px}
      & [data-slot="segmented-control"] > button {min-height:1.625rem}
      & :is(.global-settings-card,.agent-settings-card) button:is([data-size="sm"],[data-size="xs"])[data-variant]:not(
        [data-variant="ghost"],[data-variant="text"],[data-variant="textStrong"],[data-variant="link"]) {min-height:2rem}
      & .agent-directory-card > .portal-agent-orb {width:2.5rem!important;height:2.5rem!important}
      & .agent-directory-card:only-child {grid-column:1 / -1}
      & :is(.conn-logo-tile,.conn-skeleton-tile) {width:2.5rem;height:2.5rem}
      & .library-grid {gap:.75rem;grid-template-columns:repeat(auto-fill,minmax(min(100%,9.5rem),1fr))}
      & .inbox-body ul > li > button {padding:.5625rem .75rem;gap:.5rem}
      & .catalog-bento {gap:.875rem}
      & [data-catalog-card][data-catalog-variant="hero"] {
        padding:1rem;gap:.5rem;min-height:10.75rem;
        & .catalog-card-copy button > .catalog-card-title {font-size:1.5rem;line-height:1.2}
        & .catalog-card-image {object-position:center}
      }
      & [data-catalog-skeleton] .catalog-skeleton-hero {height:10.75rem}
      & [data-catalog-variant="showcase"] .catalog-card-title,
      & [data-catalog-variant="default"] .catalog-card-title {font-size:.9375rem}
      & [data-catalog-variant="showcase"]:not([data-catalog-editorial-art]) .catalog-card-image {aspect-ratio:2.4/1}
      & [data-slot="dialog-title"] {font-size:1.375rem;letter-spacing:-.025em}
      & [data-slot="dialog-footer"] {gap:.5rem}
    }
    /* Only the identity sheet. Keep the host titlebar inset and scroll owner. */
    & .agent-sheet:has(> .agent-sheet-body > .agent-name-color-card) {
      width:min(28rem,100vw);
      padding-inline:clamp(1rem,4vw,1.5rem);
      & .agent-sheet-header {padding-inline:1rem;margin-block-end:1.25rem;gap:.25rem}
      & .agent-sheet-title {font-size:1.375rem;letter-spacing:-.025em;line-height:1.25}
      & .agent-sheet-body {gap:.75rem}
      & .agent-name-color-card {padding:.75rem 1rem;gap:.75rem;flex-shrink:0}
      & .agent-name-row {min-height:2.5rem}
      & .agent-avatar-setting-actions {gap:.5rem}
      & .agent-sheet-swatches {
        grid-template-columns:repeat(8,2rem);
        justify-content:space-between;gap:.625rem;padding-block:.25rem;
        @media (max-width:26rem) {grid-template-columns:repeat(4,2rem);justify-content:space-around}
      }
    }
    & [data-slot="dialog-content"]:not([class~="p-0"],:has(.rt-panel,[cmdk-root])) {--dialog-body-gap:.625rem;--dialog-body-padding:.875rem}
    & :is([data-slot="dropdown-menu-item"],[data-slot="dropdown-menu-checkbox-item"],
      [data-slot="dropdown-menu-radio-item"],[data-slot="dropdown-menu-sub-trigger"],
      [data-slot="context-menu-item"],[data-slot="context-menu-checkbox-item"],
      [data-slot="context-menu-sub-trigger"],[data-slot="select-item"]) {
      font-size:.8125rem;gap:.5rem;min-height:max(1.5rem,calc(1.875rem - 2 * var(--portal-row-trim,0px)));
      padding-block:.1875rem;
      & > :is(svg,.codicon):first-child {width:.875rem;height:.875rem;font-size:.875rem}
      &:is([data-highlighted],[data-state="open"]):not([data-variant="destructive"],[data-disabled]) {
        background-color:var(--portal-nav-fill-selected,var(--portal-surface-floating-hover))
      }
    }
    & :is([data-slot="context-menu-checkbox-item"],[data-slot="dropdown-menu-checkbox-item"]) {
      &[data-state="unchecked"]::before, &[data-state="checked"] > span:last-child {width:.875rem;height:.875rem}
      &[data-state="unchecked"] {padding-inline-end:2rem}
    }
    & :is([data-slot="context-menu-separator"],[data-slot="dropdown-menu-separator"]) {
      background-color:var(--portal-stroke-divider)
    }
    & .hermes-floating-surface[role="dialog"] > [cmdk-root] [cmdk-input] {font-size:.8125rem}
    & .hermes-floating-surface[role="dialog"] > [cmdk-root] [data-slot="command-input-wrapper"] {height:2.25rem}
  }
}`;

function makeTheme(d, name, lenient=false) {
  const isClarity = d.family === 'Clarity';
  return (lenient?applyProblem(d):problem(d)) || d.family === 'Current' ? null : { name, label:readingThemeLabel(d, name),
    description:'A reading palette for light and dark modes.', typography:isClarity?{fontSans:clarity.font}:{},
    colors:isClarity?clarity.colors(d,'light'):colors(d.light), darkColors:isClarity?clarity.colors(d,'dark'):colors(d.dark),
    // Keep the applied theme out of the draft preview.
    customCSS:`@scope (:root[data-hermes-theme="${name}"]) to (${panelBoundaries}) {\n${sideCSS(':scope:not(.dark)', d, 'light', true)}\n${sideCSS(':scope.dark', d, 'dark', true)}\n${selectionCSS(d)}\n${commentCSS(':scope:not(.dark)', d.light, 'light')}\n${commentCSS(':scope.dark', d.dark, 'dark', fixedGraphite(d,'dark')?graphiteRenkleri.codeCard:undefined)}\n${layoutCSS(':scope', d)}\n${sidebarCSS}\n${d.family==='Calm'?calmReadingCSS(d):''}\n${sidebarV6.css(d.unified, d.light, d.dark)}\n${sidebarV6.navIcons(d.unified)}\n${clarity.css(d)}${compactItemsCSS(d)}\n${messageActionsCSS(d)}\n${portalDensityCSS}\n}` };
}

