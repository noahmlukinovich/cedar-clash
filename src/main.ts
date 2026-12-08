import './style.css';
import { DEBUG_SPEEDS, SCOUT_COST_PER_DMC } from './config/balance';
import { ACHIEVEMENTS, EVENT_INFO } from './config/humor';
import { setMuted, sfx, unlockAudio } from './core/audio';
import { bus } from './core/bus';
import type { Camera } from './core/camera';
import { TouchInput, trackInputMode } from './core/input';
import { watchInstall } from './core/install';
import { FrameMonitor, type Quality, getQuality, lowerDpr, maxDpr, setQuality } from './core/quality';
import { type Action, type ActionResult, applyAction } from './game/actions';
import { tickArmy } from './game/army';
import { addRes, dmcLevel, spend, tickEconomy } from './game/economy';
import { checkChapelSkip, tickEvents } from './game/events';
import { BUILD_TIME, checkStale, loadGame, loadPendingRaid, saveGame, savePendingRaid, staleSave } from './game/save';
import { EditorScene } from './village/editorScene';
import { type GameState, newGame } from './game/state';
import { type StartChoice, chooseStart } from './net/login';
import { ApiError, OnlineSession, adoptState } from './net/online';
import type { DefenseEntry, Note, RaidStartRequest, StateMsg } from './net/protocol';
import type { ReplayData } from './raid/raidScene';
import { type RaidSetup, SIM_VERSION, replayRaid, simVersionOf } from './raid/engine';
import { applyRaidOutcome, dailySetup, localSetup, type RaidOutcome } from './raid/outcome';
import { RaidScene } from './raid/raidScene';
import { UI, esc, fmt } from './ui/ui';
import { VillageScene, fmtTime } from './village/villageScene';
import { VisitScene } from './village/visitScene';

export interface Scene {
  update(dt: number, realDt: number): void;
  draw(ctx: CanvasRenderingContext2D, dpr: number): void;
  onMouseDown(x: number, y: number, button: number): void;
  onMouseMove(x: number, y: number): void;
  onMouseUp(x: number, y: number, button: number): void;
  onWheel(x: number, y: number, delta: number): void;
  onKey(key: string, down: boolean): void;
  /** Drop the current press without acting on it (a second finger arrived). */
  onPointerCancel(): void;
  /** A finger rested without moving (touch only). */
  onLongPress?(x: number, y: number): void;
  enter(): void;
  exit(): void;
  cam: Camera;
}

export class Game {
  canvas = document.getElementById('game') as HTMLCanvasElement;
  ctx = this.canvas.getContext('2d')!;
  /** False while the pointer is over a button or panel rather than the campus. */
  pointerOnCanvas = false;
  /** Graphics quality (per device); see core/quality.ts. */
  quality: Quality = getQuality();
  dpr = this.quality === 'saver' ? 1 : maxDpr();
  private frameMon = new FrameMonitor();
  state: GameState;
  ui: UI;
  village: VillageScene;
  raid: RaidScene | null = null;
  editor: EditorScene | null = null;
  /** Set while looking at another player's campus (online only, read-only). */
  visit: VisitScene | null = null;
  scene: Scene;
  resetting = false;
  private last = performance.now();
  private saveTimer = 0;
  offlineSeconds = 0;
  fresh = false;
  /** Set when playing online; null for the offline, browser-saved game. */
  online: OnlineSession | null = null;
  private pendingNotes: Note[] = [];
  private pendingDefenses: DefenseEntry[] = [];
  private raidId: string | null = null;
  private startingRaid = false;
  private visiting = false;
  /** Offline, but a game server is reachable (offer "play online" in settings). */
  serverAvailable = false;
  /** Offline only: the save was unreadable and the backup was restored, or nothing could be. */
  recovered: 'backup' | 'lost' | undefined;
  private pushT = 0;
  /** When the page was hidden (performance.now()), or 0. */
  private hiddenAt = 0;
  touch!: TouchInput;

  constructor(start: StartChoice) {
    if (start.mode === 'online') {
      const me = start.me;
      this.state = newGame();
      adoptState(this.state, me.state);
      this.fresh = !me.state.stats.built && !me.state.stats.raids && (me.state.clock ?? 0) < 120;
      this.online = new OnlineSession(
        me.user,
        me,
        (m, adopt) => this.onServerState(m, adopt),
        (msg) => this.ui.toast(msg, 'bad'),
        () => this.scene !== this.village,
      );
      this.pendingNotes = me.notes;
      this.pendingDefenses = me.defenses;
    } else {
      this.serverAvailable = start.serverAvailable;
      const loaded = loadGame();
      this.state = loaded.state;
      this.offlineSeconds = loaded.offlineSeconds;
      this.fresh = loaded.fresh;
      this.recovered = loaded.recovered;
    }
    setMuted(this.state.settings.muted);
    this.ui = new UI(this);
    this.village = new VillageScene(this);
    this.scene = this.village;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.bindInput();
    if (!this.online) this.settleAbandonedRaid();
    // Offline progress: run the simulation forward in one go. (Online, the server does this.)
    if (!this.online && this.offlineSeconds > 1) {
      const dt = this.offlineSeconds;
      tickEconomy(this.state, dt);
      tickArmy(this.state, dt);
    }
    bus.on('achievement', (id) => {
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      if (!a) return;
      this.ui.toast(`🏅 Achievement: ${a.name}! +${a.reward} Chapel Credits`, 'good', 3500);
      sfx('star');
    });
    bus.on('changed', () => {
      if (this.scene === this.editor) this.editor?.markDirty();
    });
    bus.on('researchDone', (t: string) => {
      this.ui.toast(`📚 Research complete: ${t} upgraded!`, 'good');
      sfx('complete');
    });
    bus.on('heroDone', () => {
      this.ui.toast('🎓 Hero upgrade complete!', 'good');
      sfx('complete');
    });
    window.addEventListener('beforeunload', () => {
      if (!this.resetting) this.save();
    });
    // iOS Safari doesn't always fire beforeunload; pagehide is the reliable one.
    window.addEventListener('pagehide', () => {
      if (!this.resetting) this.save();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.hiddenAt = performance.now();
        if (!this.resetting) this.save();
        return;
      }
      // Back from the background (home screen, app switcher, phone call).
      const away = this.hiddenAt ? (performance.now() - this.hiddenAt) / 1000 : 0;
      this.hiddenAt = 0;
      this.frameMon.reset(); // the first frames back are slow; don't judge them
      this.raid?.catchUp(away); // raids carry on without you
      this.online?.wake();
      unlockAudio(); // phones suspend audio in the background
      void this.checkForUpdate();
    });
    // Another tab wrote the save: if it's a newer build, stop saving here.
    window.addEventListener('storage', () => {
      if (!this.online && checkStale()) this.ui.showUpdateBar('stale');
    });
    if (import.meta.env.PROD) setInterval(() => void this.checkForUpdate(), 3 * 60 * 1000);
    this.village.enter();
    requestAnimationFrame((t) => this.frame(t));
  }

  /** Compare our build id with the deployed version.json. */
  async checkForUpdate(): Promise<void> {
    if (!import.meta.env.PROD) return;
    try {
      const r = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) return;
      const { build } = (await r.json()) as { build: number };
      if (build > BUILD_TIME) this.ui.showUpdateBar('update');
    } catch {
      // offline or blocked: try again next time
    }
  }

  speed(): number {
    if (this.online) return 1;
    return DEBUG_SPEEDS[this.state.settings.speedIdx] ?? 1;
  }

  /** Performs a player action locally and, online, sends it to the server. */
  act(a: Action): ActionResult {
    const r = applyAction(this.state, a);
    if (!r.err) this.online?.enqueue(a);
    return r;
  }

  /**
   * Online: pushes pending actions to the server. Offline: saves to this browser, or warns
   * the player if a newer version in another tab owns the save.
   */
  save(): void {
    // A raid in progress is saved too, so it can finish without the player.
    const r = this.raid && !this.raid.replay && !this.raid.ended ? this.raid : null;
    if (this.online) {
      if (r && this.raidId) this.online.pushInputs(this.raidId, r.engine.inputs, true);
      void this.online.flush();
    } else {
      if (r) savePendingRaid({ setup: r.engine.setup, inputs: r.engine.inputs });
      if (!saveGame(this.state)) this.ui.showUpdateBar('stale');
    }
  }

  /** Offline: a raid left running when the page closed finishes now, from its saved inputs. */
  private settleAbandonedRaid(): void {
    const p = loadPendingRaid();
    if (!p) return;
    savePendingRaid(null); // first, so a crash below can never apply it twice
    // Raid rules changed since it started (a game update): call it off rather than
    // re-score it with different rules, like the server does. Troops were never spent.
    if (simVersionOf(p.setup) !== SIM_VERSION) {
      const refund = Math.max(0, Math.floor(p.setup.scoutCost ?? 0));
      if (refund > 0) addRes(this.state, 'tuition', refund);
      saveGame(this.state);
      setTimeout(
        () =>
          this.ui.toast(`Your last raid was called off because the game was updated. Your troops are back in camp${refund > 0 ? ` and your ${fmt(refund)} Tuition scouting fee was refunded` : ''}.`, 'info', 5000),
        1200,
      );
      return;
    }
    try {
      const out = applyRaidOutcome(this.state, p.setup, replayRaid(p.setup, p.inputs));
      saveGame(this.state);
      if (!out.cancelled) {
        const stars = '★'.repeat(out.stars) + '☆'.repeat(3 - out.stars);
        setTimeout(() => this.ui.toast(`Your last raid finished while you were away: ${stars} ${Math.floor(out.destruction * 100)}% destruction.`, out.win ? 'good' : 'info', 5000), 1200);
      }
    } catch (e) {
      console.warn('Could not settle the unfinished raid', e);
    }
  }

  private onServerState(m: StateMsg, adopt: boolean): void {
    if (adopt) adoptState(this.state, m.state);
    this.pendingNotes.push(...m.notes);
    this.pendingDefenses.push(...m.defenses);
    if (this.scene === this.village) this.showServerNews();
  }

  /** Toasts and popups for things that happened on the server (events and raids on us). */
  showServerNews(): void {
    for (const n of this.pendingNotes.splice(0)) {
      // Legacy ticket notes are ignored; automatic fines have been retired.
      if (n.ev === 'eventStart') {
        const info = EVENT_INFO[n.data.type as keyof typeof EVENT_INFO];
        if (info) this.ui.toast(`${info.icon} ${info.name}! ${info.desc}`, 'event', 4000);
      } else if (n.ev === 'chapelSkip') this.ui.popup('A note from the Chapel office', esc(n.data), 'I will do better');
      else if (n.ev === 'raidVoided')
        this.ui.popup(
          'Raid called off',
          `Cedarville Clash was updated while your raid was underway, so it doesn't count. Your troops and spells are back in camp${n.data.refund > 0 ? ` and your ${fmt(n.data.refund)} Tuition scouting fee was refunded` : ''}. Reload to get the new version.`,
          'Fair enough',
        );
    }
    const ds = this.pendingDefenses.splice(0);
    if (ds.length) {
      const rows = ds
        .map(
          (d) =>
            `<button class="btn small blue" data-visit="${esc(d.attacker)}">Visit</button> ${d.raidId ? `<button class="btn small gold" data-replay="${esc(d.raidId)}">🎬 Watch</button> ` : ''}${d.revenge ? `<button class="btn small red" data-revenge="${esc(d.raidId)}">⚔️ Revenge</button> ` : ''}<b>${esc(d.attacker)}</b> raided you: ${'★'.repeat(d.stars)}${'☆'.repeat(3 - d.stars)} ${Math.floor(d.destruction * 100)}%, took ${fmt(d.tuition)} Tuition and ${fmt(d.coffee)} Coffee (${d.trophies >= 0 ? '+' : ''}${d.trophies} trophies).`,
        )
        .join('<br>');
      this.ui.popup(ds.length === 1 ? 'Your campus was raided!' : `Your campus was raided ${ds.length} times!`, rows, 'Back to work');
      this.ui.modalBack?.querySelectorAll<HTMLElement>('[data-visit]').forEach((b) => {
        b.onclick = () => void this.startVisit(b.dataset.visit ?? '');
      });
      this.ui.modalBack?.querySelectorAll<HTMLElement>('[data-revenge]').forEach((b) => {
        b.onclick = () => void this.startRaid({ kind: 'revenge', raidId: b.dataset.revenge ?? '' });
      });
      this.ui.modalBack?.querySelectorAll<HTMLElement>('[data-replay]').forEach((b) => {
        b.onclick = () => void this.watchReplay(b.dataset.replay ?? '');
      });
    }
  }

  resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    for (const s of [this.village, this.raid, this.visit, this.editor]) {
      if (!s) continue;
      s.cam.width = w;
      s.cam.height = h;
    }
  }

  private bindInput(): void {
    const c = this.canvas;
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('mousedown', (e) => {
      unlockAudio();
      c.classList.add('dragging');
      this.scene.onMouseDown(e.clientX, e.clientY, e.button);
    });
    window.addEventListener('mousemove', (e) => {
      this.pointerOnCanvas = e.target === c;
      this.scene.onMouseMove(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', (e) => {
      c.classList.remove('dragging');
      if (e.target === c || this.scene === this.raid) this.scene.onMouseUp(e.clientX, e.clientY, e.button);
      else this.scene.onMouseUp(-9999, -9999, 99);
    });
    c.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.scene.onWheel(e.clientX, e.clientY, e.deltaY);
      },
      { passive: false },
    );
    window.addEventListener('keydown', (e) => {
      unlockAudio();
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'Escape' && this.ui.isModalOpen()) {
        this.ui.closeModal();
        return;
      }
      if (e.key === '`') {
        this.state.settings.speedIdx = (this.state.settings.speedIdx + 1) % DEBUG_SPEEDS.length;
        this.ui.toast(`Debug speed: ${this.speed()}x`);
        return;
      }
      if (this.ui.isModalOpen()) return;
      this.scene.onKey(e.key, true);
    });
    window.addEventListener('keyup', (e) => this.scene.onKey(e.key, false));
    // Touch and pen (mouse keeps the handlers above).
    trackInputMode();
    this.touch = new TouchInput(
      c,
      () => this.scene,
      (x, y) => document.elementFromPoint(x, y) === c,
      () => this.scene === this.raid,
      () => unlockAudio(),
    );
    // Every press, not just the first: phones suspend audio after calls and app switches.
    window.addEventListener('pointerdown', () => unlockAudio());
  }

  async startRaid(opts: { kind: RaidStartRequest['kind']; raidId?: string; missionId?: number }, replacing?: RaidScene): Promise<void> {
    if (this.startingRaid || this.visiting) return;
    if (replacing ? this.raid !== replacing || this.scene !== replacing : this.raid !== null || this.scene !== this.village) return;
    this.startingRaid = true;
    try {
      let setup: RaidSetup;
      let settle: (engine: import('./raid/engine').RaidEngine) => Promise<RaidOutcome>;
      const online = this.online;
      if (online) {
        let r;
        let dismissLoading: (() => void) | undefined;
        try {
          const msg = { revenge: 'Revenge is a dish best served… now.', daily: "Opening today's challenge…" } as Record<string, string>;
          // Normal scouting uses the existing controls, without a floating loading notice.
          if (!replacing && opts.kind !== 'random') dismissLoading = this.ui.toast(msg[opts.kind] ?? 'Heading out…');
          r = await online.startRaid(opts.kind, opts.raidId, opts.missionId);
        } catch (e) {
          this.ui.toast((e as Error).message, 'bad');
          sfx('error');
          // 426: the server runs newer raid rules than this copy of the game
          if (e instanceof ApiError && e.status === 426) this.ui.showUpdateBar('update');
          if (replacing && this.scene === replacing) this.endRaid();
          return;
        } finally { dismissLoading?.(); }
        setup = r.setup;
        const raidId = r.raidId;
        this.raidId = raidId;
        // the scouting cost is charged by the server; mirror it locally until the next sync
        if (opts.kind === 'random') spend(this.state, 'tuition', SCOUT_COST_PER_DMC * dmcLevel(this.state));
        settle = async (engine) => {
          const res = await online.finishRaid(raidId, engine.inputs);
          this.raidId = null;
          adoptState(this.state, res.state);
          this.pendingNotes.push(...res.notes);
          this.pendingDefenses.push(...res.defenses);
          return res.outcome;
        };
      } else {
        if (opts.kind === 'revenge') return; // nobody raids you offline
        const scoutCost = opts.kind === 'random' ? SCOUT_COST_PER_DMC * dmcLevel(this.state) : 0;
        if (scoutCost > 0 && !spend(this.state, 'tuition', scoutCost)) {
          if (replacing) { this.endRaid(); this.ui.toast('Not enough Tuition to scout another base.', 'bad'); }
          return;
        }
        // scoutCost is stored with the raid so it can be refunded if a game update calls it off
        if (opts.kind === 'daily') setup = dailySetup(this.state);
        else if (opts.kind === 'campaign') {
          try { setup=localSetup(this.state,'campaign',Math.random,opts.missionId??1); }
          catch(e) { this.ui.toast((e as Error).message,'bad');return; }
        }
        else setup = scoutCost > 0 ? { ...localSetup(this.state, opts.kind), scoutCost } : localSetup(this.state, opts.kind);
        savePendingRaid({ setup, inputs: [] });
        settle = async (engine) => {
          savePendingRaid(null); // settled here, not on next launch
          const out = applyRaidOutcome(this.state, setup, engine.result());
          this.save();
          return out;
        };
      }
      if (this.scene !== (replacing ?? this.village)) return; // something else started while we waited
      this.ui.closeModal();
      this.scene.exit();
      this.ui.showVillage(false);
      this.raid = new RaidScene(this, setup, settle);
      this.raid.cam.width = window.innerWidth;
      this.raid.cam.height = window.innerHeight;
      this.scene = this.raid;
      this.raid.enter();
    } finally { this.startingRaid = false; }
  }

  /** Open the layout editor on a slot (0-2). */
  startEditor(slot: number): void {
    this.scene.exit();
    this.ui.closeModal();
    this.ui.showVillage(false);
    this.editor ??= new EditorScene(this);
    this.editor.cam.width = window.innerWidth;
    this.editor.cam.height = window.innerHeight;
    this.editor.open(slot);
    this.scene = this.editor;
    this.ui.showEditor(true);
    this.editor.enter();
    this.editor.dirty = false;
  }

  /** Leave the editor; pass save=true to keep the draft. Returns false if it couldn't be saved. */
  endEditor(save: boolean): boolean {
    const ed = this.editor;
    if (!ed || this.scene !== ed) return true;
    if (save && !ed.save()) return false;
    ed.exit();
    this.village.cam.x = ed.cam.x;
    this.village.cam.y = ed.cam.y;
    this.village.cam.zoom = ed.cam.zoom;
    this.scene = this.village;
    this.ui.showEditor(false);
    this.ui.showVillage(true);
    this.village.enter();
    this.save();
    this.showServerNews();
    return true;
  }

  /** Opens another player's campus, read-only. Online only: offline there is nobody to visit. */
  async startVisit(name: string): Promise<void> {
    const online = this.online;
    if (!online || this.scene !== this.village || this.visiting) return;
    this.visiting = true;
    let info;
    try {
      await online.flush(); // syncing pauses while away, so send anything pending first
      info = await online.visit(name);
    } catch (e) {
      this.ui.toast((e as Error).message, 'bad');
      sfx('error');
      return;
    } finally {
      this.visiting = false;
    }
    if (this.scene !== this.village) return; // something else started while we waited
    this.ui.closeModal();
    this.scene.exit();
    this.ui.showVillage(false);
    this.visit = new VisitScene(this, info);
    this.visit.cam.width = window.innerWidth;
    this.visit.cam.height = window.innerHeight;
    this.scene = this.visit;
    this.ui.showVisit(info);
  }

  /** Fetches a finished raid from the server and plays it back. */
  async watchReplay(id: string): Promise<void> {
    const online = this.online;
    if (!online || this.scene !== this.village || this.visiting) return;
    this.visiting = true;
    let r;
    try {
      await online.flush(); // syncing pauses while away, so send anything pending first
      r = await online.replay(id);
    } catch (e) {
      this.ui.toast((e as Error).message, 'bad');
      sfx('error');
      return;
    } finally {
      this.visiting = false;
    }
    if (this.scene !== this.village) return; // something else started while we waited
    if (simVersionOf(r.setup) !== SIM_VERSION) {
      // The server only serves replays recorded under its own rules, so this copy is out of date.
      this.ui.toast('This replay needs the latest version of the game. Reload to watch it.', 'bad');
      this.ui.showUpdateBar('update');
      return;
    }
    this.ui.closeModal();
    this.playReplay({ setup: r.setup, inputs: r.inputs, attacker: r.attacker, stars: r.stars, destruction: r.destruction });
  }

  /** Plays a raid back in the raid scene. Nothing is deployed, spent or settled. */
  playReplay(data: ReplayData): void {
    if (this.raid) this.raid.exit();
    else {
      this.scene.exit();
      this.ui.showVillage(false);
    }
    this.raid = new RaidScene(this, data.setup, () => Promise.reject(new Error('replay')), data);
    this.raid.cam.width = window.innerWidth;
    this.raid.cam.height = window.innerHeight;
    this.scene = this.raid;
    this.raid.enter();
  }

  endVisit(): void {
    if (!this.visit) return;
    this.visit.exit();
    this.visit = null;
    this.ui.hideVisit();
    this.scene = this.village;
    this.ui.showVillage(true);
    this.village.enter();
    this.save();
    this.showServerNews();
  }

  endRaid(): void {
    if (this.raid) this.raid.exit();
    this.raid = null;
    this.scene = this.village;
    this.ui.showVillage(true);
    this.village.enter();
    this.save();
    this.showServerNews();
  }

  /** Settings: switch graphics quality now. */
  setQuality(q: Quality): void {
    this.quality = q;
    setQuality(q);
    this.dpr = q === 'saver' ? 1 : maxDpr();
    this.frameMon.reset();
    this.resize();
  }

  private frame(now: number): void {
    // Battery saver: draw at most 30 frames a second.
    if (this.quality === 'saver' && now - this.last < 1000 / 30 - 4) {
      requestAnimationFrame((t) => this.frame(t));
      return;
    }
    const realDt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    // Auto: if frames stay slow, draw fewer pixels.
    if (this.quality === 'auto' && this.frameMon.sample(realDt)) {
      const d = lowerDpr(this.dpr);
      if (d) {
        this.dpr = d;
        this.resize();
      }
    }
    const dt = realDt * this.speed();
    const s = this.state;
    s.clock += dt;
    tickEconomy(s, dt);
    tickArmy(s, dt);
    // Online, random events are rolled by the server and arrive with the next sync.
    if (!this.online) tickEvents(s, dt);
    this.scene.update(dt, realDt);
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#3f8a2a';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.scene.draw(ctx, this.dpr);
    if (this.scene === this.village) this.ui.update();
    if (this.online) {
      this.online.tick(realDt);
      this.pushT += realDt;
      if (this.raid && this.raidId && !this.raid.ended && this.pushT > 3) {
        this.pushT = 0;
        this.online.pushInputs(this.raidId, this.raid.engine.inputs);
      }
    } else {
      this.saveTimer += realDt;
      if (this.saveTimer > 5) {
        this.saveTimer = 0;
        this.save();
      }
    }
    requestAnimationFrame((t) => this.frame(t));
  }
}

async function boot(): Promise<void> {
  watchInstall(); // early: the browser's install prompt can arrive any time
  const start = await chooseStart();
  const game = new Game(start);
  (window as unknown as { game: Game }).game = game;
  await game.ui.showLoading();
  if (staleSave) game.ui.showUpdateBar('stale');
  void game.checkForUpdate();
  if (game.offlineSeconds > 60) {
    game.ui.toast(`Welcome back! ${fmtTime(game.offlineSeconds)} passed. Your Admissions Office kept recruiting.`, 'good', 4000);
  }
  if (game.recovered === 'backup') {
    game.ui.popup('Save restored from backup', "Your latest save could not be read, so your campus was restored from the previous session's backup. The unreadable save was kept aside, not deleted.", 'Carry on');
  } else if (game.recovered === 'lost') {
    game.ui.popup('Save could not be read', 'Your save was damaged and there was no backup to fall back on, so this is a fresh campus. The damaged save was kept aside (not deleted) in case it can be repaired.', 'Start over');
  } else if (game.fresh) {
    game.ui.popup(
      'Welcome to Cedarville Clash!',
      `You've been appointed Campus Director. Collect <b>Tuition</b> from the Admissions Office and <b>Coffee</b> from the Coffee Cart, build up campus, train students, and raid rival schools!<br><br>Start by tapping the bubbles over your collectors, then visit the <b>Shop</b>. When ready, hit <b>Attack!</b> to raid Rival State U.`,
      "Let's go, Jackets!",
    );
  } else if (!game.online) {
    const msg = checkChapelSkip(game.state);
    if (msg) game.ui.popup('A note from the Chapel office', msg, 'I will do better');
  }
  if (game.online) game.showServerNews();
  game.ui.checkWhatsNew(game.fresh);
}

void boot();
