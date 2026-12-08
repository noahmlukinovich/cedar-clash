import { describe, expect, it, vi } from 'vitest';
import { RaidScene } from '../src/raid/raidScene';
import { RaidEngine } from '../src/raid/engine';
import { localSetup, applyRaidOutcome } from '../src/raid/outcome';
import { newGame } from '../src/game/state';
import { SCOUT_COST_PER_DMC } from '../src/config/balance';
import { dmcLevel, spend } from '../src/game/economy';

vi.mock('../src/core/audio', () => ({ sfx: vi.fn() }));

function fixture() {
  const state = newGame();
  state.resources.tuition = 1000;
  const setup = localSetup(state, 'random');
  const engine = new RaidEngine(setup);
  const next = { disabled: false, textContent: '' };
  const game = { state, ui: { toast: vi.fn(() => vi.fn()) }, endRaid: vi.fn(), startRaid: vi.fn(async () => { spend(state, 'tuition', SCOUT_COST_PER_DMC * dmcLevel(state)); }) };
  const scene = Object.assign(Object.create(RaidScene.prototype), {
    game, setup, engine, notices: [], noticeTimers: [], ended: false, replay: null, down: { deploying: true },
    hudEls: { end: { setAttribute: vi.fn() } }, hud: { querySelector: () => next },
    settle: vi.fn(async () => applyRaidOutcome(state, setup, engine.result())),
  });
  return { scene, game, engine, next };
}

describe('Next Base scouting', () => {
  it('settles a skip without army or trophy losses and charges only the next scouting fee', async () => {
    const { scene, game, engine } = fixture();
    const before = structuredClone(game.state);
    await scene.nextBase();
    expect(engine.result().deployedAny).toBe(false);
    expect(game.state.army).toEqual(before.army);
    expect(game.state.spells).toEqual(before.spells);
    expect(game.state.heroes).toEqual(before.heroes);
    expect(game.state.trophies).toBe(before.trophies);
    expect(game.state.resources.tuition).toBe(before.resources.tuition - SCOUT_COST_PER_DMC * dmcLevel(game.state));
    expect(game.startRaid).toHaveBeenCalledTimes(1);
    expect(game.startRaid).toHaveBeenCalledWith({ kind: 'random' }, scene);
    expect(game.endRaid).not.toHaveBeenCalled();
  });
  it.each(['troop', 'hero', 'spell'])('cannot skip after a %s was deployed', async k => {
    const { scene, game, engine } = fixture();
    engine.spells.allnighter = 1;
    engine.setup.heroes.prof = 1;
    const input = k === 'troop' ? { t: 0, k: 'troop' as const, type: 'freshman' as const, x: 1, y: 1 } :
      k === 'hero' ? { t: 0, k: 'hero' as const, type: 'prof' as const, x: 1, y: 1 } :
      { t: 0, k: 'spell' as const, type: 'allnighter' as const, x: 1, y: 1 };
    expect(engine.apply(input)).toBeTruthy();
    expect(engine.deployedAny).toBe(true);
    await scene.nextBase();
    expect(scene.settle).not.toHaveBeenCalled();
    expect(game.startRaid).not.toHaveBeenCalled();
  });
  it.each(['campaign', 'daily', 'elephant', 'revenge', 'replay'])('does not skip %s', async mode => {
    const { scene } = fixture();
    if (mode === 'replay') scene.replay = {};
    else if (mode === 'revenge') { scene.setup.kind = 'player'; scene.setup.defender = { revenge: true }; }
    else scene.setup.kind = mode;
    await scene.nextBase();
    expect(scene.settle).not.toHaveBeenCalled();
  });
  it('does not leave the current base if the next search is unaffordable', async () => {
    const { scene, game } = fixture();
    game.state.resources.tuition = 0;
    await scene.nextBase();
    expect(scene.settle).not.toHaveBeenCalled();
    expect(game.endRaid).not.toHaveBeenCalled();
    expect(scene.ended).toBe(false);
  });
  it('locks deployment and repeated clicks while awaiting settlement', async () => {
    const { scene, game, next } = fixture();
    let resolve!: () => void;
    scene.settle = vi.fn(() => new Promise<void>(r => { resolve = r; }));
    const first = scene.nextBase();
    await scene.nextBase();
    expect(next.disabled).toBe(true);
    expect(scene.down).toBeNull();
    expect(scene.ended).toBe(true);
    expect(scene.settle).toHaveBeenCalledTimes(1);
    expect(game.startRaid).not.toHaveBeenCalled();
    resolve(); await first;
    expect(game.startRaid).toHaveBeenCalledTimes(1);
  });
  it('returns home with an escaped error and does not start another search if settlement fails', async () => {
    const { scene, game } = fixture();
    scene.settle = vi.fn().mockRejectedValue(new Error('<offline>'));
    await scene.nextBase();
    expect(game.endRaid).toHaveBeenCalledTimes(1);
    expect(game.startRaid).not.toHaveBeenCalled();
    expect(game.ui.toast).toHaveBeenCalledWith(expect.stringContaining('&lt;offline&gt;'), 'bad');
  });
});
