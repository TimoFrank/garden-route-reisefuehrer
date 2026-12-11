'use strict';

const stops = window.GUIDE_STOPS;
const main = document.querySelector('main');
const storageKey = 'reisestudio.guide.garden-route.merkliste.v1';
const activityList = stops.flatMap(stop => stop.activities.map(activity => ({
  ...activity, stop, key: stop.id + '/' + activity.title
})));
const tips = (window.COLLECTION_TIPS || []).map(tip => ({...tip, key: 'tipp/' + tip.id}));
const tipCategories = [...new Set(tips.map(tip => tip.category))];
const knownKeys = new Set([...stops.map(stop => stop.id), ...activityList.map(item => item.key), ...tips.map(tip => tip.key)]);
const themes = [...new Set(stops.map(stop => stop.category))];
const slides = [
  {photo: 'kapstadt', label: 'Camps Bay, Kapstadt', alt: 'Camps Bay und die Zwölf Apostel vom Lion’s Head aus', position: 'center 72%'},
  {photo: 'tsitsikamma', label: 'Storms River Mouth, Tsitsikamma', alt: 'Hängebrücke an der Mündung des Storms River', position: 'center 54%'},
  {photo: 'addo', label: 'Addo Elephant National Park', alt: 'Elefanten am Wasserloch im Addo Elephant National Park', position: 'center 85%'}
];
const icons = {
  route: '<circle cx="5" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 6h8a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h8"/>',
  map: '<path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15m6-12v15"/>',
  bookmark: '<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/>',
  right: '<path d="m9 5 7 7-7 7"/>', left: '<path d="m15 5-7 7 7 7"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>', back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  external: '<path d="M6 18 18 6M8 6h10v10"/>'
};
function icon(name) {
  return '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">' + icons[name] + '</svg>';
}
function esc(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
}
function photo(name) { return 'assets/photos/' + encodeURIComponent(name) + '.webp'; }
function stopLink(stop) { return '#etappe/' + stop.id; }
function planLink(stop) { return '#reiseplan/' + stop.id; }
function routePlanDestination(route) {
  if (route.planId && stops.some(stop => stop.dayPlan?.id === route.planId)) return '#tagesplan/' + route.planId;
  return route.date ? '#kalender/' + route.date : '';
}
function sharedDayPlanLink(item) {
  return item.planDate && window.TRIP_DAY_PLANS?.[item.planDate]
    ? `<a class="link" href="#kalender/${esc(item.planDate)}">Tagesplan mit Zeiten und Route ${icon('arrow')}</a>` : '';
}
function step(stop) { return String(stops.indexOf(stop) + 1).padStart(2, '0'); }

let saved = new Set();
let localStorageAvailable = true;
let filter = '';
let slideIndex = 0;
let messageTimer;
function loadSelection() {
  try {
    const keys = JSON.parse(localStorage.getItem(storageKey) || '[]');
    saved = new Set(Array.isArray(keys) ? keys.filter(key => knownKeys.has(key)) : []);
  } catch {
    localStorageAvailable = false;
  }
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
  message(localStorageAvailable
    ? (add ? 'In der Merkliste gespeichert.' : 'Aus der Merkliste entfernt.')
    : 'Deine Auswahl gilt für diese Sitzung.');
  if (location.hash === '#merkliste') render();
  else refreshSaved();
}
function card(stop) {
  return `<article class="stop-card"><div class="card-photo">
    <img src="${photo(stop.photo)}" data-place="${stop.id}" alt="${esc(stop.alt)}" loading="lazy">
    <span class="stage-tag">Etappe ${step(stop)}</span>${bookmark(stop.id, stop.name)}</div>
    <div class="card-content"><div class="mini">${esc(stop.region)}</div>
    <h3><a href="${stopLink(stop)}">${esc(stop.name)}</a></h3><p>${esc(stop.summary)}</p>
    <div class="card-bottom"><span class="pill neutral">${esc(stop.category)}</span>${icon('arrow')}</div></div></article>`;
}
function activityItem(item, showPlace = false) {
  const mapUrl = item.mapUrl || (item.mapQuery ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(item.mapQuery) : '');
  const routeId = window.TripRouteMaps?.routeIdForActivity(item.key);
  const routeLink = routeId ? `<a class="link" href="#route/${esc(routeId)}" aria-label="Fahrtroute für ${esc(item.title)} ansehen">Route ansehen ${icon('route')}</a>` : '';
  const dayPlanLink = item.stop.dayPlan ? `<a class="link" href="#tagesplan/${encodeURIComponent(item.stop.dayPlan.id)}">${item.stop.dayPlan.archived ? "Frühere De-Hoop-Planung" : "Tagesplan und Fahrtrouten"} ${icon('route')}</a>` : '';
  const calendarPlan = Object.values(window.GUIDE_DAY_PLANS || {}).find(plan => (plan.ideaKeys || []).includes(item.key));
  return `<article class="activity${item.image ? '' : ' activity-text'}">${item.image ? `<div class="activity-media"><a class="activity-photo" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(item.title)} bei ${esc(item.label)} ansehen">
    <span class="photo-fallback" aria-hidden="true">Zum Ausflug ${icon('external')}</span>
    <img class="activity-image" src="${esc(item.image)}" alt="${esc(item.imageAlt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">
    </a>${bookmark(item.key, item.title)}</div>` : ''}<div class="activity-copy">${!item.image ? `<div class="activity-text-tools"><span class="mini">${esc(item.area || item.stop.name)}</span>${bookmark(item.key, item.title)}</div>` : showPlace ? `<a class="mini" href="${stopLink(item.stop)}">${esc(item.stop.name)}</a>` : ''}
    ${item.userIdea ? '<span class="idea-label">Reiseidee</span>' : ''}
    <h3>${esc(item.title)}</h3><p>${esc(item.detail)}</p>${calendarPlan ? `<a class="calendar-source" href="#kalender/${esc(calendarPlan.date)}">Tagesplan mit Zeiten und Buchungsstatus</a>` : ''}
    <div class="idea-links">${routeLink}<a class="link" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(item.label)} ${icon('external')}</a>${mapUrl ? `<a class="link" href="${esc(mapUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Ziel für ${esc(item.title)} in Google Maps">Ziel in Google Maps ${icon('pin')}</a>` : ''}${dayPlanLink}${sharedDayPlanLink(item)}</div></div></article>`;
}
function heading(kicker, title, description) {
  return `<div class="view-heading"><div class="kicker">${kicker}</div><h1>${title}</h1><p>${description}</p></div>`;
}
function tipCard(tip) {
  const mapUrl = tip.mapUrl || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(tip.mapQuery || '');
  const links = [
    {url: (tip.mapQuery || tip.mapUrl) && mapUrl, label: 'Karte', symbol: 'pin'},
    {url: tip.instagram, label: 'Instagram', symbol: 'external'},
    {url: tip.source !== tip.instagram ? tip.source : '', label: tip.sourceLabel || 'Weitere Quelle', symbol: 'external'}
  ];
  return `<article class="tip-card"><div class="tip-title"><div>
    ${tip.area ? `<div class="mini">${esc(tip.area)}</div>` : ''}
    <h3>${esc(tip.name)}</h3></div>${bookmark(tip.key, tip.name)}</div>
    ${tip.userIdea ? '<span class="idea-label">Reiseidee</span>' : ''}
    <p>${esc(tip.text)}</p><div class="tip-links">${links.filter(link => link.url).map(link =>
      `<a class="link" href="${esc(link.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(link.label)} für ${esc(tip.name)}">${esc(link.label)} ${icon(link.symbol)}</a>`
    ).join('')}</div></article>`;
}
function tipGroups(items) {
  return tipCategories.map(category => {
    const matches = items.filter(tip => tip.category === category);
    if (!matches.length) return '';
    return `<section class="tip-group"><h2 class="subhead">${esc(category)}</h2>
      <div class="grid tip-grid">${matches.map(tipCard).join('')}</div></section>`;
  }).join('');
}
function searchable(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').toLocaleLowerCase('de');
}
function filterTips() {
  const query = searchable(main.querySelector('#tip-search').value.trim());
  const category = main.querySelector('#tip-category').value;
  const scope = main.querySelector('#tip-filters').dataset.stop;
  const matches = tips.filter(tip => (!scope || tip.stop === scope) &&
    (!category || tip.category === category) &&
    searchable([tip.name, tip.area, tip.category, tip.text].join(' ')).includes(query));
  main.querySelector('#tip-count').textContent = matches.length === 1 ? '1 Eintrag' : matches.length + ' Einträge';
  main.querySelector('#tip-results').innerHTML = matches.length ? tipGroups(matches) :
    '<div class="panel empty"><h2>Keine passenden Tipps</h2><p>Versuche einen anderen Suchbegriff oder wähle alle Kategorien.</p><button class="action secondary" data-clear-tips>Filter zurücksetzen</button></div>';
}
function tipsPage(stop) {
  const scope = stop ? tips.filter(tip => tip.stop === stop.id) : tips;
  const categories = [...new Set(scope.map(tip => tip.category))];
  return `<div class="wrap page tips-page">
    ${stop ? `<a class="back" href="#tipps">${icon('back')} Alle Orte und Tipps</a>` : ''}
    ${heading(stop ? esc(stop.name) : 'Südafrika', 'Orte und Tipps', 'Eure Reiseideen und Fundstücke aus der Instagram-Sammlung. Mit dem Lesezeichen speicherst du deine Favoriten.')}
    <div class="tip-filters" id="tip-filters" data-stop="${esc(stop ? stop.id : '')}">
      <label>Suche<input type="search" class="select" id="tip-search" placeholder="Ort oder Stichwort" autocomplete="off"></label>
      <label>Kategorie<select class="select" id="tip-category"><option value="">Alle Kategorien</option>
        ${categories.map(category => `<option value="${esc(category)}">${esc(category)}</option>`).join('')}</select></label>
    </div>
    <p id="tip-count" role="status" aria-live="polite"></p><div id="tip-results"></div></div>`;
}
function stayLink(stop) {
  const stay = stop.stay;
  const label = stay.provider === 'Airbnb' ? 'Auf Airbnb ansehen' : 'Zur Lodge';
  return `<a class="link stay-link" href="${esc(stay.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(stay.name)} bei ${esc(stay.provider)} ansehen">${label} ${icon('external')}</a>`;
}
function stayPhoto(stop) {
  const {name, url, image, imageAlt} = stop.stay;
  return `<a class="stay-photo" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(name)} beim Anbieter ansehen">
    <span class="photo-fallback" aria-hidden="true">Foto beim Anbieter ansehen ${icon('external')}</span>
    <img class="stay-image" src="${esc(image)}" alt="${esc(imageAlt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">
  </a>`;
}
function stayDetails(stop) {
  const stay = stop.stay;
  if (!stay.statusLabel) return '';
  const dateLabel = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return '';
    return new Intl.DateTimeFormat('de-DE', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'}).format(new Date(value + 'T12:00:00Z'));
  };
  const status = ['confirmed', 'requested', 'planned'].includes(stay.status) ? stay.status : 'neutral';
  const dates = stay.startDate && stay.endDate ? dateLabel(stay.startDate) + ' bis ' + dateLabel(stay.endDate) : '';
  const times = [
    stay.checkIn ? 'Check-in ab ' + stay.checkIn + ' Uhr' : 'Check-in noch abgleichen',
    stay.checkOut ? 'Check-out bis ' + stay.checkOut + ' Uhr' : 'Check-out noch abgleichen'
  ].join(' · ');
  return `<div class="stay-details"><span class="pill ${status}">${esc(stay.statusLabel)}</span>
    ${dates ? `<p class="stay-dates">${esc(dates)}</p>` : ''}<p>${esc(times)}</p>
    ${stay.bookingInfo ? `<p>${esc(stay.bookingInfo)}</p>` : ''}
    ${stay.statusAsOf ? `<p class="stay-evidence">Belegstand: ${esc(dateLabel(stay.statusAsOf))}</p>` : ''}</div>`;
}
function staySection(stop) {
  return `<section class="stay-section"><div class="mini">Unterkunft</div><h3>${esc(stop.stay.name)}</h3>${stayPhoto(stop)}${stayDetails(stop)}${stayLink(stop)}</section>`;
}
function accommodations() {
  return `<div class="wrap page stays-page">${heading('Von West nach Ost', 'Unterkünfte entlang der Route', 'Vom Studio am Tafelberg bis zur Lodge bei Addo.')}
    <ol class="stay-list grid">${stops.map(stop => `<li>${stayPhoto(stop)}<div class="stay-copy">
      <a class="stay-place" href="${stopLink(stop)}"><span class="map-index">${step(stop)}</span>${esc(stop.name)}</a>
      <h2>${esc(stop.stay.name)}</h2>${stayDetails(stop)}${stayLink(stop)}</div></li>`).join('')}</ol></div>`;
}
function itineraryList(linkTo) {
  return `<div class="map-list">${stops.map(stop => `<a href="${linkTo(stop)}"><span class="map-index">${step(stop)}</span><span><strong>${esc(stop.name)}</strong><small>${esc(stop.region)}</small></span>${icon('right')}</a>`).join('')}</div>`;
}
function applySlide(index) {
  slideIndex = (index + slides.length) % slides.length;
  const slide = slides[slideIndex];
  const image = main.querySelector('.hero-photo');
  image.src = photo(slide.photo);
  image.alt = slide.alt;
  image.style.objectPosition = slide.position;
  main.querySelector('.slide-caption').innerHTML = icon('pin') + esc(slide.label);
}
function filterCards() {
  main.querySelector('.filters').innerHTML = ['', ...themes].map(theme => {
    const total = theme ? stops.filter(stop => stop.category === theme).length : stops.length;
    return `<button data-theme="${esc(theme)}" aria-pressed="${filter === theme}" class="${filter === theme ? 'active' : ''}">${esc(theme || 'Alle')} <span class="filter-num">${total}</span></button>`;
  }).join('');
  main.querySelector('#cards').innerHTML = stops.filter(stop => !filter || stop.category === filter).map(card).join('');
}
function overview() {
  main.innerHTML = `<section class="hero"><img class="hero-photo" alt=""><div class="hero-shade"></div>
    <div class="wrap hero-inner"><div class="kicker">Südafrika</div><h1>Kapstadt <em>&amp;</em><br>Garden Route</h1>
    <p class="hero-copy">Vom Tafelberg entlang der Küste bis zu den Elefanten in Addo.</p>
    <div class="hero-meta"><span>${icon('route')}${stops.length} Etappen</span><span>${icon('pin')}${activityList.length} Ausflugsideen</span><a href="#kalender">Zum Reisekalender</a><a href="#tipps">Orte und Tipps</a></div>
    <div class="slide-control"><span class="slide-caption" aria-live="polite"></span><div class="slide-buttons"><button class="round-button" data-slide="-1" aria-label="Vorheriges Reisefoto">${icon('left')}</button>
    <button class="round-button" data-slide="1" aria-label="Nächstes Reisefoto">${icon('right')}</button></div></div></div></section>
    <section class="route-band" aria-label="Routenverlauf"><div class="wrap route-inside"><a class="route-label" href="#karte">${icon('route')} Die Route</a>
    <div class="route-scroll"><div class="route-stops">${stops.map(stop => `<a href="${stopLink(stop)}"><span class="route-dot" aria-hidden="true"></span>${esc(stop.name)}</a>`).join('')}</div></div></div></section>
    <div class="wrap section-main"><div class="section-head"><div><div class="kicker">Von West nach Ost</div><h2>Die Reiseetappen</h2></div>
    <div class="filters" role="group" aria-label="Etappen nach Thema filtern"></div></div><div class="grid" id="cards"></div></div>`;
  applySlide(slideIndex);
  filterCards();
}
function detail(stop) {
  const index = stops.indexOf(stop);
  const ideas = activityList.filter(item => item.stop === stop);
  const localTips = tips.filter(tip => tip.stop === stop.id).sort((a, b) => Number(Boolean(b.userIdea)) - Number(Boolean(a.userIdea)));
  return `<div class="wrap page"><a class="back" href="#uebersicht">${icon('back')} Alle Reiseetappen</a>
    <section class="detail-hero"><img data-place="${stop.id}" src="${photo(stop.photo)}" alt="${esc(stop.alt)}"><div class="detail-shade"></div>${bookmark(stop.id, stop.name)}
    <div class="detail-inner"><div class="kicker">Etappe ${step(stop)} von ${stops.length}</div><h1>${esc(stop.name)}</h1>
    <div class="hero-meta"><span>${icon('pin')}${esc(stop.region)}</span><span>${icon('route')}${esc(stop.category)}</span></div></div></section>
    ${window.TripRouteMaps?.forStage(stop.id, {title: 'Eure Routen bei ' + stop.name}) || ''}
    ${window.TripDayPlans?.teaser(stop) || ''}
    ${window.TripCalendar?.renderStageLinks(stop.id) || ''}
    <div class="columns"><section class="panel"><h2>Ausflüge in der Umgebung</h2>${ideas.map(item => activityItem(item)).join('')}</section>
    <aside class="panel"><div class="kicker">Zur Etappe</div><h3>${esc(stop.name)}</h3><p>${esc(stop.detail)}</p>${sharedDayPlanLink(stop)}<a class="link" href="${planLink(stop)}">Im Reiseplan ansehen ${icon('arrow')}</a>${staySection(stop)}</aside></div>
    ${localTips.length ? `<section class="stop-tips"><div class="section-head"><h2 class="subhead">Orte und Tipps zur Etappe</h2>
      <a class="link" href="#tipps/${esc(stop.id)}">Alle Tipps zur Etappe (${localTips.length}) ${icon('arrow')}</a></div>
      <div class="grid tip-grid">${localTips.slice(0, 3).map(tipCard).join('')}</div></section>` : ''}
    <div class="detail-nav">${index ? `<a class="link" href="${stopLink(stops[index - 1])}">${icon('back')}${esc(stops[index - 1].name)}</a>` : '<span></span>'}
    ${index + 1 < stops.length ? `<a class="link" href="${stopLink(stops[index + 1])}">${esc(stops[index + 1].name)} ${icon('arrow')}</a>` : '<a class="link" href="#karte">Zur Reisekarte '+icon('arrow')+'</a>'}</div></div>`;
}
function routePlan(stop) {
  const ideas = activityList.filter(item => item.stop === stop);
  const index = stops.indexOf(stop);
  return `<div class="wrap page">${heading('Von West nach Ost', 'Der Reiseplan', 'Wähle einen Ort für einen Blick auf die nächste Etappe und mögliche Unternehmungen.')}
    <div class="plan-calendar-link"><a class="action" href="#kalender">Dezember im Kalender ansehen</a><p>Alle Etappen nach Datum und Platz für eure Ideen.</p></div>
    <div class="month-layout"><section class="panel"><h2>Etappe wählen</h2>${itineraryList(planLink)}</section><section class="panel day-panel" id="plan-stop">
    <img class="day-image" src="${photo(stop.photo)}" data-place="${stop.id}" alt="${esc(stop.alt)}"><div class="day-content"><div class="mini">Etappe ${step(stop)}</div>
    <h2>${esc(stop.name)}</h2><p>${esc(stop.detail)}</p>${window.TripRouteMaps?.forStage(stop.id, {compact: true, title: 'Anfahrt und Ausflüge'}) || ''}${window.TripDayPlans?.teaser(stop) || ''}${window.TripCalendar?.renderStageLinks(stop.id) || ''}${sharedDayPlanLink(stop)}${ideas.slice(0, 1).map(item => activityItem(item)).join('')}<a class="link" href="${stopLink(stop)}">Alle Ideen für diese Etappe ${icon('arrow')}</a>
    ${staySection(stop)}<div class="day-foot">${index ? `<a class="action secondary" href="${planLink(stops[index - 1])}">${icon('left')} Zurück</a>` : '<span></span>'}
    ${index + 1 < stops.length ? `<a class="action" href="${planLink(stops[index + 1])}">Nächste Etappe ${icon('right')}</a>` : '<a class="action" href="#karte">Zur Reisekarte</a>'}</div></div></section></div></div>`;
}
function excursions() {
  return `<div class="wrap page">${heading('Unterwegs in Südafrika', 'Ausflüge entlang der Route', 'Wanderwege, Naturerlebnisse und Kultur von der Kapregion bis ins Ostkap.')}
    ${stops.map(stop => `<section class="excursion-group"><div class="mini">Etappe ${step(stop)}</div>
      <h2 class="subhead"><a href="${stopLink(stop)}">${esc(stop.name)}</a></h2>
      <div class="grid activity-grid">${activityList.filter(item => item.stop === stop).map(item => activityItem(item)).join('')}</div></section>`).join('')}</div>`;
}
function mapView() {
  const routes = window.TRIP_ROUTES?.routes || {};
  const dayRoutes = Object.values(routes).filter(route => route.kind === 'day');
  const routeIdeas = [...activityList.filter(item => item.userIdea).map(item => ({name: item.title, area: item.area || item.stop.name, stop: item.stop.id, url: item.mapUrl || (item.mapQuery ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(item.mapQuery) : item.url)})), ...tips.filter(item => item.userIdea).map(item => ({name: item.name, area: item.area, stop: item.stop, url: item.mapUrl || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(item.mapQuery)}))];
  return `<div class="wrap page map-page">${heading('Eure Reise', 'Die Reisekarte', 'Wählt eine Route. Öffnet die große Karte zum Verschieben oder startet Google Maps.')}
    ${window.TripRouteMaps?.render({routeIds: Object.keys(routes), overview: true, title: 'Von Kapstadt bis Addo'}) || '<p>Die Routenkarte konnte nicht geladen werden. Die Etappenseiten und Google-Maps-Links bleiben erreichbar.</p>'}
    <details class="map-directory"><summary>Etappen und Tagespläne ansehen</summary><div class="map-directory__body"><section><h2>Die Etappen</h2>${itineraryList(stopLink)}<a class="link map-calendar-link" href="#kalender">Etappen im Kalender</a></section>
    ${dayRoutes.length ? `<section class="route-ideas"><h2 class="subhead">Tagesrouten</h2><div class="grid tip-grid">${dayRoutes.map(route => `<article class="tip-card"><div class="mini">${esc((route.date || '').split('-').reverse().join('.'))}</div><h3>${esc(route.title)}</h3><p class="tip-description">${esc(route.description || route.note || '')}</p><div class="tip-links"><a class="link" href="#route/${esc(route.id)}">Route auf der Karte ${icon('route')}</a><a class="link" href="${esc(routePlanDestination(route))}">Zeiten und Tagesplan ${icon('arrow')}</a></div></article>`).join('')}</div></section>` : ''}
    </div></details>
    ${routeIdeas.length ? `<details class="map-directory"><summary>Weitere Orte und Ideen</summary><div class="map-directory__body"><div class="grid tip-grid">${stops.map(stop => {
      const items = routeIdeas.filter(item => item.stop === stop.id);
      return items.length ? `<article class="tip-card"><h3><a href="${stopLink(stop)}">${esc(stop.name)}</a></h3><ul>${items.map(item => `<li><a class="link" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(item.name)} ${icon('pin')}</a><span>${esc(item.area)}</span></li>`).join('')}</ul></article>` : '';
    }).join('')}</div></div></details>` : ''}</div>`;
}
function routeDetail(id) {
  const route = window.TRIP_ROUTES?.routes?.[id];
  if (!route) return `<div class="wrap page">${heading('Unterwegs', 'Route nicht gefunden', 'Wählt eine der Etappen oder Ausflugsrouten auf der Reisekarte.')}<a class="action" href="#karte">Zur Reisekarte</a></div>`;
  const activity = activityList.find(item => item.key === route.activityKey || route.activityKeys?.includes(item.key));
  const stop = activity?.stop || stops.find(item => (route.stopIds || []).includes(item.id));
  const backUrl = stop ? stopLink(stop) : '#karte';
  const backLabel = stop ? 'Zur Etappe ' + stop.name : 'Zur Reisekarte';
  const planUrl = routePlanDestination(route);
  return `<div class="wrap page route-detail-page"><a class="back" href="${esc(backUrl)}">${icon('back')}${esc(backLabel)}</a>
    ${heading('Eure Fahrtroute', esc(route.title), 'Karte groß öffnen oder direkt die Navigation starten.')}
    ${window.TripRouteMaps?.render({routeIds: [id], title: 'Eure Fahrtroute'}) || ''}
    ${activity ? `<section class="panel"><h2>Zum Ausflug</h2><p>${esc(activity.detail)}</p><a class="link" href="${esc(activity.url)}" target="_blank" rel="noopener noreferrer">${esc(activity.label)} ${icon('external')}</a></section>` : ''}
    <div class="page-actions">${planUrl ? `<a class="action" href="${esc(planUrl)}">Zum Tagesplan ${icon('arrow')}</a>` : ''}<a class="action secondary" href="#karte">Alle Routen ansehen ${icon('map')}</a></div></div>`;
}
function savedPage() {
  const places = stops.filter(stop => saved.has(stop.id));
  const ideas = activityList.filter(item => saved.has(item.key));
  const savedTips = tips.filter(tip => saved.has(tip.key));
  return `<div class="wrap page">${heading('Reiseplanung', 'Deine Merkliste', 'Gemerkte Etappen, Ausflüge und Reisetipps findest du in diesem Browser wieder.')}
    ${!saved.size ? `<section class="panel empty">${icon('bookmark')}<h2>Noch keine Einträge</h2><p>Tippe bei einem Ort, Ausflug oder Reisetipp auf das Lesezeichen.</p><div class="empty-actions"><a class="action" href="#tipps">Orte und Tipps entdecken ${icon('arrow')}</a><a class="action secondary" href="#uebersicht">Etappen ansehen</a></div></section>` : ''}
    ${places.length ? `<h2 class="subhead">Etappen</h2><div class="grid">${places.map(card).join('')}</div>` : ''}
    ${ideas.length ? `<section class="panel saved-activities"><h2>Ausflüge</h2>${ideas.map(item => activityItem(item, true)).join('')}</section>` : ''}
    ${savedTips.length ? `<section class="saved-tips"><h2 class="subhead">Orte und Tipps</h2><div class="grid tip-grid">${savedTips.map(tipCard).join('')}</div></section>` : ''}</div>`;
}
function render(moveFocus = false) {
  window.TripRouteMaps?.dispose(main);
  const [route, place] = location.hash.slice(1).split('/');
  const stop = stops.find(item => item.id === place);
  let title = 'Kapstadt & Garden Route';
  let active = route || 'uebersicht';
  if (route === 'etappe' && stop) { main.innerHTML = detail(stop); title = stop.name; active = 'uebersicht'; }
  else if (route === 'reiseplan') { main.innerHTML = routePlan(stop || stops[0]); title = 'Reiseplan'; }
  else if (route === 'kalender' && window.TripCalendar) { main.innerHTML = window.TripCalendar.render(place); title = 'Reisekalender'; }
  else if (route === 'tagesplan' && window.TripDayPlans) { main.innerHTML = window.TripDayPlans.render(place); title = 'Tagesplan'; active = 'reiseplan'; }
  else if (route === 'ausfluege') { main.innerHTML = excursions(); title = 'Ausflüge'; }
  else if (route === 'tipps') { main.innerHTML = tipsPage(stop); filterTips(); title = 'Orte und Tipps'; }
  else if (route === 'unterkuenfte') { main.innerHTML = accommodations(); title = 'Unterkünfte'; }
  else if (route === 'karte') { main.innerHTML = mapView(); title = 'Reisekarte'; }
  else if (route === 'route') { main.innerHTML = routeDetail(place); title = window.TRIP_ROUTES?.routes?.[place]?.title || 'Fahrtroute'; active = 'karte'; }
  else if (route === 'merkliste') { main.innerHTML = savedPage(); title = 'Merkliste'; }
  else { overview(); active = 'uebersicht'; }
  document.title = title + ' | Reisestudio';
  for (const link of document.querySelectorAll('.navigation a,.saved-nav')) {
    const current = link.hash === '#' + active;
    link.classList.toggle('active', current);
    if (current) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  }
  const activeNav = document.querySelector('.navigation a[aria-current="page"]');
  if (activeNav) {
    const navigation = activeNav.parentElement;
    if (navigation.scrollWidth > navigation.clientWidth) {
      const position = activeNav.getBoundingClientRect().left - navigation.getBoundingClientRect().left + navigation.scrollLeft;
      navigation.scrollLeft = Math.max(0, position - (navigation.clientWidth - activeNav.offsetWidth) / 2);
    }
  }
  if (route === 'reiseplan') {
    const current = main.querySelector('.map-list a[href="'+planLink(stop || stops[0])+'"]');
    current.setAttribute('aria-current', 'step');
    current.querySelector('.map-index').style.cssText = 'background:var(--ink);color:white';
  }
  refreshSaved();
  window.TripRouteMaps?.mount(main);
  if (moveFocus) {
    const plan = route === 'reiseplan' && place && matchMedia('(max-width:750px)').matches ? document.querySelector('#plan-stop') : null;
    const target = plan || main;
    target.tabIndex = -1;
    target.focus({preventScroll: true});
    if (plan) plan.scrollIntoView({block: 'start'}); else window.scrollTo(0, 0);
  }
}
main.addEventListener('error', event => {
  if (event.target.matches?.('.stay-image, .activity-image')) event.target.hidden = true;
}, true);
main.addEventListener('input', event => {
  if (event.target.id === 'tip-search') filterTips();
});
main.addEventListener('change', event => {
  if (window.TripCalendar?.handleChange(event)) return;
  if (event.target.id === 'tip-category') filterTips();
});
main.addEventListener('click', event => {
  if (window.TripCalendar?.handleClick(event)) return;
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-clear-tips')) {
    const search = main.querySelector('#tip-search');
    search.value = '';
    main.querySelector('#tip-category').value = '';
    filterTips();
    search.focus();
    return;
  }
  if (button.hasAttribute('data-save')) { toggleSave(button.dataset.save); return; }
  if (button.hasAttribute('data-slide')) { applySlide(slideIndex + Number(button.dataset.slide)); return; }
  if (button.hasAttribute('data-theme')) {
    filter = button.dataset.theme;
    filterCards();
    [...main.querySelectorAll('[data-theme]')].find(item => item.dataset.theme === filter).focus({preventScroll: true});
  }
});
window.addEventListener('hashchange', () => render(true));
window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) {
    loadSelection();
    if (location.hash === '#merkliste') render(); else refreshSaved();
  }
});
document.querySelector('.skip').addEventListener('click', event => { event.preventDefault(); main.focus(); });
document.querySelector('#saved-icon').innerHTML = icon('bookmark');
loadSelection();
render();



