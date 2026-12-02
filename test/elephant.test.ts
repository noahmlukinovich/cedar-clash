import { describe, expect, it } from 'vitest';
import { MAX_DMC } from '../src/config/balance';
import { Rng } from '../src/core/rng';
import { newGame } from '../src/game/state';
import { RaidEngine, elephantTroops, replayRaid, SIM_VERSION, type RaidSetup } from '../src/raid/engine';
import { applyRaidOutcome, localSetup } from '../src/raid/outcome';

function eventAt(dmc: number) {
  const state = newGame();
  state.buildings.find(b => b.type === 'dmc')!.level = dmc;
  state.events = [{ type: 'elephantrun', end: state.clock + 600 }];
  state.army = { freshman: 7, athlete: 3 };
  const rng = new Rng(123 + dmc);
  const setup = localSetup(state, 'elephant', () => rng.next());
  return { state, setup };
}

describe('Elephant Run DMC scaling', () => {
  for (let dmc = 1; dmc <= MAX_DMC; dmc++) {
    it(`lends ${dmc * 30} free Freshmen at DMC ${dmc}, with a matching campus`, () => {
      const { setup } = eventAt(dmc);
      expect(setup.base.dmc).toBe(dmc);
      expect(setup.simVersion).toBe(SIM_VERSION);
      const engine = new RaidEngine(setup);
      expect(engine.troops).toEqual({ freshman: dmc * 30 });
      expect(engine.spells).toEqual({});
      expect(engine.availableHeroes()).toEqual([]);
      expect(engine.timeLeft).toBe(90);
      for (let i = 0; i < dmc * 30; i++) {
        expect(engine.apply({ t: 0, k: 'troop', type: 'freshman', x: 1, y: 1 })).toBeTruthy();
      }
      expect(engine.apply({ t: 0, k: 'troop', type: 'freshman', x: 1, y: 1 })).toBe(false);
      expect(engine.sim.units.length).toBe(dmc * 30);
    });
  }
  it('keeps the event army out of the player army and replays identically at DMC 8', () => {
    const { state, setup } = eventAt(8);
    const before = structuredClone({ army: state.army, spells: state.spells, heroes: state.heroes });
    const engine = new RaidEngine(setup);
    for (let i = 0; i < 36; i++) engine.apply({ t: 0, k: 'troop', type: 'freshman', x: 1, y: 1 });
    for (let i = 0; i < 30; i++) engine.step();
    engine.apply({ t: 0, k: 'end' });
    const replay = replayRaid(JSON.parse(JSON.stringify(setup)) as RaidSetup, JSON.parse(JSON.stringify(engine.inputs)));
    expect(replay).toEqual(engine.result());
    expect(replay.usedTroops).toEqual({});
    expect(replay.usedSpells).toEqual({});
    expect(replay.heroHp).toEqual({});
    applyRaidOutcome(state, setup, replay);
    expect({ army: state.army, spells: state.spells, heroes: state.heroes }).toEqual(before);
    expect(state.events.some(e => e.type === 'elephantrun')).toBe(false);
  });
  it('keeps an undeployed event available when cancelled', () => {
    const { state, setup } = eventAt(8);
    const engine = new RaidEngine(setup);
    engine.apply({ t: 0, k: 'end' });
    expect(applyRaidOutcome(state, setup, engine.result()).cancelled).toBe(true);
    expect(state.events.some(e => e.type === 'elephantrun')).toBe(true);
  });
  it('leaves normal raid army counts alone', () => {
    const { setup } = eventAt(8);
    for (const kind of ['random', 'campaign', 'player', 'daily'] as const) {
      const normal = new RaidEngine({ ...setup, kind });
      expect(normal.troops).toEqual(setup.army);
    }
  });
  it('clamps out-of-range DMC values', () => {
    expect(elephantTroops(0)).toBe(30);
    expect(elephantTroops(100)).toBe(240);
  });
});
