import {
  ADVENTURERS,
  GUBBINS,
  MAPS,
  REQUIRED_COZIES,
  SPECIAL_EVENTS,
  WEATHER,
  getCharacterTemplate,
  getMapDefinition,
} from './data.js';

export const STATE_VERSION = 2;
export const TOKEN_KINDS = new Set(['player', 'enemy', 'npc']);

const defaultColors = { player: '#55c7b4', enemy: '#e46f61', npc: '#d7aa5b' };

export function cellKey(x, y) {
  return `${x},${y}`;
}

export function isValidCell(x, y, mapId = 'town') {
  const grid = getMapDefinition(mapId)?.grid;
  return Boolean(grid) && Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < grid.columns && y < grid.rows;
}

export function allCellKeys(mapId = 'town') {
  const grid = getMapDefinition(mapId).grid;
  const keys = [];
  for (let y = 0; y < grid.rows; y += 1) {
    for (let x = 0; x < grid.columns; x += 1) {
      keys.push(cellKey(x, y));
    }
  }
  return keys;
}

function keysInRect(rect) {
  const keys = [];
  for (let y = rect.y; y < rect.y + rect.height; y += 1) {
    for (let x = rect.x; x < rect.x + rect.width; x += 1) {
      keys.push(cellKey(x, y));
    }
  }
  return keys;
}

function isInRect(x, y, rect) {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

function createDoors(map) {
  return Object.fromEntries(map.doorRooms.map((room) => [room.id, Boolean(room.open)]));
}

function fogForDoors(map, doors) {
  return map.doorRooms.filter((room) => !doors[room.id]).flatMap(keysInRect);
}

function keysAround(token, radius, mapId) {
  const grid = getMapDefinition(mapId).grid;
  const keys = [];
  for (let y = Math.max(0, token.y - radius); y <= Math.min(grid.rows - 1, token.y + radius); y += 1) {
    for (let x = Math.max(0, token.x - radius); x <= Math.min(grid.columns - 1, token.x + radius); x += 1) {
      keys.push(cellKey(x, y));
    }
  }
  return keys;
}

function startingFog(map) {
  if (map.fogMode === 'rooms') {
    return fogForDoors(map, createDoors(map));
  }
  if (map.fogMode !== 'town') {
    return [];
  }
  const revealed = new Set(map.tokens.filter((token) => token.kind === 'player').flatMap((token) => keysAround(token, map.visionRadius, map.id)));
  return allCellKeys(map.id).filter((key) => !revealed.has(key));
}

function initialLocation(map) {
  return {
    defenseDc: null,
    residents: map.rules?.residents?.fixed ?? null,
    unlocked: map.rules?.externalUnlocked ?? false,
    inventory: map.rules?.inventory ?? '',
    notes: map.rules?.special ?? '',
  };
}

function initialCampaign() {
  return {
    weather: 'snowing',
    adventurerId: 'bill',
    pursuitLevel: 2,
    forcedOutcome: null,
    cozy: {
      required: Object.fromEntries(REQUIRED_COZIES.map((item) => [item.id, false])),
      specialCozies: [null, null, null],
      points: 0,
    },
    locations: Object.fromEntries(MAPS.filter((map) => map.parent).map((map) => [map.id, initialLocation(map)])),
    lastGubbin: null,
    lastEvent: null,
  };
}

export function createInitialState() {
  const maps = {};
  for (const map of MAPS) {
    maps[map.id] = {
      tokens: map.tokens.map((token) => ({ ...token })),
      doors: createDoors(map),
      fog: startingFog(map),
    };
  }
  return {
    version: STATE_VERSION,
    currentMapId: 'town',
    dmMode: true,
    nextTokenId: 100,
    maps,
    campaign: initialCampaign(),
    timer: { elapsedSeconds: 0, running: false, startedAt: null },
    countdown: {
      durationSeconds: 1800,
      remainingSeconds: 1800,
      running: false,
      startedAt: null,
      label: '30 minutes',
      effect: 'pursuit',
    },
  };
}

function updateMap(state, mapId, update) {
  return {
    ...state,
    maps: {
      ...state.maps,
      [mapId]: { ...state.maps[mapId], ...update },
    },
  };
}

function updateCampaign(state, update) {
  return { ...state, campaign: { ...state.campaign, ...update } };
}

export function navigate(state, mapId) {
  if (!getMapDefinition(mapId)) {
    throw new Error('That location does not exist.');
  }
  return { ...state, currentMapId: mapId };
}

export function setDmMode(state, dmMode) {
  return { ...state, dmMode: Boolean(dmMode) };
}

export function setDoor(state, roomId, open) {
  const mapId = state.currentMapId;
  const definition = getMapDefinition(mapId);
  if (definition.fogMode !== 'rooms' || !definition.doorRooms.some((room) => room.id === roomId)) {
    throw new Error('That door is not on this map.');
  }
  const doors = { ...state.maps[mapId].doors, [roomId]: Boolean(open) };
  return updateMap(state, mapId, { doors, fog: fogForDoors(definition, doors) });
}

export function moveToken(state, tokenId, x, y) {
  const mapId = state.currentMapId;
  const definition = getMapDefinition(mapId);
  const map = state.maps[mapId];
  if (!isValidCell(x, y, mapId)) {
    throw new Error('Choose a square inside the map.');
  }
  const token = map.tokens.find((item) => item.id === tokenId);
  if (!token) {
    throw new Error('Select a creature before choosing a square.');
  }
  if (map.tokens.some((item) => item.id !== tokenId && item.x === x && item.y === y)) {
    throw new Error('That square is already occupied.');
  }
  const targetRoom = definition.doorRooms.find((room) => isInRect(x, y, room));
  const currentRoom = definition.doorRooms.find((room) => isInRect(token.x, token.y, room));
  if (targetRoom && !map.doors[targetRoom.id] && currentRoom?.id !== targetRoom.id) {
    throw new Error(`Open ${targetRoom.name} before entering.`);
  }
  const tokens = map.tokens.map((item) => item.id === tokenId ? { ...item, x, y } : item);
  let fog = map.fog;
  if (definition.fogMode === 'town' && token.kind === 'player') {
    const revealed = new Set(keysAround({ ...token, x, y }, definition.visionRadius, mapId));
    fog = fog.filter((key) => !revealed.has(key));
  }
  return updateMap(state, mapId, { tokens, fog });
}

export function setFogCell(state, x, y, hidden) {
  const mapId = state.currentMapId;
  const definition = getMapDefinition(mapId);
  if (definition.fogMode !== 'town') {
    throw new Error('Fog brushes are only available on the town map. Use doors inside buildings.');
  }
  if (!isValidCell(x, y, mapId)) {
    throw new Error('That square is outside the map.');
  }
  const key = cellKey(x, y);
  const fog = state.maps[mapId].fog;
  const nextFog = hidden ? [...new Set([...fog, key])] : fog.filter((item) => item !== key);
  return updateMap(state, mapId, { fog: nextFog });
}

export function setAllFog(state, hidden) {
  const mapId = state.currentMapId;
  if (getMapDefinition(mapId).fogMode !== 'town') {
    throw new Error('Bulk fog controls are only available on the town map.');
  }
  return updateMap(state, mapId, { fog: hidden ? allCellKeys(mapId) : [] });
}

function firstOpenCell(tokens, mapId) {
  const definition = getMapDefinition(mapId);
  const grid = definition.grid;
  const occupied = new Set(tokens.map((token) => cellKey(token.x, token.y)));
  for (const portal of [...definition.houses, ...definition.exits]) {
    keysInRect(portal).forEach((key) => occupied.add(key));
  }
  for (const room of definition.doorRooms) {
    keysInRect(room).forEach((key) => occupied.add(key));
    occupied.add(cellKey(room.door.x, room.door.y));
  }
  const cells = [];
  for (let y = 0; y < grid.rows; y += 1) {
    for (let x = 0; x < grid.columns; x += 1) {
      cells.push({ x, y });
    }
  }
  cells.sort((a, b) => {
    const distanceA = Math.abs(a.x - (grid.columns - 1) / 2) + Math.abs(a.y - (grid.rows - 1));
    const distanceB = Math.abs(b.x - (grid.columns - 1) / 2) + Math.abs(b.y - (grid.rows - 1));
    return distanceA - distanceB || a.y - b.y || a.x - b.x;
  });
  const open = cells.find((cell) => !occupied.has(cellKey(cell.x, cell.y)));
  if (!open) {
    throw new Error('This map has no open squares.');
  }
  return open;
}

export function addToken(state, details) {
  const name = String(details.name ?? '').trim();
  const kind = details.kind;
  const maxHp = Number(details.maxHp);
  if (!name || name.length > 40) {
    throw new Error('Enter a name between 1 and 40 characters.');
  }
  if (!TOKEN_KINDS.has(kind)) {
    throw new Error('Choose player, enemy, or NPC.');
  }
  if (!Number.isInteger(maxHp) || maxHp < 1 || maxHp > 999) {
    throw new Error('Maximum HP must be a whole number from 1 to 999.');
  }
  const mapId = state.currentMapId;
  const definition = getMapDefinition(mapId);
  const map = state.maps[mapId];
  const position = firstOpenCell(map.tokens, mapId);
  const id = `token-${state.nextTokenId}`;
  const color = typeof details.color === 'string' && /^#[0-9a-f]{6}$/i.test(details.color) ? details.color : defaultColors[kind];
  const token = {
    id,
    templateId: typeof details.templateId === 'string' ? details.templateId.slice(0, 80) : null,
    name,
    kind,
    ...position,
    hp: maxHp,
    maxHp,
    color,
    ac: Number.isInteger(details.ac) ? details.ac : null,
    speed: Number.isInteger(details.speed) ? details.speed : null,
    ability: String(details.ability ?? '').slice(0, 300),
    exhaustion: Number.isInteger(details.exhaustion) ? Math.max(0, Math.min(6, details.exhaustion)) : 0,
    gubbinId: details.gubbinId ?? null,
  };
  let nextMap = { tokens: [...map.tokens, token] };
  if (definition.fogMode === 'town' && kind === 'player') {
    const revealed = new Set(keysAround(token, definition.visionRadius, mapId));
    nextMap.fog = map.fog.filter((key) => !revealed.has(key));
  }
  return {
    state: {
      ...updateMap(state, mapId, nextMap),
      nextTokenId: state.nextTokenId + 1,
    },
    token,
  };
}

export function addCampaignCharacter(state, templateId) {
  const template = getCharacterTemplate(templateId);
  if (!template) {
    throw new Error('That campaign character does not exist.');
  }
  return addToken(state, {
    name: template.name,
    kind: template.kind,
    maxHp: template.hp,
    color: template.color,
    templateId: template.id,
    ac: template.ac,
    speed: template.speed,
    ability: template.ability,
  });
}

export function removeToken(state, tokenId) {
  const mapId = state.currentMapId;
  const map = state.maps[mapId];
  if (!map.tokens.some((token) => token.id === tokenId)) {
    throw new Error('That creature is not on this map.');
  }
  return updateMap(state, mapId, { tokens: map.tokens.filter((token) => token.id !== tokenId) });
}

export function adjustHp(state, tokenId, delta) {
  if (!Number.isInteger(delta)) {
    throw new Error('HP changes must be whole numbers.');
  }
  const mapId = state.currentMapId;
  const map = state.maps[mapId];
  const token = map.tokens.find((item) => item.id === tokenId);
  if (!token) {
    throw new Error('That creature is not on this map.');
  }
  const hp = Math.max(0, Math.min(token.maxHp, token.hp + delta));
  return updateMap(state, mapId, {
    tokens: map.tokens.map((item) => item.id === tokenId ? { ...item, hp } : item),
  });
}

export function updateTokenDetails(state, tokenId, patch) {
  const mapId = state.currentMapId;
  const map = state.maps[mapId];
  const token = map.tokens.find((item) => item.id === tokenId);
  if (!token) {
    throw new Error('That creature is not on this map.');
  }
  const update = {};
  if (Object.hasOwn(patch, 'exhaustion')) {
    if (!Number.isInteger(patch.exhaustion) || patch.exhaustion < 0 || patch.exhaustion > 6) {
      throw new Error('Exhaustion must be between 0 and 6.');
    }
    update.exhaustion = patch.exhaustion;
  }
  if (Object.hasOwn(patch, 'gubbinId')) {
    const gubbinId = patch.gubbinId;
    if (gubbinId !== null && (!Number.isInteger(Number(gubbinId)) || Number(gubbinId) < 0 || Number(gubbinId) >= GUBBINS.length)) {
      throw new Error('That gubbin does not exist.');
    }
    update.gubbinId = gubbinId === null ? null : String(gubbinId);
  }
  return updateMap(state, mapId, {
    tokens: map.tokens.map((item) => item.id === tokenId ? { ...item, ...update } : item),
  });
}

export function setWeather(state, weatherId) {
  if (!WEATHER.some((weather) => weather.id === weatherId)) {
    throw new Error('That weather condition does not exist.');
  }
  return updateCampaign(state, { weather: weatherId });
}

export function setAdventurer(state, adventurerId) {
  if (!ADVENTURERS.some((adventurer) => adventurer.id === adventurerId)) {
    throw new Error('That adventurer does not exist.');
  }
  return updateCampaign(state, { adventurerId });
}

export function adjustPursuit(state, delta) {
  if (!Number.isInteger(delta)) {
    throw new Error('Pursuit changes must be whole numbers.');
  }
  return updateCampaign(state, { pursuitLevel: Math.max(0, Math.min(99, state.campaign.pursuitLevel + delta)) });
}

export function updateLocation(state, mapId, patch) {
  if (!state.campaign.locations[mapId]) {
    throw new Error('That location does not have campaign rules.');
  }
  const current = state.campaign.locations[mapId];
  const next = { ...current };
  for (const field of ['defenseDc', 'residents']) {
    if (Object.hasOwn(patch, field)) {
      const value = patch[field];
      if (value !== null && (!Number.isInteger(value) || value < 0 || value > 999)) {
        throw new Error(`${field} must be a whole number from 0 to 999.`);
      }
      next[field] = value;
    }
  }
  if (Object.hasOwn(patch, 'unlocked')) {
    next.unlocked = Boolean(patch.unlocked);
  }
  for (const field of ['inventory', 'notes']) {
    if (Object.hasOwn(patch, field)) {
      next[field] = String(patch[field]).slice(0, 2000);
    }
  }
  return updateCampaign(state, { locations: { ...state.campaign.locations, [mapId]: next } });
}

function rollFormula(formula, random) {
  if (Number.isInteger(formula.fixed)) {
    return formula.fixed;
  }
  let total = formula.modifier ?? 0;
  for (let index = 0; index < formula.count; index += 1) {
    total += Math.floor(random() * formula.sides) + 1;
  }
  return total;
}

export function rollLocation(state, mapId = state.currentMapId, random = Math.random) {
  const definition = getMapDefinition(mapId);
  if (!definition?.rules) {
    throw new Error('That location does not have rollable rules.');
  }
  const defenseDc = rollFormula(definition.rules.defense, random);
  const residents = rollFormula(definition.rules.residents, random);
  const unlocked = definition.rules.externalUnlocked
    ? true
    : Number.isInteger(definition.rules.unlockedBelow)
      ? defenseDc < definition.rules.unlockedBelow
      : false;
  return updateLocation(state, mapId, { defenseDc, residents, unlocked });
}

export function setCozyRequired(state, itemId, completed) {
  if (!REQUIRED_COZIES.some((item) => item.id === itemId)) {
    throw new Error('That shopping list item does not exist.');
  }
  return updateCampaign(state, {
    cozy: {
      ...state.campaign.cozy,
      required: { ...state.campaign.cozy.required, [itemId]: Boolean(completed) },
    },
  });
}

export function setSpecialCozy(state, index, value) {
  if (!Number.isInteger(index) || index < 0 || index > 2 || (value !== null && (!Number.isInteger(value) || value < 1 || value > 20))) {
    throw new Error('Choose a special cozy from 1 to 20.');
  }
  const specialCozies = [...state.campaign.cozy.specialCozies];
  specialCozies[index] = value;
  return updateCampaign(state, { cozy: { ...state.campaign.cozy, specialCozies } });
}

export function rollSpecialCozies(state, random = Math.random) {
  const specialCozies = Array.from({ length: 3 }, () => Math.floor(random() * 20) + 1);
  return updateCampaign(state, { cozy: { ...state.campaign.cozy, specialCozies } });
}

export function setCozyPoints(state, points) {
  if (!Number.isInteger(points) || points < 0 || points > 999) {
    throw new Error('Cozy points must be a whole number from 0 to 999.');
  }
  return updateCampaign(state, { cozy: { ...state.campaign.cozy, points } });
}

export function cozyOutcome(state) {
  if (state.campaign.forcedOutcome === 'failure') {
    return 'Failure · The three hour limit has passed.';
  }
  const points = state.campaign.cozy.points;
  if (points < 21) return 'Failure · Fewer than 21 cozy points.';
  if (points <= 26) return 'Success · 21–26 cozy points.';
  return 'Great success · 27 or more cozy points!';
}

export function rollGubbin(state, random = Math.random) {
  return updateCampaign(state, { lastGubbin: Math.floor(random() * GUBBINS.length) + 1 });
}

export function rollSpecialEvent(state, indoor, random = Math.random) {
  const roll = Math.floor(random() * SPECIAL_EVENTS.length) + 1;
  const event = SPECIAL_EVENTS[roll - 1];
  return updateCampaign(state, {
    lastEvent: {
      roll,
      indoor: Boolean(indoor),
      text: indoor ? event.indoor : event.outdoor,
    },
  });
}

export function elapsedSeconds(timer, now = Date.now()) {
  const base = Number.isFinite(timer.elapsedSeconds) ? Math.max(0, timer.elapsedSeconds) : 0;
  if (!timer.running || !Number.isFinite(timer.startedAt)) {
    return Math.floor(base);
  }
  return Math.floor(base + Math.max(0, now - timer.startedAt) / 1000);
}

export function startTimer(state, now = Date.now()) {
  if (state.timer.running) return state;
  return { ...state, timer: { elapsedSeconds: elapsedSeconds(state.timer, now), running: true, startedAt: now } };
}

export function pauseTimer(state, now = Date.now()) {
  if (!state.timer.running) return state;
  return { ...state, timer: { elapsedSeconds: elapsedSeconds(state.timer, now), running: false, startedAt: null } };
}

export function resetTimer(state) {
  return { ...state, timer: { elapsedSeconds: 0, running: false, startedAt: null } };
}

export function countdownRemaining(countdown, now = Date.now()) {
  const base = Number.isFinite(countdown.remainingSeconds) ? Math.max(0, countdown.remainingSeconds) : 0;
  if (!countdown.running || !Number.isFinite(countdown.startedAt)) {
    return Math.floor(base);
  }
  return Math.max(0, Math.floor(base) - Math.floor(Math.max(0, now - countdown.startedAt) / 1000));
}

function countdownLabel(seconds) {
  if (seconds >= 3600 && seconds % 3600 === 0) return `${seconds / 3600} hour${seconds === 3600 ? '' : 's'}`;
  return `${Math.floor(seconds / 60)} minutes`;
}

export function setCountdownPreset(state, seconds) {
  if (!Number.isInteger(seconds) || seconds < 60 || seconds > 10800) {
    throw new Error('Countdowns must be between 1 minute and 3 hours.');
  }
  return {
    ...state,
    countdown: {
      durationSeconds: seconds,
      remainingSeconds: seconds,
      running: false,
      startedAt: null,
      label: countdownLabel(seconds),
      effect: seconds === 1800 ? 'pursuit' : seconds === 10800 ? 'failure' : 'none',
    },
  };
}

export function startCountdown(state, now = Date.now()) {
  if (state.countdown.running) return state;
  const remaining = countdownRemaining(state.countdown, now);
  return {
    ...state,
    countdown: {
      ...state.countdown,
      remainingSeconds: remaining === 0 ? state.countdown.durationSeconds : remaining,
      running: true,
      startedAt: now,
    },
  };
}

export function pauseCountdown(state, now = Date.now()) {
  if (!state.countdown.running) return state;
  return {
    ...state,
    countdown: {
      ...state.countdown,
      remainingSeconds: countdownRemaining(state.countdown, now),
      running: false,
      startedAt: null,
    },
  };
}

export function resetCountdown(state) {
  return {
    ...state,
    countdown: {
      ...state.countdown,
      remainingSeconds: state.countdown.durationSeconds,
      running: false,
      startedAt: null,
    },
  };
}

export function advanceCountdown(state, now = Date.now()) {
  if (!state.countdown.running || countdownRemaining(state.countdown, now) > 0) {
    return state;
  }
  let next = {
    ...state,
    countdown: { ...state.countdown, remainingSeconds: 0, running: false, startedAt: null },
  };
  if (state.countdown.effect === 'pursuit') {
    next = adjustPursuit(next, 1);
  } else if (state.countdown.effect === 'failure') {
    next = updateCampaign(next, { forcedOutcome: 'failure' });
  }
  return next;
}

function normalizeToken(token, mapId) {
  if (!token || typeof token.id !== 'string' || !token.id || !TOKEN_KINDS.has(token.kind) || !isValidCell(token.x, token.y, mapId)) {
    return null;
  }
  const maxHp = Math.round(Number(token.maxHp));
  if (!Number.isFinite(maxHp) || maxHp < 1 || maxHp > 999) return null;
  const hp = Math.round(Number(token.hp));
  const color = typeof token.color === 'string' && /^#[0-9a-f]{6}$/i.test(token.color) ? token.color : defaultColors[token.kind];
  const gubbinIndex = Number(token.gubbinId);
  return {
    id: token.id.slice(0, 80),
    templateId: typeof token.templateId === 'string' ? token.templateId.slice(0, 80) : null,
    name: String(token.name ?? 'Unnamed').trim().slice(0, 40) || 'Unnamed',
    kind: token.kind,
    x: token.x,
    y: token.y,
    hp: Number.isFinite(hp) ? Math.max(0, Math.min(maxHp, hp)) : maxHp,
    maxHp,
    color,
    ac: Number.isInteger(token.ac) ? token.ac : null,
    speed: Number.isInteger(token.speed) ? token.speed : null,
    ability: String(token.ability ?? '').slice(0, 300),
    exhaustion: Number.isInteger(token.exhaustion) ? Math.max(0, Math.min(6, token.exhaustion)) : 0,
    gubbinId: token.gubbinId !== null && Number.isInteger(gubbinIndex) && gubbinIndex >= 0 && gubbinIndex < GUBBINS.length ? String(gubbinIndex) : null,
  };
}

function normalizeTokens(tokens, fallback, mapId) {
  if (!Array.isArray(tokens)) {
    return fallback.map((token) => ({ ...token }));
  }
  const ids = new Set();
  const occupied = new Set();
  const normalized = [];
  for (const candidate of tokens) {
    const token = normalizeToken(candidate, mapId);
    if (!token || ids.has(token.id) || occupied.has(cellKey(token.x, token.y))) continue;
    ids.add(token.id);
    occupied.add(cellKey(token.x, token.y));
    normalized.push(token);
  }
  return normalized;
}

function normalizeTimer(timer) {
  return {
    elapsedSeconds: Number.isFinite(timer?.elapsedSeconds) ? Math.max(0, timer.elapsedSeconds) : 0,
    running: timer?.running === true && Number.isFinite(timer.startedAt),
    startedAt: timer?.running === true && Number.isFinite(timer.startedAt) ? timer.startedAt : null,
  };
}

function normalizeCountdown(countdown, fallback) {
  const durationSeconds = Number.isInteger(countdown?.durationSeconds) && countdown.durationSeconds >= 60 && countdown.durationSeconds <= 10800
    ? countdown.durationSeconds
    : fallback.durationSeconds;
  const remainingSeconds = Number.isFinite(countdown?.remainingSeconds)
    ? Math.max(0, Math.min(durationSeconds, countdown.remainingSeconds))
    : durationSeconds;
  const running = countdown?.running === true && Number.isFinite(countdown.startedAt) && remainingSeconds > 0;
  return {
    durationSeconds,
    remainingSeconds,
    running,
    startedAt: running ? countdown.startedAt : null,
    label: typeof countdown?.label === 'string' ? countdown.label.slice(0, 40) : fallback.label,
    effect: ['none', 'pursuit', 'failure'].includes(countdown?.effect) ? countdown.effect : fallback.effect,
  };
}

function normalizeCampaign(campaign, fallback) {
  const cozy = campaign?.cozy ?? {};
  const locations = {};
  for (const map of MAPS.filter((item) => item.parent)) {
    const saved = campaign?.locations?.[map.id] ?? fallback.locations[map.id];
    locations[map.id] = {
      defenseDc: Number.isInteger(saved.defenseDc) && saved.defenseDc >= 0 && saved.defenseDc <= 999 ? saved.defenseDc : null,
      residents: Number.isInteger(saved.residents) && saved.residents >= 0 && saved.residents <= 999 ? saved.residents : null,
      unlocked: typeof saved.unlocked === 'boolean' ? saved.unlocked : false,
      inventory: String(saved.inventory ?? '').slice(0, 2000),
      notes: String(saved.notes ?? '').slice(0, 2000),
    };
  }
  return {
    weather: WEATHER.some((weather) => weather.id === campaign?.weather) ? campaign.weather : fallback.weather,
    adventurerId: ADVENTURERS.some((adventurer) => adventurer.id === campaign?.adventurerId) ? campaign.adventurerId : fallback.adventurerId,
    pursuitLevel: Number.isInteger(campaign?.pursuitLevel) ? Math.max(0, Math.min(99, campaign.pursuitLevel)) : fallback.pursuitLevel,
    forcedOutcome: campaign?.forcedOutcome === 'failure' ? 'failure' : null,
    cozy: {
      required: Object.fromEntries(REQUIRED_COZIES.map((item) => [item.id, campaign?.cozy?.required?.[item.id] === true])),
      specialCozies: Array.from({ length: 3 }, (_, index) => {
        const value = cozy.specialCozies?.[index];
        return Number.isInteger(value) && value >= 1 && value <= 20 ? value : null;
      }),
      points: Number.isInteger(cozy.points) ? Math.max(0, Math.min(999, cozy.points)) : 0,
    },
    locations,
    lastGubbin: Number.isInteger(campaign?.lastGubbin) && campaign.lastGubbin >= 1 && campaign.lastGubbin <= GUBBINS.length ? campaign.lastGubbin : null,
    lastEvent: Number.isInteger(campaign?.lastEvent?.roll) && campaign.lastEvent.roll >= 1 && campaign.lastEvent.roll <= SPECIAL_EVENTS.length
      ? { roll: campaign.lastEvent.roll, indoor: campaign.lastEvent.indoor === true, text: String(campaign.lastEvent.text ?? '').slice(0, 500) }
      : null,
  };
}

function migrateLegacyState(value) {
  const migrated = createInitialState();
  migrated.dmMode = typeof value.dmMode === 'boolean' ? value.dmMode : true;
  migrated.nextTokenId = Number.isInteger(value.nextTokenId) ? value.nextTokenId : 100;
  migrated.timer = normalizeTimer(value.timer);
  if (getMapDefinition(value.currentMapId)) migrated.currentMapId = value.currentMapId;
  for (const mapId of ['town', 'tavern', 'smithy', 'shrine']) {
    const saved = value.maps?.[mapId];
    if (!saved) continue;
    const scale = mapId === 'town' ? 2 : 1;
    if (Array.isArray(saved.tokens)) {
      migrated.maps[mapId].tokens = saved.tokens.map((token) => ({
        ...token,
        x: Number.isInteger(token.x) ? token.x * scale : token.x,
        y: Number.isInteger(token.y) ? token.y * scale : token.y,
      }));
    }
    if (mapId === 'town' && Array.isArray(saved.fog)) {
      migrated.maps[mapId].fog = saved.fog.map((key) => {
        const [x, y] = String(key).split(',').map(Number);
        return cellKey(x * scale, y * scale);
      });
    }
  }
  return migrated;
}

export function normalizeState(value) {
  if (value?.version === 1) {
    value = migrateLegacyState(value);
  }
  const initial = createInitialState();
  if (!value || value.version !== STATE_VERSION || !value.maps || typeof value.maps !== 'object') {
    return initial;
  }
  const maps = {};
  const usedIds = new Set();
  for (const definition of MAPS) {
    const saved = value.maps[definition.id];
    const tokens = normalizeTokens(saved?.tokens, initial.maps[definition.id].tokens, definition.id);
    tokens.forEach((token) => usedIds.add(token.id));
    const doors = createDoors(definition);
    for (const room of definition.doorRooms) {
      if (typeof saved?.doors?.[room.id] === 'boolean') doors[room.id] = saved.doors[room.id];
    }
    let fog;
    if (definition.fogMode === 'rooms') {
      fog = fogForDoors(definition, doors);
    } else if (Array.isArray(saved?.fog)) {
      fog = [...new Set(saved.fog.filter((key) => {
        if (typeof key !== 'string') return false;
        const [x, y] = key.split(',').map(Number);
        return isValidCell(x, y, definition.id) && key === cellKey(x, y);
      }))];
    } else {
      fog = initial.maps[definition.id].fog;
    }
    maps[definition.id] = { tokens, doors, fog };
  }
  let nextTokenId = Number.isInteger(value.nextTokenId) ? Math.max(100, value.nextTokenId) : 100;
  while (usedIds.has(`token-${nextTokenId}`)) nextTokenId += 1;
  return {
    version: STATE_VERSION,
    currentMapId: getMapDefinition(value.currentMapId) ? value.currentMapId : 'town',
    dmMode: typeof value.dmMode === 'boolean' ? value.dmMode : true,
    nextTokenId,
    maps,
    campaign: normalizeCampaign(value.campaign, initial.campaign),
    timer: normalizeTimer(value.timer),
    countdown: normalizeCountdown(value.countdown, initial.countdown),
  };
}
