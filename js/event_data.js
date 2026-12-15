/** Official event content, translated by ActivityEvent, with a local Chinese snapshot. */
const EventData = (() => {
  const requests = new Map();
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  function safeUrl(value) {
    try { const url = new URL(value); return /^https?:$/.test(url.protocol) ? url.href : ''; } catch { return ''; }
  }
  function address(postal = {}) {
    const { City = '', Town = '', StreetAddress = '' } = postal || {};
    if (StreetAddress.replace(/臺/g, '台').startsWith(City.replace(/臺/g, '台')) && City) return StreetAddress;
    return City + (StreetAddress.startsWith(Town) ? '' : Town) + StreetAddress;
  }
  function normalize(payload, chinese = payload) {
    const base = new Map((chinese?.Events || []).filter(item => item?.EventID).map(item => [String(item.EventID), item]));
    const translated = new Map((payload?.Events || []).filter(item => item?.EventID).map(item => [String(item.EventID), item]));
    return [...new Set([...base.keys(), ...translated.keys()])].map(id => {
      const original = base.get(id) || {}, localized = translated.get(id) || {};
      const item = { ...original };
      for (const [key, value] of Object.entries(localized)) {
        if (value != null && value !== '' && (!Array.isArray(value) || value.length)) item[key] = value;
      }
      const name = item.EventName?.trim();
      if (!name) return null;
      const postal = original.PostalAddress || item.PostalAddress || {};
      const city = CityRegions.canonicalName(postal.City || '');
      const images = (Array.isArray(item.Images) ? item.Images : []).filter(image => safeUrl(image?.URL || image?.ImageURL));
      return { ...item, id, name, nameZh: original.EventName || name, city,
        address: address(item.PostalAddress), addressZh: address(original.PostalAddress || item.PostalAddress),
        desc: item.Description || '', images, img: images[0]?.URL || images[0]?.ImageURL || 'assets/event-placeholder.svg',
        // Dates and coordinates remain stable when switching languages.
        StartDateTime: original.StartDateTime ?? item.StartDateTime,
        EndDateTime: original.EndDateTime ?? item.EndDateTime,
        lat: original.PositionLat ?? item.PositionLat, lng: original.PositionLon ?? item.PositionLon };
    }).filter(Boolean);
  }
  async function fetchJson(url) {
    if (!requests.has(url)) {
      const request = (async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 10000);
        try {
          const response = await fetch(url, { signal: controller.signal });
          if (!response.ok) throw Error(`HTTP ${response.status}`);
          const payload = await response.json();
          if (!Array.isArray(payload?.Events)) throw Error('Invalid Events payload');
          return payload;
        } finally { clearTimeout(timer); }
      })().catch(error => { requests.delete(url); throw error; });
      requests.set(url, request);
    }
    return requests.get(url);
  }
  async function load(lang = 'zh-TW') {
    const contentLang = mapToContentLang(lang);
    const template = window.EVENT_LIST_URL || 'https://raw.githubusercontent.com/qn5566/ActivityEvent/main/data/{lang}/EventList.json';
    const chinesePromise = fetchJson(template.replace('{lang}', 'zh')).then(data => ({ data, fallback: false }))
      .catch(async () => ({ data: await fetchJson('data/events.json'), fallback: true }));
    const [chinese, localized] = await Promise.allSettled([
      chinesePromise, contentLang === 'zh' ? Promise.resolve(null) : fetchJson(template.replace('{lang}', contentLang)), CityRegions.load()
    ]);
    const base = chinese.status === 'fulfilled' ? chinese.value.data : null;
    const translated = localized.status === 'fulfilled' ? localized.value : null;
    if (!base && !translated) throw Error('Event content unavailable');
    return { events: normalize(translated || base, base || translated),
      fallback: chinese.status === 'rejected' || !!chinese.value?.fallback || localized.status === 'rejected',
      updated: base?.UpdateTime || translated?.UpdateTime || '' };
  }
  function mapUrl(event) {
    const positioned = event.lat != null && event.lng != null && Number.isFinite(Number(event.lat)) && Number.isFinite(Number(event.lng));
    const query = positioned ? `${event.lat},${event.lng}` : `${event.nameZh || event.name} ${event.addressZh || event.address || ''}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }
  return { normalize, load, escapeHtml, safeUrl, address, mapUrl };
})();
