---
name: weekly-blog
description: "Weekly news-driven blog pipeline for Kamalakar Heart Centre: research current cardiac-health news and trends in India, pick a topic, write an NMC-compliant educational post with an AI-generated hero illustration, build, review, fix, deploy to production and verify. Runs unattended every Friday ~10 PM IST via the scheduled task `weekly-heart-blog`. Trigger: 'weekly blog', 'run the weekly blog', 'publish this week's blog', 'news-driven blog'."
version: "1.1.0"
---

# Weekly Blog — news → topic → post → production

One new blog post per week, driven by what is currently in the news about heart disease in India. The post's job is to **explain the new or seasonal risk and give practical health suggestions, behaviour changes and precautions**. It is health education (NMC cl. 5.1), never a pitch.

This skill may run **unattended**. Never stop to ask a question. Where a gate below says STOP, stop the run, leave the work on its branch undeployed, and end with a report saying why.

Related: `blog-writer` (HTML component patterns — but its CTA block and hand-written author box are obsolete, see Phase 3), `nmc-check` (compliance rules), `deploy-verify` (deploy reference). `CLAUDE.md` overrides everything here.

## Phase 0 — Recon

```bash
date "+%Y-%m-%d"                       # publish date; absolute dates only
git status --short && git branch --show-current
git checkout main && git pull --ff-only origin main
ls src/content/blog/                   # existing slugs
grep -h "^title:\|^date:" src/content/blog/*.md
```

- Leave pre-existing untracked paths alone (`.agents/`, `.codex/`, `AGENTS.md`, `google search data/`, audits PDFs).
- If tracked files are modified, or a build config (`astro.config.mjs`, `postcss.config.*`, `vite.config.*`, `package.json`) differs from `origin/main` — **STOP** (global supply-chain rule).
- If a post dated within the last 5 days already exists, the week is done — **STOP** (report "already published").

## Phase 1 — Topic selection

### 1a. Priority queue first (search-led)

Read `reference/priority-topics.md`. If any row has status `open`, **take the first one, top to bottom, and skip 1b**. Its working title, primary keyword, category and the per-topic note are the brief; go to Phase 2 for sources. Before writing, re-check it against existing titles in `src/content/blog/`: if it has since been covered, mark the row `skipped` with a reason and take the next `open` row.

Use `reference/search-console-rubric.md` Step 3 while writing (primary keyword wording, `##` questions from query variants, FAQ entries, internal links). If the Search Console export in `google search data/` is older than 90 days, say so in the final report.

A queue post has no news hook: the intro opens with the patient's question instead. Everything else in Phases 2–7 applies unchanged, including the no-prices rule.

Only when no row is `open` continue to 1b.

### 1b. News-driven topic (queue empty)

Load `WebSearch`. Run 4–6 searches **in one turn**, `mode: "extended"`, including the current month and year:

- `heart attack India news <month> <year> cardiologists`
- `ICMR OR AIIMS OR "Indian Heart Journal" cardiovascular study <year>`
- seasonal angle for the month (winter cold / summer heat / monsoon infections / festival diet / air pollution / exam-and-work stress)
- `young Indians heart disease <year>`; `hypertension OR diabetes OR cholesterol India new guideline <year>`
- anything Andhra Pradesh / Telugu-states specific

Score the shortlisted topics with `reference/search-console-rubric.md` (route, then score) and prefer the higher score when two news topics are otherwise equal. A `backlog` row in the queue beats a weak news week.

Pick **one** topic by: (1) genuinely current, reported by more than one outlet this month; (2) lends itself to precautions and behaviour change; (3) **not already covered** — compare against every existing title; a new angle on an old topic is acceptable only if the primary keyword differs; (4) relevant to patients in Guntur; (5) has peer-reviewed or institutional evidence behind it.

Never pick: a named person's death or illness as the subject, anything about a competitor, drug/device brand news (NMC 8.1.iv), unproven therapies (8.1.vi), EECP, or a topic whose only support is press releases.

## Phase 2 — Content research

News articles are leads, **not sources**. For every number that will appear in the post, find the primary source (journal + year, or WHO/ICMR/AHA/ESC) with a second `WebSearch` and confirm the figure. Use the `web-fetch` agent for pages worth reading in full. Rules:

- 3–5 named sources; India-specific data where it exists.
- If the Indian evidence is mixed or thin, say so in the post. Do not present cardiologists' quotes from news items as findings.
- Unverifiable figure → leave it out.
- No reproduction of article text; write everything fresh.

## Phase 3 — Write the post

File: `src/content/blog/<slug>.md` on a new branch `blog/<YYYY-MM-DD>-<slug>`. Model the structure on the most recent post in `src/content/blog/` (read it first).

Frontmatter (all fields):

```yaml
title: "<H1, 50–65 chars, primary keyword>"
category: "<one of the 6 BLOG_CATEGORIES in src/content.config.ts>"
metaTitle: "<≤ 50 chars, primary keyword first, NO brand — the template adds a brand suffix only when the result stays within 60 chars>"
summary: "<1–2 sentences; feeds llms.txt, RSS, cards>"
metaDescription: "<150–160 chars, primary keyword in first 60>"
date: <today>
author: "Dr. Kamalakar Kosaraju"
tags: [<5–8, first = primary keyword>]
readingTime: "<words/200> min read"
heroImage: "/media/blog-<topic>-hero.jpg"
heroImageAlt: "AI-generated Dr. Kamalakar Heart Centre banner — '<on-image text>' — <what is drawn>"
heroImageAi: true
published: true
```

Body, in order:

1. **Key Takeaway** callout — the answer in 2–3 sentences (this is what AI engines quote).
2. Intro, 2–3 short paragraphs: the news hook (no outlet or person names needed), why it matters locally, primary keyword in paragraph 1.
3. 4–6 `##` sections phrased as the questions patients ask; each opens with a self-contained 40–80 word answer. Must include: **what the risk is / what is new**, **who is more at risk**, **precautions and behaviour changes** (green tips box — `<span><strong>Label:</strong> text</span>` inside each `<li>`), and **when it is an emergency** (112 or 108).
4. One "Did You Know?" callout.
5. `## Frequently Asked Questions` — 4–6 `### question` + one blank line + answer. Last `##` section. Auto-generates `FAQPage` JSON-LD.
6. Sources line + medical disclaimer (`<div class="not-prose text-xs …">`).
7. The neutral clinic info box (name, address, OPD hours, phone) — copy it from the latest post.

Do **not** add: a hand-written author box (the template renders `AuthorByline`), any CTA/booking block, prices, external links, years-of-experience numbers. 4–6 internal links to `/services/*` and sibling posts (verify each slug exists). British spelling. 1,300–2,000 words.

### NMC rules for the copy (must hold — see `nmc-check`)

- No superiority/outcome words about the practice: best, top, leading, expert, world-class, painless, safe and effective, high success, affordable.
- No fear-based framing (8.1.i): state risk with numbers and context, resolve it with *information*, never with "get tested here". No blanket "everyone needs test X".
- No "book/call now", no persuasion to choose this doctor, no testimonials, ratings, procedure counts, drug or device brands.
- Advice about medicines and vaccines is always "ask your doctor"; never tell readers to start, stop or change a dose.
- State uncertainty; no guarantees ("these steps reduce avoidable strain", not "prevent heart attacks").

## Phase 4 — AI hero illustration

No image-generation API is configured, so the illustration is **authored as SVG by the model** and rasterised locally:

1. Write a 1200×750 SVG to the scratchpad. Start from `reference/hero-example.svg` (layout: brand line, serif title, one-line subtitle, 2–3 short reminder chips, topic illustration on the right, small "AI-generated illustration" mark). Change palette and artwork to suit the topic. **No people, patients or doctors** (NMC 7.2(c)), no logos, no medical-product imagery. System fonts only (Georgia / Helvetica).
2. `node .claude/skills/weekly-blog/scripts/render-hero.mjs <file.svg> blog-<topic>-hero` → `public/media/blog-<topic>-hero.{jpg,webp}`.
3. **Read the jpg and look at it.** Fix clipped or overlapping text and re-render. On-image text must be NMC-clean and match the post.
4. `heroImageAi: true` is mandatory — it renders the AI-disclosure caption and the "AI illustration" card badge (NMC 7.2).

If rendering fails twice, publish without a hero (omit the three `heroImage*` fields) and say so in the report.

## Phase 5 — Build, review, fix

```bash
node .claude/skills/nmc-check/scripts/nmc-scan.mjs src/content/blog/<slug>.md
npm run build
```

- Read every scanner hit in context. Expected false positives: the `best-food-habits-for-a-healthy-heart` slug in a link; the "AI-generated" alt text. Anything else: rewrite. Then do the manual `nmc-check` Step 3 pass over title, meta, tags, alt text, FAQ questions, on-image text.
- Build must print `[sitemap] Generated … N URLs`, `[llms] Generated … N URLs`, `[verify-canonicals] OK` with N = previous + 1, and the slug must appear once each in `dist/sitemap.xml`, `dist/llms.txt`, `dist/feed.xml`.
- In `dist/blog/<slug>/index.html` assert: `<title>` ≤ 60 chars with at most one brand suffix (`src/utils/seo.ts` `brandedTitle`) · meta description = `metaDescription` · canonical == og:url (https, bare domain, trailing slash) · og:image = the hero · og:type article · JSON-LD has `BlogPosting`, `MedicalWebPage`, `BreadcrumbList`, `FAQPage`.
- Preview: `preview_start {name: "astro-preview"}` → open `/blog/<slug>/` and `/blog/`. Check desktop and `resize_window` mobile: hero renders with the AI caption, callouts styled, no horizontal overflow, no console errors, every in-article internal link returns 200, new post is the "Latest article" on `/blog/`. Reset the viewport.
- Fix what you find and rebuild until clean. **Any build-gate failure or unresolved NMC BLOCKER/HIGH → STOP, do not deploy.**

## Phase 6 — Commit, merge, deploy

Commit **before** deploying (sitemap `lastmod` and `dateModified` come from `git log` on the content file).

```bash
git add src/content/blog/<slug>.md public/media/blog-<topic>-hero.jpg public/media/blog-<topic>-hero.webp
# queue topic? mark its row `done` (slug + date) and add the file:
git add .claude/skills/weekly-blog/reference/priority-topics.md
git diff --staged --stat          # exactly these files (plus priority-topics.md for a queue topic); read the diff
git commit -m "feat(blog): add weekly post — <title>"   # + Co-Authored-By trailer
git push -u origin blog/<YYYY-MM-DD>-<slug>
gh pr create --fill --base main
gh pr merge --merge --delete-branch
git checkout main && git pull --ff-only origin main
npm run deploy                    # build → tiered S3 sync → CloudFront invalidation
```

Never `git add -A`, never force-push, never touch `infra/`, the CloudFront function, AWS budgets or cost-guard files. `npm run deploy` only syncs to the existing bucket and invalidates the existing distribution — it creates no AWS resources. If the cost-guard hook or the supply-chain canary blocks a command, **STOP** and report; do not work around it.

## Phase 7 — Verify production and report

```bash
for u in /blog/<slug>/ /media/blog-<topic>-hero.jpg /media/blog-<topic>-hero.webp /blog/ /sitemap.xml /llms.txt /feed.xml /robots.txt; do
  curl -sS -o /dev/null -w "%{http_code}  $u\n" "https://kamalakarheartcentre.com$u?cb=$RANDOM"
done
curl -sS "https://kamalakarheartcentre.com/sitemap.xml?cb=$RANDOM" | grep -c '<loc>'
curl -sS "https://kamalakarheartcentre.com/blog/<slug>/?cb=$RANDOM" | grep -oE '<title>[^<]+</title>|<link rel="canonical"[^>]+>|"@type":"FAQPage"'
```

All 200; sitemap count = build count; live title/canonical/FAQPage present. Allow 1–2 minutes for the invalidation before concluding anything is wrong.

Final report (short): topic and why it was picked (queue row and rubric score, or news pick) · live URL · sources used · hero (rendered or omitted) · commit SHA, PR URL, invalidation Id · every judgement call · any STOP reason · reminder to re-submit `sitemap.xml` in Google Search Console.

## Maintenance

- 2026-12-06 — v1.0.0, first run: `winter-heart-attack-risk-precautions`.
- 2026-12-09 — v1.1.0: Phase 1 reads the search-led queue (`reference/priority-topics.md`) before the news pick; added `reference/search-console-rubric.md`; title suffix is now conditional (`brandedTitle`).
- If an image-generation API key is ever configured, Phase 4 step 1 may use it instead; the no-people rule, the visual check and `heroImageAi: true` still apply.
