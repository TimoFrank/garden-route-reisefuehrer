'use strict';

const stops = window.GUIDE_STOPS;
const main = document.querySelector('main');
const storageKey = 'reisestudio.guide.garden-route.merkliste.v1';
const activityList = stops.flatMap(stop => stop.activities.map(activity => ({...activity, stop, key: stop.id + '/' + activity.title})));
const tips = (window.COLLECTION_TIPS || []).map(tip => ({...tip, key: 'tipp/' + tip.id}));
const knownKeys = new Set([...stops.map(stop => stop.id), ...activityList.map(item => item.key), ...tips.map(tip => tip.key)]);
const icons = {
  route: '<circle cx="5" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 6h8a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h8"/>',
  map: '<path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15m6-12v15"/>',
  bookmark: '<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h2m4 0h2m-8 3h2"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6Z"/>',
  bed: '<path d="M3 7v14m18-7v7M3 17h18M3 10h6v7m0-6h9a3 3 0 0 1 3 3v3"/>',
  check: '<path d="m3 6 2 2 4-4m3 3h9M3 13l2 2 4-4m3 3h9M3 20l2 2 4-4m3 3h9"/>',
  right: '<path d="m9 5 7 7-7 7"/>', left: '<path d="m15 5-7 7 7 7"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>', back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  external: '<path d="M6 18 18 6M8 6h10v10"/>'
};
function icon(name) { return '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">' + (icons[name] || icons.arrow) + '</svg>'; }
function esc(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c])); }
function decode(value) { try { return decodeURIComponent(value || ''); } catch { return ''; } }
function photo(name) { return 'assets/photos/' + encodeURIComponent(name) + '.webp'; }
function stopLink(stop) { return '#etappe/' + stop.id; }
function activityLink(item) { return '#ausflug/' + encodeURIComponent(item.key); }
function tipLink(item) { return '#tipp/' + encodeURIComponent(item.id); }
function step(stop) { return String(stops.indexOf(stop) + 1).padStart(2, '0'); }
function dateLabel(date, options = {day:'numeric', month:'long'}) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? new Intl.DateTimeFormat('de-DE', {...options, timeZone:'UTC'}).format(new Date(date + 'T12:00:00Z')) : '';
}
function dateRange(stop) {
  const stage = window.TripCalendar?.stages.find(item => item.id === stop.id || item.stopId === stop.id);
  const stageDate = value => Number.isInteger(value) ? '2026-12-' + String(value).padStart(2, '0') : value;
  const start = stop.stay.startDate || stageDate(stage?.start);
  const end = stop.stay.endDate || stageDate(stage?.end);
  return start && end ? dateLabel(start, {day:'numeric',month:'numeric'}) + ' bis ' + dateLabel(end, {day:'numeric',month:'numeric'}) : '';
}
function heading(kicker, title, description = '') {
  return `<div class="view-heading"><div class="kicker">${esc(kicker)}</div><h1>${esc(title)}</h1>${description ? `<p>${esc(description)}</p>` : ''}</div>`;
}
function externalLink(url, label) {
  return url ? `<a class="action secondary" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ${icon('external')}</a>` : '';
}
function compactLink(href, title, detail = '', symbol = 'arrow') {
  return `<a class="compact-link" href="${esc(href)}"><span>${icon(symbol)}</span><span><strong>${esc(title)}</strong>${detail ? `<small>${esc(detail)}</small>` : ''}</span>${icon('right')}</a>`;
}
function dayFor(item) {
  if (item.planDate && (window.TRIP_DAY_PLANS?.[item.planDate] || window.GUIDE_DAY_PLANS?.[item.planDate])) return item.planDate;
  const plan = Object.values(window.GUIDE_DAY_PLANS || {}).find(plan => (plan.ideaKeys || []).includes(item.key));
  return plan?.date || (window.TripCalendar?.isArchivedAssignment?.(item.key) ? '' : window.TripCalendar?.assignedDate(item.key)) || '';
}
function routePlanDestination(route) {
  if (route.planId && stops.some(stop => stop.dayPlan?.id === route.planId)) return '#tagesplan/' + route.planId;
  return route.date ? '#tag/' + route.date : '';
}

let saved = new Set();
let localStorageAvailable = true;
let messageTimer;
let catalogQuery = '';
function loadSelection() {
  try {
    const keys = JSON.parse(localStorage.getItem(storageKey) || '[]');
    saved = new Set(Array.isArray(keys) ? keys.filter(key => knownKeys.has(key)) : []);
  } catch { localStorageAvailable = false; }
}
function message(text) {
  clearTimeout(messageTimer);
  const toast = document.querySelector('#toast');
  toast.textContent = text;
  messageTimer = setTimeout(() => { toast.textContent = ''; }, 2500);
}
function bookmark(key, name) {
  const active = saved.has(key);
  const label = name + (active ? ' aus Merkliste entfernen' : ' merken');
  return `<button class="bookmark" data-save="${esc(key)}" data-label="${esc(name)}" aria-label="${esc(label)}" aria-pressed="${active}" title="${esc(label)}">${icon('bookmark')}</button>`;
}
function refreshSaved() {
  document.querySelector('#saved-count').textContent = saved.size;
  for (const button of main.querySelectorAll('[data-save]')) {
    const active = saved.has(button.dataset.save);
    const label = button.dataset.label + (active ? ' aus Merkliste entfernen' : ' merken');
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-label', label);
    button.title = label;
  }
}
function toggleSave(key) {
  if (!knownKeys.has(key)) return;
  if (localStorageAvailable) loadSelection();
  const add = !saved.has(key);
  if (add) saved.add(key); else saved.delete(key);
  if (localStorageAvailable) {
    try { localStorage.setItem(storageKey, JSON.stringify([...saved])); }
    catch { localStorageAvailable = false; }
  }
  message(localStorageAvailable ? (add ? 'In der Merkliste gespeichert.' : 'Aus der Merkliste entfernt.') : 'Deine Auswahl gilt für diese Sitzung.');
  if (location.hash === '#merkliste') render(); else refreshSaved();
}

const catalogCategories = [
  {id:'erlebnisse', label:'Erlebnisse'},
  {id:'essen', label:'Essen & Cafés'},
  {id:'tipps', label:'Weitere Tipps'}
];
function categoryForActivity(item) {
  return /Girls on the Square|Jordan|Restaurant|Café|Coffee|Roastery|Bakery|île de païn|ile de pain|Afrikanos/i.test(item.title) ? 'essen' : 'erlebnisse';
}
function categoryForTip(item) {
  if (/Natur|Ausflüge/.test(item.category)) return 'erlebnisse';
  return /Genuss|Cafés|Frühstück/.test(item.category) ? 'essen' : 'tipps';
}
const catalogEntries = [
  ...activityList.map(item => ({item, type:'activity', key:item.key, name:item.title, area:item.area || item.stop.name, stopId:item.stop.id, category:categoryForActivity(item), text:item.detail, image:item.image, imageAlt:item.imageAlt, href:activityLink(item)})),
  ...tips.filter(tip => !tip.id || !activityList.some(item => item.id === tip.id)).map(item => ({item, type:'tip', key:item.key, name:item.name, area:item.area || stops.find(stop => stop.id === item.stop)?.name || 'Südafrika', stopId:item.stop, category:categoryForTip(item), text:item.text, image:item.image, imageAlt:item.imageAlt, href:tipLink(item)}))
];
function catalogCard(entry) {
  const date = dayFor(entry.item);
  return `<article class="catalog-card${entry.image ? '' : ' catalog-card--text'}"><a class="catalog-card__main" href="${esc(entry.href)}">
    ${entry.image ? `<span class="catalog-card__photo"><span aria-hidden="true">${icon('compass')}</span><img class="activity-image" src="${esc(entry.image)}" alt="${esc(entry.imageAlt || entry.name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span>` : ''}
    <span class="catalog-card__copy"><span class="mini">${esc(entry.area)}</span><h2>${esc(entry.name)}</h2><span class="catalog-card__excerpt">${esc(entry.text)}</span><span class="catalog-card__foot">${date ? 'Im Plan am ' + esc(dateLabel(date)) : entry.type === 'tip' ? 'Tipp ansehen' : 'Ausflug ansehen'} ${icon('arrow')}</span></span></a>${bookmark(entry.key, entry.name)}</article>`;
}
function searchable(text) { return String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').toLocaleLowerCase('de'); }
function filterCatalog() {
  const root = main.querySelector('[data-catalog]');
  if (!root) return;
  catalogQuery = main.querySelector('#catalog-search').value;
  const query = searchable(catalogQuery.trim());
  const entries = catalogEntries.filter(entry => entry.category === root.dataset.category && (!root.dataset.stop || entry.stopId === root.dataset.stop) && searchable([entry.name, entry.area, entry.text, entry.item.label, entry.item.url, entry.item.mapQuery, entry.item.sourceLabel].join(' ')).includes(query));
  main.querySelector('#catalog-count').textContent = entries.length === 1 ? '1 Eintrag' : entries.length + ' Einträge';
  main.querySelector('#catalog-results').innerHTML = entries.length ? entries.map(catalogCard).join('') : '<div class="panel empty"><h2>Keine passenden Einträge</h2><p>Versuche einen anderen Ort, Suchbegriff oder eine andere Kategorie.</p><button class="action secondary" data-clear-catalog>Suche zurücksetzen</button></div>';
}
function excursions(category = 'erlebnisse', scope = '') {
  const selected = catalogCategories.some(item => item.id === category) ? category : 'erlebnisse';
  const stop = stops.find(item => item.id === scope);
  return `<div class="wrap page catalog-page" data-catalog data-category="${selected}" data-stop="${esc(stop?.id || '')}">
    ${stop ? `<a class="back" href="${stopLink(stop)}">${icon('back')}${esc(stop.name)}</a>` : ''}
    ${heading('Entdecken', stop ? 'Ausflüge bei ' + stop.name : 'Ausflüge & Lieblingsorte', 'Wähle einen Eintrag für Details, Route und Planung.')}
    <nav class="view-tabs catalog-tabs" aria-label="Ausflugskategorien">${catalogCategories.map(item => `<a href="#ausfluege/${item.id}${stop ? '/' + stop.id : ''}"${selected === item.id ? ' aria-current="page"' : ''}>${esc(item.label)}</a>`).join('')}</nav>
    <label class="catalog-search" for="catalog-search">Ort oder Name<input id="catalog-search" type="search" placeholder="Zum Beispiel Wilderness oder Eden" value="${esc(catalogQuery)}" autocomplete="off"></label>
    <div class="catalog-meta"><p id="catalog-count" role="status" aria-live="polite"></p>${stop ? '<a class="link" href="#ausfluege/' + selected + '">Alle Orte anzeigen</a>' : ''}</div><div class="catalog-grid" id="catalog-results"></div></div>`;
}
function excursionDetail(item) {
  if (!item) return notFound('Ausflug nicht gefunden', '#ausfluege', 'Zu den Ausflügen');
  const date = dayFor(item);
  const routeId = window.TripRouteMaps?.routeIdForActivity(item.key);
  const earlierAssignment = window.TripCalendar?.isArchivedAssignment?.(item.key);
  const mapUrl = item.mapUrl || (item.mapQuery ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(item.mapQuery) : '');
  const archive = item.stop.dayPlan?.archived && window.TRIP_ROUTES?.routes?.[routeId]?.planId === item.stop.dayPlan.id ? item.stop.dayPlan : null;
  return `<div class="wrap page focused-page"><a class="back" href="#ausfluege/${categoryForActivity(item)}">${icon('back')}Alle Ausflüge</a>
    <div class="detail-title">${heading(item.area || item.stop.name, item.title)}${bookmark(item.key, item.title)}</div>
    ${item.image ? `<div class="detail-photo"><img class="activity-image" src="${esc(item.image)}" alt="${esc(item.imageAlt || item.title)}" referrerpolicy="no-referrer"></div>` : ''}
    <p class="detail-description">${esc(item.detail)}</p>
    <div class="compact-links">${routeId ? compactLink('#route/' + routeId, 'Route ansehen', 'Fahrt auf der Karte und Google Maps', 'route') : mapUrl ? compactLink(mapUrl, 'Ort in Google Maps', '', 'pin') : ''}
    ${date ? compactLink('#tag/' + date, 'Tagesplan am ' + dateLabel(date), 'Ablauf und Buchungsstatus', 'calendar') : compactLink('#einplanen/' + encodeURIComponent(item.key), earlierAssignment ? 'Frühere Einplanung prüfen' : 'In den Reiseplan aufnehmen', 'Tag auswählen', 'calendar')}
    ${archive ? compactLink('#tagesplan/' + archive.id, 'Frühere De-Hoop-Planung', 'Archiviert. Ein neuer Termin ist offen.', 'calendar') : ''}</div>
    <div class="page-actions detail-actions">${externalLink(item.url, item.label || 'Beim Anbieter ansehen')}${date && window.TripCalendar?.assignedDate(item.key) ? `<a class="action secondary" href="#einplanen/${encodeURIComponent(item.key)}">Einplanung ändern</a>` : ''}</div></div>`;
}
function tipDetail(item) {
  if (!item) return notFound('Tipp nicht gefunden', '#ausfluege', 'Zu den Ausflügen');
  const date = dayFor(item);
  const mapUrl = item.mapUrl || (item.mapQuery ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(item.mapQuery) : '');
  return `<div class="wrap page focused-page"><a class="back" href="#ausfluege/${categoryForTip(item)}">${icon('back')}Alle Ausflüge und Tipps</a>
    <div class="detail-title">${heading(item.area || item.category, item.name)}${bookmark(item.key, item.name)}</div>
    ${item.image ? `<div class="detail-photo"><img class="activity-image" src="${esc(item.image)}" alt="${esc(item.imageAlt || item.name)}" referrerpolicy="no-referrer"></div>` : ''}
    <p class="detail-description">${esc(item.text)}</p><div class="compact-links">${mapUrl ? compactLink(mapUrl, 'Ort in Google Maps', '', 'pin') : ''}
    ${date ? compactLink('#tag/' + date, 'Eingeplant am ' + dateLabel(date), '', 'calendar') : compactLink('#einplanen/' + encodeURIComponent(item.key), 'In den Reiseplan aufnehmen', 'Tag auswählen', 'calendar')}</div>
    <div class="page-actions detail-actions">${externalLink(item.source !== item.instagram ? item.source : '', item.sourceLabel || 'Weitere Informationen')}${externalLink(item.instagram, 'Auf Instagram ansehen')}${date ? `<a class="action secondary" href="#einplanen/${encodeURIComponent(item.key)}">Einplanung ändern</a>` : ''}</div></div>`;
}

function stayDetails(stop) {
  const stay = stop.stay;
  const status = ['confirmed', 'requested', 'planned'].includes(stay.status) ? stay.status : 'neutral';
  const times = [stay.checkIn ? 'Check-in ab ' + stay.checkIn + ' Uhr' : 'Check-in noch abgleichen', stay.checkOut ? 'Check-out bis ' + stay.checkOut + ' Uhr' : 'Check-out noch abgleichen'].join(' · ');
  return `<div class="stay-details">${stay.statusLabel ? `<span class="pill ${status}">${esc(stay.statusLabel)}</span>` : ''}
    <p class="stay-dates">${esc(dateRange(stop))}</p><p>${esc(times)}</p>${stay.bookingInfo ? `<p>${esc(stay.bookingInfo)}</p>` : ''}${stay.statusAsOf ? `<p class="stay-evidence">Belegstand: ${esc(dateLabel(stay.statusAsOf, {day:'numeric',month:'long',year:'numeric'}))}</p>` : ''}</div>`;
}
function accommodations() {
  return `<div class="wrap page stays-page">${heading('Eure Übernachtungen', 'Unterkünfte', 'Alle Aufenthalte auf einen Blick. Details öffnen sich mit einem Tipp.')}
    <ol class="stay-list grid">${stops.map(stop => `<li><a class="stay-card-link" href="#unterkunft/${stop.id}"><span class="stay-photo"><span class="photo-fallback" aria-hidden="true">Unterkunft ansehen ${icon('arrow')}</span><img class="stay-image" src="${esc(stop.stay.image)}" alt="${esc(stop.stay.imageAlt || stop.stay.name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span><span class="stay-copy"><span class="mini">${esc(stop.name)} · ${esc(dateRange(stop))}</span><h2>${esc(stop.stay.name)}</h2><span class="stay-card-status">${esc(stop.stay.statusLabel || 'Details ansehen')}${icon('arrow')}</span></span></a></li>`).join('')}</ol></div>`;
}
function accommodationDetail(stop) {
  if (!stop) return notFound('Unterkunft nicht gefunden', '#unterkuenfte', 'Zu den Unterkünften');
  return `<div class="wrap page focused-page"><a class="back" href="#unterkuenfte">${icon('back')}Alle Unterkünfte</a>${heading(stop.name, stop.stay.name)}
    <div class="detail-photo"><img class="stay-image" src="${esc(stop.stay.image)}" alt="${esc(stop.stay.imageAlt || stop.stay.name)}" referrerpolicy="no-referrer"></div>
    ${stayDetails(stop)}<div class="page-actions detail-actions">${externalLink(stop.stay.url, 'Bei ' + stop.stay.provider + ' ansehen')}</div><div class="compact-links">${compactLink(stopLink(stop), 'Tage in ' + stop.name, dateRange(stop), 'calendar')}</div></div>`;
}
function stageCard(stop) {
  return `<article class="catalog-card stage-card"><a class="catalog-card__main" href="${stopLink(stop)}"><span class="catalog-card__photo"><img src="${photo(stop.photo)}" alt="${esc(stop.alt)}" loading="lazy"></span><span class="catalog-card__copy"><span class="mini">Etappe ${step(stop)} · ${esc(dateRange(stop))}</span><h2>${esc(stop.name)}</h2><span class="catalog-card__excerpt">${esc(stop.summary)}</span><span class="catalog-card__foot">Etappe ansehen ${icon('arrow')}</span></span></a>${bookmark(stop.id, stop.name)}</article>`;
}
function stageDetail(stop) {
  const routeId = (window.TRIP_ROUTES?.stageRouteIds || [])[Math.max(0, stops.indexOf(stop) - 1)];
  return `<div class="wrap page focused-page stage-page"><a class="back" href="#reiseplan">${icon('back')}Zum Reiseplan</a><div class="detail-title">${heading('Etappe ' + step(stop) + ' · ' + dateRange(stop), stop.name)}${bookmark(stop.id, stop.name)}</div>
    <div class="stage-banner"><img src="${photo(stop.photo)}" alt="${esc(stop.alt)}"></div><p class="detail-description">${esc(stop.detail)}</p>
    ${window.TripCalendar?.renderStageLinks(stop.id) || ''}<div class="compact-links">
    ${compactLink('#unterkunft/' + stop.id, stop.stay.name, 'Eure Unterkunft', 'bed')}
    ${compactLink('#ausfluege/erlebnisse/' + stop.id, 'Ausflüge bei ' + stop.name, 'Erlebnisse, Essen und Tipps', 'compass')}
    ${routeId ? compactLink('#route/' + routeId, 'Etappenroute ansehen', 'Straßenverlauf und Navigation', 'route') : ''}</div></div>`;
}
function mapView() {
  const routes = window.TRIP_ROUTES?.routes || {};
  const ids = window.TRIP_ROUTES?.stageRouteIds || [];
  return `<div class="wrap page map-page">${heading('Von West nach Ost', 'Eure Reisekarte', 'Die gesamte Strecke im Überblick. Wähle darunter eine Fahrt für ihre genaue Route.')}
    ${window.TripRouteMaps?.render({routeIds:ids, overview:true, overviewOnly:true, title:'Von Kapstadt bis Addo'}) || '<p>Die Karte ist gerade nicht verfügbar. Die einzelnen Routen bleiben erreichbar.</p>'}
    <section class="map-stage-list"><h2>Die Etappen</h2><div class="compact-links">${ids.map((id, index) => {
      const route = routes[id];
      return compactLink('#route/' + id, route.title, route.date ? dateLabel(route.date) : 'Etappe ' + (index + 1), 'route');
    }).join('')}</div></section><p class="map-help">Die Route für einen Ausflug findest du beim jeweiligen <a href="#ausfluege">Ausflug</a>. Tagesrouten stehen im <a href="#reiseplan">Reiseplan</a>.</p></div>`;
}
function routeDetail(id) {
  const route = window.TRIP_ROUTES?.routes?.[id];
  if (!route) return notFound('Route nicht gefunden', '#karte', 'Zur Reisekarte');
  const activity = activityList.find(item => item.key === route.activityKey || route.activityKeys?.includes(item.key));
  const planUrl = routePlanDestination(route);
  return `<div class="wrap page route-detail-page"><a class="back" href="${activity ? activityLink(activity) : '#karte'}">${icon('back')}${activity ? 'Zum Ausflug' : 'Zur Reisekarte'}</a>
    ${heading('Unterwegs', route.title)}${window.TripRouteMaps?.render({routeIds:[id], title:'Eure Fahrtroute', plainDetails:true}) || ''}
    <div class="compact-links">${activity ? compactLink(activityLink(activity), activity.title, 'Informationen zum Ausflug', 'compass') : ''}${planUrl ? compactLink(planUrl, 'Zum Tagesplan', '', 'calendar') : ''}</div></div>`;
}
function savedPage() {
  const places = stops.filter(stop => saved.has(stop.id));
  const entries = catalogEntries.filter(entry => saved.has(entry.key));
  return `<div class="wrap page">${heading('Für später', 'Deine Merkliste', 'Gemerkte Orte und Ideen in diesem Browser.')}${!saved.size ? '<section class="panel empty"><h2>Noch keine Einträge</h2><p>Mit dem Lesezeichen speicherst du einen Ausflug oder Ort.</p><a class="action" href="#ausfluege">Ausflüge entdecken</a></section>' : ''}
    ${places.length ? `<section class="saved-section"><h2>Etappen</h2><div class="catalog-grid">${places.map(stageCard).join('')}</div></section>` : ''}
    ${entries.length ? `<section class="saved-section"><h2>Ausflüge und Tipps</h2><div class="catalog-grid">${entries.map(catalogCard).join('')}</div></section>` : ''}</div>`;
}
function notFound(title, href = '#reiseplan', label = 'Zum Reiseplan') { return `<div class="wrap page">${heading('Reisestudio', title)}<a class="action" href="${href}">${esc(label)}</a></div>`; }

function render(moveFocus = false) {
  window.TripRouteMaps?.dispose(main);
  const [route, rawPlace, rawSection] = location.hash.slice(1).split('/');
  const place = decode(rawPlace);
  const section = decode(rawSection);
  const stop = stops.find(item => item.id === place);
  let title = 'Reiseplan';
  let active = 'reiseplan';
  if ((route === 'etappe' || route === 'reiseplan') && stop) { main.innerHTML = stageDetail(stop); title = stop.name; }
  else if ((route === 'kalender' && /^\d{4}-\d{2}-\d{2}$/.test(place)) || route === 'tag') { main.innerHTML = window.TripPlanning.renderDay(place, section || 'ablauf'); title = 'Tagesplan ' + dateLabel(place); }
  else if (route === 'kalender') { main.innerHTML = window.TripCalendar.render(); title = 'Reisekalender'; }
  else if (route === 'tagesplan') { main.innerHTML = window.TripPlanning.renderArchive(place, section || 'ablauf'); title = 'Frühere Tagesplanung'; }
  else if (route === 'buchungen') { main.innerHTML = window.TripPlanning.renderBookings(place); title = 'Offene Punkte'; active = 'buchungen'; }
  else if (route === 'einplanen') { main.innerHTML = window.TripCalendar.renderPlanner(place); title = 'Idee einplanen'; }
  else if (route === 'ausfluege' || route === 'tipps') { main.innerHTML = excursions(stop ? 'erlebnisse' : place || 'erlebnisse', stop?.id || section); filterCatalog(); title = 'Ausflüge'; active = 'ausfluege'; }
  else if (route === 'ausflug') { const item = activityList.find(item => item.key === place); main.innerHTML = excursionDetail(item); title = item?.title || 'Ausflug'; active = 'ausfluege'; }
  else if (route === 'tipp') { const item = tips.find(item => item.id === place); main.innerHTML = tipDetail(item); title = item?.name || 'Tipp'; active = 'ausfluege'; }
  else if (route === 'unterkuenfte') { main.innerHTML = accommodations(); title = 'Unterkünfte'; active = 'unterkuenfte'; }
  else if (route === 'unterkunft') { main.innerHTML = accommodationDetail(stop); title = stop?.stay.name || 'Unterkunft'; active = 'unterkuenfte'; }
  else if (route === 'karte') { main.innerHTML = mapView(); title = 'Reisekarte'; active = 'karte'; }
  else if (route === 'route') { main.innerHTML = routeDetail(place); title = window.TRIP_ROUTES?.routes?.[place]?.title || 'Fahrtroute'; active = 'karte'; }
  else if (route === 'merkliste') { main.innerHTML = savedPage(); title = 'Merkliste'; active = 'merkliste'; }
  else { main.innerHTML = window.TripCalendar.renderAgenda(); }
  document.title = title + ' | Reisestudio';
  for (const link of document.querySelectorAll('.navigation a,.saved-nav')) {
    const current = link.hash === '#' + active;
    link.classList.toggle('active', current);
    if (current) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  }
  refreshSaved();
  window.TripRouteMaps?.mount(main);
  if (moveFocus) { main.focus({preventScroll:true}); window.scrollTo(0, 0); }
}
main.addEventListener('error', event => { if (event.target.matches?.('.stay-image,.activity-image')) event.target.hidden = true; }, true);
main.addEventListener('input', event => { if (event.target.id === 'catalog-search') filterCatalog(); });
main.addEventListener('change', event => { window.TripCalendar?.handleChange(event); });
main.addEventListener('click', event => {
  if (window.TripCalendar?.handleClick(event)) return;
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-save')) { toggleSave(button.dataset.save); return; }
  if (button.hasAttribute('data-clear-catalog')) {
    const search = main.querySelector('#catalog-search');
    search.value = '';
    filterCatalog();
    search.focus();
  }
});
window.addEventListener('hashchange', () => render(true));
window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) {
    loadSelection();
    if (location.hash === '#merkliste') render(); else refreshSaved();
  }
});
window.TripCalendar.onUpdate = () => render(false);
document.querySelector('.skip').addEventListener('click', event => { event.preventDefault(); main.focus(); });
document.querySelector('#saved-icon').innerHTML = icon('bookmark');
for (const element of document.querySelectorAll('[data-nav-icon]')) element.innerHTML = icon(element.dataset.navIcon);
loadSelection();
render();
