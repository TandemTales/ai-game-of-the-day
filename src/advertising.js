// The publisher's standalone Google Privacy & messaging tag is provisioned
// separately. Without its live TCF signal this page makes no ad request.
(() => {
  const slot = document.querySelector('.ad-container');
  const settings = document.querySelector('[data-ad-settings]');
  const fc = window.googlefc = window.googlefc || {};
  fc.callbackQueue = fc.callbackQueue || [];
  fc.callbackQueue.push({ CONSENT_API_READY() {
    if (typeof window.__tcfapi !== 'function' || typeof fc.showRevocationMessage !== 'function') return;
    if (settings) {
      settings.hidden = false;
      settings.onclick = () => fc.showRevocationMessage();
    }
    if (!slot) return;
    let started = false;
    window.__tcfapi('addEventListener', 2, (data, success) => {
      // Keep the slot off for unknown regions, partial consent and CMP errors.
      const ready = success && data?.cmpId === 300 && data.cmpStatus === 'loaded' && data.gdprApplies === true &&
        ['tcloaded', 'useractioncomplete'].includes(data.eventStatus) && Boolean(data.tcString);
      const allowed = ready && data.vendor?.consents?.[755] === true &&
        [1, 2, 3, 4, 7, 9, 10].every(id => data.purpose?.consents?.[id] === true);
      if (!allowed) {
        if (started && data?.eventStatus !== 'cmpuishown') window.location.reload();
        return;
      }
      if (started) return;
      started = true;
      slot.hidden = false;
      const script = document.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5140771119439935';
      document.head.appendChild(script);
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    });
  } });
})();
