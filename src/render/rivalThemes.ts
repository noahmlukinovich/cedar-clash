// Campus-specific materials for the ten named computer rivals. No home village palette changes.
// University color references are documented in docs/rival-campuses.md; material shades are adapted for the game.
export const RIVAL_THEMES = {
  'central-state': {name:'Maroon · gold',body:'#8a2943',roof:'#57182e',trim:'#e3b53b',accent:'#e3b53b',floor:'#b5a796',detail:'#cda14b'},
  'mount-vernon': {name:'Blue · white · heritage green',body:'#85aeca',roof:'#0079bf',trim:'#f3f6f7',accent:'#19745c',floor:'#b2bfc7',detail:'#3d8bc1'},
  malone: {name:'Pioneer red · Malone blue · white',body:'#344d79',roof:'#a6192e',trim:'#f5f6f8',accent:'#c62c45',floor:'#a6b1bf',detail:'#8cb4db'},
  'ohio-northern': {name:'Orange · black · white',body:'#d87535',roof:'#24262d',trim:'#f2f3f3',accent:'#ef7026',floor:'#aaa9a6',detail:'#c6c9cf'},
  findlay: {name:'Oiler orange · black · white',body:'#c2692e',roof:'#20262d',trim:'#f5f1e9',accent:'#ff8b30',floor:'#b4aaa0',detail:'#d8d5cf'},
  ashland: {name:'Purple · gold',body:'#755494',roof:'#412561',trim:'#dfb648',accent:'#e7bc39',floor:'#aaa2b2',detail:'#c79e38'},
  'indiana-wesleyan': {name:'Red · gray · white',body:'#adb1b9',roof:'#ae2339',trim:'#f5f5f6',accent:'#c62d42',floor:'#9ca4ad',detail:'#cf6774'},
  hillsdale: {name:'Navy blue · white',body:'#bac8d9',roof:'#17365d',trim:'#f8f9fc',accent:'#315881',floor:'#a4b0be',detail:'#d3deed'},
  taylor: {name:'Taylor purple · iron gray · legacy gold',body:'#705183',roof:'#522d72',trim:'#d8d9df',accent:'#c1a027',floor:'#aaa8b4',detail:'#b2b4be'},
  liberty: {name:'Red · navy · white · gray · light blue',body:'#a52b3e',roof:'#12315b',trim:'#f6f8fc',accent:'#bc263c',floor:'#a4afbd',detail:'#80afd5'},
} as const;
export type RivalThemeId = keyof typeof RIVAL_THEMES;
// Short campus names keep the sculpture's existing sign readable at game scale.
export const RIVAL_STATUE_NAMES: Record<RivalThemeId, string> = {
  'central-state': 'CENTRAL STATE', 'mount-vernon': 'MOUNT VERNON', malone: 'MALONE',
  'ohio-northern': 'OHIO NORTHERN', findlay: 'FINDLAY', ashland: 'ASHLAND',
  'indiana-wesleyan': 'INDIANA WESLEYAN', hillsdale: 'HILLSDALE', taylor: 'TAYLOR', liberty: 'LIBERTY',
};
export function isRivalThemeId(id: unknown): id is RivalThemeId {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(RIVAL_THEMES, id);
}
type RGB=[number,number,number];
function rgb(s:string):RGB|null {
  if(/^#[0-9a-f]{6}$/i.test(s)){const n=parseInt(s.slice(1),16);return[n>>16,(n>>8)&255,n&255];}
  const m=s.match(/^rgb\((\d+)[, ]+\s*(\d+)[, ]+\s*(\d+)\)$/);return m?[+m[1],+m[2],+m[3]]:null;
}
const materials:readonly [string,'body'|'roof'|'trim'|'accent'|'floor'|'detail'][]=[
 ['#bf5a3f','body'],['#93402c','body'],['#a34a3a','body'],['#b98652','body'],['#a8713c','body'],['#c99a62','body'],['#d97a5f','body'],
 ['#9aa0a8','body'],['#c9a13a','body'],['#303747','body'],['#272c34','body'],
 ['#2e63b8','roof'],['#1c3d7a','roof'],['#4f5262','roof'],['#171b22','roof'],['#182233','roof'],['#272d39','roof'],['#53657d','roof'],
 ['#f1e4c6','trim'],['#f8f0dc','trim'],['#f4efe4','trim'],['#dfe3e8','trim'],['#c8d6e4','trim'],['#525b68','trim'],
 ['#f5c32c','accent'],['#c9971a','accent'],['#b0a3ed','detail'],['#b8b2a7','body'],['#8f897e','body'],
 ['#d9d2c3','floor'],['#e6dfd0','floor'],['#c9b48a','floor'],['#454c57','floor'],['#677987','floor'],['#959eac','floor'],['#a6adb6','floor'],['#b9aa7c','floor'],['#aeb4bb','floor'],['#c3b5a1','floor'],
];
// Precompute source shades once and share converted colors across building types.
// A cold campus must not perform the material search again for every wall and roof.
const sourceShades = materials.flatMap(([hex, role]) => {
  const src = rgb(hex)!;
  return [-.4,-.3,-.25,-.2,-.18,-.15,-.12,-.1,0,.08,.12,.18,.2,.25,.4].map(amount => ({
    role, amount, color: src.map(n => amount >= 0 ? n + (255-n)*amount : n*(1+amount)),
  }));
});
const colorCaches=new Map<string,Map<string,string>>();
/** Local context wrapper: shared palette C, other sprites and natural effects are untouched. */
export function rivalThemeContext(ctx:CanvasRenderingContext2D,id:RivalThemeId,type:string):CanvasRenderingContext2D {
  if(type==='lake'||type==='nest'||type==='firealarm')return ctx;
  const t=RIVAL_THEMES[id],key=id;
  let cache=colorCaches.get(key);if(!cache){cache=new Map();colorCaches.set(key,cache);}
  const recolor=(value:unknown):unknown=>{
    if(typeof value!=='string')return value;if(cache!.has(value))return cache!.get(value)!;
    const v=rgb(value);if(!v)return value;const[r,g,b]=v,hi=Math.max(...v);
    if(value.toLowerCase()==='#1e1b2b'||hi<38||g>r*1.12&&g>b*1.05||b>r*1.2&&g>r*1.12&&g>b*.66&&hi>130)return value;
    if(['#ffd870','#ffe9a8','#ffd877','#ffe6a0','#f2c49b','#a96630','#79401f','#382017','#c08a4e'].includes(value.toLowerCase()))return value;
    let best=Infinity,role:typeof materials[number][1]='body',shade=0;
    for(const candidate of sourceShades){
      const c=candidate.color,error=(c[0]-r)**2+(c[1]-g)**2+(c[2]-b)**2;
      if(error<best){best=error;role=candidate.role;shade=candidate.amount;}
    }
    if(best>1200){cache!.set(value,value);return value;}
    const base=rgb(t[role])!,out=base.map(n=>Math.round(shade>=0?n+(255-n)*shade:n*(1+shade)));
    const result=`rgb(${out.join(',')})`;cache!.set(value,result);return result;
  };
  return new Proxy(ctx,{
    set(o,k,v){(o as any)[k]=k==='fillStyle'||k==='strokeStyle'?recolor(v):v;return true;},
    get(o,k){
      if(k==='createLinearGradient'||k==='createRadialGradient')return(...args:any[])=>{const gradient=(o as any)[k](...args);const add=gradient.addColorStop.bind(gradient);gradient.addColorStop=(p:number,c:string)=>add(p,recolor(c));return gradient;};
      const v=(o as any)[k];return typeof v==='function'?v.bind(o):v;
    },
  });
}
