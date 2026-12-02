# Security and data access

Readmorph 1.1.2 runs inside the Hermes Desktop renderer and the active profile’s agent. It is not a security boundary. If you need a theme limited to documented SDK calls, do not enable the Desktop component. Identify the candidate by Kamikodo’s source commit and package SHA-256: the earlier Reading Theme package also used version 1.1.0.

| Action | What the plugin can access or change |
| --- | --- |
| Displaying a conversation | It observes the host document, targets internal selectors, applies global styles, adds message actions, and changes JSON markup and diagram SVG. It can inspect React’s private message state to obtain text beyond what is visible. A Desktop update may change what it reads or formats; visual switches do not isolate the plugin. |
| Editing a message with a text attachment | The edit path can obtain the attachment path and call the non-SDK `window.hermesDesktop.readFileText` bridge. If the host permits the read, text can be inserted into a focused, empty editor. This is not a file picker or a guarantee that a file is safe to expose. The action does not itself send the text. Review the editor before sending: sending it can disclose the inserted contents to the configured model provider. |
| Copying messages, code or tables | A copy action can put conversation content on the operating-system clipboard. A table may be copied as plain text and HTML; do not assume spreadsheet formula handling is identical for both. Use a plain-text editor to inspect untrusted cells before importing them. |
| Saving settings | Named looks and display choices use Desktop plugin storage and some host appearance settings. The plugin dashboard reads/writes the active profile’s `okuma-temasi-short-answers.json` boolean. This is separate from the appearance switch. |
| Generating an answer | If Short answers is on, the fixed instruction is sent as part of the normal Desktop request to the configured provider. Turn it off before the next turn if you do not want the addition. There is no separate service needed for this feature. |

**If something looks wrong:** do not send the edited message or paste the clipboard into another application. Turn off Short answers separately, disable the plugin through the host, and restart. Use the [rollback procedure](docs/INSTALL.md#undo-an-installation-or-upgrade) if the problem followed an update.

**Reporting a concern:** use private vulnerability reporting on the project’s repository **if the Security tab offers it**. Otherwise, ask the publisher for a private contact through the channel where you received the package, without disclosing the issue publicly. Include the plugin version, host build, affected feature, and steps using synthetic text and a disposable profile. Do not send real chats, attachment contents or paths, profile backups, credentials, or unredacted logs. No dedicated inbox or response deadline is promised.
