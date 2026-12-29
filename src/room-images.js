import { MAP_DIMENSIONS } from './data.js';

const MAP_WIDTH = MAP_DIMENSIONS.width;
const MAP_HEIGHT = MAP_DIMENSIONS.height;

const palettes = {
  tavern: { background: '#241c1a', floor: '#6f4d35', line: '#3e2d25', accent: '#d0a566' },
  store: { background: '#202724', floor: '#657064', line: '#3d4941', accent: '#b7c69b' },
  stable: { background: '#241f1a', floor: '#76613f', line: '#463824', accent: '#c5a56b' },
  smithy: { background: '#252d2b', floor: '#555b58', line: '#303936', accent: '#b4b49b' },
  shrine: { background: '#1c2833', floor: '#3e4c59', line: '#263541', accent: '#b5c6ca' },
  holly: { background: '#1d2924', floor: '#65543d', line: '#3d3328', accent: '#8fbf9f' },
  frost: { background: '#1d2833', floor: '#5c6670', line: '#36414d', accent: '#b9d8e8' },
  lantern: { background: '#2b2419', floor: '#6f5738', line: '#46351f', accent: '#f0cb78' },
  burrow: { background: '#211d18', floor: '#5c4a35', line: '#382d22', accent: '#b49a70' },
  chimney: { background: '#2b1f1c', floor: '#6b4c3b', line: '#422e27', accent: '#e0a074' },
};

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;',
  })[character]);
}

function featureDetails(feature, x, y, width, height) {
  const label = feature.label.toLowerCase();
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  if (label.includes('bed')) {
    return `
      <rect x="${x + 12}" y="${y + 10}" width="${Math.max(12, width * 0.25)}" height="${Math.max(8, height * 0.2)}" rx="5" fill="#e7ddc4" opacity=".9"/>
      <rect x="${x + width * 0.55}" y="${y + 10}" width="${Math.max(12, width * 0.25)}" height="${Math.max(8, height * 0.2)}" rx="5" fill="#e7ddc4" opacity=".9"/>
      <path d="M${x + 8} ${y + height * 0.55}Q${centerX} ${y + height * 0.42} ${x + width - 8} ${y + height * 0.55}V${y + height - 8}H${x + 8}Z" fill="#9eb5c5" opacity=".48"/>
      <path d="M${x + 12} ${y + height * 0.68}H${x + width - 12}" stroke="#e5edf0" stroke-width="2" opacity=".45"/>
    `;
  }
  if (label.includes('table')) {
    return `
      <ellipse cx="${centerX}" cy="${centerY}" rx="${width * 0.32}" ry="${height * 0.28}" fill="none" stroke="#e0bd7d" stroke-width="2" opacity=".45"/>
      <circle cx="${centerX - 13}" cy="${centerY - 5}" r="4" fill="#d7aa5b"/><circle cx="${centerX + 14}" cy="${centerY + 6}" r="4" fill="#d7aa5b"/>
    `;
  }
  if (label.includes('fire') || label.includes('forge') || label.includes('hearth')) {
    return `
      <path d="M${centerX} ${centerY + 18}C${centerX - 20} ${centerY + 2} ${centerX - 5} ${centerY - 12} ${centerX} ${centerY - 24}C${centerX + 4} ${centerY - 8} ${centerX + 20} ${centerY + 2} ${centerX} ${centerY + 18}Z" fill="#ffd978" opacity=".88"/>
      <path d="M${centerX} ${centerY + 12}C${centerX - 8} ${centerY + 2} ${centerX} ${centerY - 5} ${centerX + 2} ${centerY - 12}C${centerX + 10} ${centerY + 2} ${centerX + 7} ${centerY + 8} ${centerX} ${centerY + 12}Z" fill="#fff1b8"/>
    `;
  }
  if (label.includes('supplies') || label.includes('tools') || label.includes('stock') || label.includes('gear')) {
    return [0, 1, 2, 3].map((index) => `<rect x="${x + 12 + index * 13}" y="${y + 9}" width="8" height="${Math.max(10, height * 0.35)}" rx="2" fill="${['#b85e45', '#d1a64e', '#758c4c', '#78a9e8'][index]}" opacity=".85"/>`).join('');
  }
  return `<path d="M${x + 12} ${y + height - 10}Q${centerX} ${y + height - 18} ${x + width - 12} ${y + height - 10}" fill="none" stroke="#fff4d6" stroke-width="2" opacity=".16"/>`;
}

function renderFeature(feature, cellSize) {
  if (feature.type === 'circle') {
    const x = feature.x * cellSize;
    const y = feature.y * cellSize;
    const radius = feature.radius * cellSize;
    return `
      <circle cx="${x}" cy="${y}" r="${radius}" fill="${feature.color}" stroke="#202625" stroke-width="2.5"/>
      <circle cx="${x}" cy="${y}" r="${radius * 0.72}" fill="none" stroke="#fff4d6" stroke-width="2" opacity=".2"/>
      ${feature.label.toLowerCase().includes('moonwell') ? `<path d="M${x - radius * 0.35} ${y - radius * 0.55}A${radius * 0.65} ${radius * 0.65} 0 1 0 ${x + radius * 0.4} ${y + radius * 0.45}A${radius * 0.5} ${radius * 0.5} 0 1 1 ${x - radius * 0.35} ${y - radius * 0.55}" fill="#d7e5dc" opacity=".72"/>` : ''}
      ${feature.label ? `<text x="${x}" y="${y + 4}" text-anchor="middle" class="room-feature-label">${escapeXml(feature.label)}</text>` : ''}
    `;
  }
  const x = feature.x * cellSize + 5;
  const y = feature.y * cellSize + 5;
  const width = Math.max(0, feature.width * cellSize - 10);
  const height = Math.max(0, feature.height * cellSize - 10);
  return `
    <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="10" fill="${feature.color}" stroke="#202625" stroke-width="2.5" stroke-opacity=".72"/>
    ${featureDetails(feature, x, y, width, height)}
    ${feature.label ? `<text x="${x + width / 2}" y="${y + height / 2 + 4}" text-anchor="middle" class="room-feature-label">${escapeXml(feature.label)}</text>` : ''}
  `;
}

function wallPath(path, palette) {
  return `<path d="${path}" fill="none" stroke="#292322" stroke-width="10" stroke-linecap="square"/><path d="${path}" fill="none" stroke="${palette.accent}" stroke-width="2" stroke-opacity=".52"/>`;
}

function renderRoomWalls(room, cellSize, palette) {
  const x = room.x * cellSize;
  const y = room.y * cellSize;
  const width = room.width * cellSize;
  const height = room.height * cellSize;
  const doorX = room.door.x * cellSize + cellSize / 2;
  const doorY = room.door.y * cellSize + cellSize / 2;
  const gap = cellSize * 0.38;
  const paths = [];
  if (room.door.y !== room.y) paths.push(`M${x} ${y}H${x + width}`);
  if (room.door.x !== room.x) paths.push(`M${x} ${y}V${y + height}`);
  if (room.door.x !== room.x + room.width) paths.push(`M${x + width} ${y}V${y + height}`);
  if (room.door.y === room.y + room.height) {
    paths.push(`M${x} ${y + height}H${doorX - gap}M${doorX + gap} ${y + height}H${x + width}`);
  } else if (room.door.y !== room.y) {
    paths.push(`M${x} ${y + height}H${x + width}`);
  }
  if (room.door.x === room.x + room.width) {
    paths.push(`M${x + width} ${y}V${doorY - gap}M${x + width} ${doorY + gap}V${y + height}`);
  }
  return `
    <rect x="${x + 4}" y="${y + 4}" width="${width - 8}" height="${height - 8}" fill="#101819" fill-opacity=".18"/>
    ${paths.map((path) => wallPath(path, palette)).join('')}
    <text x="${x + 12}" y="${y + 21}" class="room-name-label">${escapeXml(room.name)}</text>
  `;
}

function renderWindow(window, cellSize) {
  const horizontal = window.side === 'top' || window.side === 'bottom';
  const centerX = horizontal ? (window.x + 0.5) * cellSize : window.side === 'left' ? Math.max(22, window.x * cellSize + 4) : Math.min(MAP_WIDTH - 22, (window.x + 1) * cellSize - 4);
  const centerY = horizontal ? window.side === 'top' ? Math.max(22, window.y * cellSize + 4) : Math.min(MAP_HEIGHT - 22, (window.y + 1) * cellSize - 4) : (window.y + 0.5) * cellSize;
  const width = horizontal ? cellSize * 0.58 : 13;
  const height = horizontal ? 13 : cellSize * 0.58;
  const x = centerX - width / 2;
  const y = centerY - height / 2;
  const sill = horizontal
    ? `M${x - 5} ${y + height + 5}H${x + width + 5}`
    : `M${x + width + 5} ${y - 5}V${y + height + 5}`;
  return `
    <g class="window-marker">
      <rect x="${x - 4}" y="${y - 4}" width="${width + 8}" height="${height + 8}" rx="5" fill="none" stroke="#a9d8e8" stroke-width="7" opacity=".18"/>
      <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="3" fill="#a9d8e8" stroke="#23343d" stroke-width="4"/>
      <path d="M${centerX} ${y}V${y + height}M${x} ${centerY}H${x + width}" stroke="#f4f1d0" stroke-width="2"/>
      <path d="${sill}" stroke="#292322" stroke-width="5" stroke-linecap="round"/>
    </g>
  `;
}

export function renderRoomArt(definition) {
  if (definition.image) return '';
  const palette = palettes[definition.palette] ?? palettes.holly;
  return `
    <g class="room-art">
      <rect width="${MAP_WIDTH}" height="${MAP_HEIGHT}" fill="${palette.background}"/>
      <rect x="18" y="18" width="${MAP_WIDTH - 36}" height="${MAP_HEIGHT - 36}" rx="16" fill="${palette.floor}" stroke="${palette.accent}" stroke-width="5"/>
      <path d="M45 120C180 88 295 142 420 108S690 82 915 126M55 500C210 460 330 530 470 492S730 470 905 515M120 300C250 270 360 330 520 292S760 280 880 315" fill="none" stroke="${palette.line}" stroke-width="4" opacity=".38"/>
      <ellipse cx="180" cy="210" rx="28" ry="12" fill="none" stroke="${palette.line}" stroke-width="3" opacity=".32"/>
      <ellipse cx="780" cy="440" rx="35" ry="14" fill="none" stroke="${palette.line}" stroke-width="3" opacity=".32"/>
      ${definition.doorRooms.map((room) => renderRoomWalls(room, definition.grid.cellSize, palette)).join('')}
      ${definition.features.map((feature) => renderFeature(feature, definition.grid.cellSize)).join('')}
      ${(definition.windows ?? []).map((window) => renderWindow(window, definition.grid.cellSize)).join('')}
      <rect x="5" y="5" width="${MAP_WIDTH - 10}" height="${MAP_HEIGHT - 10}" rx="14" fill="none" stroke="${palette.accent}" stroke-opacity=".28" stroke-width="6"/>
    </g>
  `;
}
