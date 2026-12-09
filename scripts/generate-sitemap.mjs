/**
 * Post-build sitemap generator
 *
 * Scans dist/ for all HTML pages and generates sitemap-0.xml.
 * Run automatically after every `astro build` via the build script.
 *
 * Timestamps use the last git commit date of the source file(s) that
 * generate each route, so `lastmod` reflects real content changes — not
 * build time. This avoids burning Google's crawl budget on unchanged pages.
 *
 * Grouping order:
 *   1. Homepage
 *   2. Top-level sections (about, services, education, blog, case-study, contact)
 *   3. Service detail pages
 *   4. Legal pages
 *   5. Blog post + case-study pages
 *
 * Priority rules:
 *   1.00 — Homepage (/)
 *   0.80 — Top-level sections, service detail pages, legal pages
 *   0.60 — Blog post + case-study pages
 */

import { readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { execSync } from 'node:child_process';

const DIST = new URL('../dist/', import.meta.url).pathname;
const ROOT = new URL('../', import.meta.url).pathname;
const SITE = 'https://kamalakarheartcentre.com';
const OUT_FILE = join(DIST, 'sitemap.xml');

// Paths to exclude from the sitemap
// /admin/ is the media-CMS admin portal — noindex'd, never a public/indexable
// page, and it must never appear in the sitemap or llms.txt.
const EXCLUDE = new Set(['/404/', '/404', '/admin/', '/admin']);

/**
 * Map a route to the source file(s) that generate it.
 * Returns an array of paths relative to the repo root.
 */
function getSourceFiles(route) {
  // Blog posts — only track the content file (.md), NOT the shared template.
  // Template changes (e.g., layout refactors) don't represent content updates
  // and shouldn't reset lastmod for every blog post.
  const blogMatch = route.match(/^\/blog\/([^/]+)\/$/);
  if (blogMatch) {
    return [`src/content/blog/${blogMatch[1]}.md`];
  }

  // Case studies — same convention as blog posts (content .md, not the template).
  const caseStudyMatch = route.match(/^\/case-study\/([^/]+)\/$/);
  if (caseStudyMatch) {
    return [`src/content/case-study/${caseStudyMatch[1]}.md`];
  }

  // Service detail pages — only track the content file (.yaml), not the template.
  const serviceMatch = route.match(/^\/services\/([^/]+)\/$/);
  if (serviceMatch) {
    return [`src/content/services/${serviceMatch[1]}.yaml`];
  }

  // Media (video) detail pages — only track the content file (.yaml), not the template.
  const mediaMatch = route.match(/^\/media\/([^/]+)\/$/);
  if (mediaMatch) {
    return [`src/content/media/${mediaMatch[1]}.yaml`];
  }

  // Static routes mapped to their page files
  const staticMap = {
    '/': 'src/pages/index.astro',
    '/about/': 'src/pages/about.astro',
    '/blog/': 'src/pages/blog/index.astro',
    '/case-study/': 'src/pages/case-study/index.astro',
    '/contact/': 'src/pages/contact.astro',
    '/education/': 'src/pages/education.astro',
    '/services/': 'src/pages/services/index.astro',
    '/media/': 'src/pages/media/index.astro',
    '/privacy-policy/': 'src/pages/privacy-policy.astro',
    '/terms-of-service/': 'src/pages/terms-of-service.astro',
  };

  if (staticMap[route]) {
    return [staticMap[route]];
  }

  // Fallback — use the built HTML file's mtime
  return [];
}

/**
 * Get the last git commit date for a file (ISO format).
 *
 * Resolution order per source file:
 *   1. last git commit that touched it  (the real "content changed" signal)
 *   2. the SOURCE file's mtime          (new/uncommitted file)
 *   3. the built HTML's mtime           (= build time — last resort, warned about)
 *
 * Step 2 matters more than it looks: `git log -1 -- <path>` on an untracked
 * file exits 0 with EMPTY output rather than throwing, so the catch block
 * below never fires for new files. Without the explicit empty-string branch,
 * a page built before its source is committed falls through to step 3 and gets
 * stamped with build time — which is exactly the crawl-budget churn this
 * generator exists to avoid.
 */
/**
 * CMS-published video pages (scripts/materialize-media-from-dynamo.mjs) have
 * no meaningful git history — that YAML is regenerated fresh on every
 * publish and never committed — so git/mtime can't distinguish "actually
 * edited" from "just republished unchanged". DynamoDB's updatedAt, written
 * into the YAML as `updatedAt:`, is the authoritative signal for those
 * routes instead. Hand-authored media YAML (no updatedAt field) falls
 * through to the normal git-history resolution below, same as everything else.
 */
function getMediaUpdatedAt(route) {
  const mediaMatch = route.match(/^\/media\/([^/]+)\/$/);
  if (!mediaMatch) return null;
  try {
    const yaml = readFileSync(join(ROOT, `src/content/media/${mediaMatch[1]}.yaml`), 'utf-8');
    const m = yaml.match(/^updatedAt:\s*"([^"]+)"/m);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

function getLastModified(route, warnings) {
  const cmsUpdatedAt = getMediaUpdatedAt(route);
  if (cmsUpdatedAt) {
    return new Date(cmsUpdatedAt).toISOString().split('T')[0];
  }

  const sources = getSourceFiles(route);

  let latestDate = null;

  for (const src of sources) {
    const fullPath = join(ROOT, src);
    let gitDate = '';

    try {
      // Author date of the last commit that touched this file.
      gitDate = execSync(
        `git log -1 --format=%aI -- "${src}"`,
        { cwd: ROOT, encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
      ).trim();
    } catch {
      // git unavailable / not a repo — handled by the mtime fallback below.
      gitDate = '';
    }

    if (gitDate) {
      const d = new Date(gitDate);
      if (!latestDate || d > latestDate) latestDate = d;
      continue;
    }

    // Untracked, uncommitted, or no git: use the source file's own mtime.
    try {
      const mtime = statSync(fullPath).mtime;
      if (!latestDate || mtime > latestDate) latestDate = mtime;
      warnings.push(
        `${route} — "${src}" is not committed; used its mtime. Commit before deploying so lastmod reflects the real content date.`
      );
    } catch {
      // File doesn't exist at the expected path — skip.
    }
  }

  // Last resort: the built HTML's mtime (i.e. build time). Always worth flagging —
  // it means no source file could be resolved for this route.
  if (!latestDate) {
    const routeDir = route === '/' ? '' : route.replace(/^\//, '').replace(/\/$/, '');
    const htmlPath = join(DIST, routeDir, 'index.html');
    try {
      latestDate = statSync(htmlPath).mtime;
    } catch {
      latestDate = new Date();
    }
    warnings.push(
      `${route} — no source file resolved; fell back to BUILD TIME. Add a getSourceFiles() mapping for this route.`
    );
  }

  // Format as YYYY-MM-DD (Google's preferred format for lastmod)
  return latestDate.toISOString().split('T')[0];
}

function collectHtmlRoutes(dir, routes = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      collectHtmlRoutes(full, routes);
    } else if (entry === 'index.html') {
      let route = '/' + relative(DIST, dir).replace(/\\/g, '/');
      if (!route.endsWith('/')) route += '/';
      routes.push(route);
    }
  }
  return routes;
}

// Assign a sort group and priority to each route
function getGroupAndPriority(route) {
  if (route === '/') return { group: 0, priority: '1.00' };

  if (/^\/(about|services|education|blog|case-study|contact)\/$/.test(route))
    return { group: 1, priority: '0.80' };

  if (/^\/services\/.+\/$/.test(route))
    return { group: 2, priority: '0.80' };

  if (/^\/(privacy-policy|terms-of-service)\/$/.test(route))
    return { group: 3, priority: '0.80' };

  if (/^\/(blog|case-study)\/.+\/$/.test(route))
    return { group: 4, priority: '0.60' };

  return { group: 5, priority: '0.50' };
}

// Collect all routes from built HTML files
const routes = collectHtmlRoutes(DIST).filter((r) => !EXCLUDE.has(r));

// Sort routes by group, then alphabetically within each group
routes.sort((a, b) => {
  const ga = getGroupAndPriority(a);
  const gb = getGroupAndPriority(b);
  if (ga.group !== gb.group) return ga.group - gb.group;
  return a.localeCompare(b);
});

// Check if current sitemap exists and extract existing URLs for comparison
let existingUrls = new Set();
try {
  const existing = readFileSync(OUT_FILE, 'utf-8');
  for (const match of existing.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    existingUrls.add(match[1].replace(SITE, ''));
  }
} catch {
  // No existing sitemap — generating fresh
}

// Report changes
const routeUrls = new Set(routes);
const missing = routes.filter((r) => !existingUrls.has(r));
const extra = [...existingUrls].filter((u) => !routeUrls.has(u));

if (missing.length > 0) {
  console.log(`\n[sitemap] Adding ${missing.length} new route(s):`);
  missing.forEach((r) => console.log(`  + ${r}`));
}
if (extra.length > 0) {
  console.log(`\n[sitemap] Removing ${extra.length} stale URL(s):`);
  extra.forEach((r) => console.log(`  - ${r}`));
}

/**
 * Image sitemap extension. For each route, list the content images that the
 * built page actually renders (<img src="/media/…">) plus its og:image, so
 * Google Images discovers every photo on the site. Derived from dist/ — never
 * hand-maintained. Logos/icons (/images/, favicons) are deliberately skipped.
 */
const xmlEscape = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

function getImages(route) {
  const routeDir = route === '/' ? '' : route.replace(/^\//, '').replace(/\/$/, '');
  let html = '';
  try {
    html = readFileSync(join(DIST, routeDir, 'index.html'), 'utf-8');
  } catch {
    return [];
  }
  const found = new Set();
  for (const m of html.matchAll(/<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi)) found.add(m[1]);
  const og = html.match(/<meta\b[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
  if (og) found.add(og[1]);
  const out = [];
  for (let src of found) {
    src = src.replace(/&amp;/g, '&'); // HTML attribute → raw URL
    if (src.startsWith(SITE)) src = src.slice(SITE.length);
    if (!/^\/media\/[^?#]+\.(jpe?g|png|webp)$/i.test(src)) continue;
    if (!out.includes(src)) out.push(src);
  }
  return out;
}

// Generate sitemap XML with real lastmod dates
const lastmodWarnings = [];
const urls = routes
  .map((route) => {
    const lastmod = getLastModified(route, lastmodWarnings);
    const { priority } = getGroupAndPriority(route);
    const images = getImages(route)
      .map((src) => `\n  <image:image><image:loc>${xmlEscape(SITE + src)}</image:loc></image:image>`)
      .join('');
    return `<url>
  <loc>${SITE}${route}</loc>
  <lastmod>${lastmod}</lastmod>
  <priority>${priority}</priority>${images}
</url>`;
  })
  .join('\n');

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls}
</urlset>
`;

writeFileSync(OUT_FILE, xml);

if (lastmodWarnings.length > 0) {
  console.warn(
    `\n[sitemap] WARNING: ${lastmodWarnings.length} route(s) could not take lastmod from git history:`
  );
  lastmodWarnings.forEach((w) => console.warn(`  ! ${w}`));
  console.warn(
    '  Deploying now would publish a lastmod that does not match the content history.\n'
  );
}

console.log(`\n[sitemap] Generated ${OUT_FILE} with ${routes.length} URLs.\n`);
