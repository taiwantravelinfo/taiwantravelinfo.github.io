const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
function setup() {
  const context = { URL, document:{ readyState:'loading',addEventListener() {} },window:{} };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync('js/site-meta.js','utf8'),context);
  return { context,meta:vm.runInContext('SiteMeta',context) };
}

test('canonical URLs retain detail identity and language while dropping tracking/filter parameters', () => {
  const { meta } = setup();
  const url = new URL(meta.canonicalUrl('http://localhost:8765/event_info.html?id=event_%E5%8F%B0%E7%81%A3&lang=vi&city=Taipei&q=market&utm_source=chat'));
  assert.equal(url.origin,'https://taiwantravelinfo.github.io');
  assert.equal(url.searchParams.get('id'),'event_台灣');
  assert.equal(url.searchParams.get('lang'),'vi');
  assert.equal(url.searchParams.has('utm_source'),false);
  assert.equal(url.searchParams.has('q'),false);
  assert.equal(url.searchParams.has('city'),false);
});

test('cafe and ranking legacy aliases normalize, and homepage and static articles stay canonical', () => {
  const { meta } = setup();
  assert.equal(meta.canonicalUrl('https://example.com/cafe_info.html?cafeId=cafe_1'),'https://taiwantravelinfo.github.io/cafe_info.html?id=cafe_1');
  assert.equal(meta.canonicalUrl('https://example.com/ranking.html?cat=walk&lang=en'),'https://taiwantravelinfo.github.io/ranking.html?topic=walk&lang=en');
  assert.equal(meta.canonicalUrl('https://example.com/index.html?lang=zh-TW'),'https://taiwantravelinfo.github.io/');
  assert.equal(meta.canonicalUrl('https://example.com/blog/en/guide.html?lang=ja&utm_source=a'),'https://taiwantravelinfo.github.io/blog/en/guide.html');
});

test('GTM initializer prevents double containers and duplicated initial page tracking', () => {
  const scripts = [], context = { window:{},document:{head:{appendChild:node => scripts.push(node)},createElement:() => ({setAttribute() {}})} };
  vm.createContext(context);
  const source = fs.readFileSync('js/analytics.js','utf8');
  vm.runInContext(source,context);
  vm.runInContext(source,context);
  assert.equal(scripts.filter(script => script.src.includes('googletagmanager.com/gtm.js?id=GTM-N38CZ8XN')).length,1);
  assert.equal(context.window.dataLayer.filter(item => item.event === 'gtm.js').length,1);
});
