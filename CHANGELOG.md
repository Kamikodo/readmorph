# Changelog

## Readmorph 1.1.2

Kamikodo published [v1.1.2 on GitHub](https://github.com/Kamikodo/readmorph/releases/tag/v1.1.2) as an independent release. See [Development](DEVELOPMENT.md) for the build source, public tag and release archives.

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
