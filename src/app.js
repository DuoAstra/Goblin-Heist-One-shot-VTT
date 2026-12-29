import { GRID, MAPS, getMapDefinition } from './data.js';
import {
  addToken,
  adjustHp,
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
} from './model.js';

const STORAGE_KEY = 'goblin-heist-vtt:v1';
const elements = {
  saveStatus: document.querySelector('#save-status'),
  viewToggle: document.querySelector('#view-toggle'),
  viewToggleLabel: document.querySelector('#view-toggle-label'),
  locationList: document.querySelector('#location-list'),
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
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    storageFailed = true;
    return createInitialState();
  }
  if (!saved) {
    return createInitialState();
  }
  try {
    return normalizeState(JSON.parse(saved));
  } catch {
    return createInitialState();
  }
}

let state = loadState();

function escapeHtml(value) {
  const replacements = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  return String(value).replace(/[&<>"']/g, (character) => replacements[character]);
}

function currentDefinition() {
  return getMapDefinition(state.currentMapId);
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
  return name
    .trim()
    .split(/\s+/)
    .map((part) => Array.from(part)[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase() || '?';
}

function formatKind(kind) {
  if (kind === 'npc') return 'NPC';
  return kind.charAt(0).toUpperCase() + kind.slice(1);
}

function houseAt(definition, x, y) {
  return definition.houses.find((house) => (
    x >= house.x && x < house.x + house.width && y >= house.y && y < house.y + house.height
  ));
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
  toastTimeout = setTimeout(() => elements.toast.classList.remove('visible'), 2800);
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
  if (!isTokenVisible(token)) return;
  selectedTokenId = tokenId;
  if (focusMap) focusTokenAfterRender = tokenId;
  render();
}

function renderView() {
  if (!state.dmMode) activeTool = 'move';
  document.body.classList.toggle('player-view', !state.dmMode);
  elements.viewToggle.setAttribute('aria-pressed', String(state.dmMode));
  elements.viewToggle.title = state.dmMode ? 'Switch to player view' : 'Switch to DM view';
  elements.viewToggleLabel.textContent = state.dmMode ? 'DM view' : 'Player view';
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
        <span class="location-copy">
          <strong>${escapeHtml(map.shortName)}</strong>
          <small>${escapeHtml(map.subtitle)}</small>
        </span>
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
  document.querySelectorAll('[data-tool]').forEach((button) => {
    if (!(button instanceof HTMLButtonElement)) return;
    const active = button.dataset.tool === activeTool;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  elements.mapFrame.dataset.tool = activeTool;
  const token = currentToken();
  if (activeTool === 'fog') {
    elements.mapHint.textContent = 'Drag across squares to hide them from player view.';
  } else if (activeTool === 'reveal') {
    elements.mapHint.textContent = 'Drag across squares to reveal the map to players.';
  } else if (!state.dmMode) {
    elements.mapHint.textContent = token && canMoveToken(token)
      ? `${token.name} selected · Choose an open square or select a building to enter.`
      : 'Player view · Move a party token or select a building to enter.';
  } else if (token) {
    elements.mapHint.textContent = `${token.name} selected · Choose an open square${currentDefinition().houses.length ? ' or select a building to enter' : ''}.`;
  } else {
    elements.mapHint.textContent = `Select a creature, then choose a square${currentDefinition().houses.length ? '. Select a building to enter' : ''}.`;
  }
  const visibleCount = visibleTokens().length;
  const totalCount = currentRuntimeMap().tokens.length;
  elements.mapMeta.textContent = `${GRID.columns} × ${GRID.rows} grid · ${visibleCount}${visibleCount === totalCount ? '' : `/${totalCount}`} creatures`;
}

function renderGridLines() {
  const paths = [];
  for (let x = 0; x <= GRID.columns; x += 1) {
    paths.push(`M${x * GRID.cellSize} 0V${GRID.height}`);
  }
  for (let y = 0; y <= GRID.rows; y += 1) {
    paths.push(`M0 ${y * GRID.cellSize}H${GRID.width}`);
  }
  return `<path class="grid-lines" d="${paths.join(' ')}"/>`;
}

function renderHouses(definition) {
  return definition.houses.map((house) => {
    const x = house.x * GRID.cellSize;
    const y = house.y * GRID.cellSize;
    const width = house.width * GRID.cellSize;
    const height = house.height * GRID.cellSize;
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    return `
      <g class="house-marker">
        <rect class="house-zone" x="${x + 5}" y="${y + 5}" width="${width - 10}" height="${height - 10}" rx="9"/>
        <g transform="translate(${centerX} ${centerY})">
          <rect class="house-label-bg" x="-72" y="-23" width="144" height="46" rx="9"/>
          <text class="house-label-title" text-anchor="middle" y="-3">${escapeHtml(house.label.toUpperCase())}</text>
          <text class="house-label-subtitle" text-anchor="middle" y="13">CLICK TO ENTER</text>
        </g>
      </g>
    `;
  }).join('');
}

function renderCells(definition) {
  const cells = [];
  for (let y = 0; y < GRID.rows; y += 1) {
    for (let x = 0; x < GRID.columns; x += 1) {
      const house = houseAt(definition, x, y);
      const title = house ? `Enter ${house.name}` : `Square ${x + 1}, ${y + 1}`;
      cells.push(`
        <rect class="grid-cell${house ? ' house-cell' : ''}" x="${x * GRID.cellSize}" y="${y * GRID.cellSize}" width="${GRID.cellSize}" height="${GRID.cellSize}" data-cell="${cellKey(x, y)}">
          <title>${escapeHtml(title)}</title>
        </rect>
      `);
    }
  }
  return cells.join('');
}

function renderFog() {
  return currentRuntimeMap().fog.map((key) => {
    const [x, y] = key.split(',').map(Number);
    return `<rect class="fog-cell ${state.dmMode ? 'dm-fog' : 'player-fog'}" x="${x * GRID.cellSize}" y="${y * GRID.cellSize}" width="${GRID.cellSize}" height="${GRID.cellSize}"/>`;
  }).join('');
}

function renderToken(token) {
  const centerX = token.x * GRID.cellSize + GRID.cellSize / 2;
  const centerY = token.y * GRID.cellSize + GRID.cellSize / 2;
  const selected = token.id === selectedTokenId;
  const hpRatio = Math.max(0, Math.min(1, token.hp / token.maxHp));
  const label = `${token.name}, ${formatKind(token.kind)}, ${token.hp} of ${token.maxHp} HP`;
  return `
    <g class="token ${escapeHtml(token.kind)}${selected ? ' selected' : ''}" data-token-id="${escapeHtml(token.id)}" transform="translate(${centerX} ${centerY})" role="button" tabindex="0" aria-label="${escapeHtml(label)}" style="--token-color: ${escapeHtml(token.color)}">
      <title>${escapeHtml(label)}</title>
      <circle class="token-shadow" cy="4" r="28"/>
      <circle class="token-ring" r="27"/>
      <circle class="token-body" r="21"/>
      <text class="token-initials" text-anchor="middle" y="5">${escapeHtml(initials(token.name))}</text>
      <rect class="token-hp-track" x="-23" y="31" width="46" height="6" rx="3"/>
      <rect class="token-hp-fill${hpRatio <= 0.25 ? ' low' : ''}" x="-22" y="32" width="${44 * hpRatio}" height="4" rx="2"/>
      <text class="token-name" text-anchor="middle" y="55">${escapeHtml(token.name)}</text>
    </g>
  `;
}

function renderMap() {
  const definition = currentDefinition();
  const tokens = visibleTokens();
  elements.mapContainer.innerHTML = `
    <svg class="game-map" data-tool="${activeTool}" viewBox="0 0 ${GRID.width} ${GRID.height}" role="group" aria-label="${escapeHtml(definition.name)} interactive map">
      <defs>
        <pattern id="fog-pattern" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="12" height="12" fill="#070c11" fill-opacity=".74"/>
          <path d="M0 0v12" stroke="#d7aa5b" stroke-opacity=".09" stroke-width="3"/>
        </pattern>
      </defs>
      <image href="${escapeHtml(definition.image)}" x="0" y="0" width="${GRID.width}" height="${GRID.height}" preserveAspectRatio="xMidYMid slice"/>
      ${renderGridLines()}
      ${renderHouses(definition)}
      <g class="fog-layer">${renderFog()}</g>
      <g class="interaction-layer">${renderCells(definition)}</g>
      <g class="token-layer">${tokens.map(renderToken).join('')}</g>
    </svg>
  `;
  if (focusTokenAfterRender) {
    const tokenElement = [...elements.mapContainer.querySelectorAll('.token')]
      .find((element) => element.dataset.tokenId === focusTokenAfterRender);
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
        <p>Choose a token on the map or in the roster to move it and view its details.</p>
      </div>
    `;
    return;
  }
  const hpRatio = Math.max(0, Math.min(1, token.hp / token.maxHp));
  elements.selectedPanel.innerHTML = `
    <div class="selected-heading">
      <span class="roster-token ${escapeHtml(token.kind)}" style="--token-color: ${escapeHtml(token.color)}">${escapeHtml(initials(token.name))}</span>
      <div class="selected-heading-copy">
        <h2>${escapeHtml(token.name)}</h2>
        <p>${escapeHtml(formatKind(token.kind))} creature</p>
      </div>
      <span class="selected-position">SQ ${token.x + 1}·${token.y + 1}</span>
    </div>
    <div class="hp-label-row"><span>Hit points</span><strong>${token.hp} / ${token.maxHp}</strong></div>
    <div class="hp-track" aria-label="${token.hp} of ${token.maxHp} hit points"><span class="${hpRatio <= 0.25 ? 'low' : ''}" style="width: ${hpRatio * 100}%"></span></div>
    ${state.dmMode ? `
      <div class="hp-editor">
        <button type="button" data-hp-delta="-1" data-token-id="${escapeHtml(token.id)}" aria-label="Decrease ${escapeHtml(token.name)} HP"${token.hp === 0 ? ' disabled' : ''}>−</button>
        <span><strong>${token.hp}</strong> current HP</span>
        <button type="button" data-hp-delta="1" data-token-id="${escapeHtml(token.id)}" aria-label="Increase ${escapeHtml(token.name)} HP"${token.hp === token.maxHp ? ' disabled' : ''}>+</button>
      </div>
      <button class="remove-token" type="button" data-remove-token="${escapeHtml(token.id)}">Remove from this map</button>
    ` : `<p class="player-control-note">${canMoveToken(token) ? 'Choose any open square to move this token.' : 'Only the DM can move or edit this creature.'}</p>`}
  `;
}

function renderRoster() {
  const visible = visibleTokens();
  const kindOrder = { player: 0, npc: 1, enemy: 2 };
  const filtered = visible
    .filter((token) => activeFilter === 'all' || token.kind === activeFilter)
    .sort((a, b) => kindOrder[a.kind] - kindOrder[b.kind] || a.name.localeCompare(b.name));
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
          <span class="token-copy">
            <strong>${escapeHtml(token.name)}</strong>
            <small>${escapeHtml(formatKind(token.kind))} · Square ${token.x + 1}, ${token.y + 1}</small>
          </span>
        </button>
        <span class="token-hp-summary"><strong class="${hpRatio <= 0.25 ? 'low' : ''}">${token.hp}</strong><small>/ ${token.maxHp} HP</small></span>
        <div class="hp-track"><span class="${hpRatio <= 0.25 ? 'low' : ''}" style="width: ${hpRatio * 100}%"></span></div>
      </div>
    `;
  }).join('');
}

function formatTime(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function renderTimer() {
  const running = state.timer.running;
  elements.timerDisplay.textContent = formatTime(elapsedSeconds(state.timer));
  elements.timerState.textContent = running ? 'Running' : 'Paused';
  elements.timerState.classList.toggle('running', running);
  elements.timerCard.classList.toggle('running', running);
  elements.timerToggle.textContent = running ? 'Pause timer' : 'Start timer';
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
  renderTimer();
}

function moveSelectedTo(x, y) {
  const definition = currentDefinition();
  const house = houseAt(definition, x, y);
  if (house && activeTool === 'move') {
    navigateTo(house.target);
    return;
  }
  const token = currentToken();
  if (!token) {
    showToast('Select a creature before choosing a square.');
    return;
  }
  if (!canMoveToken(token)) {
    showToast('Player view can only move party tokens.');
    return;
  }
  try {
    commit(moveToken(state, token.id, x, y));
  } catch (error) {
    showToast(error.message);
  }
}

function paintFog(cell) {
  if (!state.dmMode || activeTool === 'move') return;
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
  activeTool = button.dataset.tool;
  renderToolbar();
  renderMap();
});

elements.viewToggle.addEventListener('click', () => {
  selectedTokenId = null;
  activeTool = 'move';
  const nextMode = !state.dmMode;
  commit(setDmMode(state, nextMode), nextMode ? 'DM controls enabled.' : 'Player view preview · Only party tokens can move.');
});

elements.revealAll.addEventListener('click', () => {
  commit(setAllFog(state, false), 'Every square on this map is revealed.');
});

elements.hideAll.addEventListener('click', () => {
  commit(setAllFog(state, true), 'Every square on this map is hidden in player view.');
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
  moveSelectedTo(x, y);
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
  const directions = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
  };
  const direction = directions[event.key];
  if (!direction) return;
  event.preventDefault();
  const token = currentRuntimeMap().tokens.find((item) => item.id === tokenId);
  if (!isTokenVisible(token)) return;
  selectedTokenId = tokenId;
  if (!canMoveToken(token)) {
    showToast('Player view can only move party tokens.');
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
  if (event.button !== 0 || activeTool === 'move' || !state.dmMode) return;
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

window.addEventListener('pointerup', () => {
  fogPainting = false;
});

window.addEventListener('pointercancel', () => {
  fogPainting = false;
});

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
    const result = addToken(state, {
      name: elements.tokenName.value,
      kind: elements.tokenKind.value,
      maxHp: Number(elements.tokenHp.value),
    });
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
  showToast('The original demo table has been restored.');
});

[elements.addTokenDialog, elements.resetDialog].forEach((dialog) => {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
});

setInterval(() => {
  if (state.timer.running) renderTimer();
}, 1000);

render();
updateSaveStatus();
