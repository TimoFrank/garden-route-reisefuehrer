(function () {
  'use strict';

  function escape(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }
  function items(value) { return Array.isArray(value) ? value : []; }
  function safeUrl(value, image = false) {
    const url = String(value || '').trim();
    if (/^(https?:\/\/|mailto:|tel:|#|assets\/)/i.test(url)) return url;
    if (image && /^(blob:|data:image\/)/i.test(url)) return url;
    return '';
  }
  function link(label, value, className = 'trip-day-plan__link') {
    const url = safeUrl(value);
    if (!url) return `<span>${escape(label)}</span>`;
    const external = /^https?:\/\//i.test(url);
    return `<a class="${escape(className)}" href="${escape(url)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escape(label)}${external ? '<span aria-hidden="true"> ↗</span>' : ''}</a>`;
  }
  function formatDate(value) {
    const raw = String(value || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    const date = new Date(raw + 'T12:00:00Z');
    if (Number.isNaN(date.getTime())) return raw;
    return new Intl.DateTimeFormat('de-DE', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'}).format(date);
  }
  function links(values, className = 'trip-day-plan__links') {
    const list = items(values).filter(item => item && item.label && item.url);
    return list.length ? `<ul class="${className}">${list.map(item => `<li>${link(item.label, item.url)}</li>`).join('')}</ul>` : '';
  }
  function timeline(values, compact = false) {
    const list = items(values);
    return list.length ? `<ol class="trip-day-plan__timeline${compact ? ' trip-day-plan__timeline--compact' : ''}">${list.map(item => `<li>
      <span class="trip-day-plan__time">${escape(item.time)}</span>
      <div><h4>${escape(item.title)}</h4>${item.detail ? `<p>${escape(item.detail)}</p>` : ''}</div>
    </li>`).join('')}</ol>` : '';
  }
  function photographs(values) {
    const list = items(values);
    return list.length ? `<div class="trip-day-plan__photos">${list.map(photo => {
      const original = safeUrl(photo.src, true);
      const resolved = original && typeof window.TRIP_RESOURCE === 'function' ? window.TRIP_RESOURCE(original) : original;
      const src = safeUrl(resolved, true);
      if (!src) return '';
      return `<figure><img src="${escape(src)}" alt="${escape(photo.alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"><figcaption>${photo.caption ? `<strong>${escape(photo.caption)}</strong>` : ''}${photo.credit ? `<span>${photo.creditUrl ? link(photo.credit, photo.creditUrl) : escape(photo.credit)}</span>` : ''}</figcaption></figure>`;
    }).join('')}</div>` : '';
  }
  function routePanel(route) {
    if (!route) return '';
    return `<section class="trip-day-plan__route"><div><p class="trip-day-plan__eyebrow">Unterwegs</p><h3>Route und Anfahrt</h3>${route.note ? `<p>${escape(route.note)}</p>` : ''}</div><div>${route.url ? link(route.label || 'Fahrtroute in Google Maps', route.url, 'trip-day-plan__button') : ''}${links(route.links)}</div></section>`;
  }
  function costsPanel(costs) {
    if (!costs) return '';
    return `<details class="trip-day-plan__details"><summary>Kosten und Anbieter vergleichen</summary><div class="trip-day-plan__details-body">
      ${costs.note ? `<p>${escape(costs.note)}</p>` : ''}
      ${items(costs.rows).length ? `<div class="trip-day-plan__table-wrap" tabindex="0" role="region" aria-label="Kostenvergleich"><table><caption>Kosten für den Tagesausflug</caption><thead><tr><th scope="col">Anbieter</th><th scope="col">Kanumiete</th><th scope="col">Parkeintritt</th><th scope="col">Gesamt</th></tr></thead><tbody>${costs.rows.map(row => `<tr><th scope="row">${escape(row.provider)}</th><td>${escape(row.hire)}</td><td>${escape(row.entry)}</td><td>${escape(row.total)}</td></tr>`).join('')}</tbody></table></div>` : ''}
      ${links(costs.sources)}
    </div></details>`;
  }
  function tidesPanel(tides) {
    if (!tides) return '';
    return `<details class="trip-day-plan__details"><summary>Gezeiten und Zugang am Gericke’s Point</summary><div class="trip-day-plan__details-body">
      ${tides.summary ? `<p><strong>${escape(tides.summary)}</strong></p>` : ''}
      ${items(tides.rows).length ? `<div class="trip-day-plan__table-wrap" tabindex="0" role="region" aria-label="Gezeitentabelle"><table><caption>Vorhersage in südafrikanischer Ortszeit</caption><thead><tr><th scope="col">Ort und Quelle</th><th scope="col">Hochwasser morgens</th><th scope="col">Niedrigwasser</th><th scope="col">Hochwasser abends</th></tr></thead><tbody>${tides.rows.map(row => `<tr><th scope="row">${row.url ? link(row.place, row.url) : escape(row.place)}</th><td>${escape(row.highMorning)}</td><td><strong>${escape(row.low)}</strong></td><td>${escape(row.highEvening)}</td></tr>`).join('')}</tbody></table></div>` : ''}
      ${tides.note ? `<p class="trip-day-plan__muted">${escape(tides.note)}</p>` : ''}
    </div></details>`;
  }
  function bookingsPanel(values) {
    const list = items(values);
    if (!list.length) return '';
    return `<section class="trip-day-plan__section"><div class="trip-day-plan__section-heading"><p class="trip-day-plan__eyebrow">Vor dem Ausflug</p><h3>Reservierungen und Kontakte</h3></div><div class="trip-day-plan__bookings">${list.map(booking => `<article class="trip-day-plan__booking">
      ${booking.status ? `<span class="trip-day-plan__status">${escape(booking.status)}</span>` : ''}<h4>${escape(booking.title)}</h4>
      ${booking.detail ? `<p>${escape(booking.detail)}</p>` : ''}${booking.hours ? `<p class="trip-day-plan__muted">${escape(booking.hours)}</p>` : ''}
      <div class="trip-day-plan__booking-links">${booking.url ? link(booking.label || 'Kontakt öffnen', booking.url, 'trip-day-plan__button trip-day-plan__button--light') : ''}${booking.phone ? link(booking.phone, 'tel:' + String(booking.phone).replace(/[^\d+]/g, '')) : ''}</div>
    </article>`).join('')}</div></section>`;
  }
  function alternativePanel(alternative) {
    if (!alternative) return '';
    return `<details class="trip-day-plan__details"><summary>${escape(alternative.title || 'Alternative ohne Kanu')}</summary><div class="trip-day-plan__details-body">
      ${alternative.detail ? `<p>${escape(alternative.detail)}</p>` : ''}${alternative.cost ? `<p><strong>${escape(alternative.cost)}</strong></p>` : ''}
      ${timeline(alternative.schedule, true)}${alternative.note ? `<p class="trip-day-plan__muted">${escape(alternative.note)}</p>` : ''}
      ${alternative.url ? link(alternative.label || 'Mehr zur Alternative', alternative.url) : ''}
    </div></details>`;
  }
  function statusPanel(values) {
    const list = items(values);
    if (!list.length) return '';
    return `<details class="trip-day-plan__details"><summary>Öffnungszeiten und Streckenfreigaben</summary><div class="trip-day-plan__details-body trip-day-plan__status-notes">${list.map(note => `<section><h4>${escape(note.title)}</h4><p>${escape(note.detail)}</p>${note.url ? link('Quelle ansehen', note.url) : ''}</section>`).join('')}</div></details>`;
  }
  function render(date, options = {}) {
    const plan = window.TRIP_DAY_PLANS?.[date];
    if (!plan) return '';
    const id = 'trip-plan-' + String(plan.id || date).replace(/[^a-zA-Z0-9_-]/g, '-');
    const status = plan.status === 'planned' ? 'Geplant' : (plan.status || 'Geplant');
    const dayLabel = formatDate(plan.date || date);
    return `<article class="trip-day-plan" data-day-plan="${escape(date)}" aria-labelledby="${id}-title">
      <header class="trip-day-plan__header"><div class="trip-day-plan__meta"><span class="trip-day-plan__status">${escape(status)}</span>${!String(plan.holiday || '').includes(dayLabel) ? `<span>${escape(dayLabel)}</span>` : ''}${plan.holiday ? `<span>${escape(plan.holiday)}</span>` : ''}</div>
      <h2 id="${id}-title">${escape(plan.title)}</h2>${plan.summary ? `<p class="trip-day-plan__lead">${escape(plan.summary)}</p>` : ''}
      <p class="trip-day-plan__checked">${escape(plan.timezone || 'Alle Zeiten in Südafrika (SAST, UTC+2)')}${plan.checkedAt ? ' · Geprüft am ' + escape(formatDate(plan.checkedAt)) : ''}</p></header>
      ${options.privateDeparture ? `<p class="trip-day-plan__departure"><strong>Eure Anfahrt:</strong> ${escape(options.privateDeparture)}</p>` : ''}
      ${items(plan.notes).length ? `<aside class="trip-day-plan__notice" aria-label="Hinweise zum Tagesplan"><ul>${plan.notes.map(note => `<li>${escape(note)}</li>`).join('')}</ul></aside>` : ''}
      ${photographs(plan.photos)}${window.TripRouteMaps?.forDay(plan.date || date) || ''}${routePanel(plan.route)}
      <section class="trip-day-plan__section"><div class="trip-day-plan__section-heading"><p class="trip-day-plan__eyebrow">Von morgens bis abends</p><h3>Euer Tagesablauf</h3></div>${timeline(plan.schedule)}</section>
      ${bookingsPanel(plan.bookings)}
      <div class="trip-day-plan__more">${costsPanel(plan.costs)}${tidesPanel(plan.tides)}${alternativePanel(plan.alternative)}${statusPanel(plan.statusNotes)}
      ${items(plan.sources).length ? `<details class="trip-day-plan__details"><summary>Quellen und weitere Informationen</summary><div class="trip-day-plan__details-body">${links(plan.sources, 'trip-day-plan__source-list')}</div></details>` : ''}</div>
    </article>`;
  }
  window.TRIP_DAY_PLAN_UI = {render};
}());

