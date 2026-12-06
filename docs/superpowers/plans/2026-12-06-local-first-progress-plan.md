# Local-First Progress Safety Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make browser progress recoverable through trustworthy versioned backups and make source usefulness visible without adding accounts or a server.

**Architecture:** Keep the existing localStorage state and static app. Wrap newly exported state in a small metadata envelope while importing both envelope and legacy raw state. Derive source health from the existing `leads.json.sources` report and render it in More.

**Tech Stack:** Vanilla JavaScript in `index.html`, Node.js 24 tests, generated JSON from the existing leads robot, GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-06-local-first-progress-design.md`

## Global Constraints

- Preserve the existing localStorage key and backup state fields.
- Accept legacy raw backup objects.
- Do not add Google OAuth, automatic uploads, or a backend.
- Keep `leads.json` robot-owned.
- Do not overwrite local edits or claimed items through scout refreshes.

## Review Focus

- A malformed backup must leave current progress untouched. Test in Task 1.
- A legacy raw backup must still restore. Test in Task 1.
- A new backup must include metadata and the full state payload. Test in Task 1.
- A source with zero additions, a failed source, and a contributing source must be distinguishable. Test in Task 2.
- The static app and robot scripts must remain syntactically valid. Verify in Task 3.

### Task 1: Versioned backup export and safe import

**Files:**
- Modify: `index.html` around `exportBackup`, `importBackup`, and More rendering
- Test: `tests/reliability.test.mjs`

**Interfaces:**
- Produce `backupEnvelope(state, today)` and `readBackup(text)` helpers inside the app script.
- Keep `adopt(state)` as the existing state application path.

- [x] Write failing tests for envelope metadata, legacy import, and malformed import safety.
- [x] Run the focused tests and confirm they fail before implementation.
- [x] Implement envelope creation with `backupVersion: 1`, app name, export date, and `state`.
- [x] Update export to serialize the envelope and record the backup date.
- [x] Update import to unwrap the envelope or accept a legacy raw state, validate before adoption, and report errors without mutation.
- [x] Add More copy that identifies the last backup and points to a private Drive folder as a manual destination.
- [x] Run the focused tests and confirm they pass.

### Task 2: Source health summary

**Files:**
- Modify: `robot/fetch-leads.mjs` source report output
- Modify: `index.html` More rendering
- Test: `tests/reliability.test.mjs`

**Interfaces:**
- Produce a pure `summarizeSources(sources, leads)` helper in the testable app/robot boundary.
- Store only compact per-source fields in `leads.json` and retain existing fields.

- [x] Write failing tests for failed, zero-yield, and contributing sources.
- [x] Run the focused tests and confirm they fail before implementation.
- [x] Add source summary fields without changing lead collection behavior.
- [x] Render the latest summary under More with plain labels and the last collection time.
- [x] Run the focused tests and confirm they pass.

### Task 3: Documentation and release verification

**Files:**
- Modify: `AI-HANDOFF/README.md`
- Modify: `AI-HANDOFF/ROADMAP.md`
- Modify: `README.md`

- [x] Document the backup envelope, legacy compatibility, private Drive workflow, and source-health interpretation.
- [x] Run `node --test`.
- [x] Run `node --check` for all edited JavaScript files.
- [x] Run `node robot/list-names.mjs` and `git diff --check`.
- [ ] Commit the branch and open a pull request for deployment.
