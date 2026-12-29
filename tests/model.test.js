import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { GRID, MAPS, getMapDefinition } from '../src/data.js';
import {
  addToken,
  adjustHp,
  allCellKeys,
  cellKey,
  createInitialState,
  elapsedSeconds,
  moveToken,
  navigate,
  normalizeState,
  pauseTimer,
  removeToken,
  resetTimer,
  setAllFog,
  setDmMode,
  setFogCell,
  startTimer,
} from '../src/model.js';

test('initial state contains four maps and a clear town', () => {
  const state = createInitialState();
  assert.equal(state.version, 1);
  assert.equal(state.currentMapId, 'town');
  assert.equal(state.dmMode, true);
  assert.deepEqual(Object.keys(state.maps), MAPS.map((map) => map.id));
  assert.equal(state.maps.town.fog.length, 0);
  assert.equal(state.maps.town.tokens.length, 5);
});

test('interiors start hidden except their entrance squares', () => {
  const state = createInitialState();
  assert.equal(state.maps.tavern.fog.length, allCellKeys().length - 10);
  assert.equal(state.maps.tavern.fog.includes(cellKey(5, 6)), false);
  assert.equal(state.maps.tavern.fog.includes(cellKey(0, 0)), true);
  assert.equal(state.maps.smithy.fog.includes(cellKey(4, 6)), false);
  assert.equal(state.maps.shrine.fog.includes(cellKey(7, 7)), false);
});

test('all initial tokens and houses have valid, unique positions', () => {
  for (const map of MAPS) {
    const ids = new Set();
    const cells = new Set();
    for (const token of map.tokens) {
      assert.equal(ids.has(token.id), false);
      assert.equal(cells.has(cellKey(token.x, token.y)), false);
      assert.ok(token.x >= 0 && token.x < GRID.columns);
      assert.ok(token.y >= 0 && token.y < GRID.rows);
      assert.ok(token.hp >= 0 && token.hp <= token.maxHp);
      ids.add(token.id);
      cells.add(cellKey(token.x, token.y));
    }
    for (const house of map.houses) {
      assert.ok(getMapDefinition(house.target));
      assert.ok(house.x >= 0 && house.x + house.width <= GRID.columns);
      assert.ok(house.y >= 0 && house.y + house.height <= GRID.rows);
    }
  }
});

test('every map references a readable image', () => {
  for (const map of MAPS) {
    const url = new URL(`../${map.image.replace('./', '')}`, import.meta.url);
    assert.equal(existsSync(url), true, map.image);
    const contents = readFileSync(url);
    if (map.image.endsWith('.svg')) {
      assert.match(contents.toString('utf8'), /<svg[^>]+viewBox="0 0 960 640"/);
    } else if (map.image.endsWith('.webp')) {
      assert.equal(contents.subarray(0, 4).toString('ascii'), 'RIFF');
      assert.equal(contents.subarray(8, 12).toString('ascii'), 'WEBP');
    } else {
      assert.fail(`Unsupported map image: ${map.image}`);
    }
  }
});

test('town entrances do not overlap each other or starting tokens', () => {
  const town = getMapDefinition('town');
  const entranceCells = new Set();
  for (const house of town.houses) {
    for (let y = house.y; y < house.y + house.height; y += 1) {
      for (let x = house.x; x < house.x + house.width; x += 1) {
        const key = cellKey(x, y);
        assert.equal(entranceCells.has(key), false, `Overlapping entrance at ${key}`);
        entranceCells.add(key);
      }
    }
  }
  for (const token of town.tokens) {
    assert.equal(entranceCells.has(cellKey(token.x, token.y)), false, `${token.name} starts inside an entrance`);
  }
});

test('navigation changes maps without mutating the previous state', () => {
  const state = createInitialState();
  const next = navigate(state, 'tavern');
  assert.equal(next.currentMapId, 'tavern');
  assert.equal(state.currentMapId, 'town');
  assert.throws(() => navigate(state, 'missing'), /does not exist/);
});

test('DM mode can be toggled', () => {
  const state = createInitialState();
  const next = setDmMode(state, false);
  assert.equal(next.dmMode, false);
  assert.equal(state.dmMode, true);
});

test('movement updates only the selected token on the current map', () => {
  const state = createInitialState();
  const next = moveToken(state, 'town-lyra', 2, 6);
  const moved = next.maps.town.tokens.find((token) => token.id === 'town-lyra');
  assert.equal(moved.x, 2);
  assert.equal(moved.y, 6);
  assert.equal(state.maps.town.tokens.find((token) => token.id === 'town-lyra').x, 6);
  assert.deepEqual(next.maps.tavern, state.maps.tavern);
});

test('movement rejects invalid squares, unknown tokens, and collisions', () => {
  const state = createInitialState();
  assert.throws(() => moveToken(state, 'town-lyra', -1, 2), /inside the map/);
  assert.throws(() => moveToken(state, 'town-lyra', 1.5, 2), /inside the map/);
  assert.throws(() => moveToken(state, 'missing', 2, 2), /Select a creature/);
  assert.throws(() => moveToken(state, 'town-lyra', 6, 4), /occupied/);
});

test('fog cells can be hidden, revealed, and hidden again idempotently', () => {
  const state = createInitialState();
  const hidden = setFogCell(state, 3, 3, true);
  const hiddenAgain = setFogCell(hidden, 3, 3, true);
  assert.deepEqual(hidden.maps.town.fog, ['3,3']);
  assert.deepEqual(hiddenAgain.maps.town.fog, ['3,3']);
  const revealed = setFogCell(hiddenAgain, 3, 3, false);
  assert.deepEqual(revealed.maps.town.fog, []);
  assert.deepEqual(state.maps.town.fog, []);
});

test('fog actions reject invalid cells and can affect the whole map', () => {
  const state = createInitialState();
  assert.throws(() => setFogCell(state, 99, 0, true), /outside the map/);
  const hidden = setAllFog(state, true);
  assert.equal(hidden.maps.town.fog.length, GRID.columns * GRID.rows);
  const revealed = setAllFog(hidden, false);
  assert.equal(revealed.maps.town.fog.length, 0);
});

test('adding a creature uses an open square and increments the id sequence', () => {
  const state = createInitialState();
  const result = addToken(state, { name: '  Goblin archer  ', kind: 'enemy', maxHp: 9 });
  assert.equal(result.token.id, 'token-100');
  assert.equal(result.token.name, 'Goblin archer');
  assert.equal(result.token.hp, 9);
  assert.equal(result.token.maxHp, 9);
  assert.equal(result.state.nextTokenId, 101);
  assert.equal(result.state.maps.town.tokens.length, state.maps.town.tokens.length + 1);
  assert.equal(state.maps.town.tokens.length, 5);
  const occupied = result.state.maps.town.tokens.map((token) => cellKey(token.x, token.y));
  assert.equal(new Set(occupied).size, occupied.length);
});

test('creature creation validates names, kinds, and HP', () => {
  const state = createInitialState();
  assert.throws(() => addToken(state, { name: '', kind: 'enemy', maxHp: 7 }), /Enter a name/);
  assert.throws(() => addToken(state, { name: 'x'.repeat(41), kind: 'enemy', maxHp: 7 }), /Enter a name/);
  assert.throws(() => addToken(state, { name: 'Bob', kind: 'dragon', maxHp: 7 }), /Choose player/);
  assert.throws(() => addToken(state, { name: 'Bob', kind: 'npc', maxHp: 0 }), /Maximum HP/);
  assert.throws(() => addToken(state, { name: 'Bob', kind: 'npc', maxHp: 2.5 }), /Maximum HP/);
});

test('creature creation reports a full map', () => {
  const state = createInitialState();
  state.maps.town.tokens = allCellKeys().map((key, index) => {
    const [x, y] = key.split(',').map(Number);
    return { id: `filled-${index}`, name: 'Filled', kind: 'npc', x, y, hp: 1, maxHp: 1, color: '#d7aa5b' };
  });
  assert.throws(() => addToken(state, { name: 'Extra', kind: 'npc', maxHp: 1 }), /no open squares/);
});

test('HP changes clamp to zero and maximum HP', () => {
  const state = createInitialState();
  const damaged = adjustHp(state, 'town-lyra', -100);
  assert.equal(damaged.maps.town.tokens.find((token) => token.id === 'town-lyra').hp, 0);
  const healed = adjustHp(damaged, 'town-lyra', 100);
  assert.equal(healed.maps.town.tokens.find((token) => token.id === 'town-lyra').hp, 24);
  assert.equal(state.maps.town.tokens.find((token) => token.id === 'town-lyra').hp, 24);
  assert.throws(() => adjustHp(state, 'town-lyra', 0.5), /whole numbers/);
  assert.throws(() => adjustHp(state, 'missing', 1), /not on this map/);
});

test('creatures can be removed from only the current map', () => {
  const state = createInitialState();
  const next = removeToken(state, 'town-scout');
  assert.equal(next.maps.town.tokens.some((token) => token.id === 'town-scout'), false);
  assert.equal(state.maps.town.tokens.some((token) => token.id === 'town-scout'), true);
  assert.throws(() => removeToken(next, 'town-scout'), /not on this map/);
});

test('timer start, elapsed time, pause, resume, and reset are accurate', () => {
  const state = createInitialState();
  const started = startTimer(state, 1_000);
  assert.equal(started.timer.running, true);
  assert.equal(elapsedSeconds(started.timer, 61_000), 60);
  const paused = pauseTimer(started, 61_000);
  assert.equal(paused.timer.elapsedSeconds, 60);
  assert.equal(paused.timer.running, false);
  assert.equal(elapsedSeconds(paused.timer, 90_000), 60);
  const resumed = startTimer(paused, 70_000);
  assert.equal(elapsedSeconds(resumed.timer, 75_000), 65);
  const reset = resetTimer(resumed);
  assert.deepEqual(reset.timer, { elapsedSeconds: 0, running: false, startedAt: null });
});

test('invalid saved data falls back to a fresh state', () => {
  assert.deepEqual(normalizeState(null), createInitialState());
  assert.deepEqual(normalizeState({ version: 99 }), createInitialState());
  assert.deepEqual(normalizeState('bad'), createInitialState());
});

test('saved data is normalized and unsafe values are discarded', () => {
  const state = createInitialState();
  state.currentMapId = 'missing';
  state.maps.town.tokens = [
    { id: 'valid', name: ' Valid hero ', kind: 'player', x: 1, y: 1, hp: 99, maxHp: 10, color: 'red' },
    { id: 'valid', name: 'Duplicate', kind: 'player', x: 2, y: 2, hp: 5, maxHp: 10, color: '#55c7b4' },
    { id: 'bad-position', name: 'Bad', kind: 'enemy', x: 99, y: 2, hp: 5, maxHp: 10, color: '#e46f61' },
  ];
  state.maps.town.fog = ['1,1', '1,1', '99,1', 'bad', '01,1'];
  const normalized = normalizeState(state);
  assert.equal(normalized.currentMapId, 'town');
  assert.equal(normalized.maps.town.tokens.length, 1);
  assert.equal(normalized.maps.town.tokens[0].name, 'Valid hero');
  assert.equal(normalized.maps.town.tokens[0].hp, 10);
  assert.equal(normalized.maps.town.tokens[0].color, '#55c7b4');
  assert.deepEqual(normalized.maps.town.fog, ['1,1']);
});

test('normalization prevents generated id collisions and preserves running timers', () => {
  const state = createInitialState();
  state.maps.town.tokens.push({ id: 'token-100', name: 'Existing', kind: 'npc', x: 0, y: 0, hp: 1, maxHp: 1, color: '#d7aa5b' });
  state.nextTokenId = 100;
  state.timer = { elapsedSeconds: 12, running: true, startedAt: 1_000 };
  const normalized = normalizeState(JSON.parse(JSON.stringify(state)));
  assert.equal(normalized.nextTokenId, 101);
  assert.equal(normalized.timer.running, true);
  assert.equal(elapsedSeconds(normalized.timer, 13_000), 24);
  const added = addToken(normalized, { name: 'New', kind: 'npc', maxHp: 2 });
  assert.equal(added.token.id, 'token-101');
});
