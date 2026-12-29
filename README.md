# Goblin Heist One-shot VTT

A dependency-free browser virtual tabletop for running the Goblin Heist campaign in Little Humbleton. It combines a fine-grained village map, ten visitable buildings, automatic exploration fog, door-controlled rooms, PDF-driven DM tools, and a two-hour festive-chaos campaign structure.

## Campaign structure

- Four consecutive 30-minute quarters, with automatic transitions and a DM override
- A fresh d4 weather roll at the start of every quarter
- Heat thresholds unlocked by quarters but triggered separately by the DM or gameplay
- Persistent, cumulative Heat 1–3 environmental conditions with clickable town interactions
- A lower Quarter 4 pursuit threshold that does not auto-alert the adventurer
- A final Adventurer Pursuit locked to the town map with all triggered Heat terrain intact
- A shared d6 Goblin Urge every five real-world minutes, with cumulative ability-check penalties until satisfied

## Map and campaign tools

- A 24 × 16 town grid with half-size tokens, allowing goblins to stand side by side along streets
- Ten visitable locations: Hooting Owlbear Inn, General Store, Stable, Smithy, Shrine, and six houses
- Distinct data-driven interior artwork with aligned walls, furniture, exits, and room doors
- Automatic fog removal around goblins when they move or are placed on the town map
- Town-only fog brushes; interiors reveal only rooms whose doors are open
- A full-screen, map-only player view for movement, doors, exits, and environmental interactions
- Six PDF goblins with HP, AC, speed, abilities, exhaustion, and assignable gubbins
- Weather, four selectable adventurers, pursuit thresholds, and adventurer placement
- Location defense and resident rollers, stealth DC, inventory, notes, and door controls
- Cozy shopping list, special cozy rolls, cozy points, gubbin rolls, and indoor/outdoor events
- Persistent 30-minute pursuit and 5-minute general-purpose countdowns alongside the quarter clock
- Quick placement for campaign goblins, the selected adventurer, custom creatures, and Santa on any map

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
| Trigger Heat | Use Trigger Heat in the Quarter panel after its threshold is unlocked |
| Interact with the environment | Click a triggered town marker or its DM-panel interaction button |
| Select a creature | Click its map token or DM roster row |
| Move a creature | Select it, then click an open square; arrow keys also work |
| Reveal town fog | Move a goblin; surrounding squares are revealed automatically |
| Enter or leave a building | Click its town marker or interior exit marker |
| Open or close a room | Click a closed door; DMs can close rooms in Location rules |
| Preview player view | Press V or use the header toggle; press V or Escape to return |
| Satisfy an Urge | Use Satisfy urge in the Goblin Urge panel to reset its penalty |
| Place Santa or a goblin | Open Place campaign character in the DM panel |
| Place the adventurer | Choose an adventurer in Campaign, then Place on this map |
| Resolve the final chase | Use Resolve confrontation in Campaign after the town pursuit begins |

The small DM button in the corner provides a touch-friendly way to leave player view. Player view otherwise contains only the map and temporary status messages.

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

Version 3 game state is stored under `goblin-heist-vtt:v3` in browser local storage. Version 1 and 2 tables are migrated where possible; version 2 campaigns retain their maps and PDF progress while gaining Quarter 1, locked Heat, and an unscheduled Urge. Reset campaign restores the original Little Humbleton setup.

This is a local tabletop prototype, not a networked Owlbear Rodeo replacement. Player view is a local preview, not a security boundary. Real-time shared sessions, authenticated DM/player permissions, remote map uploads, and synchronized timers require a backend.

## Project structure

- `src/data.js` — PDF characters, weather, Heat conditions, Urges, grids, maps, portals, doors, and location rules
- `src/model.js` — pure movement, vision, quarters, Heat, pursuit, Urges, save migration, and timer rules
- `src/room-images.js` — data-driven interior artwork aligned to map coordinates
- `src/app.js` — SVG rendering, DM panels, environmental markers, and browser interactions
- `assets/maps/` — supplied Little Humbleton town artwork
- `tests/model.test.js` — Node test suite for campaign rules and map data
- `scripts/` — loopback development server, syntax checks, and static build
