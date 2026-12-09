/**
 * Shared helpers for <title> and meta description length.
 * Google truncates titles at roughly 60 characters and descriptions at roughly
 * 160, so the brand suffix is dropped (never the page's own words) when a title
 * would run long, and long descriptions are cut at a sentence or word boundary.
 */
const BRAND_SUFFIXES = [' | Kamalakar Heart Centre', ' | Dr Kamalakar'];
const MAX_TITLE = 60;
const MAX_DESCRIPTION = 160;
const ABBREVIATION_BEFORE_STOP = /\b(?:Dr|Mr|Mrs|Ms|Prof|St|No|Reg|vs|approx|e\.g|i\.e)$/i;

/** Append the longest brand suffix that keeps the title within 60 characters. */
export function brandedTitle(title: string): string {
  for (const suffix of BRAND_SUFFIXES) {
    if (title.length + suffix.length <= MAX_TITLE) return title + suffix;
  }
  return title;
}

/** Trim a description to 160 characters, preferring a full-sentence cut. */
export function clampDescription(text: string, max = MAX_DESCRIPTION): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const head = clean.slice(0, max);
  // Last real sentence end. A full stop after an abbreviation ("Dr. Kamalakar",
  // "Reg. No. 57814") is not one — cutting there leaves "…cardiologist Dr."
  let sentenceEnd = -1;
  for (const m of head.matchAll(/[.?!](?= )/g)) {
    if (m[0] === '.' && ABBREVIATION_BEFORE_STOP.test(head.slice(0, m.index))) continue;
    sentenceEnd = m.index;
  }
  if (sentenceEnd >= 90) return head.slice(0, sentenceEnd + 1);
  return head.slice(0, head.lastIndexOf(' ', max - 1)).replace(/[,;:\s—–-]+$/, '') + '…';
}
