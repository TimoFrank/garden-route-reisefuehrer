(function () {
  'use strict';

  const list = value => Array.isArray(value) ? value : [];
  const escape = value => String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));

  function safeUrl(value) {
    try {
      const url = new URL(String(value || ''));
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch {
      return '';
    }
  }
  function imageUrl(value) {
    const path = String(value || '');
    return /^assets\/[a-zA-Z0-9_./-]+$/.test(path) && !path.split('/').includes('..') ? path : safeUrl(path);
  }
  function calendarUrl(date) {
    return /^2026-12-(0[1-9]|[12][0-9]|3[01])$/.test(String(date)) ? '#kalender/' + date : '';
  }
  function formatDate(date) {
    if (!calendarUrl(date)) return '';
    return new Intl.DateTimeFormat('de-DE', {timeZone: 'UTC', day: 'numeric', month: 'long'}).format(new Date(date + 'T12:00:00Z'));
  }
  function link(item, className = 'day-plan-link') {
    if (!item || !safeUrl(item.url)) return '';
    return `<a class="${escape(className)}" href="${escape(safeUrl(item.url))}" target="_blank" rel="noopener noreferrer">${escape(item.label || 'Weitere Informationen')}<span aria-hidden="true">↗</span></a>`;
  }
  function links(items, className = '') {
    const markup = list(items).map(item => link(item)).join('');
    return markup ? `<div class="day-plan-links ${escape(className)}">${markup}</div>` : '';
  }
  function status(value) {
    if (!value) return '';
    const pending = /offen|buchen|klären|angefragt|ausstehend/i.test(String(value));
    return `<span class="day-plan-status${pending ? ' day-plan-status-pending' : ''}">${escape(value)}</span>`;
  }
  function picture(item, hero = false) {
    if (!item || !imageUrl(item.src)) return '';
    const source = safeUrl(item.source);
    const attribution = item.credit || (source ? 'Bildquelle' : '');
    return `<figure class="${hero ? 'day-plan-hero' : 'day-plan-photo'}"><img src="${escape(imageUrl(item.src))}" alt="${escape(item.alt || item.caption || '')}" loading="lazy" decoding="async" referrerpolicy="no-referrer"><figcaption>${item.caption ? `<span>${escape(item.caption)}</span>` : ''}${attribution ? (source ? `<a href="${escape(source)}" target="_blank" rel="noopener noreferrer">${escape(attribution)}<span aria-hidden="true">↗</span></a>` : `<small>${escape(attribution)}</small>`) : ''}</figcaption></figure>`;
  }
  function routes(route) {
    if (!route) return '';
    const legs = list(route.legs);
    if (!safeUrl(route.url) && !legs.length) return '';
    return `<section class="day-plan-section day-plan-routes" aria-label="Google Maps Routen"><div class="day-plan-section-heading"><div><p class="day-plan-eyebrow">Unterwegs</p><h3>Eure Route in Google Maps</h3></div>${link({label: route.label || 'Gesamte Route öffnen', url: route.url}, 'day-plan-button')}</div>${route.description ? `<p class="day-plan-text">${escape(route.description)}</p>` : ''}${legs.length ? `<ul class="day-plan-route-list">${legs.map(leg => `<li>${link(leg)}${leg.detail ? `<p>${escape(leg.detail)}</p>` : ''}</li>`).join('')}</ul>` : ''}</section>`;
  }
  function timeline(items) {
    if (!list(items).length) return '';
    return `<section class="day-plan-section day-plan-agenda"><p class="day-plan-eyebrow">Von morgens bis abends</p><h3>Euer Tagesablauf</h3><p class="day-plan-text day-plan-time-note">Alle Zeiten sind Ortszeiten in Südafrika.</p><ol class="day-plan-timeline">${list(items).map(item => `<li><div class="day-plan-time">${escape(item.time)}</div><div class="day-plan-timeline-content"><div class="day-plan-item-heading"><h4>${escape(item.title)}</h4>${status(item.status)}</div>${item.detail ? `<p>${escape(item.detail)}</p>` : ''}${links(item.links)}</div></li>`).join('')}</ol></section>`;
  }
  function bookings(items) {
    if (!list(items).length) return '';
    return `<section class="day-plan-section day-plan-bookings"><p class="day-plan-eyebrow">Vor der Abfahrt</p><h3>Noch zu buchen und zu klären</h3><ul class="day-plan-booking-list">${list(items).map(item => `<li>${status(item.status)}<h4>${escape(item.title)}</h4>${item.detail ? `<p>${escape(item.detail)}</p>` : ''}${links(item.links)}</li>`).join('')}</ul></section>`;
  }
  function costs(items, note) {
    if (!list(items).length) return '';
    return `<section class="day-plan-section day-plan-costs"><p class="day-plan-eyebrow">Budget</p><h3>Kosten im Überblick</h3><dl>${list(items).map(item => `<div><dt>${escape(item.label)}${item.detail ? `<span>${escape(item.detail)}</span>` : ''}</dt><dd>${escape(item.amount)}</dd></div>`).join('')}</dl>${note ? `<p class="day-plan-text day-plan-cost-note">${escape(note)}</p>` : ''}</section>`;
  }
  function bullets(items, title, className) {
    if (!list(items).length) return '';
    return `<section class="day-plan-section ${escape(className)}"><h3>${escape(title)}</h3><ul class="day-plan-bullets">${list(items).map(item => `<li>${escape(item)}</li>`).join('')}</ul></section>`;
  }
  function render(plan) {
    if (!plan || !calendarUrl(plan.date)) return '';
    const headingId = 'day-plan-heading-' + plan.date;
    const gallery = list(plan.gallery).map(item => picture(item)).filter(Boolean);
    return `<article class="day-plan" aria-labelledby="${escape(headingId)}"><header class="day-plan-heading"><div><p class="day-plan-eyebrow">Euer Tag am ${escape(formatDate(plan.date))}</p><h2 id="${escape(headingId)}">${escape(plan.title)}</h2>${plan.subtitle ? `<p class="day-plan-subtitle">${escape(plan.subtitle)}</p>` : ''}</div>${status(plan.status)}</header>${plan.notice ? `<p class="day-plan-notice">${escape(plan.notice)}</p>` : ''}${picture(plan.hero, true)}${window.TripRouteMaps?.forDay(plan.date) || ''}${routes(plan.route)}<div class="day-plan-columns">${timeline(plan.timeline)}<div class="day-plan-sidebar">${bookings(plan.bookings)}${costs(plan.costs, plan.costNote)}</div></div>${gallery.length ? `<section class="day-plan-gallery-section" aria-label="Bilder zum Tagesplan"><h3>Darauf könnt ihr euch freuen</h3><div class="day-plan-gallery">${gallery.join('')}</div></section>` : ''}<div class="day-plan-info-grid">${bullets(plan.packing, 'Das kommt mit', 'day-plan-packing')}${bullets(plan.notes, 'Gut zu wissen', 'day-plan-notes')}</div>${list(plan.sources).length || plan.updated ? `<footer class="day-plan-sources"><h3>Quellen und Planung</h3>${plan.updated ? `<p>Zuletzt geprüft am ${escape(plan.updated)}.</p>` : ''}${links(plan.sources)}</footer>` : ''}</article>`;
  }
  function summary(plan) {
    if (!plan || !calendarUrl(plan.date)) return '';
    const firstBooking = list(plan.bookings)[0];
    return `<div class="day-plan-summary">${status(plan.status)}<h3>${escape(plan.title)}</h3>${plan.subtitle ? `<p>${escape(plan.subtitle)}</p>` : ''}<p class="day-plan-summary-note">Die Uhrzeiten sind Planwerte. Den ausführlichen Tagesablauf mit Routen und Bildern findet ihr unten.</p>${firstBooking ? `<div class="day-plan-summary-booking">${status(firstBooking.status)}<strong>${escape(firstBooking.title)}</strong>${links(list(firstBooking.links).slice(0, 1))}</div>` : ''}</div>`;
  }
  function stageLinks(plans, stopId) {
    const entries = (Array.isArray(plans) ? plans : Object.values(plans || {})).filter(plan => plan && calendarUrl(plan.date) && list(plan.stopIds).includes(stopId));
    if (!entries.length) return '';
    return `<section class="day-plan-stage-links" aria-label="Tagespläne für diese Etappe">${entries.map(plan => `<a class="day-plan-stage-link" href="${escape(calendarUrl(plan.date))}"><span class="day-plan-stage-date">${escape(formatDate(plan.date))}</span><span><strong>${escape(plan.title)}</strong><span>Zeiten, Routen, Bilder und offene Buchungen</span></span><span class="day-plan-stage-arrow" aria-hidden="true">→</span></a>`).join('')}</section>`;
  }

  window.DayPlanView = {render, summary, stageLinks};
}());
