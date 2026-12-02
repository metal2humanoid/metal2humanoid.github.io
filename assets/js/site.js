'use strict';

// Small enhancements for the static pages. Everything on the site reads and works without this file.
(() => {
  const root = document.documentElement;

  // ---- Theme: light by default; the header button switches to dark and remembers the choice.
  const themeKey = 'm2h-appearance';
  const toggle = document.querySelector('.theme-toggle');
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function setTheme(dark, remember) {
    root.classList.toggle('dark-theme', dark);
    if (themeColor) themeColor.content = dark ? '#0b0b0b' : '#f5f5f5';
    if (toggle) toggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    if (remember) {
      try { localStorage.setItem(themeKey, dark ? 'dark' : 'light'); } catch { /* Keep the choice for this page. */ }
    }
  }

  if (toggle) {
    toggle.hidden = false;
    setTheme(root.classList.contains('dark-theme'), false);
    toggle.addEventListener('click', () => setTheme(!root.classList.contains('dark-theme'), true));
  }
  window.addEventListener('storage', (event) => {
    if (event.key === themeKey) setTheme(event.newValue === 'dark', false);
  });

  // ---- Applications: hide the banner and Apply buttons the moment the deadline passes.
  const closesAt = Number(document.body.dataset.closesAt);
  let closeTimer;

  function updateSignup() {
    clearTimeout(closeTimer);
    if (!closesAt) return;
    const remaining = closesAt - Date.now();
    const applyHadFocus = document.activeElement instanceof Element && document.activeElement.matches('[data-apply-link]');
    root.classList.toggle('applications-closed', remaining <= 0);
    if (remaining > 0) {
      closeTimer = setTimeout(updateSignup, Math.min(remaining, 2147483647));
    } else if (applyHadFocus) {
      (document.querySelector('.signup-closed a') || document.getElementById('main')).focus({ preventScroll: true });
    }
  }

  updateSignup();
  window.addEventListener('pageshow', updateSignup);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateSignup(); });
  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element && event.target.closest('[data-apply-link]');
    if (link && closesAt && Date.now() >= closesAt) {
      event.preventDefault();
      updateSignup();
    }
  });

  // ---- Contact: the address is assembled on request so it is not sitting in the page source.
  document.querySelectorAll('[data-reveal-contact]').forEach((button) => {
    const email = document.getElementById(button.getAttribute('aria-controls'));
    if (!email) return;

    button.hidden = false;
    button.addEventListener('click', () => {
      if (email.hidden) {
        const address = button.dataset.local + '@' + button.dataset.domain;
        const subject = button.dataset.subject;
        const link = document.createElement('a');
        link.href = 'mailto:' + address + (subject ? '?subject=' + encodeURIComponent(subject) : '');
        link.textContent = address;
        email.replaceChildren(link);
        email.hidden = false;
        button.setAttribute('aria-expanded', 'true');
        link.focus();
      } else {
        email.hidden = true;
        email.replaceChildren();
        button.setAttribute('aria-expanded', 'false');
      }
    });
  });

  // ---- Links to a week open its details, including from the calendar.
  function hashTarget() {
    try {
      return document.getElementById(decodeURIComponent(location.hash.slice(1)));
    } catch {
      return null;
    }
  }

  function openTarget() {
    const target = hashTarget();
    const details = target && target.closest('details');
    if (details && !details.open) {
      details.open = true;
      target.scrollIntoView({ block: 'start' });
    }
  }

  openTarget();
  window.addEventListener('hashchange', openTarget);

  // Web fonts can shift the layout after the browser has jumped to a link target; line it up again
  // once they have loaded, unless the reader has already started scrolling.
  if (location.hash && document.fonts && document.fonts.ready) {
    let readerMoved = false;
    const noteMove = () => { readerMoved = true; };
    for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
      window.addEventListener(type, noteMove, { once: true, passive: true });
    }
    document.fonts.ready.then(() => {
      const target = hashTarget();
      if (target && !readerMoved) target.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  }

  // ---- Header: reading progress and the section currently on screen.
  const header = document.querySelector('.site-header');
  const progress = document.querySelector('.read-progress');
  const nav = document.querySelector('.site-nav');
  const sectionLinks = [...document.querySelectorAll('[data-section-link]')];
  const sections = sectionLinks
    .map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))))
    .filter(Boolean);
  let activeId = null;
  let queued = false;

  function updateHeader() {
    queued = false;
    const scrollable = root.scrollHeight - window.innerHeight;
    if (progress) progress.style.setProperty('--progress', scrollable > 0 ? Math.min(1, window.scrollY / scrollable).toFixed(4) : '0');
    if (!sections.length) return;

    // The active section is the last one whose top has passed a line a third of the way down the viewport.
    const line = (header ? header.offsetHeight : 0) + window.innerHeight * 0.3;
    let current = null;
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= line) current = section;
    }
    const id = current ? current.id : null;
    if (id === activeId) return;
    activeId = id;
    for (const link of sectionLinks) {
      const active = id !== null && link.hash === '#' + id;
      link.classList.toggle('is-active', active);
      if (active) {
        link.setAttribute('aria-current', 'true');
        // Keep the active link in view when the links scroll sideways on small screens.
        if (nav && nav.scrollWidth > nav.clientWidth) {
          const left = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
          nav.scrollTo({ left: Math.max(0, left), behavior: 'auto' });
        }
      } else {
        link.removeAttribute('aria-current');
      }
    }
  }

  function queueHeaderUpdate() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(updateHeader);
  }

  updateHeader();
  window.addEventListener('scroll', queueHeaderUpdate, { passive: true });
  window.addEventListener('resize', queueHeaderUpdate);
  window.addEventListener('load', queueHeaderUpdate);

  // ---- Calendar: ring today's tile while the course is running.
  const calendar = document.querySelector('.calendar');
  if (calendar) {
    let today = '';
    try {
      // en-CA formats as YYYY-MM-DD, which matches the data-date attributes.
      today = new Intl.DateTimeFormat('en-CA', { timeZone: calendar.dataset.timezone || 'America/New_York' }).format(new Date());
    } catch { /* Leave the calendar unmarked. */ }
    const tile = today && calendar.querySelector(`.cal-day[data-date="${today}"]`);
    if (tile) {
      tile.classList.add('is-today');
      const label = document.createElement('span');
      label.className = 'cal-today';
      label.textContent = 'Today';
      tile.querySelector('.cal-date').append(label);
    }
  }
})();
