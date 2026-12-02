'use strict';

const { esc, initials, linkAttrs } = require('./html');

function teamMember(person) {
  const portrait = person.photo
    ? `<img class="team-portrait" src="${esc(person.photo)}" width="72" height="72" loading="lazy" decoding="async" alt="">`
    : `<span class="team-portrait team-initials" aria-hidden="true">${esc(initials(person.name))}</span>`;
  const links = (person.links || []).map(({ url, label }) =>
    `<a ${linkAttrs(url)} aria-label="${esc(person.name)} · ${esc(label)}">${esc(label)}</a>`);

  return `<li>
    ${portrait}
    <strong class="team-name">${esc(person.name)}</strong>
    <span class="team-role">${esc(person.role)}</span>
    <span class="team-affiliation">${esc(person.affiliation)}</span>${links.length ? `
    <div class="team-profile-links">${links.join(' ')}</div>` : ''}
  </li>`;
}

function renderTeam({ people }) {
  return `<section class="section team-section" id="team" aria-labelledby="team-title">
    <h2 id="team-title" tabindex="-1">${esc(people.title)}</h2>
    <p class="section-intro">${esc(people.intro)}</p>
    <ul class="team-roster" role="list">${people.members.map(teamMember).join('\n')}</ul>
  </section>`;
}

function renderContact(site, root = '') {
  const { course, formUrl } = site.contact;
  const form = formUrl
    ? `\n      <a ${linkAttrs(formUrl)}>Course contact form</a>`
    : '';
  const reveal = course.local && course.domain
    ? `<button type="button" data-reveal-contact data-local="${esc(course.local)}" data-domain="${esc(course.domain)}" data-subject="${esc(course.subject)}" aria-expanded="false" aria-controls="course-email" hidden>Email course team</button>
       <span id="course-email" hidden></span>
       <noscript>For course questions, use the HBRN Discord link.</noscript>`
    : '';

  return `<section class="course-contact" id="contact" aria-labelledby="course-contact-title">
    <div class="course-contact-links">
      <h2 id="course-contact-title">Contact</h2>
      ${reveal}${form}
    </div>
    <p>Offer a guest talk on applying robotics. <a ${linkAttrs(site.links.discord)}>Visit the HBRN Discord</a></p>
    <p>Offer hardware or funding for student builds. <a href="${esc(root + 'sponsor.html')}">Sponsorship</a></p>
  </section>`;
}

module.exports = { renderTeam, renderContact };
