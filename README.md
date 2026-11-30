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

From now on the robot runs every morning at about 05:23 Cairo time (GitHub sometimes starts it a little late).
New finds appear in the app's **New leads** tab. Tap **Save** to add one to your freebies, or **Dismiss** to hide it.

## How the app stays up to date

| What | How often | Needs Claude? |
| --- | --- | --- |
| New leads (scholarships, courses, contests, grants, Egyptian news) | Every morning, automatically | No |
| Free PC game giveaways | Every time you open the Game giveaways tab | No |
| Your own freebies and deadlines | Whenever you add or edit them | No |
| Checked finds from Claude's daily scout | When you import the sheet's CSV in **Your data** | Only while you have it |

Leads are **unchecked headlines**. The robot matches keywords and doesn't read the offers like Claude's scout did,
so open each one and confirm it's free and open to you before you act.

## Good to know

- **Your progress lives on each device.** Your phone and PC each keep their own copy. To move progress, use **Your data → Export backup** on one device and **Import backup** on the other. Export a backup now and then, too.
- **The list itself is public.** Anyone with the link can see the freebies list, but your statuses and notes are never uploaded anywhere.
- **Reminders:** in **Deadlines**, tap **Add all upcoming to calendar**. Your calendar app then reminds you even when this app is closed.
- **If the robot stops:** GitHub pauses scheduled robots in repositories that have had no activity for 60 days, and emails you when it does. Go to **Actions → Daily leads → Enable workflow**.
- **To change what the robot looks for,** edit `robot/fetch-leads.mjs` on GitHub (the `SOURCES`, `WANT` and `SKIP` lists at the top), then commit.
- **To install a newer version of the app,** upload the new `index.html` over the old one. Your progress is kept.

## What's in this folder

| File | What it does |
| --- | --- |
| `index.html` | The whole app, including the built-in freebies and deadlines |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | Let it install like an app and work offline |
| `leads.json` | The robot's latest finds (rewritten every morning) |
| `robot/fetch-leads.mjs` | The robot: reads public feeds and keeps the relevant items |
| `.github/workflows/leads.yml` | Tells GitHub to run the robot daily and publish the app |

Game giveaway data comes from GamerPower.com. News leads come from Google News searches and public opportunity sites.
