/** Activity list and detail views share source data, filters and Taiwan calendar logic. */
const EventsPage = (() => {
  const regions = {
    north: ['臺北市','新北市','基隆市','桃園市','新竹市','新竹縣'],
    central: ['苗栗縣','臺中市','彰化縣','南投縣','雲林縣'],
    south: ['嘉義市','嘉義縣','臺南市','高雄市','屏東縣'],
    east: ['宜蘭縣','花蓮縣','臺東縣'], islands: ['澎湖縣','金門縣','連江縣']
  };
  const filterKeys = ['q','city','region','status','when'];
  const state = { events: [], filters: { q:'', city:'', region:'all', status:'all', when:'any' }, limit:18, loaded:false, updated:'' };
  const esc = value => EventData.escapeHtml(value);
  const t = (key, values) => EventsUI.t(key, values);
  const $ = id => document.getElementById(id);
  function localCity(city) { return CityRegions.localizedName(city, EventsUI.lang()); }
  function dateText(value, options = {}) {
    if (!value) return '';
    try { return new Intl.DateTimeFormat(EventsUI.lang(), { timeZone:'Asia/Taipei', year:'numeric', month:'short', day:'numeric', ...options }).format(value); }
    catch { return new Intl.DateTimeFormat('en', { timeZone:'Asia/Taipei', year:'numeric', month:'short', day:'numeric', ...options }).format(value); }
  }
  function dateRange(timing) {
    if (!timing.start || !timing.end) return EventTimeline.label('unknown', EventsUI.lang());
    const start = dateText(timing.start), end = dateText(timing.end);
    return start === end ? start : `${start} — ${end}`;
  }
  function regionOf(city) {
    const canonical = CityRegions.canonicalName(city);
    return Object.keys(regions).find(region => regions[region].includes(canonical)) || '';
  }
  function dateWindow(when, now = new Date()) {
    if (when === 'any') return null;
    const local = new Date(new Date(now).getTime() + 8 * 60 * 60 * 1000);
    const year = local.getUTCFullYear(), month = local.getUTCMonth(), day = local.getUTCDate();
    let start = Date.UTC(year, month, day) - 8 * 60 * 60 * 1000, end = start + 86400000;
    if (when === 'weekend') {
      start += (local.getUTCDay() === 0 ? -1 : 6 - local.getUTCDay()) * 86400000;
      end = start + 2 * 86400000;
    } else if (when === 'month') {
      start = Date.UTC(year, month, 1) - 8 * 60 * 60 * 1000;
      end = Date.UTC(year, month + 1, 1) - 8 * 60 * 60 * 1000;
    }
    return { start, end };
  }
  function filterEvents(events, filters, now = new Date()) {
    const query = filters.q.trim().toLocaleLowerCase().replace(/臺/g,'台');
    const window = dateWindow(filters.when, now);
    return EventTimeline.prepareEvents(events, { now }).filter(event => {
      const timing = EventTimeline.statusOf(event, { now });
      if (filters.region !== 'all' && regionOf(event.city) !== filters.region) return false;
      if (filters.city && CityRegions.canonicalName(event.city) !== CityRegions.canonicalName(filters.city)) return false;
      if (filters.status !== 'all' && timing.status !== filters.status) return false;
      if (window && (!timing.start || !timing.end || timing.start.getTime() >= window.end || timing.end.getTime() < window.start)) return false;
      const haystack = [event.name, event.nameZh, event.desc, event.city, localCity(event.city), event.address, ...(event.Tags || [])].join(' ').toLocaleLowerCase().replace(/臺/g,'台');
      return !query || haystack.includes(query);
    });
  }
  function queryParams(filters = state.filters) {
    const params = new URLSearchParams({ lang: EventsUI.lang() });
    for (const key of filterKeys) if (filters[key] && !['all','any'].includes(filters[key])) params.set(key, filters[key]);
    return params;
  }
  function detailUrl(event) {
    const params = queryParams(); params.set('id', event.id);
    return `event_info.html?${params}`;
  }
  function badge(timing) { return `<span class="fair-status-badge" style="--status-color:${timing.color}">${esc(timing.label)}</span>`; }
  function cancelled(event) { return event.EventStatus === 'EventCancelled' ? `<p class="fair-cancelled">${esc(t('cancelled'))}</p>` : ''; }
  function external(url, text, className = '') {
    const safe = EventData.safeUrl(url);
    return safe ? `<a href="${esc(safe)}"${className ? ` class="${className}"` : ''} target="_blank" rel="noopener noreferrer">${esc(text)}</a>` : '';
  }
  function saveAttributes(event) {
    return typeof FavoritesManager === 'undefined' ? '' : FavoritesManager.buttonAttributes({
      id:`event_${event.id}`, name:event.name, city:localCity(event.city), img:event.img, desc:event.desc,
      category:'itinerary', categoryLabel:t('pageTitle'), mapUrl:EventData.mapUrl(event), websiteUrl:EventData.safeUrl(event.WebsiteURL)
    });
  }
  function renderCard(event, now) {
    const timing = EventTimeline.statusOf(event, { now, lang:EventsUI.lang() }), href = esc(detailUrl(event));
    return `<article class="fair-card"><a class="fair-card-image" href="${href}" aria-label="${esc(event.name)}"><img src="${esc(event.img)}" alt="${esc(event.images[0]?.Name || event.name)}" loading="lazy">${badge(timing)}</a>
      <button type="button" class="fair-card-save" ${saveAttributes(event)} title="${esc(t('save'))}" aria-label="${esc(t('save'))}"><span aria-hidden="true">♡</span></button>
      <div class="fair-card-body"><div class="fair-card-meta"><span>${esc(localCity(event.city))}</span><span>${esc(dateRange(timing))}</span></div>
      <h3 class="fair-card-title"><a href="${href}">${esc(event.name)}</a></h3>${cancelled(event)}<p class="fair-card-desc">${esc(event.desc)}</p></div>
      <div class="fair-card-foot"><a href="${href}">${esc(t('details'))} <span aria-hidden="true">↗</span></a>${external(EventData.mapUrl(event), t('map'))}</div></article>`;
  }
  function bindImageFallback(root) {
    root.querySelectorAll('img').forEach(img => img.addEventListener('error', () => {
      if (img.dataset.failed) return;
      img.dataset.failed = 'true'; img.src = 'assets/event-placeholder.svg';
    }));
  }
  function renderFeatured(now) {
    const featured = $('event-featured'); if (!featured) return;
    const visible = EventTimeline.prepareEvents(state.events, { now }).filter(event => event.EventStatus !== 'EventCancelled');
    const current = visible.filter(event => {
      const timing = EventTimeline.statusOf(event, { now });
      return timing.status === 'ongoing' && timing.end - timing.start < 180 * 86400000 && event.images.length;
    });
    const event = current.find(event => /聖誕|耶誕|嘉年華|市集|花海|音樂|festival|market/i.test(event.nameZh || event.name))
      || current[0] || visible.find(event => event.images.length) || visible[0];
    featured.setAttribute('aria-busy','false');
    if (!event) { featured.innerHTML = '<div class="fair-poster"><img src="assets/event-placeholder.svg" alt=""></div>'; return; }
    const timing = EventTimeline.statusOf(event, { now, lang:EventsUI.lang() });
    featured.innerHTML = `<a class="fair-poster" href="${esc(detailUrl(event))}"><div class="fair-poster-image"><img src="${esc(event.img)}" alt="${esc(event.images[0]?.Name || event.name)}" fetchpriority="high"><span class="fair-featured-tag">${esc(timing.label)}</span></div><div class="fair-poster-caption"><div><small>${esc(localCity(event.city))} / ${esc(dateRange(timing))}</small><h2>${esc(event.name)}</h2></div><span aria-hidden="true">↗</span></div></a>`;
    bindImageFallback(featured);
  }
  function renderList() {
    if (!state.loaded) return;
    const now = new Date(), filtered = filterEvents(state.events, state.filters, now);
    $('event-count').textContent = t('results', { count:filtered.length });
    $('event-grid').innerHTML = filtered.slice(0,state.limit).map(event => renderCard(event, now)).join('');
    $('event-grid').setAttribute('aria-busy','false');
    $('event-empty').hidden = filtered.length > 0;
    $('event-more').hidden = filtered.length <= state.limit;
    $('event-updated').textContent = state.updated ? `${t('updated')} ${state.updated.slice(0,10)}` : '';
    bindImageFallback($('event-grid'));
    document.querySelectorAll('[data-region]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.region === state.filters.region)));
    document.querySelectorAll('[data-status]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.status === state.filters.status)));
    renderFeatured(now);
  }
  function populateCities() {
    const cities = CityRegions.regions.zh.filter(city => state.filters.region === 'all' || regionOf(city) === state.filters.region);
    $('event-city').innerHTML = `<option value="">${esc(t('allCities'))}</option>${cities.map(city => `<option value="${esc(city)}">${esc(localCity(city))}</option>`).join('')}`;
    $('event-city').value = state.filters.city;
  }
  function setupFilters() {
    const params = new URLSearchParams(window.location.search);
    state.filters.q = (params.get('q') || '').trim();
    const city = params.get('city'); state.filters.city = CityRegions.indexOf(city) !== undefined ? CityRegions.canonicalName(city) : '';
    state.filters.region = Object.hasOwn(regions,params.get('region')) ? params.get('region') : 'all';
    if (state.filters.city && state.filters.region !== 'all' && regionOf(state.filters.city) !== state.filters.region) state.filters.region = 'all';
    state.filters.status = ['ongoing','upcoming','ended','unknown'].includes(params.get('status')) ? params.get('status') : 'all';
    state.filters.when = ['today','weekend','month'].includes(params.get('when')) ? params.get('when') : 'any';
    $('event-search').value = state.filters.q; $('event-date').value = state.filters.when;
    $('event-regions').setAttribute('aria-label',t('city'));
    $('event-status-filters').setAttribute('aria-label',t('allStatuses'));
    $('event-regions').innerHTML = ['all',...Object.keys(regions)].map(region => `<button type="button" data-region="${region}" aria-pressed="${region === state.filters.region}">${esc(t(region === 'all' ? 'allRegions' : region))}</button>`).join('');
    $('event-status-filters').innerHTML = ['all','ongoing','upcoming','ended','unknown'].map(status => `<button type="button" data-status="${status}" aria-pressed="${status === state.filters.status}" style="--status-color:${EventTimeline.COLORS[status] || '#253d36'}">${esc(status === 'all' ? t('allStatuses') : EventTimeline.label(status, EventsUI.lang()))}</button>`).join('');
    populateCities();
    function update() {
      state.limit = 18;
      history.replaceState(null,'',`events.html?${queryParams()}`);
      renderList();
    }
    $('event-filters').addEventListener('submit',event => event.preventDefault());
    $('event-search').addEventListener('input',event => { state.filters.q = event.target.value.trim(); update(); });
    $('event-city').addEventListener('change',event => { state.filters.city = event.target.value; update(); });
    $('event-date').addEventListener('change',event => { state.filters.when = event.target.value; update(); });
    $('event-regions').addEventListener('click',event => {
      const button = event.target.closest('[data-region]'); if (!button) return;
      state.filters.region = button.dataset.region; state.filters.city = ''; populateCities(); update();
    });
    $('event-status-filters').addEventListener('click',event => {
      const button = event.target.closest('[data-status]'); if (!button) return;
      state.filters.status = button.dataset.status; update();
    });
    $('event-reset').addEventListener('click',() => {
      state.filters = { q:'', city:'', region:'all', status:'all', when:'any' };
      $('event-search').value = ''; $('event-date').value = 'any'; populateCities(); update();
    });
    $('event-more').addEventListener('click',() => {
      const previous = state.limit; state.limit += 18; renderList();
      $('event-grid').children[previous]?.querySelector('a')?.focus({ preventScroll:true });
    });
  }
  function section(heading, body) { return body ? `<section class="fair-detail-section"><h2>${esc(heading)}</h2>${body}</section>` : ''; }
  function prose(value) { return value ? `<p class="fair-detail-prose">${esc(value)}</p>` : ''; }
  function fact(heading, body, html = false) { return body ? `<div><dt>${esc(heading)}</dt><dd>${html ? body : esc(body)}</dd></div>` : ''; }
  function photo(image, event, hero = false) {
    const url = EventData.safeUrl(image.URL || image.ImageURL);
    if (!url) return '';
    const caption = [...new Set([image.Name,image.Description,...(image.Keywords || [])].filter(Boolean))].join(' · ');
    return `<figure${hero ? ' class="fair-detail-hero"' : ''}><a href="${esc(url)}" target="_blank" rel="noopener noreferrer"><img src="${esc(url)}" alt="${esc(image.Name || event.name)}"${hero ? ' fetchpriority="high"' : ' loading="lazy"'}></a>${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>`;
  }
  function renderDetail(event) {
    const now = new Date(), timing = EventTimeline.statusOf(event, { now, lang:EventsUI.lang() });
    const phones = (event.Telephones || []).map(phone => {
      const text = String(phone.Tel || ''), dial = text.replace(/[^+\d,;]/g,'');
      return text ? `${dial ? `<a href="tel:${esc(dial)}">${esc(text)}</a>` : esc(text)}${phone.Description ? ` · ${esc(phone.Description)}` : ''}` : '';
    }).filter(Boolean).join('<br>');
    const organizations = (event.Organizations || []).map(org => `<li>${external(org.URL,org.Name) || esc(org.Name || '')}${org.Email ? `<br>${esc(org.Email)}` : ''}</li>`).join('');
    const links = (event.ReservationURLs || []).map(url => external(typeof url === 'string' ? url : url.URL,t('official'))).filter(Boolean).join('<br>');
    const gallery = event.images.slice(1).map(image => photo(image,event)).join('');
    const dates = timing.start && timing.end ? `${dateText(timing.start,{hour:'2-digit',minute:'2-digit'})} — ${dateText(timing.end,{hour:'2-digit',minute:'2-digit'})}` : timing.label;
    const fee = event.FeeInfo || (event.IsAccessibleForFree === 1 ? t('free') : t('feeUnknown'));
    return `<header class="fair-detail-header"><p class="fair-kicker">TAIWAN EVENT FAIR / ${esc(localCity(event.city))}</p>${badge(timing)}<h1>${esc(event.name)}</h1><div class="fair-card-meta"><span>${esc(dateRange(timing))}</span><span>${esc(event.address || localCity(event.city))}</span></div>${cancelled(event)}</header>
      ${event.images[0] ? photo(event.images[0],event,true) : `<figure class="fair-detail-hero"><img src="assets/event-placeholder.svg" alt=""></figure>`}
      <div class="fair-detail-layout"><div>${section(t('about'),prose(event.desc))}${section(t('transport'),prose(event.TrafficInfo))}${section(t('parking'),prose(event.ParkingInfo))}${section(t('notes'),prose(event.Remarks))}${gallery ? section(t('photos'),`<div class="fair-detail-gallery">${gallery}</div>`) : ''}${organizations ? section(t('organizer'),`<ul>${organizations}</ul>`) : ''}</div>
      <aside class="fair-detail-ticket"><p class="fair-kicker">KEEP THIS LITTLE TICKET</p><h2>${esc(t('details'))}</h2><dl>${fact(t('when'),dates)}${fact(t('where'),event.address || event.addressZh)}${fact(t('contact'),phones,true)}${fact(t('fee'),fee)}${event.Participant ? fact(t('notes'),event.Participant) : ''}</dl><div class="fair-detail-actions">${external(EventData.mapUrl(event),t('map'),'fair-button fair-button-red')}${external(event.WebsiteURL,t('official'),'fair-button')}${links}<button type="button" class="fair-button" ${saveAttributes(event)}>${esc(t('save'))}</button></div><p class="fair-detail-notice">${esc(t('notice'))}</p></aside></div>
      <p class="fair-source">${esc(t('source'))}${event.UpdateTime ? `<br>${esc(t('updated'))} ${esc(event.UpdateTime.slice(0,10))}` : ''}</p>`;
  }
  let generation = 0;
  async function load() {
    const request = ++generation, detailView = document.body.dataset.eventView === 'detail';
    const status = $('event-load-status'), retry = $('event-retry'), target = $(detailView ? 'event-detail' : 'event-grid');
    status.textContent = t('loading'); retry.hidden = true; target.setAttribute('aria-busy','true');
    try {
      const result = await EventData.load(EventsUI.lang());
      if (generation !== request) return;
      state.events = result.events; state.updated = result.updated; state.loaded = true;
      status.textContent = result.fallback ? t('fallback') : '';
      retry.hidden = !result.fallback;
      if (detailView) {
        const id = new URLSearchParams(window.location.search).get('id');
        const event = state.events.find(item => item.id === id);
        if (!event) { target.innerHTML = ''; status.textContent = t('empty'); return; }
        target.innerHTML = renderDetail(event); bindImageFallback(target);
        document.title = `${event.name}｜Taiwan Roam`;
        document.querySelector('meta[name="description"]').content = event.desc.slice(0,160);
      } else { populateCities(); renderList(); }
    } catch {
      if (generation !== request) return;
      status.textContent = t('error'); retry.hidden = false;
      if (!detailView && !state.loaded) {
        $('event-featured').innerHTML = '<div class="fair-poster"><img src="assets/event-placeholder.svg" alt=""></div>';
        $('event-featured').setAttribute('aria-busy','false');
      }
    } finally { if (generation === request) target.setAttribute('aria-busy','false'); }
  }
  document.addEventListener('DOMContentLoaded', () => {
    EventsUI.apply();
    document.title = `${t('pageTitle')}｜Taiwan Roam`;
    const detailView = document.body.dataset.eventView === 'detail';
    if (detailView) {
      const params = new URLSearchParams(window.location.search);
      const back = new URLSearchParams({ lang:EventsUI.lang() });
      for (const key of filterKeys) if (params.get(key)) back.set(key,params.get(key));
      $('event-back').href = `events.html?${back}`;
    } else setupFilters();
    $('event-retry').addEventListener('click',load);
    load();
    function refresh() {
      if (!state.loaded || document.hidden) return;
      if (!detailView) renderList();
      else {
        const id = new URLSearchParams(window.location.search).get('id');
        const event = state.events.find(item => item.id === id);
        if (event) {
          const timing = EventTimeline.statusOf(event, { lang:EventsUI.lang() });
          const node = document.querySelector('.fair-detail-header .fair-status-badge');
          if (node) { node.textContent = timing.label; node.style.setProperty('--status-color',timing.color); }
        }
      }
    }
    setInterval(refresh,60000);
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener('focus',refresh);
  });
  return { filterEvents, dateWindow, dateRange, renderCard, renderDetail, regionOf, load };
})();
