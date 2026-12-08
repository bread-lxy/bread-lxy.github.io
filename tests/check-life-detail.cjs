// One isolated Chromium, sequential viewports. Screenshots + real native inputs.
const { chromium } = require('C:/Users/lixue/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const baseUrl = process.env.LIFE_BASE_URL || 'http://localhost:57987';
const site = pathname => new URL(pathname, baseUrl).href;
const take = process.argv[2] || 'acceptance';
if (!/^[a-z0-9-]+$/.test(take)) throw Error('Invalid take');
const output = path.resolve('output/playwright/life-detail', take);
fs.mkdirSync(output, { recursive: true });
const result = { checks: [], errors: [] };
function check(name, pass, detail) { result.checks.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`); }
const ready = page => page.waitForSelector('main[data-ready=true]');
const settle = (page, ms = 700) => page.waitForTimeout(ms);
const scroll = async (page, selector) => { await page.locator(selector).evaluate(e => e.scrollIntoView({ behavior: 'instant', block: 'start' })); await settle(page); };
const papers = ['city', 'tree', 'sea'];
const paperSources = { city: '02', tree: '29', sea: '21' };
const stripPhotos = Array.from({ length: 30 }, (_, index) => String(index + 1).padStart(2, '0')).filter(id => !['01', '02', '03', '04', '05', '06', '21', '29'].includes(id));
const paperSelector = name => `.life-paper-wall .life-wall-${name}`;
async function showPaperWall(page, enhanced = true) {
  await page.locator('.life-paper-wall').evaluate(e => e.scrollIntoView({ behavior: 'instant', block: 'center' }));
  await settle(page);
  if (enhanced) await page.waitForFunction(() => document.querySelectorAll('.life-paper-wall .paper-crumple[data-status=ready]').length === 3);
}
async function paperPoint(hit) {
  // Overlapping canvases are not themselves hit targets. Find an exposed paper
  // point through native hit-testing; never force a click through a top layer.
  const point = await hit.evaluate(e => {
    const rect = e.getBoundingClientRect();
    for (const fy of [0.5, 0.35, 0.65, 0.2, 0.8]) {
      for (const fx of [0.5, 0.35, 0.65, 0.2, 0.8]) {
        const x = rect.left + rect.width * fx, y = rect.top + rect.height * fy;
        if (x > 8 && x < innerWidth - 8 && y > 160 && y < innerHeight - 20 && document.elementFromPoint(x, y) === e) return { x, y };
      }
    }
    return null;
  });
  if (!point) throw Error('Paper has no exposed native hit target; a higher paper or scene may block it.');
  return point;
}
const otherPaperStates = (page, name) => page.locator('.life-paper-wall .life-crumple-stage').evaluateAll((stages, current) => stages.filter(e => !e.closest(`.life-wall-${current}`)).map(e => e.getAttribute('data-paper-state')), name);
async function staticPaperWall(page) {
  return page.locator('.life-paper-wall').evaluate(wall => {
    const prints = [...wall.querySelectorAll('.life-wall-print')];
    return prints.length === 3 && !wall.querySelector('.paper-crumple') && prints.every(print => {
      const image = print.querySelector('.life-paper-static');
      return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0 && getComputedStyle(image).visibility !== 'hidden' && image.getBoundingClientRect().height > 0;
    });
  });
}
async function touchDrag(page, context, from, to) {
  const client = await context.newCDPSession(page);
  try {
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
    for (let i = 1; i <= 8; i++) { await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + (to.x - from.x) * i / 8, y: from.y + (to.y - from.y) * i / 8 }] }); await settle(page, 35); }
  } finally {
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }).catch(() => {});
    await client.detach();
  }
  await settle(page);
}
(async () => {
  let browser, fixtureServer;
  try {
    browser = await chromium.launch({ executablePath: 'C:/Users/lixue/AppData/Local/ms-playwright/chromium-1228/chrome-win64/chrome.exe', headless: true });
    for (const [width, height] of [[1440, 1000], [1024, 900], [390, 844]]) {
      const dir = path.join(output, String(width)); fs.mkdirSync(dir, { recursive: true });
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: width === 390, hasTouch: width === 390, recordVideo: { dir: path.join(dir, 'motion'), size: { width, height } } });
      const page = await context.newPage(); page.setDefaultTimeout(15000); page.on('pageerror', e => result.errors.push(`${width}: ${e.message}`));
      const requests = [];
      page.on('request', request => requests.push(request.url()));
      const shot = name => page.screenshot({ path: path.join(dir, `${name}.png`) });
      try {
        await page.goto(site('/#life')); await ready(page); await page.evaluate(() => document.fonts.ready); await scroll(page, '#life');
        check(`${width} no horizontal overflow`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        check(`${width} literary text and no sample notices`, await page.locator('#life').evaluate(e => ['出发', '逃离', 'Being,', 'Dasein,', 'Existence', '断了线的存在本身', '穿过，又穿过，又穿过', '日暮或月光', '模模糊糊', '可见的大海', '和完整的地平线', '梦到的阅读', '永远不会完成', '还有永恒还有空无', '自由的田野', '无比遥远的地方'].every(text => e.textContent.includes(text)) && !/待收录|样片|占位|来源|只要它身上有着|不是此地的本质|既然单调来自我本身|它怎么不可能找到我|我已经很久没有存在了|我很久不是自己了|我在心中翻着一本书|在远处的绝美中绽放|费尔南多|《不安之书》/.test(e.textContent)));
        check(`${width} serif loaded`, await page.evaluate(() => document.fonts.check('48px "Life Serif"')));
        check(`${width} no jellyfish in detail`, await page.locator('#life [class*=jelly]').count() === 0);
        await shot('01-poster');
        await showPaperWall(page);
        check(`${width} all three papers enhance independently`, await page.locator('.life-paper-wall .paper-crumple[data-status=ready]').count() === 3);
        for (const name of papers) check(`${width} ${name} uses the selected real photo`, await page.locator(`${paperSelector(name)} .life-paper-static`).evaluate((image, id) => image.currentSrc.includes(`/travel-${id}-`), paperSources[name]));
        check(`${width} paper prompt has short copy and decorative arrow`, await page.locator('.life-paper-wall').evaluate(wall => {
          const hints = [...wall.querySelectorAll('.life-paper-hint')];
          return hints.length === 1 && hints.every(hint => hint.textContent.trim() === '按一下？' && hint.querySelectorAll('svg').length === 2 && getComputedStyle(hint).pointerEvents === 'none') && !wall.textContent.includes('按住，让纸张留下折痕');
        }));
        check(`${width} prompt is subordinate and clears the paper images`, await page.locator('.life-paper-wall').evaluate(wall => {
          const hint = wall.querySelector('.life-paper-hint');
          const text = hint.querySelector('span');
          const title = wall.closest('.life-poster').querySelector('.life-self-return');
          const bottom = Math.max(...[...wall.querySelectorAll('.paper-crumple-hit')].map(hit => hit.getBoundingClientRect().bottom));
          const font = parseFloat(getComputedStyle(hint).fontSize);
          return font >= 14 && font < parseFloat(getComputedStyle(title).fontSize) && text.getBoundingClientRect().top >= bottom;
        }));
        for (const name of papers) {
          await showPaperWall(page);
          const paper = page.locator(paperSelector(name));
          const hit = paper.locator('.paper-crumple-hit');
          const stage = paper.locator('.life-crumple-stage');
          const from = await paperPoint(hit);
          check(`${width} ${name} paper is reachable below overlapping scenes`, await hit.evaluate(e => getComputedStyle(e).pointerEvents === 'auto' && getComputedStyle(e.closest('.paper-crumple')).pointerEvents === 'none'));
          const otherBefore = await otherPaperStates(page, name);
          if (width > 700) {
            await page.mouse.move(from.x, from.y);
            check(`${width} ${name} paper exposes grab cursor`, await hit.evaluate(e => getComputedStyle(e).cursor === 'grab'));
            await page.mouse.down();
            try {
              await settle(page, 1700);
              check(`${width} ${name} held paper exposes grabbing cursor`, await hit.evaluate(e => getComputedStyle(e).cursor === 'grabbing'));
              check(`${width} ${name} paper reacts to real 1.7s hold`, await hit.getAttribute('aria-pressed') === 'true' && await stage.getAttribute('data-paper-state') === 'holding');
              check(`${width} ${name} pointer paper has no rectangular focus frame`, await hit.evaluate(e => getComputedStyle(e).outlineStyle === 'none'));
              await shot(`02-${name}-paper-held`);
              const beforeDrag = await hit.boundingBox();
              const dragX = Math.min(width - 20, from.x + 32), dragY = Math.max(170, from.y - 18);
              await page.mouse.move(dragX, dragY, { steps: 6 }); await settle(page, 300);
              const afterDrag = await hit.boundingBox();
              check(`${width} ${name} native drag moves the held paper`, !!beforeDrag && !!afterDrag && Math.hypot(afterDrag.x + afterDrag.width / 2 - beforeDrag.x - beforeDrag.width / 2, afterDrag.y + afterDrag.height / 2 - beforeDrag.y - beforeDrag.height / 2) > 1);
              check(`${width} ${name} drag retains only its own hold`, await hit.getAttribute('aria-pressed') === 'true' && JSON.stringify(await otherPaperStates(page, name)) === JSON.stringify(otherBefore));
              await shot(`02-${name}-paper-dragged`);
            } finally { await page.mouse.up(); }
          } else {
            check(`390 ${name} paper permits native vertical touch`, await hit.evaluate(e => getComputedStyle(e).touchAction.split(' ').includes('pan-y')));
            const client = await context.newCDPSession(page);
            try {
              await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
              await settle(page, 1700);
              check(`390 ${name} paper reacts to real 1.7s touch hold`, await hit.getAttribute('aria-pressed') === 'true' && await stage.getAttribute('data-paper-state') === 'holding');
              check(`390 ${name} touch hold leaves other papers unchanged`, JSON.stringify(await otherPaperStates(page, name)) === JSON.stringify(otherBefore));
              await shot(`02-${name}-paper-held`);
            } finally {
              await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }).catch(() => {});
              await client.detach();
            }
          }
          await settle(page, 1400);
          check(`${width} ${name} release retains light crease after 1.4s`, await hit.getAttribute('aria-pressed') === 'false' && await stage.getAttribute('data-paper-state') === 'creased');
          check(`${width} ${name} release does not change another paper`, JSON.stringify(await otherPaperStates(page, name)) === JSON.stringify(otherBefore));
          await shot(`03-${name}-paper-released`);
          if (width > 700) {
            await hit.focus(); await page.keyboard.press('Escape'); await settle(page, 300);
            check(`${width} ${name} Escape resets only this paper`, await stage.getAttribute('data-paper-state') === 'flat' && JSON.stringify(await otherPaperStates(page, name)) === JSON.stringify(otherBefore));
            check(`${width} ${name} keyboard paper retains focus indicator`, await hit.evaluate(e => getComputedStyle(e).outlineStyle !== 'none'));
            for (const key of ['Space', 'Enter']) {
              await page.keyboard.down(key);
              try {
                await settle(page, 1700);
                check(`${width} ${name} keyboard ${key} holds this paper`, await hit.getAttribute('aria-pressed') === 'true');
                const beforeArrow = await hit.boundingBox();
                await page.keyboard.press('ArrowRight'); await settle(page, 350);
                const afterArrow = await hit.boundingBox();
                check(`${width} ${name} keyboard arrow moves held paper`, !!beforeArrow && !!afterArrow && Math.abs(afterArrow.x + afterArrow.width / 2 - beforeArrow.x - beforeArrow.width / 2) > 1 && await hit.getAttribute('aria-pressed') === 'true');
              } finally { await page.keyboard.up(key); }
              await settle(page, 1400);
              check(`${width} ${name} keyboard ${key} release retains crease`, await stage.getAttribute('data-paper-state') === 'creased' && await hit.getAttribute('aria-pressed') === 'false');
              await page.keyboard.press('Escape'); await settle(page, 300);
            }
          } else {
            await showPaperWall(page);
            const swipeFrom = await paperPoint(hit);
            const y = await page.evaluate(() => scrollY);
            await touchDrag(page, context, swipeFrom, { x: swipeFrom.x, y: Math.max(80, swipeFrom.y - 210) });
            check(`390 vertical swipe starting on ${name} paper scrolls document`, await page.evaluate(() => scrollY) > y + 60);
            check(`390 ${name} vertical swipe never leaves a held pointer`, await page.locator(`${paperSelector(name)} .paper-crumple-hit[aria-pressed=true]`).count() === 0);
          }
        }
        await scroll(page, '#life');
        await page.evaluate(() => scrollBy({ top: 460, behavior: 'instant' })); await settle(page); await shot('04-poster-lower');
        await scroll(page, '#life-travel'); await page.waitForSelector('#life .flex-carousel canvas'); await settle(page, 1100); await shot('05-travel');
        check(`${width} only visible effect mounted`, await page.locator('#life .paper-crumple').count() === 0);
        check(`${width} all 22 photos are present without an expand button`, await page.locator('#life-travel .life-native-strip button').count() === 22 && await page.locator('#life-travel .life-expand').count() === 0);
        const fetchedTextures = [...new Set(requests.map(url => url.match(/\/life\/travel\/travel-(\d+)-(?:desktop|mobile)\.webp/)?.[1]).filter(id => stripPhotos.includes(id)))];
        check(`${width} initial carousel loads a subset of its textures`, fetchedTextures.length > 0 && fetchedTextures.length < 22, fetchedTextures);
        check(`${width} no full travel photo is requested before opening a viewer`, !requests.some(url => /\/life\/travel\/travel-\d+-full\.webp/.test(url)));
        if (width === 390) check('390 requests no desktop travel textures', !requests.some(url => /\/life\/travel\/travel-\d+-desktop\.webp/.test(url)));
        const carousel = page.locator('#life .flex-carousel');
        check(`${width} travel starts at the first photo`, (await carousel.locator('.flex-carousel__live').innerText()).endsWith('1 of 22'));
        await carousel.focus(); const before = await carousel.locator('.flex-carousel__live').innerText();
        await page.keyboard.press('ArrowRight'); await settle(page, 1200);
        check(`${width} travel arrow selects next`, before !== await carousel.locator('.flex-carousel__live').innerText());
        await page.keyboard.press('Enter'); await page.waitForSelector('dialog[open]');
        check(`${width} same clean image viewer`, await page.locator('.publication-clean-media img').count() === 1 && await page.locator('dialog .media-sample-note').count() === 0);
        check(`${width} deliberate open loads the complete travel photo`, /\/life\/travel\/travel-\d+-full\.webp$/.test(await page.locator('.publication-clean-media img').getAttribute('src')));
        await page.keyboard.press('Escape'); await page.waitForSelector('dialog[open]', { state: 'detached' }); await settle(page);
        check(`${width} travel viewer restores focus`, await carousel.evaluate(e => document.activeElement === e));
        if (width === 1440) {
          await page.keyboard.press('Home'); await settle(page, 850);
          let visitedAll = /1 of 22$/.test(await carousel.locator('.flex-carousel__live').innerText());
          for (let number = 2; number <= 22; number++) {
            await page.keyboard.press('ArrowRight');
            await page.waitForFunction(expected => document.querySelector('#life .flex-carousel__live')?.textContent.endsWith(`${expected} of 22`), number);
            await settle(page, 650);
            visitedAll = visitedAll && (await carousel.locator('.flex-carousel__live').innerText()).endsWith(`${number} of 22`);
          }
          check('1440 keyboard reaches every one of the 22 photographs', visitedAll);
          await shot('05-travel-last');
          await page.keyboard.press('Enter'); await page.waitForSelector('dialog[open]');
          check('1440 final photograph opens its matching full image', (await page.locator('.publication-clean-media img').getAttribute('src')).endsWith('/travel-30-full.webp'));
          await page.keyboard.press('Escape'); await page.waitForSelector('dialog[open]', { state: 'detached' });
          await carousel.focus(); await page.keyboard.press('Home'); await settle(page, 900);
        }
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
        check(`${width} books retain the same two source images`, await page.locator('#life-books .life-books-static img').evaluateAll(images => images.length === 2 && images[0].src.endsWith('/publication/samples/nga-pine-study.jpg') && images[1].src.endsWith('/publication/samples/cma-pomegranate-study.jpg')));
        check(`${width} no redundant expand button for the current inventory`, await page.locator('#life .life-expand').count() === 0);
        await page.locator('[data-focus-key=header-home]').click(); await settle(page, 1500);
        check(`${width} HOME releases detail engines`, await page.locator('#life canvas').count() === 0);
        // The original lobby, untouched by this detail change.
        if (await page.locator('.world-tab[data-world=life]').getAttribute('aria-pressed') !== 'true') await page.locator('.world-tab[data-world=life]').click();
        await settle(page, 1200);
        check(`${width} HOME remains in LIFE lobby`, await page.evaluate(() => !location.hash && scrollY < 2 && document.querySelector('.world-tab[data-world=life]').getAttribute('aria-pressed') === 'true'));
        check(`${width} homepage keeps six selected photos with 04 in the largest slot`, await page.locator('.life-scene .life-paper-slot').evaluateAll(slots => {
          const expected = { pine: '04', pomegranate: '05', shore: '06', city: '03', forest: '01', 'pine-detail': '02' };
          return slots.length === 6 && slots.every(slot => slot.querySelector('.life-paper>img')?.src.endsWith(`/travel-${expected[slot.dataset.paper]}-small.webp`)) && slots.filter(slot => getComputedStyle(slot).display !== 'none').sort((a, b) => b.getBoundingClientRect().width * b.getBoundingClientRect().height - a.getBoundingClientRect().width * a.getBoundingClientRect().height)[0].dataset.paper === 'pine';
        }));
        await shot('08-home-protected');
        for (const collection of ['travel', 'books', 'music', 'culture']) {
          // Direct URLs are cold document entries, not Chromium's competing
          // native same-document hash scroll for a non-DOM route fragment.
          await page.goto('about:blank');
          await page.goto(site(`/#life/collection/${collection}`)); await ready(page); await page.evaluate(() => document.fonts.ready);
          // Wait for the actual router focus/position contract, not a fixed 700ms guess.
          const located = await page.waitForFunction(id => { const el = document.getElementById(`life-${id === 'travel' ? 'travel' : 'books'}`), r = el?.getBoundingClientRect(); return document.activeElement === el && r?.top >= 90 && r.top < 180; }, collection, { timeout: 3000 }).then(() => true, () => false);
          check(`${width} deep link ${collection}`, located, located ? undefined : await page.evaluate(id => ({ active: document.activeElement?.id, top: document.getElementById(`life-${id === 'travel' ? 'travel' : 'books'}`)?.getBoundingClientRect().top, fonts: document.fonts.status, scrollY }), collection));
        }
        await page.locator('[data-focus-key=reading-projects]').click(); await settle(page); await page.goBack(); await settle(page);
        check(`${width} section Back restores LIFE`, await page.evaluate(() => location.hash.startsWith('#life')));
      } catch (e) { check(`${width} scenario completed`, false, e.message); await shot('failure').catch(() => {}); }
      finally { await context.close(); }
    }

    // Vinext routes do not expose HTML test files. Serve only this fixture with
    // a separate Vite instance; the production configuration remains unchanged.
    const { createServer } = await import('vite');
    const { default: react } = await import('@vitejs/plugin-react');
    fixtureServer = await createServer({ configFile: false, root: path.resolve(__dirname, '..'), cacheDir: path.join(output, 'fixture-cache'), plugins: [react()], appType: 'mpa', server: { host: '127.0.0.1', port: 0 } });
    await fixtureServer.listen();
    const fixture = search => new URL(`/tests/life-detail-harness.html${search || ''}`, fixtureServer.resolvedUrls.local[0]).href;
    // Large inventories exist only in this test fixture, never shipped as personal content.
    const context = await browser.newContext({ viewport: { width: 1024, height: 900 } });
    const page = await context.newPage(); page.setDefaultTimeout(12000); page.on('pageerror', e => result.errors.push(`fixtures: ${e.message}`));
    try {
      await page.goto(fixture('?many')); await page.waitForSelector('.life-detail');
      await scroll(page, '#life-travel'); await page.waitForSelector('.life-travel-stage canvas');
      check('large travel inventory keeps all 36 images in its single strip', await page.locator('#life-travel .life-native-strip button').count() === 36 && await page.locator('#life-travel .life-expand').count() === 0);
      await page.locator('#life-travel .flex-carousel').focus(); await page.keyboard.press('End'); await settle(page, 1000);
      check('large travel inventory can select its last image', (await page.locator('#life-travel .flex-carousel__live').innerText()).endsWith('36 of 36'));
      for (const section of ['books']) {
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
      await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto(fixture()); await page.waitForSelector('.life-detail');
      await showPaperWall(page, false);
      check('reduced motion retains all three static paper images without hit areas', await staticPaperWall(page) && await page.locator('.life-paper-wall .paper-crumple-hit').count() === 0);
      await scroll(page, '#life-travel'); check('reduced motion has static keyboard-accessible image strip', await page.locator('.life-detail canvas').count() === 0 && await page.locator('.life-native-strip button').first().isVisible());
      await page.locator('.life-native-strip button').first().click(); await page.waitForSelector('dialog[open]'); await page.keyboard.press('Escape');
      check('reduced motion viewer restores image focus', await page.locator('.life-native-strip button').first().evaluate(e => document.activeElement === e));
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(fixture()); await page.waitForSelector('.life-detail'); await scroll(page, '#life-travel'); await page.waitForSelector('.life-travel-stage canvas');
      await page.locator('.life-travel-stage canvas').evaluate(canvas => canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()); await settle(page);
      check('WebGL context loss switches to static strip', await page.locator('.life-travel-stage').getAttribute('data-enhanced') === 'false' && await page.locator('.life-native-strip button').first().isVisible());
      await page.goto(fixture('?missing')); await page.waitForSelector('.life-detail'); await scroll(page, '#life-travel'); await settle(page, 1000);
      check('missing image falls back without a stranded WebGL tile', await page.locator('.life-travel-stage').getAttribute('data-enhanced') === 'false' && await page.locator('.life-travel-stage .life-image-failed').count() === 1);
      for (const name of papers) {
        await page.goto(fixture()); await page.waitForSelector('.life-detail'); await showPaperWall(page);
        await page.locator(`${paperSelector(name)} canvas`).evaluate(canvas => canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
        await page.waitForFunction(current => document.querySelector(`.life-wall-${current} .life-crumple-stage`)?.getAttribute('data-enhanced') === 'false', name);
        const surviving = papers.filter(other => other !== name);
        check(`${name} context loss affects only its own paper`, await page.locator(`${paperSelector(name)} .life-paper-static`).isVisible() && await page.locator('.life-paper-wall .paper-crumple[data-status=ready]').count() === 2);
        for (const other of surviving) {
          const hit = page.locator(`${paperSelector(other)} .paper-crumple-hit`);
          await hit.focus(); await page.keyboard.down('Space');
          try {
            await settle(page, 100);
            check(`${other} remains interactive after ${name} context loss`, await hit.getAttribute('aria-pressed') === 'true');
          } finally { await page.keyboard.up('Space'); }
        }
        const missingPattern = `**/life/travel/travel-${paperSources[name]}-*.webp`;
        await page.route(missingPattern, route => route.abort());
        try {
          await page.goto(fixture()); await page.waitForSelector('.life-detail'); await showPaperWall(page, false);
          await page.waitForFunction(current => document.querySelector(`.life-wall-${current} .life-wall-failed`) && document.querySelectorAll('.life-paper-wall .paper-crumple[data-status=ready]').length === 2, name);
          check(`${name} missing image preserves only its own paper silhouette`, await page.locator(`${paperSelector(name)} .life-wall-failed`).count() === 1 && await page.locator('.life-paper-wall .life-wall-failed').count() === 1 && await page.locator(`${paperSelector(name)} .life-crumple-stage`).getAttribute('data-enhanced') === 'false');
          for (const other of surviving) {
            const hit = page.locator(`${paperSelector(other)} .paper-crumple-hit`);
            await hit.focus(); await page.keyboard.down('Enter');
            try {
              await settle(page, 100);
              check(`${other} remains interactive after ${name} image failure`, await hit.getAttribute('aria-pressed') === 'true');
            } finally { await page.keyboard.up('Enter'); }
          }
        } finally { await page.unroute(missingPattern); }
      }
      const allPaperPattern = '**/life/travel/travel-{02,21,29}-*.webp';
      await page.route(allPaperPattern, route => route.abort());
      await page.goto(fixture()); await page.waitForSelector('.life-detail'); await showPaperWall(page, false);
      await page.waitForFunction(() => document.querySelectorAll('.life-paper-wall .life-wall-failed').length === 3 && document.querySelectorAll('.life-paper-wall canvas').length === 0);
      check('paper wall failures preserve three paper silhouettes', await page.locator('.life-paper-wall .life-wall-failed').count() === 3 && await page.locator('.life-paper-wall img').count() === 0);
      await page.unroute(allPaperPattern);
      await page.addInitScript(() => { const original = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...args) { return /webgl/.test(type) ? null : original.call(this, type, ...args); }; });
      await page.goto(fixture()); await page.waitForSelector('.life-detail'); await showPaperWall(page, false);
      check('no WebGL retains all three visible static papers', await staticPaperWall(page) && await page.locator('.life-paper-wall canvas').count() === 0);
      await scroll(page, '#life-travel');
      check('no WebGL retains usable native images', await page.locator('.life-travel-stage canvas').count() === 0 && await page.locator('.life-native-strip button').first().isVisible());
    } catch (e) { check('fixture scenarios completed', false, e.message); await page.screenshot({ path: path.join(output, 'fixture-failure.png') }).catch(() => {}); }
    finally { await context.close(); }
    check('no unexpected runtime errors', result.errors.length === 0, result.errors);
  } catch (e) { result.errors.push(e.stack); }
  finally {
    await browser?.close(); await fixtureServer?.close(); fs.writeFileSync(path.join(output, 'result.json'), JSON.stringify(result, null, 2));
    const failed = result.checks.filter(x => !x.pass); console.log(JSON.stringify({ checks: result.checks.length, failed, errors: result.errors }, null, 2));
    if (failed.length || result.errors.length) process.exitCode = 1;
  }
})();
