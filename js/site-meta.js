/** Static tags support sharing crawlers; these updates support rendered detail pages. */
const SiteMeta = (() => {
  const origin = 'https://taiwantravelinfo.github.io';
  const locales = { 'zh-TW':'zh_TW', zh:'zh_TW', en:'en_US', ja:'ja_JP', ko:'ko_KR', es:'es_ES', de:'de_DE', th:'th_TH', vi:'vi_VN', ms:'ms_MY', fil:'fil_PH', hi:'hi_IN', id:'id_ID' };
  function canonicalUrl(input = window.location.href) {
    const current = new URL(input, origin);
    const path = current.pathname === '/index.html' ? '/' : current.pathname;
    const url = new URL(path, origin);
    if (path.startsWith('/blog/')) return url.href;
    const file = path.split('/').pop();
    const keys = {
      'event_info.html':['id'], 'spot_info.html':['id'], 'cafe_info.html':['id','slug'],
      'michelin_info.html':['id'], 'report_info.html':['id','slug'],
      'ranking.html':['topic'], 'themes.html':['theme','sub'], 'cafe.html':['tab','article'], 'journals.html':['type']
    }[file] || [];
    for (const key of keys) {
      const value = current.searchParams.get(key) || (key === 'id' && file === 'cafe_info.html' ? current.searchParams.get('cafeId') : '')
        || (key === 'topic' ? current.searchParams.get('cat') : '');
      if (value) url.searchParams.set(key,value);
    }
    const lang = current.searchParams.get('lang');
    if (lang && locales[lang] && !['zh','zh-TW'].includes(lang)) url.searchParams.set('lang',lang);
    return url.href;
  }
  function setMeta(selector, content) {
    const node = document.querySelector(selector);
    if (node && node.content !== content) node.content = content;
  }
  function sync() {
    const url = canonicalUrl();
    const link = document.querySelector('link[rel="canonical"]');
    if (link && link.href !== url) link.href = url;
    setMeta('meta[property="og:url"]',url);
    const title = document.title;
    const description = document.querySelector('meta[name="description"]')?.content || '';
    for (const selector of ['meta[property="og:title"]','meta[name="twitter:title"]']) setMeta(selector,title);
    for (const selector of ['meta[property="og:description"]','meta[name="twitter:description"]']) setMeta(selector,description);
    const language = new URL(window.location.href).searchParams.get('lang') || document.documentElement.lang;
    setMeta('meta[property="og:locale"]',locales[language] || (language === 'zh-Hant' ? 'zh_TW' : 'en_US'));
    if (!window.location.pathname.startsWith('/blog/')) {
      document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(alternate => {
        const localized = new URL(url);
        localized.searchParams.delete('lang');
        if (!['zh-TW','zh','x-default'].includes(alternate.hreflang)) localized.searchParams.set('lang',alternate.hreflang);
        if (alternate.href !== localized.href) alternate.href = localized.href;
      });
    }
  }
  function init() {
    sync();
    // Detail loaders change the title/description after fetching their record.
    // Watch only source fields so our own OG updates cannot trigger a loop.
    new MutationObserver(records => {
      const changed = records.some(record => {
        const element = record.target.nodeType === 3 ? record.target.parentElement : record.target;
        return element?.tagName === 'TITLE' || (element?.tagName === 'META' && element.getAttribute('name') === 'description');
      });
      if (changed) sync();
    }).observe(document.head,{ subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['content'] });
    window.addEventListener('pageshow',sync);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init);
  else init();
  return { canonicalUrl, sync };
})();
