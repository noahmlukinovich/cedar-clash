import { expect, test, type Page } from '@playwright/test';
import { deployPoint, freshGame, layoutProblems } from './helpers';

async function scout(page: Page): Promise<void> {
  await freshGame(page);
  await page.evaluate(async () => {
    const g = (window as any).game;
    g.state.campaignDone = true;
    g.state.resources.tuition = 1000;
    g.state.trainQueue = [];
    g.state.spellQueue = [];
    await g.startRaid({ kind: 'random' });
  });
  await expect(page.locator('.raid-next')).toBeVisible();
}

const reserves = (page: Page) => page.evaluate(() => {
  const s = (window as any).game.state;
  return { army: s.army, spells: s.spells, heroes: s.heroes, trophies: s.trophies };
});

test('Next Base repeatedly skips without spending the army or trophies, charging only scouting', async ({ page }, info) => {
  await scout(page);
  const before = await reserves(page);
  for (let i = 0; i < 3; i++) {
    const old = await page.evaluate(() => {
      const g = (window as any).game;
      (window as any).previousRaid = g.raid;
      return { tuition: g.state.resources.tuition, seed: g.raid.setup.seed };
    });
    await page.locator('.raid-next').click();
    await expect.poll(() => page.evaluate(() => (window as any).game.raid !== (window as any).previousRaid)).toBe(true);
    await expect(page.locator('.raid-next')).toBeEnabled();
    expect(await reserves(page)).toEqual(before);
    const after = await page.evaluate(async () => {
      const g = (window as any).game;
      const { SCOUT_COST_PER_DMC } = await import(String('/src/config/balance.ts'));
      const { dmcLevel } = await import(String('/src/game/economy.ts'));
      const { loadPendingRaid } = await import(String('/src/game/save.ts'));
      return { tuition: g.state.resources.tuition, fee: SCOUT_COST_PER_DMC * dmcLevel(g.state), seed: g.raid.setup.seed, pendingSeed: loadPendingRaid()?.setup.seed };
    });
    expect(after.tuition).toBeCloseTo(old.tuition - after.fee, 0);
    expect(after.seed).not.toBe(old.seed);
    expect(after.pendingSeed).toBe(after.seed);
  }
  expect(await layoutProblems(page)).toEqual([]);
  await info.attach('next-base-scouting.png', { body: await page.screenshot(), contentType: 'image/png' });
  // The generated campus may fill a short phone viewport after the final skip.
  // Pan to legal deployment ground, just as a player would, before using the
  // shared screen-space helper. Keep the actual deployment and assertions real.
  await page.evaluate(async () => {
    const { toWorld } = await import(String('/src/core/iso.ts'));
    const r = (window as any).game.raid;
    for (let y = 1; y < 39; y += .5) for (let x = 4; x < 36; x += .5) {
      if (!r.sim.canDeploy(x, y) || !r.sim.canDeploy(x - 3, y) || !r.sim.canDeploy(x + 3, y)) continue;
      const w = toWorld(x, y);
      r.cam.stopFling(); r.cam.x = w.x; r.cam.y = w.y;
      return;
    }
    throw new Error('Generated campus has no legal deployment corridor');
  });
  const p = await deployPoint(page);
  await page.mouse.click(p.x, p.y);
  await expect.poll(() => page.evaluate(() => (window as any).game.raid.engine.deployedAny)).toBe(true);
  await expect(page.locator('.raid-next')).toBeHidden();
  await expect(page.locator('.raid-timer .t')).toBeVisible();
  await expect(page.locator('.toast')).toHaveCount(0);
  // A stale queued button click cannot skip after deploying.
  await page.locator('.raid-next').dispatchEvent('click');
  expect(await page.evaluate(() => (window as any).game.raid.engine.deployedAny)).toBe(true);
});

test('Next Base keeps the current opponent when scouting is unaffordable', async ({ page }) => {
  await scout(page);
  await page.evaluate(() => {
    const g = (window as any).game;
    (window as any).previousRaid = g.raid;
    g.state.resources.tuition = 0;
  });
  await page.locator('.raid-next').click();
  await expect(page.getByText('Not enough Tuition to scout another base.', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as any).game.raid === (window as any).previousRaid)).toBe(true);
  await expect(page.locator('.raid-next')).toBeEnabled();
});

test('Next Base prevents double requests and safely returns home on settlement failure', async ({ page }) => {
  await scout(page);
  await page.evaluate(() => {
    const r = (window as any).game.raid;
    (window as any).settleCalls = 0;
    r.settle = () => {
      (window as any).settleCalls++;
      return new Promise((_resolve, reject) => { (window as any).failSkip = () => reject(new Error('Connection lost')); });
    };
  });
  await page.locator('.raid-next').dispatchEvent('click');
  await page.locator('.raid-next').dispatchEvent('click');
  await expect(page.locator('.raid-next')).toBeDisabled();
  expect(await page.evaluate(() => (window as any).settleCalls)).toBe(1);
  await page.evaluate(() => (window as any).failSkip());
  await expect(page.locator('.raid-next')).toHaveCount(0);
  await expect(page.getByText('Could not skip this base: Connection lost. Please try again.', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as any).game.raid)).toBeNull();
});

test('Next Base is absent from campaign, daily challenges, revenge and replays', async ({ page }) => {
  await scout(page);
  for (const mode of ['campaign', 'daily', 'revenge', 'replay']) {
    await page.evaluate((mode) => {
      const r = (window as any).game.raid;
      r.setup.kind = mode === 'revenge' ? 'player' : mode === 'replay' ? 'random' : mode;
      r.setup.defender = mode === 'revenge' ? { revenge: true, name: 'Opponent', trophies: 0 } : undefined;
      r.replay = mode === 'replay' ? { attacker: 'Opponent' } : null;
      r.buildHud();
    }, mode);
    await expect(page.locator('.raid-next')).toHaveCount(0);
  }
});


test('online Next Base keeps the scout visible and clears old banners, delayed tips and loading notices', async ({ page }) => {
  await scout(page);
  await page.evaluate(async () => {
    const g=(window as any).game;
    const { localSetup }=await import(String('/src/raid/outcome.ts'));
    const { replayRaid }=await import(String('/src/raid/engine.ts'));
    const { applyRaidOutcome }=await import(String('/src/raid/outcome.ts'));
    const setups=new Map();
    (window as any).searchCalls=0;
    (window as any).homeEntries=0;
    const enter=g.village.enter.bind(g.village);
    g.village.enter=()=>{(window as any).homeEntries++;enter();};
    g.online={tick:()=>{},pushInputs:()=>{},flush:async()=>{},
      startRaid:()=>new Promise(resolve=>{
        (window as any).searchCalls++;
        (window as any).resolveScout=()=>{
          const setup=localSetup(g.state,'random');
          setup.base.name=`Scout ${(window as any).searchCalls}`;
          const raidId=String((window as any).searchCalls);setups.set(raidId,setup);resolve({raidId,setup});
        };
      }),
      finishRaid:async(id:string,inputs:any[])=>{
        const setup=setups.get(id),outcome=applyRaidOutcome(g.state,setup,replayRaid(setup,inputs));
        return {state:structuredClone(g.state),outcome,notes:[],defenses:[]};
      }
    };
  });
  for(let i=1;i<=4;i++){
    await page.evaluate(()=>{(window as any).previousRaid=(window as any).game.raid;});
    await page.locator('.raid-next').dispatchEvent('click');
    await expect.poll(()=>page.evaluate(()=>(window as any).searchCalls)).toBe(i);
    // Simulate a slow response: the previous raid remains the active scene throughout.
    await page.waitForTimeout(i===1?750:80);
    expect(await page.evaluate(()=>{const g=(window as any).game;return g.scene===g.raid&&g.raid===(window as any).previousRaid;})).toBe(true);
    await expect(page.locator('.raid-next')).toBeDisabled();
    await page.locator('.raid-next').dispatchEvent('click');
    expect(await page.evaluate(()=>(window as any).searchCalls)).toBe(i);
    await page.evaluate(()=>(window as any).resolveScout());
    await expect(page.locator('.banner')).toHaveCount(1);
    await expect(page.locator('.banner')).toHaveText(`Scout ${i}`);
    await expect(page.locator('.raid-next')).toBeEnabled();
    await expect(page.getByText('Looking for a rival campus…',{exact:true})).toHaveCount(0);
  }
  // Layout tips are omitted entirely, including after their old delay.
  await page.waitForTimeout(800);
  await expect(page.locator('.toast')).toHaveCount(0);
  await expect(page.locator('.raid-timer .t')).toBeVisible();
  const opponent = await page.evaluate(() => {const b=(window as any).game.raid.base;return {dmc:b.dmc,quote:b.tagline};});
  const tag = await page.locator('.raid-top .tag').innerText();
  expect(tag.split('\n')).toEqual([`DMC ${opponent.dmc}`,opponent.quote]);
  expect(await page.evaluate(()=>(window as any).homeEntries)).toBe(0);
  await page.evaluate(()=>{const g=(window as any).game;g.online=null;g.endRaid();});
  await expect(page.locator('.banner')).toHaveCount(0);
  await page.waitForTimeout(700);
  await expect(page.locator('.toast')).toHaveCount(0);
});


test('a failed next-opponent request leaves the cancelled scout and allows another search', async ({ page }) => {
  await scout(page);
  await page.evaluate(()=>{
    const g=(window as any).game;
    g.online={tick:()=>{},pushInputs:()=>{},flush:async()=>{},startRaid:async()=>{throw new Error('Search unavailable');}};
  });
  await page.locator('.raid-next').click();
  await expect(page.locator('.raid-next')).toHaveCount(0);
  await expect(page.getByText('Search unavailable',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>{const g=(window as any).game;return g.scene===g.village&&g.raid===null&&!g.startingRaid;})).toBe(true);
  await expect(page.locator('.banner')).toHaveCount(0);
  await page.evaluate(async()=>{const g=(window as any).game;g.online=null;await g.startRaid({kind:'random'});});
  await expect(page.locator('.raid-next')).toBeEnabled();
});
