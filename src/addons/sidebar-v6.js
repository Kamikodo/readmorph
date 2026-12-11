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
    // V6 (NAV-04): the device row's "Connected" text and dot take the same green, but only where it reads as 12px text (4.5:1) on
    // the bare sidebar and on the row's hover fill; elsewhere Hermes keeps its own online tone. Pending and offline stay Hermes'.
    const online = ready !== c.foreground && grounds.slice(0, 2).every(f => contrast(ready, f) >= 4.5) ? ready : null;
    return {text:c.foreground, busy:c.destructive, ready, online};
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
      '--portal-sidebar-wordmark-size':'0.9375rem', '--portal-sidebar-wordmark-line':'1.5rem', '--portal-sidebar-wordmark-tracking':'-0.01em',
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
      '--portal-sidebar-chat-start':'0.5rem', '--portal-sidebar-chat-end':'0.5625rem', '--portal-sidebar-branch-indent':'1rem', '--rm-sb-indent':'0.5rem',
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
      '--rm-sb-text':'0.8125rem', '--rm-sb-small':'0.75rem',
      ...(v.status ? {'--rm-sb-ready':ready, '--rm-sb-busy':busy, ...(online ? {'--portal-sidebar-green':online} : {})} : {}),
      // Sections: a wider project indent leaves room for a 1px guide under the folder icon.
      ...(v.sections ? {'--rm-sb-indent':'1.125rem', '--rm-sb-guide':mix(14)} : {})
    };
  }
  const decl = o => Object.entries(o).map(([k, x]) => `${k}: ${x}`).join('; ');
  // Called inside the theme's @scope (:root[data-hermes-theme=…]). Empty while the category is off: Hermes' sidebar is untouched.
  function css(raw, light, dark) {
    const root = ':scope:root[data-shell="portal"]';
    const blocks = [[root+':not(.dark)', light], [root+'.dark', dark]].map(([sel, p]) => { const o = vars(raw, p); return o && `${sel} {${decl(o)}}`; }).filter(Boolean);
    if (!blocks.length) return '';
    const bar = root+' .portal-sidebar', v = normalize(raw);
    // Visually hidden, still read: a project button without a live summary takes its name from its text, count included.
    const hidden = 'position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap';
    const projects = `${bar} .portal-agent-projects:has(.portal-project-group)`;
    // Label boxes: generated text only, with an empty alternative so it is not read as content and never claims heading semantics.
    const label = 'display: block; padding: var(--portal-sidebar-label-top, 0.375rem) var(--portal-sidebar-bleed, 0.5rem) var(--portal-sidebar-label-bottom, 0.25rem); '
      +'color: var(--portal-sidebar-meta); font-family: var(--rm-sb-font); font-size: var(--rm-sb-small); font-weight: 500; '
      +'line-height: 1rem; pointer-events: none';
    return [...blocks,
      // Tokens set again on sidebar boxes only: the heading's display face becomes the body sans, New chat keeps its fill,
      // project rows get their own height, a project's chats their own indent.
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
      `${bar} .portal-project-chats {padding-inline-start: var(--rm-sb-indent)}`,
      // Ages and statuses at 400 (they inherit 500 from the page otherwise).
      `${bar} .portal-session-meta {font-weight: 400}`,
      // Status: only two colors. Busy recolors Hermes' spinner (working, stalled). Unread recolors the dot Hermes itself draws on a
      // chat whose turn finished while it was not open: Hermes lights it, clears it when the chat is opened and keeps it across
      // restarts; this rule only makes that dot green. A settled (idle) chat gets no mark from Readmorph (1.3.1 drew a green one
      // there). Hermes uses the same unread state for "Mark as unread", and never lights it for the chat being watched.
      // Needs-input, background, delegating, draft and errors keep Hermes' own glyphs, as do motion and each row's accessible name.
      ...(v.status ? [`${bar} .portal-indicator-spin {color: var(--rm-sb-busy)}`,
        `${bar} .portal-row-mark[data-state="unread"] > .portal-indicator-dot--unread {background: var(--rm-sb-ready)}`] : []),
      ...(v.hideCounts ? [`${bar} .portal-project-count {${hidden}}`] : []),
      // Working text: only a running chat's (working, stalled) and a folded project's running summary. The spinner stays, and so does
      // each row's accessible name ("…, Working"); subagent and background counts, needs-input, unread, error and ages are untouched.
      ...(v.hideWorking ? [`${bar} .portal-session-row:has(> .portal-row-mark:is([data-state="working"], [data-state="stalled"])) > .portal-session-meta {display: none}`,
        `${bar} .portal-collapsed-rollup--project:is([data-state="working"], [data-state="stalled"]) .portal-type-slot {display: none}`] : []),
      // Sections: Projects above a non-empty project list, Chats above the agent's other chats when both lists show, a guide for a project's chats.
      ...(v.sections ? [
        ...Object.entries(labels).map(([lang, [p, c]], i) => `${root}${i ? `:lang(${lang})` : ''} .portal-sidebar {--rm-sb-l-projects: "${p}"; --rm-sb-l-chats: "${c}"}`),
        `${projects}::before {content: var(--rm-sb-l-projects) / ""; ${label}}`,
        `${projects} + .portal-session-list:has(.portal-session-item)::before {content: var(--rm-sb-l-chats) / ""; ${label}; margin-block-start: 0.5rem; padding-block-start: 0.625rem; border-block-start: 1px solid var(--rm-sb-guide)}`,
        `${bar} .portal-project-chats {position: relative}`,
        `${bar} .portal-project-chats::before {content: ""; position: absolute; inset-block: 0.125rem; inset-inline-start: calc(var(--portal-sidebar-bleed, 0.5rem) + 0.4375rem - 0.5px); inline-size: 1px; background: var(--rm-sb-guide); pointer-events: none}`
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
  const navMask = paths => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${paths.map(d => `<path d="${d}"/>`).join('')}</svg>`)}")`;
  function navIcons(raw) {
    if (raw?.sbNavIcons !== true) return '';
    const box = ':scope:root[data-shell="portal"] .portal-nav-row-icon';
    const glyph = cls => (cls.startsWith('codicon-') ? `svg.codicon.${cls}` : `.${cls}`);
    return Object.entries(navIconSet).map(([cls, paths]) => {
      const m = navMask(paths);
      return `${box}:has(> ${glyph(cls)}) {position: relative}\n${box} > ${glyph(cls)} {visibility: hidden}\n`
        + `${box}:has(> ${glyph(cls)})::before {content: ""; position: absolute; inset: 0; margin: auto; inline-size: 1.125rem; block-size: 1.125rem; `
        + `background-color: currentColor; -webkit-mask: ${m} center / contain no-repeat; mask: ${m} center / contain no-repeat; pointer-events: none}`;
    }).join('\n')
      // V6.6: the chat list header's Mark all as read and Filters glyphs as the same thin outlines, 14px in their 28px buttons; the
      // foot's (Notifications, Settings) 14px too. Matched by Hermes' codicon classes, like the rail's (not a documented hook).
      + '\n' + Object.entries(headIconSet).map(([cls, paths]) => { const m = navMask(paths), b = `:scope:root[data-shell="portal"] .portal-sidebar-head button:has(> svg.codicon.${cls})`;
        return `${b} {position: relative}\n${b} > svg {visibility: hidden}\n${b}::before {content: ""; position: absolute; inset: 0; margin: auto; inline-size: 0.875rem; block-size: 0.875rem; background-color: currentColor; -webkit-mask: ${m} center / contain no-repeat; mask: ${m} center / contain no-repeat; pointer-events: none}`; }).join('\n')
      + `\n:scope:root[data-shell="portal"] .portal-rail-foot .portal-nav-row-icon:has(> svg.codicon)::before {inline-size: 0.875rem; block-size: 0.875rem}`;
  }
  return {densities, RADIUS, MAX_RADIUS, DEVICE, extras, keys:['sbOn', 'sbDensity', 'sbRadius', 'sbStatus', 'sbHideCounts', 'sbHideWorking', 'sbSections', 'sbNavIcons'], normalize, vars, css, previewVars, navIcons, navIconSet};
})();
