# Install Readmorph 1.1.2

Start with a disposable profile and a trusted local install ZIP. If you have only this repository, [build the package from source](../DEVELOPMENT.md) first. Do not install a screenshot folder, the `src` tree or `desktop/plugin.js` on its own.

## Before you start

Read the [data-access notes](../SECURITY.md). Readmorph needs a Hermes build that loads a unified agent/Desktop plugin and supplies the Desktop SDK, React, the dashboard API and request middleware. Its editor can read a local text attachment through a host bridge. No minimum host version or general cross-platform compatibility is established.

The verified original 1.1.2 install ZIP has SHA-256 `a00eab94bb235f9b261f4144a1e1300305724128247a67aa36d4037d0da86f8d`. This identifies that archive only; rebuilding with revised documentation produces a different ZIP. Verify a package against an independently trusted checksum, not just its filename.

## Install or upgrade

1. Identify the active profile and its `plugins` directory. Record which Readmorph components were present, their enabled states, your selected and saved looks, and the Short answers setting. Fully quit Desktop and stop any host using that profile.
2. For an upgrade, preserve a private backup outside **all** plugin discovery directories. Inspect the profile’s `plugins/okuma-temasi` and any app-level `desktop-plugins` copy. A former standalone copy may be named `reading-theme`; verify identity from the manifest or JavaScript, not the directory name. Move only confirmed old product directories into the backup and record their original locations. If a Desktop mirror has `.hermes-package.json`, identify its source; stop if it belongs to another profile or ownership is unclear. Keep pre-upgrade preferences for a possible downgrade: an older version cannot read a translucent 1.1.2 look.
3. Extract the package into an empty staging directory. `plugin.yaml`, `__init__.py`, `dashboard/`, `sabit-kural.txt`, `desktop/plugin.js` and the license notices must belong to the same release. Place the complete package at `plugins/okuma-temasi` in the active profile, with `plugin.yaml` immediately inside that directory. Do not overlay a profile or merge old and new files. Hermes manages the Desktop mirror; **do not install a second copy** there.
4. Restart the same profile. In **Capabilities → Plugins**, enable the agent and Desktop surfaces as needed. Open **Settings → Plugins → Readmorph** and check that only one panel and one set of actions appear. After another restart, confirm the expected saved looks and Short answers state. Separate agent and Desktop controls are normal; duplicate actions are not. If something is missing or duplicated, check the discovery locations instead of installing again.

## Undo an installation or upgrade

For a downgrade, use the preferences saved **before** upgrading rather than importing a translucent look into the older version. Restore only the settings you backed up for this plugin; if no backup exists, do not assume the previous looks can be recovered.

Quit Desktop and stop the affected host. Move only the verified new package out of discovery. If a Desktop mirror remains, move it aside only after checking that its package marker points to this installation. For an upgrade, restore backed-up product directories to their exact original locations without merging; restore the previous enabled states. For a fresh install, leave previously absent components absent. Restart the same profile and check the panel, actions, named looks and Short answers against your notes. The same procedure applies if the first launch fails.

Uninstalling code need not erase settings. Appearance and named looks use Desktop plugin storage; theme and chat scale can affect host settings. Short answers uses a separate `okuma-temasi-short-answers.json` in the active profile root. If intentionally resetting that preference, back it up first; removing only that file while the host is stopped restores the default **off** state. Do not replace or delete the profile or Electron user data. **Restore defaults** is not a package rollback.
