import test from 'node:test';
import assert from 'node:assert/strict';
import { DISPLAY_SYNC_KEY, createDisplayBridge, readDisplayEnvelope } from '../src/display-sync.js';
import { HEAT_CONDITIONS, LOCATION_COZIES, MAPS, REQUIRED_COZIES, WEAPON_CATEGORIES, WEATHER, getWeaponCategory } from '../src/data.js';
import { addToken, createInitialState, rollLocation } from '../src/model.js';

class FakeStorage {
  constructor(initial = {}) {
    this.values = new Map(Object.entries(initial));
    this.writes = [];
  }

  getItem(key) {
    return this.values.has(key) ? this.values.get(key) : null;
  }

  setItem(key, value) {
    const text = String(value);
    this.writes.push({ key, value: text });
    this.values.set(key, text);
  }
}

class FakeEventTarget {
  constructor() {
    this.listeners = new Map();
  }

  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  emit(type, event) {
    for (const listener of this.listeners.get(type) ?? []) listener(event);
  }
}

class FakeChannel extends FakeEventTarget {
  constructor() {
    super();
    this.peer = null;
    this.posted = [];
  }

  postMessage(data) {
    this.posted.push(data);
    this.peer?.emit('message', { data });
  }
}

function channelPair() {
  const first = new FakeChannel();
  const second = new FakeChannel();
  first.peer = second;
  second.peer = first;
  return [first, second];
}

function bridgeOptions({ watchOnly, storage, channel, eventTarget, getState, onState }) {
  return {
    watchOnly,
    sender: watchOnly ? 'display' : 'dm',
    storage,
    channel,
    eventTarget,
    getState,
    onState,
  };
}

test('DM publishes revisioned state to a watch display and the display cannot publish', () => {
  const storage = new FakeStorage();
  const [dmChannel, displayChannel] = channelPair();
  let dmState = { value: 1 };
  let displayState = null;
  const dm = createDisplayBridge(bridgeOptions({
    watchOnly: false,
    storage,
    channel: dmChannel,
    eventTarget: new FakeEventTarget(),
    getState: () => dmState,
    onState: () => assert.fail('DM must not apply display state'),
  }));
  const display = createDisplayBridge(bridgeOptions({
    watchOnly: true,
    storage,
    channel: displayChannel,
    eventTarget: new FakeEventTarget(),
    getState: () => displayState,
    onState: (next) => { displayState = next; },
  }));

  dmState = { value: 2 };
  const envelope = dm.publish();
  assert.deepEqual(displayState, { value: 2 });
  assert.equal(envelope.type, 'state');
  assert.equal(envelope.sender, 'dm');
  assert.ok(envelope.revision > 0);
  assert.equal(readDisplayEnvelope(storage).revision, envelope.revision);

  const writeCount = storage.writes.length;
  const messageCount = dmChannel.posted.length;
  assert.equal(display.publish(), null);
  assert.equal(display.broadcast(), null);
  assert.equal(storage.writes.length, writeCount);
  assert.equal(dmChannel.posted.length, messageCount);
});

test('watch displays reject stale and duplicate revisions', () => {
  const storage = new FakeStorage();
  const [dmChannel, displayChannel] = channelPair();
  let dmState = { value: 1 };
  let displayState = null;
  const dm = createDisplayBridge(bridgeOptions({
    watchOnly: false,
    storage,
    channel: dmChannel,
    eventTarget: new FakeEventTarget(),
    getState: () => dmState,
    onState: () => {},
  }));
  createDisplayBridge(bridgeOptions({
    watchOnly: true,
    storage,
    channel: displayChannel,
    eventTarget: new FakeEventTarget(),
    getState: () => displayState,
    onState: (next) => { displayState = next; },
  }));

  const current = dm.publish();
  displayChannel.emit('message', { data: { type: 'state', revision: current.revision - 1, state: { value: 99 } } });
  displayChannel.emit('message', { data: { type: 'state', revision: current.revision, state: { value: 88 } } });
  displayChannel.emit('message', { data: { type: 'state', revision: current.revision + 1, state: null } });
  assert.deepEqual(displayState, { value: 1 });
});

test('a display requests current state when it opens', () => {
  const storage = new FakeStorage();
  const [dmChannel, displayChannel] = channelPair();
  const dmState = { value: 7 };
  let displayState = null;
  createDisplayBridge(bridgeOptions({
    watchOnly: false,
    storage,
    channel: dmChannel,
    eventTarget: new FakeEventTarget(),
    getState: () => dmState,
    onState: () => {},
  }));
  const display = createDisplayBridge(bridgeOptions({
    watchOnly: true,
    storage,
    channel: displayChannel,
    eventTarget: new FakeEventTarget(),
    getState: () => displayState,
    onState: (next) => { displayState = next; },
  }));

  display.request();
  assert.deepEqual(displayState, { value: 7 });
  assert.equal(displayChannel.posted[0].type, 'request-display-state');
});

test('storage events provide a fallback when BroadcastChannel is unavailable', () => {
  const storage = new FakeStorage();
  const displayEvents = new FakeEventTarget();
  let dmState = { value: 3 };
  let displayState = null;
  const dm = createDisplayBridge(bridgeOptions({
    watchOnly: false,
    storage,
    channel: null,
    eventTarget: new FakeEventTarget(),
    getState: () => dmState,
    onState: () => {},
  }));
  createDisplayBridge(bridgeOptions({
    watchOnly: true,
    storage,
    channel: null,
    eventTarget: displayEvents,
    getState: () => displayState,
    onState: (next) => { displayState = next; },
  }));

  dmState = { value: 4 };
  dm.publish();
  assert.equal(displayState, null);
  displayEvents.emit('storage', { key: 'unrelated', newValue: storage.getItem(DISPLAY_SYNC_KEY) });
  assert.equal(displayState, null);
  displayEvents.emit('storage', { key: DISPLAY_SYNC_KEY, newValue: storage.getItem(DISPLAY_SYNC_KEY) });
  assert.deepEqual(displayState, { value: 4 });
});

test('display envelope reading rejects malformed data', () => {
  const storage = new FakeStorage({ [DISPLAY_SYNC_KEY]: '{not json' });
  assert.equal(readDisplayEnvelope(storage), null);
  storage.setItem(DISPLAY_SYNC_KEY, JSON.stringify({ type: 'state', revision: 'new', state: {} }));
  assert.equal(readDisplayEnvelope(storage), null);
  storage.setItem(DISPLAY_SYNC_KEY, JSON.stringify({ type: 'state', revision: 4, state: { value: 5 } }));
  assert.equal(readDisplayEnvelope(storage).revision, 4);
});

class FakeClassList {
  constructor() {
    this.values = new Set();
  }

  toggle(name, force) {
    if (force === undefined) {
      if (this.values.has(name)) this.values.delete(name);
      else this.values.add(name);
    } else if (force) this.values.add(name);
    else this.values.delete(name);
  }

  add(name) {
    this.values.add(name);
  }

  remove(name) {
    this.values.delete(name);
  }

  contains(name) {
    return this.values.has(name);
  }
}

class FakeElement extends FakeEventTarget {
  constructor() {
    super();
    this.innerHTML = '';
    this.textContent = '';
    this.hidden = false;
    this.dataset = {};
    this.classList = new FakeClassList();
    this.attributes = new Map();
    this.value = '';
    this.checked = false;
    this.open = false;
    this.focused = false;
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }

  querySelectorAll() {
    return [];
  }

  closest() {
    return null;
  }

  focus() {
    this.focused = true;
  }

  showModal() {
    this.open = true;
  }

  close() {
    this.open = false;
  }

  dispatch(type, init = {}) {
    const event = {
      target: this,
      key: '',
      button: 0,
      defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; },
      stopImmediatePropagation() {},
      ...init,
    };
    this.emit(type, event);
    return event;
  }
}

class FakeDocument extends FakeElement {
  constructor() {
    super();
    this.body = new FakeElement();
    this.elements = new Map();
  }

  querySelector(selector) {
    if (selector === 'dialog[open]') return null;
    if (!this.elements.has(selector)) this.elements.set(selector, new FakeElement());
    return this.elements.get(selector);
  }

  querySelectorAll() {
    return [];
  }
}

class FakeBrowserChannel extends FakeEventTarget {
  static instances = [];

  constructor(name) {
    super();
    this.name = name;
    this.posted = [];
    FakeBrowserChannel.instances.push(this);
  }

  postMessage(data) {
    this.posted.push(data);
  }

  receive(data) {
    this.emit('message', { data });
  }
}

let browserSequence = 0;

async function withFakeBrowser({ search = '', savedState = null, channel = null, viewMode = null }, run) {
  const storage = new FakeStorage();
  if (savedState) storage.setItem('goblin-heist-vtt:v9', JSON.stringify(savedState));
  if (viewMode) storage.setItem('goblin-heist-vtt:view-mode', viewMode);
  storage.writes = [];
  const document = new FakeDocument();
  const window = new FakeElement();
  window.location = { search, href: `https://tabletop.test/${search}` };
  window.BroadcastChannel = channel;
  const opened = [];
  window.open = (...args) => {
    opened.push(args);
    return { focus() { this.focused = true; } };
  };
  const intervals = [];
  const globals = {
    window,
    document,
    localStorage: storage,
    setInterval: (callback) => { intervals.push(callback); return intervals.length; },
    setTimeout: () => 1,
    clearTimeout: () => {},
    HTMLInputElement: class {},
    HTMLTextAreaElement: class {},
    HTMLSelectElement: class {},
  };
  const descriptors = new Map(Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  Object.assign(globalThis, globals);
  try {
    browserSequence += 1;
    await import(`../src/app.js?display-test=${browserSequence}`);
    await run({ storage, document, window, opened, intervals });
  } finally {
    for (const [key, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
}

test('DM header opens the player display and normal commits publish snapshots', async () => {
  await withFakeBrowser({}, async ({ storage, document, opened }) => {
    const openButton = document.querySelector('#open-display');
    openButton.dispatch('click');
    assert.equal(opened.length, 1);
    const [url, name, features] = opened[0];
    assert.equal(new URL(url).searchParams.get('display'), 'player');
    assert.equal(name, 'goblin-heist-display');
    assert.match(features, /popup/);

    document.querySelector('#view-toggle').dispatch('click');
    assert.ok(storage.writes.some((write) => write.key === 'goblin-heist-vtt:v9'));
    const syncWrite = storage.writes.find((write) => write.key === DISPLAY_SYNC_KEY);
    assert.ok(syncWrite);
    assert.equal(JSON.parse(syncWrite.value).state.dmMode, false);
  });
});

test('watch mode renders newer DM state, rejects stale state, and never writes or advances timers', async () => {
  FakeBrowserChannel.instances = [];
  const saved = createInitialState();
  saved.campaign.quarter.startedAt = Date.now() - 31 * 60 * 1000;
  await withFakeBrowser({ search: '?display=player', savedState: saved, channel: FakeBrowserChannel }, async ({ storage, document, window, intervals }) => {
    const channel = FakeBrowserChannel.instances[0];
    assert.equal(channel.posted[0].type, 'request-display-state');
    assert.equal(document.body.classList.contains('player-view'), true);
    assert.equal(document.body.classList.contains('watch-display'), true);
    assert.equal(document.querySelector('#player-exit').hidden, true);

    const interior = MAPS.find((map) => map.parent);
    const incoming = createInitialState();
    incoming.currentMapId = interior.id;
    incoming.campaign.weather = WEATHER[0].id;
    incoming.campaign.quarter.startedAt = Date.now() - 31 * 60 * 1000;
    const added = addToken(incoming, { name: 'Watch goblin', kind: 'player', maxHp: 12 });
    const token = added.token;
    channel.receive({ type: 'state', revision: Date.now() + 1000, state: added.state, sender: 'dm' });
    assert.equal(document.querySelector('#map-title').textContent, interior.name);
    assert.equal(document.body.classList.contains('player-view'), true);
    assert.equal(document.querySelector('#player-exit').hidden, true);

    const stale = createInitialState();
    channel.receive({ type: 'state', revision: 1, state: stale, sender: 'dm' });
    assert.equal(document.querySelector('#map-title').textContent, interior.name);

    const mapHtml = document.querySelector('#map-container').innerHTML;
    assert.doesNotMatch(mapHtml, /data-trap-zone/);
    const quarterHtml = document.querySelector('#quarter-panel').innerHTML;
    const pursuitHtml = document.querySelector('#pursuit-panel').innerHTML;
    const heatHtml = document.querySelector('#heat-panel').innerHTML;
    const campaignHtml = document.querySelector('#campaign-panel').innerHTML;
    const selectedHtml = document.querySelector('#selected-panel').innerHTML;
    const entryHtml = document.querySelector('#entry-panel').innerHTML;
    const worldHtml = document.querySelector('#location-world-panel').innerHTML;
    const tokenTarget = { dataset: { tokenId: token.id } };
    const cellTarget = { dataset: { cell: `${token.x + 1},${token.y}` } };
    const target = {
      closest: (selector) => {
        if (selector === '[data-token-id]') return tokenTarget;
        if (selector === '[data-cell]') return cellTarget;
        return null;
      },
    };
    document.querySelector('#map-container').dispatch('click', { target });
    document.querySelector('#map-container').dispatch('keydown', { target, key: 'ArrowRight' });
    document.dispatch('keydown', { key: 'v', target });
    document.querySelector('#view-toggle').dispatch('click');
    document.querySelector('#view-mode-toggle').dispatch('click');
    document.querySelector('#quick-start-open').dispatch('click');
    document.querySelector('#token-inspector-content').dispatch('click', {
      target: {
        closest: (selector) => selector === '[data-inspector-outcome]'
          ? { dataset: { inspectorOutcome: 'ko', tokenId: 'town-stubtoe' } }
          : null,
      },
    });
    document.querySelector('#selected-panel').dispatch('click', {
      target: { closest: (selector) => selector === '[data-inspector-attack]' ? { dataset: { inspectorAttack: 'town-stubtoe' } } : null },
    });
    document.querySelector('#selected-panel').dispatch('change', {
      target: { closest: (selector) => selector === '[data-inspector-weapon-category]' ? { dataset: { inspectorWeaponCategory: 'town-stubtoe' }, value: 'rope' } : null },
    });
    document.querySelector('#map-container').dispatch('contextmenu', { target });
    const dmTarget = {
      closest: (selector) => {
        if (selector === '[data-entry-map]') return { value: 'holly-house' };
        if (selector === '[data-entry-record-roll]') return { dataset: {} };
        if (selector === '[data-generate-special-cozy]') return { dataset: {} };
        if (selector === '[data-world-edit-toggle]') return { dataset: {} };
        if (selector === '[data-stealth-resident]') return { dataset: { stealthResident: 'holly-house-resident' } };
        if (selector === '[data-sleep-toggle]') return { dataset: { sleepToggle: 'holly-house-resident' } };
        if (selector === '[data-world-field]') return { dataset: { worldField: 'description' }, value: 'Changed' };
        if (selector === '[data-npc-notes]') return { dataset: { npcNotes: 'holly-house-resident' }, value: 'Changed' };
        return null;
      },
    };
    document.querySelector('#entry-panel').dispatch('change', { target: dmTarget });
    document.querySelector('#entry-panel').dispatch('click', { target: dmTarget });
    document.querySelector('#location-world-panel').dispatch('change', { target: dmTarget });
    document.querySelector('#location-world-panel').dispatch('click', { target: dmTarget });
    const campaignTarget = {
      closest: (selector) => {
        if (selector === '[data-quarter-action]' || selector === '[data-reroll-weather]') return { dataset: {} };
        if (selector === '[data-heat-scale-delta]') return { dataset: { heatScaleDelta: '1' } };
        if (selector === '[data-heat-interaction]') return { dataset: { heatInteraction: 'christmas-lights' } };
        if (selector === '[data-pursuit-delta]') return { dataset: { pursuitDelta: '1' } };
        if (selector === '[data-place-adventurer]' || selector === '[data-trigger-final-pursuit]' || selector === '[data-resolve-pursuit]') return { dataset: {} };
        if (selector === '[data-campaign-field="adventurer"]') return { dataset: { campaignField: 'adventurer' }, value: 'shrike' };
        if (selector === '[data-campaign-field]') return { dataset: { campaignField: 'weather' }, value: 'clear' };
        if (selector === '[data-roll-cozies]' || selector === '[data-roll-gubbin]' || selector === '[data-roll-event]') return { dataset: { rollEvent: 'outdoor' } };
        if (selector === '[data-cozy-scoring-mode]') return { dataset: {}, value: 'streamlined' };
        if (selector === '[data-draw-urge]') return { dataset: {} };
        if (selector === '[data-satisfy-urge]' || selector === '[data-miss-urge]') return { dataset: {} };
        return null;
      },
    };
    document.querySelector('#quarter-panel').dispatch('click', { target: campaignTarget });
    document.querySelector('#heat-panel').dispatch('click', { target: campaignTarget });
    document.querySelector('#pursuit-panel').dispatch('change', { target: campaignTarget });
    document.querySelector('#pursuit-panel').dispatch('click', { target: campaignTarget });
    document.querySelector('#campaign-panel').dispatch('change', { target: campaignTarget });
    document.querySelector('#campaign-panel').dispatch('click', { target: campaignTarget });
    document.querySelector('#urge-panel').dispatch('click', { target: campaignTarget });
    assert.equal(document.querySelector('#token-inspector').open, false);
    assert.equal(document.querySelector('#quick-start-dialog').open, false);
    assert.equal(storage.getItem('goblin-heist-vtt:view-mode'), null);
    assert.equal(intervals.length, 1);
    intervals[0]();
    assert.equal(document.querySelector('#map-container').innerHTML, mapHtml);
    assert.equal(document.querySelector('#quarter-panel').innerHTML, quarterHtml);
    assert.equal(document.querySelector('#pursuit-panel').innerHTML, pursuitHtml);
    assert.equal(document.querySelector('#heat-panel').innerHTML, heatHtml);
    assert.equal(document.querySelector('#campaign-panel').innerHTML, campaignHtml);
    assert.equal(document.querySelector('#selected-panel').innerHTML, selectedHtml);
    assert.equal(document.querySelector('#entry-panel').innerHTML, entryHtml);
    assert.equal(document.querySelector('#location-world-panel').innerHTML, worldHtml);
    assert.equal(storage.writes.length, 0);
    assert.equal(window.location.search, '?display=player');
  });
});

test('watch mode applies storage fallback snapshots without saving them back', async () => {
  const saved = createInitialState();
  await withFakeBrowser({ search: '?display=player', savedState: saved }, async ({ storage, document, window }) => {
    const interior = MAPS.find((map) => map.parent);
    const incoming = createInitialState();
    incoming.currentMapId = interior.id;
    const envelope = { type: 'state', revision: Date.now() + 1000, state: incoming, sender: 'dm' };
    window.emit('storage', { key: DISPLAY_SYNC_KEY, newValue: JSON.stringify(envelope) });
    assert.equal(document.querySelector('#map-title').textContent, interior.name);
    assert.equal(document.body.classList.contains('watch-display'), true);
    assert.equal(storage.writes.length, 0);
  });
});

test('right-click stat blocks show weapons, nonlethal outcomes, and a live HP scale', async () => {
  const saved = createInitialState();
  const token = saved.maps.town.tokens.find((item) => item.kind === 'player');
  const cat = saved.maps.town.tokens.find((item) => item.templateId === 'cat');
  const watchman = saved.maps.town.tokens.find((item) => item.id === 'town-villager-watch');
  cat.hp = 0;
  await withFakeBrowser({ savedState: saved }, async ({ storage, document }) => {
    const content = document.querySelector('#token-inspector-content');
    const assertScale = (creature, hp) => {
      const html = content.innerHTML;
      assert.ok(html.includes('data-inspector-hp-scale role="meter"'));
      assert.ok(html.includes(`aria-valuemin="0" aria-valuemax="${creature.maxHp}" aria-valuenow="${hp}"`));
      assert.ok(html.includes(`aria-valuetext="${hp} of ${creature.maxHp} HP"`));
      assert.ok(html.includes(`inspector-hp-number">${hp}<small> / ${creature.maxHp} HP</small>`));
      assert.equal((html.match(/class="inspector-hp-segment(?: active)?"/g) ?? []).length, 20);
      assert.equal((html.match(/class="inspector-hp-segment active"/g) ?? []).length, Math.ceil((hp / creature.maxHp) * 20));
    };
    const tokenTarget = { closest: (selector) => selector === '[data-token-id]' ? { dataset: { tokenId: token.id } } : null };
    document.querySelector('#map-container').dispatch('contextmenu', { target: tokenTarget });
    const inspector = document.querySelector('#token-inspector');
    assert.equal(inspector.open, true);
    assert.match(content.innerHTML, new RegExp(token.name));
    assert.match(content.innerHTML, /Stealth/);
    assert.match(content.innerHTML, /HP scale/);
    assert.match(content.innerHTML, /25%/);
    assert.match(content.innerHTML, /75%/);
    assertScale(token, token.hp);
    const tokenWeapon = getWeaponCategory(token.weaponId);
    assert.ok(content.innerHTML.includes('data-inspector-weapon'));
    assert.ok(content.innerHTML.includes(`<strong>${token.weaponName}</strong>`));
    assert.ok(content.innerHTML.includes(`d20 +${tokenWeapon.attack} vs AC`));
    assert.ok(content.innerHTML.includes(`${tokenWeapon.damage} nonlethal`));
    const guide = document.querySelector('#weapon-guide-content').innerHTML;
    assert.equal((guide.match(/data-weapon-category=/g) ?? []).length, WEAPON_CATEGORIES.length);
    for (const category of WEAPON_CATEGORIES) {
      assert.ok(guide.includes(`data-weapon-category="${category.id}"`), category.id);
      assert.ok(guide.includes(category.examples), category.id);
    }
    const hpTarget = {
      closest: (selector) => selector === '[data-inspector-hp-delta]'
        ? { dataset: { inspectorHpDelta: '-1', tokenId: token.id } }
        : null,
    };
    content.dispatch('click', { target: hpTarget });
    const syncWrite = storage.writes.filter((write) => write.key === DISPLAY_SYNC_KEY).at(-1);
    const next = JSON.parse(syncWrite.value).state;
    assert.equal(next.maps.town.tokens.find((item) => item.id === token.id).hp, token.hp - 1);
    assert.match(document.querySelector('#selected-panel').innerHTML, new RegExp(`${token.hp - 1} / ${token.maxHp}`));
    assertScale(token, token.hp - 1);
    const catTarget = { closest: (selector) => selector === '[data-token-id]' ? { dataset: { tokenId: cat.id } } : null };
    document.querySelector('#map-container').dispatch('contextmenu', { target: catTarget });
    assert.match(content.innerHTML, new RegExp(cat.name));
    assert.match(content.innerHTML, /Cat/);
    assert.match(content.innerHTML, /inspector-hp-scale low/);
    assert.match(content.innerHTML, /0 HP · Choose K\/O or fled · nonlethal/);
    assertScale(cat, 0);
    assert.ok(content.innerHTML.includes('<strong>Claws</strong>'));
    assert.ok(content.innerHTML.includes('d20 +3 vs AC'));
    assert.ok(content.innerHTML.includes('data-inspector-outcome="ko"'));
    assert.ok(content.innerHTML.includes('data-inspector-outcome="fled"'));
    const outcomeTarget = {
      closest: (selector) => selector === '[data-inspector-outcome]'
        ? { dataset: { inspectorOutcome: 'ko', tokenId: cat.id } }
        : null,
    };
    content.dispatch('click', { target: outcomeTarget });
    const outcomeWrite = storage.writes.filter((write) => write.key === DISPLAY_SYNC_KEY).at(-1);
    const outcomeState = JSON.parse(outcomeWrite.value).state;
    assert.equal(outcomeState.maps.town.tokens.find((item) => item.id === cat.id).combatOutcome, 'ko');
    assert.match(content.innerHTML, /0 HP · K\/O · nonlethal/);
    const watchmanTarget = { closest: (selector) => selector === '[data-token-id]' ? { dataset: { tokenId: watchman.id } } : null };
    document.querySelector('#map-container').dispatch('contextmenu', { target: watchmanTarget });
    const watchmanWeapon = getWeaponCategory(watchman.weaponId);
    const watchmanDamage = watchmanWeapon.damage === '0' ? 'No HP damage' : `${watchmanWeapon.damage} nonlethal`;
    assert.ok(content.innerHTML.includes(`<strong>${watchman.weaponName}</strong>`));
    assert.ok(content.innerHTML.includes(`d20 +${watchmanWeapon.attack} vs AC`));
    assert.ok(content.innerHTML.includes(watchmanDamage));
    const rosterTarget = { closest: (selector) => selector === '[data-select-token]' ? { dataset: { selectToken: token.id } } : null };
    document.querySelector('#token-list').dispatch('contextmenu', { target: rosterTarget });
    assert.equal(inspector.open, true);
    assert.match(content.innerHTML, new RegExp(token.name));
    assertScale(token, token.hp - 1);
  });
});

test('DM dashboard edits weapons, rolls attack damage, and leaves NPC outcomes to DM discretion', async () => {
  const saved = createInitialState();
  const attacker = saved.maps.town.tokens.find((token) => token.id === 'town-stubtoe');
  const target = saved.maps.town.tokens.find((token) => token.id === 'town-villager-watch');
  const targetFor = (selector, dataset, value) => ({
    closest: (candidate) => candidate === selector ? { dataset, ...(value === undefined ? {} : { value }) } : null,
  });
  const randomRun = (values, run) => {
    const original = Math.random;
    let index = 0;
    Math.random = () => values[Math.min(index++, values.length - 1)];
    try {
      run();
    } finally {
      Math.random = original;
    }
  };
  await withFakeBrowser({ savedState: saved }, async ({ storage, document }) => {
    const selected = document.querySelector('#selected-panel');
    const latestState = () => JSON.parse(storage.writes.filter((write) => write.key === 'goblin-heist-vtt:v9').at(-1).value);
    document.querySelector('#token-list').dispatch('click', { target: targetFor('[data-select-token]', { selectToken: attacker.id }) });
    selected.dispatch('change', { target: targetFor('[data-inspector-weapon-category]', { inspectorWeaponCategory: attacker.id }, 'heavy-improvised') });
    selected.dispatch('change', { target: targetFor('[data-inspector-weapon-name]', { inspectorWeaponName: attacker.id }, 'Frying pan') });
    assert.equal(latestState().maps.town.tokens.find((token) => token.id === attacker.id).weaponId, 'heavy-improvised');
    assert.equal(latestState().maps.town.tokens.find((token) => token.id === attacker.id).weaponName, 'Frying pan');
    const writesBeforeTarget = storage.writes.length;
    selected.dispatch('change', { target: targetFor('[data-inspector-target]', { inspectorTarget: attacker.id }, target.id) });
    assert.equal(storage.writes.length, writesBeforeTarget, 'target selection is local and does not write campaign state');
    randomRun([0.999999, 0.999999], () => {
      selected.dispatch('click', { target: targetFor('[data-inspector-attack]', { inspectorAttack: attacker.id }) });
    });
    assert.equal(latestState().maps.town.tokens.find((token) => token.id === target.id).hp, 5);
    assert.match(selected.innerHTML, /data-inspector-attack-result/);
    assert.match(selected.innerHTML, /d20 20 \+ 3 = 23 vs AC 12/);
    assert.match(selected.innerHTML, /rolls 6 = 6 nonlethal · 6 HP applied \(11 → 5\)/);
    document.querySelector('#map-container').dispatch('contextmenu', { target: targetFor('[data-token-id]', { tokenId: attacker.id }) });
    assert.match(document.querySelector('#token-inspector-content').innerHTML, /d20 20 \+ 3 = 23 vs AC 12/);
    const writesBeforeMiss = storage.writes.length;
    randomRun([0], () => {
      selected.dispatch('click', { target: targetFor('[data-inspector-attack]', { inspectorAttack: attacker.id }) });
    });
    assert.equal(storage.writes.length, writesBeforeMiss, 'a miss does not write campaign state');
    assert.match(selected.innerHTML, /Miss · Stubtoe → Night watchman/);
    assert.match(selected.innerHTML, /No damage/);
    randomRun([0.999999, 0.999999], () => {
      selected.dispatch('click', { target: targetFor('[data-inspector-attack]', { inspectorAttack: attacker.id }) });
    });
    assert.equal(latestState().maps.town.tokens.find((token) => token.id === target.id).hp, 0);
    assert.equal(latestState().maps.town.tokens.find((token) => token.id === target.id).combatOutcome, null);
    assert.match(selected.innerHTML, /0 HP · Choose K\/O or fled · DM discretion/);
    document.querySelector('#token-list').dispatch('click', { target: targetFor('[data-select-token]', { selectToken: target.id }) });
    assert.match(selected.innerHTML, /0 HP outcome · DM discretion · never death/);
    selected.dispatch('click', { target: targetFor('[data-inspector-outcome]', { inspectorOutcome: 'ko', tokenId: target.id }) });
    assert.equal(latestState().maps.town.tokens.find((token) => token.id === target.id).combatOutcome, 'ko');
  });
});

test('player view hides magic until square entry then opens a found-only popup', async () => {
  const saved = createInitialState();
  saved.currentMapId = 'holly-house';
  saved.dmMode = false;
  const definition = MAPS.find((map) => map.id === 'holly-house');
  const item = definition.magicItem;
  const player = saved.maps['holly-house'].tokens.find((token) => token.kind === 'player');
  await withFakeBrowser({ savedState: saved }, async ({ storage, document }) => {
    assert.doesNotMatch(document.querySelector('#map-container').innerHTML, /data-magic-id/);
    assert.doesNotMatch(document.querySelector('#map-container').innerHTML, /data-trap-zone/);
    const tokenTarget = { closest: (selector) => selector === '[data-token-id]' ? { dataset: { tokenId: player.id } } : null };
    document.querySelector('#map-container').dispatch('click', { target: tokenTarget });
    const cellTarget = { closest: (selector) => selector === '[data-cell]' ? { dataset: { cell: `${item.x},${item.y}` } } : null };
    document.querySelector('#map-container').dispatch('click', { target: cellTarget });
    const syncWrite = storage.writes.filter((write) => write.key === DISPLAY_SYNC_KEY).at(-1);
    const next = JSON.parse(syncWrite.value).state;
    assert.deepEqual(next.campaign.magicItems['holly-house'], { status: 'found', foundBy: player.id });
    assert.equal(next.maps['holly-house'].tokens.find((token) => token.id === 'holly-house-resident').sleeping, true);
    assert.deepEqual(next.campaign.inventory, saved.campaign.inventory);
    assert.equal(next.campaign.pursuitLevel, saved.campaign.pursuitLevel);
    assert.match(document.querySelector('#map-container').innerHTML, /data-magic-id/);
    assert.equal(document.querySelector('#magic-item-dialog').open, true);
    assert.equal(document.querySelector('#magic-item-title').textContent, 'You found …');
    assert.match(document.querySelector('#magic-item-content').innerHTML, new RegExp(item.name));
    assert.match(document.querySelector('#magic-item-content').innerHTML, /Continue/);
    assert.doesNotMatch(document.querySelector('#magic-item-content').innerHTML, /Take item|Use item|data-magic-action|run wild/i);
    const closeTarget = { closest: (selector) => selector === '[data-magic-dialog-close]' ? { dataset: {} } : null };
    document.querySelector('#magic-item-content').dispatch('click', { target: closeTarget });
    assert.equal(document.querySelector('#magic-item-dialog').open, false);
    const magicTarget = { closest: (selector) => selector === '[data-magic-id]' ? { dataset: { magicId: 'holly-house' } } : null };
    document.querySelector('#map-container').dispatch('click', { target: magicTarget });
    assert.equal(document.querySelector('#magic-item-dialog').open, true);
    assert.equal(document.querySelector('#magic-item-title').textContent, 'You found …');
  });
});

test('new games default to Streamlined while existing saves retain Full Mode and PDF scoring', async () => {
  await withFakeBrowser({}, async ({ document, storage }) => {
    assert.equal(document.body.classList.contains('streamlined-mode'), true);
    assert.equal(document.body.classList.contains('full-mode'), false);
    assert.equal(storage.getItem('goblin-heist-vtt:view-mode'), 'streamlined');
    assert.equal(document.querySelector('#view-mode-toggle').textContent, 'Mode: Streamlined');
    const campaign = document.querySelector('#campaign-panel');
    assert.match(campaign.innerHTML, /data-cozy-scoring-mode/);
    assert.match(campaign.innerHTML, /value="streamlined" selected/);
    assert.doesNotMatch(campaign.innerHTML, /data-cozy-points/);
    assert.match(campaign.innerHTML, /campaign-group full-mode-only/);
    const urge = document.querySelector('#urge-panel');
    assert.match(urge.innerHTML, /data-draw-urge/);
    assert.doesNotMatch(urge.innerHTML, /data-satisfy-urge|data-miss-urge|id="urge-next"/);
    const originalRandom = Math.random;
    try {
      Math.random = () => 0.999999;
      urge.dispatch('click', { target: { closest: (selector) => selector === '[data-draw-urge]' ? { dataset: {} } : null } });
    } finally {
      Math.random = originalRandom;
    }
    assert.match(urge.innerHTML, /d6 6 · Attention/);
    assert.equal(storage.writes.filter((write) => write.key === 'goblin-heist-vtt:v9').length, 0, 'manual Urge does not write campaign state');
    document.querySelector('#quick-start-open').dispatch('click');
    assert.equal(document.querySelector('#quick-start-dialog').open, true);
    document.querySelector('#quick-start-close').dispatch('click');
    assert.equal(document.querySelector('#quick-start-dialog').open, false);
    document.querySelector('#view-toggle').dispatch('click');
    const saved = JSON.parse(storage.writes.filter((write) => write.key === 'goblin-heist-vtt:v9').at(-1).value);
    assert.equal(saved.campaign.cozy.scoringMode, 'streamlined');
  });
  await withFakeBrowser({ savedState: createInitialState() }, async ({ document, storage }) => {
    assert.equal(document.body.classList.contains('full-mode'), true);
    assert.equal(storage.getItem('goblin-heist-vtt:view-mode'), 'full');
    assert.match(document.querySelector('#campaign-panel').innerHTML, /data-cozy-points/);
    assert.match(document.querySelector('#urge-panel').innerHTML, /data-satisfy-urge/);
    const campaignWrites = storage.writes.filter((write) => write.key === 'goblin-heist-vtt:v9').length;
    document.querySelector('#view-mode-toggle').dispatch('click');
    assert.equal(document.body.classList.contains('streamlined-mode'), true);
    assert.equal(storage.getItem('goblin-heist-vtt:view-mode'), 'streamlined');
    assert.equal(storage.writes.filter((write) => write.key === 'goblin-heist-vtt:v9').length, campaignWrites, 'mode switch does not write campaign state');
    assert.match(document.querySelector('#campaign-panel').innerHTML, /data-cozy-points/, 'scoring is independent of view mode');
  });
});

test('Streamlined Mode skips automatic Urges and optional editors but keeps 2×2 trap overlays', async () => {
  const saved = createInitialState();
  saved.currentMapId = 'holly-house';
  saved.campaign.urge.nextRollAt = 0;
  saved.campaign.urge.penalty = 3;
  await withFakeBrowser({ savedState: saved, viewMode: 'streamlined' }, async ({ storage, document, intervals }) => {
    const campaignWrites = () => storage.writes.filter((write) => write.key === 'goblin-heist-vtt:v9').length;
    const initialWrites = campaignWrites();
    const mapHtml = document.querySelector('#map-container').innerHTML;
    assert.equal((mapHtml.match(/data-trap-zone=/g) ?? []).length, 2);
    assert.match(mapHtml, /width="160" height="160"/);
    const world = document.querySelector('#location-world-panel');
    assert.doesNotMatch(world.innerHTML, /data-world-edit-toggle/);
    assert.match(world.innerHTML, /at most 2 × 2 grid squares/);
    intervals[0]();
    assert.equal(campaignWrites(), initialWrites, 'automatic Urge schedule is paused');
    const campaign = document.querySelector('#campaign-panel');
    campaign.dispatch('click', { target: { closest: (selector) => selector === '[data-roll-gubbin]' ? { dataset: {} } : null } });
    world.dispatch('click', { target: { closest: (selector) => selector === '[data-world-edit-toggle]' ? { dataset: {} } : null } });
    assert.equal(campaignWrites(), initialWrites, 'hidden optional actions cannot mutate campaign state');
    assert.doesNotMatch(world.innerHTML, /data-world-field=/);
  });
});

test('scoring selection is saved independently from the display mode', async () => {
  const saved = createInitialState();
  saved.campaign.cozy.scoringMode = 'streamlined';
  for (const item of REQUIRED_COZIES) saved.campaign.cozy.required[item.id] = true;
  saved.campaign.inventory = ['Blankets', 'Pillows', 'Chocolate', 'New stuffed toy', 'Hot chocolate', 'Red mug', 'Nightlight'];
  await withFakeBrowser({ savedState: saved, viewMode: 'streamlined' }, async ({ storage, document }) => {
    const panel = document.querySelector('#campaign-panel');
    const latestState = () => JSON.parse(storage.writes.filter((write) => write.key === 'goblin-heist-vtt:v9').at(-1).value);
    assert.match(panel.innerHTML, /4\/4 staple cozies · 3 bonus cozies/);
    assert.match(panel.innerHTML, /Great success · Required list complete \+ 3 bonus cozies/);
    assert.doesNotMatch(panel.innerHTML, /data-cozy-points/);
    panel.dispatch('change', { target: { closest: (selector) => selector === '[data-cozy-scoring-mode]' ? { dataset: {}, value: 'pdf' } : null } });
    assert.equal(latestState().campaign.cozy.scoringMode, 'pdf');
    assert.equal(document.body.classList.contains('streamlined-mode'), true);
    assert.match(panel.innerHTML, /data-cozy-points/);
    panel.dispatch('change', { target: { closest: (selector) => selector === '[data-cozy-points]' ? { dataset: {}, value: '27' } : null } });
    assert.equal(latestState().campaign.cozy.points, 27);
    assert.match(panel.innerHTML, /Great success · 27 or more cozy points/);
  });
});

test('campaign deck keeps quarter, Heat, and Pursuit controls visible and independent', async () => {
  await withFakeBrowser({ savedState: createInitialState() }, async ({ storage, document }) => {
    const quarter = document.querySelector('#quarter-panel');
    const heat = document.querySelector('#heat-panel');
    const pursuit = document.querySelector('#pursuit-panel');
    const campaign = document.querySelector('#campaign-panel');
    const latestState = () => JSON.parse(storage.writes.filter((write) => write.key === DISPLAY_SYNC_KEY).at(-1).value).state;
    const target = (selector, props = {}) => ({
      closest: (candidate) => candidate === selector ? { dataset: {}, ...props } : null,
    });
    assert.match(quarter.innerHTML, /Two-hour structure · four consecutive quarters/);
    assert.match(quarter.innerHTML, /Run the next 30 minutes/);
    assert.match(quarter.innerHTML, /90–120 min/);
    assert.match(quarter.innerHTML, /Final threshold/);
    assert.doesNotMatch(quarter.innerHTML, /data-heat-trigger/);
    assert.match(heat.innerHTML, /Town Heat/);
    assert.match(heat.innerHTML, /Make the town react/);
    assert.match(heat.innerHTML, /transforms the map/);
    assert.match(heat.innerHTML, /triggered conditions remain/);
    assert.equal((heat.innerHTML.match(/On the town map:/g) ?? []).length, 3);
    assert.equal((heat.innerHTML.match(/class="heat-symbol heat-/g) ?? []).length, 16);
    assert.equal((heat.innerHTML.match(/class="heat-level-column heat-level-/g) ?? []).length, 3);
    assert.match(pursuit.innerHTML, /Track how close the adventurer/);
    assert.match(pursuit.innerHTML, /Pursuit level \/ threshold/);
    assert.match(pursuit.innerHTML, /2<span> \/ 8<\/span>/);
    assert.match(pursuit.innerHTML, /Pursuit rules to run at the table/);
    assert.match(pursuit.innerHTML, /Every 30 real-world minutes/);
    assert.match(pursuit.innerHTML, /35\+ ft away/);
    assert.match(pursuit.innerHTML, /full PDF mechanics/);
    assert.doesNotMatch(campaign.innerHTML, /data-pursuit-delta|data-campaign-field="adventurer"/);
    assert.match(campaign.innerHTML, /Tick off items as the goblins collect them/);
    assert.match(campaign.innerHTML, /data-roll-cozies/);
    assert.match(campaign.innerHTML, /data-campaign-field="weather"/);

    pursuit.dispatch('click', { target: target('[data-pursuit-delta]', { dataset: { pursuitDelta: '1' } }) });
    let next = latestState();
    assert.equal(next.campaign.pursuitLevel, 3);
    assert.equal(next.campaign.quarter.number, 1);
    assert.equal(next.campaign.heat.triggered, 0);
    pursuit.dispatch('change', { target: target('[data-campaign-field="adventurer"]', { dataset: { campaignField: 'adventurer' }, value: 'shrike' }) });
    next = latestState();
    assert.equal(next.campaign.adventurerId, 'shrike');
    assert.equal(next.campaign.pursuitLevel, 3);
    assert.match(pursuit.innerHTML, /threshold 6/);

    quarter.dispatch('click', { target: target('[data-quarter-action]') });
    next = latestState();
    assert.ok(Number.isFinite(next.campaign.quarter.startedAt));
    assert.equal(next.campaign.heat.unlocked, 1);
    assert.equal(next.campaign.pursuitLevel, 3);
    assert.match(heat.innerHTML, /Quarter 1 trigger scale/);
    assert.match(heat.innerHTML, /H1 · 9/);
    assert.doesNotMatch(heat.innerHTML, /data-heat-trigger/);
    for (let index = 0; index < 9; index += 1) {
      heat.dispatch('click', { target: target('[data-heat-scale-delta]', { dataset: { heatScaleDelta: '1' } }) });
    }
    next = latestState();
    assert.equal(next.campaign.heat.scale, 9);
    assert.equal(next.campaign.heat.triggered, 1);
    assert.equal(next.campaign.quarter.number, 1);
    assert.equal(next.campaign.pursuitLevel, 3);
    assert.match(heat.innerHTML, /Active · persistent/);
    heat.dispatch('click', { target: target('[data-heat-interaction]', { dataset: { heatInteraction: 'christmas-lights' } }) });
    next = latestState();
    assert.ok(next.campaign.heat.usedInteractions.includes('1:christmas-lights'));
    assert.equal(next.campaign.heat.interactionLog[0].conditionId, 'christmas-lights');
    assert.equal(next.campaign.pursuitLevel, 3);
    assert.match(heat.innerHTML, /Used this quarter/);
    assert.match(heat.innerHTML, /Recent interactions/);
    quarter.dispatch('click', { target: target('[data-quarter-action]') });
    next = latestState();
    assert.equal(next.campaign.quarter.number, 2);
    assert.equal(next.campaign.heat.scale, 0);
    assert.equal(next.campaign.heat.triggered, 1);
    assert.match(heat.innerHTML, /H1 · 6/);
    assert.match(heat.innerHTML, /H2 · 9/);
    assert.match(heat.innerHTML, /Active · persistent/);
  });
});

test('each Heat level materially transforms town artwork while preserving fog order', async () => {
  for (const level of [1, 2, 3]) {
    const saved = createInitialState();
    saved.campaign.quarter.number = level;
    saved.campaign.heat.unlocked = level;
    saved.campaign.heat.triggered = level;
    await withFakeBrowser({ savedState: saved }, async ({ document }) => {
      const html = document.querySelector('#map-container').innerHTML;
      const active = HEAT_CONDITIONS.filter((condition) => condition.level <= level);
      const expectedArt = active.reduce((total, condition) => total + condition.positions.length, 0);
      assert.equal((html.match(/data-heat-terrain="/g) ?? []).length, expectedArt, `Heat ${level} artwork positions`);
      assert.equal((html.match(/data-heat-id="/g) ?? []).length, expectedArt, `Heat ${level} interaction markers`);
      assert.equal((html.match(/class="heat-terrain-layer/g) ?? []).length, 1);
      for (const condition of HEAT_CONDITIONS) {
        assert.equal(html.includes(`data-heat-terrain="${condition.id}"`), condition.level <= level, `Heat ${level}/${condition.id}`);
      }
      assert.ok(html.includes(`heat-ambience-${level}`));
      assert.ok(html.includes(`heat-level-${level}`));
      assert.ok(html.indexOf('heat-terrain-layer') > html.indexOf('fog-layer'), 'DM artwork stays visible above fog');
      assert.match(document.querySelector('#map-description').textContent, new RegExp(`Heat ${level} changes the map`));
      assert.match(document.querySelector('#map-module-guide').textContent, /Select a goblin and click a square to move/);
      assert.match(document.querySelector('#heat-panel').innerHTML, /On the town map:/);
      if (level === 1) {
        assert.ok(html.includes('heat-art-glow'));
        assert.ok(html.includes('heat-art-light'));
      } else if (level === 2) {
        assert.ok(html.includes('heat-art-beam'));
        assert.ok(html.includes('heat-art-dark'));
      } else {
        assert.ok(html.includes('heat-art-searchlights'));
        assert.ok(html.includes('heat-art-fireworks'));
        assert.ok(html.includes('heat-art-smoke'));
      }
    });
  }
  const playerSaved = createInitialState();
  playerSaved.dmMode = false;
  playerSaved.campaign.quarter.number = 3;
  playerSaved.campaign.heat.unlocked = 3;
  playerSaved.campaign.heat.triggered = 3;
  await withFakeBrowser({ savedState: playerSaved }, async ({ document }) => {
    const html = document.querySelector('#map-container').innerHTML;
    const expectedArt = HEAT_CONDITIONS.reduce((total, condition) => total + condition.positions.length, 0);
    assert.equal((html.match(/data-heat-terrain="/g) ?? []).length, expectedArt);
    assert.equal((html.match(/class="heat-terrain-layer/g) ?? []).length, 1);
    assert.ok(html.indexOf('heat-terrain-layer') < html.indexOf('fog-layer'), 'player artwork remains underneath fog');
  });
});

test('world module generates special cozies with exact locations or a legitimate empty result', async () => {
  for (const [random, shouldFind] of [[0, true], [0.999999, false]]) {
    const originalRandom = Math.random;
    try {
      await withFakeBrowser({ savedState: createInitialState() }, async ({ storage, document }) => {
        const panel = document.querySelector('#location-world-panel');
        const latestState = () => JSON.parse(storage.writes.filter((write) => write.key === DISPLAY_SYNC_KEY).at(-1).value).state;
        const target = (selector, props = {}) => ({
          closest: (candidate) => candidate === selector ? { dataset: {}, ...props } : null,
        });
        panel.dispatch('change', { target: target('[data-entry-map]', { value: 'holly-house' }) });
        assert.match(panel.innerHTML, /Generate special cozy · 25%/);
        assert.match(panel.innerHTML, /Appendix A/);
        assert.doesNotMatch(panel.innerHTML, /Advanced location rules|data-world-trigger-hook|data-world-rearm-hook|data-roll-cozy|data-cozy-category/);
        Math.random = () => random;
        panel.dispatch('click', { target: target('[data-generate-special-cozy]') });
        const next = latestState();
        const discovery = next.campaign.locations['holly-house'].cozyDiscovery;
        assert.equal(next.currentMapId, 'town');
        assert.equal(discovery.category, 'general');
        assert.equal(discovery.kind, 'special');
        assert.equal(discovery.chance, 25);
        assert.equal(discovery.success, shouldFind);
        assert.match(panel.innerHTML, /Cozy roll recorded/);
        assert.equal('hooks' in next.campaign.locations['holly-house'].world, false);
        if (shouldFind) {
          assert.equal(discovery.items.length, 1);
          const item = discovery.items[0];
          assert.equal(item.special, true);
          assert.ok(item.location.label);
          assert.ok(Number.isInteger(item.location.x) && Number.isInteger(item.location.y));
          assert.match(panel.innerHTML, /Cozy found/);
          assert.ok(panel.innerHTML.includes(`square ${item.location.x + 1}, ${item.location.y + 1}`));
          panel.dispatch('click', { target: target('[data-collect-cozy]', { dataset: { collectCozy: '0' } }) });
          assert.ok(latestState().campaign.inventory.includes(item.name));
          assert.equal(latestState().campaign.locations['holly-house'].cozyDiscovery.items[0].collected, true);
        } else {
          assert.deepEqual(discovery.items, []);
          assert.match(panel.innerHTML, /No special cozy this time/);
          assert.doesNotMatch(panel.innerHTML, /data-collect-cozy/);
        }
        assert.ok(storage.writes.some((write) => write.key === 'goblin-heist-vtt:v9'));
      });
    } finally {
      Math.random = originalRandom;
    }
  }
});

test('clean world prose renders every building room, exact cozy square, and trap list', async () => {
  await withFakeBrowser({ savedState: createInitialState() }, async ({ document }) => {
    const panel = document.querySelector('#location-world-panel');
    const target = (selector, props = {}) => ({
      closest: (candidate) => candidate === selector ? { dataset: {}, ...props } : null,
    });
    for (const map of MAPS.filter((candidate) => candidate.parent)) {
      panel.dispatch('change', { target: target('[data-entry-map]', { value: map.id }) });
      const html = panel.innerHTML;
      const roomCount = 1 + map.doorRooms.length;
      assert.ok(html.includes(`${map.name} · rooms, cozies & NPCs`), map.id);
      assert.match(html, /Clean prose view/, map.id);
      assert.match(html, /Use this as your room reference/, map.id);
      assert.equal((html.match(/class="room-prose-card"/g) ?? []).length, roomCount, map.id);
      assert.equal((html.match(/class="cozy-prose-item"/g) ?? []).length, LOCATION_COZIES[map.id].length, map.id);
      assert.equal((html.match(/prose-object trap/g) ?? []).length, 2, map.id);
      for (const cozy of LOCATION_COZIES[map.id]) {
        assert.ok(html.includes(`square ${cozy.x + 1}, ${cozy.y + 1}`), `${map.id}/${cozy.name}`);
      }
      assert.doesNotMatch(html, /Advanced location rules|data-world-trigger-hook|data-world-rearm-hook|data-world-field=|data-npc-notes=/, map.id);
      if (map.id === 'tavern') {
        assert.equal(roomCount, 6);
        assert.match(html, /PDF cozy · DM-chosen exact square/);
        assert.match(html, /DM-chosen exact square/);
        assert.doesNotMatch(html, /App-defined/);
        assert.match(html, /Sleeping guest 1/);
        assert.match(html, /Roll wake check · DC 15/);
        assert.doesNotMatch(html, /No NPCs currently recorded here\./);
      }
    }
  });
});

test('below-map entry generates DCs and records physical goblin rolls from town', async () => {
  const high = () => 0.999999;
  const saved = rollLocation(createInitialState(), 'tavern', high);
  await withFakeBrowser({ savedState: saved }, async ({ storage, document }) => {
    const panel = document.querySelector('#entry-panel');
    const latestState = () => JSON.parse(storage.writes.filter((write) => write.key === DISPLAY_SYNC_KEY).at(-1).value).state;
    const target = (selector, props = {}) => ({
      closest: (candidate) => candidate === selector ? { dataset: {}, ...props } : null,
    });
    assert.match(panel.innerHTML, /Select a building to record its unlocks from here/);
    assert.match(panel.innerHTML, /Choose a building, generate its PDF DCs/);
    panel.dispatch('change', { target: target('[data-entry-map]', { value: 'general-store' }) });
    assert.match(panel.innerHTML, /Generate DC\(s\)/);
    assert.match(panel.innerHTML, /Real-life d20 result/);
    assert.match(panel.innerHTML, /Record roll/);
    assert.doesNotMatch(panel.innerHTML, /data-entry-override|data-entry-attempt|data-entry-room-attempt|Roll entry d20/);
    panel.dispatch('click', { target: target('[data-entry-roll-location]') });
    let next = latestState();
    assert.ok(next.campaign.locations['general-store'].defenseDc >= 11 && next.campaign.locations['general-store'].defenseDc <= 22);
    assert.equal(next.campaign.locations['general-store'].unlocked, null);
    assert.match(panel.innerHTML, /DCs generated/);
    panel.dispatch('change', { target: target('[data-entry-actor]', { value: 'town-sweet-baboo' }) });
    panel.dispatch('input', { target: target('[data-entry-roll]', { value: '20' }) });
    panel.dispatch('click', { target: target('[data-entry-record-roll]') });
    next = latestState();
    assert.equal(next.currentMapId, 'town');
    assert.equal(next.campaign.locations['general-store'].unlocked, true);
    assert.equal(next.campaign.locations['general-store'].lastEntryCheck.roll, 20);
    assert.equal(next.campaign.locations['general-store'].lastEntryCheck.modifier, 2);
    assert.equal(next.campaign.locations['general-store'].lastEntryCheck.total, 22);
    assert.equal(next.campaign.locations['general-store'].lastEntryCheck.manual, true);

    panel.dispatch('change', { target: target('[data-entry-map]', { value: 'tavern' }) });
    assert.match(panel.innerHTML, /DC 22/);
    panel.dispatch('change', { target: target('[data-entry-actor]', { value: 'town-sweet-baboo' }) });
    panel.dispatch('change', { target: target('[data-entry-target]', { value: 'guest-1' }) });
    panel.dispatch('input', { target: target('[data-entry-roll]', { value: '20' }) });
    panel.dispatch('click', { target: target('[data-entry-record-roll]') });
    next = latestState();
    assert.equal(next.currentMapId, 'town');
    assert.equal(next.campaign.locations.tavern.lastEntryCheck.total, 22);
    assert.equal(next.campaign.locations.tavern.lastEntryCheck.dc, 22);
    assert.equal(next.campaign.locations.tavern.lastEntryCheck.success, true);
    assert.equal(next.campaign.locations.tavern.roomLocks['guest-1'].unlocked, true);
    assert.equal(next.maps.tavern.doors['guest-1'], true);
    assert.ok(storage.writes.some((write) => write.key === 'goblin-heist-vtt:v9'));
  });
});

test('below-map world uses clean room prose, optional editing, off-map NPC tools, and DM-only trap zones', async () => {
  const saved = createInitialState();
  await withFakeBrowser({ savedState: saved }, async ({ storage, document }) => {
    const panel = document.querySelector('#location-world-panel');
    const latestState = () => JSON.parse(storage.writes.filter((write) => write.key === DISPLAY_SYNC_KEY).at(-1).value).state;
    const target = (selector, props = {}) => ({
      closest: (candidate) => candidate === selector ? { dataset: {}, ...props } : null,
    });
    assert.match(panel.innerHTML, /Village locations/);
    assert.match(panel.innerHTML, /NPCs & creatures in town/);
    assert.doesNotMatch(panel.innerHTML, /data-stealth-resident/);
    panel.dispatch('change', { target: target('[data-entry-map]', { value: 'holly-house' }) });
    assert.match(panel.innerHTML, /Holly House · rooms, cozies & NPCs/);
    assert.match(panel.innerHTML, /Clean prose view/);
    assert.match(panel.innerHTML, /Cozies & exact locations/);
    assert.match(panel.innerHTML, /Linen press · Main area · square 7, 2/);
    assert.match(panel.innerHTML, /Rooms, items & NPCs · 2 spaces/);
    assert.match(panel.innerHTML, /hearth pops and the kettle mutters/);
    assert.match(panel.innerHTML, /Booby traps · 2/);
    assert.match(panel.innerHTML, /at most 2 × 2 grid squares/);
    assert.match(panel.innerHTML, /T1 · 2 × 2 grid squares/);
    assert.doesNotMatch(panel.innerHTML, /Advanced location rules|Prepopulated app-defined DM aids|notes prepopulated|data-world-add-hook|data-world-remove-hook|data-world-trigger-hook|data-world-rearm-hook/);
    assert.doesNotMatch(panel.innerHTML, /data-world-field=|data-world-content-field=|data-npc-notes=/);

    panel.dispatch('click', { target: target('[data-world-edit-toggle]') });
    assert.match(panel.innerHTML, /Editing text/);
    assert.match(panel.innerHTML, /data-world-field="description"/);
    assert.match(panel.innerHTML, /data-world-content-field=/);
    assert.match(panel.innerHTML, /data-npc-notes=/);
    panel.dispatch('change', { target: target('[data-world-field]', { dataset: { worldField: 'description' }, value: 'My haunted pantry' }) });
    assert.equal(latestState().campaign.locations['holly-house'].world.description, 'My haunted pantry');
    assert.equal(latestState().currentMapId, 'town');
    const content = latestState().campaign.locations['holly-house'].world.contents.find((item) => item.area);
    assert.ok(content);
    panel.dispatch('change', { target: target('[data-world-content-field]', { dataset: { worldContentField: 'detail', contentId: content.id }, value: 'A clearly described squeaky board' }) });
    const edited = latestState().campaign.locations['holly-house'].world.contents.find((item) => item.id === content.id);
    assert.equal(edited.detail, 'A clearly described squeaky board');
    assert.deepEqual(edited.area, content.area);
    assert.equal(edited.area.width, 2);
    assert.equal(edited.area.height, 2);
    panel.dispatch('change', { target: target('[data-npc-notes]', { dataset: { npcNotes: 'holly-house-resident' }, value: 'Nervous homeowner with a wooden spoon' }) });
    assert.equal(latestState().maps['holly-house'].tokens.find((token) => token.id === 'holly-house-resident').notes, 'Nervous homeowner with a wooden spoon');
    assert.equal(latestState().currentMapId, 'town');
    panel.dispatch('click', { target: target('[data-world-edit-toggle]') });
    assert.match(panel.innerHTML, /Clean prose view/);
    assert.match(panel.innerHTML, /My haunted pantry/);
    assert.match(panel.innerHTML, /Nervous homeowner with a wooden spoon/);
    assert.doesNotMatch(panel.innerHTML, /data-world-field=|data-world-content-field=|data-npc-notes=/);

    assert.match(panel.innerHTML, /Add 6 to the d20/);
    assert.match(panel.innerHTML, /No goblin is chosen/);
    assert.match(panel.innerHTML, /Roll wake check · DC 12/);
    const originalRandom = Math.random;
    try {
      Math.random = () => 0.999999;
      panel.dispatch('click', { target: target('[data-stealth-resident]', { dataset: { stealthResident: 'holly-house-resident' } }) });
    } finally {
      Math.random = originalRandom;
    }
    let next = latestState();
    assert.equal(next.currentMapId, 'town');
    assert.equal(next.campaign.locations['holly-house'].lastStealthCheck.residentId, 'holly-house-resident');
    assert.equal(next.campaign.locations['holly-house'].lastStealthCheck.roll, 20);
    assert.equal(next.campaign.locations['holly-house'].lastStealthCheck.modifier, 6);
    assert.equal(next.campaign.locations['holly-house'].lastStealthCheck.dc, 12);
    assert.equal(next.campaign.locations['holly-house'].lastStealthCheck.success, true);
    assert.equal('actorId' in next.campaign.locations['holly-house'].lastStealthCheck, false);
    assert.equal('actorName' in next.campaign.locations['holly-house'].lastStealthCheck, false);
    assert.equal(next.maps['holly-house'].tokens.find((token) => token.id === 'holly-house-resident').sleeping, true);
    panel.dispatch('click', { target: target('[data-sleep-toggle]', { dataset: { sleepToggle: 'holly-house-resident' } }) });
    next = latestState();
    assert.equal(next.currentMapId, 'town');
    assert.equal(next.maps['holly-house'].tokens.find((token) => token.id === 'holly-house-resident').sleeping, false);

    const magic = MAPS.find((map) => map.id === 'holly-house').magicItem;
    panel.dispatch('click', { target: target('[data-world-open-magic]', { dataset: { worldOpenMagic: 'holly-house' } }) });
    assert.equal(document.querySelector('#magic-item-dialog').open, true);
    assert.equal(document.querySelector('#magic-item-title').textContent, `${magic.name} · DM preview`);
    assert.match(document.querySelector('#magic-item-content').innerHTML, /Hidden from players · DM preview only/);
    assert.equal(latestState().currentMapId, 'town');
    document.querySelector('#magic-item-content').dispatch('click', { target: target('[data-magic-dialog-close]') });
    assert.equal(document.querySelector('#magic-item-dialog').open, false);

    panel.dispatch('click', { target: target('[data-world-open-map]', { dataset: { worldOpenMap: 'holly-house' } }) });
    assert.equal(latestState().currentMapId, 'holly-house');
    let mapHtml = document.querySelector('#map-container').innerHTML;
    assert.equal((mapHtml.match(/data-trap-zone=/g) ?? []).length, 2);
    assert.match(mapHtml, /width="160" height="160"/);
    assert.ok(mapHtml.includes('>T1</text>'));
    assert.ok(mapHtml.includes('>T2</text>'));
    document.querySelector('#view-toggle').dispatch('click');
    assert.equal(latestState().dmMode, false);
    mapHtml = document.querySelector('#map-container').innerHTML;
    assert.doesNotMatch(mapHtml, /data-trap-zone/);
    document.querySelector('#player-exit').dispatch('click');
    assert.equal(latestState().dmMode, true);
    assert.equal((document.querySelector('#map-container').innerHTML.match(/data-trap-zone=/g) ?? []).length, 2);
    assert.equal('hooks' in latestState().campaign.locations['holly-house'].world, false);
    assert.ok(storage.writes.some((write) => write.key === 'goblin-heist-vtt:v9'));
  });
});

test('top-bar reset everything restores campaign state and the prepopulated baseline', async () => {
  const saved = createInitialState();
  saved.currentMapId = 'holly-house';
  saved.campaign.pursuitLevel = 9;
  saved.campaign.locations['holly-house'].world.description = 'Experimental description';
  saved.campaign.locations['holly-house'].world.contents = [];
  saved.campaign.magicItems['holly-house'] = { status: 'found', foundBy: 'holly-house-stubtoe' };
  saved.maps['holly-house'].tokens.find((token) => token.id === 'holly-house-resident').notes = 'Experimental NPC';
  saved.maps['holly-house'].tokens[0].hp = 1;
  await withFakeBrowser({ savedState: saved }, async ({ storage, document }) => {
    const latestState = () => JSON.parse(storage.writes.filter((write) => write.key === DISPLAY_SYNC_KEY).at(-1).value).state;
    document.querySelector('#reset-everything').dispatch('click');
    assert.equal(document.querySelector('#reset-dialog').open, true);
    document.querySelector('#reset-confirm').dispatch('click');
    const next = latestState();
    assert.equal(document.querySelector('#reset-dialog').open, false);
    assert.equal(next.version, 9);
    assert.equal(next.currentMapId, 'town');
    assert.equal(next.campaign.pursuitLevel, 2);
    assert.equal('timer' in next, false);
    assert.equal('countdown' in next, false);
    assert.deepEqual(next.campaign.magicItems['holly-house'], { status: 'hidden', foundBy: null });
    assert.ok(next.campaign.locations['holly-house'].world.contents.length >= 8);
    assert.notEqual(next.campaign.locations['holly-house'].world.description, 'Experimental description');
    assert.match(next.maps['holly-house'].tokens.find((token) => token.id === 'holly-house-resident').notes, /Appearance:/);
    assert.equal(next.maps['holly-house'].tokens[0].hp, next.maps['holly-house'].tokens[0].maxHp);
    assert.ok(storage.writes.some((write) => write.key === 'goblin-heist-vtt:v9'));
  });
});
