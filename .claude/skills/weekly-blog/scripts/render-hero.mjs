#!/usr/bin/env node
// render-hero.mjs — rasterise a hand-authored SVG illustration into the repo's
// hero pair: public/media/<name>.jpg + <name>.webp (1200x750, the size the blog
// template declares). Uses `sharp`, which Astro already installs — no API key
// and no network access.
//
// Usage: node .claude/skills/weekly-blog/scripts/render-hero.mjs <input.svg> <blog-topic-hero>
import { readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const [, , svgPath, rawName] = process.argv;
if (!svgPath || !rawName) {
  console.error('usage: render-hero.mjs <input.svg> <hero-basename e.g. blog-foo-hero>');
  process.exit(64);
}
const name = rawName.replace(/\.(svg|png|jpe?g|webp)$/i, '');
if (!/^blog-[a-z0-9-]+-hero$/.test(name)) {
  console.error(`error: basename must look like blog-<topic>-hero (got "${name}")`);
  process.exit(64);
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const media = join(root, 'public', 'media');
const svg = readFileSync(resolve(svgPath));

const base = () => sharp(svg, { density: 144 }).resize(1200, 750, { fit: 'cover' }).flatten({ background: '#ffffff' });
const jpg = join(media, `${name}.jpg`);
const webp = join(media, `${name}.webp`);
await base().jpeg({ quality: 86, mozjpeg: true }).toFile(jpg);
await base().webp({ quality: 82 }).toFile(webp);

for (const f of [jpg, webp]) console.log(`${f}  ${(statSync(f).size / 1024).toFixed(0)} KB`);
