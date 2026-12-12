// @part at module scope, after addons/sidebar-v6.js (it reuses that part's icon outlines).
// Unified sidebar and Compact Overview: two opt-in layout options for the Redesigned interface, both off unless stored true and
// neither tied to a color theme. Everything here is Hermes' own interface, moved or resized by CSS in one style sheet this plugin
// adds and removes; nothing in Hermes is queried, observed, re-parented or rewritten. One exception (V6.5, user-approved): the
// navigation list, Readmorph's own element, is placed right after Hermes' New chat block (see Nav below).
//
// Unified sidebar. Hermes' navigation rail leaves the layout and becomes a drawer over the left edge: it opens when keyboard focus
// enters it, from Readmorph's More row, shortcut and palette command, and on Hermes' own rail key ([). The pointer no longer opens
// it at the window edge (V6 CHR-05): the closed drawer lies wholly off screen, so a resize or a move to the sidebar never trips it,
// and the 3px alert mark at the edge still says when a destination in it carries Hermes' alert dot. The rail stays
// mounted, so its notification tray, update row, Settings menu, alert dots, other plugins' pages and the status bar's data source
// all keep working. Its foot (notifications, update, Settings) stays on screen at the bottom of the chat list as labelled rows.
// Where it applies: only while the chat list is docked at the left (Hermes' own data-sessions-docked root attribute) in a window
// at least 1024px wide. On a page, with the list hidden, in a narrow window or in the Classic interface, Hermes' own layout shows,
// and Readmorph's navigation rows are not drawn there either (V6 RSP-01), so no destination shows twice.
// While the rows are drawn, the drawer leaves out the four destinations they already show (V6 CHR-04: Agents, Hermes Market,
// Library, Routines); Chats, Profile, Connections and other plugins' pages stay, as does any destination carrying an alert dot.
// Notifications and Settings are the foot itself (one copy, at the bottom of the list). The rows tell the sheet which of them are
// drawn through this plugin's data-rm-nav root attribute, so when no row is drawn (no agent open, a row's action missing, the
// option off, a narrow window) the drawer holds everything again.
// No rule tests the whole document with :has(): the two :has() here start at the rail, so only changes inside the rail re-test them.
//
// Host names this depends on (Hermes 1.0.0; checked against 1.0.2).
// Documented in the SDK guide: the sidebar.profileGroup.header slot, ctx.runAction and its action ids, the keybind and palette areas.
// Everything else is Hermes' own markup and tokens, named nowhere in the guide. Each may stop matching in a later Hermes, and then
// Hermes' own look shows for that part:
//   data-slot values: global-nav, rail-alert (the guide names data-slot as its hook convention, not these two values);
//   attributes: data-shell, data-sessions-docked, data-route-covered, data-global-nav-collapsed and data-butterbar on the root, data-collapsed on the rail,
//     data-nav-spot on a rail destination;
//   element: the rail is recognised from script only as a <nav> that this sheet has made position: fixed;
//   tokens: --portal-sidebar-width, --sessions-pane-width, --sessions-pane-min-width, --sessions-pane-max-width, --portal-workspace-inset-bottom, --portal-notice-strip-height,
//     --portal-sidebar-panel-background, --portal-sidebar-gutter, --portal-sidebar-agent-inset, --portal-sidebar-chat-row, --portal-rail-width, --portal-rail-popover-offset, --portal-space-tight, --portal-surface-canvas, --portal-sidebar-head-top,
//     --window-native-top, --portal-status-attention, --portal-sidebar-hover, --portal-focus-ring-color, --portal-font-body,
//     --portal-border-subtle, --portal-sidebar-chat-start, --portal-sidebar-chat-title, --portal-sidebar-chat-end, and the rail's own
//     --nav-p, --nav-glyph-size, --nav-label-opacity, --nav-label-x, --nav-count-opacity, --nav-unread-opacity, --nav-row-radius;
//   classes: .portal-rail, .portal-rail-foot, .portal-rail-group, .portal-nav-row, .portal-nav-row-icon, .portal-nav-row-dot, .codicon-plug, .portal-nav-row-label, .portal-nav-resize-handle, .portal-sidebar,
//     .portal-overview-inner, .portal-overview-agent, .portal-overview-orb, .portal-overview-name, .portal-overview-status.
const unifiedShell = (() => {
  const keys = ['uiUnified', 'uiOverview'];
  const normalize = raw => ({unified: raw?.uiUnified === true, overview: raw?.uiOverview === true});
  // data-rm-native is this plugin's own attribute: the palette command sets it to show Hermes' layout without changing the setting.
  // V6.10: or any page but Settings (data-rm-page, this plugin's own attribute, below): beside a page Hermes collapses the chat list
  // (its column display: none, list still mounted), over a route overlay it covers the whole layout (inert). With Unified the
  // list stays: the page takes the rest of the frame (an overlay starts at the list's end) and only the list is uncovered.
  const gate = ':root[data-shell="portal"]:is([data-sessions-docked]:not([data-route-covered]), [data-rm-page]):not([data-rm-native])';
  const shellCSS = ['@media (min-width: 64rem) {',
    // 1. The rail's column closes. Hermes derives its rail popovers' offset from that width; it keeps the small gap Hermes uses beside the rail.
    `${gate} {--portal-rail-width: 0px !important; --portal-rail-popover-offset: var(--portal-space-tight, 0.25rem) !important}`,
    // 2. The rail as a drawer: out of the layout and wholly off screen while closed; open while a control inside it has keyboard
    //    focus (:focus-visible: a click, a programmatic focus or a focus restored by a closing menu does not open it), or while
    //    Readmorph's data-rm-drawer attribute is set (Hermes' [ key, Readmorph's shortcut and palette command). Its foot stays at the bottom of the chat list.
    `${gate} [data-slot="global-nav"].portal-rail {position: fixed; inset-block: 0; inset-inline-start: -5rem; z-index: 40; inline-size: 5rem !important; min-inline-size: 5rem; --portal-rail-width: 5rem; background: transparent; transition: inset-inline-start 140ms ease;`
      // Hermes writes the rail's width inline (80px folded, 200 to 240px opened out), so the drawer's width is set here against it;
      // the rail's own rows size themselves from --portal-rail-width, which is 0 on the root, so the rail gets its real width back.
      + ' &[data-collapsed="false"] {inline-size: 12.5rem !important; inset-inline-start: -12.5rem; --portal-rail-width: 12.5rem}'
      + ' & > :not(.portal-rail-foot) {opacity: 0}'
      + ' & > .portal-nav-resize-handle {pointer-events: none}'
      // No More row drawn (data-rm-nav absent: every agent card closed, no agent, a row's action missing): 6px of the closed drawer stay at the
      // window edge and it opens on hover there, as before V6, so a pointer can still reach it. A margin, not a transform: a transform would
      // make the rail the containing block of its fixed-position foot and alert mark and move them off screen.
      + ' :root:not([data-rm-nav]):not([data-rm-drawer]) &:not(:hover):not(:has(:focus-visible)) {margin-inline-start: 6px}'
      // :active:focus-within keeps a drawer opened by Tab in place while a pointer press moves focus to another of its rows.
      + ' &:has(:focus-visible):not(:has(.portal-rail-foot :focus-visible)), &:active:focus-within:not(:has(.portal-rail-foot :focus-within)), :root:not([data-rm-nav]) &:hover:not(:has(.portal-rail-foot:hover)), :root[data-rm-drawer] & {inset-inline-start: 0; background: var(--portal-surface-canvas, Canvas); box-shadow: 0.5rem 0 1.75rem rgb(0 0 0 / 0.28);'
      + ' & > :not(.portal-rail-foot) {opacity: 1} & > .portal-nav-resize-handle {pointer-events: auto}}'
      // A destination Readmorph's rows already show (data-rm-nav lists the ones drawn) is left out of the drawer, unless it carries
      // Hermes' alert dot. Matched by Hermes' data-nav-spot (Market has none: by its glyph); if those names go, nothing is left out.
      + ' :root[data-rm-nav~="profiles"] & .portal-rail-group:not(.portal-rail-foot) .portal-nav-row[data-nav-spot="profiles"]:not(:has(.portal-nav-row-dot)),'
      + ' :root[data-rm-nav~="capabilities"] & .portal-rail-group:not(.portal-rail-foot) .portal-nav-row:not([data-nav-spot]):has(> .portal-nav-row-icon > svg.codicon-plug):not(:has(.portal-nav-row-dot)),'
      + ' :root[data-rm-nav~="artifacts"] & .portal-rail-group:not(.portal-rail-foot) .portal-nav-row[data-nav-spot="artifacts"]:not(:has(.portal-nav-row-dot)),'
      + ' :root[data-rm-nav~="cron"] & .portal-rail-group:not(.portal-rail-foot) .portal-nav-row[data-nav-spot="cron"]:not(:has(.portal-nav-row-dot)),'
      // Connections: Hermes marks its rail row with the spot "capabilities" (its splash spotlight), Market has none.
      + ' :root[data-rm-nav~="connections"] & .portal-rail-group:not(.portal-rail-foot) .portal-nav-row[data-nav-spot="capabilities"]:not(:has(.portal-nav-row-dot)) {display: none}'
      // The foot starts where the chat list's rows start (the list's own gutter and agent inset, which differ between themes) and
      // is as wide as those rows at the chat list's own width (Hermes' --portal-sidebar-width once the person has sized it, else its
      // default, held to its limits), with the chat list's ground, so a third or fourth row (update, sign-in) covers the list's end
      // cleanly. Its rows end 4px over the list's floor, which Hermes raises while the status bar is open (--portal-workspace-inset-bottom),
      // so the group's 3px focus margin ends on the chat frame's bottom line (V6.3: 4px lower than V6). Lower would reach the status
      // bar's band, where the bar's width (its chips) is not known to CSS: at 1024px its chips can reach under the foot.
      // Hermes' rail groups keep 3px around their rows for focus rings (padding 0.1875rem, margin -0.1875rem): the +1px is the frame's
      // stroke, the +6px those two pads, and the top rule is drawn only over the rows' own width.
      // The foot as labelled rows, drawn by Hermes the way it draws its opened-out rail (32px rows, 16px icons, labels): the rail's
      // own --nav-* values are set on the foot, so the result is the same whether the person keeps the rail folded or opened out.
      // Its labels sit 4px nearer their icons, on the sidebar's one label column (V6 NAV-08).
      + ' & .portal-rail-foot {position: fixed; --rm-foot-inset: calc(var(--portal-sidebar-gutter, 0.75rem) + var(--portal-sidebar-agent-inset, 0.25rem)); --rm-foot-rule: var(--portal-border-subtle, color-mix(in srgb, currentColor 12%, transparent)); inset-inline-start: calc(var(--rm-foot-inset) + 1px); inset-block-end: calc(var(--portal-workspace-inset-bottom, 0.375rem) + 0.25rem); inline-size: calc(clamp(var(--sessions-pane-min-width, 17.5rem), var(--portal-sidebar-width, var(--sessions-pane-width, 17.5rem)), var(--sessions-pane-max-width, 23.75rem)) - 2 * var(--rm-foot-inset) + 6px); z-index: 1; padding-block-start: calc(0.375rem + 1px); background: linear-gradient(var(--rm-foot-rule), var(--rm-foot-rule)) 0.1875rem 0 / calc(100% - 0.375rem) 1px no-repeat, var(--portal-sidebar-panel-background, var(--portal-surface-canvas, Canvas));'
      + ' --nav-p: 1; --nav-glyph-size: 16px; --nav-label-opacity: 1; --nav-label-x: -0.25rem; --nav-count-opacity: 1; --nav-unread-opacity: 0; --nav-row-radius: 6px}'
      + ' & .portal-rail-foot .portal-nav-row-label {font-size: var(--rm-sb-text, 0.8125rem)}'
      // A notice strip at the window's floor (data-butterbar) lifts the frame and the status bar by its height; the foot rides up
      // with them, so it never covers the strip or meets the bar (V6.3).
      + ' :root[data-butterbar] & .portal-rail-foot {inset-block-end: calc(var(--portal-notice-strip-height, 1.5rem) + var(--portal-workspace-inset-bottom, 0.375rem) + 0.25rem)}}',
    // 3. The chat list: its heading clears the window buttons that sat over the rail, and its end leaves room for the foot's two rows.
    `${gate} .portal-sidebar {--portal-sidebar-head-top: max(1rem, var(--window-native-top, 0px)); padding-block-end: 5.5rem}`,
    // A third footer row needs another row plus its gap and focus clearance.
    `${gate} .portal-rail:has(.portal-rail-foot > [data-slot="global-nav-update"]) ~ * .portal-sidebar {padding-block-end: 8rem}`,
    // 4. A mark at the window's edge while a destination in the closed drawer carries Hermes' alert dot. It starts at the rail,
    //    not at the document, and goes while the drawer is open (the dots themselves show then).
    `${gate}:not([data-rm-drawer]) [data-slot="global-nav"].portal-rail:has(.portal-rail-group:not(.portal-rail-foot) [data-slot="rail-alert"]):not(:hover, :focus-within)::after {content: ""; position: fixed; inset-inline-start: 0; inset-block-start: calc(50% - 0.75rem); inline-size: 3px; block-size: 1.5rem; border-start-end-radius: 2px; border-end-end-radius: 2px; background: var(--portal-status-attention, currentColor)}`,
    '@media (prefers-reduced-motion: reduce) {' + `${gate} [data-slot="global-nav"].portal-rail {transition: none}` + '}',
    // 5. Readmorph's navigation rows show only here, beside the drawer; elsewhere Hermes' rail shows them (V6 RSP-01).
    `${gate} .rm-nav[data-rm-top] {display: flex}`,
    // V6.6: while the status bar is open, the frame reaches the window's floor (4px, as at its top) instead of stopping 30px above
    // it, so the chat list, its ground and its edge run to the bottom. The columns right of the list keep the 30px for the bar (its
    // chips stay where they were), and the bar never reaches over the list: it ends at the list's edge. A notice strip lifts the
    // frame by its height, as Hermes does. Short windows, a raised keyboard and the folded bar keep Hermes' own floor.
    `${gate}:not([data-viewport-short]):not([data-virtual-keyboard=\"open\"])[data-portal-status-bar] [data-slot="layout-cover"] {margin-block-end: var(--portal-status-bar-floor, 0.25rem)}`,
    `${gate}:not([data-viewport-short]):not([data-virtual-keyboard=\"open\"])[data-portal-status-bar][data-butterbar] [data-slot="layout-cover"] {margin-block-end: calc(var(--portal-notice-strip-height, 1.5rem) + var(--portal-status-bar-floor, 0.25rem))}`,
    `${gate}:not([data-viewport-short]):not([data-virtual-keyboard=\"open\"])[data-portal-status-bar] [data-slot="layout-tree"] > [data-tree-split] > :not(:first-child) {padding-block-end: calc(var(--portal-workspace-inset-bottom) - var(--portal-status-bar-floor, 0.25rem))}`,
    `${gate}:not([data-viewport-short]):not([data-virtual-keyboard=\"open\"])[data-portal-status-bar] [data-slot="portal-status-bar"] {max-inline-size: calc(100vw - clamp(var(--sessions-pane-min-width, 17.5rem), var(--portal-sidebar-width, var(--sessions-pane-width, 17.5rem)), var(--sessions-pane-max-width, 23.75rem)) - var(--portal-workspace-inset-end, 0.375rem) - 0.75rem)}`,
    // V6.6.1: the two seams of the frame's top row (list | chat, chat | right panel) show no line at rest. Hermes draws each as
    // the 1px first span of its resize sash (portal-shell.css sets it to the divider ink at full opacity; nothing else strokes the
    // seam). The sash, its 8px grab area, cursor, keyboard focus and the hover band are untouched; the line comes back on hover,
    // on keyboard focus and while it is pressed. Nested splits (inside a column) keep theirs. Not with more contrast or forced colors.
    `@media not ((prefers-contrast: more) or (forced-colors: active)) {${gate} [data-slot="layout-tree"] > [data-tree-split] > * > [data-sash-overlap="trailing"]:not(:hover, :focus-visible, :active) > span:first-child {opacity: 0}}`,
    // V6.7.1: the frame's 1px edge only where it meets the window. Hermes insets the frame 4px from the window's top, end and
    // bottom (flush at its start), and the system draws the window's own edge there too, so those three sides showed two
    // parallel lines. The 1px stays (geometry unchanged), drawn in no color on those sides; the start side, flush with the window, keeps it.
    // (The page rules share this line: one line per frame hook in the bundle.) On a page: the chat list's column, collapsed by Hermes
    // for the route (inline display: none), is shown at the width it had beside the chat (measured below). Under an overlay
    // (data-rm-overlay): the covered layout is painted again, its columns other than the list's hidden (visibility: out of paint,
    // focus and the accessibility tree), and Hermes' page starts at the list's end.
    `${gate} [data-slot="layout-tree"] {border-block-color: transparent; border-inline-end-color: transparent} ${gate}[data-rm-page] [data-slot="layout-tree"] > [data-tree-split] > div[style*="display: none"]:has(> [data-zone-pane="sessions"]) {display: flex !important; flex: 0 0 var(--rm-list-w, var(--portal-sidebar-width, 17.5rem)); min-inline-size: var(--sessions-pane-min-width, 14.8125rem); max-inline-size: var(--sessions-pane-max-width, 22.5rem)} ${gate}[data-rm-overlay] [data-slot="layout-cover"] {content-visibility: visible} ${gate}[data-rm-overlay] [data-slot="layout-tree"] > [data-tree-split] > div:not(:has(> [data-zone-pane="sessions"])) {visibility: hidden} ${gate}[data-rm-overlay] [data-overlay-surface][data-page-surface] {inset-inline-start: var(--rm-list-end, 17.5rem) !important}`,
    // V6.14: Hermes' own Settings beside the list (data-rm-settings): general Settings, its sub-pages and an agent's pages share one
    // responsive column, Hermes' settings column (40/52/58rem by window), centred in the page's width and at least --rm-set-gap from
    // the list's edge at the card's outer edge (the cards keep Hermes' bleed: the text, header, breadcrumb and row icons sit one
    // settings inset inside it). General Settings: its column gutter (its <main>, the only one on the page); an agent's pages: the
    // stage's paddings and the same single scrollbar gutter as Settings. Count that gutter once at the trailing edge.
    `${gate}[data-rm-overlay][data-rm-settings] [data-overlay-surface][data-page-surface] {
      --rm-set-gap: clamp(1.5rem, 3.5vw, 3rem);
      --rm-set-g: max(var(--rm-set-gap), (100% - var(--portal-settings-column, 40rem)) / 2);
      --rm-set-pad: calc(var(--rm-set-g) + var(--portal-settings-inset, 1.5rem));
      --rm-set-end: calc(var(--rm-set-pad) - var(--portal-page-scrollbar-gutter, 0.5rem));
    }
    ${gate}[data-rm-overlay][data-rm-settings] [data-overlay-surface][data-page-surface] main {--portal-settings-gutter: var(--rm-set-g)}
    ${gate}[data-rm-overlay][data-rm-settings] [data-overlay-surface][data-page-surface] main > [data-slot='settings-content'] > div {padding-inline-end: var(--rm-set-end)}
    ${gate}[data-rm-overlay][data-rm-settings] [data-overlay-surface][data-page-surface] .agent-management.page-stage {--page-stage-pad-start: var(--rm-set-pad); --page-stage-pad-end: var(--rm-set-end)}
    ${gate}[data-rm-overlay][data-rm-settings] [data-overlay-surface][data-page-surface] .agent-management.page-stage > .agent-page-scroll {scrollbar-gutter: stable}`,
    // The foot (Update when shown, Notifications, Settings last) docks 8px over the list's floor.
    `${gate}:not([data-viewport-short]):not([data-virtual-keyboard=\"open\"])[data-portal-status-bar] [data-slot="global-nav"].portal-rail .portal-rail-foot {inset-block-end: calc(var(--portal-status-bar-floor, 0.25rem) + 0.5rem)}`,
    `${gate}:not([data-viewport-short]):not([data-virtual-keyboard=\"open\"])[data-portal-status-bar][data-butterbar] [data-slot="global-nav"].portal-rail .portal-rail-foot {inset-block-end: calc(var(--portal-notice-strip-height, 1.5rem) + var(--portal-status-bar-floor, 0.25rem) + 0.5rem)}`,
    // Plugins is inside Settings. Keep the footer trigger neutral until hovered or opened.
    `${gate}[data-rm-plugins][data-rm-nav] .portal-rail-foot .portal-nav-row[aria-current="page"]:not(:hover, [aria-expanded="true"]) {background-color: transparent; font-weight: inherit}`,
    // Unified only. New chat is an action. Keep Hermes' button hover, press and focus.
    `${gate} .portal-sidebar {--portal-type-ui-size: var(--rm-sb-text, 0.8125rem); --portal-sidebar-caption: var(--rm-sb-small, 0.75rem); --portal-sidebar-label-size: var(--rm-sb-small, 0.75rem); --portal-sidebar-wordmark-size: var(--rm-sb-heading, 0.9375rem); --rm-sb-new-chat: transparent; --portal-sidebar-action-pad: 0.5rem; --portal-sidebar-action-gap: 0.5rem}`,
    `${gate} .portal-sidebar .portal-new-session {background: transparent; border-radius: 9px}`,
    `@media (hover: hover) and (pointer: fine) {${gate}[data-rm-nav] .portal-sidebar .portal-new-session {--portal-row-panel: 1.875rem; --rm-sb-new-chat-h: 1.875rem} ${gate}[data-rm-nav] .portal-sidebar .portal-new-session > button {block-size: 1.875rem}}`,
    sidebarV6.details(gate+' .portal-sidebar'),
    // V6.6: New chat's icon and the header's buttons' icons 14px, like the rows under them (the buttons keep their 28px).
    `${gate} .portal-new-session-icon, ${gate} .portal-sidebar-head button > svg {inline-size: 0.875rem; block-size: 0.875rem}`,
    // A row another plugin contributes for its own page in the same slot (contract: a <button data-rm-nav-row="<id>"> with a 16px
    // icon and a label, drawn in the first group only; it hides itself while :root has no data-rm-nav). Shown only here, after
    // Readmorph's rows, with their look; Hermes' slot (.portal-agent-header-slot) is a flex column, the row a direct child of it.
    `${gate}[data-rm-nav] .portal-agent-header-slot > [data-rm-nav-row] {display: flex}`,
    // The Profile plugin keeps its registration style mounted when the device group unmounts.
    `${gate}[data-rm-nav] > head:has(> style#kullanim-takvimi-unified-row) + body .rm-nav[data-rm-top] > [data-rm-nav-row="profile-shortcut"] {display: flex}`,
    `${gate}[data-rm-nav] .portal-sidebar [data-tone="online"] > .portal-machine-status {width: 1.75rem}`,
    `${gate}[data-rm-nav] .portal-sidebar [data-tone="online"] > .portal-machine-status .portal-status-value {display: none}`,
    `${gate}[data-rm-nav] .portal-sidebar:has(.portal-agent-header-slot > button[data-rm-nav-row="profile"]) .rm-nav[data-rm-top] > [data-rm-nav-row="profile-shortcut"] {display: flex}`,
    `${gate}[data-rm-nav] .portal-sidebar:has(.rm-nav[data-rm-top] > [data-rm-nav-row="profile-shortcut"]) .portal-agent-header-slot > button[data-rm-nav-row="profile"] {display: none}`,
    '}',
    // Fine pointers: 30px row + 1px gap. Keep the touch targets taller.
    // A 14px icon plus 8px gap puts each label at the project name's text edge.
    '.rm-nav-home {display: contents}',
    // Cancel only the column gap between New chat and the list, keeping the header and sections intact.
    '.rm-nav[data-rm-top] {margin-inline: 0; margin-block-start: calc(2px - var(--portal-sidebar-actions-gap, 0px)); padding-block: 0 0.5rem}',
    '@media (hover: hover) and (pointer: fine) {.rm-nav[data-rm-top] {margin-block-start: calc(1px - var(--portal-sidebar-actions-gap, 0px))}}',
    '.rm-nav {display: none; flex-direction: column; gap: 2px; margin-inline: calc(-1 * var(--portal-sidebar-chat-title, 0px)) calc(-1 * var(--portal-sidebar-chat-end, 0px)); padding-block: 0.5rem 0.375rem}',
    ':is(.rm-nav-b, [data-rm-nav-row]) {display: flex; align-items: center; gap: 0.5rem; inline-size: 100%; min-block-size: max(2rem, var(--portal-sidebar-chat-row, 2rem)); padding: 0 0.5rem; border: 0; border-radius: 9px; background: none; color: inherit; font: 400 var(--rm-sb-text, 0.8125rem)/1.2 var(--portal-font-body, system-ui, sans-serif); letter-spacing: 0; text-align: start; cursor: pointer}',
    // Another plugin's row (see rule 5): hidden outside the unified layout; inside it, it continues Readmorph's list (same column
    // and width, directly under its last row).
    '[data-rm-nav-row] {display: none}',
    '.portal-agent-header-slot > [data-rm-nav-row] {order: 1; inline-size: auto; margin-inline: calc(-1 * var(--portal-sidebar-chat-title, 0px)) calc(-1 * var(--portal-sidebar-chat-end, 0px)); margin-block: calc(-0.375rem - var(--portal-sidebar-row-gap, 0px)) 0.375rem}',
    '.portal-agent-header-slot > [data-rm-nav-row][aria-current="page"] {background: var(--portal-sidebar-row-selected, color-mix(in srgb, currentColor 10%, transparent))}',
    '@media (hover: hover) and (pointer: fine) {.rm-nav {gap: 1px} :is(.rm-nav-b, [data-rm-nav-row]) {min-block-size: 1.875rem}}',
    '@media (forced-colors: none) and (prefers-contrast: no-preference) {.rm-nav-b:not(:hover, :focus-visible, [aria-current]) {color: color-mix(in srgb, currentColor 88%, transparent)}}',
    ':is(.rm-nav-b, [data-rm-nav-row]):hover {background: var(--portal-sidebar-hover, color-mix(in srgb, currentColor 8%, transparent))}',
    ':is(.rm-nav-b, [data-rm-nav-row]):focus-visible {outline: 2px solid var(--portal-focus-ring-color, Highlight); outline-offset: -2px}',
    '[data-rm-nav-row="profile-shortcut"][aria-current="page"], .rm-nav-b[aria-current="page"] {background: color-mix(in srgb, currentColor 10%, transparent); color: var(--portal-sidebar-row-selected-ink, inherit); font-weight: 500}',
    '@media (forced-colors: active) {.rm-nav-b[aria-current="page"] {outline: 2px solid Highlight; outline-offset: -2px}}',
    // Lists, not :is(...) before the last tag: the browser then skips them quickly for spans and svgs outside the rows.
    // Keep the 14px glyphs on the leading edge.
    '.rm-nav-b svg, [data-rm-nav-row] svg {inline-size: 0.875rem; block-size: 0.875rem; flex: none}',
    '.rm-nav-b span, [data-rm-nav-row] span {min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap}',
    '@media (forced-colors: active) {:is(.rm-nav-b, [data-rm-nav-row]) {color: ButtonText} :is(.rm-nav-b, [data-rm-nav-row]):hover {outline: 1px solid Highlight; outline-offset: -1px} :is(.rm-nav-b, [data-rm-nav-row]):focus-visible {outline-color: Highlight}}'
  ].join('\n');
  // Compact Overview: the right panel's agent header as one row (32px avatar, 15px name, status under the name), top aligned.
  const ov = ':root[data-shell="portal"] .portal-overview-agent:has(> .portal-overview-orb)';
  const overviewCSS = [
    ':root[data-shell="portal"] .portal-overview-inner:has(> .portal-overview-agent > .portal-overview-orb) {margin-block: 0 auto; gap: 1rem}',
    `${ov} {display: grid; grid-template-columns: 2rem minmax(0, 1fr); column-gap: 0.625rem; row-gap: 0.125rem; align-items: center; text-align: start}`,
    `${ov} > .portal-overview-orb {grid-row: 1 / span 2; inline-size: 2rem; block-size: 2rem; box-shadow: none}`,
    `${ov} > .portal-overview-orb > * {inline-size: 100% !important; block-size: 100% !important}`,
    `${ov} > .portal-overview-name {font-family: var(--portal-font-body); font-size: 0.9375rem; font-weight: 600; line-height: 1.25; letter-spacing: 0}`,
    `${ov} > .portal-overview-status {margin: 0; justify-self: start}`,
    // V6.1: the panel's lists on the design system's sizes, through Hermes' own Overview tokens on the pane: 28px rows (Hermes: 36px,
    // 28px with its Compact spacing, the floor kept here), 13px text (body step 14px) and 12px section labels and status line (13px).
    // Icons 16px: the rows' and the warning mark already are; the section's + and New routine glyphs were 14px.
    // Decoration without meaning goes: the avatar's gloss and drop shadows, and the count's tinted pill (the number keeps its brand
    // ink). Cards, links, status dots and words, counts, chevrons, filter chips and their pressed state stay as Hermes draws them.
    ':root[data-shell="portal"] .portal-overview {--overview-row-height: 1.75rem; --overview-section-size: 0.75rem; --portal-type-body-size: 0.8125rem}',
    ':root[data-shell="portal"] .portal-overview :is(.portal-overview-add, .portal-overview-new-routine) > svg {inline-size: 1rem; block-size: 1rem}',
    ':root[data-shell="portal"] .portal-overview :is(.portal-overview-orb, .portal-overview-orb-more) {box-shadow: none}',
    ':root[data-shell="portal"] .portal-overview .portal-overview-orb::after {content: none}',
    ':root[data-shell="portal"] .portal-overview .portal-overview-count {padding-inline: 0; background: none}'
  ].join('\n');
  const css = raw => { const v = normalize(raw); return [v.unified ? shellCSS : '', v.overview ? overviewCSS : ''].filter(Boolean).join('\n'); };
  // Rows of Readmorph's navigation list: each runs one of Hermes' documented app actions; the last opens the drawer with the rest
  // (other plugins' pages, Connections). Hermes has no action that opens the chat list itself or its Connections page (nav.messaging
  // opens another page), so neither has a row, and search is the icon in the list's own head. A row whose action this Hermes does not list (ctx.listActions) is left out, not faked.
  const set = sidebarV6.navIconSet;
  const items = [
    // Agents: the page behind the rail's robot button (Hermes' PROFILES_ROUTE), which nav.profiles opens.
    // spot: the rail destination the row stands for (Hermes' rail area ids), named in data-rm-nav while the row is drawn.
    {id: 'agents', en: 'Agents', tr: 'Ajanlar', action: 'nav.profiles', spot: 'profiles', paths: set['portal-rail-robot']},
    {id: 'market', en: 'Hermes Market', tr: 'Hermes Market', action: 'nav.capabilities', spot: 'capabilities', paths: set['codicon-plug']},
    {id: 'library', en: 'Library', tr: 'Kitaplık', action: 'nav.artifacts', spot: 'artifacts', paths: set['codicon-files']},
    {id: 'routines', en: 'Routines', tr: 'Rutinler', action: 'nav.cron', spot: 'cron', paths: set['codicon-clock']},
    // Connections: Hermes' rail row goes to its CONNECTIONS_ROUTE (/connections, the same in 1.0.0 and 1.0.2); no app action opens it,
    // so the row uses the documented host.navigate verb, and is left out when the host has none.
    {id: 'connections', en: 'Connections', tr: 'Bağlantılar', route: '/connections', spot: 'connections', paths: set['codicon-symbol-misc']},
    // V6.10 Inbox: Hermes' rail row goes to its INBOX_ROUTE (/inbox); no app action opens it (nav.messaging is Messaging), so the row
    // uses host.navigate, as Connections does.
    {id: 'inbox', en: 'Inbox', tr: 'Gelen kutusu', route: '/inbox', spot: 'inbox', paths: ['M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z', 'M4 13h3l3 3h4l3 -3h3']},
    // V6.11 Plugins: Hermes' Settings ▸ Plugins, the list of installed plugins (its own route, /settings?tab=plugins, as Hermes' model
    // settings link to it), not the Market. Search stays the icon in the list's own head.
    {id: 'plugins', en: 'Plugins', tr: 'Eklentiler', route: '/settings?tab=plugins', paths: ['M4 7h3a1 1 0 0 0 1 -1v-1a2 2 0 0 1 4 0v1a1 1 0 0 0 1 1h3a1 1 0 0 1 1 1v3a1 1 0 0 0 1 1h1a2 2 0 0 1 0 4h-1a1 1 0 0 0 -1 1v3a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-1a2 2 0 0 0 -4 0v1a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1h1a2 2 0 0 0 0 -4h-1a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1']}
  ];
  // The live part: the style sheet, the navigation row, the shortcut and the palette commands. apply(raw) is called with the
  // committed settings whenever they or the theme change; dispose() leaves nothing behind.
  function create({ctx, navigate, h, hooks, sheetId, areas, tr}) {
    const doc = globalThis.document, root = doc?.documentElement, T = (en, t) => (tr() ? t : en);
    let sheet = null, stops = [], listening = false, shown = '', pageWatch = null, held = null, sizeWatch = null, pageSwap = null, coverWatch = null;
    const watchers = new Set(), routeWatchers = new Set();
    const supported = () => !!root && typeof ctx.runAction === 'function' && typeof ctx.register === 'function';
    const drawerOpen = () => !!root?.hasAttribute('data-rm-drawer');
    const setDrawer = open => { if (!root) return; if (open) root.setAttribute('data-rm-drawer', ''); else root.removeAttribute('data-rm-drawer'); for (const tell of watchers) tell(); };
    // The drawer's width as the sheet sets it (80px, or 200px while Hermes' rail is opened out), measured from the side it is on.
    const inDrawer = e => { const wide = root.getAttribute('data-global-nav-collapsed') === 'false' ? 200 : 80, rtl = doc.dir === 'rtl' || root.getAttribute('dir') === 'rtl';
      return (rtl ? (globalThis.innerWidth ?? 0) - e.clientX : e.clientX) <= wide; };
    // Close on Escape, on a press outside the drawer, and after a button or link inside it was used: Hermes' router gives no event
    // to listen for, and picking a destination is what the drawer is for.
    // The sheet also keeps the drawer open while focus is inside the rail, and a mouse click leaves focus on the button it hit.
    // So after a pointer pick, and on Escape, focus is taken off a control that sits in the rail; a keyboard pick
    // (Enter or Space: a click with detail 0) keeps its focus, and the drawer with it, until the person moves on.
    // The rail, told from the chat list by what this sheet did to it: a <nav> that is position: fixed. No Hermes name is asked for.
    const railOf = el => { const nav = el?.closest?.('nav'); return nav && doc.defaultView?.getComputedStyle?.(nav).position === 'fixed' ? nav : null; };
    const release = () => { const el = doc.activeElement; if (el && el !== doc.body && railOf(el)) el.blur?.(); };
    const onKey = e => { if (e.key !== 'Escape') return; if (drawerOpen()) setDrawer(false); else return; release(); };
    const onDown = e => { if (drawerOpen() && !inDrawer(e) && !e.target?.closest?.('.rm-nav')) setDrawer(false); };
    // Hermes' own rail key ([) toggles its rail on window, in the capture phase, and stops the event there, so it never reaches
    // the document. This listener sits on the same window and reads, once the key has been dispatched, whether Hermes took it
    // (it prevents the default when it does: not while typing, in a menu or dialog). Then the drawer opens or closes with it, while
    // the unified layout applies; Hermes' own fold or unfold of the rail goes ahead as always.
    const win = doc?.defaultView;
    const unifiedNow = () => root?.matches?.(gate) !== false && win?.matchMedia?.('(min-width: 64rem)')?.matches !== false;
    const railTimers = new Set();
    const onRailKey = e => {
      if (e.key !== '[' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const id = setTimeout(() => {
        if (railTimers.delete(id) && e.defaultPrevented && listening && unifiedNow()) setDrawer(!drawerOpen());
      }, 0);
      railTimers.add(id);
    };
    // V6.11: while a page is open, a click (pointer or keyboard) anywhere may move Hermes' router, which fires no event: the page is
    // read again after it (one check per click, nothing else).
    const onClick = e => {
      const railPick = e.target?.closest?.('button, a') && railOf(e.target);
      if (railPick) { if (drawerOpen()) setDrawer(false); if (e.detail > 0) release(); }
      if (railPick || root?.hasAttribute('data-route-covered')) nextFrame(onRoute);
    };
    // matchMedia returns a new event target per call. Remove on the same target we subscribed to.
    let layoutMedia;
    function listen(on) {
      if (on === listening || !doc) return;
      listening = on;
      const f = on ? 'addEventListener' : 'removeEventListener';
      doc[f]('keydown', onKey, true); doc[f]('pointerdown', onDown, true); doc[f]('click', onClick);
      win?.[f]?.('keydown', onRailKey, true); win?.[f]?.('hashchange', onRoute); win?.[f]?.('popstate', onRoute);
      win?.navigation?.[f]?.('currententrychange', updateSelection);
      pageWatch?.disconnect(); pageWatch = null;
      if (on && root && globalThis.MutationObserver) { pageWatch = new globalThis.MutationObserver(syncMarket); pageWatch.observe(root, {attributes: true, attributeFilter: ['data-route-covered', 'data-sessions-docked']}); }
      if (on) layoutMedia = win?.matchMedia?.('(min-width: 64rem)');
      layoutMedia?.[f]?.('change', syncMarket);
      if (!on) {
        layoutMedia = null;
        root?.style.removeProperty('--rm-list-w');
        for (const id of railTimers) clearTimeout(id);
        railTimers.clear();
        for (const id of routeFrames) win?.cancelAnimationFrame?.(id);
        routeFrames.clear();
      }
      syncMarket();
    }
    // V6.10: a page is open (Hermes' root carries data-route-covered: a workspace page beside the chat, or a route overlay over the
    // whole layout), the chat list is mounted (one the person hid is unmounted: then nothing comes back), the window is wide, the
    // shell is the redesign and Settings is not the page (it keeps Hermes' own layout). Read on the router's own events, on apply,
    // when Hermes flips the root's page attributes or the layout cover's own (its router moves by pushState, which fires no event),
    // and when it swaps one overlay page for another. Root attributes: data-rm-page, and data-rm-overlay while an overlay is held.
    const flag = (name, want) => { if (want !== root.hasAttribute(name)) { if (want) root.setAttribute(name, ''); else root.removeAttribute(name); } };
    const listColumn = () => doc.querySelector?.('.portal-sidebar')?.closest('[data-zone-pane="sessions"]')?.parentElement || null;
    const coverOf = col => { for (let n = col?.parentElement; n && n !== doc.body; n = n.parentElement) if (n.getAttribute('data-slot') === 'layout-cover') return n; return null; };
    // V6.14 (user-approved): Settings keeps the list too, like every page: Hermes' own settings, their sub-pages, an agent's pages
    // (/settings?agentProfile=<id> and its panels) and the plugin pages. Hermes' own settings content (not a plugin's page, which
    // carries plugin=<id>: Readmorph's panel and other plugins' keep their own look) gets one column measure (data-rm-settings, below).
    // The parameters are read, not assumed.
    const hermesSettings = hash => { const m = /^#\/settings(?:\/[^?]*)?(?:\?(.*))?$/.exec(hash); if (!m) return false; try { return !new URLSearchParams(m[1] || '').get('plugin'); } catch { return false; } };
    const onPage = () => !!root.hasAttribute('data-route-covered') && !root.hasAttribute('data-rm-native') && root.getAttribute('data-shell') === 'portal'
        && win?.matchMedia?.('(min-width: 64rem)')?.matches !== false;
    // Over an overlay the cover's inert and aria-hidden are lifted and the other columns of the frame row take them instead (marked
    // data-rm-held, given back on leaving); the hidden chat stays out of reach. Leaving for Settings puts the cover's own attributes
    // back; leaving for a chat or a page leaves them to Hermes, which uncovers. The page's start follows the list's end.
    const unhold = () => { if (!held) return; const {cover, sibs} = held; held = null; sizeWatch?.disconnect(); sizeWatch = null; root.style.removeProperty('--rm-list-end');
      for (const [el, aria, wasInert] of sibs) if (el.hasAttribute('data-rm-held')) { el.removeAttribute('data-rm-held'); if (!wasInert) el.removeAttribute('inert'); if (aria === null) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', aria); }
      if (cover.isConnected && cover.getAttribute('data-route-covered') === 'true') { cover.setAttribute('inert', ''); cover.setAttribute('aria-hidden', 'true'); } };
    const hold = (col, cover) => {
      if (held && held.cover !== cover) unhold();
      if (!held) { held = {cover, sibs: []}; const measure = () => root.style.setProperty('--rm-list-end', Math.round(col.getBoundingClientRect().right) + 'px'); measure();
        if (globalThis.ResizeObserver) { sizeWatch = new globalThis.ResizeObserver(measure); sizeWatch.observe(col); } }
      cover.removeAttribute('inert'); cover.removeAttribute('aria-hidden');
      for (const el of col.parentElement.children) if (el !== col && !el.hasAttribute('data-rm-held')) { held.sibs.push([el, el.getAttribute('aria-hidden'), el.hasAttribute('inert')]); el.setAttribute('data-rm-held', ''); el.setAttribute('inert', ''); el.setAttribute('aria-hidden', 'true'); } };
    // Watches, each on one element's own attributes or children (never a subtree), only while listening: the layout cover's
    // data-route-covered, and while the root is covered the overlay layer's and its page surface's children.
    const watchCover = cover => { if (coverWatch?.cover === cover) return; coverWatch?.disconnect(); coverWatch = null; if (!cover || !globalThis.MutationObserver) return;
      coverWatch = new globalThis.MutationObserver(onRoute); coverWatch.cover = cover; coverWatch.observe(cover, {attributes: true, attributeFilter: ['data-route-covered']}); };
    const watchPages = on => { const layer = on ? doc.querySelector?.('[data-overlay-surface]')?.parentElement : null;
      if (layer && pageSwap?.layer === layer) return; pageSwap?.disconnect(); pageSwap = null; if (!layer || !globalThis.MutationObserver) return;
      pageSwap = new globalThis.MutationObserver(onRoute); pageSwap.layer = layer; pageSwap.observe(layer, {childList: true});
      for (const el of layer.children) if (el.hasAttribute('data-overlay-surface')) pageSwap.observe(el, {childList: true}); };
    const syncMarket = () => { if (!root) return;
      const col = listening ? listColumn() : null, cover = col && coverOf(col), page = !!col && !!col.parentElement && onPage();
      watchCover(listening ? cover : null); watchPages(listening && root.hasAttribute('data-route-covered'));
      // Beside a chat: the list's width, for the page to show it at.
      if (col && !page && !root.hasAttribute('data-route-covered')) { const w = Math.round(col.getBoundingClientRect().width); if (w > 0) root.style.setProperty('--rm-list-w', w + 'px'); }
      updateSelection();
      flag('data-rm-page', page);
      const overlay = page && !!cover && cover.getAttribute('data-route-covered') === 'true';
      if (overlay) hold(col, cover); else unhold(); flag('data-rm-overlay', overlay); flag('data-rm-settings', overlay && hermesSettings(win?.location?.hash || '')); };
    // A queued check from an old instance must never clear the new instance's route flags.
    const routeFrames = new Set();
    const nextFrame = fn => {
      if (!listening || !win?.requestAnimationFrame) return;
      const id = win.requestAnimationFrame(() => { if (routeFrames.delete(id) && listening) fn(); });
      routeFrames.add(id);
    };
    const onRoute = () => { if (listening) { syncMarket(); nextFrame(syncMarket); } };
    const run = id => { try { return ctx.runAction(id); } catch { return {ok: false}; } };
    const known = (() => { try { const list = ctx.listActions?.(); return Array.isArray(list) ? new Set(list.map(a => a?.id)) : null; } catch { return null; } })();
    const rows = items.filter(it => it.route ? !!navigate : (!it.action || !known || known.has(it.action)));
    // The rail destinations the rows show, on the root while a list is drawn (the sheet then leaves them out of the drawer).
    const spots = rows.map(it => it.spot).filter(Boolean).join(' ');
    // V6.7: one list, rendered by a component in Hermes' titleBar.left slot. The SDK documents titleBar.* as permanent mount points
    // (mounted on every route, parked hidden and inert in the redesign), so the list exists whether or not an agent card is open;
    // the collapse arrow folds the agent's chats only. Hermes offers no slot under New chat, so the list (one element, Readmorph's
    // own) is placed right after Hermes' New chat block of the chat list column while the unified layout applies, and goes back
    // into its own wrapper otherwise and before React removes it. It is placed again only when something that can move it
    // changes: the root's layout attributes, the column's own children (not its subtree), or the window crossing the wide width.
    const anchorSelector = '[data-slot="new-session-split"], .portal-new-session, .portal-sidebar-search-row';
    const LAYOUT_ATTRS = ['data-shell', 'data-sessions-docked', 'data-route-covered', 'data-rm-native', 'data-rm-nav', 'data-rm-page', 'data-rm-overlay'];
    // The instance whose list is placed (a re-registration mounts the new one before the old one's cleanup runs).
    let placed = null;
    // Written only when it differs, so the root watch below (which also covers data-rm-nav, for another instance's cleanup during a
    // plugin reload) does not wake itself.
    const markRows = () => { if (!root) return; const want = placed && spots && listening ? spots : null;
      if (want && root.getAttribute('data-rm-nav') !== want) root.setAttribute('data-rm-nav', want); else if (!want && root.hasAttribute('data-rm-nav')) root.removeAttribute('data-rm-nav'); };
    // Read the committed HashRouter URL, including deep links and history traversal.
    const currentRow = () => {
      const [path, query] = (win?.location?.hash || '').slice(1).split('?');
      const page = path.split('/')[1];
      if (page === 'settings') {
        const params = new URLSearchParams(query);
        if (params.get('agentProfile')) return 'agents';
        return params.get('tab') === 'plugins' || params.get('plugin') ? 'plugins' : null;
      }
      if (page === 'kullanim-takvimi-profile') return 'profile';
      if (page === 'agents') return 'agents';
      return page ? rows.find(it => it.spot === page)?.id ?? null : null;
    };
    const updateSelection = () => {
      const id = listening ? currentRow() : null;
      flag('data-rm-plugins', id === 'plugins');
      for (const update of routeWatchers) update(id);
    };
    // Keep Profile's React button mounted in its own slot. Forward only when it exists.
    const profileSource = '.portal-agent-header-slot > button[data-rm-nav-row="profile"]';
    const navRows = [{id:'profile', en:'Profile', tr:'Profil', paths:['M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0','M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2']}, ...rows];
    const Nav = () => { const [me] = hooks.useState(() => ({})), [open, setOpen] = hooks.useState(drawerOpen()), [tick, setTick] = hooks.useState(0);
      const [current, setCurrent] = hooks.useState(currentRow);
      hooks.useEffect(() => {
        routeWatchers.add(setCurrent); setCurrent(currentRow());
        return () => routeWatchers.delete(setCurrent);
      }, []);
      const list = hooks.useRef?.(null), home = hooks.useRef?.(null);
      hooks.useEffect(() => { const tell = () => setOpen(drawerOpen()); watchers.add(tell); return () => { watchers.delete(tell); }; }, []);
      // Triggers, set up once per mount and released at unmount.
      hooks.useEffect(() => {
        const bump = () => setTick(n => n + 1), MO = globalThis.MutationObserver;
        const rootWatch = MO && root ? new MO(bump) : null; rootWatch?.observe(root, {attributes: true, attributeFilter: LAYOUT_ATTRS});
        const wide = win?.matchMedia?.('(min-width: 64rem)'); wide?.addEventListener?.('change', bump);
        const columnWatch = MO ? new MO(() => { const el = list?.current; if (!el || !el.isConnected || !el.hasAttribute('data-rm-top') || !el.previousElementSibling?.matches?.(anchorSelector)) bump(); }) : null;
        me.watchColumn = col => { columnWatch?.disconnect(); if (col) columnWatch?.observe(col, {childList: true}); };
        bump(); // once the watches run, a check for anything that changed before them (another instance's cleanup during a reload)
        return () => { rootWatch?.disconnect(); columnWatch?.disconnect(); wide?.removeEventListener?.('change', bump); me.watchColumn = null; };
      }, []);
      // A focused row keeps focus when the list moves.
      const place = (el, to) => { const had = el.contains(doc.activeElement) ? doc.activeElement : null; to(el); had?.focus?.({preventScroll: true}); };
      (hooks.useLayoutEffect || hooks.useEffect)(() => {
        const el = list?.current, wrap = home?.current;
        if (!el || !wrap) return;
        const column = unifiedNow() ? doc.querySelector?.('.portal-sidebar-content') : null;
        const anchor = column && [...column.children].find(c => c.matches(anchorSelector));
        if (anchor) { if (anchor.nextElementSibling !== el) place(el, x => anchor.after(x)); el.setAttribute('data-rm-top', ''); }
        else { el.removeAttribute('data-rm-top'); if (el.parentNode !== wrap) place(el, x => wrap.appendChild(x)); }
        me.watchColumn?.(column);
        if (anchor) placed = me; else if (placed === me) placed = null; markRows();
      }, [tick]);
      // Unmount (dispose, plugin reload): the list goes back into its wrapper first, so React removes what it rendered.
      (hooks.useLayoutEffect || hooks.useEffect)(() => () => { const el = list?.current, wrap = home?.current; if (placed === me) { placed = null; markRows(); }
        if (!el) return; el.removeAttribute('data-rm-top'); if (wrap && el.parentNode !== wrap) { if (wrap.isConnected) wrap.appendChild(el); else el.remove(); } }, []);
      return h('div', {ref: home, className: 'rm-nav-home'}, h('div', {ref: list, className: 'rm-nav', role: 'group', 'aria-label': T('Navigation', 'Gezinme')}, navRows.map(it => h('button', {
      key: it.id, type: 'button', ...(it.id === 'profile' ? {'data-rm-nav-row':'profile-shortcut'} : {className:'rm-nav-b'}), 'aria-current': current === it.id ? 'page' : undefined,
      onClick: e => { e.stopPropagation(); setDrawer(false);
        if (it.id === 'profile') {
          const source = e.currentTarget?.closest('.portal-sidebar')?.querySelector(profileSource);
          if (source) source.click();
          else if (e.currentTarget?.ownerDocument?.head?.querySelector('style#kullanim-takvimi-unified-row')) navigate?.('/kullanim-takvimi-profile');
        }
        else if (it.route) { try { navigate(it.route); } catch {} } else run(it.action); nextFrame(onRoute); }
    }, h('svg', {viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true},
      ...it.paths.map((d, i) => h('path', {key: i, d}))), h('span', null, T(it.en, it.tr)))))); };
    function contribute(on) {
      for (const stop of stops.splice(0)) try { stop(); } catch {}
      if (!on) return;
      const add = c => { try { const stop = ctx.register(c); if (typeof stop === 'function') stops.push(stop); } catch {} };
      if (areas.permanent) add({id: 'unified-nav', area: areas.permanent, render: () => h(Nav)});
      if (areas.keybinds) add({id: 'unified-drawer-key', area: areas.keybinds, data: {id: 'okuma-temasi.drawer', label: T('Readmorph: show navigation', 'Readmorph: gezinmeyi göster'), category: 'Readmorph', defaults: [], run: () => setDrawer(!drawerOpen())}});
      if (areas.palette) {
        add({id: 'unified-drawer-cmd', area: areas.palette, data: {id: 'okuma-temasi.drawer', label: T('Readmorph: show navigation', 'Readmorph: gezinmeyi göster'), keywords: ['navigation', 'rail', 'drawer', 'sidebar'], run: () => setDrawer(!drawerOpen())}});
        add({id: 'unified-native-cmd', area: areas.palette, data: {id: 'okuma-temasi.native-layout', label: T('Readmorph: switch between Hermes’ layout and Unified sidebar', 'Readmorph: Hermes yerleşimi ile Tek kenar çubuğu arasında geç'), keywords: ['original', 'layout', 'rail', 'unified'],
          run: () => { setDrawer(false); if (root.hasAttribute('data-rm-native')) root.removeAttribute('data-rm-native'); else root.setAttribute('data-rm-native', ''); }}});
      }
    }
    function apply(raw) {
      const v = normalize(raw), ok = supported(), text = ok ? css({uiUnified: v.unified, uiOverview: v.overview}) : '';
      const unified = ok && v.unified, key = text + '|' + unified;
      if (key === shown) return;
      shown = key;
      if (!text) { sheet?.remove(); sheet = null; }
      else if (doc?.head) { if (!sheet) { sheet = doc.createElement('style'); sheet.id = sheetId; doc.head.appendChild(sheet); } sheet.textContent = text; }
      if (!unified) { setDrawer(false); root?.removeAttribute('data-rm-native'); }
      // Overview is CSS-only. Keep the active list, keyboard focus and commands intact.
      if (unified !== listening) { listen(unified); contribute(unified); }
      markRows();
    }
    function dispose() { shown = ''; watchers.clear(); routeWatchers.clear(); placed = null; unhold(); pageSwap?.disconnect(); pageSwap = null; coverWatch?.disconnect(); coverWatch = null; root?.removeAttribute('data-rm-page'); root?.removeAttribute('data-rm-overlay'); root?.removeAttribute('data-rm-settings'); sheet?.remove(); sheet = null; listen(false); contribute(false); setDrawer(false); markRows(); root?.removeAttribute('data-rm-native'); }
    return {apply, dispose};
  }
  return {keys, normalize, css, create, items, gate};
})();
