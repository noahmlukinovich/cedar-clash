# Cedarville Clash 🐝

An affectionate, joke-heavy parody of Cedarville University in the style of the mobile base-builder / raid genre. Build up campus, train students and profs, and raid (entirely fictional) rival schools.

> Unofficial fan parody. Not affiliated with or endorsed by Cedarville University or any game studio. All art is drawn procedurally in code; no third-party game assets, logos, or fonts are used.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173 (offline mode unless the game server is running)
npm run dev:server # game server for online mode, on 127.0.0.1:8787 (Vite proxies /api to it)
npm test           # raid replay determinism, game rules, base generator, saves, server end-to-end
npm run test:mobile # phone/tablet layout, touch and lifecycle checks (Playwright)
npm run build      # type-check, build the game into dist/ and the server into server-dist/
```

To try online mode locally, create an invite code first:

```bash
npm run build:server && DB_PATH=./data/dev.db npm run admin -- invite 5
```

Plays in a desktop browser with mouse and keyboard (1280×800 and up) and on phones and tablets in landscape with touch: pinch to zoom, drag to pan, long-press to move buildings. It can be added to the home screen to run full screen (Settings → Add to Home Screen). To try it on your phone, run `npm run dev -- --host` and open the address it prints on the same Wi-Fi. Requires Node 22.13 or newer.

**Single-player build:** `npm run build` produces a static `dist/` that runs in offline mode on any static host. (The old GitHub Pages workflow was removed; the game is served by the multiplayer server below.)

**Multiplayer server:** see [`deploy/README.md`](deploy/README.md) for setting up a droplet. The droplet deploys new commits on `main` by itself within about 5 minutes, once they pass the tests.

## Online multiplayer

When the page is served with the game server behind it, players log in (invite-only) and their campus lives on the server. **Find a Rival** first shows all available real campuses at your DMC. After that, scouting alternates another eligible real campus with a computer-generated campus matched to your trophies. Real opponents can be at most two DMC levels lower than you, with no upper limit; if none are available, a computer campus fills the slot. Shields, active-raid locks and the one-hour repeat-scout exclusion still apply.

- **Raids are verified by the server.** The raid simulation is deterministic: a fixed 30 Hz timestep and a seeded RNG, with no `Math.random`, `cos` or `sin` in gameplay code. The browser sends only *what you deployed, where, and on which tick*. The server replays that against the same setup and decides the stars, loot and trophies. If the browser's raid and the server's replay ever disagree, the server's result counts and the results screen says so.
- **The server runs the economy.** Every village action (build, upgrade, collect, train…) goes through `applyAction` (`src/game/actions.ts`). The browser applies it immediately, and the server applies the same code to its copy, which is the one that counts. Action batches carry sequence numbers, so a retried request never applies twice.
- **Defending.** While you're offline, others can raid a snapshot of your campus. You lose the loot they take: 35% of stored Tuition and Coffee, plus some of what's waiting in collectors. You get a popup next time you play. A raid with 40% or more destruction gives you a 6-hour shield (12 hours for 3 stars). Attacking a real player drops your own shield.
- **Visiting.** The **Visit** button on the Leaderboard (and on the "you were raided" popup) opens another player's campus to look around. It is read-only, shows only the layout and building levels, and leaves out hidden traps.
- **Replays.** The server keeps each raid's setup and moves, so the **Raid Log** (🎬) can play back your last 20 raids and the raids on your campus, with pause and 1×/2×/4× speed. Only a raid's attacker and defender can fetch it. A replay re-runs the simulation, so one recorded before a balance change may play out differently; the replay says so when it does. Offline, the results screen can replay the raid you just finished.
- **Revenge.** A raid on you can be answered once from the raided popup or the Raid Log: a free attack on the raider's current campus, skipping matchmaking. It respects their shield, the one-attacker-at-a-time lock and the same two-DMC lower limit, and it stays available until you actually raid that player again (a raid called off before deploying doesn't count).
- **Abandoned raids** are settled automatically with the moves the server already received. Closing the tab mid-raid doesn't undo it.
- **Security:**
  - Passwords are hashed with scrypt.
  - Sessions are random tokens in `HttpOnly; Secure; SameSite=Strict` cookies, and only hashes of the tokens are stored.
  - POST requests need a custom header, a JSON body, and a same-origin `Origin`.
  - Logins, sign-ups and requests are rate-limited. Requests are limited per account (240 a minute), with a much larger per-IP ceiling, so players sharing campus Wi-Fi don't throttle each other.
  - Campus names are restricted to a safe character set and escaped wherever they're displayed.
- **Known limits:**
  - The browser knows a raid's random seed, so a determined cheater could rehearse a raid offline before playing it. This is fine for friends; a public game would need more.
  - Different browsers' JavaScript engines can occasionally disagree in the last decimal place of a calculation, which could nudge a raid's result. The server's result always wins.

## How to play

1. **Collect** Tuition (Admissions Office) and Coffee (Coffee Cart) by clicking the bubbles over them, or use the green "collect all" button.
2. **Build and upgrade** from the **Shop**. Each job ties up a Facilities Crew builder; build more sheds for more builders. Click the **Facilities Crew** counter for a list of every upgrade you can do right now (its badge shows how many). The **DMC** level (1 to 8) caps everything else.
3. **Train** troops in the **Army** menu. Residence halls set your army capacity, and you can train a second, reserve army ahead of time: its troops wait in the queue once trained and move into the halls as soon as a raid frees up room. Click a troop to recruit one, or hold to keep recruiting; click a tile in the queue to cancel one for a full refund.
4. **Attack!** Explore **Campus Campaign**: ten fixed single-player campuses, starting with the hand-built *Rival State U*. One star unlocks the next campus; replays improve best stars (30 total) and collect the remaining finite Tuition/Coffee pool. Campaign raids use your own army and do not affect trophies. Star achievements award 15/40/70/150/300 Chapel Credits at 3/9/18/24/30 stars, once each (storage caps apply). Multiplayer **Find a Rival** unlocks after the first campus and matches opponents to trophies.
5. Play the **Daily Challenge** (Attack or Chapel menu) for Chapel Credits and the loot from your first successful clear: a fixed campus, a lent army, and one objective per day.
6. Unlock the **Library** (research), **The Hive**, the **Chemistry Lab** (spells), and the heroes **The Bible Prof** and **The President** as the DMC levels up.

### Controls

| Village | Raid |
|---|---|
| Drag / WASD / arrows: pan | Click a card, then click or hold on grass outside the white zone to deploy |
| Mouse wheel or `+`/`-`: zoom | `1`–`9`: select a card |
| Click: select or collect | Click a deployed hero's card (or press `Space`): hero ability |
| Drag a selected building: move it | Drag on a building or blocked area: pan |
| `Esc`: cancel / deselect, `Del`: remove decor | **End Raid** gives up (free if nothing was deployed) |
| `` ` ``: cycle debug speed (1x / 10x / 60x) | |

The **⚙ Settings** panel has debug tools: speed toggle, free resources, finish all timers, trigger any event, copy/reset save.

## Features

- **Isometric canvas renderer** with procedurally drawn buildings, troops, trees, and particles, with a distinct look for every building level (wood → brick → stone trim → cupola and gold → banners and finials) and gear that grows with each troop's research level: thick outlines, squash-and-stretch, confetti, screen shake, and Web Audio synthesized sound effects. There are no image or audio files.
- **Economy**: three resources (Tuition / Coffee / Chapel Credits), collectors, storage caps, builder-limited upgrade timers, DMC gating, and instant-finish with Chapel Credits.
- **Matchmaking**: your trophies imply the DMC level the ladder expects (one level per 350 trophies). Trophies ahead of your campus bring bigger, better-built computer rivals that pay more trophies and loot; trophies behind bring softer ones. The raid screen shows the rival's layout, a difficulty label and the trophies at stake (`src/raid/matchmaking.ts`).
- **Rival layouts**: six generated campus shapes (`src/raid/basegen.ts`): Gated Community (one ring), Departmental Silos (walled cells), Commuter Sprawl (defenses fenced individually), Lakefront Property (lakes guard one flank), Back-Corner Campus (DMC tucked in a corner) and Endowment Vault (DMC outside as bait, loot inside).
- **Daily Challenge**: one seeded raid per UTC day, identical for every player at the same DMC level. The army is lent, trophies never change, and retries are free. Meeting the day's objective (2 stars, 70% destruction, the DMC inside 75 seconds, every defense down, a quarter of the army standing, or 60% of the loot) pays Chapel Credits and the Tuition/Coffee looted on the first successful clear once a day (`src/game/daily.ts`). Full storage consumes that clear’s reward; practice runs cannot earn it later. Online, the server builds the setup and judges the replay like any other raid.
- **Raids**: A* pathfinding on the grid, where walls are breakable high-cost tiles. Targeting AI per troop type, projectiles, building loot, 0–3 stars (50% / DMC destroyed / 100%), a 3-minute timer, and trophies with a league ladder.
- **Defenses**: RA Tower (rapid write-ups), Campus Safety Cart (parking tickets), Cedar Sprayer (40% slow, charged 2s freeze), Bible Prof Tower (prayer splash that targets the densest clump and blesses walls at Lv3+), Stinger Statue (ramping smite beam, or several flat beams in Multi mode), Chuck's Casserole Catapult (lobbed splash from up to 12 tiles that knocks raiders back, with a 4-tile blind spot), Dean's Office (DMC 8: a summons that jumps from raider to raider, weaker each jump), Yellow Jacket Nest (hidden swarm trap), Fire Alarm (hidden DMC 7 trap that files raiders out and holds them outside for a few seconds), The Hive (student-section fans), brick walls, Parking Gate Arms (DMC 8 wall tiles that swing once at the first raider), and Cedar Lake (blocks pathing).
- **Troops**: Freshman (gets lost), Engineering Major (10x wall damage), Nursing Student (healer), Theology Major (buff aura), Athlete (targets defenses). Business Major (targets storages, bonus loot), Music Major (ranged, every fourth hit doubles), Cross Country Runner (goes over walls and the lake, momentum), RA (tank that draws tower fire and sets off traps early), GO Team (a Global Outreach van that unloads five short-lived team members), The Rock (a huge, slow, painted boulder that goes for defenses, can't be knocked back, and crashes onto nearby buildings and breaks into two Pebbles when destroyed), Senior (DMC 7: a tough, slow troop whose damage and speed grow with the raid clock, up to +80% and +50% two minutes in), Thesis Defender (DMC 8: a huge, slow grad student with a 400-page thesis whose hits on the same building stack +15% each, up to +60%). **Heroes**: The Bible Prof (a crossbow that fires the Hebrew alphabet, every fifth letter for double damage; *Pop Quiz* stun) and The President (*Convocation* rally).
- **Spells**: All-Nighter (rage), Snow Day (freeze defenses and Parking Gate Arms), Chapel Announcement (ignore traps), Syllabus Week (DMC 8: heals your troops in the zone).
- **Events**: Ring by Spring (pair-up buff, ring on the HUD, always on in real-world spring), Ohio wind (mid-raid push), Finals Week, campus construction fencing, Elephant Run (a limited-time freshmen conga-line raid mode), Campus Safety ticketing idle troops, "waiting in line at Chuck's…" training delays, and daily Chapel attendance (with a stern popup if you skip).
- **Achievements** such as *Dean's List*, *Academic Probation*, and *Walked Across the Lake Bridge*. Each unlock rule is one row in `src/game/achievements.ts`; game code only records what happened with `bump(state, 'stat')`.
- **Campaign compatibility**: save schema 7 records per-campus best stars and claimed loot. Previous Rival State U winners retain multiplayer access and receive one conservative tutorial star, with the original tutorial loot marked collected. Raid protocol 5 prevents older clients from settling campaign raids without the new progress rules.
- **Saves**: `localStorage` with a versioned schema and step-by-step migrations (`src/game/save.ts`), offline progress, autosave, and export/import/reset. Every field is validated on load (on the server too). Each session keeps a backup of the save it loaded; an unreadable save is set aside rather than overwritten, and the backup is restored.
- **Updates**: each build gets an id, which is baked into the bundle and published as `version.json`. Open tabs check it every 3 minutes and on refocus, and show a "new version — reload" bar. A tab running an older build than the one that last saved stops autosaving and asks the player to reload, so it can never overwrite newer progress.

## Project layout

```
src/
  config/     # ALL balancing data: buildings, troops, spells, balance knobs, humor text
  core/       # iso math, camera, RNG, particles, Web Audio synth, event bus
  game/       # state, save/migration, economy, army/research/heroes, events & chapel
  render/     # procedural drawing primitives, building + unit sprites, world/ground
  village/    # village scene: placement, moving, selection, collection; read-only scene for visiting another campus
  raid/       # base generator, matchmaking, A* pathfinding, raid simulation, deterministic raid engine,
              # raid outcome rules, raid scene + HUD
  net/        # online client: login screen, API calls, state sync, shared protocol types
  ui/         # DOM HUD, modals, icons, thumbnails
server/       # game server (Node + built-in SQLite): accounts, sync, matchmaking, raid replay
deploy/       # droplet setup: cloud-init, setup.sh, systemd unit, Caddyfile, push/invite scripts
test/         # vitest: replay determinism, sim rules, base generator, matchmaking, daily challenge,
              # achievements, saves, server end-to-end
```

Code shared by the browser and the server (`config/`, `core/rng`, `core/bus`, `game/`, `raid/basegen`, `raid/matchmaking`, `raid/engine`, `raid/sim`, `raid/outcome`) must not touch the DOM.

### Balancing

Everything numeric lives in typed tables under `src/config/`:

- `buildings.ts`: per-level cost, time, HP, production, capacity, defense stats, and per-DMC count limits
- `troops.ts`: per-level HP, DPS, training cost, and research cost/time (plus heroes)
- `spells.ts`, `balance.ts`: spell stats and global knobs (raid time, loot %, chapel rewards, event odds)

### Announcing an update

Add an entry at the top of `src/config/changelog.ts` with the next `v` number. Players see the **What's New** popup once, the first time they load a build with a newer entry than their browser has shown, and can reread the list from **⚙ Settings**. Brand-new players don't get the popup.

### Adding jokes

All flavor text lives in `src/config/humor.ts` (loading tips, rival names, league names, win/lose lines, chapel messages, Campus Safety tickets, achievements). Building and troop descriptions are in their config files. Add your own inside jokes there.
