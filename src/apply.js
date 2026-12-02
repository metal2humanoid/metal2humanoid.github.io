'use strict';
// Shared application-deadline wording, so the banner, header, and introduction always agree.

/**
 * Describe the last minute before apply.closesAt in the course time zone.
 * closesAt "2026-12-13T00:00:00-05:00" -> { day: "Saturday, December 12", date: "Saturday, Dec 12, 2026", time: "11:59 pm" }
 */
function deadline(apply, timezone) {
  const cutoff = new Date(Date.parse(apply.closesAt) - 60000);
  // Newer ICU versions put a narrow no-break space before "PM"; normalize so builds match across Node versions.
  const format = (options) => new Intl.DateTimeFormat('en-US', { timeZone: timezone, ...options })
    .format(cutoff).replace(/[  ]/g, ' ');
  return {
    iso: cutoff.toISOString(),
    day: format({ weekday: 'long', month: 'long', day: 'numeric' }),
    date: format({ weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }),
    time: format({ hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase(),
    zone: format({ timeZoneName: 'shortGeneric' }).split(' ').pop()
  };
}

module.exports = { deadline };
