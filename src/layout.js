'use strict';

const { esc, isExternal, linkAttrs, icons } = require('./html');
const { renderContact } = require('./team');
const { deadline } = require('./apply');

/** "Metal2Humanoid" with the digit set apart so the stylesheet can colour it. */
function brandName(name) {
  return `<span class="brand-name">${esc(name).replace(/\d+/, (digits) => `<span class="flourish">${digits}</span>`)}</span>`;
}

/**
 * Runs before first paint: restores a saved dark theme (light is the default) and
 * marks the page once applications have closed, so nothing flashes on load.
 */
function bootScript(closesAt) {
  return `<script>
(function () {
  var root = document.documentElement, saved = null;
  try { saved = localStorage.getItem('m2h-appearance'); } catch (e) {}
  root.classList.add('js');
  if (saved === 'dark') {
    root.classList.add('dark-theme');
    document.querySelector('meta[name="theme-color"]').setAttribute('content', '#0b0b0b');
  }
  if (${closesAt ? `Date.now() >= ${closesAt}` : 'true'}) root.classList.add('applications-closed');
})();
</script>`;
}

function primaryNav(site, root, current, onIndex) {
  const items = site.nav.map((item) => {
    // On the course page, section links stay in the document instead of reloading it.
    const local = onIndex && item.href.startsWith('index.html#');
    const href = local ? item.href.slice('index.html'.length) : isExternal(item.href) ? item.href : root + item.href;
    const attributes = [item.href === current ? 'aria-current="page"' : '', local ? 'data-section-link' : ''].filter(Boolean).join(' ');
    return `<li><a ${linkAttrs(href, attributes)}>${esc(item.label)}</a></li>`;
  }).join('');
  return `<nav class="site-nav" aria-label="Primary"><ul role="list">${items}</ul></nav>`;
}

/** The application call to action under the header on every page except the 404 page. */
function applyBanner(site, timezone, path) {
  const apply = site.apply;
  if (!apply?.enabled || !apply.banner || path === '404.html') return '';
  const due = deadline(apply, timezone);
  const { kicker, headline, text, buttonLabel } = apply.banner;
  return `<section class="apply-banner when-open" aria-labelledby="apply-title">
  <div class="wrap apply-inner">
    <div class="apply-copy">
      ${kicker ? `<p class="apply-kicker">${esc(kicker)}</p>` : ''}
      <p class="apply-headline" id="apply-title">${esc(headline.replace('{deadline}', due.day))}</p>
      ${text ? `<p class="apply-text">${esc(text)}</p>` : ''}
    </div>
    <p class="apply-action">
      <a class="button button-apply" data-apply-link ${linkAttrs(apply.url)}>${esc(buttonLabel || apply.buttonLabel)} ${icons.external}</a>
      <span class="apply-due">Deadline: <time datetime="${esc(due.iso)}">${esc(due.date)}, ${esc(due.time)} ${esc(due.zone)}</time></span>
    </p>
  </div>
</section>
`;
}

/** Shared static shell. The root prefix also serves assets on nested 404 URLs. */
function page({ site, title, description, path, current, body, root = '', timezone }) {
  const onIndex = path === 'index.html';
  const base = (site.basePath || '').replace(/\/$/, '');
  const absolute = (relative) => `${site.siteUrl.replace(/\/$/, '')}${base}/${relative.replace(/^\//, '')}`;
  const canonical = absolute(onIndex ? '' : path);
  const apply = site.apply;
  const closesAt = apply?.enabled ? Date.parse(apply.closesAt) : 0;
  const version = site.version ? `<span class="brand-version">v${esc(site.version)}</span>` : '';
  const applyLink = apply?.enabled
    ? `<a class="nav-cta when-open" data-apply-link ${linkAttrs(apply.url)}>${esc(apply.banner?.navLabel || 'Apply')}</a>`
    : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f5f5f5">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(absolute(site.social.image))}">
<meta property="og:image:alt" content="${esc(site.social.imageAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(absolute(site.social.image))}">
${site.allowIndexing === false || path === '404.html' ? '<meta name="robots" content="noindex, follow">\n' : ''}<link rel="icon" href="${esc(root)}assets/img/favicon.svg" type="image/svg+xml">
<link rel="icon" href="${esc(root)}assets/img/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${esc(root)}assets/img/apple-touch-icon.png">
<link rel="preload" href="${esc(root)}assets/fonts/lato-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${esc(root)}assets/fonts/lora-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
${bootScript(closesAt)}
<link rel="stylesheet" href="${esc(root)}assets/css/site.css">
<script defer src="${esc(root)}assets/js/site.js"></script>
</head>
<body${closesAt ? ` data-closes-at="${closesAt}"` : ''}>
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="${esc(root + 'index.html')}">${brandName(site.name)}${version}</a>
    ${primaryNav(site, root, current, onIndex)}
    <div class="header-tools">
      <button class="theme-toggle" type="button" aria-label="Switch to dark theme" hidden>${icons.moon}${icons.sun}</button>
      ${applyLink}
    </div>
  </div>
  <div class="read-progress" aria-hidden="true"></div>
</header>
${applyBanner(site, timezone, path)}<main id="main" tabindex="-1">
${body}
</main>
<footer class="site-footer">
  <div class="wrap">
    ${renderContact(site, root)}
    <div class="footer-meta">
      <p>${esc(site.footer.disclaimer)}</p>
      <p>${esc(site.footer.copyright)} <a ${linkAttrs(site.links.hbrnSite)}>Homebrew Robotics Network</a> · <a ${linkAttrs(site.links.siteSource)}>Site source</a></p>
    </div>
  </div>
</footer>
</body>
</html>
`;
}

module.exports = { page };
