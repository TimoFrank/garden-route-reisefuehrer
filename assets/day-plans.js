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
    return `<section class="dayplan-teaser" aria-label="${escape(plan.title)}"><div class="dayplan-teaser-heading"><div><p class="mini">${escape(plan.archived ? "Zurückgestellt, ohne neuen Termin" : dateLabel(plan.date))}</p><h2>${escape(plan.title)}</h2></div><a class="action" href="${link(plan)}">Tagesplan ansehen <span aria-hidden="true">→</span></a></div>${facts(plan)}${routeLinks(plan, true)}</section>`;
  }
  function calendarNote(date) {
    const entry = plans().find(item => !item.plan.archived && item.plan.date === date);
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
      <header class="dayplan-heading"><div class="kicker">${escape(plan.archived ? "Frühere Planung, derzeit zurückgestellt" : dateLabel(plan.date))}</div><h1>${escape(plan.title)}</h1><p>${escape(plan.intro)}</p>${facts(plan)}</header>
      ${plan.archived ? (window.TripRouteMaps?.render({routeIds: Object.values(window.TRIP_ROUTES?.routes || {}).filter(route => route.planId === plan.id).map(route => route.id), title: 'De Hoop als offene Alternative'}) || '') : (window.TripRouteMaps?.forDay(plan.date) || '')}
      <section class="dayplan-section" aria-labelledby="dayplan-routes-title"><h2 id="dayplan-routes-title">Eure Fahrtrouten</h2>${routeLinks(plan)}</section>
      <section class="dayplan-section dayplan-schedule-section" aria-labelledby="dayplan-schedule-title"><div class="dayplan-section-heading"><h2 id="dayplan-schedule-title">${plan.archived ? "Ursprünglicher Ablauf, derzeit nicht eingeplant" : "So läuft der Tag"}</h2><span class="dayplan-timezone">Alle Zeiten sind Ortszeit</span></div><ol class="dayplan-schedule">${(plan.schedule || []).map(item =>
        `<li><span class="dayplan-time">${escape(item.time)}</span><div><h3>${escape(item.title)}</h3>${item.detail ? `<p>${escape(item.detail)}</p>` : ''}</div></li>`
      ).join('')}</ol></section>
      ${(plan.options || []).length ? `<section class="dayplan-section" aria-labelledby="dayplan-options-title"><h2 id="dayplan-options-title">Geführt oder auf eigene Faust?</h2><div class="dayplan-options">${plan.options.map(option =>
        `<article class="dayplan-option"><h3>${escape(option.title)}</h3><p>${escape(option.text)}</p>${option.cost ? `<p class="dayplan-option-cost">${escape(option.cost)}</p>` : ''}${option.availability ? `<p class="dayplan-option-availability">${escape(option.availability)}</p>` : ''}</article>`
      ).join('')}</div></section>` : ''}
      <div class="dayplan-details">${(plan.sections || []).map(section => `<section class="dayplan-section"><h2>${escape(section.title)}</h2>${(section.paragraphs || []).map(paragraph => `<p>${escape(paragraph)}</p>`).join('')}</section>`).join('')}</div>
      ${(plan.sources || []).length ? `<section class="dayplan-section dayplan-sources" aria-labelledby="dayplan-sources-title"><h2 id="dayplan-sources-title">Quellen und weitere Informationen</h2><ul>${plan.sources.map(source => `<li><a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer">${escape(source.label)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul></section>` : ''}
      <div class="dayplan-footer-actions"><a class="action secondary" href="#kalender/${escape(plan.date)}">${plan.archived ? "Zum aktuellen Tagesplan" : "Im Reisekalender ansehen"}</a><a class="link" href="#etappe/${escape(stop.id)}">Zur Etappe ${escape(stop.name)} <span aria-hidden="true">→</span></a></div>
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
      {src: 'https://www.visitknysna.co.za/wp-content/uploads/2022/11/Gerickes-Point-Tidal-Pools-Small-1024x684.jpg', alt: 'Gezeitenbecken zwischen den Felsen am Gericke’s Point', caption: 'Gericke’s Point bei Niedrigwasser', credit: 'Visit Knysna', creditUrl: 'https://www.visitknysna.co.za/explore/for-the-family/explore-the-magnificent-rock-pools-at-gerickes-point/'},
      {src: 'https://static.wixstatic.com/media/2c8932_7605c5e43a2441babd21d80b5f85df89~mv2.jpg', alt: 'Gartenrestaurant The Girls on the Square am Abend mit Lichterketten und Palmen', caption: 'Abendessen im Garten bei The Girls', credit: 'The Girls on the Square', creditUrl: 'https://www.thegirls.co.za/about'},
      {src: 'https://static.wixstatic.com/media/2c8932_9d119c5874d4465d9664d3ddf025c4b3~mv2.jpg', alt: 'Garnelen mit Blattsalat und Gurke aus der Fotogalerie von The Girls on the Square', caption: 'Ein Gericht aus der Restaurantgalerie', credit: 'The Girls on the Square', creditUrl: 'https://www.thegirls.co.za/'}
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
      {title: 'Eden Adventures', status: 'Noch anzufragen', detail: 'Doppelkanu für den 16. Dezember ab 08:00 Uhr. Feiertagsöffnung, Verfügbarkeit, Gesamtpreis und komplette flussaufwärtige Wasserfallroute bestätigen lassen. Kontakt per E-Mail an info@eden.co.za oder telefonisch. Auf der offiziellen Website wurde kein Online-Checkout gefunden.', url: 'mailto:info@eden.co.za?subject=Canoe%20enquiry%20for%2016%20December%202026', label: 'Anfrage per E-Mail', phone: '+27 44 877 0179', hours: 'Regulär laut Unternehmensprofil täglich 08:00 bis 17:00 Uhr. Feiertag nicht gesondert bestätigt.'},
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
      {label: 'Eden: E-Mail, Telefon und Anfahrt', url: 'https://eden.co.za/make-a-reservation/'},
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


window.TRIP_DAY_PLANS = Object.assign(window.TRIP_DAY_PLANS || {}, {
  "2026-12-13": {
    "id": "pearly-options-2026-12-13",
    "date": "2026-12-13",
    "title": "Pearly Beach: ein freier Tag für eure Auswahl",
    "summary": "Shark Cage Diving mit Afrikanos oder ein Landtag mit Klipgat und Dünen. Die Entscheidung ist offen.",
    "status": "Optionen, noch nicht gebucht",
    "checkedAt": "2026-12-11",
    "notes": [
      "Der Horse Trail ist auf Montag, 14. Dezember, um 11:00 Uhr verschoben.",
      "Ein Haupterlebnis wählen. Die Shark-Cage-Treffzeit steht erst nach Anbieterbestätigung fest. Einen zweiten festen Tourtermin deshalb nicht eng anschließen."
    ],
    "route": {
      "label": "Mögliche Sonntagsrunde in Google Maps",
      "url": "https://www.google.com/maps/dir/?api=1&origin=Pearly+Beach%2C+South+Africa&destination=Pearly+Beach%2C+South+Africa&waypoints=Kleinbaai%2C+South+Africa%7CAfrikanos+Restaurant%2C+Gansbaai%2C+South+Africa%7CDe+Kelders%2C+South+Africa&travelmode=driving",
      "note": "Optionale Runde über Kleinbaai, Afrikanos und De Kelders. Nach der Entscheidung die nicht benötigten Stopps in Maps entfernen. Grob 30 bis 45 Minuten je Anfahrt aus Pearly Beach vorsehen."
    },
    "schedule": [
      {
        "time": "Vormittag offen",
        "title": "Option A: Shark Cage Diving",
        "detail": "Bei White Shark Projects oder Marine Dynamics einen frühen Termin anfragen. Vor Ort drei bis vier Stunden plus Anfahrt freihalten. Die tatsächliche Uhrzeit und Verfügbarkeit sind noch offen."
      },
      {
        "time": "Nach der Tour",
        "title": "Afrikanos",
        "detail": "Spätes Mittagessen und optional eine etwa 45-minütige Pond Tour. Tischzeit erst nach bestätigter Rückkehr planen."
      },
      {
        "time": "Nachmittag frei",
        "title": "Küstenblick oder Strandpause",
        "detail": "Kurzer oberer Küstenweg bei De Kelders oder zurück nach Pearly Beach. Keine feste spätnachmittägliche Höhlenrunde vorsehen."
      }
    ],
    "bookings": [
      {
        "title": "White Shark Projects",
        "status": "Entscheidung offen",
        "detail": "R2.900 pro internationalem Erwachsenen. Tourzeiten erst am Vortag bestätigt. Es gibt keine Garantie für eine bestimmte Haiart.",
        "url": "https://www.whitesharkprojects.co.za/shark-cage-dive-bookings/",
        "label": "Preise und Buchung prüfen"
      },
      {
        "title": "Marine Dynamics",
        "status": "Alternativer Hai-Anbieter",
        "detail": "R3.655 plus R150 Conservation Fee pro internationalem Erwachsenen. Kostenloser Besuch im Penguin & Seabird Sanctuary enthalten.",
        "url": "https://sharkwatchsa.com/rates-and-info/",
        "label": "Anbieter und Preise"
      },
      {
        "title": "Afrikanos",
        "status": "Noch nicht reserviert",
        "detail": "Restaurant sonntags ab 11:00 Uhr. Pond Tour R60 pro Erwachsenem, etwa 45 Minuten. Den Crocodile Dive für R550 würde ich als zusätzliche Aktivität niedriger priorisieren.",
        "url": "https://afrikanos.co.za/services/",
        "label": "Restaurant und Erlebnisse",
        "phone": "+27 82 220 3344"
      },
      {
        "title": "Fatbike durch die Dünen",
        "status": "Alternative zum Shark Cage Dive",
        "detail": "R1.400 pro Erwachsenen. Sommertermine regulär 09:00 bis 11:30 oder 16:00 bis 18:30 Uhr. Freie Plätze für Sonntag sind nicht bestätigt.",
        "url": "https://fatbiketours.co.za/the-dunes-tour/",
        "label": "Tour und Termine prüfen"
      }
    ],
    "alternative": {
      "title": "Option B: Klipgat, Afrikanos und optional Fatbike",
      "detail": "Für einen Tag an Land die Höhle am Vormittag prüfen, danach essen gehen. Der Nachmittag bleibt flexibel.",
      "schedule": [
        {
          "time": "Gegen 10:30",
          "title": "Klipgat Cave",
          "detail": "Etwa 60 bis 90 Minuten für Höhle und Aussicht vorsehen. Aktuelle Tide und Brandung vor Ort prüfen, Zugang über das De Kelders Gate."
        },
        {
          "time": "Gegen 13:00",
          "title": "Afrikanos",
          "detail": "Mittagessen und optional eine Pond Tour."
        },
        {
          "time": "16:00 bis 18:30",
          "title": "Fatbike oder Strandpause",
          "detail": "Die Dünenrunde nur nach bestätigter Buchung einplanen. Alternativ ohne weitere Reservierung den Strand genießen."
        }
      ]
    },
    "sources": [
      {
        "label": "Aktivitätenseite eurer Gastgeberin",
        "url": "https://www.saltedfynbosstaying.com/activities"
      },
      {
        "label": "White Shark Projects",
        "url": "https://www.whitesharkprojects.co.za/shark-cage-dive-bookings/"
      },
      {
        "label": "Marine Dynamics",
        "url": "https://sharkwatchsa.com/rates-and-info/"
      },
      {
        "label": "Afrikanos",
        "url": "https://afrikanos.co.za/services/"
      },
      {
        "label": "Walker Bay und Klipgat",
        "url": "https://www.capenature.co.za/reserves/walker-bay-nature-reserve"
      },
      {
        "label": "Fatbike Tours",
        "url": "https://fatbiketours.co.za/the-dunes-tour/"
      }
    ]
  },
  "2026-12-14": {
    "id": "horse-trail-swellendam-2026-12-14",
    "date": "2026-12-14",
    "title": "11:00 Uhr Horse Trail, danach Swellendam",
    "summary": "Montagvormittag reiten, anschließend Mittagspause und direkte Weiterfahrt. De Hoop ist zurückgestellt.",
    "status": "Horse Trail fest vereinbart",
    "checkedAt": "2026-12-11",
    "notes": [
      "Start um 11:00 Uhr laut eurer Terminbestätigung vom 11. Dezember. Die genaue Trailvariante und Endzeit sind noch zu prüfen.",
      "Der frühere Marine Walk um etwa 11:15 Uhr passt nicht mehr. Für De Hoop ist kein neuer Termin festgelegt."
    ],
    "route": {
      "label": "Nach dem Horse Trail nach Swellendam",
      "url": "https://www.google.com/maps/dir/?api=1&origin=Pearly+Beach+Horse+Trails%2C+South+Africa&destination=Swellendam%2C+South+Africa&travelmode=driving",
      "note": "Direkte Weiterfahrt ohne De-Hoop-Abstecher. Für Fahrt und kurze Stopps vorläufig zweieinhalb Stunden einplanen. Die genaue Ankunft hängt vom Rittende ab.",
      "links": [
        {
          "label": "Anfahrt zum Horse Trail",
          "url": "https://www.google.com/maps/dir/?api=1&origin=Pearly+Beach%2C+South+Africa&destination=Pearly+Beach+Horse+Trails%2C+South+Africa&travelmode=driving"
        },
        {
          "label": "Frühere De-Hoop-Recherche",
          "url": "https://timofrank.github.io/garden-route-reisefuehrer/#tagesplan/de-hoop-14-dezember"
        }
      ]
    },
    "schedule": [
      {
        "time": "Bis 10:00",
        "title": "Check-out und Gepäck",
        "detail": "Auschecken und das Gepäck vor dem Ritt organisieren."
      },
      {
        "time": "Gegen 10:30",
        "title": "Am vereinbarten Treffpunkt sein",
        "detail": "30 Minuten als Planungspuffer für Ankunft und Vorbereitung. Die verbindliche Treffzeit des Anbieters hat Vorrang."
      },
      {
        "time": "11:00",
        "title": "Pearly Beach Horse Trail",
        "detail": "Fest vereinbarter Start. Vorläufig bis etwa 14:00 Uhr Zeit für den Ritt freihalten. Das ist keine bestätigte Endzeit."
      },
      {
        "time": "Nach dem Ritt",
        "title": "Umziehen und Mittagspause",
        "detail": "Kurze flexible Pause einplanen. Bei späterem Tourende verschiebt sich die Abfahrt."
      },
      {
        "time": "Gegen 14:30",
        "title": "Direkt nach Swellendam fahren",
        "detail": "Den De-Hoop-Abstecher auslassen. Fahrzeit mit Pause als Schätzung etwa zweieinhalb Stunden."
      },
      {
        "time": "Gegen 17:00",
        "title": "Ankunft in Swellendam",
        "detail": "Einchecken und einen ruhigen Abend lassen. Die Ankunft ist eine Planungszeit."
      }
    ],
    "bookings": [
      {
        "title": "Pearly Beach Horse Trails",
        "status": "14. Dezember, 11:00 Uhr bestätigt",
        "detail": "Genauen Treffpunkt, Ankunftszeit und Dauer aus der Anbieterbestätigung beachten.",
        "url": "https://pbhorsetrails.co.za/trails/#premium-beach-trail",
        "label": "Pearly Beach Horse Trails"
      }
    ],
    "sources": [
      {
        "label": "Pearly Beach Horse Trails",
        "url": "https://pbhorsetrails.co.za/trails/#premium-beach-trail"
      }
    ]
  },
  "2026-12-15": {
    "id": "human-origins-2026-12-15",
    "date": "2026-12-15",
    "title": "Vorschlag: Point of Human Origins auf dem Weg nach Wilderness",
    "summary": "Höhlenführung in Mossel Bay, danach Blue Shed Coffee. Der Tourtermin ist noch offen.",
    "status": "Vorschlag, noch nicht gebucht",
    "checkedAt": "2026-12-11",
    "notes": [
      "11:00 Uhr ist die empfohlene Anfragezeit. Alternativ passt 13:00 Uhr. Beide Uhrzeiten sind reguläre Slots, keine bestätigten freien Plätze.",
      "Für den Einlass ins Pinnacle Point Estate vorab buchen. Etwa 200 Stufen je Richtung führen zur Höhle."
    ],
    "route": {
      "label": "Route über Pinnacle Point und Blue Shed",
      "url": "https://www.google.com/maps/dir/?api=1&origin=Swellendam%2C+South+Africa&destination=Wilderness%2C+South+Africa&waypoints=Point+of+Human+Origins+Pinnacle+Point+Estate%2C+Mossel+Bay%2C+South+Africa%7CThe+Blue+Shed+Coffee+Roastery%2C+Mossel+Bay%2C+South+Africa&travelmode=driving",
      "note": "Vorschlag entlang der ohnehin geplanten Etappe. Die Fahrzeiten enthalten Puffer und sind keine Live-Verkehrsprognose."
    },
    "schedule": [
      {
        "time": "08:15, Vorschlag",
        "title": "Abfahrt Swellendam",
        "detail": "Frühstück und Check-out vorher einplanen."
      },
      {
        "time": "Gegen 10:30",
        "title": "Pinnacle Point Estate",
        "detail": "Zeit für Einlass und den bestätigten Treffpunkt vorsehen."
      },
      {
        "time": "11:00 bis etwa 12:30",
        "title": "Point of Human Origins",
        "detail": "Gewünschter Termin für die 60- bis 90-minütige Höhlenführung. Noch anzufragen."
      },
      {
        "time": "Gegen 13:00",
        "title": "Blue Shed Coffee",
        "detail": "Optionaler Kaffee- oder Lunchstopp in Mossel Bay."
      },
      {
        "time": "Gegen 14:15",
        "title": "Weiterfahrt nach Wilderness",
        "detail": "Etwa eine Stunde mit Puffer bis Wilderness vorsehen. Die genaue Unterkunftsanfahrt zusätzlich prüfen."
      }
    ],
    "bookings": [
      {
        "title": "Point of Human Origins",
        "status": "Hohe Priorität, Termin anfragen",
        "detail": "R350 pro Erwachsenen. Regulär werktags 09:00, 11:00, 13:00 und 15:00 Uhr. Für den 15. Dezember 11:00 Uhr anfragen. Keine Plätze bestätigt.",
        "url": "https://www.humanorigin.co.za/contact/contact/",
        "label": "Tour anfragen",
        "phone": "+27 79 640 0004"
      },
      {
        "title": "Tour mit Dr. Peter Nilssen",
        "status": "Optionales Upgrade",
        "detail": "Die persönliche Höhlenführung dauert etwa zwei Stunden. Die ausführliche Tour mit Vortrag drei bis vier Stunden. Preis und Verfügbarkeit auf Anfrage. Nur als Hauptprogramm des Tages wählen.",
        "url": "https://www.humanorigin.co.za/activities/tours-with-dr-peter-nilssen/",
        "label": "Tourvarianten ansehen"
      }
    ],
    "sources": [
      {
        "label": "Dauer, Zeiten und Preise",
        "url": "https://www.humanorigin.co.za/activities/cave-visits/"
      },
      {
        "label": "Treffpunkt und Zufahrt",
        "url": "https://www.humanorigin.co.za/maps/find-us/"
      },
      {
        "label": "Blue Shed Coffee",
        "url": "https://www.blueshedroasters.co.za/"
      }
    ]
  },
  "2026-12-18": {
    "id": "prodive-2026-12-18",
    "date": "2026-12-18",
    "title": "Gebucht: 2 Tank Dive mit Riff und Robben",
    "summary": "07:00 Uhr Check-in bei Pro Dive, 08:00 Uhr Start der Reef & Seal Combo. Den Nachmittag locker lassen.",
    "status": "Gebucht",
    "checkedAt": "2026-12-11",
    "notes": [
      "Die Activitar-Bestätigung vom 10. Dezember wurde geprüft. 08:00 Uhr ist die Startzeit. Spätestens eine Stunde vorher am Tauchzentrum sein.",
      "Eine feste Rückkehrzeit steht nicht in der Bestätigung. Die Website nennt drei bis vier Stunden für das Erlebnis. Robberg deshalb als Option am 17. Dezember prüfen."
    ],
    "route": {
      "label": "Zum Treffpunkt bei Pro Dive",
      "url": "https://www.google.com/maps/dir/?api=1&origin=Plettenberg+Bay%2C+South+Africa&destination=Beacon+Island+Hotel%2C+Plettenberg+Bay%2C+South+Africa&travelmode=driving",
      "note": "Am Haupteingang außerhalb parken. Links vom Schlagbaum den Schildern folgen. Pro Dive liegt im Hotelkomplex neben den Volleyballplätzen."
    },
    "schedule": [
      {
        "time": "Spätestens 07:00",
        "title": "Check-in bei Pro Dive",
        "detail": "Anmelden, Ausrüstung anpassen und Einweisung erhalten. Brevet oder Logbuch mitbringen."
      },
      {
        "time": "08:00",
        "title": "Reef & Seal Combo",
        "detail": "Gebuchter Start für die zwei Tauchgänge. Reihenfolge und Plätze bestimmt die Basis nach den Bedingungen."
      },
      {
        "time": "Nach der Rückkehr",
        "title": "Duschen, essen und Pause",
        "detail": "Keine weitere feste Tour direkt anschließend planen. Die Endzeit ist nicht bestätigt."
      },
      {
        "time": "Nachmittag optional",
        "title": "Mungo Mill oder Strand",
        "detail": "Ein kurzer Besuch im Old Nick Village bleibt eine Option, wenn Zeit und Energie passen."
      }
    ],
    "bookings": [
      {
        "title": "Pro Dive Plettenberg Bay",
        "status": "Gebucht und bestätigt",
        "detail": "Freitag, 18. Dezember. Check-in 07:00 Uhr, Start 08:00 Uhr. Das Tauchzentrum bestätigt am Morgen die Durchführung nach Wetter und Seegang.",
        "url": "https://prodiveplettenbergbay.activitar.com/services/6311",
        "label": "Ablauf und Treffpunkt"
      }
    ],
    "sources": [
      {
        "label": "Pro Dive: Reef & Seal Combo",
        "url": "https://prodiveplettenbergbay.activitar.com/services/6311"
      },
      {
        "label": "Mungo Mill",
        "url": "https://mungo.co.za/about-us/our-mill/"
      }
    ]
  }
});
