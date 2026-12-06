# Local-First Progress Safety Design

## Intent

Make Freebies Scout easier to recover and maintain while preserving its current offline, no-account model. The user should be able to export a trustworthy backup, understand when progress was last backed up, and inspect whether the daily sources are producing useful results.

## Goals

- Make backup and restore status visible on the More screen and Today when progress exists.
- Keep the existing JSON backup format readable and preserve statuses, notes, local edits, deleted entries, focus data, and scout state.
- Add a small source-quality summary based on generated `leads.json` so source failures and zero-yield sources are visible.
- Add deterministic fixtures for backup validation and source report calculations.
- Keep Google Drive as a manual destination for exported backup files.

## Non-goals

- No Google sign-in, OAuth, automatic upload, or server.
- No two-way phone and PC synchronization.
- No change to the public catalog or the existing local-storage key.

## Constraints

- The app remains a single static `index.html` with its current service worker and GitHub Pages deployment.
- Existing backups must continue to import.
- User-edited or claimed items must not be overwritten by a restore or scout refresh without the existing merge rules.
- Generated `leads.json` remains robot-owned.

## Approach

Add a versioned backup metadata envelope only to newly exported files while accepting the current raw state object during import. Store `lastBackup` and a backup format version in the existing browser state. Show a concise backup status with an export action and restore guidance. Derive source health in the collector from each run's existing source report, including added count, lead count, and failure state, then render the summary under More. Keep the source calculation as a pure function so Node tests can cover it without network access.

## Acceptance criteria

- Exported backup JSON contains a format version, export date, app name, and the existing state payload.
- Import accepts both the new envelope and existing raw backups, rejects malformed data without changing current progress, and reports the result.
- The app explains that the exported file can be uploaded to a private Drive folder.
- More shows source health using the latest generated report and distinguishes failed, zero-yield, and contributing sources.
- Tests cover new and legacy backup import, malformed import safety, source health calculations, and existing merge protections.

## Builder decisions

- Use the existing download and file-input flows. This avoids new permissions and keeps the app usable offline.
- Use `backupVersion: 1` as the first envelope version.
- Keep the source summary compact and derived from `leads.json`, so it does not add a second generated data file.
