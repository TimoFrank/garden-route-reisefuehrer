(function () {
  'use strict';

  const palette = ['#a94628', '#386f79', '#66743b', '#7e5278', '#b2702d', '#326e55', '#4c60a0'];
  const kinds = [{id: 'stage', label: 'Etappen'}, {id: 'day', label: 'Tagespläne'}, {id: 'excursion', label: 'Ausflüge'}];
  const instances = new Map();
  let counter = 0;
  let observer;
  const escape = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const data = () => window.TRIP_ROUTES || {places: {}, routes: {}, stageRouteIds: []};
  const allRoutes = () => Object.values(data().routes || {});
  const routeById = id => (data().routes || {})[id];
  const placeById = id => (data().places || {})[id];
  const validPoint = point => point && Number.isFinite(point.lat) && Number.isFinite(point.lng) && Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180;
  const routePlaces = route => (route?.waypointIds || []).map(placeById).filter(validPoint);
  const routeKind = route => kinds.some(kind => kind.id === route?.kind) ? route.kind : 'excursion';
  const validGeometry = route => route?.geometry?.type === 'LineString' && Array.isArray(route.geometry.coordinates) && route.geometry.coordinates.length > 1 && route.geometry.coordinates.every(point => Array.isArray(point) && point.length >= 2 && Number.isFinite(point[0]) && Number.isFinite(point[1]) && Math.abs(point[0]) <= 180 && Math.abs(point[1]) <= 90);

  function safeUrl(value) {
    try {
      const url = new URL(String(value || ''));
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  }
  function uniqueIds(ids) { return [...new Set(Array.isArray(ids) ? ids : [])].filter(id => routeById(id)); }
  function stageIds(ids) {
    const allowed = new Set(ids);
    return uniqueIds(data().stageRouteIds || []).filter(id => allowed.has(id));
  }
  function selectedRoutes(ids, selected) { return selected ? [routeById(selected)].filter(Boolean) : stageIds(ids).map(routeById); }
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
    return values.length ? '<p class="route-map__stats">' + values.map(value => '<span>' + escape(value) + '</span>').join('') + '</p>' : '';
  }
  function overviewDistance(routes) {
    const total = routes.length && routes.every(route => Number.isFinite(route.distanceMeters)) ? routes.reduce((sum, route) => sum + route.distanceMeters, 0) : null;
    const value = distance(total);
    return value ? '<p class="route-map__stats">Gesamtdistanz ' + escape(value) + '</p>' : '';
  }
  function routeChoiceLabel(route) {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(route.date || '') ? route.date.slice(8) + '.' + route.date.slice(5, 7) + '.' : '';
    return (date ? date + ' · ' : '') + route.title;
  }
  function navigation(route) {
    const links = Array.isArray(route.navigationLinks) ? route.navigationLinks.filter(link => safeUrl(link.url)) : [];
    if (links.length) return '<div class="route-map__navigation-group">' + links.map(link => {
      const label = link.label || 'Google Maps öffnen';
      return '<a class="route-map__navigation" href="' + escape(safeUrl(link.url)) + '" target="_blank" rel="noopener noreferrer" aria-label="' + escape(label) + '">' + escape(label) + ' <span aria-hidden="true">↗</span></a>';
    }).join('') + '</div>';
    const url = safeUrl(route.googleUrl);
    return url ? '<a class="route-map__navigation" href="' + escape(url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + escape(route.title) + ' in Google Maps öffnen">In Google Maps navigieren <span aria-hidden="true">↗</span></a>' : '';
  }
  function selectionContent(ids, selected, options = {}) {
    const routes = selectedRoutes(ids, selected);
    if (!routes.length) return '<p class="route-map__empty">Für diese Auswahl ist noch keine Fahrtroute hinterlegt.</p>';
    if (options.overviewOnly) return overviewDistance(routes);
    if (!selected) return '<div class="route-map__summary"><div><h3>Gesamte Reise</h3>' + stats(routes) + '</div><span class="route-map__count">' + routes.length + ' Fahrten</span></div>' +
      '<details class="route-map__disclosure"><summary>Etappen und Farben ansehen</summary><ol class="route-map__legend">' + routes.map((route, index) =>
        '<li><button type="button" data-route-select="' + escape(route.id) + '"><span class="route-map__swatch" style="background:' + palette[index % palette.length] + '" aria-hidden="true"></span><span>' + escape(routeChoiceLabel(route)) + '</span><span aria-hidden="true">›</span></button></li>'
      ).join('') + '</ol></details>';
    const route = routes[0];
    const places = routePlaces(route);
    const stopsTitle = 'Stopps und Hinweise' + (places.length ? '<span>' + places.length + ' Haltepunkte</span>' : '');
    return '<div class="route-map__summary"><div><h3>' + escape(route.title) + '</h3>' + stats(routes) + '</div>' + navigation(route) + '</div>' +
      (options.plainDetails ? '<section class="route-map__plain-details" aria-label="Stopps und Hinweise"><h3>' + stopsTitle + '</h3>' : '<details class="route-map__disclosure"><summary>' + stopsTitle + '</summary>') +
      (route.description ? '<p class="route-map__description">' + escape(route.description) + '</p>' : '') +
      (places.length ? '<ol class="route-map__stops" aria-label="Haltepunkte in Fahrtrichtung">' + places.map((place, index) => '<li><span class="route-map__stop-number" aria-hidden="true">' + (index + 1) + '</span><span>' + escape(place.label) + '</span></li>').join('') + '</ol>' : '') +
      (route.note ? '<p class="route-map__note">' + escape(route.note) + '</p>' : '') + (options.plainDetails ? '</section>' : '</details>') +
      (!validGeometry(route) ? '<p class="route-map__notice">Der Straßenverlauf ist noch nicht verfügbar. Die Karte zeigt die Haltepunkte. Nutzt für die Fahrt den Google-Maps-Link.</p>' : '');
  }
  function availableKinds(ids) { return kinds.filter(kind => ids.some(id => routeKind(routeById(id)) === kind.id)); }
  function regions(ids) {
    const names = new Set(ids.map(routeById).filter(route => routeKind(route) === 'excursion').flatMap(route => route.stopIds || []));
    return (window.GUIDE_STOPS || []).filter(stop => names.has(stop.id));
  }
  function regionForRoute(route, available) {
    const activityStop = (route?.activityKey || '').split('/')[0];
    return available.find(stop => stop.id === activityStop)?.id || [...(route?.stopIds || [])].reverse().find(id => available.some(stop => stop.id === id)) || available[0]?.id || '';
  }
  function filteredRoutes(state) {
    return state.ids.map(routeById).filter(route => routeKind(route) === state.kind &&
      (state.kind !== 'excursion' || state.stopScope || !state.region || (route.stopIds || []).includes(state.region)))
      .sort((first, second) => state.kind === 'day' ? String(first.date || '9999').localeCompare(String(second.date || '9999')) : 0);
  }
  function controlsMarkup(state) {
    if (state.overviewOnly) return '';
    const groups = availableKinds(state.ids);
    if (state.ids.length < 2 && !state.overview) return '';
    const places = regions(state.ids);
    const showPlaces = state.kind === 'excursion' && !state.stopScope && places.length > 1;
    const choices = filteredRoutes(state);
    const allStages = state.kind === 'stage' && state.overview && stageIds(state.ids).length;
    const options = (allStages ? '<option value=""' + (!state.selected ? ' selected' : '') + '>Gesamte Reise</option>' : '') + choices.map(route =>
      '<option value="' + escape(route.id) + '"' + (state.selected === route.id ? ' selected' : '') + '>' + escape(routeChoiceLabel(route)) + '</option>'
    ).join('');
    return (groups.length > 1 ? '<div class="route-map__kinds" role="group" aria-label="Routenart">' + groups.map(kind =>
      '<button type="button" data-route-kind="' + kind.id + '" aria-pressed="' + (state.kind === kind.id) + '">' + kind.label + '</button>'
    ).join('') + '</div>' : '') +
      '<div class="route-map__choose' + (showPlaces ? ' route-map__choose--two' : '') + '">' +
      (showPlaces ? '<div class="route-map__field"><label for="' + state.id + '-place">Ort auswählen</label><select id="' + state.id + '-place" data-route-map-place>' +
        places.map(stop => '<option value="' + escape(stop.id) + '"' + (stop.id === state.region ? ' selected' : '') + '>' + escape(stop.name) + '</option>').join('') + '</select></div>' : '') +
      (choices.length > 1 || allStages ? '<div class="route-map__field"><label for="' + state.id + '-select">Route auswählen</label><select id="' + state.id + '-select" data-route-map-select>' + options + '</select></div>' : '') + '</div>';
  }
  function render(options = {}) {
    const ids = uniqueIds(options.routeIds || data().stageRouteIds || []);
    if (!ids.length) return '';
    const overview = Boolean((options.overview || options.overviewOnly) && stageIds(ids).length);
    const overviewOnly = Boolean(options.overviewOnly && overview);
    const plainDetails = Boolean(options.plainDetails);
    const selected = overviewOnly ? '' : (ids.includes(options.selectedId) ? options.selectedId : (overview ? '' : ids[0]));
    const id = 'trip-route-map-' + (++counter);
    const title = options.title || 'Route auf der Karte';
    const state = {id, ids, overview, overviewOnly, plainDetails, selected, kind: selected ? routeKind(routeById(selected)) : 'stage', stopScope: options.stopId || ''};
    state.region = regionForRoute(routeById(selected), regions(ids));
    return '<section class="route-map' + (options.compact ? ' route-map--compact' : '') + (overviewOnly ? ' route-map--overview-only' : '') + '" data-trip-route-map data-map-id="' + id + '" data-route-ids="' + escape(JSON.stringify(ids)) + '" data-overview="' + overview + '" data-overview-only="' + overviewOnly + '" data-plain-details="' + plainDetails + '" data-selected-route="' + escape(selected) + '" data-route-kind="' + state.kind + '" data-route-region="' + escape(state.region) + '" data-stop-scope="' + escape(state.stopScope) + '" aria-labelledby="' + id + '-title">' +
      '<header class="route-map__heading"><h2 id="' + id + '-title">' + escape(title) + '</h2>' + (options.description ? '<p>' + escape(options.description) + '</p>' : '') + '</header>' +
      '<div class="route-map__controls" data-route-map-controls>' + controlsMarkup(state) + '</div>' +
      '<div class="route-map__toolbar"><button type="button" class="route-map__open" data-route-open aria-haspopup="dialog" aria-controls="' + id + '-dialog"><span aria-hidden="true">⛶</span> Karte groß öffnen</button><button type="button" class="route-map__fit" data-route-fit disabled>Route einpassen</button></div>' +
      '<div class="route-map__canvas-home" data-route-canvas-home><div class="route-map__canvas" id="' + id + '-canvas" role="region" aria-label="Straßenkarte für ' + escape(title) + '"><p class="route-map__loading">Die Karte wird beim Scrollen geladen.</p></div></div>' +
      '<p class="route-map__touch-hint">Zum Verschieben und Zoomen die große Karte öffnen.</p>' +
      '<p class="route-map__status" data-route-map-status role="status" aria-live="polite" hidden></p>' +
      '<div class="route-map__details" data-route-map-details>' + selectionContent(ids, selected, state) + '</div>' +
      '<footer class="route-map__footer">' + (overviewOnly ? '' : '<p>Fahrzeit ohne Pausen. Startpunkt in Google Maps anpassbar.</p>') + '<p><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a> · <a href="https://project-osrm.org/" target="_blank" rel="noopener noreferrer">OSRM</a></p></footer>' +
      '<dialog class="route-map__dialog" id="' + id + '-dialog" aria-labelledby="' + id + '-dialog-title" data-route-dialog><header class="route-map__dialog-header"><div><h2 id="' + id + '-dialog-title" data-route-dialog-title>Routenkarte</h2><p>Verschieben und mit zwei Fingern zoomen</p></div><button type="button" data-route-close aria-label="Große Karte schließen" autofocus>Schließen <span aria-hidden="true">×</span></button></header>' +
      '<div class="route-map__dialog-map" data-route-dialog-map><button type="button" class="route-map__dialog-fit" data-route-fit disabled>Route einpassen</button></div><p class="route-map__dialog-status" data-route-dialog-status role="status" hidden></p><footer class="route-map__dialog-footer" data-route-dialog-footer></footer></dialog></section>';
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
    return render({routeIds: routes.map(route => route.id), selectedId: defaultId, stopId, title: 'Fahrtrouten bei ' + (stops.find(stop => stop.id === stopId)?.name || stopId), ...options});
  }
  function forDay(date, options = {}) {
    const routes = allRoutes().filter(route => route.date === date).sort((first, second) => Number(second.kind === 'day') - Number(first.kind === 'day'));
    return render({routeIds: routes.map(route => route.id), title: 'Route für diesen Tag', ...options});
  }
  function showStatus(state, message) {
    for (const element of state.element.querySelectorAll('[data-route-map-status],[data-route-dialog-status]')) {
      element.textContent = message;
      element.hidden = !message;
    }
  }
  function fit(state) {
    if (state.map && state.bounds?.isValid()) {
      state.map.invalidateSize({pan: false});
      state.map.fitBounds(state.bounds, {padding: [28, 28], maxZoom: 15, animate: false});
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
        icon: window.L.divIcon({className: 'route-map__marker', html: '<span style="background:' + color + '">' + escape(number) + '</span>', iconSize: [width, 32], iconAnchor: [width / 2, 16]})
      }).addTo(state.layers);
      marker.bindTooltip('<strong>' + escape(place.label) + '</strong>', {direction: 'top', offset: [0, -16]});
      marker.bindPopup('<strong>' + escape(place.label) + '</strong><p>Halt ' + escape(number) + '</p>');
      state.bounds.extend([place.lat, place.lng]);
    }
  }
  function draw(state) {
    if (!state.map) return;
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
        if (!state.selected) line.on('click', () => {
          if (state.overviewOnly) {
            restoreInline(state, false);
            window.location.hash = 'route/' + encodeURIComponent(route.id);
          } else chooseRoute(state, route.id);
        });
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
  function updateDialog(state) {
    const routes = selectedRoutes(state.ids, state.selected);
    state.dialog.querySelector('[data-route-dialog-title]').textContent = state.selected ? routes[0]?.title || 'Routenkarte' : 'Gesamte Reise';
    state.dialog.querySelector('[data-route-dialog-footer]').innerHTML = state.overviewOnly ? overviewDistance(routes) : stats(routes) +
      (state.selected && routes[0] ? navigation(routes[0]) : '<p>Tippt eine farbige Strecke an, um ihre Navigation zu öffnen.</p>');
  }
  function chooseRoute(state, selected, focus) {
    if (selected && !state.ids.includes(selected)) return;
    if (!selected && !state.overview) return;
    state.selected = selected;
    state.kind = selected ? routeKind(routeById(selected)) : 'stage';
    if (state.kind === 'excursion' && !state.stopScope && !(routeById(selected)?.stopIds || []).includes(state.region)) state.region = regionForRoute(routeById(selected), regions(state.ids));
    state.choices[state.kind] = {selected, region: state.region};
    state.element.dataset.selectedRoute = selected;
    state.element.dataset.routeKind = state.kind;
    state.element.dataset.routeRegion = state.region;
    state.element.querySelector('[data-route-map-controls]').innerHTML = controlsMarkup(state);
    state.element.querySelector('[data-route-map-details]').innerHTML = selectionContent(state.ids, selected, state);
    updateDialog(state);
    draw(state);
    if (focus) state.element.querySelector(focus)?.focus({preventScroll: true});
  }
  function chooseKind(state, kind) {
    if (!availableKinds(state.ids).some(item => item.id === kind)) return;
    const previous = routeById(state.selected);
    const remembered = state.choices[kind];
    state.kind = kind;
    state.region = remembered?.region || regionForRoute(previous, regions(state.ids));
    const choices = filteredRoutes(state);
    const selected = remembered && ((!remembered.selected && kind === 'stage' && state.overview) || choices.some(route => route.id === remembered.selected))
      ? remembered.selected : (kind === 'stage' && state.overview ? '' : choices[0]?.id);
    if (selected != null) chooseRoute(state, selected, '[data-route-kind="' + kind + '"]');
  }
  function setInteractions(state, active) {
    if (!state.map) return;
    for (const name of ['dragging', 'touchZoom', 'doubleClickZoom']) state.map[name]?.[active ? 'enable' : 'disable']();
    state.canvas.classList.toggle('route-map__canvas--active', active);
  }
  function restoreInline(state, restoreFocus = true) {
    if (!state.expanded) return;
    state.expanded = false;
    state.home.appendChild(state.canvas);
    state.home.style.minHeight = '';
    document.body.style.overflow = state.previousBodyOverflow;
    document.documentElement.style.overflow = state.previousRootOverflow;
    if (state.dialog.open) state.dialog.close();
    setInteractions(state, !state.coarse);
    if (!state.disposed) requestAnimationFrame(() => { if (!state.disposed) fit(state); });
    if (restoreFocus && state.openButton.isConnected) {
      window.scrollTo(state.scrollX, state.scrollY);
      state.openButton.focus({preventScroll: true});
    }
  }
  function openExpanded(state) {
    if (state.expanded || state.disposed) return;
    initialize(state);
    if (typeof state.dialog.showModal !== 'function') {
      showStatus(state, state.overviewOnly ? 'Die große Karte wird in diesem Browser nicht unterstützt. Die Etappenlinks auf dieser Seite bleiben verfügbar.' : 'Die große Karte wird in diesem Browser nicht unterstützt. Die Google-Maps-Navigation steht unter der Karte bereit.');
      return;
    }
    state.scrollX = window.scrollX;
    state.scrollY = window.scrollY;
    state.previousBodyOverflow = document.body.style.overflow;
    state.previousRootOverflow = document.documentElement.style.overflow;
    state.home.style.minHeight = state.canvas.getBoundingClientRect().height + 'px';
    state.dialog.querySelector('[data-route-dialog-map]').appendChild(state.canvas);
    updateDialog(state);
    state.expanded = true;
    try {
      state.dialog.showModal();
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      setInteractions(state, true);
      requestAnimationFrame(() => { if (!state.disposed && state.expanded) fit(state); });
    } catch {
      restoreInline(state);
      showStatus(state, state.overviewOnly ? 'Die große Karte konnte nicht geöffnet werden. Die Etappenlinks auf dieser Seite bleiben verfügbar.' : 'Die große Karte konnte nicht geöffnet werden. Die Google-Maps-Navigation bleibt verfügbar.');
    }
  }
  function initialize(state) {
    if (state.map || !state.element.isConnected || state.disposed) return;
    if (!window.L?.map) {
      state.canvas.innerHTML = '<p class="route-map__loading">Die interaktive Karte konnte nicht geladen werden.</p>';
      showStatus(state, state.overviewOnly ? 'Die Etappenlinks auf dieser Seite bleiben verfügbar.' : 'Die Google-Maps-Navigation und die Stopps bleiben verfügbar.');
      return;
    }
    state.canvas.replaceChildren();
    state.coarse = window.matchMedia?.('(pointer: coarse)').matches === true;
    state.element.classList.toggle('route-map--touch', state.coarse);
    try {
      state.map = window.L.map(state.canvas, {scrollWheelZoom: false, dragging: !state.coarse, touchZoom: !state.coarse, doubleClickZoom: !state.coarse, keyboard: true, zoomControl: false, tapHold: false});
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
        showStatus(state, state.overviewOnly ? 'Die Hintergrundkarte ist teilweise nicht geladen. Die Etappenlinks auf dieser Seite bleiben verfügbar.' : 'Die Hintergrundkarte ist teilweise nicht geladen. Straßenroute und Google-Maps-Navigation bleiben verfügbar.');
      });
      state.tiles.on('load', () => { if (!state.tileErrors) showStatus(state, ''); });
      state.tiles.addTo(state.map);
      state.layers = window.L.featureGroup().addTo(state.map);
      for (const button of state.element.querySelectorAll('[data-route-fit]')) button.disabled = false;
      setInteractions(state, !state.coarse);
      draw(state);
      if (window.ResizeObserver) {
        state.resizeObserver = new ResizeObserver(() => { if (state.map && state.element.isConnected) state.map.invalidateSize({pan: false}); });
        state.resizeObserver.observe(state.canvas);
      }
    } catch {
      if (state.map) { state.map.remove(); state.map = null; }
      state.canvas.innerHTML = '<p class="route-map__loading">Die interaktive Karte konnte nicht geladen werden.</p>';
      for (const button of state.element.querySelectorAll('[data-route-fit]')) button.disabled = true;
      showStatus(state, state.overviewOnly ? 'Die Etappenlinks auf dieser Seite bleiben verfügbar.' : 'Die Google-Maps-Navigation und die Stopps bleiben verfügbar.');
    }
  }
  function clean(state) {
    state.disposed = true;
    restoreInline(state, false);
    observer?.unobserve(state.element);
    state.controller.abort();
    state.resizeObserver?.disconnect();
    if (state.map) { state.map.remove(); state.map = null; }
    instances.delete(state.element);
  }
  function dispose(root = document) {
    for (const state of instances.values()) {
      if (root === document || root === state.element || root?.contains?.(state.element) || !state.element.isConnected) clean(state);
    }
  }
  function mount(root = document) {
    if (!root) return;
    for (const state of instances.values()) if (!state.element.isConnected) clean(state);
    const elements = [...(root.querySelectorAll?.('[data-trip-route-map]') || [])];
    if (root.matches?.('[data-trip-route-map]')) elements.unshift(root);
    for (const element of elements) {
      if (instances.has(element)) continue;
      let ids;
      try { ids = uniqueIds(JSON.parse(element.dataset.routeIds || '[]')); } catch { continue; }
      const controller = new AbortController();
      const state = {
        element, ids, id: element.dataset.mapId, overview: element.dataset.overview === 'true',
        overviewOnly: element.dataset.overviewOnly === 'true', plainDetails: element.dataset.plainDetails === 'true',
        selected: element.dataset.selectedRoute || '', kind: element.dataset.routeKind || 'stage',
        region: element.dataset.routeRegion || '', stopScope: element.dataset.stopScope || '',
        canvas: element.querySelector('.route-map__canvas'), home: element.querySelector('[data-route-canvas-home]'),
        dialog: element.querySelector('[data-route-dialog]'), openButton: element.querySelector('[data-route-open]'),
        controller, choices: {}, tileErrors: 0, expanded: false, coarse: true
      };
      if (!state.canvas || !state.dialog || !ids.length) continue;
      state.choices[state.kind] = {selected: state.selected, region: state.region};
      instances.set(element, state);
      element.addEventListener('change', event => {
        if (event.target.matches('[data-route-map-select]')) chooseRoute(state, event.target.value, '[data-route-map-select]');
        if (event.target.matches('[data-route-map-place]')) {
          state.region = event.target.value;
          const first = filteredRoutes(state)[0];
          if (first) chooseRoute(state, first.id, '[data-route-map-place]');
        }
      }, {signal: controller.signal});
      element.addEventListener('click', event => {
        const button = event.target.closest?.('button');
        if (!button || !element.contains(button)) return;
        if (button.hasAttribute('data-route-kind')) chooseKind(state, button.dataset.routeKind);
        else if (button.hasAttribute('data-route-select')) chooseRoute(state, button.dataset.routeSelect, '[data-route-map-select], [data-route-open]');
        else if (button.hasAttribute('data-route-fit')) fit(state);
        else if (button.hasAttribute('data-route-open')) openExpanded(state);
        else if (button.hasAttribute('data-route-close')) restoreInline(state);
      }, {signal: controller.signal});
      state.dialog.addEventListener('cancel', event => { event.preventDefault(); restoreInline(state); }, {signal: controller.signal});
      state.dialog.addEventListener('close', () => restoreInline(state), {signal: controller.signal});
      updateDialog(state);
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
