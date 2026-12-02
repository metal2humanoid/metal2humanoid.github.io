'use strict';
// The January calendar: one row per course week, one tile per day, built from data/schedule.json.

const { esc, join } = require('./html');

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOW_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Dates are handled as UTC midnights so the build machine's time zone never shifts a day.
const toDate = (iso) => new Date(`${iso}T00:00:00Z`);
const toIso = (date) => date.toISOString().slice(0, 10);
const addDays = (iso, n) => toIso(new Date(toDate(iso).getTime() + n * 86400000));
const dayOfWeek = (iso) => toDate(iso).getUTCDay();
const dayOfMonth = (iso) => toDate(iso).getUTCDate();
const mondayOf = (iso) => addDays(iso, -((dayOfWeek(iso) + 6) % 7));
/** "2027-01-04" -> "Mon, Jan 4" */
const shortDate = (iso) => `${DOW[dayOfWeek(iso)]}, ${MONTH[toDate(iso).getUTCMonth()]} ${dayOfMonth(iso)}`;
/** "2027-01-04" -> "Monday, January 4" */
const longDate = (iso) => `${DOW_LONG[dayOfWeek(iso)]}, ${MONTH_LONG[toDate(iso).getUTCMonth()]} ${dayOfMonth(iso)}`;

const KIND_LABELS = { orientation: 'Orientation', lecture: 'Lecture', lab: 'Lab', session: 'Open hours', showcase: 'Demo Day', break: 'Break' };
const LEGEND_ORDER = ['lecture', 'lab', 'session', 'showcase', 'break'];

/** The label in front of a session: "Lecture 3", "Lab 1", "Open hours", or the session's own label. */
function kindLabel(session) {
  if (session.label) return session.label;
  if (session.type === 'lecture' && session.lectureNumber) return `Lecture ${session.lectureNumber}`;
  if ((session.type === 'lab' || session.type === 'showcase') && session.labNumber) return `Lab ${session.labNumber}`;
  return KIND_LABELS[session.type] || session.type;
}

/** "1–2:30 pm · Room 1-150"; a session without a time shows the TBD label. */
function whenWhere(session, tbdLabel) {
  if (session.type === 'break') return '';
  return [session.time || tbdLabel, session.location].filter(Boolean).join(' · ');
}

/** Every published session with its week number, in date order. */
function publishedSessions(schedule) {
  return schedule.weeks
    .flatMap((week) => (week.sessions || []).map((session) => ({ ...session, week: week.number })))
    .filter((session) => session.published !== false)
    .sort((a, b) => a.date.localeCompare(b.date));
}

function eventItem(session, tbdLabel) {
  const label = kindLabel(session);
  const showTitle = session.title && session.title.toLowerCase() !== label.toLowerCase();
  const meta = whenWhere(session, tbdLabel);
  return `<li class="cal-event cal-${esc(session.type)}">
            <span class="cal-kind">${esc(label)}</span>${session.mandatory ? ' <span class="badge badge-mandatory">Mandatory</span>' : ''}
            ${showTitle ? `<span class="cal-title">${esc(session.title)}</span>` : ''}
            ${meta ? `<span class="cal-meta">${esc(meta)}</span>` : ''}${session.note ? `<span class="cal-meta">${esc(session.note)}</span>` : ''}
          </li>`;
}

function renderCalendar({ schedule }) {
  const calendar = schedule.calendar || {};
  const tbdLabel = calendar.tbdLabel || 'Time TBD';
  const sessions = publishedSessions(schedule);
  const byDate = new Map();
  sessions.forEach((session) => byDate.set(session.date, [...(byDate.get(session.date) || []), session]));

  // Monday to Friday; weekend columns appear only when a session falls on one.
  const weekend = [6, 0].filter((day) => sessions.some((session) => dayOfWeek(session.date) === day));
  const columns = [1, 2, 3, 4, 5, ...weekend];
  const mandatory = sessions.filter((session) => session.mandatory);
  const kinds = LEGEND_ORDER.filter((type) => sessions.some((session) => session.type === type));

  const rows = join(schedule.weeks, (week) => {
    const dates = sessions.filter((session) => session.week === week.number).map((session) => session.date);
    if (!dates.length) return '';
    const monday = mondayOf(dates[0]);
    const cells = join(columns, (day) => {
      const iso = addDays(monday, (day + 6) % 7);
      const events = byDate.get(iso) || [];
      const state = [
        events.some((session) => session.mandatory) ? ' is-mandatory' : '',
        events.length && events.every((session) => session.type === 'break') ? ' is-break' : '',
        events.length ? '' : ' is-empty'
      ].join('');
      return `<td role="cell" class="cal-day${state}" data-date="${iso}">
          <p class="cal-date"><span class="cal-dow">${DOW[day]}</span> <time datetime="${iso}"><span class="cal-month">${MONTH[toDate(iso).getUTCMonth()]}</span> ${dayOfMonth(iso)}</time></p>
          ${events.length ? `<ul class="cal-events" role="list">
          ${join(events, (session) => eventItem(session, tbdLabel))}
          </ul>` : ''}
        </td>`;
    });
    return `<tr role="row">
        <th role="rowheader" scope="row" class="cal-week"><a href="#week-${week.number}"><span class="cal-week-num">Week ${week.number}</span> <span class="cal-week-title">${esc(week.title)}</span></a></th>
        ${cells}
      </tr>`;
  });

  return `<section class="section" id="calendar" aria-labelledby="calendar-title">
    <h2 id="calendar-title" tabindex="-1">${esc(calendar.title || 'Calendar')}</h2>
    ${mandatory.length ? `<div class="callout callout-mandatory" role="note" aria-labelledby="mandatory-title">
      <p class="callout-title" id="mandatory-title">Mandatory</p>
      <ul class="mandatory-list" role="list">
        ${join(mandatory, (session) => `<li><a class="mandatory-when" href="#week-${session.week}"><time datetime="${esc(session.date)}">${esc(longDate(session.date))}</time> · ${esc(whenWhere(session, tbdLabel))}</a>
          <span class="mandatory-what"><strong>${esc(kindLabel(session))}.</strong>${session.summary ? ` ${esc(session.summary)}` : ''}</span></li>`)}
      </ul>
    </div>` : ''}
    ${calendar.intro ? `<p class="section-intro">${esc(calendar.intro)}</p>` : ''}
    <div class="cal-head">
      ${calendar.month ? `<h3 class="cal-month-title">${esc(calendar.month)}</h3>` : ''}
      <ul class="cal-legend" role="list" aria-label="Calendar key">
        ${join(kinds, (type) => `<li class="cal-key cal-${type}">${esc(KIND_LABELS[type])}</li>`)}
        ${mandatory.length ? '<li><span class="badge badge-mandatory">Mandatory</span></li>' : ''}
      </ul>
    </div>
    <table role="table" class="calendar${weekend.length ? ' has-weekend' : ''}" data-timezone="${esc(schedule.timezone)}">
      <caption class="visually-hidden">${esc(calendar.month || 'Course')} calendar: one row per week, one column per weekday.</caption>
      <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col" class="cal-week"><span class="visually-hidden">Week</span></th>${columns.map((day) => `<th role="columnheader" scope="col"><abbr title="${DOW_LONG[day]}">${DOW[day]}</abbr></th>`).join('')}</tr></thead>
      <tbody role="rowgroup">
      ${rows}
      </tbody>
    </table>
  </section>`;
}

module.exports = { renderCalendar, publishedSessions, kindLabel, whenWhere, shortDate, longDate };
