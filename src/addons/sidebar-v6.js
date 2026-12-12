// @part at module scope, after addons/unified-geometry.js. colors() and contrast() from model.js are called only at paint time.
// The Sidebar category for the Redesigned shell (V7 look). It changes Hermes' own sidebar tokens
// (app/redesign/tokens/sidebar.css in Hermes 1.0.0), sets a few of them again on sidebar containers, and colors two live status glyphs.
// Those token and class names are not SDK surface: if Hermes renames one, that part falls back to Hermes' own value.
// Nothing here queries, observes or rewrites the sidebar; it is CSS in the theme's own customCSS.
const sidebarV6 = (() => {
  const densities = ['default', 'compact'];
  // rem, per density: chat rows, project rows, pinned rows, an agent's branch rows, flat rows, an open machine's heading.
  // Compact is the approved V7 rhythm (30px projects, 28px chats) and keeps the 28px chats a 1.2.x Compact record already had.
  const rows = {default:{chat:1.875, project:2, pin:2, branch:1.875, row:2, head:2.25}, compact:{chat:1.75, project:1.875, pin:1.875, branch:1.75, row:1.75, head:2}};
  const RADIUS = 6, MAX_RADIUS = 12;
  // Compact device row: 28px, the height of Hermes' own status button in that row (measured live), so nothing in it is clipped.
  const DEVICE = 1.75;
  // Two space savers, kept apart from every look: a look record with a key an older Readmorph does not know is refused by it,
  // so these live in a storage key of their own ('sidebar-extras') that older builds never read. Both are on unless stored false;
  // the stored value holds only what is off, and nothing is stored while both are on.
  const clip = 'position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap';
  const extras = {
    key: 'sidebar-extras',
    normalize: raw => { const v = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}; return {hideFilterBar: v.hideFilterBar !== false, compactDevice: v.compactDevice !== false}; },
    stored: v => { const out = {}; if (!v.hideFilterBar) out.hideFilterBar = false; if (!v.compactDevice) out.compactDevice = false; return Object.keys(out).length ? out : undefined; },
    // Filter summary ("Ordering: Created · Reset to defaults"): Hermes shows it only while the list is filtered or reordered. It is a
    // summary, not the control: filters, ordering and Reset are in Hermes' Filters menu, whose icon stays lit. Out of view it is still
    // read (role=status) and its Reset button still takes keyboard focus, which brings the line back (measured live: 36px freed).
    // Device row: Hermes' own height token, set on the sidebar box so it wins over the theme's value on the root.
    css: (root, v) => [
      ...(v.compactDevice ? [`${root} .portal-sidebar {--portal-sidebar-machine-head: ${DEVICE}rem}`] : []),
      ...(v.hideFilterBar ? [`${root} .portal-sidebar .portal-sidebar-filter-bar:not(:focus-within) {${clip}}`] : [])
    ].join('\n')
  };
  // Unread (a finished turn the user has not opened): the first green that keeps 3:1 (WCAG non-text contrast) against the sidebar
  // ground and against a row's hover and selected fills on it, else the text color, which is the color of Hermes' own unread dot.
  // A dark ground tries the lighter greens first, a light ground the deeper ones. The value keeps its 1.3.x name, --rm-sb-ready.
  // The two deepest light greens are for tinted light sidebars (Midnight, Ember), where the first one falls short on the open-row fill.
  const greens = {light:['#1F883D', '#2DA44E', '#3FB950', '#1A7F37', '#116329'], dark:['#3FB950', '#56D364', '#2DA44E']};
  // The fills a row can sit on: the bare sidebar, hover (5% text) and the open row (11% text), as vars() sets them below.
  const rowGrounds = (ground, text) => [ground, ...[.05, .11].map(a => blend(text, ground, a).map(Math.round))];
  function normalize(raw) {
    const v = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    return {on:v.sbOn === true, density:densities.includes(v.sbDensity) ? v.sbDensity : 'default',
      fontSize:Number.isInteger(v.sbFontSize) && v.sbFontSize >= 11 && v.sbFontSize <= 16 ? v.sbFontSize : 13,
      radius:Number.isInteger(v.sbRadius) && v.sbRadius >= 0 && v.sbRadius <= MAX_RADIUS ? v.sbRadius : RADIUS, status:v.sbStatus !== false,
      // 1.3.1, all off unless stored true: hide project counts, hide the Working text, section labels with nesting guides.
      hideCounts:v.sbHideCounts === true, hideWorking:v.sbHideWorking === true, sections:v.sbSections === true, navIcons:v.sbNavIcons === true};
  }
  // Section labels in Hermes' own words for its interface languages (Hermes 1.0.0 `projects.sectionLabel`, `sessions`).
  const labels = {en:['Projects', 'Chats'], de:['Projekte', 'Chats'], es:['Proyectos', 'Chats'], fr:['Projets', 'Chats'], ja:['プロジェクト', 'チャット'],
    ru:['Проекты', 'Чаты'], zh:['项目', '对话'], 'zh-Hant':['專案', '對話'], ar:['المشاريع', 'المحادثات']};
  function inks(p) {
    const c = colors(p), ground = c.sidebarBackground;
    const grounds = rowGrounds(ground, c.foreground);
    const ready = greens[isDark(ground) ? 'dark' : 'light'].find(g => grounds.every(f => contrast(g, f) >= 3)) ?? c.foreground;
    // V6 (NAV-04): the device row dot uses the unread green, but only where it reads as 12px text (4.5:1) on
    // the bare sidebar and hover fill. Connected text uses the metadata tone. Pending and offline stay Hermes'.
    const online = ready !== c.foreground && grounds.slice(0, 2).every(f => contrast(ready, f) >= 4.5) ? ready : null;
    const busy = c.primary !== c.destructive && grounds.every(f => contrast(c.primary, f) >= 3) ? c.primary : c.foreground;
    return {text:c.foreground, busy, ready, online};
  }
  // One palette side -> custom properties. The preview and the theme both use this, so they get the same values.
  function vars(raw, p) {
    const v = normalize(raw);
    if (!v.on || !p) return null;
    const r = rows[v.density], {text, busy, ready, online} = inks(p), mix = n => `color-mix(in srgb, ${text} ${n}%, transparent)`;
    return {
      '--portal-sidebar-chat-row':r.chat+'rem', '--portal-sidebar-pin-row':r.pin+'rem', '--portal-sidebar-branch-row':r.branch+'rem',
      '--portal-sidebar-row':r.row+'rem', '--portal-sidebar-machine-head':r.head+'rem', '--rm-sb-project-row':r.project+'rem',
      '--portal-sidebar-row-radius':v.radius+'px', '--portal-sidebar-chat-radius':v.radius+'px', '--portal-sidebar-chat-fill-gap':'2px',
      // Compact sans-serif heading on a shorter head: 15px (V6 NAV-12; it was 17px, the largest frame text in the window).
      '--rm-sb-heading':(v.fontSize+2)/16+'rem', '--portal-sidebar-wordmark-size':(v.fontSize+2)/16+'rem', '--portal-sidebar-wordmark-line':'1.5rem', '--portal-sidebar-wordmark-tracking':'-0.01em',
      // V6 NAV-07, one left line: every fill starts 16px into the sidebar and every first glyph or word 24px in. Fills: New chat
      // (the 16px gutter: 24px text inset less the 8px bleed), the agent card and its rows (no extra agent inset). First items:
      // "Chats" (head start), the section caption and the device dot (gutter + bleed), New chat's icon (its 8px pad), the avatar
      // (the card's 8px start pad). The head's buttons end on the fills' right edge (16px).
      '--portal-sidebar-head-top':'1rem', '--portal-sidebar-head-bottom':'0.75rem', '--portal-sidebar-head-start':'1.5rem', '--portal-sidebar-head-end':'1rem',
      '--portal-sidebar-inset':'1.5rem', '--portal-sidebar-bleed':'0.5rem', '--portal-sidebar-actions-gap':'0.5rem', '--portal-sidebar-agent-inset':'0rem',
      '--portal-sidebar-action-pad':'0.5rem', '--portal-sidebar-agent-pad-start':'0.5rem',
      // V6 NAV-08, one label column: 6px after a 16px icon (New chat; Readmorph's navigation rows and foot do the same) is where
      // Hermes puts a project's name, 8px after its 14px folder. V6 NAV-09, one caret column: the agent card's caret and the
      // project chevrons both centre 15px in from the row end (the card keeps 3px past its caret, the room its clipped box needs
      // for the 3px focus ring). The device caret is set by no token and stays 12px in.
      '--portal-sidebar-action-gap':'0.375rem', '--portal-sidebar-agent-pad-end':'0.6875rem',
      // Tighter sections, a shorter device status slot.
      '--portal-sidebar-section-gap':'0.25rem', '--portal-sidebar-label-top':'0.375rem', '--portal-sidebar-label-bottom':'0.25rem',
      '--portal-device-status-slot':'5rem', '--rm-sb-new-chat-h':'1.75rem',
      // Transparent tools and ordering bar; New chat keeps one neutral fill (set again on its own box below). V6 NAV-13: the shortcut
      // keycaps lose their fill and read as plain quiet text; the rim (the picker's divider, the search field's outline) stays.
      '--portal-sidebar-action':'transparent', '--rm-sb-new-chat':mix(6), '--portal-sidebar-action-key':'transparent', '--portal-sidebar-action-rim':mix(10),
      // Less indentation, readable titles, a quiet open-chat fill.
      '--portal-sidebar-chat-start':'0.5rem', '--portal-sidebar-chat-end':'0.5625rem', '--portal-sidebar-branch-indent':'1rem', '--rm-sb-indent':'0px',
      '--portal-sidebar-chat-ink':mix(80),
      '--portal-sidebar-hover':mix(5), '--portal-sidebar-press':mix(7), '--portal-sidebar-row-selected':mix(11), '--portal-sidebar-row-selected-ink':text,
      // Flat agent card: no fill, rule, shadow or texture.
      // A neutral count pill instead of the brand-tinted one (its number keeps Hermes' brand ink).
      '--portal-sidebar-card':mix(4), '--portal-sidebar-machine-fill':'transparent', '--portal-sidebar-count-fill':mix(8),
      '--portal-sidebar-agent-fill':'transparent', '--portal-sidebar-agent-fill-open':'transparent', '--portal-sidebar-agent-hover':mix(5),
      '--portal-sidebar-agent-avatar':'1.75rem', '--portal-sidebar-agent-pad-block':'0.5rem',
      '--portal-sidebar-agent-rule':'transparent', '--portal-sidebar-agent-rule-open':'transparent',
      '--portal-sidebar-agent-shadow':'0 0 transparent', '--portal-sidebar-agent-texture-opacity':'0',
      // Type: the system sans (Inter where the system has it), 13px names (chats 400, projects 500), 12px labels and ages.
      '--rm-sb-font':'var(--rm-ui-font, Inter, -apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif)',
      '--rm-sb-text':v.fontSize/16+'rem', '--rm-sb-small':(v.fontSize-1)/16+'rem',
      ...(v.status ? {'--rm-sb-ready':ready, '--rm-sb-working':busy, ...(online ? {'--portal-sidebar-green':online} : {})} : {}),
      // Sections: one separator above loose chats.
      ...(v.sections ? {'--rm-sb-guide':mix(14)} : {})
    };
  }
  // Hermes puts actions over the trailing metadata on hover,
  // so make room for those buttons before revealing the chevron and timestamp.
  const details = bar => [
    `${bar} .portal-project-chats::before {content: none}`,
    `@media (hover: hover) and (pointer: fine) {${bar} {`
      + ' & .portal-project-item .portal-project-chevron, & .portal-session-item .portal-session-meta > time {opacity: 0}'
      + ' & .portal-project-item:is(:hover, :focus-within) > .portal-project-row:not(.is-renaming) {padding-inline-end: 4.5rem}'
      + ' & .portal-project-item:is(:hover, :focus-within) .portal-project-chevron {opacity: 1}'
      + ' & .portal-session-item:is(:hover, :focus-within) > .portal-session-row .portal-session-meta > time {opacity: 1}'
      + ' & .portal-session-item:is(:hover, :focus-within) > .portal-session-row:has(.portal-session-meta > time) {padding-inline-end: 2.5rem}}}',
  ].join('\n');
  const decl = o => Object.entries(o).map(([k, x]) => `${k}: ${x}`).join('; ');
  // Called inside the theme's @scope (:root[data-hermes-theme=…]). Empty while the category is off: Hermes' sidebar is untouched.
  function css(raw, light, dark) {
    const root = ':scope:root[data-shell="portal"]';
    const day = vars(raw, light), night = vars(raw, dark);
    if (!day && !night) return '';
    // Emit shared dimensions once, retaining the specificity of both palette selectors.
    const common = {};
    if (day && night) for (const k of Object.keys(day)) {
      if (day[k] !== night[k]) continue;
      common[k] = day[k]; delete day[k]; delete night[k];
    }
    const blocks = [[':is(.dark,:not(.dark))', common], [':not(.dark)', day], ['.dark', night]]
      .filter(([,tokens]) => tokens && Object.keys(tokens).length)
      .map(([mode,tokens]) => `${root}${mode} {${decl(tokens)}}`);
    const bar = root+' .portal-sidebar', v = normalize(raw);
    // Visually hidden, still read: a project button without a live summary takes its name from its text, count included.
    const hidden = 'position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap';
    const projects = `${bar} .portal-agent-projects:has(.portal-project-group)`;
    // Label boxes: generated text only, with an empty alternative so it is not read as content and never claims heading semantics.
    const label = 'display: block; padding: var(--portal-sidebar-label-top, 0.375rem) var(--portal-sidebar-bleed, 0.5rem) var(--portal-sidebar-label-bottom, 0.25rem); '
      +'color: var(--portal-sidebar-meta); font-family: var(--rm-sb-font); font-size: var(--rm-sb-small); font-weight: 500; '
      +'line-height: 1rem; pointer-events: none';
    // Expanded native rail only. Keep the folded icon targets and Unified drawer as Hermes renders them.
    const rail = root+':not([data-rm-nav]) .portal-rail[data-expanded="true"]';
    return [...blocks,
      `${rail} {`
        + ' & .portal-nav-header {gap: 0.375rem; padding-inline-start: 0.25rem}'
        + ' & .portal-nav-brand {font: 600 1rem/1.4 var(--rm-sb-font); letter-spacing: -0.035em}'
        + ' & .portal-nav-row {--nav-glyph-size: 0.875rem; font-family: var(--rm-sb-font); font-size: var(--rm-sb-text); gap: 0.5rem}'
        + ' & .portal-nav-row-icon::before {inline-size: 0.875rem; block-size: 0.875rem}'
        + ' @media (hover: hover) and (pointer: fine) {& .portal-rail-group {gap: 1px} & .portal-nav-row {block-size: 1.875rem}}}',
      // Free the age and its leading margin without hiding pinned profiles, badges or live status.
      `@media (hover: hover) and (pointer: fine) {${bar} .portal-session-item:not(:hover, :focus-within) .portal-session-meta {`
        + ' &:has(> time:only-child), & > time, & > .portal-session-meta-sep:has(+ time) {position: absolute; clip-path: inset(50%); pointer-events: none}}}',
      // Tokens set again on sidebar boxes only: the heading's display face becomes the body sans, New chat keeps its fill,
      // project rows get their own height, chat marks share the folder column.
      // Type tokens set on the sidebar box only (Hermes 1.0.0 type and sidebar tokens; the rest of Hermes keeps Mona Sans and 14px).
      `${bar} {font-family: var(--rm-sb-font); --portal-font-body: var(--rm-sb-font); --portal-font-display: var(--portal-font-body); --portal-weight-display: 600; `
        +`--portal-type-ui-size: var(--rm-sb-text); --portal-sidebar-row-weight: 400; --portal-sidebar-label-size: var(--rm-sb-small); --portal-sidebar-caption: var(--rm-sb-small); `
        // The open chat and other semibold sidebar text at 500 (its fill marks it); the ordering bar's gaps (its only users here) at 8px so "Ordering: …" fits.
        +`--portal-weight-semibold: 500; --portal-space-compact: 0.5rem}`,
      `${bar} .portal-new-session {--portal-sidebar-action: var(--rm-sb-new-chat)}`,
      // A 32px New chat for a fine pointer only: touch keeps Hermes' own touch-target height.
      // V6.1: Hermes' Button draws New chat at its own 32px (h-8) inside the row, so the button itself takes the row height too.
      `@media (hover: hover) and (pointer: fine) {${bar} .portal-new-session {--portal-row-panel: var(--rm-sb-new-chat-h)} ${bar} .portal-new-session > button {block-size: var(--rm-sb-new-chat-h)}}`,
      // V6 NAV-12: the head's icon buttons (Mark all read, Filters, Search) at 28px for a fine pointer; touch keeps Hermes' target.
      `@media (hover: hover) and (pointer: fine) {${bar} {--portal-sidebar-search-button: 1.75rem}}`,
      // V6 NAV-05: the Agents count and a running chat's status ("3 subagents", "Working") in the meta grey, like every other
      // count; the spinner, unread, needs-input and error inks are not these elements and keep their colors.
      `${bar} :is(.portal-section-count, .portal-type-seg[data-tone="brand"]) {--portal-text-brand: var(--portal-sidebar-meta)}`,
      // V6 NAV-10: one caret rule, as on projects: closed points to the text's end, open points down. Hermes flips the device and
      // agent carets vertically (open points up) with an inline transform; this wins over it. Name and aria-expanded are Hermes'.
      // An undocumented class: if it goes, nothing matches and Hermes' own flip shows.
      `${bar} .portal-caret-flip {transform: rotate(-90deg) !important}`,
      `${bar} .portal-caret-flip:dir(rtl) {transform: rotate(90deg) !important}`,
      `${bar} [aria-expanded="true"] > .portal-caret-flip {transform: none !important}`,
      `@media (prefers-reduced-motion: no-preference) {${bar} .portal-caret-flip {transition: transform var(--portal-motion-fast, 120ms) ease}}`,
      // The open agent's 1px brand outline is a decorative SVG stroked with the brand token; a clear token there leaves the card flat.
      `${bar} .portal-agent-outline {--portal-text-brand: transparent}`,
      `${bar} .portal-project-item {--portal-sidebar-chat-row: var(--rm-sb-project-row); --portal-weight-semibold: 500}`,
      `${bar} { & .portal-project-chats {padding-inline-start: var(--rm-sb-indent)}`
      // Center the native dot without resizing its spinner or the unread glyph.
        + ` & .portal-agent-sessions .portal-session-row {gap: 0.5rem; & > .portal-row-mark {margin-inline: calc((14px - var(--portal-sidebar-dot)) / 2)}}`
      // Ages and statuses at 400 (they inherit 500 from the page otherwise).
        + ` & .portal-session-meta {font-weight: 400}}`,
      details(bar),
      `${bar} [data-tone="online"] .portal-status-value {color: var(--portal-sidebar-meta)}`,
      // Status: only two colors. Busy recolors Hermes' spinner (working, stalled). Unread recolors the dot Hermes itself draws on a
      // chat whose turn finished while it was not open: Hermes lights it, clears it when the chat is opened and keeps it across
      // restarts; this rule only makes that dot green. A settled (idle) chat gets no mark from Readmorph (1.3.1 drew a green one
      // there). Hermes uses the same unread state for "Mark as unread", and never lights it for the chat being watched.
      // Needs-input, background, delegating, draft and errors keep Hermes' own glyphs, as do motion and each row's accessible name.
      ...(v.status ? [`${bar} .portal-indicator-spin {color: var(--rm-sb-working)}`,
        `${bar} .portal-row-mark[data-state="unread"] > .portal-indicator-dot--unread {background: var(--rm-sb-ready)}`] : []),
      ...(v.hideCounts ? [`${bar} .portal-project-count {${hidden}}`] : []),
      // Working text: only a running chat's (working, stalled) and a folded project's running summary. The spinner stays, and so does
      // each row's accessible name ("…, Working"); subagent and background counts, needs-input, unread, error and ages are untouched.
      ...(v.hideWorking ? [`${bar} .portal-session-row:has(> .portal-row-mark:is([data-state="working"], [data-state="stalled"])) > .portal-session-meta {display: none}`,
        `${bar} .portal-collapsed-rollup--project:is([data-state="working"], [data-state="stalled"]) .portal-type-slot {display: none}`] : []),
      // Sections: Projects above a non-empty project list, Chats above the agent's other chats when both lists show, a separator above loose chats.
      ...(v.sections ? [
        ...Object.entries(labels).map(([lang, [p, c]], i) => `${root}${i ? `:lang(${lang})` : ''} .portal-sidebar {--rm-sb-l-projects: "${p}"; --rm-sb-l-chats: "${c}"}`),
        `${projects}::before {content: var(--rm-sb-l-projects) / ""; ${label}}`,
        `${projects} + .portal-session-list:has(.portal-session-item)::before {content: var(--rm-sb-l-chats) / ""; ${label}; margin-block-start: 0.5rem; padding-block-start: 0.625rem; border-block-start: 1px solid var(--rm-sb-guide)}`,
      ] : [])
    ].join('\n');
  }
  // The preview cannot use Hermes' names: the live document's own values would leak into it. Same values, panel-local names.
  const previewVars = (raw, p) => Object.fromEntries(Object.entries(vars(raw, p) ?? {}).map(([k, x]) => [k.replace(/^--(?:portal-sidebar|portal-device|rm-sb)-/, '--rm-p-'), x]));
  // Thin navigation icons (opt-in, separate from Customize sidebar): Tabler 3.49.0 outlines (MIT, licenses/Tabler-Icons-MIT.txt) drawn as a
  // currentColor mask over Hermes' pixel glyph in the rail's icon box. Each icon is matched by the glyph Hermes draws there (its codicon
  // class, or the robot mask), so the label, action, state colors, focus ring, alert dot and hit target all stay Hermes'. These are Hermes 1.0.0
  // class names, not a documented hook: if one changes, that rule matches nothing and Hermes' own glyph shows.
  const navIconSet = {
    'codicon-comment-discussion': ['M21 14l-3 -3h-7a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1h9a1 1 0 0 1 1 1v10', 'M14 15v2a1 1 0 0 1 -1 1h-7l-3 3v-10a1 1 0 0 1 1 -1h2'], // messages
    'portal-rail-robot': ['M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4', 'M12 2v2', 'M9 12v9', 'M15 12v9', 'M5 16l4 -2', 'M15 14l4 2', 'M9 18h6', 'M10 8v.01', 'M14 8v.01'], // robot
    'codicon-symbol-misc': ['M7 12l5 5l-1.5 1.5a3.536 3.536 0 1 1 -5 -5l1.5 -1.5', 'M17 12l-5 -5l1.5 -1.5a3.536 3.536 0 1 1 5 5l-1.5 1.5', 'M3 21l2.5 -2.5', 'M18.5 5.5l2.5 -2.5', 'M10 11l-2 2', 'M13 14l-2 2'], // plug-connected
    'codicon-plug': ['M3 21l18 0', 'M3 7v1a3 3 0 0 0 6 0v-1m0 1a3 3 0 0 0 6 0v-1m0 1a3 3 0 0 0 6 0v-1h-18l2 -4h14l2 4', 'M5 21l0 -10.15', 'M19 21l0 -10.15', 'M9 21v-4a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v4'], // building-store
    'codicon-files': ['M5 5a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -14', 'M9 5a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -14', 'M5 8h4', 'M9 16h4', 'M13.803 4.56l2.184 -.53c.562 -.135 1.133 .19 1.282 .732l3.695 13.418a1.02 1.02 0 0 1 -.634 1.219l-.133 .041l-2.184 .53c-.562 .135 -1.133 -.19 -1.282 -.732l-3.695 -13.418a1.02 1.02 0 0 1 .634 -1.219l.133 -.041', 'M14 9l4 -1', 'M16 16l3.923 -.98'], // books
    'codicon-clock': ['M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0', 'M12 7v5l3 3'], // clock
    'codicon-bell': ['M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6', 'M9 17v1a3 3 0 0 0 6 0v-1'], // bell
    'codicon-settings-gear': ['M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065', 'M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0'], // settings
  };
  const headIconSet = {
    'codicon-check-all': ['M7 12l5 5l10 -10', 'M2 12l5 5m5 -5l5 -5'], // checks
    'codicon-list-filter': ['M4 6h16', 'M7 12h10', 'M10 18h4'], // filter lines (as in the Sidebar tab's sample)
  };
  // 16-unit drawings for small controls. Other paths adapted from Tabler Icons
  // 3.49.0 (MIT, licenses/Tabler-Icons-MIT.txt) on its native 24-unit grid.
  const smallGlyphs = {
    'arrow-bar-up': 'M2.5 2h11M8 14V5m-4 4 4-4 4 4',
    'arrow-bar-down': 'M2.5 14h11M8 2v9m-4-4 4 4 4-4',
    'arrow-up-box': 'M2 2h12v12H2zM8 11V5L5 8m3-3 3 3',
    'app-windows': 'M1.5 2.5h13v11h-13zM2 6h12M9.5 4.25h.1M12 4.25h.1',
    'settings-2': 'M2 5h6m4 0h2M2 11h2m4 0h6M12 5a2 2 0 1 0-4 0 2 2 0 1 0 4 0M8 11a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
    'delete': 'M1.5 8l4-5h9v10h-9zM7 6l4 4m0-4-4 4',
    'menu': 'M2 4h12M2 8h12M2 12h12',
    'arrow-bar-left': 'M2.5 2.5v11 M14 8H5m4-4L5 8l4 4',
    'arrow-bar-right': 'M13.5 2.5v11 M2 8h9L7 4m4 4-4 4',
    'audio-waveform': 'M2 7v2m3-5v8m3-10v12m3-9v6m3-4v2',
    'check': 'M2.5 8l3.5 3.5 7.5-7.5',
    'check-double': 'M1.5 8l3 3L11 4.5M7 9l2 2 5.5-6.5',
    'chevron-down': 'M4 6l4 4 4-4',
    'chevron-left': 'M10 4L6 8l4 4',
    'chevron-right': 'M6 4l4 4-4 4',
    'chevron-up': 'M4 10l4-4 4 4',
    'circle-square': 'M2 2h8v8H2zM10 6a4.5 4.5 0 1 1-4 4',
    'close': 'M3 3l10 10M3 13L13 3',
    'comment-text': 'M2 2.5h12v9H7L3 14v-2.5H2zM5 6h6M5 8.5h4',
    'filter': 'M2 4h12M4 8h8M6 12h4',
    'grid-3x3': 'M2 2h12v12H2zM6 2v12M10 2v12M2 6h12M2 10h12',
    'mic': 'M5.75 4a2.25 2.25 0 0 1 4.5 0v4a2.25 2.25 0 0 1-4.5 0zM3 7.5a5 5 0 0 0 10 0M8 12.5v2',
    'minus': 'M2.5 8h11',
    'more-horizontal': 'M3 8h.1M8 8h.1M13 8h.1',
    'more-vertical': 'M8 3v.1M8 8v.1M8 13v.1',
    'plus': 'M2.5 8h11M8 2.5v11',
    'search': 'M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0M10.5 10.5l3 3',
    'section-copy': 'M3 10H2V2h8v1M6 6h8v8H6z',
    'sidebar-right': 'M1.75 2.75h12.5v10.5H1.75zM9.75 3v10',
    'square-cursor': 'M6 13H2V2h11v4M7 7l7 3-3 1-1 3z',
    'volume-x': 'M2 6h3l4-3v10l-4-3H2zM11 6l3 4m0-4-3 4',
  };
  const tablerGlyphs = {
    'a-arrow-up': 'M4 19v-10.5a3.5 3.5 0 1 1 7 0v10.5 M4 13h7 M18 9v6 M21 12h-6',
    'algorithm': 'M3 17a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2l0 -2 M15 17a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2l0 -2 M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2l0 -2 M6 15v-1a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v1 M12 9l0 3',
    'archive': 'M3 6a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2 M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-10 M10 12l4 0',
    'arrow-down': 'M12 5l0 14 M18 13l-6 6 M6 13l6 6',
    'arrow-left': 'M5 12l14 0 M5 12l6 6 M5 12l6 -6',
    'arrow-right': 'M5 12l14 0 M13 18l6 -6 M13 6l6 6',
    'arrow-right-box': 'M12 16l4 -4l-4 -4 M8 12h8 M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14',
    'arrow-up': 'M12 5l0 14 M18 11l-6 -6 M6 11l6 -6',
    'arrows-horizontal': 'M7 8l-4 4l4 4 M17 8l4 4l-4 4 M3 12l18 0',
    'article': 'M3 6a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2l0 -12 M7 8h10 M7 12h10 M7 16h10',
    'at-sign': 'M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0 M16 12v1.5a2.5 2.5 0 0 0 5 0v-1.5a9 9 0 1 0 -5.5 8.28',
    'attachment': 'M15 7l-6.5 6.5a1.5 1.5 0 0 0 3 3l6.5 -6.5a3 3 0 0 0 -6 -6l-6.5 6.5a4.5 4.5 0 0 0 9 9l6.5 -6.5',
    'bell': 'M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6 M9 17v1a3 3 0 0 0 6 0v-1',
    'bell-off': 'M9.346 5.353c.21 -.129 .428 -.246 .654 -.353a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3m-1 3h-13a4 4 0 0 0 2 -3v-3a6.996 6.996 0 0 1 1.273 -3.707 M9 17v1a3 3 0 0 0 6 0v-1 M3 3l18 18',
    'bell-ring': 'M10 5a2 2 0 0 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6 M9 17v1a3 3 0 0 0 6 0v-1 M21 6.727a11.05 11.05 0 0 0 -2.794 -3.727 M3 6.727a11.05 11.05 0 0 1 2.792 -3.727',
    'blocks': 'M14 4a1 1 0 0 1 1 -1h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1l0 -5 M3 14h12a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2h3a2 2 0 0 1 2 2v12',
    'book-open': 'M19 4v16h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h12 M19 16h-12a2 2 0 0 0 -2 2 M9 8h6',
    'bookmark': 'M18 7v14l-6 -4l-6 4v-14a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4',
    'bookmark-filled': 'M14 2a5 5 0 0 1 5 5v14a1 1 0 0 1 -1.555 .832l-5.445 -3.63l-5.444 3.63a1 1 0 0 1 -1.55 -.72l-.006 -.112v-14a5 5 0 0 1 5 -5h4z',
    'box': 'M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5 M12 12l8 -4.5 M12 12l0 9 M12 12l-8 -4.5',
    'braces': 'M7 4a2 2 0 0 0 -2 2v3a2 3 0 0 1 -2 3a2 3 0 0 1 2 3v3a2 2 0 0 0 2 2 M17 4a2 2 0 0 1 2 2v3a2 3 0 0 0 2 3a2 3 0 0 0 -2 3v3a2 2 0 0 1 -2 2',
    'bug': 'M9 9v-1a3 3 0 0 1 6 0v1 M8 9h8a6 6 0 0 1 1 3v3a5 5 0 0 1 -10 0v-3a6 6 0 0 1 1 -3 M3 13l4 0 M17 13l4 0 M12 20l0 -6 M4 19l3.35 -2 M20 19l-3.35 -2 M4 7l3.75 2.4 M20 7l-3.75 2.4',
    'bulletlist': 'M9 6l11 0 M9 12l11 0 M9 18l11 0 M5 6l0 .01 M5 12l0 .01 M5 18l0 .01',
    'calendar': 'M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12 M16 3v4 M8 3v4 M4 11h16 M11 15h1 M12 15v3',
    'camera': 'M5 7h1a2 2 0 0 0 2 -2a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-9a2 2 0 0 1 2 -2 M9 13a3 3 0 1 0 6 0a3 3 0 0 0 -6 0',
    'cancel': 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M18.364 5.636l-12.728 12.728',
    'chart-line': 'M4 19l16 0 M4 15l4 -6l4 2l4 -5l4 4',
    'checkbox-on': 'M9 11l3 3l8 -8 M20 12v6a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h9',
    'circle': 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0',
    'circle-info': 'M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0 M12 9h.01 M11 12h1v4h1',
    'circle-question': 'M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0 M12 16v.01 M12 13a2 2 0 0 0 .914 -3.782a1.98 1.98 0 0 0 -2.414 .483',
    'clipboard': 'M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2 M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2',
    'clock': 'M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0 M12 7v5l3 3',
    'cloud': 'M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878',
    'cloud-server': 'M6.657 16c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878 M12 16v5 M16 16v4a1 1 0 0 0 1 1h4 M8 16v4a1 1 0 0 1 -1 1h-4',
    'code': 'M7 8l-4 4l4 4 M17 8l4 4l-4 4 M14 4l-4 16',
    'coins': 'M9 14c0 1.657 2.686 3 6 3s6 -1.343 6 -3s-2.686 -3 -6 -3s-6 1.343 -6 3 M9 14v4c0 1.656 2.686 3 6 3s6 -1.344 6 -3v-4 M3 6c0 1.072 1.144 2.062 3 2.598s4.144 .536 6 0c1.856 -.536 3 -1.526 3 -2.598c0 -1.072 -1.144 -2.062 -3 -2.598s-4.144 -.536 -6 0c-1.856 .536 -3 1.526 -3 2.598 M3 6v10c0 .888 .772 1.45 2 2 M3 11c0 .888 .772 1.45 2 2',
    'collapse': 'M15 19v-2a2 2 0 0 1 2 -2h2 M15 5v2a2 2 0 0 0 2 2h2 M5 15h2a2 2 0 0 1 2 2v2 M5 9h2a2 2 0 0 0 2 -2v-2',
    'colors-swatch': 'M11 7l6 6 M4 16l11.7 -11.7a1 1 0 0 1 1.4 0l2.6 2.6a1 1 0 0 1 0 1.4l-11.7 11.7h-4v-4',
    'comment': 'M3 20l1.3 -3.9c-2.324 -3.437 -1.426 -7.872 2.1 -10.374c3.526 -2.501 8.59 -2.296 11.845 .48c3.255 2.777 3.695 7.266 1.029 10.501c-2.666 3.235 -7.615 4.215 -11.574 2.293l-4.7 1',
    'compass': 'M8 16l2 -6l6 -2l-2 6l-6 2 M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M12 3l0 2 M12 19l0 2 M3 12l2 0 M19 12l2 0',
    'computer': 'M3 4a1 1 0 0 1 1 -1h16a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-16a1 1 0 0 1 -1 -1v-12 M3 13h18 M8 21h8 M10 17l-.5 4 M14 17l.5 4',
    'copy': 'M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667l0 -8.666 M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1',
    'copy-x': 'M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667l0 -8.666 M4.012 16.737a2 2 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1 M11.5 11.5l4.9 5 M16.5 11.5l-5.1 5',
    'corner-down-left': 'M18 6v6a3 3 0 0 1 -3 3h-10l4 -4m0 8l-4 -4',
    'corner-down-right': 'M6 6v6a3 3 0 0 0 3 3h10l-4 -4m0 8l4 -4',
    'corner-up-left': 'M18 18v-6a3 3 0 0 0 -3 -3h-10l4 -4m0 8l-4 -4',
    'cpu': 'M5 6a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -12 M9 9h6v6h-6l0 -6 M3 10h2 M3 14h2 M10 3v2 M14 3v2 M21 10h-2 M21 14h-2 M14 21v-2 M10 21v-2',
    'credit-card': 'M3 8a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -8 M3 10l18 0 M7 15l.01 0 M11 15l2 0',
    'database': 'M4 6a8 3 0 1 0 16 0a8 3 0 1 0 -16 0 M4 6v6a8 3 0 0 0 16 0v-6 M4 12v6a8 3 0 0 0 16 0v-6',
    'date-time': 'M11.795 21h-6.795a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v4 M14 18a4 4 0 1 0 8 0a4 4 0 1 0 -8 0 M15 3v4 M7 3v4 M3 11h16 M18 16.496v1.504l1 1',
    'debug': 'M9 9v-1a3 3 0 0 1 6 0v1 M8 9h8a6 6 0 0 1 1 3v3a5 5 0 0 1 -10 0v-3a6 6 0 0 1 1 -3 M3 13l4 0 M17 13l4 0 M12 20l0 -6 M4 19l3.35 -2 M20 19l-3.35 -2 M4 7l3.75 2.4 M20 7l-3.75 2.4',
    'dock': 'M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12 M4 15l16 0',
    'dog': 'M11 5h2 M19 12c-.667 5.333 -2.333 8 -5 8h-4c-2.667 0 -4.333 -2.667 -5 -8 M11 16c0 .667 .333 1 1 1s1 -.333 1 -1h-2 M12 18v2 M10 11v.01 M14 11v.01 M5 4l6 .97l-6.238 6.688a1.021 1.021 0 0 1 -1.41 .111a.953 .953 0 0 1 -.327 -.954l1.975 -6.815 M19 4l-6 .97l6.238 6.688c.358 .408 .989 .458 1.41 .111a.953 .953 0 0 0 .327 -.954l-1.975 -6.815',
    'download': 'M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2 M7 11l5 5l5 -5 M12 4l0 12',
    'external-link': 'M12 6h-6a2 2 0 0 0 -2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-6 M11 13l9 -9 M15 4h5v5',
    'eye': 'M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0 M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6',
    'eye-off': 'M10.585 10.587a2 2 0 0 0 2.829 2.828 M16.681 16.673a8.717 8.717 0 0 1 -4.681 1.327c-3.6 0 -6.6 -2 -9 -6c1.272 -2.12 2.712 -3.678 4.32 -4.674m2.86 -1.146a9.055 9.055 0 0 1 1.82 -.18c3.6 0 6.6 2 9 6c-.666 1.11 -1.379 2.067 -2.138 2.87 M3 3l18 18',
    'file': 'M14 3v4a1 1 0 0 0 1 1h4 M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2',
    'file-text': 'M14 3v4a1 1 0 0 0 1 1h4 M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2 M9 9l1 0 M9 13l6 0 M9 17l6 0',
    'fire': 'M12 10.941c2.333 -3.308 .167 -7.823 -1 -8.941c0 3.395 -2.235 5.299 -3.667 6.706c-1.43 1.408 -2.333 3.294 -2.333 5.588c0 3.704 3.134 6.706 7 6.706c3.866 0 7 -3.002 7 -6.706c0 -1.712 -1.232 -4.403 -2.333 -5.588c-2.084 3.353 -3.257 3.353 -4.667 2.235',
    'flag': 'M5 5a5 5 0 0 1 7 0a5 5 0 0 0 7 0v9a5 5 0 0 1 -7 0a5 5 0 0 0 -7 0v-9 M5 21v-7',
    'folder': 'M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2',
    'folder-plus': 'M12 19h-7a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2h4l3 3h7a2 2 0 0 1 2 2v3.5 M16 19h6 M19 16v6',
    'forward': 'M15 14l4 -4l-4 -4 M19 10h-11a4 4 0 1 0 0 8h1',
    'gear': 'M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065 M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0',
    'gift': 'M3 9a1 1 0 0 1 1 -1h16a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-16a1 1 0 0 1 -1 -1l0 -2 M12 8l0 13 M19 12v7a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-7 M7.5 8a2.5 2.5 0 0 1 0 -5a4.8 8 0 0 1 4.5 5a4.8 8 0 0 1 4.5 -5a2.5 2.5 0 0 1 0 5',
    'git-branch': 'M5 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M5 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M15 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M7 8l0 8 M9 18h6a2 2 0 0 0 2 -2v-5 M14 14l3 -3l3 3',
    'git-commit': 'M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M12 3l0 6 M12 15l0 6',
    'git-merge': 'M5 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M5 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M15 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M7 8l0 8 M7 8a4 4 0 0 0 4 4h4',
    'git-pull-request': 'M4 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M4 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M16 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M6 8l0 8 M11 6h5a2 2 0 0 1 2 2v8 M14 9l-3 -3l3 -3',
    'globe': 'M7 9a4 4 0 1 0 8 0a4 4 0 0 0 -8 0 M5.75 15a8.015 8.015 0 1 0 9.25 -13 M11 17v4 M7 21h8',
    'grid-2x2-2': 'M4 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4 M14 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4 M4 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4 M14 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4',
    'hash': 'M5 9l14 0 M5 15l14 0 M11 4l-4 16 M17 4l-4 16',
    'headphone': 'M4 15a2 2 0 0 1 2 -2h1a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2l0 -3 M15 15a2 2 0 0 1 2 -2h1a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2l0 -3 M4 15v-3a8 8 0 0 1 16 0v3',
    'heart': 'M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572',
    'home': 'M5 12l-2 0l9 -9l9 9l-2 0 M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7 M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6',
    'icon-category': 'M4 4h6v6h-6l0 -6 M14 4h6v6h-6l0 -6 M4 14h6v6h-6l0 -6 M14 17a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
    'image': 'M15 8h.01 M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12 M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5 M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3',
    'inbox': 'M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12 M4 13h3l3 3h4l3 -3h3',
    'invert': 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M12 17a5 5 0 0 0 0 -10v10',
    'joystick': 'M12 5h3.5a5 5 0 0 1 0 10h-5.5l-4.015 4.227a2.3 2.3 0 0 1 -3.923 -2.035l1.634 -8.173a5 5 0 0 1 4.904 -4.019h3.4 M14 15l4.07 4.284a2.3 2.3 0 0 0 3.925 -2.023l-1.6 -8.232 M8 9v2 M7 10h2 M14 10h2',
    'key': 'M16.555 3.843l3.602 3.602a2.877 2.877 0 0 1 0 4.069l-2.643 2.643a2.877 2.877 0 0 1 -4.069 0l-.301 -.301l-6.558 6.558a2 2 0 0 1 -1.239 .578l-.175 .008h-1.172a1 1 0 0 1 -.993 -.883l-.007 -.117v-1.172a2 2 0 0 1 .467 -1.284l.119 -.13l.414 -.414h2v-2h2v-2l2.144 -2.144l-.301 -.301a2.877 2.877 0 0 1 0 -4.069l2.643 -2.643a2.877 2.877 0 0 1 4.069 0 M15 9h.01',
    'keyboard': 'M2 8a2 2 0 0 1 2 -2h16a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2l0 -8 M6 10l0 .01 M10 10l0 .01 M14 10l0 .01 M18 10l0 .01 M6 14l0 .01 M18 14l0 .01 M10 14l4 .01',
    'layout': 'M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12 M4 9l16 0',
    'letter-a-circle': 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M10 16v-6a2 2 0 1 1 4 0v6 M10 13h4',
    'library': 'M5 5a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -14 M9 5a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -14 M5 8h4 M9 16h4 M13.803 4.56l2.184 -.53c.562 -.135 1.133 .19 1.282 .732l3.695 13.418a1.02 1.02 0 0 1 -.634 1.219l-.133 .041l-2.184 .53c-.562 .135 -1.133 -.19 -1.282 -.732l-3.695 -13.418a1.02 1.02 0 0 1 .634 -1.219l.133 -.041 M14 9l4 -1 M16 16l3.923 -.98',
    'lightbulb': 'M3 12h1m8 -9v1m8 8h1m-15.4 -6.4l.7 .7m12.1 -.7l-.7 .7 M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0 -1 3a2 2 0 0 1 -4 0a3.5 3.5 0 0 0 -1 -3 M9.7 17l4.6 0',
    'link': 'M9 15l6 -6 M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464 M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463',
    'list-box': 'M13 5h8 M13 9h5 M13 15h8 M13 19h5 M3 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4 M3 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4',
    'lock': 'M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-6 M11 16a1 1 0 1 0 2 0a1 1 0 0 0 -2 0 M8 11v-4a4 4 0 1 1 8 0v4',
    'login': 'M15 8v-2a2 2 0 0 0 -2 -2h-7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2 -2v-2 M21 12h-13l3 -3 M11 15l-3 -3',
    'mail': 'M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10 M3 7l9 6l9 -6',
    'mail-open': 'M3 9l9 6l9 -6l-9 -6l-9 6 M21 9v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10 M3 19l6 -6 M15 13l6 6',
    'map-pin': 'M9 11a3 3 0 1 0 6 0a3 3 0 0 0 -6 0 M17.657 16.657l-4.243 4.243a2 2 0 0 1 -2.827 0l-4.244 -4.243a8 8 0 1 1 11.314 0',
    'message': 'M8 9h8 M8 13h6 M18 4a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-5l-5 3v-3h-2a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3h12',
    'message-plus': 'M8 9h8 M8 13h6 M12.01 18.594l-4.01 2.406v-3h-2a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v5.5 M16 19h6 M19 16v6',
    'message-text': 'M8 9h8 M8 13h6 M9 18h-3a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-3l-3 3l-3 -3',
    'mic-off': 'M3 3l18 18 M9 5a3 3 0 0 1 6 0v5a3 3 0 0 1 -.13 .874m-2 2a3 3 0 0 1 -3.87 -2.872v-1 M5 10a7 7 0 0 0 10.846 5.85m2 -2a6.967 6.967 0 0 0 1.152 -3.85 M8 21l8 0 M12 17l0 4',
    'minus-box': 'M9 12h6 M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14',
    'modem': 'M6 9a6 6 0 1 0 12 0a6 6 0 0 0 -12 0 M12 3c1.333 .333 2 2.333 2 6s-.667 5.667 -2 6 M12 3c-1.333 .333 -2 2.333 -2 6s.667 5.667 2 6 M6 9h12 M3 20h7 M14 20h7 M10 20a2 2 0 1 0 4 0a2 2 0 0 0 -4 0 M12 15v3',
    'monitor': 'M3 5a1 1 0 0 1 1 -1h16a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-16a1 1 0 0 1 -1 -1v-10 M7 20h10 M9 16v4 M15 16v4',
    'moon': 'M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454l0 .008',
    'move': 'M18 9l3 3l-3 3 M15 12h6 M6 9l-3 3l3 3 M3 12h6 M9 18l3 3l3 -3 M12 15v6 M15 6l-3 -3l-3 3 M12 3v6',
    'note': 'M13 20l7 -7 M13 20v-6a1 1 0 0 1 1 -1h6v-7a2 2 0 0 0 -2 -2h-12a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h7',
    'notebook': 'M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-11a1 1 0 0 1 -1 -1v-14a1 1 0 0 1 1 -1m3 0v18 M13 8l2 0 M13 12l2 0',
    'package': 'M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5 M12 12l8 -4.5 M12 12l0 9 M12 12l-8 -4.5 M16 5.25l-8 4.5',
    'pause': 'M6 6a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -12 M14 6a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -12',
    'pen-square': 'M7 7h-1a2 2 0 0 0 -2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2 -2v-1 M20.385 6.585a2.1 2.1 0 0 0 -2.97 -2.97l-8.415 8.385v3h3l8.385 -8.415 M16 5l3 3',
    'pencil': 'M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4 M13.5 6.5l4 4',
    'play': 'M7 4v16l13 -8l-13 -8',
    'plug': 'M9.785 6l8.215 8.215l-2.054 2.054a5.81 5.81 0 1 1 -8.215 -8.215l2.054 -2.054 M4 20l3.5 -3.5 M15 4l-3.5 3.5 M20 9l-3.5 3.5',
    'plus-box': 'M9 12h6 M12 9v6 M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14',
    'power': 'M7 6a7.75 7.75 0 1 0 10 0 M12 4l0 8',
    'proportions': 'M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12 M12 4l0 16',
    'qr-code': 'M4 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4 M7 17l0 .01 M14 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4 M7 7l0 .01 M4 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4 M17 7l0 .01 M14 14l3 0 M20 14l0 .01 M14 14l0 3 M14 20l3 0 M17 17l3 0 M20 17l0 3',
    'radio': 'M18.364 19.364a9 9 0 1 0 -12.728 0 M15.536 16.536a5 5 0 1 0 -7.072 0 M11 13a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
    'redo': 'M15 14l4 -4l-4 -4 M19 10h-11a4 4 0 1 0 0 8h1',
    'refresh': 'M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4 M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4',
    'robot': 'M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4 M12 2v2 M9 12v9 M15 12v9 M5 16l4 -2 M15 14l4 2 M9 18h6 M10 8v.01 M14 8v.01',
    'save': 'M6 4h10l4 4v10a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2 M10 14a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M14 4l0 4l-6 0l0 -4',
    'scale': 'M4 8v-2a2 2 0 0 1 2 -2h2 M4 16v2a2 2 0 0 0 2 2h2 M16 4h2a2 2 0 0 1 2 2v2 M16 20h2a2 2 0 0 0 2 -2v-2',
    'script': 'M17 20h-11a3 3 0 0 1 0 -6h11a3 3 0 0 0 0 6h1a3 3 0 0 0 3 -3v-11a2 2 0 0 0 -2 -2h-10a2 2 0 0 0 -2 2v8',
    'section': 'M20 20h.01 M4 20h.01 M8 20h.01 M12 20h.01 M16 20h.01 M20 4h.01 M4 4h.01 M8 4h.01 M12 4h.01 M16 4l0 .01 M4 9a1 1 0 0 1 1 -1h14a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-14a1 1 0 0 1 -1 -1l0 -6',
    'send': 'M10 14l11 -11 M21 3l-6.5 18a.55 .55 0 0 1 -1 0l-3.5 -7l-7 -3.5a.55 .55 0 0 1 0 -1l18 -6.5',
    'server': 'M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-2 M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2 M7 8l0 .01 M7 16l0 .01',
    'settings-cog': 'M12.003 21c-.732 .001 -1.465 -.438 -1.678 -1.317a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c.886 .215 1.325 .957 1.318 1.694 M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0 M17.001 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M19.001 15.5v1.5 M19.001 21v1.5 M22.032 17.25l-1.299 .75 M17.27 20l-1.3 .75 M15.97 17.25l1.3 .75 M20.733 20l1.3 .75',
    'share': 'M3 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M15 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M15 18a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M8.7 10.7l6.6 -3.4 M8.7 13.3l6.6 3.4',
    'shield': 'M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3',
    'sliders-horizontal': 'M12 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M4 6l8 0 M16 6l4 0 M6 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M4 12l2 0 M10 12l10 0 M15 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M4 18l11 0 M19 18l1 0',
    'smartphone': 'M6 5a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2v-14 M11 4h2 M12 17v.01',
    'smile': 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M9 10l.01 0 M15 10l.01 0 M9.5 15a3.5 3.5 0 0 0 5 0',
    'sort-horizontal': 'M21 17l-18 0 M6 10l-3 -3l3 -3 M3 7l18 0 M18 20l3 -3l-3 -3',
    'sparkle': 'M21 12c-6.597 0 -9 2.403 -9 9c0 -6.597 -2.403 -9 -9 -9c6.597 0 9 -2.403 9 -9c0 6.597 2.403 9 9 9',
    'square': 'M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14',
    'square-alert': 'M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14 M12 8v4 M12 16h.01',
    'star': 'M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873l-6.158 -3.245',
    'star-filled': 'M8.243 7.34l-6.38 .925l-.113 .023a1 1 0 0 0 -.44 1.684l4.622 4.499l-1.09 6.355l-.013 .11a1 1 0 0 0 1.464 .944l5.706 -3l5.693 3l.1 .046a1 1 0 0 0 1.352 -1.1l-1.091 -6.355l4.624 -4.5l.078 -.085a1 1 0 0 0 -.633 -1.62l-6.38 -.926l-2.852 -5.78a1 1 0 0 0 -1.794 0l-2.853 5.78z',
    'stop': 'M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14',
    'stop-solid': 'M19 2h-14a3 3 0 0 0 -3 3v14a3 3 0 0 0 3 3h14a3 3 0 0 0 3 -3v-14a3 3 0 0 0 -3 -3z',
    'sun': 'M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0 M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7',
    'target': 'M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0 M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0 M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0',
    'terminal': 'M5 7l5 5l-5 5 M12 19l7 0',
    'test-tube': 'M20 8.04l-12.122 12.124a2.857 2.857 0 1 1 -4.041 -4.04l12.122 -12.124 M7 13h8 M19 15l1.5 1.6a2 2 0 1 1 -3 0l1.5 -1.6 M15 3l6 6',
    'text-colums': 'M4 6l5.5 0 M4 10l5.5 0 M4 14l5.5 0 M4 18l5.5 0 M14.5 6l5.5 0 M14.5 10l5.5 0 M14.5 14l5.5 0 M14.5 18l5.5 0',
    'tools': 'M3 21h4l13 -13a1.5 1.5 0 0 0 -4 -4l-13 13v4 M14.5 5.5l4 4 M12 8l-5 -5l-4 4l5 5 M7 8l-1.5 1.5 M16 12l5 5l-4 4l-5 -5 M16 17l-1.5 1.5',
    'trash': 'M4 7l16 0 M10 11l0 6 M14 11l0 6 M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12 M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3',
    'tv': 'M3 9a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2l0 -9 M16 3l-4 4l-4 -4',
    'undo': 'M9 14l-4 -4l4 -4 M5 10h11a4 4 0 1 1 0 8h-1',
    'unlink': 'M17 22v-2 M9 15l6 -6 M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464 M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463 M20 17h2 M2 7h2 M7 2v2',
    'unlock': 'M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2l0 -6 M11 16a1 1 0 1 0 2 0a1 1 0 1 0 -2 0 M8 11v-5a4 4 0 0 1 8 0',
    'upload': 'M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2 M7 9l5 -5l5 5 M12 4l0 12',
    'user': 'M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0 M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2',
    'user-minus': 'M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0 M6 21v-2a4 4 0 0 1 4 -4h4c.348 0 .686 .045 1.009 .128 M16 19h6',
    'user-plus': 'M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0 M16 19h6 M19 16v6 M6 21v-2a4 4 0 0 1 4 -4h4',
    'users': 'M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0 M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2 M16 3.13a4 4 0 0 1 0 7.75 M21 21v-2a4 4 0 0 0 -3 -3.85',
    'volume-2': 'M15 8a5 5 0 0 1 0 8 M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5',
    'warning-diamond': 'M12 9v4 M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0 M12 16h.01',
    'window-frame': 'M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10 M6 8h.01 M9 8h.01',
    'zap': 'M13 3l0 7l6 0l-8 11l0 -7l-6 0l8 -11',
    'zap-filled': 'M13 2l.018 .001l.016 .001l.083 .005l.011 .002h.011l.038 .009l.052 .008l.016 .006l.011 .001l.029 .011l.052 .014l.019 .009l.015 .004l.028 .014l.04 .017l.021 .012l.022 .01l.023 .015l.031 .017l.034 .024l.018 .011l.013 .012l.024 .017l.038 .034l.022 .017l.008 .01l.014 .012l.036 .041l.026 .027l.006 .009c.12 .147 .196 .322 .218 .513l.001 .012l.002 .041l.004 .064v6h5a1 1 0 0 1 .868 1.497l-.06 .091l-8 11c-.568 .783 -1.808 .38 -1.808 -.588v-6h-5a1 1 0 0 1 -.868 -1.497l.06 -.091l8 -11l.01 -.013l.018 -.024l.033 -.038l.018 -.022l.009 -.008l.013 -.014l.04 -.036l.028 -.026l.008 -.006a1 1 0 0 1 .402 -.199l.011 -.001l.027 -.005l.074 -.013l.011 -.001l.041 -.002z',
    'zoom-in': 'M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0 M7 10l6 0 M10 7l0 6 M21 21l-6 -6',
    'zoom-out': 'M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0 M7 10l6 0 M21 21l-6 -6',
  };
  // Hermes keeps its SVG element, hit target, accessible name, RTL reflection
  // and animation. Only replace the paths in known, static Pixelarticons.
  // The loader and GitHub mark intentionally retain their original artwork.
  let glyphSheet;
  function lineIconsCSS() {
    if (glyphSheet) return glyphSheet;
    const rules = [], mapped = [];
    for (const glyphs of [smallGlyphs, tablerGlyphs]) {
      const small = glyphs === smallGlyphs;
      for (const [name, d] of Object.entries(glyphs)) {
        const solid = name.endsWith('-filled') || name === 'stop-solid';
        const weight = name.startsWith('more-') ? 2.4 : name.startsWith('chevron-') ? 1.65 : small ? 1.5 : 2.25;
        // Dispatch once on the SVG. Two shared path selectors keep the renderer
        // from testing hundreds of ancestor chains on every path in the chat.
        const icon = '[data-pixel-icon="' + name + '"]';
        mapped.push(icon);
        rules.push(`svg${icon} {--rm-glyph:path("${d}");--rm-weight:${weight};--rm-scale:${small ? 'scale(1.5)' : 'none'};--rm-fill:${solid?'currentColor':'none'};--rm-stroke:${solid?'none':'currentColor'}}`);
      }
    }
    glyphSheet = `
@supports (d:path("M0 0L1 1")) {
  ${rules.join('\n')}
  :scope:root[data-shell="portal"] {
    & svg[data-icon-set="pixel"]:not(.animate-spin,.codicon-modifier-spin) {
      &:is(${mapped.join(',')}) {
        & > path:first-child {d:var(--rm-glyph);fill:var(--rm-fill);stroke:var(--rm-stroke);stroke-linecap:round;stroke-linejoin:round;stroke-width:var(--rm-weight);transform-origin:0 0;transform:var(--rm-scale)}
        & > path ~ path {visibility:hidden}
      }
    }
    & .rm-nav-b svg {stroke-width:2.4}
  }
}`;
    return glyphSheet;
  }
  const navMask = (paths, weight=1.75) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${paths.map(d => `<path d="${d}"/>`).join('')}</svg>`)}")`;
  function navIcons(raw) {
    if (raw?.sbNavIcons !== true) return '';
    const box = ':scope:root[data-shell="portal"] .portal-nav-row-icon';
    const glyph = cls => (cls.startsWith('codicon-') ? `svg.codicon.${cls}` : `.${cls}`);
    return lineIconsCSS() + '\n' + Object.entries(navIconSet).map(([cls, paths]) => {
      const m = navMask(paths);
      return `${box}:has(> ${glyph(cls)}) {position: relative}\n${box} > ${glyph(cls)} {visibility: hidden}\n`
        + `${box}:has(> ${glyph(cls)})::before {content: ""; position: absolute; inset: 0; margin: auto; inline-size: 1.125rem; block-size: 1.125rem; `
        + `background-color: currentColor; -webkit-mask: ${m} center / contain no-repeat; mask: ${m} center / contain no-repeat; pointer-events: none}`;
    }).join('\n')
      // V6.6: the chat list header's Mark all as read and Filters glyphs as the same thin outlines, 14px in their 28px buttons; the
      // foot's (Notifications, Settings) 14px too. Matched by Hermes' codicon classes, like the rail's (not a documented hook).
      + '\n' + Object.entries(headIconSet).map(([cls, paths]) => { const m = navMask(paths,2.4), b = `:scope:root[data-shell="portal"] .portal-sidebar-head button:has(> svg.codicon.${cls})`;
        return `${b} {position: relative}\n${b} > svg {visibility: hidden}\n${b}::before {content: ""; position: absolute; inset: 0; margin: auto; inline-size: 0.875rem; block-size: 0.875rem; background-color: currentColor; -webkit-mask: ${m} center / contain no-repeat; mask: ${m} center / contain no-repeat; pointer-events: none}`; }).join('\n')
      + `\n:scope:root[data-shell="portal"] .portal-rail-foot .portal-nav-row-icon:has(> svg.codicon)::before {inline-size: 0.875rem; block-size: 0.875rem}`;
  }
  return {details, densities, RADIUS, MAX_RADIUS, DEVICE, extras, keys:['sbOn', 'sbDensity', 'sbFontSize', 'sbRadius', 'sbStatus', 'sbHideCounts', 'sbHideWorking', 'sbSections', 'sbNavIcons'], normalize, vars, css, previewVars, navIcons, navIconSet};
})();
