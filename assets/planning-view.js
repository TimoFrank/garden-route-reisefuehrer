(function () {
  'use strict';

  const fallbackStages = [
    {id: 'kapstadt', start: 3, end: 7, short: 'Kapstadt'},
    {id: 'simons-town', start: 7, end: 12, short: 'Simon’s Town'},
    {id: 'pearly-beach', start: 12, end: 14, short: 'Pearly Beach'},
    {id: 'swellendam', start: 14, end: 15, short: 'Swellendam'},
    {id: 'wilderness', start: 15, end: 17, short: 'Wilderness'},
    {id: 'plettenberg', start: 17, end: 19, short: 'Plettenberg Bay'},
    {id: 'paradise-beach', start: 19, end: 21, short: 'Paradise Beach'},
    {id: 'addo', start: 21, end: 23, short: 'Addo'}
  ];
  const sections = [
    {id: 'ablauf', label: 'Ablauf'},
    {id: 'route', label: 'Route'},
    {id: 'buchungen', label: 'Buchungen'},
    {id: 'infos', label: 'Infos'}
  ];
  const items = value => Array.isArray(value) ? value : [];
  const escape = value => String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
  const stops = () => items(window.GUIDE_STOPS);
  const allRoutes = () => Object.values(window.TRIP_ROUTES?.routes || {});
  const tripDate = date => /^2026-12-(0[3-9]|1\d|2[0-6])$/.test(String(date || ''));
  const calendarDate = date => /^2026-12-(0[1-9]|[12]\d|3[01])$/.test(String(date || ''));

  function safeUrl(value, image) {
    const url = String(value || '').trim();
    if (/^(https?:\/\/|mailto:|tel:|#|assets\/)/i.test(url)) return url;
    if (image && /^(blob:|data:image\/(?:png|jpe?g|webp|gif);)/i.test(url)) return url;
    return '';
  }
  function link(label, value, className) {
    const url = safeUrl(value);
    if (!url) return '<span>' + escape(label) + '</span>';
    const external = /^https?:\/\//i.test(url);
    return '<a class="' + escape(className || 'planning-link') + '" href="' + escape(url) + '"' +
      (external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + escape(label) +
      (external ? ' <span aria-hidden="true">↗</span>' : '') + '</a>';
  }
  function links(values, className) {
    const seen = new Set();
    const list = items(values).filter(item => {
      const key = item && String(item.url || '') + '|' + String(item.label || '');
      if (!item || !item.label || !safeUrl(item.url) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return list.length ? '<ul class="' + (className || 'planning-links') + '">' + list.map(item =>
      '<li>' + link(item.label, item.url) + (item.detail ? '<p>' + escape(item.detail) + '</p>' : '') + '</li>'
    ).join('') + '</ul>' : '';
  }
  function dateLabel(date, short) {
    const parsed = new Date(String(date) + 'T12:00:00Z');
    if (Number.isNaN(parsed.getTime())) return String(date || '');
    return new Intl.DateTimeFormat('de-DE', short ? {
      weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC'
    } : {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
    }).format(parsed);
  }
  function today() {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date());
    const part = type => parts.find(value => value.type === type)?.value;
    return [part('year'), part('month'), part('day')].join('-');
  }
  function stageFor(date) {
    if (!calendarDate(date)) return null;
    const day = Number(date.slice(-2));
    const stages = items(window.TripCalendar?.stages);
    return (stages.length ? stages : fallbackStages).find(stage => day >= stage.start && day < stage.end) || null;
  }
  function archiveEntries() {
    return stops().filter(stop => stop.dayPlan?.archived).map(stop => ({stop, plan: stop.dayPlan}));
  }
  function activePlan(date) {
    // The current public trip data wins. Older schemas are fallbacks, never a second daily plan.
    const trip = window.TRIP_DAY_PLANS?.[date];
    if (trip && !trip.archived) return {plan: trip, source: 'trip'};
    const guide = window.GUIDE_DAY_PLANS?.[date];
    if (guide && !guide.archived) return {plan: guide, source: 'guide'};
    const stop = stops().find(value => value.dayPlan?.date === date && !value.dayPlan.archived);
    return stop ? {plan: stop.dayPlan, stop, source: 'stop'} : {plan: null, source: 'none'};
  }
  function getDay(date) {
    date = String(date || '');
    if (!calendarDate(date)) return null;
    const entry = activePlan(date);
    const plan = entry.plan;
    const stage = stageFor(date);
    const stop = stops().find(value => value.id === stage?.id) || entry.stop || null;
    const transfer = allRoutes().find(route => route.date === date && route.kind === 'stage');
    const stopName = stop?.name || stage?.short || (tripDate(date) ? (date < '2026-12-26' ? 'Kapstadt' : 'Frankfurt') : '');
    return Object.assign({}, plan || {}, {
      date,
      title: plan?.title || transfer?.title || stopName || 'Eigene Tagesplanung',
      summary: plan?.summary || plan?.subtitle || plan?.intro || transfer?.description || '',
      status: plan?.status === 'planned' ? 'Geplant' : (plan?.status || 'Noch ohne Tagesablauf'),
      stopId: stop?.id || stage?.id || '',
      stopName,
      hasPlan: Boolean(plan),
      source: entry.source,
      plan,
      stage,
      schedule: items(plan?.schedule || plan?.timeline),
      bookings: items(plan?.bookings)
    });
  }
  function days() {
    return Array.from({length: 24}, (_, index) => getDay('2026-12-' + String(index + 3).padStart(2, '0')));
  }

  function bookingKind(booking) {
    const status = String(booking?.status || '').toLocaleLowerCase('de');
    if (/alternativ|\boption\b|\boptional\b|idee/.test(status)) return 'optional';
    // Negations and pending work are checked before any occurrence of "gebucht" or "bestätigt".
    if (/offen|noch|nicht|keine?|vorbereitet|anzufragen|anfragen|abgleichen|prüfen|ungeprüft|angebot|zu reservieren|zu bestätigen|zu bezahlen|ausstehend/.test(status)) return 'open';
    if (/bestätigt|gebucht|bezahlt|fest vereinbart|reserviert|erledigt/.test(status)) return 'confirmed';
    return 'open';
  }
  function statusMarkup(status, kind) {
    return status ? '<span class="planning-status planning-status--' + (kind || 'neutral') + '">' + escape(status) + '</span>' : '';
  }
  function paragraph(value, className) {
    return value ? '<p' + (className ? ' class="' + className + '"' : '') + '>' + escape(value) + '</p>' : '';
  }
  function infoSection(title, body) {
    return body ? '<section class="planning-info-block"><h3>' + escape(title) + '</h3>' + body + '</section>' : '';
  }
  function timeline(values) {
    return items(values).length ? '<ol class="planning-timeline">' + values.map(item =>
      '<li><span class="planning-time">' + escape(item.time || '') + '</span><div><h3>' + escape(item.title || '') + '</h3>' +
      (item.status ? '<p class="planning-item-status">' + escape(item.status) + '</p>' : '') +
      paragraph(item.detail) + links(item.links) + '</div></li>'
    ).join('') + '</ol>' : '';
  }
  function renderSchedule(day, archived) {
    const plan = day.plan || {};
    const personal = !archived && typeof window.TripCalendar?.renderPersonalItems === 'function'
      ? window.TripCalendar.renderPersonalItems(day.date) : '';
    let body = '<h2>' + (archived ? 'Früherer Ablauf' : 'Tagesablauf') + '</h2>';
    if (day.summary && day.summary !== plan.subtitle) body += paragraph(day.summary, 'planning-lead');
    if (day.schedule.length) {
      body += paragraph(plan.timezone || 'Alle Zeiten sind Ortszeiten.', 'planning-muted') + timeline(day.schedule);
    } else {
      body += '<div class="planning-empty"><p>Für diesen Tag ist noch kein fester Ablauf hinterlegt.</p>' +
        (day.stopId ? link('Ausflüge in ' + day.stopName + ' ansehen', '#etappe/' + encodeURIComponent(day.stopId), 'planning-button planning-button--quiet') : '') + '</div>';
    }
    return body + (personal || '');
  }
  function routesFor(day, archived) {
    const routes = allRoutes().filter(route => archived
      ? route.planId === day.plan?.id
      : route.date === day.date && !archiveEntries().some(entry => route.planId === entry.plan.id));
    const priority = route => route.kind === 'day' ? 0 : route.kind === 'stage' ? 1 : 2;
    return routes.sort((a, b) => priority(a) - priority(b));
  }
  function routeReferences(plan) {
    const references = [];
    if (plan.route?.url) references.push({label: plan.route.label || 'Route in Google Maps', url: plan.route.url});
    references.push(...items(plan.route?.links), ...items(plan.route?.legs), ...items(plan.routes));
    return references;
  }
  function renderRoute(day, archived) {
    const plan = day.plan || {};
    const routes = routesFor(day, archived);
    const preferred = routes[0];
    const map = preferred && typeof window.TripRouteMaps?.render === 'function'
      ? window.TripRouteMaps.render({routeIds: [preferred.id], title: archived ? 'Route der früheren Planung' : 'Route für diesen Tag', plainDetails: true}) : '';
    let body = map || '<h2>Route</h2><div class="planning-empty"><p>Für diesen Tag ist keine interaktive Route hinterlegt.</p>' + link('Zur Reisekarte', '#karte', 'planning-button planning-button--quiet') + '</div>';
    if (routes.length > 1) body += infoSection('Weitere Routen an diesem Tag', links(routes.slice(1).map(route => ({label: route.title, url: '#route/' + encodeURIComponent(route.id)}))));
    const visibleUrls = new Set(map ? [preferred.googleUrl, ...items(preferred.navigationLinks).map(item => item.url)].filter(Boolean) : []);
    const references = routeReferences(plan).filter(item => !visibleUrls.has(item.url));
    if (!map && preferred?.googleUrl) references.unshift({label: 'Route in Google Maps', url: preferred.googleUrl});
    if (!map && preferred?.navigationLinks) references.push(...preferred.navigationLinks);
    const routeText = plan.route?.description || plan.route?.note;
    const repeatedText = map && [preferred.description, preferred.note].includes(routeText);
    body += infoSection('Anfahrt und Teilstrecken', paragraph(repeatedText ? '' : routeText) + links(references));
    return body;
  }
  function bookingCard(booking, index) {
    const kind = bookingKind(booking);
    const contactLinks = items(booking.links).slice();
    if (booking.url) contactLinks.unshift({label: booking.label || 'Kontakt und Buchungsdetails', url: booking.url});
    if (booking.phone) contactLinks.push({label: booking.phone, url: 'tel:' + String(booking.phone).replace(/[^\d+]/g, '')});
    return '<article class="planning-booking" id="buchung-' + index + '" data-booking-state="' + kind + '"><div>' +
      '<h3>' + escape(booking.title || 'Buchung') + '</h3>' + statusMarkup(booking.status, kind) + '</div>' +
      paragraph(booking.detail) + paragraph(booking.hours, 'planning-muted') + links(contactLinks) + '</article>';
  }
  function renderDayBookings(day, archived) {
    let body = '<h2>Buchungen und Kontakte</h2>';
    if (!day.bookings.length) {
      body += '<div class="planning-empty"><p>' + (archived
        ? 'Die frühere Planung enthält keine Buchungsliste. Angebote, Kosten und damalige Hinweise stehen unter Infos.'
        : 'Für diesen Tag sind keine Buchungsangaben hinterlegt.') + '</p>' +
        (archived ? link('Infos zur früheren Planung', '#tagesplan/' + encodeURIComponent(day.plan.id) + '/infos', 'planning-button planning-button--quiet') : '') + '</div>';
      return body;
    }
    const main = day.bookings.map((booking, index) => ({booking, index})).filter(item => bookingKind(item.booking) !== 'optional');
    const optional = day.bookings.map((booking, index) => ({booking, index})).filter(item => bookingKind(item.booking) === 'optional');
    body += '<div class="planning-booking-list">' + main.map(item => bookingCard(item.booking, item.index)).join('') + '</div>';
    if (optional.length) body += '<section class="planning-optional"><h3>Optionale Alternativen</h3><div class="planning-booking-list">' + optional.map(item => bookingCard(item.booking, item.index)).join('') + '</div></section>';
    return body;
  }
  function photographs(plan) {
    const seen = new Set();
    const photos = [...(plan.hero ? [plan.hero] : []), ...items(plan.photos), ...items(plan.gallery)].filter(photo => {
      if (!photo?.src || seen.has(photo.src)) return false;
      seen.add(photo.src);
      return true;
    });
    return photos.length ? '<div class="planning-photos">' + photos.map(photo => {
      const original = safeUrl(photo.src, true);
      const src = original && safeUrl(typeof window.TRIP_RESOURCE === 'function' ? window.TRIP_RESOURCE(original) : original, true);
      if (!src) return '';
      const source = photo.creditUrl || photo.source;
      const credit = source ? link(photo.credit || 'Bildquelle', source, 'planning-photo-credit') : escape(photo.credit || '');
      return '<figure><img src="' + escape(src) + '" alt="' + escape(photo.alt || '') + '" loading="lazy" decoding="async" referrerpolicy="no-referrer"><figcaption>' +
        (photo.caption ? '<strong>' + escape(photo.caption) + '</strong>' : '') + (credit ? '<span>' + credit + '</span>' : '') + '</figcaption></figure>';
    }).join('') + '</div>' : '';
  }
  function factList(facts) {
    return items(facts).length ? '<dl class="planning-facts">' + facts.map(fact => '<div><dt>' + escape(fact.label) + '</dt><dd>' + escape(fact.value) + '</dd></div>').join('') + '</dl>' : '';
  }
  function renderCosts(plan) {
    if (!plan.costs && !plan.costNote) return '';
    const costs = plan.costs;
    let body = paragraph(costs?.note);
    if (Array.isArray(costs)) {
      body += '<dl class="planning-costs">' + costs.map(row => '<div><dt>' + escape(row.label) + '</dt><dd><strong>' + escape(row.amount) + '</strong>' + paragraph(row.detail) + '</dd></div>').join('') + '</dl>';
    } else if (items(costs?.rows).length) {
      body += '<div class="planning-cost-grid">' + costs.rows.map(row => '<article><h4>' + escape(row.provider) + '</h4>' + factList([
        {label: 'Miete', value: row.hire}, {label: 'Eintritt', value: row.entry}, {label: 'Gesamt', value: row.total}
      ]) + '</article>').join('') + '</div>';
    }
    return infoSection('Kosten', body + paragraph(plan.costNote) + links(costs?.sources));
  }
  function renderTides(tides) {
    if (!tides) return '';
    return infoSection('Gezeiten und Zugang', paragraph(tides.summary, 'planning-lead') +
      '<div class="planning-cost-grid">' + items(tides.rows).map(row => '<article><h4>' + (row.url ? link(row.place, row.url) : escape(row.place)) + '</h4>' + factList([
        {label: 'Hochwasser morgens', value: row.highMorning}, {label: 'Niedrigwasser', value: row.low}, {label: 'Hochwasser abends', value: row.highEvening}
      ]) + '</article>').join('') + '</div>' + paragraph(tides.note, 'planning-muted'));
  }
  function renderAlternative(alternative) {
    if (!alternative) return '';
    return infoSection(alternative.title || 'Alternative', paragraph(alternative.detail) + paragraph(alternative.cost, 'planning-emphasis') +
      timeline(alternative.schedule) + paragraph(alternative.note, 'planning-muted') +
      (alternative.url ? link(alternative.label || 'Mehr zur Alternative', alternative.url) : ''));
  }
  function renderInfos(day) {
    const plan = day.plan || {};
    let body = '<h2>Weitere Infos</h2>';
    const metadata = [];
    if (plan.subtitle) metadata.push(plan.subtitle);
    if (plan.holiday) metadata.push(plan.holiday);
    if (plan.timezone) metadata.push(plan.timezone);
    if (plan.checkedAt || plan.updated) metadata.push('Stand: ' + (plan.checkedAt || plan.updated));
    body += infoSection('Zum Tagesplan', metadata.map(value => paragraph(value, 'planning-muted')).join('') + paragraph(plan.notice) + factList(plan.facts));
    body += items(plan.notes).length ? infoSection('Hinweise', '<ul class="planning-notes">' + plan.notes.map(note => '<li>' + escape(note) + '</li>').join('') + '</ul>') : '';
    body += renderCosts(plan) + renderTides(plan.tides) + renderAlternative(plan.alternative);
    if (items(plan.options).length) body += infoSection('Möglichkeiten vor Ort', '<div class="planning-info-cards">' + plan.options.map(option => '<article><h4>' + escape(option.title) + '</h4>' + paragraph(option.text) + paragraph(option.cost, 'planning-emphasis') + paragraph(option.availability, 'planning-muted') + '</article>').join('') + '</div>');
    if (items(plan.statusNotes).length) body += infoSection('Öffnungszeiten und Freigaben', '<div class="planning-info-cards">' + plan.statusNotes.map(note => '<article><h4>' + escape(note.title) + '</h4>' + paragraph(note.detail) + (note.url ? link('Quelle ansehen', note.url) : '') + '</article>').join('') + '</div>');
    if (items(plan.packing).length) body += infoSection('Packliste', '<ul class="planning-packing">' + plan.packing.map(value => '<li>' + escape(value) + '</li>').join('') + '</ul>');
    body += items(plan.sections).map(section => infoSection(section.title, items(section.paragraphs).map(value => paragraph(value)).join(''))).join('');
    body += infoSection('Bilder', photographs(plan));
    body += infoSection('Quellen und weiterführende Links', links(plan.sources, 'planning-source-list'));
    if (!day.hasPlan) body += '<div class="planning-empty"><p>Für diesen Tag sind noch keine weiteren Informationen hinterlegt.</p>' +
      (day.stopId ? link('Zur Etappe ' + day.stopName, '#etappe/' + encodeURIComponent(day.stopId), 'planning-button planning-button--quiet') : '') + '</div>';
    return body;
  }
  function shell(day, selected, archived) {
    selected = sections.some(section => section.id === selected) ? selected : 'ablauf';
    const base = archived ? '#tagesplan/' + encodeURIComponent(day.plan.id) : '#tag/' + day.date;
    const renderers = {ablauf: renderSchedule, route: renderRoute, buchungen: renderDayBookings, infos: renderInfos};
    const status = archived ? 'Zurückgestellt, ohne neuen Termin' : day.status;
    return '<div class="wrap page planning-page" data-planning-day="' + escape(day.date) + '"' + (archived ? ' data-planning-archive="' + escape(day.plan.id) + '"' : '') + '>' +
      link('Zurück zum Reiseplan', '#reiseplan', 'planning-back') +
      '<header class="planning-heading"><p class="kicker">' + escape(archived ? 'Frühere Planung' : dateLabel(day.date)) + '</p><h1>' + escape(day.title) + '</h1>' + statusMarkup(status, archived ? 'optional' : bookingKind({status})) + '</header>' +
      (archived ? '<p class="planning-archive-note">Diese Alternative ist aktuell nicht eingeplant. Die folgenden Angaben gehören zur früheren Planung für den ' + escape(dateLabel(day.date)) + '.</p>' : '') +
      '<nav class="planning-tabs" aria-label="Bereiche des Tagesplans">' + sections.map(section => '<a href="' + base + '/' + section.id + '"' + (selected === section.id ? ' aria-current="page"' : '') + '>' + section.label + '</a>').join('') + '</nav>' +
      '<section class="planning-content" data-planning-section="' + selected + '">' + renderers[selected](day, archived) + '</section></div>';
  }
  function missing() {
    return '<div class="wrap page planning-page"><h1>Tagesplan nicht gefunden</h1><p>Wähle einen Tag im Reiseplan.</p>' + link('Zum Reiseplan', '#reiseplan', 'planning-button') + '</div>';
  }
  function renderDay(date, section) {
    const day = getDay(date);
    return day ? shell(day, section || 'ablauf', false) : missing();
  }
  function renderArchive(id, section) {
    const entry = archiveEntries().find(value => value.plan.id === id);
    if (!entry) return missing();
    const day = Object.assign({}, entry.plan, {
      plan: entry.plan,
      title: entry.plan.title,
      summary: entry.plan.summary || entry.plan.intro || '',
      stopId: entry.stop.id,
      stopName: entry.stop.name,
      hasPlan: true,
      schedule: items(entry.plan.schedule || entry.plan.timeline),
      bookings: items(entry.plan.bookings)
    });
    return shell(day, section || 'ablauf', true);
  }
  function bookingRows(entries) {
    return '<ul class="planning-task-list">' + entries.map(entry => '<li><a href="#tag/' + entry.day.date + '/buchungen"><span class="planning-task-text"><strong>' + escape(entry.booking.title) + '</strong><span>' + escape(entry.booking.status || 'Status nicht hinterlegt') + '</span></span><span class="planning-task-arrow" aria-hidden="true">→</span></a></li>').join('') + '</ul>';
  }
  function groupedBookings(entries) {
    const dates = [...new Set(entries.map(entry => entry.day.date))];
    return dates.map(date => '<section class="planning-task-group"><h3>' + escape(dateLabel(date, true)) + '</h3>' + bookingRows(entries.filter(entry => entry.day.date === date)) + '</section>').join('');
  }
  function renderBookings(scope = 'offen') {
    const from = today();
    const entries = days().filter(day => day.date >= from).flatMap(day => day.bookings.map(booking => ({day, booking, kind: bookingKind(booking)})));
    const open = entries.filter(entry => entry.kind === 'open');
    const optional = entries.filter(entry => entry.kind === 'optional');
    const archives = archiveEntries();
    const showIdeas = scope === 'ideen';
    const navigation = '<nav class="planning-tabs planning-booking-tabs" aria-label="Buchungsübersicht">' +
      '<a href="#buchungen"' + (!showIdeas ? ' aria-current="page"' : '') + '>Offene Buchungen <span class="planning-tab-count">' + open.length + '</span></a>' +
      '<a href="#buchungen/ideen"' + (showIdeas ? ' aria-current="page"' : '') + '>Optionale Ideen <span class="planning-tab-count">' + (optional.length + archives.length) + '</span></a></nav>';
    const openContent = '<section class="planning-open-section" aria-label="Offene Buchungen und Entscheidungen">' + (open.length ? groupedBookings(open) : '<div class="planning-empty"><p>Für die kommenden Reisetage sind keine offenen Buchungsangaben hinterlegt.</p></div>') + '</section>';
    const ideaContent = '<section class="planning-optional-overview" aria-label="Optionale Ideen">' + (optional.length || archives.length ? groupedBookings(optional) +
      (archives.length ? '<section class="planning-task-group"><h3>Ohne neuen Termin</h3><ul class="planning-task-list">' + archives.map(entry => '<li><a href="#tagesplan/' + encodeURIComponent(entry.plan.id) + '/infos"><span class="planning-task-text"><strong>' + escape(entry.plan.title) + '</strong><span>Zurückgestellt, ohne neuen Termin</span></span><span class="planning-task-arrow" aria-hidden="true">→</span></a></li>').join('') + '</ul></section>' : '') : '<div class="planning-empty"><p>Für die kommenden Reisetage sind keine optionalen Ideen hinterlegt.</p></div>') + '</section>';
    return '<div class="wrap page planning-page planning-overview">' + link('Zurück zum Reiseplan', '#reiseplan', 'planning-back') +
      '<header class="planning-heading"><p class="kicker">Buchungen und Entscheidungen</p><h1>Offene Punkte</h1><p>' + (showIdeas ? 'Diese Möglichkeiten sind noch nicht fest eingeplant.' : 'Ab ' + escape(dateLabel(from, true)) + '. Alle Kontakte und Details findet ihr beim jeweiligen Tag.') + '</p></header>' +
      navigation + (showIdeas ? ideaContent : openContent) + '</div>';
  }

  window.TripPlanning = {days, getDay, renderDay, renderBookings, renderArchive};
}());
