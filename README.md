# Freebies Scout

This is your freebies app. It works on its own, with no Claude, no account and no subscription.
It keeps your 216 freebies and 41 deadlines, saves your progress on your device, works offline, and gets **new leads every morning** from a small free robot that runs on GitHub.

## Put it online for free (about 10 minutes, one time)

You need a free GitHub account. Do this on your PC in Chrome.

1. **Create the repository.** Sign in at github.com, click **+** (top right) → **New repository**.
   Name it `freebies-scout`, choose **Public**, leave everything else empty, then click **Create repository**.
2. **Upload the files.** Unzip `freebies-scout-site.zip`. On the new repository page, click **uploading an existing file**.
   Open the unzipped folder, select everything inside it (Ctrl+A) and drag it into the browser window.
   When the upload finishes, click **Commit changes**.
   - Check that the file list on GitHub shows a `.github` folder. If it doesn't (some computers hide folders whose names start with a dot):
     click **Add file → Create new file**, type `.github/workflows/leads.yml` as the name,
     open `leads.yml` from the unzipped `.github/workflows` folder in Notepad, copy everything into the page, then click **Commit changes**.
3. **Turn on hosting.** Go to **Settings → Pages**. Under *Build and deployment*, set **Source** to **GitHub Actions**.
4. **Start the robot.** Open the **Actions** tab. If GitHub asks, click **I understand my workflows, go ahead and enable them**.
   Click **Daily leads** on the left → **Run workflow** → **Run workflow**. Wait about a minute until it shows a green tick.
5. **Open your app** at `https://YOUR-GITHUB-USERNAME.github.io/freebies-scout/`
   - **Phone (Android, Chrome):** open that address → menu **⋮** → **Install app** (or **Add to Home screen**).
   - **PC (Chrome or Edge):** click the install icon at the right end of the address bar.

The collector runs at 03:23 UTC each morning, with a backup at 05:41 UTC. In Cairo that is 05:23 and 07:41 in standard time, or 06:23 and 08:41 during daylight saving. GitHub can start either run late.
New finds appear in the app's **New leads** tab. Tap **Save** to add one to your freebies, or **Dismiss** to hide it.

## Morning message on Telegram (optional, 5 minutes)

The first successful scheduled digest each Cairo day sends one message: what's due this week, the best new leads, and free PC games. On Fridays it reminds you to review your weekly focus.

1. In Telegram, open **@BotFather**, send `/newbot`, and pick any name. It replies with a **token** (a long code). Treat it like a password.
2. Open your new bot and press **Start**.
3. In this repository, go to **Settings → Secrets and variables → Actions → New repository secret**. Name it `TELEGRAM_BOT_TOKEN` and paste the token.
4. Go to **Actions → Daily leads → Run workflow**. Your first message arrives within a minute.
5. Open that run's **Morning message on Telegram** step. It shows your chat id. Save it as a second secret named `TELEGRAM_CHAT_ID`, so the bot never loses track of you.

The message covers the built-in deadlines and Claude's checked ones. Deadlines you add yourself in the app stay on your device, so they aren't included.

## How the app stays up to date

| What | How often | Needs Claude? |
| --- | --- | --- |
| New leads (scholarships, courses, contests, grants, Egyptian news) | Every morning, automatically | No |
| Free PC game giveaways | On Today or Games when the local cache is over three hours old | No |
| Your own freebies and deadlines | Whenever you add or edit them | No |
| Checked finds from any Claude account | Whenever it updates `scout.json` (see below) | Yes, any account you connect |
| Rows from a spreadsheet (e.g. your Claude sheet) | When you use **More → Import CSV** | No |

Leads are **unchecked headlines**. The robot matches keywords and doesn't read the offers like Claude's scout did,
so open each one and confirm it's free and open to you before you act.

## Good to know

- **Your progress lives on each device.** Your phone and PC each keep their own copy. To move progress, use **More → Export backup** on one device and **Import backup** on the other. Export a backup now and then, too. Restore previews the date and counts, offers a pre-restore download, and keeps current progress if storage cannot be written.
- **Keep an online copy.** Export a backup, then upload the dated JSON file to a private Google Drive folder. The app does not upload automatically, so you stay in control of the copy.
- **The list itself is public.** Anyone with the link can see the freebies list, but your statuses and notes are never uploaded anywhere.
- **Reminders:** in **Deadlines**, tap **Add all upcoming to calendar**. Your calendar app then reminds you even when this app is closed.
- **If the robot stops:** GitHub pauses scheduled robots in repositories that have had no activity for 60 days, and emails you when it does. Go to **Actions → Daily leads → Enable workflow**.
- **To change where the robot looks,** edit `robot/sources.json` on GitHub (add an RSS feed or a Google News search), then commit. The app's **More** tab shows which sources answered on the last run.
- **Weekly focus:** tap ☆ on up to 3 freebies to finish this week. They sit at the top of **Today**. On Sunday the app logs how you did, and anything unfinished carries over.
- **Achievements:** when you claim a course or certificate, the app asks for the certificate link. **More → Achievements** turns them into a list you can paste into LinkedIn or your CV.
- **Save links from anywhere:** in the installed phone app, use any app's **Share** button and pick **Freebies Scout**. The link opens as a new freebie, ready to save.
- **To install a newer version of the app,** upload the new `index.html` over the old one. Your progress is kept.

## Connect a Claude account (this one or any other)

The app never needs Claude, but any Claude account can add **checked** finds to it:

1. In that Claude account: **Settings → Connectors → GitHub → Connect**, and give it access to this repository.
   (If it's a different GitHub user, first add them under **Settings → Collaborators** here.)
2. Paste the box from `SCOUT.md` into a chat to run the scout once, or into a scheduled task to run it daily.
3. Claude writes its finds to `scout.json`; the app picks them up on next launch and shows them under **Today → New for you**, without touching your progress.

No GitHub connection? Ask any AI for a CSV in the format described in `SCOUT.md` and use **More → Import CSV**.

## What's in this folder

| File | What it does |
| --- | --- |
| `index.html` | The whole app, including the built-in freebies and deadlines |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | Let it install like an app and work offline |
| `leads.json` | The robot's latest finds (rewritten every morning) |
| `scout.json` | Checked finds from Claude or anyone you give access |
| `CLAUDE.md`, `SCOUT.md` | Instructions any Claude account follows to help with the app |
| `robot/sources.json` | The list of feeds and searches the robot checks |
| `robot/fetch-leads.mjs` | The robot: reads the sources and keeps the relevant items |
| `robot/list-names.mjs` | Lists everything already in the app, to avoid duplicates |
| `robot/telegram.mjs` | Sends the morning message (only if you add the Telegram secrets) |
| `.github/workflows/leads.yml` | Tells GitHub to run the robot daily and publish the app |

Game giveaway data comes from GamerPower.com. News leads come from Google News searches and public opportunity sites.

## Verification and deadlines

The robot extracts explicit full-year closing dates from English and Arabic feed text. These dates are **reported, not confirmed**; contradictory dates, payment warnings and eligibility restrictions are flagged. Reported past deadlines are excluded from priority review and the morning digest. A current structured employer job listing confirms only listing presence, not personal eligibility. The daily collector also checks a bounded allowlist of curated official URLs without following redirects; 404/410 means recheck, and other failures remain unknown. This does not refresh the manual evidence date or prove that the offer is free. Checked future closing dates are automatically added to Deadlines; old automatic Top Picks are flagged for recheck rather than deleted. Reported deadlines due within seven days are separately marked in Telegram.

## Maintaining the project

Start with [AI-HANDOFF](AI-HANDOFF/README.md). Run `node --test` with Node.js 24. The **Checks** workflow runs the same tests on pull requests and pushes to main.

## Smart notifications and Action Center

Today includes a private Action Center. Saved, Applied, Registered, In progress and Completed/claimed are compatible with earlier backups; tracking changes stay on your device. Filter Action Center by topic and minimum match. Confirmed deadline dates are always visible. The weekly private summary counts only newly tracked completions, not inferred missed actions.

Telegram preferences are in `robot/notifications.json`: frequency (`daily`, `weekly`, `off`), minimumScore (70–100), topics (empty means all), deadlineReminders, weeklySummary and games. Weekly digests run Sunday; confirmed 7/3/1/0-day alerts still run daily if enabled. The Friday summary reports public discoveries, not private progress. Alerts are marked delivered only after Telegram confirms delivery, and duplicate same-day sends are suppressed, including manual runs. No device notes or progress are uploaded.

## Analytics and adaptive ranking

More opens the private analytics dashboard; Today links to it. Track monthly distinct actions from this version onward, current catalog counts, retained leads, manually entered estimated EGP savings on claimed items, and skills you enter on completed items. Source performance uses the last 14 real source runs and saved/claimed outcomes with known originating source. Adaptive ranking is optional, bounded at ±10, and only changes the ordering of leads and the priority review queue. Base match score, verified Top Pick eligibility and server Telegram ranking are unchanged. Undo/reversal removes the current preference signal; prior actual recorded actions can remain in monthly history. Analytics and preferences are included in private browser backups; nothing is uploaded.

## Phase 8 navigation

Today includes a deadline view. Explore includes leads and PC games. Saved keeps the existing catalog and statuses. Analytics has its own tab, while More retains themes, backups, achievements and source health. Press / to search across sections and select a result to review it. Explore filters combine score, eligibility evidence, topic, category and closing window. Reported dates remain unconfirmed. Marking Applied tracks a submission you made yourself.

## Phase 9 appearance

Appearance offers Auto, Light and Dark themes and Comfortable or Compact display density. Both preferences stay in the private browser UI state and backup. Phase 11 restores the classic ticket-book red-and-gold identity.

## Phase 10 — Cross-device portability

In More, **Merge backup** adds new records from a private backup and previews conflicting records or deletion markers. Keep this device's version by default or explicitly choose the backup version for each conflict. A safety download is made before saving. Records match by normalized name or deadline description; ambiguous duplicate names must be reviewed first. Local appearance, filters and weekly focus stay on this device. Dismissals and compatible activity history merge; earlier backups remain readable. Restore backup still replaces progress. Check backup file validates the structure without importing. Transfer the file manually through a private Google Drive folder; there is no automatic upload or synchronization.

Export the visible Saved results, tracked application progress or the complete catalog as CSV, including application stages and manually entered savings/skills. Confirmed-only calendar export retains stable event IDs and filters repeated IDs; each calendar app decides how repeated imports are handled. Data review flags likely duplicates, past deadlines and official links reported missing by the latest available checks; it does not automatically delete or contact private URLs.

## Phase 11 — Final optimization and maintenance

The classic ticket-red header (#D93A26), golden Top Picks (#FFCC29), blue useful tickets, original ticket icon and Today deadline strip return in both light and dark themes. The same deadline strip moves to the Deadlines screen when needed; the five-tab navigation, search, Action Center, analytics and portability features remain. No external font dependency. Offline status is visible, reconnect refreshes feeds, and duplicate overlapping fetch attempts are guarded.

For routine maintenance: check More → Daily leads robot weekly for repeated failures, export a dated backup every two weeks and before switching devices, review flagged records monthly, and verify official eligibility and dates before applying. Do not remove quiet feeds based on one or two runs. If a deployment breaks functionality, revert its PR and allow Pages to republish. Use the GitHub Actions Checks workflow for regression verification.
