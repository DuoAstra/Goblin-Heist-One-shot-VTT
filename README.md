# Goblin Heist One-shot VTT

A dependency-free browser virtual tabletop for running the Goblin Heist campaign in Little Humbleton. It combines a fine-grained village map, ten visitable buildings, automatic exploration fog, door-controlled rooms, PDF-driven DM tools, and a two-hour festive-chaos campaign structure.

## DM quick start

Open **Quick start** in the top bar for the same one-page reference inside the VTT.

1. Assign goblins and give each one gubbin. Roll three special cozies.
2. Choose a building and let players explain their plan.
3. Call for one entry or Stealth check when the outcome matters.
4. Describe the result plus one funny complication; fail forward.
5. Mark collected cozies and let players choose their next move.
6. Increase Pursuit for noise, combat, witnesses, and passing time.
7. Award Heat scale for visible misbehavior and use the new terrain as an opportunity.
8. At the Pursuit threshold or time limit, run the final confrontation or chase.
9. Score the heist and read Big Boss’s outcome.

New games default to **Streamlined Mode** with optional manual Urges and streamlined scoring. Existing saves default to **Full Mode** and PDF scoring. Use **Mode: Streamlined / Mode: Full** to change the interface without resetting the campaign or changing tokens. Scoring is selected separately in **Campaign tools → Cozy heist**.

DM trap overlays remain visible in both modes and cover **at most 2 × 2 grid squares**. They never trigger from movement alone and are hidden from players and watch-only displays. All Heat thresholds and persistent conditions remain unchanged; see the quarter table below.

## Campaign structure

- Four consecutive 30-minute quarters, with automatic transitions and a DM override
- A fresh d4 weather roll at the start of every quarter, with a clearly displayed result and DM re-roll
- DM controls to restart the current quarter timer or reset all quarters after confirmation
- A DM-adjusted Heat scale that resets to 0 each quarter and automatically triggers eligible levels at quarter-specific thresholds
- Persistent, cumulative Heat 1–3 environmental conditions that remain active when the scale resets or falls, with condition-specific town artwork and clickable interactions
- A lower Quarter 4 pursuit threshold that does not auto-alert the adventurer
- A final Adventurer Pursuit locked to the town map with all triggered Heat terrain intact
- Full Mode retains the shared d6 Goblin Urge every five real-world minutes with cumulative penalties; Streamlined Mode uses an optional manual d6 prompt with no timer or penalty

## Map and campaign tools

- A 30 × 20 town grid with smaller tokens, allowing goblins to stand side by side along narrow streets
- Roof-aligned building anchors and click targets with large high-contrast labels, leader lines, and clickable label backgrounds
- Ten visitable locations: seven residential houses plus Hooting Owlbear Inn, General Store, and Stable
- Muted sage, teal, and parchment map typography with dark slate labels instead of harsh yellow or white outlined text
- Grittier interiors with worn floorboards, stained plaster, dark timber furniture, heavy shadows, framed windows, and muted rugs
- Extra cupboards, wardrobes, linen presses, pantry drawers, and cozy baskets for blankets, pillows, snacks, and other campaign cozies
- One hidden magic household item per building; square entry automatically opens a **You found …** popup with no take/use automation
- Chapter 2 location generation for defenses, residents, room locks, baseline inventory, lighting, and cozy discovery
- Sweet Baboo, Peepers, Stubtoe, and Chunkz as the four initial goblins; Sneako and Worm remain available in the placement picker
- Exactly three outdoor non-player tokens at the start, with most residents indoors and asleep in their beds
- Initial and generated sleeping villagers placed on open bed squares, while explicit PDF exceptions such as taproom patrons, defense-die awakenings, and a late stable hand can remain awake
- Generic DM wake checks with no goblin selection: d20 + 6 against DC 10 + residents, failing about one in three checks in typical 1–6-resident rooms
- DM-controlled resident waking; movement, proximity, and wake-check results never wake anyone automatically
- Right-click combat stat blocks for visible creatures, with exact weapon names and attack stats, a large 20-segment HP scale, nonlethal K/O or fled outcomes, and DM damage/healing controls synchronized to the map, roster, and dashboard
- Seven app-defined weapon categories covering pillows, pans, rope, apples, natural attacks, and manufactured weapons; every initial and generated villager receives a deterministic weapon
- Editable weapon names/categories and target-based attack rolls on both the selected-creature dashboard and right-click inspector, with automatic nonlethal damage calculation and HP application
- Cats throughout town and interiors, plus villagers, mastiffs, Bodacious, and other PDF creatures available for placement
- Automatic fog removal around goblins when they move or are placed on the town map, with nearly opaque hidden fog
- Town-only fog brushes; interiors reveal only rooms whose doors are open
- A full-screen, map-only player view for movement, doors, exits, and environmental interactions
- A watch-only Extended Display Mode that mirrors the DM tab onto a second screen in the same browser
- Six PDF goblins available with HP, AC, speed, abilities, exhaustion, and assignable gubbins
- Dedicated, full-width Quarter, Pursuit, and Heat panels with their PDF mechanics explained in place
- A streamlined Entry & unlocking form for generated DCs and physical d20 results
- External lock status on town-building labels and in the location list, with Unresolved / Locked / Unlocked states
- A prose-first Location world module with room descriptions, exact-location cozies, packed contents, traps, and NPC notes
- Two DM-only trap zones per building, visible in both view modes and covering **at most 2 × 2 grid squares**, with matching trigger and improvisation notes
- A compact, explicitly scrollable Creatures roster with non-shrinking rows and smaller icons
- A confirmed **Reset everything** button in the top bar
- Laptop-focused responsive regions and collapsible worldbuilding sections
- One-click Appendix A special-cozy generation using each location’s base PDF chance, including explicit no-find results and collectible shared inventory
- Cozy shopping list and special rolls with streamlined staples-plus-bonuses or PDF Cozy Points scoring; random gubbin and event tables remain available in Full Mode
- Manual Pursuit ±1 controls alongside the quarter clocks; Full Mode also retains the five-minute Goblin Urge schedule, with no separate countdown or session-elapsed timer
- A collapsed-by-default Campaign tools disclosure with setup, cozy-heist, scoring, and Urge controls; random tables are hidden in Streamlined Mode
- Quick placement for campaign goblins, the selected adventurer, custom creatures, and PDF villagers, Bodacious, cats, and mastiffs on any map
- Automatic appearance, mannerism, quote, and secret notes for newly placed NPCs and creatures
- Santa quick placement inside building interiors only; the town-map button is disabled with an explanation

## DM layout and campaign deck

The DM workspace is organized into four responsive regions rather than a narrow sidebar:

1. **Map row** — Locations, the map/table, and the selected creature, roster, and placement controls.
2. **Location workbench** — Entry & unlocking beside Location world directly under the map on wide screens, stacking on smaller screens.
3. **Campaign deck** — full-width **Adventure quarters**, **Adventurer Pursuit**, and **Environmental Heat** panels.
4. **Optional tools** — a collapsed **Campaign tools** disclosure containing setup, the cozy heist, scoring, and Goblin Urge. Full Mode also includes random tables. Open its summary to use the larger two-column layout and 13px rule text.

Every main module heading has a short DM-facing guide explaining what to do at the table: choose locations, move and inspect creatures, resolve entry, read rooms, run the quarter, adjust Pursuit, award Heat scale, or narrate an Urge. Optional campaign subsections have the same concise guidance.

Player view and watch-only Extended Display Mode hide every DM-only region. Campaign tools are closed by default; quarter clocks remain active, Full Mode also advances the Goblin Urge schedule, and Streamlined Mode leaves Urges manual. The separate real-time-pressure countdown and session-elapsed timer remain removed.

### Adventure quarters

The four consecutive 30-minute quarters divide the two-hour adventure. Each transition rolls a new d4 weather condition, unlocks the next Heat level, and resets the DM-adjusted Heat scale to 0. The DM can clearly read and re-roll weather, restart the current quarter timer, or reset all quarters after confirmation.

| Quarter | Time | Heat 1 scale | Heat 2 scale | Heat 3 scale | Purpose |
| --- | --- | --- | --- | --- | --- |
| 1 | 0–30 min | 9 | — | — | Initial suspicion |
| 2 | 30–60 min | 6 if not already active | 9 | — | Town mobilisation |
| 3 | 60–90 min | 3 | 6 | 9 | Full environmental chaos |
| 4 | 90–120 min | 2 | 4 | 6 | Adventurer pursuit |

Unlocking a level only makes it eligible. The DM awards scale with the Heat panel’s ±1 controls; reaching the listed value automatically triggers every eligible level not already active, including multiple catch-up levels at once. The previous quarter’s scale does not carry over or cause retroactive triggers. Lowering the scale does not reverse conditions that have already triggered.

### Adventurer Pursuit

Pursuit starts at 2. The panel shows the selected adventurer’s base threshold and the lower Quarter 4 threshold without auto-alerting the adventurer. Its in-panel PDF reference lists increases every 30 real-world minutes, after combat, when a noticing villager alerts the adventurer, and after failed outdoor group stealth; the DM applies these with the manual ±1 controls. It falls when tracks are covered with Survival, after 10 real-world minutes indoors unnoticed, and when the goblins split into separately tracked groups. At 0 the trail is lost until renewed attention. Removing the separate countdown does not change these tabletop rules or the manual Pursuit controls.

The final chase always uses the town map and preserves every triggered Heat condition. The panel includes confrontation adjustments, thrown-item and group-Stealth chase guidance, adventurer placement, and the selected adventurer’s full special mechanics. It does not replace those mechanics with the Heat system.

### Environmental Heat

Triggered Heat is persistent and cumulative: Heat 2 retains Heat 1, and Heat 3 retains both earlier levels. The scale itself resets each quarter and is separate from that persistent environmental state. The panel shows the current score, DM adjustment controls, live quarterly thresholds, all conditions, interactions, improvised loot, and logs. Conditions create opportunities—stealing spud guns, hiding behind barricades, riding reindeer, or using fireworks as distractions—rather than merely adding penalties.

Each level also transforms the town artwork rather than only adding a label. Heat 1 adds glowing Christmas lights, watching windows, dogs, and snowball fights. Heat 2 adds spud guns, floodlight beams, barricades, tripwires, patrols, and snow forts. Heat 3 adds potato artillery, searchlight beams, heavy barricades, reindeer, fireworks and smoke, and crowds. Every condition appears at all of its defined map positions, while the existing markers remain clickable for improvisation. DM artwork renders above fog so you can run the encounter; player artwork renders beneath fog so hidden squares stay hidden.

## Nonlethal combat and improvised weapons

All combat is nonlethal. These weapon categories are **app-defined table aids, not PDF stats**. They keep object combat quick and consistent:

1. Roll **d20 + the category’s fixed attack bonus** against the target’s AC. Do not add Strength, Dexterity, or another ability modifier.
2. Roll the listed damage as **nonlethal damage**. Existing special abilities still apply, but they cannot make the VTT’s HP rules lethal.
3. At **0 HP**, the creature is out of the fight, never dead. No outcome is automatic: the DM chooses **K/O or fled** for any creature, including NPCs, using the selected-dashboard or right-click buttons.
4. Healing above 0 HP clears the outcome. A fled token remains on the map until the DM narrates its escape and moves or removes it.
5. To run an attack, select the attacker on the DM dashboard or right-click its token. Type the object the player names, choose its category and a target, then select **Roll attack d20**. The app compares the fixed attack bonus with target AC, rolls the category’s damage dice on a hit, shows the calculation, and applies nonlethal HP loss. Misses and zero-damage results do not write campaign state; restraint and other narrative effects remain DM-adjudicated.

| Category | Object examples | Attack | Damage | Range and effect |
| --- | --- | --- | --- | --- |
| Soft or food | Pillows, stuffed toys, apples, carrots, snowballs | d20 + 2 vs AC | 1d2 nonlethal | 5 ft melee or 20 ft thrown; thrown food can distract |
| Light improvised | Tankards, mugs, books, bottles, wooden spoons and toys | d20 + 3 vs AC | 1d4 nonlethal | 5 ft melee or 20 ft thrown |
| Heavy improvised | Frying pans, pots, rolling pins, firewood, chair legs | d20 + 3 vs AC | 1d6 nonlethal | 5 ft melee; describe a loud clang or crash |
| Rope or restraint | Rope, belts, scarves, straps, harnesses | d20 + 2 vs AC | No HP damage | 5 ft melee or 20 ft thrown; on a hit, restrained until a DC 10 Strength or Dexterity escape check |
| Natural or unarmed | Fists, claws, bites, headbutts, hooves | d20 + 3 vs AC | 1d4 nonlethal | 5 ft melee |
| Manufactured melee | Scimitars, clubs, quarterstaffs, shortswords | d20 + 4 vs AC | 1d6 nonlethal | 5 ft melee |
| Manufactured ranged | Light crossbows with blunted bolts and other PDF ranged weapons | d20 + 4 vs AC | 1d8 nonlethal | 80/320 ft; apply loading where relevant |

Every initial and generated villager receives a deterministic weapon such as a frying pan, pillow, rope, apple, tankard, rolling pin, wooden spoon, scimitar, blunted light crossbow, or firewood. Other creatures receive template-appropriate natural or manufactured weapons, with unarmed as the fallback. Right-clicking a token shows its exact object, category, attack, damage, range, and effect beside the HP scale. **Quick start → Nonlethal weapon guide** contains the same category table, generated from the shared data rather than duplicated stats.

## Location workbench and worldbuilding

The workbench contains two DM-only areas. Player view and watch-only Extended Display Mode hide both.

### Entry & unlocking

Use the **Below-map location** selector in the workbench to inspect any building without leaving the town map:

1. Select **Generate DC(s)**. This uses the existing Chapter 2 defense formula and also generates residents and any separate tavern-room defenses.
2. Select the goblin rolling at the table and the external door or room target. The goblin’s entry modifier is shown in the selector.
3. Enter the physical d20 result from 1–20 and select **Record roll**.

The app adds the goblin’s existing entry modifier and compares the total with DC. Meeting or beating DC succeeds. A successful room roll unlocks and opens that room automatically. Read-only status pills summarize every external and room lock, DC, and open door.

The map’s existing click-to-attempt entry path remains available. The workbench form is the streamlined workflow when using physical dice.

### Location world & NPCs

Every building starts with deterministic, AI-authored DM content rather than an empty generation workflow. The default **Clean prose view** is organized for reading aloud and running the location; **Edit text** is available in Full Mode and reveals the existing description, object, trap, and NPC-note fields without changing the underlying content structure. Streamlined Mode keeps the clean reference and DM trap overlays while hiding advanced editing.

- A vivid read-aloud overview plus separate prose for the main space and every side room, including all six inn areas
- Room-by-room lists of packed, location-appropriate clutter and furniture, with visible details and optional chaos notes grouped beneath the room prose
- A separate cozy list giving the exact furniture, room, and grid square for every known cozy
- A separate booby-trap list with explicit triggers, effects, and improvisation notes
- Compact NPC cards with HP, AC, speed, stealth, sleep state, square, room, abilities, and prepopulated appearance, mannerism, quote, and secret notes

Cozy entries labeled **Chapter 2 baseline content** identify PDF-backed items; every precise furniture, room, and square placement is separately labeled **App-defined exact placement** so invented coordinates are not mistaken for canonical PDF content. **Generate special cozy** rolls once per location using its base Chapter 2 chance and the Appendix A special-cozy table. The button records both success and failure: a failed roll explicitly says **No special cozy this time**. A found item shows its exact location and can be collected into the shared campaign inventory.

Sleeping residents have a **Roll wake check · DC …** button and DM-controlled wake actions directly on their world cards. No goblin is selected: the app rolls d20 + 6 against the location DC of 10 + residents. Across typical rooms with 1–6 residents, 39 of 120 possible rolls fail, a 32.5% failure rate. These actions work while the DM is inspecting a building from town, without changing the current map. A failed or successful check is recorded but never wakes a resident automatically. Town creature cards are informational and do not offer invalid resident-wake checks.

Existing text remains editable, but there are no custom-add, generate-and-append, or remove controls for clutter or traps. Executable chaos hooks and the former advanced location-rules panel have been removed; these prompts are DM narrative aids, not automated rules. Newly invented placement and prose are **app-defined DM aids, not PDF rules**.

Each trap card names its **T1** or **T2** zone and exact grid columns and rows. The corresponding DM-map outline covers **at most 2 × 2 grid squares** and remains visible in both view modes. Legacy 4 × 4 overlays are centered and clamped without moving tokens or deleting notes. Outlines are hidden in player view and watch-only displays, and movement never triggers a trap automatically; the DM runs the interaction at the table.

### Reset and roster

**Reset everything** in the top bar asks for confirmation, then restores maps, tokens, HP, doors, fog, locks, campaign progress, quarter clocks, magic, world text, and NPC notes to the prepopulated initial baseline. New games and this reset start with Sweet Baboo, Peepers, Stubtoe, and Chunkz, three outdoor non-player tokens, and initial indoor humans asleep on beds. Existing version 9 saves are not automatically migrated or reset, so their current tokens, positions, and sleep states remain intact. The Creatures roster uses compact 26px icons, non-shrinking rows, a contained scrollbar, and a maximum height so long rosters remain usable on a laptop.

## Chapter 2 locations, locks, and cozies

The DM generates a location when the goblins first interact with it. Generation is persistent and places the resulting resident tokens on the correct map without removing custom creatures. Generated sleeping villagers use open bed squares and avoid occupied cells, doors, exits, and household-magic squares. Explicit PDF awake exceptions remain awake. External and room locks have **Unresolved**, **Locked**, and **Unlocked** states. Entry rolls use d20 + the selected goblin’s entry modifier, or the first goblin when none is selected. Locking or resetting a room closes its door and restores its fog.

| Location | Chapter 2 defenses and residents | Cozy discovery |
| --- | --- | --- |
| Hooting Owlbear Inn | Defense 2d10 + 2; external doors always unlocked. Every tavern room rolls a separate 2d10 + 2 defense and is unlocked below 10. Barman + 2d4 taproom patrons + 1d4 occupied guest rooms. While pursuit is 0, the adventurer is in the taproom. | 50%; 75% when food related |
| General Store | Defense 1d12 + 10. Entry remains unresolved until an attempt. This, That, and It are exactly three CN cats. The sled carries four goblins and moves 40 ft/round over snow. | 50% |
| Stable | Defense 2d8; unlocked below 10. Either defense die showing 1 adds a stable hand and bright lighting, otherwise the stable is dark. Bodacious + guard mastiff + 2d4 horses/mules + any late stable hand. An odd animal total means Bodacious is awake. | 10%; 75% when animal related |
| Houses | Defense 2d10 + 2; unlocked below 10. Either defense die showing 1 wakes all residents. Roll 1d6 residents. | 25% |

Stealth-related DC is 10 + the location’s resident count. Generated baseline inventory includes drinks, kitchen supplies, bedding, and the stuffed owlbear at the inn; adventuring gear, winter gear, and the sled at the store; animal supplies and Bodacious’s warm blanket at the stable; and one blanket per two residents plus one pillow per resident in houses.

The PDF supplies the discovery chances and category boosts. The simplified world module’s **Generate special cozy** action uses the location’s base chance and the Appendix A d20 table once per location, and only rolls when the DM selects the button. Exact furniture, room, and square placements are always app-defined, including placements for PDF-backed cozy content. The ordinary-cozy and shopping-list tables remain **app-defined DM aids**, not additional PDF rules. A successful discovery can be collected into the shared campaign inventory; duplicate ordinary cozies are preserved, and collecting a shopping-list item checks it off.

## Interiors, residents, and household magic

Each building has one ordinary-looking furniture square containing a magic household item. Players see no marker while it is hidden. Moving a goblin onto that square marks the item as found and immediately opens a **You found …** dialog with its name and chaotic possibility. The dialog has only a Continue action: there is no take, use, inventory, pursuit, or run-wild automation. The DM and players improvise the interaction in real life. Clicking the found marker reopens the description.

Found items persist across quarter transitions. Reset quarters makes them hidden again, and Reset everything restores the complete initial baseline.

Residents never wake because of movement or proximity. The DM uses **Roll wake check · DC …** beside a sleeping resident in **Location world**; no goblin or actor is selected. The app rolls d20 + 6 against the location DC of 10 + residents, even while the DM is inspecting the building from another map. In typical 1–6-resident rooms, 39 of 120 possible rolls fail (32.5%). The result is recorded, but the resident stays asleep until the DM explicitly wakes them. Initial and generated sleeping villagers occupy open bed squares. Defense-die awakenings, Barman and taproom patrons, and a late stable hand remain intentional PDF-driven awake exceptions, and the DM can change sleep directly. Right-clicking a visible token opens its exact weapon and attack stats, combat stat block, and 20-segment HP scale. DM nonlethal damage, healing, K/O or fled outcome, and sleep controls there update the same token shown on the map, roster, and main dashboard.

## Heat interactions

Triggered conditions remain active for the rest of the adventure. Heat 2 includes Heat 1, and Heat 3 includes both earlier levels. Town markers let players improvise once per condition per quarter:

- Borrow Christmas lights, join snowball fights, or distract dogs
- Steal spud guns, redirect floodlights, hide behind barricades, or misdirect patrols
- Steal potato artillery, ride reindeer, use fireworks as a distraction, or blend into crowds

Loot and distraction effects are recorded in the DM panel. Distractions can reduce pursuit; cover and other improvisations create table-friendly opportunities without replacing existing rules.

## Controls

| Action | Control |
| --- | --- |
| Open the one-page DM guide | Use Quick start in the top bar |
| Look up an improvised weapon | Open Quick start → Nonlethal weapon guide, or right-click the creature carrying it |
| Edit a weapon and roll an attack | Select the attacker on the DM dashboard or right-click it, enter the weapon name, choose category and target, then Roll attack d20 |
| Switch Streamlined or Full Mode | Use Mode: Streamlined / Mode: Full; campaign state and scoring do not change |
| Choose streamlined or PDF scoring | Use Scoring rule in Campaign tools → Cozy heist |
| Begin or transition a quarter | Use Begin/Advance Quarter in Adventure quarters; transitions also occur automatically |
| Re-roll weather | Use Re-roll weather d4; the timer, Heat, and pursuit do not change |
| Restart or reset quarters | Use Restart Qn timer for the current 30 minutes, or Reset quarters for a confirmed return to Quarter 1 |
| Award or correct Heat scale | Use ±1 in Town Heat; eligible levels trigger automatically at the current quarter’s scale threshold |
| Interact with the environment | Click a triggered town marker or its DM-panel interaction button |
| Select a creature | Click its map token or DM roster row; scroll the compact Creatures list as needed |
| Open a combat stat block, weapon stats, and HP scale | Right-click a visible map token or DM roster row |
| Modify HP or sleep | Use −5/−1 for nonlethal damage and +1/+5 for healing in the stat block, or the main DM dashboard; the 20-segment scale and every token view update together |
| Record a nonlethal 0-HP outcome | At 0 HP, choose K/O or Fled on the selected dashboard or in the right-click stat block; every creature uses DM discretion and healing clears the outcome |
| Roll a resident wake check | Use Roll wake check · DC … beside a sleeping resident in Location world; no goblin is selected |
| Wake or put a resident to sleep | Use the DM sleep toggle; movement and wake-check results never wake residents automatically |
| Move a creature | Select it, then click an open square; arrow keys also work |
| Reveal town fog | Move a goblin; surrounding squares are revealed automatically |
| Inspect another location without leaving town | Use Below-map location in Entry & unlocking or Location world |
| Generate a Chapter 2 location | Select the building and use Generate DC(s) in Entry & unlocking |
| Record a physical entry roll | Choose goblin and target, enter the real-life d20 result, then Record roll |
| Enter or leave a building | Click its town marker or interior exit marker; the existing locked-portal click path still attempts entry |
| Open or close a room | Click an unlocked closed door; locked and unresolved rooms stay closed |
| Determine and collect cozies | Use Generate special cozy in Location world, read the exact result or no-find message, then Collect a found item |
| Edit a location’s prepopulated world | In Full Mode, click Edit text in Location world, change existing description, object, trap, or NPC-note fields, then Done editing |
| Read a DM-only trap zone | Match T1 or T2 on the DM map to its world card; overlays cover at most 2 × 2 grid squares in both view modes |
| Discover household magic | Move a goblin onto its hidden furniture square; the You found … popup opens automatically |
| Reread or preview household magic | Click the found marker or use Reread / DM preview in Location world |
| Reset the whole campaign | Use Reset everything in the top bar and confirm |
| Preview player view | Press V or use the header toggle; press V or Escape to return |
| Open a second screen | Use Extended display in the header, then move the new window to the other monitor |
| Draw an optional Urge | In Streamlined Mode, use Draw urge d6 only when a scene needs a prompt; no timer or penalty applies |
| Satisfy an Urge | In Full Mode, use Satisfy urge in the Goblin Urge panel to reset its penalty |
| Place a goblin, villager, or PDF creature | Open Place goblins, villagers & creatures in the DM panel |
| Place Santa | Use the same picker inside a building; Santa cannot be placed on the town map |
| Place the adventurer | Choose an adventurer in Adventurer Pursuit, then Place on this map |
| Resolve the final chase | Use Resolve confrontation in Adventurer Pursuit after the town pursuit begins |

The small DM button in the corner provides a touch-friendly way to leave the local player preview. Player view otherwise contains only the map and temporary status messages. The button is hidden in watch-only Extended Display Mode.

## Watch-only extended display

Use this mode when one computer has two screens and the second screen is only for players to watch:

1. Keep one DM tab open on the main screen.
2. Click **Extended display** in the DM header and allow the pop-up if the browser asks.
3. Drag the new browser window to the extended monitor. Press F11 if you want it full-screen; the browser cannot choose the monitor automatically.
4. Continue running the campaign in the DM tab. The display tab follows the current player-visible map, fog, tokens, doors, weather, Heat, and found household magic live.

The display opens at `?display=player` and is strictly read-only. It cannot move creatures, open doors, trigger interactions, change HP or combat outcomes, change maps, views, scoring, or DM complexity, advance campaign timers, or write campaign saves or view preferences. DM-only trap outlines are not rendered. Quarter advancement and the Full Mode Urge schedule remain in the DM tab. Close the display tab to stop the second screen.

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

Version 9 game state is stored under `goblin-heist-vtt:v9` in browser local storage. The independent view preference uses `goblin-heist-vtt:view-mode`: new games default to Streamlined, while existing saves default to Full until the DM changes it. Scoring is saved separately inside campaign state as `cozy.scoringMode`; older saves without that field retain PDF scoring. Extended Display Mode publishes revisioned snapshots under `goblin-heist-vtt:display-sync`; watch-only tabs read these snapshots but never write campaign saves, display snapshots, or view preferences. Versions 1–8 are migrated sequentially where possible, restoring built-in resident/ambient roles and adding Chapter 2, prepopulated world, trap-area, and NPC-note fields without discarding custom tokens, nonempty DM writing, or campaign progress. Version 9 removes obsolete executable-hook state and gives previously discovered cozies deterministic exact locations. Missing prompts are added without duplicating existing prompt names. Legacy revealed/taken/used magic states migrate to the simpler found state. Loading a save preserves its current tokens, positions, HP, notes, and sleep states; missing weapon assignments are added without resetting those values, and 0-HP outcomes remain unchosen until the DM selects K/O or fled. Historical wake checks drop obsolete goblin actor labels without changing their numeric results. The new four-goblin starting lineup applies only to new games and **Reset everything**. Normalization discards the obsolete session-elapsed and countdown fields from older saves without resetting their maps, tokens, or campaign progress.

Obsolete shopkeeper, Whisker, and fixed-family placements that contradict Chapter 2 are removed during migration. Town tokens and fog are scaled to the 30 × 20 grid without leaving gaps in fully hidden maps. Found magic, generated defenses and residents, room locks, physical and automatic entry checks, stealth checks, cozy discovery and exact locations, inventory, world descriptions, contents, trap areas centered and clamped to at most 2 × 2 without changing tokens or notes, NPC notes, weapon assignments, nonlethal combat outcomes, pursuit, the current quarter’s Heat scale, and interaction logs persist in the save. Quarter transitions reset the scale without clearing triggered conditions. Reset quarters clears transient quarter, weather, Heat, pursuit, Urge, household magic, and improvised-loot state while preserving maps and cozy/location progress. Reset everything restores the current prepopulated Little Humbleton setup, including the four initial goblins, three outdoor non-player tokens, and sleeping initial residents on beds.

This is a local tabletop prototype, not a networked Owlbear Rodeo replacement. Player view and watch-only mode are not security boundaries. Extended Display Mode is the single same-browser, same-computer exception to the local-only scope. Real-time shared sessions across devices, authenticated DM/player permissions, remote map uploads, and remotely synchronized timers require a backend.

## Project structure

- `src/data.js` — PDF characters, the four-goblin starting lineup, nonlethal weapon categories and deterministic assignments, weather, Heat conditions and quarterly trigger thresholds, Urges, grids, maps, beds, portals, doors, location rules, NPC prompts, room prose, exact cozy placements, and deterministic world/trap content
- `src/model.js` — pure movement, vision, quarters, Heat, pursuit, Urges, physical entry checks, generic wake checks, weapon assignment, attack and damage rolls, discretionary nonlethal HP outcomes, bed placement, prepopulated worlds, cozy placement and scoring options, centered 2 × 2 trap normalization, save migration, and quarter/Urge scheduling
- `src/room-images.js` — gritty interior artwork with worn floorboards, stained plaster, dark furniture, cozy storage, windows, and household-item furniture aligned to map coordinates
- `src/app.js` — SVG rendering, Streamlined and Full display modes, one-page Quick Start, DM-facing module guidance, manual Streamlined Urges, responsive map/tools/workbench regions, dedicated Quarter/Pursuit/Heat deck, condition-specific town Heat artwork, combat stat blocks with editable weapons, target-based attack rolls, segmented HP scales and discretionary nonlethal outcomes, the collapsible weapon guide, DM-only 2 × 2 trap zones, simplified entry and world panels, found dialogs, compact roster, and browser interactions
- `src/display-sync.js` — revisioned same-browser display publishing, requests, and storage fallback
- `assets/maps/` — supplied Little Humbleton town artwork
- `tests/model.test.js` — Node test suite for campaign rules, Heat-scale thresholds and resets, generic wake-check odds, weapon categories and villager assignments, attack/damage calculations, discretionary nonlethal outcomes, starting lineup, bed placement, room prose, exact cozy locations, content, trap areas, migrations, and map data
- `tests/display-sync.test.js` — fake-browser Streamlined/Full defaults and switching, manual Urges, independent scoring, Quick Start, editable dashboard attack rolls, weapon stats and discretionary nonlethal combat outcomes, combat HP scales, condition-specific Heat artwork and fog order, 2 × 2 trap visibility, prose/editing, cozy-generation, off-map NPC, physical-roll, found-popup, reset, display synchronization, and watch-only regression tests
- `scripts/` — loopback development server, syntax checks, and static build
