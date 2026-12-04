import { describe, expect, it } from 'vitest';
import { RIVAL_COLLEGES } from '../src/config/humor';
import { BUILDINGS, maxCount, maxLevelForDmc } from '../src/config/buildings';
import type { BuildingType } from '../src/config/types';
import { COLLEGE_PLANS, generateCollegeBase } from '../src/raid/collegeBases';
import { RaidSim } from '../src/raid/sim';
import { footprint, LEVEL1 } from './helpers';
import { Rng } from '../src/core/rng';
import { campaignBase } from '../src/game/campaign';
import { rivalStateU } from '../src/raid/basegen';
import { baseForMatchup, findRival } from '../src/raid/matchmaking';

// Exercise the actual scouting path so a name added to an unused list cannot pass.
describe('additional rival campuses', () => {
  it('scouts all ten schools with the matching mascot while retaining fictional opponents and matched stakes', () => {
    const rng = new Rng(76), seen = new Set<string>();
    let fictional = false;
    for (let i = 0; i < 600 && (seen.size < RIVAL_COLLEGES.length || !fictional); i++) {
      const matchup = findRival(700, 3, () => rng.next());
      const base = baseForMatchup(matchup);
      const college = RIVAL_COLLEGES.find(c => c.name === base.name);
      if (college) {
        seen.add(college.name);
        expect(base.campusId).toBe(COLLEGE_PLANS[matchup.college!].id);
        expect(base.tagline).toContain(college.mascot);
        expect(base.tagline).toContain(COLLEGE_PLANS[matchup.college!].goal);
        expect(base).toMatchObject({ dmc: matchup.dmc, trophiesWin: matchup.trophiesWin, trophiesLose: matchup.trophiesLose, difficulty: matchup.difficulty });
        expect(generateCollegeBase(matchup.college!, { dmc: matchup.dmc, seed: matchup.seed, strength: matchup.strength }).pieces).toEqual(base.pieces);
      } else fictional = true;
    }
    expect(seen.size).toBe(10);
    expect(fictional).toBe(true);
  });

  it('builds ten unique legal defenses at every DMC, with allowed counts, levels and deployment space', () => {
    const seen = new Set<string>();
    for (let i=0;i<10;i++) for (let dmc=1;dmc<=8;dmc++) for (const seed of [76,7601,9999]) {
      const base=generateCollegeBase(i,{dmc,seed,strength:.6});
      footprint(base);
      expect(base).toEqual(generateCollegeBase(i,{dmc,seed,strength:.6}));
      for(const type of Object.keys(BUILDINGS) as BuildingType[]) {
        const pieces=base.pieces.filter(p=>p.type===type);
        if(type!=='lake')expect(pieces.length).toBeLessThanOrEqual(maxCount(type,dmc));
        for(const p of pieces)expect(p.level).toBeLessThanOrEqual(maxLevelForDmc(type,dmc));
        if(BUILDINGS[type].category==='defense'||['registrar','rinnova','dmc'].includes(type))expect(pieces.length).toBe(maxCount(type,dmc));
      }
      const sim=new RaidSim(base,{troopLevels:LEVEL1,heroLevels:{prof:1,president:1},ringBySpring:false,wind:false,elephant:false,seed:1});
      expect([...sim.forbid].filter(v=>!v).length).toBeGreaterThan(160);
      if(dmc===8&&seed===76)seen.add(JSON.stringify(base.pieces));
    }
    expect(seen.size).toBe(10);
  });

  it('keeps the fixed campaign and tutorial identities', () => {
    expect(rivalStateU().name).toBe('Rival State U');
    expect(campaignBase(1).name).toBe('Rival State U');
    expect(campaignBase(10).name).toBe('Finals Fortress');
    expect(campaignBase(1).campusId).toBeUndefined();
    expect(campaignBase(10).campusId).toBeUndefined();
  });
});
