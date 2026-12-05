import { campaignUnlocked } from '../src/game/campaign';
import { CAMPAIGN_MISSIONS } from '../src/config/campaign';
// Server-side game rules: advancing time, applying actions, matchmaking, and settling raids
// by replaying them. All of this is synchronous, so requests can't interleave mid-update.
import { randomBytes, randomInt } from 'node:crypto';
import { LOOT_FRACTION, SCOUT_COST_PER_DMC } from '../src/config/balance';
import { BUILDINGS } from '../src/config/buildings';
import { bus } from '../src/core/bus';
import { type Action, applyAction } from '../src/game/actions';
import { publicPlayerProfile } from '../src/game/profile';
import { tickArmy } from '../src/game/army';
import { addRes, dmcLevel, hasEvent, spend, tickEconomy } from '../src/game/economy';
import { checkChapelSkip, tickEvents } from '../src/game/events';
import { migrate } from '../src/game/save';
import { type GameState, newGame } from '../src/game/state';
import { type DefenseEntry, NAME_RE, NAME_RULES, type Note, type RenameResponse, type ReplayResponse, type ReplayRow, type StateMsg, type VisitResponse, validCampusName } from '../src/net/protocol';
import type { BaseLayout, BasePiece } from '../src/raid/basegen';
import { MAX_INPUTS, type RaidInput, type RaidResult, type RaidSetup, SCOUT_TIME, SIM_VERSION, replayRaid, simVersionOf } from '../src/raid/engine';
import { type RaidOutcome, applyRaidOutcome, dailySetup, localSetup, trophyDelta } from '../src/raid/outcome';
import { dayKey } from '../src/game/daily';
import { HEROES, TROOPS } from '../src/config/troops';
import { SPELLS } from '../src/config/spells';
import { RAID_TIME } from '../src/config/balance';
import type { DB, RaidRow, UserRow } from './db';

export class GameError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

/** Longest offline gap simulated in one go (a month). */
const MAX_ADVANCE = 30 * 86400;
/** How long a defender stays locked (and a raid stays open) before it is settled automatically. */
const RAID_WINDOW_MS = (SCOUT_TIME + RAID_TIME + 90) * 1000;
const HOUR = 3600 * 1000;

// Capture things the shared game code announces on the bus during a request.
let notes: Note[] = [];
bus.on('eventStart', (e: { type: string }) => notes.push({ ev: 'eventStart', data: { type: e.type } }));

export interface Loaded {
  row: UserRow;
  state: GameState;
}

const cryptoRand = (): number => randomInt(0, 2 ** 32) / 2 ** 32;

export function newPlayerState(name: string, now: number): GameState {
  const s = newGame();
  s.playerName = name;
  s.lastReal = now;
  return s;
}

/** Runs the economy forward to `now` (collectors, timers, training, random events). */
export function advance(s: GameState, now: number): void {
  const dt = Math.min(MAX_ADVANCE, Math.max(0, (now - s.lastReal) / 1000));
  s.lastReal = now;
  if (dt <= 0) return;
  s.clock += dt;
  tickEconomy(s, dt);
  tickArmy(s, dt);
  tickEvents(s, dt);
}

/**
 * Loads a player and brings their campus up to date. `quiet` drops the toasts this produces
 * (used when loading someone else, such as a raid's defender).
 */
export function load(db: DB, id: number, now: number, quiet = false): Loaded {
  const row = db.st.userById.get(id) as UserRow | undefined;
  if (!row) throw new GameError('No such player', 404);
  const state = migrate(JSON.parse(row.state));
  const keep = notes;
  if (quiet) notes = [];
  advance(state, now);
  if (quiet) notes = keep;
  return { row, state };
}

export function save(db: DB, u: Loaded, now: number, touch = true): void {
  const s = u.state;
  s.settings.speedIdx = 0;
  s.settings.debug = false;
  u.row.trophies = s.trophies;
  u.row.dmc = dmcLevel(s);
  if (touch) u.row.last_seen = now;
  db.st.saveUser.run(JSON.stringify(s), u.row.seq, u.row.trophies, u.row.dmc, u.row.shield_until, u.row.locked_until, u.row.last_seen, u.row.id);
}

function defenses(db: DB, userId: number): DefenseEntry[] {
  const rows = db.st.unseenDefenses.all(userId) as unknown as RaidRow[];
  if (!rows.length) return [];
  db.st.markSeen.run(userId);
  return rows.map((r) => {
    const res = JSON.parse(r.result ?? '{}') as SettledResult;
    return {
      id: 0,
      raidId: r.id,
      revenge: revengeOpen(db, r, userId),
      attacker: res.attackerName ?? 'Someone',
      stars: res.outcome?.stars ?? 0,
      destruction: res.outcome?.destruction ?? 0,
      tuition: res.defenderLost?.tuition ?? 0,
      coffee: res.defenderLost?.coffee ?? 0,
      trophies: res.defenderTrophies ?? 0,
      at: r.finished ?? 0,
    };
  });
}

function stateMsg(db: DB, u: Loaded, extra: Note[] = [], seq = 0): StateMsg {
  return { state: u.state, seq, shieldUntil: u.row.shield_until, notes: [...extra, ...takeNotes()], defenses: defenses(db, u.row.id) };
}

function takeNotes(): Note[] {
  const n = notes;
  notes = [];
  return n;
}

/** POST /api/rename: changes a campus name, once per account. */
export function renameUser(db: DB, userId: number, now: number, name: unknown): RenameResponse {
  if (!validCampusName(name)) throw new GameError(NAME_RULES);
  return db.tx(() => {
    const u = load(db, userId, now, true);
    if (u.state.nameChanged) throw new GameError('You have already used your one-time rename.', 409);
    if (name === u.row.name) throw new GameError('That is already your name.');
    const other = db.st.userByName.get(name) as UserRow | undefined;
    if (other && other.id !== userId) throw new GameError('That campus name is taken', 409);
    db.st.setName.run(name, userId);
    u.state.playerName = name;
    u.state.nameChanged = true;
    save(db, u, now);
    return { name };
  });
}

/** GET /api/me */
export function me(db: DB, userId: number, now: number): StateMsg {
  takeNotes();
  return db.tx(() => {
    settleStaleRaidsFor(db, userId, now);
    const u = load(db, userId, now);
    const extra: Note[] = [];
    const skip = checkChapelSkip(u.state);
    if (skip) extra.push({ ev: 'chapelSkip', data: skip });
    save(db, u, now);
    return stateMsg(db, u, extra);
  });
}

const CLIENT_RE = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * POST /api/sync: apply a batch of actions. Each open copy of the game (device or tab) has
 * its own id and counter, so a retried batch is skipped without one device's counter
 * swallowing another device's actions. (Clients from before ids existed share 'legacy'.)
 */
export function sync(db: DB, userId: number, now: number, client: unknown, seq: unknown, actions: unknown): StateMsg & { errors: string[] } {
  if (!Number.isInteger(seq) || (seq as number) < 1) throw new GameError('Bad request');
  if (!Array.isArray(actions) || actions.length > 300) throw new GameError('Bad request');
  const cid = typeof client === 'string' && CLIENT_RE.test(client) ? client : null;
  takeNotes();
  return db.tx(() => {
    const u = load(db, userId, now);
    let last = cid ? ((db.st.clientSeq.get(userId, cid) as { seq: number } | undefined)?.seq ?? 0) : u.row.seq;
    const errors: string[] = [];
    actions.forEach((a: Action, i: number) => {
      const n = (seq as number) + i;
      if (n <= last) return; // already applied (a retried request)
      const r = applyAction(u.state, a);
      if (r.err) errors.push(r.err);
      last = n;
    });
    if (cid) db.st.setClientSeq.run(userId, cid, last, now);
    else u.row.seq = last;
    save(db, u, now);
    return { ...stateMsg(db, u, [], last), errors };
  });
}

// ---------- Visiting ----------

/**
 * GET /api/visit: the public, read-only view of a player's campus. Only the public layout and profile leave the
 * server (no resources, army counts, queues or private stats), hidden traps are left out, and nothing about
 * the visited player is saved or touched.
 */
export function visit(db: DB, now: number, name: unknown): VisitResponse {
  if (typeof name !== 'string' || !NAME_RE.test(name)) throw new GameError('No such player', 404);
  const row = db.st.userByName.get(name) as UserRow | undefined;
  if (!row) throw new GameError('No such player', 404);
  const { state } = load(db, row.id, now, true); // brought up to date in memory only
  const buildings = state.buildings
    .filter((b) => BUILDINGS[b.type]?.category !== 'trap')
    .map((b, i) => ({ id: i + 1, type: b.type, x: b.x, y: b.y, level: b.level, ...(b.name ? { name: b.name } : {}), ...(b.upgrade ? { upgrading: true } : {}) }));
  return { name: row.name, trophies: state.trophies, dmc: dmcLevel(state), buildings, profile: publicPlayerProfile(state, row.name) };
}

// ---------- Raids ----------

/** A real player's campus as a raid target. */
export function baseFromState(s: GameState, name: string, attackerTrophies: number): BaseLayout {
  const pieces: BasePiece[] = s.buildings.filter((b) => b.level >= 1).map((b) => ({ type: b.type, level: b.level, x: b.x, y: b.y, ...(b.mode === 'multi' ? { mode: b.mode } : {}) }));
  const stored = (t: string): number => s.buildings.filter((b) => b.type === t).reduce((a, b) => a + (b.stored ?? 0), 0);
  const diff = s.trophies - attackerTrophies;
  return {
    name,
    tagline: 'A real campus!',
    dmc: dmcLevel(s),
    pieces,
    loot: {
      tuition: Math.floor((s.resources.tuition + stored('admissions')) * LOOT_FRACTION),
      coffee: Math.floor((s.resources.coffee + stored('coffeecart')) * LOOT_FRACTION),
    },
    trophiesWin: Math.max(10, Math.min(50, 30 + Math.round(diff / 20))),
    trophiesLose: Math.max(5, Math.min(25, 15 - Math.round(diff / 40))),
  };
}

/** Real-player attacks have a lower DMC bound, but intentionally no upper bound. */
export const playerDmcAllowed = (attackerDmc: number, defenderDmc: number): boolean => defenderDmc >= Math.max(1, attackerDmc - 2);

/** A skip continues this server-owned search; attacking, changing DMC or an hour away restarts it. */
function scoutingProgress(db: DB, userId: number, dmc: number, now: number): NonNullable<RaidSetup['scouting']> {
  const initial: NonNullable<RaidSetup['scouting']> = { dmc, phase: 'same', next: 'real' };
  const last = db.st.latestRaidOf.get(userId) as Pick<RaidRow, 'setup' | 'result' | 'finished' | 'created'> | undefined;
  if (!last || last.finished === null || now - last.created >= HOUR) return initial;
  const previous = JSON.parse(last.setup) as RaidSetup;
  const result = JSON.parse(last.result ?? '{}') as Partial<SettledResult>;
  const p = previous.scouting;
  if (!result.outcome?.cancelled || previous.scoutCost === undefined || p?.dmc !== dmc) return initial;
  if ((p.phase !== 'same' && p.phase !== 'mixed') || (p.next !== 'real' && p.next !== 'computer')) return initial;
  return { ...p };
}

/** Find a Rival: exhaust same-DMC players, then real/computer/real/computer. */
function scout(db: DB, userId: number, s: GameState, now: number, scoutCost: number): { setup: RaidSetup; defenderId: number | null } {
  const dl = dmcLevel(s), progress = scoutingProgress(db, userId, dl, now);
  const computer = (): { setup: RaidSetup; defenderId: null } => {
    progress.next = 'real';
    return { setup: { ...localSetup(s, 'random', cryptoRand), scoutCost, scouting: progress }, defenderId: null };
  };
  if (progress.phase === 'mixed' && progress.next === 'computer') return computer();
  // Filter repeat scouts before ranking; a prefix of 12 nearby trophies must not
  // hide same-DMC players or higher-DMC opponents farther down the list.
  const ids = (db.st.candidates.all(userId, now, now, userId, now - HOUR, dl, s.trophies) as { id: number }[]).map(r => r.id);
  const loaded = new Map<number, Loaded>();
  const choose = (same: boolean): Loaded | undefined => {
    const pool: Loaded[] = [];
    for (const id of ids) {
      let def = loaded.get(id);
      if (!def) { def = load(db, id, now, true); loaded.set(id, def); }
      // Recheck the actual advanced state: the cached users.dmc can be stale.
      const tier = dmcLevel(def.state);
      if (!playerDmcAllowed(dl, tier) || (same && tier !== dl)) continue;
      pool.push(def);
      if (pool.length === 5) break;
    }
    return pool.length ? pool[randomInt(0, pool.length)] : undefined;
  };
  let def = progress.phase === 'same' ? choose(true) : undefined;
  if (!def) { progress.phase = 'mixed'; def = choose(false); }
  if (!def) return computer(); // Never fail or offer a forbidden player just to fill a real-player turn.
  if (progress.phase === 'mixed') progress.next = 'computer';
  def.row.locked_until = now + RAID_WINDOW_MS;
  save(db, def, now, false);
  const local = localSetup(s, 'random', cryptoRand);
  return { defenderId: def.row.id, setup: { ...local, kind: 'player',
    base: baseFromState(def.state, def.row.name, s.trophies), scoutCost, scouting: progress,
    attackerDmc: dl, defender: { name: def.row.name, trophies: def.state.trophies } } };
}

export function startRaid(db: DB, userId: number, now: number, kind: unknown, revengeOf?: unknown, clientSim?: unknown, missionId: unknown = 1): { raidId: string; setup: RaidSetup } {
  if (kind !== 'campaign' && kind !== 'random' && kind !== 'elephant' && kind !== 'revenge' && kind !== 'daily') throw new GameError('Bad request');
  // Clients from before versioning don't send it; they run version 1.
  if ((clientSim ?? 1) !== SIM_VERSION) throw new GameError('Cedarville Clash was updated. Reload the page to raid with the latest rules.', 426);
  takeNotes();
  return db.tx(() => {
    // Only one raid at a time: settle any raid this player left unfinished.
    for (const r of db.st.openRaidsOf.all(userId) as unknown as RaidRow[]) settle(db, r, JSON.parse(r.inputs), now);
    const att = load(db, userId, now);
    const s = att.state;
    let setup: RaidSetup;
    let defenderId: number | null = null;
    if (kind === 'campaign') {
      if(typeof missionId !== 'number' || !Number.isInteger(missionId) || missionId<1 || missionId>CAMPAIGN_MISSIONS.length)throw new GameError('Invalid campaign mission');
      if(!campaignUnlocked(s,missionId))throw new GameError('Beat the previous campaign map first!');
      setup = localSetup(s, 'campaign', cryptoRand, missionId);
    } else if (kind === 'daily') {
      // Today's (UTC) challenge for the player's DMC level. Retries are free and unlimited.
      setup = dailySetup(s, dayKey(now));
    } else if (kind === 'elephant') {
      if (!hasEvent(s, 'elephantrun')) throw new GameError('The Elephant Run is over');
      setup = localSetup(s, 'elephant', cryptoRand);
    } else if (kind === 'revenge') {
      // Free: no scouting cost, and no need to have beaten the campaign (you were attacked, after all).
      defenderId = revengeTarget(db, userId, revengeOf, now);
      const def = load(db, defenderId, now, true);
      if (!playerDmcAllowed(dmcLevel(s), dmcLevel(def.state))) throw new GameError('Real campuses cannot be more than two DMC levels below yours.', 409);
      def.row.locked_until = now + RAID_WINDOW_MS;
      save(db, def, now, false);
      const local = localSetup(s, 'random', cryptoRand);
      setup = { ...local, kind: 'player', base: baseFromState(def.state, def.row.name, s.trophies), attackerDmc: dmcLevel(s), defender: { name: def.row.name, trophies: def.state.trophies, revenge: true } };
    } else {
      if (!s.campaignDone) throw new GameError('Beat Rival State U first!');
      const scoutCost = SCOUT_COST_PER_DMC * dmcLevel(s);
      if (!spend(s, 'tuition', scoutCost)) throw new GameError('Not enough Tuition to scout.');
      ({ setup, defenderId } = scout(db, userId, s, now, scoutCost));
    }
    const raidId = randomBytes(16).toString('hex');
    db.st.insertRaid.run(raidId, userId, defenderId, JSON.stringify(setup), now);
    save(db, att, now);
    takeNotes();
    return { raidId, setup };
  });
}

/** Validates the shape of client-sent raid inputs (the engine re-checks game rules). */
export function parseInputs(v: unknown): RaidInput[] {
  if (!Array.isArray(v) || v.length > MAX_INPUTS) throw new GameError('Bad inputs');
  let last = 0;
  return v.map((i) => {
    if (!i || typeof i !== 'object') throw new GameError('Bad inputs');
    const { t, k, type, x, y } = i as Record<string, unknown>;
    if (!Number.isInteger(t) || (t as number) < last || (t as number) > 1e6) throw new GameError('Bad inputs');
    last = t as number;
    const num = (n: unknown): number => {
      if (typeof n !== 'number' || !Number.isFinite(n)) throw new GameError('Bad inputs');
      return n;
    };
    const ownKey = (o: object, key: unknown): boolean => typeof key === 'string' && Object.prototype.hasOwnProperty.call(o, key);
    switch (k) {
      case 'end':
        return { t: t as number, k };
      case 'ability':
        if (!ownKey(HEROES, type)) throw new GameError('Bad inputs');
        return { t: t as number, k, type } as RaidInput;
      case 'troop':
        if (!ownKey(TROOPS, type)) throw new GameError('Bad inputs');
        return { t: t as number, k, type, x: num(x), y: num(y) } as RaidInput;
      case 'hero':
        if (!ownKey(HEROES, type)) throw new GameError('Bad inputs');
        return { t: t as number, k, type, x: num(x), y: num(y) } as RaidInput;
      case 'spell':
        if (!ownKey(SPELLS, type)) throw new GameError('Bad inputs');
        return { t: t as number, k, type, x: num(x), y: num(y) } as RaidInput;
    }
    throw new GameError('Bad inputs');
  });
}

function ownRaid(db: DB, userId: number, raidId: unknown): RaidRow {
  if (typeof raidId !== 'string' || !/^[0-9a-f]{32}$/.test(raidId)) throw new GameError('Bad request');
  const r = db.st.raid.get(raidId) as RaidRow | undefined;
  if (!r || r.attacker !== userId) throw new GameError('No such raid', 404);
  return r;
}

/** POST /api/raid/inputs: store progress so an abandoned raid still counts. */
export function raidInputs(db: DB, userId: number, raidId: unknown, inputs: unknown): void {
  const r = ownRaid(db, userId, raidId);
  if (r.finished) return;
  const parsed = parseInputs(inputs);
  if (parsed.length < (JSON.parse(r.inputs) as unknown[]).length) return;
  db.st.setInputs.run(JSON.stringify(parsed), r.id);
}

interface SettledResult {
  result: RaidResult;
  outcome: RaidOutcome;
  attackerName: string;
  defenderLost?: { tuition: number; coffee: number };
  defenderTrophies?: number;
  /** Called off because the raid rules changed between its start and its settlement. */
  voided?: boolean;
}

/** What a raid that never deployed anything returns; used to void raids from older rules. */
function emptyResult(setup: RaidSetup): RaidResult {
  return {
    stars: 0,
    destruction: 0,
    loot: { tuition: 0, coffee: 0 },
    usedTroops: {},
    usedSpells: {},
    heroHp: Object.fromEntries(Object.entries(setup.heroes).map(([h, hp]) => [h, hp ?? 1])),
    abilities: [],
    buildingsDestroyed: 0,
    wallsByEngineers: 0,
    windSurvived: false,
    deployedAny: false,
    ticks: 0,
    metrics: { stars: 0, destruction: 0, dmcDeadAt: -1, deployed: 0, standing: 0, defensesLeft: 0, lootFrac: 0 },
  };
}

/** POST /api/raid/finish */
export function finishRaid(db: DB, userId: number, now: number, raidId: unknown, inputs: unknown): StateMsg & { outcome: RaidOutcome } {
  takeNotes();
  return db.tx(() => {
    const r = ownRaid(db, userId, raidId);
    const parsed = parseInputs(inputs);
    let outcome: RaidOutcome;
    if (r.finished) {
      // A retried request: return the stored outcome.
      outcome = (JSON.parse(r.result!) as SettledResult).outcome;
    } else outcome = settle(db, r, parsed, now);
    const u = load(db, userId, now);
    save(db, u, now);
    return { ...stateMsg(db, u), outcome };
  });
}

/** Replays a raid and applies it to the attacker (and defender, for real players). */
function settle(db: DB, r: RaidRow, inputs: RaidInput[], now: number): RaidOutcome {
  const setup = JSON.parse(r.setup) as RaidSetup;
  // A raid started under other rules can't be replayed faithfully (the player saw it play out
  // under the old sim), so it's called off as if nothing was deployed and the scouting is refunded.
  const att = load(db, r.attacker, now);
  // Also retire old, still-open real raids that violate the new lower-DMC limit.
  // New setups retain the selection-time tier so an upgrade on a second device
  // cannot invalidate an otherwise legal ongoing attack.
  const tooLow = r.defender !== null && !playerDmcAllowed(setup.attackerDmc ?? dmcLevel(att.state), setup.base.dmc);
  const voided = simVersionOf(setup) !== SIM_VERSION || tooLow;
  const result = voided ? emptyResult(setup) : replayRaid(setup, inputs);
  const outcome = applyRaidOutcome(att.state, setup, result);
  const settled: SettledResult = { result, outcome, attackerName: att.row.name, ...(voided ? { voided } : {}) };
  if (voided) {
    const refund = Math.max(0, Math.floor(setup.scoutCost ?? 0));
    if (refund) addRes(att.state, 'tuition', refund);
    notes.push({ ev: 'raidVoided', data: { refund } });
  }
  if (r.defender != null) {
    const def = load(db, r.defender, now, true);
    def.row.locked_until = 0;
    if (!outcome.cancelled) {
      att.row.shield_until = 0; // attacking a real player drops your own shield
      const lost = takeLoot(def.state, result.loot);
      const delta = trophyDelta(setup, outcome.stars);
      const defTrophies = outcome.win ? -delta : setup.base.trophiesLose;
      def.state.trophies = Math.max(0, def.state.trophies + defTrophies);
      def.state.bestTrophies = Math.max(def.state.bestTrophies, def.state.trophies);
      if (outcome.stars === 3 || outcome.destruction >= 0.99) def.row.shield_until = Math.max(def.row.shield_until, now + 12 * HOUR);
      else if (outcome.destruction >= 0.4) def.row.shield_until = Math.max(def.row.shield_until, now + 6 * HOUR);
      settled.defenderLost = lost;
      settled.defenderTrophies = defTrophies;
    }
    save(db, def, now, false);
  }
  save(db, att, now, false);
  db.st.finishRaid.run(now, JSON.stringify(settled), JSON.stringify(inputs), r.id);
  // A cancelled raid against a player isn't news to them.
  if (outcome.cancelled && r.defender != null) db.raw.prepare('UPDATE raids SET seen = 1 WHERE id = ?').run(r.id);
  return outcome;
}

/** Removes looted resources from a defender: storage first, then uncollected collector stock. */
function takeLoot(s: GameState, loot: { tuition: number; coffee: number }): { tuition: number; coffee: number } {
  const take = (res: 'tuition' | 'coffee', collector: string, amt: number): number => {
    let left = Math.max(0, Math.floor(amt));
    const fromStore = Math.min(s.resources[res], left);
    s.resources[res] -= fromStore;
    left -= fromStore;
    for (const b of s.buildings) {
      if (left <= 0) break;
      if (b.type !== collector || !b.stored) continue;
      const n = Math.min(b.stored, left);
      b.stored -= n;
      left -= n;
    }
    return Math.floor(amt) - left;
  };
  return { tuition: take('tuition', 'admissions', loot.tuition), coffee: take('coffee', 'coffeecart', loot.coffee) };
}

// ---------- Revenge ----------

/**
 * A raid on you can be answered once: revenge is open until you raid that player again
 * (by revenge or by matchmaking). A raid you called off without deploying doesn't count.
 */
function revengeOpen(db: DB, r: Pick<RaidRow, 'attacker' | 'defender' | 'finished' | 'result' | 'created'>, userId: number): boolean {
  if (r.defender !== userId || !r.finished) return false;
  const res = JSON.parse(r.result ?? '{}') as Partial<SettledResult>;
  if (!res.outcome || res.outcome.cancelled) return false;
  return !db.st.revengeTaken.get(userId, r.attacker, r.created);
}

/** The player to raid back for the raid `raidId` on `userId`. Checks it is allowed right now. */
function revengeTarget(db: DB, userId: number, raidId: unknown, now: number): number {
  if (typeof raidId !== 'string' || !/^[0-9a-f]{32}$/.test(raidId)) throw new GameError('No such raid', 404);
  const r = db.st.raid.get(raidId) as RaidRow | undefined;
  if (!r || r.defender !== userId) throw new GameError('No such raid', 404);
  if (!revengeOpen(db, r, userId)) throw new GameError("You've already had your revenge for that one.", 409);
  const t = db.st.userById.get(r.attacker) as UserRow | undefined;
  if (!t) throw new GameError('That campus is gone.', 404);
  if (t.shield_until > now) throw new GameError(`${t.name} is shielded for another ${fmtWait(t.shield_until - now)}.`, 409);
  if (t.locked_until > now) throw new GameError(`${t.name} is being raided right now. Try again in a few minutes.`, 409);
  return t.id;
}

function fmtWait(ms: number): string {
  const m = Math.ceil(ms / 60000);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
}

// ---------- Replays ----------

const REPLAY_LIST = 20;

/** GET /api/replays: the player's most recent finished raids, as attacker or defender. */
export function replayList(db: DB, userId: number): ReplayRow[] {
  const rows = db.st.replaysOf.all(userId, userId) as unknown as (Pick<RaidRow, 'id' | 'attacker' | 'defender' | 'result' | 'finished' | 'created'> & {
    target: string | null;
    sim: number | null;
  })[];
  const out: ReplayRow[] = [];
  for (const r of rows) {
    if (out.length >= REPLAY_LIST) break;
    const res = JSON.parse(r.result ?? '{}') as Partial<SettledResult>;
    const o = res.outcome;
    if (!o || o.cancelled) continue;
    const base = { id: r.id, stars: o.stars, destruction: o.destruction, at: r.finished ?? 0, ...((r.sim ?? 1) !== SIM_VERSION ? { outdated: true } : {}) };
    if (r.attacker === userId) out.push({ ...base, role: 'attack', opponent: r.target ?? 'A rival campus', tuition: Math.max(0, o.gotT), coffee: Math.max(0, o.gotC), trophies: o.trophyDelta });
    else
      out.push({
        ...base,
        role: 'defense',
        opponent: res.attackerName ?? 'Someone',
        tuition: res.defenderLost?.tuition ?? 0,
        coffee: res.defenderLost?.coffee ?? 0,
        trophies: res.defenderTrophies ?? 0,
        revenge: revengeOpen(db, r, userId),
      });
  }
  return out;
}

/** GET /api/replay: a finished raid's setup and moves. Only its attacker and its defender may watch. */
export function replay(db: DB, userId: number, raidId: unknown): ReplayResponse {
  if (typeof raidId !== 'string' || !/^[0-9a-f]{32}$/.test(raidId)) throw new GameError('No such raid', 404);
  const r = db.st.raid.get(raidId) as RaidRow | undefined;
  if (!r || !r.finished || !r.result || (r.attacker !== userId && r.defender !== userId)) throw new GameError('No such raid', 404);
  const res = JSON.parse(r.result) as SettledResult;
  if (res.outcome.cancelled) throw new GameError('No such raid', 404);
  const setup = JSON.parse(r.setup) as RaidSetup;
  if (simVersionOf(setup) !== SIM_VERSION) throw new GameError("This raid was recorded before a game update changed the raid rules, so it can't be played back.", 410);
  return {
    id: r.id,
    attacker: res.attackerName,
    setup,
    inputs: JSON.parse(r.inputs) as RaidInput[],
    stars: res.outcome.stars,
    destruction: res.outcome.destruction,
    at: r.finished,
  };
}

function settleStaleRaidsFor(db: DB, userId: number, now: number): void {
  for (const r of db.st.openRaidsOf.all(userId) as unknown as RaidRow[]) {
    if (r.created < now - RAID_WINDOW_MS) settle(db, r, JSON.parse(r.inputs), now);
  }
}

/** Periodic sweep: settles raids whose players vanished, unlocking their defenders. */
export function settleStaleRaids(db: DB, now: number): number {
  const rows = db.st.staleRaids.all(now - RAID_WINDOW_MS) as unknown as RaidRow[];
  if (!rows.length) return 0;
  takeNotes();
  db.tx(() => {
    for (const r of rows) settle(db, r, JSON.parse(r.inputs), now);
  });
  takeNotes();
  return rows.length;
}
