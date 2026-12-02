import { expect, test } from '@playwright/test';
import { freshGame, layoutProblems } from './helpers';

test('Founder’s Hall unlocks the President and manages both heroes in one place', async ({ page }, info) => {
  await freshGame(page);
  await page.evaluate(async () => {
    const g=(window as any).game;
    const { canPlace }=await import(String('/src/game/economy.ts'));
    g.state.buildings.find((b:any)=>b.type==='dmc').level=3;
    g.state.resources.tuition=100000;g.state.resources.chapel=1000;
    for(let y=2;y<35;y++)for(let x=2;x<35;x++)if(canPlace(g.state,'faculty',x,y)) {
      g.state.buildings.push({id:g.state.nextId++,type:'faculty',x,y,level:1});g.ui.openFoundersHall();return;
    }
    throw new Error('No space for Hall');
  });
  const prof=page.locator('.founders-hero').filter({has:page.getByRole('heading',{name:'The Bible Prof',exact:true})});
  const president=page.locator('.founders-hero').filter({has:page.getByRole('heading',{name:'The President',exact:true})});
  await expect(prof.getByRole('button',{name:'Manage Hero',exact:true})).toBeEnabled();
  await expect(president).toHaveClass(/locked/);
  await expect(president).toContainText('Requires DMC 5');
  // Wait for the modal opening animation before measuring touch targets.
  await expect.poll(()=>layoutProblems(page)).toEqual([]);
  await info.attach('founders-locked.png',{body:await page.screenshot(),contentType:'image/png'});
  await president.getByRole('button',{name:/Upgrade Hall/}).click();
  expect(await page.evaluate(()=>(window as any).game.state.buildings.find((b:any)=>b.type==='faculty').upgrade)).toBeUndefined();
  await page.evaluate(()=>{(window as any).game.state.buildings.find((b:any)=>b.type==='dmc').level=5;});
  await expect(president).not.toContainText('Requires DMC level 5');
  await president.getByRole('button',{name:/Upgrade Hall/}).click();
  await expect(president).toContainText('Unlocking');
  await expect(prof.getByRole('button',{name:'Manage Hero',exact:true})).toBeEnabled();
  await page.evaluate(async()=>{
    const g=(window as any).game,hall=g.state.buildings.find((b:any)=>b.type==='faculty');
    const { tickEconomy }=await import(String('/src/game/economy.ts'));g.state.clock=hall.upgrade.end;tickEconomy(g.state,0);
  });
  await expect(president).not.toHaveClass(/locked/);
  await expect(president.getByRole('button',{name:'Manage Hero',exact:true})).toBeEnabled();
  await info.attach('founders-both-heroes.png',{body:await page.screenshot(),contentType:'image/png'});
  // Wait for the modal opening animation before measuring touch targets.
  await expect.poll(()=>layoutProblems(page)).toEqual([]);
  await president.getByRole('button',{name:'Manage Hero',exact:true}).click();
  await expect(page.locator('.modal')).toContainText('Convocation');
  await page.getByRole('button',{name:'← All Heroes',exact:true}).click();
  await expect(page.locator('.founders-hero')).toHaveCount(2);
});
