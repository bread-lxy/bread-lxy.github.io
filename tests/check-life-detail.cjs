// One isolated Chromium, sequential viewports. Screenshots + real native inputs.
const { chromium } = require('C:/Users/lixue/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const take = process.argv[2] || 'acceptance';
if (!/^[a-z0-9-]+$/.test(take)) throw Error('Invalid take');
const output = path.resolve('output/playwright/life-detail', take);
fs.mkdirSync(output, { recursive: true });
const result = { checks: [], errors: [] };
function check(name, pass, detail) { result.checks.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`); }
const ready = page => page.waitForSelector('main[data-ready=true]');
const settle = (page, ms = 700) => page.waitForTimeout(ms);
const scroll = async (page, selector) => { await page.locator(selector).evaluate(e => e.scrollIntoView({ behavior: 'instant', block: 'start' })); await settle(page); };
async function touchDrag(page, context, from, to) {
  const client = await context.newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
  for (let i = 1; i <= 8; i++) { await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + (to.x - from.x) * i / 8, y: from.y + (to.y - from.y) * i / 8 }] }); await settle(page, 35); }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await client.detach(); await settle(page);
}
(async () => {
  let browser;
  try {
    browser = await chromium.launch({ executablePath: 'C:/Users/lixue/AppData/Local/ms-playwright/chromium-1228/chrome-win64/chrome.exe', headless: true });
    for (const [width, height] of [[1440, 1000], [1024, 900], [390, 844]]) {
      const dir = path.join(output, String(width)); fs.mkdirSync(dir, { recursive: true });
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: width === 390, hasTouch: width === 390, recordVideo: { dir: path.join(dir, 'motion'), size: { width, height } } });
      const page = await context.newPage(); page.setDefaultTimeout(15000); page.on('pageerror', e => result.errors.push(`${width}: ${e.message}`));
      const shot = name => page.screenshot({ path: path.join(dir, `${name}.png`) });
      try {
        await page.goto('http://localhost:57987/#life'); await ready(page); await page.evaluate(() => document.fonts.ready); await scroll(page, '#life');
        check(`${width} no horizontal overflow`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        check(`${width} literary text and no sample notices`, await page.locator('#life').evaluate(e => ['出发', '逃离', 'Being,', 'Dasein,', 'Existence', '断了线的存在本身', '穿过，又穿过，又穿过', '日暮或月光', '模模糊糊', '可见的大海', '和完整的地平线', '梦到的阅读', '永远不会完成', '还有永恒还有空无', '自由的田野', '无比遥远的地方'].every(text => e.textContent.includes(text)) && !/待收录|样片|占位|来源|只要它身上有着|不是此地的本质|既然单调来自我本身|它怎么不可能找到我|我已经很久没有存在了|我很久不是自己了|我在心中翻着一本书|在远处的绝美中绽放|费尔南多|《不安之书》/.test(e.textContent)));
        check(`${width} serif loaded`, await page.evaluate(() => document.fonts.check('48px "Life Serif"')));
        check(`${width} no jellyfish in detail`, await page.locator('#life [class*=jelly]').count() === 0);
        await shot('01-poster');
        if (width > 700) {
          await page.waitForSelector('#life .paper-crumple[data-status=ready]');
          const hit = page.locator('#life .paper-crumple-hit');
          await hit.hover(); await page.mouse.down(); await settle(page, 1200);
          check(`${width} paper reacts to real hold`, await hit.getAttribute('aria-pressed') === 'true');
          check(`${width} pointer paper has no rectangular focus frame`, await hit.evaluate(e => getComputedStyle(e).outlineStyle === 'none'));
          await shot('02-paper-held');
          await page.mouse.up(); await settle(page, 1300);
          check(`${width} paper retains light crease`, await page.locator('.life-crumple-stage').getAttribute('data-paper-state') === 'creased'); await shot('03-paper-released');
          await hit.focus(); await page.keyboard.press('Escape'); await settle(page, 1000);
          check(`${width} keyboard paper retains focus indicator`, await hit.evaluate(e => getComputedStyle(e).outlineStyle !== 'none'));
          await page.keyboard.down('Space'); await settle(page, 350); check(`${width} paper keyboard hold`, await hit.getAttribute('aria-pressed') === 'true'); await page.keyboard.up('Space');
        } else check('390 paper is static and cannot capture gestures', await page.locator('#life .paper-crumple').count() === 0);
        await page.evaluate(() => scrollBy({ top: 460, behavior: 'instant' })); await settle(page); await shot('04-poster-lower');
        await scroll(page, '#life-travel'); await page.waitForSelector('#life .flex-carousel canvas'); await settle(page, 1100); await shot('05-travel');
        check(`${width} only visible effect mounted`, await page.locator('#life .paper-crumple').count() === 0);
        const carousel = page.locator('#life .flex-carousel');
        await carousel.focus(); const before = await carousel.locator('.flex-carousel__live').innerText();
        await page.keyboard.press('ArrowRight'); await settle(page, 1200);
        check(`${width} travel arrow selects next`, before !== await carousel.locator('.flex-carousel__live').innerText());
        await page.keyboard.press('Enter'); await page.waitForSelector('dialog[open]');
        check(`${width} same clean image viewer`, await page.locator('.publication-clean-media img').count() === 1 && await page.locator('dialog .media-sample-note').count() === 0);
        await page.keyboard.press('Escape'); await page.waitForSelector('dialog[open]', { state: 'detached' }); await settle(page);
        check(`${width} travel viewer restores focus`, await carousel.evaluate(e => document.activeElement === e));
        const rect = await carousel.boundingBox();
        if (width === 390) {
          const beforeSwipe = await carousel.locator('.flex-carousel__live').innerText();
          await touchDrag(page, context, { x: 310, y: rect.y + rect.height / 2 }, { x: 60, y: rect.y + rect.height / 2 }); await settle(page, 800);
          check('390 real horizontal touch changes travel image', beforeSwipe !== await carousel.locator('.flex-carousel__live').innerText());
          const y = await page.evaluate(() => scrollY);
          await touchDrag(page, context, { x: 180, y: 580 }, { x: 180, y: 310 });
          check('390 vertical touch scrolls page over carousel', await page.evaluate(() => scrollY) > y + 80);
        } else {
          await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2); const y = await page.evaluate(() => scrollY); await page.mouse.wheel(0, 240); await settle(page);
          check(`${width} wheel scrolls document over carousel`, await page.evaluate(() => scrollY) > y + 100);
        }
        await scroll(page, '#life-books'); await page.waitForSelector('#life .accordion-gallery'); await settle(page); await shot('06-books');
        const first = page.locator('#life .ag-panel').first(); await first.focus(); await settle(page);
        check(`${width} book focus expands panel`, (await first.getAttribute('class')).includes('ag-panel--active'));
        const zoom = page.locator('#life .ag-panel__zoom'); await zoom.click(); await page.waitForSelector('dialog[open]'); await page.keyboard.press('Escape'); await page.waitForSelector('dialog[open]', { state: 'detached' }); await settle(page);
        check(`${width} book viewer restores focus`, await page.locator('#life .ag-panel__zoom').evaluate(e => document.activeElement === e));
        await shot('07-books-expanded');
        check(`${width} no redundant expand button for five current assets`, await page.locator('#life .life-expand').count() === 0);
        await page.locator('[data-focus-key=header-home]').click(); await settle(page, 1500);
        check(`${width} HOME releases detail engines`, await page.locator('#life canvas').count() === 0);
        // The original lobby, untouched by this detail change.
        if (await page.locator('.world-tab[data-world=life]').getAttribute('aria-pressed') !== 'true') await page.locator('.world-tab[data-world=life]').click();
        await settle(page, 1200);
        check(`${width} HOME remains in LIFE lobby`, await page.evaluate(() => !location.hash && scrollY < 2 && document.querySelector('.world-tab[data-world=life]').getAttribute('aria-pressed') === 'true'));
        await shot('08-home-protected');
        for (const collection of ['travel', 'books', 'music', 'culture']) {
          // Direct URLs are cold document entries, not Chromium's competing
          // native same-document hash scroll for a non-DOM route fragment.
          await page.goto('about:blank');
          await page.goto(`http://localhost:57987/#life/collection/${collection}`); await ready(page); await settle(page);
          check(`${width} deep link ${collection}`, await page.evaluate(id => { const el = document.getElementById(`life-${id === 'travel' ? 'travel' : 'books'}`), r = el.getBoundingClientRect(); return document.activeElement === el && r.top >= 90 && r.top < 180; }, collection));
        }
        await page.locator('[data-focus-key=reading-projects]').click(); await settle(page); await page.goBack(); await settle(page);
        check(`${width} section Back restores LIFE`, await page.evaluate(() => location.hash.startsWith('#life')));
      } catch (e) { check(`${width} scenario completed`, false, e.message); await shot('failure').catch(() => {}); }
      finally { await context.close(); }
    }

    // Large inventories exist only in this test fixture, never shipped as personal content.
    const context = await browser.newContext({ viewport: { width: 1024, height: 900 } });
    const page = await context.newPage(); page.setDefaultTimeout(12000); page.on('pageerror', e => result.errors.push(`fixtures: ${e.message}`));
    try {
      await page.goto('http://localhost:57987/tests/life-detail-harness.html?many'); await page.waitForSelector('.life-detail');
      for (const section of ['travel', 'books']) {
        await scroll(page, `#life-${section}`);
        const toggle = page.locator(`#life-${section} .life-gallery-tools .life-expand`); await toggle.click();
        check(`${section} expands all 36 images`, await page.locator(`#life-${section}-all .life-image-button`).count() === 36);
        const last = page.locator(`#life-${section} .life-collapse-row button`); await last.click();
        // Native scroll positions are integer pixels; fractional layout can land within 1px of the edge.
        check(`${section} collapse returns focus and stable location`, await toggle.evaluate(e => { const r = e.getBoundingClientRect(); return document.activeElement === e && r.top >= -1 && r.bottom <= innerHeight + 1; }) && await page.locator(`#life-${section}-all`).isHidden());
      }
      await scroll(page, '#life-books'); await page.waitForSelector('.ag-panel');
      await page.locator('.ag-panel').first().focus();
      for (let i = 1; i <= 5; i++) { await page.keyboard.press('ArrowRight'); await settle(page, 60); check(`four book panels continuous arrow ${i}`, await page.locator('.ag-panel').nth(i % 4).evaluate(e => document.activeElement === e && e.classList.contains('ag-panel--active'))); }
      await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('http://localhost:57987/tests/life-detail-harness.html'); await page.waitForSelector('.life-detail');
      await scroll(page, '#life-travel'); check('reduced motion has static keyboard-accessible image strip', await page.locator('.life-detail canvas').count() === 0 && await page.locator('.life-native-strip button').first().isVisible());
      await page.locator('.life-native-strip button').first().click(); await page.waitForSelector('dialog[open]'); await page.keyboard.press('Escape');
      check('reduced motion viewer restores image focus', await page.locator('.life-native-strip button').first().evaluate(e => document.activeElement === e));
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto('http://localhost:57987/tests/life-detail-harness.html'); await page.waitForSelector('.life-detail'); await scroll(page, '#life-travel'); await page.waitForSelector('.life-travel-stage canvas');
      await page.locator('.life-travel-stage canvas').evaluate(canvas => canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()); await settle(page);
      check('WebGL context loss switches to static strip', await page.locator('.life-travel-stage').getAttribute('data-enhanced') === 'false' && await page.locator('.life-native-strip button').first().isVisible());
      await page.goto('http://localhost:57987/tests/life-detail-harness.html?missing'); await page.waitForSelector('.life-detail'); await scroll(page, '#life-travel'); await settle(page, 1000);
      check('missing image falls back without a stranded WebGL tile', await page.locator('.life-travel-stage').getAttribute('data-enhanced') === 'false' && await page.locator('.life-travel-stage .life-image-failed').count() === 1);
      await page.route('**/publication/samples/*', route => route.abort());
      await page.goto('http://localhost:57987/tests/life-detail-harness.html'); await page.waitForSelector('.life-detail'); await settle(page, 900);
      check('paper wall failures preserve three paper silhouettes', await page.locator('.life-paper-wall .life-wall-failed').count() === 3 && await page.locator('.life-paper-wall img').count() === 0);
      await page.unroute('**/publication/samples/*');
      await page.addInitScript(() => { const original = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...args) { return /webgl/.test(type) ? null : original.call(this, type, ...args); }; });
      await page.goto('http://localhost:57987/tests/life-detail-harness.html'); await page.waitForSelector('.life-detail'); await scroll(page, '#life-travel');
      check('no WebGL retains usable native images', await page.locator('.life-travel-stage canvas').count() === 0 && await page.locator('.life-native-strip button').first().isVisible());
    } catch (e) { check('fixture scenarios completed', false, e.message); await page.screenshot({ path: path.join(output, 'fixture-failure.png') }).catch(() => {}); }
    finally { await context.close(); }
    check('no unexpected runtime errors', result.errors.length === 0, result.errors);
  } catch (e) { result.errors.push(e.stack); }
  finally {
    await browser?.close(); fs.writeFileSync(path.join(output, 'result.json'), JSON.stringify(result, null, 2));
    const failed = result.checks.filter(x => !x.pass); console.log(JSON.stringify({ checks: result.checks.length, failed, errors: result.errors }, null, 2));
    if (failed.length || result.errors.length) process.exitCode = 1;
  }
})();
