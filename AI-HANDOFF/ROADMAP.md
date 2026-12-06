# Upgrade backlog

## Shipped in the reliability pass

- Today starts a games refresh when the cache is stale. Provider failures retain the last successful list. GamerPower's empty-result status is handled separately.
- Queued collectors read current main before reading the Telegram send marker. Expired or rejected headlines no longer suppress fresh matches during deduplication.
- Added automated checks and the first checked scout item.

## Next upgrades

1. **Backup and offline browser tests.** Automate an older backup import, a reload, an upgrade, and an offline launch. Check that statuses, local edits, notes and deletion markers persist. The current Node checks cover merge behavior with fixtures.
2. **Lead relevance fixtures.** Save representative Arabic and English examples of region eligibility, similar headlines for different employers, and true duplicates. Measure false positives before tuning keyword rules or the similarity threshold.
3. **Games feed resilience.** Measure provider failures from Pages. If browser access is unreliable, publish a last-successful games snapshot through the scheduled workflow while keeping the live refresh.
4. **Source health history.** Track consecutive source failures and surface the last successful collection time. Keep useful older leads available during an upstream outage.

Keep each upgrade independently reviewable. Confirm that browser storage and offline access still work before broad UI or data changes.

## December 4 update

Today shows verified offers and a watchlist from scout.json. Added official learning options and corrected the Sony and AFAC timing using organizer pages. The automated lead tests now cover three real headline false positives. Remaining priorities are a wider deadline audit, browser backup and offline tests, and multi-run source yield tracking.

## December 6 update

- Versioned backup exports now carry app metadata while imports remain compatible with legacy raw state files. The app explains how to keep dated copies in a private Drive folder.
- More now distinguishes contributing, quiet, and failed lead sources, with kept-lead counts from the latest robot run.
- Tests cover backup safety and source-health classification.

Next: test the export/import flow in a real browser, then measure source yield across several daily runs before removing quiet feeds.
