# Readmorph for Hermes Desktop

**Read on your terms.**

Readmorph lets you set how a conversation reads: the width of a reply, the space between lines, the contrast of a code block, and the colors of a table. Preview a change before saving it, or save a named look and switch back to it later. The settings panel is available in English and Turkish.

**Version 1.1.2** · Independent community plugin by Kamikodo · Repository: `Kamikodo/readmorph`. This is not an official Marketplace listing.

[Install, upgrade or roll back](docs/INSTALL.md) · [Security and data access](SECURITY.md) · [Changelog](CHANGELOG.md)

The [v1.1.2 release](https://github.com/Kamikodo/readmorph/releases/tag/v1.1.2) is the download page for this edition.

## Before and after

The same conversation, at the same scroll position and crop, in Hermes Desktop:

| Hermes Original | Readmorph · Velvet |
| --- | --- |
| ![Original Hermes reply](assets/screenshots/01-hermes-original.png) | ![The same reply with Velvet applied](assets/screenshots/02-readmorph-velvet.png) |

## Try a look

1. Open **Settings → Plugins → Readmorph**. Choose a palette in [Themes](assets/screenshots/03-themes.png). Compare [light Ember](assets/screenshots/10-light-ember.png) with [dark Midnight](assets/screenshots/11-dark-midnight.png).
2. In [Typography](assets/screenshots/04-typography.png), adjust the body font, size and line height. Use [Layout](assets/screenshots/06-layout.png) to change content spacing.
3. Open [Colors](assets/screenshots/05-spectrum-opacity.png) to edit a role in HEX, RGB or HSL. Use the pointer or arrow keys in the Spectrum; hold Shift for larger steps. **Highlight**, **Table rows** and **Table lines** support opacity. Other roles remain opaque.
4. Preview the result, then save. Use [Saved Looks](assets/screenshots/07-saved-looks.png) to keep a named combination or [Quick Settings](assets/screenshots/08-quick-settings.png) for a change from the title bar.

[Short answers](assets/screenshots/09-short-answers.png) is a separate, optional setting under **Layout**, off by default. When on, the plugin adds a [fixed instruction](sabit-kural.txt) to supported Desktop model requests. It does not rewrite old chats or guarantee shorter replies. Turning off appearance changes alone does not disable it.

## Source and permissions

The [build guide](DEVELOPMENT.md) explains how to check the generated Desktop entry and build a local install ZIP. The verified product source for this edition is `b0025372e83a1595636f891c1f2beed51d35fca3`; the publication documents and media are separate from that baseline.

Readmorph’s own code is [GPL-3.0-only](LICENSE). Earlier MIT distributions keep their [original permissions](LICENSE-Reading-Theme-MIT). Font, icon and palette terms are listed in the [third-party notices](THIRD_PARTY_NOTICES) and [license texts](licenses/). The code license does not grant rights to the [screenshots](docs/MEDIA.md). See [project and fork naming](TRADEMARKS.md).
