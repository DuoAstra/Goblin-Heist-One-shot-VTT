import { MAP_DIMENSIONS } from './data.js';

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

function renderFeature(feature, cellSize) {
  if (feature.type === 'circle') {
    const x = feature.x * cellSize;
    const y = feature.y * cellSize;
    const radius = feature.radius * cellSize;
    return `
      <circle cx="${x}" cy="${y}" r="${radius}" fill="${feature.color}" stroke="#202625" stroke-width="4"/>
      ${feature.label ? `<text x="${x}" y="${y + 4}" text-anchor="middle" class="room-feature-label">${escapeXml(feature.label)}</text>` : ''}
    `;
  }
  const x = feature.x * cellSize;
  const y = feature.y * cellSize;
  const width = feature.width * cellSize;
  const height = feature.height * cellSize;
  return `
    <rect x="${x + 4}" y="${y + 4}" width="${Math.max(0, width - 8)}" height="${Math.max(0, height - 8)}" rx="7" fill="${feature.color}" stroke="#202625" stroke-width="4"/>
    ${feature.label ? `<text x="${x + width / 2}" y="${y + height / 2 + 4}" text-anchor="middle" class="room-feature-label">${escapeXml(feature.label)}</text>` : ''}
  `;
}

export function renderRoomArt(definition) {
  if (definition.image) return '';
  const palette = palettes[definition.palette] ?? palettes.holly;
  const cellSize = definition.grid.cellSize;
  const floorLines = [];
  for (let x = cellSize / 2; x < MAP_DIMENSIONS.width; x += cellSize) {
    floorLines.push(`M${x} 20V620`);
  }
  for (let y = cellSize / 2; y < MAP_DIMENSIONS.height; y += cellSize) {
    floorLines.push(`M20 ${y}H940`);
  }
  const rooms = definition.doorRooms.map((room) => {
    const x = room.x * cellSize;
    const y = room.y * cellSize;
    const width = room.width * cellSize;
    const height = room.height * cellSize;
    return `
      <rect x="${x + 3}" y="${y + 3}" width="${width - 6}" height="${height - 6}" fill="#101819" fill-opacity=".24" stroke="${palette.accent}" stroke-width="5"/>
      <text x="${x + width / 2}" y="${y + 20}" text-anchor="middle" class="room-name-label">${escapeXml(room.name)}</text>
    `;
  }).join('');
  return `
    <g class="room-art">
      <rect width="960" height="640" fill="${palette.background}"/>
      <rect x="18" y="18" width="924" height="604" rx="10" fill="${palette.floor}" stroke="${palette.accent}" stroke-width="7"/>
      <path d="${floorLines.join(' ')}" fill="none" stroke="${palette.line}" stroke-width="3" opacity=".72"/>
      ${rooms}
      ${definition.features.map((feature) => renderFeature(feature, cellSize)).join('')}
      <rect x="5" y="5" width="950" height="630" rx="12" fill="none" stroke="${palette.accent}" stroke-opacity=".28" stroke-width="7"/>
    </g>
  `;
}
