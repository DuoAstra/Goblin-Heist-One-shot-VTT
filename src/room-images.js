import { MAP_DIMENSIONS } from './data.js';

const MAP_WIDTH = MAP_DIMENSIONS.width;
const MAP_HEIGHT = MAP_DIMENSIONS.height;

const palettes = {
  tavern: { background: '#252b2a', floor: '#76634d', line: '#4c4136', accent: '#a89f82', wall: '#4a4640' },
  store: { background: '#253029', floor: '#6f7b68', line: '#465449', accent: '#a7b59b', wall: '#465148' },
  stable: { background: '#2d2b25', floor: '#7b6b4e', line: '#51452f', accent: '#b3a37d', wall: '#514a3b' },
  smithy: { background: '#29312f', floor: '#626b65', line: '#3e4944', accent: '#a8b3a2', wall: '#414b47' },
  shrine: { background: '#243139', floor: '#4f626b', line: '#34464f', accent: '#9fb9ba', wall: '#394a52' },
  holly: { background: '#24322b', floor: '#6f624b', line: '#494033', accent: '#9db59d', wall: '#465047' },
  frost: { background: '#26333b', floor: '#68747b', line: '#414f59', accent: '#aec4cd', wall: '#45545c' },
  lantern: { background: '#303027', floor: '#756449', line: '#4e4230', accent: '#c0b283', wall: '#514a38' },
  burrow: { background: '#2b2923', floor: '#66573f', line: '#443a2c', accent: '#aa9878', wall: '#4a4234' },
  chimney: { background: '#332a27', floor: '#725c4d', line: '#4c3b34', accent: '#c09e88', wall: '#54433c' },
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

function labelWidth(label, fontSize) {
  return Math.max(30, label.length * fontSize * 0.58 + 12);
}

function labelPlate(label, centerX, centerY, className, fontSize = 9) {
  const width = labelWidth(label, fontSize);
  const height = fontSize + 7;
  return `
    <rect class="${className}-bg" x="${centerX - width / 2}" y="${centerY - height / 2}" width="${width}" height="${height}" rx="4"/>
    <text class="${className}" x="${centerX}" y="${centerY + fontSize * 0.34}" text-anchor="middle">${escapeXml(label)}</text>
  `;
}

function bedDetails(x, y, width, height) {
  const centerX = x + width / 2;
  return `
    <rect x="${x + 4}" y="${y + 4}" width="${width - 8}" height="8" rx="4" fill="#494740"/>
    <rect x="${x + 12}" y="${y + 13}" width="${Math.max(12, width * 0.25)}" height="${Math.max(8, height * 0.2)}" rx="5" fill="#ddd5c2" stroke="#6d6a5f" stroke-width="1"/>
    <rect x="${x + width * 0.55}" y="${y + 13}" width="${Math.max(12, width * 0.25)}" height="${Math.max(8, height * 0.2)}" rx="5" fill="#ddd5c2" stroke="#6d6a5f" stroke-width="1"/>
    <path d="M${x + 8} ${y + height * 0.55}Q${centerX} ${y + height * 0.43} ${x + width - 8} ${y + height * 0.55}V${y + height - 8}H${x + 8}Z" fill="#8199a1" opacity=".72"/>
    <path d="M${x + 12} ${y + height * 0.68}Q${centerX} ${y + height * 0.6} ${x + width - 12} ${y + height * 0.68}M${x + 12} ${y + height * 0.8}Q${centerX} ${y + height * 0.72} ${x + width - 12} ${y + height * 0.8}" fill="none" stroke="#c2ced0" stroke-width="2" opacity=".55"/>
  `;
}

function tableDetails(x, y, width, height) {
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  const chairs = [
    [centerX - width * 0.43, centerY],
    [centerX + width * 0.43, centerY],
    [centerX, centerY - height * 0.43],
    [centerX, centerY + height * 0.43],
  ];
  return `
    ${chairs.map(([chairX, chairY]) => `<rect x="${chairX - 7}" y="${chairY - 6}" width="14" height="12" rx="4" fill="#5c6d62" stroke="#34433c" stroke-width="1.5"/>`).join('')}
    <ellipse cx="${centerX}" cy="${centerY}" rx="${width * 0.34}" ry="${height * 0.3}" fill="#8a7355" stroke="#4b4436" stroke-width="2"/>
    <ellipse cx="${centerX}" cy="${centerY}" rx="${width * 0.25}" ry="${height * 0.19}" fill="none" stroke="#b6a17d" stroke-width="1.5" opacity=".55"/>
    <circle cx="${centerX - 13}" cy="${centerY - 5}" r="4" fill="#b7c5bd" stroke="#4c5b55" stroke-width="1"/>
    <circle cx="${centerX + 14}" cy="${centerY + 6}" r="4" fill="#b7c5bd" stroke="#4c5b55" stroke-width="1"/>
    <path d="M${centerX - 4} ${centerY + 2}l8 -5l7 5l-8 5Z" fill="#7b6c8a" stroke="#494052" stroke-width="1"/>
  `;
}

function fireDetails(centerX, centerY, scale = 1) {
  return `
    <g transform="translate(${centerX} ${centerY}) scale(${scale})">
      <path d="M-22 12L20 -10M-20 -10L22 12" stroke="#514336" stroke-width="7" stroke-linecap="round"/>
      ${[[-22, 14], [-12, 20], [2, 22], [16, 18], [24, 8], [-26, 2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#777b70" stroke="#3f4842" stroke-width="1.5"/>`).join('')}
      <path d="M0 14C-20 0 -5 -12 0 -26C5 -10 20 0 0 14Z" fill="#d98f5f" stroke="#7d4f3d" stroke-width="1.5"/>
      <path d="M0 10C-8 1 0 -6 2 -14C10 0 7 7 0 10Z" fill="#edc27d"/>
      <path d="M-8 -28C-18 -38 4 -42 -5 -54M10 -24C2 -34 22 -40 14 -50" fill="none" stroke="#a7b1a8" stroke-width="3" stroke-linecap="round" opacity=".45"/>
    </g>
  `;
}

function featureDetails(feature, x, y, width, height) {
  const label = feature.label.toLowerCase();
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  if (label.includes('bed')) return bedDetails(x, y, width, height);
  if (label.includes('table')) return tableDetails(x, y, width, height);
  if (label.includes('fire') || label.includes('forge') || label.includes('hearth')) return fireDetails(centerX, centerY, 0.9);
  if (label.includes('supplies') || label.includes('tools') || label.includes('stock') || label.includes('gear')) {
    return `${[0, 1, 2, 3, 4].map((index) => `<rect x="${x + 12 + index * 13}" y="${y + 9}" width="9" height="${Math.max(10, height * 0.35)}" rx="2" fill="${['#9b6657', '#b29a67', '#6f8767', '#6f8fa0', '#85718d'][index]}" stroke="#3f4942" stroke-width="1"/>`).join('')}<path d="M${x + 12} ${y + height - 12}Q${centerX} ${y + height - 20} ${x + width - 12} ${y + height - 12}" fill="none" stroke="#d4c7aa" stroke-width="2" opacity=".35"/>`;
  }
  return `<path d="M${x + 12} ${y + 14}Q${centerX} ${y + 4} ${x + width - 12} ${y + 14}M${x + 12} ${y + height - 12}Q${centerX} ${y + height - 20} ${x + width - 12} ${y + height - 12}" fill="none" stroke="#ddd2b8" stroke-width="2" opacity=".2"/>`;
}

function circleFeatureDetails(feature, x, y, radius) {
  const label = feature.label.toLowerCase();
  if (label.includes('table')) return tableDetails(x - radius, y - radius, radius * 2, radius * 2);
  if (label.includes('moonwell')) {
    return `
      <circle cx="${x}" cy="${y}" r="${radius * 0.78}" fill="#527f86" stroke="#a7c2bd" stroke-width="2"/>
      <circle cx="${x}" cy="${y}" r="${radius * 0.58}" fill="none" stroke="#a7c2bd" stroke-width="1.5" opacity=".55"/>
      <path d="M${x - radius * 0.3} ${y - radius * 0.5}A${radius * 0.58} ${radius * 0.58} 0 1 0 ${x + radius * 0.35} ${y + radius * 0.42}A${radius * 0.45} ${radius * 0.45} 0 1 1 ${x - radius * 0.3} ${y - radius * 0.5}" fill="#d4dfd4" opacity=".8"/>
    `;
  }
  if (label.includes('wheel')) {
    return `<circle cx="${x}" cy="${y}" r="${radius * 0.72}" fill="none" stroke="#9a8a6d" stroke-width="2"/><path d="M${x - radius * 0.7} ${y}H${x + radius * 0.7}M${x} ${y - radius * 0.7}V${y + radius * 0.7}M${x - radius * 0.5} ${y - radius * 0.5}L${x + radius * 0.5} ${y + radius * 0.5}M${x + radius * 0.5} ${y - radius * 0.5}L${x - radius * 0.5} ${y + radius * 0.5}" stroke="#9a8a6d" stroke-width="2"/>`;
  }
  if (label.includes('lantern')) {
    return `<circle cx="${x}" cy="${y}" r="${radius * 1.8}" fill="#d7c58c" opacity=".12"/><rect x="${x - radius * 0.55}" y="${y - radius * 0.75}" width="${radius * 1.1}" height="${radius * 1.5}" rx="3" fill="#d7c58c" stroke="#4b5146" stroke-width="2"/><path d="M${x - radius * 0.7} ${y - radius * 0.8}Q${x} ${y - radius * 1.5} ${x + radius * 0.7} ${y - radius * 0.8}" fill="none" stroke="#4b5146" stroke-width="2"/>`;
  }
  if (label.includes('blanket')) {
    return `<path d="M${x - radius * 0.7} ${y - radius * 0.4}Q${x} ${y - radius * 0.8} ${x + radius * 0.7} ${y - radius * 0.4}V${y + radius * 0.55}Q${x} ${y + radius * 0.85} ${x - radius * 0.7} ${y + radius * 0.55}Z" fill="#93a493" stroke="#4c5e50" stroke-width="1.5"/><path d="M${x - radius * 0.55} ${y}H${x + radius * 0.55}M${x - radius * 0.5} ${y + radius * 0.3}H${x + radius * 0.5}" stroke="#c2cbb8" stroke-width="2" opacity=".6"/>`;
  }
  return `<circle cx="${x}" cy="${y}" r="${radius * 0.72}" fill="none" stroke="#e0d5bc" stroke-width="2" opacity=".22"/>`;
}

function renderFeature(feature, cellSize, shadowId) {
  if (feature.type === 'circle') {
    const x = feature.x * cellSize;
    const y = feature.y * cellSize;
    const radius = feature.radius * cellSize;
    return `
      <g class="room-feature" filter="url(#${shadowId})">
        <circle cx="${x}" cy="${y}" r="${radius}" fill="${feature.color}" stroke="#2d3834" stroke-width="2.5"/>
        ${circleFeatureDetails(feature, x, y, radius)}
        ${feature.label ? labelPlate(feature.label, x, y, 'room-feature-label', 9) : ''}
      </g>
    `;
  }
  const x = feature.x * cellSize + 5;
  const y = feature.y * cellSize + 5;
  const width = Math.max(0, feature.width * cellSize - 10);
  const height = Math.max(0, feature.height * cellSize - 10);
  return `
    <g class="room-feature" filter="url(#${shadowId})">
      <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="10" fill="${feature.color}" stroke="#2d3834" stroke-width="2.5" stroke-opacity=".85"/>
      <rect x="${x + 4}" y="${y + 4}" width="${Math.max(0, width - 8)}" height="${Math.max(0, height - 8)}" rx="7" fill="none" stroke="#e0d5bc" stroke-width="1.5" opacity=".2"/>
      ${featureDetails(feature, x, y, width, height)}
      ${feature.label ? labelPlate(feature.label, x + width / 2, y + height / 2, 'room-feature-label', 9) : ''}
    </g>
  `;
}

function wallPath(path, palette) {
  return `
    <path d="${path}" fill="none" stroke="#29322f" stroke-width="13" stroke-linecap="round"/>
    <path d="${path}" fill="none" stroke="${palette.wall}" stroke-width="9" stroke-linecap="round"/>
    <path d="${path}" fill="none" stroke="${palette.accent}" stroke-width="2" stroke-linecap="round" stroke-opacity=".65"/>
    <path d="${path}" fill="none" stroke="#ddd5c2" stroke-width="1" stroke-linecap="round" stroke-opacity=".28"/>
  `;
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
  const nameWidth = labelWidth(room.name, 10);
  return `
    <rect x="${x + 5}" y="${y + 5}" width="${width - 10}" height="${height - 10}" rx="8" fill="#1d2927" fill-opacity=".16"/>
    ${paths.map((path) => wallPath(path, palette)).join('')}
    ${labelPlate(room.name, x + 10 + nameWidth / 2, y + 19, 'room-name-label', 10)}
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
    ? `M${x - 6} ${y + height + 6}H${x + width + 6}`
    : `M${x + width + 6} ${y - 6}V${y + height + 6}`;
  return `
    <g class="window-marker">
      <rect x="${x - 8}" y="${y - 7}" width="${width + 16}" height="${height + 14}" rx="6" fill="#6f7f76" opacity=".42"/>
      <rect x="${x - 4}" y="${y - 4}" width="${width + 8}" height="${height + 8}" rx="5" fill="none" stroke="#9fc4d0" stroke-width="7" opacity=".18"/>
      <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="3" fill="#9fc4d0" stroke="#33454d" stroke-width="3"/>
      <path d="M${centerX} ${y}V${y + height}M${x} ${centerY}H${x + width}" stroke="#e7e2d4" stroke-width="1.5"/>
      <path d="M${x - 6} ${y - 4}V${y + height + 4}M${x + width + 6} ${y - 4}V${y + height + 4}" stroke="#b7a58a" stroke-width="4" stroke-linecap="round"/>
      <path d="${sill}" stroke="#3b4442" stroke-width="4" stroke-linecap="round"/>
    </g>
  `;
}

function renderRug(item, cellSize) {
  if (item.type === 'circle') {
    const x = item.x * cellSize;
    const y = item.y * cellSize;
    const radius = item.radius * cellSize;
    return `
      <g class="room-rug">
        <circle cx="${x}" cy="${y}" r="${radius}" fill="${item.color}" stroke="${item.accent}" stroke-width="2" opacity=".88"/>
        <circle cx="${x}" cy="${y}" r="${radius * 0.8}" fill="none" stroke="${item.accent}" stroke-width="2" stroke-dasharray="4 5" opacity=".65"/>
        <circle cx="${x}" cy="${y}" r="${radius * 0.55}" fill="none" stroke="${item.accent}" stroke-width="1.5" opacity=".35"/>
      </g>
    `;
  }
  const x = item.x * cellSize + 8;
  const y = item.y * cellSize + 8;
  const width = item.width * cellSize - 16;
  const height = item.height * cellSize - 16;
  const fringes = [];
  for (let offset = 10; offset < height - 4; offset += 12) {
    fringes.push(`M${x - 5} ${y + offset}h7M${x + width - 2} ${y + offset}h7`);
  }
  return `
    <g class="room-rug">
      <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12" fill="${item.color}" stroke="${item.accent}" stroke-width="2" opacity=".88"/>
      <rect x="${x + 6}" y="${y + 6}" width="${Math.max(0, width - 12)}" height="${Math.max(0, height - 12)}" rx="8" fill="none" stroke="${item.accent}" stroke-width="1.5" stroke-dasharray="4 4" opacity=".6"/>
      <path d="${fringes.join('')}" stroke="${item.accent}" stroke-width="2" stroke-linecap="round" opacity=".7"/>
    </g>
  `;
}

function renderChaosProp(point, cellSize, shadowId) {
  const x = (point.x + 0.5) * cellSize;
  const y = (point.y + 0.5) * cellSize;
  let art = '';
  if (point.art === 'bed') {
    art = `<rect x="${x - 20}" y="${y - 11}" width="40" height="22" rx="7" fill="#d8d0bd" stroke="#4a4640" stroke-width="2"/><path d="M${x - 18} ${y + 2}Q${x} ${y - 5} ${x + 18} ${y + 2}V${y + 10}H${x - 18}Z" fill="#8199a1"/><circle cx="${x + 11}" cy="${y - 4}" r="5" fill="#a98f7a"/>`;
  } else if (point.art === 'pans') {
    art = `<circle cx="${x - 8}" cy="${y - 2}" r="9" fill="#59676a" stroke="#c3cec7" stroke-width="2"/><circle cx="${x + 10}" cy="${y + 5}" r="8" fill="#6f7c7d" stroke="#c3cec7" stroke-width="2"/><path d="M${x - 16} ${y - 8}l-12 -8M${x + 17} ${y + 9}l12 7" stroke="#4b5754" stroke-width="4" stroke-linecap="round"/>`;
  } else if (point.art === 'barrel') {
    art = `<rect x="${x - 13}" y="${y - 16}" width="26" height="32" rx="9" fill="#76634c" stroke="#3d4540" stroke-width="2"/><ellipse cx="${x}" cy="${y - 14}" rx="12" ry="4" fill="#9a8364" stroke="#3d4540" stroke-width="2"/><path d="M${x - 13} ${y - 7}H${x + 13}M${x - 13} ${y + 8}H${x + 13}" stroke="#3f4a45" stroke-width="3"/>`;
  } else if (point.art === 'books') {
    art = `${[[-15, -9, '#9b6657'], [-2, -12, '#6f8fa0'], [11, -7, '#b29a67']].map(([dx, dy, color]) => `<rect x="${x + dx}" y="${y + dy}" width="12" height="24" rx="2" fill="${color}" stroke="#3f4942" stroke-width="1.5" transform="rotate(${dx} ${x + dx} ${y + dy})"/>`).join('')}`;
  } else if (point.art === 'sled') {
    art = `<rect x="${x - 22}" y="${y - 8}" width="44" height="14" rx="4" fill="#8a6f4e" stroke="#413d32" stroke-width="2"/><path d="M${x - 24} ${y + 12}Q${x} ${y + 20} ${x + 24} ${y + 10}M${x - 18} ${y + 6}V${y + 14}M${x + 18} ${y + 6}V${y + 14}" fill="none" stroke="#4b5550" stroke-width="3" stroke-linecap="round"/>`;
  } else if (point.art === 'toy') {
    art = `<rect x="${x - 18}" y="${y - 2}" width="15" height="15" rx="3" fill="#9b6657" stroke="#4b4039" stroke-width="1.5"/><rect x="${x + 1}" y="${y - 12}" width="15" height="15" rx="3" fill="#6f8fa0" stroke="#394a50" stroke-width="1.5"/><circle cx="${x + 13}" cy="${y + 10}" r="8" fill="#7f9370" stroke="#405040" stroke-width="1.5"/><path d="M${x - 8} ${y - 10}l5 -8l5 8" fill="none" stroke="#b39a67" stroke-width="3"/>`;
  } else if (point.art === 'hay') {
    art = `${[[-20, 12, -12, -14], [-10, 16, -2, -18], [0, 16, 8, -16], [10, 14, 18, -10], [-18, 2, 18, -2]].map(([x1, y1, x2, y2]) => `<path d="M${x + x1} ${y + y1}L${x + x2} ${y + y2}" stroke="#c2ae78" stroke-width="3" stroke-linecap="round"/>`).join('')}<path d="M${x - 20} ${y + 14}Q${x} ${y + 22} ${x + 20} ${y + 14}" fill="none" stroke="#806f4d" stroke-width="4"/>`;
  } else if (point.art === 'blanket') {
    art = `<path d="M${x - 22} ${y - 10}Q${x} ${y - 20} ${x + 22} ${y - 10}V${y + 12}Q${x} ${y + 22} ${x - 22} ${y + 12}Z" fill="#93a493" stroke="#4c5e50" stroke-width="2"/><path d="M${x - 18} ${y - 2}H${x + 18}M${x - 18} ${y + 7}H${x + 18}" stroke="#c2cbb8" stroke-width="2" opacity=".65"/>`;
  } else if (point.art === 'tools') {
    art = `<path d="M${x - 15} ${y + 15}L${x + 10} ${y - 12}" stroke="#8a6f4e" stroke-width="6" stroke-linecap="round"/><path d="M${x + 2} ${y - 16}l16 10l-6 7l-16 -10Z" fill="#687675" stroke="#35413f" stroke-width="2"/><circle cx="${x - 12}" cy="${y - 10}" r="8" fill="none" stroke="#687675" stroke-width="4"/>`;
  } else if (point.art === 'forge') {
    art = `${fireDetails(x, y, 0.55)}<path d="M${x - 26} ${y + 16}l18 -10l12 14l-18 8Z" fill="#76634c" stroke="#3d4540" stroke-width="2"/>`;
  } else if (point.art === 'moonwell') {
    art = `<circle cx="${x}" cy="${y}" r="18" fill="none" stroke="#b7d0ca" stroke-width="2"/><circle cx="${x}" cy="${y}" r="10" fill="none" stroke="#b7d0ca" stroke-width="2" opacity=".65"/><circle cx="${x + 14}" cy="${y - 14}" r="4" fill="#c5b78f"/>`;
  } else if (point.art === 'candles') {
    art = `${[[-12, 4], [0, -4], [12, 5]].map(([dx, dy]) => `<rect x="${x + dx - 3}" y="${y + dy - 8}" width="6" height="16" rx="2" fill="#d8d0bd" stroke="#5c5a50" stroke-width="1"/><path d="M${x + dx} ${y + dy - 10}C${x + dx - 5} ${y + dy - 16} ${x + dx} ${y + dy - 21} ${x + dx + 1} ${y + dy - 22}C${x + dx + 6} ${y + dy - 16} ${x + dx + 4} ${y + dy - 12} ${x + dx} ${y + dy - 10}Z" fill="#d98f5f"/>`).join('')}`;
  } else if (point.art === 'fire') {
    art = fireDetails(x, y, 0.55);
  } else if (point.art === 'table') {
    art = `<circle cx="${x - 8}" cy="${y}" r="7" fill="#b7c5bd" stroke="#4c5b55" stroke-width="2"/><path d="M${x + 2} ${y - 8}l14 4l-3 12l-14 -4Z" fill="#7b6c8a" stroke="#494052" stroke-width="1.5"/>`;
  } else if (point.art === 'lantern') {
    art = `<circle cx="${x}" cy="${y}" r="25" fill="#d7c58c" opacity=".14"/><rect x="${x - 8}" y="${y - 12}" width="16" height="24" rx="3" fill="#d7c58c" stroke="#4b5146" stroke-width="2"/><path d="M${x - 10} ${y - 12}Q${x} ${y - 26} ${x + 10} ${y - 12}" fill="none" stroke="#4b5146" stroke-width="2"/>`;
  } else if (point.art === 'bench') {
    art = `<rect x="${x - 24}" y="${y - 8}" width="48" height="16" rx="4" fill="#76634c" stroke="#3d4540" stroke-width="2"/><path d="M${x - 18} ${y + 8}V${y + 16}M${x + 18} ${y + 8}V${y + 16}M${x - 20} ${y}H${x + 20}" stroke="#3d4540" stroke-width="2"/>`;
  } else if (point.art === 'roots') {
    art = `<path d="M${x - 16} ${y + 14}Q${x - 4} ${y} ${x - 12} ${y - 16}M${x} ${y + 16}Q${x + 8} ${y} ${x + 2} ${y - 18}M${x + 14} ${y + 14}Q${x + 4} ${y + 2} ${x + 18} ${y - 10}" fill="none" stroke="#8a6f4e" stroke-width="5" stroke-linecap="round"/><ellipse cx="${x - 14}" cy="${y - 14}" rx="8" ry="4" fill="#6f8767" transform="rotate(35 ${x - 14} ${y - 14})"/><ellipse cx="${x + 4}" cy="${y - 16}" rx="8" ry="4" fill="#7f9370" transform="rotate(-35 ${x + 4} ${y - 16})"/>`;
  } else {
    art = `<rect x="${x - 15}" y="${y - 15}" width="30" height="30" rx="5" fill="#76634c" stroke="#3d4540" stroke-width="2"/><path d="M${x - 15} ${y - 5}H${x + 15}M${x - 5} ${y - 15}V${y + 15}" stroke="#a89f82" stroke-width="2"/>`;
  }
  return `<g class="chaos-prop chaos-prop-${escapeXml(point.art)}" filter="url(#${shadowId})">${art}</g>`;
}

function renderPlant(x, y, shadowId) {
  return `
    <g class="room-plant" filter="url(#${shadowId})">
      <ellipse cx="${x - 12}" cy="${y - 20}" rx="9" ry="18" fill="#607d68" stroke="#34473d" stroke-width="1.5" transform="rotate(-35 ${x - 12} ${y - 20})"/>
      <ellipse cx="${x + 12}" cy="${y - 22}" rx="9" ry="18" fill="#78906f" stroke="#34473d" stroke-width="1.5" transform="rotate(35 ${x + 12} ${y - 22})"/>
      <ellipse cx="${x}" cy="${y - 32}" rx="8" ry="19" fill="#6f8767" stroke="#34473d" stroke-width="1.5"/>
      <path d="M${x - 14} ${y - 4}H${x + 14}L${x + 10} ${y + 18}H${x - 10}Z" fill="#8a6f55" stroke="#493e33" stroke-width="2"/>
      <path d="M${x - 15} ${y - 5}Q${x} ${y + 2} ${x + 15} ${y - 5}" fill="none" stroke="#b09a78" stroke-width="3"/>
    </g>
  `;
}

export function renderRoomArt(definition) {
  if (definition.image) return '';
  const palette = palettes[definition.palette] ?? palettes.holly;
  const shadowId = `room-shadow-${definition.id}`;
  const grainId = `room-grain-${definition.id}`;
  return `
    <g class="room-art">
      <defs>
        <filter id="${shadowId}" x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.2" flood-color="#1d2928" flood-opacity=".32"/>
        </filter>
        <pattern id="${grainId}" width="72" height="54" patternUnits="userSpaceOnUse">
          <path d="M5 14Q22 6 40 14M18 40Q36 32 60 40" fill="none" stroke="${palette.line}" stroke-width="2" opacity=".42"/>
          <circle cx="58" cy="16" r="2" fill="${palette.line}" opacity=".45"/>
          <circle cx="12" cy="34" r="1.5" fill="${palette.accent}" opacity=".28"/>
        </pattern>
      </defs>
      <rect width="${MAP_WIDTH}" height="${MAP_HEIGHT}" fill="${palette.background}"/>
      <rect x="14" y="14" width="${MAP_WIDTH - 28}" height="${MAP_HEIGHT - 28}" rx="18" fill="${palette.floor}" stroke="${palette.accent}" stroke-width="4"/>
      <rect x="22" y="22" width="${MAP_WIDTH - 44}" height="${MAP_HEIGHT - 44}" rx="14" fill="url(#${grainId})" opacity=".55"/>
      <path d="M45 120C180 88 295 142 420 108S690 82 915 126M55 500C210 460 330 530 470 492S730 470 905 515M120 300C250 270 360 330 520 292S760 280 880 315M210 580C350 540 520 610 760 560" fill="none" stroke="${palette.line}" stroke-width="3" opacity=".32"/>
      <ellipse cx="180" cy="210" rx="28" ry="12" fill="none" stroke="${palette.line}" stroke-width="3" opacity=".32"/>
      <ellipse cx="780" cy="440" rx="35" ry="14" fill="none" stroke="${palette.line}" stroke-width="3" opacity=".32"/>
      <ellipse cx="520" cy="170" rx="22" ry="9" fill="none" stroke="${palette.line}" stroke-width="2" opacity=".25"/>
      ${(definition.rugs ?? []).map((item) => renderRug(item, definition.grid.cellSize)).join('')}
      ${definition.doorRooms.map((room) => renderRoomWalls(room, definition.grid.cellSize, palette)).join('')}
      ${definition.features.map((feature) => renderFeature(feature, definition.grid.cellSize, shadowId)).join('')}
      ${(definition.chaos ?? []).map((point) => renderChaosProp(point, definition.grid.cellSize, shadowId)).join('')}
      ${renderPlant(46, 590, shadowId)}
      ${renderPlant(914, 590, shadowId)}
      ${(definition.windows ?? []).map((window) => renderWindow(window, definition.grid.cellSize)).join('')}
      <rect x="5" y="5" width="${MAP_WIDTH - 10}" height="${MAP_HEIGHT - 10}" rx="14" fill="none" stroke="${palette.accent}" stroke-opacity=".32" stroke-width="5"/>
      <rect x="18" y="18" width="${MAP_WIDTH - 36}" height="${MAP_HEIGHT - 36}" rx="14" fill="none" stroke="#1d2928" stroke-opacity=".22" stroke-width="10"/>
    </g>
  `;
}
