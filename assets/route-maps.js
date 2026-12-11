(function () {
  'use strict';

  const palette = ['#a94628', '#386f79', '#66743b', '#7e5278', '#b2702d', '#326e55', '#4c60a0'];
  const instances = new Map();
  let counter = 0;
  let observer;

  const escape = value => String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
  const data = () => window.TRIP_ROUTES || {places: {}, routes: {}, stageRouteIds: []};
  const allRoutes = () => Object.values(data().routes || {});
  const routeById = id => (data().routes || {})[id];
  const placeById = id => (data().places || {})[id];
  const validPoint = point => point && Number.isFinite(point.lat) && Number.isFinite(point.lng) && Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180;
  const routePlaces = route => (route?.waypointIds || []).map(placeById).filter(validPoint);
  const validGeometry = route => route?.geometry?.type === 'LineString' && Array.isArray(route.geometry.coordinates) && route.geometry.coordinates.length > 1 && route.geometry.coordinates.every(point => Array.isArray(point) && point.length >= 2 && Number.isFinite(point[0]) && Number.isFinite(point[1]) && Math.abs(point[0]) <= 180 && Math.abs(point[1]) <= 90);

  function safeUrl(value) {
    try {
      const url = new URL(String(value || ''));
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch {
      return '';
    }
  }
  function uniqueIds(ids) {
    return [...new Set(Array.isArray(ids) ? ids : [])].filter(id => routeById(id));
  }
  function stageIds(ids) {
    const allowed = new Set(ids);
    return uniqueIds(data().stageRouteIds || []).filter(id => allowed.has(id));
  }
  function selectedRoutes(ids, selected) {
    return selected ? [routeById(selected)].filter(Boolean) : stageIds(ids).map(routeById);
  }
  function distance(value) {
    if (!Number.isFinite(value) || value < 0) return '';
    return 'ca. ' + new Intl.NumberFormat('de-DE', {maximumFractionDigits: value < 10000 ? 1 : 0}).format(value / 1000) + ' km';
  }
  function duration(value) {
    if (!Number.isFinite(value) || value < 0) return '';
    const minutes = Math.max(1, Math.round(value / 300) * 5);
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;
    return 'ca. ' + (hours ? hours + ' Std.' + (remaining ? ' ' : '') : '') + (remaining || !hours ? remaining + ' Min.' : '');
  }
  function stats(routes) {
    const total = key => routes.length && routes.every(route => Number.isFinite(route[key])) ? routes.reduce((sum, route) => sum + route[key], 0) : null;
    const values = [distance(total('distanceMeters')), duration(total('durationSeconds'))].filter(Boolean);
    return values.length ? `<p class="route-map__stats">${values.map(value => `<span>${escape(value)}</span>`).join('')}<span class="route-map__stats-label">Reine Fahrstrecke und Fahrzeit</span></p>` : '';
  }
  function navigation(route, small = false) {
    const links = Array.isArray(route.navigationLinks) ? route.navigationLinks.filter(link => safeUrl(link.url)) : [];
    if (links.length) return `<div class="route-map__navigation-group${small ? ' route-map__navigation-group--small' : ''}">${links.map(link => `<a class="route-map__navigation${small ? ' route-map__navigation--small' : ''}" href="${escape(safeUrl(link.url))}" target="_blank" rel="noopener noreferrer" aria-label="${escape(link.label || route.title)} in Google Maps öffnen">${escape(link.label || 'Google Maps öffnen')} <span aria-hidden="true">↗</span></a>`).join('')}</div>`;
    const url = safeUrl(route.googleUrl);
    return url ? `<a class="route-map__navigation${small ? ' route-map__navigation--small' : ''}" href="${escape(url)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(route.title)} in Google Maps öffnen">${small ? 'Google Maps' : 'In Google Maps navigieren'} <span aria-hidden="true">↗</span></a>` : '';
  }
  function selectionContent(ids, selected) {
    const routes = selectedRoutes(ids, selected);
    if (!routes.length) return '<p class="route-map__empty">Für diese Auswahl ist noch keine Fahrtroute hinterlegt.</p>';
    if (!selected) {
      return `<div class="route-map__summary"><h3>Alle Reiseetappen</h3>${stats(routes)}</div><ol class="route-map__legend">${routes.map((route, index) => `<li><button type="button" data-route-select="${escape(route.id)}"><span class="route-map__swatch" style="background:${palette[index % palette.length]}" aria-hidden="true"></span><span>${escape(route.title)}</span></button>${navigation(route, true)}</li>`).join('')}</ol>`;
    }
    const route = routes[0];
    const places = routePlaces(route);
    return `<div class="route-map__summary"><div><h3>${escape(route.title)}</h3>${route.description ? `<p>${escape(route.description)}</p>` : ''}${stats(routes)}</div>${navigation(route)}</div>${places.length ? `<ol class="route-map__stops" aria-label="Haltepunkte in Fahrtrichtung">${places.map((place, index) => `<li><span class="route-map__stop-number" aria-hidden="true">${index + 1}</span><span>${escape(place.label)}</span></li>`).join('')}</ol>` : ''}${route.note ? `<p class="route-map__note">${escape(route.note)}</p>` : ''}${!validGeometry(route) ? '<p class="route-map__notice">Für diese Anfahrt sind die Haltepunkte eingetragen. Der Straßenverlauf ist noch nicht verfügbar. Nutzt dafür den Google-Maps-Link.</p>' : ''}`;
  }
  function optionsMarkup(ids, overview, selected) {
    const groups = [
      {kind: 'stage', label: 'Etappen'},
      {kind: 'day', label: 'Tagesrouten'},
      {kind: 'excursion', label: 'Ausflugsanfahrten'}
    ];
    let markup = overview && stageIds(ids).length ? `<option value=""${!selected ? ' selected' : ''}>Alle Etappen im Überblick</option>` : '';
    for (const group of groups) {
      const routes = ids.map(routeById).filter(route => route.kind === group.kind);
      if (routes.length) markup += `<optgroup label="${group.label}">${routes.map(route => `<option value="${escape(route.id)}"${route.id === selected ? ' selected' : ''}>${escape(route.title)}</option>`).join('')}</optgroup>`;
    }
    const other = ids.map(routeById).filter(route => !groups.some(group => group.kind === route.kind));
    return markup + other.map(route => `<option value="${escape(route.id)}"${route.id === selected ? ' selected' : ''}>${escape(route.title)}</option>`).join('');
  }
  function render(options = {}) {
    const ids = uniqueIds(options.routeIds || data().stageRouteIds || []);
    if (!ids.length) return '';
    const overview = Boolean(options.overview && stageIds(ids).length);
    const selected = ids.includes(options.selectedId) ? options.selectedId : (overview ? '' : ids[0]);
    const id = 'trip-route-map-' + (++counter);
    const title = options.title || 'Eure Route auf der Karte';
    return `<section class="route-map${options.compact ? ' route-map--compact' : ''}" data-trip-route-map data-route-ids="${escape(JSON.stringify(ids))}" data-overview="${overview}" data-selected-route="${escape(selected)}" aria-labelledby="${id}-title">
      <header class="route-map__heading"><div><p class="route-map__eyebrow">Unterwegs</p><h2 id="${id}-title">${escape(title)}</h2>${options.description ? `<p>${escape(options.description)}</p>` : ''}</div></header>
      ${ids.length > 1 || overview ? `<div class="route-map__choose"><label for="${id}-select">Route auswählen</label><select id="${id}-select" data-route-map-select>${optionsMarkup(ids, overview, selected)}</select></div>` : ''}
      <div class="route-map__canvas" id="${id}-canvas" role="region" aria-label="Interaktive Straßenkarte für ${escape(title)}"><p class="route-map__loading">Die Straßenkarte wird beim Scrollen geladen.</p></div>
      <div class="route-map__toolbar"><button type="button" class="route-map__fit" data-route-fit disabled>Ganze Route zeigen</button><button type="button" class="route-map__interaction" data-route-interaction aria-pressed="false" disabled>Karte bedienen</button><span class="route-map__gesture">Vergrößern mit + und −</span></div>
      <p class="route-map__status" data-route-map-status role="status" aria-live="polite" hidden></p>
      <div class="route-map__details" data-route-map-details>${selectionContent(ids, selected)}</div>
      <footer class="route-map__footer"><p>Die Startpunkte sind öffentliche Orte. Eure genaue Abfahrt könnt ihr in Google Maps anpassen. Fahrzeiten gelten ohne Pausen und Live-Verkehr.</p><p>Straßen und Routen: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> · <a href="https://project-osrm.org/" target="_blank" rel="noopener noreferrer">OSRM</a></p></footer>
    </section>`;
  }
  function routeIdForActivity(activityKey) {
    return allRoutes().find(route => route.activityKey === activityKey || (Array.isArray(route.activityKeys) && route.activityKeys.includes(activityKey)))?.id || '';
  }
  function forActivity(activityKey) {
    const id = routeIdForActivity(activityKey);
    return id ? render({routeIds: [id], title: 'Anfahrt zum Ausflug'}) : '';
  }
  function forStage(stopId, options = {}) {
    const routes = allRoutes().filter(route => (route.stopIds || []).includes(stopId));
    const stops = window.GUIDE_STOPS || [];
    const index = stops.findIndex(stop => stop.id === stopId);
    const incoming = index > 0 ? (data().stageRouteIds || [])[index - 1] : '';
    const priority = route => route.id === incoming ? 0 : route.kind === 'day' ? 1 : route.kind === 'excursion' ? 2 : 3;
    routes.sort((first, second) => priority(first) - priority(second));
    const defaultId = routes.find(route => route.id === incoming)?.id || routes.find(route => route.kind === 'excursion')?.id || routes[0]?.id;
    return render({routeIds: routes.map(route => route.id), selectedId: defaultId, title: 'Fahrtrouten rund um ' + (stops.find(stop => stop.id === stopId)?.name || stopId), ...options});
  }
  function forDay(date, options = {}) {
    const routes = allRoutes().filter(route => route.date === date).sort((first, second) => Number(second.kind === 'day') - Number(first.kind === 'day'));
    return render({routeIds: routes.map(route => route.id), title: 'Die Fahrtroute für euren Tag', ...options});
  }
  function showStatus(state, message) {
    const element = state.element.querySelector('[data-route-map-status]');
    element.textContent = message;
    element.hidden = !message;
  }
  function fit(state) {
    if (state.map && state.bounds?.isValid()) {
      state.map.invalidateSize({pan: false});
      state.map.fitBounds(state.bounds, {padding: [30, 30], maxZoom: 15, animate: false});
    }
  }
  function markPlaces(state, places, color) {
    const groups = new Map();
    for (const [index, place] of places.entries()) {
      const key = place.lat.toFixed(5) + ',' + place.lng.toFixed(5);
      if (groups.has(key)) groups.get(key).indices.push(index + 1);
      else groups.set(key, {place, indices: [index + 1]});
    }
    for (const {place, indices} of groups.values()) {
      const number = indices.join('/');
      const width = number.length > 2 ? 42 : 32;
      const marker = window.L.marker([place.lat, place.lng], {
        title: 'Halt ' + number + ': ' + place.label,
        keyboard: true,
        icon: window.L.divIcon({className: 'route-map__marker', html: `<span style="background:${color}">${escape(number)}</span>`, iconSize: [width, 32], iconAnchor: [width / 2, 16]})
      }).addTo(state.layers);
      marker.bindTooltip(`<strong>${escape(place.label)}</strong>`, {direction: 'top', offset: [0, -16]});
      marker.bindPopup(`<strong>${escape(place.label)}</strong><p>Halt ${escape(number)}</p>`);
      state.bounds.extend([place.lat, place.lng]);
    }
  }
  function draw(state) {
    if (!state.map) return;
    state.tileErrors = 0;
    showStatus(state, '');
    state.layers.clearLayers();
    state.bounds = window.L.latLngBounds([]);
    const routes = selectedRoutes(state.ids, state.selected);
    const overviewPlaces = [];
    const seen = new Set();
    for (const [index, route] of routes.entries()) {
      const color = state.selected ? palette[0] : palette[index % palette.length];
      if (validGeometry(route)) {
        window.L.geoJSON(route.geometry, {style: {color: '#fffefa', opacity: 0.92, weight: 8}, interactive: false}).addTo(state.layers);
        const line = window.L.geoJSON(route.geometry, {style: {color, opacity: 0.96, weight: 5}}).addTo(state.layers);
        line.bindTooltip(escape(route.title), {sticky: true});
        if (!state.selected) line.on('click', () => chooseRoute(state, route.id));
        state.bounds.extend(line.getBounds());
      }
      const places = routePlaces(route);
      if (state.selected) markPlaces(state, places, color);
      else for (const place of [places[0], places[places.length - 1]].filter(Boolean)) {
        const key = place.lat.toFixed(5) + ',' + place.lng.toFixed(5);
        if (!seen.has(key)) { overviewPlaces.push(place); seen.add(key); }
      }
    }
    if (!state.selected) markPlaces(state, overviewPlaces, '#203b36');
    if (state.bounds.isValid()) fit(state);
    else state.map.setView([-34.05, 22.25], 7);
    if (!state.tileErrors) showStatus(state, '');
  }
  function chooseRoute(state, selected) {
    if (selected && !state.ids.includes(selected)) return;
    if (!selected && !state.overview) return;
    state.selected = selected;
    state.element.dataset.selectedRoute = selected;
    const select = state.element.querySelector('[data-route-map-select]');
    if (select) select.value = selected;
    state.element.querySelector('[data-route-map-details]').innerHTML = selectionContent(state.ids, selected);
    draw(state);
  }
  function toggleInteraction(state) {
    if (!state.map) return;
    state.interactive = !state.interactive;
    const active = state.interactive;
    state.element.classList.toggle('route-map--interactive', active);
    state.map.dragging[active ? 'enable' : 'disable']();
    state.map.touchZoom[active ? 'enable' : 'disable']();
    state.map.doubleClickZoom[active ? 'enable' : 'disable']();
    const button = state.element.querySelector('[data-route-interaction]');
    button.setAttribute('aria-pressed', String(active));
    button.textContent = active ? 'Karte sperren' : 'Karte bedienen';
  }
  function initialize(state) {
    if (state.map || !state.element.isConnected || state.disposed) return;
    if (!window.L?.map) {
      state.canvas.innerHTML = '<p class="route-map__loading">Die interaktive Karte konnte nicht geladen werden.</p>';
      showStatus(state, 'Haltepunkte und Google-Maps-Navigation stehen weiterhin unten bereit.');
      return;
    }
    state.canvas.replaceChildren();
    const coarse = window.matchMedia?.('(pointer: coarse)').matches === true;
    state.coarse = coarse;
    state.element.classList.toggle('route-map--touch', coarse);
    try {
      state.map = window.L.map(state.canvas, {scrollWheelZoom: false, dragging: !coarse, touchZoom: !coarse, doubleClickZoom: !coarse, keyboard: true, zoomControl: false, tapHold: false});
      state.map.attributionControl.setPrefix('<a href="https://leafletjs.com/" target="_blank" rel="noopener noreferrer">Leaflet</a>');
      window.L.control.zoom({position: 'topright', zoomInTitle: 'Vergrößern', zoomOutTitle: 'Verkleinern'}).addTo(state.map);
      window.L.control.scale({imperial: false, position: 'bottomleft'}).addTo(state.map);
      state.tiles = window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        minZoom: 4, maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
        referrerPolicy: 'strict-origin-when-cross-origin'
      });
      state.tiles.on('tileerror', () => {
        state.tileErrors += 1;
        showStatus(state, 'Ein Teil der Hintergrundkarte konnte nicht geladen werden. Route, Haltepunkte und Google-Maps-Navigation bleiben verfügbar.');
      });
      state.tiles.on('load', () => { if (!state.tileErrors) showStatus(state, ''); });
      state.tiles.addTo(state.map);
      state.layers = window.L.featureGroup().addTo(state.map);
      state.element.querySelector('[data-route-fit]').disabled = false;
      state.element.querySelector('[data-route-interaction]').disabled = false;
      draw(state);
      if (window.ResizeObserver) {
        state.resizeObserver = new ResizeObserver(() => {
          if (state.map && state.element.isConnected) state.map.invalidateSize({pan: false});
        });
        state.resizeObserver.observe(state.canvas);
      }
    } catch {
      if (state.map) { state.map.remove(); state.map = null; }
      state.canvas.innerHTML = '<p class="route-map__loading">Die interaktive Karte konnte nicht geladen werden.</p>';
      showStatus(state, 'Haltepunkte und Google-Maps-Navigation stehen weiterhin unten bereit.');
    }
  }
  function clean(state) {
    state.disposed = true;
    observer?.unobserve(state.element);
    state.controller.abort();
    state.resizeObserver?.disconnect();
    if (state.map) { state.map.remove(); state.map = null; }
    instances.delete(state.element);
  }
  function dispose(root = document) {
    for (const state of instances.values()) {
      if (root === document || root === state.element || root.contains?.(state.element) || !state.element.isConnected) clean(state);
    }
  }
  function mount(root = document) {
    for (const state of instances.values()) if (!state.element.isConnected) clean(state);
    const elements = [...(root.querySelectorAll?.('[data-trip-route-map]') || [])];
    if (root.matches?.('[data-trip-route-map]')) elements.unshift(root);
    for (const element of elements) {
      if (instances.has(element)) continue;
      let ids;
      try { ids = uniqueIds(JSON.parse(element.dataset.routeIds || '[]')); } catch { continue; }
      const controller = new AbortController();
      const state = {element, ids, overview: element.dataset.overview === 'true', selected: element.dataset.selectedRoute || '', canvas: element.querySelector('.route-map__canvas'), controller, tileErrors: 0, interactive: false};
      if (!state.canvas || !ids.length) continue;
      instances.set(element, state);
      element.addEventListener('change', event => {
        if (event.target.matches('[data-route-map-select]')) chooseRoute(state, event.target.value);
      }, {signal: controller.signal});
      element.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button || !element.contains(button)) return;
        if (button.hasAttribute('data-route-select')) chooseRoute(state, button.dataset.routeSelect);
        else if (button.hasAttribute('data-route-fit')) fit(state);
        else if (button.hasAttribute('data-route-interaction')) toggleInteraction(state);
      }, {signal: controller.signal});
      if (window.IntersectionObserver) {
        if (!observer) observer = new IntersectionObserver(entries => {
          for (const entry of entries) if (entry.isIntersecting) {
            const current = instances.get(entry.target);
            if (current) initialize(current);
            observer.unobserve(entry.target);
          }
        }, {rootMargin: '180px'});
        observer.observe(element);
      } else initialize(state);
    }
  }

  window.TripRouteMaps = {render, mount, dispose, forStage, forDay, forActivity, routeIdForActivity};
}());
