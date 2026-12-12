const duzen = (() => {
// The layout features of an earlier private plugin, grouped behind ten switches, Row lines and Striped rows, plus Chat scrollbar, which only keeps one rule of Sidebar and edges away. A switched-off group emits nothing,
// so Hermes' own look stays. Storage, the settings panel and the <style> element belong to the caller.
const groups = [
  ['messageBubble','Chat','Rounded messages','Yuvarlak mesajlar','Places action icons under the rounded bubble.','İşlem simgelerini yuvarlak balonun altına alır.'],
  ['composer','Chat','Rounded composer','Yuvarlak mesaj kutusu','Rounds the message box and adds a shadow.','Mesaj kutusuna yuvarlak köşeler ve gölge ekler.'],
  ['smallImages','Chat','Compact images','Küçük resimler','Shows images in messages as small squares.','Mesajlardaki resimleri küçük kareler olarak gösterir.'],
  ['replyFooter','Chat','Left-align reply details','Yanıt ayrıntılarını sola hizala','Aligns the time and action icons under each reply.','Her yanıtın altındaki saati ve işlem simgelerini hizalar.'],
  ['roundedRoomy','Code and tables','Round code cards','Kod kartlarını yuvarla','Adds rounded corners and more space inside code cards.','Kod kartlarına yuvarlak köşeler ve iç boşluk ekler.'],
  ['wrapCode','Code and tables','Wrap code','Uzun kod satırlarını alt satıra geçir','Wraps long lines instead of scrolling sideways.','Uzun satırları yatay kaydırmak yerine alt satıra geçirir.'],
  ['tableCopy','Code and tables','Copy tables','Tabloları kopyala','Adds a copy button to each table.','Her tabloya kopyalama düğmesi ekler.'],
  ['wideTables','Code and tables','Scroll wide tables','Geniş tabloları kaydır','Lets wide tables scroll sideways.','Geniş tabloların yatay kaydırılmasını sağlar.'],
  ['tableLines','Code and tables','Separate table rows','Tablo satırlarını ayır','Draws a thin line under each row.','Her satırın altına ince bir çizgi ekler.'],
  ['stripedRows','Code and tables','Stripe table rows','Satırları dönüşümlü renklendir','Gives every other table row a soft tint.','Tablo satırlarını birer atlayarak hafifçe renklendirir.'],
  ['sidebarEdges','App','Soften sidebar edges','Kenar çubuğunu yumuşat','Softens sidebar rows and adds a divider beside the chat.','Kenar çubuğu satırlarını yumuşatır ve sohbetin yanına çizgi ekler.'],
  ['chatScrollbar','App','Show chat scrollbar','Kaydırma çubuğunu göster','Keeps the thin Hermes scrollbar beside the chat.','Sohbetin yanında Hermes’in ince kaydırma çubuğunu korur.'],
  ['menusDialogs','App','Round menus and dialogs','Menü ve iletişim kutularını yuvarla','Rounds menus and dialogs and adds a thin border.','Menü ve iletişim kutularına yuvarlak köşeler ve ince çerçeve ekler.'],
].map(([key, section, label, trLabel, hint, trHint]) => Object.freeze({key, section, label, trLabel, hint, trHint}));

// Chat scrollbar starts off: a record saved before it existed keeps the chat scrollbar hidden under Sidebar and edges, as it was.
const defaults = Object.freeze(Object.fromEntries(groups.map(g => [g.key, g.key !== 'wrapCode' && g.key !== 'chatScrollbar'])));

const normalize = value => {
  const v = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return Object.fromEntries(groups.map(({ key }) => [key, typeof v[key] === 'boolean' ? v[key] : defaults[key]]));
};

// Caller colours go straight into declarations: only a hex colour or an rgb()/hsl() of plain numbers is taken.
const colour = (colours, name, fallback) => {
  const v = typeof colours?.[name] === 'string' ? colours[name].trim() : '';
  return /^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(?:rgb|hsl)a?\([\d.%\s,/]+\))$/i.test(v) ? v : fallback;
};

// The row under the user's own bubble (Hermes: the time and the stop/restore button).
const ROW = "[data-slot='aui_user-bubble-actions'] [data-context-menu-skip] > div[class*='bottom-2']:last-child";
const TOOLS = 'data-rt-bubble-tools';
// Tabler outlines, the ones Hermes draws under a reply.
const ICONS = {
  copy: ['M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667l0 -8.666', 'M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1'],
  check: ['M5 12l5 5l10 -10'],
  edit: ['M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4', 'M13.5 6.5l4 4'],
};
// In row order, after the time: copy, then edit; Hermes' own restore button stays last.
const bubbleTools = [{ tool: 'copy', label: 'Copy message', paths: ICONS.copy }, { tool: 'edit', label: 'Edit message', paths: ICONS.edit }];
// The bubble while its message is edited (Hermes: user-edit-composer.tsx): no bubble-actions wrapper there, so the bubble rules above do not reach it.
const EDIT = "[data-slot='aui_edit-composer-root'] .composer-human-message-container";
const svg = paths => `<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths.map(d => `<path d="${d}"/>`).join('')}</svg>`;

// wrapCode, tableCopy, wideTables and tableLines are built elsewhere.
// The Redesigned composer card, written once: the Rounded composer group below and the Clarity theme (theme-css.js) both use it.
const PORTAL_SURFACE = "[data-portal-composer] [data-slot='composer-surface'][data-slot]";
const restoreButton = portal => portal ? "button[data-slot='tooltip-trigger']" : 'button:has(> .codicon)';
const rules = {
  messageBubble: ({ rule, muted, fgStrong, portal }) => [
    rule([".composer-human-message"], `border-radius: 0.75rem;
  padding: 0.625rem 0.875rem;
  box-shadow: none;
  line-height: var(--dt-line-height);`),
    rule(["[data-slot='aui_user-message-root'] [data-slot='aui_user-bubble-actions']"], `width: fit-content;
  max-width: 78%;
  margin-inline-start: auto;
  overflow-wrap: anywhere;`),
    rule(["[data-slot='aui_user-message-root'] [data-slot='aui_user-bubble-actions'] .composer-human-message"], `border: none;
  width: fit-content;
  margin-inline-start: auto;
  --human-msg-line-height: var(--dt-line-height);`),
    // A clamped bubble (Hermes: .sticky-human-clamp) would take its width from the hidden lines; attach measures the lines in view.
    rule(["[data-slot='aui_user-message-root'] [data-slot='aui_user-bubble-actions'] .composer-human-message[style*='--rt-clamp-width']:has(.sticky-human-clamp[data-clamped='true'])"],
      'width: min(var(--rt-clamp-width), 100%);'),
    // The clamp is four lines tall whatever they hold; attach takes off the empty lines at its end (a paragraph break under the last line in view).
    rule([".composer-human-message[style*='--rt-clamp-height'] .sticky-human-clamp[data-clamped='true']"], 'max-height: var(--rt-clamp-height);'),
    rule(["[data-slot='aui_user-message-root']"], 'position: static !important; top: auto !important; padding-bottom: 0 !important;'),
    // About 10px of clear space from the bubble to the time and the icons: Hermes' row is 32px tall and centers the 15px time and
    // the 14px icons 8 to 9px below its top, so the row itself starts 1px under the bubble.
    // Keep the same line height while a long thread's distant rows have no tool buttons.
    rule([ROW], `position: static !important;
  min-height: ${portal ? '1.75rem' : '0.875rem'};
  display: flex !important;
  width: max-content !important;
  margin-inline-start: auto !important;
  margin-top: 0.0625rem !important;
  justify-content: flex-end !important;
  align-items: center !important;
  gap: 0.375rem !important;
  padding-left: 0 !important;
  background: transparent !important;`),
    // No bottom margin on the bubble: the row sits right under it, and the Layout tab's outer spacing (a 20px bottom margin on every
    // card, unified-geometry.js) would collapse with the row's own margin and put the row 20px away instead.
    rule(["[data-slot='aui_user-bubble-actions'] [data-context-menu-skip] > .composer-human-message"], 'padding-right: 0.875rem !important; margin-block-end: 0 !important;'),
    // Restore is the native Tip trigger. Stop has no Tip, and our controls
    // live inside the tools span. Avoid a descendant search on each button.
    // 0.75 (was 0.5): the dimmed icons keep 3:1 or more on every built-in palette; 0.5 gave 2.0 to 3.3.
    rule([`${ROW} ${restoreButton(portal)}`], `color: ${muted} !important;
  opacity: ${portal ? 1 : 0.75};
  background: transparent !important;`),
    rule([`${ROW} ${restoreButton(portal)}:hover`,
      `${ROW} ${restoreButton(portal)}:focus-visible`], `color: ${fgStrong} !important;
  opacity: 1;`),
    // Spaced as Hermes spaces the icons under a reply (assistant-message.tsx: gap-1.5, a button as large as its 14px icon, the time with mr-1 px-0.5).
    ...(portal ? [
      // Redesigned shell: the same toolbar as under a reply (see theme-css messageActionsCSS): 28px targets 2px apart, 14px icons, an 8% chip under the pointer.
      rule([ROW], 'gap: 0.125rem !important;'),
      rule([`${ROW} :is(button, [data-rt-bubble-tool])`], 'box-sizing: border-box !important; width: 1.75rem !important; height: 1.75rem !important; padding: 0 !important; margin: 0 !important; border-radius: 0.375rem !important;'),
      rule([`${ROW} :is(button, [data-rt-bubble-tool]):hover`], `background: color-mix(in srgb, ${fgStrong} 8%, transparent) !important;`),
    ] : [
    rule([`${ROW} button`], 'height: 0.875rem !important; width: 0.875rem !important;'),
    // Each icon gets a 22px press area (icon stays 14px; negative margins keep the row's spacing) and a soft chip under the pointer.
    rule([`${ROW} :is(button, [data-rt-bubble-tool])`], `box-sizing: content-box !important; padding: 0.25rem !important; margin: -0.25rem !important; border-radius: 0.375rem !important;`),
    rule([`${ROW} :is(button, [data-rt-bubble-tool]):hover`], `background: color-mix(in srgb, ${fgStrong} 10%, transparent) !important;`),
    ]),
    rule([`${ROW} > time`], 'margin: 0 0.25rem 0 0 !important; padding: 0 0.125rem !important;'),
    // The plugin's own icons in that row (attach adds them hidden, right after the time): same look as the row's other icons.
    rule([`${ROW} > [${TOOLS}]`], 'display: contents !important;'),
    rule([`${ROW} [data-rt-bubble-tool]`], `display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 0.25rem;
  color: ${muted} !important;
  opacity: ${portal ? 1 : 0.75};
  background: transparent !important;
  cursor: pointer;
  pointer-events: auto;`),
    rule([`${ROW} [data-rt-bubble-tool]:hover`, `${ROW} [data-rt-bubble-tool]:focus-visible`], `color: ${fgStrong} !important;
  opacity: 1;`),
    // Hermes opens the edit only from a bubble with an aria-label (a read-only window has none): no pencil without it.
    rule([`[data-slot='aui_user-bubble-actions'] [data-context-menu-skip]${portal
      ? " > div:last-child:not(button.composer-human-message[aria-label] ~ div)"
      : ":not(:has(> button.composer-human-message[aria-label]))"} [data-rt-bubble-tool='edit']`], 'display: none !important;'),
    // While edited the bubble stays where it was: on the right, as wide as its text, and grows only downwards. Its 1px frame comes off the padding.
    // shortcut: a clamped bubble whose hidden lines are longer than the ones in view gets wider here (CSS cannot know the old width); carry the width over in attach if that shows.
    // The text inside keeps the resting bubble's line height: Hermes' own 1.3 here made the box 1.45px lower at its default 110% chat text.
    rule([EDIT], `width: fit-content !important;
  max-width: 78%;
  margin-inline-start: auto;
  overflow-wrap: anywhere;
  --human-msg-line-height: var(--dt-line-height);`),
    // An empty edit box (Hermes opens a message that was only an attachment with no text) keeps Hermes' own full width: text-wide it is 56px and cuts the "Edit message" hint.
    rule([`${EDIT}:has([role='textbox'][data-empty])`], `width: 100% !important;
  max-width: none;`),
    // The edit is a form whose only box is the full-width message row, and a press anywhere in that form puts the caret back in the text (ComposerPrimitive.Root),
    // so the edit never loses focus and stays open. The row beside the bubble lets presses through: they land outside the form and Hermes closes the edit as for any other press outside.
    rule(["[data-slot='aui_edit-composer-root'] > [data-slot='aui_user-message-root']"], 'pointer-events: none;'),
    rule([EDIT], 'pointer-events: auto;'),
    rule([`${EDIT} > .composer-human-message`], 'padding: calc(0.625rem - 1px) calc(0.875rem - 1px) !important;'),
    // The send arrow sits on the right of the last line again (Hermes' own pr-7 column), so a short message's box is only as tall as its text.
    // Hermes drops the time row while editing: its room (0.5625rem gap + 1.25rem row) stays under the box, outside it, so the chat below does not jump up.
    rule(["[data-slot='aui_edit-composer-root'] > [data-slot='aui_user-message-root']"], 'padding-bottom: calc(0.5625rem + 1.25rem) !important;'),
    // Forced colors drop the bubble's fill, and its frame is off above: a 1px system-colored frame keeps the prompt apart from the reply.
    `@media (forced-colors: active) {\n${rule(['.composer-human-message'], 'border: 1px solid CanvasText !important;')}\n}`,
  ],
  composer: ({ rule, dark, fg }) => [
    rule([''], `--composer-surface-pad-x: 0.75rem;
  --composer-surface-pad-y: 0.5rem;
  --cs-shadow-composer: 0 1px 2px 0 rgb(0 0 0 / 0.04), 0 6px 16px -4px rgb(0 0 0 / 0.08);
  --cs-shadow-composer-focus: 0 2px 4px 0 rgb(0 0 0 / 0.06), 0 10px 24px -6px rgb(0 0 0 / 0.12);`),
    `${dark} {
  --cs-shadow-composer: 0 1px 2px 0 rgb(0 0 0 / 0.4), 0 6px 16px -4px rgb(0 0 0 / 0.45);
  --cs-shadow-composer-focus: 0 2px 4px 0 rgb(0 0 0 / 0.5), 0 10px 24px -6px rgb(0 0 0 / 0.55);
}`,
    // An opaque ground the chat's own colour (--dt-background, as the status row below uses), so chat text scrolled behind the composer does not show through it.
    rule(["[data-slot='composer-surface']"], `border-radius: 1.25rem;
  background-color: var(--dt-background);
  border: 1px solid var(--cs-composer-border, var(--ui-stroke-secondary)) !important;
  box-shadow: var(--cs-shadow-composer);
  transition: border-color 150ms ease, box-shadow 150ms ease, opacity 150ms ease-out;`),
    rule(["[data-slot='composer-surface']:hover"], `border-color: color-mix(in srgb, ${fg} 16%, var(--cs-composer-border, var(--ui-stroke-secondary))) !important;`),
    rule(["[data-slot='composer-surface']:focus-within"], `border-color: color-mix(in srgb, ${fg} 28%, var(--cs-composer-border, var(--ui-stroke-secondary))) !important;
  box-shadow: var(--cs-shadow-composer-focus);`),
    // Redesigned shell: Hermes' composer is already one rounded card (--portal-radius-composer) that squares the corner it shares with the
    // status stack. Take the larger corner through that token and add the shadow; its fill, frame, edge and docking stay Hermes' own.
    // The repeated [data-slot] matches Hermes' dark-mode shadow rule (0,5,0 !important) so the scoped rule wins the tie.
    // A family may give its own corner (--rt-composer-radius, theme-css.js clarity): the card, Hermes' token and the completion list share it.
    // --rt-composer-card-radius exists only while this group is on, so a family's own card rule can follow it then and keep its own value otherwise.
    rule(["[data-redesigned-composer] [data-slot='composer-surface']"], '--portal-radius-composer: var(--rt-composer-radius, 1.25rem); --rt-composer-card-radius: var(--rt-composer-radius, 1.25rem);'),
    rule([PORTAL_SURFACE], 'box-shadow: var(--cs-shadow-composer) !important;'),
    rule([PORTAL_SURFACE + ':focus-within'], 'box-shadow: var(--cs-shadow-composer-focus) !important;'),
    rule(["[data-slot='composer-rich-input']:is(:empty, [data-empty])::before"], `color: color-mix(in srgb, ${fg} 80%, transparent) !important;`),
    // The completion list over the composer ("/", "@", ":" and the "?" hint; Hermes: app/chat/composer/completion-drawer.tsx) wears the composer's
    // corner, fill, frame and shadow, instead of Hermes' small corner, bright border and faint shadow. The 6px padding keeps the first row clear of the 20px corner.
    rule(["[data-slot='composer-completion-drawer']"], `border-radius: var(--rt-composer-radius, 1.25rem);
  padding: 0.375rem;
  border-color: var(--cs-composer-border, var(--ui-stroke-secondary));
  background-color: var(--composer-fill, color-mix(in srgb, var(--dt-card) 72%, transparent));
  box-shadow: var(--cs-shadow-composer);`),
    // Row corner: concentric with the list's would be 13px (20 - 1 border - 6 padding); one less, as in the menus.
    rule(["[data-slot='composer-completion-drawer'] button"], 'border-radius: var(--rt-composer-row-radius, 0.75rem);'),
    // The status card above the composer (Hermes: app/chat/composer/status-stack/index.tsx): no card, whatever rows it holds (queue, subagents,
    // goal, the usage-stats question), so they stay plain rows on the chat's own ground and the composer keeps its four round corners.
    // The ground is opaque and square so chat text scrolling behind the row ends at a straight line instead of showing through the label.
    // --dt-background is the colour Hermes paints the chat side of <body> with; --ui-chat-surface-background is transparent in Hermes' themes.
    // The subagent row (subagent-section.tsx) also loses its agent glyph: only the caret, the label and the spinner stay.
    rule(["[data-slot='composer-status-stack'] > div"], `background: var(--dt-background) !important;
  border-color: transparent !important;
  border-radius: 0 !important;
  margin-block-end: var(--rt-status-gap, 0px);
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;`),
    rule(["[data-slot='composer-status-stack'] [data-slot='composer-subagents'] .status-section-icon"], 'display: none !important;'),
    // Hermes lifts every trailing button of a status row by 0.125rem (status-stack.css) to line an icon button up with the first text line; a micro
    // text button already has the label's 1rem line, so the lift put "Share with Nous / No thanks / Details" (and the free-tier strip's buttons) above the label.
    rule(["[data-slot='composer-status-stack'] .status-row-actions > button[data-size='micro']"], 'margin-top: 0;'),
  ],
  smallImages: ({ rule, portal }) => [
    // Attach marks the automatic question bubble and its root
    rule(['[data-cs-auto-prompt]'], 'display: none !important; margin-bottom: 0 !important;'),
    rule(['[data-cs-auto-root]'], 'padding-bottom: 0.125rem !important;'),
    rule(["[data-slot='aui_directive-image'] img", "[data-slot='aui_embedded-image'] img"], `display: block;
  width: 64px !important;
  height: 64px !important;
  max-width: none !important;
  max-height: none !important;
  object-fit: cover !important;
  border-radius: var(--rt-card-radius, 12px) !important;`),
    // Attach marks the holder of an image that failed to load
    rule(['[data-cs-broken-image]'], 'display: none !important;'),
    rule(["span[class~='group/image'] > button.absolute", "[data-slot='dialog-content'][data-variant='media-lightbox'] .fixed.bottom-4"], 'display: none !important;'),
    rule(["[data-slot='aui_user-bubble-actions'] [data-context-menu-skip] > .composer-human-message:empty"], 'display: none !important;'),
    rule(["[data-slot='aui_user-message-root'] + div.mb-2.flex-wrap"], `justify-content: flex-end;
  order: -1;
  margin-bottom: 0.25rem !important;`),
    // Portal adds the turn gap minus prompt clearance between siblings and
    // restores the clearance inside the prompt. Only offset that one seam.
    ...(portal ? [rule([
      ".composer-human-ai-pair-container > [data-role='user']:not([data-cs-auto-root]) + div.mb-2.flex-wrap:has(img)",
      ".composer-human-ai-pair-container > .contents > [data-cs-edit-images]",
    ], 'margin-bottom: calc(8px - var(--portal-conversation-turn-gap, 4px)) !important; gap: 8px;')] : []),
    // With the automatic question hidden, the time/icon row sits under the picture as under a bubble: 12px to the 14px icons
    // (3px here + Hermes' 6px flex gap + the 20px row's 3px centering); the bubble's own row margin and the root's 4px top padding go.
    rule(['[data-cs-auto-root]'], 'padding-top: 0 !important;'),
    rule([`[data-cs-auto-root] ${ROW}`], 'margin-top: 0 !important;'),
    rule(['[data-cs-auto-root] + div.mb-2.flex-wrap'], 'margin-bottom: 0.1875rem !important;'),
  ],
  replyFooter: ({ rule, fg, muted }) => [
    rule([''], `--conversation-scaffold-text: color-mix(in srgb, ${fg} 74%, transparent);
  --conversation-scaffold-meta: color-mix(in srgb, ${fg} var(--rt-meta-mix, 52%), transparent);`),
    rule(['[data-conversation-scaffold]'], `font-family: var(--dt-font-sans);
  color: color-mix(in srgb, ${fg} 78%, transparent);`),
    rule(['[data-conversation-scaffold] code', "[data-conversation-scaffold] [data-slot='aui_turn-duration']"], 'font-family: var(--dt-font-mono);'),
    rule(['[data-conversation-scaffold] code'], `background: color-mix(in srgb, ${fg} 6%, transparent);
  padding: 0.05em 0.35em;
  border-radius: 0.25rem;`),
    rule(["[data-slot='aui_turn-duration']"], `font-size: var(--conversation-caption-font-size);
  color: var(--ui-text-tertiary);
  margin-right: 0 !important;`),
    rule(["[data-slot='aui_msg-actions']", "[data-slot='aui_msg-actions'] .aui-message-actions-desktop"], 'justify-content: flex-start !important;'),
    // The optional reaction button follows the action bar. A general sibling
    // ending in an unqualified :last-child invalidated the entire transcript.
    rule(["[data-slot='aui_msg-actions']:last-child", "[data-slot='aui_msg-footer'] [data-slot='aui_msg-reactions']:last-child"], 'margin-right: auto !important;'),
    rule(["[data-slot='aui_msg-actions'] time"], `color: ${muted} !important; opacity: 1 !important;`),
    // 12px from the reply's last element to the 14px icon boxes, as under the user's bubble: 9px here, and the 20px row centers them 3px lower.
    // The last element's own space below it (Space after paragraphs) would come on top of that.
    rule(["[data-slot='aui_msg-actions']"], 'padding-top: 0.5625rem !important;'),
    rule(["[data-slot='aui_assistant-message-content'] > .aui-md:last-child > div > :last-child"], 'margin-bottom: 0 !important;'),
  ],
  roundedRoomy: ({ rule, fg, dark }) => [
    // A family may round its cards its own way (--rt-card-radius, theme-css.js clarity); the table keeps its 8px.
    rule([CARD, "[data-slot='aui_user-fence']", "[data-slot='aui_assistant-message-content'] .aui-md [data-streamdown='code-block']"], 'border-radius: var(--rt-card-radius, 0.75rem);'),
    // Forced colors: the hairline above becomes a system color; a real 1px frame makes the card's edge explicit there too.
    `@media (forced-colors: active) {\n${rule([CARD], 'border: 1px solid CanvasText;')}\n}`,
    // A hairline frame, as Graphite has, so a card whose fill sits near the page still reads as a box (Graphite keeps its own !important frame).
    // Drawn inside the box: Hermes' reply container cuts what lies outside it, which took the left line and the bottom line of a reply's last card.
    rule(["[data-chat-surface] [data-slot='code-card']"], `outline: 1px solid color-mix(in srgb, ${fg} 12%, transparent); outline-offset: -1px;`),
    // Dark: 18%. The line now lies on the card's own fill; where that is darker than the page (Slate, Ember) 12% reads weaker than the outside line did.
    `${dark} [data-chat-surface] [data-slot='code-card'] {\n  outline-color: color-mix(in srgb, ${fg} 18%, transparent);\n}`,
    rule(["[data-slot='aui_assistant-message-content'] .aui-md :where(:not(pre) > code)", "[data-slot='aui_user-inline-code']"], `border-radius: 0.25rem;
  padding: 0.08em 0.3em;
  font-size: 0.88em;
  border: none;
  background: color-mix(in srgb, ${fg} 5%, transparent);`),

    // Attach marks the scroller of a closed code card
    rule(["[data-chat-surface] [data-slot='code-card'] [class*='pointer-events-none'][class*='bottom-0']"], 'background-image: none !important;'),
    // A closed card shows 15 lines (Hermes: 7.5rem, about 5); lh is the code's own line height, 1.25rem the code's padding above and below.
    // A card that fits has nothing hidden: attach marks its arrow and the arrow's bar goes. The fade covers the last 2.5 lines, not 30% of 15.
    rule([`${CARD} [class*='max-h-[7.5rem]']`], 'max-height: calc(15lh + 1.25rem) !important;'),
    rule([`${CARD} div:has(> button[data-cs-code-fits][aria-expanded='false'])`], 'display: none;'),
    rule(["[data-chat-surface] [data-slot='code-card'] [data-cs-code-fade]"], `-webkit-mask-image: linear-gradient(to bottom, black max(70%, 100% - 2.5lh), transparent);
  mask-image: linear-gradient(to bottom, black max(70%, 100% - 2.5lh), transparent);`),
    // A closed card that holds more than it shows has no text and no arrow; a click anywhere on its code opens it (attach).
    // The hand and a stronger frame on hover say so. The arrow stays in the page for the keyboard and shows while it has focus;
    // an open card keeps Hermes' arrow, which closes it.
    rule([`${CARD} [data-cs-code-fade]`, `${CARD} [data-cs-code-fade] *`], 'cursor: pointer;'),
    rule([`${CARD}[data-cs-code-expandable]:hover`], `outline-color: color-mix(in srgb, ${fg} 40%, transparent) !important;`),
    rule([`${CARD} [data-cs-code-fade] ~ div > button[aria-expanded='false']:not(:focus-visible)`], 'opacity: 0;'),
    rule(['[data-chat-surface] .aui-md .aui-md-table'], 'border-radius: 8px;'),
    rule(['[data-chat-surface] .aui-md table'], 'border-collapse: collapse;'),
    // A saved Body text size (Reading layout's --okuma-duzeni-body-size) is followed by table text too; otherwise Hermes' 13px scale.
    // Roomier cells (about 9/13 px at 13px text) and digits of one width, so the figures of a column line up.
    rule(['[data-chat-surface] .aui-md :is(th, td)'], `font-size: var(--okuma-duzeni-body-size, calc(13px * var(--conversation-text-scale, 1)));
  line-height: calc(var(--okuma-duzeni-body-size, calc(13px * var(--conversation-text-scale, 1))) * 19 / 13);
  padding: 0.7em 1em;
  font-variant-numeric: tabular-nums;
  overflow-wrap: break-word;`),
    rule(['[data-chat-surface] .aui-md th'], 'text-align: start; font-weight: 600;'),
    rule(["[data-slot='aui_markdown-alert'] > :first-child + p > br:first-child"], 'display: none;'),
    rule(["[data-chat-surface] [data-slot='code-card'] [class*='max-h-[40dvh]']"], 'max-height: none !important;'),
    rule(["[data-chat-surface] [data-slot='code-card'] [data-slot='code-card-body'] pre"], 'padding-right: 2rem !important;'),
    // A reply's code card is as wide as its longest line; Hermes' max-width: 100% still caps it. The longest line now always ends beside the
    // copy button (20px wide, 16px from the edge), so the room for it grows from 2rem to 2.5rem.
    rule(["[data-chat-surface] .aui-md [data-slot='code-card']"], 'width: fit-content; max-width: 100%;'),
    rule(["[data-chat-surface] .aui-md [data-slot='code-card'] [data-slot='code-card-body'] pre:not(pre pre)"], 'padding-right: 2.5rem !important;'),
    // The cards of one reply share the width of its widest card (attach measures it), so their right edges line up; a single card keeps its own width.
    rule(["[data-chat-surface] .aui-md[style*='--rt-code-width'] [data-slot='code-card']"], 'min-width: min(var(--rt-code-width), 100%);'),
    // Marks that have a text form and a color emoji form (the "ℹ" of a test log) are drawn as text, in the code's own color. An emoji with no text form stays in color.
    rule(["[data-chat-surface] [data-slot='code-card'] pre"], 'font-variant-emoji: text;'),
  ],
  // In the Redesigned shell the Sidebar category owns the sidebar: its corners, row fills and status colors are left out there.
  sidebarEdges: ({ rule, fg, v, portal }) => [
    ...(portal ? [] : [rule(["[data-tour='sessions-sidebar'] :is([class*='ui-row-active-background'], [class*='ui-row-open-background'])",
      "[data-tour='sessions-sidebar'] button:not([data-row-actions] button)",
      "[data-tour='sessions-sidebar'] [data-working='true']", '.arc-border.arc-row'], 'border-radius: 0.5rem;'),
    rule([''], `--ui-row-active-background: color-mix(in srgb, ${fg} 7%, transparent);
  --ui-row-open-background: color-mix(in srgb, ${fg} 4%, transparent);`),
    // Red reads as an error, so working and stalled keep Hermes' own accent. The other dots are drawn from the theme's
    // text color (--ui-base): mixed with it, amber and Hermes' success green reach 3:1 on light and dark sidebars alike,
    // and the outline of a running background job is a step darker than a draft's. Idle (the project color) is left alone.
    rule(['.size-1\\.5.rounded-full.bg-amber-500'], 'background-color: color-mix(in oklab, var(--color-amber-500) 45%, var(--ui-base, currentColor)) !important;'),
    rule(['.size-1\\.5.rounded-full.bg-\\(--ui-success\\)'], 'background-color: color-mix(in oklab, var(--ui-success) 50%, var(--ui-base, currentColor)) !important;'),
    rule(['.size-1\\.5.rounded-full.border-\\(--ui-text-tertiary\\)'], 'border-color: color-mix(in srgb, var(--ui-base, currentColor) 85%, transparent) !important;'),
    rule(['.size-1\\.5.rounded-full.border-\\(--ui-text-quaternary\\)'], 'border-color: color-mix(in srgb, var(--ui-base, currentColor) 62%, transparent) !important;')]),
    // A family may widen the rail so each mark is a wider target (--rt-timeline-width; the mark itself: theme-css.js appLayoutCSS).
    rule(['.thread-timeline-ticks'], 'width: var(--rt-timeline-width, 1.25rem) !important;'),
    // With Chat scrollbar on these two are left out, so Hermes' own thin scrollbar shows again under the pointer.
    ...(v.chatScrollbar ? [] : [rule(["[data-slot='aui_thread-viewport']"], 'scrollbar-width: none;'),
      rule(["[data-slot='aui_thread-viewport']::-webkit-scrollbar"], 'display: none;')]),
    rule(['[data-chat-surface]'], `border-inline-start: 1px solid color-mix(in srgb, ${fg} 12%, transparent) !important;`),
    rule(["[data-slot='tooltip-content'][style*='text-align: right']"], 'text-align: left !important;'),
  ],
  // A family may hand the corners back to Hermes' tokens (--rt-menu-radius / --rt-menu-row-radius, theme-css.js clarity).
  // Menus follow the Mac's own: a 1rem corner and one faint hairline (a second 1px ring in the shadow, both in the full border color, read as a thick bright frame).
  menusDialogs: ({ rule, dark, fg }) => [
    rule([''], `--cs-shadow-menu: 0 2px 4px -1px rgb(0 0 0 / 0.08);
  --cs-shadow-dialog: 0 8px 16px 0 rgb(0 0 0 / 0.07), 0 2px 6px 0 rgb(0 0 0 / 0.05), 0 0 0 1px var(--dt-border);
  --cs-row-mix: 30%;`),
    `${dark} {
  --cs-row-mix: 23.5%;
  --cs-shadow-menu: 0 2px 4px -1px rgb(0 0 0 / 0.2);
  --cs-shadow-dialog: 0 8px 16px 0 rgb(0 0 0 / 0.35), 0 2px 8px 0 rgb(0 0 0 / 0.2), 0 0 0 1px var(--dt-border);
}`,
    rule(["[data-slot='dialog-overlay']"], 'background: rgb(0 0 0 / 0.3);'),
    `${dark} [data-slot='dialog-overlay'] { background: rgb(0 0 0 / 0.5); }`,
    rule(["[data-slot='dialog-content']"], `border-radius: 0.75rem;
  border: 1px solid var(--dt-border);
  box-shadow: var(--cs-shadow-dialog);`),
    rule(["[data-slot='dropdown-menu-content']", "[data-slot='dropdown-menu-sub-content']", "[data-slot='context-menu-content']",
      "[data-slot='context-menu-sub-content']", "[data-slot='select-content']", "[data-slot='popover-content']", "[data-slot='command']"], `border-radius: var(--rt-menu-radius, 1rem);
  border: 1px solid color-mix(in srgb, ${fg} 14%, transparent);
  box-shadow: var(--cs-shadow-menu);`),
    // The ⌘K window and the session picker draw their own box around the list: that box takes the corner and hairline, the list inside has none (two frames, the square one showing past the round one).
    rule(["[role='dialog']:not([data-slot]):has(> [data-slot='command'])"], `border-radius: var(--rt-menu-radius, 1rem);
  border: 1px solid color-mix(in srgb, ${fg} 14%, transparent);`),
    rule(["[role='dialog']:not([data-slot]) > [data-slot='command']"], 'border-radius: 0; border: 0; box-shadow: none;'),
    // Row corner: concentric with the menu's would be 11px (16 - 1 border - 4 padding); one less, so a 24px row is not a pill.
    rule(["[data-slot='dropdown-menu-item']", "[data-slot='dropdown-menu-checkbox-item']", "[data-slot='dropdown-menu-radio-item']", "[data-slot='dropdown-menu-sub-trigger']",
      "[data-slot='context-menu-item']", "[data-slot='context-menu-checkbox-item']", "[data-slot='context-menu-sub-trigger']", "[data-slot='select-item']", "[data-slot='command-item']"], 'border-radius: var(--rt-menu-row-radius, 0.625rem);'),
    // The row under the pointer or keys: Hermes' fill (a faint step, ~1.02-1.3:1 from its neighbour) is lifted to the match color (--ui-accent) at 23.5% dark / 30% light over the list,
    // ≥1.4:1 from the neighbour row with the text still ≥4.5:1 (Slate dark caps the dark step); the match letters on that row move 75% to the text color so they still read on their own tint
    // (Slate dark: 30% gave 4.48:1, 25% gives 4.50:1; Hermes' medium weight still sets them apart).
    rule([":is([data-slot='command-item'][data-selected='true'], :is([data-slot^='dropdown-menu-'], [data-slot^='context-menu-'], [data-slot='select-item']):not([data-variant='destructive']):is([data-highlighted], [data-state='open'][data-slot$='sub-trigger']))"],
      'background-color: color-mix(in srgb, var(--ui-accent) var(--cs-row-mix), transparent);'),
    rule([":is([data-slot='command-item'][data-selected='true'], [data-highlighted]) mark"], `color: color-mix(in srgb, var(--ui-accent) 25%, ${fg});`),
    rule(["[data-slot='tooltip-content']"], 'border-radius: 0.5rem;'),
    // The bubble of a message line keeps its text on one line, cut with an ellipsis at Hermes' own width (Hermes wraps it to two lines there), so it covers less of the chat.
    // It lives with the bubble's other rule, not in Sidebar and edges: with that switch off the bubble was back on two lines.
    rule(["[data-slot='tooltip-content'][style*='text-align: right'] [data-slot='tooltip-label']"], 'white-space: nowrap; overflow: hidden; text-overflow: ellipsis;'),
    // The Settings window (and Command Center, the other window with a left list) follows the menus: frame as a dialog, rows of the left list as the sidebar's, controls a step less.
    // Reading Theme's own page keeps its corners.
    rule(["[data-glass-raised]:has([data-tour='overlay-nav'])"], 'border-radius: 0.75rem;'),
    rule(["[data-tour='overlay-nav'] button.row-hover"], 'border-radius: 0.5rem;'),
    rule(["[data-glass-raised]:has([data-tour='overlay-nav']) :is([data-slot='select-trigger'], [data-slot='input'], [data-slot='textarea'], [data-slot='button']):not(.rt-panel *)"], 'border-radius: 0.375rem;'),
  ],
};

const css = (scope, value, colours, {portal = false} = {}) => {
  if (typeof scope !== 'string' || !scope.trim()) return '';
  const S = scope.includes(',') ? `:is(${scope})` : scope;
  const v = normalize(value);
  const ctx = {
    // '' targets the scope root itself (where the earlier plugin used :root).
    rule: (selectors, body) => `${selectors.map(s => s ? `${S} ${s}` : S).join(',\n')} {\n  ${body}\n}`,
    dark: `:is(:is(${scope}).dark, .dark :is(${scope}))`,
    fg: colour(colours, 'text', 'var(--theme-foreground, currentColor)'),
    fgStrong: colour(colours, 'text', 'var(--color-foreground)'),
    muted: colour(colours, 'muted', 'var(--color-muted-foreground)'),
    v, portal,
  };
  return groups.filter(g => v[g.key] && rules[g.key]).map(g => rules[g.key](ctx).join('\n')).join('\n');
};

// Features 13, 15, 18 and 5a need the DOM. Only neutral data-cs-* markers are set here; css() decides
// whether they change anything. attach() skips the parts whose option is off (see its options argument);
// the panel starts the helpers afresh when a Layout save changes one of those options.
const MARKERS = ['data-cs-auto-prompt', 'data-cs-auto-root', 'data-cs-broken-image', 'data-cs-code-fade', 'data-cs-code-expandable', 'data-cs-code-fits'];
const FITS = 'data-cs-code-fits';
const AUTO = 'What do you see in this image?';
const THUMB = "span[class~='group/image'] > button > img";
const CARD_SLOT = "[data-slot='code-card']", CARD = `[data-chat-surface] ${CARD_SLOT}`;
const CLOSED = ":scope > div > button[aria-expanded='false']";
const CLAMP = '--rt-clamp-width', CLAMP_H = '--rt-clamp-height', CODE_W = '--rt-code-width';
// Typing must not trigger a sweep on every key.
// Same composer skip in layout.mjs, color-extras.mjs and table-code.mjs (tests/composer-skip.test.mjs keeps them equal).
// The plugin's own setting sheets (panel/apply.js): a Save of wrap, padding or a Hermes theme's code size rewrites only these.
const SETTING_SHEETS = ['duzen', 'current-type', 'default-width', 'chat-scale'].map(s => 'okuma-temasi-' + s);
const SKIP = "[data-slot='composer-dock'], [data-slot='composer-rich-input'], [data-slot='composer-input'], textarea, [contenteditable]:not([contenteditable='false'])";

// options(): the applied Layout switches, read at each sweep. A part of the sweep runs only while the option that shows its result is on:
// Small images (the auto-prompt marks), Rounded and roomy (the code fade), Message bubble (the bubble tools and the clamp width).
// The code-card width stays: Typography's line width uses it too; it reads nothing for a reply with fewer than two code cards.
// Without options (a caller that passes none) every part runs.
const attach = (doc, insert, options, state, warn) => {
  const win = doc?.defaultView;
  if (!win?.MutationObserver || !doc.body) return () => {};
  const on = key => { const v = typeof options === 'function' ? options() : null; return !v || v[key] !== false; };
  const hideHolder = img => img.closest("span[class~='group/image']")?.setAttribute('data-cs-broken-image', '');
  // Long threads: leave remote rows in Hermes' hands. An observer serves every
  // viewport without reading coordinates or walking the transcript on scroll.
  let toolObserver;
  const scrolling = new Map();
  // Throttle the browser's intersection checks as well as our DOM writes.
  // Both delays run in parallel. Keyboard and pointer activation bypass both.
  const scrollDelay = 80;
  // The first history window itself can contain dozens of offscreen rows.
  const eagerLimit = 24, events = ['focusin','focusout','pointerover'];
  const longThreads = new WeakSet(), watched = new WeakSet(), nearby = new WeakSet(), mounted = new WeakMap();
  const placeTools = row => {
    const time = row.querySelector(':scope > time'), old = row.querySelector(`:scope > [${TOOLS}]`);
    // A time drawn after the tools were placed: the tools move behind it. In place already, nothing is touched (a move would wake the observer again).
    if (old) { mounted.set(row, old); if (time && time.nextElementSibling !== old) time.after(old); return; }
    const box = doc.createElement('span');
    box.setAttribute(TOOLS, ''); box.setAttribute('style', 'display:none');
    // Static markup: labels and icon paths are constants of this module.
    box.innerHTML = bubbleTools.map(b => `<button type="button" data-rt-bubble-tool="${b.tool}" aria-label="${uiText(b.label)}" title="${uiText(b.label)}">${svg(b.paths)}</button>`).join('');
    mounted.set(row, box);
    if (time) time.after(box); else row.prepend(box);
  };
  const dropTools = row => {
    mounted.get(row)?.remove();
    mounted.delete(row);
  };
  const activation = e => {
    const row = e.target.closest?.("[data-slot='aui_user-bubble-actions']")?.querySelector(ROW);
    if (!row || !watched.has(row) || !row.closest(rtSurface) || !on('messageBubble')) return;
    if (e.type === 'focusout') {
      if (!nearby.has(row) && !row.contains(e.relatedTarget)) dropTools(row);
    } else placeTools(row);
  };
  // Coalesce changes during fast scrolling. Rows that cross the whole viewport
  // before scrolling settles never allocate buttons or trigger another layout.
  const syncTools = row => {
    if (nearby.has(row) && row.isConnected && row.closest(rtSurface) && row.matches(ROW)) {
      if (on('messageBubble')) placeTools(row);
    } else if (mounted.has(row) && !row.contains(doc.activeElement)) dropTools(row);
  };
  const onScroll = e => {
    const surface = e.target.closest?.(rtSurface);
    if (!surface) return;
    const batch = scrolling.get(surface) || {rows:new Set()};
    scrolling.set(surface, batch);
    win.clearTimeout(batch.timer);
    batch.timer = win.setTimeout(() => {
      scrolling.delete(surface);
      for (const row of batch.rows) if (row.closest(rtSurface) === surface) syncTools(row);
    }, scrollDelay);
  };
  const startToolObserver = () => {
    toolObserver = new win.IntersectionObserver(entries => {
      if (stopped) return;
      for (const {target:row, isIntersecting} of entries) {
        const batch = scrolling.get(row.closest(rtSurface));
        if (isIntersecting) nearby.add(row);
        else {
          nearby.delete(row);
          batch?.rows.delete(row);
          if (!mounted.has(row)) continue;
        }
        if (batch) batch.rows.add(row);
        else syncTools(row);
      }
    }, {rootMargin:'400px 0px', delay:scrollDelay});
    doc.addEventListener('scroll', onScroll, {capture:true, passive:true});
    for (const event of events) doc.addEventListener(event, activation, true);
  };
  const sweep = (scope, streamed, siblings) => {
    const findAll = selector => siblings
      ? siblings.flatMap(group => [...group.querySelectorAll(selector)])
      : scope.querySelectorAll(selector);
    const images = on('smallImages'), roomy = on('roundedRoomy'), bubbles = on('messageBubble');
    if (images) findAll('.composer-human-message').forEach(el => {
      // Hidden only beside an image (Hermes adds this text only with one); a changed text or a gone image takes the mark off again.
      const root = el.closest("[data-slot='aui_user-message-root']"), image = s => Boolean(s?.querySelector("[data-slot='aui_directive-image']"));
      const auto = (el.textContent || '').trim() === AUTO && (image(root?.previousElementSibling) || image(root?.nextElementSibling));
      el.toggleAttribute('data-cs-auto-prompt', auto);
      root?.toggleAttribute('data-cs-auto-root', auto && image(root.nextElementSibling));
    });
    // All cards are read first, then marked: a mark set between two reads made the next read lay the page out again.
    const scrollers = [], cardsInScope = findAll(CARD);
    const allCards = Array.prototype.filter.call(cardsInScope, card => turns.measureNow(card, true));
    // Mark the card during the existing sweep. A descendant :has(:hover) invalidates
    // styles throughout long transcripts as code passes under a stationary pointer.
    const expandable = new Set();
    if (roomy) allCards.forEach(card => card.querySelectorAll("[class*='overflow-y-auto']").forEach(scroller => {
      const closed = scroller.parentElement?.querySelector(CLOSED);
      // Hermes shows its arrow past 121px; a closed card whose code all shows (Rounded and roomy's 15 lines) gets no fade and no arrow.
      const fits = Boolean(closed) && scroller.scrollHeight <= scroller.clientHeight + 1;
      if (closed && !fits) expandable.add(card);
      scrollers.push([scroller, closed, fits]);
    }));
    if (roomy) for (const card of allCards) card.toggleAttribute('data-cs-code-expandable', expandable.has(card));
    for (const [scroller, closed, fits] of scrollers) {
      if (closed && closed.hasAttribute(FITS) !== fits) closed.toggleAttribute(FITS, fits);
      scroller.toggleAttribute('data-cs-code-fade', Boolean(closed) && !fits);
    }
    if (bubbles) {
      const rows = findAll(ROW);
      const surface = rows.length && scope.closest(rtSurface);
      // Backfill can arrive one group per mutation. The list length is a
      // cheap hint even when this sweep only sees a single user row.
      if (surface && win.IntersectionObserver && !longThreads.has(surface) &&
          (rows.length > eagerLimit || scope.closest(rtThreadContent)?.childElementCount > eagerLimit)) {
        longThreads.add(surface);
        if (!toolObserver) startToolObserver();
      }
      // New turns in a long transcript often arrive one at a time.
      const long = surface && longThreads.has(surface);
      for (const row of rows) {
        if (!toolObserver || (!long && !watched.has(row))) placeTools(row);
        else if (!watched.has(row)) {
          watched.add(row);
          toolObserver.observe(row);
        } else if (nearby.has(row) || mounted.has(row)) {
          const batch = scrolling.get(surface);
          if (batch) batch.rows.add(row);
          else placeTools(row);
        }
      }
    }
    // --rt-clamp-width: the widest line in view of a clamped bubble plus the bubble's own padding. Measured once per text, column width and font.
    // shortcut: a bubble with a code fence is left alone (the fence is a full-width block); measure it too if such bubbles look too wide.
    if (bubbles) findAll(".composer-human-message .sticky-human-clamp[data-clamped='true']").forEach(clamp => {
      if (!turns.measureNow(clamp)) return;
      const bubble = clamp.closest('.composer-human-message'), root = bubble.closest("[data-slot='aui_user-message-root']") || bubble;
      const cs = win.getComputedStyle(bubble), key = [clamp.textContent, root.clientWidth, cs.fontSize, cs.fontFamily].join('|');
      if (clampKeys.get(bubble) === key) return;
      clampKeys.set(bubble, key);
      bubble.style.removeProperty(CLAMP); bubble.style.removeProperty(CLAMP_H);
      if (clamp.querySelector("[data-slot='aui_user-fence']")) return;
      const box = clamp.getBoundingClientRect(), range = doc.createRange(), walker = doc.createTreeWalker(clamp, 4);
      let left = Infinity, right = -Infinity, bottom = -Infinity;
      while (walker.nextNode()) {
        range.selectNodeContents(walker.currentNode);
        // Only lines wholly in view: the sliver of the next line is not read.
        for (const r of range.getClientRects()) {
          if (!r.width || r.bottom > box.bottom + 1) continue;
          left = Math.min(left, r.left); right = Math.max(right, r.right); bottom = Math.max(bottom, r.bottom);
        }
      }
      if (right > left) bubble.style.setProperty(CLAMP, Math.ceil(right - left + bubble.getBoundingClientRect().width - box.width) + 'px');
      // Whole empty lines below the last line that is wholly in view come off the clamp's height (Hermes' clamp ends a sliver into the next line).
      const line = parseFloat(win.getComputedStyle(clamp).lineHeight);
      const empty = Math.floor((box.bottom - bottom) / line), kept = box.height - empty * line;
      if (empty >= 1 && kept >= line) bubble.style.setProperty(CLAMP_H, kept.toFixed(2) + 'px');
    });
    // --rt-code-width: the widest code card of a reply. Measured once per set of cards, column width, code style and setting sheets.
    // While a reply streams its sweeps come at most four a second (rtSweeps.STREAM_GAP), and one follows the last token.
    const replies = new Map();
    if (!cardsInScope.length && scope.matches('.aui-md')) replies.set(scope, []);
    allCards.forEach(card => {
      const md = card.closest('.aui-md');
      if (!md || !md.closest(rtSurface)) return;
      if (!replies.has(md)) replies.set(md, []);
      replies.get(md).push(card);
    });
    // Reset, measure and publish across the whole batch. Publishing one reply's
    // minimum before reading its neighbour would force another layout per reply.
    if (!replies.size) return;
    const measurements = [];
    // Reuse this sweep's full text, even when the previous widest card shrank.
    const source = (card, full) => {
      const text = card.querySelector('pre')?.textContent || '';
      return {card, text, rest: full.replace(text, '')};
    };
    replies.forEach((cards, md) => {
      // The first card's code font, wrap and padding: a look switch (a Save of code size or padding on a Readmorph theme) changes these and nothing else in the key.
      const style = c => { const pre = win.getComputedStyle(c.querySelector('pre code') || c.querySelector('pre') || c), box = win.getComputedStyle(c); return [pre.fontSize, pre.fontFamily, pre.whiteSpace, box.paddingLeft, box.paddingRight]; };
      // Single cards have no shared width. Keep no per-reply entry for them.
      if (cards.length < 2) {
        codeKeys.delete(md);
        if (md.style.getPropertyValue(CODE_W)) md.style.removeProperty(CODE_W);
        return;
      }
      const frame = [sheetGen, md.clientWidth, ...style(cards[0])].join('|');
      // Keep card boundaries: streamed source may itself contain the separator.
      const texts = cards.map(c => c.textContent || ''), was = codeKeys.get(md);
      if (was?.frame === frame && was.texts.length === texts.length && texts.every((s,i) => s === was.texts[i])) return;
      // Streamed into the widest card (its code only appended, the rest of the card and every style unchanged since it was measured): the width
      // it set is still the floor, so the cards are read as they stand. Taking the width off to read them laid the whole chat out twice more per step.
      // Any other trigger (resize, html style, a setting sheet, a header change) takes the width off and measures afresh.
      const index = streamed === true && was?.gen === styleGen && was.frame === frame ? cards.indexOf(was.card) : -1;
      const candidate = index < 0 ? null : source(was.card, texts[index]);
      const kept = candidate && candidate.text.startsWith(was.text) && candidate.rest === was.rest;
      measurements.push({md, cards, texts, frame, candidate, floor:kept ? was.card : null});
    });
    for (const {md, floor} of measurements) if (!floor) md.style.removeProperty(CODE_W);
    for (const item of measurements) {
      const {md, cards, texts, frame, floor} = item;
      let card = floor, width = floor ? floor.getBoundingClientRect().width : 0;
      for (const c of cards) { if (c === floor) continue; const w = c.getBoundingClientRect().width; if (w > width) { width = w; card = c; } }
      const widest = !card ? {card, text:'', rest:''} : item.candidate?.card === card ? item.candidate : source(card, texts[cards.indexOf(card)]);
      codeKeys.set(md, { texts, frame, gen: styleGen, ...widest });
      item.width = Math.ceil(width) + 'px';
    }
    for (const {md, width} of measurements) if (md.style.getPropertyValue(CODE_W) !== width) md.style.setProperty(CODE_W, width);
  };
  // Bumped by any change to <head> (style sheets: settings, looks, theme), to html's attributes (chat text scale, theme, color mode) and by a font load.
  let styleGen = 0, sheetGen = 0;
  const clampKeys = new WeakMap(), codeKeys = new WeakMap();
  const turns = rtMeasureTurns(win, sweep, {batchGroups:true});
  const scans = rtSweeps(doc, SKIP, sweep, (el, r) => {
    // Shared widths depend on all cards, but ordinary text and table updates
    // outside cards cannot change the set of cards or their code.
    if (r.type !== 'childList' || el.closest(CARD_SLOT)) return false;
    for (const nodes of [r.addedNodes, r.removedNodes]) for (const node of nodes)
      if (node.nodeType === 1 && (node.matches(CARD_SLOT) || node.querySelector(CARD_SLOT))) return false;
    return true;
  }, true);
  // Hermes replaces the prompt and its sibling attachments with a contents
  // form. Only mirror already decoded thumbnails removed from that same turn.
  // A canvas keeps blob previews alive without re-fetching or editing the draft.
  const keepEditImages = (pair, row) => {
    const form = pair.querySelector(':scope > .contents');
    if (!form || form.querySelector('[data-cs-edit-images]') || !form.querySelector(EDIT)) return;
    const strip = doc.createElement('div');
    strip.setAttribute('data-cs-edit-images', '');
    strip.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;pointer-events:none';
    for (const img of row.querySelectorAll(THUMB)) {
      if (!img.complete || !img.naturalWidth || !img.naturalHeight) continue;
      const canvas = doc.createElement('canvas'), ctx = canvas.getContext('2d');
      if (!ctx) continue;
      canvas.width = canvas.height = 128;
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      ctx.drawImage(img, (img.naturalWidth-side)/2, (img.naturalHeight-side)/2, side, side, 0, 0, 128, 128);
      if (img.classList.contains('border')) canvas.className = 'border border-(--ui-stroke-tertiary)';
      canvas.style.cssText = 'flex:none;width:64px;height:64px;border-radius:var(--rt-card-radius,12px)';
      canvas.setAttribute('role','img');
      if (img.alt) canvas.setAttribute('aria-label',img.alt);
      strip.append(canvas);
    }
    if (strip.childElementCount) form.prepend(strip);
  };
  const mo = new win.MutationObserver(records => { for (const r of records) {
    if (r.type === 'childList' && r.removedNodes.length && r.target.classList?.contains('composer-human-ai-pair-container') &&
        doc.documentElement.dataset.shell === 'portal' && on('smallImages') && r.target.closest(rtSurface)) {
      for (const node of r.removedNodes) if (node.matches?.('div.mb-2.flex-wrap')) keepEditImages(r.target, node);
    }
    // html's attributes re-written with the same value (Hermes does so with its theme while a session runs) change nothing.
    if (r.target === doc.documentElement && r.type === 'attributes' && r.oldValue === r.target.getAttribute(r.attributeName)) continue;
    if (r.target === doc.documentElement && r.attributeName === 'style') { styleGen++; scans.all(); }
    else if (r.target === doc.documentElement || doc.head?.contains(r.target)) {
      styleGen++;
      // A setting sheet rewritten by a Save, or a look switch that leaves html's style as it was (a Save of code size on a Readmorph theme), starts no other sweep.
      const own = [r.target, ...r.addedNodes, ...r.removedNodes].some(n => SETTING_SHEETS.includes(n.id));
      if (own) sheetGen++;
      if (own || r.attributeName === 'data-hermes-theme') scans.all();
    }
    else scans.change(r);
  }});
  // error does not bubble; listen in the capture phase.
  const onError = e => { const t = e.target; if (t instanceof win.HTMLImageElement && t.closest(rtSurface) && t.matches(THUMB)) hideHolder(t); };
  doc.addEventListener('error', onError, true);
  // The whole message as Hermes holds it (the text prop of the React node that drew it); failing that, the text as drawn, which also has a clamped bubble's hidden lines.
  const bubbleText = bubble => {
    const el = bubble.querySelector("[data-slot='aui_user-message-text']") || bubble, key = Object.keys(el).find(k => k.startsWith('__reactFiber$'));
    for (let f = key && el[key], i = 0; f && i < 4; f = f.return, i++) if (typeof f.memoizedProps?.text === 'string' && f.memoizedProps.text) return f.memoizedProps.text;
    return el.innerText ?? el.textContent ?? '';
  };
  const copiedTimers = new Map();
  let stopped = false;
  const copyBubble = (button, bubble) => {
    const text = bubbleText(bubble), clipboard = win.navigator?.clipboard;
    if (!text || !clipboard) return;
    const show = (name, copied) => { button.innerHTML = svg(ICONS[name]); button.toggleAttribute('data-copied', copied); };
    // A refused clipboard leaves the button as it was.
    Promise.resolve(clipboard.writeText(text)).then(() => {
      if (stopped || !button.isConnected) return;
      show('check', true);
      win.clearTimeout(copiedTimers.get(button));
      copiedTimers.set(button, win.setTimeout(() => {
        copiedTimers.delete(button); show('copy', false);
      }, 1500));
    }, () => {});
  };
  // Hermes opens a message that was only a pasted-text chip for edit with an empty box (its edit draws typed text only). The box is filled here with the pasted text,
  // read from the file the chip names. The chips are read at the press: the bubble is gone once the edit is open.
  // Never insert a partial paste or expose a path, content or host error in a notification.
  // A chip is display data. Only Desktop can resolve the local user's home;
  // never pass a home prefix from the message to the filesystem bridge.
  const pasteHome = () => {
    const owner = state?.focusedSessionOwner?.get?.(), profile = state?.profile?.get?.();
    const connection = state?.connectionId?.get?.();
    if (owner?.connectionId !== 'local' || (connection !== null && connection !== 'local') ||
        !profile || owner.profile !== profile || !/^[\w-]+$/.test(profile)) return null;
    return profile === 'default' ? '.hermes' : `.hermes/profiles/${profile}`;
  };
  const pastePath = (id, home) => {
    const path = id.replaceAll('\\', '/');
    if (/[\x00-\x1f]/.test(path) || path.includes('//') || /(?:^|\/)\.{1,2}(?:\/|$)/.test(path)) return false;
    const parts = path.split('/');
    const name = parts.pop(), folder = parts.length ? parts.pop() : 'composer-pastes';
    if (!/^pasted_content_[\w-]+\.txt$/.test(name) || !['composer-pastes','attachments'].includes(folder)) return false;
    const root = parts.join('/'), absolute = /^(?:[A-Za-z]:)?\//.test(path);
    if (absolute ? !root.endsWith('/' + home) : parts.length && root !== home && root !== '~/' + home) return false;
    return {local:`~/${home}/${folder}/${name}`, expected:absolute ? path : null};
  };
  let fillRun = 0, editFrame = 0;
  const fillEdit = bubble => {
    win.cancelAnimationFrame(editFrame);
    const surface = bubble.closest(rtSurface);
    const run = ++fillRun, chips = [...bubble.querySelectorAll("[data-slot='aui_directive-chip'][data-directive-id]")];
    // Accept legacy untyped chips only as a set, never mixed with typed references.
    if (!chips.length || !(chips.every(c => c.dataset.ref === 'file') || chips.every(c => !c.hasAttribute('data-ref')))) return;
    const read = win.hermesDesktop?.readFileText;
    const home = pasteHome(), paths = home && chips.map(c => pastePath(c.dataset.directiveId, home));
    if (!paths || !paths.every(Boolean)) return;
    // Hermes reuses the surface across chats, but replaces the user row inside a stable turn.
    const turn = bubble.closest(rtMessageGroup), scope = turn || surface, anchor = surface.dataset.sessionAnchor;
    const editor = "[data-slot='aui_edit-composer-root'] [role='textbox']";
    const owns = box => turn && pasteHome() === home && turn.isConnected && surface.dataset.sessionAnchor === anchor && box.closest(rtMessageGroup) === turn &&
      box.closest(rtSurface) === surface && doc.activeElement === box && box.matches(editor);
    const readText = () => typeof insert !== 'function' || typeof read !== 'function' ? Promise.resolve('') : Promise.all(paths.map(async ({local, expected}) => {
      const file = await read(local);
      return expected && file?.path?.replaceAll('\\','/') !== expected ? null : file;
    }))
      .then(files => files.every(f => typeof f?.text === 'string' && f.text.trim() && !f.truncated) ? files.map(f => f.text).join('\n\n') : '', () => '');
    let tries = 60;
    const step = () => {
      if (run !== fillRun || !scope.isConnected) return;
      const box = doc.activeElement;
      // Inserted text goes to the composer Hermes last focused: wait until that is the edit box, or the text would land in the main one.
      if (!box?.matches(editor)) { if (tries--) editFrame = win.requestAnimationFrame(step); return; }
      const empty = () => run === fillRun && owns(box) && !box.textContent;
      if (!empty()) return;
      readText().then(async value => {
        if (!empty()) return;
        if (value) {
          try { if (await insert(value) !== false) return; } catch { /* rejected by the host */ }
        }
        if (empty()) warn?.(uiText('Could not restore pasted text. Paste it again.'));
      }).catch(() => {});
    };
    editFrame = win.requestAnimationFrame(step);
  };
  const onClick = e => {
    if (!e.target.closest?.(rtSurface)) return;
    const t = e.target, tool = t?.closest?.(`[${TOOLS}] [data-rt-bubble-tool]`);
    if (tool) {
      e.preventDefault(); e.stopPropagation();
      const bubble = tool.closest('[data-context-menu-skip]')?.querySelector('.composer-human-message');
      const kind = tool.getAttribute('data-rt-bubble-tool');
      if (bubble && kind === 'copy') copyBubble(tool, bubble);
      // Hermes' own edit, opened the way a press on the bubble opens it (pointerdown tells the thread, click opens; a selection would cancel it).
      // pointerType mouse: any other press starts the long-press timer of Hermes' context menu, which opens 700 ms later and closes the edit.
      if (bubble && kind === 'edit') {
        win.getSelection?.()?.removeAllRanges?.();
        bubble.dispatchEvent(new win.PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'mouse' }));
        bubble.click();
      }
      return;
    }
    // Every way into Hermes' edit is a click on the bubble (the press, Enter on it, the pencil above).
    const pressed = t?.closest?.('button.composer-human-message');
    if (pressed) fillEdit(pressed);
    // A click anywhere on the code of a closed card opens it, as its arrow does. Not while text is selected (a drag that ends there),
    // not on a button or a link. The fade is drawn only with Rounded and roomy on, so the computed mask says whether the switch is on.
    const scroller = t?.closest?.('[data-cs-code-fade]');
    if (!scroller || e.button || t.closest('button, a') || win.getSelection?.()?.isCollapsed === false) return;
    const cs = win.getComputedStyle(scroller);
    if ((cs.maskImage || cs.webkitMaskImage || 'none') === 'none') return;
    scroller.parentElement?.querySelector(CLOSED)?.click();
  };
  doc.addEventListener('click', onClick, true);
  // Images that broke before the plugin loaded.
  doc.querySelectorAll(`${rtSurface} ${THUMB}`).forEach(img => { if (img.getAttribute('src') && img.complete && img.naturalWidth === 0) hideHolder(img); });
  doc.querySelectorAll(rtSurface).forEach(surface => sweep(surface, false));
  mo.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-expanded', 'data-clamped'] });
  // Hermes writes the chat text scale (--chat-text-scale) into html's style: measure again when it changes. One observer, so undo's disconnect drops this too.
  if (doc.documentElement) mo.observe(doc.documentElement, { attributes: true, attributeOldValue: true });
  if (doc.head) mo.observe(doc.head, { childList: true, subtree: true, characterData: true, attributes: true });
  // A font that finishes loading changes widths with no mutation; the next streamed sweep must measure afresh.
  const fontsLoaded = () => { styleGen++; };
  doc.fonts?.addEventListener?.('loadingdone', fontsLoaded);
  win.addEventListener?.('resize', scans.all);
  return () => {
    stopped = true;
    ++fillRun;
    win.cancelAnimationFrame(editFrame);
    for (const timer of copiedTimers.values()) win.clearTimeout(timer);
    copiedTimers.clear();
    mo.disconnect();
    turns.stop();
    if (toolObserver) {
      toolObserver.disconnect();
      for (const batch of scrolling.values()) win.clearTimeout(batch.timer);
      scrolling.clear();
      doc.removeEventListener('scroll', onScroll, true);
      for (const event of events) doc.removeEventListener(event, activation, true);
    }
    win.removeEventListener?.('resize', scans.all);
    doc.fonts?.removeEventListener?.('loadingdone', fontsLoaded);
    doc.querySelectorAll(`${rtSurface} .composer-human-message[style*='--rt-clamp-']`).forEach(el => { el.style.removeProperty(CLAMP); el.style.removeProperty(CLAMP_H); rtDropEmpty(el, 'style'); });
    doc.querySelectorAll(`${rtSurface} .aui-md[style*='${CODE_W}']`).forEach(el => { el.style.removeProperty(CODE_W); rtDropEmpty(el, 'style'); });
    doc.removeEventListener('error', onError, true);
    doc.removeEventListener('click', onClick, true);
    doc.querySelectorAll(`${rtSurface} [${TOOLS}]`).forEach(el => el.remove());
    doc.querySelectorAll(`${rtSurface} [data-cs-edit-images]`).forEach(el => el.remove());
    scans.stop();
    for (const name of MARKERS) doc.querySelectorAll(`${rtSurface} [${name}]`).forEach(el => el.removeAttribute(name));
  };
};

const duzen = Object.freeze({ groups: Object.freeze(groups), defaults, normalize, css, attach, portalSurface: PORTAL_SURFACE });

return duzen;
})();
