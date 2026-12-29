import {
  ADVENTURERS,
  GOBLINS,
  GOBLIN_URGES,
  GUBBINS,
  HEAT_CONDITIONS,
  LOCATION_WORLD_DESCRIPTIONS,
  MAPS,
  MAP_DIMENSIONS,
  PDF_CREATURES,
  REQUIRED_COZIES,
  SANTA,
  SPECIAL_COZIES,
  WEATHER,
  getAdventurer,
  getMapDefinition,
  getWeather,
} from './data.js';
import { renderRoomArt } from './room-images.js';
import { DISPLAY_CHANNEL_NAME, createDisplayBridge, readDisplayEnvelope } from './display-sync.js';
import {
  addCampaignCharacter,
  addLocationContent,
  addLocationHook,
  addToken,
  adjustHp,
  adjustPursuit,
  attemptEntry,
  advanceCountdown,
  advanceQuarterManually,
  advanceQuarters,
  advanceUrge,
  cellKey,
  collectCozy,
  countdownRemaining,
  cozyOutcome,
  createInitialState,
  elapsedSeconds,
  generateLocationWorld,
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
  resetLocationGeneration,
  resetQuarters,
  resetTimer,
  restartQuarter,
  rollCozyDiscovery,
  rollGubbin,
  rollLocation,
  rollSpecialCozies,
  rollStealthCheck,
  rollSpecialEvent,
  rollWeather,
  setAdventurer,
  setAllFog,
  setCozyPoints,
  setCozyRequired,
  setCountdownPreset,
  setDmMode,
  setDoor,
  setFogCell,
  setRoomLock,
  setSpecialCozy,
  setTokenSleep,
  setWeather,
  satisfyUrge,
  startCountdown,
  startTimer,
  takeMagicItem,
  triggerFinalPursuit,
  triggerHeat,
  triggerLocationHook,
  urgeNextRemaining,
  updateLocation,
  updateLocationWorld,
  updateTokenDetails,
  useMagicItem,
} from './model.js';

const STORAGE_KEY = 'goblin-heist-vtt:v7';
const LEGACY_STORAGE_KEYS = ['goblin-heist-vtt:v6', 'goblin-heist-vtt:v5', 'goblin-heist-vtt:v4', 'goblin-heist-vtt:v3', 'goblin-heist-vtt:v2', 'goblin-heist-vtt:v1'];
const watchOnly = new URLSearchParams(window.location.search).get('display') === 'player';
const sender = globalThis.crypto?.randomUUID?.() ?? `tab-${Math.random().toString(36).slice(2)}`;
const elements = {
  saveStatus: document.querySelector('#save-status'),
  openDisplay: document.querySelector('#open-display'),
  viewToggle: document.querySelector('#view-toggle'),
  viewToggleLabel: document.querySelector('#view-toggle-label'),
  playerExit: document.querySelector('#player-exit'),
  locationList: document.querySelector('#location-list'),
  quarterPanel: document.querySelector('#quarter-panel'),
  campaignPanel: document.querySelector('#campaign-panel'),
  urgePanel: document.querySelector('#urge-panel'),
  locationPanel: document.querySelector('#location-panel'),
  entryPanel: document.querySelector('#entry-panel'),
  worldPanel: document.querySelector('#location-world-panel'),
  breadcrumb: document.querySelector('#breadcrumb'),
  mapTitle: document.querySelector('#map-title'),
  mapDescription: document.querySelector('#map-description'),
  backToTown: document.querySelector('#back-to-town'),
  mapFrame: document.querySelector('#map-frame'),
  mapContainer: document.querySelector('#map-container'),
  mapHint: document.querySelector('#map-hint'),
  mapMeta: document.querySelector('#map-meta'),
  selectedPanel: document.querySelector('#selected-panel'),
  tokenCount: document.querySelector('#token-count'),
  tokenList: document.querySelector('#token-list'),
  rosterFilters: document.querySelector('#roster-filters'),
  characterTemplates: document.querySelector('#character-templates'),
  countdownCard: document.querySelector('#countdown-card'),
  countdownState: document.querySelector('#countdown-state'),
  countdownDisplay: document.querySelector('#countdown-display'),
  countdownLabel: document.querySelector('#countdown-label'),
  countdownToggle: document.querySelector('#countdown-toggle'),
  countdownReset: document.querySelector('#countdown-reset'),
  timerCard: document.querySelector('#timer-card'),
  timerState: document.querySelector('#timer-state'),
  timerDisplay: document.querySelector('#timer-display'),
  timerToggle: document.querySelector('#timer-toggle'),
  timerReset: document.querySelector('#timer-reset'),
  revealAll: document.querySelector('#reveal-all'),
  hideAll: document.querySelector('#hide-all'),
  addTokenOpen: document.querySelector('#add-token-open'),
  addTokenDialog: document.querySelector('#add-token-dialog'),
  addTokenForm: document.querySelector('#add-token-form'),
  addTokenClose: document.querySelector('#add-token-close'),
  addTokenCancel: document.querySelector('#add-token-cancel'),
  addTokenError: document.querySelector('#add-token-error'),
  tokenName: document.querySelector('#token-name'),
  tokenKind: document.querySelector('#token-kind'),
  tokenHp: document.querySelector('#token-hp'),
  resetSession: document.querySelector('#reset-session'),
  resetDialog: document.querySelector('#reset-dialog'),
  resetCancel: document.querySelector('#reset-cancel'),
  resetConfirm: document.querySelector('#reset-confirm'),
  quarterResetDialog: document.querySelector('#quarter-reset-dialog'),
  quarterResetCancel: document.querySelector('#quarter-reset-cancel'),
  quarterResetConfirm: document.querySelector('#quarter-reset-confirm'),
  magicDialog: document.querySelector('#magic-item-dialog'),
  magicDialogTitle: document.querySelector('#magic-item-title'),
  magicDialogContent: document.querySelector('#magic-item-content'),
  magicDialogClose: document.querySelector('#magic-item-close'),
  tokenInspector: document.querySelector('#token-inspector'),
  tokenInspectorContent: document.querySelector('#token-inspector-content'),
  tokenInspectorClose: document.querySelector('#token-inspector-close'),
  toast: document.querySelector('#toast'),
};

let storageFailed = false;
let selectedTokenId = null;
let activeTool = 'move';
let activeFilter = 'all';
let cozyCategory = 'general';
let cozyKind = 'random';
let entryMapId = 'town';
let entryActorId = null;
let fogPainting = false;
let focusTokenAfterRender = null;
let toastTimeout = null;

function loadState() {
  let saved = null;
  try {
    const displayEnvelope = watchOnly ? readDisplayEnvelope(localStorage) : null;
    saved = displayEnvelope
      ? JSON.stringify(displayEnvelope.state)
      : localStorage.getItem(STORAGE_KEY) ?? LEGACY_STORAGE_KEYS.map((key) => localStorage.getItem(key)).find(Boolean);
  } catch {
    storageFailed = true;
    return createInitialState();
  }
  if (!saved) return createInitialState();
  try {
    return normalizeState(JSON.parse(saved));
  } catch {
    return createInitialState();
  }
}

let state = loadState();
if (watchOnly) state = { ...state, dmMode: false };

const displayChannel = typeof window.BroadcastChannel === 'function'
  ? new window.BroadcastChannel(DISPLAY_CHANNEL_NAME)
  : null;
const displaySync = createDisplayBridge({
  watchOnly,
  sender,
  storage: localStorage,
  channel: displayChannel,
  eventTarget: window,
  getState: () => state,
  onState: (nextState) => {
    state = { ...normalizeState(nextState), dmMode: false };
    selectedTokenId = null;
    activeTool = 'move';
    focusTokenAfterRender = null;
    render();
  },
});

function escapeHtml(value) {
  const replacements = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return String(value).replace(/[&<>"']/g, (character) => replacements[character]);
}

function currentDefinition() {
  return getMapDefinition(state.currentMapId);
}

function currentGrid() {
  return currentDefinition().grid;
}

function currentRuntimeMap() {
  return state.maps[state.currentMapId];
}

function currentToken() {
  return currentRuntimeMap().tokens.find((token) => token.id === selectedTokenId) ?? null;
}

function isTokenVisible(token) {
  if (!token) return false;
  if (state.dmMode || token.kind === 'player') return true;
  return !currentRuntimeMap().fog.includes(cellKey(token.x, token.y));
}

function canMoveToken(token) {
  return !watchOnly && Boolean(token) && (state.dmMode || token.kind === 'player');
}

function visibleTokens() {
  return currentRuntimeMap().tokens.filter(isTokenVisible);
}

function initials(name) {
  return name.trim().split(/\s+/).map((part) => Array.from(part)[0] ?? '').join('').slice(0, 2).toUpperCase() || '?';
}

function formatKind(token) {
  if (token.kind === 'player') return GOBLINS.some((goblin) => goblin.id === token.templateId) ? 'Goblin' : 'Player';
  if (token.kind === 'enemy' && ADVENTURERS.some((adventurer) => adventurer.id === token.templateId)) return 'Adventurer';
  const creature = PDF_CREATURES.find((item) => item.id === token.templateId);
  if (creature) return creature.name;
  return token.kind === 'npc' ? 'NPC' : 'Enemy';
}

function portalAt(definition, x, y) {
  return [...definition.houses, ...definition.exits].find((portal) => (
    x >= portal.x && x < portal.x + portal.width && y >= portal.y && y < portal.y + portal.height
  ));
}

function doorAt(definition, x, y) {
  return definition.doorRooms.find((room) => room.door.x === x && room.door.y === y);
}

function updateSaveStatus() {
  elements.saveStatus.classList.toggle('error', storageFailed);
  elements.saveStatus.innerHTML = `<span class="status-dot" aria-hidden="true"></span>${storageFailed ? 'Local save unavailable' : 'Saved in this browser'}`;
}

function persist() {
  if (watchOnly) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    displaySync.publish();
    storageFailed = false;
  } catch {
    storageFailed = true;
  }
  updateSaveStatus();
}

function commit(nextState, message = '') {
  if (watchOnly) return;
  state = nextState;
  persist();
  render();
  if (message) showToast(message);
}

function showToast(message) {
  clearTimeout(toastTimeout);
  elements.toast.textContent = message;
  elements.toast.classList.add('visible');
  toastTimeout = setTimeout(() => elements.toast.classList.remove('visible'), 3200);
}

function navigateTo(mapId) {
  if (watchOnly) return;
  entryMapId = mapId;
  entryActorId = null;
  try {
    const definition = getMapDefinition(mapId);
    if (!state.dmMode && definition.parent && mapId !== state.currentMapId && state.campaign.locations[mapId]?.unlocked !== true) {
      const next = attemptEntry(state, mapId, null, selectedTokenId);
      const check = next.campaign.locations[mapId].lastEntryCheck;
      if (next.campaign.locations[mapId].unlocked === true) {
        selectedTokenId = null;
        activeTool = 'move';
        cozyCategory = 'general';
        cozyKind = 'random';
        commit(navigate(next, mapId), `${check.actorName} · entry ${check.total} vs DC ${check.dc} · Success · The building is unlocked.`);
      } else {
        commit(next, `${check.actorName} · entry ${check.total} vs DC ${check.dc} · Failure · The building remains locked.`);
      }
      return;
    }
    selectedTokenId = null;
    activeTool = 'move';
    cozyCategory = 'general';
    cozyKind = 'random';
    commit(navigate(state, mapId));
  } catch (error) {
    showToast(error.message);
  }
}

function selectToken(tokenId, focusMap = false) {
  if (watchOnly) return;
  const token = currentRuntimeMap().tokens.find((item) => item.id === tokenId);
  if (!isTokenVisible(token) || (!state.dmMode && token.kind !== 'player')) return;
  selectedTokenId = tokenId;
  if (focusMap) focusTokenAfterRender = tokenId;
  render();
}

function toggleView() {
  if (watchOnly) return;
  selectedTokenId = null;
  activeTool = 'move';
  const nextMode = !state.dmMode;
  commit(
    setDmMode(state, nextMode),
    nextMode
      ? 'DM campaign controls enabled.'
      : 'Map-only player view · Move goblins, click doors and exits · Press V or Escape to return.',
  );
}

function renderView() {
  const definition = currentDefinition();
  if (!state.dmMode || definition.fogMode !== 'town') activeTool = 'move';
  document.body.classList.toggle('player-view', !state.dmMode);
  document.body.classList.toggle('watch-display', watchOnly);
  document.body.dataset.weather = state.campaign.weather;
  elements.viewToggle.setAttribute('aria-pressed', String(state.dmMode));
  elements.viewToggle.title = state.dmMode ? 'Switch to player view (V)' : 'Switch to DM view (V)';
  elements.viewToggleLabel.textContent = state.dmMode ? 'DM view' : 'Player view';
  elements.playerExit.hidden = state.dmMode || watchOnly;
  document.querySelectorAll('.dm-only').forEach((element) => {
    element.hidden = !state.dmMode;
  });
}

function renderLocations() {
  elements.locationList.innerHTML = MAPS.map((map, index) => {
    const active = map.id === state.currentMapId;
    const locked = state.campaign.heat.chaseActive && map.id !== 'town';
    const entry = map.parent ? state.campaign.locations[map.id] : null;
    const entryClass = entry ? entry.unlocked === true ? ' unlocked' : entry.unlocked === false ? ' locked' : ' unresolved' : '';
    return `
      <button class="location-button${active ? ' active' : ''}${locked ? ' locked' : ''}${entryClass}" type="button" data-map-id="${escapeHtml(map.id)}"${active ? ' aria-current="page"' : ''}${locked ? ' disabled title="The final pursuit must stay in town"' : ''}>
        <span class="location-index">${String(index + 1).padStart(2, '0')}</span>
        <span class="location-copy"><strong>${escapeHtml(map.shortName)}</strong><small>${escapeHtml(map.subtitle)}${entry ? ` · ${lockText(entry.unlocked)}` : ''}</small></span>
        <span class="location-arrow" aria-hidden="true">›</span>
      </button>
    `;
  }).join('');
}

function renderMapHeader() {
  const definition = currentDefinition();
  const parent = definition.parent ? getMapDefinition(definition.parent) : null;
  elements.breadcrumb.textContent = parent ? `${parent.name} / ${definition.subtitle}` : `${definition.name} / ${definition.subtitle}`;
  elements.mapTitle.textContent = definition.name;
  elements.mapDescription.textContent = state.campaign.heat.chaseActive
    ? `FINAL PURSUIT · Heat ${state.campaign.heat.triggered} terrain remains active · ${definition.description}`
    : definition.description;
  elements.backToTown.hidden = !parent;
}

function renderToolbar() {
  const definition = currentDefinition();
  const grid = currentGrid();
  const townFog = definition.fogMode === 'town';
  document.querySelectorAll('button[data-tool]').forEach((button) => {
    const active = button.dataset.tool === activeTool;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('.fog-tool').forEach((element) => {
    element.hidden = !state.dmMode || !townFog;
  });
  elements.mapFrame.dataset.tool = activeTool;
  const token = currentToken();
  if (state.campaign.heat.chaseActive) {
    elements.mapHint.textContent = 'Final pursuit through town · Triggered Heat conditions remain active · Click markers to improvise.';
  } else if (activeTool === 'fog') {
    elements.mapHint.textContent = 'Drag across town squares to hide them from player view.';
  } else if (activeTool === 'reveal') {
    elements.mapHint.textContent = 'Drag across town squares to reveal them.';
  } else if (!state.dmMode) {
    elements.mapHint.textContent = definition.fogMode === 'town'
      ? 'Move goblins to reveal fog · Click buildings to enter · V or Escape returns to DM.'
      : 'Move goblins · Enter furniture squares to discover magic · Right-click creatures for stat blocks · Closed rooms reveal when opened.';
  } else if (definition.fogMode === 'rooms') {
    elements.mapHint.textContent = 'Click doors and revealed magic · Right-click creatures for stat blocks and HP controls.';
  } else if (token) {
    elements.mapHint.textContent = `${token.name} selected · Choose an open square or select a building to enter.`;
  } else {
    elements.mapHint.textContent = 'Select a creature, then choose a square · Goblin movement reveals surrounding fog.';
  }
  const visibleCount = visibleTokens().length;
  const totalCount = currentRuntimeMap().tokens.length;
  const weather = townFog ? ` · ${getWeather(state.campaign.weather).name}` : '';
  elements.mapMeta.textContent = `${grid.columns} × ${grid.rows} grid · ${visibleCount}${visibleCount === totalCount ? '' : `/${totalCount}`} creatures${weather}`;
}

function renderGridLines(grid) {
  const paths = [];
  for (let x = 0; x <= grid.columns; x += 1) paths.push(`M${x * grid.cellSize} 0V${MAP_DIMENSIONS.height}`);
  for (let y = 0; y <= grid.rows; y += 1) paths.push(`M0 ${y * grid.cellSize}H${MAP_DIMENSIONS.width}`);
  return `<path class="grid-lines" d="${paths.join(' ')}"/>`;
}

function portalMetrics(portal, grid) {
  const compact = grid.cellSize < 80;
  const cellCenterX = (portal.x + portal.width / 2) * grid.cellSize;
  const cellCenterY = (portal.y + portal.height / 2) * grid.cellSize;
  const anchorX = portal.anchor?.[0] ?? cellCenterX;
  const anchorY = portal.anchor?.[1] ?? cellCenterY;
  const labelWidth = compact ? Math.max(50, portal.label.length * 8 + 14) : 144;
  const labelHeight = compact ? 26 : 46;
  const zoneWidth = portal.zone?.[0] ?? portal.width * grid.cellSize - (compact ? 2 : 6);
  const zoneHeight = portal.zone?.[1] ?? portal.height * grid.cellSize - (compact ? 2 : 6);
  const offset = portal.labelOffset ?? [0, 0];
  const labelX = Math.max(labelWidth / 2 + 4, Math.min(MAP_DIMENSIONS.width - labelWidth / 2 - 4, anchorX + offset[0]));
  const labelY = Math.max(labelHeight / 2 + 4, Math.min(MAP_DIMENSIONS.height - labelHeight / 2 - 4, anchorY + offset[1]));
  return { compact, anchorX, anchorY, zoneWidth, zoneHeight, labelWidth, labelHeight, labelX, labelY };
}

function renderPortals(definition, grid, exits = false) {
  const portals = exits ? definition.exits : definition.houses;
  return portals.map((portal) => {
    const metrics = portalMetrics(portal, grid);
    const { compact, anchorX, anchorY, zoneWidth, zoneHeight, labelWidth, labelHeight, labelX, labelY } = metrics;
    const entry = exits ? null : state.campaign.locations[portal.target];
    const entryClass = entry ? entry.unlocked === true ? ' unlocked' : entry.unlocked === false ? ' locked' : ' unresolved' : '';
    const entryLabel = exits ? 'TOWN' : lockText(entry?.unlocked).toUpperCase();
    return `
      <g class="house-marker${exits ? ' exit-marker' : ''}">
        ${compact ? `<path class="house-leader" d="M${anchorX} ${anchorY}L${labelX} ${labelY}"/>` : ''}
        <rect class="house-zone" x="${anchorX - zoneWidth / 2}" y="${anchorY - zoneHeight / 2}" width="${zoneWidth}" height="${zoneHeight}" rx="${compact ? 5 : 6}"/>
        <g transform="translate(${labelX} ${labelY})">
          <rect class="house-label-bg" x="${-labelWidth / 2}" y="${-labelHeight / 2}" width="${labelWidth}" height="${labelHeight}" rx="${compact ? 5 : 7}"/>
          <text class="house-label-title${compact ? ' compact' : ''}" text-anchor="middle" y="${compact ? -2 : -3}">${escapeHtml(portal.label.toUpperCase())}</text>
          <text class="house-label-subtitle${compact ? ' compact' : ''}${entryClass}" text-anchor="middle" y="${compact ? 9 : 13}">${entryLabel}</text>
        </g>
      </g>
    `;
  }).join('');
}

function renderDoors(definition, grid) {
  return definition.doorRooms.map((room) => {
    const open = currentRuntimeMap().doors[room.id];
    const size = grid.cellSize;
    const centerX = room.door.x * size + size / 2;
    const centerY = room.door.y * size + size / 2;
    const horizontal = room.door.y === room.y || room.door.y === room.y + room.height;
    const width = horizontal ? size * 0.72 : Math.max(8, size * 0.12);
    const height = horizontal ? Math.max(8, size * 0.12) : size * 0.72;
    const x = centerX - width / 2;
    const y = centerY - height / 2;
    const knobX = horizontal ? x + width * 0.78 : centerX;
    const knobY = horizontal ? centerY : y + height * 0.78;
    const label = open ? 'OPEN' : 'DOOR';
    const labelWidth = label.length * 7 + 12;
    const labelY = centerY - size * 0.38;
    return `
      <g class="door-marker ${open ? 'open' : 'closed'}${horizontal ? ' horizontal' : ' vertical'}">
        <title>${escapeHtml(room.name)} · ${open ? 'Open' : 'Closed'}</title>
        ${open ? `<rect class="door-light-spill" x="${centerX - size * 0.3}" y="${centerY - size * 0.3}" width="${size * 0.6}" height="${size * 0.6}" rx="${size * 0.08}"/>` : ''}
        <rect class="door-frame" x="${x - 3}" y="${y - 3}" width="${width + 6}" height="${height + 6}" rx="3"/>
        <g${open ? ` transform="rotate(${horizontal ? -38 : 38} ${centerX} ${centerY})"` : ''}>
          <rect class="door-slab" x="${x}" y="${y}" width="${width}" height="${height}" rx="2"/>
          <circle class="door-knob" cx="${knobX}" cy="${knobY}" r="${Math.max(2, size * 0.035)}"/>
        </g>
        <rect class="door-label-bg" x="${centerX - labelWidth / 2}" y="${labelY - 10}" width="${labelWidth}" height="15" rx="4"/>
        <text x="${centerX}" y="${labelY + 1}" text-anchor="middle" class="door-label">${label}</text>
      </g>
    `;
  }).join('');
}

function renderPortalHits(definition, grid) {
  return [...definition.houses, ...definition.exits].map((portal) => {
    const { compact, anchorX, anchorY, zoneWidth, zoneHeight, labelWidth, labelHeight, labelX, labelY } = portalMetrics(portal, grid);
    const key = cellKey(portal.x, portal.y);
    const title = `${portal.target === 'town' ? 'Exit to' : 'Enter'} ${portal.name}`;
    const buildingHit = portal.anchor ? `
      <rect class="grid-cell portal-building-hit" x="${anchorX - zoneWidth / 2}" y="${anchorY - zoneHeight / 2}" width="${zoneWidth}" height="${zoneHeight}" rx="5" data-cell="${key}">
        <title>${escapeHtml(title)}</title>
      </rect>
    ` : '';
    const labelHit = compact ? `
      <rect class="grid-cell portal-label-hit" x="${labelX - labelWidth / 2}" y="${labelY - labelHeight / 2}" width="${labelWidth}" height="${labelHeight}" rx="5" data-cell="${key}">
        <title>${escapeHtml(title)}</title>
      </rect>
    ` : '';
    return `${buildingHit}${labelHit}`;
  }).join('');
}

function renderCells(definition, grid) {
  const cells = [];
  for (let y = 0; y < grid.rows; y += 1) {
    for (let x = 0; x < grid.columns; x += 1) {
      const portal = portalAt(definition, x, y);
      const door = doorAt(definition, x, y);
      const title = portal
        ? `${portal.target === 'town' ? 'Exit to' : 'Enter'} ${portal.name}`
        : door
          ? `${currentRuntimeMap().doors[door.id] ? 'Close' : 'Open'} ${door.name}`
          : `Square ${x + 1}, ${y + 1}`;
      cells.push(`
        <rect class="grid-cell${portal ? ' portal-cell' : ''}${door ? ' door-cell' : ''}" x="${x * grid.cellSize}" y="${y * grid.cellSize}" width="${grid.cellSize}" height="${grid.cellSize}" data-cell="${cellKey(x, y)}">
          <title>${escapeHtml(title)}</title>
        </rect>
      `);
    }
  }
  return `${cells.join('')}${activeTool === 'move' ? renderPortalHits(definition, grid) : ''}`;
}

function renderFog(grid) {
  return currentRuntimeMap().fog.map((key) => {
    const [x, y] = key.split(',').map(Number);
    return `<rect class="fog-cell ${state.dmMode ? 'dm-fog' : 'player-fog'}" x="${x * grid.cellSize}" y="${y * grid.cellSize}" width="${grid.cellSize}" height="${grid.cellSize}"/>`;
  }).join('');
}

function renderWeather(definition) {
  if (definition.fogMode !== 'town' || state.campaign.weather === 'clear') return '';
  const blizzard = state.campaign.weather === 'blizzard';
  const count = blizzard ? 90 : 42;
  const flakes = Array.from({ length: count }, (_, index) => {
    const x = (index * 83 + 17) % MAP_DIMENSIONS.width;
    const y = (index * 47 + 29) % MAP_DIMENSIONS.height;
    const radius = blizzard ? 1.4 + (index % 3) * 0.5 : 1.8 + (index % 2) * 0.6;
    return `<circle cx="${x}" cy="${y}" r="${radius}"/>`;
  }).join('');
  return `<g class="weather-layer ${blizzard ? 'blizzard' : 'snowing'}">${flakes}</g>`;
}

function renderHeatMarkers(definition, grid) {
  if (definition.fogMode !== 'town' || state.campaign.heat.triggered === 0) return '';
  return HEAT_CONDITIONS.filter((condition) => condition.level <= state.campaign.heat.triggered).flatMap((condition) => (
    condition.positions.map(([x, y]) => {
      const key = cellKey(x, y);
      if (!state.dmMode && currentRuntimeMap().fog.includes(key)) return '';
      const used = state.campaign.heat.usedInteractions.includes(heatInteractionKey(state, condition.id));
      const offset = (condition.level - 1) * 3;
      const centerX = x * grid.cellSize + grid.cellSize / 2 + offset;
      const centerY = y * grid.cellSize + grid.cellSize / 2 - offset;
      const radius = Math.max(4, grid.cellSize * 0.14);
      const label = `${condition.name} · ${used ? 'Used this quarter' : condition.interactionLabel}`;
      return `
        <g class="heat-marker heat-level-${condition.level}${used ? ' used' : ''}" data-heat-id="${escapeHtml(condition.id)}" role="button" tabindex="0" aria-label="${escapeHtml(label)}" aria-disabled="${used}">
          <title>${escapeHtml(label)}</title>
          <circle class="heat-hit-area" cx="${centerX}" cy="${centerY}" r="${Math.max(10, grid.cellSize * 0.3)}"/>
          <circle class="heat-dot" cx="${centerX}" cy="${centerY}" r="${radius}"/>
          <text x="${centerX}" y="${centerY + 2}" text-anchor="middle">${escapeHtml(condition.symbol)}</text>
        </g>
      `;
    })
  )).join('');
}

function renderMagicMarker(definition, grid) {
  const item = definition.magicItem;
  if (!item) return '';
  const progress = state.campaign.magicItems?.[definition.id] ?? { status: 'hidden' };
  if (!state.dmMode && ['hidden', 'used'].includes(progress.status)) return '';
  const key = cellKey(item.x, item.y);
  if (!state.dmMode && currentRuntimeMap().fog.includes(key)) return '';
  const centerX = (item.x + 0.5) * grid.cellSize;
  const centerY = (item.y + 0.5) * grid.cellSize;
  const width = grid.cellSize * 0.46;
  const height = grid.cellSize * 0.34;
  const statusText = progress.status === 'hidden'
    ? 'Hidden household magic · A player must enter this square'
    : progress.status === 'revealed'
      ? `${item.name} · Revealed · Click to take or use`
      : progress.status === 'taken'
        ? `${item.name} · Taken · Click to use`
        : `${item.name} · Spent`;
  return `
    <g class="magic-marker ${escapeHtml(progress.status)}" data-magic-id="${escapeHtml(definition.id)}" role="button" tabindex="0" aria-label="${escapeHtml(statusText)}">
      <title>${escapeHtml(statusText)}</title>
      <rect class="magic-hit-area" x="${centerX - grid.cellSize * 0.34}" y="${centerY - grid.cellSize * 0.34}" width="${grid.cellSize * 0.68}" height="${grid.cellSize * 0.68}"/>
      <rect class="magic-marker-bg" x="${centerX - width / 2}" y="${centerY - height / 2}" width="${width}" height="${height}" rx="3"/>
      <path class="magic-marker-rune" d="M${centerX} ${centerY - height * 0.32}L${centerX + width * 0.12} ${centerY}L${centerX} ${centerY + height * 0.32}L${centerX - width * 0.12} ${centerY}Z"/>
      <text x="${centerX}" y="${centerY + 3}" text-anchor="middle">${escapeHtml(item.symbol)}</text>
    </g>
  `;
}

function renderToken(token, grid) {
  const scale = grid.cellSize < 80 ? grid.cellSize / 96 : grid.cellSize / 80;
  const centerX = token.x * grid.cellSize + grid.cellSize / 2;
  const centerY = token.y * grid.cellSize + grid.cellSize / 2;
  const selected = token.id === selectedTokenId;
  const hpRatio = Math.max(0, Math.min(1, token.hp / token.maxHp));
  const urgePenalty = token.kind === 'player' ? state.campaign.urge.penalty : 0;
  const sleepBadgeRadius = grid.cellSize < 80 ? 4.5 : 7;
  const sleepBadgeOffset = grid.cellSize * 0.32;
  const nameFontSize = Math.max(8, 12 * scale);
  const nameY = 55 * scale;
  const nameWidth = token.name.length * nameFontSize * 0.62 + 10;
  const label = `${token.name}, ${formatKind(token)}, ${token.hp} of ${token.maxHp} HP, stealth ${token.stealth >= 0 ? '+' : ''}${token.stealth ?? 0}${token.exhaustion ? `, exhaustion ${token.exhaustion}` : ''}${token.sleeping ? ', sleeping' : ''} · Right-click for stat block`;
  return `
    <g class="token ${escapeHtml(token.kind)}${selected ? ' selected' : ''}${token.sleeping ? ' sleeping' : ''}" data-token-id="${escapeHtml(token.id)}" transform="translate(${centerX} ${centerY})" role="button" tabindex="0" aria-label="${escapeHtml(label)}" style="--token-color: ${escapeHtml(token.color)}; --token-ring-width: ${Math.max(1.5, 4 * scale)}; --token-ring-hover: ${Math.max(2, 5 * scale)}">
      <title>${escapeHtml(label)}</title>
      <circle class="token-shadow" cy="${4 * scale}" r="${28 * scale}"/>
      <circle class="token-ring" r="${27 * scale}"/>
      <circle class="token-body" r="${21 * scale}"/>
      <circle class="token-initials-bg" r="${14 * scale}"/>
      <text class="token-initials" text-anchor="middle" y="${5 * scale}" font-size="${Math.max(6, 15 * scale)}">${escapeHtml(initials(token.name))}</text>
      <rect class="token-hp-track" x="${-23 * scale}" y="${31 * scale}" width="${46 * scale}" height="${6 * scale}" rx="${3 * scale}"/>
      <rect class="token-hp-fill${hpRatio <= 0.25 ? ' low' : ''}" x="${-22 * scale}" y="${32 * scale}" width="${44 * hpRatio * scale}" height="${4 * scale}" rx="${2 * scale}"/>
      <rect class="token-name-bg" x="${-nameWidth / 2}" y="${nameY - nameFontSize - 2}" width="${nameWidth}" height="${nameFontSize + 5}" rx="4"/>
      <text class="token-name" text-anchor="middle" y="${nameY}" font-size="${nameFontSize}">${escapeHtml(token.name)}</text>
      ${token.sleeping ? `<g class="token-sleep-badge"><circle cx="${sleepBadgeOffset}" cy="${-sleepBadgeOffset}" r="${sleepBadgeRadius}"/><text x="${sleepBadgeOffset}" y="${-sleepBadgeOffset + sleepBadgeRadius * 0.35}" text-anchor="middle" font-size="${sleepBadgeRadius * 1.25}">Z</text></g>` : ''}
      ${urgePenalty ? `<g class="urge-token-penalty"><circle cx="${18 * scale}" cy="${-18 * scale}" r="${8 * scale}"/><text x="${18 * scale}" y="${-15 * scale}" text-anchor="middle" font-size="${8 * scale}">−${urgePenalty}</text></g>` : ''}
    </g>
  `;
}

function renderMap() {
  const definition = currentDefinition();
  const grid = currentGrid();
  const tokens = visibleTokens();
  const artwork = definition.image
    ? `<image href="${escapeHtml(definition.image)}" x="0" y="0" width="${MAP_DIMENSIONS.width}" height="${MAP_DIMENSIONS.height}" preserveAspectRatio="xMidYMid slice"/>`
    : renderRoomArt(definition);
  elements.mapContainer.innerHTML = `
    <svg class="game-map ${definition.fogMode === 'town' ? 'town-map' : 'room-map'} weather-${escapeHtml(state.campaign.weather)}" data-tool="${activeTool}" viewBox="0 0 ${MAP_DIMENSIONS.width} ${MAP_DIMENSIONS.height}" role="group" aria-label="${escapeHtml(definition.name)} interactive map">
      <defs>
        <pattern id="fog-pattern" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="12" height="12" fill="#070c11" fill-opacity=".74"/>
          <path d="M0 0v12" stroke="#6f9f92" stroke-opacity=".14" stroke-width="3"/>
        </pattern>
      </defs>
      ${artwork}
      ${renderGridLines(grid)}
      ${definition.fogMode === 'town' ? renderPortals(definition, grid) : ''}
      <g class="fog-layer">${renderFog(grid)}</g>
      ${renderWeather(definition)}
      ${renderPortals(definition, grid, true)}
      <g class="door-layer">${renderDoors(definition, grid)}</g>
      <g class="interaction-layer">${renderCells(definition, grid)}</g>
      <g class="heat-marker-layer">${renderHeatMarkers(definition, grid)}</g>
      <g class="magic-marker-layer">${renderMagicMarker(definition, grid)}</g>
      <g class="token-layer">${tokens.map((token) => renderToken(token, grid)).join('')}</g>
    </svg>
  `;
  if (focusTokenAfterRender) {
    const tokenElement = [...elements.mapContainer.querySelectorAll('.token')].find((element) => element.dataset.tokenId === focusTokenAfterRender);
    tokenElement?.focus({ preventScroll: true });
    focusTokenAfterRender = null;
  }
}

function renderSelected() {
  const token = currentToken();
  if (!token || !isTokenVisible(token)) {
    selectedTokenId = null;
    elements.selectedPanel.innerHTML = `
      <div class="empty-selection">
        <div class="empty-selection-icon" aria-hidden="true">⌖</div>
        <h2>No creature selected</h2>
        <p>Choose a token to move it, or right-click any visible creature for its stat block and linked HP controls.</p>
      </div>
    `;
    return;
  }
  const hpRatio = Math.max(0, Math.min(1, token.hp / token.maxHp));
  const gubbin = token.gubbinId === null ? null : GUBBINS[Number(token.gubbinId)];
  elements.selectedPanel.innerHTML = `
    <div class="selected-heading">
      <span class="roster-token ${escapeHtml(token.kind)}" style="--token-color: ${escapeHtml(token.color)}">${escapeHtml(initials(token.name))}</span>
      <div class="selected-heading-copy"><h2>${escapeHtml(token.name)}</h2><p>${escapeHtml(formatKind(token))}${token.sleeping ? ' · Sleeping' : ''}</p></div>
      <span class="selected-position">SQ ${token.x + 1}·${token.y + 1}</span>
    </div>
    <div class="hp-label-row"><span>Hit points</span><strong>${token.hp} / ${token.maxHp}</strong></div>
    <div class="hp-track" aria-label="${token.hp} of ${token.maxHp} hit points"><span class="${hpRatio <= 0.25 ? 'low' : ''}" style="width: ${hpRatio * 100}%"></span></div>
    <div class="token-traits"><span>AC ${token.ac ?? '—'}</span><span>Speed ${token.speed ?? '—'} ft</span><span>Stealth ${token.stealth >= 0 ? '+' : ''}${token.stealth ?? 0}</span><span>Exhaustion ${token.exhaustion}</span></div>
    ${token.ability ? `<p class="token-ability">${escapeHtml(token.ability)}</p>` : ''}
    ${state.dmMode ? `
      <div class="hp-editor">
        <button type="button" data-hp-delta="-1" data-token-id="${escapeHtml(token.id)}" aria-label="Decrease ${escapeHtml(token.name)} HP"${token.hp === 0 ? ' disabled' : ''}>−</button>
        <span><strong>${token.hp}</strong> current HP</span>
        <button type="button" data-hp-delta="1" data-token-id="${escapeHtml(token.id)}" aria-label="Increase ${escapeHtml(token.name)} HP"${token.hp === token.maxHp ? ' disabled' : ''}>+</button>
      </div>
      ${token.kind === 'player' ? `
        <div class="exhaustion-editor"><span>Exhaustion</span><div><button type="button" data-exhaustion-delta="-1" data-token-id="${escapeHtml(token.id)}"${token.exhaustion === 0 ? ' disabled' : ''}>−</button><strong>${token.exhaustion} / 6</strong><button type="button" data-exhaustion-delta="1" data-token-id="${escapeHtml(token.id)}"${token.exhaustion === 6 ? ' disabled' : ''}>+</button></div></div>
        <label class="compact-field">Gubbin<select data-token-gubbin="${escapeHtml(token.id)}"><option value="">None</option>${GUBBINS.map((item, index) => `<option value="${index}"${token.gubbinId === String(index) ? ' selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}</select></label>
        ${gubbin ? `<p class="gubbin-note">${escapeHtml(gubbin.description)}</p>` : ''}
      ` : ''}
      ${token.kind !== 'player' ? `<button class="sleep-toggle${token.sleeping ? ' sleeping' : ''}" type="button" data-sleep-toggle="${escapeHtml(token.id)}">${token.sleeping ? 'Wake at DM discretion' : 'Put creature to sleep'}</button>` : ''}
      <button class="remove-token" type="button" data-remove-token="${escapeHtml(token.id)}">Remove from this map</button>
    ` : ''}
  `;
}

function renderRoster() {
  const visible = visibleTokens();
  const kindOrder = { player: 0, npc: 1, enemy: 2 };
  const filtered = visible.filter((token) => activeFilter === 'all' || token.kind === activeFilter).sort((a, b) => kindOrder[a.kind] - kindOrder[b.kind] || a.name.localeCompare(b.name));
  elements.tokenCount.textContent = activeFilter === 'all' ? String(visible.length) : `${filtered.length}/${visible.length}`;
  document.querySelectorAll('[data-filter]').forEach((button) => {
    const active = button.dataset.filter === activeFilter;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  if (!filtered.length) {
    elements.tokenList.innerHTML = `<p class="roster-empty">${visible.length ? 'No creatures match this filter.' : 'No creatures are visible on this map.'}</p>`;
    return;
  }
  elements.tokenList.innerHTML = filtered.map((token) => {
    const hpRatio = Math.max(0, Math.min(1, token.hp / token.maxHp));
    return `
      <div class="token-row${token.id === selectedTokenId ? ' selected' : ''}">
        <button class="token-select" type="button" data-select-token="${escapeHtml(token.id)}" aria-pressed="${token.id === selectedTokenId}">
          <span class="roster-token ${escapeHtml(token.kind)}" style="--token-color: ${escapeHtml(token.color)}">${escapeHtml(initials(token.name))}</span>
          <span class="token-copy"><strong>${escapeHtml(token.name)}${token.sleeping ? ' · Z' : ''}</strong><small>${escapeHtml(formatKind(token))}${token.sleeping ? ' · Sleeping' : ''} · Square ${token.x + 1}, ${token.y + 1}</small></span>
        </button>
        <span class="token-hp-summary"><strong class="${hpRatio <= 0.25 ? 'low' : ''}">${token.hp}</strong><small>/ ${token.maxHp} HP</small></span>
        <div class="hp-track"><span class="${hpRatio <= 0.25 ? 'low' : ''}" style="width: ${hpRatio * 100}%"></span></div>
      </div>
    `;
  }).join('');
}

function renderCharacterTemplates() {
  const indoors = Boolean(currentDefinition().parent);
  elements.characterTemplates.innerHTML = `${[...GOBLINS, ...PDF_CREATURES, SANTA].map((character) => {
    const santa = character.id === SANTA.id;
    const disabled = santa && !indoors;
    const group = santa ? 'Inside buildings only' : character.group ?? 'Goblin';
    return `
      <button type="button" data-character-id="${escapeHtml(character.id)}" class="character-template${santa ? ' santa-template' : ''}${character.group ? ' pdf-template' : ''}"${disabled ? ' disabled title="Santa can only be added inside a building, not the town map."' : ''}>
        <span class="roster-token ${escapeHtml(character.kind)}" style="--token-color: ${escapeHtml(character.color)}">${escapeHtml(initials(character.name))}</span>
        <span><strong>${escapeHtml(character.name)}</strong><small>${escapeHtml(group)} · ${character.hp} HP</small></span>
      </button>
    `;
  }).join('')}<p class="template-note">${indoors ? 'Villagers and PDF creatures can be added here. Santa is available inside buildings.' : 'PDF creatures can be added here. Santa can only be added inside a building, not the town map.'}</p>`;
}

function renderQuarter() {
  const { quarter, heat, weather, inventory } = state.campaign;
  const remaining = quarterRemaining(quarter);
  const live = Number.isFinite(quarter.startedAt) && !quarter.completed;
  const openGroups = [...elements.quarterPanel.querySelectorAll('details')].map((group) => group.open);
  const openAttribute = (index, fallback = false) => (openGroups[index] ?? fallback) ? ' open' : '';
  const actionLabel = quarter.completed
    ? 'Adventure complete'
    : !Number.isFinite(quarter.startedAt)
      ? `Begin Quarter ${quarter.number}`
      : quarter.number < 4
        ? `Transition to Quarter ${quarter.number + 1}`
        : 'Complete the two-hour adventure';
  const currentWeather = getWeather(weather);
  const rolledWeather = quarter.weatherRoll ? getWeather(quarter.weatherRoll === 1 ? 'clear' : quarter.weatherRoll === 4 ? 'blizzard' : 'snowing') : null;
  const weatherOverride = rolledWeather && rolledWeather.id !== currentWeather.id;
  const canRestart = Number.isFinite(quarter.startedAt) || quarter.completed;
  elements.quarterPanel.innerHTML = `
    <div class="section-heading compact">
      <div><p class="eyebrow">Two-hour structure</p><h2>Adventure quarters</h2></div>
      <span class="count-badge">Q${quarter.number} / 4</span>
    </div>
    <div class="quarter-track">${[1, 2, 3, 4].map((number) => `<span class="${number < quarter.number || quarter.completed ? 'complete' : number === quarter.number ? 'active' : ''}">Q${number}</span>`).join('')}</div>
    <strong class="quarter-time" id="quarter-time">${formatTime(remaining)}</strong>
    <div class="weather-roll-card${quarter.weatherRoll ? ' rolled' : ''}">
      <span class="weather-die" aria-hidden="true">${quarter.weatherRoll ?? '–'}</span>
      <div><small>Current weather · d4 roll</small><strong>${escapeHtml(currentWeather.name)}</strong><p>${quarter.weatherRoll ? `Rolled ${quarter.weatherRoll} of 4 · d4 result: ${escapeHtml(rolledWeather.name)}${weatherOverride ? ' · Manual override' : ''}` : 'No roll yet · Begin the quarter to roll the d4'}</p></div>
    </div>
    <p class="weather-effect">${escapeHtml(currentWeather.effect)}</p>
    <button class="button secondary full-width weather-reroll" type="button" data-reroll-weather${quarter.completed || !Number.isFinite(quarter.startedAt) ? ' disabled' : ''}>Re-roll weather d4</button>
    <p class="rules-note">Re-rolling changes only weather and its d4 result · Timer, Heat, and pursuit stay unchanged.</p>
    <button class="button secondary full-width" type="button" data-quarter-action${quarter.completed ? ' disabled' : ''}>${actionLabel}</button>
    <p class="rules-note">Transitions roll weather and unlock thresholds. Unlocking never triggers Heat or pursuit automatically.</p>
    <div class="quarter-reset-actions">
      <button class="button quiet" type="button" data-restart-quarter${canRestart ? '' : ' disabled'}>Restart Q${quarter.number} timer</button>
      <button class="button quiet danger-quiet" type="button" data-reset-quarters>Reset quarters</button>
    </div>
    <p class="rules-note">Restart restores this quarter to 30:00. Reset returns to Quarter 1 and clears Heat, Urges, and household magic after confirmation.</p>
    <details class="heat-details"${openAttribute(0, true)}>
      <summary>Heat · ${heat.triggered} triggered / ${heat.unlocked} unlocked</summary>
      <div class="heat-trigger-list">${[1, 2, 3].map((level) => {
        const enabled = live && level === heat.triggered + 1 && level <= heat.unlocked;
        return `<button type="button" data-heat-trigger="${level}" class="${heat.triggered >= level ? 'triggered' : ''}"${enabled ? '' : ' disabled'}>${heat.triggered >= level ? `Heat ${level} active` : `Trigger Heat ${level}`}</button>`;
      }).join('')}</div>
      ${quarter.number === 4 ? '<p class="rules-note">Final pursuit threshold unlocked · The adventurer is not automatically alerted.</p>' : ''}
      ${heat.chaseActive ? '<p class="chase-note">Final pursuit active · The chase must stay in town with all Heat conditions active.</p>' : ''}
    </details>
    <details class="heat-details"${openAttribute(1)}>
      <summary>Environmental conditions</summary>
      <div class="heat-condition-list">${HEAT_CONDITIONS.map((condition) => {
        const unlocked = condition.level <= heat.unlocked;
        const active = condition.level <= heat.triggered;
        const used = heat.usedInteractions.includes(heatInteractionKey(state, condition.id));
        return `<div class="heat-condition${active ? ' active' : ''}${unlocked ? '' : ' locked'}">
          <span class="heat-symbol heat-${condition.level}">${escapeHtml(condition.symbol)}</span>
          <div><strong>${escapeHtml(condition.name)}</strong><small>${escapeHtml(condition.description)}</small>
          ${active ? `<button type="button" data-heat-interaction="${escapeHtml(condition.id)}"${used || quarter.completed ? ' disabled' : ''}>${quarter.completed ? 'Adventure complete' : used ? 'Used this quarter' : escapeHtml(condition.interactionLabel)}</button>` : `<small>${unlocked ? 'Unlocked · Trigger Heat separately' : `Unlocks in Quarter ${condition.level}`}</small>`}
          </div>
        </div>`;
      }).join('')}</div>
    </details>
    ${inventory.length ? `<div class="heat-inventory"><strong>Improvised loot</strong><p>${escapeHtml(inventory.join(' · '))}</p></div>` : ''}
    ${heat.interactionLog.length ? `<div class="interaction-log">${heat.interactionLog.slice(0, 3).map((entry) => `<p>${escapeHtml(entry.text)}</p>`).join('')}</div>` : ''}
  `;
}

function renderUrge() {
  const urge = state.campaign.urge;
  const current = urge.current ? GOBLIN_URGES[urge.current.roll - 1] : null;
  const next = urgeNextRemaining(urge);
  const completed = state.campaign.quarter.completed;
  elements.urgePanel.innerHTML = `
    <div class="section-heading compact">
      <div><p class="eyebrow">Every 5 real-world minutes</p><h2>Goblin Urge</h2></div>
      <span class="urge-penalty${urge.penalty ? ' active' : ''}">${urge.penalty ? `−${urge.penalty} checks` : 'No penalty'}</span>
    </div>
    ${current ? `<p class="urge-current"><strong>d6 ${urge.current.roll} · ${escapeHtml(current.name)}</strong><br>${escapeHtml(current.text)}${urge.current.fulfilled ? ' <em>Fulfilled.</em>' : ''}</p>` : '<p class="rules-note">Begin a quarter to schedule the first shared d6 urge.</p>'}
    <p class="rules-note"><span id="urge-next">${completed ? 'Adventure complete · Urge schedule ended.' : next === null ? 'Urge schedule not started.' : `Next d6 roll in ${formatTime(next)}.`}</span> Unfulfilled urges add a cumulative −1 to shared ability checks; satisfying an urge resets the penalty.</p>
    <div class="urge-actions">
      <button class="button secondary" type="button" data-satisfy-urge${!current || urge.current.fulfilled ? ' disabled' : ''}>Satisfy urge</button>
      <button class="button quiet" type="button" data-miss-urge${completed || !current || urge.current.fulfilled || urge.current.consequencesApplied ? ' disabled' : ''}>Mark unfulfilled</button>
    </div>
  `;
}

function renderClocks() {
  const quarterTime = document.querySelector('#quarter-time');
  if (quarterTime) quarterTime.textContent = formatTime(quarterRemaining(state.campaign.quarter));
  const urgeNext = document.querySelector('#urge-next');
  if (urgeNext) {
    const next = urgeNextRemaining(state.campaign.urge);
    urgeNext.textContent = state.campaign.quarter.completed
      ? 'Adventure complete · Urge schedule ended.'
      : next === null
        ? 'Urge schedule not started.'
        : `Next d6 roll in ${formatTime(next)}.`;
  }
  if (state.timer.running) renderTimer();
  if (state.countdown.running) renderCountdown();
}

function renderCampaign() {
  const weather = getWeather(state.campaign.weather);
  const adventurer = getAdventurer(state.campaign.adventurerId);
  const threshold = pursuitThreshold(state);
  const campaign = state.campaign;
  const lastGubbin = campaign.lastGubbin ? GUBBINS[campaign.lastGubbin - 1] : null;
  const openGroups = [...elements.campaignPanel.querySelectorAll('details')].map((group) => group.open);
  const openAttribute = (index, fallback = false) => (openGroups[index] ?? fallback) ? ' open' : '';
  elements.campaignPanel.innerHTML = `
    <details class="campaign-group"${openAttribute(0, true)}>
      <summary>Setup & pursuit</summary>
      <label class="compact-field">Weather<select data-campaign-field="weather">${WEATHER.map((item) => `<option value="${item.id}"${item.id === weather.id ? ' selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}</select></label>
      <p class="rules-note">${escapeHtml(weather.effect)}</p>
      <label class="compact-field">Adventurer<select data-campaign-field="adventurer">${ADVENTURERS.map((item) => `<option value="${item.id}"${item.id === adventurer.id ? ' selected' : ''}>${escapeHtml(item.name)} · ${escapeHtml(item.role)}</option>`).join('')}</select></label>
      <p class="rules-note">Pursuit threshold ${threshold}${campaign.quarter.number === 4 ? ` · Lowered from ${adventurer.threshold}` : ''} · ${escapeHtml(adventurer.ability)}</p>
      <button class="button secondary full-width" type="button" data-place-adventurer>Place ${escapeHtml(adventurer.name)} on this map</button>
      <div class="pursuit-editor"><span>Pursuit level</span><div><button type="button" data-pursuit-delta="-1"${campaign.pursuitLevel === 0 ? ' disabled' : ''}>−</button><strong class="${campaign.pursuitLevel >= threshold ? 'threshold-reached' : ''}">${campaign.pursuitLevel} / ${threshold}</strong><button type="button" data-pursuit-delta="1">+</button></div></div>
      ${campaign.heat.chaseActive ? `<p class="chase-note">Final pursuit is active through town.</p><button class="button secondary full-width" type="button" data-resolve-pursuit>Resolve confrontation · Pursuit −${campaign.adventurerId === 'elyn' ? 1 : 2}</button>` : campaign.quarter.number === 4 ? `<button class="button secondary full-width" type="button" data-trigger-final-pursuit${campaign.pursuitLevel < threshold ? ' disabled' : ''}>Trigger final town pursuit</button><p class="rules-note">Quarter 4 does not auto-alert · Further pursuit at or above ${threshold} triggers the chase.</p>` : campaign.pursuitLevel >= threshold ? '<p class="threshold-note">Threshold reached · Prepare for confrontation.</p>' : ''}
    </details>
    <details class="campaign-group"${openAttribute(1)}>
      <summary>Cozy heist</summary>
      <div class="cozy-checklist">${REQUIRED_COZIES.map((item) => `<label><input type="checkbox" data-cozy-required="${item.id}"${campaign.cozy.required[item.id] ? ' checked' : ''}><span>${escapeHtml(item.quantity)} ${escapeHtml(item.name)}</span></label>`).join('')}</div>
      <button class="text-button" type="button" data-roll-cozies>Roll 3 special cozies</button>
      <div class="special-cozy-list">${campaign.cozy.specialCozies.map((value, index) => `<label class="compact-field">Special ${index + 1}<select data-special-cozy="${index}"><option value="">Choose d20</option>${SPECIAL_COZIES.map((name, cozyIndex) => `<option value="${cozyIndex + 1}"${value === cozyIndex + 1 ? ' selected' : ''}>${cozyIndex + 1} · ${escapeHtml(name)}</option>`).join('')}</select></label>`).join('')}</div>
      <label class="compact-field">Cozy points<input type="number" min="0" max="999" step="1" value="${campaign.cozy.points}" data-cozy-points></label>
      <p class="cozy-outcome">${escapeHtml(cozyOutcome(state))}</p>
    </details>
    <details class="campaign-group"${openAttribute(2)}>
      <summary>Random tables</summary>
      <div class="table-actions"><button class="button secondary" type="button" data-roll-gubbin>Roll gubbin d12</button><button class="button secondary" type="button" data-roll-event="outdoor">Outdoor event d10</button><button class="button secondary" type="button" data-roll-event="indoor">Indoor event d10</button></div>
      ${lastGubbin ? `<p class="rules-note"><strong>${escapeHtml(lastGubbin.name)}</strong> · ${escapeHtml(lastGubbin.description)}</p>` : ''}
      ${campaign.lastEvent ? `<p class="rules-note"><strong>d10 roll ${campaign.lastEvent.roll} · ${campaign.lastEvent.indoor ? 'Indoor' : 'Outdoor'}:</strong> ${escapeHtml(campaign.lastEvent.text)}</p>` : ''}
    </details>
  `;
}

function lockText(value) {
  return value === true ? 'Unlocked' : value === false ? 'Locked' : 'Unresolved';
}

function defenseRollText(rolls, formula) {
  const modifier = formula.modifier ?? 0;
  return `${rolls.join(' + ')}${modifier ? ` ${modifier > 0 ? '+' : '−'} ${Math.abs(modifier)}` : ''}`;
}

function entryCheckHtml(check) {
  if (!check) return '';
  return `<div class="stealth-result ${check.success ? 'success' : 'failure'}"><strong>${escapeHtml(check.actorName)} · ${escapeHtml(check.scope)} · d20 ${check.roll} ${check.modifier >= 0 ? '+' : ''}${check.modifier} = ${check.total} vs DC ${check.dc}</strong><span>${check.success ? 'Success · Entry unlocked.' : 'Failure · Entry remains locked.'}</span></div>`;
}

function focusedDefinition() {
  const mapId = state.currentMapId === 'town' ? entryMapId : state.currentMapId;
  return getMapDefinition(mapId) ?? getMapDefinition('town');
}

function focusedLocation(definition) {
  return definition.parent ? state.campaign.locations[definition.id] : null;
}

function focusedActor() {
  const players = currentRuntimeMap().tokens.filter((token) => token.kind === 'player');
  const selected = players.find((token) => token.id === selectedTokenId);
  return selected ?? players.find((token) => token.id === entryActorId) ?? players[0] ?? null;
}

function locationSelector(definition) {
  return `<label class="entry-map-picker"><span>Below-map location</span><select data-entry-map>${MAPS.map((map) => `<option value="${escapeHtml(map.id)}"${map.id === definition.id ? ' selected' : ''}>${escapeHtml(map.name)}</option>`).join('')}</select></label>`;
}

function renderEntry() {
  const definition = focusedDefinition();
  const location = focusedLocation(definition);
  const actor = focusedActor();
  const buildings = MAPS.filter((map) => map.parent);
  const statusCounts = {
    unlocked: buildings.filter((map) => state.campaign.locations[map.id].unlocked === true).length,
    locked: buildings.filter((map) => state.campaign.locations[map.id].unlocked === false).length,
    unresolved: buildings.filter((map) => state.campaign.locations[map.id].unlocked === null).length,
  };
  let body = '';
  if (!location) {
    body = `<div class="entry-town-summary"><div><strong>Select a building above to unlock it from here.</strong><p>You do not need to open the building first. Choose its defenses, acting goblin, entry roll or DM override, then open its map when ready.</p></div><div class="entry-status-counts"><span class="unlocked">${statusCounts.unlocked} unlocked</span><span class="locked">${statusCounts.locked} locked</span><span class="unresolved">${statusCounts.unresolved} unresolved</span></div></div>`;
  } else {
    const check = location.lastEntryCheck;
    const externalCheck = check && !check.roomId ? check : null;
    const overrideValue = location.unlocked === true ? 'false' : 'true';
    body = `
      <ol class="entry-sequence" aria-label="Entry sequence">
        <li class="${location.defenseDc !== null ? 'complete' : 'current'}"><span>1</span>Roll defenses</li>
        <li class="${actor ? 'complete' : 'current'}"><span>2</span>Choose goblin</li>
        <li class="${location.unlocked === true ? 'complete' : 'current'}"><span>3</span>Roll or override</li>
        <li><span>4</span>Open / enter</li>
      </ol>
      <div class="entry-config">
        <label><span>Acting goblin</span><select data-entry-actor${currentRuntimeMap().tokens.some((token) => token.kind === 'player') ? '' : ' disabled'}>${currentRuntimeMap().tokens.filter((token) => token.kind === 'player').map((token) => `<option value="${escapeHtml(token.id)}"${actor?.id === token.id ? ' selected' : ''}>${escapeHtml(token.name)} · entry ${token.entry >= 0 ? '+' : ''}${token.entry ?? 0}</option>`).join('')}</select></label>
        <div class="entry-defense"><span>Defense / stealth</span><strong>DC ${location.defenseDc ?? '—'} / ${location.residents === null ? '—' : 10 + location.residents}</strong><small>${location.defenseRolls.length ? escapeHtml(defenseRollText(location.defenseRolls, definition.rules.defense)) : escapeHtml(definition.rules.defense.label)}</small></div>
      </div>
      <div class="entry-external ${location.unlocked === true ? 'unlocked' : location.unlocked === false ? 'locked' : 'unresolved'}">
        <div class="entry-status-copy"><span>External entry</span><strong>${lockText(location.unlocked)}</strong><small>${location.unlocked === true ? 'Players can enter. Open the map or let them click the building.' : location.defenseDc === null ? 'Roll the location first, or use a DM override.' : 'Roll d20 + entry against the DC, or override it as DM.'}</small></div>
        <div class="entry-actions">
          <button class="button secondary" type="button" data-entry-roll-location${location.defenseDc !== null ? ' disabled' : ''}>${location.defenseDc === null ? '1 · Roll location' : 'Location rolled'}</button>
          <button class="button primary" type="button" data-entry-attempt="external"${location.defenseDc === null || location.unlocked === true || !actor ? ' disabled' : ''}>Roll entry d20</button>
          <button class="button secondary" type="button" data-entry-override="external" data-value="${overrideValue}">DM · ${location.unlocked === true ? 'Lock' : 'Unlock'}</button>
          ${location.unlocked !== null ? '<button class="button quiet" type="button" data-entry-override="external" data-value="">Reset to unresolved</button>' : ''}
          ${location.unlocked === true && state.currentMapId !== definition.id ? `<button class="button primary" type="button" data-entry-open-map="${escapeHtml(definition.id)}">Open ${escapeHtml(definition.shortName)}</button>` : ''}
        </div>
      </div>
      ${externalCheck ? entryCheckHtml(externalCheck) : ''}
      <div class="entry-room-list"><h3>Room doors & locks</h3>${definition.doorRooms.map((room) => {
        const lock = location.roomLocks[room.id];
        const dc = lock.dc ?? location.defenseDc;
        const open = state.maps[definition.id].doors[room.id];
        const roomCheck = check?.roomId === room.id ? check : null;
        return `<article class="entry-room ${lock.unlocked === true ? 'unlocked' : lock.unlocked === false ? 'locked' : 'unresolved'}"><div class="entry-room-heading"><div><strong>${escapeHtml(room.name)}</strong><small>${open ? 'Open' : 'Closed'} · ${lockText(lock.unlocked)} · DC ${dc ?? '—'}${lock.rolls.length ? ` · ${escapeHtml(defenseRollText(lock.rolls, definition.rules.defense))}` : ''}</small></div><span>${open ? 'OPEN' : lockText(lock.unlocked).toUpperCase()}</span></div><div class="entry-actions"><button class="button secondary" type="button" data-entry-room-attempt="${escapeHtml(room.id)}"${dc === null || lock.unlocked === true || !actor ? ' disabled' : ''}>Roll d20</button><button class="button secondary" type="button" data-entry-room-override="${escapeHtml(room.id)}" data-value="${lock.unlocked === true ? 'false' : 'true'}">DM · ${lock.unlocked === true ? 'Lock' : 'Unlock'}</button><button class="button quiet" type="button" data-entry-room-door="${escapeHtml(room.id)}"${!open && lock.unlocked !== true ? ' disabled' : ''}>${open ? 'Close door' : 'Open door'}</button>${lock.unlocked !== null ? `<button class="button quiet" type="button" data-entry-room-override="${escapeHtml(room.id)}" data-value="">Unresolved</button>` : ''}</div>${roomCheck ? entryCheckHtml(roomCheck) : ''}</article>`;
      }).join('')}</div>
      <div class="entry-footer"><p>Entry succeeds when the total meets or beats DC. A successful room roll unlocks and opens that door. DM overrides never roll.</p><button class="button quiet" type="button" data-entry-reset-location>Reset generated rolls</button></div>
    `;
  }
  elements.entryPanel.innerHTML = `
    <div class="section-heading"><div><p class="eyebrow">DM workflow · directly below the map</p><h2>Entry & unlocking</h2></div><span class="count-badge">Roll → choose → unlock → enter</span></div>
    ${locationSelector(definition)}
    ${body}
  `;
}

function roomNameAt(definition, x, y) {
  return definition.doorRooms.find((room) => x >= room.x && x < room.x + room.width && y >= room.y && y < room.y + room.height)?.name ?? 'Main area';
}

function npcWorldCard(token, definition) {
  const room = roomNameAt(definition, token.x, token.y);
  return `<article class="world-npc-card"><div class="world-card-heading"><div><strong>${escapeHtml(token.name)}</strong><small>${escapeHtml(formatKind(token))} · ${token.sleeping ? 'Sleeping' : 'Awake'} · ${escapeHtml(room)}</small></div><span class="world-status ${token.sleeping ? 'sleeping' : 'awake'}">${token.sleeping ? 'Z' : 'AWAKE'}</span></div><div class="world-stat-line"><span>HP ${token.hp}/${token.maxHp}</span><span>AC ${token.ac ?? '—'}</span><span>Speed ${token.speed ?? '—'}</span><span>Stealth ${token.stealth >= 0 ? '+' : ''}${token.stealth ?? 0}</span><span>Square ${token.x + 1}, ${token.y + 1}</span></div><p>${escapeHtml(token.ability || 'No special abilities recorded.')}</p><label><span>Appearance, personality, quote & secrets</span><textarea rows="3" data-npc-notes="${escapeHtml(token.id)}" placeholder="What should the DM remember or riff from?">${escapeHtml(token.notes ?? '')}</textarea></label></article>`;
}

function renderWorld() {
  const definition = focusedDefinition();
  const location = focusedLocation(definition);
  const runtime = state.maps[definition.id];
  const npcs = runtime.tokens.filter((token) => token.kind !== 'player');
  const openGroups = [...elements.worldPanel.querySelectorAll('details')].map((group) => group.open);
  const openAttribute = (index) => (openGroups[index] ?? true) ? ' open' : '';
  const openMapButton = state.currentMapId !== definition.id ? `<button class="button primary" type="button" data-world-open-map="${escapeHtml(definition.id)}">Open ${escapeHtml(definition.shortName)} map</button>` : '';
  let body = '';
  if (!location) {
    body = `
      <p class="world-description">${escapeHtml(LOCATION_WORLD_DESCRIPTIONS.town)}</p>
      <div class="world-section-heading"><div><h3>Village locations</h3><p>Select any building to inspect its entry workflow and world below the town map.</p></div></div>
      <div class="world-location-grid">${MAPS.filter((map) => map.parent).map((map) => {
        const entry = state.campaign.locations[map.id];
        return `<button type="button" class="world-location-card ${entry.unlocked === true ? 'unlocked' : entry.unlocked === false ? 'locked' : 'unresolved'}" data-world-select-map="${escapeHtml(map.id)}"><span><strong>${escapeHtml(map.name)}</strong><small>${lockText(entry.unlocked)} · ${entry.residents === null ? 'Residents not rolled' : `${entry.residents} residents`}</small></span><span>Inspect →</span></button>`;
      }).join('')}</div>
      <details class="world-details"${openAttribute(0)}><summary>NPCs & creatures in town · ${npcs.length}</summary><div class="world-card-grid">${npcs.map((token) => npcWorldCard(token, definition)).join('')}</div></details>
    `;
  } else {
    const world = location.world;
    const known = [...definition.features, ...definition.furniture].filter((item) => item.label).map((item) => ({ label: item.label, room: roomNameAt(definition, item.x, item.y) })).filter((item, index, items) => items.findIndex((candidate) => candidate.label === item.label && candidate.room === item.room) === index);
    const discovery = location.cozyDiscovery;
    body = `
      <div class="world-actions"><button class="button primary" type="button" data-world-generate>Generate & append prompts</button><button class="button secondary" type="button" data-world-add-content>Add clutter / trap</button><button class="button secondary" type="button" data-world-add-hook>Add chaos hook</button>${openMapButton}</div>
      <p class="rules-note">Generation appends app-defined prompts and fills empty descriptions and NPC notes. Nonempty descriptions, contents, hooks, and NPC writing are preserved. Field edits save when you leave the field.</p>
      <label class="world-description-field"><span>Read-aloud description & atmosphere · edit freely</span><textarea rows="4" data-world-field="description">${escapeHtml(world.description)}</textarea></label>
      <details class="world-details"${openAttribute(0)}><summary>Contents, furniture & booby traps · ${world.contents.length} custom</summary>
        <div class="world-baseline"><strong>Chapter 2 baseline</strong><p>${escapeHtml(location.generatedInventory)}</p><div class="world-chip-list">${known.map((item) => `<span>${escapeHtml(item.label)}<small>${escapeHtml(item.room)}</small></span>`).join('')}</div><p><strong>Household magic:</strong> ${escapeHtml(definition.magicItem.name)} · ${escapeHtml(state.campaign.magicItems[definition.id].status)} · ${escapeHtml(definition.magicItem.result)}</p>${discovery?.success ? `<p><strong>Discovered cozy:</strong> ${escapeHtml(discovery.items.map((item) => `${item.name}${item.collected ? ' (collected)' : ''}`).join(', '))}</p>` : ''}</div>
        <div class="world-card-grid">${world.contents.map((item) => `<article class="world-content-card"><div class="world-card-heading"><label><span>Contents / object</span><input data-world-content-field="name" data-content-id="${escapeHtml(item.id)}" value="${escapeHtml(item.name)}"></label><button class="icon-button" type="button" data-world-remove-content="${escapeHtml(item.id)}" aria-label="Remove ${escapeHtml(item.name)}">×</button></div><label><span>Room or area</span><select data-world-content-field="roomId" data-content-id="${escapeHtml(item.id)}"><option value="">Main area</option>${definition.doorRooms.map((room) => `<option value="${escapeHtml(room.id)}"${item.roomId === room.id ? ' selected' : ''}>${escapeHtml(room.name)}</option>`).join('')}</select></label><label><span>Visible detail</span><textarea rows="3" data-world-content-field="detail" data-content-id="${escapeHtml(item.id)}" placeholder="What do the players notice?">${escapeHtml(item.detail)}</textarea></label><label><span>Optional booby trap / chaos</span><textarea rows="2" data-world-content-field="chaos" data-content-id="${escapeHtml(item.id)}" placeholder="Trigger, effect, and how players can exploit it">${escapeHtml(item.chaos)}</textarea></label></article>`).join('')}</div>
        ${world.contents.length ? '' : '<p class="world-empty">No custom clutter yet. Generate a packed room or add one object and trap at a time.</p>'}
      </details>
      <details class="world-details"${openAttribute(1)}><summary>NPCs & residents · ${npcs.length}</summary><div class="world-card-grid">${npcs.map((token) => npcWorldCard(token, definition)).join('')}</div>${npcs.length ? '' : '<p class="world-empty">No NPCs on this map. Use the placement picker to add residents or creatures.</p>'}</details>
      <details class="world-details"${openAttribute(2)}><summary>Executable chaos hooks · ${world.hooks.filter((hook) => hook.armed && !hook.triggered).length} armed</summary><div class="world-card-grid">${world.hooks.map((hook) => `<article class="world-hook-card${hook.triggered ? ' triggered' : ''}"><div class="world-card-heading"><label><span>Chaos hook</span><input data-world-hook-field="name" data-hook-id="${escapeHtml(hook.id)}" value="${escapeHtml(hook.name)}"></label><span class="world-status ${hook.triggered ? 'triggered' : hook.armed ? 'armed' : ''}">${hook.triggered ? 'TRIGGERED' : hook.armed ? 'ARMED' : 'SAFE'}</span></div><label><span>Trigger</span><textarea rows="2" data-world-hook-field="trigger" data-hook-id="${escapeHtml(hook.id)}">${escapeHtml(hook.trigger)}</textarea></label><label><span>Effect & improvisation opportunity</span><textarea rows="3" data-world-hook-field="effect" data-hook-id="${escapeHtml(hook.id)}">${escapeHtml(hook.effect)}</textarea></label><div class="entry-actions"><button class="button primary" type="button" data-world-trigger-hook="${escapeHtml(hook.id)}"${hook.triggered || !hook.armed ? ' disabled' : ''}>Trigger chaos</button>${hook.triggered ? `<button class="button secondary" type="button" data-world-rearm-hook="${escapeHtml(hook.id)}">Rearm</button>` : ''}<button class="button quiet" type="button" data-world-remove-hook="${escapeHtml(hook.id)}">Remove</button></div></article>`).join('')}</div>${world.hooks.length ? '' : '<p class="world-empty">No chaos hooks yet. Generate prompts or add a trigger and effect of your own.</p>'}</details>
    `;
  }
  elements.worldPanel.innerHTML = `
    <div class="section-heading"><div><p class="eyebrow">DM worldbuilding · directly below the map</p><h2>${escapeHtml(definition.name)} · world & NPCs</h2></div><span class="count-badge">DM only · editable</span></div>
    ${locationSelector(definition)}
    ${body}
  `;
}

function renderLocation() {
  const definition = currentDefinition();
  if (focusedDefinition().id !== definition.id) {
    elements.locationPanel.innerHTML = `<p class="rules-note">Advanced controls follow the open map. ${escapeHtml(focusedDefinition().name)} is ready in the entry and world panels above; use its Open map button to edit these advanced rules.</p>`;
    return;
  }
  if (!definition.parent) {
    const weather = getWeather(state.campaign.weather);
    elements.locationPanel.innerHTML = `
      <p class="eyebrow">Outdoor rules</p><h2>Village conditions</h2>
      <p class="rules-note">Night · Darkness blinds · Dim light gives −5 passive Perception.</p>
      <p class="rules-note">Snow is difficult terrain · Extreme Cold DC ${weather.coldDc} · ${escapeHtml(weather.visibility)}.</p>
      <p class="rules-note">Roll a special event when entering or leaving a location. Indoor warmth removes 1 exhaustion per 10 real-time minutes.</p>
      <p class="rules-note">Select a building to generate its Chapter 2 defenses, residents, locks, and contents. Players attempt entry when they click a locked or unresolved building.</p>
    `;
    return;
  }
  const location = state.campaign.locations[definition.id];
  const stealthDc = location.residents === null ? '—' : 10 + location.residents;
  const item = definition.magicItem;
  const magic = state.campaign.magicItems[definition.id];
  const sleepers = currentRuntimeMap().tokens.filter((token) => token.kind !== 'player' && token.sleeping);
  const check = location.lastStealthCheck;
  const discovery = location.cozyDiscovery;
  const cozyRules = definition.cozyRules;
  const cozyChance = cozyRules.boostCategory === cozyCategory ? cozyRules.boostChance : cozyRules.chance;
  elements.locationPanel.innerHTML = `
    <p class="eyebrow">Advanced location rules</p><h2>Cozy, magic & residents</h2>
    <p class="rules-note">${escapeHtml(definition.rules.defense.label)} · ${escapeHtml(definition.rules.residents.label)}</p>
    <div class="location-numbers">
      <label class="compact-field">Defense DC<input type="number" min="0" max="999" data-location-field="defenseDc" value="${location.defenseDc ?? ''}" placeholder="Roll"></label>
      <label class="compact-field">Residents<input type="number" min="0" max="99" data-location-field="residents" value="${location.residents ?? ''}" placeholder="Roll"></label>
    </div>
    <p class="stealth-dc">Stealth DC <strong>${stealthDc}</strong> · 10 + residents</p>
    ${location.defenseRolls.length ? `<p class="rules-note">Defense dice: <strong>${defenseRollText(location.defenseRolls, definition.rules.defense)}</strong> = DC ${location.defenseDc}.</p>` : ''}
    ${location.stableHand ? '<p class="rules-note">Stable hand working late · The stable is brightly lit.</p>' : ''}
    ${location.lighting ? `<p class="rules-note">Stable lighting: <strong>${escapeHtml(location.lighting)}</strong>.</p>` : ''}
    ${location.guestRoomsOccupied !== null ? `<p class="rules-note">Occupied guest rooms: <strong>${location.guestRoomsOccupied}</strong> · Separate defense rolled for every tavern room.</p>` : ''}
    ${state.campaign.pursuitLevel === 0 && definition.id === 'tavern' ? `<p class="rules-note">Pursuit is 0 · ${escapeHtml(getAdventurer(state.campaign.adventurerId).name)} is in the taproom.</p>` : ''}
    <div class="cozy-discovery">
      <h3>Contents & cozy discovery</h3>
      <p class="rules-note"><strong>PDF baseline:</strong> ${escapeHtml(location.generatedInventory)}</p>
      <p class="rules-note">Discovery chances and category boosts come from Chapter 2. Special cozies use Appendix A; ordinary and shopping-list placement tables are app-defined DM aids.</p>
      <div class="location-numbers">
        <label class="compact-field">Category<select data-cozy-category>
          ${[['general', 'General'], ['food', 'Food related'], ['animal', 'Animal related']].map(([value, label]) => `<option value="${value}"${cozyCategory === value ? ' selected' : ''}>${label}</option>`).join('')}
        </select></label>
        <label class="compact-field">Result<select data-cozy-kind>
          ${[['random', 'Random'], ['special', 'Special · Appendix A'], ['ordinary', 'Ordinary'], ['shopping', 'Shopping list']].map(([value, label]) => `<option value="${value}"${cozyKind === value ? ' selected' : ''}>${label}</option>`).join('')}
        </select></label>
      </div>
      <button class="button secondary full-width" type="button" data-roll-cozy${discovery ? ' disabled' : ''}>Roll d100 contents · ${cozyChance}%</button>
      ${discovery ? `<div class="stealth-result ${discovery.success ? 'success' : 'failure'}"><strong>d100 ${discovery.roll} vs ${discovery.chance}% · ${discovery.success ? 'Contents found' : 'No extra cozy found'}</strong><span>${escapeHtml(discovery.category)} · ${escapeHtml(discovery.kind)}</span></div>` : ''}
      ${discovery?.items.map((cozy, index) => `<div class="cozy-item"><span>${escapeHtml(cozy.name)}<small>${cozy.special ? `Special cozy · Appendix A #${escapeHtml(cozy.id ?? '—')}` : cozy.shopping ? 'Shopping list · app-defined placement' : 'Ordinary cozy · app-defined table'}</small></span><button type="button" data-collect-cozy="${index}"${cozy.collected ? ' disabled' : ''}>${cozy.collected ? 'Collected' : 'Collect'}</button></div>`).join('') ?? ''}
    </div>
    <div class="magic-controls">
      <h3>Household magic</h3>
      <p class="rules-note">${escapeHtml(item.name)} · <strong>${escapeHtml(magic.status)}</strong></p>
      <p class="rules-note">Hidden from players until a goblin enters its furniture square. Take it for later or use it immediately.</p>
      <button class="button secondary full-width" type="button" data-open-magic>Open item details</button>
      <button class="button quiet full-width" type="button" data-magic-action="wild"${['revealed', 'taken'].includes(magic.status) ? '' : ' disabled'}>Let it run wild</button>
    </div>
    <div class="resident-controls">
      <h3>Sleep & stealth</h3>
      <p class="rules-note">Movement never wakes residents. Roll d20 + the selected goblin’s stealth, then decide whether to wake them.</p>
      ${check ? `<div class="stealth-result ${check.success ? 'success' : 'failure'}"><strong>${escapeHtml(check.actorName)} · d20 ${check.roll} ${check.modifier >= 0 ? '+' : ''}${check.modifier} = ${check.total} vs DC ${check.dc}</strong><span>${check.success ? 'Success' : 'Failure'} · ${escapeHtml(check.residentName)} remains asleep unless you wake them.</span></div>` : ''}
      ${sleepers.length ? sleepers.map((resident) => `<div class="resident-row"><span>${escapeHtml(resident.name)}</span><button type="button" data-stealth-resident="${escapeHtml(resident.id)}">Stealth d20</button><button type="button" data-sleep-toggle="${escapeHtml(resident.id)}">Wake</button></div>`).join('') : '<p class="rules-note">No residents are currently asleep.</p>'}
    </div>
    <label class="compact-field">Inventory<textarea data-location-field="inventory" rows="3">${escapeHtml(location.inventory)}</textarea></label>
    <label class="compact-field">DM notes<textarea data-location-field="notes" rows="3">${escapeHtml(location.notes)}</textarea></label>
  `;
}

function formatTime(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function renderCountdown() {
  const countdown = state.countdown;
  const remaining = countdownRemaining(countdown);
  const complete = remaining === 0 && !countdown.running;
  const effectText = countdown.effect === 'pursuit' ? 'Pursuit +1 on completion' : 'General purpose timer';
  elements.countdownDisplay.textContent = formatTime(remaining);
  elements.countdownState.textContent = countdown.running ? 'Running' : complete ? 'Complete' : 'Paused';
  elements.countdownState.classList.toggle('running', countdown.running);
  elements.countdownCard.classList.toggle('running', countdown.running);
  elements.countdownCard.classList.toggle('complete', complete);
  elements.countdownLabel.textContent = `${countdown.label} · ${effectText}`;
  elements.countdownToggle.textContent = countdown.running ? 'Pause countdown' : complete ? 'Restart countdown' : 'Start countdown';
  elements.countdownToggle.setAttribute('aria-pressed', String(countdown.running));
  document.querySelectorAll('[data-countdown-preset]').forEach((button) => {
    const active = Number(button.dataset.countdownPreset) === countdown.durationSeconds;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function renderTimer() {
  const running = state.timer.running;
  elements.timerDisplay.textContent = formatTime(elapsedSeconds(state.timer));
  elements.timerState.textContent = running ? 'Running' : 'Paused';
  elements.timerCard.classList.toggle('running', running);
  elements.timerToggle.textContent = running ? 'Pause' : 'Start';
  elements.timerToggle.setAttribute('aria-pressed', String(running));
}

function renderMagicDialog() {
  if (!elements.magicDialog.open) return;
  const definition = currentDefinition();
  const item = definition.magicItem;
  if (!item) {
    elements.magicDialog.close();
    return;
  }
  const progress = state.campaign.magicItems[definition.id];
  elements.magicDialogTitle.textContent = item.name;
  elements.magicDialogContent.innerHTML = `
    <p class="rules-note">${escapeHtml(item.interactionLabel)} · <strong>${escapeHtml(progress.status)}</strong></p>
    <p>${escapeHtml(progress.status === 'hidden' ? 'An ordinary-looking household object with something unusual hidden inside.' : item.result)}</p>
    ${progress.status === 'hidden' ? '<p class="rules-note">Players cannot see this marker. Move a goblin onto its square to reveal it.</p>' : ''}
    <div class="modal-actions">
      ${progress.status === 'revealed' ? '<button class="button secondary" type="button" data-magic-action="take">Take item</button><button class="button primary" type="button" data-magic-action="use">Use here</button>' : ''}
      ${progress.status === 'taken' ? '<button class="button primary" type="button" data-magic-action="use">Use item</button>' : ''}
      ${state.dmMode && ['revealed', 'taken'].includes(progress.status) ? '<button class="button quiet" type="button" data-magic-action="wild">Let it run wild</button>' : ''}
    </div>
  `;
}

function renderTokenInspector() {
  if (!elements.tokenInspector.open) return;
  const token = currentToken();
  if (!token) {
    elements.tokenInspector.close();
    return;
  }
  const hpRatio = Math.max(0, Math.min(1, token.hp / token.maxHp));
  const gubbin = token.gubbinId === null ? null : GUBBINS[Number(token.gubbinId)];
  elements.tokenInspectorContent.innerHTML = `
    <div class="selected-heading">
      <span class="roster-token ${escapeHtml(token.kind)}" style="--token-color: ${escapeHtml(token.color)}">${escapeHtml(initials(token.name))}</span>
      <div class="selected-heading-copy"><h2>${escapeHtml(token.name)}</h2><p>${escapeHtml(formatKind(token))}${token.sleeping ? ' · Sleeping' : ''}</p></div>
      <span class="selected-position">SQ ${token.x + 1}·${token.y + 1}</span>
    </div>
    <div class="hp-label-row"><span>Hit points</span><strong>${token.hp} / ${token.maxHp}</strong></div>
    <div class="hp-track inspector-hp-track" aria-label="${token.hp} of ${token.maxHp} HP"><span class="${hpRatio <= 0.25 ? 'low' : ''}" style="width: ${hpRatio * 100}%"></span></div>
    <div class="inspector-stat-grid">
      <span>AC<strong>${token.ac ?? '—'}</strong></span><span>Speed<strong>${token.speed ?? '—'} ft</strong></span>
      <span>Stealth<strong>${token.stealth >= 0 ? '+' : ''}${token.stealth ?? 0}</strong></span><span>Exhaustion<strong>${token.exhaustion}</strong></span>
    </div>
    <p class="token-ability">${escapeHtml(token.ability || 'No special abilities recorded.')}</p>
    ${gubbin ? `<p class="gubbin-note"><strong>${escapeHtml(gubbin.name)}</strong> · ${escapeHtml(gubbin.description)}</p>` : ''}
    ${state.dmMode ? `
      <div class="inspector-hp-controls" role="group" aria-label="Modify ${escapeHtml(token.name)} HP">
        ${[-5, -1, 1, 5].map((delta) => `<button type="button" data-inspector-hp-delta="${delta}" data-token-id="${escapeHtml(token.id)}"${(delta < 0 && token.hp === 0) || (delta > 0 && token.hp === token.maxHp) ? ' disabled' : ''}>${delta > 0 ? '+' : ''}${delta} HP</button>`).join('')}
      </div>
      ${token.kind !== 'player' ? `<button class="button secondary full-width" type="button" data-inspector-sleep="${escapeHtml(token.id)}">${token.sleeping ? 'Wake at DM discretion' : 'Put to sleep'}</button>` : ''}
      <p class="rules-note">These controls update the same token and health bar in the main DM dashboard.</p>
    ` : '<p class="rules-note">Stat block shared by the DM · HP controls remain DM-only.</p>'}
  `;
}

function openMagicDialog() {
  if (watchOnly || !currentDefinition().magicItem) return;
  if (!elements.magicDialog.open) elements.magicDialog.showModal();
  renderMagicDialog();
}

function openTokenInspector(tokenId) {
  if (watchOnly) return;
  const token = currentRuntimeMap().tokens.find((item) => item.id === tokenId);
  if (!isTokenVisible(token)) return;
  selectedTokenId = tokenId;
  render();
  if (!elements.tokenInspector.open) elements.tokenInspector.showModal();
  renderTokenInspector();
}

function render() {
  if (selectedTokenId && !isTokenVisible(currentToken())) selectedTokenId = null;
  renderView();
  renderLocations();
  renderMapHeader();
  renderToolbar();
  renderMap();
  renderSelected();
  renderRoster();
  renderCharacterTemplates();
  renderQuarter();
  renderCampaign();
  renderUrge();
  renderEntry();
  renderWorld();
  renderLocation();
  renderCountdown();
  renderTimer();
  renderMagicDialog();
  renderTokenInspector();
}

function commitMovement(nextState) {
  const mapId = state.currentMapId;
  const discovered = state.campaign.magicItems[mapId]?.status === 'hidden' && nextState.campaign.magicItems[mapId]?.status === 'revealed';
  const item = getMapDefinition(mapId).magicItem;
  commit(nextState, discovered ? `${item.name} discovered · Click its marker to take it or use it.` : '');
}

function moveSelectedTo(x, y) {
  const token = currentToken();
  if (!token) {
    showToast('Select a creature before choosing a square.');
    return;
  }
  if (!canMoveToken(token)) {
    showToast('Player view can only move goblins and player characters.');
    return;
  }
  try {
    commitMovement(moveToken(state, token.id, x, y));
  } catch (error) {
    showToast(error.message);
  }
}

function handleCell(x, y) {
  if (watchOnly) return;
  const definition = currentDefinition();
  const door = doorAt(definition, x, y);
  if (door && !currentRuntimeMap().doors[door.id]) {
    const lock = state.campaign.locations[state.currentMapId].roomLocks[door.id];
    if (lock && lock.unlocked !== true) {
      try {
        const next = attemptEntry(state, state.currentMapId, door.id, selectedTokenId);
        const check = next.campaign.locations[state.currentMapId].lastEntryCheck;
        commit(next, `${check.actorName} · ${door.name} entry ${check.total} vs DC ${check.dc} · ${check.success ? 'Success · Door unlocked and opened.' : 'Failure · Door remains locked.'}`);
      } catch (error) {
        showToast(error.message);
      }
    } else {
      commit(setDoor(state, door.id, true), `${door.name} opened · Its room is revealed.`);
    }
    return;
  }
  const portal = portalAt(definition, x, y);
  if (portal) {
    navigateTo(portal.target);
    return;
  }
  moveSelectedTo(x, y);
}

function paintFog(cell) {
  if (!state.dmMode || activeTool === 'move' || currentDefinition().fogMode !== 'town') return;
  const [x, y] = cell.dataset.cell.split(',').map(Number);
  const hidden = activeTool === 'fog';
  const key = cellKey(x, y);
  if (currentRuntimeMap().fog.includes(key) === hidden) return;
  try {
    state = setFogCell(state, x, y, hidden);
    persist();
    renderMap();
  } catch (error) {
    showToast(error.message);
  }
}

function interactWithHeatCondition(conditionId) {
  if (watchOnly) return;
  try {
    const next = interactHeat(state, conditionId);
    commit(next, next.campaign.heat.interactionLog[0]?.text ?? 'Heat interaction recorded.');
  } catch (error) {
    showToast(error.message);
  }
}

function interactWithMagic(action) {
  if (watchOnly) return;
  const item = currentDefinition().magicItem;
  if (!item) return;
  try {
    if (action === 'take') {
      commit(takeMagicItem(state), `${item.name} taken · Click its marker again when you are ready to use it.`);
      return;
    }
    const runWild = action === 'wild' && state.dmMode;
    const next = useMagicItem(state, runWild);
    commit(next, next.campaign.heat.interactionLog[0]?.text ?? `${item.name} activated.`);
    if (elements.magicDialog.open) elements.magicDialog.close();
  } catch (error) {
    showToast(error.message);
  }
}

function changePursuit(delta) {
  const next = adjustPursuit(state, delta);
  const started = !state.campaign.heat.chaseActive && next.campaign.heat.chaseActive;
  if (started) {
    selectedTokenId = null;
    activeTool = 'move';
  }
  commit(next, started ? 'Final pursuit triggered · The chase moves through town with all Heat conditions active.' : '');
}

function transitionQuarter() {
  const next = advanceQuarterManually(state);
  selectedTokenId = null;
  activeTool = 'move';
  if (next.campaign.quarter.completed) {
    commit(next, 'Two hours complete · Resolve the cozy heist outcome.');
    return;
  }
  const quarter = next.campaign.quarter;
  const unlockText = quarter.number === 4 ? 'Final pursuit threshold' : `Heat ${next.campaign.heat.unlocked}`;
  commit(next, `Quarter ${quarter.number} · Weather rolled: ${getWeather(next.campaign.weather).name} · ${unlockText} unlocked, not triggered.`);
}

function placeCampaignCharacter(templateId, adventurer = false) {
  try {
    const existing = currentRuntimeMap().tokens.find((token) => token.templateId === templateId);
    if (existing) {
      selectedTokenId = existing.id;
      render();
      showToast(`${existing.name} is already on this map.`);
      return;
    }
    let nextState = state;
    if (adventurer) {
      const previous = currentRuntimeMap().tokens.find((token) => ADVENTURERS.some((item) => item.id === token.templateId));
      if (previous) nextState = removeToken(nextState, previous.id);
    }
    const result = addCampaignCharacter(nextState, templateId);
    state = result.state;
    selectedTokenId = result.token.id;
    activeFilter = 'all';
    persist();
    render();
    showToast(`${result.token.name} placed on ${currentDefinition().name}.`);
  } catch (error) {
    showToast(error.message);
  }
}

if (watchOnly) {
  ['click', 'keydown', 'input', 'change', 'submit', 'pointerdown', 'contextmenu'].forEach((type) => {
    document.addEventListener(type, (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
  });
}

elements.locationList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-map-id]');
  if (button) navigateTo(button.dataset.mapId);
});

elements.backToTown.addEventListener('click', () => {
  const parent = currentDefinition().parent;
  if (parent) navigateTo(parent);
});

document.querySelector('.map-toolbar').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-tool]');
  if (!button || (!state.dmMode && button.dataset.tool !== 'move')) return;
  if (button.dataset.tool !== 'move' && currentDefinition().fogMode !== 'town') return;
  activeTool = button.dataset.tool;
  renderToolbar();
  renderMap();
});

elements.openDisplay.addEventListener('click', () => {
  const url = new URL(window.location.href);
  url.searchParams.set('display', 'player');
  const displayWindow = window.open(url.toString(), 'goblin-heist-display', 'popup,width=1280,height=720');
  if (!displayWindow) {
    showToast('Allow pop-ups to open the extended player display.');
    return;
  }
  displayWindow.focus();
});
elements.viewToggle.addEventListener('click', toggleView);
elements.playerExit.addEventListener('click', toggleView);

document.addEventListener('keydown', (event) => {
  if (watchOnly) return;
  const target = event.target;
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || target.isContentEditable) return;
  if (document.querySelector('dialog[open]')) return;
  if (event.key.toLowerCase() === 'v') {
    event.preventDefault();
    toggleView();
  } else if (event.key === 'Escape' && !state.dmMode) {
    event.preventDefault();
    toggleView();
  }
});

elements.revealAll.addEventListener('click', () => {
  try {
    commit(setAllFog(state, false), 'Every town square is revealed.');
  } catch (error) {
    showToast(error.message);
  }
});

elements.hideAll.addEventListener('click', () => {
  try {
    commit(setAllFog(state, true), 'Every town square is hidden in player view.');
  } catch (error) {
    showToast(error.message);
  }
});

elements.mapContainer.addEventListener('click', (event) => {
  if (watchOnly) return;
  const tokenElement = event.target.closest('[data-token-id]');
  if (tokenElement) {
    selectToken(tokenElement.dataset.tokenId);
    return;
  }
  const magicElement = event.target.closest('[data-magic-id]');
  if (magicElement) {
    openMagicDialog();
    return;
  }
  const heatElement = event.target.closest('[data-heat-id]');
  if (heatElement) {
    interactWithHeatCondition(heatElement.dataset.heatId);
    return;
  }
  const cell = event.target.closest('[data-cell]');
  if (!cell || activeTool !== 'move') return;
  const [x, y] = cell.dataset.cell.split(',').map(Number);
  handleCell(x, y);
});

elements.mapContainer.addEventListener('keydown', (event) => {
  if (watchOnly) return;
  const magicElement = event.target.closest('[data-magic-id]');
  if (magicElement && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    openMagicDialog();
    return;
  }
  const heatElement = event.target.closest('[data-heat-id]');
  if (heatElement && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    interactWithHeatCondition(heatElement.dataset.heatId);
    return;
  }
  const tokenElement = event.target.closest('[data-token-id]');
  if (!tokenElement) return;
  const tokenId = tokenElement.dataset.tokenId;
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    selectToken(tokenId, true);
    return;
  }
  const directions = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  const direction = directions[event.key];
  if (!direction) return;
  event.preventDefault();
  const token = currentRuntimeMap().tokens.find((item) => item.id === tokenId);
  if (!isTokenVisible(token)) return;
  selectedTokenId = tokenId;
  if (!canMoveToken(token)) {
    showToast('Player view can only move goblins and player characters.');
    render();
    return;
  }
  focusTokenAfterRender = tokenId;
  try {
    commitMovement(moveToken(state, tokenId, token.x + direction[0], token.y + direction[1]));
  } catch (error) {
    focusTokenAfterRender = null;
    showToast(error.message);
  }
});

elements.mapContainer.addEventListener('contextmenu', (event) => {
  const tokenElement = event.target.closest('[data-token-id]');
  if (!tokenElement || watchOnly) return;
  event.preventDefault();
  openTokenInspector(tokenElement.dataset.tokenId);
});

elements.tokenList.addEventListener('contextmenu', (event) => {
  const tokenElement = event.target.closest('[data-select-token]');
  if (!tokenElement || watchOnly) return;
  event.preventDefault();
  openTokenInspector(tokenElement.dataset.selectToken);
});

elements.mapContainer.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || activeTool === 'move' || !state.dmMode || currentDefinition().fogMode !== 'town') return;
  const cell = event.target.closest('[data-cell]');
  if (!cell) return;
  event.preventDefault();
  fogPainting = true;
  paintFog(cell);
});

elements.mapContainer.addEventListener('pointerover', (event) => {
  if (!fogPainting) return;
  const cell = event.target.closest('[data-cell]');
  if (cell) paintFog(cell);
});

window.addEventListener('pointerup', () => { fogPainting = false; });
window.addEventListener('pointercancel', () => { fogPainting = false; });

elements.tokenList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-select-token]');
  if (button) selectToken(button.dataset.selectToken);
});

elements.rosterFilters.addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  activeFilter = button.dataset.filter;
  renderRoster();
});

elements.selectedPanel.addEventListener('click', (event) => {
  const hpButton = event.target.closest('[data-hp-delta]');
  if (hpButton && state.dmMode) {
    try {
      commit(adjustHp(state, hpButton.dataset.tokenId, Number(hpButton.dataset.hpDelta)));
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  const exhaustionButton = event.target.closest('[data-exhaustion-delta]');
  if (exhaustionButton && state.dmMode) {
    const token = currentRuntimeMap().tokens.find((item) => item.id === exhaustionButton.dataset.tokenId);
    if (!token) return;
    try {
      commit(updateTokenDetails(state, token.id, { exhaustion: token.exhaustion + Number(exhaustionButton.dataset.exhaustionDelta) }));
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  const sleepButton = event.target.closest('[data-sleep-toggle]');
  if (sleepButton && state.dmMode) {
    const token = currentRuntimeMap().tokens.find((item) => item.id === sleepButton.dataset.sleepToggle);
    if (!token) return;
    try {
      const sleeping = !token.sleeping;
      commit(setTokenSleep(state, token.id, sleeping), `${token.name} ${sleeping ? 'is now sleeping' : 'is awake'}.`);
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  const removeButton = event.target.closest('[data-remove-token]');
  if (removeButton && state.dmMode) {
    const token = currentToken();
    try {
      selectedTokenId = null;
      commit(removeToken(state, removeButton.dataset.removeToken), `${token?.name ?? 'Creature'} removed from this map.`);
    } catch (error) {
      showToast(error.message);
    }
  }
});

elements.selectedPanel.addEventListener('change', (event) => {
  const select = event.target.closest('[data-token-gubbin]');
  if (!select || !state.dmMode) return;
  try {
    commit(updateTokenDetails(state, select.dataset.tokenGubbin, { gubbinId: select.value === '' ? null : Number(select.value) }));
  } catch (error) {
    showToast(error.message);
  }
});

elements.characterTemplates.addEventListener('click', (event) => {
  const button = event.target.closest('[data-character-id]');
  if (button && state.dmMode) placeCampaignCharacter(button.dataset.characterId);
});

elements.quarterPanel.addEventListener('click', (event) => {
  if (event.target.closest('[data-reroll-weather]')) {
    try {
      const next = rollWeather(state);
      commit(next, `Weather re-roll · d4 ${next.campaign.quarter.weatherRoll} · ${getWeather(next.campaign.weather).name}. Timer and Heat unchanged.`);
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  if (event.target.closest('[data-restart-quarter]')) {
    try {
      const next = restartQuarter(state);
      commit(next, `Quarter ${next.campaign.quarter.number} timer restarted at 30:00 · Weather and Heat preserved.`);
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  if (event.target.closest('[data-reset-quarters]')) {
    elements.quarterResetDialog.showModal();
    return;
  }
  if (event.target.closest('[data-quarter-action]')) {
    transitionQuarter();
    return;
  }
  const heatButton = event.target.closest('[data-heat-trigger]');
  if (heatButton) {
    const level = Number(heatButton.dataset.heatTrigger);
    try {
      commit(triggerHeat(state, level), `Heat ${level} triggered · Its conditions persist for the rest of the adventure.`);
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  const interaction = event.target.closest('[data-heat-interaction]');
  if (interaction) interactWithHeatCondition(interaction.dataset.heatInteraction);
});

elements.urgePanel.addEventListener('click', (event) => {
  if (event.target.closest('[data-satisfy-urge]')) {
    try {
      commit(satisfyUrge(state), 'Goblin Urge satisfied · The shared ability-check penalty is reset.');
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  if (event.target.closest('[data-miss-urge]')) {
    try {
      commit(missUrge(state), 'Urge unfulfilled · Shared ability checks suffer a cumulative −1 until satisfied.');
    } catch (error) {
      showToast(error.message);
    }
  }
});

elements.campaignPanel.addEventListener('change', (event) => {
  const field = event.target.closest('[data-campaign-field]');
  if (field) {
    try {
      commit(field.dataset.campaignField === 'weather' ? setWeather(state, field.value) : setAdventurer(state, field.value));
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  const cozyItem = event.target.closest('[data-cozy-required]');
  if (cozyItem) {
    commit(setCozyRequired(state, cozyItem.dataset.cozyRequired, cozyItem.checked));
    return;
  }
  const specialCozy = event.target.closest('[data-special-cozy]');
  if (specialCozy) {
    try {
      commit(setSpecialCozy(state, Number(specialCozy.dataset.specialCozy), specialCozy.value === '' ? null : Number(specialCozy.value)));
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  const points = event.target.closest('[data-cozy-points]');
  if (points) {
    try {
      commit(setCozyPoints(state, Number(points.value)));
    } catch (error) {
      showToast(error.message);
    }
  }
});

elements.campaignPanel.addEventListener('click', (event) => {
  const place = event.target.closest('[data-place-adventurer]');
  if (place) {
    placeCampaignCharacter(state.campaign.adventurerId, true);
    return;
  }
  if (event.target.closest('[data-trigger-final-pursuit]')) {
    selectedTokenId = null;
    activeTool = 'move';
    try {
      commit(triggerFinalPursuit(state), 'Final pursuit triggered · The chase moves through town with all Heat conditions active.');
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  if (event.target.closest('[data-resolve-pursuit]')) {
    try {
      commit(resolvePursuit(state), 'Confrontation resolved · Pursuit reduced and the town chase ended.');
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  const pursuit = event.target.closest('[data-pursuit-delta]');
  if (pursuit) {
    changePursuit(Number(pursuit.dataset.pursuitDelta));
    return;
  }
  if (event.target.closest('[data-roll-cozies]')) {
    commit(rollSpecialCozies(state), 'Three special cozies rolled.');
    return;
  }
  if (event.target.closest('[data-roll-gubbin]')) {
    const next = rollGubbin(state);
    const gubbin = GUBBINS[next.campaign.lastGubbin - 1];
    commit(next, `${gubbin.name} · ${gubbin.description}`);
    return;
  }
  const eventButton = event.target.closest('[data-roll-event]');
  if (eventButton) {
    const indoor = eventButton.dataset.rollEvent === 'indoor';
    const next = rollSpecialEvent(state, indoor);
    commit(next, `d10 roll ${next.campaign.lastEvent.roll} · ${next.campaign.lastEvent.text}`);
  }
});

function changeFocusedMap(mapId) {
  entryMapId = mapId;
  entryActorId = null;
  if (state.currentMapId !== 'town' && mapId !== state.currentMapId) navigateTo(mapId);
  else render();
}

function attemptFocusedEntry(mapId, roomId = null) {
  const actor = focusedActor();
  const next = attemptEntry(state, mapId, roomId, actor?.id ?? null);
  const check = next.campaign.locations[mapId].lastEntryCheck;
  if (!check) {
    showToast('That entry is already unlocked.');
    return;
  }
  commit(next, `${check.actorName} · ${roomId ?? 'external entry'} · ${check.total} vs DC ${check.dc} · ${check.success ? 'Success · Unlocked.' : 'Failure · Still locked.'}`);
}

elements.entryPanel.addEventListener('change', (event) => {
  if (watchOnly || !state.dmMode) return;
  const mapSelect = event.target.closest('[data-entry-map]');
  if (mapSelect) {
    changeFocusedMap(mapSelect.value);
    return;
  }
  const actorSelect = event.target.closest('[data-entry-actor]');
  if (actorSelect) {
    entryActorId = actorSelect.value;
    selectedTokenId = actorSelect.value;
    render();
  }
});

elements.entryPanel.addEventListener('click', (event) => {
  if (watchOnly || !state.dmMode) return;
  const mapId = focusedDefinition().id;
  try {
    const openMap = event.target.closest('[data-entry-open-map]');
    if (openMap) {
      navigateTo(openMap.dataset.entryOpenMap);
      return;
    }
    if (event.target.closest('[data-entry-roll-location]')) {
      const next = rollLocation(state, mapId);
      const location = next.campaign.locations[mapId];
      commit(next, `${focusedDefinition().name} · Defense DC ${location.defenseDc} · ${location.residents} residents · ${lockText(location.unlocked)}.`);
      return;
    }
    const attempt = event.target.closest('[data-entry-attempt]');
    if (attempt) {
      attemptFocusedEntry(mapId);
      return;
    }
    const override = event.target.closest('[data-entry-override]');
    if (override) {
      const unlocked = override.dataset.value === '' ? null : override.dataset.value === 'true';
      commit(updateLocation(state, mapId, { unlocked }), `${focusedDefinition().name} external entry marked ${lockText(unlocked).toLowerCase()} by the DM.`);
      return;
    }
    const roomAttempt = event.target.closest('[data-entry-room-attempt]');
    if (roomAttempt) {
      attemptFocusedEntry(mapId, roomAttempt.dataset.entryRoomAttempt);
      return;
    }
    const roomOverride = event.target.closest('[data-entry-room-override]');
    if (roomOverride) {
      const roomId = roomOverride.dataset.entryRoomOverride;
      const unlocked = roomOverride.dataset.value === '' ? null : roomOverride.dataset.value === 'true';
      commit(setRoomLock(state, roomId, unlocked, undefined, mapId), `${roomId} marked ${lockText(unlocked).toLowerCase()} by the DM.`);
      return;
    }
    const roomDoor = event.target.closest('[data-entry-room-door]');
    if (roomDoor) {
      const roomId = roomDoor.dataset.entryRoomDoor;
      const open = !state.maps[mapId].doors[roomId];
      commit(setDoor(state, roomId, open, mapId), `${roomId} ${open ? 'opened' : 'closed'}.`);
      return;
    }
    if (event.target.closest('[data-entry-reset-location]')) {
      commit(resetLocationGeneration(state, mapId), `${focusedDefinition().name} generated rolls reset · World prompts and collected loot preserved.`);
    }
  } catch (error) {
    showToast(error.message);
  }
});

elements.worldPanel.addEventListener('change', (event) => {
  if (watchOnly || !state.dmMode) return;
  const mapSelect = event.target.closest('[data-entry-map]');
  if (mapSelect) {
    changeFocusedMap(mapSelect.value);
    return;
  }
  const mapId = focusedDefinition().id;
  const location = state.campaign.locations[mapId];
  try {
    const description = event.target.closest('[data-world-field]');
    if (description && location) {
      commit(updateLocationWorld(state, mapId, { description: description.value }));
      return;
    }
    const contentField = event.target.closest('[data-world-content-field]');
    if (contentField && location) {
      const contents = location.world.contents.map((item) => item.id === contentField.dataset.contentId ? { ...item, [contentField.dataset.worldContentField]: contentField.value } : item);
      commit(updateLocationWorld(state, mapId, { contents }));
      return;
    }
    const hookField = event.target.closest('[data-world-hook-field]');
    if (hookField && location) {
      const hooks = location.world.hooks.map((item) => item.id === hookField.dataset.hookId ? { ...item, [hookField.dataset.worldHookField]: hookField.value } : item);
      commit(updateLocationWorld(state, mapId, { hooks }));
      return;
    }
    const npcNotes = event.target.closest('[data-npc-notes]');
    if (npcNotes) commit(updateTokenDetails(state, npcNotes.dataset.npcNotes, { notes: npcNotes.value }, mapId));
  } catch (error) {
    showToast(error.message);
  }
});

elements.worldPanel.addEventListener('click', (event) => {
  if (watchOnly || !state.dmMode) return;
  try {
    const selectMap = event.target.closest('[data-world-select-map]');
    if (selectMap) {
      entryMapId = selectMap.dataset.worldSelectMap;
      entryActorId = null;
      render();
      return;
    }
    const openMap = event.target.closest('[data-world-open-map]');
    if (openMap) {
      navigateTo(openMap.dataset.worldOpenMap);
      return;
    }
    const mapId = focusedDefinition().id;
    const location = state.campaign.locations[mapId];
    if (event.target.closest('[data-world-generate]')) {
      const next = generateLocationWorld(state, mapId);
      commit(next, `${focusedDefinition().name} · ${next.campaign.locations[mapId].world.contents.length} contents and ${next.campaign.locations[mapId].world.hooks.length} chaos hooks · Empty NPC notes filled.`);
      return;
    }
    if (event.target.closest('[data-world-add-content]')) {
      commit(addLocationContent(state, mapId), 'New clutter added · Edit its detail, room, and optional trap.');
      return;
    }
    if (event.target.closest('[data-world-add-hook]')) {
      commit(addLocationHook(state, mapId), 'New chaos hook added · Add a trigger and effect, then arm it when ready.');
      return;
    }
    const removeContent = event.target.closest('[data-world-remove-content]');
    if (removeContent && location) {
      commit(updateLocationWorld(state, mapId, { contents: location.world.contents.filter((item) => item.id !== removeContent.dataset.worldRemoveContent) }), 'Clutter removed.');
      return;
    }
    const removeHook = event.target.closest('[data-world-remove-hook]');
    if (removeHook && location) {
      commit(updateLocationWorld(state, mapId, { hooks: location.world.hooks.filter((item) => item.id !== removeHook.dataset.worldRemoveHook) }), 'Chaos hook removed.');
      return;
    }
    const trigger = event.target.closest('[data-world-trigger-hook]');
    if (trigger) {
      const next = triggerLocationHook(state, mapId, trigger.dataset.worldTriggerHook);
      commit(next, next.campaign.heat.interactionLog[0]?.text ?? 'Chaos triggered.');
      return;
    }
    const rearm = event.target.closest('[data-world-rearm-hook]');
    if (rearm && location) {
      const hooks = location.world.hooks.map((item) => item.id === rearm.dataset.worldRearmHook ? { ...item, armed: true, triggered: false } : item);
      commit(updateLocationWorld(state, mapId, { hooks }), 'Chaos hook rearmed.');
    }
  } catch (error) {
    showToast(error.message);
  }
});

elements.locationPanel.addEventListener('change', (event) => {
  if (watchOnly) return;
  const category = event.target.closest('[data-cozy-category]');
  if (category) {
    cozyCategory = category.value;
    renderLocation();
    return;
  }
  const kind = event.target.closest('[data-cozy-kind]');
  if (kind) {
    cozyKind = kind.value;
    renderLocation();
    return;
  }
  const field = event.target.closest('[data-location-field]');
  if (!field || !currentDefinition().parent) return;
  const name = field.dataset.locationField;
  let value = field.value;
  if (name === 'defenseDc' || name === 'residents') value = value === '' ? null : Number(value);
  try {
    commit(updateLocation(state, state.currentMapId, { [name]: value }));
  } catch (error) {
    showToast(error.message);
  }
});

elements.locationPanel.addEventListener('click', (event) => {
  if (watchOnly) return;
  if (event.target.closest('[data-roll-cozy]')) {
    try {
      const next = rollCozyDiscovery(state, state.currentMapId, { category: cozyCategory, kind: cozyKind });
      const discovery = next.campaign.locations[state.currentMapId].cozyDiscovery;
      commit(next, `Cozy discovery · d100 ${discovery.roll} vs ${discovery.chance}% · ${discovery.success ? discovery.items.map((item) => item.name).join(', ') : 'No extra cozy found'}.`);
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  const collectButton = event.target.closest('[data-collect-cozy]');
  if (collectButton) {
    try {
      const next = collectCozy(state, state.currentMapId, Number(collectButton.dataset.collectCozy));
      const discovery = next.campaign.locations[state.currentMapId].cozyDiscovery;
      const item = discovery.items[Number(collectButton.dataset.collectCozy)];
      commit(next, `${item.name} collected · Added to the shared campaign inventory.`);
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  if (event.target.closest('[data-open-magic]')) {
    openMagicDialog();
    return;
  }
  const magicButton = event.target.closest('[data-magic-action]');
  if (magicButton) {
    interactWithMagic(magicButton.dataset.magicAction);
    return;
  }
  const stealthButton = event.target.closest('[data-stealth-resident]');
  if (stealthButton) {
    try {
      const selected = currentToken();
      const next = rollStealthCheck(state, stealthButton.dataset.stealthResident, selected?.kind === 'player' ? selected.id : null);
      const check = next.campaign.locations[state.currentMapId].lastStealthCheck;
      commit(next, `${check.actorName} · stealth ${check.total} vs DC ${check.dc} · ${check.success ? 'Success' : 'Failure'} · ${check.residentName} remains asleep unless you wake them.`);
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  const sleepButton = event.target.closest('[data-sleep-toggle]');
  if (sleepButton) {
    const resident = currentRuntimeMap().tokens.find((token) => token.id === sleepButton.dataset.sleepToggle);
    if (!resident) return;
    try {
      commit(setTokenSleep(state, resident.id, false), `${resident.name} woken at DM discretion · Movement and stealth rolls never wake residents automatically.`);
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
});

document.querySelector('.countdown-presets').addEventListener('click', (event) => {
  const button = event.target.closest('[data-countdown-preset]');
  if (!button) return;
  try {
    commit(setCountdownPreset(state, Number(button.dataset.countdownPreset)));
  } catch (error) {
    showToast(error.message);
  }
});

elements.countdownToggle.addEventListener('click', () => {
  state = state.countdown.running ? pauseCountdown(state) : startCountdown(state);
  persist();
  renderCountdown();
});

elements.countdownReset.addEventListener('click', () => {
  state = resetCountdown(state);
  persist();
  renderCountdown();
  showToast('Countdown reset.');
});

elements.timerToggle.addEventListener('click', () => {
  state = state.timer.running ? pauseTimer(state) : startTimer(state);
  persist();
  renderTimer();
});

elements.timerReset.addEventListener('click', () => {
  state = resetTimer(state);
  persist();
  renderTimer();
  showToast('Session timer reset.');
});

elements.addTokenOpen.addEventListener('click', () => {
  if (!state.dmMode) return;
  elements.addTokenForm.reset();
  elements.addTokenError.textContent = '';
  elements.addTokenDialog.showModal();
  elements.tokenName.focus();
});

elements.addTokenClose.addEventListener('click', () => elements.addTokenDialog.close());
elements.addTokenCancel.addEventListener('click', () => elements.addTokenDialog.close());

elements.addTokenForm.addEventListener('submit', (event) => {
  event.preventDefault();
  try {
    const result = addToken(state, { name: elements.tokenName.value, kind: elements.tokenKind.value, maxHp: Number(elements.tokenHp.value) });
    state = result.state;
    selectedTokenId = result.token.id;
    activeFilter = 'all';
    persist();
    elements.addTokenDialog.close();
    render();
    showToast(`${result.token.name} added to ${currentDefinition().name}.`);
  } catch (error) {
    elements.addTokenError.textContent = error.message;
  }
});

elements.quarterResetCancel.addEventListener('click', () => elements.quarterResetDialog.close());
elements.quarterResetConfirm.addEventListener('click', () => {
  selectedTokenId = null;
  activeTool = 'move';
  elements.quarterResetDialog.close();
  commit(resetQuarters(state), 'Quarters reset to Quarter 1 · Weather, Heat, pursuit, and Urges cleared · Maps and cozy progress preserved.');
});

elements.magicDialogClose.addEventListener('click', () => elements.magicDialog.close());
elements.magicDialogContent.addEventListener('click', (event) => {
  const button = event.target.closest('[data-magic-action]');
  if (button) interactWithMagic(button.dataset.magicAction);
});
elements.magicDialog.addEventListener('click', (event) => {
  if (event.target === elements.magicDialog) elements.magicDialog.close();
});
elements.tokenInspectorClose.addEventListener('click', () => elements.tokenInspector.close());
elements.tokenInspectorContent.addEventListener('click', (event) => {
  const hpButton = event.target.closest('[data-inspector-hp-delta]');
  if (hpButton && state.dmMode && !watchOnly) {
    try {
      commit(adjustHp(state, hpButton.dataset.tokenId, Number(hpButton.dataset.inspectorHpDelta)));
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  const sleepButton = event.target.closest('[data-inspector-sleep]');
  if (sleepButton && state.dmMode && !watchOnly) {
    const token = currentRuntimeMap().tokens.find((item) => item.id === sleepButton.dataset.inspectorSleep);
    if (!token) return;
    try {
      const sleeping = !token.sleeping;
      commit(setTokenSleep(state, token.id, sleeping), `${token.name} ${sleeping ? 'is now sleeping' : 'woken at DM discretion'}.`);
    } catch (error) {
      showToast(error.message);
    }
  }
});
elements.tokenInspector.addEventListener('click', (event) => {
  if (event.target === elements.tokenInspector) elements.tokenInspector.close();
});

elements.resetSession.addEventListener('click', () => elements.resetDialog.showModal());
elements.resetCancel.addEventListener('click', () => elements.resetDialog.close());
elements.resetConfirm.addEventListener('click', () => {
  state = createInitialState();
  selectedTokenId = null;
  activeTool = 'move';
  activeFilter = 'all';
  persist();
  elements.resetDialog.close();
  render();
  showToast('The original Little Humbleton campaign has been restored.');
});

[elements.addTokenDialog, elements.resetDialog, elements.quarterResetDialog].forEach((dialog) => {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
});

setInterval(() => {
  if (watchOnly) {
    renderClocks();
    return;
  }
  const now = Date.now();
  const previousQuarter = state.campaign.quarter.number;
  const previousWeatherRoll = state.campaign.quarter.weatherRoll;
  const previousCompleted = state.campaign.quarter.completed;
  const previousUrgeRoll = state.campaign.urge.current?.roll ?? null;
  const previousUrgeSchedule = state.campaign.urge.nextRollAt;
  const countdownEffect = state.countdown.effect;
  let next = advanceQuarters(state, now, Math.random);
  next = advanceUrge(next, now, Math.random);
  next = advanceCountdown(next, now);
  if (next !== state) {
    const quarterChanged = next.campaign.quarter.number !== previousQuarter
      || next.campaign.quarter.weatherRoll !== previousWeatherRoll
      || next.campaign.quarter.completed !== previousCompleted;
    const urgeChanged = (next.campaign.urge.current?.roll ?? null) !== previousUrgeRoll
      || next.campaign.urge.nextRollAt !== previousUrgeSchedule;
    const chaseStarted = !state.campaign.heat.chaseActive && next.campaign.heat.chaseActive;
    state = next;
    if (chaseStarted) {
      selectedTokenId = null;
      activeTool = 'move';
    }
    persist();
    render();
    if (quarterChanged) {
      showToast(state.campaign.quarter.completed
        ? 'Two hours complete · Resolve the cozy heist outcome.'
        : `Quarter ${state.campaign.quarter.number} · Weather rolled: ${getWeather(state.campaign.weather).name} · Thresholds unlocked, not triggered.`);
    } else if (urgeChanged && state.campaign.urge.current) {
      const urge = GOBLIN_URGES[state.campaign.urge.current.roll - 1];
      showToast(`Goblin Urge · d6 ${state.campaign.urge.current.roll} ${urge.name} · ${urge.text}`);
    } else if (chaseStarted) {
      showToast('Final pursuit triggered · The chase stays in town with all Heat conditions active.');
    } else {
      showToast(countdownEffect === 'pursuit' ? '30 minutes elapsed · Pursuit increased by 1.' : 'Countdown complete.');
    }
  } else {
    renderClocks();
  }
}, 1000);

render();
updateSaveStatus();
if (watchOnly) displaySync.request();
else displaySync.broadcast();
