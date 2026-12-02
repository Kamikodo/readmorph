const graphiteRenkleri = (() => {
// The fixed colors an earlier private plugin's theme painted over its gray palette.
// Only the untouched Graphite palette uses them; every other theme keeps its own colors.
const BOLD = 'strong, b, span[data-streamdown="strong"]';
const blue = { dark: '#339CFF', light: '#0285FF' }, bubble = { dark: '#202020', light: '#F3F3F3' }, hairline = { dark: '#2A2A2A', light: '#E7E7E7' };
// Dark code card fill; the model judges code comment contrast on this same color.
const codeCard = '#242424';

// Inside the chat column; the settings preview shows these too. One rule per line.
// line: a chosen Table lines color; without one the lines stay 30% of each cell's own color.
// stripe: a chosen Table rows color; without one the fixed 5% white stripe.
function chat(root, side, heading, line, stripe) {
  const ln = line ?? 'color-mix(in srgb, currentColor 30%, transparent)';
  const MD = `${root} [data-chat-surface] .aui-md`, CARD = `${root} [data-chat-surface] [data-slot='code-card']`;
  const out = [
    // [5] bubble fill, [8] selection: 22% of the palette's blue instead of a solid accent.
    `${root} [data-slot='aui_user-message-root'] [data-slot='aui_user-bubble-actions'] { --dt-user-bubble: color-mix(in srgb, ${bubble[side]} var(--user-bubble-keep, 100%), transparent); }`,
    `${root} [data-chat-surface] ::selection { background: color-mix(in srgb, ${blue[side]} 22%, transparent); }`,
    // A paragraph that opens with a bold label ("Note: ...") shows the label in the heading color.
    `${MD} p > :is(${BOLD}).rt-bold-label { color: ${heading} !important; }`,
  ];
  // The chat colors are dark tones: on the light palette they would fall below 4.5:1, so light keeps the theme's own.
  if (side === 'dark') out.push(
    `${MD} { color: #E6EAF0; }`,
    `${MD} th { color: #88D8FF !important; }`,
    // The navy band behind quotes is Graphite's own look, kept on purpose (a user decision); no other theme has it.
    `${MD} blockquote { background: #1B2A3A !important; color: #E6EAF0 !important; }`,
    `${MD} blockquote::before { background: #58A6FF !important; }`,
    `${MD} :is(table, th, td) { border-color: ${ln} !important; }`,
    ...(line ? [`${MD} .aui-md-table { border-color: ${line} !important; --rt-line: ${line}; }`] : []),
    // The header line of every other theme (color-extras.mjs), in the header's own color.
    `${MD} .aui-md-table thead th { border-bottom: 2px solid color-mix(in srgb, currentColor 60%, transparent) !important; }`,
    // Hermes draws no line between rows; the general table rule that adds one is not used on this side. Lines from the text color, as in every other theme (was #30363D, 1.5:1).
    `${MD} tbody tr { border-top: var(--rt-row-line, 1px) solid ${ln} !important; }`,
    // Table rows: a chosen color replaces the fixed stripe (5% white, as 5% of the text elsewhere); --rt-stripe also fills the column Wide tables scroll pins.
    `${MD} tbody tr:nth-child(even) { --rt-stripe: ${stripe ?? 'rgba(255, 255, 255, 0.05)'}; background: var(--rt-stripe) !important; }`,
    `${MD} :not(pre) > code { background: ${codeCard} !important; }`,
    // The frame is drawn inside the card (offset -1px): Hermes' reply container cuts what lies outside it.
    `${CARD} { background-color: ${codeCard} !important; outline: 1px solid #3A3A3A !important; outline-offset: -1px !important; --expandable-fade-from: ${codeCard} !important; }`,
    `${CARD} :is(pre, code) { color: #E6EAF0 !important; }`,
    `${MD} ins { color: #3FB950 !important; }`,
    `${MD} del { color: #F85149 !important; }`,
    // [34] the user's own bubble, measured on the old Mac.
    `${root} [data-slot='aui_user-message-root'] .composer-human-message { background-color: #2A2A2A !important; }`,
  );
  return out.join('\n');
}

// Around the chat: composer hairline [9], working dot [24] and, dark only, the measured Mac backgrounds [34] and the divider [30].
// sidebar: a chosen Sidebar color takes the sidebar's share of the fixed #181818; without one the rules are the same as before.
function app(root, side, sidebar) {
  const sb = sidebar ?? '#181818';
  const out = [
    `${root} { --cs-composer-border: ${hairline[side]}; }`,
  ];
  if (side === 'dark') out.push(
    `${root}, ${root} body { ${['--ui-bg-sidebar', '--ui-sidebar-surface-background', '--dt-sidebar-bg', '--theme-sidebar-seed', '--theme-neutral-sidebar', '--ui-chat-surface-background', '--ui-editor-surface-background', '--ui-terminal-surface-background'].map(v => `${v}: ${v.includes('sidebar') ? sb : '#181818'} !important;`).join(' ')} }`,
    `${root} body, ${root} [data-chat-surface], ${root} [data-slot='aui_thread-viewport'] { background-color: #181818 !important; }`,
    sidebar ? `${root} [class*='ui-sidebar-surface-background'] { background-color: ${sb} !important; }\n${root} [class*='ui-editor-surface-background'] { background-color: #181818 !important; }`
      : `${root} :is([class*='ui-sidebar-surface-background'], [class*='ui-editor-surface-background']) { background-color: #181818 !important; }`,
    `${root} [data-tree-group]:has([data-terminal-slot]) [data-panel-header], ${root} [data-tree-group]:has([data-terminal-slot]) [data-zone-tabstrip] { background-color: #151515 !important; --pane-tab-active-bg: #151515 !important; }`,
    `${root} [data-slot='composer-root'] { --composer-fill: #1a1a1c !important; }`,
    // Sidebar and chat share one background here, so the divider belongs to the theme and stays when "Sidebar and edges" is off.
    `${root} [data-chat-surface] { border-inline-start: 1px solid rgba(255, 255, 255, 0.18) !important; }`,
    // Divider at 0.18 (was 0.10), the only separation while sidebar and chat share #181818.
  );
  return out.join('\n');
}

const graphiteRenkleri = Object.freeze({ chat, app, codeCard });

return graphiteRenkleri;
})();
