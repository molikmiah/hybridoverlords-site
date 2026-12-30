// Builds hybridoverlords.com into site/ (the GitHub Pages publishing source).
//
//   node build.mjs
//
// Pipeline:
//   1. Compile Tailwind locally (no CDN) from src/input.css + src/tailwind.config.js,
//      scanning every page template + partial for class names.
//   2. Assemble each page template: {{include:path}} partials, {{ASSETS}} prefix
//      ('' at root, '../' in subfolders), and inject the compiled CSS at
//      the TAILWIND_CSS_INLINE marker.
//   3. Write site/ with per-page directories (site/dawreel/index.html ...).
//   4. Copy assets (site/images/*), CNAME, .nojekyll; generate robots.txt,
//      sitemap.xml, 404.html; copy the curated llms.txt / llms-full.txt.

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, copyFileSync, statSync } from 'node:fs';
import { dirname, resolve, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));      // repo root
const srcDir = resolve(here, 'src');
const outDir = resolve(here, 'docs');
const tailwindBin = resolve(here, 'node_modules/.bin/tailwindcss');
const cssCache = resolve(here, '.cache', 'site.css');

// ---------------------------------------------------------------- tailwind --
if (!existsSync(tailwindBin)) {
  console.error('[site] tailwindcss not found — run `npm install` first');
  process.exit(1);
}
mkdirSync(resolve(here, '.cache'), { recursive: true });
execFileSync(
  tailwindBin,
  ['-c', resolve(srcDir, 'tailwind.config.js'), '-i', resolve(srcDir, 'input.css'), '-o', cssCache, '--minify'],
  { stdio: 'inherit', cwd: here }
);
const css = readFileSync(cssCache, 'utf8');
if (css.length < 8000) {
  console.error(`[site] suspiciously small compiled CSS (${css.length} bytes) — Tailwind content scan likely missed the templates (cwd must be the repo root)`);
  process.exit(1);
}
console.log(`[site] compiled CSS: ${(css.length / 1024).toFixed(1)} KB`);

// ------------------------------------------------------------------ pages --
// url path -> source template (+ asset prefix derived from the url depth)
const pages = [
  { path: '',       file: 'index.html' },
  { path: 'dawreel',     file: 'dawreel.html' },
  { path: 'samurai-chop', file: 'samurai-chop.html' },
  { path: 'chordsmith',   file: 'chordsmith.html' },
];

const includeRe = /\{\{include:([^}]+)\}\}/g;
const includeCache = new Map();
function loadPartial(rel) {
  if (!includeCache.has(rel)) {
    const p = resolve(srcDir, rel);
    if (!existsSync(p)) { console.error(`[site] missing partial: ${rel}`); process.exit(1); }
    includeCache.set(rel, readFileSync(p, 'utf8'));
  }
  return includeCache.get(rel);
}

for (const page of pages) {
  let html = readFileSync(resolve(srcDir, page.file), 'utf8');
  const assetPrefix = page.path === '' ? '' : '../';
  const depth = page.path === '' ? 0 : 1;

  // partials (recursive: re-run until no markers remain)
  let guard = 0;
  while (includeRe.test(html) && guard++ < 10) {
    html = html.replace(includeRe, (_m, rel) => loadPartial(rel.trim()));
  }
  if (html.includes('{{include:')) { console.error(`[site] unresolved include in ${page.file}`); process.exit(1); }

  // asset prefix (relative, so the repo also works under molikmiah.github.io/hybridoverlords-site/)
  html = html.replaceAll('{{ASSETS}}', assetPrefix);

  // root-relative page links/assets need the depth prefix too so subpages resolve
  // correctly both on the custom domain and under the github.io fallback URL
  if (depth > 0) {
    html = html.replaceAll('href="/', 'href="../').replaceAll('src="/', 'src="../');
  }

  // compiled css in
  if (!html.includes('TAILWIND_CSS_INLINE')) { console.error(`[site] missing CSS marker in ${page.file}`); process.exit(1); }
  html = html.replace('TAILWIND_CSS_INLINE', `<style>\n${css}\n</style>`);

  const out = page.path === '' ? resolve(outDir, 'index.html') : resolve(outDir, page.path, 'index.html');
  mkdirSync(resolve(outDir, page.path), { recursive: true });
  writeFileSync(out, html);
  console.log(`[site] ${page.path || '(home)'} -> ${relative(here, out)} (${(html.length / 1024).toFixed(1)} KB)`);
}

// ----------------------------------------------------------------- assets --
const assetsDir = resolve(srcDir, 'assets');
mkdirSync(resolve(outDir, 'images'), { recursive: true });
if (existsSync(assetsDir)) {
  for (const f of readdirSync(assetsDir)) {
    if (!statSync(resolve(assetsDir, f)).isFile()) continue;
    copyFileSync(resolve(assetsDir, f), resolve(outDir, 'images', f));
  }
  console.log(`[site] copied assets -> docs/images/`);
} else {
  console.error('[site] src/assets/ missing');
  process.exit(1);
}

// ------------------------------------------------------ infra (cname etc.) --
writeFileSync(resolve(outDir, 'CNAME'), 'hybridoverlords.com\n');
writeFileSync(resolve(outDir, '.nojekyll'), '');

// ------------------------------------------------------------- robots.txt --
writeFileSync(resolve(outDir, 'robots.txt'),
`User-agent: *
Allow: /

Sitemap: https://hybridoverlords.com/sitemap.xml
`);

// -------------------------------------------------------------- IndexNow --
// Stable key (rotating it would require updating every search engine that has
// the old one cached; only change it deliberately).
const INDEXNOW_KEY = '70e9520d947a81804c7e88293493c89e';
writeFileSync(resolve(outDir, `${INDEXNOW_KEY}.txt`), INDEXNOW_KEY);
console.log(`[site] IndexNow key file: /${INDEXNOW_KEY}.txt`);

// ------------------------------------------------------------- sitemap.xml --
const today = new Date().toISOString().slice(0, 10);
const sitemapUrls = [
  { loc: 'https://hybridoverlords.com/',             priority: '1.0', changefreq: 'weekly' },
  { loc: 'https://hybridoverlords.com/dawreel/',     priority: '0.9', changefreq: 'weekly' },
  { loc: 'https://hybridoverlords.com/samurai-chop/', priority: '0.9', changefreq: 'weekly' },
  { loc: 'https://hybridoverlords.com/chordsmith/',  priority: '0.9', changefreq: 'weekly' },
];
writeFileSync(resolve(outDir, 'sitemap.xml'),
`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map(u =>
`  <url>
    <loc>${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>
`);

// ---------------------------------------------------------------- 404.html --
writeFileSync(resolve(outDir, '404.html'),
`<!DOCTYPE html>
<html lang="en" class="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex">
<title>Page Not Found — Hybrid Overlords</title>
<style>${css}</style>
</head>
<body class="min-h-screen flex flex-col justify-between relative">
  <div class="fixed inset-0 cyber-grid pointer-events-none z-0"></div>
  <main class="site-wrap py-24 flex flex-col items-center text-center">
    <p class="font-mono text-[11px] tracking-[0.22em] uppercase text-cyan-300 mb-4">404 // SIGNAL LOST</p>
    <h1 class="text-4xl md:text-6xl font-black tracking-widest text-white mb-4">404</h1>
    <p class="text-slate-400 text-sm md:text-base mb-10 max-w-md leading-relaxed">
      That page dropped out of the mix. Head back to the studio or jump straight to a product.
    </p>
    <div class="flex flex-wrap items-center justify-center gap-3">
      <a href="/" class="btn-neon px-6 py-3 rounded-lg text-xs font-mono uppercase tracking-widest">Back to Hybrid Overlords</a>
      <a href="/dawreel/" class="btn-ghost">DAWReel</a>
      <a href="/samurai-chop/" class="btn-ghost">Samurai Chop</a>
      <a href="/chordsmith/" class="btn-ghost">ChordSmith</a>
    </div>
  </main>
</body>
</html>
`);

// -------------------------------------------------------------- llms files --
for (const f of ['llms.txt', 'llms-full.txt']) {
  const src = resolve(srcDir, f);
  if (!existsSync(src)) { console.error(`[site] missing ${f} in src/`); process.exit(1); }
  copyFileSync(src, resolve(outDir, f));
}
console.log('[site] llms.txt + llms-full.txt deployed');

console.log('\n[site] build complete. docs/ is ready to commit & push (GitHub Pages source).');
