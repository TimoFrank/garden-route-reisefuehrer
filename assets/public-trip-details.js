(function () {
  'use strict';

  const stops = window.GUIDE_STOPS || [];
  const plans = window.TRIP_DAY_PLANS = window.TRIP_DAY_PLANS || {};
  const timezone = 'Alle Zeiten sind südafrikanische Ortszeit, SAST UTC+2.';
  const stayEvidenceDate = '2026-12-01';
  const stayDetails = {
    'kapstadt': {
      startDate: '2026-12-03', endDate: '2026-12-07', status: 'confirmed',
      statusLabel: 'Bestätigt laut Belegstand', checkIn: '14:00', checkOut: '10:00',
      bookingInfo: 'Die Airbnb-Bestätigung war im Belegstand vom 1. Dezember vorhanden.'
    },
    'simons-town': {
      startDate: '2026-12-07', endDate: '2026-12-12', status: 'confirmed',
      statusLabel: 'Bestätigt laut Belegstand', checkIn: '14:00', checkOut: '10:00',
      bookingInfo: 'Die Airbnb-Bestätigung war im Belegstand vom 1. Dezember vorhanden.'
    },
    'pearly-beach': {
      startDate: '2026-12-12', endDate: '2026-12-14', status: 'confirmed',
      statusLabel: 'Bestätigt laut Belegstand', checkIn: '14:00', checkOut: '10:00',
      bookingInfo: 'Die Airbnb-Bestätigung für zwei Gäste war im Belegstand vom 1. Dezember vorhanden.'
    },
    'swellendam': {
      startDate: '2026-12-14', endDate: '2026-12-15', status: 'confirmed',
      statusLabel: 'Änderung bestätigt laut Belegstand', checkIn: '15:00', checkOut: '10:00',
      bookingInfo: 'Der Gastgeber hat die angefragte Buchungsänderung am 1. Dezember angenommen.'
    },
    'wilderness': {
      startDate: '2026-12-15', endDate: '2026-12-17', status: 'confirmed',
      statusLabel: 'Bestätigt laut Belegstand', checkIn: '14:00', checkOut: '10:00',
      bookingInfo: 'Die Airbnb-Bestätigung für zwei Gäste war im Belegstand vom 1. Dezember vorhanden.'
    },
    'plettenberg': {
      startDate: '2026-12-17', endDate: '2026-12-19', status: 'requested',
      statusLabel: 'Angefragt, Zusage im Belegstand offen',
      bookingInfo: 'Für das Views Apartment lag am 1. Dezember eine Anfrage vor. Die Zusage und die Ankunftszeiten sind noch abzugleichen.'
    },
    'paradise-beach': {
      startDate: '2026-12-19', endDate: '2026-12-21', status: 'confirmed',
      statusLabel: 'Bestätigt laut Belegstand', checkIn: '14:00', checkOut: '10:00',
      bookingInfo: 'Die Airbnb-Bestätigung für die Blaue Libelle war im Belegstand vom 1. Dezember vorhanden.'
    },
    'addo': {
      startDate: '2026-12-21', endDate: '2026-12-23', status: 'planned',
      statusLabel: 'Favorit, Buchung im Belegstand offen',
      bookingInfo: 'Die Goshawk Luxury Tented Suite ist der bisherige Favorit. Am 1. Dezember lag dafür keine Buchungsbestätigung vor.'
    }
  };
  stops.forEach(function (stop) {
    if (stop.stay && stayDetails[stop.id]) {
      Object.assign(stop.stay, stayDetails[stop.id], {statusAsOf: stayEvidenceDate});
    }
  });

  function stopById(id) { return stops.find(function (stop) { return stop.id === id; }); }
  function placePhoto(id, caption) {
    const stop = stopById(id);
    return stop ? [{src: 'assets/photos/' + stop.photo + '.webp', alt: stop.alt, caption: caption || stop.name}] : [];
  }
  function maps(origin, destination, waypoints) {
    return 'https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(origin) +
      '&destination=' + encodeURIComponent(destination) +
      (waypoints ? '&waypoints=' + encodeURIComponent(waypoints) : '') + '&travelmode=driving';
  }
  function mapSearch(query) {
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query);
  }
  function stayUrl(id) { return stopById(id)?.stay?.url || ''; }
  function addActivity(stopId, activity) {
    const stop = stopById(stopId);
    if (stop && !stop.activities.some(function (item) { return item.id === activity.id || item.title === activity.title; })) {
      stop.activities.push(activity);
    }
  }

  Object.assign(plans, {
    '2026-12-12': {
      id: 'transfer-pearly-beach-2026-12-12',
      date: '2026-12-12',
      title: 'Von Simon’s Town nach Pearly Beach',
      summary: 'Umzug in den Strandbungalow. Jordan Wine Estate bleibt ein optionaler Abstecher.',
      status: 'Geplant',
      timezone: timezone,
      notes: [
        'Check-out und Check-in stammen aus dem Unterkunftsbelegstand vom 1. Dezember.',
        'Für Jordan sind Besuch, Öffnung und eine mögliche Reservierung noch zu prüfen. Der Abstecher ist kein fester Programmpunkt.'
      ],
      photos: placePhoto('pearly-beach'),
      route: {
        label: 'Direkte Route nach Pearly Beach',
        url: maps('Simon’s Town, South Africa', 'Pearly Beach, South Africa'),
        note: 'Die direkte Route ist der Grundplan. Jordan bei Stellenbosch verlängert die Anreise.',
        links: [{
          label: 'Optionale Route über Jordan Wine Estate',
          url: maps('Simon’s Town, South Africa', 'Pearly Beach, South Africa', 'Jordan Wine Estate, Stellenbosch, South Africa')
        }]
      },
      schedule: [
        {time: 'Bis 10:00', title: 'Check-out in Simon’s Town', detail: 'Gepäck einladen und anschließend nach Pearly Beach fahren.'},
        {time: 'Unterwegs, optional', title: 'Jordan Wine Estate', detail: 'Nur bei passender Besuchsmöglichkeit und ausreichend Zeit einplanen. Keine Verkostung reserviert.'},
        {time: 'Ab 14:00', title: 'Check-in im Strandbungalow', detail: 'Bezugszeit laut bisheriger Bestätigung. Die tatsächliche Ankunft hängt von eurer Route ab.'},
        {time: 'Nach der Ankunft', title: 'Ankommen und Strand', detail: 'Einkaufen, auspacken und den restlichen Tag offen lassen.'}
      ],
      bookings: [{
        title: 'Jordan Wine Estate',
        status: 'Option, noch nicht reserviert',
        detail: 'Vor einem Abstecher die gewünschte Verkostung und den Termin prüfen.',
        url: 'https://www.jordanwines.com/visit/tastings-tours/',
        label: 'Verkostungen ansehen'
      }],
      sources: [{label: 'Jordan Wine Estate', url: 'https://www.jordanwines.com/visit/tastings-tours/'}]
    },
    '2026-12-17': {
      id: 'knysna-plettenberg-2026-12-17',
      date: '2026-12-17',
      title: 'Über Knysna nach Plettenberg Bay',
      summary: 'Brunch bei île de païn ist vorgemerkt. Danach passt je nach Zeit ein kurzer Knysna-Stopp oder Robberg.',
      status: 'Vorschlag, Unterkunft abgleichen',
      timezone: timezone,
      notes: [
        'Die Unterkunft in Plettenberg Bay war im Belegstand vom 1. Dezember angefragt. Eine spätere Zusage und die Check-in-Zeit noch abgleichen.',
        'Für den Nachmittag nur einen größeren Programmpunkt wählen. Concordia ist eine Alternative zu einem längeren Robberg-Besuch.',
        'Am 18. Dezember ist um 07:00 Uhr Check-in für den gebuchten Pro-Dive-Ausflug. Den Abend entsprechend ruhig planen.'
      ],
      photos: placePhoto('plettenberg', 'Robberg bei Plettenberg Bay'),
      route: {
        label: 'Route über Knysna nach Plettenberg Bay',
        url: maps('Wilderness, South Africa', 'Plettenberg Bay, South Africa', 'ile de pain, Knysna, South Africa'),
        note: 'Die Unterkunftsanfahrt nach bestätigter Zusage ergänzen. Zusätzliche Stopps hängen von der verfügbaren Zeit ab.',
        links: [
          {label: 'Knysna Heads in Google Maps', url: mapSearch('Knysna Heads, South Africa')},
          {label: 'Robberg in Google Maps', url: mapSearch('Robberg Nature Reserve, Plettenberg Bay, South Africa')},
          {label: 'Concordia in Google Maps', url: mapSearch('Concordia, Knysna, South Africa')}
        ]
      },
      schedule: [
        {time: 'Vor dem Brunch', title: 'Check-out und Fahrt nach Knysna', detail: 'Die Hütte bis spätestens 10:00 Uhr verlassen. Für den gewünschten Brunch um 10:00 Uhr entsprechend früher losfahren und die Route vorher prüfen.'},
        {time: 'Gegen 10:00, Vorschlag', title: 'Brunch bei île de païn', detail: 'Gewünschter Stopp in Knysna. Öffnung und Tischmöglichkeit noch prüfen.'},
        {time: 'Anschließend, optional', title: 'Kurzer Stopp an den Knysna Heads', detail: 'Kurz halten, falls ihr am Nachmittag noch nach Robberg möchtet.'},
        {time: 'Nachmittag, optional', title: 'Robberg oder Concordia', detail: 'Robberg nach Zeit, Wetter und Tagesbedingungen am Gate wählen. Ein geführter Concordia-Besuch mit Gloria Rozani müsste vorher vereinbart werden.'},
        {time: 'Nach Absprache', title: 'Ankunft in Plettenberg Bay', detail: 'Unterkunftszusage und Check-in klären. Danach essen und die Sachen für den frühen Tauchtermin bereitlegen.'}
      ],
      bookings: [
        {
          title: 'Views Apartment in Plettenberg Bay',
          status: 'Zusage im Belegstand vom 1. Dezember offen',
          detail: 'Zwei Nächte vom 17. bis 19. Dezember waren angefragt. Eine neuere Bestätigung und Check-in-Zeit abgleichen.',
          url: stayUrl('plettenberg'), label: 'Unterkunft ansehen'
        },
        {
          title: 'île de païn',
          status: 'Brunchwunsch, keine Reservierung',
          detail: 'Für etwa 10:00 Uhr vorgemerkt. Besuchsmöglichkeit vorab prüfen.',
          url: 'https://iledepain.co.za/', label: 'Restaurant ansehen'
        },
        {
          title: 'Concordia mit Gloria Rozani',
          status: 'Option, Termin offen',
          detail: 'Ein Besuch ist nur nach vorheriger Vereinbarung vorgesehen. Als Alternative zu längerem Aufenthalt an den Heads oder auf Robberg wählen.',
          url: 'https://www.visitknysna.co.za/experiences/tours/living-local-experiences-in-knysna/',
          label: 'Besuchsmöglichkeiten ansehen'
        }
      ],
      sources: [
        {label: 'île de païn', url: 'https://iledepain.co.za/'},
        {label: 'CapeNature zu Robberg', url: 'https://www.capenature.co.za/activities/hiking-and-walking-robberg-nature-reserve'},
        {label: 'Visit Knysna zu Concordia', url: 'https://www.visitknysna.co.za/experiences/tours/living-local-experiences-in-knysna/'}
      ]
    },
    '2026-12-20': {
      id: 'paradise-seekoei-2026-12-20',
      date: '2026-12-20',
      title: 'Strandtag und Seekoei-Lagune',
      summary: 'Ein ruhiger Tag am Paradise Beach mit einer optionalen Runde zur Vogelbeobachtung.',
      status: 'Geplant, flexibel',
      timezone: timezone,
      notes: ['Die Seekoei-Runde bleibt wetterabhängig. Den Zugang und die Bedingungen vor Ort prüfen.'],
      photos: placePhoto('paradise-beach'),
      route: {
        label: 'Seekoei River Nature Reserve in Google Maps',
        url: mapSearch('Seekoei River Nature Reserve, Aston Bay, South Africa'),
        note: 'Der Kartenpunkt dient zur Orientierung. Zugang und geeigneten Startpunkt vor Ort prüfen.',
        links: [{label: 'Paradise Beach in Google Maps', url: mapSearch('Paradise Beach, Jeffreys Bay, South Africa')}]
      },
      schedule: [
        {time: 'Vormittag', title: 'Frühstück und Strand', detail: 'Den Dünenpfad zur Küste nutzen und den Tag ohne feste Uhrzeit beginnen.'},
        {time: 'Optional im Tagesverlauf', title: 'Seekoei-Lagune', detail: 'Eine kurze Runde und Zeit zur Vogelbeobachtung einplanen. Bei unpassenden Bedingungen am Strand bleiben.'},
        {time: 'Mittag und Nachmittag', title: 'Pause am Paradise Beach', detail: 'Essen und freie Strandzeit. Keine weitere feste Tour vorgesehen.'},
        {time: 'Abend', title: 'Addo-Etappe vorbereiten', detail: 'Unterkunftszusage, Safari-Anfrage und Route für den nächsten Tag abgleichen.'}
      ],
      bookings: [{
        title: 'Seekoei River Nature Reserve',
        status: 'Besuchsidee, Zugang prüfen',
        detail: 'Im bisherigen Plan ist keine geführte Tour vorgesehen. Aktuelle Besuchshinweise vor Ort oder bei der Tourismusinformation prüfen.',
        url: 'https://www.jeffreysbaytourism.co.za/2024/07/15/trails/', label: 'Wanderwege ansehen'
      }],
      sources: [{label: 'Jeffreys Bay Tourism', url: 'https://www.jeffreysbaytourism.co.za/2024/07/15/trails/'}]
    },
    '2026-12-21': {
      id: 'transfer-addo-2026-12-21',
      date: '2026-12-21',
      title: 'Von Paradise Beach zur Addo-Etappe',
      summary: 'Weiterfahrt zur Unterkunft bei Addo. Die Goshawk Suite bleibt der Favorit für zwei Nächte.',
      status: 'Geplant, Unterkunft offen',
      timezone: timezone,
      notes: [
        'Für die Goshawk Suite lag im Belegstand vom 1. Dezember keine Buchungsbestätigung vor. Verfügbarkeit, Preis und Check-in-Zeit sind noch abzugleichen.',
        'Den ersten Nachmittag frei lassen, bis Unterkunft und Safari-Ablauf feststehen.'
      ],
      photos: placePhoto('addo'),
      route: {
        label: 'Geplante Route zur Charihandra Game Lodge',
        url: maps('Paradise Beach, Jeffreys Bay, South Africa', 'Charihandra Game Lodge, Addo, South Africa'),
        note: 'Ziel ist der bisherige Unterkunftsfavorit. Die letzte Anfahrt erst nach Bestätigung mit der Lodge abstimmen.'
      },
      schedule: [
        {time: 'Bis 10:00', title: 'Check-out am Paradise Beach', detail: 'Zeit aus dem Unterkunftsbelegstand vom 1. Dezember.'},
        {time: 'Anschließend', title: 'Fahrt in Richtung Addo', detail: 'Mit Pausen fahren und unterwegs einkaufen, wenn die bestätigte Unterkunft das erfordert.'},
        {time: 'Nach bestätigter Check-in-Zeit', title: 'Ankunft in der Unterkunft', detail: 'Für die Goshawk Suite ist die Buchung im bisherigen Belegstand noch offen.'},
        {time: 'Nachmittag und Abend', title: 'Ankommen und Safari abstimmen', detail: 'Parkzugang, Frühstück, Route am nächsten Morgen und den Treffpunkt einer möglichen Schotia-Safari klären.'}
      ],
      bookings: [{
        title: 'Goshawk Luxury Tented Suite',
        status: 'Favorit, Bestätigung im Belegstand offen',
        detail: 'Zwei Nächte vom 21. bis 23. Dezember. Verfügbarkeit, Gesamtpreis und Ankunftszeit prüfen und anschließend verbindlich buchen.',
        url: stayUrl('addo'), label: 'Suite ansehen'
      }],
      sources: [{label: 'Charihandra Game Lodge', url: 'https://addogamelodge.co.za/tented-suites/'}]
    },
    '2026-12-22': {
      id: 'addo-schotia-2026-12-22',
      date: '2026-12-22',
      title: 'Addo am Morgen, Schotia als Nachmittagswunsch',
      summary: 'Vormittags selbst im Addo Elephant National Park fahren. Für den Nachmittag ist die Tooth & Claw Safari vorgemerkt.',
      status: 'Geplant, Safari noch zu buchen',
      timezone: timezone,
      notes: [
        'Für Schotia sind zwei Plätze, Treffzeit, Gesamtpreis und Transfer noch offen. Ohne Bestätigung gibt es keinen festen Safaritermin.',
        'Die Vormittagsrunde im Addo zeitlich an die bestätigte Schotia-Treffzeit anpassen. Toröffnungen und Fahrstrecken vorher prüfen.'
      ],
      photos: placePhoto('addo'),
      route: {
        label: 'Zum Addo Main Camp',
        url: maps('Charihandra Game Lodge, Addo, South Africa', 'Addo Elephant National Park Main Camp, South Africa'),
        note: 'Die Route setzt die bisher favorisierte Lodge voraus. Die Zufahrt und ein möglicher Transfer zu Schotia sind noch abzustimmen.',
        links: [
          {label: 'Schotia Safaris in Google Maps', url: mapSearch('Schotia Safaris, South Africa')},
          {label: 'Addo zur Schotia-Orientierung', url: maps('Addo Elephant National Park Main Camp, South Africa', 'Schotia Safaris, South Africa')}
        ]
      },
      schedule: [
        {time: 'Morgens nach Toröffnung', title: 'Mit dem Mietwagen in den Addo', detail: 'Eine kurze Runde zu den Wasserlöchern planen. Route und Rückfahrt so wählen, dass ausreichend Puffer für die Nachmittagssafari bleibt.'},
        {time: 'Mittags', title: 'Essen und Pause', detail: 'Den Park rechtzeitig verlassen oder zum vereinbarten Treffpunkt fahren. Der genaue Ablauf hängt vom gebuchten Transfer ab.'},
        {time: 'Nachmittag, nach Bestätigung', title: 'Schotia Tooth & Claw Safari', detail: 'Favorisierte Safari für zwei Erwachsene. Treffzeit und Dauer sind noch nicht bestätigt.'},
        {time: 'Abends, abhängig von der Buchung', title: 'Safari-Abschluss und Rückfahrt', detail: 'Der bisherige Wunsch umfasst Abendessen und eine kurze Nachtfahrt. Leistungsumfang und Rücktransfer mit dem Anbieter bestätigen lassen.'}
      ],
      bookings: [
        {
          title: 'Schotia Tooth & Claw Safari',
          status: 'Hohe Priorität, zwei Plätze offen',
          detail: 'Für den 22. Dezember zwei Erwachsene anfragen. Preis, Verfügbarkeit, Treffpunkt, Abendessen, Nachtfahrt und Transfer zur Unterkunft gemeinsam klären.',
          url: 'https://schotiasafaris.co.za/request-a-booking/', label: 'Buchungsmöglichkeiten ansehen'
        },
        {
          title: 'Addo Self Drive',
          status: 'Besuchsablauf noch prüfen',
          detail: 'Aktuelle Torzeiten, Eintritt und mögliche Vorgaben für Tagesgäste vor der Fahrt prüfen.',
          url: 'https://www.sanparks.org/parks/addo-elephant', label: 'Nationalpark ansehen'
        }
      ],
      alternative: {
        title: 'Alternative: Sunset Drive im Addo',
        detail: 'Falls Schotia nicht zustande kommt, den Sunset Drive ab Main Camp prüfen. Das ist eine Alternative und kein zusätzlicher Termin.',
        note: 'Plätze, Zeit und Ausfahrt nach der Rückkehr klären, wenn ihr außerhalb des Parks übernachtet.',
        url: 'https://www.sanparks.org/parks/addo-elephant/what-to-do/activities/game-drives',
        label: 'SANParks Game Drives'
      },
      sources: [
        {label: 'Schotia Safaris', url: 'https://schotiasafaris.co.za/request-a-booking/'},
        {label: 'Addo Elephant National Park', url: 'https://www.sanparks.org/parks/addo-elephant'},
        {label: 'SANParks Game Drives', url: 'https://www.sanparks.org/parks/addo-elephant/what-to-do/activities/game-drives'}
      ]
    },
    '2026-12-23': {
      id: 'return-cape-town-2026-12-23',
      date: '2026-12-23',
      title: 'Von Gqeberha zurück nach Kapstadt',
      summary: 'Mietwagenrückgabe und Inlandsflug sind vorgesehen. Flugticket, Uhrzeit und die letzten beiden Übernachtungen sind offen.',
      status: 'Geplant, Buchungen offen',
      timezone: timezone,
      notes: [
        'Der Abendflug stammt aus dem bisherigen Reiseplan. Es liegt hier keine bestätigte Flugzeit oder Ticketbestätigung vor.',
        'Erst nach dem Flug die Mietwagenrückgabe, Flughafentransfers und Check-in-Zeit in Kapstadt festlegen.'
      ],
      photos: placePhoto('kapstadt', 'Kapstadt für die letzten beiden Nächte'),
      route: {
        label: 'Geplante Route zum Flughafen Gqeberha',
        url: maps('Charihandra Game Lodge, Addo, South Africa', 'Chief Dawid Stuurman International Airport, Gqeberha, South Africa'),
        note: 'Abfahrtszeit nach dem bestätigten Flug und den Vorgaben der Autovermietung bestimmen. Die Lodge ist noch ein Unterkunftsfavorit.',
        links: [{label: 'Flughafen Kapstadt in Google Maps', url: mapSearch('Cape Town International Airport, South Africa')}]
      },
      schedule: [
        {time: 'Nach bestätigter Check-out-Zeit', title: 'Abreise aus der Addo-Region', detail: 'Die Abfahrtszeit bleibt bis zur Flugbuchung offen.'},
        {time: 'Mit ausreichend Puffer vor dem Flug', title: 'Mietwagen am Flughafen zurückgeben', detail: 'Rückgabestation, vereinbarte Uhrzeit und Tankregelung anhand eurer Buchung prüfen.'},
        {time: 'Abends laut bisherigem Wunsch', title: 'Inlandsflug nach Kapstadt', detail: 'Airline, Flugzeit und Ticket sind noch zu klären.'},
        {time: 'Nach der Landung', title: 'Transfer und Unterkunft in Kapstadt', detail: 'Zwei Nächte vom 23. bis 25. Dezember buchen und die Anreise abstimmen.'}
      ],
      bookings: [
        {title: 'Inlandsflug Gqeberha nach Kapstadt', status: 'Ticket und Uhrzeit offen', detail: 'Für den 23. Dezember eine Verbindung wählen und buchen. Die bisherige Planung bevorzugt den Abend.'},
        {title: 'Mietwagenrückgabe', status: 'Buchungsdetails abgleichen', detail: 'Flughafenstation und Rückgabezeit mit dem gewählten Flug abstimmen.'},
        {title: 'Kapstadt, 23. bis 25. Dezember', status: 'Unterkunft offen', detail: 'Zwei Übernachtungen und den Transfer vom Flughafen organisieren.'}
      ]
    },
    '2026-12-24': {
      id: 'cape-town-christmas-eve-2026-12-24',
      date: '2026-12-24',
      title: 'Heiligabend in Kapstadt',
      summary: 'Den Tag offen lassen. Ein Freiluftkinoabend in Kirstenbosch ist eine ungeprüfte Idee aus dem bisherigen Plan.',
      status: 'Idee, Programm ungeprüft',
      timezone: timezone,
      notes: [
        'Der alte Plan nennt Home Alone in Kirstenbosch mit Einlass um 17:00 Uhr und Filmstart um 20:30 Uhr. Datum, Film, Zeiten und Tickets sind noch nicht aktuell bestätigt.',
        'Diese Angaben dienen nur als Merkhilfe. Erst nach Prüfung des Veranstalterprogramms einen festen Abend daraus machen.'
      ],
      photos: placePhoto('kapstadt', 'Kapstadt am Tafelberg'),
      route: {
        label: 'Kirstenbosch in Google Maps',
        url: mapSearch('Kirstenbosch National Botanical Garden, Cape Town, South Africa'),
        note: 'Orientierung für die Kinoidee. Veranstaltungsort, Eingang und Rückfahrt erst nach Programmprüfung festlegen.'
      },
      schedule: [
        {time: 'Vormittag und Mittag', title: 'Freie Zeit in Kapstadt', detail: 'Nach Ankunft und Unterkunftswahl flexibel entscheiden.'},
        {time: 'Nachmittag', title: 'Optional nach Kirstenbosch', detail: 'Nur einplanen, wenn der gewünschte Kinoabend tatsächlich stattfindet und Tickets verfügbar sind.'},
        {time: '17:00 laut altem Plan', title: 'Möglicher Kinoeinlass', detail: 'Ungeprüfte Zeit aus dem bisherigen Reiseplan. Noch kein fester Termin.'},
        {time: '20:30 laut altem Plan', title: 'Möglicher Filmstart', detail: 'Home Alone war vorgemerkt. Film und Beginn erst anhand des aktuellen Programms bestätigen.'}
      ],
      bookings: [{
        title: 'Freiluftkino in Kirstenbosch',
        status: 'Ungeprüfte Idee, keine Tickets',
        detail: 'Aktuelles Programm für den 24. Dezember, Veranstaltungsort und Ticketverfügbarkeit prüfen. Danach entscheiden, ob ihr den Abend buchen möchtet.'
      }]
    },
    '2026-12-25': {
      id: 'flight-home-2026-12-25',
      date: '2026-12-25',
      title: 'Geplante Rückreise nach Frankfurt',
      summary: 'Der bisherige Plan nennt Condor DE2291 um 18:35 Uhr ab Kapstadt. Die aktuelle Bestätigung ist noch abzugleichen.',
      status: 'Rückflug laut altem Plan, Bestätigung offen',
      timezone: timezone,
      notes: [
        'Flugnummer und Uhrzeit sind historische Planangaben. Eine aktuelle Ticket- oder Flugplanprüfung liegt hier nicht vor.',
        'Check-in, Gepäckabgabe und Flughafentransfer erst nach Abgleich mit dem gültigen Ticket festlegen.'
      ],
      photos: placePhoto('kapstadt', 'Letzter Vormittag in Kapstadt'),
      route: {
        label: 'Zum Flughafen Kapstadt',
        url: mapSearch('Cape Town International Airport, South Africa'),
        note: 'Die Abfahrtsroute hängt von der noch offenen Unterkunft für die letzten beiden Nächte ab.'
      },
      schedule: [
        {time: 'Vormittag', title: 'Frühstück und letzte freie Zeit', detail: 'Nur ein kurzes, flexibles Programm vorsehen.'},
        {time: 'Nach Vereinbarung mit der Unterkunft', title: 'Check-out und Gepäck', detail: 'Check-out-Zeit und mögliche Gepäckaufbewahrung sind noch offen.'},
        {time: 'Nach gültiger Flugbestätigung', title: 'Transfer zum Flughafen', detail: 'Ausreichend Zeit für die bestätigten Check-in- und Gepäckfristen vorsehen.'},
        {time: '18:35 laut altem Plan', title: 'Condor DE2291 nach Frankfurt', detail: 'Diese Abflugzeit ist noch mit der aktuellen Buchung abzugleichen.'}
      ],
      bookings: [{
        title: 'Rückflug Kapstadt nach Frankfurt',
        status: 'Aktuelle Bestätigung prüfen',
        detail: 'Flugdatum, Flugnummer, Uhrzeiten, Gepäck und Check-in-Fristen anhand des gültigen Tickets prüfen. Keine neue Flugbuchung wurde vorgenommen.'
      }]
    },
    '2026-12-26': {
      id: 'arrival-frankfurt-2026-12-26',
      date: '2026-12-26',
      title: 'Geplante Ankunft in Frankfurt',
      summary: 'Der bisherige Rückflugplan nennt 05:45 Uhr deutscher Zeit. Anschlüsse erst nach Prüfung der aktuellen Flugbestätigung festlegen.',
      status: 'Ankunft laut altem Plan, Bestätigung offen',
      timezone: 'Die Ankunftszeit in Frankfurt ist deutsche Ortszeit, MEZ UTC+1.',
      notes: ['Die Zeit 05:45 Uhr stammt aus dem bisherigen Plan zu Condor DE2291. Sie wurde hier nicht erneut bestätigt.'],
      route: {
        label: 'Flughafen Frankfurt in Google Maps',
        url: mapSearch('Frankfurt Airport, Germany'),
        note: 'Der weitere Heimweg ist noch nicht im Reiseplan konkretisiert.'
      },
      schedule: [
        {time: '05:45 MEZ laut altem Plan', title: 'Ankunft in Frankfurt', detail: 'Aktuelle Ankunftszeit und Flugstatus prüfen.'},
        {time: 'Nach der Landung', title: 'Einreise, Gepäck und Heimfahrt', detail: 'Anschlussverbindung mit ausreichend Zeitpuffer nach der bestätigten Ankunft wählen.'}
      ],
      bookings: [{
        title: 'Heimweg ab Frankfurt',
        status: 'Anschlussplanung offen',
        detail: 'Erst nach Abgleich des Rückflugs entscheiden, ob eine Anschlussverbindung oder Abholung organisiert werden soll.'
      }]
    }
  });

  if (plans['2026-12-15']) {
    Object.assign(plans['2026-12-15'], {
      title: 'Point of Human Origins: Angebot liegt vor',
      summary: 'Für den 15. Dezember liegt laut eurer Rückmeldung ein Angebot mit anderen erfahrenen Guides vor. 11:00 oder 13:00 Uhr stehen zur Entscheidung.',
      status: 'Angebot liegt vor, Entscheidung offen',
      notes: [
        'Update nach eurer Rückmeldung vom 11. Dezember: Eine persönliche Führung mit Dr. Peter Nilssen ist nicht bestätigt. Als Alternative wurden andere erfahrene Guides angeboten.',
        '11:00 oder 13:00 Uhr wählen. Gesamtpreis, Dauer, Treffpunkt und notwendige Ankunftszeit sind noch anhand des Angebots zu klären.',
        'Für den Einlass ins Pinnacle Point Estate vorab buchen. Etwa 200 Stufen je Richtung führen zur Höhle.',
        'Die folgende Zeitplanung ist ein Vorschlag für einen Start um 11:00 Uhr. Bei 13:00 Uhr die Höhlenführung und die Weiterfahrt entsprechend verschieben.'
      ],
      schedule: [
        {time: '08:15, Vorschlag', title: 'Abfahrt Swellendam', detail: 'Frühstück und Check-out vorher einplanen.'},
        {time: 'Gegen 10:30, Vorschlag', title: 'Pinnacle Point Estate', detail: 'Zufahrt und Ankunftszeit mit dem Buchungsteam bestätigen.'},
        {time: '11:00 oder 13:00, Entscheidung offen', title: 'Höhlenführung mit erfahrenem Guide', detail: 'Ein Angebot liegt vor. Die Auswahl und Buchungsbestätigung stehen aus. Noch keine feste Endzeit.'},
        {time: 'Nach bestätigtem Tourende, optional', title: 'Blue Shed Coffee', detail: 'Kaffee oder Mittagessen in Mossel Bay, falls es zeitlich passt.'},
        {time: 'Anschließend', title: 'Weiterfahrt nach Wilderness', detail: 'Ankunft in der Hidden Leaf Cabin nach dem endgültigen Tourablauf abstimmen. Check-in laut Belegstand vom 1. Dezember ab 14:00 Uhr.'}
      ],
      bookings: [{
        title: 'Point of Human Origins mit anderem Guide',
        status: 'Angebot erhalten, noch nicht gebucht',
        detail: 'Für zwei Erwachsene den gewünschten Beginn um 11:00 oder 13:00 Uhr wählen. Den konkreten Angebotspreis und den Ablauf bestätigen lassen. Der öffentliche Standardpreis ist keine Zusage für das vorliegende Angebot.',
        url: 'https://www.humanorigin.co.za/contact/contact/',
        label: 'Offizieller Buchungskontakt',
        phone: '+27 79 640 0004'
      }]
    });
  }

  if (plans['2026-12-16']) {
    const plan = plans['2026-12-16'];
    if (!(plan.schedule || []).some(function (item) { return String(item.time).includes('07:15'); })) {
      plan.schedule = [{
        time: '07:15, geplant',
        title: 'Abfahrt von der Unterkunft in Wilderness Heights',
        detail: 'Anfahrtspuffer für den geplanten Start bei Eden um 08:00 Uhr. Die genaue Route und die Feiertagsöffnung vorher prüfen.'
      }].concat(plan.schedule || []);
    }
  }

  addActivity('pearly-beach', {
    id: 'jordan-wine-estate',
    title: 'Optional über Jordan Wine Estate',
    detail: 'Option für die Anreise am 12. Dezember. Verkostung und Besuchszeit noch prüfen. Der Abstecher bei Stellenbosch ist kein fester Termin.',
    area: 'Stellenbosch', userIdea: true, planDate: '2026-12-12',
    url: 'https://www.jordanwines.com/visit/tastings-tours/', label: 'Jordan Wine Estate',
    mapQuery: 'Jordan Wine Estate, Stellenbosch, South Africa'
  });
  addActivity('wilderness', {
    id: 'concordia',
    title: 'Mit Gloria Rozani durch Concordia',
    detail: 'Option für die Weiterfahrt am 17. Dezember. Einen Besuch vorher vereinbaren und als Alternative zu längerem Knysna- oder Robberg-Programm wählen.',
    area: 'Knysna', userIdea: true, planDate: '2026-12-17',
    url: 'https://www.visitknysna.co.za/experiences/tours/living-local-experiences-in-knysna/',
    label: 'Visit Knysna', mapQuery: 'Concordia, Knysna, South Africa'
  });
  addActivity('addo', {
    id: 'schotia',
    title: 'Schotia Tooth & Claw Safari',
    detail: 'Favorit für den Nachmittag am 22. Dezember. Zwei Plätze, Preis, Treffzeit und Transfer sind noch offen.',
    area: 'Schotia', userIdea: true, planDate: '2026-12-22',
    url: 'https://schotiasafaris.co.za/request-a-booking/', label: 'Schotia Safaris',
    mapQuery: 'Schotia Safaris, South Africa'
  });

  const humanOrigins = stopById('wilderness')?.activities.find(function (item) { return item.id === 'point-of-human-origins'; });
  if (humanOrigins) {
    Object.assign(humanOrigins, {
      planDate: '2026-12-15',
      detail: 'Für den 15. Dezember liegt ein Angebot mit anderen erfahrenen Guides vor. 11:00 oder 13:00 Uhr stehen zur Wahl. Entscheidung, Preisabgleich und Buchungsbestätigung sind noch offen.'
    });
  }
  const robberg = stopById('plettenberg')?.activities.find(function (item) { return item.title === 'Über die Halbinsel Robberg wandern'; });
  if (robberg) robberg.planDate = '2026-12-17';
  const seekoei = stopById('paradise-beach')?.activities.find(function (item) { return item.title === 'Vögel an der Seekoei-Lagune beobachten'; });
  if (seekoei) seekoei.planDate = '2026-12-20';
  const addo = stopById('addo');
  if (addo) addo.planDate = '2026-12-22';
}());
