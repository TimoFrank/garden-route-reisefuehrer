(function () {
  'use strict';

  const month = '2026-12';
  const storageKey = 'reisestudio.guide.garden-route.kalender.v1';
  const stages = [
    {id: 'kapstadt', start: 3, end: 7, short: 'Kapstadt', mobile: 'CPT'},
    {id: 'simons-town', start: 7, end: 12, short: 'Simon’s Town', mobile: 'S.T.'},
    {id: 'pearly-beach', start: 12, end: 14, short: 'Pearly Beach', mobile: 'P.B.'},
    {id: 'swellendam', start: 14, end: 15, short: 'Swellendam', mobile: 'Swell.'},
    {id: 'wilderness', start: 15, end: 17, short: 'Wilderness', mobile: 'Wild.'},
    {id: 'plettenberg', start: 17, end: 19, short: 'Plettenberg Bay', mobile: 'Plett.'},
    {id: 'paradise-beach', start: 19, end: 21, short: 'Paradise Beach', mobile: 'Para.'},
    {id: 'addo', start: 21, end: 23, short: 'Addo', mobile: 'Addo'}
  ];
  const week = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  let plans = {};
  let storageAvailable = true;
  let storageLoaded = false;

  function escape(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }
  function iso(day) { return month + '-' + String(day).padStart(2, '0'); }
  function isDate(value) { return /^2026-12-(0[1-9]|[12][0-9]|3[01])$/.test(String(value)); }
  function today() {
    const values = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date()).filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
    return values.year + '-' + values.month + '-' + values.day;
  }
  function formatDate(date, long = false) {
    return new Intl.DateTimeFormat('de-DE', {
      timeZone: 'UTC', ...(long ? {weekday: 'long'} : {}), day: 'numeric', month: long ? 'long' : 'short'
    }).format(new Date(date + 'T12:00:00Z'));
  }
  function weekday(date) {
    return new Intl.DateTimeFormat('de-DE', {timeZone: 'UTC', weekday: 'short'}).format(new Date(date + 'T12:00:00Z'));
  }
  function days() { return window.TripPlanning?.days() || []; }
  function brief(value, limit = 110) {
    const text = String(value || '').replace(/\s+/g, ' ').trim();
    return text.length > limit ? text.slice(0, limit - 1).replace(/\s+\S*$/, '') + '…' : text;
  }
  function dateLink(date) { return '#tag/' + date; }
  function plannerLink(key) { return '#einplanen/' + encodeURIComponent(key); }
  function detailLink(item) {
    return item.key.startsWith('tipp/') ? '#tipp/' + encodeURIComponent(item.id) : '#ausflug/' + encodeURIComponent(item.key);
  }
  function getIdeas() {
    const activities = (window.GUIDE_STOPS || []).flatMap(stop => (stop.activities || []).map(item => ({
      key: stop.id + '/' + item.title,
      id: item.id || '',
      name: item.title,
      detail: item.detail,
      stop: stop.id,
      area: item.area || item.location || stop.name,
      url: item.url,
      label: item.label || 'Zum Anbieter',
      planDate: item.planDate || '',
      userIdea: item.userIdea === true
    })));
    const tips = (window.COLLECTION_TIPS || []).map(item => ({
      key: 'tipp/' + item.id,
      id: item.id,
      name: item.name,
      detail: item.text,
      stop: item.stop,
      area: item.area,
      url: item.source || item.instagram,
      label: item.sourceLabel || 'Weitere Informationen',
      userIdea: item.userIdea === true
    }));
    const seen = new Set();
    return [...activities, ...tips].filter(item => {
      if (seen.has(item.key)) return false;
      seen.add(item.key);
      return true;
    });
  }
  function findIdea(key) {
    const ideas = getIdeas();
    const exact = ideas.find(item => item.key === key);
    if (exact) return exact;
    try { return ideas.find(item => item.key === decodeURIComponent(key)); }
    catch { return undefined; }
  }
  function readPlans() {
    if (storageLoaded && !storageAvailable) return;
    storageLoaded = true;
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) || '{"version":1,"items":{}}');
      if (!value || value.version !== 1 || !value.items || typeof value.items !== 'object' || Array.isArray(value.items)) return;
      // Keep existing valid assignments even when their idea is no longer in the current catalogue.
      plans = Object.fromEntries(Object.entries(value.items).filter(([, date]) => isDate(date)));
    } catch {
      storageAvailable = false;
    }
  }
  function writePlans() {
    if (!storageAvailable) return false;
    try {
      localStorage.setItem(storageKey, JSON.stringify({version: 1, items: plans}));
      return true;
    } catch {
      storageAvailable = false;
      return false;
    }
  }
  function assignedDate(key) {
    readPlans();
    const item = findIdea(key);
    return plans[item?.key || key] || '';
  }
  function archivedAssignment(key, date) {
    if (!date) return false;
    const archivedPlans = (window.GUIDE_STOPS || []).map(stop => stop.dayPlan).filter(plan => plan?.archived && plan.date === date);
    return Object.values(window.TRIP_ROUTES?.routes || {}).some(route =>
      (route.activityKey === key || route.activityKeys?.includes(key)) && archivedPlans.some(plan => plan.id === route.planId));
  }
  function isArchivedAssignment(key) {
    readPlans();
    const item = findIdea(key);
    const resolvedKey = item?.key || key;
    return archivedAssignment(resolvedKey, plans[resolvedKey]);
  }
  function publishedKeys(date) {
    const keys = new Set(window.GUIDE_DAY_PLANS?.[date]?.ideaKeys || []);
    for (const stop of window.GUIDE_STOPS || []) {
      for (const activity of stop.activities || []) {
        if (activity.planDate === date && window.TRIP_DAY_PLANS?.[date]) keys.add(stop.id + '/' + activity.title);
      }
    }
    return keys;
  }
  function personalItems(date) {
    const published = publishedKeys(date);
    return getIdeas().filter(item => plans[item.key] === date && !published.has(item.key) && !archivedAssignment(item.key, date));
  }
  function notify(message) {
    if (typeof window.TripCalendar.onMessage === 'function') window.TripCalendar.onMessage(message);
    else {
      const toast = document.querySelector('#toast');
      if (toast) {
        toast.textContent = message;
        clearTimeout(window.TripCalendar.toastTimer);
        window.TripCalendar.toastTimer = setTimeout(() => { toast.textContent = ''; }, 4000);
      }
    }
  }
  function viewNavigation(active) {
    return `<nav class="calendar-view-nav" aria-label="Reiseplanansicht"><a href="#reiseplan"${active === 'list' ? ' aria-current="page"' : ''}>Liste</a><a href="#kalender"${active === 'month' ? ' aria-current="page"' : ''}>Monat</a></nav>`;
  }
  function heading(active) {
    const current = today();
    const inTrip = current >= iso(3) && current <= iso(26);
    return `<header class="calendar-heading"><div><p class="calendar-eyebrow">3. bis 26. Dezember 2026</p><h1>Euer Reiseplan</h1><p>Tag wählen und die Details öffnen.</p></div>${inTrip ? `<a class="action secondary calendar-today-link" href="${dateLink(current)}">Heute ansehen</a>` : ''}</header>${viewNavigation(active)}`;
  }
  function shortPlace(day) {
    const stage = day?.stopId ? stages.find(item => item.id === day.stopId) : null;
    if (stage) return {full: day.stopName || stage.short, mobile: stage.mobile};
    if (day?.stopName) return {full: day.stopName, mobile: /Frankfurt/i.test(day.stopName) ? 'FRA' : brief(day.stopName, 7)};
    return {full: '', mobile: ''};
  }
  function calendarGrid() {
    const current = today();
    const byDate = new Map(days().map(day => [day.date, day]));
    const cells = ['<span class="calendar-empty" aria-hidden="true"></span>'];
    for (let number = 1; number <= 31; number++) {
      const date = iso(number);
      const day = byDate.get(date);
      const place = shortPlace(day);
      const currentDay = date === current;
      const personal = Object.entries(plans).some(([key, assigned]) => assigned === date && !archivedAssignment(key, date));
      const inTrip = number >= 3 && number <= 26;
      const label = [formatDate(date, true), place.full, day?.title, currentDay ? 'Heute' : ''].filter(Boolean).join(', ');
      const classes = 'calendar-cell' + (currentDay ? ' calendar-today' : '') + (!inTrip ? ' calendar-outside' : '');
      const content = `<span class="calendar-day-number">${number}</span>${place.full ? `<span class="calendar-cell-stage"><span class="calendar-stage-full">${escape(place.full)}</span><span class="calendar-stage-mobile">${escape(place.mobile)}</span></span>` : ''}`;
      cells.push(inTrip || personal
        ? `<a href="${dateLink(date)}" class="${classes}" aria-label="${escape(label)}"${currentDay ? ' aria-current="date"' : ''}>${content}</a>`
        : `<span class="${classes}" aria-label="${escape(formatDate(date, true))}">${content}</span>`);
    }
    cells.push('<span class="calendar-empty" aria-hidden="true"></span>'.repeat(3));
    return `<div class="calendar-weekdays" aria-hidden="true">${week.map(name => `<span>${name}</span>`).join('')}</div><div class="calendar-month" role="group" aria-label="Dezember 2026">${cells.join('')}</div>`;
  }
  function render() {
    readPlans();
    return `<div class="wrap page calendar-page" data-calendar-root data-calendar-view="month">${heading('month')}<section class="calendar-board" aria-labelledby="calendar-month-heading"><h2 id="calendar-month-heading">Dezember 2026</h2>${calendarGrid()}</section></div>`;
  }
  function renderAgenda() {
    readPlans();
    const current = today();
    const allDays = days();
    const inTrip = current >= iso(3) && current <= iso(26);
    const upcoming = inTrip ? allDays.filter(day => day.date >= current) : allDays;
    const past = inTrip ? allDays.filter(day => day.date < current) : [];
    const cards = entries => entries.map(day => `<li><a class="calendar-agenda-card${day.date === current ? ' calendar-agenda-today' : ''}" href="${dateLink(day.date)}"${day.date === current ? ' aria-current="date"' : ''}><time class="calendar-agenda-date" datetime="${escape(day.date)}"><span>${escape(weekday(day.date))}</span><strong>${Number(day.date.slice(-2))}</strong><span>Dez</span></time><div class="calendar-agenda-copy"><p class="calendar-agenda-place">${escape(day.stopName || 'Reisetag')}${day.date === current ? '<span>Heute</span>' : ''}</p><h2>${escape(day.title || day.stopName || 'Freier Reisetag')}</h2>${day.summary ? `<p class="calendar-agenda-summary">${escape(brief(day.summary))}</p>` : ''}</div><span class="calendar-agenda-arrow" aria-hidden="true">›</span></a></li>`).join('');
    return `<div class="wrap page calendar-page" data-calendar-root data-calendar-view="list">${heading('list')}<ol class="calendar-agenda"${inTrip ? ' aria-label="Aktuelle und kommende Tage"' : ''}>${cards(upcoming)}</ol>${past.length ? `<section class="calendar-past-days" aria-labelledby="calendar-past-heading"><h2 id="calendar-past-heading">Vergangene Tage</h2><ol class="calendar-agenda">${cards(past)}</ol></section>` : ''}</div>`;
  }
  function renderStageLinks(stopId) {
    const stage = stages.find(item => item.id === stopId);
    const dates = new Set(days().filter(day => day.stopId === stopId).map(day => day.date));
    if (stage) for (let number = stage.start; number <= stage.end; number++) dates.add(iso(number));
    if (!dates.size) return '';
    return `<section class="calendar-stage-days" aria-label="Tage dieser Etappe"><h3>Eure Tage vor Ort</h3><div>${[...dates].sort().map(date => `<a href="${dateLink(date)}">${escape(formatDate(date))}</a>`).join('')}</div></section>`;
  }
  function renderPersonalItems(date) {
    readPlans();
    if (!isDate(date)) return '';
    const items = personalItems(date);
    const archived = getIdeas().filter(item => plans[item.key] === date && archivedAssignment(item.key, date));
    const archiveNote = archived.length ? `<aside class="calendar-archive-note"><p>${archived.length === 1 ? 'Eine frühere Idee ist zurückgestellt.' : 'Frühere Ideen sind zurückgestellt.'}</p>${archived.map(item => `<a href="${plannerLink(item.key)}">${escape(item.name)}: Zuordnung prüfen</a>`).join('')}</aside>` : '';
    if (!items.length) return archiveNote;
    return `<section class="calendar-personal" aria-labelledby="calendar-personal-heading"><h2 id="calendar-personal-heading">Eigene Ergänzungen</h2><ul>${items.map(item => `<li><div class="calendar-personal-copy"><h3><a href="${detailLink(item)}">${escape(item.name)}</a></h3>${item.area ? `<p>${escape(item.area)}</p>` : ''}</div><div class="calendar-personal-actions"><a href="${detailLink(item)}">Details</a><a href="${plannerLink(item.key)}">Umplanen</a><button type="button" data-calendar-remove="${escape(item.key)}" aria-label="${escape(item.name)} aus dem Tagesplan entfernen">Entfernen</button></div></li>`).join('')}</ul><p class="calendar-local-note">${storageAvailable ? 'In diesem Browser gespeichert.' : 'Nur für diese Sitzung gespeichert.'} Das Einplanen bestätigt keine Buchung.</p></section>${archiveNote}`;
  }
  function renderPlanner(key) {
    readPlans();
    const item = findIdea(key);
    if (!item) return '<div class="wrap page calendar-page" data-calendar-root data-calendar-view="planner"><a class="back" href="#ausfluege">Zur Ausflugsübersicht</a><header class="calendar-heading"><div><h1>Idee nicht gefunden</h1><p>Wählt den Ausflug erneut aus.</p></div></header></div>';
    const existing = plans[item.key] || '';
    const archived = archivedAssignment(item.key, existing);
    const stage = stages.find(entry => entry.id === item.stop);
    const date = existing || (isDate(item.planDate) ? item.planDate : iso(stage?.start || 3));
    return `<div class="wrap page calendar-page calendar-planner-page" data-calendar-root data-calendar-view="planner" data-calendar-planner-key="${escape(item.key)}"><a class="back" href="${detailLink(item)}">Zurück zum Ausflug</a><header class="calendar-heading"><div><p class="calendar-eyebrow">${escape(item.area || 'Eure Reise')}</p><h1>${existing ? 'Termin ändern' : 'Ausflug einplanen'}</h1></div></header><section class="calendar-planner-card" aria-labelledby="calendar-planner-heading"><h2 id="calendar-planner-heading">${escape(item.name)}</h2>${item.detail ? `<p class="calendar-planner-summary">${escape(brief(item.detail, 180))}</p>` : ''}${existing ? `<p class="calendar-existing-date">${archived ? 'Frühere Zuordnung am' : 'Eingeplant am'} <a href="${dateLink(existing)}">${escape(formatDate(existing, true))}</a>.${archived ? ' Diese Idee ist zurückgestellt. Wählt einen neuen Termin oder entfernt die Zuordnung.' : ''}</p>` : ''}<label class="calendar-date-field" for="calendar-planner-date">Datum<input id="calendar-planner-date" type="date" min="${iso(1)}" max="${iso(31)}" value="${escape(date)}" required aria-describedby="calendar-planner-note"></label><div class="calendar-planner-actions"><button type="button" class="action" data-calendar-add="${escape(item.key)}" data-calendar-date-input="calendar-planner-date">${existing ? 'Änderung speichern' : 'Einplanen'}</button>${existing ? `<button type="button" class="action secondary" data-calendar-remove="${escape(item.key)}">Termin entfernen</button>` : ''}</div><p class="calendar-local-note" id="calendar-planner-note">${storageAvailable ? 'Die Ergänzung wird in diesem Browser gespeichert.' : 'Die Ergänzung gilt nur für diese Sitzung.'} Das Einplanen bestätigt keine Buchung.</p></section></div>`;
  }
  function renderUpdated(focusId) {
    if (typeof window.TripCalendar.onUpdate === 'function') window.TripCalendar.onUpdate();
    else {
      const element = document.querySelector('[data-calendar-root]');
      if (!element) return;
      const view = element.dataset.calendarView;
      element.outerHTML = view === 'list' ? renderAgenda() : view === 'planner' ? renderPlanner(element.dataset.calendarPlannerKey) : render();
    }
    if (focusId) document.getElementById(focusId)?.focus({preventScroll: true});
  }
  function handleClick(event) {
    const button = event.target.closest?.('button');
    if (!button) return false;
    const addKey = button.getAttribute('data-calendar-add');
    const removeKey = button.getAttribute('data-calendar-remove');
    if (!addKey && !removeKey) return false;
    event.preventDefault();
    const item = findIdea(addKey || removeKey);
    if (!item) return true;
    readPlans();
    if (addKey) {
      const input = document.getElementById(button.dataset.calendarDateInput);
      const date = input?.value;
      if (!isDate(date)) {
        input?.setCustomValidity('Bitte wählt ein Datum im Dezember 2026.');
        input?.reportValidity();
        input?.focus();
        return true;
      }
      input.setCustomValidity('');
      plans[item.key] = date;
      const persisted = writePlans();
      const target = dateLink(date);
      if (location.hash === target) renderUpdated();
      else location.hash = target;
      notify(archivedAssignment(item.key, date) ? 'Die frühere Zuordnung bleibt zurückgestellt. Wählt einen neuen Termin.' : item.name + ' am ' + formatDate(date) + ' eingeplant. ' + (persisted ? 'In diesem Browser gespeichert.' : 'Gilt nur für diese Sitzung.'));
    } else {
      delete plans[item.key];
      const persisted = writePlans();
      renderUpdated();
      notify(item.name + ' ist wieder ohne Termin. ' + (persisted ? 'In diesem Browser gespeichert.' : 'Gilt nur für diese Sitzung.'));
    }
    return true;
  }
  function handleChange(event) {
    if (event.target.id !== 'calendar-planner-date') return false;
    event.target.setCustomValidity('');
    return true;
  }
  window.addEventListener('storage', event => {
    if (event.key !== storageKey && event.key !== null) return;
    storageAvailable = true;
    readPlans();
    if (/^#(?:reiseplan|kalender|tag|einplanen|ausflug)(?:\/|$)/.test(location.hash)) renderUpdated();
  });
  window.TripCalendar = {render, renderAgenda, renderPlanner, renderPersonalItems, assignedDate, isArchivedAssignment, getIdeas, handleClick, handleChange, renderUpdated, renderStageLinks, stages};
}());
