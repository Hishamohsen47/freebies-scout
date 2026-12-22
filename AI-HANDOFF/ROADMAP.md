# Upgrade backlog

## Shipped in the reliability pass

- Today starts a games refresh when the cache is stale. Provider failures retain the last successful list. GamerPower's empty-result status is handled separately.
- Queued collectors read current main before reading the Telegram send marker. Expired or rejected headlines no longer suppress fresh matches during deduplication.
- Added automated checks and the first checked scout item.
- Backup restore now previews the saved date and counts and offers a current-progress download before replacing local state.
- News leads retain an internal search-source key while keeping the publisher name visible. Source results keep a 14-run history, and the More panel shows contribution and failure rates.
- Added strict Egypt/worldwide eligibility for Canonical's public Greenhouse feed. EMEA-only roles are excluded. Remotive locations now use the same explicit-location rule, including Arabic Egypt locations.
- Added Arabic MSMEDA opportunity search and a British Council Egypt arts-call search. These are leads to review; the latter may have partner/eligibility restrictions.
- Added three verified freebies: Microsoft's Power BI Supplier Quality sample, Google's Analytics demo account, and Poly Haven's CC0 assets for photography composites.

## Next upgrades

1. **Real-browser restore/offline check.** Node reliability tests pass, but this workspace's browser could not reach its localhost server. Verify older-backup restore, current-state download, reload, app upgrade, and offline reopen in a browser that can access the local app. Confirm statuses, edits, notes, and deletion markers survive.
2. **Measure source performance.** The 14-run history starts with the first collector run after this change; it does not invent or backfill history. Review several real runs before removing or tuning feeds.
3. **Improve lead relevance from examples.** Add representative Arabic and English examples for explicit location, ambiguous regions, similar headlines from different employers, and true duplicates. Track false positives before changing thresholds.
4. **Games feed resilience.** Measure provider failures from Pages. If browser access is unreliable, publish a last-successful games snapshot through the scheduled workflow while keeping the live refresh.

Keep each upgrade independently reviewable. Confirm that browser storage and offline access still work before broad UI or data changes.

## December 4 update

Today shows verified offers and a watchlist from scout.json. Added official learning options and corrected the Sony and AFAC timing using organizer pages. The automated lead tests now cover three real headline false positives. Remaining priorities are a wider deadline audit, browser backup and offline tests, and multi-run source yield tracking.

## December 6 update

- Versioned backup exports now carry app metadata while imports remain compatible with legacy raw state files. The app explains how to keep dated copies in a private Drive folder.
- More now distinguishes contributing, quiet, and failed lead sources, with kept-lead counts from the latest robot run.
- Tests cover backup safety and source-health classification.

Next: test the export/import flow in a real browser, then measure source yield across several daily runs before removing quiet feeds.

## December 8 update

- Shipped safer restore messaging and a pre-restore current-state download option.
- Added a 14-run source history and fixed search attribution for Google News while preserving publisher labels.
- Added strict Egypt-eligible Canonical roles, MSMEDA and British Council Egypt watch searches, and three official free resources.
- Added English/Arabic eligibility and duplicate fixtures. Automated checks pass; real-browser testing is still pending because the local app could not be reached from the available browser surfaces.


## Baseline reconciliation (December 21)

Restored the three documented resources in scout.json after checking organizer pages. Restored source attribution, rolling 14-run history, Egypt/worldwide job-location checks, Canonical and two watch searches. Added fixtures for location, duplicate titles and source history. Historical data is not backfilled. Real-browser backup/offline validation and live source monitoring remain pending. The next phase is backup, privacy and reliability; automatic verified Top Picks are planned for the subsequent scoring phase.

## Phase 2: backup, privacy and reliability (December 22)

Backup import previews date/counts, optionally downloads current progress before writing, rejects malformed records and unsupported versions, and rolls back the in-memory restore if the browser write fails. Damaged browser data is preserved for download instead of overwritten. Offline caching is restricted to public runtime assets, caches feed snapshots, and bypasses private share-target URL queries. Pages deploys only runtime files; personal maintenance profile details are removed and Telegram requires a configured private destination. Repository history and the existing catalog are preserved. Browser validation uses synthetic data only.

The real-browser fixture test runs in Checks on the GitHub-hosted runner. Local Chrome could not start its debugger in the managed workspace.

## Phase 3 — Intelligent scoring and automatic Top Picks

The browser scores leads out of 100 using personal relevance (30), eligibility (20), free access (20), credibility (10), practical value (10), urgency (10). Unchecked leads with a score of 70+ enter Priority review. Only trusted scout items with current checkedOn, explicit free access, Egypt eligibility and score 90+ qualify for automatic Top Picks. Evergreen checks expire after 30 days, deadline-based checks after 14 days. Unverified scout entries enter review; existing catalog entries and personal choices stay intact. Checked, lower-ranked offers can still enter the catalog through the curated scout feed. The collector's historical keyword score stays compatible; personalized scoring runs on-device. Actual automated verification of organizer pages is Phase 5.

## Phase 4 — Source expansion and personalization

Expanded the source configuration from 44 to 62 entries, introduced two Ashby job boards and official-domain watches aligned with career, AI, learning, e-commerce, creative, engineering and agriculture priorities. Topic tags are assigned by configuration or bilingual fallback, and the Leads topic selector persists locally. A bounded four-request fetch pool processes in deterministic order, and balanced retention protects smaller topics. Two verified evergreen learning resources were added. A read-only Source probe workflow measures the new sources without touching the catalog or sending Telegram. Current source performance is measured over consecutive scheduled runs.


## Phase 5 — Verification and deadline automation

Added explicit English/Arabic full-year deadline extraction, conflicting date and risk flags, current employer-board listing checks, and bounded curated HTTPS link checks (no redirects). Reported deadlines remain unconfirmed and do not become calendar events automatically. Checked closing dates are added automatically. A dated missing link or stale evidence blocks automatic Top Picks; saved data remains intact. Cairo-day reporting and Telegram's separate reported deadline reminders are supported. Link reachability cannot prove cost, eligibility, or offer validity.


## Phase 6 — Smart notifications and Action Center

A private Today action queue groups verified auto picks, confirmed deadlines, priority review and tracked work. Application and registration stages map to the existing In progress status; old backups remain compatible. Topic and minimum match preferences are local. Telegram uses the same scoring rules, separate repository-level preferences, confirmed deadline milestone reminders, a weekly discovery summary, and a bounded delivery ledger carried forward by the collector. No personal progress sync.


## Phase 7 — Analytics and adaptive intelligence

Private dashboard in More with monthly distinct recorded actions, retained lead counts, manually recorded savings and skill labels, current status counts, source contribution and local outcomes. Local signal profile learns from explicit actions and dismissals; the ranking adjustment is bounded at ±10 and can be disabled. Base confidence and auto-save rules remain unchanged. New metadata is compatible with old backup envelopes. No historical activity is invented and no device analytics are sent to GitHub or Telegram.

## Phase 10 — Cross-device continuity

Local backup merge with per-record conflict choices, deletion protection, collision-safe incoming IDs, mapped activity history, and a pre-merge safety export. File checks and backup age, manual private Drive transfer, filtered/progress CSV exports, confirmed calendar export and advisory catalog review. Existing full restore retained; automatic cloud sync remains out of scope.


## Phase 11 — Final optimization and maintenance

Restored the original red header, gold Top Picks and deadline tickets, blue useful items and ticket launcher icon, while preserving all recent features and mobile navigation. Added offline/reconnect feedback and overlap guards for feed requests. Updated the regression tests, maintenance handoff and release notes. Final source snapshot: 59/62 sources responded, six contributed and two historical runs were retained; do not remove feeds based on insufficient evidence. Future work is maintenance driven by real source history and user feedback.
