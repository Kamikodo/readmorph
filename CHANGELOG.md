# Changelog

## Unreleased (local build on top of 1.3.1)

Clarity, the theme added in 1.3.1, is now named **Kamikodo**; this section uses the new name throughout. The newest changes come first. Most change what you see without a new setting, so read the "Who sees a change" lines.

**Sidebar and status bar, finer (latest local build).** With Unified sidebar, the chat list runs to the window's bottom edge, its ground and edge included; Notifications and Settings sit at its foot (Settings last, 12px from the edge), and the status bar keeps its place on the right without reaching over the list. New chat, the list header's buttons, the navigation rows and the foot draw 14px thin-line icons (the header's and foot's with Line icons on). The status readouts are 11px with 12px icons.

**Navigation under New chat.** With Unified sidebar, Agents, Hermes Market, Library, Routines, Connections and Search sit right under New chat, above the Agents list, in the same column and keyboard order. As before they show while an agent card is open (Hermes offers plugins no place in the sidebar otherwise); with every card folded the drawer at the window edge is the way in.

**Less style work while a session runs.** Hermes re-applies the same theme every few seconds while an agent works. Readmorph used to answer each time by rebuilding one of its style sheets (which restyles the whole window), re-checking every chat and re-marking bold labels. Unchanged values now cost nothing; real theme changes work as before.

**Settings, minimal tabs.** Every setting, preset, saved theme and preference stays as it was.

- **One layout in every tab.** Section titles (Reading, Code, Style, Chat list, App layout, My themes) and resets that say what they reset: Reset typography, Reset chat, Reset sidebar.
- **Preview.** A short sample that follows what you are changing (code settings show code, a color shows where it is used); Full example shows the whole sample. The Sidebar tab previews the sidebar or the Overview header.
- **Themes.** Cards show the name, three of the theme's colors and a check on the selected one; Appearance reads System, Light, Dark; Import, Export and New theme are labelled.
- **Colors.** Role rows without hex values (the color editor shows and edits them); the lowest contrast on one line.
- **Sidebar.** Switches say what they show: Project counts, “Working” text, Filter summary (the same settings, on means shown).

**Unified sidebar without More.** Only with Unified sidebar on, in windows 1024px and wider.

- **No More row.** Every destination is a row: Agents, Hermes Market, Library, Routines, Connections and Search (Hermes' command palette, which also lists other plugins' pages). The chat list itself replaces Chats. Rows stay 28px with their icons.
- **Other plugins' own rows.** A plugin can show a row for its page in the same list (for example Profile); Readmorph draws it with the same look and only in this layout.
- **The old drawer no longer opens by itself.** It opens when you move to it with the keyboard (Tab), with Hermes' `[` key, and with Readmorph's shortcut and palette command; a mouse click, or focus the app moves into it after a click, does not open it. With every agent card closed (no rows), the window edge still opens it on hover. Narrower windows and Unified off keep Hermes' rail as before.

**V6.1 visual refinements.** Ten approved refinements. No setting, stored value or theme color changes.

- **Settings page layout (Redesigned interface).** Readmorph's settings page uses its own 1200px column, centred with equal space left and right (the panel no longer runs into the right margin). The page title "Readmorph" is 24px, weight 500, with 24px less space above it.
- **Theme cards.** Three compact columns: each card shows the theme's name inside it in the theme's heading color, with 8px gaps and 8px corners. Every theme, its colors and selection work as before.
- **Appearance.** The Themes tab shows an "Appearance" label on the left and the System / Light / Dark control (28px) on the right.
- **Preview.** The chat tab strip and the message box stay fixed while the reply scrolls between them, the same on all four chat previews, with no fade at the bottom. The Sidebar tab keeps its own sidebar preview.
- **Sidebar.** New chat uses the same 28px row height as the navigation rows (with a mouse; touch keeps Hermes' size). Selected rows keep their 6px corners, and the hierarchy and status indicators are unchanged.
- **Kamikodo: tool activity in the chat.** Tool calls, thinking headers, the live "working" line and "Worked for" are 13px; durations and counts are 12px; both follow your chat text size. Tool rows are 28px tall with 16px icons, and expanding a row works as before.
- **Kamikodo: secondary text.** Durations, counts and reply times are darker in dark mode too (about 6.8:1), as in light mode, while the Layout tab's Reply footer option is on.
- **Kamikodo: status bar.** Every item, including Running's timer, uses one 12px size with 16px icons; the bar stays 30px and every indicator and color stays.
- **Kamikodo: message box.** 12px inner padding, 28px round Send and Stop buttons with 16px icons, 28px buttons and pickers at 13px, and 8px between controls. Corners (12px) and the thin border are unchanged. The message box is 10px taller than before (the 12px padding).
- **Compact Overview.** The right panel's lists have 28px rows, 13px text, 12px section labels and 16px icons; the avatar's gloss and shadow and the count's tinted pill are gone. Links, status dots, counts and cards stay.

Not changed, with the reason:
- The message box has no resize handle in Hermes (the hatched area is the Floating Composer's move handle), so there is nothing to simplify.
- The project folder icon in the sidebar stays Hermes' 14px: Hermes sets it in code, with no setting a plugin can use.

**Design catalog, second round.** 74 more catalog items across the settings page, the sidebar and the chat. No setting is removed, no stored value or record format changes, and themes keep their colors. Each line says who sees the change.

Settings page (everyone who opens Readmorph's settings):

- **Tabs keep their names at every width.** Below about 420px the tab row scrolls sideways instead of turning into icons; the Enabled switch drops its caption below 620px. The in-between layout step (760 to 1100px) is gone: two columns above 760px, one column below.
- **Preview.** All four chat previews show the chat tab strip, so the sample starts at the same height on every tab. The sample message box shows +, the model and effort pickers and the microphone, as Hermes' does. Selection is shown as selected words in a sentence and the error color in a tool row; the "Open notes" chip is gone. Hold to compare keeps its grey fill while there is nothing to compare.
- **Reset.** A tab's reset is a small "Reset" text button (on Colors its full name is "Reset colors"); the round-arrow icon now means Restore defaults only.
- **Search settings.** Up and Down move through the results (a screen reader hears the chosen one) and Enter opens it. Rows are 32px.
- **Themes.** The chosen card has a 2px ring and no check mark. Import and Export sit in the My themes row (the separate "Theme files" heading is gone); the import review opens under that row. Delete shows only while one of your themes is open. Create (new theme) is a secondary button; Enter still creates.
- **Typography.** Number boxes are 76px with the unit inside. "Font appears available" is no longer shown; a note appears only when the font is not found. The 110% offer is one row: "110% is Hermes’ default size." and Use 110%. Code font, Code size and Ligatures are always visible under a "Code" label (no fold).
- **Colors.** Each role shows a square sample and its HEX value at the end of the row. "Lowest contrast" is a row like the others: the pair, "ratio · level" under it, and an Edit color button; the ratio turns red only below AA.
- **Color editor.** One top row reads "‹ Colors / Bold" with the role's reset at its end. Previous and Current are one split sample beside the HEX field. The color plane is taller (180px). The hue and opacity handles show the chosen color. The contrast line looks as on the Colors tab.
- **Layout.** Five groups instead of eight: Chat, Code & tables, Spacing, Shape (corners, borders, shadows), Scrollbar. "Menus & dialogs" moved to Chat and "Sidebar styling" to Scrollbar; every setting is still there. Each open group has one reset icon in its header; the reset icons beside single sliders and the "Reset spacing/border/shadow" buttons are gone (Reset by the tabs still resets the whole tab; resets wait for Save). "Chat scrollbar" stays visible and is dimmed with a reason while Sidebar styling is off. "Disable Codex style" is a "Codex style" switch (shown for looks that use it). Short answers has its own "Replies" label with "Applies now, no Save needed." The standing compatibility note is gone. Density and Corners choices no longer spill out of a narrow column.
- **Sidebar tab.** Four switches show a one-line hint under their name: Status colors, Unified sidebar, Compact Overview, Line icons. "Density" is now "Row height" and the last section is "App layout" (same settings, same stored values). The sidebar sample fits the preview (in the one-column layout it scrolls inside it) and follows the changes below; Compact Overview is drawn as the one row it is.

Sidebar (everyone with Customize sidebar on, Redesigned interface):

- **One left line.** Row fills start 16px in and icons and text 24px in; labels share one column. The "Chats" heading is 15px and its buttons 28px. The New chat shortcut is plain text without keycap boxes.
- **Counts and labels.** The Agents count and running-chat labels such as "3 subagents" are grey like other counts. The red spinner and the unread, needs-input and error colors are unchanged.
- **Connected (Status colors on).** In dark themes and in Midnight light, "Connected" and its dot use the unread green, which is readable as text. Other light themes keep Hermes' color, because that green would be too pale there.
- **Arrows.** The device and agent arrows behave like project arrows: closed points right, open points down.
- **Selected chat (Kamikodo).** The selected chat uses the same grey as the selected tab and rail item.

Unified sidebar (only with Unified sidebar on, windows 1024px and wider):

- **Navigation rows are 28px each** (140px for the five instead of 170px), and More shows a three-dot icon.
- **While the navigation rows are shown, the drawer no longer opens when the pointer touches the window edge.** It opens from More, by keyboard focus, with Hermes' own `[` key and with Readmorph's shortcut and palette command. When no row is shown (for example every agent card is closed, so there is no More row), the edge opens it on hover as before.
- **No repeats in the drawer.** While the navigation rows are visible, the drawer leaves out Agents, Hermes Market, Library and Routines; one with an alert dot stays. Chats, Profile, Connections and other plugins' pages always stay. Whenever the rows are not shown, the drawer is complete again.
- **Narrow windows.** Under 1024px only Hermes' rail shows; nothing is drawn twice.
- **Foot.** Notifications and Settings match the chat list's width at any sidebar width.

Chat (Kamikodo theme only; other themes are unchanged):

- **Line length for new choices.** Picking the Kamikodo card now sets reply text to 75 characters per line instead of the full column. A look you already saved or applied keeps its own width, including Max.
- **Lists.** List items sit closer together (0.25em), so a list reads as one block.
- **Corners (with the Layout tab's rounding options on).** Code cards and pictures 8px, the message box and the "/" list 12px, menus and popovers Hermes' own 8px with 4px rows. With an option off, the look is as before.
- **Message box.** The model and effort pickers are 13px in one ink; their arrow is no longer faded. A status line above the box (for example "Goal done") has a little space before it.
- **Readability.** In light mode, times and other reply details are darker (about 4.7:1). The focus ring on message action buttons stands 2px off the button. Timeline marks beside the chat are wider click targets.
- **Chat tab bar.** The tool buttons at the right of the tab bar have no resting fill; hover shows Hermes' fill as before.
- **Status bar.** Readouts are 12px, and the strip under the window is 30px instead of 36px.
- **High-contrast (forced colors) mode, all themes:** your own messages and code cards have a visible frame.

Not done, with the reason:

- **Text size 110% for Kamikodo (CH-02).** The size is Hermes' own setting and its default is already 110%; a smaller size is one you chose. Changing it would overwrite your choice.
- **"Worked for …" line spacing (AG-03), selected-chat fill 7px short (NAV-15).** Hermes offers no setting for these that would not also change other parts of the app.
- **Partly done:** the message box placeholder size and + icon (CM-01), the status line's height (AG-02), the device arrow's last 3px (NAV-09), and "Connected" in seven light themes (NAV-04), each for the same reason.

**One design system for the settings page.** The settings page is redrawn on one set of sizes. No setting is added or removed, no stored value changes, and every theme keeps its colors. Who sees a change: everyone who opens Readmorph's settings; outside the settings page only the sidebar's section labels change (below).

- **One top row.** The five tabs sit at the left, as wide as their names, with Search, Restore defaults and the Enabled switch at the right of the same row. The separate strip above the tabs is gone, and so is one of its two lines. "Designed by Kamikodo" moved to the footer, left of Discard and Save.
- **No repeated title.** The large tab name under the tabs (for example "Typography" under the chosen Typography tab) is no longer drawn; a screen reader still finds it as the category's heading. The row keeps the category's reset (and Themes' appearance mode) at the right.
- **One left edge, one right edge.** In the Redesigned interface the tabs, the setting labels and the signature start exactly under Hermes' own "Readmorph" page title. In the settings column every control, the tab's Reset button and Save end on one line, 16px before the hairline between the columns; the preview starts 16px after it and ends at the page edge with the Enabled switch and Hold to compare. In the Classic interface the page keeps its small inset.
- **Sizes.** Setting rows are 32px (were 36px). Fields, number boxes, segmented choices, buttons and icon buttons are 28px (were 24 to 36px; segmented choices were 36px in the Redesigned interface). Corners are 6px on controls, 4px inside a segmented choice and 8px on theme cards and the preview frame (Save was 2.5px in the Classic interface, the preview 7px). Icons are 16px; only the small disclosure arrow and a theme card's check are 12px.
- **Text.** Control text (segmented choices, number boxes, the font field, buttons, tabs) is 13px medium, the same size as the labels beside it (in the Redesigned interface it was 14px semibold). Section labels ("Style", "Chat list", "My themes", "Surfaces") are 12px medium in the secondary color. Hints are 12px (some were 11px). The signature is 11px.
- **Save and Discard.** With nothing to save, Save is a neutral grey box with faint text instead of a faded accent block, so it no longer looks pressable. Both are 28px.
- **Footer.** The footer stays in place under the settings, with one thin line above it; the settings scroll above that line and the last row has 16px of space under it. No fade.
- **Fewer lines.** Lines remain only under the top row, between the two columns, above the footer and between Layout's groups. The lines between the Sidebar tab's sections are gone.
- **Secondary buttons look the same.** "Use 110%", "Fix all", "Edit color", the import review buttons and Hold to compare share one look: a neutral fill, no outline.
- **Focus ring.** The controls the panel draws itself (tabs, color rows, Fix all, Edit color, Hold to compare) show the same 2px ring, 2px away, for keyboard focus. Controls drawn by Hermes' components (switches, fields, segmented choices, and in the Redesigned interface also the icon buttons, Use 110%, Discard and Save) keep Hermes' ring.
- **Sidebar section labels in sentence case.** With Section labels on, Readmorph's "Projects" and "Chats" labels in the chat list were upper case with wide spacing; they are now written like Hermes' own "Agents" heading. The Sidebar tab's preview follows.
- **Shorter note.** The note over the two Compact rows switches is one line: "Applied at once, kept across themes; needs a saved theme with Customize sidebar."
- **Narrow window.** Under 620px the tabs are icons, 4px apart, and the Enabled switch drops its caption (its name stays for screen readers) so the row fits 300px. In the Classic interface the page title takes its own line there.
- **Not changed:** what any setting does, the order of settings, the preview's sample conversation, the color editor's layout, tooltips, and everything outside the settings page except the section labels above.

**Supported sidebar layout and settings layout.** Readmorph's navigation list names more of Hermes' pages, Customize sidebar gains two switches, and the settings page puts the controls at the left.

- **Settings at the left, preview at the right.** In all five tabs the settings column (with Discard and Save) is now at the left and the preview at the right, about 45/55 as before. The settings come first for the keyboard and screen readers too. In a narrow panel the preview is still drawn above the settings; there the keyboard and screen readers now reach the settings first and the preview's two buttons (Collapse, Hold to compare) after them. No setting, name or shortcut changes.

- **Navigation list (Unified sidebar).** The rows are now Agents, Hermes Market, Library, Routines and More. Each runs a Hermes action that opens the same page as the rail's button for it (Agents is the page behind the rail's robot button). The Search row, which opened the command palette, has left the list: the palette keeps its shortcut and its button in the rail, and Hermes' own icon in the chat list's head searches chats. A row whose action your Hermes does not list is left out. There is no Chats or Connections row, because Hermes offers plugins no action that opens them; both stay in the rail, which More opens. Who sees a change: everyone with Unified sidebar on.
- **Hide filter summary (Sidebar tab, Compact rows, on by default).** When the chat list is filtered or reordered, Hermes adds a line such as "Ordering: Created · Reset to defaults" under New chat. The switch moves that line out of view. Ordering and Reset to defaults stay in Hermes' Filters menu, the Filters icon stays lit while a filter is active, screen readers still read the line, and it comes back while keyboard focus is on its Reset button. What you give up: resetting with one click (the menu takes two). Who sees a change: everyone with Customize sidebar on; turn the switch off to get the line back.
- **Compact device row (Sidebar tab, Compact rows, on by default).** The "This device" row is 28px tall instead of 36px (32px in Compact density). Its connection status and menu stay. Who sees a change: everyone with Customize sidebar on.
- **The two switches are not part of a theme.** They need no Save, stay as set when you change theme, and are not written to themes, saved looks or theme files. Discard, Reset sidebar and Restore defaults do not change them. They show once a theme with Customize sidebar is the saved one, and the switches appear in the tab while Customize sidebar is on. A second Hermes window picks a change up when it next loads Readmorph.
- **Going back to an older Readmorph.** The applied look and your themes are stored in the same form as before, without the two switches, so 1.3.1 and the build before this one (10c5b2ee) read them unchanged and ignore the switches; a newer build then finds the switches as you left them. Checked with those two builds in the automated page harness, in both directions: the applied look, one theme under My themes, a save in the older build, and back. Not yet checked in Hermes itself.
- **The Sidebar tab's preview** follows both switches and shows the new rows.
- **Not changed:** the Agents heading. It is the button that folds the agent section, so it stays.

**Consistency polish.** Three small changes; no new setting, no stored value changes.

- **One corner radius in the chat list (Kamikodo, Redesigned interface).** Project rows were 4px beside 6px chat rows and rail rows; they are 6px now, and so are the other rows that share Hermes' row setting (pins, Show more, the device heading, an empty project's New row, the import banner). Who sees a change: Kamikodo users with Sidebar > Custom style off. With Custom style on, your own Corner radius applies as before. The New chat button keeps Hermes' 4px: Hermes gives no token for it.
- **Composer picker arrows are easier to see (Kamikodo, Redesigned interface).** The small arrow beside the model and effort pickers was drawn at about 3:1 against the card; it is now at 70% of the label's ink. Nothing else about the pickers changes.
- **Sidebar tab preview shows Compact Overview.** With the Compact Overview switch on, the preview adds the right panel's agent header as one row (32px avatar, 15px name) beside the sidebar sample, as the live panel draws it.
- **Looked at and left alone,** because each would hide a state or flatten Hermes' own hierarchy: the brighter Filters icon in the chat list's head (it marks an active filter), the 5px step between project names and chat titles (it is the nesting, and the status mark sits in it), the composer buttons' corner radii (one of them is a round button) and the size of the composer's + glyph.
- **Not done:** moving keyboard focus into the navigation drawer when More opens it. It needs a page lookup that the Unified sidebar code does not allow itself; The navigation stays reachable from the keyboard as before (the drawer opens while focus is in it, and the palette command opens it).

**Lighter Layout scanner.** No setting changes and nothing new to see; the page helpers behind the Layout tab do less work.

- **Options that are off cost almost nothing.** Each part of the scan now runs only while the option that shows its result is on: Small images (the hidden auto prompt beside an image), Rounded and roomy (the fade on a closed code card), Message bubble (the copy and edit buttons and the clamped bubble's width), Copy tables (the table's copy button), Scroll wide tables (the pinned first column and hand-sized column widths). With Copy tables and Scroll wide tables both off, table changes are not even queued. A Layout save that changes one of these five options restarts the helpers, so an option turned off leaves no mark behind and one turned on applies at once.
- **While a reply streams.** Its measurements used to run on every frame; they now run at most four times a second, and once more after the last token. Anything that is not a stream (a new message, a setting, a resize, a card you open) is still handled on the next frame. What you may notice: while a reply with two or more code cards streams, their shared width follows in steps of up to a quarter second. The same lag applies, during a stream only, to a table's copy button and pinned column, the fade on a closed code card, and JSON and bold-label coloring.
- **Still measured for everyone:** the shared width of a reply's code cards, because Typography's line width uses it too. It reads nothing for a reply with fewer than two code cards.
- **Not claimed.** Hermes itself draws long frames with Readmorph disabled; this change only removes Readmorph's share.

**Simpler Readmorph: the Reading and Accessibility tabs are removed.** Five tabs remain: Themes, Typography, Colors, Layout, Sidebar.

- **Removed features.** Heading navigation (the heading map and the code/table reader), paragraph focus and the reading ruler, with their in-chat keys (Alt+↑/↓, Alt+←, ↑/↓, Escape in the reader); the opt-in System colors, High contrast and Reduced motion switches for replies; the completion announcement; the Contrast theme's row and button. There is no replacement inside Readmorph. Hermes' own keyboard access and the system's settings (forced colors / high contrast, reduced motion, increased contrast) keep working, and Readmorph's own rules for those system settings stay.
- **Who sees a change.** Anyone who had one of those switches on: the feature is gone. With High contrast on, Kamikodo's bold was drawn at 700; it is now 600 like for everyone else. Everyone else: two tabs fewer, nothing else.
- **Your saved data.** Nothing is deleted or rewritten when the new build starts. The eight stored settings (`nav`, `focus`, `ruler`, `rulerPos`, `systemColors`, `highContrast`, `reduceMotion`, `announce`) are ignored when an applied look, a saved theme or a look file is read, and are left out the next time you Save. A file exported by 1.3.1 still imports.
- **Contrast theme.** It has no card any more. A look that uses it (applied, saved or imported) keeps its exact colors and shows as a card under the main block while it is selected, like Pastel and Moss. Picking another theme leaves no way back to Contrast except a saved theme or a look file that uses it. Colors you had edited for Contrast and not saved as a theme are no longer shown, and are dropped the next time Readmorph rewrites its stored palettes.
- **Going back to 1.3.1.** Records stay in 1.3.1's format (no version change), so 1.3.1 reads everything this build writes; the removed switches come back off. Before going back, turn Unified sidebar and Compact Overview off and Save (1.3.1 does not know those two).
- **Less work while you read.** The code that followed the open chat's text and selection for these features is gone: no selection listener, no per-chat observer, no key or click handler on the chat. What remains of that part only finds the open chat for the Layout tab's corners, borders, shadows and spacing.
- **Catalog note.** Rule 8 warnings go from 143 to 137: the removed reading code named Hermes' chat markup in six places. Rule 9 is unchanged.
- **Sidebar tab.** Three groups (Style, Chat list, Layout), short labels, and each explanation as a tooltip on its row (screen readers still get it as the row's description). "Compact Overview header" is now "Compact Overview", "Thin navigation icons" is "Line icons". Every option and stored setting is unchanged. The preview draws the Unified sidebar's list and bottom rows at their real size.

**Unified sidebar and Compact Overview.** Two new switches in the Sidebar tab, both off by default, independent of each other and of the color theme. Redesigned interface only.

- **Unified sidebar.** One left column. Hermes' navigation rail leaves the layout and becomes a drawer at the window's left edge: move the pointer to the edge, Tab into it, press Readmorph's "Show navigation" button, or use the palette command or a shortcut you assign (Keyboard Shortcuts ▸ Readmorph; no default key). Escape, a click elsewhere or picking a destination with the pointer closes it; opened by Tab, it stays open while keyboard focus is inside it. The rail itself is Hermes' own and stays mounted, so the notification tray, the update row, the Settings menu, alert dots, other plugins' pages and the status bar keep working. Its foot (update, notifications, Settings) stays visible at the bottom of the chat list.
- **Navigation list.** Under the agent's heading, one destination per row with icon and label (rows as tall as Hermes' own, 32px in Kamikodo; 16px icons, 13px text): Search, Library, Routines, More (since changed, see above; More opens the drawer, where Agents, Market and the rest are). These are Readmorph's buttons in Hermes' documented `sidebar.profileGroup.header` slot, and each runs a documented Hermes action. Hermes offers a plugin no place above its own heading, New chat row and agent card, so the list cannot sit at the very top. It shows while the agent's group is open; with several agents open it is drawn in one group only (the one Hermes drew first, not always the top one), and an agent with no chats gets a fold arrow because its group now has content.
- **Bottom rows.** Notifications and Settings (and Hermes' update row when an update waits) are labelled rows at the bottom of the chat list, drawn by Hermes' own rail styles, the same whether you keep the rail folded or opened out. They are as wide as the list's rows at the chat list's smallest width (280px) and do not grow with a wider list. The list leaves room for two rows; a third or fourth (update, sign-in) covers the end of the list until it goes.
- **No document-wide `:has()`.** The two `:has()` selectors of this feature start at the rail, so changes elsewhere in the window do not re-test them. A slim mark at the window's left edge shows while a destination in the closed drawer has an alert.
- **Where it applies.** Only while the chat list is docked at the left in a window at least 1024px wide. On a page (Market, Library, Agents…), with the chat list hidden, in a narrow window, in the Classic interface, or on a Hermes without the needed actions, Hermes' own layout shows. The palette command "Readmorph: switch between Hermes' layout and Unified sidebar" does the same on demand without changing the setting. Turning the switch off, or disabling Readmorph, restores Hermes' layout at once; no Hermes setting is changed.
- **Compact Overview header.** The right panel's agent header on one row: 32px avatar, 15px name, status under the name. A group chat's stacked avatars keep Hermes' header.
- **Composer.** Kamikodo's composer card has 16px corners (was 8px).
- **Applies with a saved look.** The two switches are stored with the applied look, like the other Sidebar options. With "Hermes original" and no saved Readmorph edits there is no look to carry them.
- **Catalog note.** Rule 8 warnings go from 140 to 143: three lines name two of Hermes' `data-slot` values (`global-nav` on each, `rail-alert` on one of them). The SDK guide names `data-slot` as its hook convention but lists neither value, so both are undocumented. The feature also depends on other undocumented names, which the validator does not count: five attributes (`data-shell`, `data-sessions-docked`, `data-route-covered`, `data-global-nav-collapsed`, `data-collapsed`), Hermes tokens (among them `--portal-rail-width`, `--portal-rail-popover-offset`, `--portal-surface-canvas`, `--portal-sidebar-panel-background`, the `--portal-sidebar-chat-…` insets and the rail's `--nav-…` values) and class names (`.portal-rail`, `.portal-rail-foot`, `.portal-rail-group`, `.portal-nav-row-label`, `.portal-nav-resize-handle`, `.portal-sidebar`, and five `.portal-overview-…` names); the full list is at the top of `src/addons/unified-shell.js`. If Hermes renames one, that part shows Hermes' own look.
- **Rolling back.** Before going back to 1.3.1, turn both switches off and Save: 1.3.1 does not know the two settings and rejects a look that carries one.
- **Right-to-left languages.** The drawer sits on the correct side, but its shadow falls the wrong way.
- **Not possible.** A button in the window's title row: Hermes keeps plugin title-bar tools hidden in the Redesigned interface. The Codex-style two-row composer and a permission button inside the composer: the composer's layout is Hermes'.

**Interface refinement (latest local build).** Kamikodo only, in Hermes' Redesigned interface; every other theme is unchanged.

- **One typeface for the interface.** Sidebar, tabs, composer, menus, titles and the status bar are drawn in the system sans at regular 400 / medium 500 / semibold 600, like the conversation. Before, Hermes drew body text in Mona Sans, titles in Oswald and the status bar in the mono face. Code keeps the mono font. A font you picked in Hermes' Appearance still leads.
- **Tabs 28px in 13px text** (chat tabs were 32px in 14px; Hermes' terminal tabs already had this size).
- **Composer sits 12px above the status bar** (was 40px).
- **Status bar text 11px** (was 12px). Only the status bar: badges, counts and shortcuts elsewhere keep their size.
- **Thin context meter.** Hermes writes the meter as block characters; a two-glyph font shipped in the plugin (824 bytes, made by `scripts/make-meter-font.py`) draws them as a thin bar on a hairline track. The percentage, the numbers and the "Context meter" name are unchanged. If the font cannot load, the blocks show at full height in the interface font.
- **Catalog note.** Tabs, the composer floor and the status readouts have no Hermes token, so three rules name Hermes' documented `data-slot` hooks (`pane-tab`, `composer-dock`, `portal-status-bar-chip`). Rule 8 warnings go from 137 to 140. Each rule changes size or font only; if Hermes renames a hook, Hermes' own size shows.
- **Settings panel.** Theme cards show the theme's heading, bold, link and code colors as four dots. Tab tooltips no longer cover the header (they remain on the icon-only tabs of a narrow panel). The Sidebar preview starts at the top left like the other previews. Typography offers "Use 110%" while Text size is below Hermes' default; it changes the draft only, and Save applies it.
- **Limits.** Icons are Hermes' own vectors and look soft on a display drawn at 1x; a plugin cannot change that. The right sidebar's avatar and name sizes have no token and no documented hook, so they are unchanged.

- **Clarity is now Kamikodo.** Only the name shown on the card, in Hermes' theme list ("Readmorph · Kamikodo") and in notices changes. Applied themes, saved looks and backups made as Clarity keep working without any step: the stored name is unchanged.
- **Nine theme cards.** The Themes tab shows Hermes original, Calm, Beacon, Slate, Velvet, Midnight, Ember, Graphite and Kamikodo in a 3×3 block.
  - **Custom** (your edited palette) is now the first card under **My themes**.
  - (Removed since, with the Accessibility tab; see the top of this section.) **Contrast** moved to the **Accessibility** tab: the "Contrast theme" row with its **Use** button, which settings search finds under "contrast". Once it is your theme the button reads **Selected**, and the Contrast card also shows in a row under the nine cards. To leave it, pick another card. Nothing about the theme itself changed.
- **Kamikodo conversation type.** In Kamikodo, headings are 26 / 24 / 20px (H1 / H2 / H3) at Hermes' default Text size, regular text is weight 400 and headings and bold are 600, in the system font, on Kamikodo's 1.65 line height and 1.15em paragraph gap (17.7px at the default). The body stays Hermes' own conversation size (15.4px at the default Text size; 14px at 100%), and tables keep the size they had (Hermes' 13.2px at the default Text size; 14.3px with Readmorph's rounded tables on). The heading sizes are shares of the body size, so the Text size setting moves all of it together. No size is stored with the theme, so nothing follows you into another theme.
  - **Who sees a change:** anyone using Kamikodo, on update, with no step to take. If your Text size is below Hermes' default, every size above is smaller by the same share; raise Text size in the Typography tab for the sizes listed here.
  - (Removed since: with High contrast on, bold stayed at full bold weight; see the top of this section.)
- **Kamikodo: compact bars.** The bar over the chat and the side panels is 36px (Hermes: 48px), which gives the conversation 12px more room; The status bar is 22px (it was 24px), still centered under the frame with 7px below and above; its collapse button is 22px (tab and status text sizes: see the interface refinement above).
  - **Known limit:** in Hermes' layout-edit mode a 12px strip under the 36px bar is not dimmed with the rest of the pane (Hermes places that veil by a fixed 48px).

The four changes from the earlier local builds follow.

- **The time and action row sits close under your message.** With **Rounded messages** on, the time and the icons under your own message were 28px below the bubble; they are now about 10px below it (the time 9px, the icons 10px). Two things caused the gap: the Layout tab's outer spacing put a 20px bottom margin on the bubble, and the row added its own 9px on top of the 8px Hermes already leaves inside the row. The bubble no longer takes that margin and the row starts 1px under it. The bubble's padding, the text, and the size of the time and the icons are unchanged; everything below the bubble moves up 19px.
  - **Who sees a change:** anyone with Rounded messages on.
- **Kamikodo: calmer chrome, by Hermes' own tokens only.** No Hermes element is restyled by selector; if Hermes renames a token, its own value shows again.
  - **Brand color.** Hermes paints selected chips, switches, primary buttons, small brand text and the focus ring in its accent, a saturated blue (`#0000F2`) by default. While the accent is that default, Kamikodo uses its own accent instead (dark `#9DB9E2`, light `#2D5C99`; the Colors tab's Accent role if you changed it), the same color Readmorph's panel already used. An accent you picked in Hermes ("Make it yours") is kept as Hermes draws it.
  - **Ready green.** The Ready dot in the agent overview and the live-screen dot use Kamikodo's green (dark `#65B58D`, light `#287B54`) instead of Hermes' neon `#00F279`, except while green is the accent you picked in Hermes: its buttons read the same green, so it is left as Hermes draws it.
  - **Corners.** Menus, tooltips, banners and cards round to 8px like the frame, the composer and popovers (Hermes: 4px); menu rows, buttons and chat tabs to 4px (Hermes: 3px).
  - **Status bar.** The bar rests at 80% strength instead of 95%. Pointing at it or tabbing into it brings it to full, as before. Every readout and tooltip is unchanged (its size is described under compact bars above).
  - **Who sees a change:** anyone using Kamikodo, edited or not, and Saved Looks made from it.

- **Green now means "finished, not opened yet".** With **Customize sidebar** and **Status colors** on, the green dot marks a chat whose turn finished while you were not looking at it. It clears when you open the chat and comes back only after another turn finishes there. Hermes owns all of that (when the mark appears, when it clears, and keeping it across restarts); Readmorph only colors Hermes' own unread dot green. A settled chat no longer gets a green dot (1.3.0 and 1.3.1 drew one on every settled chat, as "Ready"). The red Busy spinner and all other marks are unchanged.
  - **Who sees a change:** anyone with a Readmorph theme applied and both switches on. Settled chats lose their green dot; unread chats turn from Hermes' neutral dot to green.
  - **Limits that come from Hermes and cannot be changed by a plugin:**
    - "Mark as unread" in a chat's menu lights the same green dot. Hermes stores it as the same unread state.
    - A turn that finishes in the chat you are watching never lights the dot. In a split view, "watching" means the tile that has focus, so the other tile's chat can light up.
    - If Hermes fails to save that you opened a chat, it puts the dot back without a new turn.
    - The green needs the Redesigned interface, a Readmorph theme on screen and both switches on. With "Hermes original" selected, or with either switch off, the unread dot keeps Hermes' own neutral color. The unread state itself still works there.
    - Readmorph styles the dot through two Hermes 1.0.0 names (`.portal-row-mark[data-state="unread"]` and `.portal-indicator-dot--unread`). If Hermes renames either, the dot returns to Hermes' own color and nothing else breaks.
  - **Color:** Kamikodo keeps its own green (dark `#65B58D`, light `#287B54`). Other themes use the first green that keeps 3:1 against the sidebar and against a row's hover and open-row fills; a custom palette where no green does keeps the text color, which is the color Hermes itself uses.
  - The Sidebar tab's hint and its sample show the new meaning, and the sample uses Kamikodo's own green when Kamikodo is selected.
- **Kamikodo takes Velvet's text colors.** Headings, bold, links and inline code in Kamikodo now use Velvet's four colors (dark `#BD93F9`, `#FFB86C`, `#FF79C6`, `#50FA7B`; light `#6B3AC4`, `#9A4A00`, `#B0246F`, `#18712F`). List markers, table headers and the code colors that derive from those four (keywords, names, strings, numbers) follow. Kamikodo's backgrounds, surfaces, sidebar, body and secondary text, accent blue (focus rings, Save), red, status colors, font and spacing are unchanged.
  - **Exception:** code comments and punctuation keep Kamikodo's gray (its secondary text), not Velvet's blue-gray. Using Velvet's would need either changing Kamikodo's secondary text everywhere or a separate code-only color.
  - **Who sees a change:** anyone using Kamikodo as it shipped gets the new colors on update. A Kamikodo you edited, and Saved Looks made from Kamikodo, keep the colors they were saved with.
  - **Contrast:** each of the four colors is at least 5.7:1 (dark) and 5.6:1 (light) on the grounds the Redesigned interface paints: the chat ground, the surface, Hermes' reply fill (inline code, code cards, table stripes, your own message) and inline code inside your message. The dark grounds were measured in the running app; the light ones are computed from Hermes' rule for light mode and were not measured.
- **Going back to 1.3.1:** restore the complete 1.3.1 package (both the plugin folder and Desktop's copy). No stored record changes shape, so no setting needs to be changed first.
- **Compatibility:** no Hermes code changes, no added or reordered elements, no new `data-slot` selectors (the catalog rule 8 count stays 137).

## Readmorph 1.3.1

Readmorph 1.3.1 adds three **Sidebar** options, a **Clarity** theme, opt-in **Thin navigation icons** and a wider settings panel for the Redesigned interface. Everything new starts off or unselected, so your look stays exactly as in 1.3.0 until you pick it; the new settings live in the look, so Save, Discard, Compare, Reset sidebar and Saved Looks carry them.

- **Hide project counts:** the chat count beside each project is hidden visually; screen readers still read it as part of the project's name.
- **Hide “Working” text:** a running chat (and a folded project with a running chat) no longer shows the "Working" label. The busy spinner stays (red with Status colors), and each chat's accessible name still says "Working". Ages, subagent and background labels, needs-input, unread and error marks are unchanged.
- **Section labels:** small "Projects" and "Chats" labels, in Hermes' interface language, above an agent's projects and its other chats when both lists show; nothing is added above an empty list. They are drawn by CSS, are not headings and are not read by screen readers. A project's chats get a wider indent with a faint guide line under the folder icon.
- **Sidebar type:** with the Sidebar category on, the sidebar (only) uses the system sans-serif (Inter where installed), 13px chat names at 400, 13px project names at 500, 12px ages and labels; the Projects/Chats labels are 12px uppercase with light tracking. Row heights (30px projects, 28px chats in Compact) are unchanged; the rest of Hermes keeps its own font and sizes. The open chat is 500 instead of 600 on a slightly stronger selection fill, the Agents count sits on a neutral pill (its number keeps Hermes' brand color), "Ordering: …" no longer truncates at 280px, and with Section labels a hairline in the theme's ink separates Chats from Projects.
- **Clarity theme (Workspace V4):** a new built-in light/dark theme with neutral grays (dark #181818 / sidebar #161616 / surface #202020, light #FDFDFD / #F7F7F7 / #FFFFFF), #303030 / #DEDEDE hairlines, #2A2A2A / #E8E8E8 selection and quiet green/red sidebar status colors. Picking it also sets the system sans-serif, 1.65 line height, wider paragraph spacing and the full measure, and gives the Redesigned workspace one flat surface: 8px frame corners without the shadow, 4px window gaps, the window canvas (rails and band) in the theme's background so the workspace no longer sits on a second color, the V4 Selected gray for the open tab and nav row, a 44px composer card with 8px corners and no shadow or gradient edge (it still grows with the draft; focus shows as a stronger frame), no fade above the composer, a 24px status bar and a 770px reading column at Hermes' Comfortable width. It uses Hermes' own theme colors and 1.0.0 layout variables only (no new markup selectors); nothing changes for other themes, and the active look stays as it is until Clarity is picked.
- **Thin navigation icons:** a new Sidebar switch, off by default and independent of Customize sidebar, draws the navigation rail's eight destinations (Chats, Agents, Connections, Hermes Market, Library, Routines, Notifications, Settings) as 18px Tabler outlines (MIT) instead of Hermes' pixel icons. Only the glyph changes: names, actions, active and hover colors, the alert dot, focus ring and 40px hit targets stay Hermes'. Each icon is matched by the glyph class Hermes draws, so if Hermes changes one, its own icon shows. The rail stays 80px.
- **Settings panel:** in the Redesigned interface the panel keeps Hermes' page-title edge and widens to the right, up to 1200px, without a horizontal scrollbar; preview and settings split about 55/45 (the settings column never under 330px, 300px on mid widths). The seven categories are 44px text tabs between two hairlines, the open one underlined; a narrow panel (620px or less) shows their icons. In Themes and Layout the preview adds a sample chat tab strip above the reply, in the draft's colors; with Clarity the preview composer is the 44px, 8px-corner card. Clarity also draws Hermes' status readouts without their chip fill (text, values and controls unchanged).
- **Sidebar preview:** the sample shows the three options, a chat outside any project, and the chat indent (the indent was not applied in the 1.3.0 preview).
- **Compatibility:** no Hermes code changes, no added or reordered sidebar elements, no new `data-slot` selectors (the catalog rule 8 count goes from 138 to 137: the composer card selector is now written once and shared by the Rounded composer group and Clarity). Clarity's gradient-edge rule and the thin icons use Hermes 1.0.0 class names. The options rely on Hermes 1.0.0 class names; if Hermes renames one, that option stops applying and Hermes' own sidebar shows. Going back to 1.3.0: see [Undo an installation or upgrade](docs/INSTALL.md#undo-an-installation-or-upgrade).

## Readmorph 1.3.0

Readmorph 1.3.0 adds a **Sidebar** category for Hermes Desktop 1.0.0's Redesigned interface and refines the settings panel and message actions. Every setting and record works as in 1.2.0.

- **Settings panel:** the seven categories run across the whole panel as a 16px icon over a 12px label (icons only when the panel is narrow); the on/off switch sits at the end of the header with an "Enabled" caption and a small "Designed by Kamikodo" beside the title (in the Redesigned interface, where Hermes draws the page title, it leads the header row); the full-width footer is gone: Save and Discard close the settings column at its bottom right, level with the preview's reply box (32px, 6px corners; Discard is a quiet text button), with any message that needs action before them. The preview and the settings scroll independently within the window, without clipping. Fields, segmented choices and the Themes mode switch share one field surface (Hermes' own in the Redesigned interface); the rule under the last Reading and Accessibility row is gone. The inspector is no longer a separate card: a hairline divides it from the preview. Reading and Accessibility rows are divided by hairlines and each explains itself in one line; Layout's groups are divided the same way; setting hints are 12px.
- **Preview fixes:** with Readmorph off (or Rounded messages off) a long prompt pushed the time and actions onto the bubble's text: the bubble now keeps 96px beside it for them. The sample's last lines fade into the composer instead of being cut flat against it, with room for the reply footer at the end. A long code line scrolls sideways as in Hermes and now shows a thin scrollbar, so it no longer reads as cut off. The preview label for the off state reads "Readmorph off: Hermes appearance".
- **Controls:** checked switches keep a light knob (Hermes drew it in the theme's on-accent ink, near black on light accents); off switches lose their bright outline and sit on a neutral track. Segmented choices and the Themes mode switch have one quiet rounded surface (6px track, 4px chosen pill, no ring or accent hairline). Number fields keep their editing but get a softer edge and 6px corners. Readmorph's tooltips use the theme's floating surface instead of a white bubble on a dark panel.
- **Icons:** every Readmorph panel icon (categories, Search, Restore, resets, System/Light/Dark, New theme, import/export, Compare, the color editor) is one clean 16px outline family with a 1.6 stroke. On Hermes 1.0.0 the SDK icon set is a filled pixel set, which drew some of them heavy and stepped beside the outline ones. The chevron inside Hermes' own select menu stays Hermes'.
- **Sidebar preview:** the sample also shows the ordering bar, the Agents heading and the device row, as Hermes draws them.
- **Theme accent instead of Hermes blue:** in the Redesigned interface Hermes paints switches, the primary button, chosen segments and focus rings in its brand blue. Inside Readmorph (panel, color editor and its menus) they now use the theme's accent; the rest of Hermes keeps its own color.
- **Message actions (Redesigned interface, mouse and trackpad):** the icons under a reply and beside a prompt share one toolbar: 28px targets with 6px corners and 14px icons, no resting plate, full-strength muted icons, an 8% fill under the pointer, the theme's accent for the keyboard ring (with the same 8% fill and full-strength icon on focus) and a 40% disabled state. Touch keeps Hermes' own targets.

- **Sidebar** is a category for the Redesigned interface with the V7 look: a compact sans-serif Chats heading, transparent tools and ordering bar, one neutral New chat fill, a flat agent card (no fill, rule, outline, shadow or texture) with a 28px avatar, a 32px New chat for mouse and trackpad (touch keeps its target), a 12px gutter with tighter sections so device names, ordering and titles truncate less, less indentation, readable chat titles and a quiet open-chat fill. Compact is the approved rhythm (30px projects, 28px chats); Default is 32/30. The corner radius is adjustable from 0 to 12px.
- **Status colors:** Ready shows a green dot on chats Hermes marks settled (idle) and draws no mark for; a user-picked chat color stays. Busy recolors Hermes' spinner (working, stalled) with the palette's red. Unread, waiting, background, delegating, draft and error marks stay Hermes'; readiness is never taken from unread. Hermes still draws every glyph from its own session state, names it in the row and stops the spinner under reduced motion.
- It changes Hermes' sidebar tokens, sets a few of them again on sidebar boxes, and colors two glyphs, inside the selected Readmorph theme. Off, or with Hermes Original or another theme, Hermes' sidebar is untouched. Widths, the resize sash and folding stay Hermes'. No app markup selectors are added.
- In the Redesigned interface this category owns the sidebar: Layout → Sidebar styling keeps its chat edge and scrollbar there and leaves the sidebar's corners, row fills and dot colors to it. Classic and saved records are unchanged.
- The settings live in the look's record, so Save, Discard, Hold to compare, Restore defaults, Saved Looks and look files carry them. The preview shows a sidebar sample painted with the same values.
- **Upgrade and rollback:** 1.2.0 records load unchanged and the category starts off. 1.2.0 cannot read a look that holds Sidebar values; it then leaves that record alone and turns its theme off. Before going back to 1.2.0, use **Reset sidebar** and Save (see docs/INSTALL.md).
- **Checked for this release:** on Hermes Desktop 1.0.0 (macOS arm64, Redesigned interface) with real settings: every Sidebar control, preview against live sidebar, 280 and 344px sidebars, resize, light and dark, native reload, real Busy and unread states, Saved Looks and look files. Keyboard focus was checked with real key presses in Chrome on a rendered copy of the live sidebar (its markup and the app's own CSS, no app script): row actions appear and the time hides on focus, as in Hermes; touch keeps actions visible and New chat at Hermes' touch height; reduced motion stops the spinner. Classic output is unchanged (automated comparison); Classic was not opened on Hermes 1.0.0.
- **Panel and message actions, checked live** (Hermes 1.0.0, Redesigned, dark and light): all seven categories and the color editor rendered from the running app; colors and sizes measured on its markup. Hover and keyboard focus on message actions were checked by forcing those states on that markup (the app's own hover script does not run there). The README's panel images (Themes, Typography, Layout, color editor, Short answers) are element captures of that live panel. The Saved Looks image shows a personal theme created through My themes by the 1.3.0 code in the offline test host, placed into the live panel's page (Hermes' own styles), so no personal record was written.
- **Known limits:** row text (14px) and icon sizes, the "Ordering"/"Reset to defaults" labels and the "Working" text stay Hermes'. Long titles still shorten at 280px. Layouts under a 640px window were not checked. The tokens and class names used are not SDK surface; if Hermes renames one, that part returns to Hermes' look.

## Readmorph 1.2.0

Hermes Desktop 1.0.0 opens in the Redesigned interface. Readmorph now keeps every Layout choice there too; Classic is unchanged.

- Layout options (Rounded messages, Round code cards, reply details and the rest) apply in the Redesigned interface. Its own rules carry a `:root[data-shell='portal']` prefix that outranked Readmorph's; a Redesign-only copy of the Layout rules restores the same precedence as in Classic.
- **Rounded composer** in the Redesigned interface rounds Hermes' own composer card to 20px through its corner token and adds the composer shadow. The card's fill, frame, spectrum edge, docking and the square corner it shares with the status stack stay as Hermes draws them.
- The panel, its settings and the stored records are the same as in 1.1.4 candidate; no setting is renamed or migrated.

Development: the browser test harness now pins the Hermes Desktop 1.0.0 SDK and ignores the CSS files Hermes components import, which the earlier SDK did not have. The output-equality test leaves out only the Redesign-only rules, after checking that each of them is keyed to the Redesigned interface.

## Readmorph 1.1.4 candidate (unreleased)

Appearance settings move exclusively to **Settings → Plugins → Readmorph**. The chat Aa menu and the panel's Quick Settings dialog are not part of the candidate interface. Use Typography for font, size and width, and Themes for presets and appearance mode. Save applies the draft; Short Answers remains a separate, immediate preference.

The panel is quieter. Six icon buttons with tooltips replace the text tabs for Themes, Typography, Colors, Layout, Reading and Accessibility; only the active category is titled.

- Layout, Reading and Accessibility reset from a small icon beside the category title instead of a button at the end of the pane.
- The footer shows Discard and Save. Messages that need action (a failed save, why Save is blocked, Readmorph being off) and Undo after Restore or delete stay visible; routine states such as Saved are announced to screen readers only.
- The separate Preview tab is gone. Press and hold **Hold to compare** to see the saved look in the preview; release it to return to the draft. It is off when nothing is unsaved.
- Themes picks System, Light or Dark with icons; a selected card or Hermes original shows one border and a check.
- Layout keeps its eight groups and opens with Chat only. Its labels are shorter: **Rounded messages**, **Rounded composer** and **Compact images**.
- Typography opens with text settings; Code settings start collapsed. Sizes accept a typed number as well as the slider, and the font field accepts a custom font name.
- Colors shows contrast in two lines: the lowest pair with an **Edit color** shortcut, and, when checks fail, the warning with **Fix all**. Opacity is offered only for Highlight, Table rows and Table lines.
- Reading lists **Heading navigation**, Keyboard shortcuts and Paragraph focus without sub-headings. The reading ruler appears once Paragraph focus is on.
- Accessibility renames the end-of-response option to **Completion announcement**. It announces that a reply finished, not its text.
- A selected theme under My themes shows a visible check that no longer sits under the delete button.

Reliability:

- After a settings Save, code cards measure their shared width and edge fade again instead of keeping the old values until the chat changes.
- Turning the plugin off no longer leaves empty `style` or `class` attributes on chat elements.
- When one shutdown step fails, the remaining steps still run, and a later shutdown no longer removes styles of the plugin's next start.
- If the plugin fails partway through starting, Desktop's cleanup removes what it had already added.
- An install ZIP now carries real file dates, so Desktop replaces its copy of an older build after an upgrade. Each build names itself on the `// Build:` line of `desktop/plugin.js`.

Classic → Redesigned → Classic, upgrade persistence and restart are pending acceptance on the final build. Older screenshots and the 1.1.3 Classic checks are not candidate results.

## Readmorph 1.1.3

This release targets the Classic Interface. Redesigned Interface compatibility has not been verified and is deferred to 1.1.4.

| Area | Fix |
| --- | --- |
| `RM-LAYOUT-01` | Chat now measures reading width in the paragraph font, matching Compare when space permits. A narrow window still constrains the column. |
| `RM-LAYOUT-02` | In Compare, **Wrap** now breaks long unspaced code strings. With wrapping off, scroll horizontally to reach the end. |
| `RM-LAYOUT-03` | Live Preview no longer subtracts panel padding from the requested paragraph width. |
| `RM-UI-01` | The **Aa** Quick Settings dialog opens in the center instead of the top-left corner. |
| `RM-UI-02` | Escape closes Quick Settings without closing the underlying settings panel and returns focus to **Aa**. |
| `RM-UI-03` | The selected font is easier to read in both light and dark font lists. |
| `RM-LIFE-01` | Reloading or disabling the plugin cancels pending attachment edits so an old operation cannot insert text into the new editor. |
| `RM-LIFE-02` | Late copy feedback for chat bubbles and tables no longer updates detached buttons or leaves timers running after shutdown. |
| `RM-DATA-01` | Saving a new look no longer overwrites an unreadable legacy list. Readable lists stay in place; new looks can use separate snapshots. Conflicting stores block edits. This does not recover damaged looks. |
| `RM-DOC-01` | Images and guides omitted from the install ZIP now link to version-pinned repository files instead of missing local paths. |

## Readmorph 1.1.2

Kamikodo published [v1.1.2 on GitHub](https://github.com/Kamikodo/readmorph/releases/tag/v1.1.2) as an independent release. See [Development](https://github.com/Kamikodo/readmorph/blob/f22cd4627a28a3ed501e47c3d9264a524091d0c2/DEVELOPMENT.md) for the build source, public tag and release archives.

- Colors now uses a single Spectrum with a hue strip. Edit or copy HEX, RGB or HSL; switching formats does not edit a look. The eyedropper changes RGB without replacing opacity.
- Highlight, Table rows and Table lines support transparency. Their opacity is part of each mode's draft and saved look. Existing opaque colors keep their six-digit representation; Hermes theme tokens stay opaque.

## Readmorph 1.1.1 — local candidate

- Save now applies intermediate chat sizes such as 120% without sending an invalid Desktop preset. Native preset sizes still use the host setting; a rejected write is not reported as saved.
- Assistant paragraphs use the selected body ink. The isolated Desktop regression compares native light/dark preview paint against a real chat, and checks draft isolation, rollback and reload.

## Readmorph 1.1.0 — local candidate

- Reading Theme is now Readmorph, developed and published by Kamikodo (repository target: `kamikodo/readmorph`). Only the public name and distribution terms change: the ID, saved looks, preferences and Short answers instruction are unchanged.
- Readmorph’s own code is GPL-3.0-only. Earlier copies retain their MIT permissions; the original notice is in `LICENSE-Reading-Theme-MIT`. Third-party terms are unchanged. Use the full source commit and ZIP SHA-256 to distinguish the two 1.1.0 packages.

### Earlier Reading Theme 1.1.0

- The Desktop entry and Python plugin now share version `1.1.0` and ID `okuma-temasi`. The installable unit is one plugin root with a `desktop/` half, rather than two directories to install independently.
- Keeps the fixed, opt-in Short answers instruction for supported Desktop requests. The preference remains separate from the appearance switch and from saved looks.
- Documents the migration from a standalone Desktop copy, rollback without overwriting preferences, and the attachment-edit and clipboard data boundaries.
- Includes component-specific notices for the embedded Fira Code font, icon outlines and palette sources. The project’s existing MIT notice is retained.

Older copies labeled `1.0.1` are not necessarily identical. Identify the actual files and back them up before migrating; do not treat a version label as a checksum.
