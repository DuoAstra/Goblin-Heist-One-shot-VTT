import { MAP_DIMENSIONS } from './data.js';

const MAP_WIDTH = MAP_DIMENSIONS.width;
const MAP_HEIGHT = MAP_DIMENSIONS.height;

const palettes = {
  tavern: { background: '#171a19', floor: '#4b3d31', line: '#2d251f', accent: '#75664f', wall: '#37332e' },
  store: { background: '#171c19', floor: '#414739', line: '#292e26', accent: '#68705a', wall: '#343a32' },
  stable: { background: '#1c1915', floor: '#4b3e2d', line: '#2e271d', accent: '#75634a', wall: '#3d352a' },
  smithy: { background: '#181c1b', floor: '#3d4440', line: '#252b29', accent: '#646d65', wall: '#343b38' },
  shrine: { background: '#171d21', floor: '#35434a', line: '#222d33', accent: '#5f747b', wall: '#303c43' },
  holly: { background: '#181d19', floor: '#453b2e', line: '#2b251e', accent: '#68705a', wall: '#353c33' },
  frost: { background: '#181e22', floor: '#3d484f', line: '#273138', accent: '#64737d', wall: '#333e45' },
  lantern: { background: '#1d1b16', floor: '#4a3d2c', line: '#2e271d', accent: '#7a6849', wall: '#3d362a' },
  burrow: { background: '#1b1815', floor: '#40352a', line: '#29231c', accent: '#6b5b47', wall: '#383127' },
  chimney: { background: '#1d1715', floor: '#47372f', line: '#2d231f', accent: '#755c50', wall: '#3e322d' },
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
  return Math.max(30, label.length * fontSize * 0.56 + 12);
}

function labelPlate(label, centerX, centerY, className, fontSize = 9) {
  const width = labelWidth(label, fontSize);
  const height = fontSize + 7;
  return `
    <rect class="${className}-bg" x="${centerX - width / 2}" y="${centerY - height / 2}" width="${width}" height="${height}" rx="2" fill="#1b1e1d" stroke="#625846" stroke-width="1" opacity=".94"/>
    <text class="${className}" x="${centerX}" y="${centerY + fontSize * 0.34}" text-anchor="middle" fill="#c8bda6" font-family="Georgia, serif" font-size="${fontSize}">${escapeXml(label)}</text>
  `;
}

function woodGrain(x, y, width, height, color = '#241d18') {
  return `<path d="M${x + 5} ${y + height * 0.28}Q${x + width * 0.45} ${y + height * 0.18} ${x + width - 5} ${y + height * 0.3}M${x + 7} ${y + height * 0.7}Q${x + width * 0.55} ${y + height * 0.58} ${x + width - 6} ${y + height * 0.72}" fill="none" stroke="${color}" stroke-width="1.4" opacity=".65"/>`;
}

function bedDetails(x, y, width, height) {
  const pillowWidth = Math.max(12, width * 0.25);
  return `
    <rect x="${x + 3}" y="${y + 3}" width="${width - 6}" height="${height - 6}" rx="2" fill="#312820" stroke="#171513" stroke-width="2"/>
    <rect x="${x + 7}" y="${y + 7}" width="${width - 14}" height="${height - 14}" rx="3" fill="#777266" stroke="#3d3933" stroke-width="1.5"/>
    <rect x="${x + 11}" y="${y + 10}" width="${pillowWidth}" height="${Math.max(8, height * 0.22)}" rx="3" fill="#b4ac9b" stroke="#5f594f" stroke-width="1"/>
    <rect x="${x + width - pillowWidth - 11}" y="${y + 10}" width="${pillowWidth}" height="${Math.max(8, height * 0.22)}" rx="3" fill="#a8a092" stroke="#5f594f" stroke-width="1"/>
    <path d="M${x + 7} ${y + height * 0.48}Q${x + width * 0.45} ${y + height * 0.38} ${x + width - 7} ${y + height * 0.5}V${y + height - 7}H${x + 7}Z" fill="#3f4c4d" stroke="#252d2e" stroke-width="1.5"/>
    <path d="M${x + 12} ${y + height * 0.65}Q${x + width * 0.5} ${y + height * 0.54} ${x + width - 12} ${y + height * 0.67}M${x + 14} ${y + height * 0.8}Q${x + width * 0.45} ${y + height * 0.7} ${x + width - 14} ${y + height * 0.8}" fill="none" stroke="#718080" stroke-width="1.4" opacity=".55"/>
    ${woodGrain(x + 3, y + 3, width - 6, height - 6)}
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
    ${chairs.map(([chairX, chairY]) => `<g><rect x="${chairX - 7}" y="${chairY - 7}" width="14" height="14" rx="1" fill="#3b2e24" stroke="#1d1714" stroke-width="1.5"/><path d="M${chairX - 5} ${chairY + 7}V${chairY + 11}M${chairX + 5} ${chairY + 7}V${chairY + 11}" stroke="#211a16" stroke-width="2"/></g>`).join('')}
    <ellipse cx="${centerX}" cy="${centerY}" rx="${width * 0.35}" ry="${height * 0.3}" fill="#57422f" stroke="#241b15" stroke-width="2.5"/>
    <ellipse cx="${centerX}" cy="${centerY}" rx="${width * 0.27}" ry="${height * 0.2}" fill="none" stroke="#806547" stroke-width="1.3" opacity=".55"/>
    <circle cx="${centerX - 13}" cy="${centerY - 4}" r="4" fill="#777d78" stroke="#333a37" stroke-width="1"/>
    <circle cx="${centerX + 14}" cy="${centerY + 6}" r="4" fill="#686f6b" stroke="#333a37" stroke-width="1"/>
    <path d="M${centerX - 2} ${centerY - 12}V${centerY + 2}" stroke="#b7a67d" stroke-width="3"/><path d="M${centerX - 2} ${centerY - 15}Q${centerX - 7} ${centerY - 20} ${centerX - 1} ${centerY - 24}Q${centerX + 5} ${centerY - 19} ${centerX - 2} ${centerY - 15}Z" fill="#c58a4d"/>
  `;
}

function cupboardDetails(x, y, width, height, label) {
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  const cozy = /cozy|blanket|pillow|linen/i.test(label);
  return `
    <rect x="${x + 4}" y="${y + 4}" width="${width - 8}" height="${height - 8}" rx="1" fill="#3b2d22" stroke="#1d1713" stroke-width="2"/>
    <rect x="${x + 8}" y="${y + 8}" width="${Math.max(0, width / 2 - 11)}" height="${height - 16}" fill="#4a3829" stroke="#241b15" stroke-width="1.3"/>
    <rect x="${centerX + 3}" y="${y + 8}" width="${Math.max(0, width / 2 - 11)}" height="${height - 16}" fill="#463427" stroke="#241b15" stroke-width="1.3"/>
    <circle cx="${centerX - 5}" cy="${centerY}" r="1.8" fill="#9a835b"/><circle cx="${centerX + 5}" cy="${centerY}" r="1.8" fill="#9a835b"/>
    ${woodGrain(x + 4, y + 4, width - 8, height - 8)}
    ${cozy ? `<path d="M${x + 12} ${y + 5}h${Math.max(12, width - 24)}l-3 7H${x + 15}Z" fill="#777165" stroke="#3d3933" stroke-width="1"/><path d="M${x + 17} ${y + 3}h${Math.max(10, width - 34)}" stroke="#a29a88" stroke-width="3"/>` : `<path d="M${x + 12} ${y + height - 9}H${x + width - 12}" stroke="#1f1814" stroke-width="2"/>`}
  `;
}

function basketDetails(x, y, width, height, label) {
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  return `
    <path d="M${x + 7} ${centerY - 5}Q${centerX} ${centerY - 18} ${x + width - 7} ${centerY - 5}L${x + width - 12} ${y + height - 7}H${x + 12}Z" fill="#5a4630" stroke="#291f17" stroke-width="2"/>
    <path d="M${x + 12} ${centerY}H${x + width - 12}M${x + 14} ${centerY + 7}H${x + width - 14}M${centerX - 8} ${centerY - 7}V${y + height - 9}M${centerX + 8} ${centerY - 7}V${y + height - 9}" stroke="#8a6c48" stroke-width="1.4" opacity=".7"/>
    <path d="M${x + 15} ${centerY - 7}Q${centerX} ${centerY - 20} ${x + width - 15} ${centerY - 7}" fill="#6f6b60" stroke="#3b3933" stroke-width="1.5"/>
    ${/pillow/i.test(label) ? `<rect x="${centerX - 10}" y="${centerY - 17}" width="20" height="12" rx="4" fill="#a39b8b" stroke="#514c44" stroke-width="1"/>` : `<path d="M${centerX - 13} ${centerY - 12}H${centerX + 13}" stroke="#a29a88" stroke-width="4"/>`}
  `;
}

function fireDetails(centerX, centerY, scale = 1) {
  return `
    <g transform="translate(${centerX} ${centerY}) scale(${scale})">
      <path d="M-25 15L22 -11M-22 -12L25 14" stroke="#33261d" stroke-width="8" stroke-linecap="round"/>
      ${[[-25, 15], [-13, 21], [2, 23], [17, 19], [26, 8], [-27, 2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#4c4d47" stroke="#242724" stroke-width="1.5"/>`).join('')}
      <path d="M0 14C-18 2 -6 -11 0 -25C5 -10 18 1 0 14Z" fill="#a85f3d" stroke="#57382b" stroke-width="1.5"/>
      <path d="M0 10C-7 2 0 -5 2 -13C9 0 6 7 0 10Z" fill="#d0a05d"/>
      <path d="M-8 -28C-18 -38 4 -42 -5 -54M10 -24C2 -34 22 -40 14 -50" fill="none" stroke="#777d78" stroke-width="3" stroke-linecap="round" opacity=".32"/>
    </g>
  `;
}

function featureDetails(feature, x, y, width, height) {
  const label = feature.label.toLowerCase();
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  if (label.includes('bed')) return bedDetails(x, y, width, height);
  if (label.includes('table')) return tableDetails(x, y, width, height);
  if (/cupboard|wardrobe|linen|pantry|drawers|cabinet|press/.test(label)) return cupboardDetails(x, y, width, height, label);
  if (/basket|cozy|blanket|pillow/.test(label)) return basketDetails(x, y, width, height, label);
  if (label.includes('fire') || label.includes('forge') || label.includes('hearth')) return fireDetails(centerX, centerY, Math.max(0.45, Math.min(width, height) / 90));
  if (/supplies|tools|stock|gear|tack|roots|bookcase/.test(label)) {
    return `${[0, 1, 2, 3, 4].map((index) => `<rect x="${x + 10 + index * Math.max(10, (width - 20) / 5)}" y="${y + 9}" width="${Math.max(7, (width - 30) / 6)}" height="${Math.max(10, height * 0.42)}" rx="1" fill="${['#5c4636', '#6b5b3e', '#465446', '#46565e', '#55465a'][index]}" stroke="#241f1a" stroke-width="1.2"/>`).join('')}<path d="M${x + 8} ${y + height - 12}H${x + width - 8}" stroke="#1f1a16" stroke-width="3"/>${woodGrain(x, y, width, height)}`;
  }
  if (label.includes('barrel')) {
    return `<rect x="${centerX - 14}" y="${y + 5}" width="28" height="${height - 10}" rx="8" fill="#4c3828" stroke="#211913" stroke-width="2"/><ellipse cx="${centerX}" cy="${y + 7}" rx="13" ry="4" fill="#6b5138" stroke="#211913" stroke-width="2"/><path d="M${centerX - 14} ${centerY - 8}H${centerX + 14}M${centerX - 14} ${centerY + 9}H${centerX + 14}" stroke="#252a27" stroke-width="3"/>`;
  }
  return `<rect x="${x + 5}" y="${y + 5}" width="${width - 10}" height="${height - 10}" rx="2" fill="#41342a" stroke="#1d1915" stroke-width="2"/>${woodGrain(x + 5, y + 5, width - 10, height - 10)}<path d="M${x + 12} ${y + height - 12}H${x + width - 12}" stroke="#736047" stroke-width="2" opacity=".55"/>`;
}

function circleFeatureDetails(feature, x, y, radius) {
  const label = feature.label.toLowerCase();
  if (label.includes('table')) return tableDetails(x - radius, y - radius, radius * 2, radius * 2);
  if (/basket|cozy|blanket|pillow/.test(label)) return basketDetails(x - radius, y - radius, radius * 2, radius * 2, label);
  if (label.includes('moonwell')) {
    return `
      <circle cx="${x}" cy="${y}" r="${radius * 0.8}" fill="#263c42" stroke="#71878a" stroke-width="2"/>
      <circle cx="${x}" cy="${y}" r="${radius * 0.58}" fill="none" stroke="#6f8f92" stroke-width="1.5" opacity=".55"/>
      <path d="M${x - radius * 0.35} ${y - radius * 0.45}A${radius * 0.58} ${radius * 0.58} 0 1 0 ${x + radius * 0.35} ${y + radius * 0.4}" fill="none" stroke="#a7b5ae" stroke-width="2" opacity=".55"/>
    `;
  }
  if (label.includes('lantern')) {
    return `<circle cx="${x}" cy="${y}" r="${radius * 1.8}" fill="#c49a58" opacity=".09"/><rect x="${x - radius * 0.5}" y="${y - radius * 0.72}" width="${radius}" height="${radius * 1.44}" rx="2" fill="#b08a4f" stroke="#2d2b25" stroke-width="2"/><path d="M${x - radius * 0.65} ${y - radius * 0.8}Q${x} ${y - radius * 1.45} ${x + radius * 0.65} ${y - radius * 0.8}M${x} ${y - radius * 0.7}V${y + radius * 0.7}" fill="none" stroke="#2d2b25" stroke-width="2"/>`;
  }
  if (label.includes('wheel')) {
    return `<circle cx="${x}" cy="${y}" r="${radius * 0.72}" fill="none" stroke="#6d5a41" stroke-width="3"/><path d="M${x - radius * 0.7} ${y}H${x + radius * 0.7}M${x} ${y - radius * 0.7}V${y + radius * 0.7}M${x - radius * 0.5} ${y - radius * 0.5}L${x + radius * 0.5} ${y + radius * 0.5}M${x + radius * 0.5} ${y - radius * 0.5}L${x - radius * 0.5} ${y + radius * 0.5}" stroke="#6d5a41" stroke-width="2"/>`;
  }
  return `<circle cx="${x}" cy="${y}" r="${radius * 0.72}" fill="#3d342b" stroke="#1e1a17" stroke-width="2"/>${woodGrain(x - radius * 0.6, y - radius * 0.6, radius * 1.2, radius * 1.2)}`;
}

function renderFeature(feature, cellSize, shadowId) {
  if (feature.type === 'circle') {
    const x = feature.x * cellSize;
    const y = feature.y * cellSize;
    const radius = feature.radius * cellSize;
    return `
      <g class="room-feature" filter="url(#${shadowId})">
        <circle cx="${x}" cy="${y}" r="${radius}" fill="${feature.color}" stroke="#1d1b18" stroke-width="2.5"/>
        ${circleFeatureDetails(feature, x, y, radius)}
        ${feature.label ? labelPlate(feature.label, x, y, 'room-feature-label', 8) : ''}
      </g>
    `;
  }
  const x = feature.x * cellSize + 5;
  const y = feature.y * cellSize + 5;
  const width = Math.max(0, feature.width * cellSize - 10);
  const height = Math.max(0, feature.height * cellSize - 10);
  return `
    <g class="room-feature" filter="url(#${shadowId})">
      <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="2" fill="${feature.color}" stroke="#1c1916" stroke-width="2.5"/>
      ${featureDetails(feature, x, y, width, height)}
      ${feature.label ? labelPlate(feature.label, x + width / 2, y + height / 2, 'room-feature-label', 8) : ''}
    </g>
  `;
}

function wallPath(path, palette) {
  return `
    <path d="${path}" fill="none" stroke="#1c1e1c" stroke-width="14" stroke-linecap="square"/>
    <path d="${path}" fill="none" stroke="${palette.wall}" stroke-width="10" stroke-linecap="square"/>
    <path d="${path}" fill="none" stroke="${palette.accent}" stroke-width="2" stroke-linecap="square" stroke-opacity=".48"/>
    <path d="${path}" fill="none" stroke="#a79b84" stroke-width="1" stroke-linecap="square" stroke-opacity=".18"/>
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
  const nameWidth = labelWidth(room.name, 9);
  return `
    <rect x="${x + 5}" y="${y + 5}" width="${width - 10}" height="${height - 10}" fill="#111615" fill-opacity=".2"/>
    ${paths.map((path) => wallPath(path, palette)).join('')}
    ${labelPlate(room.name, x + 10 + nameWidth / 2, y + 18, 'room-name-label', 9)}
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
  return `
    <g class="window-marker">
      <rect x="${x - 7}" y="${y - 7}" width="${width + 14}" height="${height + 14}" rx="1" fill="#252a29" stroke="#111514" stroke-width="2"/>
      <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="1" fill="#526772" stroke="#1d292e" stroke-width="3"/>
      <path d="M${centerX} ${y}V${y + height}M${x} ${centerY}H${x + width}" stroke="#1f2729" stroke-width="2"/>
      <path d="M${x + 3} ${y + 3}L${x + width - 3} ${y + height - 3}" stroke="#9aabca" stroke-width="1" opacity=".35"/>
      <path d="M${x - 5} ${y + height + 5}H${x + width + 5}" stroke="#4b3b2c" stroke-width="5" stroke-linecap="square"/>
    </g>
  `;
}

function renderRug(item, cellSize) {
  if (item.type === 'circle') {
    const x = item.x * cellSize;
    const y = item.y * cellSize;
    const radius = item.radius * cellSize;
    return `<g class="room-rug"><circle cx="${x}" cy="${y}" r="${radius}" fill="${item.color}" stroke="${item.accent}" stroke-width="2" opacity=".72"/><circle cx="${x}" cy="${y}" r="${radius * 0.78}" fill="none" stroke="${item.accent}" stroke-width="1.5" stroke-dasharray="3 5" opacity=".45"/></g>`;
  }
  const x = item.x * cellSize + 8;
  const y = item.y * cellSize + 8;
  const width = item.width * cellSize - 16;
  const height = item.height * cellSize - 16;
  return `
    <g class="room-rug">
      <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="2" fill="${item.color}" stroke="${item.accent}" stroke-width="2" opacity=".72"/>
      <rect x="${x + 6}" y="${y + 6}" width="${Math.max(0, width - 12)}" height="${Math.max(0, height - 12)}" fill="none" stroke="${item.accent}" stroke-width="1.3" stroke-dasharray="3 4" opacity=".45"/>
      <path d="M${x - 4} ${y + 8}h6M${x - 4} ${y + 18}h6M${x + width - 2} ${y + 8}h6M${x + width - 2} ${y + 18}h6" stroke="${item.accent}" stroke-width="1.5" opacity=".55"/>
    </g>
  `;
}

function renderMagicFurniture(item, cellSize, shadowId) {
  if (!item) return '';
  const labels = { barrel: 'Barrel', books: 'Bookcase', tools: 'Tools', forge: 'Forge', fire: 'Hearth', moonwell: 'Moonwell', blanket: 'Blanket basket', lantern: 'Lantern', roots: 'Root cupboard' };
  const label = labels[item.art] ?? 'Cupboard';
  const circle = ['moonwell', 'lantern'].includes(item.art);
  const feature = circle
    ? { type: 'circle', x: item.x + 0.5, y: item.y + 0.5, radius: 0.42, color: '#3b352c', label }
    : { type: 'rect', x: item.x, y: item.y, width: 1, height: 1, color: '#41342a', label };
  return renderFeature(feature, cellSize, shadowId);
}

function renderPatina(definition) {
  const seed = [...definition.id].reduce((total, character) => total + character.charCodeAt(0), 0);
  const stains = Array.from({ length: 12 }, (_, index) => {
    const x = 45 + ((seed * (index + 3) * 37) % 860);
    const y = 40 + ((seed * (index + 5) * 53) % 550);
    const radius = 8 + ((seed + index * 11) % 20);
    return `<ellipse cx="${x}" cy="${y}" rx="${radius * 1.8}" ry="${radius * 0.55}" fill="#171a17" opacity=".13" transform="rotate(${(index * 23) % 80 - 40} ${x} ${y})"/>`;
  }).join('');
  const cracks = Array.from({ length: 7 }, (_, index) => {
    const x = 70 + ((seed * (index + 2) * 41) % 820);
    const y = 55 + ((seed * (index + 4) * 29) % 520);
    return `<path d="M${x} ${y}l${8 + index} ${12 + index * 2}l-${5 + index} ${9 + index}l${10 + index} ${13 + index}" fill="none" stroke="#1d211e" stroke-width="1.4" opacity=".32"/>`;
  }).join('');
  return `<g class="room-patina">${stains}${cracks}</g>`;
}

export function renderRoomArt(definition) {
  if (definition.image) return '';
  const palette = palettes[definition.palette] ?? palettes.holly;
  const shadowId = `room-shadow-${definition.id}`;
  const grainId = `room-grain-${definition.id}`;
  const vignetteId = `room-vignette-${definition.id}`;
  return `
    <g class="room-art gritty-room-art">
      <defs>
        <filter id="${shadowId}" x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="2" dy="5" stdDeviation="3" flood-color="#090c0b" flood-opacity=".62"/>
        </filter>
        <pattern id="${grainId}" width="96" height="36" patternUnits="userSpaceOnUse">
          <path d="M0 0H96M0 18H96M0 36H96M27 0V18M71 18V36" fill="none" stroke="${palette.line}" stroke-width="1.4" opacity=".52"/>
          <path d="M5 7Q25 2 48 8M52 26Q72 20 91 27M8 31Q22 27 40 31" fill="none" stroke="${palette.accent}" stroke-width="1" opacity=".18"/>
          <circle cx="82" cy="8" r="1.6" fill="${palette.line}" opacity=".55"/>
        </pattern>
        <radialGradient id="${vignetteId}" cx="50%" cy="46%" r="72%">
          <stop offset="52%" stop-color="#080b0c" stop-opacity="0"/>
          <stop offset="100%" stop-color="#080b0c" stop-opacity=".62"/>
        </radialGradient>
      </defs>
      <rect width="${MAP_WIDTH}" height="${MAP_HEIGHT}" fill="${palette.background}"/>
      <rect x="14" y="14" width="${MAP_WIDTH - 28}" height="${MAP_HEIGHT - 28}" rx="2" fill="${palette.floor}" stroke="${palette.accent}" stroke-width="4"/>
      <rect x="20" y="20" width="${MAP_WIDTH - 40}" height="${MAP_HEIGHT - 40}" fill="url(#${grainId})" opacity=".82"/>
      ${renderPatina(definition)}
      ${(definition.rugs ?? []).map((item) => renderRug(item, definition.grid.cellSize)).join('')}
      ${definition.doorRooms.map((room) => renderRoomWalls(room, definition.grid.cellSize, palette)).join('')}
      ${definition.features.map((feature) => renderFeature(feature, definition.grid.cellSize, shadowId)).join('')}
      ${(definition.furniture ?? []).map((feature) => renderFeature(feature, definition.grid.cellSize, shadowId)).join('')}
      ${renderMagicFurniture(definition.magicItem, definition.grid.cellSize, shadowId)}
      ${(definition.windows ?? []).map((window) => renderWindow(window, definition.grid.cellSize)).join('')}
      <rect width="${MAP_WIDTH}" height="${MAP_HEIGHT}" fill="url(#${vignetteId})" pointer-events="none"/>
      <rect x="5" y="5" width="${MAP_WIDTH - 10}" height="${MAP_HEIGHT - 10}" rx="3" fill="none" stroke="#111513" stroke-opacity=".8" stroke-width="7"/>
    </g>
  `;
}
