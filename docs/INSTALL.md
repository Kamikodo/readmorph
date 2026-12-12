# Install Readmorph 1.4.0

> Upgrading from 1.3.1? Export your saved looks first, especially custom Contrast palettes. Read the [changes](../CHANGELOG.md) before saving in 1.4.0.

Readmorph releases are published on the [GitHub releases page](https://github.com/Kamikodo/readmorph/releases). Install 1.4.0 in one of two ways:

- **With Git (recommended):** Hermes tracks the repository and offers updates (see [Install with Git](#install-with-git)).
- **From the ZIP:** use `Readmorph-1.4.0.zip` and `SHA256SUMS` from the same release, never an older package or checksum, and not the source archive. Hermes cannot detect updates for a copied folder; you repeat the upgrade steps for each release.

Requires Hermes Desktop with unified plugin support, the Desktop SDK, React, the dashboard API and request middleware. Read the [data access notes](../SECURITY.md).

## Install with Git

Checked on Hermes 1.0.0 in a separate test profile. Readmorph is not in the Hermes catalog, so Hermes warns that the source is custom (unreviewed).

```sh
hermes plugins install Kamikodo/readmorph
```

This clones the repository into `plugins/okuma-temasi/` of the active profile and records its source and commit. The clone also contains the source and tests. Then enable Readmorph as in step 4 of [First installation](#first-installation).

**Updates.** `hermes plugins check-updates` lists Readmorph with class `git` and shows **update available** once the repository's main branch has a newer commit. Hermes compares commits, not version numbers. Apply the update with `hermes plugins update okuma-temasi`, or with **Update** on the plugin's row in **Capabilities → Plugins** (Hermes draws that button for Git plugins with an update). Then restart the host (`hermes gateway restart`) and check the Desktop build as in step 4 of the upgrade section. Automatic plugin updates are off unless you turn them on (`hermes plugins auto-update`).

**Switching a ZIP installation to Git.** A copied folder shows as `manual` in `hermes plugins check-updates`. Back up your settings as in step 1 of the upgrade section and quit Desktop. Then replace the folder with a tracked clone:

```sh
hermes plugins install Kamikodo/readmorph --force
```

Without `--force` Hermes refuses, because `okuma-temasi` already exists. With it, Hermes replaces the folder's contents with the clone and keeps the plugin's enabled state. The command may still print "installed but not enabled", but `hermes plugins list` showed it enabled. Settings are stored outside the plugin folder and are not touched. `hermes plugins check-updates` then shows `git` and **up to date**. Reopen Desktop and check the build as in step 4 of the upgrade section.

## Find the profile folder

Note which profile you are using in Hermes Desktop. In a terminal on the **same machine**, run the following if its name is `default`:

```sh
hermes profile show default
```

For a named profile, replace `default` with that exact profile name. The command **shows the named profile**; it does not tell you which profile a Desktop window is using or switch profiles. Read the `Path:` line. On a standard macOS default installation, it points to your home folder’s `.hermes` directory. In that example the destination is `~/.hermes/plugins/okuma-temasi/`. For any other `Path:`, append `plugins/okuma-temasi/` there instead. If you cannot match the profile to the window, stop before copying.

## First installation

Before copying files, [find the plugin folder for your active profile](#find-the-profile-folder).

1. On macOS, run `shasum -a 256 Readmorph-1.4.0.zip` and compare the result with that filename’s entry in `SHA256SUMS`. Stop on a mismatch. Extract the verified ZIP to a staging folder. Find `plugin.yaml`: its containing folder is the package root.
2. Fully quit Desktop and stop the host using the target profile. If Readmorph is already installed or a former `reading-theme` copy is present, use the **upgrade** section instead.
3. Put the whole package in the profile folder identified above. The final path must end in `plugins/okuma-temasi/plugin.yaml`, with `dashboard/` and `desktop/` beside the manifest. Do not copy only `plugin.js` or install a second Desktop mirror.
4. Reopen the same profile. In **Capabilities → Plugins**, enable the agent and Desktop components as needed. Open **Settings → Plugins → Readmorph**. One panel and one set of actions should appear; try Beacon in Live Preview before saving a change.

## Upgrade an existing installation

**1.3.0 → 1.3.1** keeps every 1.3.0 record as it is; the three new Sidebar options start off. **1.2.0 → 1.3.x** keeps every 1.2.0 record as it is: 1.3.x reads them unchanged and the Sidebar category starts off. **1.1.3 → 1.3.x** has not been verified; try it in a separate profile first. For any later real upgrade, preserve Desktop plugin preferences (including named looks), the active host theme and chat scale separately, and the active profile’s Short Answers preference if present. Keep those records with the previous package for rollback.

1. Record the installed components, their enabled states, Saved Looks, selected appearance and Short Answers. **A copy of the plugin folder is not a backup of your looks.** Back up the plugin’s `looks-v1-…` files from its private Desktop data folder with Desktop closed. Also save the values of the `localStorage` entries `readmorph.appearance.v1.uygulanan`, `readmorph.appearance.v1.geri` and `readmorph.appearance.v1.current-type` (applied look, restore point, typography) and of the Desktop plugin storage entries `hermes.plugin.okuma-temasi.*` (other choices); in Desktop, **View → Toggle Developer Tools** (Option-Command-I on macOS, Ctrl+Shift+I elsewhere) → Console shows each with `localStorage.getItem('…')`. If the settings you want to keep cannot be backed up and restored, do not upgrade that profile.
2. Quit Desktop and stop the affected host. Preserve the verified old package and any matching Desktop mirror outside all plugin discovery folders. Use `.hermes-package.json` to check mirror ownership; stop if it belongs to another profile or is unclear. Keep pre-upgrade preferences: older releases cannot read a translucent 1.1.2 look.
3. Place the verified complete 1.4.0 package in the empty destination; never merge versions. Reopen the same profile with the previous enablement settings. Open **Settings → Plugins → Readmorph**, not an Aa shortcut. Check your looks and Short Answers after switching between Classic and Redesigned and after restarting.
4. Confirm that Desktop runs the new build. Desktop runs a copy of `desktop/` kept in the app-level `desktop-plugins/okuma-temasi/` folder of its Hermes home (`~/.hermes/desktop-plugins/okuma-temasi/` on a standard macOS installation), and replaces that copy only when the package’s `plugin.js` is newer than the one it last copied. With Desktop reopened, compare the build line of both files; use the plugin folder found above for the first:

   ```sh
   grep -m1 '^// Build:' ~/.hermes/plugins/okuma-temasi/desktop/plugin.js
   grep -m1 '^// Build:' ~/.hermes/desktop-plugins/okuma-temasi/plugin.js
   ```

   The two lines must match; builds made before this line was added (including earlier 1.1.4 builds) have none, so a missing line means an old build. If they differ or the second prints nothing, the old build is still running. Quit Desktop, check that the copy’s `.hermes-package.json` names this package’s `desktop` folder as its `source`, move the `desktop-plugins/okuma-temasi/` folder outside every plugin discovery folder, and reopen Desktop: it copies the package again when that folder is missing. Never edit the copy.

## Undo an installation or upgrade

**Returning to 1.3.1** — Turn off Unified sidebar and Compact Overview and save before downgrading. Restore your backup to recover retired options.

**Going back from 1.3.1 to 1.3.0:** a look is stored with the new Sidebar options only while one of them is on (**Hide project counts**, **Hide “Working” text**, **Section labels**). 1.3.0 cannot read such a look and treats it as unreadable, the same way 1.2.0 treats Sidebar values below. Turn those three options off and **Save** in 1.3.1 first; Saved Looks with any of them on need the same before 1.3.0 can open them. The same holds for **Thin navigation icons** (turn it off) and for the **Clarity** theme, which 1.3.0 does not have: pick another theme and **Save** first.

**Going back from 1.3.0 to 1.2.0:** 1.2.0 cannot read a look that holds Sidebar values. It then treats the applied look as unreadable, turns its theme off and writes nothing, so the record survives for a later 1.3.0. To keep using it in 1.2.0, open **Sidebar** in 1.3.0 first, press **Reset sidebar** and **Save**, then replace the package. Saved Looks saved with Sidebar values stay unreadable in 1.2.0 until they are saved again without them in 1.3.0.

For a downgrade, use the preferences saved **before** upgrading rather than importing a translucent look into the older version. Restore only the settings you backed up for this plugin; if no backup exists, do not assume the previous looks can be recovered.

Quit Desktop and stop the affected host. Move only the verified new package out of discovery. If a Desktop mirror remains, move it aside only after checking that its package marker points to this installation. For an upgrade, restore backed-up product directories to their exact original locations without merging; restore the previous enabled states. For a fresh install, leave previously absent components absent. Restart the same profile and check the panel, actions, named looks and Short answers against your notes. The same procedure applies if the first launch fails.

**Upgrading again after going back to 1.1.2:** 1.2.0 and 1.3.0 keep the applied look, restore point and typography as `localStorage` entries `readmorph.appearance.v1.uygulanan`, `….geri` and `….current-type`; 1.1.2 writes the same records to Desktop plugin storage as `hermes.plugin.okuma-temasi.uygulanan`, `….geri` and `….current-type`. If both copies of one record exist, Readmorph cannot tell which is current and protects both: Readmorph stays off and Save is locked with a message that the appearance record is protected. Nothing is deleted. To leave this state and keep the newer records, open Desktop’s Console as above. For each of the three names that has both copies, save both values with `localStorage.getItem('hermes.plugin.okuma-temasi.<name>')` and `localStorage.getItem('readmorph.appearance.v1.<name>')`, then run `localStorage.removeItem('hermes.plugin.okuma-temasi.<name>')`. Save stays locked meanwhile, so Readmorph writes nothing. Fully quit and reopen Desktop. Choices made under 1.1.2 then exist only in the values you saved.

**Saved looks:** A valid legacy list (including an empty list) stays in Desktop plugin storage. If the SDK cannot read a list, Readmorph leaves that key alone and saves new looks separately. This does not recover the unreadable looks. Back up all of the plugin’s `looks-v1-…` snapshots from its private Desktop data folder as well as its preferences, with Desktop closed. Readmorph normally retains the last two revisions; older verified snapshots go to the OS trash only after the next save is confirmed. If cleanup is unavailable, extra history remains. The SDK limits each snapshot to 4 MiB; an incomplete directory listing is never accepted. Restore them together to the same Desktop data context and renderer origin. Desktop profiles sharing that context share these looks just as they share the legacy list; different Desktop user-data directories do not. Older Readmorph versions do not read these files. If both a readable legacy list and file snapshots are present, or a snapshot cannot be read, named edits stop rather than choosing one copy. Reopen settings after resolving the backup mismatch. Do not edit storage from another version or a backup utility while Desktop is running.

Uninstalling code need not erase settings. Named looks are `looks-v1-…` files in the plugin’s private Desktop data folder (an older list may remain in Desktop plugin storage); the applied look, restore point and typography are `localStorage` entries `readmorph.appearance.v1.*`; other choices use Desktop plugin storage (`hermes.plugin.okuma-temasi.*`); theme and chat scale can affect host settings. Short answers uses a separate `okuma-temasi-short-answers.json` in the active profile root. If intentionally resetting that preference, back it up first; removing only that file while the host is stopped restores the default **off** state. Do not replace or delete the profile or Electron user data. **Restore defaults** is not a package rollback.
