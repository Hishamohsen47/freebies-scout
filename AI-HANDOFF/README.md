# Freebies Scout maintenance handoff

Start here for app or automation changes. Use [SCOUT.md](../SCOUT.md) for researching offers. [README.md](../README.md) explains how to use the app.

## Where to work

| Change | Entry point |
| --- | --- |
| Dashboard, local progress, imports or deadline logic | [index.html](../index.html), including its embedded seed and browser script |
| Install and offline loading | [sw.js](../sw.js) and [manifest.webmanifest](../manifest.webmanifest) |
| Sources, ranking and retention | [robot/sources.json](../robot/sources.json) and [robot/fetch-leads.mjs](../robot/fetch-leads.mjs) |
| Checked offers and corrections | [scout.json](../scout.json) and the contract in [CLAUDE.md](../CLAUDE.md) |
| Telegram or deployment | [robot/telegram.mjs](../robot/telegram.mjs) and [Daily leads](../.github/workflows/leads.yml) |

## Compatibility

- Keep the browser storage keys, origin and backup format compatible. Real progress stays on the user's device. Use fixtures or a separate browser profile when testing imports and restores.
- The app matches catalog entries by normalized name and deadlines by description. Use the existing name or description for a correction. Keep IDs, local edits, statuses and deletion markers working across updates.
- Advance the seed version when publishing embedded catalog changes. Advance the scout timestamp whenever publishing checked changes. Keep the seed script tag compatible with the Node readers.
- Treat leads.json as generated output. Keep its lead IDs and Telegram date marker compatible with previous runs. Verify eligibility, dates and cost with the organizer before adding a lead to scout.json.
- GitHub Pages is public. Keep personal backups, credentials and private notes out of repository files and job logs.
- New exports use a `Freebies Scout` backup envelope with `backupVersion: 1`, `exportedOn`, and a `state` payload. Imports still accept older raw state files. Upload exported JSON only to a private Drive folder, and keep dated copies so an older version can be restored.
- Before restoring, the app previews the backup's date and counts. It asks whether to download the current state first. Preserve this safeguard when changing the backup UI or format.
- `leads.json` stores the last 14 `sourceHistory` runs. Each newly collected lead has a stable `sourceId`; for Google News this identifies the query, while `source` remains the publisher shown to the user. Older leads without `sourceId` remain readable.
- Canonical's Greenhouse Job Board API is read-only and public. Its parser only keeps locations that explicitly say Egypt, Cairo, Alexandria, or worldwide. EMEA alone is intentionally ambiguous and excluded. Remotive uses the same narrow location list.
- The More screen labels sources as contributing, quiet, or failed. A contributing source added at least one lead in the latest run. A quiet source answered but added none. A failed source did not answer successfully.

## Verify and release

1. Use Node.js 24. Run `node --test` and `node robot/list-names.mjs`. Run `node --check` on edited scripts.
2. Serve the checkout over HTTP on localhost. Open Today, Leads, Games and Deadlines. For a storage change, import a fixture backup, verify its date/count preview, accept the pre-restore download, reload, and confirm notes and status persist. For a cache change, wait for service worker control, switch offline, and reload the app.
3. Merge through a pull request after Checks passes. A push to main republishes Pages. Confirm the deploy job and open the live app.
4. When changing the collector, inspect the next scheduled run and the source report under More. Check contribution/failure trends over multiple runs before removing sources. Manual Daily leads runs may send a Telegram digest, so use fixtures for routine tests.
5. Revert the offending change if a rollout fails. Keep the previous storage format readable so existing backups remain usable.

See [the upgrade backlog](ROADMAP.md) for follow-up work. Update those notes when shipping a change.

## Verified offers on Today

For a currently available offer, add the optional fields `cost`, `eligibility` and `checkedOn` (YYYY-MM-DD) to the existing scout item. Use `closesOn` (YYYY-MM-DD) for a published deadline. Use the organizer's direct HTTPS page as `link`. Preserve the existing item name for corrections. The panel ignores past deadlines and items that were skipped, claimed or deleted on that device.

Use the optional top-level `watchlist` array for future calls with no confirmed opening, with `name`, `link` and `note` per entry. Keep the watchlist small. When the organizer confirms a date, move the entry into the regular scout items and deadlines. Update the scout timestamp when publishing either kind of change.


## Scoring and Top Picks

The app calculates an estimated match score locally. The unchecked robot feed is never treated as verified just from its score. Supply the verified scout entry with its official HTTPS link, explicit cost and eligibility, checkedOn, and closesOn if confirmed. Optional `leadId` or `leadIds` tie the checked result to collected headlines whose publisher URLs differ; keep them to respect previous dismissals and prevent duplicates. Do not change an existing entry name. High-scoring eligible free offers are promoted automatically, but user-edited or skipped items and deletion markers take precedence. Verification freshness is 30 days for evergreen offers and 14 days for deadline-based offers. The app does not perform AI verification of live official pages in Phase 3.

## Topic coverage

Keep source topic keys stable (`career`, `ai`, `data`, `business`, `creative`, `engineering`, `agriculture`, `local`, `travel`, `gaming`, `other`). `lead-topics.mjs` and the embedded browser topic classifier share the same classification rules; tests enforce compatible coverage. URLs and provider source names stay stable. New source health is visible in More; a quiet valid result is not a failure. `--dry-run --expanded-only` probes the latest expanded sources without writing or notification.


## Phase 11 maintenance policy

- The original vivid ticket-book identity is intentional; keep the red header (#D93A26), golden Top Picks (#FFCC29), blue useful stubs and ticket icon. Preserve both theme and density preferences. Do not replace the identity with a muted generic dashboard.
- Today uses the same live deadline strip as Deadlines; route moves the existing element rather than creating duplicate IDs. Tests verify the colors and placement on mobile and desktop.
- Review source history weekly and look for repeated failures or sustained low contribution before tuning. At final audit, 59 of 62 sources responded, six contributed, and only two runs were retained. More observations are needed before changes to quiet sources. Keep the existing schedule and Telegram configuration.
- Export private backups periodically. Merging is explicit, on-device and conflict-reviewed; restore still replaces state. Use fixture data only for tests. Monitor Checks and Pages after changes; rollback by reverting the affected PR, never by clearing browser storage.
