const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function setup(language = 'vi') {
  const context = { URL, getWebLang: () => language, currentTopicId: 'walk',
    AFFILIATE_HUB: new Proxy({}, { get: () => () => 'https://example.com/book' }) };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync('js/ranking_i18n.js', 'utf8'), context);
  const html = fs.readFileSync('ranking.html', 'utf8');
  vm.runInContext(html.match(/function generateCtaButton\([^)]*\) \{[\s\S]*?\n    \}/)[0], context);
  return { context, ui: vm.runInContext('RankingUI', context) };
}

test('all 12 selectable languages translate every ranking CTA branch', () => {
  const { ui } = setup();
  assert.equal(ui.languages.length, 12);
  for (const language of ui.languages) {
    const { ui, context } = setup(language);
    for (const [topic, type, key] of [
      ['walk', 'activity', 'book'], ['drinks', 'dining', 'delivery'],
      ['souvenir', 'souvenir', 'deliveryHome'], ['charter', 'charter', 'itinerary'],
      ['hotspring', 'hotel', 'hotel'], ['hostel', 'hotel', 'room'],
      ['other', 'drugstore', 'drugstore'], ['other', 'dining', 'dining'],
      ['other', 'trip', 'hotel'], ['other', 'hotel', 'hotel'], ['other', 'official', 'official']
    ]) {
      context.currentTopicId = topic;
      const button = context.generateCtaButton({ name: 'Test', ctaType: type, links: [{ type: 'official', url: 'https://example.com/store' }] }, {});
      assert.ok(ui.t(key).trim(), `${language}/${key}`);
      assert.ok(button.includes(ui.t(key)), `${language}/${topic}/${type}`);
      if (language !== 'zh-TW' && language !== 'ja') assert.ok(!/\p{Script=Han}/u.test(button), `${language}/${type}`);
    }
    for (const key of ['map', 'freeWalk', 'freeEntry', 'priceOnSite', 'mustDrink', 'rank', 'teaInquiry']) assert.ok(ui.t(key).trim(), `${language}/${key}`);
  }
});

test('Vietnamese controls and free walking text match the selected language', () => {
  const { ui } = setup();
  assert.equal(ui.t('book'), 'Đặt ngay');
  assert.equal(ui.t('map'), 'Bản đồ');
  assert.equal(ui.price('免費散策'), 'Dạo chơi miễn phí');
  assert.equal(ui.price('免費入館'), 'Vào cửa miễn phí');
  assert.equal(ui.price(''), 'Xem giá tại chỗ');
  assert.equal(ui.price('NT$ 100 - 200'), 'NT$ 100 - 200');
  assert.equal(ui.price('Giá tại quầy'), 'Giá tại quầy');
});

test('official links retain their destination and localize default Chinese labels', () => {
  const { ui, context } = setup('en');
  assert.equal(ui.officialLabel('品茗洽詢'), 'Tea inquiries');
  assert.equal(ui.officialLabel('官方門市'), 'Official stores');
  assert.equal(ui.officialLabel('Visit our store'), 'Visit our store');
  const button = context.generateCtaButton({ ctaType: 'official', links: [{ type: 'official', label: '官方門市', url: 'https://store.example/?a=1&b=2' }] }, {});
  assert.ok(button.includes('href="https://store.example/?a=1&amp;b=2"'));
});

test('language is read on each render and unknown languages fall back to English', () => {
  const { context, ui } = setup();
  assert.equal(ui.t('map'), 'Bản đồ');
  context.getWebLang = () => 'ja';
  assert.equal(ui.t('map'), '地図');
  context.getWebLang = () => 'unsupported';
  assert.equal(ui.t('map'), 'Map');
});
