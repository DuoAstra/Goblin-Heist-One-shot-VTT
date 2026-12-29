import { GRID, MAPS, TOKEN_COLORS, getMapDefinition } from './data.js';

export const STATE_VERSION = 1;
export const TOKEN_KINDS = new Set(['player', 'enemy', 'npc']);

export function cellKey(x, y) {
  return `${x},${y}`;
}

export function isValidCell(x, y) {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < GRID.columns && y < GRID.rows;
}

export function allCellKeys() {
  const keys = [];
  for (let y = 0; y < GRID.rows; y += 1) {
    for (let x = 0; x < GRID.columns; x += 1) {
      keys.push(cellKey(x, y));
    }
  }
  return keys;
}

function isInRect(x, y, rect) {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

function startingFog(map) {
  if (map.id === 'town') {
    return [];
  }
  return allCellKeys().filter((key) => {
    const [x, y] = key.split(',').map(Number);
    return !map.initiallyRevealed.some((rect) => isInRect(x, y, rect));
  });
}

export function createInitialState() {
  const maps = {};
  for (const map of MAPS) {
    maps[map.id] = {
      tokens: map.tokens.map((token) => ({ ...token })),
      fog: startingFog(map),
    };
  }
  return {
    version: STATE_VERSION,
    currentMapId: 'town',
    dmMode: true,
    nextTokenId: 100,
    maps,
    timer: {
      elapsedSeconds: 0,
      running: false,
      startedAt: null,
    },
  };
}

function updateMap(state, mapId, update) {
  return {
    ...state,
    maps: {
      ...state.maps,
      [mapId]: {
        ...state.maps[mapId],
        ...update,
      },
    },
  };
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

export function moveToken(state, tokenId, x, y) {
  if (!isValidCell(x, y)) {
    throw new Error('Choose a square inside the map.');
  }
  const mapId = state.currentMapId;
  const map = state.maps[mapId];
  const token = map.tokens.find((item) => item.id === tokenId);
  if (!token) {
    throw new Error('Select a creature before choosing a square.');
  }
  if (map.tokens.some((item) => item.id !== tokenId && item.x === x && item.y === y)) {
    throw new Error('That square is already occupied.');
  }
  return updateMap(state, mapId, {
    tokens: map.tokens.map((item) => item.id === tokenId ? { ...item, x, y } : item),
  });
}

export function setFogCell(state, x, y, hidden) {
  if (!isValidCell(x, y)) {
    throw new Error('That square is outside the map.');
  }
  const mapId = state.currentMapId;
  const key = cellKey(x, y);
  const fog = state.maps[mapId].fog;
  const nextFog = hidden ? [...new Set([...fog, key])] : fog.filter((item) => item !== key);
  return updateMap(state, mapId, { fog: nextFog });
}

export function setAllFog(state, hidden) {
  return updateMap(state, state.currentMapId, { fog: hidden ? allCellKeys() : [] });
}

function firstOpenCell(tokens) {
  const occupied = new Set(tokens.map((token) => cellKey(token.x, token.y)));
  const cells = [];
  for (let y = 0; y < GRID.rows; y += 1) {
    for (let x = 0; x < GRID.columns; x += 1) {
      cells.push({ x, y });
    }
  }
  cells.sort((a, b) => {
    const distanceA = Math.abs(a.x - 5.5) + Math.abs(a.y - 7);
    const distanceB = Math.abs(b.x - 5.5) + Math.abs(b.y - 7);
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
  const map = state.maps[mapId];
  const position = firstOpenCell(map.tokens);
  const id = `token-${state.nextTokenId}`;
  const token = {
    id,
    name,
    kind,
    ...position,
    hp: maxHp,
    maxHp,
    color: TOKEN_COLORS[kind],
  };
  return {
    state: {
      ...updateMap(state, mapId, { tokens: [...map.tokens, token] }),
      nextTokenId: state.nextTokenId + 1,
    },
    token,
  };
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

export function elapsedSeconds(timer, now = Date.now()) {
  const base = Number.isFinite(timer.elapsedSeconds) ? Math.max(0, timer.elapsedSeconds) : 0;
  if (!timer.running || !Number.isFinite(timer.startedAt)) {
    return Math.floor(base);
  }
  return Math.floor(base + Math.max(0, now - timer.startedAt) / 1000);
}

export function startTimer(state, now = Date.now()) {
  if (state.timer.running) {
    return state;
  }
  return {
    ...state,
    timer: { elapsedSeconds: elapsedSeconds(state.timer, now), running: true, startedAt: now },
  };
}

export function pauseTimer(state, now = Date.now()) {
  if (!state.timer.running) {
    return state;
  }
  return {
    ...state,
    timer: { elapsedSeconds: elapsedSeconds(state.timer, now), running: false, startedAt: null },
  };
}

export function resetTimer(state) {
  return { ...state, timer: { elapsedSeconds: 0, running: false, startedAt: null } };
}

function normalizeToken(token) {
  if (!token || typeof token.id !== 'string' || !TOKEN_KINDS.has(token.kind) || !isValidCell(token.x, token.y)) {
    return null;
  }
  const maxHp = Math.round(Number(token.maxHp));
  if (!Number.isFinite(maxHp) || maxHp < 1 || maxHp > 999) {
    return null;
  }
  const hp = Math.round(Number(token.hp));
  const color = typeof token.color === 'string' && /^#[0-9a-f]{6}$/i.test(token.color) ? token.color : TOKEN_COLORS[token.kind];
  return {
    id: token.id.slice(0, 80),
    name: String(token.name ?? 'Unnamed').trim().slice(0, 40) || 'Unnamed',
    kind: token.kind,
    x: token.x,
    y: token.y,
    hp: Number.isFinite(hp) ? Math.max(0, Math.min(maxHp, hp)) : maxHp,
    maxHp,
    color,
  };
}

function normalizeTokens(tokens, fallback) {
  if (!Array.isArray(tokens)) {
    return fallback.map((token) => ({ ...token }));
  }
  const ids = new Set();
  const occupied = new Set();
  const normalized = [];
  for (const candidate of tokens) {
    const token = normalizeToken(candidate);
    if (!token || ids.has(token.id) || occupied.has(cellKey(token.x, token.y))) {
      continue;
    }
    ids.add(token.id);
    occupied.add(cellKey(token.x, token.y));
    normalized.push(token);
  }
  return normalized;
}

export function normalizeState(value) {
  const initial = createInitialState();
  if (!value || value.version !== STATE_VERSION || !value.maps || typeof value.maps !== 'object') {
    return initial;
  }
  const maps = {};
  const usedIds = new Set();
  for (const definition of MAPS) {
    const saved = value.maps[definition.id];
    const tokens = normalizeTokens(saved?.tokens, initial.maps[definition.id].tokens);
    tokens.forEach((token) => usedIds.add(token.id));
    const fog = Array.isArray(saved?.fog)
      ? [...new Set(saved.fog.filter((key) => {
        if (typeof key !== 'string') return false;
        const [x, y] = key.split(',').map(Number);
        return isValidCell(x, y) && key === cellKey(x, y);
      }))]
      : initial.maps[definition.id].fog;
    maps[definition.id] = { tokens, fog };
  }
  let nextTokenId = Number.isInteger(value.nextTokenId) ? Math.max(100, value.nextTokenId) : 100;
  while (usedIds.has(`token-${nextTokenId}`)) {
    nextTokenId += 1;
  }
  const savedTimer = value.timer ?? {};
  return {
    version: STATE_VERSION,
    currentMapId: getMapDefinition(value.currentMapId) ? value.currentMapId : 'town',
    dmMode: typeof value.dmMode === 'boolean' ? value.dmMode : true,
    nextTokenId,
    maps,
    timer: {
      elapsedSeconds: Number.isFinite(savedTimer.elapsedSeconds) ? Math.max(0, savedTimer.elapsedSeconds) : 0,
      running: savedTimer.running === true && Number.isFinite(savedTimer.startedAt),
      startedAt: savedTimer.running === true && Number.isFinite(savedTimer.startedAt) ? savedTimer.startedAt : null,
    },
  };
}
