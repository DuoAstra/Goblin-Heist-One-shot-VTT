import {
  ADVENTURERS,
  GOBLIN_URGES,
  GUBBINS,
  HEAT_CONDITIONS,
  LOCATION_WORLD_DESCRIPTIONS,
  MAPS,
  NPC_WORLD_PROMPTS,
  ORDINARY_COZIES,
  REQUIRED_COZIES,
  SPECIAL_COZY_OPTIONS,
  SPECIAL_EVENTS,
  WEATHER,
  WORLD_ATMOSPHERE_PROMPTS,
  WORLD_CHAOS_PROMPTS,
  WORLD_CONTENT_PROMPTS,
  getAdventurer,
  getCharacterTemplate,
  getMapDefinition,
} from './data.js';

export const STATE_VERSION = 7;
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

function doorsForLocks(map, doors, roomLocks) {
  return Object.fromEntries(map.doorRooms.map((room) => [
    room.id,
    roomLocks[room.id]?.unlocked === true && Boolean(doors[room.id]),
  ]));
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

function initialWorld(map) {
  return {
    description: LOCATION_WORLD_DESCRIPTIONS[map.id] ?? map.description ?? '',
    contents: [],
    hooks: [],
    nextId: 1,
  };
}

function initialLocation(map) {
  return {
    defenseDc: null,
    defenseRolls: [],
    residents: map.id === 'general-store' ? 3 : null,
    unlocked: map.rules?.externalUnlocked ?? null,
    roomLocks: Object.fromEntries(map.doorRooms.map((room) => [room.id, map.id === 'tavern'
      ? { dc: null, unlocked: null, rolls: [] }
      : { dc: null, unlocked: true, rolls: [] }])),
    generatedInventory: map.rules?.inventory ?? '',
    cozyDiscovery: null,
    lastEntryCheck: null,
    stableHand: false,
    lighting: null,
    guestRoomsOccupied: null,
    inventory: map.rules?.inventory ?? '',
    notes: map.rules?.special ?? '',
    world: initialWorld(map),
    lastStealthCheck: null,
  };
}

function initialCampaign() {
  return {
    weather: 'snowing',
    adventurerId: 'bill',
    pursuitLevel: 2,
    forcedOutcome: null,
    quarter: { number: 1, startedAt: null, durationSeconds: 1800, weatherRoll: null, completed: false },
    heat: {
      unlocked: 1,
      triggered: 0,
      finalThresholdUnlocked: false,
      adventurerAlerted: false,
      chaseActive: false,
      usedInteractions: [],
      interactionLog: [],
    },
    urge: { nextRollAt: null, current: null, penalty: 0 },
    inventory: [],
    cozy: {
      required: Object.fromEntries(REQUIRED_COZIES.map((item) => [item.id, false])),
      specialCozies: [null, null, null],
      points: 0,
    },
    locations: Object.fromEntries(MAPS.filter((map) => map.parent).map((map) => [map.id, initialLocation(map)])),
    magicItems: Object.fromEntries(MAPS.filter((map) => map.parent).map((map) => [map.id, { status: 'hidden', revealedBy: null, usedBy: null }])),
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
      durationSeconds: 300,
      remainingSeconds: 300,
      running: false,
      startedAt: null,
      label: '5 minutes',
      effect: 'none',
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
  const definition = getMapDefinition(mapId);
  if (!definition) {
    throw new Error('That location does not exist.');
  }
  if (state.campaign.heat?.chaseActive && mapId !== 'town') {
    throw new Error('The final Adventurer Pursuit must take place through town.');
  }
  if (definition.parent && mapId !== state.currentMapId && !state.dmMode && state.campaign.locations[mapId]?.unlocked !== true) {
    throw new Error('Entry is locked or unresolved. Ask the DM to resolve the building defenses.');
  }
  return { ...state, currentMapId: mapId };
}

export function setDmMode(state, dmMode) {
  return { ...state, dmMode: Boolean(dmMode) };
}

export function pursuitThreshold(state) {
  const base = getAdventurer(state.campaign.adventurerId).threshold;
  return state.campaign.quarter?.number === 4 && state.campaign.heat?.finalThresholdUnlocked
    ? Math.max(1, base - 3)
    : base;
}

function alertAdventurer(state) {
  return {
    ...updateCampaign(state, {
      heat: { ...state.campaign.heat, adventurerAlerted: true, chaseActive: true },
    }),
    currentMapId: 'town',
  };
}

export function triggerFinalPursuit(state) {
  const { quarter, heat, pursuitLevel } = state.campaign;
  if (quarter.completed || quarter.number !== 4 || !heat.finalThresholdUnlocked) {
    throw new Error('The final pursuit threshold unlocks in Quarter 4.');
  }
  if (pursuitLevel < pursuitThreshold(state)) {
    throw new Error(`The final pursuit threshold is ${pursuitThreshold(state)}.`);
  }
  if (heat.chaseActive) return state;
  return alertAdventurer(state);
}

export function resolvePursuit(state) {
  if (!state.campaign.heat.chaseActive) {
    throw new Error('There is no active pursuit to resolve.');
  }
  const reduction = state.campaign.adventurerId === 'elyn' ? 1 : 2;
  return updateCampaign(state, {
    pursuitLevel: Math.max(0, state.campaign.pursuitLevel - reduction),
    heat: { ...state.campaign.heat, adventurerAlerted: false, chaseActive: false },
  });
}

export function triggerHeat(state, level) {
  const { heat, quarter } = state.campaign;
  if (quarter.completed) throw new Error('The adventure is complete.');
  if (!Number.isInteger(level) || level < 1 || level > 3 || level !== heat.triggered + 1 || level > heat.unlocked) {
    throw new Error('That Heat threshold is not unlocked or cannot be triggered yet.');
  }
  return updateCampaign(state, { heat: { ...heat, triggered: level } });
}

export function heatInteractionKey(state, conditionId) {
  return `${state.campaign.quarter.number}:${conditionId}`;
}

export function interactHeat(state, conditionId) {
  const condition = HEAT_CONDITIONS.find((item) => item.id === conditionId);
  if (!condition) throw new Error('That Heat condition does not exist.');
  if (condition.level > state.campaign.heat.triggered) {
    throw new Error('That environmental condition has not been triggered.');
  }
  if (state.campaign.quarter.completed) {
    throw new Error('The adventure is complete.');
  }
  if (state.currentMapId !== 'town') {
    throw new Error('Heat interactions are available on the town map.');
  }
  const key = heatInteractionKey(state, conditionId);
  if (state.campaign.heat.usedInteractions.includes(key)) {
    throw new Error('This interaction has already been used this quarter.');
  }
  const inventory = ['loot', 'ride'].includes(condition.effect) && condition.lootName && !state.campaign.inventory.includes(condition.lootName)
    ? [...state.campaign.inventory, condition.lootName]
    : state.campaign.inventory;
  let next = updateCampaign(state, {
    inventory,
    heat: {
      ...state.campaign.heat,
      usedInteractions: [...state.campaign.heat.usedInteractions, key],
      interactionLog: [
        { conditionId, quarter: state.campaign.quarter.number, text: condition.result },
        ...state.campaign.heat.interactionLog,
      ].slice(0, 20),
    },
  });
  if (condition.effect === 'distraction') {
    next = adjustPursuit(next, -1);
  }
  return next;
}

function magicItemProgress(state, mapId = state.currentMapId) {
  return state.campaign.magicItems?.[mapId] ?? { status: 'hidden', revealedBy: null, usedBy: null };
}

function updateMagicItem(state, mapId, progress) {
  return updateCampaign(state, {
    magicItems: { ...state.campaign.magicItems, [mapId]: progress },
  });
}

export function revealMagicItem(state, tokenId) {
  const mapId = state.currentMapId;
  const definition = getMapDefinition(mapId);
  const item = definition.magicItem;
  const token = state.maps[mapId]?.tokens.find((candidate) => candidate.id === tokenId);
  if (!definition.parent || !item || !token || token.kind !== 'player' || token.x !== item.x || token.y !== item.y) return state;
  if (magicItemProgress(state, mapId).status !== 'hidden') return state;
  return updateMagicItem(state, mapId, { status: 'revealed', revealedBy: token.id, usedBy: null });
}

export function takeMagicItem(state) {
  const mapId = state.currentMapId;
  const item = getMapDefinition(mapId).magicItem;
  const progress = magicItemProgress(state, mapId);
  if (!item || progress.status !== 'revealed') throw new Error('Discover the household item before taking it.');
  const inventory = state.campaign.inventory.includes(item.name) ? state.campaign.inventory : [...state.campaign.inventory, item.name];
  return updateCampaign(updateMagicItem(state, mapId, { ...progress, status: 'taken' }), { inventory });
}

export function useMagicItem(state, runWild = false) {
  const mapId = state.currentMapId;
  const item = getMapDefinition(mapId).magicItem;
  const progress = magicItemProgress(state, mapId);
  if (!item || !['revealed', 'taken'].includes(progress.status)) throw new Error('That household item is not ready to use.');
  if (state.campaign.quarter.completed) throw new Error('The adventure is complete.');
  const lootName = ['loot', 'ride'].includes(item.effect) ? item.lootName ?? item.name : null;
  const inventory = lootName && !state.campaign.inventory.includes(lootName) ? [...state.campaign.inventory, lootName] : state.campaign.inventory;
  const text = runWild ? `${item.name} runs wild · ${item.result}` : item.result;
  let next = updateCampaign(updateMagicItem(state, mapId, { ...progress, status: 'used', usedBy: runWild ? 'wild' : 'party' }), {
    inventory,
    heat: {
      ...state.campaign.heat,
      usedInteractions: [...new Set([...state.campaign.heat.usedInteractions, `magic:${mapId}`])],
      interactionLog: [
        { conditionId: `magic:${item.id}`, quarter: state.campaign.quarter.number, text },
        ...state.campaign.heat.interactionLog,
      ].slice(0, 20),
    },
  });
  if (item.effect === 'distraction') next = adjustPursuit(next, -1);
  return next;
}

export function rollWeather(state, random = Math.random) {
  if (state.campaign.quarter.completed) throw new Error('The adventure is complete.');
  if (!Number.isFinite(state.campaign.quarter.startedAt)) throw new Error('Begin the quarter before re-rolling weather.');
  const weatherRoll = Math.floor(random() * 4) + 1;
  const weather = weatherRoll === 1 ? 'clear' : weatherRoll === 4 ? 'blizzard' : 'snowing';
  return updateCampaign(state, {
    weather,
    quarter: { ...state.campaign.quarter, weatherRoll },
  });
}

export function restartQuarter(state, now = Date.now()) {
  const quarter = state.campaign.quarter;
  if (!quarter.completed && !Number.isFinite(quarter.startedAt)) throw new Error('Begin the quarter before restarting its timer.');
  return updateCampaign(state, {
    quarter: {
      ...quarter,
      startedAt: now,
      durationSeconds: 1800,
      completed: false,
    },
    ...(quarter.completed ? { urge: { ...state.campaign.urge, nextRollAt: now + 300000 } } : {}),
  });
}

export function resetQuarters(state) {
  return updateCampaign(state, {
    weather: 'snowing',
    pursuitLevel: 2,
    forcedOutcome: null,
    quarter: { number: 1, startedAt: null, durationSeconds: 1800, weatherRoll: null, completed: false },
    heat: {
      unlocked: 1,
      triggered: 0,
      finalThresholdUnlocked: false,
      adventurerAlerted: false,
      chaseActive: false,
      usedInteractions: [],
      interactionLog: [],
    },
    urge: { nextRollAt: null, current: null, penalty: 0 },
    inventory: [],
    magicItems: initialCampaign().magicItems,
  });
}

export function beginQuarter(state, number = state.campaign.quarter.number, random = Math.random, startedAt = Date.now()) {
  if (!Number.isInteger(number) || number < 1 || number > 4) {
    throw new Error('Quarter must be between 1 and 4.');
  }
  const weatherRoll = Math.floor(random() * 4) + 1;
  const weather = weatherRoll === 1 ? 'clear' : weatherRoll === 4 ? 'blizzard' : 'snowing';
  const heat = {
    ...state.campaign.heat,
    unlocked: Math.max(state.campaign.heat.unlocked, Math.min(3, number)),
    finalThresholdUnlocked: state.campaign.heat.finalThresholdUnlocked || number === 4,
  };
  const urge = {
    ...state.campaign.urge,
    nextRollAt: state.campaign.urge.nextRollAt ?? startedAt + 300000,
  };
  return updateCampaign(state, {
    weather,
    quarter: { number, startedAt, durationSeconds: 1800, weatherRoll, completed: false },
    heat,
    urge,
  });
}

export function quarterRemaining(quarter, now = Date.now()) {
  if (quarter.completed) return 0;
  if (!Number.isFinite(quarter.startedAt)) return quarter.durationSeconds;
  return Math.max(0, quarter.durationSeconds - Math.floor(Math.max(0, now - quarter.startedAt) / 1000));
}

export function advanceQuarters(state, now = Date.now(), random = Math.random) {
  let next = state;
  let transitions = 0;
  while (transitions < 5) {
    const quarter = next.campaign.quarter;
    if (quarter.completed || !Number.isFinite(quarter.startedAt)) break;
    if (now - quarter.startedAt < quarter.durationSeconds * 1000) break;
    if (quarter.number === 4) {
      next = updateCampaign(next, {
        quarter: { ...quarter, completed: true, startedAt: null },
        heat: { ...next.campaign.heat, adventurerAlerted: false, chaseActive: false },
      });
      break;
    }
    next = beginQuarter(next, quarter.number + 1, random, quarter.startedAt + quarter.durationSeconds * 1000);
    transitions += 1;
  }
  return next;
}

export function advanceQuarterManually(state, random = Math.random, now = Date.now()) {
  const quarter = state.campaign.quarter;
  if (quarter.completed) return state;
  if (!Number.isFinite(quarter.startedAt)) {
    return beginQuarter(state, quarter.number, random, now);
  }
  if (quarter.number < 4) {
    return beginQuarter(state, quarter.number + 1, random, now);
  }
  return updateCampaign(state, {
    quarter: { ...quarter, completed: true, startedAt: null },
    heat: { ...state.campaign.heat, adventurerAlerted: false, chaseActive: false },
  });
}

export function urgeNextRemaining(urge, now = Date.now()) {
  if (!Number.isFinite(urge.nextRollAt)) return null;
  return Math.max(0, Math.ceil((urge.nextRollAt - now) / 1000));
}

export function advanceUrge(state, now = Date.now(), random = Math.random) {
  let next = state;
  let rolls = 0;
  while (!next.campaign.quarter.completed && Number.isFinite(next.campaign.urge.nextRollAt) && next.campaign.urge.nextRollAt <= now && rolls < 50) {
    const previous = next.campaign.urge.current;
    const penalty = previous && !previous.fulfilled && !previous.consequencesApplied
      ? next.campaign.urge.penalty + 1
      : next.campaign.urge.penalty;
    const roll = Math.floor(random() * 6) + 1;
    const startedAt = next.campaign.urge.nextRollAt;
    next = updateCampaign(next, {
      urge: {
        nextRollAt: startedAt + 300000,
        current: { roll, startedAt, fulfilled: false, missed: false, consequencesApplied: false },
        penalty,
      },
    });
    rolls += 1;
  }
  return next;
}

export function satisfyUrge(state, now = Date.now()) {
  const current = state.campaign.urge.current;
  if (!current) throw new Error('There is no Goblin Urge to satisfy.');
  return updateCampaign(state, {
    urge: {
      ...state.campaign.urge,
      current: { ...current, fulfilled: true, missed: false, fulfilledAt: now },
      penalty: 0,
    },
  });
}

export function missUrge(state) {
  const current = state.campaign.urge.current;
  if (state.campaign.quarter.completed) throw new Error('The adventure is complete.');
  if (!current || current.fulfilled) throw new Error('There is no unfulfilled Goblin Urge.');
  if (current.consequencesApplied) return state;
  return updateCampaign(state, {
    urge: {
      ...state.campaign.urge,
      current: { ...current, missed: true, consequencesApplied: true },
      penalty: state.campaign.urge.penalty + 1,
    },
  });
}

function setMapDoor(state, mapId, roomId, open) {
  const definition = getMapDefinition(mapId);
  if (definition.fogMode !== 'rooms' || !definition.doorRooms.some((room) => room.id === roomId)) {
    throw new Error('That door is not on this map.');
  }
  const lock = state.campaign.locations[mapId]?.roomLocks?.[roomId];
  if (open && lock && lock.unlocked !== true) {
    throw new Error(lock.unlocked === false ? 'That door is locked. Attempt entry or unlock it in the DM dashboard.' : 'That door’s defenses are unresolved. Ask the DM to roll them.');
  }
  const doors = { ...state.maps[mapId].doors, [roomId]: Boolean(open) };
  return updateMap(state, mapId, { doors, fog: fogForDoors(definition, doors) });
}

export function setDoor(state, roomId, open, mapId = state.currentMapId) {
  return setMapDoor(state, mapId, roomId, open);
}

export function setRoomLock(state, roomId, unlocked, dc, mapId = state.currentMapId) {
  const definition = getMapDefinition(mapId);
  if (!definition.doorRooms.some((room) => room.id === roomId)) throw new Error('That door is not on this map.');
  if (unlocked !== null && typeof unlocked !== 'boolean') throw new Error('Lock state must be true, false, or null.');
  if (dc !== undefined && dc !== null && (!Number.isInteger(dc) || dc < 0 || dc > 999)) throw new Error('dc must be a whole number from 0 to 999.');
  const location = state.campaign.locations[mapId];
  const current = location.roomLocks[roomId];
  const next = updateCampaign(state, {
    locations: {
      ...state.campaign.locations,
      [mapId]: {
        ...location,
        roomLocks: {
          ...location.roomLocks,
          [roomId]: { ...current, unlocked, dc: dc === undefined ? current.dc : dc },
        },
      },
    },
  });
  return unlocked === true ? next : setMapDoor(next, mapId, roomId, false);
}

export function attemptEntry(state, mapId = state.currentMapId, roomId = null, actorId = null, random = Math.random) {
  const definition = getMapDefinition(mapId);
  const location = state.campaign.locations[mapId];
  if (!definition?.parent || !location) throw new Error('That building does not have entry rules.');
  if (roomId && !definition.doorRooms.some((room) => room.id === roomId)) throw new Error('That door is not on this map.');
  const lock = roomId ? location.roomLocks[roomId] : location;
  if (lock.unlocked === true) return state;
  const dc = roomId ? lock.dc ?? location.defenseDc : location.defenseDc;
  if (!Number.isInteger(dc)) throw new Error('Roll the building defenses before attempting entry.');
  const actors = state.maps[state.currentMapId]?.tokens ?? [];
  const actor = actorId
    ? actors.find((token) => token.id === actorId && token.kind === 'player')
    : actors.find((token) => token.kind === 'player') ?? null;
  if (actorId && !actor) throw new Error('Select a goblin on this map for the entry check.');
  const modifier = actor ? Number.isInteger(actor.entry) ? actor.entry : getCharacterTemplate(actor.templateId)?.entry ?? 0 : 0;
  const roll = Math.floor(random() * 20) + 1;
  const total = roll + modifier;
  const success = total >= dc;
  const lastEntryCheck = {
    scope: roomId ?? 'external',
    roomId,
    actorId: actor?.id ?? null,
    actorName: actor?.name ?? 'DM',
    roll,
    modifier,
    total,
    dc,
    success,
  };
  const nextLocation = roomId
    ? {
      ...location,
      roomLocks: { ...location.roomLocks, [roomId]: { ...lock, unlocked: success } },
      lastEntryCheck,
    }
    : { ...location, unlocked: success, lastEntryCheck };
  let next = updateCampaign(state, {
    locations: { ...state.campaign.locations, [mapId]: nextLocation },
  });
  if (roomId && success) next = setMapDoor(next, mapId, roomId, true);
  return next;
}

export function setTokenSleep(state, tokenId, sleeping) {
  const mapId = state.currentMapId;
  const map = state.maps[mapId];
  const token = map.tokens.find((item) => item.id === tokenId);
  if (!token) throw new Error('That creature is not on this map.');
  if (token.kind === 'player') throw new Error('Player characters do not use resident sleep rules.');
  if (typeof sleeping !== 'boolean') throw new Error('Sleep state must be true or false.');
  return updateMap(state, mapId, {
    tokens: map.tokens.map((item) => item.id === tokenId ? { ...item, sleeping } : item),
  });
}

export function rollStealthCheck(state, residentId, actorId = null, random = Math.random) {
  const mapId = state.currentMapId;
  const definition = getMapDefinition(mapId);
  const map = state.maps[mapId];
  if (!definition.parent) throw new Error('Resident stealth checks are available inside buildings.');
  const resident = map.tokens.find((token) => token.id === residentId && token.kind !== 'player');
  if (!resident) throw new Error('That resident is not on this map.');
  if (!resident.sleeping) throw new Error(`${resident.name} is already awake.`);
  const actor = actorId
    ? map.tokens.find((token) => token.id === actorId && token.kind === 'player')
    : map.tokens.find((token) => token.kind === 'player');
  if (!actor) throw new Error('Select a goblin on this map for the stealth check.');
  const location = state.campaign.locations[mapId];
  const residents = location?.residents ?? map.tokens.filter((token) => token.kind !== 'player' && token.sleeping).length;
  const dc = 10 + Math.max(0, Math.min(99, residents));
  const modifier = Number.isInteger(actor.stealth) ? actor.stealth : getCharacterTemplate(actor.templateId)?.stealth ?? 0;
  const roll = Math.floor(random() * 20) + 1;
  const total = roll + modifier;
  const lastStealthCheck = {
    actorId: actor.id,
    residentId: resident.id,
    actorName: actor.name,
    residentName: resident.name,
    roll,
    modifier,
    total,
    dc,
    success: total >= dc,
  };
  return updateCampaign(state, {
    locations: { ...state.campaign.locations, [mapId]: { ...location, lastStealthCheck } },
  });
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
  const movedToken = { ...token, x, y };
  const tokens = map.tokens.map((item) => item.id === tokenId ? movedToken : item);
  let fog = map.fog;
  if (definition.fogMode === 'town' && token.kind === 'player') {
    const revealed = new Set(keysAround(movedToken, definition.visionRadius, mapId));
    fog = fog.filter((key) => !revealed.has(key));
  }
  return revealMagicItem(updateMap(state, mapId, { tokens, fog }), tokenId);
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

function firstOpenCell(tokens, mapId, { roomId = null, includeRooms = false } = {}) {
  const definition = getMapDefinition(mapId);
  const grid = definition.grid;
  const occupied = new Set(tokens.map((token) => cellKey(token.x, token.y)));
  if (definition.magicItem) occupied.add(cellKey(definition.magicItem.x, definition.magicItem.y));
  for (const portal of [...definition.houses, ...definition.exits]) {
    keysInRect(portal).forEach((key) => occupied.add(key));
  }
  for (const room of definition.doorRooms) {
    if (!includeRooms && !roomId) keysInRect(room).forEach((key) => occupied.add(key));
    occupied.add(cellKey(room.door.x, room.door.y));
  }
  const room = roomId ? definition.doorRooms.find((candidate) => candidate.id === roomId) : null;
  if (roomId && !room) throw new Error('That room is not on this map.');
  const cells = [];
  for (let y = 0; y < grid.rows; y += 1) {
    for (let x = 0; x < grid.columns; x += 1) {
      if (!room || isInRect(x, y, room)) cells.push({ x, y });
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
  const requested = details.position;
  const occupied = map.tokens.some((token) => token.x === requested?.x && token.y === requested?.y);
  const position = requested && isValidCell(requested.x, requested.y, mapId) && !occupied
    ? { x: requested.x, y: requested.y }
    : firstOpenCell(map.tokens, mapId, { roomId: details.roomId ?? null, includeRooms: details.includeRooms === true });
  const id = `token-${state.nextTokenId}`;
  const role = ['player', 'resident', 'ambient', 'custom'].includes(details.role) ? details.role : kind === 'player' ? 'player' : 'custom';
  const color = typeof details.color === 'string' && /^#[0-9a-f]{6}$/i.test(details.color) ? details.color : defaultColors[kind];
  const token = {
    id,
    templateId: typeof details.templateId === 'string' ? details.templateId.slice(0, 80) : null,
    name,
    kind,
    role,
    ...position,
    hp: maxHp,
    maxHp,
    color,
    ac: Number.isInteger(details.ac) ? details.ac : null,
    speed: Number.isInteger(details.speed) ? details.speed : null,
    stealth: Number.isInteger(details.stealth) ? Math.max(-5, Math.min(20, details.stealth)) : 0,
    entry: Number.isInteger(details.entry) ? Math.max(-5, Math.min(20, details.entry)) : 0,
    ability: String(details.ability ?? '').slice(0, 300),
    notes: String(details.notes ?? '').slice(0, 2000),
    exhaustion: Number.isInteger(details.exhaustion) ? Math.max(0, Math.min(6, details.exhaustion)) : 0,
    sleeping: details.sleeping === true,
    gubbinId: details.gubbinId ?? null,
  };
  let nextMap = { tokens: [...map.tokens, token] };
  if (definition.fogMode === 'town' && kind === 'player') {
    const revealed = new Set(keysAround(token, definition.visionRadius, mapId));
    nextMap.fog = map.fog.filter((key) => !revealed.has(key));
  }
  const nextState = {
    ...updateMap(state, mapId, nextMap),
    nextTokenId: state.nextTokenId + 1,
  };
  return {
    state: revealMagicItem(nextState, id),
    token,
  };
}

export function addCampaignCharacter(state, templateId) {
  const template = getCharacterTemplate(templateId);
  if (!template) {
    throw new Error('That campaign character does not exist.');
  }
  if (templateId === 'santa' && getMapDefinition(state.currentMapId).parent === null) {
    throw new Error('Santa can only be added inside a building, not the town map.');
  }
  return addToken(state, {
    name: template.name,
    kind: template.kind,
    maxHp: template.hp,
    color: template.color,
    templateId: template.id,
    ac: template.ac,
    speed: template.speed,
    stealth: template.stealth ?? 0,
    entry: template.entry ?? 0,
    ability: template.ability,
    notes: template.notes ?? '',
    sleeping: template.sleeping ?? false,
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

export function updateTokenDetails(state, tokenId, patch, mapId = state.currentMapId) {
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
  if (Object.hasOwn(patch, 'notes')) {
    update.notes = String(patch.notes).slice(0, 2000);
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
  const pursuitLevel = Math.max(0, Math.min(99, state.campaign.pursuitLevel + delta));
  let next = updateCampaign(state, { pursuitLevel });
  if (delta > 0 && state.campaign.quarter?.number === 4 && state.campaign.heat.finalThresholdUnlocked && !state.campaign.quarter.completed && !state.campaign.heat.chaseActive && pursuitLevel >= pursuitThreshold(state)) {
    next = alertAdventurer(next);
  }
  return next;
}

export function updateLocation(state, mapId, patch) {
  if (!state.campaign.locations[mapId]) {
    throw new Error('That location does not have campaign rules.');
  }
  const current = state.campaign.locations[mapId];
  const next = { ...current };
  if (Object.hasOwn(patch, 'defenseDc')) {
    const value = patch.defenseDc;
    if (value !== null && (!Number.isInteger(value) || value < 0 || value > 999)) {
      throw new Error('defenseDc must be a whole number from 0 to 999.');
    }
    next.defenseDc = value;
  }
  if (Object.hasOwn(patch, 'residents')) {
    const value = patch.residents;
    if (value !== null && (!Number.isInteger(value) || value < 0 || value > 99)) {
      throw new Error('residents must be a whole number from 0 to 99.');
    }
    next.residents = value;
  }
  if (Object.hasOwn(patch, 'unlocked')) {
    if (patch.unlocked !== null && typeof patch.unlocked !== 'boolean') throw new Error('Lock state must be true, false, or null.');
    next.unlocked = patch.unlocked;
  }
  for (const field of ['inventory', 'notes']) {
    if (Object.hasOwn(patch, field)) {
      next[field] = String(patch[field]).slice(0, 2000);
    }
  }
  return updateCampaign(state, { locations: { ...state.campaign.locations, [mapId]: next } });
}

export function updateLocationWorld(state, mapId, patch) {
  const location = state.campaign.locations[mapId];
  if (!location) throw new Error('That location does not have campaign rules.');
  const definition = getMapDefinition(mapId);
  const current = location.world ?? initialWorld(definition);
  const world = normalizeWorld({ ...current, ...patch }, definition, current);
  return updateCampaign(state, {
    locations: {
      ...state.campaign.locations,
      [mapId]: { ...location, world },
    },
  });
}

function promptMatches(prompt, definition) {
  return prompt.tags.includes('all')
    || prompt.tags.includes(definition.id)
    || prompt.tags.includes(definition.buildingType);
}

function randomItem(items, random) {
  return items[Math.floor(random() * items.length)];
}

function nextWorldId(world, prefix) {
  let nextId = Number.isInteger(world.nextId) ? world.nextId : 1;
  let id = '';
  do {
    id = `${prefix}-${nextId}`;
    nextId += 1;
  } while ([...world.contents, ...world.hooks].some((item) => item.id === id));
  world.nextId = nextId;
  return id;
}

export function addLocationContent(state, mapId = state.currentMapId) {
  const location = state.campaign.locations[mapId];
  if (!location) throw new Error('That location does not have campaign rules.');
  const world = { ...location.world, contents: [...location.world.contents], hooks: [...location.world.hooks] };
  if (world.contents.length >= 60) throw new Error('This location has reached its 60-content limit.');
  const id = nextWorldId(world, 'content');
  return updateLocationWorld(state, mapId, {
    contents: [...world.contents, { id, name: 'New clutter', detail: '', roomId: '', chaos: '' }],
    nextId: world.nextId,
  });
}

export function addLocationHook(state, mapId = state.currentMapId) {
  const location = state.campaign.locations[mapId];
  if (!location) throw new Error('That location does not have campaign rules.');
  const world = { ...location.world, contents: [...location.world.contents], hooks: [...location.world.hooks] };
  if (world.hooks.length >= 40) throw new Error('This location has reached its 40-chaos-hook limit.');
  const id = nextWorldId(world, 'hook');
  return updateLocationWorld(state, mapId, {
    hooks: [...world.hooks, { id, name: 'New chaos hook', trigger: '', effect: '', armed: true, triggered: false }],
    nextId: world.nextId,
  });
}

export function generateLocationWorld(state, mapId = state.currentMapId, random = Math.random) {
  const definition = getMapDefinition(mapId);
  const location = state.campaign.locations[mapId];
  if (!definition?.parent || !location) throw new Error('World generation is available inside buildings.');
  const current = location.world ?? initialWorld(definition);
  const world = {
    ...current,
    contents: [...current.contents],
    hooks: [...current.hooks],
  };
  const contentPrompts = WORLD_CONTENT_PROMPTS.filter((prompt) => promptMatches(prompt, definition));
  const contentCount = Math.min(8 + Math.floor(random() * 3), 60 - world.contents.length);
  if (contentCount <= 0) throw new Error('This location has reached its 60-content limit.');
  for (let index = 0; index < contentCount; index += 1) {
    const prompt = randomItem(contentPrompts, random);
    const roomId = definition.doorRooms.length && random() < 0.55 ? randomItem(definition.doorRooms, random).id : '';
    world.contents.push({
      id: nextWorldId(world, 'content'),
      name: prompt.name,
      detail: prompt.detail,
      roomId,
      chaos: prompt.chaos && random() < 0.55 ? prompt.chaos : '',
    });
  }
  const hookPrompts = WORLD_CHAOS_PROMPTS.filter((prompt) => promptMatches(prompt, definition));
  const hookCount = Math.min(2 + Math.floor(random() * 2), 40 - world.hooks.length);
  for (let index = 0; index < hookCount; index += 1) {
    const prompt = randomItem(hookPrompts, random);
    world.hooks.push({
      id: nextWorldId(world, 'hook'),
      name: prompt.name,
      trigger: prompt.trigger,
      effect: prompt.effect,
      armed: true,
      triggered: false,
    });
  }
  const description = current.description.trim()
    ? current.description
    : `${LOCATION_WORLD_DESCRIPTIONS[mapId] ?? definition.description} ${randomItem(WORLD_ATMOSPHERE_PROMPTS, random)}`;
  let next = updateLocationWorld(state, mapId, {
    description,
    contents: world.contents,
    hooks: world.hooks,
    nextId: world.nextId,
  });
  const tokens = next.maps[mapId].tokens.map((token) => {
    if (token.kind === 'player' || token.notes?.trim()) return token;
    const prompt = randomItem(NPC_WORLD_PROMPTS, random);
    return {
      ...token,
      notes: `Appearance: ${prompt.appearance}\nMannerism: ${prompt.mannerism}\nQuote: “${prompt.quote}”\nHook: ${prompt.secret}`,
    };
  });
  next = updateMap(next, mapId, { tokens });
  return next;
}

export function triggerLocationHook(state, mapId = state.currentMapId, hookId) {
  const location = state.campaign.locations[mapId];
  const hook = location?.world?.hooks.find((item) => item.id === hookId);
  if (!hook) throw new Error('That chaos hook is not in this location.');
  if (hook.triggered) throw new Error('That chaos hook has already been triggered. Rearm it first.');
  if (!hook.armed) throw new Error('That chaos hook is not armed.');
  const next = updateLocationWorld(state, mapId, {
    hooks: location.world.hooks.map((item) => item.id === hookId ? { ...item, armed: false, triggered: true } : item),
  });
  return updateCampaign(next, {
    heat: {
      ...next.campaign.heat,
      interactionLog: [
        { conditionId: `world:${mapId}:${hook.id}`, quarter: next.campaign.quarter.number, text: `${hook.name} · ${hook.effect}` },
        ...next.campaign.heat.interactionLog,
      ].slice(0, 20),
    },
  });
}

function rollFormulaDetails(formula, random) {
  if (Number.isInteger(formula.fixed)) return { total: formula.fixed, rolls: [] };
  const rolls = Array.from({ length: formula.count }, () => Math.floor(random() * formula.sides) + 1);
  return { total: (formula.modifier ?? 0) + rolls.reduce((total, roll) => total + roll, 0), rolls };
}

function residentDetails(name, options = {}) {
  return {
    name,
    kind: 'npc',
    maxHp: 11,
    color: '#d7aa5b',
    ac: 12,
    speed: 30,
    stealth: 1,
    entry: 1,
    ability: 'Villager',
    sleeping: true,
    ...options,
  };
}

function replaceResidents(state, mapId, residents) {
  const currentMapId = state.currentMapId;
  const map = state.maps[mapId];
  let next = updateMap(state, mapId, { tokens: map.tokens.filter((token) => token.role !== 'resident') });
  if (currentMapId !== mapId) next = { ...next, currentMapId: mapId };
  for (const resident of residents) {
    next = addToken(next, { ...resident, role: 'resident', includeRooms: Boolean(resident.roomId), roomId: resident.roomId ?? null }).state;
  }
  return currentMapId === mapId ? next : { ...next, currentMapId };
}

function shuffled(items, random) {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [next[index], next[target]] = [next[target], next[index]];
  }
  return next;
}

function generatedInventory(mapId, residents, definition) {
  if (mapId === 'tavern') return 'Stuffed owlbear toy ×1 · Hot water bottles · Bedding · Drinks · Fully stocked kitchen · 50% cozy discovery, 75% food related.';
  if (mapId === 'stable') return 'Horse blankets · Hay · Apples and carrots · Manure · Bodacious’s warm blanket ×1 · 10% cozy discovery, 75% animal related.';
  if (mapId === 'general-store') return definition.rules.inventory;
  return `${Math.ceil(residents / 2)} blankets · ${residents} pillows · 25% chance of another specific or special cozy.`;
}

export function rollLocation(state, mapId = state.currentMapId, random = Math.random) {
  const definition = getMapDefinition(mapId);
  if (!definition?.rules) throw new Error('That location does not have rollable rules.');
  const location = state.campaign.locations[mapId];
  if (location.defenseDc !== null) throw new Error('Defenses have already been rolled for this building. Reset its generated rolls first.');
  const defense = rollFormulaDetails(definition.rules.defense, random);
  const ones = defense.rolls.includes(1);
  const residents = [];
  let residentCount = 0;
  let unlocked = false;
  let stableHand = false;
  let lighting = null;
  let guestRoomsOccupied = null;
  let roomLocks = {};

  if (mapId === 'tavern') {
    const taproomCount = rollFormulaDetails({ count: 2, sides: 4, modifier: 1 }, random).total;
    guestRoomsOccupied = rollFormulaDetails({ count: 1, sides: 4 }, random).total;
    residents.push(residentDetails('Barman', { sleeping: false, ability: 'Barman · Taproom resident' }));
    for (let index = 1; index < taproomCount; index += 1) {
      residents.push(residentDetails(`Taproom patron ${index}`, { sleeping: false, ability: 'Villager · Taproom patron' }));
    }
    const guestRooms = shuffled(definition.doorRooms.filter((room) => room.id.startsWith('guest-')), random).slice(0, guestRoomsOccupied);
    for (const room of guestRooms) {
      residents.push(residentDetails(`Sleeping guest · ${room.name}`, { roomId: room.id, sleeping: true, ability: 'Villager · Sleeping guest' }));
    }
    residentCount = taproomCount + guestRoomsOccupied;
    unlocked = true;
    roomLocks = Object.fromEntries(definition.doorRooms.map((room) => {
      const roll = rollFormulaDetails(definition.rules.defense, random);
      return [room.id, { dc: roll.total, unlocked: roll.total < 10, rolls: roll.rolls }];
    }));
  } else if (mapId === 'stable') {
    const animalCount = rollFormulaDetails({ count: 2, sides: 4 }, random).total;
    stableHand = ones;
    lighting = stableHand ? 'bright' : 'dark';
    residents.push(residentDetails('Bodacious', {
      templateId: 'bodacious', maxHp: 19, color: '#e58fa8', ac: 10, speed: 30, stealth: -1,
      ability: 'Large temperamental pig · Exceptionally warm blanket', sleeping: animalCount % 2 === 0,
    }));
    residents.push(residentDetails('Guard mastiff', {
      templateId: 'mastiff', kind: 'enemy', maxHp: 5, color: '#e46f61', ac: 12, speed: 40, stealth: 2,
      ability: 'Excitable guard mastiff', sleeping: false,
    }));
    for (let index = 0; index < animalCount; index += 1) {
      residents.push(residentDetails(`Horse or mule ${index + 1}`, {
        maxHp: 13, color: '#b8a98a', speed: 50, stealth: 0, ability: 'Stable horse or mule', sleeping: false,
      }));
    }
    if (stableHand) residents.push(residentDetails('Stable hand', { sleeping: false, ability: 'Villager · Working late · Brightly lit stable' }));
    residentCount = 2 + animalCount + (stableHand ? 1 : 0);
    unlocked = defense.total < 10;
  } else if (mapId === 'general-store') {
    residentCount = 3;
    unlocked = null;
  } else {
    const houseCount = rollFormulaDetails({ count: 1, sides: 6 }, random).total;
    for (let index = 0; index < houseCount; index += 1) {
      residents.push(residentDetails(`Resident ${index + 1}`, {
        sleeping: !ones,
        ability: ones ? 'Villager · Awake after the defense roll' : 'Villager · Sleeping resident',
      }));
    }
    residentCount = houseCount;
    unlocked = defense.total < 10;
  }

  if (mapId !== 'tavern') {
    roomLocks = Object.fromEntries(definition.doorRooms.map((room) => [room.id, { dc: defense.total, unlocked: true, rolls: [] }]));
  }
  const generated = replaceResidents(state, mapId, residents);
  const doors = doorsForLocks(definition, generated.maps[mapId].doors, roomLocks);
  const next = updateMap(generated, mapId, { doors, fog: fogForDoors(definition, doors) });
  return updateCampaign(next, {
    locations: {
      ...next.campaign.locations,
      [mapId]: {
        ...next.campaign.locations[mapId],
        defenseDc: defense.total,
        defenseRolls: defense.rolls,
        residents: residentCount,
        unlocked,
        roomLocks,
        generatedInventory: generatedInventory(mapId, residentCount, definition),
        stableHand,
        lighting,
        guestRoomsOccupied,
        lastEntryCheck: null,
        lastStealthCheck: null,
      },
    },
  });
}

export function resetLocationGeneration(state, mapId = state.currentMapId) {
  const definition = getMapDefinition(mapId);
  if (!definition?.parent) throw new Error('That location does not have generated rules.');
  const location = state.campaign.locations[mapId];
  const map = state.maps[mapId];
  const kept = map.tokens.filter((token) => token.role !== 'resident');
  const ids = new Set(kept.map((token) => token.id));
  const occupied = new Set(kept.map((token) => cellKey(token.x, token.y)));
  const savedNotes = new Map(map.tokens.map((token) => [token.id, token.notes ?? '']));
  const residents = definition.tokens.filter((token) => {
    const key = cellKey(token.x, token.y);
    if (token.role !== 'resident' || ids.has(token.id) || occupied.has(key)) return false;
    ids.add(token.id);
    occupied.add(key);
    return true;
  }).map((token) => ({ ...token, notes: savedNotes.get(token.id) ?? token.notes ?? '' }));
  const doors = createDoors(definition);
  const next = updateMap(state, mapId, { tokens: [...kept, ...residents], doors, fog: fogForDoors(definition, doors) });
  return updateCampaign(next, {
    locations: {
      ...next.campaign.locations,
      [mapId]: { ...initialLocation(definition), inventory: location.inventory, notes: location.notes, world: location.world },
    },
  });
}

function cozyPool(kind, category) {
  const pool = kind === 'special' ? SPECIAL_COZY_OPTIONS : kind === 'ordinary' ? ORDINARY_COZIES : REQUIRED_COZIES;
  if (category === 'general') return pool;
  const filtered = pool.filter((item) => item.tags?.includes(category));
  return filtered.length ? filtered : pool;
}

export function rollCozyDiscovery(state, mapId = state.currentMapId, options = {}, random = Math.random) {
  const definition = getMapDefinition(mapId);
  const location = state.campaign.locations[mapId];
  if (!definition?.parent || !location) throw new Error('That location does not have cozy rules.');
  if (location.cozyDiscovery) throw new Error('Cozy contents have already been determined. Reset its generated rolls first.');
  const category = options.category ?? 'general';
  if (!['general', 'food', 'animal'].includes(category)) throw new Error('Choose general, food, or animal cozy rules.');
  const requestedKind = options.kind ?? 'random';
  if (!['random', 'special', 'ordinary', 'shopping'].includes(requestedKind)) throw new Error('Choose a valid cozy discovery type.');
  const rules = definition.cozyRules ?? { chance: 25, boostCategory: null, boostChance: 25 };
  const chance = rules.boostCategory === category ? rules.boostChance : rules.chance;
  const roll = Math.floor(random() * 100) + 1;
  const success = roll <= chance;
  let kind = requestedKind;
  let items = [];
  if (success) {
    if (kind === 'random') kind = ['special', 'ordinary', 'shopping'][Math.floor(random() * 3)];
    const pool = cozyPool(kind, category);
    const item = pool[Math.floor(random() * pool.length)];
    items = [{
      id: item.id ?? null,
      name: item.name,
      special: kind === 'special',
      shopping: kind === 'shopping',
      collected: false,
    }];
  }
  return updateCampaign(state, {
    locations: {
      ...state.campaign.locations,
      [mapId]: { ...location, cozyDiscovery: { roll, chance, category, kind, success, items } },
    },
  });
}

export function collectCozy(state, mapId = state.currentMapId, itemIndex = 0) {
  const location = state.campaign.locations[mapId];
  const discovery = location?.cozyDiscovery;
  const item = discovery?.items?.[itemIndex];
  if (!discovery?.success || !item) throw new Error('That cozy is not inside this location.');
  if (item.collected) throw new Error('That cozy has already been collected.');
  const items = discovery.items.map((candidate, index) => index === itemIndex ? { ...candidate, collected: true } : candidate);
  const required = item.shopping && REQUIRED_COZIES.some((candidate) => candidate.id === item.id)
    ? { ...state.campaign.cozy.required, [item.id]: true }
    : state.campaign.cozy.required;
  return updateCampaign(state, {
    inventory: [...state.campaign.inventory, item.name],
    cozy: { ...state.campaign.cozy, required },
    locations: {
      ...state.campaign.locations,
      [mapId]: { ...location, cozyDiscovery: { ...discovery, items } },
    },
  });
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
    return 'Failure · The adventure time limit has passed.';
  }
  const points = state.campaign.cozy.points;
  const outcome = points < 21
    ? 'Failure · Fewer than 21 cozy points.'
    : points <= 26
      ? 'Success · 21–26 cozy points.'
      : 'Great success · 27 or more cozy points!';
  return state.campaign.quarter?.completed ? `Adventure complete · ${outcome}` : outcome;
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
  if (!Number.isInteger(seconds) || seconds < 60 || seconds > 7200) {
    throw new Error('Countdowns must be between 1 minute and 2 hours.');
  }
  return {
    ...state,
    countdown: {
      durationSeconds: seconds,
      remainingSeconds: seconds,
      running: false,
      startedAt: null,
      label: countdownLabel(seconds),
      effect: seconds === 1800 ? 'pursuit' : 'none',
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
    role: ['player', 'resident', 'ambient', 'custom'].includes(token.role) ? token.role : token.kind === 'player' ? 'player' : 'custom',
    x: token.x,
    y: token.y,
    hp: Number.isFinite(hp) ? Math.max(0, Math.min(maxHp, hp)) : maxHp,
    maxHp,
    color,
    ac: Number.isInteger(token.ac) ? token.ac : null,
    speed: Number.isInteger(token.speed) ? token.speed : null,
    stealth: Number.isInteger(token.stealth) ? Math.max(-5, Math.min(20, token.stealth)) : getCharacterTemplate(token.templateId)?.stealth ?? 0,
    entry: Number.isInteger(token.entry) ? Math.max(-5, Math.min(20, token.entry)) : getCharacterTemplate(token.templateId)?.entry ?? 0,
    ability: String(token.ability ?? '').slice(0, 300),
    notes: String(token.notes ?? '').slice(0, 2000),
    exhaustion: Number.isInteger(token.exhaustion) ? Math.max(0, Math.min(6, token.exhaustion)) : 0,
    sleeping: token.sleeping === true,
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
  const durationSeconds = Number.isInteger(countdown?.durationSeconds) && countdown.durationSeconds >= 60 && countdown.durationSeconds <= 7200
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
    effect: ['none', 'pursuit'].includes(countdown?.effect) ? countdown.effect : fallback.effect,
  };
}

function normalizeQuarter(quarter, fallback) {
  const number = Number.isInteger(quarter?.number) && quarter.number >= 1 && quarter.number <= 4 ? quarter.number : fallback.number;
  const completed = quarter?.completed === true;
  return {
    number,
    startedAt: !completed && Number.isFinite(quarter?.startedAt) ? quarter.startedAt : null,
    durationSeconds: 1800,
    weatherRoll: Number.isInteger(quarter?.weatherRoll) && quarter.weatherRoll >= 1 && quarter.weatherRoll <= 4 ? quarter.weatherRoll : null,
    completed,
  };
}

function normalizeHeat(heat, fallback) {
  const unlocked = Number.isInteger(heat?.unlocked) ? Math.max(1, Math.min(3, heat.unlocked)) : fallback.unlocked;
  const triggered = Number.isInteger(heat?.triggered) ? Math.max(0, Math.min(unlocked, heat.triggered)) : 0;
  return {
    unlocked,
    triggered,
    finalThresholdUnlocked: heat?.finalThresholdUnlocked === true,
    adventurerAlerted: heat?.adventurerAlerted === true,
    chaseActive: heat?.chaseActive === true,
    usedInteractions: Array.isArray(heat?.usedInteractions)
      ? [...new Set(heat.usedInteractions.filter((key) => typeof key === 'string').map((key) => key.slice(0, 100)))].slice(0, 100)
      : [],
    interactionLog: Array.isArray(heat?.interactionLog)
      ? heat.interactionLog.filter((entry) => typeof entry?.conditionId === 'string' && typeof entry?.text === 'string').map((entry) => ({
        conditionId: entry.conditionId.slice(0, 80),
        quarter: Number.isInteger(entry.quarter) && entry.quarter >= 1 && entry.quarter <= 4 ? entry.quarter : 1,
        text: entry.text.slice(0, 500),
      })).slice(0, 20)
      : [],
  };
}

function normalizeUrge(urge, fallback) {
  const saved = urge?.current;
  const current = Number.isInteger(saved?.roll) && saved.roll >= 1 && saved.roll <= GOBLIN_URGES.length
    ? {
      roll: saved.roll,
      startedAt: Number.isFinite(saved.startedAt) ? saved.startedAt : 0,
      fulfilled: saved.fulfilled === true,
      missed: saved.missed === true,
      consequencesApplied: saved.consequencesApplied === true,
      ...(Number.isFinite(saved.fulfilledAt) ? { fulfilledAt: saved.fulfilledAt } : {}),
    }
    : null;
  return {
    nextRollAt: Number.isFinite(urge?.nextRollAt) ? urge.nextRollAt : fallback.nextRollAt,
    current,
    penalty: Number.isInteger(urge?.penalty) ? Math.max(0, Math.min(99, urge.penalty)) : 0,
  };
}

function normalizeStealthCheck(check) {
  if (!check || typeof check.actorId !== 'string' || typeof check.residentId !== 'string' || !Number.isInteger(check.roll) || check.roll < 1 || check.roll > 20 || !Number.isInteger(check.modifier)) return null;
  const modifier = Math.max(-5, Math.min(20, check.modifier));
  const total = check.roll + modifier;
  const dc = Number.isInteger(check.dc) ? Math.max(10, Math.min(109, check.dc)) : 10;
  return {
    actorId: check.actorId.slice(0, 80),
    residentId: check.residentId.slice(0, 80),
    actorName: String(check.actorName ?? 'Goblin').slice(0, 40),
    residentName: String(check.residentName ?? 'Resident').slice(0, 40),
    roll: check.roll,
    modifier,
    total,
    dc,
    success: total >= dc,
  };
}

function normalizeMagicItems(campaign, fallback) {
  return Object.fromEntries(MAPS.filter((map) => map.parent).map((map) => {
    const saved = campaign?.magicItems?.[map.id] ?? fallback.magicItems[map.id];
    const status = ['hidden', 'revealed', 'taken', 'used'].includes(saved?.status) ? saved.status : 'hidden';
    return [map.id, {
      status,
      revealedBy: status !== 'hidden' && typeof saved?.revealedBy === 'string' ? saved.revealedBy.slice(0, 80) : null,
      usedBy: status === 'used' ? saved?.usedBy === 'wild' ? 'wild' : 'party' : null,
    }];
  }));
}

function normalizeEntryCheck(check) {
  if (!check || !Number.isInteger(check.roll) || check.roll < 1 || check.roll > 20 || !Number.isInteger(check.modifier) || !Number.isInteger(check.dc)) return null;
  const modifier = Math.max(-5, Math.min(20, check.modifier));
  const total = check.roll + modifier;
  const dc = Math.max(0, Math.min(999, check.dc));
  return {
    scope: String(check.scope ?? 'external').slice(0, 80),
    roomId: typeof check.roomId === 'string' ? check.roomId.slice(0, 80) : null,
    actorId: typeof check.actorId === 'string' ? check.actorId.slice(0, 80) : null,
    actorName: String(check.actorName ?? 'DM').slice(0, 40),
    roll: check.roll,
    modifier,
    total,
    dc,
    success: total >= dc,
  };
}

function normalizeCozyDiscovery(discovery) {
  if (!discovery || !Number.isInteger(discovery.roll) || discovery.roll < 1 || discovery.roll > 100 || !Number.isInteger(discovery.chance) || discovery.chance < 0 || discovery.chance > 100 || !['general', 'food', 'animal'].includes(discovery.category) || !['random', 'special', 'ordinary', 'shopping'].includes(discovery.kind)) return null;
  const success = discovery.success === true;
  return {
    roll: discovery.roll,
    chance: discovery.chance,
    category: discovery.category,
    kind: discovery.kind,
    success,
    items: success && Array.isArray(discovery.items) ? discovery.items.filter((item) => typeof item?.name === 'string').map((item) => ({
      id: typeof item.id === 'string' ? item.id.slice(0, 80) : null,
      name: item.name.slice(0, 80),
      special: item.special === true,
      shopping: item.shopping === true,
      collected: item.collected === true,
    })).slice(0, 20) : [],
  };
}

function normalizeWorld(world, map, fallback) {
  const contents = (Array.isArray(world?.contents) ? world.contents : fallback.contents).slice(0, 60).map((item, index) => ({
    id: typeof item?.id === 'string' && item.id ? item.id.slice(0, 80) : `content-${index + 1}`,
    name: String(item?.name ?? '').slice(0, 120),
    detail: String(item?.detail ?? '').slice(0, 1200),
    roomId: map.doorRooms.some((room) => room.id === item?.roomId) ? item.roomId : '',
    chaos: String(item?.chaos ?? '').slice(0, 1200),
  })).filter((item, index, items) => items.findIndex((candidate) => candidate.id === item.id) === index);
  const hooks = (Array.isArray(world?.hooks) ? world.hooks : fallback.hooks).slice(0, 40).map((item, index) => ({
    id: typeof item?.id === 'string' && item.id ? item.id.slice(0, 80) : `hook-${index + 1}`,
    name: String(item?.name ?? '').slice(0, 120),
    trigger: String(item?.trigger ?? '').slice(0, 600),
    effect: String(item?.effect ?? '').slice(0, 1200),
    armed: item?.triggered === true ? false : item?.armed !== false,
    triggered: item?.triggered === true,
  })).filter((item, index, items) => items.findIndex((candidate) => candidate.id === item.id) === index);
  return {
    description: String(world?.description ?? fallback.description).slice(0, 4000),
    contents,
    hooks,
    nextId: Number.isInteger(world?.nextId) && world.nextId > 0 && world.nextId <= 100000 ? world.nextId : fallback.nextId,
  };
}

function normalizeCampaign(campaign, fallback) {
  const cozy = campaign?.cozy ?? {};
  const locations = {};
  for (const map of MAPS.filter((item) => item.parent)) {
    const saved = campaign?.locations?.[map.id] ?? fallback.locations[map.id];
    const fallbackLocation = fallback.locations[map.id];
    const roomLocks = Object.fromEntries(map.doorRooms.map((room) => {
      const lock = saved.roomLocks?.[room.id] ?? fallbackLocation.roomLocks[room.id];
      return [room.id, {
        dc: Number.isInteger(lock.dc) && lock.dc >= 0 && lock.dc <= 999 ? lock.dc : null,
        unlocked: typeof lock.unlocked === 'boolean' ? lock.unlocked : lock.unlocked === null ? null : fallbackLocation.roomLocks[room.id].unlocked,
        rolls: Array.isArray(lock.rolls) ? lock.rolls.filter((roll) => Number.isInteger(roll) && roll >= 1 && roll <= 20).slice(0, 20) : [],
      }];
    }));
    locations[map.id] = {
      defenseDc: Number.isInteger(saved.defenseDc) && saved.defenseDc >= 0 && saved.defenseDc <= 999 ? saved.defenseDc : null,
      defenseRolls: Array.isArray(saved.defenseRolls) ? saved.defenseRolls.filter((roll) => Number.isInteger(roll) && roll >= 1 && roll <= 20).slice(0, 20) : [],
      residents: saved.residents === null ? null : Number.isInteger(saved.residents) && saved.residents >= 0 && saved.residents <= 99 ? saved.residents : fallbackLocation.residents,
      unlocked: typeof saved.unlocked === 'boolean' ? saved.unlocked : saved.unlocked === null ? null : fallbackLocation.unlocked,
      roomLocks,
      generatedInventory: String(saved.generatedInventory ?? fallbackLocation.generatedInventory).slice(0, 2000),
      cozyDiscovery: normalizeCozyDiscovery(saved.cozyDiscovery),
      lastEntryCheck: normalizeEntryCheck(saved.lastEntryCheck),
      stableHand: saved.stableHand === true,
      lighting: saved.lighting === null ? null : ['bright', 'dark'].includes(saved.lighting) ? saved.lighting : fallbackLocation.lighting,
      guestRoomsOccupied: Number.isInteger(saved.guestRoomsOccupied) && saved.guestRoomsOccupied >= 0 && saved.guestRoomsOccupied <= 4 ? saved.guestRoomsOccupied : null,
      inventory: String(saved.inventory ?? '').slice(0, 2000),
      notes: String(saved.notes ?? '').slice(0, 2000),
      world: normalizeWorld(saved.world, map, fallbackLocation.world),
      lastStealthCheck: normalizeStealthCheck(saved.lastStealthCheck),
    };
  }
  return {
    weather: WEATHER.some((weather) => weather.id === campaign?.weather) ? campaign.weather : fallback.weather,
    adventurerId: ADVENTURERS.some((adventurer) => adventurer.id === campaign?.adventurerId) ? campaign.adventurerId : fallback.adventurerId,
    pursuitLevel: Number.isInteger(campaign?.pursuitLevel) ? Math.max(0, Math.min(99, campaign.pursuitLevel)) : fallback.pursuitLevel,
    forcedOutcome: campaign?.forcedOutcome === 'failure' ? 'failure' : null,
    quarter: normalizeQuarter(campaign?.quarter, fallback.quarter),
    heat: normalizeHeat(campaign?.heat, fallback.heat),
    urge: normalizeUrge(campaign?.urge, fallback.urge),
    inventory: Array.isArray(campaign?.inventory)
      ? campaign.inventory.filter((item) => typeof item === 'string').map((item) => item.slice(0, 80)).slice(0, 99)
      : [],
    cozy: {
      required: Object.fromEntries(REQUIRED_COZIES.map((item) => [item.id, campaign?.cozy?.required?.[item.id] === true])),
      specialCozies: Array.from({ length: 3 }, (_, index) => {
        const value = cozy.specialCozies?.[index];
        return Number.isInteger(value) && value >= 1 && value <= 20 ? value : null;
      }),
      points: Number.isInteger(cozy.points) ? Math.max(0, Math.min(999, cozy.points)) : 0,
    },
    locations,
    magicItems: normalizeMagicItems(campaign, fallback),
    lastGubbin: Number.isInteger(campaign?.lastGubbin) && campaign.lastGubbin >= 1 && campaign.lastGubbin <= GUBBINS.length ? campaign.lastGubbin : null,
    lastEvent: Number.isInteger(campaign?.lastEvent?.roll) && campaign.lastEvent.roll >= 1 && campaign.lastEvent.roll <= SPECIAL_EVENTS.length
      ? { roll: campaign.lastEvent.roll, indoor: campaign.lastEvent.indoor === true, text: String(campaign.lastEvent.text ?? '').slice(0, 500) }
      : null,
  };
}

function migrateVersion2(value) {
  const initial = createInitialState();
  return {
    ...value,
    version: 3,
    campaign: {
      ...value.campaign,
      forcedOutcome: null,
      quarter: initial.campaign.quarter,
      heat: initial.campaign.heat,
      urge: initial.campaign.urge,
      inventory: initial.campaign.inventory,
    },
    countdown: value.countdown?.durationSeconds === 10800 ? initial.countdown : value.countdown,
  };
}

function scaleFog(fog, scale) {
  if (!Array.isArray(fog)) return fog;
  const grid = getMapDefinition('town').grid;
  const scaled = new Set();
  for (const key of fog) {
    const [x, y] = String(key).split(',').map(Number);
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0) continue;
    const startX = Math.max(0, Math.ceil(x * scale));
    const endX = Math.min(grid.columns - 1, Math.ceil((x + 1) * scale) - 1);
    const startY = Math.max(0, Math.ceil(y * scale));
    const endY = Math.min(grid.rows - 1, Math.ceil((y + 1) * scale) - 1);
    for (let nextY = startY; nextY <= endY; nextY += 1) {
      for (let nextX = startX; nextX <= endX; nextX += 1) scaled.add(cellKey(nextX, nextY));
    }
  }
  return [...scaled];
}

function refreshBuiltInResidents(value) {
  const initial = createInitialState();
  const maps = { ...value.maps };
  for (const definition of MAPS.filter((map) => map.parent)) {
    const saved = value.maps?.[definition.id];
    if (!saved || !Array.isArray(saved.tokens)) continue;
    const defaults = new Map(initial.maps[definition.id].tokens.filter((token) => token.kind !== 'player').map((token) => [token.id, token]));
    maps[definition.id] = {
      ...saved,
      tokens: saved.tokens.map((token) => {
        const fresh = defaults.get(token.id);
        if (!fresh) return token;
        const hp = Number.isFinite(token.hp) ? Math.max(0, Math.min(fresh.maxHp, token.hp)) : fresh.hp;
        return {
          ...token,
          name: fresh.name,
          kind: fresh.kind,
          role: fresh.role,
          templateId: fresh.templateId,
          entry: fresh.entry,
          hp,
          maxHp: fresh.maxHp,
          color: fresh.color,
          ac: fresh.ac,
          speed: fresh.speed,
          ability: fresh.ability,
          sleeping: fresh.sleeping,
        };
      }),
    };
  }
  return { ...value, maps };
}

function migrateVersion3(value) {
  const town = value.maps?.town;
  if (!town) return refreshBuiltInResidents({ ...value, version: 4 });
  const scale = 1.25;
  return refreshBuiltInResidents({
    ...value,
    version: 4,
    maps: {
      ...value.maps,
      town: {
        ...town,
        tokens: Array.isArray(town.tokens) ? town.tokens.map((token) => ({
          ...token,
          x: Number.isInteger(token.x) ? Math.round(token.x * scale) : token.x,
          y: Number.isInteger(token.y) ? Math.round(token.y * scale) : token.y,
        })) : town.tokens,
        fog: scaleFog(town.fog, scale),
      },
    },
  });
}

function migrateVersion4(value) {
  const initial = createInitialState();
  const maps = { ...value.maps };
  for (const definition of MAPS) {
    const saved = value.maps?.[definition.id];
    if (!saved) {
      maps[definition.id] = initial.maps[definition.id];
      continue;
    }
    const savedTokens = Array.isArray(saved.tokens) ? saved.tokens : [];
    const ids = new Set(savedTokens.map((token) => token.id));
    const occupied = new Set(savedTokens.map((token) => cellKey(token.x, token.y)));
    const additions = initial.maps[definition.id].tokens.filter((token) => {
      const key = cellKey(token.x, token.y);
      if (ids.has(token.id) || occupied.has(key)) return false;
      ids.add(token.id);
      occupied.add(key);
      return true;
    }).map((token) => ({ ...token }));
    maps[definition.id] = { ...saved, tokens: [...savedTokens, ...additions] };
  }
  return { ...value, version: 5, maps };
}

function migrateVersion5(value) {
  const initial = createInitialState();
  const legacyAmbient = new Set([
    'town-cat-ash', 'town-cat-soot', 'town-cat-pip', 'town-cat-moss', 'town-cat-ember', 'town-cat-nettle', 'town-cat-flint', 'town-cat-willow',
    'town-villager-watch', 'town-mastiff-stray', 'town-bodacious-visitor', 'tavern-cat-cinder', 'tavern-villager-patron',
    'general-store-this', 'general-store-that', 'general-store-it', 'general-store-cat-whisker', 'stable-cat-straw', 'stable-cat-midnight',
    'smithy-cat-ash', 'smithy-mastiff-guard', 'shrine-cat-vigil', 'shrine-villager-acolyte', 'holly-house-cat-holly',
    'frost-house-cat-frost', 'frost-house-mastiff-draft', 'lantern-house-cat-lumen', 'lantern-house-villager-caller',
    'burrow-house-cat-root', 'burrow-house-bodacious-cellar', 'chimney-house-cat-smoke', 'chimney-house-mastiff-hearth',
  ]);
  const obsolete = new Set([
    'general-store-shopkeeper', 'general-store-cat-whisker', 'tavern-villager-patron', 'tavern-patron-1', 'tavern-patron-2',
    'smithy-smith-family', 'shrine-keeper-family', 'holly-house-resident-2', 'frost-house-resident-2', 'frost-house-resident-3',
    'burrow-house-resident-2', 'chimney-house-resident-2', 'chimney-house-resident-3',
  ]);
  const maps = { ...value.maps };
  for (const definition of MAPS) {
    const saved = value.maps?.[definition.id];
    if (!saved) {
      maps[definition.id] = initial.maps[definition.id];
      continue;
    }
    const fresh = new Map(initial.maps[definition.id].tokens.map((token) => [token.id, token]));
    const savedTokens = (Array.isArray(saved.tokens) ? saved.tokens : []).filter((token) => !obsolete.has(token.id)).map((token) => {
      const role = fresh.get(token.id)?.role ?? (legacyAmbient.has(token.id) ? 'ambient' : token.id.startsWith(`${definition.id}-`) && token.kind !== 'player' ? 'resident' : token.kind === 'player' ? 'player' : 'custom');
      return { ...token, role };
    });
    const ids = new Set(savedTokens.map((token) => token.id));
    const occupied = new Set(savedTokens.map((token) => cellKey(token.x, token.y)));
    const additions = initial.maps[definition.id].tokens.filter((token) => {
      const key = cellKey(token.x, token.y);
      if (ids.has(token.id) || occupied.has(key)) return false;
      ids.add(token.id);
      occupied.add(key);
      return true;
    }).map((token) => ({ ...token }));
    maps[definition.id] = { ...saved, tokens: [...savedTokens, ...additions] };
  }
  return { ...value, version: STATE_VERSION, maps };
}

function migrateVersion6(value) {
  return { ...value, version: STATE_VERSION };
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
    const scale = mapId === 'town' ? 2.5 : 1;
    if (Array.isArray(saved.tokens)) {
      migrated.maps[mapId].tokens = saved.tokens.map((token) => ({
        ...token,
        x: Number.isInteger(token.x) ? Math.round(token.x * scale) : token.x,
        y: Number.isInteger(token.y) ? Math.round(token.y * scale) : token.y,
      }));
    }
    if (mapId === 'town' && Array.isArray(saved.fog)) {
      migrated.maps[mapId].fog = scaleFog(saved.fog, scale);
    }
  }
  return refreshBuiltInResidents(migrated);
}

export function normalizeState(value) {
  if (value?.version === 1) {
    value = migrateLegacyState(value);
  } else {
    if (value?.version === 2) value = migrateVersion2(value);
    if (value?.version === 3) value = migrateVersion3(value);
    if (value?.version === 4) value = migrateVersion4(value);
    if (value?.version === 5) value = migrateVersion5(value);
    if (value?.version === 6) value = migrateVersion6(value);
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
  const campaign = normalizeCampaign(value.campaign, initial.campaign);
  for (const definition of MAPS.filter((map) => map.parent)) {
    const doors = doorsForLocks(definition, maps[definition.id].doors, campaign.locations[definition.id].roomLocks);
    maps[definition.id] = { ...maps[definition.id], doors, fog: fogForDoors(definition, doors) };
  }
  return {
    version: STATE_VERSION,
    currentMapId: campaign.heat.chaseActive ? 'town' : getMapDefinition(value.currentMapId) ? value.currentMapId : 'town',
    dmMode: typeof value.dmMode === 'boolean' ? value.dmMode : true,
    nextTokenId,
    maps,
    campaign,
    timer: normalizeTimer(value.timer),
    countdown: normalizeCountdown(value.countdown, initial.countdown),
  };
}
