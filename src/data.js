export const MAP_DIMENSIONS = Object.freeze({ width: 960, height: 640 });
export const TOWN_GRID = Object.freeze({ columns: 24, rows: 16, cellSize: 40 });
export const ROOM_GRID = Object.freeze({ columns: 12, rows: 8, cellSize: 80 });

export const WEATHER = Object.freeze([
  { id: 'clear', name: 'Clear', coldDc: 10, visibility: 'Night visibility', effect: 'Extreme Cold DC 10 · +1 pursuit when goblins go outside without covering their tracks.' },
  { id: 'snowing', name: 'Snowing', coldDc: 12, visibility: '40 ft visibility', effect: 'Extreme Cold DC 12 · Maximum visibility 40 ft.' },
  { id: 'blizzard', name: 'Blizzard', coldDc: 14, visibility: '20 ft visibility', effect: 'Extreme Cold DC 14 · Maximum visibility 20 ft · Advantage on Dexterity (Stealth) checks.' },
]);

export const ADVENTURERS = Object.freeze([
  { id: 'bill', name: 'Bill Bash', role: 'Fighter', threshold: 8, hp: 85, ac: 14, speed: 30, color: '#e46f61', kind: 'enemy', ability: 'Doorknocker · Juggernaut' },
  { id: 'elyn', name: 'Elyn Vinespeaker', role: 'Cleric', threshold: 7, hp: 65, ac: 10, speed: 35, color: '#e5b567', kind: 'enemy', ability: 'Hometown Advantage · Inspire Villagers · Pacifist' },
  { id: 'shrike', name: 'Shrike', role: 'Rogue', threshold: 6, hp: 55, ac: 15, speed: 30, color: '#c39be8', kind: 'enemy', ability: 'Trapper · Ambusher · Cunning Action' },
  { id: 'hanna', name: 'Hanna Hilltopple', role: 'Wizard', threshold: 5, hp: 35, ac: 11, speed: 25, color: '#78a9e8', kind: 'enemy', ability: 'Magical Wards · Watchful Familiar · Lucky' },
]);

export const GOBLINS = Object.freeze([
  { id: 'stubtoe', name: 'Stubtoe', hp: 10, ac: 12, speed: 35, color: '#55c7b4', kind: 'player', ability: 'Go For The Toes · Yeet · Nimble Escape' },
  { id: 'sneako', name: 'Sneako', hp: 10, ac: 14, speed: 30, color: '#78a9e8', kind: 'player', ability: 'Long Fringe · Nimbler Escape · Nosepicker' },
  { id: 'chunkz', name: 'Chunkz', hp: 22, ac: 14, speed: 30, color: '#e5b567', kind: 'player', ability: 'Sugar Rush · Thick Skin · Nimble Escape' },
  { id: 'worm', name: 'Worm', hp: 13, ac: 12, speed: 30, color: '#c39be8', kind: 'player', ability: 'Big Brain · Wielder of Booyagh · Nimble Escape' },
  { id: 'peepers', name: 'Peepers', hp: 4, ac: 12, speed: 30, color: '#e58fa8', kind: 'player', ability: 'Got A Bad Feeling · Magic Eye · Dodgy' },
  { id: 'sweet-baboo', name: 'Sweet Baboo', hp: 7, ac: 13, speed: 25, color: '#8fd0a5', kind: 'player', ability: 'Baby · Puppy Eyes · Nimble Escape' },
]);

export const SANTA = Object.freeze({
  id: 'santa',
  name: 'Santa',
  hp: 30,
  ac: 15,
  speed: 30,
  color: '#d95f59',
  kind: 'npc',
  ability: 'Holiday guest · Custom campaign character',
});

export const CHARACTER_TEMPLATES = Object.freeze([...GOBLINS, ...ADVENTURERS, SANTA]);

export const REQUIRED_COZIES = Object.freeze([
  { id: 'blankets', name: 'Blankets', quantity: '2×' },
  { id: 'pillows', name: 'Pillows', quantity: '4×' },
  { id: 'chocolate', name: 'Chocolate', quantity: '1×' },
  { id: 'stuffed-toy', name: 'New stuffed toy', quantity: '1×' },
]);

export const SPECIAL_COZIES = Object.freeze([
  'Extra blanket',
  'Two extra pillows',
  'Three snikkety snacks',
  'Hot water bottle',
  'Onesie',
  'Bathrobe',
  'Fur coat',
  'Big kettle',
  'Mattress',
  'Musical instrument',
  'Storybook with lots of pictures',
  'Hot chocolate',
  'Shiny mittens',
  'Red mug',
  'Nightlight',
  'Big beanbag',
  'Scented candles',
  'Warm socks taken off someone’s feet',
  'A puppy',
  'Something from the adventurer',
]);

export const GUBBINS = Object.freeze([
  { name: 'Dread Helm', description: '+1 AC and advantage on Charisma (Intimidation) checks.' },
  { name: 'Brass Earhorn', description: 'Hear through a wall with a DC 10 Wisdom (Perception) check.' },
  { name: 'Vermin Loincloth', description: '3 uses · Summon a bat, frog, or rat for one hour.' },
  { name: 'Kobold Gold', description: 'Fake coins totaling 50gp · DC 14 Intelligence (Investigation) reveals the deceit.' },
  { name: 'Bangstik', description: 'Start a small fire dealing 1d4 damage per round.' },
  { name: 'Ogre Floss', description: '60 ft of rope that reconnects itself after being cut.' },
  { name: 'Goblin Medicine', description: '1 use · Drink then slap a dead goblin to cast revivify.' },
  { name: 'The Only Blanket', description: 'Immune to extreme cold · Refusing to share grants 1d6 + 4 temporary HP.' },
  { name: 'Nap Dust', description: '1 use · A 15 ft cone must save DC 12 or sleep for 10 minutes.' },
  { name: 'Dramatico Exito', description: '1 use · A 15 ft explosion of smoke and ball bearings.' },
  { name: 'Sovereign Glue', description: '2 uses · Permanently binds two things together.' },
  { name: 'Pork Potion', description: '1 use · Causes a Wild Magic Surge every round for one minute.' },
]);

export const SPECIAL_EVENTS = Object.freeze([
  { outdoor: 'Adventurer confrontation.', indoor: 'Nothing.' },
  { outdoor: 'A villager walks nearby · DC 10 group Dexterity (Stealth) or the villager investigates.', indoor: 'A sleeper yells · Each sleeping resident has a 50% chance of waking.' },
  { outdoor: 'A talking frog offers town information in exchange for the goblins’ best blanket.', indoor: 'Nothing.' },
  { outdoor: 'Stan spots the goblins and insists on joining the heist.', indoor: 'Nothing.' },
  { outdoor: 'The goblins find a random gubbin in the snow.', indoor: 'Any residents currently awake go to bed.' },
  { outdoor: 'The goblins must save against extreme cold.', indoor: 'Nothing.' },
  { outdoor: 'The goblins must save against extreme cold.', indoor: 'Nothing.' },
  { outdoor: 'Nothing.', indoor: 'Nothing.' },
  { outdoor: 'Nothing.', indoor: 'Nothing.' },
  { outdoor: 'Nothing.', indoor: 'Nothing.' },
]);

const houseRules = {
  defense: { count: 2, sides: 10, modifier: 2, label: '2d10 + 2' },
  residents: { count: 1, sides: 6, modifier: 0, label: '1d6' },
  unlockedBelow: 10,
  inventory: 'One blanket per two residents · One pillow per resident · 25% chance of a specific item or special cozy.',
  special: 'If either defense die rolls a 1, all residents are awake. Stealth DC equals 10 + residents.',
};

function party(mapId, positions = [[3, 6], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6]]) {
  return GOBLINS.map((goblin, index) => ({
    id: `${mapId}-${goblin.id}`,
    templateId: goblin.id,
    name: goblin.name,
    kind: 'player',
    x: positions[index][0],
    y: positions[index][1],
    hp: goblin.hp,
    maxHp: goblin.hp,
    color: goblin.color,
    ac: goblin.ac,
    speed: goblin.speed,
    ability: goblin.ability,
    exhaustion: 0,
    gubbinId: null,
  }));
}

function resident(mapId, id, name, x, y, options = {}) {
  return {
    id: `${mapId}-${id}`,
    templateId: options.templateId ?? null,
    name,
    kind: options.kind ?? 'npc',
    x,
    y,
    hp: options.hp ?? 11,
    maxHp: options.hp ?? 11,
    color: options.color ?? '#d7aa5b',
    ac: options.ac ?? 12,
    speed: options.speed ?? 30,
    ability: options.ability ?? 'Villager',
    exhaustion: 0,
    gubbinId: null,
  };
}

function rect(x, y, width, height, color, label = '') {
  return { type: 'rect', x, y, width, height, color, label };
}

function circle(x, y, radius, color, label = '') {
  return { type: 'circle', x, y, radius, color, label };
}

const defaultExit = [{ target: 'town', name: 'Little Humbleton', label: 'Exit', x: 5, y: 7, width: 2, height: 1 }];

function room(config) {
  return {
    parent: 'town',
    subtitle: 'Building interior',
    image: null,
    grid: ROOM_GRID,
    fogMode: 'rooms',
    visionRadius: 1,
    houses: [],
    exits: defaultExit,
    doorRooms: [],
    rules: houseRules,
    ...config,
    tokens: [...party(config.id), ...(config.residents ?? [])],
  };
}

export const MAPS = Object.freeze([
  {
    id: 'town',
    name: 'Little Humbleton',
    shortName: 'Town',
    subtitle: 'Village overview',
    description: 'A sleepy winter village of farmers and loggers · Outdoor snow is difficult terrain.',
    image: './assets/maps/town.webp',
    parent: null,
    grid: TOWN_GRID,
    fogMode: 'town',
    visionRadius: 3,
    palette: 'town',
    features: [],
    doorRooms: [],
    exits: [],
    rules: null,
    houses: [
      { target: 'holly-house', name: 'Holly House', label: 'Holly', x: 7, y: 4, width: 1, height: 1 },
      { target: 'tavern', name: 'Hooting Owlbear Inn', label: 'Inn', x: 10, y: 4, width: 1, height: 1 },
      { target: 'general-store', name: 'The General Store', label: 'Store', x: 12, y: 5, width: 1, height: 1 },
      { target: 'stable', name: 'The Stable', label: 'Stable', x: 15, y: 5, width: 1, height: 1 },
      { target: 'frost-house', name: 'Frost House', label: 'Frost', x: 18, y: 5, width: 1, height: 1 },
      { target: 'burrow-house', name: 'Burrow House', label: 'Burrow', x: 7, y: 9, width: 1, height: 1 },
      { target: 'smithy', name: 'The Smithy', label: 'Smithy', x: 10, y: 10, width: 1, height: 1 },
      { target: 'lantern-house', name: 'Lantern House', label: 'Lantern', x: 13, y: 9, width: 1, height: 1 },
      { target: 'shrine', name: 'Moonwell Shrine', label: 'Shrine', x: 16, y: 10, width: 1, height: 1 },
      { target: 'chimney-house', name: 'Chimney House', label: 'Chimney', x: 19, y: 10, width: 1, height: 1 },
    ],
    tokens: party('town', [[9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8]]),
  },
  room({
    id: 'tavern',
    name: 'Hooting Owlbear Inn',
    shortName: 'Owlbear Inn',
    description: 'Taproom, kitchen, four guest rooms, and the owner’s bedroom.',
    palette: 'tavern',
    rules: {
      defense: { count: 2, sides: 10, modifier: 2, label: '2d10 + 2 · External doors unlocked' },
      residents: { count: 2, sides: 4, modifier: 1, label: 'Barman + 2d4 patrons' },
      externalUnlocked: true,
      inventory: 'Drinks · Fully stocked kitchen · Hot water bottles · Bedding · Stuffed owlbear toy on the mantle.',
      special: 'Roll separate defenses for guest rooms. While pursuit is zero, the adventurer is in the taproom.',
    },
    doorRooms: [
      { id: 'guest-1', name: 'Guest room 1', x: 0, y: 0, width: 2, height: 2, door: { x: 1, y: 2 }, open: false },
      { id: 'guest-2', name: 'Guest room 2', x: 2, y: 0, width: 2, height: 2, door: { x: 3, y: 2 }, open: false },
      { id: 'guest-3', name: 'Guest room 3', x: 4, y: 0, width: 2, height: 2, door: { x: 5, y: 2 }, open: false },
      { id: 'guest-4', name: 'Guest room 4', x: 6, y: 0, width: 3, height: 2, door: { x: 7, y: 2 }, open: false },
      { id: 'owners-room', name: 'Owner’s bedroom', x: 9, y: 0, width: 3, height: 2, door: { x: 10, y: 2 }, open: false },
    ],
    features: [
      rect(0, 0, 2, 1, '#77705d', 'Bed'), rect(2, 0, 2, 1, '#77705d', 'Bed'), rect(4, 0, 2, 1, '#77705d', 'Bed'),
      rect(6, 0, 3, 1, '#77705d', 'Bed'), rect(9, 0, 3, 1, '#77705d', 'Owner’s bed'),
      rect(0, 3, 3, 1, '#8a6440', 'Bar'), rect(0, 4, 1, 2, '#a74f38', 'Fire'),
      circle(5, 4, 0.65, '#a47a4c', 'Table'), circle(8, 4, 0.65, '#a47a4c', 'Table'), circle(5, 6, 0.55, '#a47a4c', ''),
      rect(9, 5, 2, 1, '#4b382b', 'Cellar'),
    ],
    residents: [
      resident('tavern', 'barman', 'Barman', 2, 4, { ability: 'Barman · Taproom resident' }),
      resident('tavern', 'patron-1', 'Patron', 4, 4, { ability: 'Taproom patron' }),
      resident('tavern', 'patron-2', 'Patron', 8, 5, { ability: 'Taproom patron' }),
    ],
  }),
  room({
    id: 'general-store',
    name: 'The General Store',
    shortName: 'General Store',
    description: 'Winter gear, adventuring supplies, three cats, and a large wooden sled.',
    palette: 'store',
    rules: {
      defense: { count: 1, sides: 12, modifier: 10, label: '1d12 + 10' },
      residents: { fixed: 3, label: '3 cats' },
      inventory: 'Basic adventuring gear worth 25gp or less · Winter gear · Large wooden sled.',
      special: 'This, That, and It are three CN cats. The sled carries four goblins and moves 40 ft per round over snow.',
    },
    doorRooms: [{ id: 'stockroom', name: 'Stockroom', x: 9, y: 0, width: 3, height: 3, door: { x: 10, y: 3 }, open: false }],
    features: [
      rect(1, 1, 6, 1, '#76583b', 'Supplies'), rect(1, 3, 6, 1, '#76583b', 'Winter gear'),
      rect(9, 0, 3, 1, '#77705d', 'Stock'), rect(2, 5, 4, 1, '#8a6440', 'Sled'), circle(7, 5, 0.45, '#333b3b', 'Wheel'), circle(7, 6, 0.45, '#333b3b', 'Wheel'),
    ],
    residents: [
      resident('general-store', 'this', 'This', 2, 2, { hp: 4, ac: 12, speed: 40, ability: 'CN cat', color: '#b8a98a' }),
      resident('general-store', 'that', 'That', 4, 2, { hp: 4, ac: 12, speed: 40, ability: 'CN cat', color: '#b8a98a' }),
      resident('general-store', 'it', 'It', 6, 2, { hp: 4, ac: 12, speed: 40, ability: 'CN cat', color: '#b8a98a' }),
    ],
  }),
  room({
    id: 'stable',
    name: 'The Stable',
    shortName: 'Stable',
    description: 'A drafty wooden stable with animals, horse blankets, and a tack room.',
    palette: 'stable',
    rules: {
      defense: { count: 2, sides: 8, modifier: 0, label: '2d8 · Unlocked below 10' },
      residents: { count: 2, sides: 4, modifier: 2, label: 'Animals + 2d4 horses and mules' },
      unlockedBelow: 10,
      inventory: 'Horse blankets · Hay · Apples and carrots · Manure · 10% chance of a special cozy.',
      special: 'Bodacious the pig sleeps beneath an exceptionally warm blanket. A mastiff guards the stable.',
    },
    doorRooms: [{ id: 'tack-room', name: 'Tack room', x: 0, y: 0, width: 3, height: 3, door: { x: 2, y: 3 }, open: false }],
    features: [
      rect(0, 0, 3, 1, '#76583b', 'Tack'), rect(4, 0, 2, 3, '#67503a', 'Stall'), rect(7, 0, 2, 3, '#67503a', 'Stall'),
      rect(4, 4, 2, 2, '#67503a', 'Pigpen'), rect(8, 4, 3, 1, '#8a6440', 'Hay'), circle(10, 6, 0.55, '#d7aa5b', 'Blanket'),
    ],
    residents: [
      resident('stable', 'bodacious', 'Bodacious', 5, 5, { hp: 19, ac: 12, speed: 40, ability: 'Large temperamental pig · Sleeping beneath a warm blanket', color: '#e58fa8' }),
      resident('stable', 'mastiff', 'Guard mastiff', 8, 3, { hp: 11, ac: 13, speed: 40, ability: 'Excitable guard mastiff', kind: 'enemy', color: '#e46f61' }),
      resident('stable', 'horse', 'Horse', 5, 2, { hp: 13, ac: 12, speed: 50, ability: 'Stable horse', color: '#b8a98a' }),
    ],
  }),
  room({
    id: 'smithy',
    name: 'The Smithy',
    shortName: 'Smithy',
    description: 'A village workshop with a forge, anvil, and a locked back room.',
    palette: 'smithy',
    doorRooms: [{ id: 'back-room', name: 'Back room', x: 9, y: 0, width: 3, height: 3, door: { x: 10, y: 3 }, open: false }],
    features: [
      rect(7, 1, 2, 2, '#a74f38', 'Forge'), circle(4, 4, 0.55, '#333b3b', 'Anvil'), rect(1, 1, 4, 1, '#76583b', 'Tools'),
      rect(9, 0, 3, 1, '#77705d', 'Storage'), rect(1, 5, 2, 1, '#67503a', 'Coal'),
    ],
    residents: [resident('smithy', 'smith', 'Village smith', 3, 3, { ability: 'Villager · Smith' })],
  }),
  room({
    id: 'shrine',
    name: 'Moonwell Shrine',
    shortName: 'Shrine',
    description: 'A quiet village shrine with an inner sanctum behind a wooden door.',
    palette: 'shrine',
    doorRooms: [{ id: 'sanctum', name: 'Inner sanctum', x: 4, y: 0, width: 4, height: 3, door: { x: 5, y: 3 }, open: false }],
    features: [
      circle(6, 4, 1.5, '#4f8f96', 'Moonwell'), rect(1, 2, 2, 4, '#4b3e35', 'Pews'), rect(9, 2, 2, 4, '#4b3e35', 'Pews'),
      rect(4, 0, 4, 1, '#77705d', 'Altar'), circle(5, 5, 0.18, '#ffe6a0', ''), circle(7, 5, 0.18, '#ffe6a0', ''),
    ],
    residents: [resident('shrine', 'keeper', 'Shrine keeper', 8, 2, { ability: 'Villager · Keeper of the Moonwell' })],
  }),
  room({
    id: 'holly-house',
    name: 'Holly House',
    shortName: 'Holly House',
    description: 'A timber home with a bedroom behind a wooden door.',
    palette: 'holly',
    doorRooms: [{ id: 'bedroom', name: 'Bedroom', x: 0, y: 0, width: 4, height: 3, door: { x: 2, y: 3 }, open: false }],
    features: [rect(0, 0, 3, 1, '#77705d', 'Bed'), circle(6, 4, 0.7, '#8a6440', 'Table'), rect(9, 1, 2, 2, '#a74f38', 'Hearth'), rect(5, 6, 2, 1, '#6f4d35', 'Chest')],
    residents: [resident('holly-house', 'resident', 'Sleeping resident', 2, 1, { ability: 'Sleeping villager' })],
  }),
  room({
    id: 'frost-house',
    name: 'Frost House',
    shortName: 'Frost House',
    description: 'A sturdy thatched home with a warm bedroom and a drafty front room.',
    palette: 'frost',
    doorRooms: [{ id: 'bedroom', name: 'Bedroom', x: 8, y: 0, width: 4, height: 3, door: { x: 9, y: 3 }, open: false }],
    features: [rect(9, 0, 3, 1, '#77705d', 'Bed'), circle(4, 4, 0.7, '#8a6440', 'Table'), rect(1, 1, 2, 2, '#a74f38', 'Hearth'), rect(5, 6, 2, 1, '#6f4d35', 'Blanket chest')],
    residents: [resident('frost-house', 'resident', 'Sleeping resident', 10, 1, { ability: 'Sleeping villager' })],
  }),
  room({
    id: 'lantern-house',
    name: 'Lantern House',
    shortName: 'Lantern House',
    description: 'A cozy cottage with a lantern-lit front room and a closed bedroom.',
    palette: 'lantern',
    doorRooms: [{ id: 'bedroom', name: 'Bedroom', x: 0, y: 0, width: 4, height: 3, door: { x: 2, y: 3 }, open: false }],
    features: [rect(0, 0, 3, 1, '#77705d', 'Bed'), circle(6, 4, 0.65, '#8a6440', 'Table'), circle(9, 2, 0.25, '#ffe6a0', 'Lantern'), rect(8, 5, 3, 1, '#6f4d35', 'Bench')],
    residents: [resident('lantern-house', 'resident', 'Sleeping resident', 2, 1, { ability: 'Sleeping villager' })],
  }),
  room({
    id: 'burrow-house',
    name: 'Burrow House',
    shortName: 'Burrow House',
    description: 'A low timber house with a root cellar behind a side door.',
    palette: 'burrow',
    doorRooms: [{ id: 'root-cellar', name: 'Root cellar', x: 0, y: 4, width: 3, height: 3, door: { x: 3, y: 5 }, open: false }],
    features: [rect(0, 4, 3, 1, '#67503a', 'Roots'), circle(6, 3, 0.7, '#8a6440', 'Table'), rect(8, 1, 3, 2, '#77705d', 'Bed'), rect(8, 5, 2, 1, '#6f4d35', 'Food chest')],
    residents: [resident('burrow-house', 'resident', 'Sleeping resident', 1, 5, { ability: 'Sleeping villager' })],
  }),
  room({
    id: 'chimney-house',
    name: 'Chimney House',
    shortName: 'Chimney House',
    description: 'A snug home with a large hearth and a bedroom upstairs.',
    palette: 'chimney',
    doorRooms: [{ id: 'bedroom', name: 'Bedroom', x: 4, y: 0, width: 4, height: 3, door: { x: 5, y: 3 }, open: false }],
    features: [rect(4, 0, 3, 1, '#77705d', 'Bed'), rect(9, 1, 2, 3, '#a74f38', 'Large hearth'), circle(3, 4, 0.7, '#8a6440', 'Table'), rect(1, 6, 3, 1, '#6f4d35', 'Toy chest')],
    residents: [resident('chimney-house', 'resident', 'Sleeping resident', 6, 1, { ability: 'Sleeping villager' })],
  }),
]);

export function getMapDefinition(mapId) {
  return MAPS.find((map) => map.id === mapId);
}

export function getMapGrid(mapId) {
  return getMapDefinition(mapId)?.grid ?? ROOM_GRID;
}

export function getCharacterTemplate(templateId) {
  return CHARACTER_TEMPLATES.find((character) => character.id === templateId);
}

export function getWeather(weatherId) {
  return WEATHER.find((weather) => weather.id === weatherId) ?? WEATHER[1];
}

export function getAdventurer(adventurerId) {
  return ADVENTURERS.find((adventurer) => adventurer.id === adventurerId) ?? ADVENTURERS[0];
}
