import { expect, test } from '@playwright/test';
import { freshGame } from './helpers';

test('DMC 8 Elephant Run advertises and lends 240 free Freshmen', async ({ page }) => {
  await freshGame(page);
  await page.evaluate(() => {
    const g = (window as any).game;
    g.state.buildings.find((b: any) => b.type === 'dmc').level = 8;
    g.state.events.push({ type: 'elephantrun', end: g.state.clock + 600 });
  });
  await page.locator('.hud .btn', { hasText: 'Attack!' }).first().dispatchEvent('click');
  await expect(page.getByText(/Your DMC 8 lends you 240 free event Freshmen/)).toBeVisible();
  await page.getByRole('button', { name: '🐘 Elephant Run (event!)', exact: true }).click();
  await expect(page.locator('.raid-top')).toBeVisible();
  await expect(page.locator('.deploy-bar .dcard .n')).toHaveText('×240');
  await expect(page.locator('.raid-next')).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).game.raid.setup.base.dmc)).toBe(8);
});
