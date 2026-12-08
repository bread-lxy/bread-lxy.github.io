// Run with: playwright-cli -s=pixel-guide run-code --filename=<absolute path>
async page => {
  const checks = [];
  const check = (label, pass) => { if (!pass) throw Error(label); checks.push(label); };
  const floating = page.locator('.pixel-guide-button--floating');
  const compact = page.locator('.pixel-guide-button--compact');
  const menu = page.locator('#quick-menu');
  await page.goto(page.url().split('#')[0] + '#research');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForFunction(() => document.querySelector('.pixel-guide-button--floating')?.dataset.loaded === 'true');
  check('desktop uses the floating entrance', await floating.isVisible() && !await compact.isVisible());
  check('exact desktop pixel grid', await floating.locator('.pixel-guide-sprite').evaluate(element => {
    const rect = element.getBoundingClientRect();
    const image = element.querySelector('img');
    return rect.width === 64 && rect.height === 80 && image.naturalWidth === 128 && image.naturalHeight === 80 && getComputedStyle(image).imageRendering === 'pixelated';
  }));
  await floating.hover();
  check('hover starts a stepped wave', await floating.locator('img').evaluate(element => element.dataset.action === 'wave' && getComputedStyle(element).animationTimingFunction.includes('steps')));
  check('frames hold then switch without interpolation', await floating.locator('img').evaluate(element => {
    const animation = element.getAnimations()[0];
    animation.pause();
    animation.currentTime = 30; const first = getComputedStyle(element).transform;
    animation.currentTime = 90; const held = getComputedStyle(element).transform;
    animation.currentTime = 190; const next = getComputedStyle(element).transform;
    animation.play();
    return first === held && next !== held;
  }));
  await floating.click();
  check('click opens menu immediately during acknowledgement', await menu.isVisible() && await floating.getAttribute('aria-expanded') === 'true');
  check('purple menu and readable controls', await menu.evaluate(element => getComputedStyle(element).backgroundColor === 'rgb(37, 24, 52)' && [...element.querySelectorAll('button')].every(button => button.getBoundingClientRect().height >= 44)));
  await page.screenshot({ path: 'output/pixel-guide-desktop-menu.png' });
  await page.keyboard.press('Escape');
  check('Escape closes and returns focus', !await menu.isVisible() && await floating.evaluate(element => element === document.activeElement));
  await floating.press('Enter');
  check('keyboard opens with focus inside menu', await menu.locator('button').first().evaluate(element => element === document.activeElement));
  await menu.getByRole('button', { name: /03.*项目/ }).click();
  await page.waitForURL('**/#projects');
  check('section selection navigates and closes menu', !await menu.isVisible());
  await floating.click();
  await floating.click();
  check('repeated clicks keep toggle state consistent', !await menu.isVisible());
  await floating.click();
  await page.mouse.click(700, 200);
  check('outside pointer closes menu', !await menu.isVisible());
  await floating.click();
  await menu.getByRole('button', { name: '联系 ↗', exact: true }).click();
  check('contact action keeps existing dialog behavior', await page.locator('dialog[open]').isVisible() && !await menu.isVisible());
  await page.keyboard.press('Escape');
  for (const [width, height] of [[1024,768], [390,844], [320,568]]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => document.querySelector('.pixel-guide-button--compact')?.dataset.paused === 'false');
    check(`${width}: one compact entrance`, await compact.isVisible() && !await floating.isVisible());
    check(`${width}: compact grid and touch target`, await compact.evaluate(element => {
      const rect = element.getBoundingClientRect();
      const sprite = element.querySelector('.pixel-guide-sprite').getBoundingClientRect();
      return rect.width >= 44 && rect.height >= 44 && sprite.width === 32 && sprite.height === 40 && rect.right <= innerWidth;
    }));
    check(`${width}: navigation entries do not overlap`, await page.locator('.publication-index').evaluate(element => {
      const controls = [...element.querySelectorAll(':scope > a, :scope > button')].map(child => child.getBoundingClientRect());
      return controls.every((rect, index) => rect.left >= 0 && rect.right <= innerWidth && (index === 0 || rect.left >= controls[index - 1].right - 1));
    }));
    await compact.click();
    check(`${width}: menu fits viewport`, await menu.evaluate(element => {
      const rect = element.getBoundingClientRect();
      return rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight;
    }));
    if (width === 390) await page.screenshot({ path: 'output/pixel-guide-mobile-menu.png' });
    await page.keyboard.press('Escape');
    check(`${width}: Escape returns focus to compact entrance`, await compact.evaluate(element => element === document.activeElement));
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => document.querySelector('.pixel-guide-button--compact')?.dataset.reducedMotion === 'true');
  check('reduced motion displays a static pose', await compact.locator('img').evaluate(element => getComputedStyle(element).animationName === 'none'));
  await compact.click();
  check('reduced-motion menu remains functional', await menu.isVisible());
  await page.keyboard.press('Escape');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 844 });
  const source = await compact.locator('img').getAttribute('src');
  await page.route('**/character/pixel-guide/sprite.png', route => route.abort());
  await page.reload();
  await compact.waitFor({ state: 'visible' });
  check('missing artwork retains a labelled touch target', await compact.locator('.pixel-guide-label').isVisible());
  await compact.click();
  check('missing artwork does not disable navigation', await menu.isVisible());
  await page.unroute('**/character/pixel-guide/sprite.png');
  await page.reload();
  await page.waitForFunction(() => document.querySelector('.pixel-guide-button--compact')?.dataset.loaded === 'true');
  check('artwork can load again after navigation', await compact.locator('img').getAttribute('src') === source);
  await page.screenshot({ path: 'output/pixel-guide-mobile.png' });
  return { passed: checks.length, checks };
}
