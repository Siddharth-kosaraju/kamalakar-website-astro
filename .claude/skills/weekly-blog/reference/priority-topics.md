# Priority blog topics (search-led queue)

Topics here come from Search Console and keyword research and are written **before** any news-driven topic. `weekly-blog` Phase 1 and `blog-writer` both read this file first: take the first row with status `open`, top to bottom. `backlog` rows are used only when no row is `open` and the week has no strong news topic. Scores use `search-console-rubric.md` (D demand, S striking distance, G coverage gap, P patient fit, C compliance fit).

Source for the current list: `SEO optimisation/keywords-2026-12-09.csv` and the Search Console export dated 2026-04-26 (older than 90 days — a fresh export is needed before re-scoring).

| # | Status | Working title | Primary keyword | Category | Score | Evidence |
|---|---|---|---|---|---|---|
| 1 | open | Full Heart Checkup: Which Tests Are Included and Who Needs One | full heart checkup | Heart Tests Explained | 8 (D1 S2 G1 P2 C2) | "full heart checkup near me" at position 11; "heart checkup in guntur" is a site keyword |
| 2 | open | 2D Echo, ECG and TMT: What Each Heart Test Involves and What Affects the Cost | 2d echo test cost | Heart Tests Explained | 7 (D2 S1 G1 P2 C1) | "echo and tmt test price" 24 impressions at position 66; "2d echo test cost in guntur" 8 at position 12; no Guntur-specific page found in web search |
| 3 | open | When Should You See a Cardiologist? Symptoms That Need a Heart Doctor | when to see a cardiologist | Heart Care in Guntur | 7 (D1 S1 G1 P2 C2) | Recurring question in search results; Search Console shows only single impressions for "heart problem doctor", "heart related doctor", "heart attack doctor near me" |
| 4 | open | Angiogram and Angioplasty: What Decides the Cost | angiogram cost | Procedures & Treatment | 7 (D1 S2 G2 P1 C1) | "angiogram cost in guntur" 1 impression at position 13; directory pages are built for this exact query and show estimated ranges only |
| 5 | backlog | High Blood Pressure: When to See a BP Specialist | bp specialist | Heart Conditions | 6 (D0 S1 G1 P2 C2) | 4 impressions across "bp specialist", "blood pressure specialist doctor", "hypertension specialist near me"; `/services/hypertension-cholesterol/` already targets the service query |

## Notes per topic

1. **Full heart checkup** — `when-to-get-first-heart-checkup` covers the age question; this one must stay on which tests make up a checkup and who needs which.
2. **Heart test cost** — `ecg-vs-2d-echo-vs-tmt-heart-tests-explained` already compares the tests; this post's primary keyword is the cost query. **No rupee amounts in the post**: explain what each test involves, how long it takes and what changes the cost, then link to `/services/diagnostics-pricing/`.
3. **When to see a cardiologist** — `how-to-choose-a-heart-specialist-in-guntur` covers choosing a doctor, not the symptoms that need one. Keep the angle on symptoms and referral.
4. **Angiogram / angioplasty cost** — No rupee amounts and no named insurer. Cost drivers only (stent type and number, emergency or planned, hospital stay), with the approved insurance wording and a link to the pricing page. Existing posts cover the procedures themselves; link to them.
5. **BP specialist** — Backlog: demand is unproven. Re-score at the next Search Console export. Never tell readers to start, stop or change medicines.

## Rules for this file

- When a topic is published, change `open` to `done`, and add the slug and publish date in the Evidence cell. Commit this file with the post.
- A topic is `skipped` (with a one-line reason) if research shows it cannot be written within NMC rules or it would duplicate an existing post.
- Add new rows only with a rubric score of 7 or more. Re-score the whole list whenever a new Search Console export arrives.
- When no row is `open`, the weekly run falls back to the news-driven topic pick.
