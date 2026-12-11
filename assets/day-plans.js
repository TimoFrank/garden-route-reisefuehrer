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
