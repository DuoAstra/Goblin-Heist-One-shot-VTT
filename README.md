# Goblin Heist One-shot VTT

A dependency-free browser virtual tabletop for running the Goblin Heist campaign in Little Humbleton. It combines a fine-grained village map, ten visitable buildings, automatic exploration fog, door-controlled rooms, PDF-driven DM tools, and a two-hour festive-chaos campaign structure.

## Campaign structure

- Four consecutive 30-minute quarters, with automatic transitions and a DM override
- A fresh d4 weather roll at the start of every quarter, with a clearly displayed result and DM re-roll
- DM controls to restart the current quarter timer or reset all quarters after confirmation
- Heat thresholds unlocked by quarters but triggered separately by the DM or gameplay
- Persistent, cumulative Heat 1–3 environmental conditions with clickable town interactions
- A lower Quarter 4 pursuit threshold that does not auto-alert the adventurer
- A final Adventurer Pursuit locked to the town map with all triggered Heat terrain intact
- A shared d6 Goblin Urge every five real-world minutes, with cumulative ability-check penalties until satisfied

## Map and campaign tools

- A 30 × 20 town grid with smaller tokens, allowing goblins to stand side by side along narrow streets
- Roof-aligned building anchors and click targets with large high-contrast labels, leader lines, and clickable label backgrounds
- Ten visitable locations: seven residential houses plus Hooting Owlbear Inn, General Store, and Stable
- Muted sage, teal, and parchment map typography with dark slate labels instead of harsh yellow or white outlined text
- Grittier interiors with worn floorboards, stained plaster, dark timber furniture, heavy shadows, framed windows, and muted rugs
- Extra cupboards, wardrobes, linen presses, pantry drawers, and cozy baskets for blankets, pillows, snacks, and other campaign cozies
- One hidden magic household item per building, revealed only when a goblin enters its furniture square, with take, use, and DM run-wild options
- Chapter 2 location generation for defenses, residents, room locks, baseline inventory, lighting, and cozy discovery
- DM-controlled resident waking with stealth DC 10 + residents; movement and proximity never wake anyone automatically
- Right-click stat blocks for visible creatures, with DM HP controls synchronized to the main dashboard
- More than 20 cats throughout town and interiors, plus scattered villagers, mastiffs, and Bodacious encounters
- Automatic fog removal around goblins when they move or are placed on the town map
- Town-only fog brushes; interiors reveal only rooms whose doors are open
- A full-screen, map-only player view for movement, doors, exits, and environmental interactions
- A watch-only Extended Display Mode that mirrors the DM tab onto a second screen in the same browser
- Six PDF goblins with HP, AC, speed, abilities, exhaustion, and assignable gubbins
- Weather, four selectable adventurers, pursuit thresholds, and adventurer placement
- Location defense and resident rollers, stealth DC, inventory, notes, tri-state lock overrides, and entry rolls
- Location-specific cozy discovery with PDF category boosts, Appendix A special cozies, and collectible shared inventory
- Cozy shopping list, special cozy rolls, cozy points, gubbin rolls, and indoor/outdoor events
- Persistent 30-minute pursuit and 5-minute general-purpose countdowns alongside the quarter clock
- Quick placement for campaign goblins, the selected adventurer, custom creatures, and PDF villagers, Bodacious, cats, and mastiffs on any map
- Santa quick placement inside building interiors only; the town-map button is disabled with an explanation

## Chapter 2 locations, locks, and cozies

The DM rolls a location when the goblins first interact with it. Generation is persistent, can be reset independently, and places the resulting resident tokens on the correct map without removing custom creatures. External and room locks have **Unresolved**, **Locked**, and **Unlocked** states. Entry rolls use d20 + the selected goblin’s entry modifier, or the first goblin when none is selected. Locking or resetting a room closes its door and restores its fog.

| Location | Chapter 2 defenses and residents | Cozy discovery |
| --- | --- | --- |
| Hooting Owlbear Inn | Defense 2d10 + 2; external doors always unlocked. Every tavern room rolls a separate 2d10 + 2 defense and is unlocked below 10. Barman + 2d4 taproom patrons + 1d4 occupied guest rooms. While pursuit is 0, the adventurer is in the taproom. | 50%; 75% when food related |
| General Store | Defense 1d12 + 10. Entry remains unresolved until an attempt or DM override. This, That, and It are exactly three CN cats. The sled carries four goblins and moves 40 ft/round over snow. | 50% |
| Stable | Defense 2d8; unlocked below 10. Either defense die showing 1 adds a stable hand and bright lighting, otherwise the stable is dark. Bodacious + guard mastiff + 2d4 horses/mules + any late stable hand. An odd animal total means Bodacious is awake. | 10%; 75% when animal related |
| Houses | Defense 2d10 + 2; unlocked below 10. Either defense die showing 1 wakes all residents. Roll 1d6 residents. | 25% |

Stealth-related DC is 10 + the location’s resident count. Generated baseline inventory includes drinks, kitchen supplies, bedding, and the stuffed owlbear at the inn; adventuring gear, winter gear, and the sled at the store; animal supplies and Bodacious’s warm blanket at the stable; and one blanket per two residents plus one pillow per resident in houses. The DM can edit inventory and notes separately.

The PDF supplies the discovery chances and category boosts. Special cozies reference the Appendix A d20 table. The ordinary-cozy and shopping-list placement tables are **app-defined DM aids**, not additional PDF rules. A successful discovery can be collected into the shared campaign inventory; duplicate ordinary cozies are preserved, and collecting a shopping-list item checks it off. Reset generated rolls clears generated defenses and cozy discovery, restores baseline residents and lock states, and closes room doors while preserving custom tokens, DM inventory/notes, and already collected shared loot.

## Interiors, residents, and household magic

Each building has one ordinary-looking furniture square containing a magic household item. Players see no marker while it is hidden. Moving a goblin onto that square reveals the item; its marker can then be clicked to take it for later, use it immediately, or let the DM trigger it to run wild. Items remain used across quarter transitions, while Reset quarters restores them for a fresh clock.

Residents never wake because of movement or proximity. The DM selects a goblin and rolls a d20 plus its stealth modifier against the location DC of 10 + residents. The result is recorded, but the resident stays asleep until the DM explicitly wakes them. Defense-die rules can initially mark residents awake, and the DM can also change sleep directly. Right-clicking a visible token opens its stat block; DM HP and sleep controls there update the same token shown in the main dashboard.

## Heat interactions

Triggered conditions remain active for the rest of the adventure. Heat 2 includes Heat 1, and Heat 3 includes both earlier levels. Town markers let players improvise once per condition per quarter:

- Borrow Christmas lights, join snowball fights, or distract dogs
- Steal spud guns, redirect floodlights, hide behind barricades, or misdirect patrols
- Steal potato artillery, ride reindeer, use fireworks as a distraction, or blend into crowds

Loot and distraction effects are recorded in the DM panel. Distractions can reduce pursuit; cover and other improvisations create table-friendly opportunities without replacing existing rules.

## Controls

| Action | Control |
| --- | --- |
| Begin or transition a quarter | Use the Adventure quarters button; transitions also occur automatically |
| Re-roll weather | Use Re-roll weather d4; the timer, Heat, and pursuit do not change |
| Restart or reset quarters | Use Restart Qn timer for the current 30 minutes, or Reset quarters for a confirmed return to Quarter 1 |
| Trigger Heat | Use Trigger Heat in the Quarter panel after its threshold is unlocked |
| Interact with the environment | Click a triggered town marker or its DM-panel interaction button |
| Select a creature | Click its map token or DM roster row |
| Open a stat block | Right-click a visible map token or DM roster row |
| Modify HP or sleep | Use the stat block or main DM dashboard controls; both update the same token |
| Roll resident stealth | Select a goblin, then use Stealth d20 beside a sleeping resident in Location rules |
| Wake or put a resident to sleep | Use the DM sleep toggle; movement and stealth rolls never wake residents automatically |
| Move a creature | Select it, then click an open square; arrow keys also work |
| Reveal town fog | Move a goblin; surrounding squares are revealed automatically |
| Generate a Chapter 2 location | Select the building in DM view and use Roll Chapter 2 location; Reset generated rolls starts it over |
| Enter or leave a building | Click its town marker or interior exit marker; locked player entry rolls d20 + the goblin’s entry modifier |
| Resolve external or room locks | Use the Unresolved / Locked / Unlocked overrides and Attempt d20 controls in Location rules |
| Open or close a room | Click an unlocked closed door; DMs can close rooms in Location rules. Locked and unresolved rooms stay closed. |
| Determine and collect cozies | Choose category and result type, roll d100 contents, then Collect a discovered item |
| Discover household magic | Move a goblin onto its hidden furniture square; hidden markers are visible only to the DM |
| Take, use, or trigger magic | Click the revealed marker, or use Household magic in Location rules to let it run wild |
| Preview player view | Press V or use the header toggle; press V or Escape to return |
| Open a second screen | Use Extended display in the header, then move the new window to the other monitor |
| Satisfy an Urge | Use Satisfy urge in the Goblin Urge panel to reset its penalty |
| Place a goblin, villager, or PDF creature | Open Place goblins, villagers & creatures in the DM panel |
| Place Santa | Use the same picker inside a building; Santa cannot be placed on the town map |
| Place the adventurer | Choose an adventurer in Campaign, then Place on this map |
| Resolve the final chase | Use Resolve confrontation in Campaign after the town pursuit begins |

The small DM button in the corner provides a touch-friendly way to leave the local player preview. Player view otherwise contains only the map and temporary status messages. The button is hidden in watch-only Extended Display Mode.

## Watch-only extended display

Use this mode when one computer has two screens and the second screen is only for players to watch:

1. Keep one DM tab open on the main screen.
2. Click **Extended display** in the DM header and allow the pop-up if the browser asks.
3. Drag the new browser window to the extended monitor. Press F11 if you want it full-screen; the browser cannot choose the monitor automatically.
4. Continue running the campaign in the DM tab. The display tab follows the current player-visible map, fog, tokens, doors, weather, Heat, and household magic live.

The display opens at `?display=player` and is strictly read-only. It cannot move creatures, open doors, trigger interactions, change maps or views, advance campaign timers, or write local saves. Quarter, countdown, and Urge advancement remains in the DM tab. Close the display tab to stop the second screen.

Synchronization uses `BroadcastChannel`, with browser storage events as a fallback. It requires the same browser profile and origin on the same computer; use one authoritative DM tab. It does not synchronize different browsers, computers, or remote players and does not require a backend.

## Run locally

Node.js 20 or newer is required for the development server and checks. The app itself runs in any modern browser.

```sh
npm run dev
```

Open `http://127.0.0.1:5173`. The development server binds only to loopback.

## Verify and build

```sh
npm test
npm run check
npm run build
```

The production app is written to `dist/` as static files. `vercel.json` configures Vercel to publish that directory. No application server, runtime packages, or environment variables are required.

## Save data and scope

Version 6 game state is stored under `goblin-heist-vtt:v6` in browser local storage. Extended Display Mode publishes revisioned snapshots under `goblin-heist-vtt:display-sync`; watch-only tabs read these snapshots but never write either key. Versions 1–5 are migrated where possible, restoring built-in resident/ambient roles and adding Chapter 2 fields without discarding custom tokens or campaign progress. Obsolete shopkeeper, Whisker, and fixed-family placements that contradict Chapter 2 are removed during migration. Town tokens and fog are scaled to the 30 × 20 grid without leaving gaps in fully hidden maps. Household magic, generated defenses and residents, room locks, entry and stealth checks, cozy discovery, duplicate inventory entries, pursuit, and interaction logs persist in the save. Reset quarters clears transient quarter, weather, Heat, pursuit, Urge, household magic, and improvised-loot state while preserving maps and cozy/location progress. Reset generated rolls affects only the current location. Reset campaign restores the original Little Humbleton setup.

This is a local tabletop prototype, not a networked Owlbear Rodeo replacement. Player view and watch-only mode are not security boundaries. Extended Display Mode is the single same-browser, same-computer exception to the local-only scope. Real-time shared sessions across devices, authenticated DM/player permissions, remote map uploads, and remotely synchronized timers require a backend.

## Project structure

- `src/data.js` — PDF characters, weather, Heat conditions, Urges, grids, maps, portals, doors, and location rules
- `src/model.js` — pure movement, vision, quarters, Heat, pursuit, Urges, save migration, and timer rules
- `src/room-images.js` — gritty interior artwork with worn floorboards, stained plaster, dark furniture, cozy storage, windows, and household-item furniture aligned to map coordinates
- `src/app.js` — SVG rendering, DM panels, environmental markers, and browser interactions
- `src/display-sync.js` — revisioned same-browser display publishing, requests, and storage fallback
- `assets/maps/` — supplied Little Humbleton town artwork
- `tests/model.test.js` — Node test suite for campaign rules and map data
- `tests/display-sync.test.js` — fake-browser dashboard, display synchronization, and watch-only regression tests
- `scripts/` — loopback development server, syntax checks, and static build
