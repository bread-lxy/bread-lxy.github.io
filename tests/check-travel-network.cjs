// Scope network throttling to the photo interaction after the app has booted.
// This avoids measuring the development server's unbundled JavaScript.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/lixue/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.LIFE_BASE_URL || 'http://localhost:57987';
const output = path.resolve('output/playwright/travel-network');
fs.mkdirSync(output, { recursive: true });

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || 'C:/Users/lixue/AppData/Local/ms-playwright/chromium-1228/chrome-win64/chrome.exe', headless: true });
  const results = [];
  try {
    for (const width of [1440, 390]) {
      const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 1000 }, isMobile: width === 390, hasTouch: width === 390 });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.setDefaultTimeout(30000);
      try {
        await page.goto(`${base}/#life`);
        await page.waitForSelector('main[data-ready=true]');
        // Resolve lazy graphics modules before throttling; each subsequent
        // renderer still has to request its textures with HTTP cache disabled.
        await page.locator('.life-paper-wall').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.waitForFunction(() => document.querySelectorAll('.life-paper-wall .paper-crumple[data-status=ready]').length === 3);
        await page.locator('#life-travel').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
        await page.waitForSelector('.life-travel-stage canvas');
        await page.evaluate(() => { location.hash = ''; });
        await page.waitForFunction(() => !document.querySelector('.life-travel-stage canvas'));
        const client = await context.newCDPSession(page);
        await client.send('Network.enable');
        await client.send('Network.clearBrowserCache');
        await client.send('Network.setCacheDisabled', { cacheDisabled: true });
        await client.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 160 * 1024, uploadThroughput: 80 * 1024, connectionType: 'cellular3g' });
        const requests = [];
        page.on('request', request => { if (request.url().includes('/life/travel/')) requests.push(request.url()); });
        await page.evaluate(() => {
          performance.clearResourceTimings();
          performance.setResourceTimingBufferSize(2000);
          window.__travelLayoutShifts = 0;
          new PerformanceObserver(list => { for (const entry of list.getEntries()) if (!entry.hadRecentInput && entry.sources.some(source => source.node?.closest?.('.life-detail'))) window.__travelLayoutShifts += entry.value; }).observe({ type: 'layout-shift', buffered: false });
          location.hash = 'life';
        });
        await page.waitForSelector('.life-paper-wall');
        await page.locator('.life-paper-wall').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.waitForFunction(() => document.querySelectorAll('.life-paper-wall .paper-crumple[data-status=ready]').length === 3);
        await page.waitForTimeout(700);
        await page.screenshot({ path: path.join(output, `${width}-wall.png`) });
        await page.locator('#life-travel').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
        await page.waitForSelector('.life-travel-stage canvas');
        const firstSrc = `/life/travel/travel-07-${width === 390 ? 'mobile' : 'desktop'}.webp`;
        await page.waitForFunction(src => performance.getEntriesByType('resource').some(entry => entry.name.endsWith(src) && entry.responseEnd > 0), firstSrc);
        await page.waitForTimeout(7000);
        const before = [...new Set(requests)];
        const stripIds = new Set(['07','08','09','10','11','12','13','14','15','16','17','18','19','20','22','23','24','25','26','27','28','30']);
        const textures = before.filter(url => /-(mobile|desktop)\.webp$/.test(url) && stripIds.has(url.match(/travel-(\d+)-/)[1]));
        assert.ok(textures.length > 0 && textures.length < 22, 'only nearby travel textures are requested');
        assert.equal(before.some(url => url.endsWith('-full.webp')), false, 'full-size viewer assets wait for user input');
        if (width === 390) assert.equal(before.some(url => url.endsWith('-desktop.webp')), false, 'mobile never downloads desktop travel textures');
        assert.equal(await page.locator('#life-travel .life-gallery-number').textContent(), '01 — 22');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
        await page.screenshot({ path: path.join(output, `${width}-strip.png`) });
        const carousel = page.locator('[data-focus-key="life-travel-carousel"]');
        await carousel.focus();
        await page.keyboard.press('Enter');
        const image = page.locator('dialog[open] .publication-clean-media img');
        await image.waitFor();
        await image.evaluate(el => el.decode());
        assert.ok((await image.getAttribute('src')).endsWith('/travel-07-full.webp'));
        await page.keyboard.press('Escape');
        await page.waitForSelector('dialog[open]', { state: 'detached' });
        await page.waitForTimeout(400);
        assert.equal(await carousel.evaluate(el => document.activeElement === el), true);
        const layoutShift = await page.evaluate(() => window.__travelLayoutShifts);
        assert.ok(layoutShift < 0.1, `layout shift remained small: ${layoutShift}`);
        assert.deepEqual(errors, []);
        results.push({ width, throughputBytesPerSecond: 160 * 1024, latencyMs: 150, initialTextureCount: textures.length, beforeViewerRequests: before.map(url => new URL(url).pathname), layoutShift, pageErrors: errors, passed: true });
        await client.detach();
        console.log(`PASS ${width}: ${textures.length} nearby textures, no premature full image, layout shift ${layoutShift}`);
      } catch (error) {
        await page.screenshot({ path: path.join(output, `${width}-failure.png`) }).catch(() => {});
        results.push({ width, passed: false, error: error.message, diagnostics: await page.evaluate(() => ({ hash: location.hash, travel: document.querySelector('.life-travel-stage')?.outerHTML.slice(0, 1500), photoResources: performance.getEntriesByType('resource').filter(entry => entry.name.includes('/life/travel/')).map(entry => ({ name: entry.name, responseEnd: entry.responseEnd })) })) });
        throw error;
      } finally { await context.close(); }
    }
  } finally {
    await browser.close();
    fs.writeFileSync(path.join(output, 'result.json'), JSON.stringify(results, null, 2));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
