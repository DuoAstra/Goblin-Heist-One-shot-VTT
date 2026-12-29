import {
  ADVENTURERS,
  GOBLINS,
  GUBBINS,
  MAPS,
  MAP_DIMENSIONS,
  REQUIRED_COZIES,
  SANTA,
  SPECIAL_COZIES,
  WEATHER,
  getAdventurer,
  getMapDefinition,
  getWeather,
} from './data.js';
import { renderRoomArt } from './room-images.js';
import {
  addCampaignCharacter,
  addToken,
  adjustHp,
  adjustPursuit,
  advanceCountdown,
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
} from './model.js';

const STORAGE_KEY = 'goblin-heist-vtt:v2';
const LEGACY_STORAGE_KEY = 'goblin-heist-vtt:v1';
const elements = {
  saveStatus: document.querySelector('#save-status'),
  viewToggle: document.querySelector('#view-toggle'),
  viewToggleLabel: document.querySelector('#view-toggle-label'),
  playerExit: document.querySelector('#player-exit'),
  locationList: document.querySelector('#location-list'),
  campaignPanel: document.querySelector('#campaign-panel'),
  locationPanel: document.querySelector('#location-panel'),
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
  toast: document.querySelector('#toast'),
};

let storageFailed = false;
let selectedTokenId = null;
let activeTool = 'move';
let activeFilter = 'all';
let fogPainting = false;
let focusTokenAfterRender = null;
let toastTimeout = null;

function loadState() {
  let saved = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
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
  return Boolean(token) && (state.dmMode || token.kind === 'player');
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
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageFailed = false;
  } catch {
    storageFailed = true;
  }
  updateSaveStatus();
}

function commit(nextState, message = '') {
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
  try {
    selectedTokenId = null;
    activeTool = 'move';
    commit(navigate(state, mapId));
  } catch (error) {
    showToast(error.message);
  }
}

function selectToken(tokenId, focusMap = false) {
  const token = currentRuntimeMap().tokens.find((item) => item.id === tokenId);
  if (!isTokenVisible(token) || (!state.dmMode && token.kind !== 'player')) return;
  selectedTokenId = tokenId;
  if (focusMap) focusTokenAfterRender = tokenId;
  render();
}

function toggleView() {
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
  document.body.dataset.weather = state.campaign.weather;
  elements.viewToggle.setAttribute('aria-pressed', String(state.dmMode));
  elements.viewToggle.title = state.dmMode ? 'Switch to player view (V)' : 'Switch to DM view (V)';
  elements.viewToggleLabel.textContent = state.dmMode ? 'DM view' : 'Player view';
  elements.playerExit.hidden = state.dmMode;
  document.querySelectorAll('.dm-only').forEach((element) => {
    element.hidden = !state.dmMode;
  });
}

function renderLocations() {
  elements.locationList.innerHTML = MAPS.map((map, index) => {
    const active = map.id === state.currentMapId;
    return `
      <button class="location-button${active ? ' active' : ''}" type="button" data-map-id="${escapeHtml(map.id)}"${active ? ' aria-current="page"' : ''}>
        <span class="location-index">${String(index + 1).padStart(2, '0')}</span>
        <span class="location-copy"><strong>${escapeHtml(map.shortName)}</strong><small>${escapeHtml(map.subtitle)}</small></span>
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
  elements.mapDescription.textContent = definition.description;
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
  if (activeTool === 'fog') {
    elements.mapHint.textContent = 'Drag across town squares to hide them from player view.';
  } else if (activeTool === 'reveal') {
    elements.mapHint.textContent = 'Drag across town squares to reveal them.';
  } else if (!state.dmMode) {
    elements.mapHint.textContent = definition.fogMode === 'town'
      ? 'Move goblins to reveal fog · Click buildings to enter · V or Escape returns to DM.'
      : 'Move goblins · Click closed doors to open rooms and exits to return to town.';
  } else if (definition.fogMode === 'rooms') {
    elements.mapHint.textContent = 'Click doors to open or close rooms · Select a creature, then choose a square.';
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

function renderPortals(definition, grid, exits = false) {
  const portals = exits ? definition.exits : definition.houses;
  const compact = grid.cellSize < 80;
  const labelWidth = compact ? 72 : 144;
  const labelHeight = compact ? 26 : 46;
  return portals.map((portal) => {
    const x = portal.x * grid.cellSize;
    const y = portal.y * grid.cellSize;
    const width = portal.width * grid.cellSize;
    const height = portal.height * grid.cellSize;
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    return `
      <g class="house-marker${exits ? ' exit-marker' : ''}">
        <rect class="house-zone" x="${x + 3}" y="${y + 3}" width="${Math.max(0, width - 6)}" height="${Math.max(0, height - 6)}" rx="6"/>
        <g transform="translate(${centerX} ${centerY})">
          <rect class="house-label-bg" x="${-labelWidth / 2}" y="${-labelHeight / 2}" width="${labelWidth}" height="${labelHeight}" rx="7"/>
          <text class="house-label-title${compact ? ' compact' : ''}" text-anchor="middle" y="${compact ? -2 : -3}">${escapeHtml(portal.label.toUpperCase())}</text>
          <text class="house-label-subtitle${compact ? ' compact' : ''}" text-anchor="middle" y="${compact ? 8 : 13}">${exits ? 'TOWN' : 'ENTER'}</text>
        </g>
      </g>
    `;
  }).join('');
}

function renderDoors(definition, grid) {
  return definition.doorRooms.map((room) => {
    const open = currentRuntimeMap().doors[room.id];
    const x = room.door.x * grid.cellSize;
    const y = room.door.y * grid.cellSize;
    const size = grid.cellSize;
    return `
      <g class="door-marker">
        <rect class="door-cell-marker ${open ? 'open' : 'closed'}" x="${x + 5}" y="${y + 5}" width="${size - 10}" height="${size - 10}" rx="6"/>
        <text x="${x + size / 2}" y="${y + size / 2 + 3}" text-anchor="middle" class="door-label">${open ? 'OPEN' : 'DOOR'}</text>
        <title>${escapeHtml(room.name)} · ${open ? 'Open' : 'Closed'}</title>
      </g>
    `;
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
  return cells.join('');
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

function renderToken(token, grid) {
  const scale = grid.cellSize / 80;
  const centerX = token.x * grid.cellSize + grid.cellSize / 2;
  const centerY = token.y * grid.cellSize + grid.cellSize / 2;
  const selected = token.id === selectedTokenId;
  const hpRatio = Math.max(0, Math.min(1, token.hp / token.maxHp));
  const label = `${token.name}, ${formatKind(token)}, ${token.hp} of ${token.maxHp} HP${token.exhaustion ? `, exhaustion ${token.exhaustion}` : ''}`;
  return `
    <g class="token ${escapeHtml(token.kind)}${selected ? ' selected' : ''}" data-token-id="${escapeHtml(token.id)}" transform="translate(${centerX} ${centerY})" role="button" tabindex="0" aria-label="${escapeHtml(label)}" style="--token-color: ${escapeHtml(token.color)}">
      <title>${escapeHtml(label)}</title>
      <circle class="token-shadow" cy="${4 * scale}" r="${28 * scale}"/>
      <circle class="token-ring" r="${27 * scale}"/>
      <circle class="token-body" r="${21 * scale}"/>
      <text class="token-initials" text-anchor="middle" y="${5 * scale}" font-size="${15 * scale}">${escapeHtml(initials(token.name))}</text>
      <rect class="token-hp-track" x="${-23 * scale}" y="${31 * scale}" width="${46 * scale}" height="${6 * scale}" rx="${3 * scale}"/>
      <rect class="token-hp-fill${hpRatio <= 0.25 ? ' low' : ''}" x="${-22 * scale}" y="${32 * scale}" width="${44 * hpRatio * scale}" height="${4 * scale}" rx="${2 * scale}"/>
      <text class="token-name" text-anchor="middle" y="${55 * scale}" font-size="${12 * scale}">${escapeHtml(token.name)}</text>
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
          <path d="M0 0v12" stroke="#d7aa5b" stroke-opacity=".09" stroke-width="3"/>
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
        <p>Choose a token on the map or in the roster to move it and view its campaign details.</p>
      </div>
    `;
    return;
  }
  const hpRatio = Math.max(0, Math.min(1, token.hp / token.maxHp));
  const gubbin = token.gubbinId === null ? null : GUBBINS[Number(token.gubbinId)];
  elements.selectedPanel.innerHTML = `
    <div class="selected-heading">
      <span class="roster-token ${escapeHtml(token.kind)}" style="--token-color: ${escapeHtml(token.color)}">${escapeHtml(initials(token.name))}</span>
      <div class="selected-heading-copy"><h2>${escapeHtml(token.name)}</h2><p>${escapeHtml(formatKind(token))}</p></div>
      <span class="selected-position">SQ ${token.x + 1}·${token.y + 1}</span>
    </div>
    <div class="hp-label-row"><span>Hit points</span><strong>${token.hp} / ${token.maxHp}</strong></div>
    <div class="hp-track" aria-label="${token.hp} of ${token.maxHp} hit points"><span class="${hpRatio <= 0.25 ? 'low' : ''}" style="width: ${hpRatio * 100}%"></span></div>
    ${token.ac !== null || token.speed !== null ? `<div class="token-traits"><span>AC ${token.ac ?? '—'}</span><span>Speed ${token.speed ?? '—'} ft</span><span>Exhaustion ${token.exhaustion}</span></div>` : ''}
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
          <span class="token-copy"><strong>${escapeHtml(token.name)}</strong><small>${escapeHtml(formatKind(token))} · Square ${token.x + 1}, ${token.y + 1}</small></span>
        </button>
        <span class="token-hp-summary"><strong class="${hpRatio <= 0.25 ? 'low' : ''}">${token.hp}</strong><small>/ ${token.maxHp} HP</small></span>
        <div class="hp-track"><span class="${hpRatio <= 0.25 ? 'low' : ''}" style="width: ${hpRatio * 100}%"></span></div>
      </div>
    `;
  }).join('');
}

function renderCharacterTemplates() {
  elements.characterTemplates.innerHTML = [...GOBLINS, SANTA].map((character) => `
    <button type="button" data-character-id="${escapeHtml(character.id)}" class="character-template${character.id === SANTA.id ? ' santa-template' : ''}">
      <span class="roster-token ${escapeHtml(character.kind)}" style="--token-color: ${escapeHtml(character.color)}">${escapeHtml(initials(character.name))}</span>
      <span><strong>${escapeHtml(character.name)}</strong><small>${character.id === SANTA.id ? 'Special guest' : 'Goblin'} · ${character.hp} HP</small></span>
    </button>
  `).join('');
}

function renderCampaign() {
  const weather = getWeather(state.campaign.weather);
  const adventurer = getAdventurer(state.campaign.adventurerId);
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
      <p class="rules-note">Pursuit threshold ${adventurer.threshold} · ${escapeHtml(adventurer.ability)}</p>
      <button class="button secondary full-width" type="button" data-place-adventurer>Place ${escapeHtml(adventurer.name)} on this map</button>
      <div class="pursuit-editor"><span>Pursuit level</span><div><button type="button" data-pursuit-delta="-1"${campaign.pursuitLevel === 0 ? ' disabled' : ''}>−</button><strong class="${campaign.pursuitLevel >= adventurer.threshold ? 'threshold-reached' : ''}">${campaign.pursuitLevel} / ${adventurer.threshold}</strong><button type="button" data-pursuit-delta="1">+</button></div></div>
      ${campaign.pursuitLevel >= adventurer.threshold ? '<p class="threshold-note">Threshold reached · Prepare for confrontation.</p>' : ''}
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

function renderLocation() {
  const definition = currentDefinition();
  if (!definition.parent) {
    const weather = getWeather(state.campaign.weather);
    elements.locationPanel.innerHTML = `
      <p class="eyebrow">Outdoor rules</p><h2>Village conditions</h2>
      <p class="rules-note">Night · Darkness blinds · Dim light gives −5 passive Perception.</p>
      <p class="rules-note">Snow is difficult terrain · Extreme Cold DC ${weather.coldDc} · ${escapeHtml(weather.visibility)}.</p>
      <p class="rules-note">Roll a special event when entering or leaving a location. Indoor warmth removes 1 exhaustion per 10 real-time minutes.</p>
    `;
    return;
  }
  const location = state.campaign.locations[definition.id];
  const stealthDc = location.residents === null ? '—' : 10 + location.residents;
  elements.locationPanel.innerHTML = `
    <p class="eyebrow">Location rules</p><h2>Defenses & residents</h2>
    <p class="rules-note">${escapeHtml(definition.rules.defense.label)} · ${escapeHtml(definition.rules.residents.label)}</p>
    <div class="location-numbers">
      <label class="compact-field">Defense DC<input type="number" min="0" max="999" data-location-field="defenseDc" value="${location.defenseDc ?? ''}" placeholder="Roll"></label>
      <label class="compact-field">Residents<input type="number" min="0" max="999" data-location-field="residents" value="${location.residents ?? ''}" placeholder="Roll"></label>
    </div>
    <label class="check-field"><input type="checkbox" data-location-field="unlocked"${location.unlocked ? ' checked' : ''}> Doors unlocked</label>
    <p class="stealth-dc">Stealth DC <strong>${stealthDc}</strong> · 10 + residents</p>
    <button class="button secondary full-width" type="button" data-roll-location>Roll defense & residents</button>
    <div class="door-controls"><h3>Room doors</h3>${definition.doorRooms.map((room) => `<button type="button" data-door-toggle="${escapeHtml(room.id)}" class="${currentRuntimeMap().doors[room.id] ? 'open' : 'closed'}"><span>${escapeHtml(room.name)}</span><strong>${currentRuntimeMap().doors[room.id] ? 'Open' : 'Closed'}</strong></button>`).join('')}</div>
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
  const effectText = countdown.effect === 'pursuit' ? 'Pursuit +1 on completion' : countdown.effect === 'failure' ? 'Campaign failure on completion' : 'General purpose timer';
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
  renderCampaign();
  renderLocation();
  renderCountdown();
  renderTimer();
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
    commit(moveToken(state, token.id, x, y));
  } catch (error) {
    showToast(error.message);
  }
}

function handleCell(x, y) {
  const definition = currentDefinition();
  const door = doorAt(definition, x, y);
  if (door && !currentRuntimeMap().doors[door.id]) {
    commit(setDoor(state, door.id, true), `${door.name} opened · Its room is revealed.`);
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

elements.viewToggle.addEventListener('click', toggleView);
elements.playerExit.addEventListener('click', toggleView);

document.addEventListener('keydown', (event) => {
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
  const tokenElement = event.target.closest('[data-token-id]');
  if (tokenElement) {
    selectToken(tokenElement.dataset.tokenId);
    return;
  }
  const cell = event.target.closest('[data-cell]');
  if (!cell || activeTool !== 'move') return;
  const [x, y] = cell.dataset.cell.split(',').map(Number);
  handleCell(x, y);
});

elements.mapContainer.addEventListener('keydown', (event) => {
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
    commit(moveToken(state, tokenId, token.x + direction[0], token.y + direction[1]));
  } catch (error) {
    focusTokenAfterRender = null;
    showToast(error.message);
  }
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
  const pursuit = event.target.closest('[data-pursuit-delta]');
  if (pursuit) {
    commit(adjustPursuit(state, Number(pursuit.dataset.pursuitDelta)));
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

elements.locationPanel.addEventListener('change', (event) => {
  const field = event.target.closest('[data-location-field]');
  if (!field || !currentDefinition().parent) return;
  const name = field.dataset.locationField;
  let value = field.value;
  if (name === 'unlocked') value = field.checked;
  if (name === 'defenseDc' || name === 'residents') value = value === '' ? null : Number(value);
  try {
    commit(updateLocation(state, state.currentMapId, { [name]: value }));
  } catch (error) {
    showToast(error.message);
  }
});

elements.locationPanel.addEventListener('click', (event) => {
  const doorButton = event.target.closest('[data-door-toggle]');
  if (doorButton) {
    const room = currentDefinition().doorRooms.find((item) => item.id === doorButton.dataset.doorToggle);
    if (!room) return;
    const open = !currentRuntimeMap().doors[room.id];
    try {
      commit(setDoor(state, room.id, open), `${room.name} ${open ? 'opened' : 'closed'}.`);
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  if (!event.target.closest('[data-roll-location]')) return;
  try {
    const next = rollLocation(state);
    const location = next.campaign.locations[state.currentMapId];
    commit(next, `Defense DC ${location.defenseDc} · ${location.residents} residents · Stealth DC ${10 + location.residents}.`);
  } catch (error) {
    showToast(error.message);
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

[elements.addTokenDialog, elements.resetDialog].forEach((dialog) => {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
});

setInterval(() => {
  if (state.timer.running) renderTimer();
  const effect = state.countdown.effect;
  const next = advanceCountdown(state);
  if (next !== state) {
    state = next;
    persist();
    renderCountdown();
    renderCampaign();
    showToast(effect === 'pursuit' ? '30 minutes elapsed · Pursuit increased by 1.' : effect === 'failure' ? 'Three hours elapsed · The campaign ends in failure.' : 'Countdown complete.');
  } else if (state.countdown.running) {
    renderCountdown();
  }
}, 1000);

render();
updateSaveStatus();
