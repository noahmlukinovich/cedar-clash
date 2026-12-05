import { describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb, type DB, type UserRow } from '../server/db';
import { baseFromState, finishRaid, newPlayerState, startRaid } from '../server/game';
import { SIM_VERSION } from '../src/raid/engine';

const NOW = 1_800_000_000_000;
function player(db:DB,name:string,dmc:number,trophies=1000):number {
  const s=newPlayerState(name,NOW);s.buildings.find(b=>b.type==='dmc')!.level=dmc;
  s.campaignDone=true;s.campaign[0].stars=1;s.resources.tuition=100000;s.army={freshman:10};s.trainQueue=[];s.events=[];s.nextEventCheck=1e9;
  db.st.insertUser.run(name,'test-fixture',NOW,JSON.stringify(s),NOW);
  const id=(db.st.userByName.get(name) as unknown as UserRow).id;
  s.trophies=trophies;s.bestTrophies=trophies;
  db.raw.prepare('UPDATE users SET state=?, dmc=?, trophies=? WHERE id=?').run(JSON.stringify(s),dmc,trophies,id);
  return id;
}
function skip(db:DB,id:number,now=NOW+1) {
  const raid=startRaid(db,id,now,'random',undefined,SIM_VERSION);
  finishRaid(db,id,now+1,raid.raidId,[{t:0,k:'end'}]);
  return raid;
}
function state(db:DB,id:number){return JSON.parse((db.st.userById.get(id) as unknown as UserRow).state);}

describe('server scouting sequence and real-player DMC floor',()=>{
  it('shows every same-DMC player first, then real/computer/real/computer without repeats',()=>{
    const db=openDb(':memory:');try {
      const a=player(db,'Attacker',7),s1=player(db,'Same A',7,50000),s2=player(db,'Same B',7,1);
      player(db,'Six A',6);player(db,'Six B',6);player(db,'Eight',8);
      player(db,'Too low',4);player(db,'Very low',2);
      const shield=player(db,'Shielded seven',7),lock=player(db,'Locked seven',7);
      db.raw.prepare('UPDATE users SET shield_until=? WHERE id=?').run(NOW+100000,shield);
      db.raw.prepare('UPDATE users SET locked_until=? WHERE id=?').run(NOW+100000,lock);
      const first=[skip(db,a),skip(db,a)];
      expect(new Set(first.map(r=>r.setup.defender?.name))).toEqual(new Set(['Same A','Same B']));
      expect(first.every(r=>r.setup.kind==='player'&&r.setup.base.dmc===7)).toBe(true);
      const next=Array.from({length:6},()=>skip(db,a));
      expect(next.map(r=>r.setup.kind)).toEqual(['player','random','player','random','player','random']);
      expect(next.filter(r=>r.setup.kind==='player').map(r=>r.setup.base.dmc).sort()).toEqual([6,6,8]);
      expect(skip(db,a).setup.kind).toBe('random');
      expect((db.st.userById.get(s1) as unknown as UserRow).locked_until).toBe(0);
      expect((db.st.userById.get(s2) as unknown as UserRow).locked_until).toBe(0);
    } finally {db.close();}
  });
  it('does not hide same-DMC players beyond twelve trophy-near candidates',()=>{
    const db=openDb(':memory:');try {
      const a=player(db,'Attacker',7);
      for(let i=0;i<20;i++)player(db,`Close six ${i}`,6,1000+i);
      for(let i=0;i<14;i++)player(db,`Far seven ${i}`,7,20000+i);
      const seen=new Set<string>();
      for(let i=0;i<14;i++){const r=skip(db,a);expect(r.setup.base.dmc).toBe(7);expect(r.setup.kind).toBe('player');seen.add(r.setup.defender!.name);}
      expect(seen.size).toBe(14);expect(skip(db,a).setup.base.dmc).toBe(6);expect(skip(db,a).setup.kind).toBe('random');
    } finally {db.close();}
  });
  it('blocks real targets below DMC minus two, even if the cached DMC says otherwise',()=>{
    const db=openDb(':memory:');try {
      const a=player(db,'Attacker',8);player(db,'Too low five',5);const wrong=player(db,'Stale two',2);
      db.raw.prepare('UPDATE users SET dmc=8 WHERE id=?').run(wrong);
      player(db,'Boundary six',6);
      const first=skip(db,a);expect(first.setup.kind).toBe('player');expect(first.setup.base.dmc).toBe(6);
      for(let i=0;i<5;i++)expect(skip(db,a).setup.kind).toBe('random');
    } finally {db.close();}
  });
  it('allows a DMC 2 player to scout and attack a DMC 8 real campus',()=>{
    const db=openDb(':memory:');try {
      const low=player(db,'Low',2);player(db,'High',8,90000);
      const raid=startRaid(db,low,NOW+1,'random',undefined,SIM_VERSION);
      expect(raid.setup).toMatchObject({kind:'player',base:{dmc:8},attackerDmc:2});
      const fin=finishRaid(db,low,NOW+2,raid.raidId,[{t:0,k:'troop',type:'freshman',x:1,y:1},{t:1,k:'end'}]);
      expect(fin.outcome.cancelled).toBe(false);
    } finally {db.close();}
  });
  it('keeps search progress across server restarts and independent tabs',()=>{
    const dir=mkdtempSync(join(tmpdir(),'cedar-scout-')),path=join(dir,'game.db');let db=openDb(path);
    try {
      const a=player(db,'Attacker',7);player(db,'Same',7);player(db,'Other',6);
      expect(skip(db,a).setup.base.dmc).toBe(7);db.close();db=openDb(path);
      expect(skip(db,a).setup).toMatchObject({kind:'player',base:{dmc:6}});db.close();db=openDb(path);
      expect(skip(db,a).setup.kind).toBe('random');
    } finally {db.close();rmSync(dir,{recursive:true,force:true});}
  });
  it('uses computers when no real player is eligible and resumes a real turn when one becomes available',()=>{
    const db=openDb(':memory:');try {
      const a=player(db,'Attacker',8);player(db,'Low',2);const target=player(db,'Shielded',6);
      db.raw.prepare('UPDATE users SET shield_until=? WHERE id=?').run(NOW+100000,target);
      for(let i=0;i<3;i++)expect(skip(db,a).setup.kind).toBe('random');
      db.raw.prepare('UPDATE users SET shield_until=0 WHERE id=?').run(target);
      expect(skip(db,a).setup).toMatchObject({kind:'player',base:{dmc:6}});expect(skip(db,a).setup.kind).toBe('random');
    } finally {db.close();}
  });
  it('does not let a newly available same-DMC player interrupt a scheduled computer turn',()=>{
    const db=openDb(':memory:');try {
      const a=player(db,'Attacker',7);player(db,'Six',6);expect(skip(db,a).setup.base.dmc).toBe(6);
      player(db,'New seven',7);expect(skip(db,a).setup.kind).toBe('random');expect(skip(db,a).setup.base.dmc).toBe(7);
    } finally {db.close();}
  });
  it('resets the same-DMC-first phase after an actual attack or a DMC change',()=>{
    const db=openDb(':memory:');try {
      const a=player(db,'Attacker',7);player(db,'Six',6);
      const battle=startRaid(db,a,NOW+1,'random',undefined,SIM_VERSION);
      finishRaid(db,a,NOW+2,battle.raidId,[{t:0,k:'troop',type:'freshman',x:1,y:1},{t:1,k:'end'}]);
      player(db,'New seven',7);expect(skip(db,a).setup.base.dmc).toBe(7);
      const s=state(db,a);s.buildings.find((b:any)=>b.type==='dmc').level=8;
      db.raw.prepare('UPDATE users SET state=?,dmc=8 WHERE id=?').run(JSON.stringify(s),a);player(db,'Eight',8);
      expect(skip(db,a).setup.base.dmc).toBe(8);
    } finally {db.close();}
  });
  it('starts with same-DMC players again after the one-hour repeat window expires',()=>{
    const db=openDb(':memory:');try {
      const a=player(db,'Attacker',7);player(db,'Same',7);player(db,'Other',6);
      skip(db,a);skip(db,a);expect(skip(db,a).setup.kind).toBe('random');
      expect(skip(db,a,NOW+3600005).setup.base.dmc).toBe(7);
    } finally {db.close();}
  });
  it('blocks a high-level revenge against a low-level attacker without charging or locking them',()=>{
    const db=openDb(':memory:');try {
      const low=player(db,'Low',2),high=player(db,'High',8);
      const attack=startRaid(db,low,NOW+1,'random',undefined,SIM_VERSION);
      finishRaid(db,low,NOW+2,attack.raidId,[{t:0,k:'troop',type:'freshman',x:1,y:1},{t:1,k:'end'}]);
      const before=state(db,high).resources.tuition;
      expect(()=>startRaid(db,high,NOW+3,'revenge',attack.raidId,SIM_VERSION)).toThrow(/two DMC levels/);
      expect(state(db,high).resources.tuition).toBe(before);expect((db.st.userById.get(low) as unknown as UserRow).locked_until).toBe(0);
    } finally {db.close();}
  });
  it('voids and refunds an old out-of-range real raid without spending troops or defender resources',()=>{
    const db=openDb(':memory:');try {
      const high=player(db,'High',8),low=player(db,'Low',2);
      const raid=startRaid(db,high,NOW+1,'random',undefined,SIM_VERSION);
      const original=state(db,low),old={...raid.setup,kind:'player',base:baseFromState(original,'Low',1000)};
      delete old.scouting;delete old.attackerDmc;
      db.raw.prepare('UPDATE raids SET defender=?,setup=? WHERE id=?').run(low,JSON.stringify(old),raid.raidId);
      const before=state(db,high),fin=finishRaid(db,high,NOW+2,raid.raidId,[{t:0,k:'troop',type:'freshman',x:1,y:1}]);
      expect(fin.outcome.cancelled).toBe(true);expect(fin.state.army).toEqual(before.army);
      expect(fin.state.resources.tuition).toBe(before.resources.tuition+raid.setup.scoutCost!);
      expect(state(db,low).resources).toEqual(original.resources);
    } finally {db.close();}
  });
  it('retains selection-time eligibility if the attacker upgrades on a second device mid-raid',()=>{
    const db=openDb(':memory:');try {
      const a=player(db,'Attacker',6);player(db,'Four',4);
      const raid=startRaid(db,a,NOW+1,'random',undefined,SIM_VERSION);expect(raid.setup.attackerDmc).toBe(6);
      const s=state(db,a);s.buildings.find((b:any)=>b.type==='dmc').level=8;
      db.raw.prepare('UPDATE users SET state=?,dmc=8 WHERE id=?').run(JSON.stringify(s),a);
      const fin=finishRaid(db,a,NOW+2,raid.raidId,[{t:0,k:'troop',type:'freshman',x:1,y:1},{t:1,k:'end'}]);expect(fin.outcome.cancelled).toBe(false);
    } finally {db.close();}
  });
  it('does not advance a search or lock a defender when scouting payment fails',()=>{
    const db=openDb(':memory:');try {
      const a=player(db,'Attacker',7),target=player(db,'Same',7),s=state(db,a);s.resources.tuition=0;
      db.raw.prepare('UPDATE users SET state=? WHERE id=?').run(JSON.stringify(s),a);
      expect(()=>startRaid(db,a,NOW+1,'random',undefined,SIM_VERSION)).toThrow(/Tuition/);
      expect(db.st.latestRaidOf.get(a)).toBeUndefined();expect((db.st.userById.get(target) as unknown as UserRow).locked_until).toBe(0);
    } finally {db.close();}
  });
  it('continues the same-DMC phase when an unfinished scout is automatically settled',()=>{
    const db=openDb(':memory:');try {
      const a=player(db,'Attacker',7);player(db,'Same A',7);player(db,'Same B',7);player(db,'Other',6);
      const first=startRaid(db,a,NOW+1,'random',undefined,SIM_VERSION),second=startRaid(db,a,NOW+2,'random',undefined,SIM_VERSION);
      expect(first.setup.base.dmc).toBe(7);expect(second.setup.base.dmc).toBe(7);expect(second.setup.defender?.name).not.toBe(first.setup.defender?.name);
      expect(startRaid(db,a,NOW+3,'random',undefined,SIM_VERSION).setup.base.dmc).toBe(6);
    } finally {db.close();}
  });
});
