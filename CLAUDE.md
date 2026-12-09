# Kamalakar Heart Centre — Project Memory for Claude

This file is loaded by Claude Code on every session. It captures the **structural rules** for this site that must hold across all future changes. The full SEO plan is at `SEO optimisation/26th April Review.md`.

---

## Site & infrastructure

- **Production URL:** https://kamalakarheartcentre.com (bare domain — `www.` 301s to non-`www.`)
- **Stack:** Astro 5 (static), React islands, Tailwind v4
- **Hosting:** AWS S3 (`kamalakar-heart-centre-prod`) + CloudFront (`E3STOTV0PG9BZU`), AWS profile `sid-personal`
- **CloudFront viewer-request function:** `cloudfront-functions/redirect-www-to-non-www.js` — handles all redirect logic (see "Canonical & redirect policy" below)
- **Build:** `npm run build` — runs `astro build`, then sitemap generator, then canonical verifier
- **Deploy:** `npm run deploy` — build + S3 sync (`--delete`) + CloudFront invalidation
- **CF function deploy:** `scripts/aws_deploy.sh` (separate from `npm run deploy`)

## Canonical & redirect policy (must hold)

These rules are encoded in `cloudfront-functions/redirect-www-to-non-www.js`, `src/components/SEO.astro`, `astro.config.mjs`, and the build-time check `scripts/verify-canonicals.mjs`. **Do not weaken any of them without re-running the SEO plan.**

1. **One scheme**: HTTPS only. CloudFront viewer-protocol-policy redirects HTTP → HTTPS.
2. **One host**: bare domain (`kamalakarheartcentre.com`). The CF function 301s `www.` → non-`www.`
3. **One trailing-slash convention**: **always** (`/about/`, not `/about`). Set in `astro.config.mjs` (`trailingSlash: 'always'`, `build.format: 'directory'`). The CF function 301s no-slash → slash for non-asset URIs.
4. **Canonical tags are mandatory.** Every indexable page passes a `canonicalUrl` prop to `src/components/SEO.astro`. The URL must be: absolute · HTTPS · bare domain · trailing slash · self-referential · no query string.
5. **og:url matches canonical exactly.**
6. **Pages that are not indexable** (e.g. `/404/`) must declare `<meta name="robots" content="noindex">`. The canonical verifier exempts them.
7. **Retired URLs**:
   - `/te*` (Telugu, retired in commit `847d537`) → 301 → `/`
   - `/?page=education` (legacy SPA params) → 301 → `/education/` (and similar for `?page=about|services|contact|blog`)
   - `/?lang=*` → 301 → `/`
   - `/blog/best-heart-specialist-in-guntur*` → 301 → `/blog/how-to-choose-a-heart-specialist-in-guntur/` (renamed 2026-10-19 — the old slug carried a superiority word, NMC cl. 8.1.ix)
8. **Build fails if any indexable HTML in `dist/` violates rules 1–5.** The check is `scripts/verify-canonicals.mjs`, wired into `npm run build`.

## Sitemap & robots policy (must hold)

1. `npm run build` always regenerates `dist/sitemap.xml` via `scripts/generate-sitemap.mjs`. **Never edit the sitemap by hand.**
2. The sitemap script is the single source of truth for indexable URLs — it walks `dist/` for every `index.html` and excludes `/404/`.
3. `lastmod` uses `git log -1 --format=%aI` against the **content file** (`.md` / `.yaml`), NOT the shared template. A template refactor must not reset every page's `lastmod`.
4. `public/robots.txt` is hand-maintained code. It must contain exactly two `Sitemap:` lines (each with a space after the colon): `https://kamalakarheartcentre.com/sitemap.xml` (primary) and `https://kamalakarheartcentre.com/feed.xml` (the RSS feed, submitted as a sitemap for freshness signals — added deliberately in commit `a23d419`; Google accepts RSS/Atom feeds as sitemaps). No other `Sitemap:` lines. AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Bingbot, etc.) must remain `Allow: /`.
5. **After any of these changes, sitemap and robots are reviewed before deploy:**
   - new page added
   - existing page renamed or path changed
   - page removed or 301-redirected
   - canonical convention changed
   - robots access policy changed
6. **Post-deploy verification** (run by the `deploy-verify` skill):
   - GET `https://kamalakarheartcentre.com/sitemap.xml` returns 200 and lists every expected URL
   - GET `/robots.txt` returns 200 and references the canonical sitemap URL
   - Re-submit the sitemap in Google Search Console after structural changes

## llms.txt policy (must hold)

1. `dist/llms.txt` is **generated at build time** by `scripts/generate-llms.mjs` (runs after `astro build` and after the sitemap generator). **Never hand-edit `llms.txt`, and never re-add a static copy under `public/` or `public/.well-known/`** — the old hand-written `public/llms.txt` / `llms-full.txt` and `.well-known` variants were deleted deliberately.
2. Data sources: blog entries come from `src/content/blog/*.md` frontmatter (`title` + `summary`), service entries from `src/content/services/*.yaml` (`title` + `metaDescription`), both included **only if the page actually built into `dist/`**. Static-page descriptions live in the `STATIC_DESCRIPTIONS` map inside the generator.
3. **New pages force an llms.txt update.** The generator cross-checks itself against `dist/sitemap.xml`: every sitemap URL must appear in `llms.txt` and vice-versa. A new static page with no `STATIC_DESCRIPTIONS` entry **fails the build (exit 1)** with a message telling you to add its description. Follows the llmstxt.org format (single H1, blockquote summary, facts paragraphs, H2 link-list sections with `- [name](url): description`).
4. **Forbidden claims** (build fails if present in the output): any success-rate stat (e.g. "99% success rate"), "5,000+ procedures", "Assistant Professor", EECP in any form, and any named insurance company. Insurance is described only with the approved wording from `diagnostics-pricing.yaml`.
5. Adding/renaming/removing a page or changing the facts block is a structural change (see below) and requires a build + review before deploy.

## Media section & admin CMS (must hold)

1. **`/media/` is a curated video gallery, not a channel mirror.** Videos are added explicitly — either by hand-authoring `src/content/media/<slug>.yaml`, or (once `infra/` is deployed) via the `/admin/` portal, which writes to DynamoDB. There is no auto-sync from the YouTube channel; a video only appears because someone deliberately added it.
2. **Categories are fixed at 4**: `Heart Tests Explained`, `Heart Attack & Emergency`, `Prevention & Lifestyle`, `Inside the Clinic` (enum in `src/content.config.ts`). There is deliberately no separate Telugu category — Telugu is the majority language of the catalog, tracked instead via the per-video `language` field. Do not re-add a Telugu bucket; adding videos overwhelmingly favors it, which defeats the purpose of the 4 topic buckets.
3. **`tier` controls what gets built**: `featured` (one, shown at the top of `/media/`) and `full` get a dedicated `/media/<slug>/` page (`VideoObject` schema, sitemap entry, llms.txt entry); `grid-only` appears in the gallery grid but has no page and is excluded from the sitemap and llms.txt. Only Dr. Kamalakar's own videos belong here — never a colleague's.
4. **`/admin/` is permanently noindex and excluded from the sitemap/llms.txt** (`scripts/generate-sitemap.mjs` `EXCLUDE` set, `<meta name="robots" content="noindex, nofollow">`). Do not add it to `STATIC_DESCRIPTIONS` in `scripts/generate-llms.mjs` — it must never appear there.
5. **The admin CMS's publish pipeline runs the same `npm run build` as every other deploy.** CodeBuild (`infra/lib/media-cms-stack.ts`) materializes DynamoDB into `src/content/media/*.yaml` (`scripts/materialize-media-from-dynamo.mjs`), then runs the full build — sitemap, llms.txt, and canonical-verifier gates all apply to CMS-driven publishes exactly as they do to a developer-driven deploy. A gate failure blocks the publish.
6. **`infra/` is a separate CDK app**, deployed independently of the site (`npx cdk deploy` from `infra/`, not part of `npm run deploy`). See `infra/README.md` for one-time setup (GitHub PAT in Secrets Manager, CDK bootstrap, Cognito user creation, wiring `PUBLIC_COGNITO_*`/`PUBLIC_MEDIA_API_URL` into the site's env before the admin page can log in).

## Blog section (must hold)

1. **Blog categories are fixed at 6**: `Heart Tests Explained`, `Heart Attack & Emergency`, `Prevention & Lifestyle`, `Procedures & Treatment`, `Heart Conditions`, `Heart Care in Guntur` (enum `BLOG_CATEGORIES` in `src/content.config.ts`). Every `src/content/blog/*.md` must set `category:` to one of them — `src/pages/blog/index.astro` throws at build time if a blog post has none. Case studies share `blogPostSchema` but do not need a category. Do not add buckets casually; the filter bar on `/blog/` shows one pill per non-empty bucket and more than ~7 pills wraps badly on mobile.
2. **`/blog/` listing is fully collection-driven** (`getPublishedBlogPosts()` in `src/utils/content.ts` — the single `published && date <= now` predicate used by the index, `blog/[slug]` `getStaticPaths`, `feed.xml`, the homepage "From the blog" section and service-page "Related Patient Guides"). Adding a post never requires touching the index; do not re-introduce a hardcoded post list anywhere.
3. **One card component**: `src/components/BlogCard.astro` (variants `default` / `compact` / `featured`) is used for every blog-post card on the site. Do not inline card markup again.
4. Filtering on `/blog/` is client-side over all cards (`?category=` is mirrored into the URL for sharing, but is **not** a separate page — canonical stays `/blog/`).

## Definition of "structural change"

Any of these triggers the full canonical/sitemap/robots review cycle above:

- new page (`src/pages/*.astro`, new `src/content/services/*.yaml`, new `src/content/blog/*.md`, new `src/content/case-study/*.md`, new `src/content/media/*.yaml`)
- renamed slug or path
- removed page
- new redirect rule in the CF function
- robots.txt edit
- canonical-policy change
- `astro.config.mjs` `site` / `trailingSlash` / `build.format` change

## Where things live

| Topic | File |
|---|---|
| Strategy & user stories | `SEO optimisation/26th April Review.md` |
| Canonical SEO meta component | `src/components/SEO.astro` |
| CloudFront redirects | `cloudfront-functions/redirect-www-to-non-www.js` |
| Sitemap generator | `scripts/generate-sitemap.mjs` |
| Canonical verifier (build gate) | `scripts/verify-canonicals.mjs` |
| llms.txt generator (build gate) | `scripts/generate-llms.mjs` |
| Robots | `public/robots.txt` |
| Media collection schema | `src/content.config.ts` (`media` collection) |
| Media gallery page + component | `src/pages/media/index.astro`, `src/components/MediaGallery.tsx` |
| Media video page | `src/pages/media/[slug].astro` |
| Admin CMS portal | `src/pages/admin/index.astro`, `src/components/admin/` |
| Media CMS infra (CDK) | `infra/` — see `infra/README.md` for setup |
| DynamoDB→YAML publish step | `scripts/materialize-media-from-dynamo.mjs`, `scripts/codebuild/media-publish-buildspec.yml` |
| Case-study pages | `src/pages/case-study/index.astro`, `src/pages/case-study/[slug].astro` |
| Case-study content | `src/content/case-study/*.md` (`caseStudies` collection in `src/content.config.ts`, reuses `blogPostSchema`) |
| Case-study ingestion skill | `.claude/skills/kamalakar-case-studies/SKILL.md` |
| Deploy + verify skill | `.claude/skills/deploy-verify/SKILL.md` |
| Blog writer skill | `.claude/skills/blog-writer/SKILL.md` |
| Blog index / article / card | `src/pages/blog/index.astro`, `src/pages/blog/[slug].astro`, `src/components/BlogCard.astro`, `src/components/LatestPosts.astro` (homepage), `getPublishedBlogPosts()` + `getRelatedBlogPosts()` in `src/utils/content.ts` |
| Content planner skill | `.claude/skills/content-planner/SKILL.md` |
| NMC ethical-advertising compliance review (Public Notice R-13014/01/2024-Ethics, 2026-10-06) | `.claude/skills/nmc-check/SKILL.md` (+ `reference/` clause digest, `scripts/nmc-scan.mjs` phrase scanner) |
| GTM/SEO skills (imported) — see `.claude/skills/NOTICE.md` for the full set | `.claude/skills/{audit-content, build-backlinks, build-resource-pages, create-geo-charts, geo-content-planning, geo-content-research, improve-aeo-geo, reddit-opportunity-research, research-brand, research-keywords, write-seo-geo-content}` |
| SEO subagents (imported, project-local) — see `.claude/agents/NOTICE.md` | `.claude/agents/{seo-cluster, seo-content, seo-dataforseo, seo-flow, seo-geo, seo-image-gen, seo-local, seo-maps, seo-schema, seo-sitemap, seo-technical}` |

## Operating notes

- **Dates:** when adding any dated content (blog posts, content plans, this CLAUDE.md), use the absolute date — never "today" or "this week".
- **Phase 2 / Phase 3 SEO work** is tracked as user stories US-13 through US-22 in `SEO optimisation/26th April Review.md`.
- **Telugu (`/te/`)**: retired. Currently 301s to `/`. If we rebuild Telugu content (US-15), update the CF function to drop the redirect first, then ship the pages.

## NMC ethical-advertising rules (must hold)

The site is governed by the NMC *Guidelines on Ethical Advertising and Public Communication* (Public Notice R-13014/01/2024-Ethics, 2026-10-06). Run `/nmc-check <page|file|all>` (`.claude/skills/nmc-check/`) before publishing any content change. Decisions taken with the owner on 2026-10-19:

1. **No superiority or outcome claims** anywhere — copy, titles, meta, keywords, alt text, slugs, FAQs, JSON-LD, image text: no "best / top / leading / most trusted / world-class / expert", no "painless / high success rate / safe and effective", no "affordable / budget-friendly / transparent". "Best food habits" (about food) is fine.
2. **No patient testimonials, ratings or review markup** on the site (`aggregateRating` / `review` JSON-LD removed). Reviews are only *pointed to*: one neutral line on `/contact/` + a "Google Maps listing" footer link to `seo.gbpUrl`. Never show the score/count and never ask for reviews.
3. **Identity disclosure on every page:** name, qualifications and "Registered with the Andhra Pradesh Medical Council, Reg. No. 57814" (footer, blog byline/author box, case-study author box, video pages).
4. **AI images:** set `heroImageAi: true` in blog frontmatter; the post renders the caption "Illustration generated using AI…" and `BlogCard` shows an "AI illustration" badge. Inline AI images get a visible caption.
5. **Booking prompts:** one clear, factual path per page ("Appointments" in the header, "Call for an Appointment"); no "Book now/today", "Don't wait" or booking CTAs inside educational posts or case studies.
6. **Patient images:** blur faces of patients/visitors (cl. 6.4) even with consent; staff and the doctor may stay unblurred.
7. **Case studies:** educational framing, anonymised, consent line, risks stated, no CTA — rules in `.claude/skills/kamalakar-case-studies/SKILL.md`.
8. **Off-site channels count too** (cl. 3.5): the Google listing and YouTube channel follow the same rules.

## Authoritative facts about Dr Kamalakar Kosaraju

These are encoded in `src/utils/schemas.ts` `buildPhysicianSchema()` and the connected JSON-LD graph. **Do not invent or change without source.**

- **Specialisation:** Cardiologist (Interventional Cardiology)
- **MBBS:** Rangaraya Medical College — Dr. NTR University of Health Sciences, Vijayawada — 2007 (college confirmed by user 2026-10-19)
- **MD General Medicine** (Gold Medalist): Katuri Medical College — Dr. NTR University of Health Sciences, Vijayawada — 2012 (college confirmed by user 2026-10-19)
- **DM Cardiology:** **Osmania Medical College, Hyderabad — 2012–2015** (in Indian medical education, the DM is itself a 3-year super-specialty residency program; Osmania is both the college and the residency institution. Earlier framing of "DM from NTR Univ with residency at Osmania" was incorrect.)
- **Fellowship:** FESC — Fellow of the European Society of Cardiology
- **AP Medical Council registration:** **#57814** (2007)
- **Years as cardiologist:** dynamically computed from `START_YEAR = 2015` in `src/utils/content.ts`
- **Procedure volume:** 3,000+ coronary angiograms · 1,000+ angioplasty procedures (confirmed by user 2026-04-27; encoded in `Physician.description` JSON-LD)
  - **Publication rule (NMC cl. 8.1.iii, decided 2026-10-19):** the counts may appear only as plain factual statements (About profile, `Physician` JSON-LD, `llms.txt` facts, profile blog body, the homepage "Qualifications & Practice" strip). Never beside superiority/outcome claims, never as large hero stat counters, never as headline suffixes.
- **Peripheral & vascular interventions** (peripheral angiography/angioplasty, carotid and renal artery procedures, device closures, PBMV) are performed — confirmed by user 2026-10-19.
- **Google Business Profile:** "Dr Kamalakar's Heart Centre", `https://maps.google.com/?cid=6689306532209290504` (`seo.gbpUrl`; the earlier cid 5826098809468149451 pointed to a wrong place).
- **NOT an Assistant Professor.** Earlier blog content claimed this — it is incorrect and has been removed. Do not re-introduce.
- **EECP is NOT offered by Dr Kamalakar / Kamalakar Heart Centre.** A `/services/eecp/` page existed briefly (shipped 2026-04-27 as US-07, removed the same day). The CF function 301s `/services/eecp/*` → `/services/`. Do not re-introduce EECP as a service offering, do not list it in `knowsAbout`, and do not include it in keyword targets.

## Current published prices (₹, INR)

These prices live in **three** places and a change must update **all three** (there is no build gate that cross-checks them, so a missed copy silently ships contradictory prices):

1. the yaml prose in `src/content/services/diagnostics-pricing.yaml`,
2. the `buildPricingOfferCatalog()` call in `src/pages/services/[slug].astro` (the `OfferCatalog` JSON-LD), and
3. the hardcoded **"Published prices (INR)"** line in `factsBlock()` inside `scripts/generate-llms.mjs` (the AI-facing `llms.txt` facts block).

A fourth copy lives on the homepage (added 2026-12-06): `src/content/site/en.yaml` — `seo.homeDescription` (consultation ₹500) and the `faq.items` answers (consultation, ECG, 2D Echo, TMT, angiogram). The homepage `FAQPage` JSON-LD is derived from `faq.items`, so it follows automatically.

The same insurance rule applies: the approved wording ("Cashless and reimbursement options are available for most major procedures — please call to confirm with your provider.") is duplicated in both the yaml and `factsBlock()`; never name a specific insurer in either.

| Service | Price |
|---|---|
| Cardiology Consultation (includes basic ECG) | ₹500 |
| ECG | ₹200 |
| 2D Echocardiography | ₹1,000 |
| Treadmill Test (TMT) | ₹1,200 |
| Holter Monitoring | ₹6,000 |
| Coronary Angiogram | ₹15,000 |
| Coronary Angioplasty | from ₹1,10,000 + hardware |
