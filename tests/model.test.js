import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  ADVENTURERS,
  GOBLINS,
  GOBLIN_URGES,
  HEAT_CONDITIONS,
  MAPS,
  MAP_DIMENSIONS,
  PDF_CREATURES,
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
  advanceQuarterManually,
  advanceQuarters,
  advanceUrge,
  allCellKeys,
  beginQuarter,
  cellKey,
  countdownRemaining,
  cozyOutcome,
  createInitialState,
  elapsedSeconds,
  heatInteractionKey,
  interactHeat,
  missUrge,
  moveToken,
  navigate,
  normalizeState,
  pauseCountdown,
  pauseTimer,
  pursuitThreshold,
  quarterRemaining,
  removeToken,
  resolvePursuit,
  resetCountdown,
  resetQuarters,
  resetTimer,
  restartQuarter,
  rollGubbin,
  rollLocation,
  rollSpecialCozies,
  rollSpecialEvent,
  rollStealthCheck,
  rollWeather,
  setAdventurer,
  setAllFog,
  setCozyPoints,
  setCozyRequired,
  setCountdownPreset,
  setDmMode,
  setDoor,
  setFogCell,
  setSpecialCozy,
  setTokenSleep,
  setWeather,
  satisfyUrge,
  startCountdown,
  startTimer,
  takeMagicItem,
  triggerFinalPursuit,
  triggerHeat,
  urgeNextRemaining,
  updateLocation,
  updateTokenDetails,
  useMagicItem,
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
  const houses = buildings.filter((map) => map.buildingType === 'house');
  assert.equal(houses.length, 7);
  for (const house of houses) {
    assert.ok(house.tokens.some((token) => token.kind === 'npc' && token.sleeping), house.id);
  }
});

test('PDF creature templates use the Appendix B stats', () => {
  assert.deepEqual(PDF_CREATURES.map(({ id, hp, ac, speed, kind }) => ({ id, hp, ac, speed, kind })), [
    { id: 'villager', hp: 11, ac: 12, speed: 30, kind: 'npc' },
    { id: 'bodacious', hp: 19, ac: 10, speed: 30, kind: 'npc' },
    { id: 'cat', hp: 2, ac: 12, speed: 40, kind: 'npc' },
    { id: 'mastiff', hp: 5, ac: 12, speed: 40, kind: 'enemy' },
  ]);
});

test('town uses a 30 by 20 grid and interiors retain larger squares', () => {
  const town = getMapDefinition('town');
  assert.deepEqual(town.grid, { columns: 30, rows: 20, cellSize: 32 });
  assert.equal(allCellKeys('town').length, 600);
  assert.equal(MAP_DIMENSIONS.width, 960);
  assert.equal(MAP_DIMENSIONS.height, 640);
  for (const map of MAPS.filter((item) => item.parent)) {
    assert.deepEqual(map.grid, { columns: 12, rows: 8, cellSize: 80 });
    assert.equal(allCellKeys(map.id).length, 96);
  }
});

test('town portals use roof anchors and valid unique cells without overlapping starting goblins', () => {
  const town = getMapDefinition('town');
  const portalCells = new Set();
  const expected = {
    'holly-house': { anchor: [324, 101], cell: [10, 3] },
    tavern: { anchor: [414, 101], cell: [12, 3] },
    'general-store': { anchor: [492, 95], cell: [15, 2] },
    stable: { anchor: [558, 107], cell: [17, 3] },
    'frost-house': { anchor: [756, 149], cell: [23, 4] },
    'burrow-house': { anchor: [198, 413], cell: [6, 12] },
    smithy: { anchor: [354, 407], cell: [11, 12] },
    'lantern-house': { anchor: [420, 359], cell: [13, 11] },
    shrine: { anchor: [558, 341], cell: [17, 10] },
    'chimney-house': { anchor: [684, 389], cell: [21, 12] },
  };
  assert.equal(town.houses.length, 10);
  for (const portal of town.houses) {
    assert.ok(getMapDefinition(portal.target), portal.target);
    assert.deepEqual(portal.anchor, expected[portal.target].anchor, portal.target);
    assert.deepEqual([portal.x, portal.y], expected[portal.target].cell, portal.target);
    assert.equal(Math.floor(portal.anchor[0] / town.grid.cellSize), portal.x);
    assert.equal(Math.floor(portal.anchor[1] / town.grid.cellSize), portal.y);
    assert.equal(portal.zone.length, 2);
    assert.ok(portal.zone.every((size) => size > 0));
    assert.equal(portal.labelOffset.length, 2);
    assert.ok(portal.labelOffset.every(Number.isFinite));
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
  const startingRow = town.tokens.filter((token) => token.y === 10).map((token) => token.x).sort((a, b) => a - b);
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

test('interiors include furniture, cozy storage, one magic item, and one to three residents', () => {
  for (const map of MAPS.filter((item) => item.parent)) {
    assert.ok(map.magicItem, map.id);
    assert.ok(map.furniture.length >= 4, map.id);
    assert.ok(map.rugs.length >= 1, map.id);
    assert.ok(map.furniture.some((item) => /cupboard|press|pantry|drawers|wardrobe/i.test(item.label)), map.id);
    assert.ok(map.furniture.some((item) => /cozy|basket|blanket|pillow|linen/i.test(item.label)), map.id);
    const residentCount = map.tokens.filter((token) => token.kind !== 'player' && token.sleeping).length;
    assert.ok(residentCount >= 1 && residentCount <= 3, `${map.id}: ${residentCount}`);
    const occupied = new Set(map.tokens.map((token) => cellKey(token.x, token.y)));
    const doors = new Set(map.doorRooms.map((room) => cellKey(room.door.x, room.door.y)));
    const point = map.magicItem;
    const key = cellKey(point.x, point.y);
    assert.ok(Number.isInteger(point.x) && Number.isInteger(point.y), key);
    assert.ok(point.x >= 0 && point.x < map.grid.columns && point.y >= 0 && point.y < map.grid.rows, key);
    assert.ok(point.name && point.symbol && point.art && point.interactionLabel && point.result, point.id);
    assert.ok(['improvise', 'loot', 'cover', 'distraction', 'ride'].includes(point.effect), point.id);
    if (['loot', 'ride'].includes(point.effect)) assert.ok(point.lootName, point.id);
    assert.equal(occupied.has(key), false, `${map.id}/${point.id} starts under a token`);
    assert.equal(doors.has(key), false, `${map.id}/${point.id} blocks a door`);
    assert.equal(map.exits.some((exit) => point.x >= exit.x && point.x < exit.x + exit.width && point.y >= exit.y && point.y < exit.y + exit.height), false, `${map.id}/${point.id} blocks an exit`);
    for (const item of map.rugs) {
      assert.ok(item.color && item.accent, map.id);
      if (item.type === 'circle') assert.ok(item.radius > 0, map.id);
      else assert.ok(item.width > 0 && item.height > 0, map.id);
    }
  }
});

test('cats and other PDF creatures are spread throughout town and interiors', () => {
  const town = getMapDefinition('town');
  assert.ok(town.tokens.filter((token) => token.templateId === 'cat').length >= 8);
  for (const map of MAPS.filter((item) => item.parent)) {
    assert.ok(map.tokens.some((token) => token.templateId === 'cat'), map.id);
  }
  const creatures = MAPS.flatMap((map) => map.tokens);
  assert.ok(creatures.filter((token) => token.templateId === 'cat').length >= 18);
  assert.ok(creatures.filter((token) => ['mastiff', 'bodacious', 'villager'].includes(token.templateId)).length >= 8);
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
    assert.match(svg, /room-rug/);
    assert.match(svg, /room-feature-label-bg/);
    assert.match(svg, /room-name-label-bg/);
    assert.match(svg, /feDropShadow/);
    assert.match(svg, /gritty-room-art/);
    assert.match(svg, /room-patina/);
    assert.doesNotMatch(svg, /room-plant|chaos-prop|floor-lines/);
    assert.ok(map.furniture.length >= 4, map.id);
    assert.equal((svg.match(/class="window-marker"/g) ?? []).length, map.windows.length);
    assert.ok(map.windows.length >= 3, map.id);
    artwork.add(svg);
  }
  assert.equal(artwork.size, 10);
});

test('initial town fog leaves starting vision clear and interiors fog only closed rooms', () => {
  const state = createInitialState();
  assert.equal(state.version, 5);
  assert.ok(state.maps.town.fog.length > 0);
  assert.ok(state.maps.town.fog.length < 600);
  for (const token of getMapDefinition('town').tokens.filter((item) => item.kind === 'player')) {
    assert.equal(state.maps.town.fog.includes(cellKey(token.x, token.y)), false);
  }
  assert.equal(state.maps.town.fog.includes(cellKey(2, 2)), true);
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
  assert.equal(state.maps.town.fog.includes(cellKey(0, 0)), true);
  const next = moveToken(state, 'town-stubtoe', 0, 0);
  assert.equal(next.maps.town.fog.includes(cellKey(0, 0)), false);
  assert.equal(next.maps.town.fog.includes(cellKey(1, 1)), false);
  assert.equal(next.maps.town.fog.includes(cellKey(3, 3)), false);
  assert.equal(next.maps.town.fog.includes(cellKey(29, 19)), true);
  assert.equal(state.maps.town.fog.includes(cellKey(0, 0)), true);
});

test('enemy movement does not reveal fog and player placement does', () => {
  const state = createInitialState();
  const adventurer = addCampaignCharacter(state, 'bill');
  const hidden = setAllFog(adventurer.state, true);
  const moved = moveToken(hidden, adventurer.token.id, 0, 0);
  assert.equal(moved.maps.town.fog.length, 600);
  const player = addToken(hidden, { name: 'Extra goblin', kind: 'player', maxHp: 10 });
  assert.ok(player.state.maps.town.fog.length < 600);
  assert.equal(player.state.maps.town.fog.includes(cellKey(player.token.x, player.token.y)), false);
});

test('movement validates map-specific bounds, occupancy, and unknown tokens', () => {
  const state = createInitialState();
  assert.throws(() => moveToken(state, 'town-stubtoe', 30, 0), /inside the map/);
  assert.throws(() => moveToken(state, 'town-stubtoe', 0, 20), /inside the map/);
  assert.throws(() => moveToken(state, 'missing', 0, 0), /Select a creature/);
  assert.throws(() => moveToken(state, 'town-stubtoe', 12, 10), /occupied/);
  const interior = navigate(state, 'tavern');
  assert.throws(() => moveToken(interior, 'tavern-stubtoe', 12, 0), /inside the map/);
});

test('closed rooms block entry until their door opens', () => {
  const state = navigate(createInitialState(), 'holly-house');
  assert.equal(state.maps['holly-house'].doors.bedroom, false);
  assert.throws(() => moveToken(state, 'holly-house-stubtoe', 0, 1), /Open Bedroom/);
  const opened = setDoor(state, 'bedroom', true);
  assert.equal(opened.maps['holly-house'].doors.bedroom, true);
  assert.equal(opened.maps['holly-house'].fog.length, 0);
  const moved = moveToken(opened, 'holly-house-stubtoe', 0, 1);
  assert.equal(moved.maps['holly-house'].tokens.find((token) => token.id === 'holly-house-stubtoe').x, 0);
  const closed = setDoor(moved, 'bedroom', false);
  assert.equal(closed.maps['holly-house'].fog.length, 12);
});

test('DMs can toggle resident sleep and sleeping survives save normalization', () => {
  const state = navigate(createInitialState(), 'holly-house');
  const residentId = 'holly-house-resident';
  assert.equal(state.maps['holly-house'].tokens.find((token) => token.id === residentId).sleeping, true);
  const awake = setTokenSleep(state, residentId, false);
  assert.equal(awake.maps['holly-house'].tokens.find((token) => token.id === residentId).sleeping, false);
  const asleep = setTokenSleep(awake, residentId, true);
  assert.equal(normalizeState(asleep).maps['holly-house'].tokens.find((token) => token.id === residentId).sleeping, true);
  assert.throws(() => setTokenSleep(state, 'holly-house-stubtoe', true), /Player characters/);
  assert.throws(() => setTokenSleep(state, residentId, 'yes'), /true or false/);
  assert.throws(() => setTokenSleep(state, 'missing', true), /not on this map/);
});

test('movement and stealth checks never wake residents without DM discretion', () => {
  const state = navigate(createInitialState(), 'holly-house');
  const opened = setDoor(state, 'bedroom', true);
  const moved = moveToken(opened, 'holly-house-stubtoe', 0, 1);
  const residentId = 'holly-house-resident';
  assert.equal(moved.maps['holly-house'].tokens.find((token) => token.id === residentId).sleeping, true);
  const failed = rollStealthCheck(moved, residentId, 'holly-house-stubtoe', low);
  assert.equal(failed.campaign.locations['holly-house'].lastStealthCheck.success, false);
  assert.equal(failed.maps['holly-house'].tokens.find((token) => token.id === residentId).sleeping, true);
  const succeeded = rollStealthCheck(failed, residentId, 'holly-house-stubtoe', high);
  assert.equal(succeeded.campaign.locations['holly-house'].lastStealthCheck.success, true);
  assert.equal(succeeded.maps['holly-house'].tokens.find((token) => token.id === residentId).sleeping, true);
  assert.equal(normalizeState(succeeded).campaign.locations['holly-house'].lastStealthCheck.success, true);
  const awake = setTokenSleep(succeeded, residentId, false);
  assert.equal(awake.maps['holly-house'].tokens.find((token) => token.id === residentId).sleeping, false);
  assert.throws(() => rollStealthCheck(awake, residentId, 'holly-house-stubtoe', high), /already awake/);
});

test('walls and moving enemies never trigger automatic awakening', () => {
  const state = navigate(createInitialState(), 'holly-house');
  const outside = moveToken(state, 'holly-house-stubtoe', 4, 2);
  assert.equal(outside.maps['holly-house'].tokens.find((token) => token.id === 'holly-house-resident').sleeping, true);
  const stable = navigate(createInitialState(), 'stable');
  const enemyMoved = moveToken(stable, 'stable-mastiff', 6, 5);
  assert.equal(enemyMoved.maps.stable.tokens.find((token) => token.id === 'stable-bodacious').sleeping, true);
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
  assert.equal(setAllFog(state, true).maps.town.fog.length, 600);
  assert.equal(setAllFog(state, false).maps.town.fog.length, 0);
  assert.throws(() => setFogCell(state, 30, 0, true), /outside the map/);
});

test('Santa is restricted to buildings while adventurers can be placed inside', () => {
  assert.throws(() => addCampaignCharacter(createInitialState(), 'santa'), /only be added inside a building, not the town map/);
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

test('every PDF creature can be placed quickly on every map', () => {
  for (const map of MAPS) {
    for (const creature of PDF_CREATURES) {
      const state = navigate(createInitialState(), map.id);
      const result = addCampaignCharacter(state, creature.id);
      assert.equal(result.token.name, creature.name, `${map.id}/${creature.id}`);
      assert.equal(result.token.kind, creature.kind);
      assert.equal(result.token.hp, creature.hp);
      assert.equal(result.token.maxHp, creature.hp);
      assert.equal(result.token.ac, creature.ac);
      assert.equal(result.token.speed, creature.speed);
      assert.equal(result.token.templateId, creature.id);
      assert.equal(result.token.sleeping, false);
      assert.equal(result.state.currentMapId, map.id);
    }
  }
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

test('location rollers use PDF defense formulas and fixed one to three residents', () => {
  const house = navigate(createInitialState(), 'holly-house');
  const highRoll = rollLocation(house, 'holly-house', high);
  assert.equal(highRoll.campaign.locations['holly-house'].defenseDc, 22);
  assert.equal(highRoll.campaign.locations['holly-house'].residents, 2);
  assert.equal(highRoll.campaign.locations['holly-house'].unlocked, false);
  const lowRoll = rollLocation(house, 'holly-house', low);
  assert.equal(lowRoll.campaign.locations['holly-house'].defenseDc, 4);
  assert.equal(lowRoll.campaign.locations['holly-house'].residents, 2);
  assert.equal(lowRoll.campaign.locations['holly-house'].unlocked, true);
  const store = rollLocation(house, 'general-store', high);
  assert.equal(store.campaign.locations['general-store'].defenseDc, 22);
  assert.equal(store.campaign.locations['general-store'].residents, 1);
  assert.throws(() => rollLocation(house, 'town'), /rollable rules/);
});

test('location defenses, residents, inventory, and notes are customizable', () => {
  const state = navigate(createInitialState(), 'tavern');
  const next = updateLocation(state, 'tavern', { defenseDc: 17, residents: 3, unlocked: true, inventory: 'Cocoa', notes: 'Sleeping patron' });
  assert.deepEqual(next.campaign.locations.tavern, { defenseDc: 17, residents: 3, unlocked: true, inventory: 'Cocoa', notes: 'Sleeping patron', lastStealthCheck: null });
  assert.throws(() => updateLocation(state, 'tavern', { residents: -1 }), /between 1 and 3/);
  assert.throws(() => updateLocation(state, 'tavern', { residents: 4 }), /between 1 and 3/);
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
  assert.throws(() => setCountdownPreset(state, 59), /between 1 minute and 2 hours/);
  assert.throws(() => setCountdownPreset(state, 10800), /between 1 minute and 2 hours/);
});

test('thirty minute completion increases pursuit exactly once', () => {
  const state = startCountdown(setCountdownPreset(createInitialState(), 1800), 0);
  const complete = advanceCountdown(state, 1800000);
  assert.equal(complete.countdown.remainingSeconds, 0);
  assert.equal(complete.countdown.running, false);
  assert.equal(complete.campaign.pursuitLevel, 3);
  assert.equal(advanceCountdown(complete, 1801000), complete);
});

test('four quarters complete after two hours without auto-triggering Heat', () => {
  const started = beginQuarter(createInitialState(), 1, low, 0);
  const complete = advanceQuarters(started, 7200000, high);
  assert.equal(complete.campaign.quarter.number, 4);
  assert.equal(complete.campaign.quarter.completed, true);
  assert.equal(quarterRemaining(complete.campaign.quarter, 7200000), 0);
  assert.equal(complete.campaign.heat.unlocked, 3);
  assert.equal(complete.campaign.heat.triggered, 0);
  assert.equal(complete.campaign.heat.finalThresholdUnlocked, true);
  assert.equal(complete.campaign.heat.chaseActive, false);
  assert.match(cozyOutcome(complete), /Adventure complete/);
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
  assert.equal(migrated.version, 5);
  assert.equal(migrated.dmMode, false);
  assert.equal(migrated.maps.town.tokens[0].x, 3);
  assert.equal(migrated.maps.town.tokens[0].y, 3);
  assert.equal(migrated.maps.town.fog.length, 4);
  assert.ok(migrated.maps.town.fog.includes(cellKey(3, 3)));
  assert.equal(migrated.timer.elapsedSeconds, 12);
  assert.equal(migrated.campaign.pursuitLevel, 2);
});

test('version 3 saves scale town tokens and fog without losing residents or coverage', () => {
  const current = createInitialState();
  const version3 = {
    ...current,
    version: 3,
    maps: {
      ...current.maps,
      town: {
        ...current.maps.town,
        tokens: [{ id: 'legacy', name: 'Legacy', kind: 'player', x: 8, y: 8, hp: 5, maxHp: 5, color: '#55c7b4' }],
        fog: allCellKeys('town').filter((key) => {
          const [x, y] = key.split(',').map(Number);
          return x < 24 && y < 16;
        }),
      },
      'holly-house': {
        ...current.maps['holly-house'],
        tokens: current.maps['holly-house'].tokens.map((token) => token.id === 'holly-house-resident' ? { ...token, sleeping: false } : token),
      },
    },
  };
  const migrated = normalizeState(version3);
  assert.equal(migrated.version, 5);
  assert.equal(migrated.maps.town.tokens[0].x, 10);
  assert.equal(migrated.maps.town.tokens[0].y, 10);
  assert.equal(migrated.maps.town.fog.length, 600);
  assert.equal(migrated.maps['holly-house'].tokens.find((token) => token.id === 'holly-house-resident').sleeping, true);
});

test('version 4 saves gain ambient creatures, residents, and hidden magic without losing custom tokens', () => {
  const current = createInitialState();
  const custom = { id: 'custom-goblin', name: 'Custom', kind: 'player', x: 0, y: 0, hp: 3, maxHp: 9, color: '#55c7b4' };
  const version4 = {
    ...current,
    version: 4,
    maps: {
      ...current.maps,
      town: {
        ...current.maps.town,
        tokens: [...current.maps.town.tokens.filter((token) => token.kind === 'player'), custom],
      },
      'holly-house': {
        ...current.maps['holly-house'],
        tokens: current.maps['holly-house'].tokens.filter((token) => token.kind === 'player' || token.id === 'holly-house-resident'),
      },
    },
    campaign: { ...current.campaign, magicItems: undefined },
  };
  const migrated = normalizeState(version4);
  assert.equal(migrated.version, 5);
  assert.equal(migrated.maps.town.tokens.find((token) => token.id === custom.id).hp, 3);
  assert.ok(migrated.maps.town.tokens.filter((token) => token.templateId === 'cat').length >= 8);
  assert.ok(migrated.maps['holly-house'].tokens.some((token) => token.id === 'holly-house-resident-2'));
  assert.ok(migrated.maps['holly-house'].tokens.some((token) => token.templateId === 'cat'));
  assert.equal(migrated.campaign.magicItems['holly-house'].status, 'hidden');
});

test('Heat and Urge data cover every requested condition with valid town positions', () => {
  assert.equal(HEAT_CONDITIONS.filter((condition) => condition.level === 1).length, 4);
  assert.equal(HEAT_CONDITIONS.filter((condition) => condition.level === 2).length, 6);
  assert.equal(HEAT_CONDITIONS.filter((condition) => condition.level === 3).length, 6);
  assert.equal(new Set(HEAT_CONDITIONS.map((condition) => condition.id)).size, 16);
  for (const condition of HEAT_CONDITIONS) {
    assert.ok(condition.interactionLabel);
    assert.ok(condition.result);
    for (const [x, y] of condition.positions) {
      assert.ok(x >= 0 && x < 30 && y >= 0 && y < 20, condition.id);
    }
  }
  assert.deepEqual(GOBLIN_URGES.map((urge) => urge.id), ['hunger', 'thirst', 'greed', 'curiosity', 'toilet', 'attention']);
});

test('quarter start rolls weather and schedules Urges without triggering Heat', () => {
  const state = beginQuarter(createInitialState(), 1, low, 0);
  assert.equal(state.campaign.weather, 'clear');
  assert.equal(state.campaign.quarter.weatherRoll, 1);
  assert.equal(state.campaign.quarter.startedAt, 0);
  assert.equal(state.campaign.heat.unlocked, 1);
  assert.equal(state.campaign.heat.triggered, 0);
  assert.equal(state.campaign.urge.nextRollAt, 300000);
  assert.equal(quarterRemaining(state.campaign.quarter, 0), 1800);
  assert.equal(quarterRemaining(state.campaign.quarter, 1000), 1799);
  assert.equal(urgeNextRemaining(state.campaign.urge, 0), 300);
});

test('DM weather re-rolls show a new d4 result without advancing or triggering anything', () => {
  assert.throws(() => rollWeather(createInitialState(), high), /Begin the quarter/);
  let state = beginQuarter(createInitialState(), 1, low, 0);
  state = triggerHeat(state, 1);
  const rerolled = rollWeather(state, high);
  assert.equal(rerolled.campaign.weather, 'blizzard');
  assert.equal(rerolled.campaign.quarter.weatherRoll, 4);
  assert.equal(rerolled.campaign.quarter.number, 1);
  assert.equal(rerolled.campaign.quarter.startedAt, 0);
  assert.equal(rerolled.campaign.heat.triggered, 1);
  assert.equal(rerolled.campaign.heat.unlocked, 1);
  assert.equal(rerolled.campaign.urge.nextRollAt, 300000);
  const completed = advanceQuarters(rerolled, 7200000, high);
  assert.throws(() => rollWeather(completed, low), /complete/);
});

test('DMs can restart a quarter timer without resetting weather or Heat', () => {
  assert.throws(() => restartQuarter(createInitialState(), 0), /Begin the quarter/);
  let state = beginQuarter(createInitialState(), 1, low, 0);
  state = triggerHeat(state, 1);
  state = advanceQuarters(state, 1800000, high);
  const restarted = restartQuarter(state, 2000000);
  assert.equal(restarted.campaign.quarter.number, 2);
  assert.equal(restarted.campaign.quarter.startedAt, 2000000);
  assert.equal(restarted.campaign.quarter.durationSeconds, 1800);
  assert.equal(quarterRemaining(restarted.campaign.quarter, 2000000), 1800);
  assert.equal(quarterRemaining(restarted.campaign.quarter, 2001000), 1799);
  assert.equal(restarted.campaign.weather, 'blizzard');
  assert.equal(restarted.campaign.quarter.weatherRoll, 4);
  assert.equal(restarted.campaign.heat.triggered, 1);
  assert.equal(restarted.campaign.heat.unlocked, 2);
  assert.equal(restarted.campaign.urge, state.campaign.urge);
  const completed = advanceQuarters(beginQuarter(createInitialState(), 1, low, 0), 7200000, high);
  const restartedFinal = restartQuarter({ ...completed, campaign: { ...completed.campaign, urge: { ...completed.campaign.urge, penalty: 2 } } }, 8000000);
  assert.equal(restartedFinal.campaign.quarter.number, 4);
  assert.equal(restartedFinal.campaign.quarter.completed, false);
  assert.equal(restartedFinal.campaign.quarter.startedAt, 8000000);
  assert.equal(restartedFinal.campaign.urge.nextRollAt, 8300000);
  assert.equal(restartedFinal.campaign.urge.penalty, 2);
});

test('full quarter reset clears transient mechanics but preserves maps and campaign progress', () => {
  let state = beginQuarter(createInitialState(), 1, low, 0);
  state = triggerHeat(state, 1);
  state = advanceUrge(state, 300000, low);
  state = missUrge(state);
  state = adjustPursuit(state, 2);
  state = setCozyRequired(state, 'blankets', true);
  state = navigate(state, 'tavern');
  state = updateLocation(state, 'tavern', { notes: 'Keep this note' });
  state = {
    ...state,
    campaign: { ...state.campaign, inventory: ['Homemade spud gun'] },
  };
  const reset = resetQuarters(state);
  assert.equal(reset.campaign.quarter.number, 1);
  assert.equal(reset.campaign.quarter.startedAt, null);
  assert.equal(reset.campaign.quarter.weatherRoll, null);
  assert.equal(reset.campaign.quarter.completed, false);
  assert.equal(reset.campaign.weather, 'snowing');
  assert.equal(reset.campaign.pursuitLevel, 2);
  assert.equal(reset.campaign.heat.unlocked, 1);
  assert.equal(reset.campaign.heat.triggered, 0);
  assert.equal(reset.campaign.heat.finalThresholdUnlocked, false);
  assert.equal(reset.campaign.heat.chaseActive, false);
  assert.deepEqual(reset.campaign.urge, { nextRollAt: null, current: null, penalty: 0 });
  assert.deepEqual(reset.campaign.inventory, []);
  assert.equal(reset.maps, state.maps);
  assert.equal(reset.timer, state.timer);
  assert.equal(reset.currentMapId, 'tavern');
  assert.equal(reset.campaign.cozy.required.blankets, true);
  assert.equal(reset.campaign.locations.tavern.notes, 'Keep this note');
});

test('automatic quarter transitions roll weather and unlock without triggering', () => {
  let state = beginQuarter(createInitialState(), 1, low, 0);
  state = advanceQuarters(state, 1800000, high);
  assert.equal(state.campaign.quarter.number, 2);
  assert.equal(state.campaign.weather, 'blizzard');
  assert.equal(state.campaign.quarter.weatherRoll, 4);
  assert.equal(state.campaign.heat.unlocked, 2);
  assert.equal(state.campaign.heat.triggered, 0);
  state = advanceQuarters(state, 3600000, low);
  assert.equal(state.campaign.quarter.number, 3);
  assert.equal(state.campaign.weather, 'clear');
  assert.equal(state.campaign.heat.unlocked, 3);
  state = adjustPursuit(state, 99);
  state = advanceQuarters(state, 5400000, high);
  assert.equal(state.campaign.quarter.number, 4);
  assert.equal(state.campaign.heat.finalThresholdUnlocked, true);
  assert.equal(state.campaign.heat.chaseActive, false);
  assert.equal(state.campaign.heat.adventurerAlerted, false);
});

test('DMs can begin and transition quarters manually', () => {
  const initial = createInitialState();
  const started = advanceQuarterManually(initial, low, 1000);
  assert.equal(started.campaign.quarter.number, 1);
  assert.equal(started.campaign.quarter.startedAt, 1000);
  const transitioned = advanceQuarterManually(started, high, 5000);
  assert.equal(transitioned.campaign.quarter.number, 2);
  assert.equal(transitioned.campaign.quarter.startedAt, 5000);
  assert.equal(transitioned.campaign.weather, 'blizzard');
});

test('Heat triggers require sequence and persist across quarter transitions', () => {
  let state = beginQuarter(createInitialState(), 1, low, 0);
  assert.throws(() => triggerHeat(state, 2), /not unlocked/);
  state = triggerHeat(state, 1);
  assert.equal(state.campaign.heat.triggered, 1);
  state = advanceQuarters(state, 1800000, high);
  assert.equal(state.campaign.heat.triggered, 1);
  state = triggerHeat(state, 2);
  assert.throws(() => triggerHeat(state, 3), /not unlocked/);
  state = advanceQuarters(state, 3600000, low);
  state = triggerHeat(state, 3);
  state = advanceQuarters(state, 5400000, high);
  assert.equal(state.campaign.heat.triggered, 3);
  assert.equal(state.campaign.heat.unlocked, 3);
});

test('Heat interactions are creative, cumulative, and limited to once per quarter', () => {
  let state = beginQuarter(createInitialState(), 1, low, 0);
  state = triggerHeat(state, 1);
  state = interactHeat(state, 'snowball-children');
  assert.equal(state.campaign.heat.interactionLog.length, 1);
  assert.throws(() => interactHeat(state, 'snowball-children'), /already been used/);
  state = advanceQuarters(state, 1800000, high);
  state = triggerHeat(state, 2);
  state = interactHeat(state, 'spud-guns');
  assert.deepEqual(state.campaign.inventory, ['Homemade spud gun']);
  state = interactHeat(state, 'patrols');
  assert.equal(state.campaign.pursuitLevel, 1);
  state = advanceQuarters(state, 3600000, low);
  state = interactHeat(state, 'spud-guns');
  assert.deepEqual(state.campaign.inventory, ['Homemade spud gun']);
  state = triggerHeat(state, 3);
  state = interactHeat(state, 'reindeer');
  assert.ok(state.campaign.inventory.includes('Borrowed reindeer'));
  state = interactHeat(state, 'fireworks');
  assert.equal(state.campaign.pursuitLevel, 0);
  assert.ok(state.campaign.heat.usedInteractions.includes(heatInteractionKey(state, 'fireworks')));
  assert.ok(state.campaign.heat.interactionLog.length >= 5);
});

test('Heat interactions are town-only and stop when the adventure completes', () => {
  let state = beginQuarter(createInitialState(), 1, low, 0);
  state = triggerHeat(state, 1);
  state = navigate(state, 'tavern');
  assert.throws(() => interactHeat(state, 'christmas-lights'), /town map/);
  state = navigate(state, 'town');
  state = advanceQuarters(state, 7200000, high);
  assert.throws(() => interactHeat(state, 'christmas-lights'), /complete/);
  assert.throws(() => triggerHeat(state, 2), /complete/);
});

test('household magic is hidden until square entry and supports take, use, and run wild', () => {
  const initial = createInitialState();
  assert.throws(() => takeMagicItem(initial), /Discover/);
  const holly = navigate(initial, 'holly-house');
  const item = getMapDefinition('holly-house').magicItem;
  const player = holly.maps['holly-house'].tokens.find((token) => token.kind === 'player');
  assert.equal(holly.campaign.magicItems['holly-house'].status, 'hidden');
  assert.throws(() => takeMagicItem(holly), /Discover/);
  const revealed = moveToken(holly, player.id, item.x, item.y);
  assert.equal(revealed.campaign.magicItems['holly-house'].status, 'revealed');
  assert.equal(revealed.maps['holly-house'].tokens.find((token) => token.id === 'holly-house-resident').sleeping, true);
  const taken = takeMagicItem(revealed);
  assert.equal(taken.campaign.magicItems['holly-house'].status, 'taken');
  assert.ok(taken.campaign.inventory.includes(item.name));
  const used = useMagicItem(taken);
  assert.equal(used.campaign.magicItems['holly-house'].status, 'used');
  assert.equal(used.campaign.magicItems['holly-house'].usedBy, 'party');
  assert.equal(used.campaign.pursuitLevel, 1);
  assert.equal(used.campaign.heat.interactionLog[0].conditionId, `magic:${item.id}`);
  assert.ok(used.campaign.heat.usedInteractions.includes('magic:holly-house'));
  assert.throws(() => useMagicItem(used), /not ready/);
  assert.deepEqual(normalizeState(JSON.parse(JSON.stringify(used))), used);
  const wild = useMagicItem(revealed, true);
  assert.equal(wild.campaign.magicItems['holly-house'].usedBy, 'wild');
  assert.equal(wild.campaign.pursuitLevel, 1);
  assert.match(wild.campaign.heat.interactionLog[0].text, /runs wild/);
  const store = navigate(initial, 'general-store');
  const storeItem = getMapDefinition('general-store').magicItem;
  const storePlayer = store.maps['general-store'].tokens.find((token) => token.kind === 'player');
  const storeRevealed = moveToken(store, storePlayer.id, storeItem.x, storeItem.y);
  const storeUsed = useMagicItem(takeMagicItem(storeRevealed));
  assert.deepEqual(storeUsed.campaign.inventory, ['Cupboard of Holding']);
});

test('household magic remains used across quarters and resets with the campaign clock', () => {
  let state = beginQuarter(navigate(createInitialState(), 'holly-house'), 1, low, 0);
  const item = getMapDefinition('holly-house').magicItem;
  const player = state.maps['holly-house'].tokens.find((token) => token.kind === 'player');
  state = moveToken(state, player.id, item.x, item.y);
  state = useMagicItem(takeMagicItem(state));
  state = advanceQuarterManually(state, high, 1000);
  assert.equal(state.campaign.quarter.number, 2);
  assert.equal(state.campaign.magicItems['holly-house'].status, 'used');
  assert.throws(() => useMagicItem(state), /not ready/);
  const reset = resetQuarters(state);
  assert.equal(reset.campaign.magicItems['holly-house'].status, 'hidden');
  assert.deepEqual(reset.campaign.heat.usedInteractions, []);
  const revealed = moveToken(reset, player.id, item.x, item.y);
  assert.equal(revealed.campaign.magicItems['holly-house'].status, 'revealed');
  assert.doesNotThrow(() => takeMagicItem(revealed));
});

test('household magic stops when the adventure is complete', () => {
  let state = beginQuarter(navigate(createInitialState(), 'holly-house'), 1, low, 0);
  const item = getMapDefinition('holly-house').magicItem;
  const player = state.maps['holly-house'].tokens.find((token) => token.kind === 'player');
  state = moveToken(state, player.id, item.x, item.y);
  state = takeMagicItem(state);
  state = advanceQuarters(state, 7200000, high);
  assert.equal(state.campaign.quarter.completed, true);
  assert.throws(() => useMagicItem(state), /complete/);
});

test('Quarter 4 lowers pursuit threshold without auto-alerting and chase stays in town', () => {
  let state = beginQuarter(createInitialState(), 1, low, 0);
  state = adjustPursuit(state, 2);
  state = navigate(state, 'tavern');
  state = advanceQuarters(state, 5400000, high);
  assert.equal(state.campaign.quarter.number, 4);
  assert.equal(pursuitThreshold(state), 5);
  assert.equal(state.campaign.heat.chaseActive, false);
  assert.equal(state.currentMapId, 'tavern');
  state = adjustPursuit(state, 1);
  assert.equal(state.campaign.pursuitLevel, 5);
  assert.equal(state.campaign.heat.chaseActive, true);
  assert.equal(state.campaign.heat.adventurerAlerted, true);
  assert.equal(state.currentMapId, 'town');
  assert.throws(() => navigate(state, 'tavern'), /must take place through town/);
  const resolved = resolvePursuit(state);
  assert.equal(resolved.campaign.pursuitLevel, 3);
  assert.equal(resolved.campaign.heat.chaseActive, false);
  assert.equal(navigate(resolved, 'tavern').currentMapId, 'tavern');
});

test('manual final pursuit requires the lowered threshold', () => {
  let state = beginQuarter(createInitialState(), 1, low, 0);
  state = advanceQuarters(state, 5400000, high);
  assert.throws(() => triggerFinalPursuit(state), /threshold is 5/);
  const ready = {
    ...state,
    campaign: { ...state.campaign, pursuitLevel: 5 },
  };
  const chasing = triggerFinalPursuit(ready);
  assert.equal(chasing.campaign.heat.chaseActive, true);
  assert.equal(chasing.currentMapId, 'town');
  assert.equal(triggerFinalPursuit(chasing), chasing);
});

test('Elyn keeps her existing one-level confrontation reduction', () => {
  let state = setAdventurer(createInitialState(), 'elyn');
  state = beginQuarter(state, 1, low, 0);
  state = advanceQuarters(state, 5400000, high);
  assert.equal(pursuitThreshold(state), 4);
  const ready = { ...state, campaign: { ...state.campaign, pursuitLevel: 4 } };
  const chasing = triggerFinalPursuit(ready);
  const resolved = resolvePursuit(chasing);
  assert.equal(resolved.campaign.pursuitLevel, 3);
});

test('Urges roll every five minutes and unfulfilled rolls accumulate penalties', () => {
  let state = beginQuarter(createInitialState(), 1, low, 0);
  state = advanceUrge(state, 300000, low);
  assert.equal(state.campaign.urge.current.roll, 1);
  assert.equal(state.campaign.urge.penalty, 0);
  assert.equal(state.campaign.urge.nextRollAt, 600000);
  state = advanceUrge(state, 600000, high);
  assert.equal(state.campaign.urge.current.roll, 6);
  assert.equal(state.campaign.urge.penalty, 1);
  state = advanceUrge(state, 900000, low);
  assert.equal(state.campaign.urge.current.roll, 1);
  assert.equal(state.campaign.urge.penalty, 2);
  assert.equal(urgeNextRemaining(state.campaign.urge, 900000), 300);
  state = satisfyUrge(state, 900000);
  assert.equal(state.campaign.urge.penalty, 0);
  assert.equal(state.campaign.urge.current.fulfilled, true);
  state = advanceUrge(state, 1200000, high);
  assert.equal(state.campaign.urge.penalty, 0);
  assert.equal(state.campaign.urge.current.roll, 6);
});

test('marking an Urge unfulfilled applies its penalty only once', () => {
  let state = beginQuarter(createInitialState(), 1, low, 0);
  state = advanceUrge(state, 300000, low);
  state = missUrge(state);
  assert.equal(state.campaign.urge.penalty, 1);
  assert.equal(state.campaign.urge.current.missed, true);
  assert.equal(missUrge(state), state);
  state = advanceUrge(state, 600000, high);
  assert.equal(state.campaign.urge.penalty, 1);
  state = satisfyUrge(state, 600000);
  assert.equal(state.campaign.urge.penalty, 0);
});

test('Urge rolls stop when the two-hour adventure completes', () => {
  let state = beginQuarter(createInitialState(), 1, low, 0);
  state = advanceQuarters(state, 7200000, high);
  assert.equal(state.campaign.quarter.completed, true);
  assert.equal(advanceUrge(state, 9999999, low), state);
  assert.throws(() => missUrge(state), /complete/);
});

test('version 2 saves gain new mechanics without losing campaign progress', () => {
  const current = createInitialState();
  const version2 = {
    ...current,
    version: 2,
    maps: {},
    campaign: {
      ...current.campaign,
      weather: 'blizzard',
      pursuitLevel: 7,
      forcedOutcome: 'failure',
      quarter: undefined,
      heat: undefined,
      urge: undefined,
      inventory: undefined,
    },
    countdown: { durationSeconds: 10800, remainingSeconds: 10800, running: false, startedAt: null, label: '3 hours', effect: 'failure' },
  };
  const migrated = normalizeState(version2);
  assert.equal(migrated.version, 5);
  assert.equal(migrated.campaign.weather, 'blizzard');
  assert.equal(migrated.campaign.pursuitLevel, 7);
  assert.equal(migrated.campaign.forcedOutcome, null);
  assert.equal(migrated.campaign.quarter.number, 1);
  assert.equal(migrated.campaign.heat.unlocked, 1);
  assert.equal(migrated.campaign.heat.triggered, 0);
  assert.equal(migrated.campaign.urge.nextRollAt, null);
  assert.equal(migrated.countdown.durationSeconds, 300);
});

test('normalization forces an active final chase back to town', () => {
  const state = createInitialState();
  const chasing = {
    ...state,
    currentMapId: 'tavern',
    campaign: {
      ...state.campaign,
      heat: { ...state.campaign.heat, chaseActive: true, adventurerAlerted: true },
    },
  };
  assert.equal(normalizeState(chasing).currentMapId, 'town');
});
