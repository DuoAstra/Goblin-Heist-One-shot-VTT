export const MAP_DIMENSIONS = Object.freeze({ width: 960, height: 640 });
export const TOWN_GRID = Object.freeze({ columns: 30, rows: 20, cellSize: 32 });
export const ROOM_GRID = Object.freeze({ columns: 12, rows: 8, cellSize: 80 });

export const WEATHER = Object.freeze([
  { id: 'clear', name: 'Clear', coldDc: 10, visibility: 'Night visibility', effect: 'Extreme Cold DC 10 · +1 pursuit when goblins go outside without covering their tracks.' },
  { id: 'snowing', name: 'Snowing', coldDc: 12, visibility: '40 ft visibility', effect: 'Extreme Cold DC 12 · Maximum visibility 40 ft.' },
  { id: 'blizzard', name: 'Blizzard', coldDc: 14, visibility: '20 ft visibility', effect: 'Extreme Cold DC 14 · Maximum visibility 20 ft · Advantage on Dexterity (Stealth) checks.' },
]);

export const ADVENTURERS = Object.freeze([
  { id: 'bill', name: 'Bill Bash', role: 'Fighter', threshold: 8, hp: 85, ac: 14, speed: 30, color: '#e46f61', kind: 'enemy', ability: 'Doorknocker · Juggernaut', mechanics: 'Doorknocker: while Pursuit is 2+, each 10 real-world minutes in one location gives a cumulative 25% chance Bill knocks and wakes inhabitants. Juggernaut: advantage pushing through barriers; thrown items slow him 5 ft rather than 10 ft.' },
  { id: 'elyn', name: 'Elyn Vinespeaker', role: 'Cleric', threshold: 7, hp: 65, ac: 10, speed: 35, color: '#e5b567', kind: 'enemy', ability: 'Hometown Advantage · Inspire Villagers · Pacifist', mechanics: 'Hometown Advantage: if a confrontation ends without capture, reduce Pursuit by 1 instead of 2. Inspire Villagers: 1d4 arrive after three rounds. First threshold reached: weather improves one step. Pacifist: goblins at 0 HP nearby are unconscious and captured rather than killed.' },
  { id: 'shrike', name: 'Shrike', role: 'Rogue', threshold: 6, hp: 55, ac: 15, speed: 30, color: '#c39be8', kind: 'enemy', ability: 'Trapper · Ambusher · Cunning Action', mechanics: 'Trapper: outdoor travel gives each goblin a 25% trap chance for 1d6 nonlethal piercing and restrained (escape DC 12); spot DC 12, or 14 in blizzard. Ambusher: no preparation round and goblins are surprised. Cunning Action: bonus-action Dash, Disengage, or Hide.' },
  { id: 'hanna', name: 'Hanna Hilltopple', role: 'Wizard', threshold: 5, hp: 35, ac: 11, speed: 25, color: '#78a9e8', kind: 'enemy', ability: 'Magical Wards · Watchful Familiar · Lucky', mechanics: 'Magical Wards: house and store doors gain +5 defense DC; entering the stable adds +1 Pursuit. Watchful Familiar: outdoors requires DC 13 group Stealth or +1 Pursuit; Hanna grants three preparation rounds at threshold. Lucky: reroll a d20 natural 1.' },
]);

export const GOBLINS = Object.freeze([
  { id: 'stubtoe', name: 'Stubtoe', hp: 10, ac: 12, speed: 35, stealth: 0, entry: 0, color: '#55c7b4', kind: 'player', ability: 'Go For The Toes · Yeet · Nimble Escape' },
  { id: 'sneako', name: 'Sneako', hp: 10, ac: 14, speed: 30, stealth: 5, entry: 7, color: '#78a9e8', kind: 'player', ability: 'Long Fringe · Nimbler Escape · Nosepicker +2 with fingernails' },
  { id: 'chunkz', name: 'Chunkz', hp: 22, ac: 14, speed: 30, stealth: -1, entry: -1, color: '#e5b567', kind: 'player', ability: 'Sugar Rush · Thick Skin · Nimble Escape' },
  { id: 'worm', name: 'Worm', hp: 13, ac: 12, speed: 30, stealth: 1, entry: 1, color: '#c39be8', kind: 'player', ability: 'Big Brain · Wielder of Booyagh · Nimble Escape' },
  { id: 'peepers', name: 'Peepers', hp: 4, ac: 12, speed: 30, stealth: 3, entry: 1, color: '#e58fa8', kind: 'player', ability: 'Got A Bad Feeling · Magic Eye · Dodgy' },
  { id: 'sweet-baboo', name: 'Sweet Baboo', hp: 7, ac: 13, speed: 25, stealth: 4, entry: 2, color: '#8fd0a5', kind: 'player', ability: 'Baby · Puppy Eyes · Nimble Escape' },
]);

export const INITIAL_GOBLIN_IDS = Object.freeze(['sweet-baboo', 'peepers', 'stubtoe', 'chunkz']);
export const WAKE_CHECK_MODIFIER = 6;

export const WEAPON_CATEGORIES = Object.freeze([
  { id: 'soft', name: 'Soft or food', attack: 2, damage: '1d2', range: '5 ft melee or 20 ft thrown', examples: 'Pillows, stuffed toys, apples, carrots, snowballs', effect: 'Nonlethal damage; thrown food can also create a distraction.' },
  { id: 'light-improvised', name: 'Light improvised', attack: 3, damage: '1d4', range: '5 ft melee or 20 ft thrown', examples: 'Tankards, mugs, books, bottles, wooden spoons and toys', effect: 'Nonlethal damage.' },
  { id: 'heavy-improvised', name: 'Heavy improvised', attack: 3, damage: '1d6', range: '5 ft melee', examples: 'Frying pans, pots, rolling pins, firewood, chair legs', effect: 'Nonlethal damage; describe a loud clang or crash.' },
  { id: 'rope', name: 'Rope or restraint', attack: 2, damage: '0', range: '5 ft melee or 20 ft thrown', examples: 'Rope, belts, scarves, straps, harnesses', effect: 'On a hit, the target is restrained until it escapes with a DC 10 Strength or Dexterity check. No HP damage.' },
  { id: 'natural', name: 'Natural or unarmed', attack: 3, damage: '1d4', range: '5 ft melee', examples: 'Fists, claws, bites, headbutts, hooves', effect: 'Nonlethal damage.' },
  { id: 'manufactured', name: 'Manufactured melee', attack: 4, damage: '1d6', range: '5 ft melee', examples: 'Scimitars, clubs, quarterstaffs, shortswords', effect: 'Nonlethal damage by table rule.' },
  { id: 'ranged', name: 'Manufactured ranged', attack: 4, damage: '1d8', range: '80/320 ft · loading', examples: 'Light crossbows with blunted bolts and other PDF ranged weapons', effect: 'Nonlethal damage by table rule; apply loading where relevant.' },
]);

const TEMPLATE_WEAPONS = Object.freeze({
  bill: { weaponId: 'manufactured', weaponName: 'Heavy club' },
  elyn: { weaponId: 'manufactured', weaponName: 'Quarterstaff' },
  shrike: { weaponId: 'manufactured', weaponName: 'Shortsword' },
  hanna: { weaponId: 'manufactured', weaponName: 'Quarterstaff' },
  bodacious: { weaponId: 'natural', weaponName: 'Headbutt' },
  cat: { weaponId: 'natural', weaponName: 'Claws' },
  mastiff: { weaponId: 'natural', weaponName: 'Bite' },
  santa: { weaponId: 'soft', weaponName: 'Sack of toys' },
});

const VILLAGER_WEAPONS = Object.freeze([
  { weaponId: 'heavy-improvised', weaponName: 'Frying pan' },
  { weaponId: 'soft', weaponName: 'Pillow' },
  { weaponId: 'rope', weaponName: 'Rope' },
  { weaponId: 'soft', weaponName: 'Apple' },
  { weaponId: 'light-improvised', weaponName: 'Tankard' },
  { weaponId: 'heavy-improvised', weaponName: 'Rolling pin' },
  { weaponId: 'light-improvised', weaponName: 'Wooden spoon' },
  { weaponId: 'manufactured', weaponName: 'Scimitar' },
  { weaponId: 'ranged', weaponName: 'Light crossbow · blunted bolts' },
  { weaponId: 'heavy-improvised', weaponName: 'Firewood' },
]);

export function getWeaponCategory(weaponId) {
  return WEAPON_CATEGORIES.find((category) => category.id === weaponId) ?? WEAPON_CATEGORIES.find((category) => category.id === 'natural');
}

export function defaultWeaponForToken(token, mapId = 'town') {
  if (token.templateId === 'villager') {
    const key = `${mapId}:${token.id}`;
    const hash = Array.from(key).reduce((total, character) => ((total * 31) + character.codePointAt(0)) >>> 0, 7);
    return { ...VILLAGER_WEAPONS[hash % VILLAGER_WEAPONS.length] };
  }
  if (TEMPLATE_WEAPONS[token.templateId]) return { ...TEMPLATE_WEAPONS[token.templateId] };
  if (/horse|mule/i.test(token.name ?? '')) return { weaponId: 'natural', weaponName: 'Hooves' };
  return { weaponId: 'natural', weaponName: 'Unarmed strike' };
}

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
  { id: 'villager', name: 'Villager', hp: 11, ac: 12, speed: 30, stealth: 1, color: '#d7aa5b', kind: 'npc', ability: 'Scimitar · Unarmed · Light Crossbow', group: 'PDF creature' },
  { id: 'bodacious', name: 'Bodacious', hp: 19, ac: 10, speed: 30, stealth: -1, color: '#e58fa8', kind: 'npc', ability: 'Charge · Plow forward · Stench · Headbutt', group: 'PDF creature' },
  { id: 'cat', name: 'Cat', hp: 2, ac: 12, speed: 40, stealth: 3, color: '#b8a98a', kind: 'npc', ability: 'Keen Smell · Claws · Climb 30 ft.', group: 'PDF creature' },
  { id: 'mastiff', name: 'Mastiff', hp: 5, ac: 12, speed: 40, stealth: 2, color: '#e46f61', kind: 'enemy', ability: 'Keen Hearing and Smell · Bite', group: 'PDF creature' },
]);

export const CHARACTER_TEMPLATES = Object.freeze([...GOBLINS, ...ADVENTURERS, ...PDF_CREATURES, SANTA]);

export const REQUIRED_COZIES = Object.freeze([
  { id: 'blankets', name: 'Blankets', quantity: '2×', tags: ['animal'] },
  { id: 'pillows', name: 'Pillows', quantity: '4×', tags: ['animal'] },
  { id: 'chocolate', name: 'Chocolate', quantity: '1×', tags: ['food'] },
  { id: 'stuffed-toy', name: 'New stuffed toy', quantity: '1×', tags: ['general'] },
]);

export const SPECIAL_COZY_OPTIONS = Object.freeze([
  { name: 'Extra blanket', tags: ['animal'] },
  { name: 'Two extra pillows', tags: ['animal'] },
  { name: 'Three snikkety snacks', tags: ['food'] },
  { name: 'Hot water bottle', tags: ['animal'] },
  { name: 'Onesie', tags: ['general'] },
  { name: 'Bathrobe', tags: ['general'] },
  { name: 'Fur coat', tags: ['animal'] },
  { name: 'Big kettle', tags: ['food'] },
  { name: 'Mattress', tags: ['animal'] },
  { name: 'Musical instrument', tags: ['general'] },
  { name: 'Storybook with lots of pictures', tags: ['general'] },
  { name: 'Hot chocolate', tags: ['food'] },
  { name: 'Shiny mittens', tags: ['general'] },
  { name: 'Red mug', tags: ['food'] },
  { name: 'Nightlight', tags: ['general'] },
  { name: 'Big beanbag', tags: ['animal'] },
  { name: 'Scented candles', tags: ['general'] },
  { name: 'Warm socks taken off someone’s feet', tags: ['animal'] },
  { name: 'A puppy', tags: ['animal'] },
  { name: 'Something from the adventurer', tags: ['general'] },
].map((option, index) => ({ ...option, id: String(index + 1) })));

export const SPECIAL_COZIES = Object.freeze(SPECIAL_COZY_OPTIONS.map((option) => option.name));

export const ORDINARY_COZIES = Object.freeze([
  { name: 'Blanket', tags: ['animal'] },
  { name: 'Pillow', tags: ['animal'] },
  { name: 'Chocolate', tags: ['food'] },
  { name: 'New stuffed toy', tags: ['general'] },
  { name: 'Hot water bottle', tags: ['animal'] },
  { name: 'Red mug', tags: ['food'] },
  { name: 'Warm socks', tags: ['animal'] },
  { name: 'Bread and cheese', tags: ['food'] },
  { name: 'Apples and carrots', tags: ['food', 'animal'] },
  { name: 'Horse blanket', tags: ['animal'] },
  { name: 'Dog basket', tags: ['animal'] },
  { name: 'Wool cloak', tags: ['general'] },
  { name: 'Candle bundle', tags: ['general'] },
  { name: 'Firewood', tags: ['general'] },
  { name: 'Storybook', tags: ['general'] },
  { name: 'Wooden toy', tags: ['general'] },
  { name: 'Soup pot', tags: ['food'] },
  { name: 'Ale barrel', tags: ['food'] },
  { name: 'Spare quilt', tags: ['animal'] },
  { name: 'Velvet cushion', tags: ['general'] },
]);

export const WORLD_CONTENT_PROMPTS = Object.freeze([
  { name: 'Tower of mismatched crockery', detail: 'Every cup and plate is a different size, balanced in a wobbling tower beside the washbasin.', chaos: 'The tower collapses into a crashing, soap-slick avalanche.', tags: ['all'] },
  { name: 'Sock drawer with no matching pairs', detail: 'Dozens of single socks are folded into precise little bundles. One is still warm.', chaos: 'The drawer sneezes out a snowstorm of socks and one indignant moth.', tags: ['house'] },
  { name: 'Suspicious toy chest', detail: 'Wooden animals, dolls, and a jack-in-the-box are packed beneath a crooked lid.', chaos: 'The jack-in-the-box springs early, launching toys and a small snow cloud.', tags: ['house'] },
  { name: 'Cupboard of expired preserves', detail: 'Jars of jam, pickles, and something labelled “winter pudding” crowd the shelves.', chaos: 'A jar bursts with sticky preserve and a smell nobody will forget.', tags: ['all'] },
  { name: 'Laundry buried under more laundry', detail: 'Shirts, blankets, and long underwear form a soft mountain with a shoe on top.', chaos: 'The mountain avalanches, tangling limbs and revealing a hidden whoopee cushion.', tags: ['house'] },
  { name: 'Grandfather clock with stage fright', detail: 'The pendulum ticks unevenly and the clock face is full of tiny worried eyes.', chaos: 'The clock strikes thirteen and every loose object rattles.', tags: ['house'] },
  { name: 'Indoor snowdrift', detail: 'Wind has piled clean snow beneath a broken window, burying boots and a basket.', chaos: 'The drift collapses into a blizzard of powder and hidden mittens.', tags: ['all'] },
  { name: 'Drawer of useless keys', detail: 'Hundreds of labelled keys hang from hooks. None of the labels match a visible lock.', chaos: 'The keys jangling summon a distant lock clicking somewhere in the building.', tags: ['all'] },
  { name: 'Chair buried in knitting', detail: 'A half-finished scarf stretches from the chair across the floor and up a table leg.', chaos: 'The scarf unravels across the room like a soft, restrictive tripwire.', tags: ['house'] },
  { name: 'Box of festive decorations', detail: 'Tangled lights, paper stars, and fragile ornaments are crammed into one corner.', chaos: 'The lights illuminate in sequence while ornaments bounce everywhere.', tags: ['all'] },
  { name: 'Bookshelf of unread manuals', detail: 'Titles include “Advanced Soup,” “Goat Etiquette,” and “Locks for Beginners.”', chaos: 'A book flies open and a pressed flower, map, or rude drawing flutters out.', tags: ['all'] },
  { name: 'Umbrella stand full of weird umbrellas', detail: 'One umbrella is inside out, one is full of spoons, and one is quietly growling.', chaos: 'The growling umbrella opens and clamps onto the nearest sleeve.', tags: ['all'] },
  { name: 'Barrel of questionable apples', detail: 'Most are fresh. A few have faces. One is wearing a tiny hat.', chaos: 'The apples roll in every direction and the tiny hat squeaks.', tags: ['stable', 'store', 'burrow-house'] },
  { name: 'Taproom lost-property basket', detail: 'Boots, tankards, a wooden leg, and three left gloves wait to be claimed.', chaos: 'The wooden leg walks off and the gloves applaud.', tags: ['tavern'] },
  { name: 'Kitchen tower of pans', detail: 'Copper pans hang and stack at improbable angles above a stockpot.', chaos: 'The pans fall into a noisy percussion solo with a lid for a finale.', tags: ['tavern'] },
  { name: 'Guest-room pillow fort', detail: 'Guests have built an elaborate pillow barricade around one bed.', chaos: 'The fort collapses into a feather explosion and a very offended sleeper.', tags: ['tavern'] },
  { name: 'Shelf of unlabelled adventuring gear', detail: 'Ropes, snowshoes, pots, and mysterious devices overlap in a dangerous pile.', chaos: 'A spring-loaded device clicks and releases a cloud of harmless glitter.', tags: ['store'] },
  { name: 'Sled loaded with awkward cargo', detail: 'The wooden sled is piled with winter coats, turnips, and one wrapped package.', chaos: 'The sled rolls forward, shedding cargo and the wrapped package quacks.', tags: ['store'] },
  { name: 'Tack room of tangled straps', detail: 'Reins, harnesses, and blankets hang in a knot around a saddle.', chaos: 'The straps tighten into a silly knot around anything that moves.', tags: ['stable'] },
  { name: 'Hayloft full of hidden things', detail: 'Hay bales conceal boots, eggs, a cat toy, and something that is breathing.', chaos: 'The hay erupts in a feathery puff and the breathing thing sneezes.', tags: ['stable'] },
  { name: 'Forge tool wall with one live tool', detail: 'Tongs, hammers, and pokers hang in order except for one warm, twitching poker.', chaos: 'The poker draws a glowing rune that sets off a shower of sooty sparks.', tags: ['smithy'] },
  { name: 'Moonwell offering shelf', detail: 'Cups, ribbons, coins, and tiny carved animals crowd the well’s edge.', chaos: 'The offerings float upward and the well burps a column of sparkling water.', tags: ['shrine'] },
  { name: 'Root cellar of sentient vegetables', detail: 'Turnips and potatoes are stacked in rows that look deliberately organized.', chaos: 'The vegetables roll away in formation and one turnip blows a raspberry.', tags: ['burrow-house'] },
  { name: 'Hearthside stocking avalanche', detail: 'Stockings overflow with sweets, coal, small tools, and folded notes.', chaos: 'Every stocking empties at once and the coal rolls toward the door.', tags: ['chimney-house', 'holly-house'] },
]);

export const WORLD_TRAP_PROMPTS = Object.freeze([
  { name: 'The opinionated floorboard', detail: 'A pale, worn board sits slightly proud of its neighbours beside the main walking route.', chaos: 'Weight triggers a long wooden shriek. A careful goblin can step around it, wedge it quietly, or use the noise as a distraction.', trapType: 'Squeaky floorboards', tags: ['all'] },
  { name: 'Dangerously balanced crockery', detail: 'A tall stack of cups, plates, and a gravy boat leans beneath a shelf with one foot on a folded cloth.', chaos: 'A bump starts a crashing avalanche. The falling cloth can be pulled early, or the stack can be topped with something ridiculous.', trapType: 'Dangerously balanced', tags: ['all'] },
  { name: 'Christmas bell tripwire', detail: 'Almost invisible thread crosses the route at ankle height, tied to three bells and a cracked ornament.', chaos: 'Crossing the thread rings every bell and drops the ornament. It can be spotted, cut, redirected, or used to summon someone elsewhere.', trapType: 'Booby trap', tags: ['all'] },
  { name: 'Jack-in-the-box sentry', detail: 'A painted box sits beneath a chair with its crank connected to a loop of string.', chaos: 'Pulling the string launches the clown and a confetti blast. The spring can be jammed or the clown aimed at a convenient distraction.', trapType: 'Booby trap', tags: ['house'] },
  { name: 'Overloaded pot rack', detail: 'Copper pans hang from one bent hook directly above a narrow passage, with a ladle resting against the release latch.', chaos: 'The latch drops the pans in a noisy percussion solo. A goblin can catch the ladle, block the hook, or start the clang deliberately.', trapType: 'Dangerously balanced', tags: ['house', 'tavern'] },
  { name: 'Flour-bag alarm', detail: 'A paper bag of flour balances on a shelf above a string attached to the door latch.', chaos: 'Opening the latch releases a white powder cloud and a loud wooden clatter. The bag can be removed or swapped for something less messy.', trapType: 'Booby trap', tags: ['house', 'tavern', 'store'] },
  { name: 'The third-step complaint', detail: 'One stair tread is darker than the rest and shifts under even a small amount of weight.', chaos: 'The tread groans loudly and tips a few degrees without dropping anyone. It can be avoided, braced, or made to sing on command.', trapType: 'Squeaky floorboards', tags: ['house'] },
  { name: 'Barrel on a broken chock', detail: 'A small barrel rests on a split wedge at the top of a gentle floor slope.', chaos: 'A touch sends it rolling through the room. The wedge can be replaced, the barrel steered, or its path used to scatter pursuers.', trapType: 'Dangerously balanced', tags: ['tavern', 'stable', 'store'] },
  { name: 'Toy-box snap lid', detail: 'A heavy wooden lid is propped open by a notched stick tied to a length of red ribbon.', chaos: 'Pulling the ribbon drops the lid with a bang and releases winding toys. The prop can be secured or replaced with a feather duster.', trapType: 'Booby trap', tags: ['house'] },
  { name: 'Forge spark snare', detail: 'A soot-black wire runs from the door to a bellows resting beside a tray of cold metal scraps.', chaos: 'The bellows coughs soot and harmless sparks across the threshold. The wire can be cut or the bellows aimed for a smoky escape.', trapType: 'Booby trap', tags: ['smithy'] },
  { name: 'Moonwell offering cord', detail: 'A silver thread circles the well and disappears beneath a stack of carefully balanced offering cups.', chaos: 'Breaking the thread topples the cups and makes the well hiccup sparkling water. It can be rerouted to exchange two small objects.', trapType: 'Booby trap', tags: ['shrine'] },
  { name: 'Root-cellar creak', detail: 'Roots have lifted one cellar board, leaving a dark gap that flexes whenever the house settles.', chaos: 'The board shrieks and rattles every loose root nearby. It can be stepped over, packed with cloth, or used to mimic a much larger creature.', trapType: 'Squeaky floorboards', tags: ['burrow-house', 'chimney-house', 'holly-house', 'frost-house', 'lantern-house'] },
]);

export const WORLD_TRAP_AREAS = Object.freeze({
  tavern: [{ x: 1, y: 4, width: 2, height: 2 }, { x: 9, y: 4, width: 2, height: 2 }],
  'general-store': [{ x: 1, y: 4, width: 2, height: 2 }, { x: 9, y: 1, width: 2, height: 2 }],
  stable: [{ x: 1, y: 1, width: 2, height: 2 }, { x: 9, y: 4, width: 2, height: 2 }],
  smithy: [{ x: 1, y: 4, width: 2, height: 2 }, { x: 9, y: 1, width: 2, height: 2 }],
  shrine: [{ x: 1, y: 4, width: 2, height: 2 }, { x: 9, y: 4, width: 2, height: 2 }],
  'holly-house': [{ x: 1, y: 1, width: 2, height: 2 }, { x: 9, y: 4, width: 2, height: 2 }],
  'frost-house': [{ x: 1, y: 4, width: 2, height: 2 }, { x: 9, y: 1, width: 2, height: 2 }],
  'lantern-house': [{ x: 1, y: 1, width: 2, height: 2 }, { x: 9, y: 4, width: 2, height: 2 }],
  'burrow-house': [{ x: 1, y: 4, width: 2, height: 2 }, { x: 9, y: 4, width: 2, height: 2 }],
  'chimney-house': [{ x: 1, y: 4, width: 2, height: 2 }, { x: 9, y: 1, width: 2, height: 2 }],
});

export const WORLD_ATMOSPHERE_PROMPTS = Object.freeze([
  'Somewhere out of sight, a floorboard ticks like it is counting footsteps.',
  'The firelight makes every hanging coat look briefly like a person.',
  'A clock, dripping tap, or settling beam provides an uneven rhythmic countdown.',
  'The smell of dust, wax, and old food hangs beneath the sharper scent of snow.',
  'One small object moves whenever nobody is looking directly at it.',
  'The room feels warm and crowded in a way that makes quiet movement feel precious.',
]);

export const NPC_WORLD_PROMPTS = Object.freeze([
  { appearance: 'A knitted hat pulled down over worried eyes', mannerism: 'apologizes to furniture before moving it', quote: 'I heard that too. Let us both pretend we did not.', secret: 'They know which cupboard hides the good blankets.' },
  { appearance: 'Flour on their sleeves and a spoon behind one ear', mannerism: 'offers food before answering questions', quote: 'Have you eaten? You look like a bad decision.', secret: 'A tray of leftovers can buy a moment of distraction.' },
  { appearance: 'Enormous boots unsuited to the narrow room', mannerism: 'freezes whenever a floorboard creaks', quote: 'That was the house. The house does that.', secret: 'They are more frightened of the goblins than the goblins are of them.' },
  { appearance: 'A dressing gown covered in tiny embroidered animals', mannerism: 'carries a candle even in bright rooms', quote: 'Mind the third step. It has opinions.', secret: 'The third step conceals a useful gap.' },
  { appearance: 'Spectacles repaired with wire and string', mannerism: 'writes down every suspicious sound', quote: 'Yes, that can go in the report under “goblins.”', secret: 'Their notes reveal a patrol route or hidden key.' },
  { appearance: 'A scarf wrapped around a much-too-long nose', mannerism: 'sniffs the air before every sentence', quote: 'I smell green. And mischief. Mostly mischief.', secret: 'They can track the party but will trade that information for snacks.' },
  { appearance: 'A patch-covered coat with too many pockets', mannerism: 'quietly pockets small objects', quote: 'Finders keepers is an ancient village tradition.', secret: 'One pocket contains something the party actually needs.' },
  { appearance: 'Rosy cheeks and a suspiciously innocent expression', mannerism: 'watches everyone over the rim of a mug', quote: 'No, I saw nothing. Why do you ask?', secret: 'They saw everything and will dramatically recount it if provoked.' },
]);

export function npcWorldNotes(mapId, tokenId) {
  const key = `${mapId}:${tokenId}`;
  const hash = Array.from(key).reduce((total, character) => ((total * 31) + character.codePointAt(0)) >>> 0, 7);
  const prompt = NPC_WORLD_PROMPTS[hash % NPC_WORLD_PROMPTS.length];
  return `Appearance: ${prompt.appearance}\nMannerism: ${prompt.mannerism}\nQuote: “${prompt.quote}”\nSecret: ${prompt.secret}`;
}

export const LOCATION_WORLD_DESCRIPTIONS = Object.freeze({
  town: 'Snow softens Little Humbleton’s edges while chimney smoke stitches the roofs to the sky. Behind the quiet shutters, curtains twitch, dogs listen, and every warm window promises both shelter and witnesses.',
  tavern: 'The Hooting Owlbear Inn smells of ale, woodsmoke, and something rich bubbling beyond the kitchen door. The taproom is warm and crowded; upstairs, five doors hold five different kinds of trouble.',
  'general-store': 'Shelves climb into the rafters beneath a roof built for drying food. Snowshoes, rope, cookware, and winter coats crowd every gap while This, That, and It supervise from precisely the least helpful spots.',
  stable: 'Animal breath curls in the cold air and straw shifts beneath hooves. Bodacious’s pigpen glows with the promise of an exceptionally warm blanket while the tack room creaks behind its door.',
  smithy: 'The little forge breathes orange light across soot-black walls. Tools hang within easy reach, family beds sit too close to the sparks, and the back bedroom holds the kind of quiet that follows a hammer stopping.',
  shrine: 'A small moonwell shines at the center of the home, reflecting faces that are not quite where they should be. Offerings, bedding, and family clutter crowd the edges of its strange blue light.',
  'holly-house': 'Holly shadows tremble on the plaster and the hearth pops like it is trying not to laugh. Every cupboard looks freshly closed, every blanket recently moved, and the bedroom door is keeping its own counsel.',
  'frost-house': 'The thatch keeps out most of the wind, but frost feathers the window frames and the front room never quite loses its chill. Warm bedding and drafty gaps make every hiding place a negotiation.',
  'lantern-house': 'A lantern throws long amber shapes across the front room while the bedroom stays resolutely dark. Coats, cups, and comfortable clutter offer countless places for something small to disappear.',
  'burrow-house': 'The low beams make the house feel half burrow, half hiding place. Roots creep around the cellar door, food chests sit within reach, and something in the corner is definitely breathing.',
  'chimney-house': 'The great hearth dominates the room with crackle, smoke, and warm light. Stockings bulge, the upstairs bedroom creaks, and every soot mark looks like it could stand up and walk away.',
});

export const ROOM_WORLD_DESCRIPTIONS = Object.freeze({
  tavern: {
    main: 'The taproom presses close around the bar, where tankards, wet boots, and low conversations share the same warm air. The kitchen and pantry crowd the walls, while the cellar breathes cold beneath the floor.',
    'guest-1': 'Guest room one is barely wide enough for its narrow bed, a chamber pot, and one carefully folded blanket. The door sticks, and the wall carries every sound from the taproom.',
    'guest-2': 'Guest room two holds a lopsided bed and a window latched against the snow. A guest’s boots sit beneath it, pointing toward the door as if ready to leave.',
    'guest-3': 'Guest room three smells of lavender and woodsmoke. A quilt is tucked with military precision, and something small is hidden beneath the pillow.',
    'guest-4': 'The largest guest room contains a broad bed, a crowded luggage rack, and just enough floor space for goblins to make a catastrophic decision.',
    'owners-room': 'The owner’s bedroom overlooks the inn from behind a solid door. A wide bed, a strongbox, and a row of carefully labelled keys suggest someone sleeps lightly here.',
  },
  'general-store': {
    main: 'Shelves climb toward the rafters, packed with winter coats, rope, cookware, and adventuring gear. The great wooden sled waits near the door while three cats supervise from useless vantage points.',
    stockroom: 'The stockroom is a narrow mountain of boxed supplies, spare blankets, and inventory nobody has counted since autumn. The door does not quite sit flush with its frame.',
  },
  stable: {
    main: 'Animal breath curls beneath the rafters and straw shifts under restless hooves. Horse blankets, feed, and Bodacious’s exceptionally warm pigpen make the stable feel warmer than it has any right to be.',
    'tack-room': 'The tack room smells of leather, horse sweat, and old apples. Reins hang in tangled loops beside a blanket press and drawers that never quite close.',
  },
  smithy: {
    main: 'The forge throws orange light across soot-black walls and a supper table crowded with ordinary family life. Tools, firewood, snacks, and a toy chest all sit uncomfortably close to the sparks.',
    'back-room': 'The back bedroom is quiet enough to hear the forge tick as it cools. A narrow bed, a linen cupboard, and a window full of snow make it a poor place for a noisy goblin.',
  },
  shrine: {
    main: 'Blue moonwell light moves over beds, offerings, and the family supper table. Every reflective surface seems to hold a face slightly later than the person standing before it.',
    sanctum: 'The sleeping sanctum is arranged around the family shrine, with clean bedding and candles burned down to cautious stubs. The moonwell’s hum is louder behind the door.',
  },
  'holly-house': {
    main: 'Holly shadows tremble on the plaster while the hearth pops and the kettle mutters to itself. The table, chest, wardrobe, and snack drawers leave just enough room for trouble.',
    bedroom: 'The bedroom is narrow, neat, and deceptively quiet. A bed fills one wall, a rug hides the floorboards, and the wooden door muffles every sound from the hearth.',
  },
  'frost-house': {
    main: 'Frost feathers the window frames although the hearth is burning. A draft moves across the table and blanket chest, carrying the smell of snow and old smoke.',
    bedroom: 'The bedroom holds its warmth behind a closed door. Thick bedding, a heavy rug, and a window coated in ice make every small sound feel intimate.',
  },
  'lantern-house': {
    main: 'A lantern stretches amber shapes across the front room, turning coats into watchers and the bench into a convenient ambush. Cupboards and pantry shelves crowd the walls.',
    bedroom: 'The bedroom stays resolutely dark beyond the lantern light. The bed is deep, the wardrobe is full, and the floorboards announce every careful step.',
  },
  'burrow-house': {
    main: 'Low beams make the house feel half burrow, half hiding place. Roots creep around the walls while the table, bed, and food chest crowd the warm central space.',
    'root-cellar': 'The root cellar smells of earth, potatoes, and something sweetly rotting. Roots lift the floorboards and narrow shelves disappear into the dark.',
  },
  'chimney-house': {
    main: 'The great hearth dominates the room with crackle, smoke, and amber light. Stockings bulge, the toy chest overflows, and every soot mark looks ready to stand up.',
    bedroom: 'The upstairs bedroom creaks above the hearth. A broad bed, a crowded wardrobe, and a linen press offer numerous places for something small to disappear.',
  },
});

function cozy(name, x, y, location, note, requiredId = null, source = 'App-defined exact placement') {
  return { name, x, y, location, note, requiredId, source };
}

export const LOCATION_COZIES = Object.freeze({
  tavern: [
    cozy('Stuffed owlbear toy', 0, 3, 'Bar mantle', 'A lopsided owlbear with one button eye and excellent strategic value.', 'stuffed-toy', 'Chapter 2 baseline'),
    cozy('Hot water bottles', 6, 3, 'Linen press', 'Wrapped in towels and still faintly warm.', null, 'Chapter 2 baseline'),
    cozy('Pillows', 6, 3, 'Linen press', 'Guest pillows stacked beneath the hot water bottles.', 'pillows'),
    cozy('Blankets & bedding', 11, 6, 'Blanket basket', 'Spare bedding for guests, goblins, and emergency burrows.', 'blankets', 'Chapter 2 baseline'),
    cozy('Drinks & kitchen supplies', 3, 3, 'Pantry cupboard', 'The inn’s fully stocked kitchen and drink store.', null, 'Chapter 2 baseline'),
  ],
  'general-store': [
    cozy('Blankets & winter gear', 1, 4, 'Blanket drawers', 'Wool layers and cold-weather supplies from the shop stock.', 'blankets'),
    cozy('Pillows', 11, 6, 'Pillow basket', 'A basket of squashed but serviceable pillows.', 'pillows'),
    cozy('Chocolate & snacks', 8, 5, 'Snack pantry', 'Sweets and travel food behind the counter.', 'chocolate'),
    cozy('New stuffed toy', 7, 1, 'Cozy cupboard', 'A small wooden animal with a freshly painted smile.', 'stuffed-toy'),
    cozy('Large wooden sled', 2, 5, 'Sled', 'Built to carry four goblins at 40 ft per round over snow.', null, 'Chapter 2 baseline'),
  ],
  stable: [
    cozy('Horse blankets', 9, 2, 'Blanket press', 'Clean horse blankets folded beneath the tack.', 'blankets', 'Chapter 2 baseline'),
    cozy('Pillows', 1, 5, 'Cozy basket', 'Stable pillows that smell faintly of hay.', 'pillows'),
    cozy('Apples and carrots', 3, 1, 'Feed cupboard', 'Animal feed that also makes an excellent goblin snack.', null, 'Chapter 2 baseline'),
    cozy('Bodacious’s warm blanket', 10, 6, 'Blanket beside the pigpen', 'Exceptionally warm, enormously sturdy, and currently under a pig.', null, 'Chapter 2 baseline'),
  ],
  smithy: [
    cozy('Blankets', 5, 1, 'Linen cupboard', 'One blanket per two residents, folded beside the forge.', 'blankets'),
    cozy('Pillows', 11, 6, 'Blanket basket', 'One pillow per resident, with soot in the seams.', 'pillows'),
    cozy('Chocolate', 1, 3, 'Snack cupboard', 'A precious bar hidden behind the supper things.', 'chocolate'),
    cozy('New stuffed toy', 6, 5, 'Toy chest', 'A small toy waiting beneath the firewood and spare tools.', 'stuffed-toy'),
  ],
  shrine: [
    cozy('Blankets', 1, 3, 'Linen press', 'Clean bedding stacked beside the moonwell.', 'blankets'),
    cozy('Pillows', 11, 6, 'Pillow basket', 'Soft pillows embroidered with tiny moons.', 'pillows'),
    cozy('Chocolate', 1, 6, 'Snack pantry', 'An offering that is probably meant for the living.', 'chocolate'),
    cozy('New stuffed toy', 9, 3, 'Cozy cupboard', 'A carved animal tucked among the shrine offerings.', 'stuffed-toy'),
  ],
  'holly-house': [
    cozy('Blankets', 6, 1, 'Linen press', 'One blanket per two residents, close to the hearth.', 'blankets'),
    cozy('Pillows', 4, 1, 'Wardrobe', 'One pillow per resident, stacked above the winter coats.', 'pillows'),
    cozy('Chocolate', 9, 6, 'Snack drawers', 'A bar of chocolate behind the biscuits.', 'chocolate'),
    cozy('New stuffed toy', 5, 6, 'Chest', 'A stuffed woodland creature at the bottom of the chest.', 'stuffed-toy'),
  ],
  'frost-house': [
    cozy('Blankets', 5, 6, 'Blanket chest', 'Thick blankets intended for the cold front room.', 'blankets'),
    cozy('Pillows', 6, 1, 'Linen press', 'One pillow per resident, folded against the draft.', 'pillows'),
    cozy('Chocolate', 1, 4, 'Snack cupboard', 'Something sweet beside the hearth.', 'chocolate'),
    cozy('New stuffed toy', 9, 6, 'Cozy drawers', 'A small toy wrapped in a clean sock.', 'stuffed-toy'),
  ],
  'lantern-house': [
    cozy('Blankets', 1, 4, 'Linen drawers', 'Warm blankets within reach of the lantern.', 'blankets'),
    cozy('Pillows', 6, 1, 'Cozy cupboard', 'One pillow per resident, stacked with the spare quilts.', 'pillows'),
    cozy('Chocolate', 9, 6, 'Snack pantry', 'A bar hidden behind the tea.', 'chocolate'),
    cozy('New stuffed toy', 4, 1, 'Wardrobe', 'A stuffed toy hanging from a coat sleeve.', 'stuffed-toy'),
  ],
  'burrow-house': [
    cozy('Blankets', 6, 1, 'Linen press', 'One blanket per two residents, protected from the roots.', 'blankets'),
    cozy('Pillows', 4, 5, 'Cozy basket', 'One pillow per resident in a low basket.', 'pillows'),
    cozy('Chocolate', 8, 5, 'Food chest', 'A sweet treasure among the preserved food.', 'chocolate'),
    cozy('New stuffed toy', 0, 4, 'Root cellar toy nook', 'A small toy tucked between two extremely judgemental roots.', 'stuffed-toy'),
  ],
  'chimney-house': [
    cozy('Blankets', 8, 1, 'Linen press', 'One blanket per two residents, warmed by the great hearth.', 'blankets'),
    cozy('Pillows', 1, 1, 'Wardrobe', 'One pillow per resident above the shoes.', 'pillows'),
    cozy('Chocolate', 9, 6, 'Snack drawers', 'Chocolate hidden at the back of the snack drawer.', 'chocolate'),
    cozy('New stuffed toy', 1, 6, 'Toy chest', 'A new stuffed toy beneath a landslide of older toys.', 'stuffed-toy'),
  ],
});

export const GUBBINS = Object.freeze([
  { name: 'Dread Helm', description: '+1 AC and advantage on Charisma (Intimidation) checks.' },
  { name: 'Brass Earhorn', description: 'Hear through a wall with a DC 10 Wisdom (Perception) check.' },
  { name: 'Vermin Loincloth', description: '3 uses · Summon a bat, frog, or rat for one hour.' },
  { name: 'Kobold Gold', description: 'Fake coins totaling 50gp · DC 14 Intelligence (Investigation) reveals the deceit.' },
  { name: 'Bangstik', description: 'Start a small fire dealing 1d4 nonlethal damage per round.' },
  { name: 'Ogre Floss', description: '60 ft of rope that reconnects itself after being cut.' },
  { name: 'Goblin Medicine', description: '1 use · Drink then slap a 0 HP goblin to help them recover 1 HP.' },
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

export const HEAT_TRIGGER_THRESHOLDS = Object.freeze({
  1: Object.freeze([9, null, null]),
  2: Object.freeze([6, 9, null]),
  3: Object.freeze([3, 6, 9]),
  4: Object.freeze([2, 4, 6]),
});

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
  residents: { count: 1, sides: 6, modifier: 0, label: '1d6 residents' },
  unlockedBelow: 10,
  inventory: 'One blanket per two residents · One pillow per resident · 25% chance of a specific item or special cozy.',
  special: 'If either defense die rolls a 1, all residents are awake. Stealth DC equals 10 + residents.',
};

function party(mapId, positions = [[3, 6], [4, 6], [5, 6], [6, 6]]) {
  return INITIAL_GOBLIN_IDS.map((templateId, index) => {
    const goblin = GOBLINS.find((candidate) => candidate.id === templateId);
    return {
      id: `${mapId}-${goblin.id}`,
      templateId: goblin.id,
      name: goblin.name,
      kind: 'player',
      role: 'player',
      x: positions[index][0],
      y: positions[index][1],
      hp: goblin.hp,
      maxHp: goblin.hp,
      color: goblin.color,
      ac: goblin.ac,
      speed: goblin.speed,
      stealth: goblin.stealth,
      entry: goblin.entry,
      ability: goblin.ability,
      notes: '',
      exhaustion: 0,
      sleeping: false,
      gubbinId: null,
    };
  });
}

function resident(mapId, id, name, x, y, options = {}) {
  return {
    id: `${mapId}-${id}`,
    templateId: options.templateId ?? null,
    name,
    kind: options.kind ?? 'npc',
    role: 'resident',
    x,
    y,
    hp: options.hp ?? 11,
    maxHp: options.hp ?? 11,
    color: options.color ?? '#d7aa5b',
    ac: options.ac ?? 12,
    speed: options.speed ?? 30,
    stealth: options.stealth ?? 0,
    entry: options.entry ?? 0,
    ability: options.ability ?? 'Villager',
    notes: options.notes ?? npcWorldNotes(mapId, `${mapId}-${id}`),
    exhaustion: 0,
    sleeping: options.sleeping ?? true,
    gubbinId: null,
  };
}

function villager(mapId, id, name, x, y, options = {}) {
  return resident(mapId, id, name, x, y, {
    templateId: 'villager',
    ability: 'Villager · Sleeping resident',
    ...options,
  });
}

function ambient(mapId, id, templateId, x, y, options = {}) {
  const template = PDF_CREATURES.find((creature) => creature.id === templateId);
  if (!template) throw new Error(`Unknown ambient creature: ${templateId}`);
  return {
    ...resident(mapId, id, options.name ?? template.name, x, y, {
      ...template,
      ...options,
      templateId,
      sleeping: options.sleeping ?? false,
    }),
    role: 'ambient',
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

function magic(id, name, symbol, x, y, art, result) {
  return { id, name, symbol, x, y, art, result };
}

const defaultExit = [{ target: 'town', name: 'Little Humbleton', label: 'Exit', x: 5, y: 7, width: 2, height: 1 }];

function room(config) {
  const defaultResidents = config.id === 'general-store'
    ? { fixed: 3, label: 'This, That, and It · 3 CN cats' }
    : config.id === 'tavern'
      ? { count: 2, sides: 4, modifier: 1, label: 'Barman + 2d4 patrons + 1d4 guest sleepers' }
      : config.id === 'stable'
        ? { count: 2, sides: 4, modifier: 0, label: 'Bodacious + mastiff + 2d4 horses and mules' }
        : { count: 1, sides: 6, modifier: 0, label: '1d6 residents' };
  const rules = {
    ...houseRules,
    ...config.rules,
    residents: config.rules?.residents ?? defaultResidents,
  };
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
    magicItem: null,
    furniture: [],
    ambient: [],
    cozyRules: { chance: 25, boostCategory: null, boostChance: 25 },
    ...config,
    rules,
    tokens: [...party(config.id), ...(config.residents ?? []), ...(config.ambient ?? [])],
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
    tokens: [
      ...party('town', [[11, 10], [12, 10], [13, 10], [14, 10]]),
      ambient('town', 'cat-ash', 'cat', 2, 2, { name: 'Ash' }),
      ambient('town', 'villager-watch', 'villager', 8, 12, { name: 'Night watchman' }),
      ambient('town', 'mastiff-stray', 'mastiff', 21, 9, { name: 'Stray mastiff' }),
    ],
  },
  room({
    id: 'tavern',
    name: 'Hooting Owlbear Inn',
    shortName: 'Owlbear Inn',
    buildingType: 'village',
    description: 'Taproom, kitchen, four guest rooms, and the owner’s bedroom.',
    palette: 'tavern',
    cozyRules: { chance: 50, boostCategory: 'food', boostChance: 75 },
    rules: {
      defense: { count: 2, sides: 10, modifier: 2, label: '2d10 + 2 · External doors unlocked' },
      residents: { count: 2, sides: 4, modifier: 1, label: 'Barman + 2d4 patrons + 1d4 guest sleepers' },
      externalUnlocked: true,
      inventory: 'Drinks · Fully stocked kitchen · Hot water bottles · Bedding · Stuffed owlbear toy on the mantle · 50% cozy discovery, 75% food related.',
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
    rugs: [rug(4, 6, 4, 1, '#4c4648', '#776d6a')],
    magicItem: magic('neverempty-tankard', 'Neverempty Tankard', 'NT', 2, 3, 'barrel', 'The tankard refills itself and floods the taproom with foam · A ready-made distraction.'),
    furniture: [
      rect(3, 3, 2, 1, '#4b3b2d', 'Pantry cupboard'), rect(6, 3, 2, 1, '#4b3b2d', 'Linen press'),
      rect(9, 3, 2, 1, '#4b3b2d', 'Cozy basket'), rect(2, 5, 2, 1, '#4b3b2d', 'Drawers'),
      circle(11, 6, 0.35, '#5a4632', 'Blanket basket'),
    ],
    ambient: [ambient('tavern', 'cat-cinder', 'cat', 6, 5, { name: 'Cinder' })],
    residents: [
      villager('tavern', 'guest-1', 'Sleeping guest 1', 0, 0, { ability: 'Villager · Sleeping in guest room 1' }),
      villager('tavern', 'guest-2', 'Sleeping guest 2', 2, 0, { ability: 'Villager · Sleeping in guest room 2' }),
      villager('tavern', 'guest-3', 'Sleeping guest 3', 4, 0, { ability: 'Villager · Sleeping in guest room 3' }),
      villager('tavern', 'guest-4', 'Sleeping guest 4', 6, 0, { ability: 'Villager · Sleeping in guest room 4' }),
      villager('tavern', 'barman', 'Barman', 9, 0, { ability: 'Barman · Sleeping in the owner’s bedroom' }),
    ],
  }),
  room({
    id: 'general-store',
    name: 'The General Store',
    shortName: 'General Store',
    buildingType: 'village',
    description: 'Winter gear, adventuring supplies, three CN cats, and a large wooden sled.',
    palette: 'store',
    cozyRules: { chance: 50, boostCategory: null, boostChance: 50 },
    rules: {
      defense: { count: 1, sides: 12, modifier: 10, label: '1d12 + 10' },
      residents: { fixed: 3, label: 'This, That, and It · 3 CN cats' },
      inventory: 'Basic adventuring gear worth 25gp or less · Winter gear · Large wooden sled · 50% cozy discovery.',
      special: 'This, That, and It are three CN cats. The sled carries four goblins and moves 40 ft per round over snow.',
    },
    doorRooms: [{ id: 'stockroom', name: 'Stockroom', x: 9, y: 0, width: 3, height: 3, door: { x: 10, y: 3 }, open: false }],
    features: [
      rect(1, 1, 6, 1, '#76583b', 'Supplies'), rect(1, 3, 6, 1, '#76583b', 'Winter gear'),
      rect(9, 0, 3, 1, '#77705d', 'Stock'), rect(2, 5, 4, 1, '#8a6440', 'Sled'), circle(7, 5, 0.45, '#333b3b', 'Wheel'), circle(7, 6, 0.45, '#333b3b', 'Wheel'),
    ],
    rugs: [rug(4, 4, 2, 1, '#414b48', '#6f7d75')],
    magicItem: magic('cupboard-of-holding', 'Cupboard of Holding', 'CH', 2, 1, 'books', 'The cupboard disgorges a week of groceries and one indignant goose.'),
    furniture: [
      rect(7, 1, 2, 1, '#493a2c', 'Cozy cupboard'), rect(1, 4, 2, 1, '#493a2c', 'Blanket drawers'),
      rect(8, 5, 2, 1, '#493a2c', 'Snack pantry'), circle(11, 6, 0.35, '#554432', 'Pillow basket'),
    ],
    ambient: [
      ambient('general-store', 'this', 'cat', 2, 2, { name: 'This' }),
      ambient('general-store', 'that', 'cat', 4, 2, { name: 'That' }),
      ambient('general-store', 'it', 'cat', 6, 2, { name: 'It' }),
    ],
    residents: [],
  }),
  room({
    id: 'stable',
    name: 'The Stable',
    shortName: 'Stable',
    buildingType: 'village',
    description: 'A drafty wooden stable with animals, horse blankets, and a tack room.',
    palette: 'stable',
    cozyRules: { chance: 10, boostCategory: 'animal', boostChance: 75 },
    rules: {
      defense: { count: 2, sides: 8, modifier: 0, label: '2d8 · Unlocked below 10' },
      residents: { count: 2, sides: 4, modifier: 0, label: 'Bodacious + mastiff + 2d4 horses and mules' },
      unlockedBelow: 10,
      inventory: 'Horse blankets · Hay · Apples and carrots · Manure · Bodacious’s warm blanket · 10% cozy discovery, 75% animal related.',
      special: 'Bodacious is awake when the animal total is odd. A stable hand works late and lights the stable if either defense die rolls a 1.',
    },
    doorRooms: [{ id: 'tack-room', name: 'Tack room', x: 0, y: 0, width: 3, height: 3, door: { x: 2, y: 3 }, open: false }],
    features: [
      rect(0, 0, 3, 1, '#76583b', 'Tack'), rect(4, 0, 2, 3, '#67503a', 'Stall'), rect(7, 0, 2, 3, '#67503a', 'Stall'),
      rect(4, 4, 2, 2, '#67503a', 'Pigpen'), rect(8, 4, 3, 1, '#8a6440', 'Hay'), circle(10, 6, 0.55, '#d7aa5b', 'Blanket'),
    ],
    rugs: [rug(6, 4, 2, 2, '#514838', '#7d7057')],
    magicItem: magic('self-saddling-harness', 'Self-saddling Harness', 'SH', 1, 1, 'tools', 'The harness saddles the nearest goblin · Forward is now negotiable.'),
    furniture: [
      rect(3, 1, 1, 2, '#493a2c', 'Feed cupboard'), rect(9, 2, 2, 1, '#493a2c', 'Blanket press'),
      rect(1, 5, 2, 1, '#493a2c', 'Cozy basket'), rect(9, 6, 2, 1, '#493a2c', 'Tack drawers'),
    ],
    ambient: [
      ambient('stable', 'cat-straw', 'cat', 3, 4, { name: 'Straw' }),
      ambient('stable', 'cat-midnight', 'cat', 10, 5, { name: 'Midnight' }),
    ],
    residents: [
      resident('stable', 'bodacious', 'Bodacious', 5, 5, { templateId: 'bodacious', hp: 19, ac: 10, speed: 30, ability: 'Large temperamental pig · Sleeping beneath an exceptionally warm blanket', color: '#e58fa8', sleeping: true }),
      resident('stable', 'mastiff', 'Guard mastiff', 8, 3, { templateId: 'mastiff', hp: 5, ac: 12, speed: 40, ability: 'Excitable guard mastiff', kind: 'enemy', color: '#e46f61', sleeping: false }),
      resident('stable', 'horse', 'Horse', 5, 2, { hp: 13, ac: 12, speed: 50, ability: 'Stable horse', color: '#b8a98a', sleeping: false }),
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
      rect(0, 2, 3, 1, '#77705d', 'Bed'), rect(9, 0, 3, 1, '#77705d', 'Bed'), rect(7, 1, 2, 2, '#a74f38', 'Small forge'), circle(4, 4, 0.55, '#8a6440', 'Supper table'),
      rect(1, 1, 4, 1, '#76583b', 'Tools'), rect(6, 5, 2, 1, '#67503a', 'Toy chest'), rect(1, 5, 2, 1, '#67503a', 'Firewood'), circle(2, 6, 0.3, '#b8a98a', 'Pet bowl'),
    ],
    rugs: [rug(3, 5, 2, 1, '#414844', '#6f7870')],
    magicItem: magic('soot-bellows', 'Soot Bellows', 'SB', 8, 2, 'forge', 'The bellows blasts soot across the room · Excellent cover, terrible curtains.'),
    furniture: [
      rect(5, 1, 2, 1, '#443830', 'Linen cupboard'), rect(9, 4, 2, 1, '#443830', 'Cozy drawers'),
      rect(1, 3, 2, 1, '#443830', 'Snack cupboard'), circle(11, 6, 0.35, '#514237', 'Blanket basket'),
    ],
    ambient: [
      ambient('smithy', 'cat-ash', 'cat', 2, 6, { name: 'Ash' }),
      ambient('smithy', 'mastiff-guard', 'mastiff', 7, 3, { name: 'Forge mastiff' }),
    ],
    residents: [
      villager('smithy', 'smith', 'Smith', 9, 0, { ability: 'Villager · Light sleeper' }),
      villager('smithy', 'apprentice', 'Apprentice', 10, 0),
    ],
  }),
  room({
    id: 'shrine',
    name: 'Shrine House',
    shortName: 'Shrine House',
    description: 'A family home built around a small moonwell, with a locked sleeping sanctum.',
    palette: 'shrine',
    doorRooms: [{ id: 'sanctum', name: 'Sleeping sanctum', x: 4, y: 0, width: 4, height: 3, door: { x: 5, y: 3 }, open: false }],
    features: [
      circle(6, 4, 1, '#4f8f96', 'Moonwell'), rect(1, 1, 3, 1, '#77705d', 'Bed'), rect(9, 1, 3, 1, '#77705d', 'Bed'),
      rect(4, 0, 4, 1, '#77705d', 'Family shrine'), circle(3, 5, 0.6, '#8a6440', 'Supper table'), circle(5, 5, 0.18, '#d7c58a', ''), circle(7, 5, 0.18, '#d7c58a', ''),
    ],
    rugs: [roundRug(6, 4, 1.35, '#34434a', '#657d82')],
    magicItem: magic('moonwell-ladle', 'Moonwell Ladle', 'ML', 6, 4, 'moonwell', 'The ladle fills with liquid starlight and several unexpected peas.'),
    furniture: [
      rect(1, 3, 2, 1, '#383b3d', 'Linen press'), rect(9, 3, 2, 1, '#383b3d', 'Cozy cupboard'),
      rect(1, 6, 2, 1, '#383b3d', 'Snack pantry'), circle(11, 6, 0.35, '#45434a', 'Pillow basket'),
    ],
    ambient: [ambient('shrine', 'cat-vigil', 'cat', 9, 5, { name: 'Vigil' })],
    residents: [
      villager('shrine', 'keeper', 'Keeper', 1, 1, { ability: 'Villager · Light sleeper' }),
      villager('shrine', 'acolyte', 'Acolyte', 9, 1),
    ],
  }),
  room({
    id: 'holly-house',
    name: 'Holly House',
    shortName: 'Holly House',
    description: 'A timber home with a bedroom behind a wooden door.',
    palette: 'holly',
    doorRooms: [{ id: 'bedroom', name: 'Bedroom', x: 0, y: 0, width: 4, height: 3, door: { x: 2, y: 3 }, open: false }],
    features: [rect(0, 0, 3, 1, '#77705d', 'Bed'), rect(0, 6, 3, 1, '#77705d', 'Bed'), circle(6, 4, 0.7, '#8a6440', 'Table'), rect(9, 1, 2, 2, '#a74f38', 'Hearth'), rect(5, 6, 2, 1, '#6f4d35', 'Chest')],
    rugs: [rug(5, 5, 2, 1, '#414b43', '#6f7d6c'), roundRug(2, 2, 0.65, '#4c424d', '#776b78')],
    magicItem: magic('hearth-kettle', 'Screaming Hearth Kettle', 'HK', 9, 2, 'fire', 'The kettle screams a pitch only dogs and goblins can hear · Every dog in the village answers.'),
    furniture: [
      rect(4, 1, 2, 1, '#40352c', 'Wardrobe'), rect(6, 1, 2, 1, '#40352c', 'Linen press'),
      rect(1, 4, 2, 1, '#40352c', 'Cozy cupboard'), rect(9, 6, 2, 1, '#40352c', 'Snack drawers'),
    ],
    ambient: [ambient('holly-house', 'cat-holly', 'cat', 8, 5, { name: 'Holly' })],
    residents: [
      villager('holly-house', 'resident', 'Resident', 0, 0, { ability: 'Villager · Light sleeper' }),
      villager('holly-house', 'sleeper', 'Second resident', 1, 0),
    ],
  }),
  room({
    id: 'frost-house',
    name: 'Frost House',
    shortName: 'Frost House',
    description: 'A sturdy thatched home with a warm bedroom and a drafty front room.',
    palette: 'frost',
    doorRooms: [{ id: 'bedroom', name: 'Bedroom', x: 8, y: 0, width: 4, height: 3, door: { x: 9, y: 3 }, open: false }],
    features: [rect(9, 0, 3, 1, '#77705d', 'Bed'), rect(0, 6, 3, 1, '#77705d', 'Bed'), circle(4, 4, 0.7, '#8a6440', 'Table'), rect(1, 1, 2, 2, '#a74f38', 'Hearth'), rect(5, 6, 2, 1, '#6f4d35', 'Blanket chest')],
    rugs: [rug(4, 5, 2, 1, '#3e4a54', '#687b88'), roundRug(10, 2, 0.65, '#49434f', '#746b7b')],
    magicItem: magic('warm-blanket-chest', 'Warm Blanket Chest', 'WB', 5, 5, 'blanket', 'The blankets wrap the party in a warm, impenetrable burrow.'),
    furniture: [
      rect(4, 1, 2, 1, '#383536', 'Wardrobe'), rect(6, 1, 2, 1, '#383536', 'Linen press'),
      rect(1, 4, 2, 1, '#383536', 'Snack cupboard'), rect(9, 6, 2, 1, '#383536', 'Cozy drawers'),
    ],
    ambient: [
      ambient('frost-house', 'cat-frost', 'cat', 3, 5, { name: 'Frost' }),
      ambient('frost-house', 'mastiff-draft', 'mastiff', 7, 3, { name: 'Draft mastiff' }),
    ],
    residents: [
      villager('frost-house', 'resident', 'Resident', 9, 0, { ability: 'Villager · Light sleeper' }),
      villager('frost-house', 'sleeper', 'Second resident', 10, 0),
    ],
  }),
  room({
    id: 'lantern-house',
    name: 'Lantern House',
    shortName: 'Lantern House',
    description: 'A cozy cottage with a lantern-lit front room and a closed bedroom.',
    palette: 'lantern',
    doorRooms: [{ id: 'bedroom', name: 'Bedroom', x: 0, y: 0, width: 4, height: 3, door: { x: 2, y: 3 }, open: false }],
    features: [rect(0, 0, 3, 1, '#77705d', 'Bed'), rect(0, 6, 3, 1, '#77705d', 'Bed'), circle(6, 4, 0.65, '#8a6440', 'Table'), circle(9, 2, 0.25, '#d7c58a', 'Lantern'), rect(8, 5, 3, 1, '#6f4d35', 'Bench')],
    rugs: [rug(5, 5, 2, 1, '#514838', '#7d7057'), roundRug(2, 2, 0.65, '#424b40', '#6c7864')],
    magicItem: magic('shadow-lantern', 'Shadow Lantern', 'SL', 9, 2, 'lantern', 'The lantern casts six goblin shadows in seven directions · Nobody can tell which shadow to chase.'),
    furniture: [
      rect(4, 1, 2, 1, '#40362b', 'Wardrobe'), rect(6, 1, 2, 1, '#40362b', 'Cozy cupboard'),
      rect(1, 4, 2, 1, '#40362b', 'Linen drawers'), rect(9, 6, 2, 1, '#40362b', 'Snack pantry'),
    ],
    ambient: [ambient('lantern-house', 'cat-lumen', 'cat', 9, 5, { name: 'Lumen' })],
    residents: [
      villager('lantern-house', 'resident', 'Resident', 0, 0, { ability: 'Villager · Light sleeper' }),
      villager('lantern-house', 'caller', 'Night caller', 1, 0),
    ],
  }),
  room({
    id: 'burrow-house',
    name: 'Burrow House',
    shortName: 'Burrow House',
    description: 'A low timber house with a root cellar behind a side door.',
    palette: 'burrow',
    doorRooms: [{ id: 'root-cellar', name: 'Root cellar', x: 0, y: 4, width: 3, height: 3, door: { x: 3, y: 5 }, open: false }],
    features: [rect(0, 4, 3, 1, '#67503a', 'Roots'), circle(6, 3, 0.7, '#8a6440', 'Table'), rect(8, 1, 3, 2, '#77705d', 'Bed'), rect(8, 5, 2, 1, '#6f4d35', 'Food chest')],
    rugs: [rug(5, 4, 2, 1, '#4b4136', '#756552'), roundRug(9, 3, 0.65, '#414b40', '#687660')],
    magicItem: magic('bottomless-food-chest', 'Bottomless Food Chest', 'BF', 8, 5, 'roots', 'The chest produces a seven-course meal and one sentient pudding.'),
    furniture: [
      rect(4, 1, 2, 1, '#3d332a', 'Food cupboard'), rect(6, 1, 2, 1, '#3d332a', 'Linen press'),
      rect(4, 5, 2, 1, '#3d332a', 'Cozy basket'), rect(10, 6, 2, 1, '#3d332a', 'Snack drawers'),
    ],
    ambient: [
      ambient('burrow-house', 'cat-root', 'cat', 7, 5, { name: 'Root' }),
      ambient('burrow-house', 'bodacious-cellar', 'bodacious', 9, 4, { name: 'Cellar Bodacious' }),
    ],
    residents: [
      villager('burrow-house', 'resident', 'Resident', 8, 1, { ability: 'Villager · Light sleeper' }),
      villager('burrow-house', 'sleeper', 'Second resident', 9, 1),
    ],
  }),
  room({
    id: 'chimney-house',
    name: 'Chimney House',
    shortName: 'Chimney House',
    description: 'A snug home with a large hearth and a bedroom upstairs.',
    palette: 'chimney',
    doorRooms: [{ id: 'bedroom', name: 'Bedroom', x: 4, y: 0, width: 4, height: 3, door: { x: 5, y: 3 }, open: false }],
    features: [rect(4, 0, 3, 1, '#77705d', 'Bed'), rect(0, 3, 3, 1, '#77705d', 'Bed'), rect(9, 1, 2, 3, '#a74f38', 'Large hearth'), circle(3, 4, 0.7, '#8a6440', 'Table'), rect(1, 6, 3, 1, '#6f4d35', 'Toy chest')],
    rugs: [rug(3, 5, 2, 1, '#4d3d38', '#765f56'), roundRug(5, 2, 0.65, '#414b45', '#68766b')],
    magicItem: magic('smoke-cupboard', 'Smoke Cupboard', 'SC', 10, 2, 'fire', 'The cupboard exhales a dense smoke bank · Excellent cover, terrible curtains.'),
    furniture: [
      rect(1, 1, 2, 1, '#3d302b', 'Wardrobe'), rect(8, 1, 2, 1, '#3d302b', 'Linen press'),
      rect(1, 4, 2, 1, '#3d302b', 'Cozy cupboard'), rect(9, 6, 2, 1, '#3d302b', 'Snack drawers'),
    ],
    ambient: [
      ambient('chimney-house', 'cat-smoke', 'cat', 2, 6, { name: 'Smoke' }),
      ambient('chimney-house', 'mastiff-hearth', 'mastiff', 8, 4, { name: 'Hearth mastiff' }),
    ],
    residents: [
      villager('chimney-house', 'resident', 'Resident', 4, 0, { ability: 'Villager · Light sleeper' }),
      villager('chimney-house', 'sleeper', 'Second resident', 5, 0),
    ],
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
