# Sources and free resources

Updated 8 December 2026. See `robot/sources.json` for the machine-readable watch list and `index.html` seed data for catalog entries.

## Sources to watch

- **Canonical careers:** the public Greenhouse Job Board API at `https://boards-api.greenhouse.io/v1/boards/canonicaljobs/jobs?content=true`. The collector keeps only Egypt, Cairo, Alexandria, or worldwide locations and filters for analytics, data, and supply-chain terms. EMEA alone is not proof that an Egypt-based applicant is eligible.
- **MSMEDA:** an Arabic Google News query restricted to `msmeda.org.eg` for training, registration, exhibition, and initiative announcements. Confirm the official announcement, open intake, cost, and target group before saving a lead.
- **British Council Egypt Arts:** a search focused on official arts calls and deadlines. Some calls require UK collaboration or other specific eligibility; keep them as review leads until confirmed.
- **Other current feeds:** review `robot/sources.json` and the More tab's 14-run source history before changing a source. A quiet source may still be useful for rare deadlines.

## Free resources added

- **Power BI Supplier Quality Analysis sample:** [Microsoft Learn](https://learn.microsoft.com/en-us/power-bi/create-reports/sample-supplier-quality). Useful portfolio work for supplier defects, downtime, and quality metrics. Use the downloadable sample in Power BI Desktop; don't present sample data as Hisham's work experience.
- **Google Analytics demo account:** [Google Analytics Help](https://support.google.com/analytics/answer/6367342). Includes Google Merchandise Store and Flood-It! demo data for analytics practice. It requires a Google account and adds demo properties to that account until removed.
- **Poly Haven asset library:** [Poly Haven](https://polyhaven.com/). Official site says its HDRIs, textures, and models are CC0. Useful for Onza product-photo composites; check the license on any third-party asset used with it.

## Adding more

Prefer official free offers with a working access link and clear eligibility. Favor hands-on analytics and supply-chain samples, fully free certificates, photo competitions with a confirmed open deadline, and small-business programs available in Egypt. Skip expired rounds, paid trials mislabeled as free, and broad “EMEA” job listings unless Egypt eligibility is explicit.


## Phase 4 source expansion (December 22)

62 configured sources, including two Ashby public job boards (Hire Hangar and Darkroom) that previously listed Egypt-eligible remote jobs. The parser accepts only listed fully remote postings whose location or secondary location explicitly includes Egypt or worldwide. Job eligibility remains a review lead, not a final confirmation. API schema: https://developers.ashbyhq.com/docs/public-job-posting-api.

New official-domain search watches cover Google Cloud/Developer Blog, Hugging Face, AWS training, Microsoft Tech Community, ITIDA, Shopify, Meta, Egypt's Ministry of Agriculture, FAO, Ansys, SolidWorks, Adobe and Poly Haven. These Google News searches are discovery signals and can legitimately be quiet. Do not confuse a responding RSS source with verified offers.

User topic preferences are browser-local. The collector reserves up to 12 of the 300 retained leads per topic, then fills remaining slots by recency and score. Four bounded fetch workers preserve deterministic processing order. Run `node robot/fetch-leads.mjs --dry-run --expanded-only` for a read-only source probe; it never writes leads.json or sends Telegram.
