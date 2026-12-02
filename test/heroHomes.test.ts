import { describe, expect, it } from 'vitest';
import { BUILDINGS, SHOP_TABS } from '../src/config/buildings';
import { applyAction } from '../src/game/actions';
import { heroAvailable, heroUnlocked, tickArmy } from '../src/game/army';
import { buildCheck, canPlace, tickEconomy, upgradeCheck } from '../src/game/economy';
import { mergeHeroHomes } from '../src/game/heroHomes';
import { isComplete, snapshot } from '../src/game/layouts';
import { migrate } from '../src/game/save';
import { type BuildingInst, type GameState, newGame, SAVE_VERSION } from '../src/game/state';
import { generateBase } from '../src/raid/basegen';
import { localSetup } from '../src/raid/outcome';
import { publicPlayerProfile } from '../src/game/profile';

function home(s: GameState, type: 'faculty'|'presidents', level=1): BuildingInst {
  for(let y=2;y<35;y++)for(let x=2;x<35;x++)if(canPlace(s,type,x,y)) {
    const b={id:s.nextId++,type,x,y,level};s.buildings.push(b);return b;
  }
  throw new Error('No space');
}
function oldState() {
  const s=newGame();s.version=5;s.buildings.find(b=>b.type==='dmc')!.level=5;
  s.heroes.prof={level:4,hpFrac:.43,upgrade:{to:5,end:450,total:240}};
  s.heroes.president={level:2,hpFrac:.6,upgrade:{to:3,end:650,total:300}};
  return s;
}

describe('Founder’s Hall migration',()=>{
  it('combines both homes in place, preserving hero progress and all saved layouts',()=>{
    const s=oldState(),faculty=home(s,'faculty'),president=home(s,'presidents');
    s.layouts=[{name:'A',pos:snapshot(s.buildings)},{name:'B',pos:snapshot(s.buildings)},null];
    const heroes=structuredClone(s.heroes),other=s.buildings.filter(b=>!['faculty','presidents'].includes(b.type));
    const loaded=migrate(JSON.parse(JSON.stringify(s)));
    expect(loaded.version).toBe(SAVE_VERSION);
    expect(loaded.buildings.filter(b=>b.type==='faculty')).toEqual([{...faculty,level:2}]);
    expect(loaded.buildings.some(b=>b.type==='presidents')).toBe(false);
    expect(loaded.buildings.filter(b=>b.type!=='faculty')).toEqual(other);
    expect(loaded.heroes).toEqual(heroes);
    for(const l of loaded.layouts)if(l){expect(l.pos[faculty.id]).toEqual({x:faculty.x,y:faculty.y});expect(l.pos[president.id]).toBeUndefined();}
    expect(isComplete(loaded,0)).toBe(true);expect(isComplete(loaded,1)).toBe(true);
    expect(migrate(JSON.parse(JSON.stringify(loaded)))).toEqual(loaded);
    expect(heroUnlocked(loaded,'prof')).toBe(true);expect(heroUnlocked(loaded,'president')).toBe(true);
  });
  it('keeps a Faculty Office owner at Hall 1',()=>{
    const s=oldState();const b=home(s,'faculty');const loaded=migrate(s);
    expect(loaded.buildings.find(x=>x.id===b.id)?.level).toBe(1);
    expect(heroUnlocked(loaded,'prof')).toBe(true);expect(heroUnlocked(loaded,'president')).toBe(false);
  });
  it('converts a President’s House when it is the only old home',()=>{
    const s=oldState(),b=home(s,'presidents');s.layouts=[{name:'A',pos:snapshot(s.buildings)},null,null];
    const loaded=migrate(s);expect(loaded.buildings.find(x=>x.id===b.id)).toMatchObject({type:'faculty',level:2,x:b.x,y:b.y});
    expect(isComplete(loaded,0)).toBe(true);
  });
  it('carries President’s House construction into the Hall 2 upgrade',()=>{
    const s=oldState();home(s,'faculty');const p=home(s,'presidents',0);p.upgrade={to:1,end:240,total:240};
    const loaded=migrate(s),hall=loaded.buildings.find(b=>b.type==='faculty')!;
    expect(hall).toMatchObject({level:1,upgrade:{to:2,end:240,total:240}});
    expect(heroUnlocked(loaded,'prof')).toBe(true);expect(heroUnlocked(loaded,'president')).toBe(false);
    loaded.clock=241;tickEconomy(loaded,241);expect(hall.level).toBe(2);expect(heroUnlocked(loaded,'president')).toBe(true);
  });
  it('keeps pending first construction locked until it finishes',()=>{
    const s=oldState(),b=home(s,'faculty',0);b.upgrade={to:1,end:90,total:90};const loaded=migrate(s);
    expect(heroUnlocked(loaded,'prof')).toBe(false);expect(loaded.buildings.find(x=>x.id===b.id)?.upgrade).toEqual(b.upgrade);
  });
  it('combines two initial projects without finishing earlier than either timer',()=>{
    const s=oldState(),f=home(s,'faculty',0),p=home(s,'presidents',0);f.upgrade={to:1,end:90,total:90};p.upgrade={to:1,end:240,total:240};
    const loaded=migrate(s),hall=loaded.buildings.find(b=>b.type==='faculty')!;
    expect(hall).toMatchObject({level:0,upgrade:{to:2,end:240,total:240}});
    expect(heroUnlocked(loaded,'president')).toBe(false);
  });
  it('does not reset current Hall upgrades when loaded again',()=>{
    const s=newGame(),b=home(s,'faculty');b.upgrade={to:2,end:900,total:240};mergeHeroHomes(s);mergeHeroHomes(s);
    expect(b.upgrade).toEqual({to:2,end:900,total:240});
  });
});

describe('shared hero home progression',()=>{
  it('gates Hall 1 at DMC 3 and Hall 2 at DMC 5 and exposes only one shop building',()=>{
    const s=newGame();s.resources.tuition=1e6;expect(buildCheck(s,'faculty')).toContain('3');
    s.buildings.find(b=>b.type==='dmc')!.level=3;const b=home(s,'faculty');
    expect(upgradeCheck(s,b)).toContain('5');expect(buildCheck(s,'presidents')).toContain('Founder');
    expect(SHOP_TABS.flatMap(t=>t.types).filter(t=>t==='faculty')).toHaveLength(1);
    expect(SHOP_TABS.flatMap(t=>t.types)).not.toContain('presidents');
    s.buildings.find(b=>b.type==='dmc')!.level=5;expect(applyAction(s,{k:'upgrade',id:b.id}).err).toBeUndefined();
    expect(b.upgrade?.to).toBe(2);expect(heroUnlocked(s,'president')).toBe(false);
    s.clock=b.upgrade!.end;tickEconomy(s,240);expect(heroUnlocked(s,'president')).toBe(true);
    expect(BUILDINGS.faculty.levels.map(l=>l.cost)).toEqual([8000,40000]);
    expect(BUILDINGS.faculty.levels.map(l=>l.hp)).toEqual([600,1500]);
  });
  it('keeps independent hero upgrades, healing and battle availability',()=>{
    const s=newGame();s.buildings.find(b=>b.type==='dmc')!.level=5;home(s,'faculty',2);s.resources.chapel=1000;
    expect(applyAction(s,{k:'heroUpgrade',type:'prof'}).err).toBeUndefined();
    expect(heroAvailable(s,'prof')).toBe(false);expect(heroAvailable(s,'president')).toBe(true);
    expect(applyAction(s,{k:'heroUpgrade',type:'president'}).err).toBeUndefined();
    expect(s.heroes.prof.upgrade).toBeDefined();expect(s.heroes.president.upgrade).toBeDefined();
    s.clock=Math.max(s.heroes.prof.upgrade!.end,s.heroes.president.upgrade!.end)+1;tickArmy(s,s.clock);expect(s.heroes.prof.level).toBe(2);expect(s.heroes.president.level).toBe(2);
  });
  it('includes unlocked residents in raids and profiles but excludes the locked President',()=>{
    const s=newGame(),hall=home(s,'faculty');s.buildings.find(b=>b.type==='dmc')!.level=5;
    expect(localSetup(s,'random',()=>.4).heroes).toHaveProperty('prof');
    expect(localSetup(s,'random',()=>.4).heroes).not.toHaveProperty('president');
    expect(publicPlayerProfile(s).heroLevels).not.toHaveProperty('president');
    hall.level=2;expect(localSetup(s,'random',()=>.4).heroes).toHaveProperty('president');
    expect(publicPlayerProfile(s).heroLevels).toHaveProperty('president');
  });
  it('generates rivals with one shared hero home and no retired house at every DMC',()=>{
    let seen=0;
    for(let dmc=1;dmc<=8;dmc++) {
      const b=generateBase({dmc,seed:37,strength:1});
      expect(b.pieces.some(p=>p.type==='presidents')).toBe(false);
      const halls=b.pieces.filter(p=>p.type==='faculty');expect(halls.length).toBeLessThanOrEqual(dmc>=3?1:0);seen+=halls.length;
      if(halls.length)expect(halls[0].level).toBe(dmc>=5?2:1);
    }
    expect(seen).toBeGreaterThan(0);
  });
});
