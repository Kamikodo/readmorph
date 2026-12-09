// @part at module scope, after addons/unified-geometry.js. colors() and contrast() from model.js are called only at paint time.
// The Sidebar category for the Redesigned shell. It changes only Hermes' own sidebar tokens
// (app/redesign/tokens/sidebar.css in Hermes 1.0.0), recolors the two live status glyphs and draws one project guide.
// Those token and class names are not SDK surface: if Hermes renames one, that part falls back to Hermes' own value.
// Nothing here queries, observes or rewrites the sidebar; it is CSS in the theme's own customCSS.
const sidebarV6 = (() => {
  const densities = ['default', 'compact'];
  // rem, per density: chat and project rows, pinned rows, an agent's branch rows, flat rows, an open machine's heading.
  const rows = {default:{chat:2, pin:2, branch:1.875, row:2, head:2.25}, compact:{chat:1.75, pin:1.875, branch:1.75, row:1.75, head:2}};
  const RADIUS = 6, MAX_RADIUS = 12;
  // Ready: the first green that keeps 3:1 against the sidebar ground (WCAG non-text contrast), else the text color.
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
      '--portal-sidebar-row':r.row+'rem', '--portal-sidebar-machine-head':r.head+'rem',
      '--portal-sidebar-row-radius':v.radius+'px', '--portal-sidebar-chat-radius':v.radius+'px', '--portal-sidebar-chat-fill-gap':'2px',
      '--portal-sidebar-hover':mix(5), '--portal-sidebar-press':mix(7), '--portal-sidebar-row-selected':mix(9), '--portal-sidebar-row-selected-ink':text,
      '--portal-sidebar-card':mix(4), '--portal-sidebar-machine-fill':'transparent',
      '--portal-sidebar-agent-fill':'transparent', '--portal-sidebar-agent-fill-open':mix(6),
      '--portal-sidebar-agent-rule':'transparent', '--portal-sidebar-agent-rule-open':'transparent',
      '--portal-sidebar-agent-shadow':'0 0 transparent', '--portal-sidebar-agent-texture-opacity':'0',
      '--rm-sb-guide':mix(16), '--rm-sb-indent':'calc(var(--portal-sidebar-chat-start, 0.75rem) + 0.875rem)',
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
      // A project's chats sit right of a hairline under the project icon.
      `${bar} .portal-project-chats {position: relative; padding-inline-start: var(--rm-sb-indent)}`,
      `${bar} .portal-project-chats::before {content: ""; position: absolute; inset-block: 0.25rem; inset-inline-start: calc(var(--portal-sidebar-chat-start, 0.75rem) + 0.375rem); inline-size: 1px; background: var(--rm-sb-guide); pointer-events: none}`,
      // Only the colors change: the glyphs, their motion, the reduced-motion stop and each row's accessible name stay Hermes'.
      ...(normalize(raw).status ? [`${bar} .portal-indicator-spin {color: var(--rm-sb-busy)}`, `${bar} .portal-indicator-dot--unread {background: var(--rm-sb-ready)}`] : [])
    ].join('\n');
  }
  // The preview cannot use Hermes' names: the live document's own values would leak into it. Same values, panel-local names.
  const previewVars = (raw, p) => Object.fromEntries(Object.entries(vars(raw, p) ?? {}).map(([k, x]) => [k.replace(/^--(?:portal-sidebar|rm-sb)-/, '--rm-p-'), x]));
  return {densities, RADIUS, MAX_RADIUS, keys:['sbOn', 'sbDensity', 'sbRadius', 'sbStatus'], normalize, vars, css, previewVars};
})();
