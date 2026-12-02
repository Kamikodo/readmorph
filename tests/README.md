# Isolated QA

**1.1.4 two-shell candidate:** In the private audit checkout, run `bash ../audits/v1.1.4/kabul/run.sh --check` from the source root for syntax only. After the release build, set `QA_CANDIDATE` to the absolute root of the verified, extracted 1.1.4 package and use `--accept` instead. This is a renderer + fixture-host test, not packaged Desktop acceptance. It uses one fresh profile and one loopback renderer origin across the 1.1.3 seed, candidate upgrade, Classic / Portal / Classic and process restart. Do not substitute `kabul.sh` or the rollback rehearsal: those are separate historical suites and may create a backup. The private runner's README lists the prerequisites and evidence.

**Source ZIP, Node.js only:** From the source root, run `node tests/alpha-electron.cjs --check-fixture`. It reads the archived `tests/fixtures/contrast-reference-srgb.csv` and checks ten sRGB vectors. It does not need Git history, Docker, Desktop or a QA directory in the parent folder. This is not a UI acceptance test.

**Full 1.1.2 acceptance on macOS:** `bash tests/kabul.sh` requires a clone containing both baseline Git objects, Node.js, Docker and a local image matching the digest in `tests/kontrol.sh`. Set `QA_DESKTOP` to a built `apps/desktop` in the Hermes source tree (including Electron and Playwright) and `QA_PYTHON` to a local backend Python executable compatible with that build. A plain ZIP cannot run historical acceptance even with both paths set: the test does not substitute newer files from the archive for the original bytes.

`kabul.sh` checks the package and CLI in a container with networking disabled, then runs two Electron tests. Run `node tests/electron.cjs` for the standalone Desktop regression that needs no history. The baseline rehearsal, `node tests/alpha-electron.cjs --prepare`, requires the pinned 1.1.1 Git object and the same local Desktop prerequisites. The alpha run tests a 1.1.2 restart separately from a rollback to 1.1.1 using a backup with opaque colors.

The runner creates a unique private directory for each run in writable temporary storage (set `TMPDIR` to choose the location). The `PNG directory:` line identifies the `screenshots/` directory. Collect only the PNGs; do not distribute the isolated HOME, Electron userData, backups or machine-specific paths. The Electron test uses the macOS `sandbox-exec` and `lsof` tools. Model responses come only over loopback.

From the unified source root, using the local Docker image with networking disabled:

```sh
bash tests/kontrol.sh
```

Do not run `lifecycle.py` or `preference.py` on the host. `/candidate` is a read-only source mount; `/tmp/qa-home` and `/opt/data` are inside the container. HOME, the Git source and both new profiles are temporary. A failed prerequisite or behavior check produces a nonzero exit status. The runner does not bypass CLI approval or scanning.

The full CLI run uses local Git sources for 1.1.0 (`2096f45cc9f69b94bf39f8d94a66131268a67b83`) and 1.1.1 (`4c9bcf24cadb9543113268e56eb6df21056db3c8`), plus the 1.1.2 package from the working tree. It upgrades one of two profiles, uninstalls the plugin and restores that profile to the pinned 1.1.1 version. It verifies the actual CLI result against the installed Git SHA, manifest, enablement state and preference API. An SDK test double exercises the JS notifications in Turkish and English. The B text and backend bytes are checked against the baseline; the historical request matrix is not rerun.

`candidate.py` also pins the 1.1.1 Desktop JS digest. For the historical check, it reverses the display-name and license-header changes **only in the 1.1.0 Git blob**, at the specified lines and occurrence counts. It compares the resulting Desktop JS SHA-256 with that of baseline `58bb968cb4a75dc42196360b1f8445f4790c6269`. Two separate temporary builds are checked against the source for matching file lists and bytes. Separate digests protect the full GPLv3 text, the historical MIT notice and the 12 third-party notices. This does not test pixel or screen parity in the actual Desktop app. It checks the per-profile Short answers preference, but not Electron localStorage, personal saved looks, live updates, external catalogs or publication. The 32 earlier real-Desktop cases and their PNG evidence remain in the private acceptance archive; this command does not count them as passing.
