import { frameworkOf, openFixture, test } from './helpers.js';

test('verify', async ({ page }, testInfo) => {
  const fw = frameworkOf(testInfo);

  await openFixture(page, fw, { c: 'chart', type: 'column' });
  console.log(`${fw} column 全部标签:`, JSON.stringify(await page.locator('[data-part="axis-label"] text').allTextContents()));

  await openFixture(page, fw, { c: 'chart', type: 'funnel' });
  const values = await page.locator('[data-mark]').evaluateAll((nodes) =>
    nodes.map((n) => n.getAttribute('aria-label')),
  );
  console.log(`${fw} funnel marks:`, JSON.stringify(values));
  await page.locator('[data-mark]').nth(1).hover();
  await page.waitForTimeout(200);
  const title = await page.locator('[data-part="tooltip-title"]').textContent();
  const pct = await page.locator('[data-part="tooltip-percentage"]').allTextContents();
  const conv = await page.locator('[data-part="tooltip-conversion"]').allTextContents();
  console.log(`${fw} funnel 提示 title=${title} pct=${JSON.stringify(pct)} conv=${JSON.stringify(conv)}`);
});
