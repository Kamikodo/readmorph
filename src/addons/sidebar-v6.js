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
  // Ready (idle): the first green that keeps 3:1 against the sidebar ground (WCAG non-text contrast), else the text color.
  // A dark ground tries the lighter greens first, a light ground the deeper ones.
  const greens = {light:['#1F883D', '#2DA44E', '#3FB950'], dark:['#3FB950', '#56D364', '#2DA44E']};
  function normalize(raw) {
    const v = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    return {on:v.sbOn === true, density:densities.includes(v.sbDensity) ? v.sbDensity : 'default',
      radius:Number.isInteger(v.sbRadius) && v.sbRadius >= 0 && v.sbRadius <= MAX_RADIUS ? v.sbRadius : RADIUS, status:v.sbStatus !== false};
  }
  function inks(p) {
    const c = colors(p), ground = c.sidebarBackground;
    return {text:c.foreground, busy:c.destructive, ready:greens[isDark(ground) ? 'dark' : 'light'].find(g => contrast(g, ground) >= 3) ?? c.foreground};
  }
  // One palette side -> custom properties. The preview and the theme both use this, so they get the same values.
  function vars(raw, p) {
    const v = normalize(raw);
    if (!v.on || !p) return null;
    const r = rows[v.density], {text, busy, ready} = inks(p), mix = n => `color-mix(in srgb, ${text} ${n}%, transparent)`;
    return {
      '--portal-sidebar-chat-row':r.chat+'rem', '--portal-sidebar-pin-row':r.pin+'rem', '--portal-sidebar-branch-row':r.branch+'rem',
      '--portal-sidebar-row':r.row+'rem', '--portal-sidebar-machine-head':r.head+'rem', '--rm-sb-project-row':r.project+'rem',
      '--portal-sidebar-row-radius':v.radius+'px', '--portal-sidebar-chat-radius':v.radius+'px', '--portal-sidebar-chat-fill-gap':'2px',
      // Compact sans-serif heading on a shorter head.
      '--portal-sidebar-wordmark-size':'1.0625rem', '--portal-sidebar-wordmark-line':'1.5rem', '--portal-sidebar-wordmark-tracking':'-0.01em',
      '--portal-sidebar-head-top':'1rem', '--portal-sidebar-head-bottom':'0.75rem', '--portal-sidebar-head-start':'1.25rem', '--portal-sidebar-head-end':'0.75rem',
      // Narrow-sidebar room: a 12px gutter (20px text inset less an 8px fill bleed), tighter sections, a shorter device status slot.
      '--portal-sidebar-inset':'1.25rem', '--portal-sidebar-bleed':'0.5rem', '--portal-sidebar-actions-gap':'0.5rem',
      '--portal-sidebar-section-gap':'0.25rem', '--portal-sidebar-label-top':'0.375rem', '--portal-sidebar-label-bottom':'0.25rem',
      '--portal-device-status-slot':'5rem', '--rm-sb-new-chat-h':'2rem',
      // Transparent tools and ordering bar; New chat keeps one neutral fill (set again on its own box below).
      '--portal-sidebar-action':'transparent', '--rm-sb-new-chat':mix(6), '--portal-sidebar-action-key':mix(7), '--portal-sidebar-action-rim':mix(10),
      // Less indentation, readable titles, a quiet open-chat fill.
      '--portal-sidebar-chat-start':'0.5rem', '--portal-sidebar-chat-end':'0.5rem', '--portal-sidebar-branch-indent':'1rem', '--rm-sb-indent':'0.5rem',
      '--portal-sidebar-chat-ink':mix(80),
      '--portal-sidebar-hover':mix(5), '--portal-sidebar-press':mix(7), '--portal-sidebar-row-selected':mix(9), '--portal-sidebar-row-selected-ink':text,
      // Flat agent card: no fill, rule, shadow or texture.
      '--portal-sidebar-card':mix(4), '--portal-sidebar-machine-fill':'transparent',
      '--portal-sidebar-agent-fill':'transparent', '--portal-sidebar-agent-fill-open':'transparent', '--portal-sidebar-agent-hover':mix(5),
      '--portal-sidebar-agent-avatar':'1.75rem', '--portal-sidebar-agent-pad-block':'0.5rem',
      '--portal-sidebar-agent-rule':'transparent', '--portal-sidebar-agent-rule-open':'transparent',
      '--portal-sidebar-agent-shadow':'0 0 transparent', '--portal-sidebar-agent-texture-opacity':'0',
      ...(v.status ? {'--rm-sb-ready':ready, '--rm-sb-busy':busy} : {})
    };
  }
  const decl = o => Object.entries(o).map(([k, x]) => `${k}: ${x}`).join('; ');
  // Called inside the theme's @scope (:root[data-hermes-theme=…]). Empty while the category is off: Hermes' sidebar is untouched.
  function css(raw, light, dark) {
    const root = ':scope:root[data-shell="portal"]';
    const blocks = [[root+':not(.dark)', light], [root+'.dark', dark]].map(([sel, p]) => { const o = vars(raw, p); return o && `${sel} {${decl(o)}}`; }).filter(Boolean);
    if (!blocks.length) return '';
    const bar = root+' .portal-sidebar';
    return [...blocks,
      // Tokens set again on sidebar boxes only: the heading's display face becomes the body sans, New chat keeps its fill,
      // project rows get their own height, a project's chats their own indent.
      `${bar} {--portal-font-display: var(--portal-font-body); --portal-weight-display: 600}`,
      `${bar} .portal-new-session {--portal-sidebar-action: var(--rm-sb-new-chat)}`,
      // A 32px New chat for a fine pointer only: touch keeps Hermes' own touch-target height.
      `@media (hover: hover) and (pointer: fine) {${bar} .portal-new-session {--portal-row-panel: var(--rm-sb-new-chat-h)}}`,
      // The open agent's 1px brand outline is a decorative SVG stroked with the brand token; a clear token there leaves the card flat.
      `${bar} .portal-agent-outline {--portal-text-brand: transparent}`,
      `${bar} .portal-project-item {--portal-sidebar-chat-row: var(--rm-sb-project-row)}`,
      `${bar} .portal-project-chats {padding-inline-start: var(--rm-sb-indent)}`,
      // Status: only colors and one dot. Busy recolors Hermes' spinner (working, stalled); Ready fills the empty mark Hermes draws
      // for a settled chat (idle) and never a user-picked chat color. Unread, needs-input, background, delegating, draft and
      // errors keep Hermes' own glyphs. Motion, the reduced-motion stop and each row's accessible name stay Hermes'.
      ...(normalize(raw).status ? [`${bar} .portal-indicator-spin {color: var(--rm-sb-busy)}`,
        `${bar} .portal-row-mark[data-state="idle"]:empty::before {content: ""; inline-size: 100%; block-size: 100%; border-radius: 50%; background: var(--rm-sb-ready)}`] : [])
    ].join('\n');
  }
  // The preview cannot use Hermes' names: the live document's own values would leak into it. Same values, panel-local names.
  const previewVars = (raw, p) => Object.fromEntries(Object.entries(vars(raw, p) ?? {}).map(([k, x]) => [k.replace(/^--(?:portal-sidebar|portal-device|rm-sb)-/, '--rm-p-'), x]));
  return {densities, RADIUS, MAX_RADIUS, keys:['sbOn', 'sbDensity', 'sbRadius', 'sbStatus'], normalize, vars, css, previewVars};
})();
