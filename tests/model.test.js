import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  ADVENTURERS,
  GOBLINS,
  GOBLIN_URGES,
  HEAT_CONDITIONS,
  INITIAL_GOBLIN_IDS,
  LOCATION_COZIES,
  LOCATION_WORLD_DESCRIPTIONS,
  MAPS,
  MAP_DIMENSIONS,
  ORDINARY_COZIES,
  PDF_CREATURES,
  REQUIRED_COZIES,
  ROOM_WORLD_DESCRIPTIONS,
  SANTA,
  SPECIAL_COZY_OPTIONS,
  WAKE_CHECK_MODIFIER,
  WEAPON_CATEGORIES,
  getAdventurer,
  getMapDefinition,
  getWeaponCategory,
} from '../src/data.js';
import { renderRoomArt } from '../src/room-images.js';
import {
  addCampaignCharacter,
  addToken,
  STATE_VERSION,
  adjustHeatScale,
  adjustHp,
  adjustPursuit,
  attemptEntry,
  advanceQuarterManually,
  advanceQuarters,
  advanceUrge,
  allCellKeys,
  beginQuarter,
  cellKey,
  collectCozy,
  cozyOutcome,
  createInitialState,
  heatInteractionKey,
  heatTriggerThreshold,
  interactHeat,
  locationStealthDc,
  missUrge,
  moveToken,
  navigate,
  normalizeState,
  pursuitThreshold,
  quarterRemaining,
  recordEntryRoll,
  removeToken,
  resolvePursuit,
  resetLocationGeneration,
  resetQuarters,
  restartQuarter,
  rollCozyDiscovery,
  rollGubbin,
  rollLocation,
  rollSpecialCozies,
  rollSpecialEvent,
  rollStealthCheck,
  rollWeaponAttack,
  rollWeather,
  setAdventurer,
  setAllFog,
  setCozyPoints,
  setCozyRequired,
  setScoringMode,
  setCombatOutcome,
  setDmMode,
  setDoor,
  setFogCell,
  setRoomLock,
  setSpecialCozy,
  setTokenSleep,
  setWeather,
  satisfyUrge,
  streamlinedCozyProgress,
  triggerFinalPursuit,
  triggerHeat,
  urgeNextRemaining,
  updateLocation,
  updateLocationWorld,
  updateTokenDetails,
} from '../src/model.js';

const high = () => 0.999999;
const low = () => 0;
const randomSequence = (...values) => {
  let index = 0;
  return () => values[Math.min(index++, values.length - 1)];
};
const onBed = (map, token) => map.features.some((feature) => feature.type === 'rect'
  && /bed/i.test(feature.label)
  && token.x >= feature.x && token.x < feature.x + feature.width
  && token.y >= feature.y && token.y < feature.y + feature.height);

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

test('starting lineup uses four named goblins, three outdoor NPCs, and sleeping indoor humans on beds', () => {
  for (const map of MAPS) {
    const players = map.tokens.filter((token) => token.kind === 'player');
    assert.deepEqual(players.map((token) => token.templateId), INITIAL_GOBLIN_IDS, map.id);
    assert.equal(players.some((token) => ['sneako', 'worm'].includes(token.templateId)), false, map.id);
    const occupied = new Set();
    for (const token of map.tokens) {
      const key = cellKey(token.x, token.y);
      assert.equal(occupied.has(key), false, `${map.id}/${token.id}`);
      occupied.add(key);
    }
    if (!map.parent) continue;
    const humans = map.tokens.filter((token) => token.templateId === 'villager');
    assert.ok(humans.length > 0 || ['general-store', 'stable'].includes(map.id), map.id);
    for (const human of humans) {
      assert.equal(human.sleeping, true, `${map.id}/${human.id}`);
      assert.equal(onBed(map, human), true, `${map.id}/${human.id}`);
    }
  }
  const town = getMapDefinition('town');
  assert.equal(town.tokens.filter((token) => token.kind !== 'player').length, 3);
  assert.deepEqual(town.tokens.filter((token) => token.kind !== 'player').map((token) => token.id), [
    'town-cat-ash', 'town-villager-watch', 'town-mastiff-stray',
  ]);
  const placed = addCampaignCharacter(createInitialState(), 'sneako');
  assert.equal(placed.token.templateId, 'sneako');
  const worm = addCampaignCharacter(createInitialState(), 'worm');
  assert.equal(worm.token.templateId, 'worm');
});

test('DM workflow sits under the map and optional campaign tools start collapsed', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const requiredIds = [
    'location-list', 'map-container', 'selected-panel', 'token-list', 'character-templates',
    'quarter-panel', 'pursuit-panel', 'heat-panel', 'campaign-tools', 'campaign-panel', 'urge-panel',
    'entry-panel', 'location-world-panel', 'reset-everything', 'open-display', 'view-toggle',
  ];
  for (const id of requiredIds) assert.ok(html.includes(`id="${id}"`), id);
  const map = html.indexOf('id="map-frame"');
  const workbench = html.indexOf('class="workbench');
  const deck = html.indexOf('class="campaign-deck');
  const tools = html.indexOf('class="tools-deck');
  assert.ok(map < workbench && workbench < deck && deck < tools);
  const workbenchHtml = html.slice(workbench, deck);
  assert.ok(workbenchHtml.indexOf('id="entry-panel"') < workbenchHtml.indexOf('id="location-world-panel"'));
  const deckHtml = html.slice(deck, tools);
  const quarter = deckHtml.indexOf('id="quarter-panel"');
  const pursuit = deckHtml.indexOf('id="pursuit-panel"');
  const heat = deckHtml.indexOf('id="heat-panel"');
  assert.ok(quarter < pursuit && pursuit < heat);
  const toolsTag = html.match(/<details class="tools-deck dm-only" id="campaign-tools"[^>]*>/)?.[0];
  assert.ok(toolsTag);
  assert.doesNotMatch(toolsTag, /\sopen(?:\s|=|>)/);
  assert.ok(html.includes('class="tools-deck-content"'));
  assert.equal(html.includes('countdown-card'), false);
  assert.equal(html.includes('timer-card'), false);
  assert.equal(html.includes('Real-time pressure'), false);
  assert.equal(html.includes('Session elapsed'), false);
  assert.equal(html.includes('id="location-panel"'), false);
  assert.equal(html.includes('location-rules-section'), false);
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /"left table right"\s*"work work work"\s*"deck deck deck"\s*"tools tools tools"/s);
  assert.match(css, /\.tools-deck-summary-copy strong\s*\{[^}]*font-size: 21px;/s);
  assert.match(css, /\.tools-deck \.rules-note,\s*\.tools-deck \.urge-current\s*\{[^}]*font-size: 13px;/s);
  assert.match(css, /\.quarter-time\s*\{[^}]*font-size: 43px;/s);
  assert.match(css, /\.heat-level-grid\s*\{[^}]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/s);
});

test('module headings carry concise DM table guidance and combat map styling', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.equal((html.match(/class="module-guide(?: [^"]*)?"/g) ?? []).length, 6);
  for (const guide of [
    'Choose where the goblins go next',
    'Select a creature to move it',
    'Introduce a campaign character',
    'Set the weather, track the cozy shopping list',
  ]) assert.ok(html.includes(guide), guide);
  for (const guide of [
    'Select a goblin and click a square to move',
    'Run the next 30 minutes',
    'Track how close the adventurer',
    'Make the town react',
    'Every five minutes, describe the urge',
    'Choose a building, generate its PDF DCs',
    'Use this as your room reference',
    'Tick off items as the goblins collect them',
    'Use this as the creature’s combat reference',
  ]) assert.ok(app.includes(guide), guide);
  assert.match(css, /\.module-guide\s*\{[^}]*font-size: 11px;/s);
  assert.match(css, /\.inspector-hp-segments\s*\{[^}]*grid-template-columns: repeat\(20, minmax\(0, 1fr\)\);/s);
  assert.match(css, /\.heat-terrain-layer,/);
  assert.match(css, /\.heat-art-beam\s*\{/);
});

test('quick start and view-mode controls preserve Heat and 2×2 trap guidance', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  for (const id of ['view-mode-toggle', 'quick-start-open', 'quick-start-dialog', 'quick-start-close']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.match(html, /One-page DM reference/);
  assert.match(html, /id="weapon-guide-content"/);
  assert.match(html, /Roll attack d20; hits calculate and apply nonlethal damage/);
  assert.match(html, /At 0 HP, the DM chooses K\/O or fled for any creature, including NPCs—nothing is automatic/);
  assert.match(html, /Nonlethal weapon guide · pillows, pans, rope, apples &amp; more/);
  assert.match(html, /Heat thresholds · scale resets each quarter; triggered conditions remain/);
  assert.match(html, /<tr><td>2<\/td><td>6 if not active<\/td><td>9<\/td><td>—<\/td><\/tr>/);
  assert.match(html, /<tr><td>3<\/td><td>3<\/td><td>6<\/td><td>9<\/td><\/tr>/);
  assert.match(html, /<tr><td>4<\/td><td>2<\/td><td>4<\/td><td>6<\/td><\/tr>/);
  assert.match(html, /DM trap overlays cover at most 2 × 2 squares/);
  assert.match(css, /body\.streamlined-mode \.full-mode-only\s*\{[^}]*display: none !important;/s);
  assert.match(css, /\.quick-start-grid\s*\{[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/s);
});

test('weapon categories cover household objects with fixed nonlethal attack stats', () => {
  assert.equal(WEAPON_CATEGORIES.length, 7);
  assert.equal(new Set(WEAPON_CATEGORIES.map((category) => category.id)).size, WEAPON_CATEGORIES.length);
  for (const category of WEAPON_CATEGORIES) {
    assert.ok(Number.isInteger(category.attack), category.id);
    assert.match(category.damage, /^(?:\d+d\d+|0)$/, category.id);
    assert.ok(category.examples.length > 20, category.id);
    assert.match(category.effect, /nonlethal|no hp damage/i, category.id);
    assert.equal(getWeaponCategory(category.id), category);
  }
  const examples = WEAPON_CATEGORIES.map((category) => category.examples.toLowerCase()).join(' ');
  for (const example of ['pillows', 'frying pans', 'rope', 'apples']) assert.match(examples, new RegExp(example));
  assert.equal(getWeaponCategory('missing').id, 'natural');
});

test('every initial and generated villager has a known weapon and legacy tokens keep their state', () => {
  const checkVillagers = (tokens, label) => {
    const villagers = tokens.filter((token) => token.templateId === 'villager');
    for (const token of villagers) {
      const category = getWeaponCategory(token.weaponId);
      assert.ok(WEAPON_CATEGORIES.includes(category), `${label}/${token.id}`);
      assert.ok(token.weaponName.length > 0, `${label}/${token.id}`);
      assert.ok(Number.isInteger(category.attack), `${label}/${token.id}`);
      assert.match(category.damage, /^(?:\d+d\d+|0)$/, `${label}/${token.id}`);
    }
    return villagers.length;
  };
  const initial = createInitialState();
  const initialTokens = Object.values(initial.maps).flatMap((map) => map.tokens);
  assert.ok(checkVillagers(initialTokens, 'initial') > 0);
  for (const token of initialTokens) {
    assert.ok(WEAPON_CATEGORIES.includes(getWeaponCategory(token.weaponId)), token.id);
    assert.ok(token.weaponName.length > 0, token.id);
    assert.equal(token.combatOutcome, null, token.id);
  }
  for (const map of MAPS.filter((candidate) => candidate.parent)) {
    const generated = rollLocation(createInitialState(), map.id, low);
    const count = checkVillagers(generated.maps[map.id].tokens, map.id);
    if (map.id === 'general-store') assert.equal(count, 0, map.id);
    else assert.ok(count > 0, map.id);
  }
  const legacy = createInitialState();
  const expectedWatchmanWeapon = {
    weaponId: legacy.maps.town.tokens.find((token) => token.id === 'town-villager-watch').weaponId,
    weaponName: legacy.maps.town.tokens.find((token) => token.id === 'town-villager-watch').weaponName,
  };
  const snapshot = Object.values(legacy.maps).flatMap((map) => map.tokens).map(({ id, x, y, hp, maxHp, sleeping, notes }) => ({ id, x, y, hp, maxHp, sleeping, notes }));
  for (const map of Object.values(legacy.maps)) {
    for (const token of map.tokens) {
      delete token.weaponId;
      delete token.weaponName;
      delete token.combatOutcome;
    }
  }
  const normalized = normalizeState(legacy);
  const normalizedSnapshot = Object.values(normalized.maps).flatMap((map) => map.tokens).map(({ id, x, y, hp, maxHp, sleeping, notes }) => ({ id, x, y, hp, maxHp, sleeping, notes }));
  assert.deepEqual(normalizedSnapshot, snapshot);
  const watchman = normalized.maps.town.tokens.find((token) => token.id === 'town-villager-watch');
  assert.deepEqual({ weaponId: watchman.weaponId, weaponName: watchman.weaponName }, expectedWatchmanWeapon);
  assert.deepEqual(normalizeState(normalized), normalized);
});

test('hidden fog is nearly opaque in both DM and player views', () => {
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(app, /fill="#03060a" fill-opacity="\.94"/);
  assert.match(app, /stroke-opacity="\.08"/);
  assert.doesNotMatch(app, /fill-opacity="\.74"/);
  assert.match(css, /\.fog-cell\.player-fog\s*\{[^}]*fill: #03060a;[^}]*fill-opacity: 0\.995;/s);
  assert.match(css, /\.fog-cell\.dm-fog\s*\{[^}]*fill: url\(#fog-pattern\);[^}]*stroke: rgba\(111, 159, 146, 0\.12\);/s);
});

test('top-bar reset and compact scrolling roster are present', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const header = html.slice(html.indexOf('<header class="topbar'), html.indexOf('<main class="workspace"'));
  assert.ok(header.includes('id="reset-everything"'));
  assert.ok(header.indexOf('id="reset-everything"') < header.indexOf('id="open-display"'));
  assert.equal(html.includes('id="reset-session"'), false);
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const rosterStart = css.indexOf('.token-list {\n  max-height: min(38vh, 340px)');
  assert.ok(rosterStart >= 0);
  const roster = css.slice(rosterStart);
  assert.ok(roster.includes('max-height: min(38vh, 340px)'));
  assert.ok(roster.includes('overflow-y: auto'));
  assert.ok(roster.includes('overscroll-behavior: contain'));
  assert.ok(roster.includes('scrollbar-gutter: stable'));
  assert.match(roster, /\.token-row\s*\{\s*flex: 0 0 auto;/);
  assert.match(roster, /\.token-list \.roster-token\s*\{[^}]*width: 26px;[^}]*height: 26px;/s);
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

test('interiors include furniture, cozy storage, one magic item, and Chapter 2 baseline creatures', () => {
  for (const map of MAPS.filter((item) => item.parent)) {
    assert.ok(map.magicItem, map.id);
    assert.ok(map.furniture.length >= 4, map.id);
    assert.ok(map.rugs.length >= 1, map.id);
    assert.ok(map.furniture.some((item) => /cupboard|press|pantry|drawers|wardrobe/i.test(item.label)), map.id);
    assert.ok(map.furniture.some((item) => /cozy|basket|blanket|pillow|linen/i.test(item.label)), map.id);
    assert.ok(map.tokens.some((token) => token.role === 'resident' || token.role === 'ambient'), map.id);
    if (map.buildingType === 'house') assert.equal(map.tokens.filter((token) => token.role === 'resident').length, 2, map.id);
    const occupied = new Set(map.tokens.map((token) => cellKey(token.x, token.y)));
    const doors = new Set(map.doorRooms.map((room) => cellKey(room.door.x, room.door.y)));
    const point = map.magicItem;
    const key = cellKey(point.x, point.y);
    assert.ok(Number.isInteger(point.x) && Number.isInteger(point.y), key);
    assert.ok(point.x >= 0 && point.x < map.grid.columns && point.y >= 0 && point.y < map.grid.rows, key);
    assert.ok(point.name && point.symbol && point.art && point.result, point.id);
    assert.deepEqual(Object.keys(point).sort(), ['art', 'id', 'name', 'result', 'symbol', 'x', 'y']);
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

test('cats and other PDF creatures remain mostly inside with only a few outdoors', () => {
  const town = getMapDefinition('town');
  assert.equal(town.tokens.filter((token) => token.templateId === 'cat').length, 1);
  assert.equal(town.tokens.filter((token) => token.kind !== 'player').length, 3);
  for (const map of MAPS.filter((item) => item.parent)) {
    assert.ok(map.tokens.some((token) => token.templateId === 'cat'), map.id);
  }
  const creatures = MAPS.flatMap((map) => map.tokens);
  assert.ok(creatures.filter((token) => token.templateId === 'cat').length >= 12);
  assert.ok(creatures.filter((token) => ['mastiff', 'bodacious', 'villager'].includes(token.templateId)).length >= 8);
  const indoorNpcs = MAPS.filter((map) => map.parent).flatMap((map) => map.tokens).filter((token) => token.kind !== 'player').length;
  assert.ok(indoorNpcs > 3 * 5);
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
  assert.equal(state.version, STATE_VERSION);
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

test('movement and generic wake checks never wake residents without DM discretion', () => {
  const state = navigate(createInitialState(), 'holly-house');
  const opened = setDoor(state, 'bedroom', true);
  const moved = moveToken(opened, 'holly-house-stubtoe', 0, 1);
  const residentId = 'holly-house-resident';
  assert.equal(moved.maps['holly-house'].tokens.find((token) => token.id === residentId).sleeping, true);
  assert.equal(locationStealthDc(moved, 'holly-house'), 12);
  const failed = rollStealthCheck(moved, residentId, low);
  const failedCheck = failed.campaign.locations['holly-house'].lastStealthCheck;
  assert.equal(failedCheck.success, false);
  assert.equal(failedCheck.roll, 1);
  assert.equal(failedCheck.modifier, WAKE_CHECK_MODIFIER);
  assert.equal(failedCheck.total, 1 + WAKE_CHECK_MODIFIER);
  assert.equal(failedCheck.dc, 12);
  assert.equal('actorId' in failedCheck, false);
  assert.equal('actorName' in failedCheck, false);
  assert.equal(failed.maps['holly-house'].tokens.find((token) => token.id === residentId).sleeping, true);
  const succeeded = rollStealthCheck(failed, residentId, high);
  assert.equal(succeeded.campaign.locations['holly-house'].lastStealthCheck.success, true);
  assert.equal(succeeded.maps['holly-house'].tokens.find((token) => token.id === residentId).sleeping, true);
  assert.equal(normalizeState(succeeded).campaign.locations['holly-house'].lastStealthCheck.success, true);
  const awake = setTokenSleep(succeeded, residentId, false);
  assert.equal(awake.maps['holly-house'].tokens.find((token) => token.id === residentId).sleeping, false);
  assert.throws(() => rollStealthCheck(awake, residentId, high), /already awake/);
});

test('world cards can run off-map generic wake checks without a goblin or navigation', () => {
  const state = createInitialState();
  const residentId = 'holly-house-resident';
  const checked = rollStealthCheck(state, residentId, high, 'holly-house');
  const check = checked.campaign.locations['holly-house'].lastStealthCheck;
  assert.equal(checked.currentMapId, 'town');
  assert.equal(check.residentId, residentId);
  assert.equal(check.roll, 20);
  assert.equal(check.modifier, WAKE_CHECK_MODIFIER);
  assert.equal(check.dc, 12);
  assert.equal(check.success, true);
  assert.equal('actorId' in check, false);
  assert.equal(checked.maps['holly-house'].tokens.find((token) => token.id === residentId).sleeping, true);
  const awake = setTokenSleep(checked, residentId, false, 'holly-house');
  assert.equal(awake.currentMapId, 'town');
  assert.equal(awake.maps['holly-house'].tokens.find((token) => token.id === residentId).sleeping, false);
  assert.throws(() => rollStealthCheck(state, 'town-villager-watch', low, 'town'), /inside buildings/);
});

test('generic wake-check odds average roughly one failure in three and old actor labels are removed', () => {
  assert.equal(WAKE_CHECK_MODIFIER, 6);
  let failures = 0;
  for (let residents = 1; residents <= 6; residents += 1) {
    for (let roll = 1; roll <= 20; roll += 1) {
      if (roll + WAKE_CHECK_MODIFIER < 10 + residents) failures += 1;
    }
  }
  assert.equal(failures, 39);
  assert.equal(failures / 120, 0.325);
  const legacy = createInitialState();
  legacy.campaign.locations['holly-house'].lastStealthCheck = {
    actorId: 'town-sweet-baboo', actorName: 'Sweet Baboo', residentId: 'holly-house-resident', residentName: 'Resident',
    roll: 10, modifier: 5, total: 15, dc: 12, success: true,
  };
  const check = normalizeState(legacy).campaign.locations['holly-house'].lastStealthCheck;
  assert.equal(check.residentId, 'holly-house-resident');
  assert.equal(check.modifier, 5);
  assert.equal(check.total, 15);
  assert.equal(check.success, true);
  assert.equal('actorId' in check, false);
  assert.equal('actorName' in check, false);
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
  assert.equal(damaged.maps.town.tokens.find((token) => token.id === 'town-stubtoe').combatOutcome, null);
  const healed = adjustHp(damaged, 'town-stubtoe', 99);
  assert.equal(healed.maps.town.tokens.find((token) => token.id === 'town-stubtoe').hp, 10);
  assert.equal(healed.maps.town.tokens.find((token) => token.id === 'town-stubtoe').combatOutcome, null);
  const villagerZero = adjustHp(state, 'town-villager-watch', -99);
  assert.equal(villagerZero.maps.town.tokens.find((token) => token.id === 'town-villager-watch').combatOutcome, null);
  const villagerKo = setCombatOutcome(villagerZero, 'town-villager-watch', 'ko');
  assert.equal(villagerKo.maps.town.tokens.find((token) => token.id === 'town-villager-watch').combatOutcome, 'ko');
  const villagerHealed = adjustHp(villagerKo, 'town-villager-watch', 1);
  assert.equal(villagerHealed.maps.town.tokens.find((token) => token.id === 'town-villager-watch').combatOutcome, null);
  assert.throws(() => setCombatOutcome(state, 'town-stubtoe', 'ko'), /0 HP/);
  assert.throws(() => setCombatOutcome(villagerZero, 'town-villager-watch', 'dead'), /K\/O or fled/);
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

test('dashboard attack mechanics calculate every weapon category and leave 0-HP outcomes to the DM', () => {
  const base = createInitialState();
  const attackerId = 'town-stubtoe';
  const targetId = 'town-villager-watch';
  const edited = updateTokenDetails(base, attackerId, { weaponId: 'heavy-improvised' });
  assert.equal(edited.maps.town.tokens.find((token) => token.id === attackerId).weaponName, 'Heavy improvised');
  const named = updateTokenDetails(edited, attackerId, { weaponName: 'Frying pan' });
  assert.equal(named.maps.town.tokens.find((token) => token.id === attackerId).weaponName, 'Frying pan');
  assert.throws(() => updateTokenDetails(base, attackerId, { weaponId: 'missing' }), /weapon category does not exist/);
  assert.throws(() => updateTokenDetails(base, attackerId, { weaponName: '' }), /between 1 and 80/);
  for (const category of WEAPON_CATEGORIES) {
    const armed = updateTokenDetails(base, attackerId, { weaponId: category.id, weaponName: category.name });
    const { state: next, result } = rollWeaponAttack(armed, attackerId, targetId, high);
    assert.equal(result.attackRoll, 20, category.id);
    assert.equal(result.attackModifier, category.attack, category.id);
    assert.equal(result.attackTotal, 20 + category.attack, category.id);
    assert.equal(result.targetAc, 12, category.id);
    assert.equal(result.hit, true, category.id);
    if (category.damage === '0') {
      assert.equal(result.damage, 0, category.id);
      assert.deepEqual(result.damageRolls, [], category.id);
      assert.equal(next, armed, category.id);
      assert.match(result.effect, /restrained/, category.id);
    } else {
      const sides = Number(category.damage.split('d')[1]);
      assert.deepEqual(result.damageRolls, [sides], category.id);
      assert.equal(result.damage, sides, category.id);
      assert.equal(result.hpBefore, 11, category.id);
      assert.equal(result.hpAfter, 11 - sides, category.id);
      assert.equal(result.hpLost, sides, category.id);
      assert.equal(next.maps.town.tokens.find((token) => token.id === targetId).hp, 11 - sides, category.id);
    }
  }
  const miss = rollWeaponAttack(named, attackerId, targetId, low);
  assert.equal(miss.result.hit, false);
  assert.equal(miss.result.attackTotal, 4);
  assert.equal(miss.result.damage, 0);
  assert.deepEqual(miss.result.damageRolls, []);
  assert.equal(miss.state, named);
  const zeroBase = adjustHp(named, targetId, -10);
  const zero = rollWeaponAttack(zeroBase, attackerId, targetId, high);
  assert.equal(zero.result.damage, 6);
  assert.equal(zero.result.hpBefore, 1);
  assert.equal(zero.result.hpAfter, 0);
  assert.equal(zero.result.hpLost, 1);
  assert.equal(zero.result.combatOutcome, null);
  assert.equal(zero.state.maps.town.tokens.find((token) => token.id === targetId).combatOutcome, null);
  const npcKo = setCombatOutcome(zero.state, targetId, 'ko');
  assert.equal(npcKo.maps.town.tokens.find((token) => token.id === targetId).combatOutcome, 'ko');
  assert.throws(() => rollWeaponAttack(named, attackerId, attackerId, high), /different target/);
  const noAc = addToken(named, { name: 'No AC', kind: 'npc', maxHp: 5 });
  assert.throws(() => rollWeaponAttack(noAc.state, attackerId, noAc.token.id, high), /known AC/);
  const unconscious = adjustHp(named, attackerId, -99);
  assert.throws(() => rollWeaponAttack(unconscious, attackerId, targetId, high), /attacker is already out of combat/);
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

test('house generation uses 2d10 + 2, 1d6 residents, and defense-die awakening', () => {
  const initial = createInitialState();
  const highRoll = rollLocation(initial, 'holly-house', high);
  const highLocation = highRoll.campaign.locations['holly-house'];
  assert.equal(highRoll.currentMapId, 'town');
  assert.equal(highRoll.maps.town.tokens.length, initial.maps.town.tokens.length);
  assert.equal(highLocation.defenseDc, 22);
  assert.deepEqual(highLocation.defenseRolls, [10, 10]);
  assert.equal(highLocation.residents, 6);
  assert.equal(highLocation.unlocked, false);
  assert.match(highLocation.generatedInventory, /3 blankets · 6 pillows/);
  const highResidents = highRoll.maps['holly-house'].tokens.filter((token) => token.role === 'resident');
  assert.equal(highResidents.length, 6);
  assert.ok(highResidents.every((token) => token.sleeping));
  assert.ok(highResidents.every((token) => onBed(getMapDefinition('holly-house'), token)));
  const lowRoll = rollLocation(initial, 'holly-house', low);
  const lowLocation = lowRoll.campaign.locations['holly-house'];
  assert.equal(lowLocation.defenseDc, 4);
  assert.equal(lowLocation.residents, 1);
  assert.equal(lowLocation.unlocked, true);
  assert.equal(lowRoll.maps['holly-house'].tokens.find((token) => token.role === 'resident').sleeping, false);
  const oneRoll = rollLocation(initial, 'holly-house', randomSequence(0, high(), high()));
  assert.equal(oneRoll.campaign.locations['holly-house'].defenseDc, 13);
  assert.equal(oneRoll.campaign.locations['holly-house'].unlocked, false);
  assert.ok(oneRoll.maps['holly-house'].tokens.filter((token) => token.role === 'resident').every((token) => !token.sleeping));
  assert.throws(() => rollLocation(highRoll, 'holly-house', low), /already been rolled/);
  assert.throws(() => rollLocation(initial, 'town'), /rollable rules/);
});

test('generated sleeping villagers use open bed squares in every house', () => {
  for (const map of MAPS.filter((candidate) => candidate.buildingType === 'house')) {
    const state = rollLocation(createInitialState(), map.id, high);
    const residents = state.maps[map.id].tokens.filter((token) => token.role === 'resident');
    assert.equal(residents.length, 6, map.id);
    for (const resident of residents) {
      assert.equal(resident.sleeping, true, `${map.id}/${resident.id}`);
      assert.equal(onBed(map, resident), true, `${map.id}/${resident.id}`);
    }
  }
});

test('tavern generation rolls patrons, occupied guest rooms, and separate room defenses', () => {
  let state = navigate(createInitialState(), 'tavern');
  state = setRoomLock(state, 'guest-1', true);
  state = setDoor(state, 'guest-1', true);
  state = setRoomLock(state, 'guest-2', true);
  state = setDoor(state, 'guest-2', true);
  const rolled = rollLocation(state, 'tavern', randomSequence(
    0, 0,
    0, 0,
    0,
    high(), high(), high(),
    0, 0,
    high(), high(),
    0.1, 0.2,
    0.5, 0.5,
    0.4, 0.4,
  ));
  const location = rolled.campaign.locations.tavern;
  assert.equal(location.defenseDc, 4);
  assert.equal(location.unlocked, true);
  assert.equal(location.residents, 4);
  assert.equal(location.guestRoomsOccupied, 1);
  assert.deepEqual(Object.fromEntries(Object.entries(location.roomLocks).map(([id, lock]) => [id, { dc: lock.dc, unlocked: lock.unlocked }])), {
    'guest-1': { dc: 4, unlocked: true },
    'guest-2': { dc: 22, unlocked: false },
    'guest-3': { dc: 7, unlocked: true },
    'guest-4': { dc: 14, unlocked: false },
    'owners-room': { dc: 12, unlocked: false },
  });
  assert.equal(rolled.maps.tavern.doors['guest-1'], true);
  assert.equal(rolled.maps.tavern.doors['guest-2'], false);
  const residents = rolled.maps.tavern.tokens.filter((token) => token.role === 'resident');
  assert.equal(residents.length, 4);
  assert.equal(residents.filter((token) => /Taproom patron/.test(token.name)).length, 2);
  assert.equal(residents.filter((token) => /Sleeping guest/.test(token.name) && token.sleeping).length, 1);
  assert.ok(residents.filter((token) => /Sleeping guest/.test(token.name) && token.sleeping).every((token) => onBed(getMapDefinition('tavern'), token)));
  assert.equal(residents.find((token) => token.name === 'Barman').sleeping, false);
  const highRoll = rollLocation(navigate(createInitialState(), 'tavern'), 'tavern', high);
  assert.equal(highRoll.campaign.locations.tavern.residents, 13);
  assert.equal(highRoll.campaign.locations.tavern.guestRoomsOccupied, 4);
  assert.equal(highRoll.maps.tavern.tokens.filter((token) => token.role === 'resident' && token.sleeping).length, 4);
  assert.ok(Object.values(highRoll.campaign.locations.tavern.roomLocks).every((lock) => lock.dc === 22 && lock.unlocked === false));
});

test('stable generation applies animal parity, stable-hand lighting, and door thresholds', () => {
  const initial = createInitialState();
  const rolled = rollLocation(initial, 'stable', randomSequence(0, high(), 0.5, 0.25));
  const location = rolled.campaign.locations.stable;
  assert.equal(location.defenseDc, 9);
  assert.equal(location.unlocked, true);
  assert.equal(location.stableHand, true);
  assert.equal(location.lighting, 'bright');
  assert.equal(location.residents, 8);
  assert.equal(rolled.maps.stable.tokens.filter((token) => /Horse or mule/.test(token.name)).length, 5);
  assert.equal(rolled.maps.stable.tokens.find((token) => token.name === 'Bodacious').sleeping, false);
  assert.ok(rolled.maps.stable.tokens.some((token) => token.name === 'Stable hand' && !token.sleeping));
  const highRoll = rollLocation(initial, 'stable', high);
  assert.equal(highRoll.campaign.locations.stable.defenseDc, 16);
  assert.equal(highRoll.campaign.locations.stable.unlocked, false);
  assert.equal(highRoll.campaign.locations.stable.stableHand, false);
  assert.equal(highRoll.campaign.locations.stable.lighting, 'dark');
  assert.equal(highRoll.campaign.locations.stable.residents, 10);
  assert.equal(highRoll.maps.stable.tokens.find((token) => token.name === 'Bodacious').sleeping, true);
});

test('general store generation keeps exactly three PDF cats and leaves entry unresolved', () => {
  const initial = createInitialState();
  const rolled = rollLocation(initial, 'general-store', high);
  const location = rolled.campaign.locations['general-store'];
  assert.equal(rolled.currentMapId, 'town');
  assert.equal(location.defenseDc, 22);
  assert.deepEqual(location.defenseRolls, [12]);
  assert.equal(location.residents, 3);
  assert.equal(location.unlocked, null);
  assert.deepEqual(rolled.maps['general-store'].tokens.filter((token) => token.templateId === 'cat').map((token) => token.name), ['This', 'That', 'It']);
  assert.equal(rolled.maps['general-store'].tokens.some((token) => /Shopkeeper|Whisker/.test(token.name)), false);
  assert.match(location.generatedInventory, /Large wooden sled/);
  assert.match(location.notes, /40 ft per round over snow/);
});

test('location defenses, residents, locks, inventory, and notes are customizable', () => {
  const state = navigate(createInitialState(), 'tavern');
  const next = updateLocation(state, 'tavern', { defenseDc: 17, residents: 3, unlocked: null, inventory: 'Cocoa', notes: 'Sleeping patron' });
  assert.deepEqual(next.campaign.locations.tavern, {
    ...state.campaign.locations.tavern,
    defenseDc: 17,
    residents: 3,
    unlocked: null,
    inventory: 'Cocoa',
    notes: 'Sleeping patron',
  });
  assert.throws(() => updateLocation(state, 'tavern', { residents: -1 }), /0 to 99/);
  assert.throws(() => updateLocation(state, 'tavern', { residents: 100 }), /0 to 99/);
  assert.throws(() => updateLocation(state, 'tavern', { unlocked: 'yes' }), /true, false, or null/);
  assert.throws(() => updateLocation(state, 'town', { residents: 2 }), /campaign rules/);
});

test('external entry uses goblin modifiers and controls player navigation', () => {
  const initial = createInitialState();
  assert.throws(() => attemptEntry(initial, 'holly-house', null, 'town-sweet-baboo', high), /Roll the building defenses/);
  const rolled = rollLocation(initial, 'holly-house', high);
  assert.throws(() => attemptEntry(rolled, 'holly-house', null, 'missing', high), /Select a goblin/);
  const playerView = setDmMode(rolled, false);
  const failed = attemptEntry(playerView, 'holly-house', null, 'town-sweet-baboo', low);
  assert.deepEqual(failed.campaign.locations['holly-house'].lastEntryCheck, {
    scope: 'external', roomId: null, actorId: 'town-sweet-baboo', actorName: 'Sweet Baboo', roll: 1, modifier: 2, total: 3, dc: 22, success: false,
  });
  assert.equal(failed.campaign.locations['holly-house'].unlocked, false);
  assert.throws(() => navigate(failed, 'holly-house'), /locked or unresolved/);
  const succeeded = attemptEntry(playerView, 'holly-house', null, 'town-sweet-baboo', high);
  assert.equal(succeeded.campaign.locations['holly-house'].lastEntryCheck.total, 22);
  assert.equal(succeeded.campaign.locations['holly-house'].lastEntryCheck.success, true);
  assert.equal(succeeded.campaign.locations['holly-house'].unlocked, true);
  assert.equal(navigate(succeeded, 'holly-house').currentMapId, 'holly-house');
  const defaultActor = attemptEntry(rolled, 'holly-house', null, null, high);
  assert.equal(defaultActor.campaign.locations['holly-house'].lastEntryCheck.actorName, 'Sweet Baboo');
  assert.equal(defaultActor.campaign.locations['holly-house'].lastEntryCheck.modifier, 2);
  const tavern = createInitialState();
  assert.equal(attemptEntry(tavern, 'tavern', null, null, high), tavern);
});

test('room entry rolls, manual overrides, and normalization keep doors and fog consistent', () => {
  const rolled = rollLocation(navigate(createInitialState(), 'tavern'), 'tavern', high);
  const failed = attemptEntry(rolled, 'tavern', 'guest-1', 'tavern-sweet-baboo', low);
  assert.equal(failed.campaign.locations.tavern.lastEntryCheck.total, 3);
  assert.equal(failed.campaign.locations.tavern.roomLocks['guest-1'].unlocked, false);
  assert.equal(failed.maps.tavern.doors['guest-1'], false);
  const succeeded = attemptEntry(rolled, 'tavern', 'guest-1', 'tavern-sweet-baboo', high);
  assert.equal(succeeded.campaign.locations.tavern.lastEntryCheck.total, 22);
  assert.equal(succeeded.campaign.locations.tavern.roomLocks['guest-1'].unlocked, true);
  assert.equal(succeeded.maps.tavern.doors['guest-1'], true);
  assert.equal(succeeded.maps.tavern.fog.includes(cellKey(0, 0)), false);
  const locked = setRoomLock(succeeded, 'guest-1', false);
  assert.equal(locked.maps.tavern.doors['guest-1'], false);
  assert.equal(locked.maps.tavern.fog.includes(cellKey(0, 0)), true);
  assert.throws(() => setDoor(locked, 'guest-1', true), /locked/);
  const unresolved = setRoomLock(locked, 'guest-1', null);
  assert.throws(() => setDoor(unresolved, 'guest-1', true), /unresolved/);
  const manual = setRoomLock(unresolved, 'guest-1', true, 17);
  assert.equal(manual.campaign.locations.tavern.roomLocks['guest-1'].dc, 17);
  assert.equal(setDoor(manual, 'guest-1', true).maps.tavern.doors['guest-1'], true);
  assert.throws(() => setRoomLock(manual, 'guest-1', 'yes'), /true, false, or null/);
  assert.throws(() => setRoomLock(manual, 'guest-1', true, -1), /0 to 999/);
  const offMap = rollLocation(createInitialState(), 'tavern', high);
  const offMapEntry = attemptEntry(offMap, 'tavern', 'guest-1', 'town-sweet-baboo', high);
  assert.equal(offMapEntry.currentMapId, 'town');
  assert.equal(offMapEntry.maps.tavern.doors['guest-1'], true);
  const stale = normalizeState({
    ...succeeded,
    campaign: {
      ...succeeded.campaign,
      locations: {
        ...succeeded.campaign.locations,
        tavern: {
          ...succeeded.campaign.locations.tavern,
          roomLocks: {
            ...succeeded.campaign.locations.tavern.roomLocks,
            'guest-1': { ...succeeded.campaign.locations.tavern.roomLocks['guest-1'], unlocked: false },
          },
        },
      },
    },
  });
  assert.equal(stale.maps.tavern.doors['guest-1'], false);
  assert.equal(stale.maps.tavern.fog.includes(cellKey(0, 0)), true);
});

test('physical entry rolls reuse goblin modifiers, meet-or-beat DCs, and room opening', () => {
  const rolled = rollLocation(createInitialState(), 'holly-house', high);
  assert.equal(rolled.campaign.locations['holly-house'].defenseDc, 22);
  assert.throws(() => recordEntryRoll(rolled, 0, 'holly-house', null, 'town-sweet-baboo'), /1 to 20/);
  assert.throws(() => recordEntryRoll(rolled, 21, 'holly-house', null, 'town-sweet-baboo'), /1 to 20/);
  assert.throws(() => recordEntryRoll(rolled, 1.5, 'holly-house', null, 'town-sweet-baboo'), /1 to 20/);
  const failed = recordEntryRoll(rolled, 14, 'holly-house', null, 'town-sweet-baboo');
  assert.equal(failed.campaign.locations['holly-house'].lastEntryCheck.total, 16);
  assert.equal(failed.campaign.locations['holly-house'].lastEntryCheck.success, false);
  assert.equal(failed.campaign.locations['holly-house'].unlocked, false);
  const succeeded = recordEntryRoll(rolled, 20, 'holly-house', null, 'town-sweet-baboo');
  const check = succeeded.campaign.locations['holly-house'].lastEntryCheck;
  assert.equal(check.total, 22);
  assert.equal(check.dc, 22);
  assert.equal(check.success, true);
  assert.equal(check.manual, true);
  assert.equal(succeeded.campaign.locations['holly-house'].unlocked, true);
  assert.deepEqual(normalizeState(succeeded).campaign.locations['holly-house'].lastEntryCheck, check);

  const tavern = rollLocation(createInitialState(), 'tavern', high);
  const roomFailed = recordEntryRoll(tavern, 14, 'tavern', 'guest-1', 'town-sweet-baboo');
  assert.equal(roomFailed.campaign.locations.tavern.roomLocks['guest-1'].unlocked, false);
  assert.equal(roomFailed.maps.tavern.doors['guest-1'], false);
  const roomSucceeded = recordEntryRoll(tavern, 20, 'tavern', 'guest-1', 'town-sweet-baboo');
  assert.equal(roomSucceeded.currentMapId, 'town');
  assert.equal(roomSucceeded.campaign.locations.tavern.lastEntryCheck.total, 22);
  assert.equal(roomSucceeded.campaign.locations.tavern.roomLocks['guest-1'].unlocked, true);
  assert.equal(roomSucceeded.maps.tavern.doors['guest-1'], true);
  assert.equal(roomSucceeded.maps.tavern.fog.includes(cellKey(0, 0)), false);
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

test('streamlined scoring uses staple cozies and bonuses without changing PDF scoring', () => {
  let state = setScoringMode(createInitialState(), 'streamlined');
  assert.equal(state.campaign.cozy.scoringMode, 'streamlined');
  assert.deepEqual(streamlinedCozyProgress(state), { requiredCount: 0, requiredTotal: 4, bonusCount: 0, requiredComplete: false });
  assert.match(cozyOutcome(state), /In progress · 0\/4 staple cozies/);
  for (const item of REQUIRED_COZIES) state = setCozyRequired(state, item.id, true);
  assert.equal(streamlinedCozyProgress(state).requiredComplete, true);
  assert.match(cozyOutcome(state), /Success · Required list complete/);
  state = {
    ...state,
    campaign: {
      ...state.campaign,
      inventory: ['Blankets', 'Pillows', 'Chocolate', 'New stuffed toy', 'Hot chocolate', 'Red mug', 'Nightlight'],
    },
  };
  assert.deepEqual(streamlinedCozyProgress(state), { requiredCount: 4, requiredTotal: 4, bonusCount: 3, requiredComplete: true });
  assert.match(cozyOutcome(state), /Great success · Required list complete \+ 3 bonus cozies/);
  state = setScoringMode(state, 'pdf');
  state = setCozyPoints(state, 21);
  assert.match(cozyOutcome(state), /Success · 21–26 cozy points/);
  assert.throws(() => setScoringMode(state, 'unknown'), /streamlined or PDF/);
  const legacy = createInitialState();
  delete legacy.campaign.cozy.scoringMode;
  assert.equal(normalizeState(legacy).campaign.cozy.scoringMode, 'pdf');
});

test('cozy discovery uses Chapter 2 location and category chances', () => {
  const cases = [
    ['holly-house', 'general', 25],
    ['holly-house', 'food', 25],
    ['tavern', 'general', 50],
    ['tavern', 'food', 75],
    ['general-store', 'general', 50],
    ['stable', 'general', 10],
    ['stable', 'animal', 75],
    ['stable', 'food', 10],
  ];
  for (const [mapId, category, chance] of cases) {
    const succeeded = rollCozyDiscovery(createInitialState(), mapId, { category, kind: 'ordinary' }, low);
    const discovery = succeeded.campaign.locations[mapId].cozyDiscovery;
    assert.equal(discovery.roll, 1, mapId);
    assert.equal(discovery.chance, chance, mapId);
    assert.equal(discovery.success, true, mapId);
    assert.equal(discovery.items.length, 1, mapId);
    const point = discovery.items[0].location;
    const grid = getMapDefinition(mapId).grid;
    assert.ok(point.label, mapId);
    assert.ok(Number.isInteger(point.x) && Number.isInteger(point.y), mapId);
    assert.ok(point.x >= 0 && point.x < grid.columns && point.y >= 0 && point.y < grid.rows, mapId);
    assert.ok(point.roomId === '' || getMapDefinition(mapId).doorRooms.some((room) => room.id === point.roomId), mapId);
    assert.deepEqual(normalizeState(succeeded).campaign.locations[mapId].cozyDiscovery.items[0].location, point, mapId);
    const failed = rollCozyDiscovery(createInitialState(), mapId, { category, kind: 'ordinary' }, high);
    assert.equal(failed.campaign.locations[mapId].cozyDiscovery.roll, 100, mapId);
    assert.equal(failed.campaign.locations[mapId].cozyDiscovery.chance, chance, mapId);
    assert.equal(failed.campaign.locations[mapId].cozyDiscovery.success, false, mapId);
    assert.deepEqual(failed.campaign.locations[mapId].cozyDiscovery.items, [], mapId);
    assert.throws(() => rollCozyDiscovery(succeeded, mapId, { category, kind: 'ordinary' }, low), /already been determined/);
  }
  assert.throws(() => rollCozyDiscovery(createInitialState(), 'holly-house', { category: 'unknown' }), /general, food, or animal/);
  assert.throws(() => rollCozyDiscovery(createInitialState(), 'holly-house', { kind: 'unknown' }), /valid cozy discovery type/);
  assert.throws(() => rollCozyDiscovery(createInitialState(), 'town'), /cozy rules/);
});

test('cozy discovery distinguishes Appendix A specials and app-defined ordinary and shopping tables', () => {
  const special = rollCozyDiscovery(createInitialState(), 'tavern', { category: 'food', kind: 'special' }, low).campaign.locations.tavern.cozyDiscovery;
  assert.equal(special.items[0].special, true);
  assert.equal(special.items[0].id, '3');
  assert.equal(special.items[0].name, SPECIAL_COZY_OPTIONS.find((item) => item.id === '3').name);
  const none = rollCozyDiscovery(createInitialState(), 'holly-house', { category: 'general', kind: 'special' }, () => 0.99).campaign.locations['holly-house'].cozyDiscovery;
  assert.equal(none.success, false);
  assert.deepEqual(none.items, []);
  const ordinary = rollCozyDiscovery(createInitialState(), 'holly-house', { kind: 'ordinary' }, low).campaign.locations['holly-house'].cozyDiscovery;
  assert.equal(ordinary.items[0].name, ORDINARY_COZIES[0].name);
  assert.equal(ordinary.items[0].special, false);
  assert.equal(ordinary.items[0].shopping, false);
  const shopping = rollCozyDiscovery(createInitialState(), 'general-store', { kind: 'shopping' }, low).campaign.locations['general-store'].cozyDiscovery;
  assert.equal(shopping.items[0].id, REQUIRED_COZIES[0].id);
  assert.equal(shopping.items[0].shopping, true);
  const random = rollCozyDiscovery(createInitialState(), 'holly-house', { kind: 'random' }, randomSequence(0, high(), high())).campaign.locations['holly-house'].cozyDiscovery;
  assert.equal(random.kind, 'shopping');
  assert.equal(random.items[0].name, 'New stuffed toy');
});

test('collecting cozies preserves duplicates and checks off shopping-list items', () => {
  let first = rollCozyDiscovery(createInitialState(), 'holly-house', { kind: 'ordinary' }, low);
  first = collectCozy(first, 'holly-house', 0);
  assert.deepEqual(first.campaign.inventory, ['Blanket']);
  assert.equal(first.campaign.locations['holly-house'].cozyDiscovery.items[0].collected, true);
  assert.throws(() => collectCozy(first, 'holly-house', 0), /already been collected/);
  assert.throws(() => collectCozy(createInitialState(), 'holly-house', 0), /not inside/);
  let second = rollCozyDiscovery(first, 'frost-house', { kind: 'ordinary' }, low);
  second = collectCozy(second, 'frost-house', 0);
  assert.deepEqual(second.campaign.inventory, ['Blanket', 'Blanket']);
  assert.deepEqual(normalizeState(second).campaign.inventory, ['Blanket', 'Blanket']);
  let shopping = rollCozyDiscovery(second, 'general-store', { kind: 'shopping' }, low);
  shopping = collectCozy(shopping, 'general-store', 0);
  assert.equal(shopping.campaign.cozy.required.blankets, true);
  assert.deepEqual(shopping.campaign.inventory, ['Blanket', 'Blanket', 'Blankets']);
});

test('reset location generation clears rolls and doors but preserves custom tokens and collected loot', () => {
  let state = rollLocation(navigate(createInitialState(), 'holly-house'), 'holly-house', high);
  state = rollCozyDiscovery(state, 'holly-house', { kind: 'ordinary' }, low);
  state = collectCozy(state, 'holly-house', 0);
  state = updateLocation(state, 'holly-house', { inventory: 'DM inventory', notes: 'DM notes' });
  const custom = addToken(state, { name: 'Custom creature', kind: 'npc', maxHp: 5, position: { x: 11, y: 7 } });
  state = custom.state;
  state = setRoomLock(state, 'bedroom', true);
  state = setDoor(state, 'bedroom', true);
  const reset = resetLocationGeneration(state);
  const location = reset.campaign.locations['holly-house'];
  assert.equal(location.defenseDc, null);
  assert.equal(location.residents, null);
  assert.equal(location.unlocked, null);
  assert.equal(location.cozyDiscovery, null);
  assert.equal(location.inventory, 'DM inventory');
  assert.equal(location.notes, 'DM notes');
  assert.deepEqual(reset.campaign.inventory, ['Blanket']);
  assert.ok(reset.maps['holly-house'].tokens.some((token) => token.id === custom.token.id));
  assert.ok(reset.maps['holly-house'].tokens.some((token) => token.id === 'holly-house-resident'));
  assert.equal(reset.maps['holly-house'].doors.bedroom, false);
  assert.equal(reset.maps['holly-house'].fog.includes(cellKey(0, 0)), true);
  assert.throws(() => resetLocationGeneration(createInitialState(), 'town'), /generated rules/);
});

test('every location starts with deterministic room prose, packed content, NPC notes, exact cozies, and 2×2 trap areas', () => {
  const initial = createInitialState();
  const second = createInitialState();
  for (const map of MAPS) assert.ok(LOCATION_WORLD_DESCRIPTIONS[map.id], map.id);
  for (const map of MAPS.filter((candidate) => candidate.parent)) {
    const world = initial.campaign.locations[map.id].world;
    assert.deepEqual(world, second.campaign.locations[map.id].world, map.id);
    assert.deepEqual(Object.keys(world).sort(), ['contents', 'description'], map.id);
    assert.ok(world.description.length > LOCATION_WORLD_DESCRIPTIONS[map.id].length, map.id);
    assert.ok(world.contents.length >= 8, map.id);
    assert.ok(world.contents.every((item) => item.name && item.detail), map.id);
    for (const roomId of ['main', ...map.doorRooms.map((room) => room.id)]) {
      assert.ok(ROOM_WORLD_DESCRIPTIONS[map.id]?.[roomId]?.length > 40, `${map.id}/${roomId}`);
    }
    if (map.id !== 'tavern') {
      assert.ok(world.contents.some((item) => item.roomId === ''), map.id);
      assert.ok(world.contents.some((item) => item.roomId === map.doorRooms[0].id), map.id);
    }
    const cozies = LOCATION_COZIES[map.id];
    assert.ok(cozies.length >= 4, map.id);
    for (const cozy of cozies) {
      assert.ok(cozy.name && cozy.location && cozy.note, map.id);
      assert.ok(Number.isInteger(cozy.x) && Number.isInteger(cozy.y), map.id);
      assert.ok(cozy.x >= 0 && cozy.x < map.grid.columns && cozy.y >= 0 && cozy.y < map.grid.rows, map.id);
      assert.ok(['Chapter 2 baseline', 'App-defined exact placement'].includes(cozy.source), map.id);
    }
    const traps = world.contents.filter((item) => item.trapType);
    assert.equal(traps.length, 2, map.id);
    assert.deepEqual(traps.map((item) => item.zone), ['T1', 'T2'], map.id);
    for (const trap of traps) {
      assert.ok(trap.chaos.length > 40, `${map.id}/${trap.id}`);
      assert.equal(trap.area.width, 2, `${map.id}/${trap.id}`);
      assert.equal(trap.area.height, 2, `${map.id}/${trap.id}`);
      assert.ok(trap.area.x >= 0 && trap.area.y >= 0, `${map.id}/${trap.id}`);
      assert.ok(trap.area.x + 2 <= map.grid.columns && trap.area.y + 2 <= map.grid.rows, `${map.id}/${trap.id}`);
    }
    assert.ok(initial.maps[map.id].tokens.filter((token) => token.kind !== 'player').every((token) => token.notes.includes('Appearance:')), map.id);
    assert.deepEqual(normalizeState(initial).campaign.locations[map.id].world, world, map.id);
  }
  assert.ok(initial.maps.town.tokens.filter((token) => token.kind !== 'player').every((token) => token.notes.includes('Appearance:')));
  const added = addToken(initial, { name: 'New villager', kind: 'npc', maxHp: 11 });
  assert.match(added.token.notes, /Appearance:/);
  assert.match(added.token.notes, /Secret:/);
});

test('legacy trap overlays shrink around their center without changing tokens or notes', () => {
  const legacy = createInitialState();
  const traps = legacy.campaign.locations['holly-house'].world.contents.filter((item) => item.trapType);
  traps[0].area = { x: 0, y: 0, width: 4, height: 4 };
  traps[0].chaos = 'Keep this exact trigger note';
  traps[1].area = { x: 3, y: 2, width: 1, height: 2 };
  delete legacy.campaign.cozy.scoringMode;
  const tokenSnapshot = legacy.maps['holly-house'].tokens.map(({ id, x, y, hp, sleeping }) => ({ id, x, y, hp, sleeping }));
  const normalized = normalizeState(legacy);
  const normalizedTraps = normalized.campaign.locations['holly-house'].world.contents.filter((item) => item.trapType);
  assert.deepEqual(normalizedTraps[0].area, { x: 1, y: 1, width: 2, height: 2 });
  assert.deepEqual(normalizedTraps[1].area, { x: 3, y: 2, width: 1, height: 2 });
  assert.equal(normalizedTraps[0].chaos, 'Keep this exact trigger note');
  assert.deepEqual(normalized.maps['holly-house'].tokens.map(({ id, x, y, hp, sleeping }) => ({ id, x, y, hp, sleeping })), tokenSnapshot);
  assert.equal(normalized.campaign.cozy.scoringMode, 'pdf');
});

test('version 6 saves gain prepopulated world content and NPC notes without losing progress', () => {
  const current = createInitialState();
  const locations = Object.fromEntries(Object.entries(current.campaign.locations).map(([mapId, location]) => {
    const copy = { ...location };
    delete copy.world;
    return [mapId, copy];
  }));
  const version6 = {
    ...current,
    version: 6,
    maps: {
      ...current.maps,
      'holly-house': {
        ...current.maps['holly-house'],
        tokens: current.maps['holly-house'].tokens.map((token) => ({ ...token, notes: '' })),
      },
    },
    campaign: { ...current.campaign, inventory: ['Keep me'], locations },
  };
  const migrated = normalizeState(version6);
  assert.equal(migrated.version, STATE_VERSION);
  assert.deepEqual(migrated.campaign.inventory, ['Keep me']);
  assert.ok(migrated.campaign.locations['holly-house'].world.description.includes(LOCATION_WORLD_DESCRIPTIONS['holly-house']));
  assert.ok(migrated.campaign.locations['holly-house'].world.contents.length >= 8);
  assert.deepEqual(Object.keys(migrated.campaign.locations['holly-house'].world).sort(), ['contents', 'description']);
  assert.match(migrated.maps['holly-house'].tokens.find((token) => token.id === 'holly-house-resident').notes, /Appearance:/);
});

test('version 7 saves preserve custom writing and progress while dropping executable hooks', () => {
  const current = createInitialState();
  const location = current.campaign.locations['holly-house'];
  const customContent = { id: 'custom-content', name: 'My cursed ladle', detail: 'Keep this detail', roomId: 'bedroom', chaos: 'Keep this trap' };
  const customHook = { id: 'custom-hook', name: 'My custom hook', trigger: 'Keep trigger', effect: 'Keep effect', armed: true, triggered: false };
  const version7 = {
    ...current,
    version: 7,
    maps: {
      ...current.maps,
      'holly-house': {
        ...current.maps['holly-house'],
        tokens: current.maps['holly-house'].tokens.map((token) => token.id === 'holly-house-resident' ? { ...token, notes: 'Keep NPC writing' } : { ...token, notes: '' }),
      },
    },
    campaign: {
      ...current.campaign,
      pursuitLevel: 6,
      inventory: ['Keep me'],
      locations: {
        ...current.campaign.locations,
        'holly-house': {
          ...location,
          world: { ...location.world, description: 'Keep description', contents: [customContent], hooks: [customHook] },
        },
      },
      magicItems: {
        ...current.campaign.magicItems,
        'holly-house': { status: 'taken', revealedBy: 'holly-house-stubtoe', usedBy: 'party' },
      },
    },
  };
  const migrated = normalizeState(version7);
  const world = migrated.campaign.locations['holly-house'].world;
  assert.equal(migrated.version, STATE_VERSION);
  assert.equal(migrated.campaign.pursuitLevel, 6);
  assert.deepEqual(migrated.campaign.inventory, ['Keep me']);
  assert.equal(world.description, 'Keep description');
  assert.ok(world.contents.some((item) => item.id === 'custom-content' && item.detail === 'Keep this detail'));
  assert.equal(world.contents.filter((item) => item.area).length, 2);
  assert.equal('hooks' in world, false);
  assert.equal(migrated.maps['holly-house'].tokens.find((token) => token.id === 'holly-house-resident').notes, 'Keep NPC writing');
  assert.match(migrated.maps['holly-house'].tokens.find((token) => token.id === 'holly-house-cat-holly').notes, /Appearance:/);
  assert.deepEqual(migrated.campaign.magicItems['holly-house'], { status: 'found', foundBy: 'holly-house-stubtoe' });
  assert.deepEqual(normalizeState(migrated), migrated);
});

test('version 8 saves drop hooks and gain exact locations for previously discovered cozies', () => {
  const discovered = rollCozyDiscovery(createInitialState(), 'holly-house', { kind: 'ordinary' }, low);
  const location = discovered.campaign.locations['holly-house'];
  const item = { ...location.cozyDiscovery.items[0] };
  delete item.location;
  const version8 = {
    ...discovered,
    version: 8,
    campaign: {
      ...discovered.campaign,
      locations: {
        ...discovered.campaign.locations,
        'holly-house': {
          ...location,
          world: { ...location.world, hooks: [{ id: 'old-hook', name: 'Old hook' }], nextId: 4 },
          cozyDiscovery: { ...location.cozyDiscovery, items: [item] },
        },
      },
    },
  };
  const migrated = normalizeState(version8);
  const migratedLocation = migrated.campaign.locations['holly-house'];
  const point = migratedLocation.cozyDiscovery.items[0].location;
  assert.equal(migrated.version, STATE_VERSION);
  assert.deepEqual(Object.keys(migratedLocation.world).sort(), ['contents', 'description']);
  assert.ok(point.label);
  assert.ok(Number.isInteger(point.x) && Number.isInteger(point.y));
  assert.ok(point.x >= 0 && point.x < getMapDefinition('holly-house').grid.columns);
  assert.ok(point.y >= 0 && point.y < getMapDefinition('holly-house').grid.rows);
  assert.ok(point.roomId === '' || getMapDefinition('holly-house').doorRooms.some((room) => room.id === point.roomId));
  assert.deepEqual(normalizeState(migrated), migrated);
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

test('obsolete session and countdown state is absent from new and normalized saves', () => {
  const initial = createInitialState();
  assert.equal('timer' in initial, false);
  assert.equal('countdown' in initial, false);
  const legacy = {
    ...initial,
    timer: { elapsedSeconds: 42, running: true, startedAt: 1000 },
    countdown: { durationSeconds: 1800, remainingSeconds: 90, running: true, startedAt: 1000, label: '30 minutes', effect: 'pursuit' },
  };
  const normalized = normalizeState(legacy);
  assert.equal('timer' in normalized, false);
  assert.equal('countdown' in normalized, false);
  assert.equal(normalized.campaign.pursuitLevel, initial.campaign.pursuitLevel);
  assert.deepEqual(normalizeState(normalized), normalized);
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
  const unlocked = setRoomLock(navigate(createInitialState(), 'tavern'), 'guest-1', true);
  const opened = setDoor(unlocked, 'guest-1', true);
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
  assert.equal(migrated.version, STATE_VERSION);
  assert.equal(migrated.dmMode, false);
  assert.equal(migrated.maps.town.tokens[0].x, 3);
  assert.equal(migrated.maps.town.tokens[0].y, 3);
  assert.equal(migrated.maps.town.fog.length, 4);
  assert.ok(migrated.maps.town.fog.includes(cellKey(3, 3)));
  assert.equal('timer' in migrated, false);
  assert.equal('countdown' in migrated, false);
  assert.equal(migrated.campaign.pursuitLevel, 2);
});

test('legacy built-in creatures regain roles needed by Chapter 2 generation', () => {
  const current = createInitialState();
  const legacy = {
    version: 1,
    currentMapId: 'tavern',
    dmMode: true,
    nextTokenId: 100,
    maps: {
      tavern: {
        ...current.maps.tavern,
        tokens: current.maps.tavern.tokens.map((token) => {
          const copy = { ...token };
          delete copy.role;
          return copy;
        }),
      },
    },
  };
  const migrated = normalizeState(legacy);
  assert.equal(migrated.maps.tavern.tokens.find((token) => token.id === 'tavern-barman').role, 'resident');
  assert.equal(migrated.maps.tavern.tokens.find((token) => token.id === 'tavern-cat-cinder').role, 'ambient');
  const rolled = rollLocation(migrated, 'tavern', low);
  assert.equal(rolled.maps.tavern.tokens.filter((token) => token.name === 'Barman').length, 1);
  assert.equal(rolled.maps.tavern.tokens.filter((token) => token.role === 'resident').length, 4);
  assert.ok(rolled.maps.tavern.tokens.some((token) => token.id === 'tavern-cat-cinder'));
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
  assert.equal(migrated.version, STATE_VERSION);
  assert.equal(migrated.maps.town.tokens[0].x, 10);
  assert.equal(migrated.maps.town.tokens[0].y, 10);
  assert.equal(migrated.maps.town.fog.length, 600);
  assert.equal(migrated.maps['holly-house'].tokens.find((token) => token.id === 'holly-house-resident').sleeping, true);
});

test('version 4 saves gain ambient creatures, baseline residents, and hidden magic without losing custom tokens', () => {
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
  assert.equal(migrated.version, STATE_VERSION);
  assert.equal(migrated.maps.town.tokens.find((token) => token.id === custom.id).hp, 3);
  assert.equal(migrated.maps.town.tokens.filter((token) => token.templateId === 'cat').length, 1);
  assert.equal(migrated.maps.town.tokens.filter((token) => token.kind !== 'player').length, 3);
  assert.ok(migrated.maps['holly-house'].tokens.some((token) => token.id === 'holly-house-resident'));
  assert.equal(migrated.maps['holly-house'].tokens.some((token) => token.id === 'holly-house-resident-2'), false);
  assert.ok(migrated.maps['holly-house'].tokens.some((token) => token.templateId === 'cat'));
  assert.equal(migrated.campaign.magicItems['holly-house'].status, 'hidden');
});

test('version 5 saves migrate to Chapter 2 without losing custom tokens or campaign progress', () => {
  const current = createInitialState();
  const custom = { id: 'custom-goblin', name: 'Custom', kind: 'player', x: 0, y: 0, hp: 3, maxHp: 9, color: '#55c7b4' };
  const customStore = { id: 'custom-store', name: 'Store custom', kind: 'npc', x: 11, y: 7, hp: 4, maxHp: 4, color: '#d7aa5b' };
  const obsolete = (id, name, x, templateId = null) => ({ id, name, kind: 'npc', templateId, x, y: 7, hp: 11, maxHp: 11, color: '#d7aa5b' });
  const version5 = {
    ...current,
    version: 5,
    maps: {
      ...current.maps,
      town: { ...current.maps.town, tokens: [...current.maps.town.tokens, custom] },
      'general-store': {
        ...current.maps['general-store'],
        tokens: [
          ...current.maps['general-store'].tokens,
          customStore,
          obsolete('general-store-shopkeeper', 'Shopkeeper', 0),
          obsolete('general-store-cat-whisker', 'Whisker', 1, 'cat'),
        ],
      },
    },
    campaign: {
      ...current.campaign,
      weather: 'blizzard',
      inventory: ['Keep me'],
      locations: Object.fromEntries(Object.entries(current.campaign.locations).map(([mapId, location]) => [mapId, {
        defenseDc: location.defenseDc,
        residents: location.residents,
        unlocked: location.unlocked,
        inventory: location.inventory,
        notes: location.notes,
        lastStealthCheck: location.lastStealthCheck,
      }])),
    },
  };
  const migrated = normalizeState(version5);
  assert.equal(migrated.version, STATE_VERSION);
  assert.equal(migrated.campaign.weather, 'blizzard');
  assert.deepEqual(migrated.campaign.inventory, ['Keep me']);
  assert.equal(migrated.maps.town.tokens.find((token) => token.id === custom.id).hp, 3);
  assert.ok(migrated.maps['general-store'].tokens.some((token) => token.id === customStore.id));
  assert.equal(migrated.maps['general-store'].tokens.some((token) => token.id === 'general-store-shopkeeper'), false);
  assert.equal(migrated.maps['general-store'].tokens.some((token) => token.id === 'general-store-cat-whisker'), false);
  assert.deepEqual(migrated.maps['general-store'].tokens.filter((token) => token.templateId === 'cat').map((token) => token.name), ['This', 'That', 'It']);
  assert.deepEqual(migrated.campaign.locations['general-store'].defenseRolls, []);
  assert.equal(migrated.campaign.locations['general-store'].cozyDiscovery, null);
  assert.equal(migrated.campaign.locations['general-store'].lastEntryCheck, null);
  assert.equal(migrated.campaign.locations['general-store'].roomLocks.stockroom.unlocked, true);
  assert.equal(migrated.campaign.locations.tavern.roomLocks['guest-1'].unlocked, null);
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

test('DMs can restart a quarter timer without resetting weather, Heat, or scale', () => {
  assert.throws(() => restartQuarter(createInitialState(), 0), /Begin the quarter/);
  let state = beginQuarter(createInitialState(), 1, low, 0);
  state = triggerHeat(state, 1);
  state = advanceQuarters(state, 1800000, high);
  state = adjustHeatScale(state, 4);
  const restarted = restartQuarter(state, 2000000);
  assert.equal(restarted.campaign.quarter.number, 2);
  assert.equal(restarted.campaign.quarter.startedAt, 2000000);
  assert.equal(restarted.campaign.quarter.durationSeconds, 1800);
  assert.equal(quarterRemaining(restarted.campaign.quarter, 2000000), 1800);
  assert.equal(quarterRemaining(restarted.campaign.quarter, 2001000), 1799);
  assert.equal(restarted.campaign.weather, 'blizzard');
  assert.equal(restarted.campaign.quarter.weatherRoll, 4);
  assert.equal(restarted.campaign.heat.triggered, 1);
  assert.equal(restarted.campaign.heat.scale, 4);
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
  state = adjustHeatScale(state, 3);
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
  assert.equal(reset.campaign.heat.scale, 0);
  assert.equal(reset.campaign.heat.finalThresholdUnlocked, false);
  assert.equal(reset.campaign.heat.chaseActive, false);
  assert.deepEqual(reset.campaign.urge, { nextRollAt: null, current: null, penalty: 0 });
  assert.deepEqual(reset.campaign.inventory, []);
  assert.equal(reset.maps, state.maps);
  assert.equal('timer' in reset, false);
  assert.equal('countdown' in reset, false);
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

test('Heat scale uses each quarter threshold and triggers levels sequentially', () => {
  const cases = [
    { quarter: 1, thresholds: [9, null, null], increments: [8, 1], expected: [0, 1] },
    { quarter: 2, thresholds: [6, 9, null], increments: [6, 3], expected: [1, 2] },
    { quarter: 3, thresholds: [3, 6, 9], increments: [3, 3, 3], expected: [1, 2, 3] },
    { quarter: 4, thresholds: [2, 4, 6], increments: [2, 2, 2], expected: [1, 2, 3] },
  ];
  for (const { quarter, thresholds, increments, expected } of cases) {
    let state = beginQuarter(createInitialState(), quarter, low, 0);
    assert.equal(state.campaign.heat.scale, 0);
    assert.deepEqual([1, 2, 3].map((level) => heatTriggerThreshold(state, level)), thresholds);
    increments.forEach((increment, index) => {
      state = adjustHeatScale(state, increment);
      assert.equal(state.campaign.heat.triggered, expected[index], `Q${quarter} step ${index + 1}`);
    });
    const triggered = state.campaign.heat.triggered;
    state = adjustHeatScale(state, -99);
    assert.equal(state.campaign.heat.scale, 0);
    assert.equal(state.campaign.heat.triggered, triggered, `Q${quarter} conditions persist when scale falls`);
    assert.equal(normalizeState(state).campaign.heat.scale, 0);
    if (quarter < 4) {
      const next = beginQuarter(state, quarter + 1, high, 1000);
      assert.equal(next.campaign.heat.scale, 0);
      assert.equal(next.campaign.heat.triggered, triggered, `Q${quarter + 1} keeps active conditions`);
    }
  }
});

test('Heat scale catches up multiple levels and resets without retroactive triggers', () => {
  const direct = adjustHeatScale(beginQuarter(createInitialState(), 4, low, 0), 6);
  assert.equal(direct.campaign.heat.triggered, 3);
  const catchUp = adjustHeatScale(beginQuarter(createInitialState(), 3, low, 0), 6);
  assert.equal(catchUp.campaign.heat.triggered, 2);
  let state = beginQuarter(createInitialState(), 1, low, 0);
  state = adjustHeatScale(state, 8);
  assert.equal(state.campaign.heat.triggered, 0);
  state = advanceQuarterManually(state, high, 1000);
  assert.equal(state.campaign.quarter.number, 2);
  assert.equal(state.campaign.heat.scale, 0);
  assert.equal(state.campaign.heat.triggered, 0);
  state = adjustHeatScale(state, 6);
  assert.equal(state.campaign.heat.triggered, 1);
  state = advanceQuarterManually(state, high, 2000);
  assert.equal(state.campaign.quarter.number, 3);
  assert.equal(state.campaign.heat.scale, 0);
  assert.equal(state.campaign.heat.triggered, 1);
  state = adjustHeatScale(state, 6);
  assert.equal(state.campaign.heat.triggered, 2);
  const reset = resetQuarters(state);
  assert.equal(reset.campaign.heat.scale, 0);
  assert.equal(reset.campaign.heat.triggered, 0);
  assert.throws(() => adjustHeatScale(state, 0.5), /whole numbers/);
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

test('household magic is hidden until square entry then found without take, use, or automatic effects', () => {
  const initial = createInitialState();
  const holly = navigate(initial, 'holly-house');
  const item = getMapDefinition('holly-house').magicItem;
  const player = holly.maps['holly-house'].tokens.find((token) => token.kind === 'player');
  assert.equal(holly.campaign.magicItems['holly-house'].status, 'hidden');
  const found = moveToken(holly, player.id, item.x, item.y);
  assert.deepEqual(found.campaign.magicItems['holly-house'], { status: 'found', foundBy: player.id });
  assert.equal(found.maps['holly-house'].tokens.find((token) => token.id === 'holly-house-resident').sleeping, true);
  assert.deepEqual(found.campaign.inventory, holly.campaign.inventory);
  assert.equal(found.campaign.pursuitLevel, holly.campaign.pursuitLevel);
  assert.deepEqual(found.campaign.heat.interactionLog, holly.campaign.heat.interactionLog);
  assert.deepEqual(found.campaign.heat.usedInteractions, holly.campaign.heat.usedInteractions);
  assert.deepEqual(normalizeState(JSON.parse(JSON.stringify(found))), found);
  const foundAgain = moveToken(found, player.id, item.x, item.y);
  assert.deepEqual(foundAgain.campaign.magicItems['holly-house'], found.campaign.magicItems['holly-house']);
  assert.equal(found.campaign.magicItems['general-store'].status, 'hidden');
});

test('found household magic persists across quarters and resets with the campaign clock', () => {
  let state = beginQuarter(navigate(createInitialState(), 'holly-house'), 1, low, 0);
  const item = getMapDefinition('holly-house').magicItem;
  const player = state.maps['holly-house'].tokens.find((token) => token.kind === 'player');
  state = moveToken(state, player.id, item.x, item.y);
  state = advanceQuarterManually(state, high, 1000);
  assert.equal(state.campaign.quarter.number, 2);
  assert.equal(state.campaign.magicItems['holly-house'].status, 'found');
  const reset = resetQuarters(state);
  assert.deepEqual(reset.campaign.magicItems['holly-house'], { status: 'hidden', foundBy: null });
  assert.deepEqual(reset.campaign.heat.usedInteractions, []);
  const found = moveToken(reset, player.id, item.x, item.y);
  assert.equal(found.campaign.magicItems['holly-house'].status, 'found');
  assert.deepEqual(found.campaign.inventory, reset.campaign.inventory);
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
  assert.equal(migrated.version, STATE_VERSION);
  assert.equal(migrated.campaign.weather, 'blizzard');
  assert.equal(migrated.campaign.pursuitLevel, 7);
  assert.equal(migrated.campaign.forcedOutcome, null);
  assert.equal(migrated.campaign.quarter.number, 1);
  assert.equal(migrated.campaign.heat.unlocked, 1);
  assert.equal(migrated.campaign.heat.triggered, 0);
  assert.equal(migrated.campaign.urge.nextRollAt, null);
  assert.equal('countdown' in migrated, false);
  assert.equal('timer' in migrated, false);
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
