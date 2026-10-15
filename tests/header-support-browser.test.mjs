import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import test from 'node:test';
import { loadPlaywright, launchAuditBrowser, preparePublicPage } from './helpers/public-layout-audit.mjs';

test('remote support stays beside the mobile menu; legacy entry remains reachable', async () => {
  const baseUrl = process.env.TOPINFO_BASE_URL || 'http://127.0.0.1:3000';
  const output = 'output/playwright/header-support';
  await mkdir(output, { recursive: true });
  const browser = await launchAuditBrowser(await loadPlaywright());
  try {
    for (const width of [320, 360, 390, 430, 768, 1180, 1280, 1440, 2560]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await preparePublicPage(page, baseUrl, 25000);
      const remote = page.locator('.public-header__remote-support--mobile');
      if (width <= 1180) {
        assert.equal(await remote.isVisible(), true);
        assert.equal(await remote.getAttribute('href'), 'https://wonremote-a7fd3.web.app/download/agent');
        const link = await remote.boundingBox();
        const menu = page.locator('.public-header__menu-button');
        const button = await menu.boundingBox();
        const logo = await page.locator('.public-header .brand-logo').boundingBox();
        assert.ok(logo.x + logo.width <= link.x, `logo overlaps remote at ${width}`);
        assert.ok(link.x + link.width <= button.x, `remote overlaps menu at ${width}`);
        assert.ok(link.width >= 44 && link.height >= 44);
        await menu.click();
        assert.equal(await page.locator('#public-mobile-menu').isVisible(), true);
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => document.activeElement?.matches('.public-header__menu-button'));
      } else {
        assert.equal(await remote.isVisible(), false);
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), false);
      await page.screenshot({ path: `${output}/home-${width}x900-default.png` });
      await page.close();
    }
    // This checks the shipped redirect in Chromium, not actual IE rendering.
    const legacy = await browser.newPage();
    await legacy.addInitScript(() => Object.defineProperty(document, 'documentMode', { value: 11 }));
    await legacy.goto(`${baseUrl}/toss-pos/`);
    await legacy.waitForURL('**/legacy.html');
    assert.equal(await legacy.locator('h1').innerText(), '탑정보통신');
    assert.equal(await legacy.locator('.remote').getAttribute('href'), 'https://wonremote-a7fd3.web.app/download/agent');
    await legacy.screenshot({ path: `${output}/legacy-1280x720-ie-branch.png` });
    await legacy.close();
  } finally {
    await browser.close();
  }
});
