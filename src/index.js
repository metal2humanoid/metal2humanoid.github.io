'use strict';

const { esc, join, linkAttrs, icons, STATUS_LABELS } = require('./html');
const { renderTeam } = require('./team');
const { deadline } = require('./apply');
const { renderCalendar, publishedSessions, kindLabel, whenWhere, shortDate } = require('./calendar');

function link(url, text, attributes) {
  return `<a ${linkAttrs(url, attributes)}>${esc(text)}</a>`;
}

/** A badge for anything flagged mandatory in the data. */
const MANDATORY = '<span class="badge badge-mandatory">Mandatory</span>';

function mediaTag(media, className, description) {
  if (!media) return '';
  const dimensions = `width="${esc(media.width)}" height="${esc(media.height)}"`;
  if (media.type === 'video') {
    return `<video class="${className}" ${dimensions} controls playsinline preload="none" poster="${esc(media.poster)}" aria-label="${esc(media.alt)}"${description ? ` aria-describedby="${description}"` : ''}>
      <source src="${esc(media.src)}" type="video/mp4">${link(media.src, 'Download the video')}</video>`;
  }
  return `<img class="${className}" src="${esc(media.src)}" alt="${esc(media.alt)}" ${dimensions} loading="lazy" decoding="async">`;
}

// ---- January offering -------------------------------------------------------------------------

/** Apply button and deadline while applications are open; a closed notice afterwards (see assets/js/site.js). */
function renderSignup(course, apply, timezone) {
  const open = apply.enabled === true;
  const due = open ? deadline(apply, timezone) : null;
  return `<div class="signup">
        ${open ? `<p class="hero-eligible when-open">${esc(course.eligibility)}</p>
        <div class="signup-actions when-open">
          <a class="button button-primary" data-apply-link ${linkAttrs(apply.url)}>${esc(apply.buttonLabel)} ${icons.external}</a>
          <p class="signup-deadline">Apply by <time datetime="${esc(due.iso)}">${esc(due.date)}, at ${esc(due.time)} ${esc(due.zone)}</time>.</p>
        </div>` : ''}
        <p class="hero-eligible when-closed">This offering is for current MIT students with basic programming experience. No prior hardware experience required.</p>
        <div class="signup-closed when-closed">
          <p>Applications for IAP 2027 are closed.</p>
          ${link('#calendar', 'View the January calendar')}
        </div>
        ${link('#overview', 'Other ways to take part', 'class="participate-link"')}
      </div>`;
}

function renderFacts(course, schedule) {
  const lines = (parts) => parts.filter(Boolean).map((line) => `<span>${esc(line)}</span>`).join('');
  return `<section class="facts" aria-labelledby="facts-title">
        <h2 id="facts-title">At a glance</h2>
        <dl class="fact-list">
          ${join(course.facts, (fact) => `<div><dt>${esc(fact.label)}</dt><dd><span>${esc(fact.value)}${fact.mandatory ? ` ${MANDATORY}` : ''}</span></dd></div>`)}
          ${join(schedule.meetings, (meeting) => `<div><dt>${esc(meeting.kind)}</dt><dd>${lines([meeting.when, meeting.range, meeting.optional])}</dd></div>`)}
        </dl>
        <p class="facts-note">${esc(schedule.commitment)} ${link('#calendar', 'See the full calendar')}</p>
      </section>`;
}

function renderHeroFigure(image) {
  if (!image) return '';
  const license = image.license ? ` (${image.licenseUrl ? link(image.licenseUrl, image.license) : esc(image.license)})` : '';
  return `<figure class="hero-figure">
      <img src="${esc(image.src)}" alt="${esc(image.alt)}" width="${esc(image.width)}" height="${esc(image.height)}" decoding="async" fetchpriority="high">
      <figcaption>
        <strong>${esc(image.title)}</strong>
        ${image.note ? `<span>${esc(image.note)}</span>` : ''}
        ${image.credit ? `<span class="credit">${esc(image.credit)}${license}.</span>` : ''}
      </figcaption>
    </figure>`;
}

function renderJanuary(data) {
  const { course, schedule, site } = data;
  const image = course.hero && course.hero.image;
  return `<section class="hero${image ? ' has-figure' : ''}" id="january" aria-labelledby="hero-title">
    <div class="hero-copy">
      <p class="course-line"><span class="course-mark">${icons.cap} ${esc(course.term)}</span> <span aria-hidden="true">·</span> ${esc(site.hbrn.relationship)}</p>
      <h1 id="hero-title" tabindex="-1">${esc(course.headline)}</h1>
      <p class="hero-intro">${esc(course.intro)}</p>
      ${renderSignup(course, site.apply || { enabled: false }, schedule.timezone)}
      ${renderFacts(course, schedule)}
    </div>
    ${renderHeroFigure(image)}
  </section>`;
}

// ---- Week by week ---------------------------------------------------------------------------------

/** One list row per day; a day with a lecture and open hours shows both. Breaks appear only in the calendar. */
function renderWeekDays(week, sessions, tbdLabel) {
  const days = new Map();
  sessions
    .filter((session) => session.week === week.number && session.type !== 'break')
    .forEach((session) => days.set(session.date, [...(days.get(session.date) || []), session]));
  return join([...days], ([date, items]) => `<li>
          <time datetime="${esc(date)}">${esc(shortDate(date))}</time>
          <div class="guide-items">
            ${join(items, (session) => `<p><span class="guide-kind kind-${esc(session.type)}">${esc(kindLabel(session))}</span>${session.mandatory ? ` ${MANDATORY}` : ''} ${esc(session.summary || session.title)} <span class="guide-meta">${esc(whenWhere(session, tbdLabel))}</span></p>`)}
          </div>
        </li>`);
}

function renderAssignment(assignment) {
  const notebook = assignment?.materials?.notebook;
  if (!assignment || !assignment.title) return '';
  return `<p class="guide-assignment"><strong>Assignment:</strong> ${esc(assignment.title)}${notebook
    ? ` ${link(notebook, assignment.notebookLabel || 'Notebook', 'class="week-exercise"')}` : ''}</p>`;
}

function renderWeekGuide(schedule, planPdf, courseNotes) {
  const sessions = publishedSessions(schedule);
  const notes = courseNotes && courseNotes.inline
    ? ` ${esc(courseNotes.inline.before)}${link(courseNotes.url, courseNotes.inline.link)}${esc(courseNotes.inline.after)}`
    : '';
  const tbdLabel = (schedule.calendar && schedule.calendar.tbdLabel) || 'Time TBD';
  const weeks = join(schedule.weeks, (week) => `<details class="callout callout-week" id="week-${week.number}"${week.number === 1 ? ' open' : ''}>
      <summary id="week-${week.number}-title"><span class="callout-name">Week ${week.number} · ${esc(week.title)} <span class="week-dates">· ${esc(week.shortDates || week.dates)}</span></span>${icons.chevron}</summary>
      <div class="callout-content">
        <ul role="list" class="guide-days">
        ${renderWeekDays(week, sessions, tbdLabel)}
        </ul>
        ${renderAssignment(week.assignment)}
      </div>
    </details>`);
  return `<section class="section" id="learn" aria-labelledby="learn-title">
    <header class="section-head">
      <h2 id="learn-title" tabindex="-1">What you’ll build</h2>
      <nav class="inline-links" aria-label="Course resources">
        ${link(planPdf, 'Course plan (PDF)')} ${link('#materials', 'Notes & code')} ${link('#progress', 'Builds & demos')}
      </nav>
    </header>
    <p class="section-intro">Open a week for its sessions and assignment.${notes}</p>
    <div class="weeks">
    ${weeks}
    </div>
  </section>`;
}

// ---- The course beyond January ----------------------------------------------------------------------

function renderOverview(site) {
  const { courseRepo, discord } = site.links;
  return `<section class="section" id="overview" aria-labelledby="overview-title">
    <p class="eyebrow">Independent community course</p>
    <h2 id="overview-title" tabindex="-1">From actuators to humanoids</h2>
    <p class="section-intro">Teams build on individual actuator designs to assemble a shared humanoid. They develop robot skills in simulation and test how joints move together on hardware.</p>
    <ul class="paths" role="list" aria-label="Ways to participate">
      <li><h3>Join a course</h3>
        <p>Other locations planned.</p>
        <div class="inline-links">${link('#january', 'View Jan ’27 MIT')}</div></li>
      <li><h3>Adapt or run a course</h3>
        <p>Use the teaching notes with a university, hobby group, online community, or company hackathon.</p>
        <div class="inline-links">${link(courseRepo + '/tree/main/material/notes', 'Read the teaching notes')} ${link(discord, 'Coordinate with the organizers')}</div></li>
      <li id="hbrn"><h3 id="hbrn-title">Find people to build with</h3>
        <p>Meet independent builders, share a project, or find a collaborator outside a course.</p>
        <div class="inline-links">${link(discord, 'Meet builders on HBRN Discord')}</div></li>
      <li><h3>Build or modify the hardware</h3>
        <p>Parts kit not yet available.</p>
        <div class="inline-links">${link(courseRepo + '/tree/main/embodiments', 'Robot models for simulation')}</div></li>
    </ul>
  </section>`;
}

// ---- Notes & code ---------------------------------------------------------------------------------

/** The work-in-progress tag beside the Notes & code heading and each of its subsections. */
function wipTag(wip, enabled) {
  if (!wip || enabled === false) return '';
  return ` <span class="chip chip-wip" title="${esc(wip.meaning)}">${esc(wip.label)}<span class="visually-hidden"> (${esc(wip.meaning)})</span></span>`;
}

/** The highlighted box that says where the course notes will live. */
function renderCourseNotes(notes, wip) {
  if (!notes) return '';
  return `<aside class="callout callout-notes" id="course-notes" aria-labelledby="course-notes-title">
      <div class="callout-notes-copy">
        <h3 id="course-notes-title">${esc(notes.title)}${wipTag(wip, notes.wip)}</h3>
        ${notes.text ? `<p>${esc(notes.text)}</p>` : ''}
      </div>
      <a class="button" ${linkAttrs(notes.url)}>${esc(notes.label)} ${icons.external}</a>
    </aside>`;
}

function renderMaterials({ materials }) {
  const wip = materials.wip;
  const groups = materials.groups.map((group) => {
    const items = group.items.filter((item) => item.url);
    if (!items.length) return '';
    return `<section class="resource-group"><h3>${esc(group.title)}${wipTag(wip, group.wip)}</h3><ul role="list">${join(items, (item) =>
      `<li>${link(item.url, item.title, item.download ? 'download' : '')}${item.note ? `<p>${esc(item.note)}</p>` : ''}${item.attribution ? `<p class="credit">${esc(item.attribution)}</p>` : ''}</li>`)}</ul></section>`;
  }).join('\n');
  const platform = materials.platform;
  return `<section class="section" id="materials" aria-labelledby="materials-title">
    <header class="section-head">
      <h2 id="materials-title" tabindex="-1">Notes &amp; code${wipTag(wip)}</h2>
      <nav class="inline-links" aria-label="Related course resources">${link('#progress', 'Builds & demos')}</nav>
    </header>
    ${wip && wip.note ? `<p class="wip-note">${esc(wip.note.before)}${wip.note.link ? link(wip.note.url, wip.note.link) : ''}${esc(wip.note.after)}</p>` : ''}
    <p class="section-intro">${esc(materials.intro)}</p>
    ${renderCourseNotes(materials.courseNotes, wip)}
    <div class="resource-groups">
    ${groups}
    </div>
    ${platform ? `<aside class="platform" aria-labelledby="platform-title">
      <div class="platform-body">
        <h3 id="platform-title">${esc(platform.title)}${wipTag(wip, platform.wip)}</h3>
        <p>${esc(platform.text)}</p>
        <div class="inline-links">${join(platform.links, (item) => link(item.url, item.label))}</div>
      </div>
      ${platform.media ? `<figure class="media-figure">${mediaTag(platform.media, 'media media-light')}<figcaption><span class="credit">${esc(platform.media.caption)}</span></figcaption></figure>` : ''}
    </aside>` : ''}
  </section>`;
}

// ---- Builds & demos -------------------------------------------------------------------------------

function renderProgress({ progress }) {
  const entries = progress.entries.filter((entry) => entry.published !== false);
  const gallery = progress.gallery;
  const statuses = new Map(progress.legend.map((item) => [item.status, item.label]));
  const meta = (entry) => [
    `<span class="chip chip-${esc(entry.status)}">${esc(statuses.get(entry.status) || STATUS_LABELS[entry.status] || entry.status)}</span>`,
    entry.tag ? `<span class="chip">${esc(entry.tag)}</span>` : '',
    entry.dateDisplay ? `<span class="entry-date">${esc(entry.dateDisplay)}</span>` : ''
  ].filter(Boolean).join(' ');
  // Renders keep their light studio background; simulation clips are dark already.
  const plate = (media) => (media && /\.svg$/.test(media.src) ? 'media media-plain' : 'media');
  const tone = (item) => (item.tag === 'Render' ? 'media media-light' : 'media');
  return `<section class="section" id="progress" aria-labelledby="progress-title">
    <header class="section-head">
      <h2 id="progress-title" tabindex="-1">Builds &amp; demos</h2>
      <nav class="inline-links" aria-label="Related course resources">${link('#materials', 'Notes & code')}</nav>
    </header>
    <p class="section-intro">${esc(progress.intro)}</p>
    <div class="entries">
    ${join(entries, (entry) => `<article class="entry${entry.media ? ' has-media' : ''}" id="${esc(entry.id)}">
      <div class="entry-body">
        <p class="entry-meta">${meta(entry)}</p>
        <h3>${esc(entry.title)}</h3>
        <p>${esc(entry.text)}</p>
        ${entry.framing ? `<p>${esc(entry.framing)}</p>` : ''}${entry.attribution ? `<p class="credit">${esc(entry.attribution)}</p>` : ''}
      </div>
      ${entry.media ? `<div class="media-figure">${mediaTag(entry.media, plate(entry.media))}</div>` : ''}
    </article>`)}
    </div>
    ${gallery?.items.length ? `<section class="gallery-block" id="gallery" aria-labelledby="gallery-title">
      <h3 id="gallery-title">${esc(gallery.title)}</h3>
      <p class="section-intro">${esc(gallery.intro)}</p>
      <div class="gallery">
      ${join(gallery.items, (item) => `<figure class="media-figure">${mediaTag(item.media, tone(item))}
        <figcaption><span class="media-title">${item.tag ? `<span class="chip">${esc(item.tag)}</span> ` : ''}<strong>${esc(item.title)}</strong></span>
          <span class="media-caption">${esc(item.caption)}</span>${item.attribution ? `
          <span class="credit">${esc(item.attribution)}</span>` : ''}</figcaption></figure>`)}
      </div>
    </section>` : ''}
  </section>`;
}

function renderIndex(data) {
  return `<div class="wrap page">
  ${renderJanuary(data)}
  ${renderCalendar(data)}
  ${renderWeekGuide(data.schedule, data.site.links.coursePlanPdf, data.materials.courseNotes)}
  ${renderOverview(data.site)}
  ${renderMaterials(data)}
  ${renderProgress(data)}
  ${renderTeam(data)}
</div>`;
}

module.exports = { renderIndex };
