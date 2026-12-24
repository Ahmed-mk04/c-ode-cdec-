import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright-core');
test('Competition Control saves the shared knockout duration and Bracket shows it after refresh', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto('http://localhost:3014/settings?role=admin');
  await page.getByLabel('Knockout duration hours').fill('1');
  await page.getByLabel('Knockout duration minutes').fill('15');
  await page.getByRole('region', { name: 'Knockout Round Duration' }).getByRole('button', { name: 'Save duration' }).click();
  await page.getByText('Knockout Round Duration saved.').waitFor();
  await page.reload();
  assert.equal(await page.getByLabel('Knockout duration hours').inputValue(), '1');
  assert.equal(await page.getByLabel('Knockout duration minutes').inputValue(), '15');
  await page.goto('http://localhost:3014/brackets?role=admin');
  await page.getByText('Knockout Round Duration: 75 minutes for each stage').waitFor();
  assert.equal(await page.getByRole('button', { name: /Edit Stage/i }).count(), 0);
});
