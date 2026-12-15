const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function setup({ language = 'zh-TW', fetch = async () => { throw Error('offline'); } } = {}) {
  const context = { URL, URLSearchParams, AbortController, setTimeout, clearTimeout, fetch,
    document: { addEventListener() {} }, location: { search: '' }, getWebLang: () => language,
    ALL_SPOTS_DATA: [], mapToContentLang: value => value === 'zh-TW' ? 'zh' : value,
    AFFILIATE_HUB: { getMapUrl: q => `https://www.google.com/maps?q=${encodeURIComponent(q)}`,
      getSpotTourUrl: () => 'https://www.klook.com/?aid=123436', getTripSearchUrl: () => 'https://www.trip.com/', getDiningUrl: () => 'https://www.klook.com/' }
  };
  context.window = context;
  vm.createContext(context);
  for (const file of ['js/city_regions.js', 'js/spots.js', 'js/spot_info.js']) vm.runInContext(fs.readFileSync(file, 'utf8'), context);
  return { context, detail: vm.runInContext('SpotDetail', context), explorer: vm.runInContext('SpotExplorer', context) };
}
const record = { AttractionID: 'demo/1', AttractionName: '測試景點', Description: '第一段\n第二段', PositionLat: 25, PositionLon: 121,
  PostalAddress: { City: '臺北市', Town: '中正區', StreetAddress: '測試路1號', ZipCode: '100' },
  Images: [{ Name: '風景', Description: '攝影：測試', URL: 'https://example.com/a.jpg' }],
  Telephones: [{ Tel: '(02)1234-5678' }], IsPublicAccess: 0, IsAccessibleForFree: 1, VisitDuration: 60,
  TrafficInfo: '搭公車', ParkingInfo: '路外停車場', Remarks: '注意階梯', ServiceTimeInfo: '平日開放', FeeInfo: '現場公告',
  WebsiteURL: 'https://example.com', ReservationURLs: ['https://example.com/book'], MapURLs: ['https://example.com/map'],
  SocialMediaURLs: [{ Name: '官方社群', URL: 'https://example.com/social' }], SameAsURLs: ['https://example.com/related'],
  Organizations: [{ Name: '管理單位', Email: 'hello@example.com' }], LocatedCities: [{ City: '臺北市', Town: '中正區' }],
  PaymentMethods: ['Cash'], AlternateNames: ['別稱'], Tags: ['自然'], UpdateTime: '2026-12-14T14:30:04+08:00'
};

test('detail renders rich attraction data and zero-price tickets without losing false access flags', () => {
  const { explorer, detail } = setup();
  const spot = explorer.normalize({ Attractions: [record] }, [])[0];
  const html = detail.render(spot, { fee: { Fees: [{ Name: '兒童', Price: 0 }] }, hours: { ServiceTimes: [{ Name: '平日', ServiceDays: ['Monday'], StartTime: '08:00:00', EndTime: '17:00:00' }] } });
  for (const text of ['第一段', '第二段', '攝影：測試', 'tel:0212345678', '搭公車', '路外停車場', '注意階梯', '別稱', 'NT$ 0', '08:00 – 17:00', '週一', '60 分鐘', '未對外開放', '免費入場', 'hello@example.com', '2026-12-14', 'https://example.com/book', 'https://example.com/map']) assert.ok(html.includes(text), text);
});

test('detail links preserve stable IDs, selected city, language and search context', () => {
  const { explorer } = setup({ language: 'ja' });
  const url = new URL(explorer.detailUrl({ id: 'a/?&一', city: '台北市' }, { city: '花蓮縣', q: '海 & 山' }), 'https://example.com');
  assert.equal(url.pathname, '/spot_info.html');
  assert.equal(url.searchParams.get('id'), 'a/?&一');
  assert.equal(url.searchParams.get('city'), '花蓮縣');
  assert.equal(url.searchParams.get('q'), '海 & 山');
  assert.equal(url.searchParams.get('lang'), 'ja');
});

test('detail escapes provider content and rejects script links and images', () => {
  const { explorer, detail } = setup();
  const spot = explorer.normalize({ Attractions: [{ ...record, AttractionName: '<img src=x onerror=alert(1)>', Description: '<script>alert(1)</script>', WebsiteURL: 'javascript:alert(1)',
    ReservationURLs: ['data:text/html,bad'], Images: [{ URL: 'javascript:alert(1)' }], Organizations: [{ Name: '<svg onload=alert(1)>' }] }] }, [])[0];
  const html = detail.render(spot);
  assert.ok(html.includes('&lt;script&gt;'));
  assert.equal(html.includes('<script>'), false);
  assert.equal(html.includes('<svg onload'), false);
  assert.equal(html.includes('href="javascript:'), false);
  assert.equal(html.includes('src="javascript:'), false);
  assert.equal(detail.safeUrl('data:text/html,bad'), '');
});

test('missing optional fields do not generate empty hours, prices, or invented visit durations', () => {
  const { explorer, detail } = setup();
  const spot = explorer.normalize({ Attractions: [{ AttractionName: '簡單景點', AttractionID: 'simple', PostalAddress: { City: '臺北市' }, VisitDuration: 0 }] }, [])[0];
  const html = detail.render(spot);
  assert.equal(html.includes('<h2>開放時間</h2>'), false);
  assert.equal(html.includes('<h2>門票與費用</h2>'), false);
  assert.equal(html.includes('0 分鐘'), false);
  assert.equal(html.includes('undefined'), false);
});

test('supplemental records fall back to Chinese by ID when translation omits the attraction', async () => {
  const urls = [];
  const { detail } = setup({ fetch: async url => {
    urls.push(url);
    return { ok: true, json: async () => ({ AttractionFees: url.includes('/zh/') ? [{ AttractionID: 'wanted', Fees: [{ Price: 0 }] }] : [{ AttractionID: 'other' }] }) };
  } });
  const value = await detail.supplementalRecord('AttractionFeeList.json', 'AttractionFees', 'wanted', 'ja');
  assert.equal(value.AttractionID, 'wanted');
  assert.equal(urls.length, 2);
  assert.ok(urls[1].includes('/zh/'));
});

test('supplemental outages reject so the page can display a retry state', async () => {
  const { detail } = setup();
  await assert.rejects(detail.supplementalRecord('AttractionFeeList.json', 'AttractionFees', 'id', 'zh'), /offline/);
});
