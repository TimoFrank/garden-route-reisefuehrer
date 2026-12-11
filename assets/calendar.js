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
  let selectedDay = 3;
  let scope = 'wishes';
  let plans = {};
  let storageAvailable = true;
  let storageLoaded = false;

  function escape(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }
  function iso(day) { return month + '-' + String(day).padStart(2, '0'); }
  function tripPlan(day = selectedDay) { return window.TRIP_DAY_PLANS?.[iso(day)] || null; }
  function isDate(value) { return /^2026-12-(0[1-9]|[12][0-9]|3[01])$/.test(String(value)); }
  function dayNumber(value) {
    if (isDate(value)) return Number(String(value).slice(-2));
    const number = Number(value);
    return Number.isInteger(number) && number >= 1 && number <= 31 ? number : null;
  }
  function today() {
    const values = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date()).filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
    return values.year + '-' + values.month + '-' + values.day;
  }
  function formatDay(day, long = false) {
    return new Intl.DateTimeFormat('de-DE', {
      timeZone: 'UTC', ...(long ? {weekday: 'long'} : {}), day: 'numeric', month: long ? 'long' : 'short'
    }).format(new Date(Date.UTC(2026, 11, day)));
  }
  function stopById(id) { return (window.GUIDE_STOPS || []).find(stop => stop.id === id); }
  function stageFor(day) { return stages.find(stage => day >= stage.start && day < stage.end); }
  function departureFor(day) { return stages.find(stage => day === stage.end); }
  function stageName(stage) { return stage ? (stopById(stage.id)?.name || stage.short) : ''; }
  function stageStyle(stage) { return stage ? ' calendar-stage-' + stages.indexOf(stage) : ''; }
  function publishedPlans() { return Object.values(window.GUIDE_DAY_PLANS || {}); }
  function dayPlan(day) { return (window.GUIDE_DAY_PLANS || {})[iso(day)] || null; }
  function plannedKeys(day) {
    const selected = day == null ? publishedPlans() : [dayPlan(day)].filter(Boolean);
    const keys = new Set(selected.flatMap(plan => plan.ideaKeys || []));
    for (const stop of window.GUIDE_STOPS || []) {
      for (const activity of stop.activities || []) {
        if (activity.planDate && window.TRIP_DAY_PLANS?.[activity.planDate] && (day == null || activity.planDate === iso(day))) keys.add(stop.id + '/' + activity.title);
      }
    }
    return keys;
  }
  function personalItems(ideas, day) {
    const published = plannedKeys(day);
    return ideas.filter(item => plans[item.key] === iso(day) && !published.has(item.key));
  }
  function renderStageLinks(stopId) {
    return window.DayPlanView?.stageLinks(publishedPlans(), stopId) || '';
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
      const identity = item.id || item.key;
      if (seen.has(identity)) return false;
      seen.add(identity);
      return true;
    });
  }
  function readPlans() {
    if (storageLoaded && !storageAvailable) return;
    storageLoaded = true;
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) || '{"version":1,"items":{}}');
      const keys = new Set(getIdeas().map(item => item.key));
      if (!value || value.version !== 1 || !value.items || typeof value.items !== 'object' || Array.isArray(value.items)) return;
      plans = Object.fromEntries(Object.entries(value.items).filter(([key, date]) => keys.has(key) && isDate(date)));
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
  function notify(text) {
    if (typeof window.TripCalendar.onMessage === 'function') window.TripCalendar.onMessage(text);
    else {
      const toast = document.querySelector('#toast');
      if (toast) {
        toast.textContent = text;
        clearTimeout(window.TripCalendar.toastTimer);
        window.TripCalendar.toastTimer = setTimeout(() => { toast.textContent = ''; }, 4000);
      }
    }
  }
  function dateLink(day) { return '#kalender/' + iso(day); }
  function calendarGrid() {
    const currentDate = today();
    const ideas = getIdeas();
    const cells = ['<span class="calendar-empty" aria-hidden="true"></span>'];
    for (let day = 1; day <= 31; day++) {
      const stage = stageFor(day);
      const departure = departureFor(day);
      const published = dayPlan(day);
      const trip = tripPlan(day);
      const sharedPlan = (window.GUIDE_STOPS || []).find(stop => !stop.dayPlan?.archived && stop.dayPlan?.date === iso(day))?.dayPlan;
      const count = personalItems(ideas, day).length + (published?.timeline || []).length + (trip?.schedule || []).length + (sharedPlan ? 1 : 0);
      const current = currentDate === iso(day);
      const selected = day === selectedDay;
      const label = [formatDay(day, true), stage ? stageName(stage) : departure ? 'Abreise aus ' + stageName(departure) : 'Kein Etappenplan', published?.title || trip?.title || sharedPlan?.title || '', current ? 'Heute' : '', count ? count + ' Programmpunkte' : ''].filter(Boolean).join(', ');
      cells.push(`<a href="${dateLink(day)}" class="calendar-cell${stageStyle(stage || departure)}${selected ? ' calendar-selected' : ''}${current ? ' calendar-today' : ''}${!stage && !departure ? ' calendar-outside' : ''}" aria-label="${escape(label)}"${selected ? ' aria-current="date"' : ''}>
        <span class="calendar-cell-top"><span class="calendar-day-number">${day}</span>${current ? '<span class="calendar-today-label">Heute</span>' : ''}</span>
        ${stage ? `<span class="calendar-cell-stage"><span class="calendar-stage-full">${escape(stage.short)}</span><span class="calendar-stage-mobile">${escape(stage.mobile)}</span></span>` : departure ? '<span class="calendar-cell-stage calendar-departure"><span class="calendar-stage-full">Abreise</span><span class="calendar-stage-mobile">Ende</span></span>' : ''}
        ${published || trip ? `<span class="calendar-published-stop">${escape(published?.shortTitle || 'Tagesplan')}</span>` : ''}
        ${count ? `<span class="calendar-entry-count">${count}<span class="calendar-count-label"> geplant</span></span>` : ''}
      </a>`);
    }
    cells.push('<span class="calendar-empty" aria-hidden="true"></span>'.repeat(3));
    return `<div class="calendar-weekdays" aria-hidden="true">${week.map(name => `<span>${name}</span>`).join('')}</div><div class="calendar-month" role="group" aria-label="Dezember 2026, Reisetage auswählen">${cells.join('')}</div>`;
  }
  function scheduledItems(ideas) {
    const items = personalItems(ideas, selectedDay);
    if (!items.length && (dayPlan(selectedDay) || tripPlan())) return '';
    if (!items.length) return '<div class="calendar-day-empty"><strong>Zeit für eure Ideen</strong><p>Für diesen Tag ist noch keine Aktivität eingeplant. Unten könnt ihr eure Wünsche einem Datum zuordnen.</p></div>';
    return `<ul class="calendar-scheduled-list">${items.map(item => `<li><div><span class="calendar-status">Selbst eingeplant</span><h3>${escape(item.name)}</h3><p>${escape(item.area || stageName(stages.find(stage => stage.id === item.stop)))}</p>${item.url ? `<a class="calendar-source" href="${escape(item.url)}" target="_blank" rel="noopener noreferrer">${escape(item.label)}</a>` : ''}</div><button type="button" class="calendar-remove" data-calendar-remove="${escape(item.key)}" aria-label="${escape(item.name)} aus dem ${escape(formatDay(selectedDay))} entfernen">Entfernen</button></li>`).join('')}</ul>`;
  }
  function dayPanel(ideas) {
    const published = dayPlan(selectedDay);
    const trip = tripPlan();
    const tripSummary = trip ? `<div class="calendar-day-summary"><span class="calendar-status">Tagesplan hinterlegt</span><h4>${escape(trip.title || 'Euer Tagesausflug')}</h4><p>${escape(trip.summary || 'Zeiten, Route, Bilder, Kosten und offene Reservierungen findet ihr unter dem Kalender.')}</p><button type="button" class="action secondary" data-calendar-show-plan>Zeiten und Route ansehen</button></div>` : '';
    const sharedPlan = window.TripDayPlans?.calendarNote(iso(selectedDay)) || '';
    const stage = stageFor(selectedDay);
    const departure = departureFor(selectedDay);
    const name = stageName(stage);
    let journey = '';
    if (departure && stage) journey = `<p class="calendar-transfer">Fahrt von <strong>${escape(stageName(departure))}</strong> nach <strong>${escape(name)}</strong></p>`;
    else if (stage && selectedDay === stage.start) journey = `<p class="calendar-transfer">Anreise in ${escape(name)}</p>`;
    else if (departure) journey = `<p class="calendar-transfer">Abreise aus ${escape(stageName(departure))}. Der bisherige Etappenplan endet heute.</p>`;
    return `<aside class="calendar-day-panel" aria-labelledby="calendar-day-heading"><div class="calendar-panel-top${stageStyle(stage || departure)}">
      <p class="calendar-eyebrow">Ausgewählter Reisetag</p><h2 id="calendar-day-heading" tabindex="-1">${escape(formatDay(selectedDay, true))}</h2>
      ${stage ? `<a class="calendar-place" href="#etappe/${escape(stage.id)}">${escape(name)}</a><p class="calendar-stay-period">Etappe vom ${stage.start}. bis ${stage.end}. Dezember</p>` : !departure ? '<p>Für diesen Tag ist noch keine Etappe hinterlegt.</p>' : ''}
      ${journey}${stage ? `<p class="calendar-overnight">Übernachtung in ${escape(name)}</p>` : ''}
      </div><div class="calendar-day-content"><h3>Euer Tagesplan</h3>${sharedPlan}${published ? window.DayPlanView?.summary(published) || '' : ''}${tripSummary}${(published || trip || sharedPlan) && personalItems(ideas, selectedDay).length ? '<h3 class="calendar-personal-heading">Eigene Ergänzungen</h3>' : ''}${!sharedPlan || personalItems(ideas, selectedDay).length ? scheduledItems(ideas) : ''}<p class="calendar-booking-note">Der Buchungsstand steht beim jeweiligen Programmpunkt. Eigene Kalendereinträge bestätigen keine Buchung.</p></div></aside>`;
  }
  function dateOptions(item) {
    const stage = stages.find(entry => entry.id === item.stop);
    const preferredDay = stage && (selectedDay < stage.start || selectedDay >= stage.end) ? stage.start : selectedDay;
    return Array.from({length: 31}, (_, index) => index + 1).map(day => {
      const at = stageFor(day);
      return `<option value="${iso(day)}"${day === preferredDay ? ' selected' : ''}>${escape(formatDay(day))}${at ? ' · ' + escape(stageName(at)) : ''}</option>`;
    }).join('');
  }
  function ideaCard(item, index) {
    const stage = stages.find(entry => entry.id === item.stop);
    const dateId = 'calendar-idea-date-' + index;
    return `<article class="calendar-idea"><div class="calendar-idea-heading"><div><p class="calendar-idea-area">${escape(item.area || stageName(stage) || 'Entlang der Route')}</p><h3>${escape(item.name)}</h3></div><span class="calendar-idea-status">Ohne Termin</span></div>
      ${item.detail ? `<p class="calendar-idea-detail">${escape(item.detail)}</p>` : ''}
      ${item.url ? `<a class="calendar-source" href="${escape(item.url)}" target="_blank" rel="noopener noreferrer">${escape(item.label)}</a>` : ''}
      <div class="calendar-idea-actions"><label for="${dateId}">Datum<select id="${dateId}" class="calendar-date-select">${dateOptions(item)}</select></label><button type="button" class="action calendar-add" data-calendar-add="${escape(item.key)}" data-calendar-date-input="${dateId}">Einplanen</button></div>
    </article>`;
  }
  function ideasSection(ideas) {
    const stage = stageFor(selectedDay);
    const departure = departureFor(selectedDay);
    const published = plannedKeys();
    const filtered = ideas.filter(item => !plans[item.key] && !published.has(item.key) && (scope === 'all' || (scope === 'wishes' ? item.userIdea : item.stop === stage?.id || item.stop === departure?.id)));
    return `<section class="calendar-ideas" aria-labelledby="calendar-ideas-heading"><div class="calendar-ideas-header"><div><p class="calendar-eyebrow">Platz für spontane Entscheidungen</p><h2 id="calendar-ideas-heading">Noch ohne Termin <span>${filtered.length}</span></h2><p>Erst mit „Einplanen“ bekommt eine Idee einen Tag.</p></div>
      <label class="calendar-scope-label" for="calendar-idea-scope">Ideen anzeigen<select id="calendar-idea-scope" class="calendar-scope-select"><option value="wishes"${scope === 'wishes' ? ' selected' : ''}>Eure neuen Wünsche</option><option value="stage"${scope === 'stage' ? ' selected' : ''}>Für diesen Reisetag</option><option value="all"${scope === 'all' ? ' selected' : ''}>Alle Ideen entlang der Route</option></select></label></div>
      ${filtered.length ? `<div class="calendar-ideas-grid">${filtered.map(ideaCard).join('')}</div>` : `<div class="calendar-no-ideas"><p>${scope === 'wishes' ? 'Alle neuen Wünsche sind bereits eingeplant.' : 'Für diese Auswahl gibt es gerade keine weiteren Ideen ohne Termin.'}</p><button type="button" class="action secondary" data-calendar-all-ideas>Alle Ideen ansehen</button></div>`}</section>`;
  }
  function render(day) {
    readPlans();
    selectedDay = dayNumber(day) || (isDate(today()) ? dayNumber(today()) : selectedDay);
    const ideas = getIdeas();
    const current = today();
    const jump = isDate(current) ? dayNumber(current) : 3;
    const total = Object.keys(plans).length;
    const published = dayPlan(selectedDay);
    const trip = tripPlan();
    const itinerary = trip && window.TRIP_DAY_PLAN_UI ? `<section id="calendar-shared-plan" tabindex="-1" aria-label="Ausführlicher Tagesplan">${window.TRIP_DAY_PLAN_UI.render(iso(selectedDay))}</section>` : '';
    const detailedCount = new Set([...publishedPlans().map(plan => plan.date), ...Object.keys(window.TRIP_DAY_PLANS || {}), ...(window.GUIDE_STOPS || []).filter(stop => stop.dayPlan && !stop.dayPlan.archived).map(stop => stop.dayPlan.date)]).size;
    return `<div class="wrap page calendar-page" data-calendar-root><div class="view-heading calendar-heading"><div><div class="kicker">Kapstadt bis Addo</div><h1>Euer Reisekalender</h1><p>Die acht Etappen im Dezember. Wählt einen Tag und verteilt eure Ideen so, wie es für euch passt.</p></div><a class="action secondary" href="${dateLink(jump)}">${isDate(current) ? 'Zu heute' : 'Zum Reisestart'}</a></div>
      <div class="calendar-layout"><section class="calendar-board" aria-labelledby="calendar-month-heading"><div class="calendar-month-header"><h2 id="calendar-month-heading">Dezember 2026</h2><span class="calendar-plan-summary">${detailedCount ? detailedCount + (detailedCount === 1 ? ' Tagesplan' : ' Tagespläne') : '8 Etappen'}${total ? ' · ' + total + (total === 1 ? ' eigene Idee' : ' eigene Ideen') : ''}</span></div>
      ${calendarGrid()}<div class="calendar-legend">${stages.map(stage => `<a class="calendar-legend-item${stageStyle(stage)}" href="${dateLink(stage.start)}"><span class="calendar-legend-swatch" aria-hidden="true"></span><span>${escape(stage.short)}<small>${stage.start}. bis ${stage.end}.12.</small></span></a>`).join('')}</div>
      <p class="calendar-date-note">Die Etappendaten folgen eurem bisherigen Reiseplan. Das Enddatum ist jeweils der Abreisetag.</p></section>${dayPanel(ideas)}</div>
      ${published ? window.DayPlanView?.render(published) || '' : ''}
      ${itinerary}
      ${!published && !trip ? window.TripRouteMaps?.forDay(iso(selectedDay)) || '' : ''}
      <p class="calendar-save-note" role="status">${detailedCount ? 'Die ausführlichen Tagespläne sind auf allen Geräten verfügbar. ' : ''}${storageAvailable ? 'Eigene Ergänzungen bleiben in diesem Browser gespeichert.' : 'Eigene Ergänzungen gelten nur für diese Sitzung.'}</p>
      ${ideasSection(ideas)}
    </div>`;
  }
  function renderUpdated(focusId) {
    const element = document.querySelector('[data-calendar-root]');
    if (!element) return;
    window.TripRouteMaps?.dispose(element);
    element.outerHTML = render(selectedDay);
    window.TripRouteMaps?.mount(document.querySelector('[data-calendar-root]'));
    if (focusId) document.getElementById(focusId)?.focus({preventScroll: true});
  }
  function handleClick(event) {
    const button = event.target.closest?.('button');
    if (!button) return false;
    if (button.hasAttribute('data-calendar-show-plan')) {
      const plan = document.getElementById('calendar-shared-plan');
      plan?.focus({preventScroll: true});
      plan?.scrollIntoView({block: 'start', behavior: 'smooth'});
      return true;
    }
    if (button.hasAttribute('data-calendar-all-ideas')) {
      scope = 'all';
      renderUpdated('calendar-idea-scope');
      return true;
    }
    const addKey = button.getAttribute('data-calendar-add');
    const removeKey = button.getAttribute('data-calendar-remove');
    if (!addKey && !removeKey) return false;
    const item = getIdeas().find(idea => idea.key === (addKey || removeKey));
    if (!item) return true;
    readPlans();
    if (addKey) {
      const date = document.getElementById(button.dataset.calendarDateInput)?.value;
      if (!isDate(date)) return true;
      plans[item.key] = date;
      const persisted = writePlans();
      const day = dayNumber(date);
      selectedDay = day;
      history.replaceState(null, '', dateLink(day));
      renderUpdated('calendar-day-heading');
      notify(item.name + ' am ' + formatDay(day) + ' eingeplant. ' + (persisted ? 'In diesem Browser gespeichert.' : 'Gilt nur für diese Sitzung.'));
    } else {
      delete plans[item.key];
      const persisted = writePlans();
      renderUpdated('calendar-day-heading');
      notify(item.name + ' ist wieder ohne Termin. ' + (persisted ? 'In diesem Browser gespeichert.' : 'Gilt nur für diese Sitzung.'));
    }
    return true;
  }
  function handleChange(event) {
    if (event.target.id !== 'calendar-idea-scope') return false;
    if (!['wishes', 'stage', 'all'].includes(event.target.value)) return true;
    scope = event.target.value;
    renderUpdated('calendar-idea-scope');
    return true;
  }
  window.addEventListener('storage', event => {
    if (event.key !== storageKey && event.key !== null) return;
    storageAvailable = true;
    readPlans();
    if (location.hash.startsWith('#kalender')) renderUpdated();
  });
  window.TripCalendar = {render, handleClick, handleChange, renderUpdated, renderStageLinks, stages};
}());


