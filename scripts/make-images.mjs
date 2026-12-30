// Generates the site images into src/assets/:
//   * plugin UI screenshots (headless Chrome render of each plugin's built WebView bundle)
//   * 1200x630 Open Graph cards (composed HTML -> headless Chrome -> JPEG)
//
//   node scripts/make-images.mjs

import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const assets = resolve(root, 'src', 'assets');
const scratch = resolve(root, '.cache', 'shots');
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

mkdirSync(assets, { recursive: true });
mkdirSync(scratch, { recursive: true });

if (!existsSync(chrome)) {
  console.error('[images] Google Chrome not found at', chrome);
  process.exit(1);
}

function shot(url, outPng, w, h) {
  execFileSync(
    chrome,
    ['--headless=new', '--disable-gpu', '--hide-scrollbars',
     `--window-size=${w},${h}`, `--screenshot=${outPng}`,
     '--virtual-time-budget=5000', url],
    { stdio: 'inherit' }
  );
  if (!existsSync(outPng)) {
    console.error(`[images] screenshot failed for ${url}`);
    process.exit(1);
  }
}

function toJpeg(png, jpg, maxW) {
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '85', '-Z', String(maxW), png, '--out', jpg], { stdio: 'ignore' });
}

function fileUrl(p) { return 'file://' + p; }

// --------------------------------------------------- reused existing art --
// (copied first: the home OG card embeds logo.png)
for (const f of ['logo.png', 'favicon.png', 'dawreel-cover.jpg']) {
  const src = resolve(root, f);
  if (!existsSync(src)) { console.error(`[images] missing repo-root asset: ${f}`); process.exit(1); }
  copyFileSync(src, resolve(assets, f));
  console.log(`[images] copied ${f} -> src/assets/`);
}

// --------------------------------------------------------- UI screenshots --
const uis = [
  { name: 'dawreel',     html: '/Users/molikmiah/workspace/dawreel/assets/web/index.html',       w: 1180, h: 709 },
  { name: 'samurai-chop', html: '/Users/molikmiah/workspace/samurai-chop/assets/web/index.html',  w: 1080, h: 680 },
  { name: 'chordsmith',  html: '/Users/molikmiah/workspace/audio-developer/assets/web/index.html', w: 1240, h: 772 },
];

for (const ui of uis) {
  const png = resolve(scratch, `${ui.name}-ui.png`);
  const jpg = resolve(assets, `${ui.name}-ui.jpg`);
  if (!existsSync(ui.html)) { console.error(`[images] missing UI bundle: ${ui.html}`); process.exit(1); }
  console.log(`[images] rendering ${ui.name} UI (${ui.w}x${ui.h})...`);
  shot(fileUrl(ui.html), png, ui.w, ui.h);
  toJpeg(png, jpg, 1600);
  console.log(`[images]   -> src/assets/${ui.name}-ui.jpg`);
}

// ------------------------------------------------------------ OG cards ----
function ogCard({ name, htmlName, accent, h1a, h1b, tag, urlLabel, shotName }) {
  const leftW = 500;
  const h1Size = h1a.length > 11 ? 56 : 64;
  const html = `<!DOCTYPE html><html><head><style>
* { margin:0; box-sizing:border-box; }
body { width:1200px; height:630px; overflow:hidden; background:#06080b; font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif; position:relative; }
.grid { position:absolute; inset:0; background-size:48px 48px;
  background-image: linear-gradient(to right, rgba(34,211,238,.05) 1px, transparent 1px),
                   linear-gradient(to bottom, rgba(52,211,153,.05) 1px, transparent 1px); }
.glow1 { position:absolute; width:520px;height:520px; left:-160px; top:-160px; border-radius:50%;
  background: radial-gradient(circle, rgba(34,211,238,.16), transparent 65%); }
.glow2 { position:absolute; width:580px;height:580px; right:-190px; bottom:-220px; border-radius:50%;
  background: radial-gradient(circle, rgba(52,211,153,.13), transparent 65%); }
.left { position:absolute; left:64px; top:104px; width:${leftW}px; }
.brand { font: 600 15px Menlo, 'JetBrains Mono', monospace; letter-spacing:.24em; color:#94a3b8; text-transform:uppercase; margin-bottom:20px; }
h1 { font-size:${h1Size}px; font-weight:900; letter-spacing:-.02em; color:#fff; margin:0 0 14px; line-height:1.03; }
.accent { color:${accent}; }
.tag { font-size:18px; color:#cbd5e1; line-height:1.5; margin-bottom:26px; }
.url { font: 600 14px Menlo, 'JetBrains Mono', monospace; letter-spacing:.2em; color:#64748b; text-transform:uppercase; }
.shot { position:absolute; right:44px; top:50%; transform:translateY(-50%); width:568px; height:440px;
  border:1px solid rgba(255,255,255,.14); border-radius:14px; overflow:hidden; background:#0b0e13;
  box-shadow: 0 30px 70px rgba(0,0,0,.7), 0 0 40px rgba(34,211,238,.06); }
.shot img { width:100%; height:100%; object-fit:contain; }
</style></head><body>
  <div class="grid"></div><div class="glow1"></div><div class="glow2"></div>
  <div class="left">
    <div class="brand">HYBRID OVERLORDS</div>
    <h1>${h1a}<span class="accent">${h1b}</span></h1>
    <div class="tag">${tag}</div>
    <div class="url">${urlLabel}</div>
  </div>
  <div class="shot"><img src="file://${resolve(assets, shotName)}"></div>
</body></html>`;
  const tmp = resolve(scratch, `${htmlName}-og.html`);
  writeFileSync(tmp, html);
  const png = resolve(scratch, `og-${htmlName}.png`);
  console.log(`[images] rendering OG card: og-${htmlName}.jpg`);
  shot(fileUrl(tmp), png, 1200, 630);
  toJpeg(png, resolve(assets, `og-${htmlName}.jpg`), 1200);
}

ogCard({
  name: 'home', htmlName: 'home', accent: '#22d3ee',
  h1a: 'Music Production Plugins ', h1b: 'for macOS',
  tag: 'DAWReel · Samurai Chop · ChordSmith — audio &amp; MIDI tools built for electronic producers.',
  urlLabel: 'hybridoverlords.com', shotName: 'logo.png'
});
ogCard({
  name: 'dawreel', htmlName: 'dawreel', accent: '#22d3ee',
  h1a: 'DAW', h1b: 'REEL',
  tag: 'Beat-Locked 9:16 Video &amp; Audio Recorder Plugin — social-ready vertical MP4s straight from your DAW.',
  urlLabel: 'hybridoverlords.com/dawreel', shotName: 'dawreel-cover.jpg'
});
ogCard({
  name: 'samurai-chop', htmlName: 'samurai-chop', accent: '#fbbf24',
  h1a: 'SAMURAI ', h1b: 'CHOP',
  tag: 'Groove-Matched Vocal Slicer — 16 transient pads through a host-synced 16-step sequencer.',
  urlLabel: 'hybridoverlords.com/samurai-chop', shotName: 'samurai-chop-ui.jpg'
});
ogCard({
  name: 'chordsmith', htmlName: 'chordsmith', accent: '#34d399',
  h1a: 'CHORD', h1b: 'SMITH',
  tag: 'MIDI Chord &amp; Harmony Workstation — instant 9th/11th voicings, progression lane, drag-out MIDI.',
  urlLabel: 'hybridoverlords.com/chordsmith', shotName: 'chordsmith-ui.jpg'
});

// --------------------------------------------------- (reused art copied above)

rmSync(scratch, { recursive: true, force: true });
console.log('\n[images] done.');
