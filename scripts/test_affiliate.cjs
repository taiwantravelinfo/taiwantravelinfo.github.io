const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function setup({language='zh-TW', stored=new Map(), anchors=[]}={}) {
  const events = {};
  const context = {URL,URLSearchParams,AbortController,setTimeout,clearTimeout,WeakMap,
    navigator:{language},location:{href:'https://taiwanroam.tw/index.html'},
    localStorage:{getItem:key=>stored.get(key),setItem:(key,value)=>stored.set(key,value),removeItem:key=>stored.delete(key)},
    CustomEvent:class {constructor(type, options){this.type=type;this.detail=options.detail;}},
    document:{readyState:'loading',addEventListener:(key, fn)=>{events[key]=fn;},dispatchEvent(){},
      querySelectorAll:selector=>selector==='a[href]'?anchors:[], querySelector:()=>null},
    fetch:async()=>({ok:true,json:async()=>({country_code:'JP'})})
  };
  context.window=context;
  vm.createContext(context);
  for (const file of ['affiliate-config','affiliate-market','affiliate']) vm.runInContext(fs.readFileSync(`js/${file}.js`,'utf8'),context);
  return {context,events,stored,market:context.AffiliateMarket,hub:vm.runInContext('AFFILIATE_HUB',context)};
}

test('H5 config and synchronous snapshot match the shared non-pet matrix', () => {
  const {context}=setup();
  const config=JSON.parse(fs.readFileSync('config/affiliate.json'));
  assert.deepEqual(JSON.parse(JSON.stringify(context.TAIWAN_AFFILIATE_CONFIG)),config);
  assert.equal(config.tracking.klookAid,'123436');
  assert.equal(Object.keys(config.platforms).some(key=>key.startsWith('pet')),false);
  for(const [country,expected] of Object.entries({TW:'TW',CN:'TW',HK:'HK_MO',MY:'SG_MY',JP:'JP',KR:'KR',TH:'TH',VN:'VN',ID:'ID',PH:'SOUTH_ASIA',IN:'SOUTH_ASIA',KH:'ASIA',US:'GLOBAL'})) assert.equal(context.AffiliateMarket.regionForCountry(country),expected);
});

test('shared catalog applies TW product overrides to original, normalized and fixed-key links', async () => {
  const {context,market}=setup();
  const original='https://www.klook.com/zh-TW/activity/9909-popular-sightseeing-charter-tour-taipei?aid=123436';
  const key='klook-activity-9909-c798c13414c1';
  const catalog={version:1,aliases:{[original]:key},links:{[key]:{
    originalUrl:original,destinationUrl:original.split('?')[0],markets:{TW:'https://klook.tpk.lu/mm4ytQRu'}
  }}};
  context.fetch=async()=>({ok:true,json:async()=>catalog});
  assert.equal(await market.loadCatalog(),true);
  assert.equal(market.catalogReady,true);
  assert.equal(market.resolve(original),'https://klook.tpk.lu/mm4ytQRu');
  assert.equal(market.resolve('affiliate:'+key),'https://klook.tpk.lu/mm4ytQRu');
  assert.equal(market.resolve(original+'&currency=TWD'),'https://klook.tpk.lu/mm4ytQRu');
  assert.notEqual(market.resolve(original+'&date=2026-12-20'),'https://klook.tpk.lu/mm4ytQRu');
  await market.selectMarket('JP');
  assert.equal(new URL(market.resolve(original)).pathname,'/ja/activity/9909-popular-sightseeing-charter-tour-taipei');
  assert.equal(new URL(market.resolve('affiliate:'+key)).hostname,'www.klook.com');
});

test('catalog arriving after initial rendering refreshes anchors and market switches restore originals', async () => {
  let href='https://www.klook.com/zh-TW/activity/9909-test?aid=123436';
  const original=href;
  const anchor={dataset:{},children:[],textContent:'Klook',getAttribute:key=>key==='href'?href:'',setAttribute:(key,value)=>{if(key==='href')href=value;}};
  const {context,market}=setup({anchors:[anchor]});
  market.refresh();
  assert.equal(new URL(href).searchParams.get('currency'),'TWD');
  context.fetch=async()=>({ok:true,json:async()=>({version:1,aliases:{[original]:'test'},links:{test:{originalUrl:original,destinationUrl:original.split('?')[0],markets:{TW:'https://klook.tpk.lu/test'}}}})});
  await market.loadCatalog();
  assert.equal(href,'https://klook.tpk.lu/test');
  await market.selectMarket('JP');
  assert.equal(new URL(href).pathname,'/ja/activity/9909-test');
  await market.selectMarket('TW');
  assert.equal(href,'https://klook.tpk.lu/test');
});

test('legacy hub API routes services, currency and exact city/district destinations', async () => {
  const {market,hub}=setup();
  await market.selectMarket('JP');
  const hotel=new URL(hub.getHotelUrl('台北市 北投區'));
  assert.equal(hotel.hostname,'jp.trip.com');
  assert.equal(hotel.searchParams.get('city'),'617');
  assert.equal(hotel.searchParams.get('keyword'),'北投溫泉');
  assert.equal(hotel.searchParams.get('curr'),'JPY');
  assert.equal(hotel.searchParams.get('trip_sub3'),'D20272275');
  assert.equal(new URL(hub.getTourUrl('123-test')).pathname,'/ja/activity/123-test/');
  await market.selectMarket('GLOBAL');
  for(const [fn,host] of Object.entries({getFlightUrl:'www.trip.com',getHotelUrl:'hotels.tpk.lu',getCharterUrl:'viator.tpk.lu',getSimOptionsUrl:'yesim.tpk.lu',getHsrUrl:'12go.tpk.lu'})) assert.equal(new URL(hub[fn]()).hostname,host);
  assert.equal(hub.getSouvenirUrl(),market.config.platforms.souvenirs.url);
  assert.equal(hub.getCampingFoodUrl(),market.config.platforms.camping.url);
  assert.equal(hub.getUberEatsUrl(),market.config.platforms.delivery.url);
});

test('homepage service links follow the configured market routes', async () => {
  const {market}=setup();
  const platforms=market.config.platforms;
  const charter='https://www.klook.com/zh-TW/city/19-taiwan-car-charter/?aid=old';
  const esim='https://www.klook.com/zh-TW/wifi-sim-card/?aid=old';
  assert.equal(market.resolve(charter),platforms.klook_twd.url);
  assert.equal(market.resolve(esim),platforms.klook_twd.url);
  await market.selectMarket('JP');
  assert.equal(market.resolve(charter),platforms.kkday.url);
  assert.equal(market.resolve(esim),platforms.kkday.url);
  platforms.klook_travelpayouts.url='https://tpk.lu/klook-example';
  assert.equal(market.resolve(charter),platforms.klook_travelpayouts.url);
  await market.selectMarket('GLOBAL');
  assert.equal(market.resolve(charter),platforms.viator.url);
  assert.equal(market.resolve(esim),platforms.esim.url);
  const flight=new URL(market.resolve('https://tw.trip.com/flights/?dcity=TPE&acity=NRT&Allianceid=old'));
  assert.equal(flight.hostname,'www.trip.com');
  assert.equal(flight.searchParams.get('dcity'),'TPE');
  assert.equal(flight.searchParams.get('acity'),'NRT');
  assert.equal(flight.searchParams.get('Allianceid'),'9507030');
});

test('New Taipei attraction cards use the verified Trip city rather than Stuttgart in every Trip market', async () => {
  const {context,market}=setup();
  vm.runInContext(fs.readFileSync('js/spots.js','utf8'),context);
  const explorer=vm.runInContext('SpotExplorer',context);
  for (const [key,region] of Object.entries(market.config.regions)) {
    if (!region.tripHost) continue;
    await market.selectMarket(key);
    const links=explorer.links({city:'新北市',name:'滿月圓國家森林遊樂區'});
    const hotel=new URL(links.hotel);
    assert.equal(hotel.hostname,region.tripHost);
    assert.equal(hotel.searchParams.get('city'),'7662');
    assert.equal(hotel.searchParams.get('keyword'),'新北市 滿月圓國家森林遊樂區');
    assert.equal(new URL(market.resolve(hotel.href)).searchParams.get('city'),'7662');
    assert.equal(hotel.searchParams.get('Allianceid'),'9507030');
    assert.equal(new URL(links.tour).searchParams.get('query'),'滿月圓國家森林遊樂區');
  }
});

test('all 22 official city IDs generate the same destinations in every Trip market', async () => {
  const {market}=setup();
  const verified=JSON.parse(fs.readFileSync('config/trip-city-ids.verified.json','utf8')).cities;
  assert.equal(verified.length,22);
  assert.equal(new Set(verified.map(city=>city.name)).size,22);
  assert.equal(new Set(verified.map(city=>city.tripCityId)).size,22);
  for (const city of verified) {
    assert.ok(city.sourceUrl.endsWith(`-hotels-list-${city.tripCityId}/`));
    assert.ok(city.pageTitle);
    assert.equal(market.config.cities.find(record=>record.name===city.name)?.tripCityId,city.tripCityId);
  }
  for (const [key,region] of Object.entries(market.config.regions)) {
    if (!region.tripHost) continue;
    await market.selectMarket(key);
    for (const city of verified) {
      const url=new URL(market.link('hotel',{city:city.name,keyword:`${city.name} 測試景點`}));
      assert.equal(url.searchParams.get('city'),city.tripCityId,`${key}/${city.name}`);
      assert.equal(url.searchParams.get('keyword'),`${city.name} 測試景點`);
      assert.equal(url.hostname,region.tripHost);
      assert.equal(url.searchParams.get('curr'),region.currency);
    }
  }
});

test('product links and encoded Klook redirects keep products without nesting another provider', async () => {
  const {market}=setup();
  await market.selectMarket('KR');
  const url=new URL(market.resolve('https://affiliate.klook.com/redirect?aid=106452&k_site=https%3A%2F%2Fwww.klook.com%2Fzh-TW%2Factivity%2F9909-tour'));
  assert.equal(url.searchParams.get('aid'),'123436');
  assert.equal(url.searchParams.get('_currency'),'KRW');
  assert.equal(new URL(url.searchParams.get('k_site')).pathname,'/ko/activity/9909-tour');
  await market.selectMarket('GLOBAL');
  assert.equal(new URL(market.resolve('https://www.klook.com/?aid=123436')).hostname,'viator.tpk.lu');
  assert.equal(new URL(market.resolve('https://www.klook.com/zh-TW/activity/9909-tour?aid=old')).pathname,'/en-US/activity/9909-tour');
  assert.equal(new URL(market.resolve('https://affiliate.klook.com/redirect?k_site=https%3A%2F%2Fwww.klook.com%2Fzh-TW%2Fcar-rentals%2F')).hostname,'discovercars.tpk.lu');
  assert.equal(market.resolve('https://maps.google.com/?q=Taipei'),'https://maps.google.com/?q=Taipei');
  assert.equal(market.resolve('https://trip.com.evil.test/hotels'),'https://trip.com.evil.test/hotels');
});

test('switching a rendered link back from global restores its original hotel keyword', async () => {
  let href='https://tw.trip.com/hotels/list?city=7662&keyword=九份';
  const anchor={dataset:{},children:[],textContent:'Trip.com',getAttribute:key=>key==='href'?href:'',setAttribute:(key,value)=>{if(key==='href')href=value;}};
  const {market}=setup({anchors:[anchor]});
  await market.selectMarket('GLOBAL');
  assert.equal(new URL(href).hostname,'hotels.tpk.lu');
  assert.equal(anchor.textContent,'Hotels.com');
  await market.selectMarket('HK_MO');
  assert.equal(new URL(href).hostname,'hk.trip.com');
  assert.equal(new URL(href).searchParams.get('keyword'),'九份');
  assert.equal(new URL(href).searchParams.get('city'),'7662');
  assert.equal(anchor.textContent,'Trip.com');
});

test('manual market persists independently of site language and auto can be restored offline', async () => {
  const {market,context,stored}=setup({language:'ja-JP'});
  await market.selectMarket('GLOBAL');
  stored.set('taiwan_travel_lang','zh-TW');
  assert.equal(setup({stored}).market.market,'GLOBAL');
  context.fetch=async()=>{throw Error('offline');};
  await market.selectMarket('AUTO');
  assert.equal(market.market,'JP');
  assert.equal(stored.has('twfun-affiliate-region'),false);
  assert.equal(stored.get('taiwan_travel_lang'),'zh-TW');
});

test('new DOM cards and window.open receive the current market without waiting at click time', async () => {
  const {context,events,market}=setup();
  let observe,opened;
  context.MutationObserver=class {constructor(callback){observe=callback;}observe(){}};
  context.document.body={};
  context.document.querySelector=selector=>selector==='script[src$="global-language-bar.js"]'?{}:null;
  context.open=(url,target)=>{opened={url,target};};
  await events.DOMContentLoaded();
  assert.equal(market.market,'JP');
  let href='https://tw.trip.com/hotels/list?keyword=Taipei';
  const anchor={nodeType:1,dataset:{},children:[],textContent:'Trip.com',matches:()=>true,querySelectorAll:()=>[],
    getAttribute:key=>key==='href'?href:'',setAttribute:(key,value)=>{if(key==='href')href=value;}};
  observe([{type:'childList',addedNodes:[anchor]}]);
  assert.equal(new URL(href).hostname,'jp.trip.com');
  await market.selectMarket('GLOBAL');
  context.open('https://tw.trip.com/flights/?Allianceid=old','_blank');
  assert.equal(new URL(opened.url).hostname,'www.trip.com');
  assert.equal(opened.target,'_blank');
});

test('magazine pages can hide market controls while retaining market detection and routing', async () => {
  const {context,events,market,hub}=setup();
  context.document.body={dataset:{affiliateControls:'hidden'}};
  context.document.createElement=()=>{throw Error('Magazine must not receive a market toolbar');};
  await events.DOMContentLoaded();
  assert.equal(market.market,'JP');
  assert.equal(new URL(hub.getHotelUrl('台北市')).hostname,'jp.trip.com');
});

test('all active pages with booking links load the generated matrix before the router', () => {
  // Imported design references are not active site pages.
  const files=fs.readdirSync('.').filter(name=>name.endsWith('.html') && !/^gemini-code-\d+\.html$/.test(name));
  files.push(...fs.readdirSync('app').filter(name=>name.endsWith('.html')).map(name=>`app/${name}`));
  for(const folder of fs.readdirSync('blog',{withFileTypes:true}).filter(d=>d.isDirectory())) {
    files.push(...fs.readdirSync(`blog/${folder.name}`).filter(name=>name.endsWith('.html')).map(name=>`blog/${folder.name}/${name}`));
  }
  for(const file of files) {
    const html=fs.readFileSync(file,'utf8');
    if(!/klook\.com|trip\.com|js\/affiliate\.js/.test(html))continue;
    assert.ok(html.indexOf('affiliate-config.js')>=0,file);
    assert.ok(html.indexOf('affiliate-market.js')>html.indexOf('affiliate-config.js'),file);
    assert.equal(html.includes('aid=106452'),false,file);
  }
});
