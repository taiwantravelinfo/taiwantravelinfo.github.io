/** Attraction detail page. Source fields remain escaped text, never executable markup. */
const SpotDetail = (() => {
  const copy = {
    zh: {
      back: '← 返回城市景點', loading: '正在載入景點資訊…', retry: '重新載入', missing: '找不到這個景點，請返回城市景點重新選擇。',
      fallback: '目前顯示可取得的備用資料，部分資訊可能尚未完整。', title: '景點詳細介紹', about: '關於這個地方', practical: '出發前先知道',
      location: '位置與聯絡', address: '地址', phone: '聯絡電話', duration: '建議停留', minutes: '分鐘', rating: '評分', aliases: '其他名稱',
      hours: '開放時間', fees: '門票與費用', traffic: '如何前往', parking: '停車資訊', remarks: '旅遊提醒', gallery: '沿途風景', morePhotos: '查看其餘照片',
      links: '官方與預約資訊', website: '官方網站', reservation: '預約／購票', maps: '園區導覽圖', social: '社群與影音', related: '延伸資訊',
      free: '免費入場', paid: '非免費入場，費用請洽管理單位', public: '對外開放', private: '未對外開放，請先聯絡管理單位', access: '開放與入場',
      payment: '付款方式', coverage: '涵蓋區域', organizations: '管理與資料提供單位', coordinates: '經緯度', zip: '郵遞區號',
      name: '票種', price: '費用', period: '適用時段', time: '開放時段', since: '適用日期', until: '截止日期',
      source: '資料來源：交通部觀光署觀光資料標準，由 ActivityEvent 提供多語內容。', updated: '景點資料更新', feeUpdated: '票價資料更新', hoursUpdated: '時段資料更新',
      notice: '開放時間、票價及入園規定可能調整，出發前請確認官方最新公告。', supplementFailed: '部分票價或開放時段補充資料暫時無法載入。',
      photo: '景點照片', navigate: '地圖導航', driver: '司機字卡', save: '收藏景點', tours: 'Klook 行程', hotels: 'Trip.com 住宿'
    },
    en: {
      back: '← Back to attractions', loading: 'Loading attraction details…', retry: 'Retry', missing: 'This attraction could not be found. Please choose another from the attractions page.',
      fallback: 'Showing available fallback data. Some information may be incomplete.', title: 'Attraction guide', about: 'About this place', practical: 'Plan your visit',
      location: 'Location & contact', address: 'Address', phone: 'Telephone', duration: 'Suggested visit', minutes: 'minutes', rating: 'Rating', aliases: 'Also known as',
      hours: 'Opening hours', fees: 'Tickets & admission', traffic: 'Getting here', parking: 'Parking', remarks: 'Travel notes', gallery: 'A closer look', morePhotos: 'View more photos',
      links: 'Official links & reservations', website: 'Official website', reservation: 'Reservations / tickets', maps: 'Visitor maps', social: 'Social media & videos', related: 'Related links',
      free: 'Free admission', paid: 'Admission fees apply; contact the operator for details', public: 'Open to the public', private: 'Not open to the public; contact the operator first', access: 'Visitor access',
      payment: 'Payment methods', coverage: 'Areas covered', organizations: 'Operators & data providers', coordinates: 'Coordinates', zip: 'Postal code',
      name: 'Ticket', price: 'Price', period: 'Applicable days', time: 'Hours', since: 'Effective from', until: 'Valid until',
      source: 'Source: Taiwan Tourism Administration tourism data, with multilingual content provided by ActivityEvent.', updated: 'Attraction updated', feeUpdated: 'Ticket data updated', hoursUpdated: 'Hours updated',
      notice: 'Hours, fees and admission rules may change. Check official announcements before visiting.', supplementFailed: 'Some additional ticket or opening-hour data could not be loaded.',
      photo: 'Attraction photo', navigate: 'Directions', driver: 'Driver card', save: 'Save attraction', tours: 'Klook tours', hotels: 'Trip.com stays'
    },
    ja: {
      back: '← 観光スポット一覧へ', loading: '観光情報を読み込み中…', retry: '再読み込み', missing: '観光スポットが見つかりません。一覧から選び直してください。',
      fallback: '取得できた予備データを表示しています。一部の情報が不足している場合があります。', title: '観光スポットガイド', about: 'この場所について', practical: '訪問前に',
      location: '所在地・お問い合わせ', address: '住所', phone: '電話番号', duration: '滞在時間の目安', minutes: '分', rating: '評価', aliases: '別名',
      hours: '営業時間', fees: 'チケット・入場料金', traffic: 'アクセス', parking: '駐車場', remarks: '訪問時の注意', gallery: 'フォトギャラリー', morePhotos: 'ほかの写真を見る',
      links: '公式情報・予約', website: '公式サイト', reservation: '予約・チケット', maps: '園内マップ', social: 'SNS・動画', related: '関連リンク',
      free: '入場無料', paid: '有料。詳細は管理者にお問い合わせください', public: '一般公開', private: '一般公開されていません。事前にお問い合わせください', access: '公開・入場について',
      payment: '支払い方法', coverage: '対象エリア', organizations: '管理者・情報提供者', coordinates: '緯度・経度', zip: '郵便番号',
      name: '券種', price: '料金', period: '対象日', time: '営業時間', since: '適用開始', until: '適用終了',
      source: '出典：台湾交通部観光署の観光データ。多言語コンテンツ提供：ActivityEvent。', updated: 'スポット情報更新', feeUpdated: '料金情報更新', hoursUpdated: '営業時間更新',
      notice: '営業時間・料金・入場規定は変更される場合があります。訪問前に公式情報をご確認ください。', supplementFailed: '一部の料金・営業時間の追加情報を取得できませんでした。',
      photo: '観光スポットの写真', navigate: '地図・ルート', driver: '行き先カード', save: 'お気に入り', tours: 'Klook ツアー', hotels: 'Trip.com 宿泊'
    }
  };
  const lang = () => typeof getWebLang === 'function' ? getWebLang() : 'zh-TW';
  const labels = () => copy[/^zh/i.test(lang()) ? 'zh' : lang()] || copy.en;
  const esc = value => SpotExplorer.escapeHtml(value);
  const list = value => Array.isArray(value) ? value : [];
  const present = value => value != null && value !== '';
  function safeUrl(value) {
    try {
      const url = new URL(value);
      return /^https?:$/.test(url.protocol) ? url.href : '';
    } catch { return ''; }
  }
  function imageUrl(value) {
    return safeUrl(value) || (/^assets\/[a-z0-9_./-]+$/i.test(value || '') && !value.includes('..') ? value : '');
  }
  function external(value, label) {
    const url = safeUrl(value);
    return url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label || new URL(url).hostname)}</a>` : '';
  }
  function section(title, content, id = '') {
    return content ? `<section class="spot-detail-section"${id ? ` id="${id}"` : ''}><h2>${esc(title)}</h2>${content}</section>` : '';
  }
  function prose(value) {
    return present(value) ? `<p class="spot-detail-prose">${esc(value)}</p>` : '';
  }
  function fact(label, value, html = false) {
    return present(value) ? `<div><dt>${esc(label)}</dt><dd>${html ? value : esc(value)}</dd></div>` : '';
  }
  function date(value) {
    // Preserve the provider's calendar date instead of applying the browser timezone.
    return /^\d{4}-\d{2}-\d{2}/.test(value || '') ? value.slice(0, 10) : String(value || '');
  }
  function photos(spot) {
    const seen = new Set();
    const images = list(spot.Images).map(item => ({ url: imageUrl(item.ImageURL || item.URL), name: item.Name || spot.name, caption: item.Description || '', keywords: list(item.Keywords) }));
    if (!images.some(image => image.url) && imageUrl(spot.img)) images.push({ url: imageUrl(spot.img), name: spot.name, caption: '', keywords: [] });
    return images.filter(image => image.url && !seen.has(image.url) && seen.add(image.url));
  }
  function photo(image, hero = false) {
    return `<figure${hero ? ' class="spot-detail-hero"' : ''}><a href="${esc(image.url)}" target="_blank" rel="noopener noreferrer"><img src="${esc(image.url)}" alt="${esc(image.name)}"${hero ? ' fetchpriority="high"' : ' loading="lazy"'}></a><figcaption>${esc([...new Set([image.name, image.caption, ...image.keywords].filter(Boolean))].join(' · '))}</figcaption></figure>`;
  }
  function openingHours(record) {
    const t = labels();
    const days = /^zh/.test(lang()) ? { Monday: '週一', Tuesday: '週二', Wednesday: '週三', Thursday: '週四', Friday: '週五', Saturday: '週六', Sunday: '週日' } : {};
    const rows = list(record?.ServiceTimes).map(item => {
      const hours = [item.StartTime, item.EndTime].filter(Boolean).map(value => /^\d\d:\d\d/.test(value) ? value.slice(0, 5) : value).join(' – ');
      const dates = [item.EffectiveDate ? `${t.since} ${date(item.EffectiveDate)}` : '', item.ExpireDate ? `${t.until} ${date(item.ExpireDate)}` : ''].filter(Boolean).join(' · ');
      return `<tr><td>${esc(item.Name || '')}<small>${esc(list(item.ServiceDays).map(day => days[day] || day).join(' · '))}</small></td><td>${esc(hours)}${item.Description ? `<small>${esc(item.Description)}</small>` : ''}${dates ? `<small>${esc(dates)}</small>` : ''}</td></tr>`;
    }).join('');
    return rows ? `<table class="spot-detail-table"><thead><tr><th scope="col">${esc(t.period)}</th><th scope="col">${esc(t.time)}</th></tr></thead><tbody>${rows}</tbody></table>` : '';
  }
  function fees(record) {
    const t = labels();
    const rows = list(record?.Fees).map(item => `<tr><td>${esc(item.Name || '')}${item.Description ? `<small>${esc(item.Description)}</small>` : ''}${external(item.URL, t.reservation)}</td><td>${present(item.Price) ? esc(`NT$ ${item.Price}`) : '—'}</td></tr>`).join('');
    return rows ? `<table class="spot-detail-table"><thead><tr><th scope="col">${esc(t.name)}</th><th scope="col">${esc(t.price)}</th></tr></thead><tbody>${rows}</tbody></table>` : '';
  }
  function linkGroup(title, values) {
    const links = list(values).map(value => typeof value === 'string' ? external(value) : external(value?.URL, value?.Name)).filter(Boolean);
    return links.length ? `<h3>${esc(title)}</h3><ul class="spot-detail-list">${links.map(link => `<li>${link}</li>`).join('')}</ul>` : '';
  }
  function render(spot, supplemental = {}) {
    const t = labels(), images = photos(spot), urls = SpotExplorer.links(spot);
    const free = spot.IsAccessibleForFree;
    const freeText = free === 1 || free === true ? t.free : free === 0 || free === false ? t.paid : '';
    const publicText = spot.IsPublicAccess === 1 || spot.IsPublicAccess === true ? t.public : spot.IsPublicAccess === 0 || spot.IsPublicAccess === false ? t.private : '';
    const duration = spot.VisitDuration ?? spot.duration;
    const durationText = typeof duration === 'number' ? duration > 0 ? `${duration} ${t.minutes}` : '' : duration;
    const phones = list(spot.Telephones).map(phone => {
      const number = String(phone.Tel || '');
      const dial = number.replace(/[^+\d,;]/g, '');
      return number ? `${dial ? `<a href="tel:${esc(dial)}">${esc(number)}</a>` : esc(number)}${phone.Description ? ` · ${esc(phone.Description)}` : ''}` : '';
    }).filter(Boolean).join('<br>');
    const facts = fact(t.address, spot.address || spot.addressZh) + fact(t.zip, spot.PostalAddress?.ZipCode) + fact(t.phone, phones, true) + fact(t.duration, durationText) + fact(t.rating, spot.rate) + fact(t.access, [publicText, freeText].filter(Boolean).join(' · '));
    const coordinates = present(spot.lat) && present(spot.lng) && Number.isFinite(Number(spot.lat)) && Number.isFinite(Number(spot.lng))
      ? fact(t.coordinates, `${spot.lat}, ${spot.lng}`) : '';
    const tags = list(spot.Tags).length ? spot.Tags : (spot.tag || '').split(' · ').filter(Boolean);
    const gallery = images.slice(1);
    const galleryHtml = gallery.length ? `<div class="spot-detail-gallery">${gallery.slice(0, 6).map(image => photo(image)).join('')}</div>${gallery.length > 6 ? `<details class="spot-detail-gallery-more"><summary>${esc(t.morePhotos)} (${gallery.length - 6})</summary><div class="spot-detail-gallery">${gallery.slice(6).map(image => photo(image)).join('')}</div></details>` : ''}` : '';
    const coverage = list(spot.LocatedCities).map(place => [place.Name, place.City, place.Town].filter(Boolean).join(' · ')).join('\n');
    const paymentNames = /^zh/.test(lang()) ? { Cash: '現金', CreditCard: '信用卡', MobilePayment: '行動支付', SmartCard: '電子票證', Others: '其他' } : {};
    const payments = list(spot.PaymentMethods).map(value => paymentNames[value] || value).join(' · ');
    const organizations = list(spot.Organizations).map(org => {
      const phones = [...list(org.Telephones), ...list(org.MobilePhones)].map(phone => typeof phone === 'string' ? phone : phone?.Tel).filter(Boolean);
      return [external(org.URL, org.Name) || esc(org.Name || ''), esc(phones.join(' · ')), esc(org.Email || '')].filter(Boolean).join('<br>');
    }).filter(Boolean);
    const official = (safeUrl(spot.WebsiteURL) ? `<p>${external(spot.WebsiteURL, t.website)}</p>` : '')
      + linkGroup(t.reservation, spot.ReservationURLs) + linkGroup(t.maps, spot.MapURLs) + linkGroup(t.social, spot.SocialMediaURLs) + linkGroup(t.related, spot.SameAsURLs);
    const save = typeof FavoritesManager !== 'undefined' ? `<button type="button" ${FavoritesManager.buttonAttributes({ ...spot, id: `spot_${spot.id}`, category: 'spot', rating: spot.rate, klookUrl: urls.tour, tripUrl: urls.hotel, mapUrl: urls.map })}>${esc(t.save)}</button>` : '';
    const updated = [[t.updated, spot.UpdateTime], [t.feeUpdated, supplemental.fee?.UpdateTime], [t.hoursUpdated, supplemental.hours?.UpdateTime]]
      .filter(([, value]) => value).map(([label, value]) => `${esc(label)}：${esc(date(value))}`).join('<br>');
    return `<header class="spot-detail-heading"><p class="spot-detail-eyebrow">TAIWAN ROAM / DESTINATION GUIDE</p><h1>${esc(spot.name)}</h1><p class="spot-detail-location">${esc([CityRegions.localizedName(spot.city, lang()), spot.PostalAddress?.Town].filter(Boolean).join(' · '))}</p>${tags.length ? `<div class="spot-detail-tags">${tags.map(tag => `<span>${esc(tag)}</span>`).join('')}</div>` : ''}</header>
      ${images[0] ? photo(images[0], true) : ''}
      <div class="spot-detail-layout"><div>
        ${section(t.about, prose(spot.desc) + (list(spot.AlternateNames).length ? `<h3>${esc(t.aliases)}</h3>${prose(spot.AlternateNames.join(' · '))}` : ''))}
        ${section(t.hours, prose(spot.ServiceTimeInfo) + openingHours(supplemental.hours))}
        ${section(t.fees, prose(spot.FeeInfo || freeText) + fees(supplemental.fee) + (payments ? `<h3>${esc(t.payment)}</h3>${prose(payments)}` : ''))}
        ${section(t.traffic, prose(spot.TrafficInfo) + (spot.ParkingInfo ? `<h3>${esc(t.parking)}</h3>${prose(spot.ParkingInfo)}` : '') + (coverage ? `<h3>${esc(t.coverage)}</h3>${prose(coverage)}` : ''))}
        ${section(t.remarks, prose(spot.Remarks))}
        ${section(t.gallery, galleryHtml)}
        ${section(t.links, official + (organizations.length ? `<h3>${esc(t.organizations)}</h3><ul class="spot-detail-list">${organizations.map(org => `<li>${org}</li>`).join('')}</ul>` : ''))}
      </div><aside class="spot-detail-aside"><p class="spot-detail-eyebrow">PLAN YOUR VISIT</p><h2>${esc(t.practical)}</h2><dl class="spot-detail-facts">${facts}${coordinates}</dl>
        <div class="spot-detail-actions"><a href="${esc(urls.map)}" target="_blank" rel="noopener noreferrer">${esc(t.navigate)}</a><button type="button" class="spot-driver-button" data-spot-id="${esc(spot.id)}">${esc(t.driver)}</button>${save}<a href="${esc(urls.tour)}" target="_blank" rel="sponsored noopener noreferrer">${esc(t.tours)}</a><a href="${esc(urls.hotel)}" target="_blank" rel="sponsored noopener noreferrer">${esc(t.hotels)}</a></div>
        <p class="spot-detail-note">${esc(t.notice)}</p>
      </aside></div><p class="spot-detail-source">${esc(t.source)}${updated ? `<br>${updated}` : ''}</p>`;
  }

  async function fetchSupplement(filename, language) {
    const template = window.ATTRACTION_LIST_URL || 'https://raw.githubusercontent.com/qn5566/ActivityEvent/main/data/{lang}/AttractionList.json';
    const url = template.replace('{lang}', language).replace(/AttractionList\.json(?=\?|$)/, filename);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw Error(`HTTP ${response.status}`);
      return await response.json();
    } finally { clearTimeout(timer); }
  }
  async function supplementalRecord(filename, key, id, language) {
    try {
      const payload = await fetchSupplement(filename, language);
      if (!Array.isArray(payload?.[key])) throw Error('Invalid supplementary data');
      const record = payload[key].find(item => String(item.AttractionID) === String(id));
      if (record || language === 'zh') return record || null;
    } catch (error) { if (language === 'zh') throw error; }
    const payload = await fetchSupplement(filename, 'zh');
    if (!Array.isArray(payload?.[key])) throw Error('Invalid supplementary data');
    return payload[key].find(item => String(item.AttractionID) === String(id)) || null;
  }
  let requestId = 0;
  async function load() {
    const request = ++requestId, t = labels(), params = new URLSearchParams(window.location.search);
    const status = document.getElementById('spot-detail-status'), article = document.getElementById('spot-detail'), retry = document.getElementById('spot-detail-retry');
    const back = document.getElementById('spot-back');
    const backParams = new URLSearchParams({ lang: lang() });
    for (const key of ['city', 'q']) if (params.get(key)) backParams.set(key, params.get(key));
    back.href = `spots.html?${backParams}`;
    back.textContent = t.back;
    retry.textContent = t.retry;
    retry.hidden = true;
    article.setAttribute('aria-busy', 'true');
    status.textContent = t.loading;
    const id = params.get('id');
    if (!id) {
      status.textContent = t.missing;
      article.setAttribute('aria-busy', 'false');
      return;
    }
    const language = mapToContentLang(lang());
    const [loaded, fee, hours] = await Promise.allSettled([
      loadSpotsContent(lang()),
      supplementalRecord('AttractionFeeList.json', 'AttractionFees', id, language),
      supplementalRecord('AttractionServiceTimeList.json', 'AttractionServiceTimes', id, language)
    ]);
    if (request !== requestId) return;
    const spot = (window.ALL_SPOTS_DATA || []).find(item => String(item.id) === id);
    article.setAttribute('aria-busy', 'false');
    if (!spot) {
      status.textContent = t.missing;
      retry.hidden = false;
      return;
    }
    article.innerHTML = render(spot, { fee: fee.status === 'fulfilled' ? fee.value : null, hours: hours.status === 'fulfilled' ? hours.value : null });
    article.querySelectorAll('img').forEach(img => img.addEventListener('error', () => {
      if (!img.dataset.fallbackApplied) {
        img.dataset.fallbackApplied = 'true';
        img.src = 'assets/spot-placeholder.svg';
      }
    }));
    const notices = [];
    if (loaded.status === 'rejected' || !loaded.value) notices.push(t.fallback);
    if (fee.status === 'rejected' || hours.status === 'rejected') notices.push(t.supplementFailed);
    status.textContent = notices.join(' ');
    retry.hidden = !notices.length;
    document.title = `${spot.name}｜Taiwan Roam`;
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = (spot.desc || spot.name).slice(0, 160);
  }
  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('spot-detail-retry')?.addEventListener('click', load);
    load();
  });
  return { render, safeUrl, photos, openingHours, fees, supplementalRecord, load };
})();
