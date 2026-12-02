'use strict';

const { esc, join } = require('./html');

function renderSponsor(data) {
  const { site, sponsors } = data;
  const { confirmed, needs, recognition } = sponsors;
  const kinds = { financial: 'Financial support', 'in-kind': 'In-kind support', mentorship: 'Technical mentorship' };

  return `<div class="wrap page">
<section class="hero hero-compact" aria-labelledby="sponsor-title">
  <div class="hero-copy">
    <p class="eyebrow">Metal2Humanoid · Sponsorship</p>
    <h1 id="sponsor-title">${esc(sponsors.headline)}</h1>
    <p class="hero-intro">${esc(sponsors.lede)}</p>
    <p>${esc(sponsors.contactPrompt)}</p>
    <a class="button button-primary" href="#contact">Contact the course team</a>
  </div>
</section>

<section class="section" id="needs" aria-labelledby="needs-title">
  <h2 id="needs-title">${esc(needs.title)}</h2>
  <p class="section-intro">${esc(needs.intro)}</p>
  <ul class="paths needs" role="list">
    ${join(needs.items, (n) => `<li><h3>${esc(n.title)}</h3><p>${esc(n.text)}</p></li>`)}
  </ul>
  <p><a href="${esc(site.links.coursePlanPdf)}" download>Download the January course plan (PDF)</a></p>
</section>

<section class="section" id="where" aria-labelledby="where-title">
  <h2 id="where-title">What the teams will do with your support</h2>
  <p class="prose">${esc(sponsors.januaryWork)}</p>
  <p class="prose">Explore the <a href="index.html#progress">builds and demos</a> or browse the <a href="index.html#materials">course notes and code</a>.</p>
</section>

<section class="section" id="benefits" aria-labelledby="benefits-title">
  <h2 id="benefits-title">${esc(recognition.title)}</h2>
  <p class="prose">${esc(recognition.text)}</p>
</section>

<section class="section" id="sponsors" aria-labelledby="sponsors-title">
  <h2 id="sponsors-title">Current sponsors</h2>
  ${confirmed.length
    ? `<ul class="sponsor-list" role="list">${join(confirmed, (s) => `<li class="sponsor">
      ${s.logo ? `<img src="${esc(s.logo)}" alt="" loading="lazy" width="200" height="80">` : ''}
      <p class="sponsor-name">${s.url ? `<a href="${esc(s.url)}" rel="sponsored noopener">${esc(s.name)}</a>` : esc(s.name)}</p>
      <p class="credit">${esc(kinds[s.kind] || s.kind)}${s.note ? ` · ${esc(s.note)}` : ''}</p>
    </li>`)}</ul>`
    : `<p class="prose">${esc(sponsors.noSponsorsNote)}</p>`}
  <p class="prose">${esc(sponsors.facultyNote)} <a href="index.html#team">Meet the course team</a>.</p>
</section>
</div>`;
}

function renderNotFound(data) {
  const home = (data.site.basePath || '').replace(/\/$/, '') + '/index.html';
  return `<div class="wrap page">
<section class="hero hero-compact" aria-labelledby="nf-title">
  <div class="hero-copy">
    <h1 id="nf-title">Page not found</h1>
    <p class="hero-intro">The address may have changed. Visit the <a href="${esc(home)}#january">January offering</a>, check the <a href="${esc(home)}#calendar">calendar</a>, or browse the <a href="${esc(home)}#materials">notes and code</a>.</p>
  </div>
</section>
</div>`;
}

module.exports = { renderSponsor, renderNotFound };
