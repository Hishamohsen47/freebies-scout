# Freebies Scout — notes for Claude (or anyone helping Hisham)

For app development and future upgrades, begin with [AI-HANDOFF](AI-HANDOFF/README.md).

This repository is a personal web app that tracks free opportunities for **Hisham** (31, Egypt).
It runs entirely on GitHub Pages: no server, no accounts, no Claude needed to use it.

## Who it's for
- Materials Engineering graduate (GUC), Google Data Analytics certified, Order Handling Specialist (SAP) in supply chain.
- Goals: a **remote job** (analytics, supply chain, engineering or creative), growing **Onza** (his online bag store; he shoots the product photos), personal growth.
- Gear and skills: Fujifilm X-T4; PC with Ryzen 5 5600X + RTX 3060 Ti; Excel, SQL, Power BI, Tableau, R, SAP, SolidWorks, ANSYS, Premiere, Lightroom, Photoshop, DaVinci Resolve. Arabic and English fluent, German and Italian basic.
- Enjoys gaming, photography, filmmaking, calisthenics, travel, tech.

## How the app is built
| File | Role | Who edits it |
| --- | --- | --- |
| `index.html` | The whole app, with built-in data (216 freebies, 41 deadlines as of 30 Nov 2026) in `<script id="seed">` | Only when shipping a new app version |
| `scout.json` | **Checked finds** added after the built-in data. The app merges them on every launch | Claude / a human researcher |
| `leads.json` | Unchecked headlines collected daily by the robot | The robot only, never by hand |
| `robot/sources.json` | Feeds and Google News searches the robot reads | Anyone; add or remove sources freely |
| `robot/fetch-leads.mjs` | The robot itself (Node 24, no dependencies) | Rarely |
| `robot/list-names.mjs` | Prints everything the app already has, to avoid duplicates | Run it, don't edit |
| `.github/workflows/leads.yml` | Runs the robot daily at 03:23 UTC with a 05:41 UTC backup and republishes the site on every push | Rarely |

User progress (statuses, notes, own items) lives in each device's browser storage, **never in this repository**. Nothing you change here can wipe it. The app matches items **by name**, so don't rename an existing item; if a name must change, add the new one and leave the old.

## Adding checked finds (the "scout" job)
1. Run `node robot/list-names.mjs` to see what already exists.
2. Research. **Verify every claim on an official page** (the organiser's own site); news articles are leads, not proof. Skip anything you can't verify.
3. Fit for Hisham: open to Egyptians living in Egypt, aged 31, and actually free (say so in `catch` if something costs money). Prefer items that serve the remote-job hunt, Onza, his gear, or his learning goals.
4. Append to `scout.json`:
   - `items[]`: `{ "name", "category", "what", "catch", "fit": "Top pick|Useful|Nice to have|Not for you", "when", "link": "https://… (official page)", "addedOn": "YYYY-MM-DD" }`
   - `deadlines[]`: `{ "what", "date": "YYYY-MM-DD", "start": "YYYY-MM-DD|null", "end": "YYYY-MM-DD|null", "when": "in words", "todo": "next action", "confidence": "Confirmed|Expected|Recurring" }`
   - To **correct** an existing item or deadline, add an entry with the exact same `name` / `what` and the new values; it updates the user's copy unless he edited it himself.
   - Use existing category names where possible (see list-names output). Write plainly; explain the catch honestly.
5. Set `"updated"` to the current ISO time and `"by"` to who did it (e.g. `"Claude (daily scout)"`). **The app only re-reads scout.json when `updated` changes.**
6. Check the JSON is valid (`node -e "JSON.parse(require('fs').readFileSync('scout.json','utf8'))"`), then commit (`Scout: 3 new freebies, 1 deadline`) and push to `main`. The workflow republishes the site within a minute or two.

## Improving the robot
Edit `robot/sources.json` (feeds need a working RSS address; searches are plain Google News queries, `lang: "ar"` for Arabic). After a push, run the workflow manually (Actions → Daily leads → Run workflow) and check the **Collect leads** log: every source is listed as `ok` or `ERR`. Remove sources that keep failing. Keyword rules (WANT / SKIP) are at the top of `robot/fetch-leads.mjs`.

## Rules
- Never commit secrets, passwords or personal data.
- Never touch `leads.json` by hand.
- Keep the app working offline and as a single `index.html`.
- Don't invent facts, prizes or dates. If a date is an estimate, mark it `Expected`.
