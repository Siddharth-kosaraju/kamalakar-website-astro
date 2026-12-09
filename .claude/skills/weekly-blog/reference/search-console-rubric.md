# Search Console rubric for blog topics

Use this whenever a blog topic is chosen or a post is written (`weekly-blog` Phase 1, `blog-writer`, `content-planner`). It turns Google Search Console data into a score, a routing decision and on-page choices.

## Inputs

- Search Console export: `google search data/extracted/Queries.csv` and `Pages.csv` (columns: query or page, clicks, impressions, CTR, position).
- Keyword list: `SEO optimisation/keywords-2026-12-09.csv` (or the newest `keywords-*.csv`).
- Existing pages: titles in `src/content/blog/*.md`, `src/content/services/*.yaml`.

**Freshness:** check the export date in the zip filename. If it is older than 90 days, score with it anyway but say so in the run report and ask the owner for a new export. Never invent impressions, positions or search volumes; an unknown stays unknown.

**Missing export:** `google search data/` is a local, untracked folder. If it is absent (fresh clone, another machine), score from the keyword list alone, mark D and S as unknown (0), and say in the run report that no Search Console export was available.

## Step 1 — Route the query before scoring

Not every query is a blog topic. Send it to the page type that can answer it:

| Query type | Example | Goes to |
|---|---|---|
| Price / cost | "2d echo test cost in guntur" | `/services/diagnostics-pricing/` and service pages. Blogs carry **no rupee amounts**; a cost-intent post explains what the test involves and what affects the cost, then links to the pricing page. |
| Brand / doctor name | "dr kamalakar cardiologist", "kamalakar hospital" | Homepage, `/about/`, Google Business Profile |
| "near me" / directions / timings | "ecg near me" | Google Business Profile, `/contact/` |
| Service in Guntur | "pacemaker implantation guntur" | The matching `/services/*` page |
| Question, symptom, condition, test explained | "when to see a cardiologist" | **Blog post** |
| Superiority or review query | "best / top / famous cardiologist", "reviews" | Not targeted (NMC cl. 8.1.ix). Do not write for it. |
| Competitor, other doctor, EECP | "dr manohar cardiologist guntur" | Not targeted |

## Step 2 — Score blog candidates (0–2 each, 10 max)

| Criterion | 2 | 1 | 0 |
|---|---|---|---|
| **Demand** — impressions for the query and its close variants, summed | 20 or more | 5–19, or under 5 where web research shows directory or hospital pages built for that exact query | under 5 with no such evidence |
| **Striking distance** — average position | 5–20 | 21–40 | over 40, no data, or already 1–4 |
| **Coverage gap** — does a page already target it? | No page targets it | A page touches it but under a different primary keyword | A page already targets it (refresh that page; do not write a second) |
| **Patient fit** — a Guntur patient would act on the answer | Symptom, test, condition or "when to see a doctor" question | General heart education | Trivia, professional or student query |
| **Compliance fit** — writable under NMC rules and the no-price rule | Fully | Needs careful framing (cost intent, medicines) | Cannot be written cleanly — **disqualifies the topic** |

- **7–10:** add to `priority-topics.md`.
- **5–6:** keep as a backlog note; write only when the queue is empty and no strong news topic exists.
- **Under 5, or Compliance fit 0:** skip.

Already ranking 1–4 with a low CTR is a title and description problem on the existing page, not a new-post topic.

## Step 3 — Use the data while writing

- **Primary keyword:** the highest-impression query phrase in the cluster, in the searcher's own words ("heart specialist", "BP specialist", "2D echo"), placed in the title, first paragraph and one `##` heading.
- **Headings:** turn the other query variants in the cluster into `##` questions. Each opens with a self-contained 40–80 word answer.
- **FAQ:** question-style queries and "near me" variants become FAQ entries.
- **`metaTitle`:** primary keyword first, 50 characters or fewer.
- **Internal links:** link to the page that already gets impressions for a related query (check `Pages.csv`), using the query wording as anchor text.
- **No cannibalisation:** if another page ranks in the top 10 for the same primary keyword, change the angle or refresh that page instead.
- **Do not chase** superiority, review or competitor queries, however many impressions they show.

## Step 4 — After publishing

Record the publish date beside the topic in `priority-topics.md`. At the next Search Console export at least 28 days later, note the post's impressions and position for its primary keyword. Position 5–20 with rising impressions: leave it. No impressions after 60 days: review the title and primary keyword before writing anything new on that cluster.
