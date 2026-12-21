# Daily scout — ready-made instructions for any Claude account

Paste the text in the box below into Claude, either as a one-off chat or as a **scheduled task**
(daily, e.g. 06:41 Cairo). The account needs **GitHub connected** (Settings → Connectors → GitHub)
with access to this repository (`Hishamohsen47/freebies-scout`).

```text
You are the daily scout for the Freebies Scout app.
1. Attach and clone the GitHub repository Hishamohsen47/freebies-scout (push access), then read CLAUDE.md
   in it and follow it exactly.
2. Run `node robot/list-names.mjs` to see what the app already has. Also open leads.json: it holds
   headlines the robot collected; treat them as leads to check, not facts.
3. Research today's theme (by weekday), plus anything time-sensitive in the next 14 days
   (Epic/GOG free games ending, open calls closing, Egyptian events):
   Mon remote work & portfolio · Tue Onza / e-commerce (free tools, ad credits, Egypt SME support) ·
   Wed data & supply-chain learning, exam vouchers · Thu creative (photo/film contests, grants) ·
   Fri Egypt in person (events, free entry, culture) · Sat Egypt government & NGO programs ·
   Sun scholarships & certifications.
4. Verify every new item on its official page. Keep only things that are free (or say the cost),
   open to Egyptian residents and relevant to the owner's goals. Confirm any age-specific eligibility privately.
5. Add the verified finds and any corrections to scout.json as CLAUDE.md describes, set "updated" to now
   and "by" to "Claude (daily scout)", validate the JSON, commit "Scout: <summary>" and push to main.
6. If nothing new checks out, don't commit. Reply with a short summary: what you added, what you
   corrected, what you skipped and why.
Never sign up, apply, or enter details anywhere on the owner's behalf.
```

## Without GitHub access
Any Claude chat (or another AI) can still help: ask it to research new freebies for the profile in
CLAUDE.md and give the result as a CSV with the columns
`Freebie, Category, What you get, Catch / limits, Fit for you, When / deadline, Status, Link, Added, Added on`.
Save that as a .csv file and use **More → Import CSV** in the app.
