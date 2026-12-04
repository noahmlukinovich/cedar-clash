import { describe, expect, it } from 'vitest';
import { CAMPAIGN_MISSIONS, CAMPAIGN_REWARDS, freshCampaign } from '../src/config/campaign';
import { campaignBase, campaignRemaining, campaignStars, campaignUnlocked, readCampaign, recordCampaign } from '../src/game/campaign';
import { checkAchievements } from '../src/game/achievements';
import { caps } from '../src/game/economy';
import { migrate } from '../src/game/save';
import { newGame, SAVE_VERSION } from '../src/game/state';
import { applyRaidOutcome, localSetup } from '../src/raid/outcome';
import { replayRaid, type RaidResult } from '../src/raid/engine';
import { footprint } from './helpers';

function result(stars:number,tuition=400,coffee=300):RaidResult {
 const setup=localSetup(newGame(),'campaign');
 return {...replayRaid(setup,[{t:0,k:'end'}]),stars,destruction:stars/3,deployedAny:true,loot:{tuition,coffee},usedTroops:{freshman:1}};
}

describe('campus campaign',()=>{
 it('has ten fixed legal campuses with the approved star rewards',()=>{
  expect(CAMPAIGN_MISSIONS).toHaveLength(10);expect(CAMPAIGN_REWARDS.map(r=>[r.stars,r.reward])).toEqual([[3,15],[9,40],[18,70],[24,150],[30,300]]);
  const layouts=new Set<string>();for(const m of CAMPAIGN_MISSIONS){const a=campaignBase(m.id);expect(a).toEqual(campaignBase(m.id));expect(()=>footprint(a)).not.toThrow();layouts.add(JSON.stringify(a.pieces));expect(a.trophiesWin).toBe(0);expect(a.trophiesLose).toBe(0);}expect(layouts.size).toBe(10);
 });
 it('unlocks one stage at a time and rejects missing, invalid and locked mission numbers',()=>{
  const s=newGame();expect(campaignUnlocked(s,1)).toBe(true);expect(()=>localSetup(s,'campaign',Math.random,2)).toThrow(/previous/);
  for(const id of [0,-1,1.5,11,NaN,Infinity])expect(campaignUnlocked(s,id)).toBe(false);
  for(let id=1;id<=10;id++){expect(campaignUnlocked(s,id)).toBe(true);recordCampaign(s,id,1,{tuition:0,coffee:0});}
  expect(campaignStars(s)).toBe(10);expect(s.campaignDone).toBe(true);
 });
 it('counts only best stars, caps at thirty and pays each milestone once',()=>{
  const s=newGame();s.resources.chapel=0;s.buildings.find(b=>b.type==='dmc')!.level=8;s.achievements={dmc3:true,dmc5:true,dmc8:true};
  for(let id=1;id<=10;id++)recordCampaign(s,id,3,{tuition:0,coffee:0});
  expect(campaignStars(s)).toBe(30);checkAchievements(s);expect(s.resources.chapel).toBe(575);
  recordCampaign(s,1,1,{tuition:0,coffee:0});checkAchievements(s);expect(campaignStars(s)).toBe(30);expect(s.resources.chapel).toBe(575);
  expect(CAMPAIGN_REWARDS.every(r=>s.achievements[r.id])).toBe(true);
 });
 it('settles finite loot and new best stars without trophies, then prevents bonus and storage farming',()=>{
  const s=newGame();s.resources.tuition=0;s.resources.coffee=0;s.army={freshman:10};s.trophies=100;
  const setup=localSetup(s,'campaign'),first=applyRaidOutcome(s,setup,result(3));
  expect(first).toMatchObject({gotT:400,gotC:300,trophyDelta:0,campaign:{missionId:1,bestStars:3,totalStars:3}});
  const chapel=s.resources.chapel;
  const again=applyRaidOutcome(s,localSetup(s,'campaign'),result(3,99999,99999));
  expect(again).toMatchObject({tuition:200,coffee:100,chapel:0});expect(s.resources.chapel).toBe(chapel);expect(s.trophies).toBe(100);
  expect(campaignRemaining(s,1)).toEqual({tuition:0,coffee:0});
  expect(applyRaidOutcome(s,setup,result(3))).toMatchObject({gotT:0,gotC:0,chapel:0});
  s.resources={...caps(s)};
  const second=localSetup(s,'campaign',Math.random,2);applyRaidOutcome(s,second,result(1,99999,99999));
  s.resources.tuition=0;s.resources.coffee=0;
  expect(applyRaidOutcome(s,second,result(1))).toMatchObject({gotT:0,gotC:0});
 });
 it('allows partial loot from a loss but requires a star before the next stage',()=>{
  const s=newGame();applyRaidOutcome(s,localSetup(s,'campaign'),result(0,100,50));
  expect(campaignUnlocked(s,2)).toBe(false);expect(campaignRemaining(s,1)).toEqual({tuition:500,coffee:350});
  applyRaidOutcome(s,localSetup(s,'campaign'),result(1));expect(campaignUnlocked(s,2)).toBe(true);
 });
 it('does not consume progress or loot on an untouched cancelled raid',()=>{
  const s=newGame(),setup=localSetup(s,'campaign'),before=structuredClone(s.campaign);
  expect(applyRaidOutcome(s,setup,replayRaid(setup,[{t:0,k:'end'}])).cancelled).toBe(true);expect(s.campaign).toEqual(before);
 });
 it('migrates legacy tutorial winners conservatively and preserves progress across reloads',()=>{
  const old={...newGame(),version:6,campaignDone:true} as Record<string,unknown>;delete old.campaign;
  const s=migrate(old);expect(s.version).toBe(SAVE_VERSION);expect(s.campaignDone).toBe(true);expect(s.campaign[0]).toEqual({stars:1,tuitionClaimed:600,coffeeClaimed:400});expect(campaignUnlocked(s,2)).toBe(true);
  recordCampaign(s,2,3,{tuition:700,coffee:500});checkAchievements(s);const reload=migrate(JSON.parse(JSON.stringify(s)));
  expect(reload.campaign).toEqual(s.campaign);expect(reload.achievements).toEqual(s.achievements);const chapel=reload.resources.chapel;checkAchievements(reload);expect(reload.resources.chapel).toBe(chapel);
 });
 it('sanitizes malformed or impossible saved progress',()=>{
  expect(readCampaign(null)).toEqual(freshCampaign());
  const progress=readCampaign([{stars:99,tuitionClaimed:Infinity,coffeeClaimed:-5},{stars:NaN},{stars:3,tuitionClaimed:500}]);
  expect(progress[0]).toEqual({stars:3,tuitionClaimed:0,coffeeClaimed:0});expect(progress[2].stars).toBe(0);expect(progress).toHaveLength(10);
 });
});
