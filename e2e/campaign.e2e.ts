import { expect, test } from '@playwright/test';
import { freshGame, layoutProblems } from './helpers';

test('campaign map, locked campuses, rewards and scouting work on touch screens', async ({page},testInfo)=>{
  await freshGame(page);
  await page.evaluate(()=>{const g=(window as any).game;g.state.army={freshman:8};g.ui.openAttack();});
  await page.getByRole('button',{name:/Campus Campaign/}).click();
  await expect(page.locator('.campaign-node')).toHaveCount(10);
  await expect(page.locator('.campaign-summary')).toContainText('0 / 30');
  await expect.poll(()=>layoutProblems(page)).toEqual([]);
  await page.getByRole('button',{name:'Mission 2: Freshman Frontier (locked)',exact:true}).click();
  await expect(page.locator('.campaign-scout')).toBeDisabled();
  await expect(page.locator('.campaign-detail')).toContainText('Beat Rival State U first');
  await page.getByRole('button',{name:'Star rewards',exact:true}).click();
  const rewards=page.locator('.campaign-reward');
  await expect(rewards).toHaveCount(5);
  for(const [i,reward] of [15,40,70,150,300].entries())await expect(rewards.nth(i).locator('strong')).toHaveText(String(reward));
  await expect.poll(()=>layoutProblems(page)).toEqual([]);
  await testInfo.attach('campaign-rewards',{body:await page.screenshot(),contentType:'image/png'});
  await page.getByRole('button',{name:'Campaign map',exact:true}).click();
  await page.getByRole('button',{name:'Mission 1: Rival State U',exact:true}).click();
  await page.locator('.campaign-scout').click();
  await page.locator('.raid-top').waitFor();
  expect(await page.evaluate(()=>(window as any).game.raid.engine.setup.campaign.missionId)).toBe(1);
  // Unlock fixture exercises the map UI independently of the authoritative replay tests.
  await page.evaluate(()=>{const g=(window as any).game;g.endRaid();g.state.campaign[0]={stars:3,tuitionClaimed:600,coffeeClaimed:400};g.state.campaignDone=true;g.ui.openCampaign(1);});
  await expect(page.locator('.campaign-summary')).toContainText('3 / 30');
  await expect(page.locator('.campaign-scout')).toBeEnabled();
  await expect.poll(()=>layoutProblems(page)).toEqual([]);
  await testInfo.attach('campaign-map',{body:await page.screenshot(),contentType:'image/png'});
  await page.locator('.campaign-scout').click();
  await page.locator('.raid-top').waitFor();
  expect(await page.evaluate(()=>(window as any).game.raid.engine.setup.campaign.missionId)).toBe(2);
});
