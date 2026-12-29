export const GRID = Object.freeze({
  columns: 12,
  rows: 8,
  cellSize: 80,
  width: 960,
  height: 640,
});

export const TOKEN_COLORS = Object.freeze({
  player: '#55c7b4',
  enemy: '#e46f61',
  npc: '#d7aa5b',
});

export const MAPS = Object.freeze([
  {
    id: 'town',
    name: 'Brackenwick',
    shortName: 'Town',
    subtitle: 'Town overview',
    description: 'A market town built around the old king’s road.',
    image: './assets/maps/town.webp',
    parent: null,
    houses: [
      { target: 'tavern', name: 'The Gilded Goblin', label: 'Tavern', x: 4, y: 1, width: 2, height: 2 },
      { target: 'smithy', name: 'Bramble & Blade', label: 'Smithy', x: 4, y: 4, width: 2, height: 2 },
      { target: 'shrine', name: 'Moonwell Shrine', label: 'Shrine', x: 8, y: 4, width: 2, height: 2 },
    ],
    initiallyRevealed: [],
    tokens: [
      { id: 'town-lyra', name: 'Lyra', kind: 'player', x: 6, y: 2, hp: 24, maxHp: 24, color: '#55c7b4' },
      { id: 'town-finn', name: 'Finn', kind: 'player', x: 6, y: 4, hp: 18, maxHp: 18, color: '#78a9e8' },
      { id: 'town-mira', name: 'Mira', kind: 'player', x: 7, y: 4, hp: 20, maxHp: 20, color: '#c39be8' },
      { id: 'town-orren', name: 'Orren', kind: 'player', x: 6, y: 5, hp: 16, maxHp: 16, color: '#e5b567' },
      { id: 'town-scout', name: 'Goblin scout', kind: 'enemy', x: 10, y: 3, hp: 7, maxHp: 7, color: '#e46f61' },
    ],
  },
  {
    id: 'tavern',
    name: 'The Gilded Goblin',
    shortName: 'Tavern',
    subtitle: 'Tavern interior',
    description: 'A crooked taproom with a suspiciously quiet cellar.',
    image: './assets/maps/tavern.svg',
    parent: 'town',
    houses: [],
    initiallyRevealed: [{ x: 4, y: 6, width: 5, height: 2 }],
    tokens: [
      { id: 'tavern-lyra', name: 'Lyra', kind: 'player', x: 5, y: 6, hp: 24, maxHp: 24, color: '#55c7b4' },
      { id: 'tavern-finn', name: 'Finn', kind: 'player', x: 4, y: 6, hp: 18, maxHp: 18, color: '#78a9e8' },
      { id: 'tavern-mira', name: 'Mira', kind: 'player', x: 6, y: 6, hp: 20, maxHp: 20, color: '#c39be8' },
      { id: 'tavern-orren', name: 'Orren', kind: 'player', x: 7, y: 6, hp: 16, maxHp: 16, color: '#e5b567' },
      { id: 'tavern-barkeep', name: 'Barkeep Bree', kind: 'npc', x: 2, y: 2, hp: 12, maxHp: 12, color: '#d7aa5b' },
      { id: 'tavern-goblin-1', name: 'Goblin cutter', kind: 'enemy', x: 7, y: 2, hp: 7, maxHp: 7, color: '#e46f61' },
      { id: 'tavern-goblin-2', name: 'Goblin lookout', kind: 'enemy', x: 9, y: 4, hp: 7, maxHp: 7, color: '#e46f61' },
      { id: 'tavern-boss', name: 'Sneek the Red', kind: 'enemy', x: 9, y: 1, hp: 15, maxHp: 15, color: '#c94c4c' },
    ],
  },
  {
    id: 'smithy',
    name: 'Bramble & Blade',
    shortName: 'Smithy',
    subtitle: 'Smithy interior',
    description: 'Heat, hammering, and a trail of tiny footprints.',
    image: './assets/maps/smithy.svg',
    parent: 'town',
    houses: [],
    initiallyRevealed: [{ x: 4, y: 6, width: 4, height: 2 }],
    tokens: [
      { id: 'smithy-lyra', name: 'Lyra', kind: 'player', x: 5, y: 6, hp: 24, maxHp: 24, color: '#55c7b4' },
      { id: 'smithy-finn', name: 'Finn', kind: 'player', x: 4, y: 6, hp: 18, maxHp: 18, color: '#78a9e8' },
      { id: 'smithy-mira', name: 'Mira', kind: 'player', x: 6, y: 6, hp: 20, maxHp: 20, color: '#c39be8' },
      { id: 'smithy-orren', name: 'Orren', kind: 'player', x: 7, y: 6, hp: 16, maxHp: 16, color: '#e5b567' },
      { id: 'smithy-goblin-1', name: 'Goblin tinker', kind: 'enemy', x: 8, y: 2, hp: 7, maxHp: 7, color: '#e46f61' },
      { id: 'smithy-goblin-2', name: 'Goblin brute', kind: 'enemy', x: 3, y: 2, hp: 12, maxHp: 12, color: '#c94c4c' },
    ],
  },
  {
    id: 'shrine',
    name: 'Moonwell Shrine',
    shortName: 'Shrine',
    subtitle: 'Shrine interior',
    description: 'A moonlit sanctuary where the water whispers back.',
    image: './assets/maps/shrine.svg',
    parent: 'town',
    houses: [],
    initiallyRevealed: [{ x: 4, y: 6, width: 4, height: 2 }],
    tokens: [
      { id: 'shrine-lyra', name: 'Lyra', kind: 'player', x: 5, y: 6, hp: 24, maxHp: 24, color: '#55c7b4' },
      { id: 'shrine-finn', name: 'Finn', kind: 'player', x: 4, y: 6, hp: 18, maxHp: 18, color: '#78a9e8' },
      { id: 'shrine-mira', name: 'Mira', kind: 'player', x: 6, y: 6, hp: 20, maxHp: 20, color: '#c39be8' },
      { id: 'shrine-orren', name: 'Orren', kind: 'player', x: 7, y: 6, hp: 16, maxHp: 16, color: '#e5b567' },
      { id: 'shrine-keeper', name: 'Sister Elowen', kind: 'npc', x: 5, y: 1, hp: 16, maxHp: 16, color: '#d7aa5b' },
      { id: 'shrine-guardian', name: 'Moonwell guardian', kind: 'enemy', x: 5, y: 3, hp: 22, maxHp: 22, color: '#c94c4c' },
    ],
  },
]);

export function getMapDefinition(mapId) {
  return MAPS.find((map) => map.id === mapId);
}
