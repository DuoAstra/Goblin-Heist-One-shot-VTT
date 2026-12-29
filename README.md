# Goblin Heist One-shot VTT

A dependency-free browser virtual tabletop for running the Goblin Heist campaign in Little Humbleton. It combines a fine-grained village map, ten visitable buildings, automatic exploration fog, door-controlled rooms, and PDF-driven DM campaign tools.

## Included

- A 24 × 16 town grid with half-size tokens, allowing goblins to stand side by side along streets
- Ten visitable locations: Hooting Owlbear Inn, General Store, Stable, Smithy, Shrine, and six houses
- Distinct data-driven interior artwork with aligned walls, furniture, exits, and room doors
- Six PDF goblins with their HP, AC, speed, abilities, exhaustion, and assignable gubbins
- Automatic fog removal around goblins when they move or are placed on the town map
- Town-only fog brushes; interiors reveal only rooms whose doors are open
- A full-screen, map-only player view limited to goblin movement, doors, and building exits
- Weather, four selectable adventurers, pursuit thresholds, and adventurer placement
- Location defense and resident rollers, stealth DC, inventory, notes, and door controls
- Cozy shopping list, special cozy rolls, cozy points, gubbin rolls, and indoor/outdoor events
- Persistent 30-minute pursuit, 5-minute general-purpose, and 3-hour campaign-failure countdowns
- Quick placement for campaign goblins, the selected adventurer, custom creatures, and Santa on any map
- Automatic local saves and migration of version 1 town coordinates to the smaller grid

## Run locally

Node.js 20 or newer is required for the development server and checks. The app itself runs in any modern browser.

```sh
npm run dev
```

Open `http://127.0.0.1:5173`. The development server binds only to loopback.

## Controls

| Action | Control |
| --- | --- |
| Select a creature | Click its map token or DM roster row |
| Move a creature | Select it, then click an open square |
| Move with a keyboard | Focus a token and use the arrow keys; Enter or Space selects it |
| Reveal town fog | Move a goblin; surrounding squares are revealed automatically |
| Enter or leave a building | Click its town marker or interior exit marker |
| Open a room | Click its closed door on the map |
| Close a room as DM | Use the Room doors controls in Location rules |
| Edit town fog | Use the DM fog brushes; these are unavailable inside buildings |
| Preview player view | Press V or use the header toggle; press V or Escape to return |
| Place Santa or a goblin | Open Place campaign character in the DM panel |
| Place the adventurer | Choose an adventurer in Campaign, then choose Place on this map |
| Run a countdown | Choose 30 min, 5 min, or 3 hours, then start the countdown |

The small DM button in the corner is available as a touch-friendly way to leave player view. Player view otherwise contains only the map and temporary status messages.

## Verify and build

```sh
npm test
npm run check
npm run build
```

The production app is written to `dist/` as static files. `vercel.json` configures Vercel to publish that directory. No application server, runtime packages, or environment variables are required.

## Save data and scope

Version 2 game state is stored under `goblin-heist-vtt:v2` in browser local storage. Version 1 tables are read from `goblin-heist-vtt:v1` and migrated where possible. Reset campaign restores the original Little Humbleton setup.

This is a local tabletop prototype, not a networked Owlbear Rodeo replacement. Player view is a local preview, not a security boundary. Real-time shared sessions, authenticated DM/player permissions, remote map uploads, and synchronized timers require a backend.

## Project structure

- `src/data.js` — PDF characters, weather, tables, grids, maps, portals, doors, and location rules
- `src/model.js` — pure movement, vision, doors, campaign, save migration, and timer rules
- `src/room-images.js` — data-driven interior artwork aligned to map coordinates
- `src/app.js` — SVG rendering, DM panels, and browser interactions
- `assets/maps/` — supplied Little Humbleton town artwork
- `tests/model.test.js` — Node test suite for campaign rules and map data
- `scripts/` — loopback development server, syntax checks, and static build
