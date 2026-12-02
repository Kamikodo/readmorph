# Install Readmorph 1.1.2

**[Install ZIP](https://github.com/Kamikodo/readmorph/releases/download/v1.1.2/Readmorph-1.1.2.zip)** · [Checksums](https://github.com/Kamikodo/readmorph/releases/download/v1.1.2/SHA256SUMS) · [Build from source](../DEVELOPMENT.md)

Use the install ZIP, not the source archive. Start with a disposable profile. Hermes must support unified agent/Desktop plugins, the Desktop SDK, React, the dashboard API and request middleware. Read the [data-access notes](../SECURITY.md); a minimum host version has not been established.

## Find the profile folder

Note which profile you are using in Hermes Desktop. In a terminal on the **same machine**, run the following if its name is `default`:

```sh
hermes profile show default
```

For a named profile, replace `default` with that exact profile name. The command **shows the named profile**; it does not tell you which profile a Desktop window is using or switch profiles. Read the `Path:` line. On a standard macOS default installation, it points to your home folder’s `.hermes` directory. In that example the destination is `~/.hermes/plugins/okuma-temasi/`. For any other `Path:`, append `plugins/okuma-temasi/` there instead. If you cannot match the profile to the window, stop before copying.

## First installation

Before copying files, [find the plugin folder for your active profile](#find-the-profile-folder).

1. Download the install ZIP and compare its SHA-256 with [SHA256SUMS](https://github.com/Kamikodo/readmorph/releases/download/v1.1.2/SHA256SUMS). Extract it to a staging folder. Find `plugin.yaml`: its containing folder is the package root.
2. Fully quit Desktop and stop the host using the target profile. If Readmorph is already installed or a former `reading-theme` copy is present, use the **upgrade** section instead.
3. Put the whole package in the profile folder identified above. The final path must end in `plugins/okuma-temasi/plugin.yaml`, with `dashboard/` and `desktop/` beside the manifest. Do not copy only `plugin.js` or install a second Desktop mirror.
4. Reopen the same profile. In **Capabilities → Plugins**, enable the agent and Desktop components as needed. Open **Settings → Plugins → Readmorph**. One panel and one set of actions should appear; try Beacon in Live Preview before saving a change.

## Upgrade an existing installation

1. Record the installed components, their enabled states, Saved Looks, selected appearance and Short Answers. **A copy of the plugin folder is not a backup of your looks.** If the settings you want to keep cannot be backed up and restored, do not upgrade that profile.
2. Quit Desktop and stop the affected host. Preserve the verified old package and any matching Desktop mirror outside all plugin discovery folders. Use `.hermes-package.json` to check mirror ownership; stop if it belongs to another profile or is unclear. Keep pre-upgrade preferences: older releases cannot read a translucent 1.1.2 look.
3. Place the verified complete 1.1.2 package in the empty destination; never merge versions. Reopen the same profile with the previous enablement settings. After a restart, check that your looks and Short Answers state are preserved and no duplicate actions appear.

## Undo an installation or upgrade

For a downgrade, use the preferences saved **before** upgrading rather than importing a translucent look into the older version. Restore only the settings you backed up for this plugin; if no backup exists, do not assume the previous looks can be recovered.

Quit Desktop and stop the affected host. Move only the verified new package out of discovery. If a Desktop mirror remains, move it aside only after checking that its package marker points to this installation. For an upgrade, restore backed-up product directories to their exact original locations without merging; restore the previous enabled states. For a fresh install, leave previously absent components absent. Restart the same profile and check the panel, actions, named looks and Short answers against your notes. The same procedure applies if the first launch fails.

Uninstalling code need not erase settings. Appearance and named looks use Desktop plugin storage; theme and chat scale can affect host settings. Short answers uses a separate `okuma-temasi-short-answers.json` in the active profile root. If intentionally resetting that preference, back it up first; removing only that file while the host is stopped restores the default **off** state. Do not replace or delete the profile or Electron user data. **Restore defaults** is not a package rollback.
