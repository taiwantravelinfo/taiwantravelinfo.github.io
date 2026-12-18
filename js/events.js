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
  function detailUrl(event, keepFilters = true) {
    const params = queryParams(keepFilters ? state.filters : {}); params.set('id', event.id);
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
  const groupKeys = ['christmas','newYear'];
  const carousel = { slides:[], index:0, paused:false, hovering:false, covers:{}, venues:{}, rendered:'', timer:null };
  let campaigns;
  let seasonalKey = '';
  async function loadCampaigns() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch('data/event-campaigns.json', { signal:controller.signal });
      if (!response.ok) return [];
      const payload = await response.json();
      return Array.isArray(payload?.campaigns) ? payload.campaigns : [];
    } catch { return []; }
    finally { clearTimeout(timeout); }
  }
  function pickHighlights(events, configs, now = new Date()) {
    const instant = new Date(now).getTime();
    const active = new Map();
    for (const event of events) {
      if (event.EventStatus === 'EventCancelled' || event.EventStatus === 'EventPostponed') continue;
      const timing = EventTimeline.statusOf(event, { now });
      if (['ongoing','upcoming'].includes(timing.status)) active.set(event.id, { event, timing });
    }
    const campaign = configs.find(config =>
      EventTimeline.parseEventDate(config?.startsAt)?.getTime() <= instant &&
      instant < EventTimeline.parseEventDate(config?.endsAt)?.getTime());
    const fromIds = ids => (Array.isArray(ids) ? [...new Set(ids)] : []).map(id => active.get(id)?.event).filter(Boolean);
    const featured = fromIds(campaign?.featured).slice(0,5);
    const groups = Object.fromEntries(groupKeys.map(key => [key, fromIds(campaign?.groups?.[key])]));
    const seasonal = groupKeys.some(key => groups[key].length);
    const general = [...active.values()].filter(({ timing }) =>
      +timing.start <= instant + 30 * 86400000 && timing.end - timing.start < 180 * 86400000);
    general.sort((a,b) => Number(!!b.event.images.length) - Number(!!a.event.images.length)
      || Number(b.timing.status === 'ongoing') - Number(a.timing.status === 'ongoing')
      || (a.timing.status === 'ongoing' ? a.timing.end - b.timing.end : a.timing.start - b.timing.start));
    const campaignEvents = groupKeys.flatMap(key => groups[key]);
    const fallback = general.length ? general.map(({ event }) => event) : [...active.values()].map(({ event }) => event);
    const slides = [...new Set([...featured, ...(seasonal ? campaignEvents : fallback)])].slice(0,5);
    return { slides, groups, seasonal:seasonal || featured.length > 0, campaign };
  }
  function drawSlide(now = new Date(), announce = false) {
    const featured = $('event-featured');
    const event = carousel.slides[carousel.index];
    const single = carousel.slides.length < 2;
    for (const id of ['event-carousel-controls','event-prev','event-next']) $(id).hidden = single;
    const format = new Intl.NumberFormat(EventsUI.lang());
    const label = index => t('slideCount', {
      current:format.format(index + 1), total:format.format(carousel.slides.length)
    });
    $('event-slide-count').textContent = event && announce ? label(carousel.index) : '';
    const dots = $('event-slide-dots');
    if (dots.children.length !== carousel.slides.length) {
      dots.replaceChildren(...carousel.slides.map((_,index) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.dataset.slide = index;
        dot.setAttribute('aria-controls','event-featured');
        return dot;
      }));
    }
    [...dots.children].forEach((dot,index) => {
      dot.setAttribute('aria-label',label(index));
      dot.setAttribute('aria-current',String(index === carousel.index));
    });
    featured.setAttribute('aria-live', announce ? 'polite' : 'off');
    featured.setAttribute('aria-busy','false');
    const timing = event && EventTimeline.statusOf(event, { now, lang:EventsUI.lang() });
    const cover = event && carousel.covers[event.id];
    const img = typeof cover === 'string' && /^assets\/[a-z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(cover) ? cover : event?.img;
    const venue = event && (carousel.venues[event.id]?.[EventsUI.lang()] || localCity(event.city));
    const meta = event ? [venue,dateRange(timing)].filter(Boolean).join(' / ') : '';
    $('event-hero-meta').textContent = meta;
    const key = event ? JSON.stringify([event.id,event.name,img,timing.status,meta,EventsUI.lang()]) : 'empty';
    if (carousel.rendered === key) return;
    carousel.rendered = key;
    if (!event) { featured.innerHTML = '<div class="fair-poster"><img src="assets/event-placeholder.svg" alt=""></div>'; return; }
    featured.innerHTML = `<a class="fair-poster" href="${esc(detailUrl(event, false))}"><div class="fair-poster-image"><img src="${esc(img)}" alt="" fetchpriority="high"><span class="fair-featured-tag">${esc(timing.label)}</span></div><div class="fair-poster-caption"><div><small>${esc(meta)}</small><h2>${esc(event.name)}</h2></div><span aria-hidden="true">↗</span></div></a>`;
    bindImageFallback(featured);
  }
  function setupCarousel() {
    const root = $('event-carousel');
    const rotation = $('event-rotation');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    carousel.paused = motion.matches;
    function schedule() {
      clearInterval(carousel.timer);
      rotation.textContent = t(carousel.paused ? 'playSlides' : 'pauseSlides');
      if (carousel.paused || carousel.hovering || document.hidden) return;
      carousel.timer = setInterval(() => advance(1, false), 5000);
    }
    function advance(offset, manual = true) {
      if (carousel.slides.length < 2) return;
      carousel.index = (carousel.index + offset + carousel.slides.length) % carousel.slides.length;
      drawSlide(new Date(), manual);
      if (manual) schedule();
    }
    for (const [id, label, offset] of [['event-prev','previousSlide',-1],['event-next','nextSlide',1]]) {
      $(id).setAttribute('aria-label',t(label));
      $(id).addEventListener('click',() => advance(offset));
    }
    $('event-slide-dots').addEventListener('click',event => {
      const dot = event.target.closest('[data-slide]');
      if (dot) advance(Number(dot.dataset.slide) - carousel.index);
    });
    let pausedAtPointerDown;
    rotation.addEventListener('pointerdown',() => { pausedAtPointerDown = carousel.paused; });
    rotation.addEventListener('click', event => {
      carousel.paused = !(event.detail && pausedAtPointerDown !== undefined ? pausedAtPointerDown : carousel.paused);
      pausedAtPointerDown = undefined; schedule();
    });
    root.addEventListener('focusin',event => {
      if (root.contains(event.relatedTarget)) return;
      carousel.paused = true; schedule();
    });
    root.addEventListener('mouseenter',() => { carousel.hovering = true; schedule(); });
    root.addEventListener('mouseleave',() => { carousel.hovering = false; schedule(); });
    let touchStart;
    root.addEventListener('touchstart',event => {
      const touch = event.touches[0]; touchStart = [touch.clientX,touch.clientY];
    }, { passive:true });
    root.addEventListener('touchcancel',() => { touchStart = null; });
    root.addEventListener('touchend',event => {
      if (!touchStart) return;
      const touch = event.changedTouches[0], dx = touch.clientX - touchStart[0], dy = touch.clientY - touchStart[1];
      touchStart = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) advance(dx < 0 ? 1 : -1);
    }, { passive:true });
    motion.addEventListener('change',event => { if (event.matches) carousel.paused = true; schedule(); });
    document.addEventListener('visibilitychange',schedule);
    schedule();
  }
  function renderHighlights(now = new Date()) {
    if (!campaigns) return;
    const { slides, groups, seasonal, campaign } = pickHighlights(state.events, campaigns, now);
    carousel.covers = campaign?.covers || {};
    carousel.venues = campaign?.venues || {};
    const selected = carousel.slides[carousel.index]?.id;
    carousel.slides = slides;
    carousel.index = Math.max(0, slides.findIndex(event => event.id === selected));
    drawSlide(now);
    const key = JSON.stringify([seasonal,EventsUI.lang(),...groupKeys.map(group => groups[group].map(event =>
      [event.id,event.name,dateRange(EventTimeline.statusOf(event, { now }))]))]);
    if (seasonalKey === key) return;
    seasonalKey = key;
    $('event-hero').classList.toggle('fair-holiday',seasonal);
    $('event-hero-title').textContent = t(seasonal ? 'pageTitle' : 'title1');
    $('event-hero-kicker').textContent = seasonal ? `CHRISTMAS CARNIVAL ${campaign.startsAt.slice(0,4)}` : t('featured');
    $('event-hero-title2').hidden = $('event-hero-break').hidden = seasonal;
    $('event-hero-intro').hidden = $('event-hero-browse').hidden = seasonal;
    $('event-hero-meta').hidden = !seasonal;
    $('event-seasonal').hidden = !groupKeys.some(group => groups[group].length);
    renderSeasonal(groups, campaign, now);
  }
  const seasonalFilters = ['all','fireworks','concert','sunrise'];
  const seasonalCategories = [...seasonalFilters.slice(1),'market','lights'];
  let seasonalFilter = 'all';
  function seasonalDate(timing) {
    const format = new Intl.DateTimeFormat(EventsUI.lang(), { timeZone:'Asia/Taipei', month:'numeric', day:'numeric' });
    return format.formatRange?.(timing.start,timing.end) || [...new Set([format.format(timing.start),format.format(timing.end)])].join('–');
  }
  function seasonalRow(event, campaign, now) {
    const timing = EventTimeline.statusOf(event, { now, lang:EventsUI.lang() });
    const card = campaign?.cards?.[event.id] || {};
    const city = localCity(event.city), venue = campaign?.venues?.[event.id]?.[EventsUI.lang()];
    const context = card.keyword || event.addressZh || event.city;
    const travelContext = { city:event.city, keyword:context };
    const cafeName = card.cafe?.name, cafeSlug = card.cafe?.slug;
    const cafeUrl = new URL('https://www.google.com/maps/search/');
    cafeUrl.search = new URLSearchParams({ api:'1', query:[cafeName || t('cafesNearby'),event.city,context].filter(Boolean).join(' ') });
    const cafeLabel = cafeName ? t('cafePick', { name:cafeName }) : t('cafesNearby');
    const cafe = cafeName && typeof cafeSlug === 'string' && /^[a-z0-9-]+$/.test(cafeSlug)
      ? `<a class="fair-seasonal-cafe" href="cafe_info.html?${esc(new URLSearchParams({ slug:cafeSlug,lang:EventsUI.lang() }))}">${esc(cafeLabel)}</a>`
      : external(cafeUrl.href,cafeLabel,'fair-seasonal-cafe');
    const charter = typeof AffiliateMarket !== 'undefined' ? AffiliateMarket.link('charter',travelContext)
      : typeof AFFILIATE_HUB !== 'undefined' ? AFFILIATE_HUB.getCharterUrl(context) : '';
    const hotel = typeof AffiliateMarket !== 'undefined' ? AffiliateMarket.link('hotel',travelContext)
      : typeof AFFILIATE_HUB !== 'undefined' ? AFFILIATE_HUB.getHotelUrl(context) : '';
    const subline = [venue || event.address || city, event.desc].filter(Boolean).join(' ｜ ');
    const category = seasonalCategories.includes(card.category) ? `<span class="fair-seasonal-tag">${esc(t(card.category))}</span>` : '';
    const partnerLink = (url,key) => {
      const safe = EventData.safeUrl(url);
      return safe ? `<a class="fair-seasonal-${key}" href="${esc(safe)}" target="_blank" rel="sponsored noopener noreferrer">${esc(t(key))}</a>` : '';
    };
    return `<li class="fair-seasonal-ticket"><div class="fair-seasonal-date"><strong>${esc(seasonalDate(timing))}</strong><span>${esc(city)}</span></div>
      <div class="fair-seasonal-body"><div class="fair-seasonal-title"><a href="${esc(detailUrl(event,false))}">${esc(event.name)}</a>${category}</div>
      ${subline ? `<p class="fair-seasonal-description">${esc(subline)}</p>` : ''}
      <div class="fair-seasonal-links">${cafe}${partnerLink(charter,'charter')}${partnerLink(hotel,'hotels')}</div></div></li>`;
  }
  function renderSeasonal(groups,campaign,now) {
    const number = value => new Intl.NumberFormat(EventsUI.lang()).format(value);
    const christmas = groups.christmas.length, newYear = groups.newYear.length;
    const both = christmas > 0 && newYear > 0;
    $('event-seasonal-kicker').textContent = campaign ? `MERRY & BRIGHT · ${campaign.startsAt.slice(0,4)}–${campaign.endsAt.slice(0,4)} CARNIVAL` : '';
    $('event-seasonal-title').textContent = both ? t('seasonTitle',{ christmas:number(christmas),newYear:number(newYear) }) : t('seasonal');
    const filters = $('event-seasonal-filters');
    filters.setAttribute('aria-label',t('seasonFilter'));
    if (!filters.children.length) {
      filters.replaceChildren(...seasonalFilters.map(filter => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.seasonalFilter = filter;
        button.setAttribute('aria-controls','event-newYear-list');
        return button;
      }));
    }
    const filtered = groups.newYear.filter(event => seasonalFilter === 'all' || campaign?.cards?.[event.id]?.category === seasonalFilter);
    $('event-seasonal-empty').hidden = filtered.length > 0;
    [...filters.children].forEach(button => {
      const key = button.dataset.seasonalFilter;
      button.setAttribute('aria-pressed',String(key === seasonalFilter));
      button.textContent = key === 'all' ? `${t('seasonAll')} (${number(newYear)})` : t(key);
    });
    for (const group of groupKeys) {
      const items = group === 'newYear' ? filtered : groups[group];
      $(`event-${group}`).hidden = !groups[group].length;
      $(`event-${group}-count`).textContent = t('seasonCount',{ count:number(groups[group].length) });
      $(`event-${group}-list`).innerHTML = items.slice(0,10).map(event => seasonalRow(event,campaign,now)).join('');
      $(`event-${group}-extra`).innerHTML = items.slice(10).map(event => seasonalRow(event,campaign,now)).join('');
      $(`event-${group}-more`).hidden = items.length <= 10;
    }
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
    if (!detailView && !campaigns) {
      loadCampaigns().then(configs => {
        if (generation !== request) return;
        campaigns = configs;
        if (state.loaded) renderHighlights();
      });
    }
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
      } else { populateCities(); renderList(); renderHighlights(); }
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
    } else {
      setupFilters(); setupCarousel();
      $('event-seasonal-filters').addEventListener('click',event => {
        const button = event.target.closest('[data-seasonal-filter]');
        if (!button || seasonalFilter === button.dataset.seasonalFilter) return;
        seasonalFilter = button.dataset.seasonalFilter;
        $('event-newYear-more').open = false;
        seasonalKey = '';
        renderHighlights();
      });
    }
    $('event-retry').addEventListener('click',load);
    load();
    function refresh() {
      if (!state.loaded || document.hidden) return;
      if (!detailView) { renderList(); renderHighlights(); }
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
  return { filterEvents, dateWindow, dateRange, renderCard, renderDetail, regionOf, load, pickHighlights, loadCampaigns };
})();
