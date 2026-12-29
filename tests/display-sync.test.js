import test from 'node:test';
import assert from 'node:assert/strict';
import { DISPLAY_SYNC_KEY, createDisplayBridge, readDisplayEnvelope } from '../src/display-sync.js';
import { MAPS, WEATHER } from '../src/data.js';
import { addToken, createInitialState, navigate, rollLocation, setRoomLock } from '../src/model.js';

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

async function withFakeBrowser({ search = '', savedState = null, channel = null }, run) {
  const storage = new FakeStorage();
  if (savedState) storage.setItem('goblin-heist-vtt:v7', JSON.stringify(savedState));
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
    assert.ok(storage.writes.some((write) => write.key === 'goblin-heist-vtt:v7'));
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
    const quarterHtml = document.querySelector('#quarter-panel').innerHTML;
    const selectedHtml = document.querySelector('#selected-panel').innerHTML;
    const locationHtml = document.querySelector('#location-panel').innerHTML;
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
    document.querySelector('#map-container').dispatch('contextmenu', { target });
    const locationTarget = {
      closest: (selector) => {
        if (selector === '[data-cozy-category]') return { value: 'food' };
        if (selector === '[data-roll-cozy]') return { dataset: {} };
        if (selector === '[data-location-field]') return { dataset: { locationField: 'unlocked' }, value: 'false' };
        return null;
      },
    };
    document.querySelector('#location-panel').dispatch('change', { target: locationTarget });
    document.querySelector('#location-panel').dispatch('click', { target: locationTarget });
    const dmTarget = {
      closest: (selector) => {
        if (selector === '[data-entry-map]') return { value: 'holly-house' };
        if (selector === '[data-entry-override]') return { dataset: { value: 'true' } };
        if (selector === '[data-world-generate]') return { dataset: {} };
        if (selector === '[data-world-field]') return { dataset: { worldField: 'description' }, value: 'Changed' };
        if (selector === '[data-npc-notes]') return { dataset: { npcNotes: 'holly-house-resident' }, value: 'Changed' };
        return null;
      },
    };
    document.querySelector('#entry-panel').dispatch('change', { target: dmTarget });
    document.querySelector('#entry-panel').dispatch('click', { target: dmTarget });
    document.querySelector('#location-world-panel').dispatch('change', { target: dmTarget });
    document.querySelector('#location-world-panel').dispatch('click', { target: dmTarget });
    assert.equal(document.querySelector('#token-inspector').open, false);
    assert.equal(intervals.length, 1);
    intervals[0]();
    assert.equal(document.querySelector('#map-container').innerHTML, mapHtml);
    assert.equal(document.querySelector('#quarter-panel').innerHTML, quarterHtml);
    assert.equal(document.querySelector('#selected-panel').innerHTML, selectedHtml);
    assert.equal(document.querySelector('#location-panel').innerHTML, locationHtml);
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

test('right-click stat blocks share HP changes with the DM dashboard', async () => {
  const saved = createInitialState();
  const token = saved.maps.town.tokens.find((item) => item.kind === 'player');
  const cat = saved.maps.town.tokens.find((item) => item.templateId === 'cat');
  await withFakeBrowser({ savedState: saved }, async ({ storage, document }) => {
    const tokenTarget = { closest: (selector) => selector === '[data-token-id]' ? { dataset: { tokenId: token.id } } : null };
    document.querySelector('#map-container').dispatch('contextmenu', { target: tokenTarget });
    const inspector = document.querySelector('#token-inspector');
    assert.equal(inspector.open, true);
    assert.match(document.querySelector('#token-inspector-content').innerHTML, new RegExp(token.name));
    assert.match(document.querySelector('#token-inspector-content').innerHTML, /Stealth/);
    const hpTarget = {
      closest: (selector) => selector === '[data-inspector-hp-delta]'
        ? { dataset: { inspectorHpDelta: '-1', tokenId: token.id } }
        : null,
    };
    document.querySelector('#token-inspector-content').dispatch('click', { target: hpTarget });
    const syncWrite = storage.writes.filter((write) => write.key === DISPLAY_SYNC_KEY).at(-1);
    const next = JSON.parse(syncWrite.value).state;
    assert.equal(next.maps.town.tokens.find((item) => item.id === token.id).hp, token.hp - 1);
    assert.match(document.querySelector('#selected-panel').innerHTML, new RegExp(`${token.hp - 1} / ${token.maxHp}`));
    assert.match(document.querySelector('#token-inspector-content').innerHTML, new RegExp(`${token.hp - 1} / ${token.maxHp}`));
    const catTarget = { closest: (selector) => selector === '[data-token-id]' ? { dataset: { tokenId: cat.id } } : null };
    document.querySelector('#map-container').dispatch('contextmenu', { target: catTarget });
    assert.match(document.querySelector('#token-inspector-content').innerHTML, new RegExp(cat.name));
    assert.match(document.querySelector('#token-inspector-content').innerHTML, /Cat/);
  });
});

test('player view hides magic until square entry then reveals take and use controls', async () => {
  const saved = createInitialState();
  saved.currentMapId = 'holly-house';
  saved.dmMode = false;
  const definition = MAPS.find((map) => map.id === 'holly-house');
  const item = definition.magicItem;
  const player = saved.maps['holly-house'].tokens.find((token) => token.kind === 'player');
  await withFakeBrowser({ savedState: saved }, async ({ storage, document }) => {
    assert.doesNotMatch(document.querySelector('#map-container').innerHTML, /data-magic-id/);
    const tokenTarget = { closest: (selector) => selector === '[data-token-id]' ? { dataset: { tokenId: player.id } } : null };
    document.querySelector('#map-container').dispatch('click', { target: tokenTarget });
    const cellTarget = { closest: (selector) => selector === '[data-cell]' ? { dataset: { cell: `${item.x},${item.y}` } } : null };
    document.querySelector('#map-container').dispatch('click', { target: cellTarget });
    let syncWrite = storage.writes.filter((write) => write.key === DISPLAY_SYNC_KEY).at(-1);
    let next = JSON.parse(syncWrite.value).state;
    assert.equal(next.campaign.magicItems['holly-house'].status, 'revealed');
    assert.equal(next.maps['holly-house'].tokens.find((token) => token.id === 'holly-house-resident').sleeping, true);
    assert.match(document.querySelector('#map-container').innerHTML, /data-magic-id/);
    const magicTarget = { closest: (selector) => selector === '[data-magic-id]' ? { dataset: { magicId: 'holly-house' } } : null };
    document.querySelector('#map-container').dispatch('click', { target: magicTarget });
    assert.equal(document.querySelector('#magic-item-dialog').open, true);
    assert.match(document.querySelector('#magic-item-content').innerHTML, new RegExp(item.name));
    const actionTarget = (action) => ({ closest: (selector) => selector === '[data-magic-action]' ? { dataset: { magicAction: action } } : null });
    document.querySelector('#magic-item-content').dispatch('click', { target: actionTarget('take') });
    syncWrite = storage.writes.filter((write) => write.key === DISPLAY_SYNC_KEY).at(-1);
    next = JSON.parse(syncWrite.value).state;
    assert.equal(next.campaign.magicItems['holly-house'].status, 'taken');
    assert.ok(next.campaign.inventory.includes(item.name));
    assert.match(document.querySelector('#magic-item-content').innerHTML, /Use item/);
    document.querySelector('#magic-item-content').dispatch('click', { target: actionTarget('use') });
    syncWrite = storage.writes.filter((write) => write.key === DISPLAY_SYNC_KEY).at(-1);
    next = JSON.parse(syncWrite.value).state;
    assert.equal(next.campaign.magicItems['holly-house'].status, 'used');
    assert.equal(document.querySelector('#magic-item-dialog').open, false);
  });
});

test('advanced dashboard rolls Chapter 2 cozy contents', async () => {
  const high = () => 0.999999;
  let saved = rollLocation(navigate(createInitialState(), 'tavern'), 'tavern', high);
  saved = setRoomLock(saved, 'guest-1', false, 1);
  await withFakeBrowser({ savedState: saved }, async ({ storage, document }) => {
    const panel = document.querySelector('#location-panel');
    const latestState = () => JSON.parse(storage.writes.filter((write) => write.key === DISPLAY_SYNC_KEY).at(-1).value).state;
    const target = (selector, props = {}) => ({
      closest: (candidate) => candidate === selector ? { dataset: {}, ...props } : null,
    });
    assert.match(panel.innerHTML, /Advanced location rules/);
    assert.match(panel.innerHTML, /Appendix A/);
    assert.match(panel.innerHTML, /app-defined DM aids/);
    panel.dispatch('change', { target: target('[data-cozy-category]', { value: 'food' }) });
    assert.match(panel.innerHTML, /Roll d100 contents · 75%/);
    panel.dispatch('change', { target: target('[data-cozy-kind]', { value: 'ordinary' }) });
    panel.dispatch('click', { target: target('[data-roll-cozy]') });
    let next = latestState();
    assert.equal(next.campaign.locations.tavern.cozyDiscovery.category, 'food');
    assert.equal(next.campaign.locations.tavern.cozyDiscovery.chance, 75);
    assert.equal(next.campaign.locations.tavern.cozyDiscovery.kind, 'ordinary');
    assert.ok(storage.writes.some((write) => write.key === 'goblin-heist-vtt:v7'));
  });
});

test('below-map entry workflow unlocks a selected building directly from town', async () => {
  const high = () => 0.999999;
  let saved = rollLocation(createInitialState(), 'tavern', high);
  saved = setRoomLock(saved, 'guest-1', false, 1, 'tavern');
  await withFakeBrowser({ savedState: saved }, async ({ storage, document }) => {
    const panel = document.querySelector('#entry-panel');
    const latestState = () => JSON.parse(storage.writes.filter((write) => write.key === DISPLAY_SYNC_KEY).at(-1).value).state;
    const target = (selector, props = {}) => ({
      closest: (candidate) => candidate === selector ? { dataset: {}, ...props } : null,
    });
    assert.match(panel.innerHTML, /Select a building above to unlock it from here/);
    panel.dispatch('change', { target: target('[data-entry-map]', { value: 'tavern' }) });
    assert.match(panel.innerHTML, /Entry & unlocking/);
    assert.match(panel.innerHTML, /Roll defenses/);
    assert.match(panel.innerHTML, /DC 1/);
    panel.dispatch('click', { target: target('[data-entry-override]', { dataset: { value: 'false' } }) });
    assert.equal(latestState().campaign.locations.tavern.unlocked, false);
    panel.dispatch('click', { target: target('[data-entry-override]', { dataset: { value: '' } }) });
    assert.equal(latestState().campaign.locations.tavern.unlocked, null);
    panel.dispatch('click', { target: target('[data-entry-room-attempt]', { dataset: { entryRoomAttempt: 'guest-1' } }) });
    let next = latestState();
    assert.equal(next.currentMapId, 'town');
    assert.equal(next.campaign.locations.tavern.lastEntryCheck.success, true);
    assert.equal(next.campaign.locations.tavern.lastEntryCheck.dc, 1);
    assert.equal(next.maps.tavern.doors['guest-1'], true);
    panel.dispatch('click', { target: target('[data-entry-room-override]', { dataset: { entryRoomOverride: 'guest-1', value: 'false' } }) });
    next = latestState();
    assert.equal(next.campaign.locations.tavern.roomLocks['guest-1'].unlocked, false);
    assert.equal(next.maps.tavern.doors['guest-1'], false);
    assert.equal(next.maps.tavern.fog.includes('0,0'), true);
    panel.dispatch('click', { target: target('[data-entry-override]', { dataset: { value: 'true' } }) });
    assert.equal(latestState().campaign.locations.tavern.unlocked, true);
    panel.dispatch('click', { target: target('[data-entry-open-map]', { dataset: { entryOpenMap: 'tavern' } }) });
    assert.equal(latestState().currentMapId, 'tavern');
    panel.dispatch('click', { target: target('[data-entry-reset-location]') });
    next = latestState();
    assert.equal(next.campaign.locations.tavern.defenseDc, null);
    assert.equal(next.maps.tavern.doors['guest-1'], false);
    assert.ok(storage.writes.some((write) => write.key === 'goblin-heist-vtt:v7'));
  });
});

test('below-map world module generates and edits contents, NPC notes, and chaos from town', async () => {
  await withFakeBrowser({ savedState: createInitialState() }, async ({ storage, document }) => {
    const panel = document.querySelector('#location-world-panel');
    const latestState = () => JSON.parse(storage.writes.filter((write) => write.key === DISPLAY_SYNC_KEY).at(-1).value).state;
    const target = (selector, props = {}) => ({
      closest: (candidate) => candidate === selector ? { dataset: {}, ...props } : null,
    });
    assert.match(panel.innerHTML, /Village locations/);
    panel.dispatch('change', { target: target('[data-entry-map]', { value: 'holly-house' }) });
    assert.match(panel.innerHTML, /Holly House · world & NPCs/);
    assert.match(panel.innerHTML, /Read-aloud description/);
    assert.match(panel.innerHTML, /NPCs & residents/);
    panel.dispatch('click', { target: target('[data-world-generate]') });
    let next = latestState();
    assert.equal(next.currentMapId, 'town');
    assert.ok(next.campaign.locations['holly-house'].world.contents.length >= 8);
    assert.ok(next.campaign.locations['holly-house'].world.hooks.length >= 2);
    assert.ok(next.maps['holly-house'].tokens.filter((token) => token.kind !== 'player').every((token) => token.notes.length > 0));
    panel.dispatch('change', { target: target('[data-world-field]', { dataset: { worldField: 'description' }, value: 'My haunted pantry' }) });
    assert.equal(latestState().campaign.locations['holly-house'].world.description, 'My haunted pantry');
    const contentCount = latestState().campaign.locations['holly-house'].world.contents.length;
    panel.dispatch('click', { target: target('[data-world-add-content]') });
    next = latestState();
    assert.equal(next.campaign.locations['holly-house'].world.contents.length, contentCount + 1);
    const content = next.campaign.locations['holly-house'].world.contents.at(-1);
    panel.dispatch('change', { target: target('[data-world-content-field]', { dataset: { worldContentField: 'detail', contentId: content.id }, value: 'A cursed ladle' }) });
    assert.equal(latestState().campaign.locations['holly-house'].world.contents.at(-1).detail, 'A cursed ladle');
    panel.dispatch('change', { target: target('[data-npc-notes]', { dataset: { npcNotes: 'holly-house-resident' }, value: 'Nervous homeowner with a wooden spoon' }) });
    assert.equal(latestState().maps['holly-house'].tokens.find((token) => token.id === 'holly-house-resident').notes, 'Nervous homeowner with a wooden spoon');
    const hook = latestState().campaign.locations['holly-house'].world.hooks[0];
    const pursuit = latestState().campaign.pursuitLevel;
    panel.dispatch('click', { target: target('[data-world-trigger-hook]', { dataset: { worldTriggerHook: hook.id } }) });
    next = latestState();
    assert.equal(next.campaign.locations['holly-house'].world.hooks[0].triggered, true);
    assert.equal(next.campaign.pursuitLevel, pursuit);
    assert.equal(next.campaign.heat.interactionLog[0].conditionId, `world:holly-house:${hook.id}`);
    panel.dispatch('click', { target: target('[data-world-rearm-hook]', { dataset: { worldRearmHook: hook.id } }) });
    assert.equal(latestState().campaign.locations['holly-house'].world.hooks[0].armed, true);
    assert.equal(latestState().campaign.locations['holly-house'].world.hooks[0].triggered, false);
    panel.dispatch('click', { target: target('[data-world-remove-content]', { dataset: { worldRemoveContent: content.id } }) });
    assert.equal(latestState().campaign.locations['holly-house'].world.contents.length, contentCount);
    panel.dispatch('click', { target: target('[data-world-open-map]', { dataset: { worldOpenMap: 'holly-house' } }) });
    assert.equal(latestState().currentMapId, 'holly-house');
    assert.ok(storage.writes.some((write) => write.key === 'goblin-heist-vtt:v7'));
  });
});
