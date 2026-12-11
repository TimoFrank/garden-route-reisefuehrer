(function () {
  'use strict';

  function escape(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }
  function plans() {
    return (window.GUIDE_STOPS || []).filter(stop => stop.dayPlan).map(stop => ({stop, plan: stop.dayPlan}));
  }
  function find(id) { return plans().find(entry => entry.plan.id === id); }
  function resolve(stop) { return stop && find(stop.dayPlan?.id || stop.dayPlanId); }
  function link(plan) { return '#tagesplan/' + encodeURIComponent(plan.id); }
  function dateLabel(date) {
    const parsed = new Date(date + 'T12:00:00Z');
    return Number.isNaN(parsed.getTime()) ? date : new Intl.DateTimeFormat('de-DE', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
    }).format(parsed);
  }
  function facts(plan) {
    return (plan.facts || []).length ? `<dl class="dayplan-facts">${plan.facts.map(fact =>
      `<div><dt>${escape(fact.label)}</dt><dd>${escape(fact.value)}</dd></div>`
    ).join('')}</dl>` : '';
  }
  function routeLinks(plan, compact = false) {
    return `<div class="${compact ? 'dayplan-route-buttons' : 'dayplan-routes'}">${(plan.routes || []).map(route => compact
      ? `<a class="action secondary" href="${escape(route.url)}" target="_blank" rel="noopener noreferrer">${escape(route.label)} <span aria-hidden="true">↗</span></a>`
      : `<article class="dayplan-route"><h3>${escape(route.label)}</h3>${route.detail ? `<p>${escape(route.detail)}</p>` : ''}<a class="action" href="${escape(route.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(route.label)} in Google Maps öffnen">Route in Google Maps öffnen <span aria-hidden="true">↗</span></a></article>`
    ).join('')}</div>`;
  }
  function teaser(stop) {
    const entry = resolve(stop);
    if (!entry) return '';
    const {plan} = entry;
    return `<section class="dayplan-teaser" aria-label="${escape(plan.title)}"><div class="dayplan-teaser-heading"><div><p class="mini">${escape(dateLabel(plan.date))}</p><h2>${escape(plan.title)}</h2></div><a class="action" href="${link(plan)}">Tagesplan ansehen <span aria-hidden="true">→</span></a></div>${facts(plan)}${routeLinks(plan, true)}</section>`;
  }
  function calendarNote(date) {
    const entry = plans().find(item => item.plan.date === date);
    if (!entry) return '';
    const {plan} = entry;
    const timings = (plan.facts || []).filter(fact => /abfahrt|ankunft/i.test(fact.label));
    return `<section class="dayplan-calendar-note" aria-label="Tagesplan für ${escape(dateLabel(date))}"><p class="mini">Vorgeschlagener Ablauf</p><h4>${escape(plan.title)}</h4>${timings.length ? `<p class="dayplan-calendar-times">${timings.map(fact => `<span>${escape(fact.label)} <strong>${escape(fact.value)}</strong></span>`).join('')}</p>` : ''}<a class="action" href="${link(plan)}">Tagesplan und Fahrtrouten <span aria-hidden="true">→</span></a></section>`;
  }
  function render(id) {
    const entry = find(id);
    if (!entry) return '<div class="wrap page"><section class="panel empty"><h1>Tagesplan nicht gefunden</h1><p>Wähle eine Etappe im Reiseplan.</p><a class="action" href="#reiseplan">Zum Reiseplan</a></section></div>';
    const {stop, plan} = entry;
    return `<div class="wrap page dayplan-page"><a class="back" href="#etappe/${escape(stop.id)}"><span aria-hidden="true">←</span> Zur Etappe ${escape(stop.name)}</a>
      <header class="dayplan-heading"><div class="kicker">${escape(dateLabel(plan.date))}</div><h1>${escape(plan.title)}</h1><p>${escape(plan.intro)}</p>${facts(plan)}</header>
      ${window.TripRouteMaps?.forDay(plan.date) || ''}
      <section class="dayplan-section" aria-labelledby="dayplan-routes-title"><h2 id="dayplan-routes-title">Eure Fahrtrouten</h2>${routeLinks(plan)}</section>
      <section class="dayplan-section dayplan-schedule-section" aria-labelledby="dayplan-schedule-title"><div class="dayplan-section-heading"><h2 id="dayplan-schedule-title">So läuft der Tag</h2><span class="dayplan-timezone">Alle Zeiten sind Ortszeit</span></div><ol class="dayplan-schedule">${(plan.schedule || []).map(item =>
        `<li><span class="dayplan-time">${escape(item.time)}</span><div><h3>${escape(item.title)}</h3>${item.detail ? `<p>${escape(item.detail)}</p>` : ''}</div></li>`
      ).join('')}</ol></section>
      ${(plan.options || []).length ? `<section class="dayplan-section" aria-labelledby="dayplan-options-title"><h2 id="dayplan-options-title">Geführt oder auf eigene Faust?</h2><div class="dayplan-options">${plan.options.map(option =>
        `<article class="dayplan-option"><h3>${escape(option.title)}</h3><p>${escape(option.text)}</p>${option.cost ? `<p class="dayplan-option-cost">${escape(option.cost)}</p>` : ''}${option.availability ? `<p class="dayplan-option-availability">${escape(option.availability)}</p>` : ''}</article>`
      ).join('')}</div></section>` : ''}
      <div class="dayplan-details">${(plan.sections || []).map(section => `<section class="dayplan-section"><h2>${escape(section.title)}</h2>${(section.paragraphs || []).map(paragraph => `<p>${escape(paragraph)}</p>`).join('')}</section>`).join('')}</div>
      ${(plan.sources || []).length ? `<section class="dayplan-section dayplan-sources" aria-labelledby="dayplan-sources-title"><h2 id="dayplan-sources-title">Quellen und weitere Informationen</h2><ul>${plan.sources.map(source => `<li><a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer">${escape(source.label)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul></section>` : ''}
      <div class="dayplan-footer-actions"><a class="action secondary" href="#kalender/${escape(plan.date)}">Im Reisekalender ansehen</a><a class="link" href="#etappe/${escape(stop.id)}">Zur Etappe ${escape(stop.name)} <span aria-hidden="true">→</span></a></div>
    </div>`;
  }
  window.TripDayPlans = {render, teaser, calendarNote};
}());

window.TRIP_DAY_PLANS = Object.assign(window.TRIP_DAY_PLANS || {}, {
  '2026-12-16': {
    id: 'wilderness-2026-12-16',
    date: '2026-12-16',
    title: 'Wilderness: Kanu, Wasserfall und Gezeitenbecken',
    summary: 'Morgens auf dem Touw River zum Wasserfall, mittags Picknick, nachmittags Gericke’s Point bei Ebbe und abends The Girls on the Square.',
    status: 'Geplant, noch nicht gebucht',
    checkedAt: '11. Dezember 2026',
    timezone: 'Alle Zeiten sind südafrikanische Ortszeit, SAST UTC+2.',
    holiday: 'Mittwoch, 16. Dezember 2026 · Day of Reconciliation',
    notes: [
      'Der Ablauf setzt eine bestätigte Kanuausgabe ab 08:00 Uhr und die Freigabe der gesamten Wasserfallroute voraus. Feiertagsöffnung und freie Boote sind noch offen.',
      'Fahrzeiten enthalten Planungspuffer und sind keine Live-Verkehrsprognosen. Bei Verzögerungen die Wasserfallpause verkürzen oder Gericke’s Point auslassen.'
    ],
    photos: [
      {src: 'https://eden.co.za/wp-content/uploads/2019/07/Canoe-River-600x377.jpg', alt: 'Ein Kanu auf dem Touw River zwischen bewaldeten Ufern', caption: 'Mit dem Kanu durch den Wald', credit: 'Eden Adventures', creditUrl: 'https://eden.co.za/services/'},
      {src: 'https://www.visitknysna.co.za/wp-content/uploads/2022/11/Gerickes-Point-Tidal-Pools-Small-1024x684.jpg', alt: 'Gezeitenbecken zwischen den Felsen am Gericke’s Point', caption: 'Gericke’s Point bei Niedrigwasser', credit: 'Visit Knysna', creditUrl: 'https://www.visitknysna.co.za/explore/for-the-family/explore-the-magnificent-rock-pools-at-gerickes-point/'}
    ],
    route: {
      label: 'Fahrtroute in Google Maps öffnen',
      url: 'https://www.google.com/maps/dir/?api=1&origin=Eden%20Adventures%2C%20Fairy%20Knowe%20Hotel%2C%20Wilderness%2C%20South%20Africa&destination=The%20Girls%20on%20the%20Square%2C%20Wilderness%2C%20South%20Africa&waypoints=Swartvlei%20Beach%2C%20Sedgefield%2C%20South%20Africa&travelmode=driving',
      note: 'Eden Adventures → Parkplatz Swartvlei Beach → The Girls on the Square. Gericke’s Point ist ab dem Strandparkplatz nur zu Fuß erreichbar. Die Pause in Wilderness vor dem Abendessen ist frei planbar.',
      links: [
        {label: 'Anfahrt zu Eden', url: 'https://www.google.com/maps/dir/?api=1&destination=Eden%20Adventures%20Fairy%20Knowe%20Hotel%20Wilderness%20South%20Africa&travelmode=driving'},
        {label: 'Zum Parkplatz Swartvlei Beach', url: 'https://www.google.com/maps/dir/?api=1&origin=Eden%20Adventures%20Fairy%20Knowe%20Hotel%20Wilderness%20South%20Africa&destination=Swartvlei%20Beach%20Sedgefield%20South%20Africa&travelmode=driving'},
        {label: 'Gericke’s Point auf der Karte', url: 'https://www.google.com/maps/search/?api=1&query=Gerickes%20Point%20Sedgefield%20South%20Africa'},
        {label: 'Zum Restaurant', url: 'https://www.google.com/maps/dir/?api=1&destination=The%20Girls%20on%20the%20Square%20Wilderness%20South%20Africa&travelmode=driving'}
      ]
    },
    schedule: [
      {time: '08:00 bis 08:20', title: 'Eden Adventures', detail: 'Am Fairy Knowe Hotel anmelden, Parkgebühren bezahlen und Einweisung erhalten. Der Anbieter liegt am Ende der Dumbleton Road auf dem Hotelgelände.'},
      {time: '08:20 bis 09:50', title: 'Kanu und Waldweg', detail: 'Flussaufwärts paddeln, am vorgesehenen Anlegeplatz aussteigen und zum Wasserfall gehen. Eden nennt je Richtung etwa 40 Minuten Paddeln und 40 Minuten Gehen.'},
      {time: '09:50 bis 10:35', title: 'Pause am Wasserfall', detail: 'Zeit für einen Snack, Fotos und den Wald. Ob Baden möglich ist, hängt von den aktuellen Bedingungen ab.'},
      {time: '10:35 bis 12:15', title: 'Zurück zu Eden', detail: 'Zum Kanu zurückwandern, zurückpaddeln und die Ausrüstung abgeben. Die Fünfstundenmiete lässt zusätzliche Reserve.'},
      {time: '12:15 bis 12:40', title: 'Picknick', detail: 'Mitgebrachtes Essen, umziehen und eine kurze Pause. Ein längerer Restaurantbesuch würde das anschließende Gezeitenfenster einengen.'},
      {time: '12:40 bis 13:15', title: 'Fahrt nach Swartvlei Beach', detail: 'Zum Strandparkplatz bei Sedgefield fahren. Rund 35 Minuten einschließlich kleinem Parkplatzpuffer einplanen.'},
      {time: '13:15 bis 14:00', title: 'Zu Fuß zu Gericke’s Point', detail: 'Vom Parkplatz am Strand zu den Felsen gehen. Der gesamte Hinweg und Rückweg beträgt ungefähr vier Kilometer.'},
      {time: '14:00 bis 14:30', title: 'Gezeitenbecken erkunden', detail: 'Niedrigwasser wird gegen 14:10 Uhr erwartet. Bei starker Brandung oder überspültem Zugang am Strand bleiben.'},
      {time: '14:30 bis 15:15', title: 'Rückweg zum Parkplatz', detail: 'Nach der kurzen Poolrunde zurückgehen. Das Zeitfenster ist eine Planung und keine garantierte sichere Zugangszeit.'},
      {time: 'Ab 15:15', title: 'Freie Zeit in Wilderness', detail: 'Zurückfahren und vor dem Abendessen Pause machen. Salinas ist eine spontane Alternative für ein spätes Essen mit Meerblick.'},
      {time: '18:30', title: 'The Girls on the Square', detail: 'Abendessen im Gartenrestaurant. Ein Tisch für zwei und die Feiertagsöffnung müssen noch bestätigt werden.'}
    ],
    costs: {
      note: 'Für zwei internationale Erwachsene ohne passende Wild Card oder bereits gültigen Tagespermit. Preise für die Saison vom 1. November 2026 bis 31. Oktober 2027.',
      rows: [
        {provider: 'Eden Adventures', hire: '650 Rand pro Doppelkanu für fünf Stunden', entry: '270 Rand pro Person, zusammen 540 Rand', total: '1.190 Rand für zwei'},
        {provider: 'SANParks Ebb-and-Flow', hire: 'Aktuellen Mietpreis bei der Rezeption erfragen', entry: '270 Rand pro Person, zusammen 540 Rand', total: '540 Rand zuzüglich Kanumiete'},
        {provider: 'Wanderung ohne Kanu', hire: 'Keine Kanumiete', entry: '270 Rand pro Person, zusammen 540 Rand', total: '540 Rand für zwei'},
        {provider: 'Gericke’s Point', hire: 'Keine Miete', entry: 'Kein Eintritt oder Permit', total: 'Kostenlos'}
      ],
      sources: [
        {label: 'Eden: aktuelle Preisliste', url: 'https://eden.co.za/services/'},
        {label: 'SANParks: Parkgebühren', url: 'https://www.sanparks.org/parks/garden-route/rates-entry-fees'}
      ]
    },
    tides: {
      summary: 'Niedrigwasser am 16. Dezember gegen 14:10 Uhr',
      note: 'Die Vorhersagen unterscheiden sich je nach Ort und Berechnung. Bei Hochwasser können Strandabschnitte den Rückweg abschneiden. Brandung, Wind und Zugang am Tag selbst prüfen.',
      rows: [
        {place: 'Gericke’s Point · Surf-Forecast', low: '14:08', highMorning: '07:50', highEvening: '20:00', url: 'https://www.surf-forecast.com/breaks/Gerickes-Point/tides/latest'},
        {place: 'Sedgefield · Tides4fishing', low: '14:15', highMorning: '08:08', highEvening: '20:12', url: 'https://tides4fishing.com/za/western-cape/sedgefield'}
      ]
    },
    bookings: [
      {title: 'Eden Adventures', status: 'Noch anzufragen', detail: 'Doppelkanu für den 16. Dezember ab 08:00 Uhr. Feiertagsöffnung, verfügbare Boote, flussaufwärtige Strecke bis zum Anlegeplatz und Wasserfallweg bestätigen lassen.', url: 'https://eden.co.za/make-a-reservation/', label: 'Kanu anfragen', phone: '+27 44 877 0179', hours: 'Regulär laut Unternehmensprofil täglich 08:00 bis 17:00 Uhr. Feiertag nicht gesondert bestätigt.'},
      {title: 'The Girls on the Square', status: 'Noch zu reservieren', detail: 'Tisch für zwei um 18:30 Uhr anfragen. Gartenrestaurant im Ortszentrum. Der Tisch ist bislang nicht gebucht.', url: 'https://wa.link/gtvzsc', label: 'Tisch per WhatsApp anfragen', phone: '+27 44 877 0445', hours: 'Regulär täglich 09:00 bis 22:30 Uhr. Feiertagsöffnung bestätigen lassen.'},
      {title: 'SANParks Ebb-and-Flow', status: 'Alternative', detail: 'Aktuelle Kanumiete, Ausgabezeit und Streckenfreigaben bei der Rezeption erfragen. Ein Preisvorteil gegenüber Eden ist nicht belegt.', url: 'https://www.sanparks.org/parks/garden-route/contact', label: 'SANParks kontaktieren', phone: '+27 44 877 1197', hours: 'Büro regulär 07:00 bis 17:30 Uhr. Die 24-Stunden-Rezeption bestätigt keine durchgehende Kanuausgabe.'},
      {title: 'Salinas Beach Restaurant', status: 'Spontane Restaurantalternative', detail: 'Meerblick, Fisch, Sushi und Salate. Nach Gericke’s Point gegen 15:45 oder 16:00 Uhr möglich. Normale Tische werden ohne Reservierung nach Ankunft vergeben. Wartezeit einplanen.', url: 'https://www.salinas.co.za/visit-us/', label: 'Salinas: Besuchsinformationen', phone: '+27 44 877 0001', hours: 'Regulär täglich 11:00 bis 21:30 Uhr. Keine ausdrückliche Feiertagsbestätigung gefunden.'}
    ],
    alternative: {
      title: 'Ohne Kanu zum Wasserfall',
      detail: 'Ab Ebb-and-Flow den Half-Collared und Giant Kingfisher Trail vollständig zu Fuß gehen. Ungefähr sieben Kilometer hin und zurück. SANParks nennt drei bis dreieinhalb Stunden Gehzeit.',
      schedule: [
        {time: '08:00', title: 'Permit und Start', detail: 'Bei Ebb-and-Flow den Tagespermit besorgen und die aktuelle Freigabe erfragen.'},
        {time: '08:15 bis etwa 12:00', title: 'Waldwanderung mit Wasserfallpause', detail: 'Für Hinweg, Rückweg und Pause insgesamt ungefähr vier Stunden einplanen.'},
        {time: 'Ab 12:00', title: 'Picknick und Gericke’s Point', detail: 'Ab Mittag gilt derselbe Ablauf wie beim Kanutag. Mit der Strandwanderung kommen insgesamt ungefähr elf Kilometer zu Fuß zusammen.'}
      ],
      cost: '540 Rand Parkeintritt für zwei internationale Erwachsene ohne passende Wild Card. Ersparnis gegenüber Eden: 650 Rand.',
      note: 'Auch diese Variante setzt einen offenen Wanderweg samt Ponton und Wasserfallabschnitt voraus. Bei erneuter Wegsperrung ist sie keine Ausweichroute.',
      url: 'https://www.sanparks.org/parks/garden-route/what-to-do/activities/hikes-walks-trails'
    },
    statusNotes: [
      {title: 'Wanderweg im Juli wieder geöffnet', detail: 'George Herald meldete am 8. Juli 2026 unter Berufung auf SANParks die Wiederöffnung des Half-Collared Kingfisher Trail. Das ist keine tagesaktuelle Freigabe der Kanustrecke.', url: 'https://www.georgeherald.com/News/Article/Local-News/popular-half-collared-kingfisher-trail-reopens-after-storm-closure-202607081107'},
      {title: 'Kanufahren im September wieder angeboten', detail: 'SANParks bewarb im September Fahrten auf dem Touw River Richtung Wilderness Beach. Eine aktuelle Freigabe der vollständigen flussaufwärtigen Wasserfallroute ist damit nicht bestätigt.', url: 'https://www.sanparks.org/news/activities-to-do-in-the-garden-route-national-park-during-the-2026-sa-national-parks-week-07-to-13-september-2026'}
    ],
    sources: [
      {label: 'Eden: Route und Preise', url: 'https://eden.co.za/services/'},
      {label: 'SANParks: Parkgebühren', url: 'https://www.sanparks.org/parks/garden-route/rates-entry-fees'},
      {label: 'SANParks: Wassersport', url: 'https://www.sanparks.org/parks/garden-route/what-to-do/activities/water-sports'},
      {label: 'SANParks: Wanderwege', url: 'https://www.sanparks.org/parks/garden-route/what-to-do/activities/hikes-walks-trails'},
      {label: 'Gericke’s Point: Gezeiten', url: 'https://www.surf-forecast.com/breaks/Gerickes-Point/tides/latest'},
      {label: 'Sedgefield: Gezeitenvergleich', url: 'https://tides4fishing.com/za/western-cape/sedgefield'},
      {label: 'Visit Knysna: Zugang und Gezeitenbecken', url: 'https://www.visitknysna.co.za/explore/for-the-family/explore-the-magnificent-rock-pools-at-gerickes-point/'},
      {label: 'The Girls: Öffnungszeiten und Reservierung', url: 'https://www.thegirls.co.za/contact'},
      {label: 'Salinas: Öffnungszeiten und Besuch', url: 'https://www.salinas.co.za/visit-us/'},
      {label: 'Südafrika: Feiertage 2026', url: 'https://www.gov.za/about-sa/public-holidays'},
      {label: 'Wilderness: Hintergrund und weitere Ausflüge', url: 'https://www.gardenroutestays.co.za/blog/things-to-do-in-wilderness/'}
    ]
  }
});
