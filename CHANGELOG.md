# Changelog

## Readmorph 1.4.3

- Reduce repeated layout work when loading long chats and streaming replies.
- Match the typography preview to Hermes Desktop 1.0.3 and remove the outer table frame.
- Keep the preview in place during comparison and align agent pages with Settings.
- Improve handling of edited messages and local preferences.

## Readmorph 1.4.2

- Replace the Portal context text bar with a slim gauge. It turns amber at 70% and red at 90%.
- Show a layers icon, × count and hover hint. Keep estimated percentages and the Context Usage panel.

## Readmorph 1.4.1

- Set chat text size in pixels. Existing text scales are preserved.
- Show the context bar and percentage. When Hermes omits the live count, local chats use retained summary markers for the layers badge and Context Usage panel.

## Readmorph 1.4.0

- Combine navigation and chats in one sidebar. Adjust text size, row height and corners.
- Preview themes, compare changes and save your own looks. Clarity is now called Kamikodo.
- Long chats do less work while scrolling and streaming. Message actions are closer together.
- Compact images keeps loaded thumbnails visible while editing in the Redesigned interface. This preview does not change how Hermes resends attachments.

**Before upgrading**, export any custom Contrast palette. The Reading and Accessibility tabs, their controls and the Contrast preset have been retired. Saving in 1.4.0 drops the retired settings. Existing saved Contrast looks can still be opened.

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
