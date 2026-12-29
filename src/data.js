export const MAP_DIMENSIONS = Object.freeze({ width: 960, height: 640 });
export const TOWN_GRID = Object.freeze({ columns: 30, rows: 20, cellSize: 32 });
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

export const PDF_CREATURES = Object.freeze([
  { id: 'villager', name: 'Villager', hp: 11, ac: 12, speed: 30, color: '#d7aa5b', kind: 'npc', ability: 'Scimitar · Unarmed · Light Crossbow', group: 'PDF creature' },
  { id: 'bodacious', name: 'Bodacious', hp: 19, ac: 10, speed: 30, color: '#e58fa8', kind: 'npc', ability: 'Charge · Plow forward · Stench · Headbutt', group: 'PDF creature' },
  { id: 'cat', name: 'Cat', hp: 2, ac: 12, speed: 40, color: '#b8a98a', kind: 'npc', ability: 'Keen Smell · Claws · Climb 30 ft.', group: 'PDF creature' },
  { id: 'mastiff', name: 'Mastiff', hp: 5, ac: 12, speed: 40, color: '#e46f61', kind: 'enemy', ability: 'Keen Hearing and Smell · Bite', group: 'PDF creature' },
]);

export const CHARACTER_TEMPLATES = Object.freeze([...GOBLINS, ...ADVENTURERS, ...PDF_CREATURES, SANTA]);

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

function townPositions(positions) {
  return positions.map(([x, y]) => [Math.round(x * 1.25), Math.round(y * 1.25)]);
}

const TOWN_ARTWORK = Object.freeze({ width: 800, height: 555 });

function townPortal(target, name, label, artworkX, artworkY, options = {}) {
  const scale = Math.max(MAP_DIMENSIONS.width / TOWN_ARTWORK.width, MAP_DIMENSIONS.height / TOWN_ARTWORK.height);
  const offsetX = (MAP_DIMENSIONS.width - TOWN_ARTWORK.width * scale) / 2;
  const offsetY = (MAP_DIMENSIONS.height - TOWN_ARTWORK.height * scale) / 2;
  const anchor = [
    Math.round((artworkX * scale + offsetX) * 100) / 100,
    Math.round((artworkY * scale + offsetY) * 100) / 100,
  ];
  return {
    target,
    name,
    label,
    x: Math.floor(anchor[0] / TOWN_GRID.cellSize),
    y: Math.floor(anchor[1] / TOWN_GRID.cellSize),
    width: 1,
    height: 1,
    anchor,
    zone: options.zone ?? [32, 26],
    labelOffset: options.labelOffset ?? [0, -38],
  };
}

export const HEAT_CONDITIONS = Object.freeze([
  { id: 'christmas-lights', level: 1, name: 'Christmas lights', symbol: '✦', description: 'Christmas lights illuminate houses and streets.', positions: townPositions([[6, 6], [11, 6], [17, 6], [8, 11], [15, 11]]), interactionLabel: 'Borrow the lights', effect: 'improvise', result: 'Christmas lights borrowed · A colorful distraction is ready.' },
  { id: 'residents-watch', level: 1, name: 'Watching residents', symbol: '!', description: 'Residents watch from windows and doorways.', positions: townPositions([[7, 4], [10, 4], [18, 5], [13, 9]]), interactionLabel: 'Wave and blend in', effect: 'improvise', result: 'The goblins wave · Residents are unsure whether to applaud.' },
  { id: 'dogs', level: 1, name: 'Barking dogs', symbol: 'D', description: 'Dogs roam the streets and bark at suspicious activity.', positions: townPositions([[4, 8], [18, 8], [21, 12]]), interactionLabel: 'Distract the dogs', effect: 'improvise', result: 'A dog is distracted by a suspiciously interesting snack.' },
  { id: 'snowball-children', level: 1, name: 'Snowball fight', symbol: 'S', description: 'Children play snowball fights in the streets.', positions: townPositions([[11, 9], [12, 9], [16, 8]]), interactionLabel: 'Join the snowball fight', effect: 'cover', result: 'Snowball fight joined · Excellent cover, questionable aim.' },
  { id: 'spud-guns', level: 2, name: 'Homemade spud guns', symbol: 'SP', description: 'Children carry homemade potato guns.', positions: townPositions([[8, 9], [14, 9]]), interactionLabel: 'Steal a spud gun', effect: 'loot', lootName: 'Homemade spud gun', result: 'Spud gun stolen · Ammunition is plentiful and regrettable.' },
  { id: 'floodlights', level: 2, name: 'Outdoor floodlights', symbol: 'FL', description: 'Residents install powerful outdoor floodlights.', positions: townPositions([[6, 5], [17, 5], [20, 10]]), interactionLabel: 'Redirect a floodlight', effect: 'improvise', result: 'Floodlight redirected · One alley becomes dramatically darker.' },
  { id: 'barricades', level: 2, name: 'Garden barricades', symbol: 'B', description: 'Garden furniture, bins, and fencing block the streets.', positions: townPositions([[9, 10], [14, 10], [18, 11]]), interactionLabel: 'Hide behind the barricade', effect: 'cover', result: 'Barricade used as cover · A garden gnome witnesses nothing.' },
  { id: 'tripwires', level: 2, name: 'Tripwires and bells', symbol: 'T', description: 'Tripwires, bells, and decorations are strung across alleys.', positions: townPositions([[11, 7], [15, 7]]), interactionLabel: 'Re-route a tripwire', effect: 'improvise', result: 'Tripwire re-routed · The patrol now guards a different alley.' },
  { id: 'patrols', level: 2, name: 'Neighbourhood patrols', symbol: 'P', description: 'Amateur neighbourhood patrols roam the streets.', positions: townPositions([[5, 8], [19, 8]]), interactionLabel: 'Misdirect the patrol', effect: 'distraction', result: 'Patrol misdirected · Pursuit decreases by 1.' },
  { id: 'snow-forts', level: 2, name: 'Snow forts', symbol: 'F', description: 'Snow forts defend strategic intersections.', positions: townPositions([[12, 11], [17, 12]]), interactionLabel: 'Use the snow fort', effect: 'cover', result: 'Snow fort used as cover · The defenders demand a password.' },
  { id: 'potato-artillery', level: 3, name: 'Potato artillery', symbol: 'A', description: 'Potato artillery appears on rooftops and behind barricades.', positions: townPositions([[10, 4], [15, 5], [9, 11]]), interactionLabel: 'Steal potato artillery', effect: 'loot', lootName: 'Rooftop potato artillery', result: 'Potato artillery stolen · The rooftop is now defenseless and vegetarian.' },
  { id: 'searchlights', level: 3, name: 'Searchlights', symbol: 'SL', description: 'Searchlights illuminate major streets and open areas.', positions: townPositions([[12, 5], [16, 10]]), interactionLabel: 'Cross the searchlights', effect: 'improvise', result: 'Searchlights crossed · The town illuminates an empty street.' },
  { id: 'heavy-barricades', level: 3, name: 'Fortified intersections', symbol: 'HB', description: 'Heavier barricades obstruct routes through town.', positions: townPositions([[9, 11], [14, 11], [19, 12]]), interactionLabel: 'Use heavy cover', effect: 'cover', result: 'Fortified intersection used as cover · Structural integrity is optional.' },
  { id: 'reindeer', level: 3, name: 'Loose reindeer', symbol: 'R', description: 'Loose reindeer roam and cross the streets.', positions: townPositions([[3, 9], [20, 8], [22, 13]]), interactionLabel: 'Ride a reindeer', effect: 'ride', lootName: 'Borrowed reindeer', result: 'Reindeer borrowed · Transportation is festive and only slightly bitten.' },
  { id: 'fireworks', level: 3, name: 'Unpredictable fireworks', symbol: 'FW', description: 'Fireworks create smoke, noise, and visibility disruption.', positions: townPositions([[13, 6], [18, 9]]), interactionLabel: 'Launch a distraction', effect: 'distraction', result: 'Fireworks distract the town · Pursuit decreases by 1.' },
  { id: 'crowds', level: 3, name: 'Townsfolk crowds', symbol: 'C', description: 'Crowds gather at junctions and block escape routes.', positions: townPositions([[11, 12], [15, 12], [20, 11]]), interactionLabel: 'Blend into the crowd', effect: 'cover', result: 'Crowd blended · Nobody suspects the short, green locals.' },
]);

export const GOBLIN_URGES = Object.freeze([
  { id: 'hunger', name: 'Hunger', text: 'They desperately need to eat something.' },
  { id: 'thirst', name: 'Thirst', text: 'They urgently need something to drink.' },
  { id: 'greed', name: 'Greed', text: 'They desperately need to steal something shiny.' },
  { id: 'curiosity', name: 'Curiosity', text: 'They must investigate the nearest interesting thing.' },
  { id: 'toilet', name: 'Toilet', text: 'They urgently need to relieve themselves.' },
  { id: 'attention', name: 'Attention', text: 'They desperately need someone to acknowledge them.' },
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
    sleeping: false,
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
    sleeping: options.sleeping ?? false,
    gubbinId: null,
  };
}

function rect(x, y, width, height, color, label = '') {
  return { type: 'rect', x, y, width, height, color, label };
}

function circle(x, y, radius, color, label = '') {
  return { type: 'circle', x, y, radius, color, label };
}

function rug(x, y, width, height, color, accent) {
  return { type: 'rect', x, y, width, height, color, accent };
}

function roundRug(x, y, radius, color, accent) {
  return { type: 'circle', x, y, radius, color, accent };
}

function chaos(id, name, symbol, x, y, art, interactionLabel, result, effect = 'improvise', lootName = null) {
  return { id, name, symbol, x, y, art, interactionLabel, result, effect, lootName };
}

const defaultExit = [{ target: 'town', name: 'Little Humbleton', label: 'Exit', x: 5, y: 7, width: 2, height: 1 }];

function room(config) {
  return {
    parent: 'town',
    subtitle: 'Building interior',
    buildingType: 'house',
    image: null,
    grid: ROOM_GRID,
    fogMode: 'rooms',
    visionRadius: 1,
    houses: [],
    exits: defaultExit,
    doorRooms: [],
    windows: [{ x: 2, y: 0, side: 'top' }, { x: 6, y: 0, side: 'top' }, { x: 11, y: 4, side: 'right' }],
    rugs: [],
    chaos: [],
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
      townPortal('holly-house', 'Holly House', 'Holly', 270, 95, { zone: [40, 28] }),
      townPortal('tavern', 'Hooting Owlbear Inn', 'Inn', 345, 95, { zone: [46, 26] }),
      townPortal('general-store', 'The General Store', 'Store', 410, 90, { zone: [26, 40] }),
      townPortal('stable', 'The Stable', 'Stable', 465, 100, { zone: [46, 28] }),
      townPortal('frost-house', 'Frost House', 'Frost', 630, 135, { zone: [26, 26] }),
      townPortal('burrow-house', 'Burrow House', 'Burrow', 165, 355, { zone: [42, 30], labelOffset: [-20, 34] }),
      townPortal('smithy', 'Smithy House', 'Smithy', 295, 350, { zone: [32, 26], labelOffset: [-10, 36] }),
      townPortal('lantern-house', 'Lantern House', 'Lantern', 350, 310, { zone: [52, 40], labelOffset: [0, 36] }),
      townPortal('shrine', 'Shrine House', 'Shrine', 465, 295, { zone: [32, 40], labelOffset: [0, 36] }),
      townPortal('chimney-house', 'Chimney House', 'Chimney', 570, 335, { zone: [52, 30], labelOffset: [0, 36] }),
    ],
    tokens: party('town', [[11, 10], [12, 10], [13, 10], [14, 10], [15, 10], [16, 10]]),
  },
  room({
    id: 'tavern',
    name: 'Hooting Owlbear Inn',
    shortName: 'Owlbear Inn',
    buildingType: 'village',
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
    rugs: [rug(4, 6, 4, 1, '#685d70', '#b7a9b8')],
    chaos: [
      chaos('guest-beds', 'Guest beds', 'B', 1, 1, 'bed', 'Bounce on the beds', 'The bed springs boing in three-part harmony · Feathers make excellent goblin confetti.'),
      chaos('pan-lid', 'Kitchen pan lid', 'P', 2, 3, 'pans', 'Borrow a pan lid', 'A pan lid becomes a shield, a drum, and briefly a very noisy hat.', 'loot', 'Tavern pan lid'),
      chaos('cellar-barrel', 'Cellar barrel', 'C', 9, 5, 'barrel', 'Hide in a barrel', 'The goblins fit in one barrel · The barrel does not fit in the cellar doorway.', 'cover'),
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
    buildingType: 'village',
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
    rugs: [rug(4, 4, 2, 1, '#5f7470', '#a7bbb1')],
    chaos: [
      chaos('shiny-spoon', 'Supply shelves', 'S', 2, 1, 'books', 'Steal something shiny', 'A shiny teaspoon is acquired · It is immediately designated as goblin treasure.', 'loot', 'Shiny teaspoon'),
      chaos('inside-sled', 'Wooden sled', 'S', 3, 5, 'sled', 'Ride the sled indoors', 'The sled reaches impressive speed for approximately one shelf length.'),
      chaos('cat-string', 'Cat string', 'Y', 6, 3, 'toy', 'Dangle a string for the cats', 'Three cats attack the string · The goblins sneak past the unrelated chaos.', 'distraction'),
    ],
    residents: [
      resident('general-store', 'this', 'This', 2, 2, { hp: 2, ac: 12, speed: 40, ability: 'CN cat', color: '#b8a98a' }),
      resident('general-store', 'that', 'That', 4, 2, { hp: 2, ac: 12, speed: 40, ability: 'CN cat', color: '#b8a98a' }),
      resident('general-store', 'it', 'It', 6, 2, { hp: 2, ac: 12, speed: 40, ability: 'CN cat', color: '#b8a98a' }),
    ],
  }),
  room({
    id: 'stable',
    name: 'The Stable',
    shortName: 'Stable',
    buildingType: 'village',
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
    rugs: [rug(6, 4, 2, 2, '#7a6c4f', '#b7a77d')],
    chaos: [
      chaos('hay-burrow', 'Hay pile', 'H', 9, 4, 'hay', 'Burrow into the hay', 'The goblins disappear into the hay · Several haystacks disappear into the goblins.', 'cover'),
      chaos('blanket-burrito', 'Warm blankets', 'B', 10, 6, 'blanket', 'Wrap up like a burrito', 'One goblin is now a blanket burrito · Steering is mostly rolling.', 'improvise'),
      chaos('spare-harness', 'Tack room harness', 'T', 1, 1, 'tools', 'Borrow a harness', 'A spare harness is found · It is uncertain which animal it was meant for.', 'loot', 'Spare harness'),
    ],
    residents: [
      resident('stable', 'bodacious', 'Bodacious', 5, 5, { hp: 19, ac: 10, speed: 30, ability: 'Large temperamental pig · Sleeping beneath a warm blanket', color: '#e58fa8', sleeping: true }),
      resident('stable', 'mastiff', 'Guard mastiff', 8, 3, { hp: 5, ac: 12, speed: 40, ability: 'Excitable guard mastiff', kind: 'enemy', color: '#e46f61' }),
      resident('stable', 'horse', 'Horse', 5, 2, { hp: 13, ac: 12, speed: 50, ability: 'Stable horse', color: '#b8a98a' }),
    ],
  }),
  room({
    id: 'smithy',
    name: 'Smithy House',
    shortName: 'Smithy House',
    description: 'A craftsman’s home with a small forge, family beds, and a locked back bedroom.',
    palette: 'smithy',
    doorRooms: [{ id: 'back-room', name: 'Back bedroom', x: 9, y: 0, width: 3, height: 3, door: { x: 10, y: 3 }, open: false }],
    features: [
      rect(9, 0, 3, 1, '#77705d', 'Bed'), rect(7, 1, 2, 2, '#a74f38', 'Small forge'), circle(4, 4, 0.55, '#8a6440', 'Supper table'),
      rect(1, 1, 4, 1, '#76583b', 'Tools'), rect(6, 5, 2, 1, '#67503a', 'Toy chest'), rect(1, 5, 2, 1, '#67503a', 'Firewood'), circle(2, 6, 0.3, '#b8a98a', 'Pet bowl'),
    ],
    rugs: [rug(3, 5, 2, 1, '#5f6f6a', '#a7b5aa')],
    chaos: [
      chaos('forge-bellows', 'Forge bellows', 'F', 8, 2, 'forge', 'Pump the bellows', 'The forge produces a magnificent smoke signal · Every goblin suddenly needs to be elsewhere.', 'distraction'),
      chaos('block-barricade', 'Toy chest', 'T', 6, 5, 'toy', 'Build a block barricade', 'A fortress of wooden blocks rises · It is adorable and surprisingly good cover.', 'cover'),
      chaos('smith-bed', 'Back bedroom bed', 'B', 11, 1, 'bed', 'Bounce on the bed', 'The bed absorbs one goblin, two goblins, and most of a third.', 'improvise'),
    ],
    residents: [resident('smithy', 'smith', 'Sleeping resident', 10, 1, { ability: 'Villager · Light sleeper', sleeping: true })],
  }),
  room({
    id: 'shrine',
    name: 'Shrine House',
    shortName: 'Shrine House',
    description: 'A family home built around a small moonwell, with a locked sleeping sanctum.',
    palette: 'shrine',
    doorRooms: [{ id: 'sanctum', name: 'Sleeping sanctum', x: 4, y: 0, width: 4, height: 3, door: { x: 5, y: 3 }, open: false }],
    features: [
      circle(6, 4, 1, '#4f8f96', 'Moonwell'), rect(1, 1, 2, 1, '#77705d', 'Bed'), rect(9, 1, 2, 1, '#77705d', 'Bed'),
      rect(4, 0, 4, 1, '#77705d', 'Family shrine'), circle(3, 5, 0.6, '#8a6440', 'Supper table'), circle(5, 5, 0.18, '#d7c58a', ''), circle(7, 5, 0.18, '#d7c58a', ''),
    ],
    rugs: [roundRug(6, 4, 1.35, '#465f68', '#8faeb0')],
    chaos: [
      chaos('wishing-pebble', 'Moonwell', 'M', 6, 4, 'moonwell', 'Toss in a shiny pebble', 'The moonwell grants a wish · The wish is immediately spent on more shiny pebbles.', 'loot', 'Moonwell pebble'),
      chaos('votive-candles', 'Votive candles', 'C', 5, 5, 'candles', 'Snuff the candles', 'The room goes dim · Six goblins independently discover the same snack cupboard.', 'distraction'),
      chaos('sanctum-nap', 'Sanctum bedding', 'B', 6, 1, 'bed', 'Nap in the shrine', 'A sacred nap is had · It is the most respectful thing the goblins do all day.', 'improvise'),
    ],
    residents: [resident('shrine', 'keeper', 'Sleeping resident', 5, 1, { ability: 'Villager · Light sleeper', sleeping: true })],
  }),
  room({
    id: 'holly-house',
    name: 'Holly House',
    shortName: 'Holly House',
    description: 'A timber home with a bedroom behind a wooden door.',
    palette: 'holly',
    doorRooms: [{ id: 'bedroom', name: 'Bedroom', x: 0, y: 0, width: 4, height: 3, door: { x: 2, y: 3 }, open: false }],
    features: [rect(0, 0, 3, 1, '#77705d', 'Bed'), circle(6, 4, 0.7, '#8a6440', 'Table'), rect(9, 1, 2, 2, '#a74f38', 'Hearth'), rect(5, 6, 2, 1, '#6f4d35', 'Chest')],
    rugs: [rug(5, 5, 2, 1, '#5f7467', '#a8b9a1'), roundRug(2, 2, 0.65, '#746573', '#b6a4b2')],
    chaos: [
      chaos('holly-bed', 'Bedroom bed', 'B', 1, 1, 'bed', 'Jump on the bed', 'The bed wins · Feathers are everywhere and one goblin is wearing a pillow.', 'improvise'),
      chaos('holly-table', 'Supper table', 'T', 6, 4, 'table', 'Hide under the table', 'The table becomes a goblin-sized fortress · Crumbs are declared building supplies.', 'cover'),
      chaos('holly-marshmallow', 'Hearth marshmallows', 'M', 9, 2, 'fire', 'Toast a marshmallow', 'A marshmallow is toasted to perfection · Another is toasted to a small glowing coal.', 'loot', 'Toasted marshmallow'),
    ],
    residents: [resident('holly-house', 'resident', 'Sleeping resident', 2, 1, { ability: 'Villager · Light sleeper', sleeping: true })],
  }),
  room({
    id: 'frost-house',
    name: 'Frost House',
    shortName: 'Frost House',
    description: 'A sturdy thatched home with a warm bedroom and a drafty front room.',
    palette: 'frost',
    doorRooms: [{ id: 'bedroom', name: 'Bedroom', x: 8, y: 0, width: 4, height: 3, door: { x: 9, y: 3 }, open: false }],
    features: [rect(9, 0, 3, 1, '#77705d', 'Bed'), circle(4, 4, 0.7, '#8a6440', 'Table'), rect(1, 1, 2, 2, '#a74f38', 'Hearth'), rect(5, 6, 2, 1, '#6f4d35', 'Blanket chest')],
    rugs: [rug(4, 5, 2, 1, '#5c6f7d', '#a4b8c4'), roundRug(10, 2, 0.65, '#6c6578', '#b3a8bd')],
    chaos: [
      chaos('frost-bed', 'Warm bedroom bed', 'B', 11, 1, 'bed', 'Bounce on the warm bed', 'The blankets inflate like a parachute · One goblin lands in the laundry basket.', 'improvise'),
      chaos('frost-cocoa', 'Hearth cocoa', 'C', 2, 2, 'fire', 'Make goblin cocoa', 'Cocoa is made · Marshmallow supply is now a strategic concern.', 'loot', 'Goblin cocoa'),
      chaos('frost-blankets', 'Blanket chest', 'B', 5, 5, 'blanket', 'Raid the blanket chest', 'The goblins emerge wearing six blankets and no discernible goblin shapes.', 'cover'),
    ],
    residents: [resident('frost-house', 'resident', 'Sleeping resident', 10, 1, { ability: 'Villager · Light sleeper', sleeping: true })],
  }),
  room({
    id: 'lantern-house',
    name: 'Lantern House',
    shortName: 'Lantern House',
    description: 'A cozy cottage with a lantern-lit front room and a closed bedroom.',
    palette: 'lantern',
    doorRooms: [{ id: 'bedroom', name: 'Bedroom', x: 0, y: 0, width: 4, height: 3, door: { x: 2, y: 3 }, open: false }],
    features: [rect(0, 0, 3, 1, '#77705d', 'Bed'), circle(6, 4, 0.65, '#8a6440', 'Table'), circle(9, 2, 0.25, '#d7c58a', 'Lantern'), rect(8, 5, 3, 1, '#6f4d35', 'Bench')],
    rugs: [rug(5, 5, 2, 1, '#77684e', '#b9a77d'), roundRug(2, 2, 0.65, '#66735f', '#a8b69b')],
    chaos: [
      chaos('lantern-bed', 'Cottage bed', 'B', 1, 1, 'bed', 'Jump on the cottage bed', 'The quilt turns into a sail · The bedroom becomes a very small sea.', 'improvise'),
      chaos('swing-lantern', 'Swinging lantern', 'L', 9, 2, 'lantern', 'Swing the lantern', 'The lantern makes excellent goblin music · The shadows join in.', 'distraction'),
      chaos('bench-hide', 'Window bench', 'B', 9, 5, 'bench', 'Hide under the bench', 'The bench hides three goblins and one extremely obvious tail.', 'cover'),
    ],
    residents: [resident('lantern-house', 'resident', 'Sleeping resident', 2, 1, { ability: 'Villager · Light sleeper', sleeping: true })],
  }),
  room({
    id: 'burrow-house',
    name: 'Burrow House',
    shortName: 'Burrow House',
    description: 'A low timber house with a root cellar behind a side door.',
    palette: 'burrow',
    doorRooms: [{ id: 'root-cellar', name: 'Root cellar', x: 0, y: 4, width: 3, height: 3, door: { x: 3, y: 5 }, open: false }],
    features: [rect(0, 4, 3, 1, '#67503a', 'Roots'), circle(6, 3, 0.7, '#8a6440', 'Table'), rect(8, 1, 3, 2, '#77705d', 'Bed'), rect(8, 5, 2, 1, '#6f4d35', 'Food chest')],
    rugs: [rug(5, 4, 2, 1, '#6d5e4d', '#aa9578'), roundRug(9, 3, 0.65, '#5f6f60', '#a2b09b')],
    chaos: [
      chaos('root-snacks', 'Root cellar', 'R', 1, 4, 'roots', 'Dig for snacks', 'A root vegetable is unearthed · It is dirty, suspicious, and delicious.', 'loot', 'Questionable root vegetable'),
      chaos('burrow-table', 'Root cellar table', 'T', 6, 3, 'table', 'Hide under the table', 'The goblins hold a meeting under the table · The table holds several meetings above it.', 'cover'),
      chaos('burrow-bed', 'Timber bed', 'B', 9, 2, 'bed', 'Bounce on the timber bed', 'The timber bed creaks a warning · The goblins take this as encouragement.', 'improvise'),
    ],
    residents: [resident('burrow-house', 'resident', 'Sleeping resident', 1, 5, { ability: 'Villager · Light sleeper', sleeping: true })],
  }),
  room({
    id: 'chimney-house',
    name: 'Chimney House',
    shortName: 'Chimney House',
    description: 'A snug home with a large hearth and a bedroom upstairs.',
    palette: 'chimney',
    doorRooms: [{ id: 'bedroom', name: 'Bedroom', x: 4, y: 0, width: 4, height: 3, door: { x: 5, y: 3 }, open: false }],
    features: [rect(4, 0, 3, 1, '#77705d', 'Bed'), rect(9, 1, 2, 3, '#a74f38', 'Large hearth'), circle(3, 4, 0.7, '#8a6440', 'Table'), rect(1, 6, 3, 1, '#6f4d35', 'Toy chest')],
    rugs: [rug(3, 5, 2, 1, '#765d55', '#b3968a'), roundRug(5, 2, 0.65, '#5f6f68', '#a4b4a7')],
    chaos: [
      chaos('chimney-bed', 'Upstairs bed', 'B', 5, 1, 'bed', 'Jump on the upstairs bed', 'The floorboards applaud · The residents upstairs have questions.', 'improvise'),
      chaos('chimney-smoke', 'Large hearth', 'S', 10, 2, 'fire', 'Ride the chimney smoke', 'The smoke forms a dragon · The goblins insist they were invited.', 'distraction'),
      chaos('chimney-toys', 'Toy chest', 'T', 2, 6, 'toy', 'Build a toy barricade', 'A plush dragon is appointed captain of the sofa cushion barricade.', 'cover'),
    ],
    residents: [resident('chimney-house', 'resident', 'Sleeping resident', 6, 1, { ability: 'Villager · Light sleeper', sleeping: true })],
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
