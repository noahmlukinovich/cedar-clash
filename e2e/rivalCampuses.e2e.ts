import { expect, test } from '@playwright/test';
import { freshGame, layoutProblems } from './helpers';

for(const index of [1,9])test(`named rival ${index+1}: themed raid renders and returns to an unchanged village`,async({page},info)=>{
  await freshGame(page);
  const name=await page.evaluate(async(index)=>{
    const g=(window as any).game;
    const {generateCollegeBase}=await import(String('/src/raid/collegeBases.ts'));
    const {RaidScene}=await import(String('/src/raid/raidScene.ts'));
    const {localSetup,applyRaidOutcome}=await import(String('/src/raid/outcome.ts'));
    const {toWorld}=await import(String('/src/core/iso.ts'));
    const {getBuildingSprite}=await import(String('/src/render/buildingSprites.ts'));
    const base=generateCollegeBase(index,{dmc:8,seed:7600+index,strength:1});
    g.state.army={freshman:8};g.state.trainQueue=[];
    const setup={...localSetup(g.state,'random',()=>.5),base};
    const themed=getBuildingSprite('dmc',8,0,base.campusId).canvas;
    const home=getBuildingSprite('dmc',g.state.buildings.find((b:any)=>b.type==='dmc').level).canvas;
    const raw=CanvasRenderingContext2D.prototype.drawImage;
    const stats={themed:0,home:0};(window as any).rivalDraws=stats;
    CanvasRenderingContext2D.prototype.drawImage=function(this:CanvasRenderingContext2D,source:any,...args:any[]){
      if(source===themed)stats.themed++;if(source===home)stats.home++;
      return (raw as any).call(this,source,...args);
    } as any;
    g.ui.closeModal();g.scene.exit();g.ui.showVillage(false);
    g.raid=new RaidScene(g,setup,async(engine:any)=>applyRaidOutcome(g.state,setup,engine.result()));
    const dmc=base.pieces.find((b:any)=>b.type==='dmc');const focus=toWorld(dmc.x+2,dmc.y+2);
    g.raid.cam.x=focus.x;g.raid.cam.y=focus.y-40;
    g.raid.cam.width=innerWidth;g.raid.cam.height=innerHeight;g.scene=g.raid;g.raid.enter();
    return base.name;
  },index);
  await expect(page.locator('.raid-top .enemy')).toHaveText(name);
  await expect.poll(()=>page.evaluate(()=>(window as any).rivalDraws.themed)).toBeGreaterThan(0);
  await expect.poll(()=>layoutProblems(page)).toEqual([]);
  await info.attach(`rival-${index+1}`,{body:await page.screenshot(),contentType:'image/png'});
  await page.evaluate(()=>{(window as any).rivalDraws.home=0;(window as any).game.endRaid();});
  await expect.poll(()=>page.evaluate(()=>(window as any).rivalDraws.home)).toBeGreaterThan(0);
});

test('all ten sprite palettes are distinct and do not alter cached home sprites or water',async({page})=>{
  await freshGame(page);
  const result=await page.evaluate(async()=>{
    const {RIVAL_THEMES}=await import(String('/src/render/rivalThemes.ts'));
    const {getBuildingSprite}=await import(String('/src/render/buildingSprites.ts'));
    const {C}=await import(String('/src/render/draw.ts'));
    const before=JSON.stringify(C),home=getBuildingSprite('dmc',8).canvas.toDataURL(),water=getBuildingSprite('lake',1).canvas.toDataURL();
    const themed=Object.keys(RIVAL_THEMES).map(id=>getBuildingSprite('dmc',8,0,id).canvas.toDataURL());
    const waterUnchanged=Object.keys(RIVAL_THEMES).every(id=>getBuildingSprite('lake',1,0,id).canvas.toDataURL()===water);
    return{distinct:new Set(themed).size,noHome:themed.every(s=>s!==home),homeUnchanged:home===getBuildingSprite('dmc',8).canvas.toDataURL(),paletteUnchanged:JSON.stringify(C)===before,waterUnchanged};
  });
  expect(result).toEqual({distinct:10,noHome:true,homeUnchanged:true,paletteUnchanged:true,waterUnchanged:true});
});


test('all ten rival Stinger signs use their campus names at every level and leave home unchanged',async({page})=>{
  await freshGame(page);
  const result=await page.evaluate(async()=>{
    const {RIVAL_STATUE_NAMES}=await import(String('/src/render/rivalThemes.ts'));
    const {getBuildingSprite}=await import(String('/src/render/buildingSprites.ts'));
    const raw=CanvasRenderingContext2D.prototype.fillText;
    const words:string[]=[];
    CanvasRenderingContext2D.prototype.fillText=function(this:CanvasRenderingContext2D,text:string,...args:any[]){
      words.push(text);return (raw as any).call(this,text,...args);
    } as any;
    try {
      const seen:Record<string,string[][]>={};
      for(const id of Object.keys(RIVAL_STATUE_NAMES)){
        seen[id]=[];
        for(let level=1;level<=5;level++){
          words.length=0;getBuildingSprite('stinger',level,0,id);seen[id].push([...words]);
        }
      }
      words.length=0;const home=getBuildingSprite('stinger',5).canvas.toDataURL();const homeWords=[...words];
      getBuildingSprite('stinger',5,0,'liberty');
      return{seen,homeWords,homeUnchanged:home===getBuildingSprite('stinger',5).canvas.toDataURL(),names:RIVAL_STATUE_NAMES};
    }finally{CanvasRenderingContext2D.prototype.fillText=raw;}
  });
  for(const [id,levels] of Object.entries(result.seen))for(const words of levels){
    expect(words).toContain(result.names[id]);expect(words).not.toContain('CEDARVILLE');
  }
  expect(result.homeWords).toContain('CEDARVILLE');expect(result.homeUnchanged).toBe(true);
});
