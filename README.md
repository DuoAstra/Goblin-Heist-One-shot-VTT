# Goblin Heist One-shot VTT

A dependency-free browser virtual tabletop for running a D&D one-shot around the town of Brackenwick. The app includes an interactive town, three enterable interiors, grid-snapped creatures, hit-point tracking, DM-controlled fog of war, and a session timer.

## Included

- A responsive 12 × 8 interactive grid with the supplied town illustration and three original SVG interior maps
- Clickable tavern, smithy, and shrine entrances with distinct interior maps
- Player, enemy, and NPC tokens with click-to-move and keyboard arrow movement
- Creature roster with filters, HP tracking, and DM tools to add or remove creatures
- Per-map fog of war with hide/reveal brushes, drag painting, and reveal/hide-all actions
- A player-view preview that hides fogged enemies and limits movement to party tokens
- A persistent session timer and automatic local saves
- No runtime packages, accounts, external assets, or backend required

## Run locally

Node.js 20 or newer is required for the development server and checks. The app itself runs in any modern browser.

```sh
npm run dev
```

Open `http://127.0.0.1:5173`. The development server binds only to loopback.

## Controls

| Action | Control |
| --- | --- |
| Select a creature | Click its map token or roster row |
| Move a creature | Select it, then click an open square |
| Move with a keyboard | Focus a token and use the arrow keys; Enter or Space selects it |
| Enter a building | Click a highlighted building on the town map or choose its location |
| Hide or reveal fog | As the DM, choose a fog tool and click or drag across squares |
| Preview the player table | Use the DM view / Player view toggle in the header |
| Change HP | Select a creature as the DM and use the − / + controls |
| Add a creature | Choose Add creature in the DM panel |

## Verify and build

```sh
npm test
npm run check
npm run build
```

The production app is written to `dist/` as static files. Deploy that directory to any static web host; no application server or environment variables are needed.

## Save data and scope

Game state is stored under `goblin-heist-vtt:v1` in browser local storage. Reset demo restores the original maps, creatures, fog, HP, and timer.

This first version is a local tabletop prototype, not a networked Owlbear Rodeo replacement. Player view is a local preview, not a security boundary. Real-time shared sessions, authenticated DM/player permissions, remote map uploads, and synchronized timers require a backend and can be added without changing the pure game model.

## Project structure

- `src/data.js` — grid, maps, buildings, and starting creatures
- `src/model.js` — pure movement, fog, creature, save normalization, and timer rules
- `src/app.js` — SVG rendering and browser interactions
- `assets/maps/` — supplied town artwork and original interior map images
- `tests/model.test.js` — Node test suite for game rules and data
- `scripts/` — loopback development server, syntax checks, and static build
