#!/usr/bin/env node
'use strict';
/**
 * Metal2Humanoid site builder (no dependencies).
 *   node build.js          write index.html, sponsor.html, 404.html from data/ and src/
 *   node build.js --check  verify the committed pages match the data (exit 1 if stale)
 *   node build.js --check-links  also request every external URL and report failures (needs network)
 */
const fs = require('fs');
const path = require('path');
const { page } = require('./src/layout');
const { renderIndex } = require('./src/index');
const { renderSponsor, renderNotFound } = require('./src/sponsor');

const ROOT = __dirname;
const CHECK = process.argv.includes('--check');
const CHECK_LINKS = process.argv.includes('--check-links');

function loadJson(name) {
  const file = path.join(ROOT, 'data', `${name}.json`);
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    console.error(`Could not read ${path.relative(ROOT, file)}: ${err.message}`);
    process.exit(1);
  }
}

const data = {
  site: loadJson('site'),
  course: loadJson('course'),
  schedule: loadJson('schedule'),
  materials: loadJson('materials'),
  people: loadJson('people'),
  progress: loadJson('progress'),
  sponsors: loadJson('sponsors')
};

// ---- light validation so content mistakes fail loudly -------------------------------------
const problems = [];
const need = (cond, msg) => { if (!cond) problems.push(msg); };

need(/^https?:\/\//.test(data.site.siteUrl), 'site.siteUrl must be an absolute URL');
need(!data.site.basePath || /^\/[^/]/.test(data.site.basePath), "site.basePath must be '' or start with '/' (e.g. '/metal2humanoid')");
const contact = data.site.contact.course;
need(contact.local && contact.domain && !contact.local.includes('@') && !contact.domain.includes('@'),
  'site.contact.course requires separate local and domain parts');
if (data.site.contact.formUrl) {
  need(/^https:\/\//.test(data.site.contact.formUrl), 'site.contact.formUrl must be an HTTPS URL');
}

if (data.site.apply?.enabled) {
  const { url, buttonLabel, closesAt, banner } = data.site.apply;
  need(/^https:\/\//.test(url || ''), 'site.apply.url must be an HTTPS URL');
  need(buttonLabel, 'site.apply.buttonLabel is required');
  need(/(?:Z|[+-]\d{2}:\d{2})$/.test(closesAt) && Number.isFinite(Date.parse(closesAt)),
    'site.apply.closesAt must be a timestamp with a UTC offset');
  need(!banner || banner.headline, 'site.apply.banner needs a headline');
  // Visitors' browsers hide the banner and buttons after the deadline; this is a reminder to tidy the data.
  if (Date.parse(closesAt) <= Date.now()) {
    console.warn(`warning: site.apply.closesAt (${closesAt}) has passed. Set site.apply.enabled to false in data/site.json to drop the application banner from the pages.`);
  }
}
need(data.schedule.timezone, 'schedule.timezone is required');

const MATERIAL_KEYS = ['slides', 'notes', 'recording', 'instructions', 'code', 'notebook'];
const SESSION_TYPES = ['orientation', 'lecture', 'lab', 'session', 'showcase', 'break'];
data.schedule.weeks.forEach((w) => {
  need(Number.isInteger(w.number) && w.title, 'each schedule week needs a number and title');
  (w.sessions || []).forEach((s) => {
    need(/^\d{4}-\d{2}-\d{2}$/.test(s.date || ''), `week ${w.number}: session dates must be YYYY-MM-DD (got ${s.date})`);
    need(SESSION_TYPES.includes(s.type), `week ${w.number}: session type must be one of ${SESSION_TYPES.join(', ')} (got ${s.type})`);
    need(s.title, `week ${w.number}: every session needs a title`);
    need(s.type === 'break' || s.published === false || s.summary, `week ${w.number}: '${s.title}' on ${s.date} needs a summary for the week-by-week list`);
    need(s.mandatory === undefined || typeof s.mandatory === 'boolean', `week ${w.number}: 'mandatory' must be true or false`);
    Object.keys(s.materials || {}).forEach((k) => need(MATERIAL_KEYS.includes(k), `week ${w.number}: unknown material key '${k}'`));
  });
});

const STATUSES = ['available', 'coming', 'in-progress', 'external'];
data.materials.groups.forEach((g) => (g.items || []).forEach((it) => {
  need(STATUSES.includes(it.status), `materials: '${it.title}' has unknown status '${it.status}'`);
  need(it.status !== 'available' || it.url, `materials: '${it.title}' is 'available' but has no url`);
  need(it.status !== 'coming' || !it.url, `materials: '${it.title}' is 'coming' but has a url; use 'available' or 'in-progress'`);
}));

if (data.materials.wip) {
  const wip = data.materials.wip;
  need(wip.label && wip.meaning, 'materials.wip needs a label and a meaning');
  need(!wip.note || !wip.note.link || /^https:\/\//.test(wip.note.url || ''), 'materials.wip.note.url must be an HTTPS URL when the note has a link');
}
if (data.materials.courseNotes) {
  const notes = data.materials.courseNotes;
  need(/^https:\/\//.test(notes.url || ''), 'materials.courseNotes.url must be an HTTPS URL');
  need(notes.title && notes.label, 'materials.courseNotes needs a title and a label');
  need(!notes.inline || notes.inline.link, 'materials.courseNotes.inline needs the linked words in "link"');
}

const PROGRESS_STATUSES = ['demonstrated', 'in-progress', 'goal'];
data.progress.entries.forEach((e) => {
  need(PROGRESS_STATUSES.includes(e.status), `progress: '${e.title}' has unknown status '${e.status}'`);
  if (e.published !== false) {
    need(e.text && e.attribution, `progress: '${e.title}' needs text and attribution before publishing`);
    if (e.media) need(e.media.src && e.media.alt && (e.media.type !== 'video' || e.media.poster), `progress: '${e.title}' media needs src, alt (and poster for video)`);
  }
});

data.people.members.forEach((person) =>
  need(person.name && person.role, 'each person in the course roster needs a name and role'));

(data.sponsors.confirmed || []).forEach((s) => need(s.name, 'sponsors.confirmed entries need a name'));

if (problems.length) {
  console.error('Content problems:\n - ' + problems.join('\n - '));
  process.exit(1);
}

// ---- render ---------------------------------------------------------------------------------
const site = data.site;
const base = (site.basePath || '').replace(/\/$/, '');
const pages = {
  'index.html': page({
    site,
    title: `${site.name}: ${site.tagline}`,
    description: site.description,
    path: 'index.html',
    current: null,
    timezone: data.schedule.timezone,
    body: renderIndex(data)
  }),
  'sponsor.html': page({
    site,
    title: `How to Sponsor · ${site.name}`,
    description: `${data.sponsors.headline} Support student builds with hardware, tools, fabrication, funding, or mentorship.`,
    path: 'sponsor.html',
    current: 'sponsor.html',
    timezone: data.schedule.timezone,
    body: renderSponsor(data)
  }),
  '404.html': page({
    site,
    title: `Page not found · ${site.name}`,
    description: site.description,
    path: '404.html',
    current: null,
    root: `${base}/`,
    timezone: data.schedule.timezone,
    body: renderNotFound(data)
  })
};

// Search indexing is independent of the session’s registration status.
const robotsTxt = site.allowIndexing === false
  ? 'User-agent: *\nDisallow: /\n'
  : `User-agent: *\nAllow: /\nSitemap: ${site.siteUrl.replace(/\/$/, '')}${base}/sitemap.txt\n`;
pages['robots.txt'] = robotsTxt;
pages['sitemap.txt'] = ['index.html', 'sponsor.html'].map((f) => `${site.siteUrl.replace(/\/$/, '')}${base}/${f === 'index.html' ? '' : f}`).join('\n') + '\n';

// ---- check that every internal link and asset exists -------------------------------------
const linkProblems = [];
const generated = new Set(Object.keys(pages));
for (const [file, html] of Object.entries(pages)) {
  const re = /(?:href|src|poster|srcset)="([^"]+)"/g;
  let m;
  while ((m = re.exec(html))) {
    let url = m[1].split(' ')[0];
    if (/^(https?:|mailto:|tel:|#|data:)/i.test(url)) continue;
    if (base && url.startsWith(base + '/')) url = url.slice(base.length + 1);
    url = url.replace(/^\//, '').split('#')[0].split('?')[0];
    if (!url || generated.has(url)) continue;
    if (!fs.existsSync(path.join(ROOT, url))) linkProblems.push(`${file}: missing local target '${url}'`);
  }
}
if (linkProblems.length) {
  console.error('Broken local links:\n - ' + linkProblems.join('\n - '));
  process.exit(1);
}

// ---- write or verify ------------------------------------------------------------------------
let stale = 0;
for (const [file, html] of Object.entries(pages)) {
  const out = path.join(ROOT, file);
  if (CHECK) {
    const current = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
    if (current !== html) { stale++; console.error(`${file} is out of date; run 'node build.js'`); }
  } else {
    fs.writeFileSync(out, html);
    console.log(`wrote ${file} (${(html.length / 1024).toFixed(1)} kB)`);
  }
}
if (CHECK) {
  if (stale) process.exit(1);
  console.log('Generated pages are up to date.');
}

// ---- optional: external link check -------------------------------------------------------
if (CHECK_LINKS) {
  const urls = new Set();
  for (const html of Object.values(pages)) {
    const re = /(?:href|src)="(https?:\/\/[^"]+)"/g; let m;
    while ((m = re.exec(html))) urls.add(m[1].replace(/&amp;/g, '&'));
  }
  const request = async (url) => {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 15000);
    try {
      let r = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0 (link check)' } });
      if (r.status === 405 || r.status === 403) r = await fetch(url, { method: 'GET', redirect: 'follow', signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0 (link check)' } });
      return r.status;
    } catch (err) { return `error: ${err.name}`; } finally { clearTimeout(t); }
  };
  // Busy servers (GitHub's notebook viewer in particular) answer 429 or 5xx in bursts; ask again before calling a link broken.
  const check = async (url) => {
    let status = await request(url);
    for (let attempt = 1; attempt <= 3 && (typeof status !== 'number' || status === 429 || status >= 500); attempt++) {
      await new Promise((resolve) => setTimeout(resolve, attempt * 2500));
      status = await request(url);
    }
    return [url, status];
  };
  // One request at a time per site. A burst of requests to one server gets throttled and would be reported as broken links.
  const bySite = new Map();
  for (const url of urls) {
    const site = new URL(url).host;
    bySite.set(site, [...(bySite.get(site) || []), url]);
  }
  const checkSite = async (list) => {
    const checked = [];
    for (const url of list) {
      checked.push(await check(url));
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    return checked;
  };
  Promise.all([...bySite.values()].map(checkSite)).then((groups) => {
    const results = groups.flat();
    // 999 is LinkedIn's bot block: the page cannot be verified from a script, but it is not a dead link.
    const bad = results.filter(([, st]) => typeof st !== 'number' || (st >= 400 && st !== 999));
    results.forEach(([u, st]) => console.log(`${String(st === 999 ? 'n/a' : st).padEnd(6)} ${u}${st === 999 ? '  (blocks automated checks; verify in a browser)' : ''}`));
    if (bad.length) { console.error(`\n${bad.length} external link(s) failed.`); process.exit(1); }
    console.log(`\nAll ${results.length} external links responded.`);
  });
}
