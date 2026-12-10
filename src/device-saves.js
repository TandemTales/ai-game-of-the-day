// A running game keeps its initial storage mode. Enabling saves takes effect on
// the next load so an already-open game cannot overwrite an older campaign.
(() => {
  'use strict';
  const choiceKey = 'arcade:device-saves';
  const memory = new Map();
  function choice() {
    try { return window.localStorage.getItem(choiceKey); } catch { return null; }
  }
  const initial = choice();
  function enabled() {
    return initial !== null && initial.startsWith('on:') && choice() === initial;
  }
  window.arcadeGameStorage = {
    get persistent() { return enabled(); },
    get settingsLabel() { return enabled() ? 'Device saves on · Privacy' : 'Device saves off · Privacy'; },
    getItem(key) {
      return enabled() ? window.localStorage.getItem(key) : memory.get(key) ?? null;
    },
    setItem(key, value) {
      if (enabled()) window.localStorage.setItem(key, String(value));
      else memory.set(key, String(value));
    },
    removeItem(key) {
      if (enabled()) window.localStorage.removeItem(key);
      memory.delete(key);
    }
  };

  const gameKeys = new Set([
    'auroraTowerDefense.muted', 'bayou-brawlers:slot:default:progress',
    'core-crisis:muted', 'emberfall-gauntlet:muted', 'nova-striker:muted',
    'mm2_mute', 'mm2_save', 'ironwake-campaign-v1', 'prism-warden.campaign.v1',
    'signalbreak-campaign-v1', 'turntide-links-tour-v1'
  ]);
  function erase() {
    const storage = window.localStorage;
    // Revoke first so other running games cannot recreate an erased save.
    storage.setItem(choiceKey, 'off');
    for (const key of Object.keys(storage)) {
      if (gameKeys.has(key) || /^(pv1:|zc1:|stormhook:|rating:)/.test(key)) storage.removeItem(key);
    }
  }
  document.addEventListener('DOMContentLoaded', () => {
    function refreshLinks() {
      for (const link of document.querySelectorAll('[data-save-link]')) link.textContent = window.arcadeGameStorage.settingsLabel;
    }
    refreshLinks();
    window.addEventListener('storage', refreshLinks);
    window.addEventListener('pageshow', refreshLinks);
    const status = document.getElementById('save-choice-status');
    if (!status) return;
    function refresh() {
      const active = choice()?.startsWith('on:');
      status.textContent = active ? 'Device saves are on.' : 'Device saves are off. Games keep progress for this visit.';
      document.getElementById('enable-saves').disabled = Boolean(active);
      document.getElementById('disable-saves').disabled = !active;
    }
    function change(action) {
      try { action(); refresh(); return true; }
      catch { status.textContent = 'Your browser blocked this change. Manage site data in your browser settings.'; }
    }
    document.getElementById('enable-saves').onclick = () => change(() => window.localStorage.setItem(choiceKey, 'on:' + Date.now()));
    document.getElementById('disable-saves').onclick = () => change(() => window.localStorage.setItem(choiceKey, 'off'));
    document.getElementById('erase-saves').onclick = () => {
      if (window.confirm('Erase all arcade saves, sound settings and old rating choices on this device? This cannot be undone.')) {
        if (change(erase)) status.textContent = 'Arcade saves and old rating choices erased. Device saves are off.';
      }
    };
    window.addEventListener('storage', refresh);
    refresh();
  });
})();
