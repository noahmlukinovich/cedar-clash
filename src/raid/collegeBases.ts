// Campus-inspired enemy layouts. Real landmarks suggest the geometry; defenses and
// walls are game adaptations, not a representation of the schools' actual security.
import { GRID, LOOT_FRACTION, MAX_DMC } from '../config/balance';
import { BUILDINGS, maxCount, maxLevelForDmc } from '../config/buildings';
import { RIVAL_COLLEGES } from '../config/humor';
import type { BuildingType } from '../config/types';
import { Rng } from '../core/rng';
import { Plan, type Archetype, type BaseLayout, type BaseSpec } from './basegen';

type Point = readonly [number, number];
type Cell = readonly [number, number, number, number];
export type DefenseGoal = 'Loot protection' | 'Trophy defense' | 'Anti-three-star' | 'Hybrid';
interface CampusPlan {
  id: string; goal: DefenseGoal; archetype: Archetype; inspiration: string; strategy: string;
  source: string; dmc: Point; cells: readonly Cell[]; pond?: Point; bait: readonly Point[];
  /** Keep an open quad/lawn free of buildings. */
  lawn?: Cell;
}

// Ordered with RIVAL_COLLEGES. First cell is the highest-priority protected area.
export const COLLEGE_PLANS: readonly CampusPlan[] = [
  {id:'central-state',goal:'Trophy defense',archetype:'compartments',inspiration:'Clock tower and central campus axis',strategy:'Central core, crossfire wings and staggered entry compartments.',source:'https://www.centralstate.edu/admissions-aid/tour-campus',dmc:[18,18],cells:[[16,16,23,23],[8,16,16,24],[23,15,31,23],[15,8,24,16],[16,23,25,31]],bait:[[14,24],[25,14]]},
  {id:'mount-vernon',goal:'Loot protection',archetype:'lakeside',inspiration:'Hodges Chapel, Eternal Flame and Reflection Pond',strategy:'Twin storage vaults behind a pond flank; offset chapel core baits an early star.',source:'https://mvnu.edu/campus-map/',dmc:[21,8],cells:[[11,13,19,21],[19,13,27,21],[11,21,19,29],[19,21,27,29],[19,6,27,13]],pond:[30,23],bait:[[10,22],[22,30]]},
  {id:'malone',goal:'Hybrid',archetype:'compartments',inspiration:'Hoover Courtyard and the residence quads',strategy:'Courtyard boxes separate storages and cover each other through short lanes.',source:'https://www.malone.edu/wp-content/uploads/2025/02/campus-map-11-x-17-223-1.pdf',dmc:[17,15],cells:[[15,13,23,21],[7,13,15,21],[23,13,31,21],[7,21,15,29],[23,21,31,29],[15,21,23,29]],lawn:[16,23,22,28],bait:[[15,29],[24,21]]},
  {id:'ohio-northern',goal:'Anti-three-star',archetype:'donut',inspiration:'The long Tundra green between academic and residential campus',strategy:'Two defended banks around a deliberately empty lawn split troop paths.',source:'https://www.onu.edu/admissions-aid/accepted-students',dmc:[12,8],cells:[[10,6,18,14],[7,14,15,22],[7,22,15,30],[23,11,31,19],[23,19,31,27],[15,27,23,34]],lawn:[16,15,22,26],bait:[[16,23],[22,18]],pond:[30,29]},
  {id:'findlay',goal:'Trophy defense',archetype:'fortress',inspiration:'Old Main and the Griffith Memorial Arch approach',strategy:'An axial entrance leads into layered walls; the core is covered from both wings.',source:'https://www.findlay.edu/about/history/',dmc:[18,14],cells:[[15,11,24,20],[7,14,15,22],[24,14,32,22],[15,20,24,28],[7,22,15,30],[24,22,32,30]],bait:[[19,29],[25,23]]},
  {id:'ashland',goal:'Hybrid',archetype:'compartments',inspiration:'Founders Hall, Miller Chapel and the academic campus',strategy:'Separate chapel and academic strongholds protect an alternating chain of storages.',source:'https://www.ashland.edu/campus-map',dmc:[19,19],cells:[[17,17,24,24],[9,9,17,17],[17,9,25,17],[25,17,33,25],[9,17,17,25],[17,24,25,32]],bait:[[17,27],[26,16]]},
  {id:'indiana-wesleyan',goal:'Anti-three-star',archetype:'donut',inspiration:'Goodman Lawn, Chapel Auditorium and Barnes Student Center',strategy:'A defended ring around the lawn pulls armies away from the offset core.',source:'https://indwes.edu/admissions/campus/visit-campus',dmc:[25,9],cells:[[23,7,31,15],[15,7,23,15],[7,15,15,23],[7,23,15,31],[15,23,23,31],[23,23,31,31]],lawn:[16,16,23,22],bait:[[15,21],[24,22]]},
  {id:'hillsdale',goal:'Trophy defense',archetype:'corner',inspiration:'Central Hall and the chapel-centered historic campus',strategy:'A rear Central Hall core is backed by several independent defense terraces.',source:'https://www.hillsdale.edu/map-detail/',dmc:[18,10],cells:[[16,8,24,16],[8,16,16,24],[16,16,24,24],[24,16,32,24],[12,24,20,32],[20,24,28,32]],bait:[[17,25],[25,17]]},
  {id:'taylor',goal:'Loot protection',archetype:'lakeside',inspiration:'Vayhinger Loop, the academic center and Taylor Lake',strategy:'Loop compartments protect split storages; the southern lake bends the approach.',source:'https://www.taylor.edu/_docs/wayfinding-map.pdf',dmc:[10,13],cells:[[15,12,23,20],[23,12,31,20],[15,20,23,28],[23,20,31,28],[7,10,15,18],[15,4,23,12]],pond:[21,30],bait:[[14,21],[25,29]]},
  {id:'liberty',goal:'Anti-three-star',archetype:'compartments',inspiration:'DeMoss Hall and Freedom Tower, with a separate athletics district',strategy:'Separated academic and athletic bastions stagger heavy defenses and trap the transfer lanes.',source:'https://www.liberty.edu/police/campus-maps/',dmc:[11,15],cells:[[9,13,17,21],[9,5,17,13],[17,5,25,13],[23,17,31,25],[23,25,31,33],[15,25,23,33]],lawn:[18,15,22,24],bait:[[18,23],[23,15]]},
];

const DEFENSES: BuildingType[] = ['hive','stinger','deans','bibleprof','catapult','sprayer','ratower','safetycart'];
const CAMPUS: BuildingType[] = ['admissions','coffeecart','reshall','biblical','callan','ens','health','library','ssc','faculty','business','music','shed'];
const BASE_LOOT = [0,1500,3500,7000,14000,26000,45000,70000,100000];
const inside = (x:number,y:number,s:number,b:Cell):boolean => x>b[0]&&y>b[1]&&x+s<=b[2]&&y+s<=b[3];

/** Place close to a chosen point, constrained to a protected cell when supplied. */
function fit(p:Plan,type:BuildingType,point:Point,cell?:Cell):boolean {
  const size=BUILDINGS[type].size,spots:{x:number;y:number;score:number}[]=[];
  for(let y=3;y+size<=GRID-3;y++)for(let x=3;x+size<=GRID-3;x++) {
    if(cell&&!inside(x,y,size,cell))continue;
    spots.push({x,y,score:Math.hypot(x+size/2-point[0],y+size/2-point[1])});
  }
  spots.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x);
  for(const spot of spots)if(p.put(type,spot.x,spot.y))return true;
  return false;
}
const center = (b:Cell):Point => [(b[0]+b[2])/2,(b[1]+b[3])/2];

export function generateCollegeBase(index:number,spec:BaseSpec):BaseLayout {
  const college=RIVAL_COLLEGES[index],theme=COLLEGE_PLANS[index];
  if(!college||!theme)throw new Error('Unknown rival campus');
  const dmc=Math.max(1,Math.min(MAX_DMC,Math.round(spec.dmc))),strength=Math.max(0,Math.min(1,spec.strength??.5));
  const rng=new Rng(spec.seed),p=new Plan(rng,dmc,strength);
  p.put('dmc',...theme.dmc);
  // Reserve scenery and empty quads before fitting any buildings. No scenery blocks the border.
  if(theme.pond)p.put('lake',...theme.pond);
  const reserved:number[]=[];
  if(theme.lawn)for(let y=theme.lawn[1];y<theme.lawn[3];y++)for(let x=theme.lawn[0];x<theme.lawn[2];x++)if(!p.occ[y*GRID+x]){p.occ[y*GRID+x]=1;reserved.push(y*GRID+x);}
  // Always prioritize one complete, small core before spending the DMC's remaining walls.
  const first=theme.goal==='Loot protection'?theme.cells[0]:[theme.dmc[0]-1,theme.dmc[1]-1,theme.dmc[0]+4,theme.dmc[1]+4] as Cell;
  p.ring({x0:first[0],y0:first[1],x1:first[2],y1:first[3]});
  for(const cell of theme.cells)p.ring({x0:cell[0],y0:cell[1],x1:cell[2],y1:cell[3]});
  // An outer belt forces a second breach where the DMC's legal wall budget allows it.
  const edge={x0:Math.max(3,Math.min(...theme.cells.map(c=>c[0]))-2),y0:Math.max(3,Math.min(...theme.cells.map(c=>c[1]))-2),x1:Math.min(36,Math.max(...theme.cells.map(c=>c[2]))+2),y1:Math.min(36,Math.max(...theme.cells.map(c=>c[3]))+2)};
  if(p.walls>16)p.ring(edge);
  const placeStores=():void=>{
  // Alternate Tuition and Coffee between cells, rather than one all-or-nothing storage pile.
  let slot=0;
  for(const type of ['registrar','rinnova'] as const)for(let i=0;i<maxCount(type,dmc);i++){
    let placed=false;
    for(let j=0;j<theme.cells.length&&!placed;j++){
      const vaults=theme.goal==='Loot protection'?theme.cells.slice(0,2):theme.cells;
      const cell=vaults[(slot+j)%vaults.length];placed=fit(p,type,center(cell),cell);
    }
    if(!placed)fit(p,type,[20,20]);slot++;
  }
  };
  if(theme.goal==='Loot protection')placeStores();
  // Round-robin heavy defenses across cells; nearby short-range towers cover blind spots.
  let defense=0;
  for(const type of DEFENSES)for(let i=0;i<maxCount(type,dmc);i++) {
    let placed=false;
    for(let j=0;j<theme.cells.length&&!placed;j++){
      const cell=theme.cells[(defense+j+(theme.goal==='Loot protection'?2:0))%theme.cells.length];placed=fit(p,type,center(cell),cell);
    }
    if(!placed)fit(p,type,[20,20]);defense++;
  }
  if(theme.goal!=='Loot protection')placeStores();
  // Traps are inside the defended approach lanes, not scattered into empty map corners.
  for(const type of ['nest','firealarm'] as const)for(let i=0;i<maxCount(type,dmc);i++)fit(p,type,theme.bait[i%theme.bait.length]);
  for(const type of CAMPUS)for(let i=0;i<maxCount(type,dmc);i++) {
    const angle=(i+DEFENSES.indexOf(type)+CAMPUS.indexOf(type)*2.4)*2.399963;
    const point:Point=[20+Math.cos(angle)*14,20+Math.sin(angle)*14];fit(p,type,point);
  }
  // Fill unused wall budget with defensive links between adjacent cell boundaries.
  for(const cell of theme.cells)if(p.walls>0){p.line(cell[0],cell[1],cell[2],cell[1]);p.line(cell[0],cell[3],cell[2],cell[3]);}
  const wall=p.pieces.filter(b=>b.type==='wall'),gates=Math.min(maxCount('gate',dmc),Math.floor(wall.length/4));
  for(let i=0;i<gates;i++){const w=wall[Math.floor((i+.5)*wall.length/gates)];w.type='gate';w.level=maxLevelForDmc('gate',dmc);}
  for(const b of p.pieces)if(b.type==='stinger')b.mode=(b.x+b.y)%2?'single':'multi';
  for(const pos of reserved)p.occ[pos]=0;
  const rich=.75+.5*strength;
  return {campusId:theme.id,name:college.name,tagline:`${college.mascot} · ${theme.goal}. ${theme.strategy}`,dmc,pieces:p.pieces,
    loot:{tuition:Math.round(BASE_LOOT[dmc]*rich*LOOT_FRACTION*2),coffee:Math.round(BASE_LOOT[dmc]*rich*LOOT_FRACTION*2)},
    trophiesWin:30,trophiesLose:12,strength,archetype:theme.archetype};
}
