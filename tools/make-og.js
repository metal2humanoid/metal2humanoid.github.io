#!/usr/bin/env node
'use strict';

// Builds the 1200 × 630 link-preview card (assets/img/og-image.png) from the site data.
// From the repository root: node tools/make-og.js /tmp/metal2humanoid-card.html
// Then render the standalone HTML at 1200 × 630 CSS pixels and device scale 1:
// chromium --headless --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 \
//   --screenshot="$PWD/assets/img/og-image.png" file:///tmp/metal2humanoid-card.html
const fs = require('fs');
const path = require('path');
const { esc } = require('../src/html');
const site = require('../data/site.json');
const course = require('../data/course.json');

const out = process.argv[2];
if (!out) {
  console.error('usage: node tools/make-og.js <output.html>');
  process.exit(1);
}

function dataUrl(asset, type) {
  const file = fs.readFileSync(path.join(__dirname, '..', asset));
  return `data:${type};base64,${file.toString('base64')}`;
}

const TYPES = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };
const image = course.hero.image;
const picture = dataUrl(image.src, TYPES[path.extname(image.src)]);
const lato = dataUrl('assets/fonts/lato-latin-400-normal.woff2', 'font/woff2');
const latoBold = dataUrl('assets/fonts/lato-latin-700-normal.woff2', 'font/woff2');
const lora = dataUrl('assets/fonts/lora-latin-wght-normal.woff2', 'font/woff2');
const brand = esc(site.name).replace(/\d+/, (digits) => `<span>${digits}</span>`);

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(site.name)} share card</title>
<style>
@font-face { font-family: CardLato; src: url("${lato}") format("woff2"); font-weight: 400; }
@font-face { font-family: CardLato; src: url("${latoBold}") format("woff2"); font-weight: 700; }
@font-face { font-family: CardLora; src: url("${lora}") format("woff2"); font-weight: 400 700; }
* { box-sizing: border-box; }
body {
  position: relative;
  width: 1200px;
  height: 630px;
  margin: 0;
  overflow: hidden;
  background: #0b0b0b;
  color: #eaeaea;
  font-family: CardLato, system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}
main { position: absolute; inset: 0 440px 0 0; display: flex; flex-direction: column; padding: 54px 0 46px 68px; }
.brand { font-family: CardLora, Georgia, serif; font-size: 38px; letter-spacing: -.015em; line-height: 1; }
.brand span { color: #3fbf6f; }
.session { margin-top: 14px; font-size: 19px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; color: #3fbf6f; }
h1 {
  margin: auto 0 0;
  font-family: CardLora, Georgia, serif;
  font-size: 70px;
  font-weight: 400;
  line-height: 1.06;
  letter-spacing: -.02em;
  text-wrap: balance;
}
.intro { margin: 24px 0 auto; max-width: 640px; font-size: 25px; line-height: 1.42; color: #c9cdd2; text-wrap: balance; }
.credit { margin: 0; max-width: 640px; font-size: 15.5px; line-height: 1.45; color: #9aa0a6; }
figure { position: absolute; inset: 0 0 0 760px; margin: 0; display: grid; place-items: center; }
figure::before {
  content: "";
  position: absolute; inset: 40px -30px 60px -60px;
  background: radial-gradient(closest-side, rgb(234 234 234 / 11%), transparent);
}
img { position: relative; display: block; width: auto; height: 566px; }
</style>
</head>
<body>
  <main>
    <div class="brand">${brand}</div>
    <div class="session">${esc(course.term)} · January offering</div>
    <h1>${esc(site.tagline)}</h1>
    <p class="intro">An independent robotics course developed by its instructors and members of the Homebrew Robotics Network.</p>
    <p class="credit">Pictured: ${esc(image.title)} (${esc(image.license)}). ${esc(image.note)}</p>
  </main>
  <figure><img src="${picture}" width="${image.width}" height="${image.height}" alt="${esc(image.alt)}"></figure>
</body>
</html>\n`;

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`wrote ${out}`);
