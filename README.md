<h1><img src="https://raw.githubusercontent.com/Kamikodo/readmorph/f22cd4627a28a3ed501e47c3d9264a524091d0c2/assets/open-morph.png" alt="" width="48" height="48" align="absmiddle"> Readmorph</h1>

**Read on your terms.**

Give long replies in Hermes Desktop a typeface, palette and reading width that work for you.

**Readmorph 1.3.0** · [What changed](CHANGELOG.md) · [Install or upgrade](docs/INSTALL.md)

Kamikodo · [GPL-3.0-only](LICENSE) · Independent distribution, not listed in the official Marketplace. Interface: English; Turkish text appears only when Hermes Desktop offers a Turkish interface language.

In 1.1.3, Chat and Compare measure paragraph width in the selected font and narrow it to fit the window. If Desktop cannot read your Saved Looks list, new looks are saved separately without overwriting it. This protects the original data; it does not repair damaged looks.

In the candidate, open **Settings → Plugins → Readmorph** to change appearance. There is no separate Aa menu in chat or inside the panel. Seven icon buttons switch between Themes, Typography, Colors, Layout, Sidebar, Reading and Accessibility; each has a tooltip, and the active category's title sits below them with its reset icon where one exists. Press and hold **Hold to compare** to see the saved look, release to return to your draft; there is no separate Preview tab. The footer has only Discard and Save, plus messages that need your action and a short Undo after Restore or delete. The screenshots below illustrate 1.1.2, not evidence from candidate acceptance.

![Beacon selected among eight theme cards, with a live reply preview and Compare on the left](https://raw.githubusercontent.com/Kamikodo/readmorph/f22cd4627a28a3ed501e47c3d9264a524091d0c2/assets/screenshots/03-themes.png)

*Beacon in Live Preview. Start with one of eight presets or keep Hermes Original. Choose light or dark appearance; use Compare before you save.*

## The same reply, before and after

**Hermes Original** — captured in a clean Desktop profile before Readmorph was installed.

![Hermes Desktop chat with Readmorph absent: a question about three shelves and the default reply](https://raw.githubusercontent.com/Kamikodo/readmorph/f22cd4627a28a3ed501e47c3d9264a524091d0c2/assets/screenshots/01-hermes-original.png)

**Velvet** — same words and crop, with colored headings and labels.

![The same reply with Velvet’s purple heading and orange labels](https://raw.githubusercontent.com/Kamikodo/readmorph/f22cd4627a28a3ed501e47c3d9264a524091d0c2/assets/screenshots/02-readmorph-velvet.png)

## Tune the details

**Typography & Layout.** Choose a font, adjust line spacing and set the width of a reply in the panel. Keep the combination in Saved Looks.

**Sidebar.** In the Redesigned interface, give Hermes' sidebar a quieter look: a compact sans-serif heading, transparent tools, a flat agent card, a 12px gutter, 30px projects and 28px chats (Compact), a corner radius, and status colors (Ready: green dot for settled chats, Busy: red spinner; unread, waiting and error marks stay Hermes'). Hermes keeps its controls, resizing, status names and reduced-motion behavior. Turn it off for Hermes' own sidebar.

![Readmorph Sidebar in dark and light: Chats heading, New chat, projects with green Ready dots and a red Working spinner](assets/screenshots/12-sidebar.png)

*Rendered preview, not a screen capture: the live Hermes 1.0.0 sidebar markup with Readmorph 1.3.0, drawn with the app's own CSS in Chrome; chat and project names replaced with samples.*

**Colors.** Pick a shade in Spectrum or enter HEX, RGB or HSL. Check the contrast; adjust opacity for highlights, table rows and table lines. Other color roles stay opaque.

![Spectrum color picker with a blue table row set to 48% opacity](https://raw.githubusercontent.com/Kamikodo/readmorph/f22cd4627a28a3ed501e47c3d9264a524091d0c2/assets/screenshots/05-spectrum-opacity.png)

**Short Answers** is optional and off by default. It adds a [fixed instruction](sabit-kural.txt) to supported requests, not to existing replies. Turning off appearance changes does not turn it off.

<details>
<summary>Typography and Layout</summary>

![Typography controls for font, size and line spacing](https://raw.githubusercontent.com/Kamikodo/readmorph/f22cd4627a28a3ed501e47c3d9264a524091d0c2/assets/screenshots/04-typography.png)

![Layout controls for message spacing and the width of a reply](https://raw.githubusercontent.com/Kamikodo/readmorph/f22cd4627a28a3ed501e47c3d9264a524091d0c2/assets/screenshots/06-layout.png)

</details>

<details>
<summary>Saved Looks</summary>

![Paper study selected under My themes](https://raw.githubusercontent.com/Kamikodo/readmorph/f22cd4627a28a3ed501e47c3d9264a524091d0c2/assets/screenshots/07-saved-looks.png)

</details>

<details>
<summary>Light Ember and dark Midnight</summary>

![A sample reply with the light Ember appearance](https://raw.githubusercontent.com/Kamikodo/readmorph/f22cd4627a28a3ed501e47c3d9264a524091d0c2/assets/screenshots/10-light-ember.png)

![The same reply with the dark Midnight appearance](https://raw.githubusercontent.com/Kamikodo/readmorph/f22cd4627a28a3ed501e47c3d9264a524091d0c2/assets/screenshots/11-dark-midnight.png)

</details>

<details>
<summary>Short Answers</summary>

![Short answers control in the Layout panel](https://raw.githubusercontent.com/Kamikodo/readmorph/f22cd4627a28a3ed501e47c3d9264a524091d0c2/assets/screenshots/09-short-answers.png)

</details>

## Get started

New to Readmorph? [Find your profile folder and install](docs/INSTALL.md#first-installation). Already using it? [Back up your looks before upgrading](docs/INSTALL.md#upgrade-an-existing-installation). [Uninstall or roll back](docs/INSTALL.md#undo-an-installation-or-upgrade).

**Compatibility:** Verified on Hermes Desktop 1.0.0 (macOS, git install) in the Redesigned interface. Classic receives the same rules as 1.1.4; it was not re-run on Hermes 1.0.0. No minimum host version or cross-platform range is established. Readmorph uses internal selectors, private React state and a non-SDK text-attachment bridge. See [security and data access](SECURITY.md) before enabling it.

[Contribute](CONTRIBUTING.md) · [Report an issue](https://github.com/Kamikodo/readmorph/issues/new/choose) · [Earlier MIT license](LICENSE-Reading-Theme-MIT) · [Third-party notices](THIRD_PARTY_NOTICES) · [Media](https://github.com/Kamikodo/readmorph/blob/f22cd4627a28a3ed501e47c3d9264a524091d0c2/docs/MEDIA.md) · [Trademarks](https://github.com/Kamikodo/readmorph/blob/f22cd4627a28a3ed501e47c3d9264a524091d0c2/TRADEMARKS.md)
