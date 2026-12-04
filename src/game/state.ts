import { freshCampaign, type CampaignStageProgress } from '../config/campaign';
import type { AchievementId } from '../config/humor';
import type { BeamMode, BuildingType, EventType, HeroType, ResourceId, SpellType, StatKey, TroopType } from '../config/types';
import { BUILDINGS } from '../config/buildings';
import { START_RESOURCES } from '../config/balance';

export interface Timer {
  end: number; // game clock seconds
  total: number;
}

export interface BuildingInst {
  id: number;
  type: BuildingType;
  x: number;
  y: number;
  level: number; // 0 = under initial construction
  upgrade?: Timer & { to: number };
  stored?: number; // collectors: accumulated resources
  name?: string;
  /** Stinger Statue targeting; absent means single. */
  mode?: BeamMode;
}

export interface QueueItem<T> {
  type: T;
  left: number; // seconds remaining
  total: number;
  chucks?: number; // seconds stuck "in line at Chuck's"
  paid?: number; // what was spent to queue it, refunded on cancel
}

export interface HeroState {
  level: number;
  hpFrac: number; // 0..1, recovers over time
  upgrade?: Timer & { to: number };
}

export interface ActiveEvent {
  type: EventType;
  end: number;
  x?: number;
  y?: number;
}

export interface Layout {
  name: string;
  /** building id -> top-left tile */
  pos: Record<number, { x: number; y: number }>;
}

export interface SavedArmy {
  name: string;
  troops: Partial<Record<TroopType, number>>;
  spells: Partial<Record<SpellType, number>>;
}

/** Progress on the Daily Challenge. `day` is the UTC date it refers to. */
export interface DailyState {
  day: string | null;
  done: boolean;
  attempts: number;
  bestStars: number;
}

export interface GameState {
  version: number;
  clock: number;
  lastReal: number;
  nextId: number;
  resources: Record<ResourceId, number>;
  buildings: BuildingInst[];
  army: Partial<Record<TroopType, number>>;
  trainQueue: QueueItem<TroopType>[];
  spells: Partial<Record<SpellType, number>>;
  spellQueue: QueueItem<SpellType>[];
  troopLevels: Record<TroopType, number>;
  research?: Timer & { troop: TroopType };
  heroes: Record<HeroType, HeroState>;
  trophies: number;
  bestTrophies: number;
  stats: Partial<Record<StatKey, number>>;
  achievements: Partial<Record<AchievementId, boolean>>;
  chapel: { lastDay: string | null; streak: number; skipNoticeShown?: string };
  daily: DailyState;
  /** Layout of the last computer-generated rival, so the next one has a different shape. */
  lastRival?: string;
  events: ActiveEvent[];
  nextEventCheck: number;
  settings: { muted: boolean; speedIdx: number; debug: boolean };
  campaignDone: boolean;
  campaign: CampaignStageProgress[];
  lastRaidClock: number;
  playerName: string;
  /** Saved base layouts (3 slots). The active slot always mirrors the live campus. */
  layouts: (Layout | null)[];
  activeLayout: number;
  /** Named troop/spell recipes, synced with the campus. Heroes are not trained. */
  savedArmies: (SavedArmy | null)[];
  /** True once the player has spent their one-time rename. */
  nameChanged?: boolean;
}

export const MAX_NAME_LEN = 20;

/** Trim, collapse whitespace, strip control chars/angle brackets. Returns '' if invalid. */
export function cleanName(raw: string): string {
  return raw
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_NAME_LEN);
}

/** Renames the player once. Returns an error message, or null on success. */
export function renamePlayer(s: GameState, raw: string): string | null {
  if (s.nameChanged) return 'You have already used your one-time rename.';
  const name = cleanName(raw);
  if (name.length < 2) return 'Name must be at least 2 characters.';
  if (name === s.playerName) return 'That is already your name.';
  s.playerName = name;
  s.nameChanged = true;
  return null;
}

export const SAVE_VERSION = 7;

export function newGame(): GameState {
  const s: GameState = {
    version: SAVE_VERSION,
    clock: 0,
    lastReal: Date.now(),
    nextId: 1,
    resources: { ...START_RESOURCES },
    buildings: [],
    army: { freshman: 20 },
    trainQueue: [],
    spells: {},
    spellQueue: [],
    troopLevels: { freshman: 1, engineer: 1, nurse: 1, theology: 1, athlete: 1, business: 1, music: 1, runner: 1, ra: 1, goteam: 1, rock: 1, senior: 1, thesis: 1 },
    heroes: { prof: { level: 1, hpFrac: 1 }, president: { level: 1, hpFrac: 1 } },
    trophies: 0,
    bestTrophies: 0,
    stats: {},
    achievements: {},
    chapel: { lastDay: null, streak: 0 },
    daily: { day: null, done: false, attempts: 0, bestStars: 0 },
    events: [],
    nextEventCheck: 60,
    settings: { muted: false, speedIdx: 0, debug: false },
    campaignDone: false,
    campaign: freshCampaign(),
    lastRaidClock: 0,
    playerName: 'Your Campus',
    layouts: [null, null, null],
    activeLayout: 0,
    savedArmies: [null, null, null],
  };
  const add = (type: BuildingType, x: number, y: number, level = 1): void => {
    const b: BuildingInst = { id: s.nextId++, type, x, y, level };
    if (BUILDINGS[type].instanceNames) b.name = BUILDINGS[type].instanceNames![0];
    if (type === 'admissions' || type === 'coffeecart') b.stored = 200;
    s.buildings.push(b);
  };
  add('dmc', 18, 18);
  add('shed', 14, 17);
  add('shed', 14, 20);
  add('admissions', 23, 17);
  add('coffeecart', 23, 21);
  add('registrar', 18, 14);
  add('rinnova', 18, 23);
  add('reshall', 26, 25);
  add('biblical', 26, 14);
  add('safetycart', 21, 14);
  add('safetycart', 15, 23);
  add('lake', 11, 27);
  s.layouts[0] = { name: 'Layout 1', pos: Object.fromEntries(s.buildings.map((b) => [b.id, { x: b.x, y: b.y }])) };
  return s;
}
