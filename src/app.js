import {
  ADVENTURERS,
  GOBLINS,
  GOBLIN_URGES,
  GUBBINS,
  HEAT_CONDITIONS,
  LOCATION_COZIES,
  LOCATION_WORLD_DESCRIPTIONS,
  MAPS,
  MAP_DIMENSIONS,
  PDF_CREATURES,
  REQUIRED_COZIES,
  ROOM_WORLD_DESCRIPTIONS,
  SANTA,
  SPECIAL_COZIES,
  WAKE_CHECK_MODIFIER,
  WEAPON_CATEGORIES,
  WEATHER,
  getAdventurer,
  getMapDefinition,
  getWeaponCategory,
  getWeather,
} from './data.js';
import { renderRoomArt } from './room-images.js';
import { DISPLAY_CHANNEL_NAME, createDisplayBridge, readDisplayEnvelope } from './display-sync.js';
import {
  addCampaignCharacter,
  addToken,
  adjustHeatScale,
  adjustHp,
  adjustPursuit,
  attemptEntry,
  advanceQuarterManually,
  advanceQuarters,
  advanceUrge,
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
  resetQuarters,
  restartQuarter,
  rollCozyDiscovery,
  rollGubbin,
  rollLocation,
  rollSpecialCozies,
  rollStealthCheck,
  rollSpecialEvent,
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
  setSpecialCozy,
  setTokenSleep,
  setWeather,
  satisfyUrge,
  streamlinedCozyProgress,
  triggerFinalPursuit,
  urgeNextRemaining,
  updateLocationWorld,
  updateTokenDetails,
} from './model.js';

const STORAGE_KEY = 'goblin-heist-vtt:v9';
const VIEW_MODE_KEY = 'goblin-heist-vtt:view-mode';
const LEGACY_STORAGE_KEYS = ['goblin-heist-vtt:v8', 'goblin-heist-vtt:v7', 'goblin-heist-vtt:v6', 'goblin-heist-vtt:v5', 'goblin-heist-vtt:v4', 'goblin-heist-vtt:v3', 'goblin-heist-vtt:v2', 'goblin-heist-vtt:v1'];
const watchOnly = new URLSearchParams(window.location.search).get('display') === 'player';
const sender = globalThis.crypto?.randomUUID?.() ?? `tab-${Math.random().toString(36).slice(2)}`;
const elements = {
  saveStatus: document.querySelector('#save-status'),
  viewModeToggle: document.querySelector('#view-mode-toggle'),
  quickStartOpen: document.querySelector('#quick-start-open'),
  quickStartDialog: document.querySelector('#quick-start-dialog'),
  quickStartClose: document.querySelector('#quick-start-close'),
  weaponGuideContent: document.querySelector('#weapon-guide-content'),
  openDisplay: document.querySelector('#open-display'),
  viewToggle: document.querySelector('#view-toggle'),
  viewToggleLabel: document.querySelector('#view-toggle-label'),
  playerExit: document.querySelector('#player-exit'),
  locationList: document.querySelector('#location-list'),
  quarterPanel: document.querySelector('#quarter-panel'),
  pursuitPanel: document.querySelector('#pursuit-panel'),
  heatPanel: document.querySelector('#heat-panel'),
  campaignPanel: document.querySelector('#campaign-panel'),
  urgePanel: document.querySelector('#urge-panel'),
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
  resetEverything: document.querySelector('#reset-everything'),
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
let worldEditing = false;
let magicDialogMapId = null;
let entryMapId = 'town';
let entryActorId = null;
let entryRollTarget = 'external';
let entryRollValue = '';
let fogPainting = false;
let focusTokenAfterRender = null;
let toastTimeout = null;

function hasSavedCampaign() {
  return Boolean(localStorage.getItem(STORAGE_KEY) ?? LEGACY_STORAGE_KEYS.map((key) => localStorage.getItem(key)).find(Boolean));
}

function loadViewMode() {
  if (watchOnly) return 'full';
  try {
    const preference = localStorage.getItem(VIEW_MODE_KEY);
    if (preference === 'streamlined' || preference === 'full') return preference;
    const mode = hasSavedCampaign() ? 'full' : 'streamlined';
    localStorage.setItem(VIEW_MODE_KEY, mode);
    return mode;
  } catch {
    return 'full';
  }
}

let viewMode = loadViewMode();
let manualUrgeRoll = null;
let attackTargetId = null;
let lastAttackResult = null;

function streamlinedView() {
  return viewMode === 'streamlined';
}

function newGameState() {
  const initial = createInitialState();
  return streamlinedView() ? setScoringMode(initial, 'streamlined') : initial;
}

function loadState() {
  let saved = null;
  try {
    const displayEnvelope = watchOnly ? readDisplayEnvelope(localStorage) : null;
    saved = displayEnvelope
      ? JSON.stringify(displayEnvelope.state)
      : localStorage.getItem(STORAGE_KEY) ?? LEGACY_STORAGE_KEYS.map((key) => localStorage.getItem(key)).find(Boolean);
  } catch {
    storageFailed = true;
    return newGameState();
  }
  if (!saved) return newGameState();
  try {
    return normalizeState(JSON.parse(saved));
  } catch {
    return newGameState();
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

function handleAttackButton(event) {
  const button = event.target.closest('[data-inspector-attack]');
  if (!button) return false;
  if (watchOnly || !state.dmMode) return true;
  try {
    const { state: nextState, result } = rollWeaponAttack(state, button.dataset.inspectorAttack, attackTargetId, Math.random);
    lastAttackResult = result;
    const damageMessage = result.damage > 0 ? `${result.damage} nonlethal damage · ${result.hpLost} HP applied` : 'no HP damage';
    const message = result.hit
      ? `${result.attackerName} hits ${result.targetName} · ${result.attackTotal} vs AC ${result.targetAc} · ${damageMessage}.`
      : `${result.attackerName} misses ${result.targetName} · ${result.attackTotal} vs AC ${result.targetAc}.`;
    if (nextState === state) {
      render();
      showToast(message);
    } else {
      commit(nextState, message);
    }
  } catch (error) {
    showToast(error.message);
  }
  return true;
}

function handleOutcomeButton(event) {
  const button = event.target.closest('[data-inspector-outcome]');
  if (!button) return false;
  if (watchOnly || !state.dmMode) return true;
  const token = currentRuntimeMap().tokens.find((item) => item.id === button.dataset.tokenId);
  if (!token) return true;
  const outcome = button.dataset.inspectorOutcome;
  try {
    commit(setCombatOutcome(state, token.id, outcome), `${token.name} · 0 HP ${outcome === 'ko' ? 'K/O' : 'fled'} · DM discretion · nonlethal.`);
  } catch (error) {
    showToast(error.message);
  }
  return true;
}

function handleAttackChange(event) {
  const target = event.target.closest('[data-inspector-target]');
  if (target) {
    if (watchOnly || !state.dmMode) return true;
    attackTargetId = target.value;
    lastAttackResult = null;
    render();
    return true;
  }
  const category = event.target.closest('[data-inspector-weapon-category]');
  if (category) {
    if (watchOnly || !state.dmMode) return true;
    lastAttackResult = null;
    try {
      commit(updateTokenDetails(state, category.dataset.inspectorWeaponCategory, { weaponId: category.value }));
    } catch (error) {
      showToast(error.message);
    }
    return true;
  }
  const name = event.target.closest('[data-inspector-weapon-name]');
  if (name) {
    if (watchOnly || !state.dmMode) return true;
    lastAttackResult = null;
    try {
      commit(updateTokenDetails(state, name.dataset.inspectorWeaponName, { weaponName: name.value }));
    } catch (error) {
      showToast(error.message);
    }
    return true;
  }
  return false;
}

function navigateTo(mapId) {
  if (watchOnly) return;
  entryMapId = mapId;
  entryActorId = null;
  entryRollTarget = 'external';
  entryRollValue = '';
  try {
    const definition = getMapDefinition(mapId);
    if (!state.dmMode && definition.parent && mapId !== state.currentMapId && state.campaign.locations[mapId]?.unlocked !== true) {
      const next = attemptEntry(state, mapId, null, selectedTokenId);
      const check = next.campaign.locations[mapId].lastEntryCheck;
      if (next.campaign.locations[mapId].unlocked === true) {
        selectedTokenId = null;
        activeTool = 'move';
        commit(navigate(next, mapId), `${check.actorName} · entry ${check.total} vs DC ${check.dc} · Success · The building is unlocked.`);
      } else {
        commit(next, `${check.actorName} · entry ${check.total} vs DC ${check.dc} · Failure · The building remains locked.`);
      }
      return;
    }
    selectedTokenId = null;
    activeTool = 'move';
    commit(navigate(state, mapId));
  } catch (error) {
    showToast(error.message);
  }
}

function selectToken(tokenId, focusMap = false) {
  if (watchOnly) return;
  const token = currentRuntimeMap().tokens.find((item) => item.id === tokenId);
  if (!isTokenVisible(token) || (!state.dmMode && token.kind !== 'player')) return;
  if (selectedTokenId !== tokenId) {
    attackTargetId = null;
    lastAttackResult = null;
  }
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
  document.body.classList.toggle('streamlined-mode', streamlinedView());
  document.body.classList.toggle('full-mode', !streamlinedView());
  elements.viewModeToggle.textContent = streamlinedView() ? 'Mode: Streamlined' : 'Mode: Full';
  elements.viewModeToggle.title = streamlinedView() ? 'Switch to Full Mode for every DM tool' : 'Switch to Streamlined Mode for less bookkeeping';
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

const HEAT_MAP_DESCRIPTIONS = {
  1: 'Heat 1 changes the map: warm windows, watching residents, dogs, and snowball fights now fill the streets.',
  2: 'Heat 2 changes the map: floodlights, barricades, tripwires, patrols, and snow forts now cover town; Heat 1 remains.',
  3: 'Heat 3 changes the map: artillery, searchlights, heavy barricades, reindeer, fireworks, and crowds now overrun town; earlier Heat remains.',
};

function renderMapHeader() {
  const definition = currentDefinition();
  const parent = definition.parent ? getMapDefinition(definition.parent) : null;
  elements.breadcrumb.textContent = parent ? `${parent.name} / ${definition.subtitle}` : `${definition.name} / ${definition.subtitle}`;
  elements.mapTitle.textContent = definition.name;
  const heatDescription = definition.fogMode === 'town' ? HEAT_MAP_DESCRIPTIONS[state.campaign.heat.triggered] ?? '' : '';
  const pursuitDescription = state.campaign.heat.chaseActive ? `FINAL PURSUIT · Heat ${state.campaign.heat.triggered} terrain remains active · ` : '';
  elements.mapDescription.textContent = `${pursuitDescription}${definition.description}${heatDescription ? ` ${heatDescription}` : ''}`;
  document.querySelector('#map-module-guide').textContent = state.campaign.heat.chaseActive
    ? 'Run the chase through town. Use the visible Heat terrain and click its markers when the goblins improvise.'
    : parent
      ? 'Click doors and exits, move goblins onto furniture to find magic, and right-click any creature to track combat HP.'
      : 'Select a goblin and click a square to move. Right-click any creature for combat; click a building to enter or a Heat marker to improvise.';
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
    elements.mapHint.textContent = 'Click doors and found magic · Right-click creatures for stat blocks and HP controls.';
  } else if (token) {
    elements.mapHint.textContent = `${token.name} selected · Choose an open square or select a building to enter.`;
  } else if (definition.fogMode === 'town' && state.campaign.heat.triggered > 0) {
    elements.mapHint.textContent = `Heat ${state.campaign.heat.triggered} terrain is visible · Click a condition marker to improvise · Right-click creatures for combat.`;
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

function heatPerson(x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><circle class="heat-art-fill" cx="0" cy="-5" r="2.4"/><path class="heat-art-stroke" d="M0-2V5M-4 1L0-1L4 1M0 5L-3 10M0 5L3 10"/></g>`;
}

function heatConditionArt(conditionId) {
  switch (conditionId) {
    case 'christmas-lights':
      return '<circle class="heat-art-glow" r="19"/><path class="heat-art-stroke" d="M-18-10Q0 1 18-10M-18-10V12M18-10V12"/><circle class="heat-art-light" cx="-12" cy="-5" r="2.5"/><circle class="heat-art-accent" cx="-4" cy="-2" r="2.5"/><circle class="heat-art-light" cx="4" cy="-2" r="2.5"/><circle class="heat-art-accent" cx="12" cy="-5" r="2.5"/>';
    case 'residents-watch':
      return '<rect class="heat-art-dark" x="-15" y="-13" width="30" height="26" rx="2"/><rect class="heat-art-light" x="-11" y="-9" width="22" height="16" rx="1"/><path class="heat-art-stroke" d="M0-9V7M-11-1H11"/><circle class="heat-art-dark" cx="-5" cy="-2" r="1.5"/><circle class="heat-art-dark" cx="5" cy="-2" r="1.5"/>';
    case 'dogs':
      return '<path class="heat-art-fill" d="M-14 2L-9-5H2L8-1L14-4L12 3L6 5L5 11H2L1 5H-6L-8 11H-11L-10 4Z"/><path class="heat-art-stroke" d="M-12-3Q-20-8-16-12"/><circle class="heat-art-light" cx="9" cy="0" r="1.2"/>';
    case 'snowball-children':
      return `${heatPerson(-8, 2, 0.75)}${heatPerson(8, 2, 0.75)}<path class="heat-art-stroke" stroke-dasharray="2 2" d="M-5-8Q0-16 7-8"/><circle class="heat-art-light" cx="-4" cy="-9" r="2.4"/><circle class="heat-art-light" cx="7" cy="-9" r="2.4"/><circle class="heat-art-light" cx="1" cy="-14" r="2"/>`;
    case 'spud-guns':
      return '<path class="heat-art-stroke" d="M-16 10L13-9M-10 13L17-5"/><path class="heat-art-fill" d="M10-11L18-13L16-5Z M13-7L20-8L18-1Z"/><circle class="heat-art-accent" cx="-13" cy="7" r="3"/><circle class="heat-art-accent" cx="-7" cy="10" r="3"/>';
    case 'floodlights':
      return '<path class="heat-art-beam" d="M-7-7L22-17V17L-7 7Z"/><rect class="heat-art-dark" x="-13" y="-10" width="8" height="20" rx="2"/><circle class="heat-art-light" cx="-5" cy="0" r="4"/><path class="heat-art-stroke" d="M-12 11L-16 18M-5 11L-1 18"/>';
    case 'barricades':
      return '<rect class="heat-art-dark" x="-19" y="-6" width="38" height="12" rx="2"/><path class="heat-art-stroke" d="M-16-10L16 10M-16 10L16-10M-18-13V13M18-13V13"/>';
    case 'tripwires':
      return '<path class="heat-art-stroke" stroke-dasharray="3 2" d="M-20-9Q0 3 20-9M-20 9Q0-3 20 9"/><path class="heat-art-fill" d="M-3-1H3L5 5H-5Z"/><circle class="heat-art-light" cx="0" cy="8" r="2.3"/>';
    case 'patrols':
      return `<path class="heat-art-stroke" stroke-dasharray="3 2" d="M-18 12Q0-20 18 12"/>${heatPerson(-10, 2, 0.7)}${heatPerson(0, -4, 0.7)}${heatPerson(10, 2, 0.7)}`;
    case 'snow-forts':
      return '<path class="heat-art-light" d="M-18 12V-2H-12V-8H-4V-2H4V-8H12V-2H18V12Z"/><path class="heat-art-stroke" d="M-18 3H18M-12-2V3M-4-2V3M4-2V3M12-2V3M-8 12V6H8V12"/>';
    case 'potato-artillery':
      return '<circle class="heat-art-dark" cx="-8" cy="8" r="5"/><circle class="heat-art-dark" cx="8" cy="8" r="5"/><path class="heat-art-stroke" d="M-12 4L14-10M-8 8H8"/><path class="heat-art-fill" d="M10-12L19-14L16-5Z"/><circle class="heat-art-accent" cx="-14" cy="-8" r="3"/>';
    case 'searchlights':
      return '<path class="heat-art-beam" d="M-7 8L-20-26H20L7 8Z"/><rect class="heat-art-dark" x="-11" y="6" width="22" height="8" rx="2"/><circle class="heat-art-light" cx="0" cy="6" r="4"/><path class="heat-art-stroke" d="M-14 17H14"/>';
    case 'heavy-barricades':
      return '<rect class="heat-art-dark" x="-22" y="-10" width="44" height="20" rx="2"/><path class="heat-art-stroke" d="M-20-14L20 14M-20 14L20-14M-22-16V16M0-16V16M22-16V16"/><circle class="heat-art-accent" cx="-15" cy="0" r="2"/><circle class="heat-art-accent" cx="15" cy="0" r="2"/>';
    case 'reindeer':
      return '<path class="heat-art-fill" d="M-14 4L-8-4H6L12 0L16-6L14 4L8 6L6 14H2L1 6H-7L-9 14H-13L-11 4Z"/><path class="heat-art-stroke" d="M12-5L10-12M10-12L6-16M10-12L14-16M14-6L16-13M16-13L20-16M16-13L13-18"/><circle class="heat-art-light" cx="13" cy="-1" r="1.2"/>';
    case 'fireworks':
      return '<circle class="heat-art-glow" r="19"/><path class="heat-art-stroke" d="M0-18V18M-18 0H18M-13-13L13 13M-13 13L13-13"/><circle class="heat-art-light" r="3"/><circle class="heat-art-smoke" cx="-14" cy="12" r="5"/><circle class="heat-art-smoke" cx="13" cy="-12" r="4"/>';
    case 'crowds':
      return `${heatPerson(-12, 3, 0.65)}${heatPerson(-5, -5, 0.65)}${heatPerson(3, 3, 0.65)}${heatPerson(11, -4, 0.65)}${heatPerson(13, 8, 0.65)}`;
    default:
      return '<circle class="heat-art-glow" r="17"/><path class="heat-art-stroke" d="M-12 0H12M0-12V12"/>';
  }
}

function renderHeatTerrain(definition, grid) {
  if (definition.fogMode !== 'town' || state.campaign.heat.triggered === 0) return '';
  const triggered = state.campaign.heat.triggered;
  const conditions = HEAT_CONDITIONS.filter((condition) => condition.level <= triggered);
  return `<rect class="heat-ambience heat-ambience-${triggered}" x="0" y="0" width="${MAP_DIMENSIONS.width}" height="${MAP_DIMENSIONS.height}"/>${conditions.flatMap((condition) => condition.positions.map(([x, y]) => {
    const centerX = (x + 0.5) * grid.cellSize;
    const centerY = (y + 0.5) * grid.cellSize;
    return `<g class="heat-terrain heat-terrain-${condition.level} heat-art-${escapeHtml(condition.id)}" data-heat-terrain="${escapeHtml(condition.id)}" data-heat-level="${condition.level}" transform="translate(${centerX} ${centerY}) scale(${grid.cellSize / 40})"><title>${escapeHtml(condition.name)} · ${escapeHtml(condition.description)}</title>${heatConditionArt(condition.id)}</g>`;
  })).join('')}`;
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
  if (!state.dmMode && progress.status === 'hidden') return '';
  const key = cellKey(item.x, item.y);
  if (!state.dmMode && currentRuntimeMap().fog.includes(key)) return '';
  const centerX = (item.x + 0.5) * grid.cellSize;
  const centerY = (item.y + 0.5) * grid.cellSize;
  const width = grid.cellSize * 0.46;
  const height = grid.cellSize * 0.34;
  const statusText = progress.status === 'hidden'
    ? 'Hidden household magic · A player must enter this square'
    : `${item.name} · Found · Click to reread the discovery`;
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

function renderTrapZones(definition, grid) {
  if (!state.dmMode || !definition.parent) return '';
  const contents = state.campaign.locations[definition.id]?.world?.contents ?? [];
  return contents.flatMap((item, index) => {
    if (!item.trapType || !item.area) return [];
    const { x, y, width, height } = item.area;
    const zone = item.zone || `T${index + 1}`;
    const label = `${zone} · ${item.trapType} · ${item.name} · ${item.area.width}×${item.area.height} squares`;
    return [`
      <g class="trap-zone" data-trap-zone="${escapeHtml(item.id)}">
        <title>${escapeHtml(label)}</title>
        <rect x="${x * grid.cellSize}" y="${y * grid.cellSize}" width="${width * grid.cellSize}" height="${height * grid.cellSize}" rx="5"/>
        <text x="${x * grid.cellSize + 9}" y="${y * grid.cellSize + 20}">${escapeHtml(zone)}</text>
      </g>
    `];
  }).join('');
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
  const heatTerrain = renderHeatTerrain(definition, grid);
  const heatTerrainLayer = heatTerrain ? `<g class="heat-terrain-layer heat-active-${state.campaign.heat.triggered}">${heatTerrain}</g>` : '';
  const heatClass = definition.fogMode === 'town' ? ` heat-level-${state.campaign.heat.triggered}` : '';
  elements.mapContainer.innerHTML = `
    <svg class="game-map ${definition.fogMode === 'town' ? 'town-map' : 'room-map'} weather-${escapeHtml(state.campaign.weather)}${heatClass}" data-tool="${activeTool}" viewBox="0 0 ${MAP_DIMENSIONS.width} ${MAP_DIMENSIONS.height}" role="group" aria-label="${escapeHtml(definition.name)} interactive map">
      <defs>
        <pattern id="fog-pattern" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="12" height="12" fill="#03060a" fill-opacity=".94"/>
          <path d="M0 0v12" stroke="#6f9f92" stroke-opacity=".08" stroke-width="3"/>
        </pattern>
      </defs>
      ${artwork}
      ${renderGridLines(grid)}
      ${definition.fogMode === 'town' ? renderPortals(definition, grid) : ''}
      ${state.dmMode ? '' : heatTerrainLayer}
      <g class="fog-layer">${renderFog(grid)}</g>
      ${state.dmMode ? heatTerrainLayer : ''}
      ${renderWeather(definition)}
      ${renderPortals(definition, grid, true)}
      <g class="door-layer">${renderDoors(definition, grid)}</g>
      <g class="trap-zone-layer">${renderTrapZones(definition, grid)}</g>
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

function renderOutcomeControls(token) {
  if (token.hp !== 0) return '';
  return `<div class="inspector-outcome-controls" role="group" aria-label="Nonlethal outcome for ${escapeHtml(token.name)}"><span>0 HP outcome · DM discretion · never death</span><div><button class="button secondary${token.combatOutcome === 'ko' ? ' active' : ''}" type="button" data-inspector-outcome="ko" data-token-id="${escapeHtml(token.id)}" aria-pressed="${token.combatOutcome === 'ko'}">K/O</button><button class="button secondary${token.combatOutcome === 'fled' ? ' active' : ''}" type="button" data-inspector-outcome="fled" data-token-id="${escapeHtml(token.id)}" aria-pressed="${token.combatOutcome === 'fled'}">Fled</button></div></div>`;
}

function renderAttackResult(result) {
  if (!result) return '';
  const damageDetail = !result.hit
    ? 'No damage.'
    : result.damageExpression === '0'
      ? result.effect
      : `${escapeHtml(result.damageExpression)} · rolls ${result.damageRolls.join(' + ')} = ${result.damage} nonlethal · ${result.hpLost} HP applied (${result.hpBefore} → ${result.hpAfter})`;
  const outcomeDetail = result.hpAfter === 0
    ? `<p>0 HP · ${result.combatOutcome === 'ko' ? 'K/O' : result.combatOutcome === 'fled' ? 'Fled' : 'Choose K/O or fled'} · DM discretion.</p>`
    : '';
  return `<section class="inspector-attack-result ${result.hit ? 'hit' : 'miss'}" data-inspector-attack-result role="status"><strong>${result.hit ? 'Hit' : 'Miss'} · ${escapeHtml(result.attackerName)} → ${escapeHtml(result.targetName)}</strong><p>${escapeHtml(result.weaponName)} · d20 ${result.attackRoll} + ${result.attackModifier} = ${result.attackTotal} vs AC ${result.targetAc}</p><p>${damageDetail}</p>${outcomeDetail}</section>`;
}

function renderAttackPanel(token) {
  if (!state.dmMode || watchOnly || token.hp === 0) return '';
  const targets = currentRuntimeMap().tokens.filter((candidate) => candidate.id !== token.id && candidate.hp > 0);
  if (!targets.some((candidate) => candidate.id === attackTargetId)) {
    attackTargetId = targets.find((candidate) => Number.isInteger(candidate.ac))?.id ?? targets[0]?.id ?? null;
  }
  const target = targets.find((candidate) => candidate.id === attackTargetId) ?? null;
  const weapon = getWeaponCategory(token.weaponId);
  const weaponName = token.weaponName || weapon.name;
  const result = lastAttackResult?.attackerId === token.id ? lastAttackResult : null;
  return `<section class="inspector-attack-panel" data-attack-panel="${escapeHtml(token.id)}">
    <div class="inspector-attack-heading"><h3>Roll an attack</h3><span>Nonlethal</span></div>
    <p class="attack-weapon-summary"><strong>${escapeHtml(weaponName)}</strong> · d20 +${weapon.attack} vs AC · ${weapon.damage === '0' ? 'no HP damage' : `${escapeHtml(weapon.damage)} nonlethal`} · ${escapeHtml(weapon.range)}</p>
    <div class="inspector-weapon-editor">
      <label class="compact-field">Weapon name<input type="text" maxlength="80" value="${escapeHtml(weaponName)}" data-inspector-weapon-name="${escapeHtml(token.id)}"></label>
      <label class="compact-field">Category<select data-inspector-weapon-category="${escapeHtml(token.id)}">${WEAPON_CATEGORIES.map((category) => `<option value="${escapeHtml(category.id)}"${category.id === weapon.id ? ' selected' : ''}>${escapeHtml(category.name)}</option>`).join('')}</select></label>
    </div>
    <label class="compact-field">Target<select data-inspector-target="${escapeHtml(token.id)}"${targets.length ? '' : ' disabled'}>${targets.length ? targets.map((candidate) => `<option value="${escapeHtml(candidate.id)}"${candidate.id === attackTargetId ? ' selected' : ''}>${escapeHtml(candidate.name)} · AC ${candidate.ac ?? '?'} · ${candidate.hp}/${candidate.maxHp} HP</option>`).join('') : '<option value="">No other creatures above 0 HP</option>'}</select></label>
    <button class="button primary full-width" type="button" data-inspector-attack="${escapeHtml(token.id)}"${!target || !Number.isInteger(target.ac) ? ' disabled' : ''}>Roll attack d20</button>
    <p class="rules-note">Type the object players name and choose its category. Hits roll and apply the weapon’s nonlethal damage automatically. Rope and restraint effects remain DM-narrated.</p>
    ${renderAttackResult(result)}
  </section>`;
}

function renderSelected() {
  const token = currentToken();
  if (!token || !isTokenVisible(token)) {
    selectedTokenId = null;
    elements.selectedPanel.innerHTML = `
      <div class="empty-selection">
        <div class="empty-selection-icon" aria-hidden="true">⌖</div>
        <h2>No creature selected</h2>
        <p class="module-guide">Choose a token to move it, or right-click any visible creature for its weapon stats, combat stat block, HP scale, and nonlethal outcome controls.</p>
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
    <p class="module-guide">Click an open square to move this creature. Right-click its map token for weapon stats, the full combat stat block, HP scale, and nonlethal outcomes.</p>
    <div class="hp-label-row"><span>Hit points</span><strong>${token.hp} / ${token.maxHp}</strong></div>
    <div class="hp-track" aria-label="${token.hp} of ${token.maxHp} hit points"><span class="${hpRatio <= 0.25 ? 'low' : ''}" style="width: ${hpRatio * 100}%"></span></div>
    <div class="token-traits"><span>AC ${token.ac ?? '—'}</span><span>Speed ${token.speed ?? '—'} ft</span><span>Stealth ${token.stealth >= 0 ? '+' : ''}${token.stealth ?? 0}</span><span>Exhaustion ${token.exhaustion}</span></div>
    ${token.ability ? `<p class="token-ability">${escapeHtml(token.ability)}</p>` : ''}
    ${state.dmMode ? `
      ${renderAttackPanel(token)}${renderOutcomeControls(token)}
      <div class="hp-editor">
        <button type="button" data-hp-delta="-1" data-token-id="${escapeHtml(token.id)}" aria-label="Decrease ${escapeHtml(token.name)} HP"${token.hp === 0 ? ' disabled' : ''}>−</button>
        <span><strong>${token.hp}</strong> current HP</span>
        <button type="button" data-hp-delta="1" data-token-id="${escapeHtml(token.id)}" aria-label="Increase ${escapeHtml(token.name)} HP"${token.hp === token.maxHp ? ' disabled' : ''}>+</button>
      </div>
      ${token.kind === 'player' ? `
        <div class="exhaustion-editor full-mode-only"><span>Exhaustion</span><div><button type="button" data-exhaustion-delta="-1" data-token-id="${escapeHtml(token.id)}"${token.exhaustion === 0 ? ' disabled' : ''}>−</button><strong>${token.exhaustion} / 6</strong><button type="button" data-exhaustion-delta="1" data-token-id="${escapeHtml(token.id)}"${token.exhaustion === 6 ? ' disabled' : ''}>+</button></div></div>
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
  const { quarter, weather } = state.campaign;
  const remaining = quarterRemaining(quarter);
  const live = Number.isFinite(quarter.startedAt) && !quarter.completed;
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
  const quarters = [
    { number: 1, time: '0–30 min', unlock: 'Heat 1', purpose: 'Initial suspicion' },
    { number: 2, time: '30–60 min', unlock: 'Heat 2', purpose: 'Town mobilisation' },
    { number: 3, time: '60–90 min', unlock: 'Heat 3', purpose: 'Festive warfare' },
    { number: 4, time: '90–120 min', unlock: 'Final threshold', purpose: 'Adventurer pursuit' },
  ];
  const current = quarters[quarter.number - 1];
  elements.quarterPanel.innerHTML = `
    <div class="section-heading quarter-heading">
      <div><p class="eyebrow">Two-hour structure · four consecutive quarters</p><h2>Adventure quarters</h2></div>
      <span class="count-badge">Q${quarter.number} / 4 · 30 min each</span>
    </div>
    <p class="module-guide">Run the next 30 minutes, read the weather to the table, and transition when time is up. A new quarter resets the Heat scale, not the conditions already affecting town.</p>
    <div class="quarter-track">${quarters.map((item) => `<span class="${item.number < quarter.number || quarter.completed ? 'complete' : item.number === quarter.number ? 'active' : ''}"><strong>Q${item.number}</strong><small>${item.time}</small><em>${item.unlock}</em></span>`).join('')}</div>
    <div class="quarter-live-row">
      <div class="quarter-clock"><small>Quarter ${quarter.number} remaining</small><strong class="quarter-time" id="quarter-time">${formatTime(remaining)}</strong><span>${quarter.completed ? 'Adventure complete' : live ? 'Timer running' : 'Timer not started'}</span></div>
      <div class="weather-roll-card${quarter.weatherRoll ? ' rolled' : ''}">
        <span class="weather-die" aria-hidden="true">${quarter.weatherRoll ?? '–'}</span>
        <div><small>Current weather · d4 roll</small><strong>${escapeHtml(currentWeather.name)}</strong><p>${quarter.weatherRoll ? `Rolled ${quarter.weatherRoll} of 4 · d4 result: ${escapeHtml(rolledWeather.name)}${weatherOverride ? ' · Manual override' : ''}` : 'No roll yet · Begin the quarter to roll the d4'}</p></div>
      </div>
    </div>
    <p class="weather-effect">${escapeHtml(currentWeather.effect)}</p>
    <div class="quarter-actions">
      <button class="button secondary weather-reroll" type="button" data-reroll-weather${quarter.completed || !Number.isFinite(quarter.startedAt) ? ' disabled' : ''}>Re-roll weather d4</button>
      <button class="button primary" type="button" data-quarter-action${quarter.completed ? ' disabled' : ''}>${actionLabel}</button>
    </div>
    <p class="rules-note">Weather re-rolls change only weather. Transitions roll weather, unlock levels, and reset Heat scale to 0; unlocking alone never triggers Heat or pursuit automatically.</p>
    <div class="quarter-purpose"><strong>Q${current.number} · ${escapeHtml(current.purpose)}</strong><span>${escapeHtml(current.unlock)} · ${escapeHtml(current.time)}</span></div>
    <div class="quarter-reset-actions">
      <button class="button quiet" type="button" data-restart-quarter${canRestart ? '' : ' disabled'}>Restart Q${quarter.number} timer</button>
      <button class="button quiet danger-quiet" type="button" data-reset-quarters>Reset quarters</button>
    </div>
    <p class="rules-note">Restart restores this quarter to 30:00. Reset returns to Quarter 1 and clears Heat, Urges, and household magic after confirmation.</p>
  `;
}

function renderPursuit() {
  const campaign = state.campaign;
  const adventurer = getAdventurer(campaign.adventurerId);
  const threshold = pursuitThreshold(state);
  const level = campaign.pursuitLevel;
  const remaining = Math.max(0, threshold - level);
  const openGroups = [...elements.pursuitPanel.querySelectorAll('details')].map((group) => group.open);
  const mechanicsOpen = (openGroups[0] ?? true) ? ' open' : '';
  const status = campaign.heat.chaseActive
    ? 'Town chase active'
    : level >= threshold
      ? 'Threshold reached'
      : `${remaining} to threshold`;
  elements.pursuitPanel.innerHTML = `
    <div class="section-heading pursuit-heading">
      <div><p class="eyebrow">Adventurer pursuit · PDF mechanics</p><h2>${escapeHtml(adventurer.name)}</h2></div>
      <span class="pursuit-status${level >= threshold ? ' danger' : ''}">${escapeHtml(status)}</span>
    </div>
    <p class="module-guide">Track how close the adventurer is to catching the goblins. Change Pursuit when the listed PDF events happen; at the threshold, prepare the confrontation or begin the Quarter 4 town chase.</p>
    <div class="pursuit-main">
      <div class="pursuit-level"><small>Pursuit level / threshold</small><strong class="${level >= threshold ? 'threshold-reached' : ''}">${level}<span> / ${threshold}</span></strong><div class="pursuit-meter" aria-label="Pursuit ${level} of ${threshold}">${Array.from({ length: threshold }, (_, index) => `<span class="${index < level ? 'active' : ''}"></span>`).join('')}</div></div>
      <div class="pursuit-editor"><span>Adjust the shared level</span><div><button type="button" data-pursuit-delta="-1"${level === 0 ? ' disabled' : ''} aria-label="Decrease pursuit by 1">−1</button><button type="button" data-pursuit-delta="1" aria-label="Increase pursuit by 1">+1</button></div></div>
    </div>
    <label class="compact-field">Adventurer<select data-campaign-field="adventurer">${ADVENTURERS.map((item) => `<option value="${item.id}"${item.id === adventurer.id ? ' selected' : ''}>${escapeHtml(item.name)} · ${escapeHtml(item.role)} · threshold ${item.threshold}</option>`).join('')}</select></label>
    <p class="rules-note">Base threshold ${adventurer.threshold}${campaign.quarter.number === 4 ? ` · Quarter 4 lowers it to ${threshold}` : ''}. Pursuit starts at 2; reaching threshold grants one preparation round before confrontation.</p>
    <button class="button secondary full-width" type="button" data-place-adventurer>Place ${escapeHtml(adventurer.name)} on this map</button>
    ${campaign.heat.chaseActive ? `<div class="pursuit-action-callout danger"><strong>Final town pursuit active</strong><p>All triggered Heat remains as terrain and obstacles. Resolve the confrontation when the table is finished.</p><button class="button danger full-width" type="button" data-resolve-pursuit>Resolve confrontation · Pursuit −${campaign.adventurerId === 'elyn' ? 1 : 2}</button></div>` : campaign.quarter.number === 4 ? `<div class="pursuit-action-callout"><button class="button primary full-width" type="button" data-trigger-final-pursuit${level < threshold ? ' disabled' : ''}>Trigger final town pursuit</button><p class="rules-note">Quarter 4 does not auto-alert. Further pursuit at or above ${threshold} can trigger the chase; it always stays in town.</p></div>` : level >= threshold ? '<p class="threshold-note">Threshold reached · Prepare for confrontation. Resolve it to reduce pursuit.</p>' : ''}
    <div class="pursuit-pdf-rules">
      <h3>Pursuit rules to run at the table</h3>
      <div class="pursuit-rule-grid">
        <p><strong>Increase +1</strong>Every 30 real-world minutes, combat, a noticing villager alerting the adventurer, or failed outdoor group stealth.</p>
        <p><strong>Reduce −1</strong>Cover tracks with Survival, spend 10 minutes indoors unnoticed, or split into groups. At 0 the trail is lost until new attention.</p>
        <p><strong>After confrontation</strong>Reduce Pursuit by 2, or by 1 for Elyn when no goblin is captured. A chase also ends early below threshold.</p>
        <p><strong>During a chase</strong>Thrown gubbins or cozies slow movement by 10 ft. At 0 speed or 35+ ft away, group Stealth vs passive Perception can end the chase.</p>
      </div>
      <p class="rules-note">PDF reference for DM adjudication · Split groups keep separate Pursuit Levels at the table.</p>
    </div>
    <details class="adventurer-mechanics"${mechanicsOpen}><summary>${escapeHtml(adventurer.name)} · full PDF mechanics</summary><p>${escapeHtml(adventurer.mechanics)}</p></details>
  `;
}

function renderHeat() {
  const { heat, quarter, inventory } = state.campaign;
  const live = Number.isFinite(quarter.startedAt) && !quarter.completed;
  const levels = [
    { level: 1, title: 'Suspicion', purpose: 'Lights, watchers, dogs, and snowballs', map: 'Warm windows, watching residents, dogs, and snowball fights appear in the streets.' },
    { level: 2, title: 'Mobilisation', purpose: 'Spud guns, barricades, patrols, and forts', map: 'Floodlights, barricades, tripwires, patrols, and snow forts appear across town.' },
    { level: 3, title: 'Christmas warfare', purpose: 'Artillery, searchlights, reindeer, and crowds', map: 'Artillery, searchlight beams, heavy barricades, reindeer, fireworks, and crowds overrun town.' },
  ].map((item) => ({ ...item, threshold: heatTriggerThreshold(state, item.level) }));
  elements.heatPanel.innerHTML = `
    <div class="section-heading heat-heading">
      <div><p class="eyebrow">Persistent environmental escalation</p><h2>Town Heat</h2></div>
      <span class="count-badge">Scale ${heat.scale} · Heat ${heat.triggered} / 3</span>
    </div>
    <p class="module-guide heat-intro"><strong>Make the town react.</strong> Award scale when the goblins attract attention. Unlocking only makes a level eligible; reaching its threshold transforms the map and adds clickable improvisations. The scale resets each quarter, but triggered conditions remain.</p>
    <div class="heat-scale-panel">
      <div class="heat-scale-value"><small>Quarter ${quarter.number} trigger scale</small><strong>${heat.scale}</strong><span>Starts at 0 each quarter</span></div>
      <div class="heat-scale-controls"><span>DM scale adjustment</span><div><button type="button" data-heat-scale-delta="-1"${!live || heat.scale === 0 ? ' disabled' : ''} aria-label="Decrease Heat scale by 1">−1</button><button type="button" data-heat-scale-delta="1"${!live || heat.scale >= 99 ? ' disabled' : ''} aria-label="Increase Heat scale by 1">+1</button></div><small>Award points for misbehaviour</small></div>
      <div class="heat-scale-thresholds">${levels.map((item) => {
        const active = heat.triggered >= item.level;
        const available = Number.isInteger(item.threshold) && item.level <= heat.unlocked;
        const remaining = available ? Math.max(0, item.threshold - heat.scale) : null;
        return `<div class="${active ? 'active' : available ? 'available' : 'locked'}"><strong>H${item.level} · ${item.threshold ?? '—'}</strong><span>${active ? 'Active · persistent' : !available ? `Unlocks Q${item.level}` : remaining === 0 ? 'Threshold met' : `${remaining} more needed`}</span></div>`;
      }).join('')}</div>
    </div>
    ${quarter.number === 4 ? '<p class="rules-note final-threshold-note">Final pursuit threshold unlocked · The adventurer is not automatically alerted. The pursuit panel controls the town chase.</p>' : ''}
    ${heat.chaseActive ? '<p class="chase-note">Final pursuit active · The chase must stay in town with every triggered Heat condition active.</p>' : ''}
    <div class="heat-level-grid">${levels.map((item) => {
      const conditions = HEAT_CONDITIONS.filter((condition) => condition.level === item.level);
      return `<section class="heat-level-column heat-level-${item.level}"><header><span>H${item.level}</span><div><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.purpose)}</small></div></header><p class="heat-map-effect">On the town map: ${escapeHtml(item.map)}</p><div class="heat-condition-list">${conditions.map((condition) => {
        const unlocked = condition.level <= heat.unlocked;
        const active = condition.level <= heat.triggered;
        const used = heat.usedInteractions.includes(heatInteractionKey(state, condition.id));
        return `<div class="heat-condition${active ? ' active' : ''}${unlocked ? '' : ' locked'}">
          <span class="heat-symbol heat-${condition.level}">${escapeHtml(condition.symbol)}</span>
          <div><strong>${escapeHtml(condition.name)}</strong><small>${escapeHtml(condition.description)}</small>
          ${active ? `<button type="button" data-heat-interaction="${escapeHtml(condition.id)}"${used || quarter.completed ? ' disabled' : ''}>${quarter.completed ? 'Adventure complete' : used ? 'Used this quarter' : escapeHtml(condition.interactionLabel)}</button>` : `<small>${unlocked ? `Reach scale ${item.threshold} to trigger` : `Unlocks in Quarter ${condition.level}`}</small>`}
          </div>
        </div>`;
      }).join('')}</div></section>`;
    }).join('')}</div>
    ${inventory.length || heat.interactionLog.length ? `<div class="heat-footer">${inventory.length ? `<div class="heat-inventory"><strong>Improvised loot</strong><p>${escapeHtml(inventory.join(' · '))}</p></div>` : ''}${heat.interactionLog.length ? `<div class="interaction-log"><strong>Recent interactions</strong>${heat.interactionLog.slice(0, 4).map((entry) => `<p>${escapeHtml(entry.text)}</p>`).join('')}</div>` : ''}</div>` : ''}
  `;
}

function renderUrge() {
  if (streamlinedView()) {
    const current = manualUrgeRoll ? GOBLIN_URGES[manualUrgeRoll - 1] : null;
    elements.urgePanel.innerHTML = `
      <div class="section-heading compact">
        <div><p class="eyebrow">Optional roleplay prompt</p><h2>Goblin Urge</h2></div>
        <span class="urge-penalty">No penalty</span>
      </div>
      <p class="module-guide">Draw an Urge only when a scene needs a joke or decision. There is no automatic timer and no ability-check penalty in Streamlined Mode.</p>
      ${current ? `<p class="urge-current"><strong>d6 ${manualUrgeRoll} · ${escapeHtml(current.name)}</strong><br>${escapeHtml(current.text)}</p>` : '<p class="rules-note">No Urge drawn. Keep playing, or draw one when the table needs a goblin complication.</p>'}
      <div class="urge-actions"><button class="button secondary full-width" type="button" data-draw-urge>Draw urge d6</button></div>
    `;
    return;
  }
  const urge = state.campaign.urge;
  const current = urge.current ? GOBLIN_URGES[urge.current.roll - 1] : null;
  const next = urgeNextRemaining(urge);
  const completed = state.campaign.quarter.completed;
  elements.urgePanel.innerHTML = `
    <div class="section-heading compact">
      <div><p class="eyebrow">Every 5 real-world minutes</p><h2>Goblin Urge</h2></div>
      <span class="urge-penalty${urge.penalty ? ' active' : ''}">${urge.penalty ? `−${urge.penalty} checks` : 'No penalty'}</span>
    </div>
    <p class="module-guide">Every five minutes, describe the urge tempting the goblins. Mark it satisfied to clear the penalty, or unfulfilled to give the whole group a cumulative −1 on ability checks.</p>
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
}

function renderCampaign() {
  const weather = getWeather(state.campaign.weather);
  const campaign = state.campaign;
  const scoringMode = campaign.cozy.scoringMode ?? 'pdf';
  const cozyProgress = streamlinedCozyProgress(state);
  const lastGubbin = campaign.lastGubbin ? GUBBINS[campaign.lastGubbin - 1] : null;
  const openGroups = [...elements.campaignPanel.querySelectorAll('details')].map((group) => group.open);
  const openAttribute = (index, fallback = false) => (openGroups[index] ?? fallback) ? ' open' : '';
  elements.campaignPanel.innerHTML = `
    <details class="campaign-group"${openAttribute(0, true)}>
      <summary>Setup & weather</summary>
      <p class="module-guide">Choose the weather you want to describe. Adventurer selection and Pursuit stay in their dedicated panel above.</p>
      <label class="compact-field">Weather<select data-campaign-field="weather">${WEATHER.map((item) => `<option value="${item.id}"${item.id === weather.id ? ' selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}</select></label>
      <p class="rules-note">${escapeHtml(weather.effect)}</p>
      <p class="rules-note">Adventurer selection, Pursuit, thresholds, and chase controls are in the dedicated Pursuit panel above.</p>
    </details>
    <details class="campaign-group"${openAttribute(1)}>
      <summary>Cozy heist</summary>
      <p class="module-guide">${scoringMode === 'streamlined' ? 'Tick the four staple cozies. Special requests and other finds are bonuses; finish the staples, then collect at least three bonuses for great success.' : 'Tick off items as the goblins collect them, record special cozies and points, then read the outcome to finish the heist.'}</p>
      <label class="compact-field">Scoring rule<select data-cozy-scoring-mode><option value="streamlined"${scoringMode === 'streamlined' ? ' selected' : ''}>Streamlined · staples + bonuses</option><option value="pdf"${scoringMode === 'pdf' ? ' selected' : ''}>PDF · Cozy Points</option></select></label>
      <div class="cozy-checklist">${REQUIRED_COZIES.map((item) => `<label><input type="checkbox" data-cozy-required="${item.id}"${campaign.cozy.required[item.id] ? ' checked' : ''}><span>${escapeHtml(item.quantity)} ${escapeHtml(item.name)}</span></label>`).join('')}</div>
      <button class="text-button" type="button" data-roll-cozies>${scoringMode === 'streamlined' ? 'Roll 3 bonus cozies' : 'Roll 3 special cozies'}</button>
      <div class="special-cozy-list">${campaign.cozy.specialCozies.map((value, index) => `<label class="compact-field">${scoringMode === 'streamlined' ? 'Bonus' : 'Special'} ${index + 1}<select data-special-cozy="${index}"><option value="">Choose d20</option>${SPECIAL_COZIES.map((name, cozyIndex) => `<option value="${cozyIndex + 1}"${value === cozyIndex + 1 ? ' selected' : ''}>${cozyIndex + 1} · ${escapeHtml(name)}</option>`).join('')}</select></label>`).join('')}</div>
      ${scoringMode === 'pdf' ? `<label class="compact-field">Cozy points<input type="number" min="0" max="999" step="1" value="${campaign.cozy.points}" data-cozy-points></label>` : `<p class="cozy-progress">${cozyProgress.requiredCount}/${cozyProgress.requiredTotal} staple cozies · ${cozyProgress.bonusCount} bonus cozies</p>`}
      <p class="cozy-outcome">${escapeHtml(cozyOutcome(state))}</p>
    </details>
    <details class="campaign-group full-mode-only"${openAttribute(2)}>
      <summary>Random tables</summary>
      <p class="module-guide">Roll only when the story calls for a gubbin or random event, then read the result and adjudicate it at the table.</p>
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
  return `<div class="stealth-result ${check.success ? 'success' : 'failure'}"><strong>${escapeHtml(check.actorName)} · ${escapeHtml(check.scope)} · ${check.manual ? 'Real-life d20' : 'd20'} ${check.roll} ${check.modifier >= 0 ? '+' : ''}${check.modifier} = ${check.total} vs DC ${check.dc}</strong><span>${check.success ? check.roomId ? 'Success · Room unlocked and opened.' : 'Success · Entry unlocked.' : 'Failure · Entry remains locked.'}</span></div>`;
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
  return players.find((token) => token.id === entryActorId) ?? selected ?? players[0] ?? null;
}

function locationSelector(definition) {
  return `<label class="entry-map-picker"><span>Below-map location</span><select data-entry-map>${MAPS.map((map) => `<option value="${escapeHtml(map.id)}"${map.id === definition.id ? ' selected' : ''}>${escapeHtml(map.name)}</option>`).join('')}</select></label>`;
}

function renderEntry() {
  const definition = focusedDefinition();
  const location = focusedLocation(definition);
  const actor = focusedActor();
  const players = currentRuntimeMap().tokens.filter((token) => token.kind === 'player');
  const buildings = MAPS.filter((map) => map.parent);
  const statusCounts = {
    unlocked: buildings.filter((map) => state.campaign.locations[map.id].unlocked === true).length,
    locked: buildings.filter((map) => state.campaign.locations[map.id].unlocked === false).length,
    unresolved: buildings.filter((map) => state.campaign.locations[map.id].unlocked === null).length,
  };
  let body = '';
  if (!location) {
    body = `<div class="entry-town-summary"><div><strong>Select a building to record its unlocks from here.</strong><p>Generate its PDF defense DCs, choose the goblin rolling in real life, enter the physical d20 result, and record the check. You do not need to open the building first.</p></div><div class="entry-status-counts"><span class="unlocked">${statusCounts.unlocked} unlocked</span><span class="locked">${statusCounts.locked} locked</span><span class="unresolved">${statusCounts.unresolved} unresolved</span></div></div>`;
  } else {
    const targets = [
      { id: 'external', name: 'External entry', lock: location, dc: location.defenseDc },
      ...definition.doorRooms.map((room) => ({
        id: room.id,
        name: room.name,
        lock: location.roomLocks[room.id],
        dc: location.roomLocks[room.id].dc ?? location.defenseDc,
      })),
    ];
    const selectedTarget = targets.find((target) => target.id === entryRollTarget && target.lock.unlocked !== true)
      ?? targets.find((target) => target.lock.unlocked !== true)
      ?? targets[0];
    entryRollTarget = selectedTarget.id;
    const rollDisabled = selectedTarget.dc === null || selectedTarget.lock.unlocked === true || !actor;
    const check = location.lastEntryCheck;
    body = `
      <div class="entry-defense-summary">
        <div><span>Defense / wake-check DC</span><strong>DC ${location.defenseDc ?? '—'} / ${locationStealthDc(state, definition.id)}</strong><small>${location.defenseRolls.length ? escapeHtml(defenseRollText(location.defenseRolls, definition.rules.defense)) : escapeHtml(definition.rules.defense.label)} · Generate also rolls residents and any separate tavern-room defenses. Wake checks use a generic group d20 + ${WAKE_CHECK_MODIFIER}.</small></div>
        <button class="button secondary" type="button" data-entry-roll-location${location.defenseDc !== null ? ' disabled' : ''}>${location.defenseDc === null ? 'Generate DC(s)' : 'DCs generated'}</button>
      </div>
      <div class="entry-manual-grid">
        <label><span>1 · Goblin rolling</span><select data-entry-actor${players.length ? '' : ' disabled'}>${players.length ? players.map((token) => `<option value="${escapeHtml(token.id)}"${actor?.id === token.id ? ' selected' : ''}>${escapeHtml(token.name)} · entry ${token.entry >= 0 ? '+' : ''}${token.entry ?? 0}</option>`).join('') : '<option>No goblin on this map</option>'}</select></label>
        <label><span>2 · Roll target</span><select data-entry-target>${targets.map((target) => `<option value="${escapeHtml(target.id)}"${selectedTarget.id === target.id ? ' selected' : ''}>${escapeHtml(target.name)} · ${lockText(target.lock.unlocked)} · DC ${target.dc ?? '—'}</option>`).join('')}</select></label>
        <label><span>3 · Real-life d20 result</span><input data-entry-roll type="number" min="1" max="20" step="1" inputmode="numeric" placeholder="1–20" value="${escapeHtml(entryRollValue)}"${rollDisabled ? ' disabled' : ''}></label>
        <button class="button primary entry-record-roll" type="button" data-entry-record-roll${rollDisabled ? ' disabled' : ''}>Record roll</button>
      </div>
      <p class="rules-note">Enter only the physical die result. The app adds ${actor ? `${escapeHtml(actor.name)}’s ${actor.entry >= 0 ? '+' : ''}${actor.entry ?? 0} entry modifier` : 'the goblin’s entry modifier'}; meeting or beating DC succeeds. A successful room roll unlocks and opens that door.</p>
      ${check ? entryCheckHtml(check) : ''}
      <div class="entry-status-list" aria-label="Current lock status">${targets.map((target) => {
        const open = target.id !== 'external' && state.maps[definition.id].doors[target.id];
        return `<span class="entry-status-pill ${target.lock.unlocked === true ? 'unlocked' : target.lock.unlocked === false ? 'locked' : 'unresolved'}"><strong>${escapeHtml(target.name)}</strong><small>${lockText(target.lock.unlocked)}${open ? ' · Open' : ''} · DC ${target.dc ?? '—'}</small></span>`;
      }).join('')}</div>
      ${location.unlocked === true && state.currentMapId !== definition.id ? `<button class="button primary" type="button" data-entry-open-map="${escapeHtml(definition.id)}">Open ${escapeHtml(definition.shortName)}</button>` : ''}
    `;
  }
  elements.entryPanel.innerHTML = `
    <div class="section-heading"><div><p class="eyebrow">Locks, doors & physical dice</p><h2>Entry & unlocking</h2></div><span class="count-badge">Generate → select → enter roll</span></div>
    <p class="module-guide">Choose a building, generate its PDF DCs, then enter the goblin’s real d20 result. Meeting the DC gets the goblins inside; a successful room roll also opens that door.</p>
    ${locationSelector(definition)}
    ${body}
  `;
}

function roomNameAt(definition, x, y) {
  return definition.doorRooms.find((room) => x >= room.x && x < room.x + room.width && y >= room.y && y < room.y + room.height)?.name ?? 'Main area';
}

function roomAreas(definition) {
  return [
    { id: '', name: 'Main area', x: 0, y: 0, width: definition.grid.columns, height: definition.grid.rows },
    ...definition.doorRooms,
  ];
}

function pointInArea(definition, area, x, y) {
  if (area.id) return x >= area.x && x < area.x + area.width && y >= area.y && y < area.y + area.height;
  return !definition.doorRooms.some((room) => x >= room.x && x < room.x + room.width && y >= room.y && y < room.y + room.height);
}

function formatProseList(items) {
  const unique = [...new Set(items.filter(Boolean))];
  if (unique.length < 2) return unique[0] ?? '';
  if (unique.length === 2) return `${unique[0]} and ${unique[1]}`;
  return `${unique.slice(0, -1).join(', ')}, and ${unique.at(-1)}`;
}

function roomFeatureLabels(definition, area) {
  return [...definition.features, ...definition.furniture]
    .filter((item) => item.label && pointInArea(definition, area, item.x, item.y))
    .map((item) => item.label);
}

function cozyPointText(definition, x, y, label) {
  return `${label} · ${roomNameAt(definition, x, y)} · square ${x + 1}, ${y + 1}`;
}

function npcWorldCard(token, definition, location) {
  const room = roomNameAt(definition, token.x, token.y);
  const notes = String(token.notes ?? '').split('\n').map((line) => line.trim()).filter(Boolean).join(' ');
  const check = location?.lastStealthCheck?.residentId === token.id ? location.lastStealthCheck : null;
  return `<article class="world-npc-card npc-prose-card">
    <div class="world-card-heading"><div><strong>${escapeHtml(token.name)}</strong><small>${escapeHtml(formatKind(token))} · ${token.sleeping ? 'Sleeping' : 'Awake'} · ${escapeHtml(room)} · square ${token.x + 1}, ${token.y + 1}</small></div><span class="world-status ${token.sleeping ? 'sleeping' : 'awake'}">${token.sleeping ? 'Z' : 'AWAKE'}</span></div>
    <div class="world-stat-line"><span>HP ${token.hp}/${token.maxHp}</span><span>AC ${token.ac ?? '—'}</span><span>Speed ${token.speed ?? '—'}</span><span>Stealth ${token.stealth >= 0 ? '+' : ''}${token.stealth ?? 0}</span></div>
    <p class="npc-ability-prose">${escapeHtml(token.ability || 'No special abilities recorded.')}</p>
    ${worldEditing ? `<label class="npc-notes-editor"><span>Appearance, mannerism, quote & secret</span><textarea rows="3" data-npc-notes="${escapeHtml(token.id)}">${escapeHtml(token.notes ?? '')}</textarea></label>` : `<p class="npc-prose-notes">${escapeHtml(notes || 'No additional personality notes recorded.')}</p>`}
    ${check ? `<p class="npc-stealth-result ${check.success ? 'success' : 'failure'}">Group d20 ${check.roll} + ${check.modifier} = ${check.total} vs DC ${check.dc} · ${check.success ? 'Success' : 'Failure'} · ${escapeHtml(check.residentName)} remains asleep unless you wake them.</p>` : ''}
    ${definition.parent ? `<div class="npc-actions"><button class="text-button" type="button" data-sleep-toggle="${escapeHtml(token.id)}">${token.sleeping ? 'Wake at DM discretion' : 'Put to sleep'}</button>${token.sleeping ? `<button class="text-button" type="button" data-stealth-resident="${escapeHtml(token.id)}">Roll wake check · DC ${locationStealthDc(state, definition.id)}</button>` : ''}</div>` : ''}
  </article>`;
}

function worldContentCard(item, definition) {
  const room = definition.doorRooms.find((candidate) => candidate.id === item.roomId)?.name ?? 'Main area';
  const areaRoom = item.area ? roomNameAt(definition, item.area.x + Math.floor(item.area.width / 2), item.area.y + Math.floor(item.area.height / 2)) : room;
  const area = item.area
    ? `<p class="trap-zone-meta"><strong>${escapeHtml(item.zone || 'Trap')} · ${item.area.width} × ${item.area.height} grid squares · ${escapeHtml(areaRoom)}</strong><span>Columns ${item.area.x + 1}–${item.area.x + item.area.width}, rows ${item.area.y + 1}–${item.area.y + item.area.height} · Outlined on the DM map</span></p>`
    : '';
  if (worldEditing) {
    return `<article class="world-content-card${item.trapType ? ' trap' : ''}">
      ${area}
      <label><span>Name</span><input data-world-content-field="name" data-content-id="${escapeHtml(item.id)}" value="${escapeHtml(item.name)}"></label>
      <label><span>Room or area</span><select data-world-content-field="roomId" data-content-id="${escapeHtml(item.id)}"${item.area ? ' disabled' : ''}><option value="">Main area</option>${definition.doorRooms.map((candidate) => `<option value="${escapeHtml(candidate.id)}"${item.roomId === candidate.id ? ' selected' : ''}>${escapeHtml(candidate.name)}</option>`).join('')}</select></label>
      <label><span>Visible detail</span><textarea rows="2" data-world-content-field="detail" data-content-id="${escapeHtml(item.id)}">${escapeHtml(item.detail)}</textarea></label>
      <label><span>${item.trapType ? 'Trap trigger, effect & improvisation' : 'Optional chaos note'}</span><textarea rows="2" data-world-content-field="chaos" data-content-id="${escapeHtml(item.id)}">${escapeHtml(item.chaos)}</textarea></label>
    </article>`;
  }
  return `<article class="world-content-card prose-object${item.trapType ? ' trap' : ''}">
    <div class="object-prose-heading"><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(item.trapType || room)}</span></div>
    ${area}
    <p>${escapeHtml(item.detail)}</p>
    ${item.chaos ? `<p class="object-chaos"><strong>${item.trapType ? 'Trigger & improvisation' : 'Optional chaos'}:</strong> ${escapeHtml(item.chaos)}</p>` : ''}
  </article>`;
}

function baselineCozyCard(cozy, definition) {
  const required = REQUIRED_COZIES.find((item) => item.id === cozy.requiredId);
  const source = cozy.source === 'Chapter 2 baseline' ? 'PDF cozy · DM-chosen exact square' : cozy.source === 'App-defined exact placement' ? 'DM-chosen exact square' : cozy.source;
  return `<li class="cozy-prose-item"><div><strong>${escapeHtml(cozy.name)}</strong>${required ? '<span class="cozy-required">Shopping list</span>' : ''}<p>${escapeHtml(cozy.note)}</p><small>${escapeHtml(source)}</small></div><span class="cozy-location">${escapeHtml(cozyPointText(definition, cozy.x, cozy.y, cozy.location))}</span></li>`;
}

function discoveredCozyCard(cozy, index, definition) {
  const point = cozy.location ?? { x: 0, y: 0, label: 'Main area' };
  const source = cozy.special ? `Special cozy · Appendix A #${cozy.id ?? '—'}` : cozy.shopping ? 'Shopping list · DM-chosen square' : 'Ordinary cozy · DM table';
  return `<li class="cozy-prose-item discovered"><div><strong>${escapeHtml(cozy.name)}</strong><p>${escapeHtml(source)}</p></div><span class="cozy-location">${escapeHtml(cozyPointText(definition, point.x, point.y, point.label))}</span><button class="text-button" type="button" data-collect-cozy="${index}"${cozy.collected ? ' disabled' : ''}>${cozy.collected ? 'Collected' : 'Collect'}</button></li>`;
}

function renderCozySection(definition, location) {
  const cozies = LOCATION_COZIES[definition.id] ?? [];
  const discovery = location.cozyDiscovery;
  const chance = definition.cozyRules?.chance ?? 25;
  return `<div class="world-section-heading cozy-section-heading"><div><h3>Known cozies</h3><p>Tell the players exactly what they find and where it sits. Roll once for an extra cozy; a failed roll means nothing extra is hidden here.</p></div><button class="button secondary" type="button" data-generate-special-cozy${discovery ? ' disabled' : ''}>${discovery ? 'Cozy roll recorded' : `Generate special cozy · ${chance}%`}</button></div>
    <ul class="cozy-prose-list">${cozies.map((cozy) => baselineCozyCard(cozy, definition)).join('')}</ul>
    ${discovery ? `<div class="cozy-discovery-result ${discovery.success ? 'success' : 'failure'}"><strong>d100 ${discovery.roll} vs ${discovery.chance}%</strong><span>${discovery.success ? 'Cozy found' : discovery.kind === 'special' ? 'No special cozy this time' : 'No cozy found this time'} · ${escapeHtml(discovery.kind)}</span></div>${discovery.items.length ? `<ul class="cozy-prose-list generated">${discovery.items.map((cozy, index) => discoveredCozyCard(cozy, index, definition)).join('')}</ul>` : ''}` : '<p class="rules-note">Roll once here using the location’s PDF chance and Appendix A cozy table. A failed roll means no extra cozy; a success gives you an exact room and square to describe.</p>'}`;
}

function renderRoomCard(definition, area, world, runtime, location) {
  const objects = world.contents.filter((item) => !item.trapType && item.roomId === area.id);
  const npcs = runtime.tokens.filter((token) => token.kind !== 'player' && pointInArea(definition, area, token.x, token.y));
  const labels = roomFeatureLabels(definition, area);
  const prose = ROOM_WORLD_DESCRIPTIONS[definition.id]?.[area.id || 'main'] ?? definition.description;
  const features = labels.length ? ` Visible here: ${formatProseList(labels)}.` : '';
  return `<article class="room-prose-card">
    <header><div><p class="eyebrow">${area.id ? 'Side room' : 'Main space'}</p><h3>${escapeHtml(area.name)}</h3></div><span>${area.id ? `${area.width} × ${area.height} squares` : 'Open area'}</span></header>
    <p class="room-prose">${escapeHtml(prose)}${escapeHtml(features)}</p>
    <section class="room-subsection"><h4>Items in this room</h4>${objects.length ? `<div class="room-object-list">${objects.map((item) => worldContentCard(item, definition)).join('')}</div>` : '<p class="room-empty">No additional objects recorded here.</p>'}</section>
    <section class="room-subsection"><h4>NPCs in this room</h4>${npcs.length ? `<div class="room-npc-list">${npcs.map((token) => npcWorldCard(token, definition, location)).join('')}</div>` : '<p class="room-empty">No NPCs currently recorded here.</p>'}</section>
  </article>`;
}

function renderWorld() {
  const definition = focusedDefinition();
  const location = focusedLocation(definition);
  const runtime = state.maps[definition.id];
  const npcs = runtime.tokens.filter((token) => token.kind !== 'player');
  const openGroups = [...elements.worldPanel.querySelectorAll('details')].map((group) => group.open);
  const openAttribute = (index, fallback = true) => (openGroups[index] ?? fallback) ? ' open' : '';
  const openMapButton = state.currentMapId !== definition.id ? `<button class="button primary" type="button" data-world-open-map="${escapeHtml(definition.id)}">Open ${escapeHtml(definition.shortName)} map</button>` : '';
  const editButton = streamlinedView() ? '' : `<button class="button quiet" type="button" data-world-edit-toggle>${worldEditing ? 'Done editing' : 'Edit text'}</button>`;
  let body = '';
  if (!location) {
    body = `
      <div class="world-actions">${openMapButton}${editButton}</div>
      <p class="world-description">${escapeHtml(LOCATION_WORLD_DESCRIPTIONS.town)}</p>
      <div class="world-section-heading"><div><h3>Village locations</h3><p>Open a building when you need its rooms, cozy hiding places, objects, traps, or NPC notes.</p></div></div>
      <div class="world-location-grid">${MAPS.filter((map) => map.parent).map((map) => {
        const entry = state.campaign.locations[map.id];
        return `<button type="button" class="world-location-card ${entry.unlocked === true ? 'unlocked' : entry.unlocked === false ? 'locked' : 'unresolved'}" data-world-select-map="${escapeHtml(map.id)}"><span><strong>${escapeHtml(map.name)}</strong><small>${lockText(entry.unlocked)} · ${entry.residents === null ? 'Residents not rolled' : `${entry.residents} residents`} · ${entry.world.contents.length} objects & traps</small></span><span>Inspect →</span></button>`;
      }).join('')}</div>
      <details class="world-details"${openAttribute(0, false)}><summary>NPCs & creatures in town · ${npcs.length}</summary><div class="room-npc-list">${npcs.map((token) => npcWorldCard(token, definition, null)).join('')}</div></details>
    `;
  } else {
    const world = location.world;
    const traps = world.contents.filter((item) => item.trapType);
    const magic = state.campaign.magicItems[definition.id];
    body = `
      <div class="world-actions">${openMapButton}${editButton}</div>
      ${worldEditing ? `<label class="world-description-field"><span>Read-aloud overview & atmosphere</span><textarea rows="4" data-world-field="description">${escapeHtml(world.description)}</textarea></label>` : `<p class="world-description">${escapeHtml(world.description)}</p>`}
      <div class="world-magic-line"><span><strong>Household magic:</strong> ${escapeHtml(definition.magicItem.name)} · ${escapeHtml(magic.status)}</span><button class="text-button" type="button" data-world-open-magic="${escapeHtml(definition.id)}">${magic.status === 'found' ? 'Reread' : 'DM preview'}</button></div>
      <p class="rules-note wake-rules"><strong>When noise might wake someone:</strong> roll one wake check for the whole location. Add ${WAKE_CHECK_MODIFIER} to the d20 and compare it with DC 10 + residents (currently DC ${locationStealthDc(state, definition.id)}). No goblin is chosen, typical rooms fail about one check in three, and nobody wakes unless you decide they do.</p>
      <details class="world-details"${openAttribute(0, true)}><summary>Cozies & exact locations · ${LOCATION_COZIES[definition.id]?.length ?? 0} known</summary>${renderCozySection(definition, location)}</details>
      <details class="world-details"${openAttribute(1, true)}><summary>Rooms, items & NPCs · ${roomAreas(definition).length} spaces</summary><div class="room-prose-grid">${roomAreas(definition).map((area) => renderRoomCard(definition, area, world, runtime, location)).join('')}</div></details>
      <details class="world-details"${openAttribute(2, true)}><summary>Booby traps · ${traps.length}</summary><p class="trap-marker-note">Use the numbered outlines to see each trap’s overlay of at most 2 × 2 grid squares on your DM map. Decide when someone triggers it and narrate the effect; moving on the map does not set it off.</p><div class="trap-prose-grid">${traps.map((item) => worldContentCard(item, definition)).join('')}</div></details>
    `;
  }
  elements.worldPanel.innerHTML = `
    <div class="section-heading"><div><p class="eyebrow">Read, describe & adjudicate</p><h2>${escapeHtml(definition.name)} · rooms, cozies & NPCs</h2></div><span class="count-badge">${worldEditing ? 'Editing text' : 'Clean prose view'}</span></div>
    <p class="module-guide">Use this as your room reference: read the atmosphere aloud, find exact cozy locations, check what each NPC knows, and roll a wake check only when you choose.</p>
    ${locationSelector(definition)}
    ${body}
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

function renderMagicDialog() {
  if (!elements.magicDialog.open) return;
  const definition = getMapDefinition(magicDialogMapId ?? state.currentMapId) ?? currentDefinition();
  const item = definition.magicItem;
  if (!item) {
    elements.magicDialog.close();
    return;
  }
  const progress = state.campaign.magicItems[definition.id];
  const found = progress.status === 'found';
  elements.magicDialogTitle.textContent = found ? 'You found …' : `${item.name} · DM preview`;
  elements.magicDialogContent.innerHTML = `
    ${found ? `<h3 class="magic-found-name">${escapeHtml(item.name)}</h3><p>${escapeHtml(item.result)}</p><p class="rules-note">The DM will help you interact with it and narrate what happens next.</p>` : `<p class="rules-note">Hidden from players · DM preview only</p><p>Move a goblin onto this furniture square to trigger the discovery popup.</p><p>${escapeHtml(item.result)}</p>`}
    <div class="modal-actions"><button class="button primary" type="button" data-magic-dialog-close>Continue</button></div>
  `;
}

function renderWeaponGuide() {
  elements.weaponGuideContent.innerHTML = `
    <p class="rules-note">App-defined table aids, not PDF stats. Roll d20 + the listed attack against AC; do not add another ability modifier. Every HP loss is nonlethal. Select a creature on the DM dashboard to edit its weapon and roll an attack. At 0 HP, the DM chooses K/O or fled for any creature.</p>
    <div class="weapon-guide-table-wrap">
      <table>
        <thead><tr><th>Category & examples</th><th>Attack</th><th>Damage</th><th>Range & effect</th></tr></thead>
        <tbody>${WEAPON_CATEGORIES.map((category) => `<tr data-weapon-category="${escapeHtml(category.id)}"><td><strong>${escapeHtml(category.name)}</strong><span>${escapeHtml(category.examples)}</span></td><td>d20 +${category.attack} vs AC</td><td>${category.damage === '0' ? 'No HP damage' : `${escapeHtml(category.damage)} nonlethal`}</td><td>${escapeHtml(category.range)}<span>${escapeHtml(category.effect)}</span></td></tr>`).join('')}</tbody>
      </table>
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
  const hpSegments = Array.from({ length: 20 }, (_, index) => `<span class="inspector-hp-segment${index < Math.ceil(hpRatio * 20) ? ' active' : ''}"></span>`).join('');
  const weapon = getWeaponCategory(token.weaponId);
  const weaponName = token.weaponName || weapon.name;
  const outcomeLabel = token.combatOutcome === 'ko' ? 'K/O' : token.combatOutcome === 'fled' ? 'Fled' : 'Choose K/O or fled';
  const hpStatus = token.hp === 0 ? `0 HP · ${outcomeLabel} · nonlethal` : hpRatio <= 0.25 ? 'Low HP · 25% or less' : hpRatio < 0.5 ? 'Below half HP' : hpRatio < 1 ? 'Above half HP' : 'Full HP';
  const gubbin = token.gubbinId === null ? null : GUBBINS[Number(token.gubbinId)];
  elements.tokenInspectorContent.innerHTML = `
    <div class="selected-heading">
      <span class="roster-token ${escapeHtml(token.kind)}" style="--token-color: ${escapeHtml(token.color)}">${escapeHtml(initials(token.name))}</span>
      <div class="selected-heading-copy"><h2>${escapeHtml(token.name)}</h2><p>${escapeHtml(formatKind(token))}${token.sleeping ? ' · Sleeping' : ''}</p></div>
      <span class="selected-position">SQ ${token.x + 1}·${token.y + 1}</span>
    </div>
    <p class="module-guide">Use this as the creature’s combat reference. DM damage and healing update this HP scale, the map token, the roster, and the main dashboard together.</p>
    <div class="inspector-hp-block">
      <div class="hp-label-row"><span>HP scale</span><strong class="inspector-hp-number">${token.hp}<small> / ${token.maxHp} HP</small></strong></div>
      <div class="inspector-hp-scale${hpRatio <= 0.25 ? ' low' : ''}" data-inspector-hp-scale role="meter" aria-valuemin="0" aria-valuemax="${token.maxHp}" aria-valuenow="${token.hp}" aria-valuetext="${token.hp} of ${token.maxHp} HP" aria-label="${escapeHtml(token.name)} hit points">
        <div class="inspector-hp-segments" aria-hidden="true">${hpSegments}</div>
        <div class="inspector-hp-ticks" aria-hidden="true"><span>0</span><span>25%</span><span>50%</span><span>75%</span><span>Full</span></div>
      </div>
      <p class="inspector-hp-status${hpRatio <= 0.25 ? ' low' : ''}">${hpStatus}</p>
    </div>
    <div class="inspector-stat-grid">
      <span>AC<strong>${token.ac ?? '—'}</strong></span><span>Speed<strong>${token.speed ?? '—'} ft</strong></span>
      <span>Stealth<strong>${token.stealth >= 0 ? '+' : ''}${token.stealth ?? 0}</strong></span><span>Exhaustion<strong>${token.exhaustion}</strong></span>
    </div>
    <section class="inspector-weapon" data-inspector-weapon>
      <div class="inspector-weapon-heading"><span>Weapon</span><strong>${escapeHtml(weaponName)}</strong></div>
      <p>${escapeHtml(weapon.name)} · ${escapeHtml(weapon.examples)}</p>
      <div class="inspector-weapon-stats">
        <span>Attack<strong>d20 +${weapon.attack} vs AC</strong></span>
        <span>Damage<strong>${weapon.damage === '0' ? 'No HP damage' : `${escapeHtml(weapon.damage)} nonlethal`}</strong></span>
        <span>Range<strong>${escapeHtml(weapon.range)}</strong></span>
      </div>
      <p class="inspector-weapon-effect">${escapeHtml(weapon.effect)}</p>
    </section>
    <p class="token-ability">${escapeHtml(token.ability || 'No special abilities recorded.')}</p>
    ${gubbin ? `<p class="gubbin-note"><strong>${escapeHtml(gubbin.name)}</strong> · ${escapeHtml(gubbin.description)}</p>` : ''}
    ${state.dmMode ? `
      ${renderAttackPanel(token)}
      <div class="inspector-hp-controls" role="group" aria-label="Modify ${escapeHtml(token.name)} HP">
        ${[-5, -1, 1, 5].map((delta) => `<button type="button" data-inspector-hp-delta="${delta}" data-token-id="${escapeHtml(token.id)}"${(delta < 0 && token.hp === 0) || (delta > 0 && token.hp === token.maxHp) ? ' disabled' : ''}>${delta > 0 ? '+' : ''}${delta} HP</button>`).join('')}
      </div>
      ${renderOutcomeControls(token)}
      ${token.kind !== 'player' ? `<button class="button secondary full-width" type="button" data-inspector-sleep="${escapeHtml(token.id)}">${token.sleeping ? 'Wake at DM discretion' : 'Put to sleep'}</button>` : ''}
      <p class="rules-note">Use −5 or −1 for nonlethal damage and +1 or +5 for healing. At 0 HP the DM chooses K/O or fled for any creature, including NPCs; healing above 0 clears the outcome. Fled tokens remain until you narrate their escape.</p>
    ` : '<p class="rules-note">Stat block and weapon shared by the DM · HP and outcome controls remain DM-only.</p>'}
  `;
}

function openMagicDialog(mapId = state.currentMapId) {
  const definition = getMapDefinition(mapId);
  if (watchOnly || !definition?.magicItem) return;
  magicDialogMapId = mapId;
  if (!elements.magicDialog.open) elements.magicDialog.showModal();
  renderMagicDialog();
}

function openTokenInspector(tokenId) {
  if (watchOnly) return;
  const token = currentRuntimeMap().tokens.find((item) => item.id === tokenId);
  if (!isTokenVisible(token)) return;
  if (selectedTokenId !== tokenId) {
    attackTargetId = null;
    lastAttackResult = null;
  }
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
  renderPursuit();
  renderHeat();
  renderCampaign();
  renderUrge();
  renderEntry();
  renderWorld();
  renderMagicDialog();
  renderWeaponGuide();
  renderTokenInspector();
}

function commitMovement(nextState) {
  const mapId = state.currentMapId;
  const discovered = state.campaign.magicItems[mapId]?.status === 'hidden' && nextState.campaign.magicItems[mapId]?.status === 'found';
  commit(nextState);
  if (discovered) openMagicDialog();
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
  commit(next, `Quarter ${quarter.number} · Weather rolled: ${getWeather(next.campaign.weather).name} · ${unlockText} unlocked, not triggered · Heat scale reset to 0.`);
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
  if (handleAttackButton(event) || handleOutcomeButton(event)) return;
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
  if (exhaustionButton && state.dmMode && !streamlinedView()) {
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
  if (handleAttackChange(event)) return;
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
  if (watchOnly || !state.dmMode) return;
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
      commit(next, `Quarter ${next.campaign.quarter.number} timer restarted at 30:00 · Weather, Heat, and scale preserved.`);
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
});

elements.heatPanel.addEventListener('click', (event) => {
  if (watchOnly || !state.dmMode) return;
  const scaleButton = event.target.closest('[data-heat-scale-delta]');
  if (scaleButton) {
    const previous = state.campaign.heat.triggered;
    try {
      const next = adjustHeatScale(state, Number(scaleButton.dataset.heatScaleDelta));
      const triggered = next.campaign.heat.triggered;
      const scale = next.campaign.heat.scale;
      const message = triggered > previous
        ? `Heat scale ${scale} · Heat ${previous + 1}${triggered > previous + 1 ? `–${triggered}` : ''} triggered automatically · Conditions persist.`
        : `Heat scale ${scale} · Active Heat conditions remain persistent.`;
      commit(next, message);
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  const interaction = event.target.closest('[data-heat-interaction]');
  if (interaction) interactWithHeatCondition(interaction.dataset.heatInteraction);
});

elements.urgePanel.addEventListener('click', (event) => {
  if (watchOnly || !state.dmMode) return;
  if (streamlinedView()) {
    if (event.target.closest('[data-draw-urge]')) {
      manualUrgeRoll = Math.floor(Math.random() * 6) + 1;
      renderUrge();
    }
    return;
  }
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

elements.pursuitPanel.addEventListener('change', (event) => {
  if (watchOnly || !state.dmMode) return;
  const field = event.target.closest('[data-campaign-field="adventurer"]');
  if (!field) return;
  try {
    commit(setAdventurer(state, field.value));
  } catch (error) {
    showToast(error.message);
  }
});

elements.campaignPanel.addEventListener('change', (event) => {
  if (watchOnly || !state.dmMode) return;
  const field = event.target.closest('[data-campaign-field]');
  if (field) {
    try {
      commit(field.dataset.campaignField === 'weather' ? setWeather(state, field.value) : setAdventurer(state, field.value));
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  const scoringMode = event.target.closest('[data-cozy-scoring-mode]');
  if (scoringMode) {
    try {
      commit(setScoringMode(state, scoringMode.value));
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

elements.pursuitPanel.addEventListener('click', (event) => {
  if (watchOnly || !state.dmMode) return;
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
  if (pursuit) changePursuit(Number(pursuit.dataset.pursuitDelta));
});

elements.campaignPanel.addEventListener('click', (event) => {
  if (watchOnly || !state.dmMode) return;
  if (streamlinedView() && !event.target.closest('[data-roll-cozies]')) return;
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
  worldEditing = false;
  entryMapId = mapId;
  entryActorId = null;
  entryRollTarget = 'external';
  entryRollValue = '';
  if (state.currentMapId !== 'town' && mapId !== state.currentMapId) navigateTo(mapId);
  else render();
}

elements.entryPanel.addEventListener('input', (event) => {
  if (watchOnly || !state.dmMode) return;
  const input = event.target.closest('[data-entry-roll]');
  if (input) entryRollValue = input.value;
});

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
    return;
  }
  const targetSelect = event.target.closest('[data-entry-target]');
  if (targetSelect) {
    entryRollTarget = targetSelect.value;
    entryRollValue = '';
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
      entryRollTarget = 'external';
      entryRollValue = '';
      commit(next, `${focusedDefinition().name} · Defense DC ${location.defenseDc} · ${location.residents} residents · ${lockText(location.unlocked)}.`);
      return;
    }
    if (event.target.closest('[data-entry-record-roll]')) {
      const actor = focusedActor();
      const roomId = entryRollTarget === 'external' ? null : entryRollTarget;
      const next = recordEntryRoll(state, Number(entryRollValue), mapId, roomId, actor?.id ?? null);
      entryRollValue = '';
      if (next === state) {
        render();
        showToast('That entry is already unlocked.');
        return;
      }
      const check = next.campaign.locations[mapId].lastEntryCheck;
      commit(next, `${check.actorName} · ${roomId ?? 'external entry'} · real-life d20 ${check.roll} ${check.modifier >= 0 ? '+' : ''}${check.modifier} = ${check.total} vs DC ${check.dc} · ${check.success ? 'Success · Unlocked.' : 'Failure · Still locked.'}`);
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
      entryRollTarget = 'external';
      entryRollValue = '';
      worldEditing = false;
      render();
      return;
    }
    const openMap = event.target.closest('[data-world-open-map]');
    if (openMap) {
      navigateTo(openMap.dataset.worldOpenMap);
      return;
    }
    if (!streamlinedView() && event.target.closest('[data-world-edit-toggle]')) {
      worldEditing = !worldEditing;
      renderWorld();
      return;
    }
    const mapId = focusedDefinition().id;
    const location = state.campaign.locations[mapId];
    if (event.target.closest('[data-generate-special-cozy]') && location) {
      const next = rollCozyDiscovery(state, mapId, { category: 'general', kind: 'special' });
      const discovery = next.campaign.locations[mapId].cozyDiscovery;
      const item = discovery.items[0];
      commit(next, discovery.success ? `${item.name} found · ${item.location.label} · square ${item.location.x + 1}, ${item.location.y + 1}.` : `No special cozy · d100 ${discovery.roll} vs ${discovery.chance}%.`);
      return;
    }
    const collectButton = event.target.closest('[data-collect-cozy]');
    if (collectButton && location) {
      const itemIndex = Number(collectButton.dataset.collectCozy);
      const next = collectCozy(state, mapId, itemIndex);
      const item = next.campaign.locations[mapId].cozyDiscovery.items[itemIndex];
      commit(next, `${item.name} collected · Added to the shared campaign inventory.`);
      return;
    }
    const magicButton = event.target.closest('[data-world-open-magic]');
    if (magicButton) {
      openMagicDialog(magicButton.dataset.worldOpenMagic);
      return;
    }
    const stealthButton = event.target.closest('[data-stealth-resident]');
    if (stealthButton) {
      const next = rollStealthCheck(state, stealthButton.dataset.stealthResident, Math.random, mapId);
      const check = next.campaign.locations[mapId].lastStealthCheck;
      commit(next, `Group wake check · d20 ${check.roll} + ${check.modifier} = ${check.total} vs DC ${check.dc} · ${check.success ? 'Success' : 'Failure'} · ${check.residentName} remains asleep unless you wake them.`);
      return;
    }
    const sleepButton = event.target.closest('[data-sleep-toggle]');
    if (sleepButton) {
      const resident = state.maps[mapId].tokens.find((token) => token.id === sleepButton.dataset.sleepToggle);
      if (!resident) return;
      const sleeping = !resident.sleeping;
      commit(setTokenSleep(state, resident.id, sleeping, mapId), `${resident.name} ${sleeping ? 'is now sleeping' : 'woken at DM discretion'} · Movement and stealth rolls never change sleep automatically.`);
    }
  } catch (error) {
    showToast(error.message);
  }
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
  if (event.target.closest('[data-magic-dialog-close]')) elements.magicDialog.close();
});
elements.magicDialog.addEventListener('click', (event) => {
  if (event.target === elements.magicDialog) elements.magicDialog.close();
});
elements.tokenInspectorClose.addEventListener('click', () => elements.tokenInspector.close());
elements.tokenInspectorContent.addEventListener('click', (event) => {
  if (handleAttackButton(event) || handleOutcomeButton(event)) return;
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
elements.tokenInspectorContent.addEventListener('change', (event) => {
  handleAttackChange(event);
});
elements.tokenInspector.addEventListener('click', (event) => {
  if (event.target === elements.tokenInspector) elements.tokenInspector.close();
});

elements.viewModeToggle.addEventListener('click', () => {
  if (watchOnly || !state.dmMode) return;
  viewMode = streamlinedView() ? 'full' : 'streamlined';
  manualUrgeRoll = null;
  if (streamlinedView()) worldEditing = false;
  let preferenceSaved = true;
  try {
    localStorage.setItem(VIEW_MODE_KEY, viewMode);
  } catch {
    preferenceSaved = false;
  }
  render();
  showToast(preferenceSaved
    ? `${streamlinedView() ? 'Streamlined' : 'Full'} Mode · Campaign, tokens, scoring, and Heat unchanged.`
    : `${streamlinedView() ? 'Streamlined' : 'Full'} Mode for this tab · Browser preference storage is unavailable.`);
});

elements.quickStartOpen.addEventListener('click', () => {
  if (watchOnly) return;
  elements.quickStartDialog.showModal();
});
elements.quickStartClose.addEventListener('click', () => elements.quickStartDialog.close());

elements.resetEverything.addEventListener('click', () => elements.resetDialog.showModal());
elements.resetCancel.addEventListener('click', () => elements.resetDialog.close());
elements.resetConfirm.addEventListener('click', () => {
  state = newGameState();
  selectedTokenId = null;
  activeTool = 'move';
  activeFilter = 'all';
  worldEditing = false;
  manualUrgeRoll = null;
  magicDialogMapId = null;
  entryMapId = 'town';
  entryActorId = null;
  entryRollTarget = 'external';
  entryRollValue = '';
  if (elements.magicDialog.open) elements.magicDialog.close();
  if (elements.tokenInspector.open) elements.tokenInspector.close();
  persist();
  elements.resetDialog.close();
  render();
  showToast('Everything reset · Maps, campaign progress, and prepopulated world prompts restored.');
});

[elements.addTokenDialog, elements.resetDialog, elements.quarterResetDialog, elements.quickStartDialog].forEach((dialog) => {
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
  let next = advanceQuarters(state, now, Math.random);
  if (!streamlinedView()) next = advanceUrge(next, now, Math.random);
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
        : `Quarter ${state.campaign.quarter.number} · Weather rolled: ${getWeather(state.campaign.weather).name} · Thresholds unlocked, not triggered · Heat scale reset to 0.`);
    } else if (urgeChanged && state.campaign.urge.current) {
      const urge = GOBLIN_URGES[state.campaign.urge.current.roll - 1];
      showToast(`Goblin Urge · d6 ${state.campaign.urge.current.roll} ${urge.name} · ${urge.text}`);
    } else if (chaseStarted) {
      showToast('Final pursuit triggered · The chase stays in town with all Heat conditions active.');
    }
  } else {
    renderClocks();
  }
}, 1000);

render();
updateSaveStatus();
if (watchOnly) displaySync.request();
else displaySync.broadcast();
