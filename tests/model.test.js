import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  ADVENTURERS,
  GOBLINS,
  MAPS,
  MAP_DIMENSIONS,
  SANTA,
  getAdventurer,
  getMapDefinition,
} from '../src/data.js';
import { renderRoomArt } from '../src/room-images.js';
import {
  addCampaignCharacter,
  addToken,
  adjustHp,
  adjustPursuit,
  advanceCountdown,
  allCellKeys,
  cellKey,
  countdownRemaining,
  cozyOutcome,
  createInitialState,
  elapsedSeconds,
  moveToken,
  navigate,
  normalizeState,
  pauseCountdown,
  pauseTimer,
  removeToken,
  resetCountdown,
  resetTimer,
  rollGubbin,
  rollLocation,
  rollSpecialCozies,
  rollSpecialEvent,
  setAdventurer,
  setAllFog,
  setCozyPoints,
  setCozyRequired,
  setCountdownPreset,
  setDmMode,
  setDoor,
  setFogCell,
  setSpecialCozy,
  setWeather,
  startCountdown,
  startTimer,
  updateLocation,
  updateTokenDetails,
} from '../src/model.js';

const high = () => 0.999999;
const low = () => 0;

test('campaign data contains ten visitable buildings including the inn', () => {
  const buildings = MAPS.filter((map) => map.parent);
  assert.equal(MAPS.length, 11);
  assert.equal(buildings.length, 10);
  assert.ok(buildings.some((map) => map.id === 'tavern' && map.name === 'Hooting Owlbear Inn'));
  assert.ok(buildings.some((map) => map.id === 'general-store'));
  assert.ok(buildings.some((map) => map.id === 'stable'));
  assert.equal(GOBLINS.length, 6);
  assert.equal(ADVENTURERS.length, 4);
  assert.equal(SANTA.name, 'Santa');
});

test('town uses a 24 by 16 grid and interiors retain larger squares', () => {
  const town = getMapDefinition('town');
  assert.deepEqual(town.grid, { columns: 24, rows: 16, cellSize: 40 });
  assert.equal(allCellKeys('town').length, 384);
  assert.equal(MAP_DIMENSIONS.width, 960);
  assert.equal(MAP_DIMENSIONS.height, 640);
  for (const map of MAPS.filter((item) => item.parent)) {
    assert.deepEqual(map.grid, { columns: 12, rows: 8, cellSize: 80 });
    assert.equal(allCellKeys(map.id).length, 96);
  }
});

test('town portals are valid, unique, and do not overlap starting goblins', () => {
  const town = getMapDefinition('town');
  const portalCells = new Set();
  assert.equal(town.houses.length, 10);
  for (const portal of town.houses) {
    assert.ok(getMapDefinition(portal.target), portal.target);
    for (let y = portal.y; y < portal.y + portal.height; y += 1) {
      for (let x = portal.x; x < portal.x + portal.width; x += 1) {
        const key = cellKey(x, y);
        assert.equal(portalCells.has(key), false, `Duplicate portal ${key}`);
        portalCells.add(key);
      }
    }
  }
  for (const token of town.tokens) {
    assert.equal(portalCells.has(cellKey(token.x, token.y)), false, `${token.name} starts on a portal`);
  }
  const startingRow = town.tokens.filter((token) => token.y === 8).map((token) => token.x).sort((a, b) => a - b);
  assert.ok(startingRow.length >= 2);
  assert.ok(startingRow.some((x, index) => index > 0 && x === startingRow[index - 1] + 1));
});

test('every building exits to town and has aligned door definitions', () => {
  for (const map of MAPS.filter((item) => item.parent)) {
    assert.equal(map.fogMode, 'rooms');
    assert.ok(map.exits.some((exit) => exit.target === 'town'));
    assert.ok(map.doorRooms.length > 0, map.id);
    for (const room of map.doorRooms) {
      assert.ok(room.door.x >= 0 && room.door.x < map.grid.columns);
      assert.ok(room.door.y >= 0 && room.door.y < map.grid.rows);
      assert.ok(room.width > 0 && room.height > 0);
    }
  }
});

test('town artwork is readable and every interior renders distinct data-driven art', () => {
  const town = getMapDefinition('town');
  const url = new URL(`../${town.image.replace('./', '')}`, import.meta.url);
  assert.equal(existsSync(url), true);
  const contents = readFileSync(url);
  assert.equal(contents.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(contents.subarray(8, 12).toString('ascii'), 'WEBP');
  const artwork = new Set();
  for (const map of MAPS.filter((item) => item.parent)) {
    assert.equal(map.image, null);
    const svg = renderRoomArt(map);
    assert.match(svg, /room-art/);
    assert.match(svg, /room-feature-label|room-name-label/);
    artwork.add(svg);
  }
  assert.equal(artwork.size, 10);
});

test('initial town fog leaves starting vision clear and interiors fog only closed rooms', () => {
  const state = createInitialState();
  assert.equal(state.version, 2);
  assert.ok(state.maps.town.fog.length > 0);
  assert.ok(state.maps.town.fog.length < 384);
  for (const token of getMapDefinition('town').tokens) {
    assert.equal(state.maps.town.fog.includes(cellKey(token.x, token.y)), false);
  }
  for (const map of MAPS.filter((item) => item.parent)) {
    const runtime = state.maps[map.id];
    const closedCells = new Set(map.doorRooms.filter((room) => !runtime.doors[room.id]).flatMap((room) => {
      const keys = [];
      for (let y = room.y; y < room.y + room.height; y += 1) {
        for (let x = room.x; x < room.x + room.width; x += 1) keys.push(cellKey(x, y));
      }
      return keys;
    }));
    assert.deepEqual(new Set(runtime.fog), closedCells, map.id);
    assert.equal(runtime.fog.includes(cellKey(11, 7)), false, map.id);
  }
});

test('goblin movement permanently reveals the surrounding town fog', () => {
  const state = createInitialState();
  assert.equal(state.maps.town.fog.includes(cellKey(2, 2)), true);
  const next = moveToken(state, 'town-stubtoe', 2, 2);
  assert.equal(next.maps.town.fog.includes(cellKey(2, 2)), false);
  assert.equal(next.maps.town.fog.includes(cellKey(3, 3)), false);
  assert.equal(next.maps.town.fog.includes(cellKey(5, 5)), false);
  assert.equal(next.maps.town.fog.includes(cellKey(23, 15)), true);
  assert.equal(state.maps.town.fog.includes(cellKey(2, 2)), true);
});

test('enemy movement does not reveal fog and player placement does', () => {
  const state = createInitialState();
  const adventurer = addCampaignCharacter(state, 'bill');
  const hidden = setAllFog(adventurer.state, true);
  const moved = moveToken(hidden, adventurer.token.id, 0, 0);
  assert.equal(moved.maps.town.fog.length, 384);
  const player = addToken(hidden, { name: 'Extra goblin', kind: 'player', maxHp: 10 });
  assert.ok(player.state.maps.town.fog.length < 384);
  assert.equal(player.state.maps.town.fog.includes(cellKey(player.token.x, player.token.y)), false);
});

test('movement validates map-specific bounds, occupancy, and unknown tokens', () => {
  const state = createInitialState();
  assert.throws(() => moveToken(state, 'town-stubtoe', 24, 0), /inside the map/);
  assert.throws(() => moveToken(state, 'town-stubtoe', 0, 16), /inside the map/);
  assert.throws(() => moveToken(state, 'missing', 0, 0), /Select a creature/);
  assert.throws(() => moveToken(state, 'town-stubtoe', 10, 8), /occupied/);
  const interior = navigate(state, 'tavern');
  assert.throws(() => moveToken(interior, 'tavern-stubtoe', 12, 0), /inside the map/);
});

test('closed rooms block entry until their door opens', () => {
  const state = navigate(createInitialState(), 'holly-house');
  assert.equal(state.maps['holly-house'].doors.bedroom, false);
  assert.throws(() => moveToken(state, 'holly-house-stubtoe', 1, 1), /Open Bedroom/);
  const opened = setDoor(state, 'bedroom', true);
  assert.equal(opened.maps['holly-house'].doors.bedroom, true);
  assert.equal(opened.maps['holly-house'].fog.length, 0);
  const moved = moveToken(opened, 'holly-house-stubtoe', 1, 1);
  assert.equal(moved.maps['holly-house'].tokens.find((token) => token.id === 'holly-house-stubtoe').x, 1);
  const closed = setDoor(moved, 'bedroom', false);
  assert.equal(closed.maps['holly-house'].fog.length, 12);
});

test('manual fog controls are rejected inside buildings and doors are rejected in town', () => {
  const state = createInitialState();
  assert.throws(() => setDoor(state, 'bedroom', true), /not on this map/);
  const interior = navigate(state, 'holly-house');
  assert.throws(() => setFogCell(interior, 0, 0, true), /only available on the town map/);
  assert.throws(() => setAllFog(interior, true), /only available on the town map/);
});

test('town fog brushes hide and reveal individual cells and the whole map', () => {
  const state = createInitialState();
  const hidden = setFogCell(state, 0, 0, true);
  assert.equal(hidden.maps.town.fog.includes(cellKey(0, 0)), true);
  const revealed = setFogCell(hidden, 0, 0, false);
  assert.equal(revealed.maps.town.fog.includes(cellKey(0, 0)), false);
  assert.equal(setAllFog(state, true).maps.town.fog.length, 384);
  assert.equal(setAllFog(state, false).maps.town.fog.length, 0);
  assert.throws(() => setFogCell(state, 24, 0, true), /outside the map/);
});

test('Santa and adventurers can be placed on any building map', () => {
  const state = navigate(createInitialState(), 'general-store');
  const santa = addCampaignCharacter(state, 'santa');
  assert.equal(santa.token.name, 'Santa');
  assert.equal(santa.token.kind, 'npc');
  assert.equal(santa.token.hp, 30);
  assert.equal(santa.token.templateId, 'santa');
  assert.equal([5, 6].includes(santa.token.x) && santa.token.y === 7, false, 'Santa should not spawn on the exit');
  const bill = addCampaignCharacter(santa.state, 'bill');
  assert.equal(bill.token.kind, 'enemy');
  assert.equal(bill.token.hp, 85);
  assert.equal(bill.token.ac, 14);
  assert.throws(() => addCampaignCharacter(state, 'missing'), /does not exist/);
});

test('HP, exhaustion, gubbins, and removal update only the selected token', () => {
  const state = createInitialState();
  const damaged = adjustHp(state, 'town-stubtoe', -99);
  assert.equal(damaged.maps.town.tokens.find((token) => token.id === 'town-stubtoe').hp, 0);
  const healed = adjustHp(damaged, 'town-stubtoe', 99);
  assert.equal(healed.maps.town.tokens.find((token) => token.id === 'town-stubtoe').hp, 10);
  const exhausted = updateTokenDetails(healed, 'town-stubtoe', { exhaustion: 6, gubbinId: 11 });
  const token = exhausted.maps.town.tokens.find((item) => item.id === 'town-stubtoe');
  assert.equal(token.exhaustion, 6);
  assert.equal(token.gubbinId, '11');
  assert.throws(() => updateTokenDetails(state, 'town-stubtoe', { exhaustion: 7 }), /between 0 and 6/);
  assert.throws(() => updateTokenDetails(state, 'town-stubtoe', { gubbinId: 12 }), /gubbin does not exist/);
  const removed = removeToken(exhausted, 'town-stubtoe');
  assert.equal(removed.maps.town.tokens.some((item) => item.id === 'town-stubtoe'), false);
  assert.throws(() => removeToken(removed, 'town-stubtoe'), /not on this map/);
});

test('weather, adventurer selection, and pursuit follow campaign choices', () => {
  const state = createInitialState();
  const weather = setWeather(state, 'blizzard');
  assert.equal(weather.campaign.weather, 'blizzard');
  assert.throws(() => setWeather(state, 'hurricane'), /does not exist/);
  const adventurer = setAdventurer(weather, 'shrike');
  assert.equal(adventurer.campaign.adventurerId, 'shrike');
  assert.equal(getAdventurer(adventurer.campaign.adventurerId).threshold, 6);
  assert.equal(adjustPursuit(adventurer, 1).campaign.pursuitLevel, 3);
  assert.equal(adjustPursuit(adventurer, -99).campaign.pursuitLevel, 0);
  assert.throws(() => setAdventurer(state, 'santa'), /does not exist/);
  assert.equal(setDmMode(state, false).dmMode, false);
});

test('location rollers use PDF dice formulas and fixed residents', () => {
  const house = navigate(createInitialState(), 'holly-house');
  const highRoll = rollLocation(house, 'holly-house', high);
  assert.equal(highRoll.campaign.locations['holly-house'].defenseDc, 22);
  assert.equal(highRoll.campaign.locations['holly-house'].residents, 6);
  assert.equal(highRoll.campaign.locations['holly-house'].unlocked, false);
  const lowRoll = rollLocation(house, 'holly-house', low);
  assert.equal(lowRoll.campaign.locations['holly-house'].defenseDc, 4);
  assert.equal(lowRoll.campaign.locations['holly-house'].residents, 1);
  assert.equal(lowRoll.campaign.locations['holly-house'].unlocked, true);
  const store = rollLocation(house, 'general-store', high);
  assert.equal(store.campaign.locations['general-store'].defenseDc, 22);
  assert.equal(store.campaign.locations['general-store'].residents, 3);
  assert.throws(() => rollLocation(house, 'town'), /rollable rules/);
});

test('location defenses, residents, inventory, and notes are customizable', () => {
  const state = navigate(createInitialState(), 'tavern');
  const next = updateLocation(state, 'tavern', { defenseDc: 17, residents: 5, unlocked: true, inventory: 'Cocoa', notes: 'Sleeping patron' });
  assert.deepEqual(next.campaign.locations.tavern, { defenseDc: 17, residents: 5, unlocked: true, inventory: 'Cocoa', notes: 'Sleeping patron' });
  assert.throws(() => updateLocation(state, 'tavern', { residents: -1 }), /whole number/);
  assert.throws(() => updateLocation(state, 'town', { residents: 2 }), /campaign rules/);
});

test('cozy checklist, special cozies, points, and outcomes follow the PDF', () => {
  const state = createInitialState();
  const checked = setCozyRequired(state, 'blankets', true);
  assert.equal(checked.campaign.cozy.required.blankets, true);
  assert.throws(() => setCozyRequired(state, 'unknown', true), /does not exist/);
  const special = setSpecialCozy(checked, 0, 20);
  assert.equal(special.campaign.cozy.specialCozies[0], 20);
  assert.throws(() => setSpecialCozy(state, 0, 21), /1 to 20/);
  assert.deepEqual(rollSpecialCozies(state, low).campaign.cozy.specialCozies, [1, 1, 1]);
  assert.deepEqual(rollSpecialCozies(state, high).campaign.cozy.specialCozies, [20, 20, 20]);
  assert.match(cozyOutcome(setCozyPoints(state, 20)), /Failure/);
  assert.match(cozyOutcome(setCozyPoints(state, 21)), /Success/);
  assert.match(cozyOutcome(setCozyPoints(state, 27)), /Great success/);
  assert.throws(() => setCozyPoints(state, -1), /0 to 999/);
});

test('gubbin and special event tables use their PDF ranges', () => {
  const state = createInitialState();
  assert.equal(rollGubbin(state, low).campaign.lastGubbin, 1);
  assert.equal(rollGubbin(state, high).campaign.lastGubbin, 12);
  const outdoor = rollSpecialEvent(state, false, low);
  assert.equal(outdoor.campaign.lastEvent.roll, 1);
  assert.match(outdoor.campaign.lastEvent.text, /Adventurer confrontation/);
  const indoor = rollSpecialEvent(state, true, low);
  assert.equal(indoor.campaign.lastEvent.indoor, true);
  assert.equal(indoor.campaign.lastEvent.text, 'Nothing.');
  assert.equal(rollSpecialEvent(state, false, high).campaign.lastEvent.roll, 10);
});

test('session timer starts, pauses, resumes, and resets', () => {
  const state = createInitialState();
  const started = startTimer(state, 1000);
  assert.equal(elapsedSeconds(started.timer, 61000), 60);
  const paused = pauseTimer(started, 61000);
  assert.equal(paused.timer.elapsedSeconds, 60);
  assert.equal(elapsedSeconds(paused.timer, 90000), 60);
  const resumed = startTimer(paused, 70000);
  assert.equal(elapsedSeconds(resumed.timer, 75000), 65);
  assert.deepEqual(resetTimer(resumed).timer, { elapsedSeconds: 0, running: false, startedAt: null });
});

test('five and thirty minute countdowns remain accurate while running', () => {
  const state = setCountdownPreset(createInitialState(), 300);
  assert.equal(state.countdown.label, '5 minutes');
  assert.equal(state.countdown.effect, 'none');
  const started = startCountdown(state, 1000);
  assert.equal(countdownRemaining(started.countdown, 1500), 300);
  assert.equal(countdownRemaining(started.countdown, 2000), 299);
  assert.equal(countdownRemaining(started.countdown, 301000), 0);
  const paused = pauseCountdown(started, 2000);
  assert.equal(paused.countdown.remainingSeconds, 299);
  assert.equal(countdownRemaining(paused.countdown, 90000), 299);
  assert.equal(resetCountdown(paused).countdown.remainingSeconds, 300);
  assert.throws(() => setCountdownPreset(state, 59), /between 1 minute and 3 hours/);
});

test('thirty minute completion increases pursuit exactly once', () => {
  const state = startCountdown(createInitialState(), 0);
  const complete = advanceCountdown(state, 1800000);
  assert.equal(complete.countdown.remainingSeconds, 0);
  assert.equal(complete.countdown.running, false);
  assert.equal(complete.campaign.pursuitLevel, 3);
  assert.equal(advanceCountdown(complete, 1801000), complete);
});

test('three hour completion forces campaign failure', () => {
  const preset = setCountdownPreset(createInitialState(), 10800);
  assert.equal(preset.countdown.effect, 'failure');
  const started = startCountdown(preset, 0);
  const complete = advanceCountdown(started, 10800000);
  assert.equal(complete.campaign.forcedOutcome, 'failure');
  assert.match(cozyOutcome(complete), /three hour limit/);
});

test('normalization round-trips campaign state and derives interior fog from doors', () => {
  const opened = setDoor(navigate(createInitialState(), 'tavern'), 'guest-1', true);
  const normalized = normalizeState(JSON.parse(JSON.stringify(opened)));
  assert.equal(normalized.maps.tavern.doors['guest-1'], true);
  assert.deepEqual(normalized.maps.tavern.fog, opened.maps.tavern.fog);
  assert.equal(normalized.campaign.weather, 'snowing');
  const malicious = normalizeState({
    ...opened,
    maps: { ...opened.maps, tavern: { ...opened.maps.tavern, fog: allCellKeys('tavern') } },
  });
  assert.notEqual(malicious.maps.tavern.fog.length, 96);
  assert.deepEqual(malicious.maps.tavern.fog, opened.maps.tavern.fog);
  assert.deepEqual(normalizeState(null), createInitialState());
  assert.deepEqual(normalizeState({ version: 99 }), createInitialState());
});

test('legacy local tables migrate town coordinates to the smaller grid', () => {
  const legacy = {
    version: 1,
    currentMapId: 'town',
    dmMode: false,
    nextTokenId: 100,
    maps: {
      town: {
        tokens: [{ id: 'legacy', name: 'Legacy', kind: 'player', x: 1, y: 1, hp: 5, maxHp: 5, color: '#55c7b4' }],
        fog: ['1,1'],
      },
    },
    timer: { elapsedSeconds: 12, running: false, startedAt: null },
  };
  const migrated = normalizeState(legacy);
  assert.equal(migrated.version, 2);
  assert.equal(migrated.dmMode, false);
  assert.equal(migrated.maps.town.tokens[0].x, 2);
  assert.equal(migrated.maps.town.tokens[0].y, 2);
  assert.equal(migrated.timer.elapsedSeconds, 12);
  assert.equal(migrated.campaign.pursuitLevel, 2);
});
