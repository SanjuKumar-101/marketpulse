const MARKETPULSE_API = 'http://localhost:5000/api';

let sessionId = null;
let anonymousId = null;
let pageViewStartTime = Date.now();
let scrollDepth = 0;
let maxScrollDepth = 0;

function generateId() {
  return Math.random().toString(36).substr(2, 16);
}

function getSessionId() {
  if (!sessionId) {
    sessionId = sessionStorage.getItem('mp_session_id') || generateId();
    sessionStorage.setItem('mp_session_id', sessionId);
  }
  return sessionId;
}

function getAnonymousId() {
  if (!anonymousId) {
    anonymousId = localStorage.getItem('mp_anonymous_id') || generateId();
    localStorage.setItem('mp_anonymous_id', anonymousId);
  }
  return anonymousId;
}

function getUtmParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    utmSource: params.get('utm_source'),
    utmMedium: params.get('utm_medium'),
    utmCampaign: params.get('utm_campaign'),
    utmTerm: params.get('utm_term'),
    utmContent: params.get('utm_content'),
  };
}

function getPageCategory(path) {
  if (path === '/' || path === '/home') return 'home';
  if (path.includes('pricing')) return 'pricing';
  if (path.includes('demo')) return 'demo';
  if (path.includes('features')) return 'features';
  if (path.includes('resources') || path.includes('blog') || path.includes('guide')) return 'resource';
  if (path.includes('case-study')) return 'case_study';
  if (path.includes('comparison') || path.includes('vs') || path.includes('alternative')) return 'comparison';
  return 'general';
}

async function trackEvent(type, data = {}) {
  const payload = {
    sessionId: getSessionId(),
    anonymousId: getAnonymousId(),
    type,
    url: window.location.href,
    referrer: document.referrer,
    pageTitle: document.title,
    pagePath: window.location.pathname,
    ...getUtmParams(),
    metadata: {
      pageCategory: getPageCategory(window.location.pathname),
      ...data.metadata,
    },
    ipAddress: 'auto',
    userAgent: navigator.userAgent,
    deviceType: /Mobile|Android|iPhone|iPad/.test(navigator.userAgent) ? 'mobile' : 'desktop',
    browser: navigator.userAgent.includes('Firefox') ? 'Firefox' :
             navigator.userAgent.includes('Chrome') && !navigator.userAgent.includes('Edg') ? 'Chrome' :
             navigator.userAgent.includes('Safari') && !navigator.userAgent.includes('Chrome') ? 'Safari' :
             navigator.userAgent.includes('Edg') ? 'Edge' : 'Other',
    os: navigator.userAgent.includes('Windows') ? 'Windows' :
        navigator.userAgent.includes('Mac OS') ? 'macOS' :
        navigator.userAgent.includes('Linux') ? 'Linux' :
        navigator.userAgent.includes('Android') ? 'Android' :
        navigator.userAgent.includes('iOS') || navigator.userAgent.includes('iPhone') || navigator.userAgent.includes('iPad') ? 'iOS' : 'Other',
    ...data,
  };

  if (type === 'page_view') {
    payload.duration = Math.round((Date.now() - pageViewStartTime) / 1000);
    payload.scrollDepth = maxScrollDepth;
  }

  try {
    await fetch(`${MARKETPULSE_API}/activities/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    console.warn('MarketPulse tracking failed:', error);
  }
}

function initTracking() {
  trackEvent('page_view');

  let scrollTimeout;
  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrollPercent = Math.round((scrollTop / docHeight) * 100);
    maxScrollDepth = Math.max(maxScrollDepth, scrollPercent);

    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      trackEvent('scroll', { scrollDepth: maxScrollDepth });
    }, 500);
  }, { passive: true });

  document.addEventListener('click', (e) => {
    const target = e.target.closest('a, button, [role="button"]');
    if (target) {
      trackEvent('click', {
        elementId: target.id,
        elementClass: target.className,
        elementText: target.innerText?.slice(0, 100),
      });
    }
  }, { passive: true });

  window.addEventListener('beforeunload', () => {
    const duration = Math.round((Date.now() - pageViewStartTime) / 1000);
    navigator.sendBeacon(`${MARKETPULSE_API}/activities/track`, JSON.stringify({
      sessionId: getSessionId(),
      anonymousId: getAnonymousId(),
      type: 'page_view',
      url: window.location.href,
      pageTitle: document.title,
      pagePath: window.location.pathname,
      duration,
      scrollDepth: maxScrollDepth,
      metadata: { pageCategory: getPageCategory(window.location.pathname) },
    }));
  });
}

function trackPageView() {
  pageViewStartTime = Date.now();
  maxScrollDepth = 0;
  trackEvent('page_view');
}

function trackDownload(fileName) {
  trackEvent('download', { downloadFile: fileName });
}

function trackFormStart(formName) {
  trackEvent('form_start', { metadata: { formName } });
}

function trackFormSubmit(formName, formData) {
  trackEvent('form_submit', { formData, metadata: { formName } });
}

function trackPricingView() {
  trackEvent('pricing_view');
}

function trackDemoRequest() {
  trackEvent('demo_request');
}

function trackContactRequest() {
  trackEvent('contact_request');
}

function trackVideoPlay(videoId, videoTitle) {
  trackEvent('video_play', { videoId, videoTitle });
}

function trackVideoComplete(videoId, videoTitle) {
  trackEvent('video_complete', { videoId, videoTitle });
}

export {
  initTracking,
  trackPageView,
  trackDownload,
  trackFormStart,
  trackFormSubmit,
  trackPricingView,
  trackDemoRequest,
  trackContactRequest,
  trackVideoPlay,
  trackVideoComplete,
  getSessionId,
  getAnonymousId,
};