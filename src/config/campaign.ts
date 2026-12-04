import type { Archetype } from '../raid/basegen';

export interface CampaignMission { id: number; name: string; dmc: number; archetype: Archetype; seed: number; tuition: number; coffee: number; focus: string; brief: string; }
export const CAMPAIGN_MISSIONS: readonly CampaignMission[] = [
  {id:1,name:'Rival State U',dmc:1,archetype:'sprawl',tuition:600,coffee:400,focus:'Learn the opening',brief:'A small, open campus. Pick a side and protect your damage dealers.'},
  {id:2,name:'Freshman Frontier',dmc:1,archetype:'lakeside',tuition:1200,coffee:900,focus:'Build a funnel',brief:'Clear the corners before sending in the main group.'},
  {id:3,name:'Parking Lot Polytechnic',dmc:2,archetype:'compartments',tuition:2600,coffee:1800,focus:'Break the first wall',brief:'Choose a breach rather than attacking every wall at once.'},
  {id:4,name:'Coffee Creek College',dmc:3,archetype:'lakeside',tuition:5000,coffee:4000,focus:'Protect your support',brief:'Keep healers safe while your frontline opens a route to the stores.'},
  {id:5,name:'All-Nighter Institute',dmc:3,archetype:'corner',tuition:8000,coffee:6500,focus:'Time your spells',brief:'Spread your opening and save a spell for the fortified core.'},
  {id:6,name:'Residence Row',dmc:4,archetype:'sprawl',tuition:14000,coffee:11000,focus:'Plan your cleanup',brief:'Keep fast troops for the buildings around the edge of campus.'},
  {id:7,name:'Engineering Outpost',dmc:5,archetype:'compartments',tuition:24000,coffee:18000,focus:'Choose your breach',brief:'Open one route through the layered compartments.'},
  {id:8,name:'The Dean’s Maze',dmc:6,archetype:'donut',tuition:38000,coffee:30000,focus:'Read troop pathing',brief:'Set a funnel so the outer ring does not distract your whole army.'},
  {id:9,name:'Honors Heights',dmc:7,archetype:'fortress',tuition:58000,coffee:45000,focus:'Combine your army',brief:'Coordinate frontline troops, support, spells and hero abilities.'},
  {id:10,name:'Finals Fortress',dmc:8,archetype:'fortress',tuition:90000,coffee:70000,focus:'The final exam',brief:'Layered walls, overlapping defenses and a demanding cleanup await.'},
].map((m,i)=>({...m,archetype:m.archetype as Archetype,seed:8101+i*3253}));

export const CAMPAIGN_REWARDS = [
  {id:'campaign3',stars:3,name:'Campus Explorer',reward:15},
  {id:'campaign9',stars:9,name:'Road Scholar',reward:40},
  {id:'campaign18',stars:18,name:'Honor Roll Raider',reward:70},
  {id:'campaign24',stars:24,name:'Senior Status',reward:150},
  {id:'campaign30',stars:30,name:'Perfect Semester',reward:300},
] as const;
export interface CampaignStageProgress { stars: number; tuitionClaimed: number; coffeeClaimed: number; }
export const freshCampaign = (): CampaignStageProgress[] => CAMPAIGN_MISSIONS.map(()=>({stars:0,tuitionClaimed:0,coffeeClaimed:0}));
