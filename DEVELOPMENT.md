# Developing Readmorph

This repository is a unified Hermes plugin, not an installer. `plugin.yaml`, the Python entry point, dashboard backend and `desktop/plugin.js` live in one repository root. The internal ID is `okuma-temasi`. Do not install just the `desktop` or `src` subdirectory. Users migrating from a manual installation must first follow the [install and rollback guide](docs/INSTALL.md) to avoid a duplicate Desktop plugin. Back up the old installation and preferences outside plugin discovery directories.

## Historical release: 1.1.2

Kamikodo published Readmorph 1.1.2 as an independent [GitHub release](https://github.com/Kamikodo/readmorph/releases/tag/v1.1.2), not through the official Marketplace. The release's `COMMIT` records the local production Git commit, `b0025372e83a1595636f891c1f2beed51d35fca3`, not the public commit tagged `v1.1.2`, `83c4206030348db0e0db539b6d63db560556814a`.

The two ZIPs uploaded by Kamikodo are the install package and its matching editable source. Verify each against its entry in `SHA256SUMS`. GitHub’s automatic “Source code” archives are snapshots of the public tag, not either of the uploaded ZIPs. To install from the public repository, pin the tagged commit:

```sh
hermes plugins install https://github.com/kamikodo/readmorph.git --ref 83c4206030348db0e0db539b6d63db560556814a --enable
```

Use the intended profile, not an arbitrary default. Verify trust in the commit independently: the plugin runs code in both the agent and Desktop processes. See SECURITY.md for the Desktop compatibility and local file-access risks.

## Build an install ZIP

From a clean checkout, choose fresh output locations outside the repository. The following commands refuse to replace existing outputs:

```sh
node scripts/build.mjs --check
node scripts/build.mjs ../readmorph-stage
python3 scripts/zip.py ../readmorph-stage ../Readmorph-1.4.2.zip
```

The generated Desktop file is checked against the modular sources and embedded font. The packager verifies the whole staged tree against an explicit runtime allowlist. Development tests, local repositories, accounts and private audit evidence do not belong in the install ZIP. The packager also writes `SHA256SUMS` beside the ZIP; check it with `shasum -a 256 -c SHA256SUMS` in that folder. ZIP entries carry the last commit time (or `SOURCE_DATE_EPOCH` when set), so the same commit gives the same bytes. To verify reproducibility, build into another new directory and compare the resulting ZIPs byte for byte. A matching SHA-256 is an integrity check, not a publisher signature.

After editing `src/`, regenerate `desktop/plugin.js` with `node scripts/build.mjs --print-js > desktop/plugin.js` before staging. Distribute the matching editable source from the same commit alongside the install ZIP, including all of `src/` (modules, CSS and font), backend files, notices and both build scripts. Use a tracked source archive without `.git` or local paths. Record the commit and the SHA-256 of each archive.

## Color storage and consumers

`model.js:roleHex` permits `#RRGGBBAA` only for `highlight`, `tableStripe` and `tableLine`. `theme-css.js:textCSS` sends highlight to `mark` / `[data-highlighted]`; `addons/color-extras.js:tables` and `addons/graphite-colors.js:chat` send row and line values to CSS backgrounds and borders, including the pinned-column stripe in `addons/table-code.js`. None of the three is returned by `colors()` as an SDK token. Other roles, including `selection` (also the SDK midground) and native Bold, use the existing opaque validation. No migration runs. A fully opaque edit writes six digits; the old version cannot read a new translucent look, so restore a pre-upgrade backup if downgrading.

## Tests

The README compares Hermes Original with Readmorph Velvet. It is not a comparison with Creative V3. No matched Creative V3 capture or test result is identified in these publication notes; do not infer feature parity, visual differences or superiority from that pair.

See tests/README.md for isolated lifecycle tests. Historical visual checks and model comparisons are separate evidence, not new passes for an untested host or release. Plugin validation warnings about host markup and a private helper matter even if the validator exits successfully. Do not route around them or claim Marketplace endorsement.
