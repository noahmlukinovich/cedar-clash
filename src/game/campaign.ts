import { CAMPAIGN_MISSIONS, freshCampaign, type CampaignStageProgress } from '../config/campaign';
import { generateBase, rivalStateU, type BaseLayout } from '../raid/basegen';
import type { GameState } from './state';

export const campaignStars = (s: GameState): number => s.campaign.reduce((n,p)=>n+p.stars,0);
export function campaignUnlocked(s: GameState, id: number): boolean {
  return Number.isInteger(id) && id>=1 && id<=CAMPAIGN_MISSIONS.length && (id===1 || s.campaign[id-2].stars>0);
}
export function campaignRemaining(s: GameState,id: number): {tuition:number;coffee:number} {
  const m=CAMPAIGN_MISSIONS[id-1],p=s.campaign[id-1];
  return {tuition:Math.max(0,m.tuition-p.tuitionClaimed),coffee:Math.max(0,m.coffee-p.coffeeClaimed)};
}
export function campaignBase(id: number): BaseLayout {
  const m=CAMPAIGN_MISSIONS[id-1];
  if(!m)throw new Error('Unknown campaign mission');
  const base=id===1?rivalStateU():generateBase({dmc:m.dmc,seed:m.seed,archetype:m.archetype,strength:1});
  return {...base,name:m.name,tagline:`Campus Campaign ${id}/${CAMPAIGN_MISSIONS.length} · ${m.focus}`,loot:{tuition:m.tuition,coffee:m.coffee},trophiesWin:0,trophiesLose:0};
}
/** Consumes the finite loot pool, even when the player's storage is full. */
export function recordCampaign(s: GameState,id: number,stars: number,loot:{tuition:number;coffee:number}) {
  const p=s.campaign[id-1],remaining=campaignRemaining(s,id),previousStars=p.stars;
  p.stars=Math.max(p.stars,Math.max(0,Math.min(3,Math.floor(stars))));
  const tuition=Math.min(remaining.tuition,Math.max(0,Math.floor(loot.tuition)));
  const coffee=Math.min(remaining.coffee,Math.max(0,Math.floor(loot.coffee)));
  p.tuitionClaimed+=tuition;p.coffeeClaimed+=coffee;
  if(s.campaign[0].stars>0)s.campaignDone=true;
  return {missionId:id,previousStars,bestStars:p.stars,totalStars:campaignStars(s),firstThreeStars:previousStars<3&&p.stars===3,tuition,coffee};
}
/** Sanitize fixed-size progress; legacy tutorial winners retain multiplayer access. */
export function readCampaign(raw: unknown,legacyDone=false): CampaignStageProgress[] {
  const out=freshCampaign();
  if(!Array.isArray(raw)) {
    if(legacyDone)out[0]={stars:1,tuitionClaimed:CAMPAIGN_MISSIONS[0].tuition,coffeeClaimed:CAMPAIGN_MISSIONS[0].coffee};
    return out;
  }
  const bounded=(v:unknown,max:number):number=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0;
  for(let i=0;i<out.length;i++) {
    const p=raw[i],m=CAMPAIGN_MISSIONS[i];if(!p||typeof p!=='object')continue;
    const r=p as Record<string,unknown>;
    out[i]={stars:bounded(r.stars,3),tuitionClaimed:bounded(r.tuitionClaimed,m.tuition),coffeeClaimed:bounded(r.coffeeClaimed,m.coffee)};
    if(i>0&&out[i-1].stars===0)out[i]={stars:0,tuitionClaimed:0,coffeeClaimed:0};
  }
  if(legacyDone&&out[0].stars===0)out[0].stars=1;
  return out;
}
