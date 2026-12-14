/** Shared tracking entry point. Add future tracking integrations here. */
(() => {
  'use strict';

  // Avoid loading trackers twice if this file is included more than once.
  if (window.__taiwanTravelAnalyticsLoaded) return;
  window.__taiwanTravelAnalyticsLoaded = true;

  // Google Tag Manager manages the published GA4 tags in this container.
  const gtmContainerId = 'GTM-N38CZ8XN';
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

  const gtmScript = document.createElement('script');
  gtmScript.async = true;
  gtmScript.src = `https://www.googletagmanager.com/gtm.js?id=${gtmContainerId}`;
  document.head.appendChild(gtmScript);

  // Travelpayouts integration shared by the website and app pages.
  const travelpayoutsScript = document.createElement('script');
  travelpayoutsScript.async = true;
  travelpayoutsScript.setAttribute('nowprocket', '');
  travelpayoutsScript.setAttribute('data-noptimize', '1');
  travelpayoutsScript.setAttribute('data-cfasync', 'false');
  travelpayoutsScript.setAttribute('data-wpfc-render', 'false');
  travelpayoutsScript.setAttribute('seraph-accel-crit', '1');
  travelpayoutsScript.setAttribute('data-no-defer', '1');
  travelpayoutsScript.setAttribute('data-cmp-ab', '2');
  travelpayoutsScript.src = 'https://tpembars.com/NjE3MDM0.js?t=617034';
  document.head.appendChild(travelpayoutsScript);
})();
