const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const source = file => fs.readFileSync(path.join(root, file), 'utf8');
const external = /(?:src|href)\s*=\s*["'](?:https?:)?\/\//i;

test('every site entry point links to privacy and loads its initial resources locally', () => {
  const pages = fs.readdirSync(root, { withFileTypes: true })
    .flatMap(entry => entry.isDirectory() && !entry.name.startsWith('.') ?
      [entry.name + '/index.html'].filter(file => fs.existsSync(path.join(root, file))) :
      entry.name.endsWith('.html') ? [entry.name] : []);
  for (const file of pages) {
    const html = source(file);
    expect(html).toMatch(/href="(?:\.\.\/)?privacy\.html/);
    const resources = html.match(/<(?:link|script|img|iframe|source)\b[^>]*>/gi) || [];
    expect(resources.filter(tag => external.test(tag))).toEqual([]);
    expect(html).not.toMatch(/\bgtag\s*\(/);
  }
  expect(source('src/arcade.css')).not.toMatch(/https?:\/\//);
});

function gamePage(store) {
  let ready;
  const nodes = {};
  const window = { localStorage: store, addEventListener() {}, confirm: () => true };
  vm.runInNewContext(source('src/device-saves.js'), { window, document: {
    addEventListener(_, fn) { ready = fn; },
    querySelectorAll: () => [],
    getElementById(id) { return nodes[id] ||= {}; }
  } });
  ready();
  return { game: window.arcadeGameStorage, nodes };
}

test('old saves require opt-in and open tabs cannot overwrite them after withdrawal or erase', () => {
  const store = { 'mm2_save': 'old', 'rating:gearwell': '4', unrelated: 'keep' };
  Object.defineProperties(store, {
    getItem: { value: k => store[k] ?? null },
    setItem: { value: (k, v) => { store[k] = v; } },
    removeItem: { value: k => { delete store[k]; } },
  });
  const first = gamePage(store);
  expect(first.game.getItem('mm2_save')).toBeNull();
  first.game.setItem('mm2_save', 'temporary');
  first.nodes['enable-saves'].onclick();
  expect(first.game.getItem('mm2_save')).toBe('temporary');
  const next = gamePage(store);
  expect(next.game.getItem('mm2_save')).toBe('old');
  next.game.setItem('mm2_save', 'updated');
  first.nodes['disable-saves'].onclick();
  next.game.setItem('mm2_save', 'stale');
  expect(store.mm2_save).toBe('updated');
  first.nodes['erase-saves'].onclick();
  next.game.setItem('mm2_save', 'stale');
  expect(Object.keys(store).sort()).toEqual(['arcade:device-saves', 'unrelated']);
});

test('optional ad integration requires a settled Google vendor and purpose grant', () => {
  let onConsent;
  const ad = { hidden: true };
  const scripts = [];
  const window = {
    googlefc: { showRevocationMessage: jest.fn() },
    __tcfapi(_, version, listener) { expect(version).toBe(2); onConsent = listener; },
    location: { reload: jest.fn() }
  };
  vm.runInNewContext(source('src/advertising.js'), { window, document: {
    querySelector: selector => selector === '.ad-container' ? ad : null,
    createElement: () => ({}), head: { appendChild: el => scripts.push(el) }
  } });
  expect(scripts).toHaveLength(0);
  window.googlefc.callbackQueue[0].CONSENT_API_READY();
  const data = { cmpId: 300, cmpStatus: 'loaded', gdprApplies: true, eventStatus: 'useractioncomplete',
    tcString: 'test', vendor: { consents: { 755: true } }, purpose: { consents: {} } };
  onConsent(data, true);
  expect(scripts).toHaveLength(0);
  for (const id of [1, 2, 3, 4, 7, 9, 10]) data.purpose.consents[id] = true;
  onConsent({ ...data, gdprApplies: undefined }, true);
  onConsent({ ...data, cmpStatus: 'error' }, true);
  onConsent({ ...data, cmpId: 1 }, true);
  onConsent({ ...data, vendor: {} }, true);
  expect(scripts).toHaveLength(0);
  onConsent(data, true);
  onConsent(data, true);
  expect(scripts).toHaveLength(1);
  expect(ad.hidden).toBe(false);
  onConsent({ ...data, vendor: {} }, true);
  expect(window.location.reload).toHaveBeenCalledTimes(1);
});
