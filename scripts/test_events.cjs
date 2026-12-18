const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const now = '2026-12-15T12:00:00+08:00';
function setup({ lang = 'zh-TW', fetch = async () => { throw Error('offline'); } } = {}) {
  const context = { URL, URLSearchParams, AbortController, setTimeout, clearTimeout, fetch, Intl,
    getWebLang: () => lang, mapToContentLang: value => value === 'zh-TW' ? 'zh' : value === 'de' ? 'en' : value,
    document: { addEventListener() {}, querySelectorAll() { return []; } } };
  context.window = context;
  vm.createContext(context);
  for (const file of ['js/city_regions.js','js/event_status.js','js/event_data.js','js/events_i18n.js','js/events.js']) vm.runInContext(fs.readFileSync(file,'utf8'),context);
  return { context, data:vm.runInContext('EventData',context), ui:vm.runInContext('EventsUI',context), page:vm.runInContext('EventsPage',context) };
}
const record = { EventID:'test_1', EventName:'台北冬日市集', Description:'週末音樂與手作', PostalAddress:{ City:'臺北市',Town:'中正區',StreetAddress:'測試路1號' },
  StartDateTime:'2026-12-14', EndDateTime:'2026-12-20', PositionLat:25, PositionLon:121,
  Images:[{ URL:'https://example.com/photo.jpg',Name:'市集照片',Description:'攝影署名' }], IsAccessibleForFree:0, Telephones:[{ Tel:'(02)12345678' }] };
const filters = { q:'',city:'',region:'all',status:'all',when:'any' };

test('all interface keys and event navigation labels cover all 12 site locales', () => {
  const { ui, context } = setup();
  assert.equal(Object.keys(ui.dictionaries).length,12);
  for (const [lang,dict] of Object.entries(ui.dictionaries)) {
    for (const key of ui.keys) assert.ok(typeof dict[key] === 'string' && dict[key].trim(),`${lang}/${key}`);
  }
  vm.runInContext(fs.readFileSync('js/i18n.js','utf8'),context);
  const nav = vm.runInContext('WEB_I18N',context);
  for (const lang of Object.keys(ui.dictionaries)) assert.ok(nav[lang].navEvents,lang);
});

test('localized events retain stable ID, Chinese county, dates, coordinates and omitted Chinese records', () => {
  const { data } = setup();
  const original = { Events:[record,{ ...record,EventID:'test_2',EventName:'另一場活動' }] };
  const translated = { Events:[{ ...record,EventName:'Winter market',PostalAddress:{ City:'Taipei City',Town:'Zhongzheng',StreetAddress:'1 Test Road' },StartDateTime:'bad',PositionLat:null,Images:[] }] };
  const items = data.normalize(translated,original);
  assert.equal(items.length,2);
  assert.equal(items[0].name,'Winter market');
  assert.equal(items[0].city,'臺北市');
  assert.equal(items[0].StartDateTime,record.StartDateTime);
  assert.equal(items[0].lat,25);
  assert.equal(items[0].images.length,1);
  assert.equal(items[1].name,'另一場活動');
});

test('city, region, keyword and status filters compose after App visibility filtering', () => {
  const { data,page } = setup();
  const items = data.normalize({ Events:[record,
    { ...record,EventID:'south',EventName:'海邊展覽',PostalAddress:{ City:'高雄市' },StartDateTime:'2026-12-18',EndDateTime:'2026-12-25' },
    { ...record,EventID:'old',StartDateTime:'2026-11-01',EndDateTime:'2026-11-30' },
    { ...record,EventID:'recent',StartDateTime:'2026-12-01',EndDateTime:'2026-12-09' },
    { ...record,EventID:'unknown',StartDateTime:null,EndDateTime:null }
  ] });
  assert.equal(page.filterEvents(items,filters,now).length,4);
  assert.equal(page.filterEvents(items,{ ...filters,region:'south',status:'upcoming' },now)[0].id,'south');
  assert.equal(page.filterEvents(items,{ ...filters,city:'台北市',q:'手作',status:'ongoing' },now).length,1);
  assert.equal(page.filterEvents(items,{ ...filters,status:'unknown' },now).length,1);
  assert.equal(page.filterEvents(items,{ ...filters,q:'no-match' },now).length,0);
});

test('Taiwan date windows include overlapping events, and default dates have no horizon restriction', () => {
  const { data,page } = setup();
  const today = page.dateWindow('today',now), weekend = page.dateWindow('weekend',now);
  assert.equal(new Date(today.start).toISOString(),'2026-12-14T16:00:00.000Z');
  assert.equal(new Date(weekend.start).toISOString(),'2026-12-18T16:00:00.000Z');
  const items = data.normalize({ Events:[record,{ ...record,EventID:'future',StartDateTime:'2028-01-01',EndDateTime:'2028-01-02' }] });
  assert.equal(page.filterEvents(items,filters,now).length,2);
  assert.equal(page.filterEvents(items,{ ...filters,when:'today' },now).length,1);
});

test('untrusted source text is escaped and unsafe external/image links are rejected', () => {
  const { data,page } = setup();
  const items = data.normalize({ Events:[{ ...record,EventName:'<script>alert(1)</script>',Description:'<img src=x onerror=alert(1)>',WebsiteURL:'javascript:alert(1)',Images:[{ URL:'javascript:alert(1)' }] }] });
  const html = page.renderDetail(items[0]);
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('href="javascript:'));
  assert.equal(items[0].img,'assets/event-placeholder.svg');
  assert.ok(html.includes('費用請洽主辦單位'));
  assert.ok(!html.includes('付費參加'));
});

test('primary source outage falls back to the local snapshot and reports backup usage', async () => {
  const { data } = setup({ fetch:async url => {
    if (url === 'data/events.json') return { ok:true,json:async () => ({ Events:[record],UpdateTime:'2026-12-14' }) };
    throw Error('offline');
  } });
  const result = await data.load('zh-TW');
  assert.equal(result.events.length,1);
  assert.equal(result.fallback,true);
});

test('missing translations fall back to Chinese records without losing activities', async () => {
  const { data } = setup({ lang:'vi',fetch:async url => {
    if (url.includes('/zh/EventList.json')) return { ok:true,json:async () => ({ Events:[record] }) };
    throw Error('unavailable');
  } });
  const result = await data.load('vi');
  assert.equal(result.events[0].name,record.EventName);
  assert.equal(result.fallback,true);
});

test('all main site headers place events immediately after city attractions', () => {
  for (const file of fs.readdirSync('.').filter(name => name.endsWith('.html'))) {
    const html = fs.readFileSync(file,'utf8');
    if (!html.includes('data-nav-key="navSpots"')) continue;
    assert.match(html,/data-nav-key="navSpots"[^\n]*\n\s*<li[^\n]*data-nav-key="navEvents"/,file);
  }
  assert.ok(fs.readFileSync('sitemap.xml','utf8').includes('/events.html'));
});

test('holiday JSON resolves to snapshot events and keeps the same selection across languages', () => {
  const { data, page } = setup();
  const configs = JSON.parse(fs.readFileSync('data/event-campaigns.json')).campaigns;
  const snapshot = JSON.parse(fs.readFileSync('data/events.json'));
  const localized = { Events:[{ EventID:configs[0].featured[0], EventName:'Christmasland in New Taipei City' }] };
  const events = data.normalize(localized,snapshot);
  const result = page.pickHighlights(events,configs,'2026-12-18T12:00:00+08:00');
  assert.equal(result.seasonal,true);
  assert.deepEqual(Array.from(result.slides,event => event.id),configs[0].featured);
  assert.equal(result.slides[0].name,'Christmasland in New Taipei City');
  for (const [group,ids] of Object.entries(configs[0].groups)) {
    assert.deepEqual(Array.from(result.groups[group],event => event.id),ids);
  }
  const end = page.pickHighlights(events,configs,'2027-01-05T00:00:00+08:00');
  assert.equal(end.seasonal,false);
  assert.equal(end.groups.christmas.length + end.groups.newYear.length,0);
  assert.ok(end.slides.length > 0);
});

test('expired, cancelled, postponed, duplicated and missing IDs do not enter holiday recommendations', () => {
  const { data, page } = setup();
  const events = data.normalize({ Events:[
    record,
    { ...record,EventID:'expired',EndDateTime:'2026-12-14' },
    { ...record,EventID:'cancelled',EventStatus:'EventCancelled' },
    { ...record,EventID:'postponed',EventStatus:'EventPostponed' }
  ] });
  const ids = ['missing','expired','cancelled','test_1','postponed','test_1'];
  const result = page.pickHighlights(events,[{
    startsAt:'2026-12-15T12:00:00+08:00',endsAt:'2027-01-01T00:00:00+08:00',
    featured:ids,groups:{ christmas:ids }
  }],now);
  assert.deepEqual(Array.from(result.slides,event => event.id),['test_1']);
  assert.deepEqual(Array.from(result.groups.christmas,event => event.id),['test_1']);
  assert.equal(result.groups.newYear.length,0);
});

test('a failed or malformed campaign request leaves general highlights available', async () => {
  for (const fetch of [async () => { throw Error('offline'); }, async () => ({ ok:true,json:async () => ({ campaigns:null }) })]) {
    const { data, page } = setup({ fetch });
    const configs = await page.loadCampaigns();
    assert.equal(configs.length,0);
    const result = page.pickHighlights(data.normalize({ Events:[record] }),configs,now);
    assert.equal(result.seasonal,false);
    assert.equal(result.slides[0].id,'test_1');
  }
});
