const { chromium } = require('C:/Users/34422/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true,
    args: ['--enable-unsafe-swiftshader']
  });
  const results = [];
  fs.mkdirSync('test-results', { recursive: true });
  try {
    for (const mobile of [false, true]) {
      const context = await browser.newContext({
        viewport: mobile ? {width: 390, height: 844} : {width: 1440, height: 1000},
        hasTouch: mobile, isMobile: mobile
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto('http://127.0.0.1:8000/sushe/', {waitUntil: 'networkidle'});
      await page.evaluate(() => document.querySelector('#story').remove());
      await page.locator('#mini-open img').evaluate(image => image.decode());
      assert.equal(await page.locator('#mini-open .map-north').isVisible(), true);
      await page.screenshot({path: `test-results/floor-exits-${mobile ? 'mobile' : 'desktop'}-scene.png`});
      await page.locator('#mini-exit-overview').click();
      await page.waitForTimeout(300);
      await page.locator('#map-image').evaluate(image => image.decode());
      assert.equal(await page.locator('#map-overlay [data-floor-exit]').count(), 3);
      assert.equal(await page.locator('#floor-exit-buttons button').count(), 3);
      await page.screenshot({path: `test-results/floor-exits-${mobile ? 'mobile' : 'desktop'}-all.png`});
      await page.evaluate(() => RouteState.select('backup'));
      for (const id of ['stairs-near-13', 'stairs-near-61', 'stairs-near-40']) {
        await page.locator(`[data-exit-focus="${id}"]`).click();
        assert.equal(await page.locator(`[data-exit-focus="${id}"]`).getAttribute('aria-pressed'), 'true');
        assert.equal(await page.evaluate(() => RouteState.selected), 'backup');
        const offset = await page.evaluate(id => {
          const viewport = document.querySelector('#map-viewport').getBoundingClientRect();
          const marker = document.querySelector(`[data-floor-exit="${id}"] .floor-exit-dot`).getBoundingClientRect();
          return [Math.abs(marker.x+marker.width/2-viewport.x-viewport.width/2),
            Math.abs(marker.y+marker.height/2-viewport.y-viewport.height/2)];
        }, id);
        assert.ok(offset.every(value => value < 2), `${id} focus is not centered: ${offset}`);
      }
      await page.locator('[data-exit-focus="stairs-near-13"]').click();
      await page.locator('#map-detail').click();
      assert.equal(await page.locator('#map-image').getAttribute('src'), '3F_evacuation_plan_assets/3F_evacuation_plan_detail_zoom.jpg');
      assert.equal(await page.locator('#map-overlay [data-floor-exit]').count(), 3);
      await page.locator('#map-image').evaluate(image => image.decode());
      await page.screenshot({path: `test-results/floor-exits-${mobile ? 'mobile' : 'desktop'}-upper-stair.png`});
      await page.locator('#map-full').click();
      await page.locator('#map-reset').click();
      if (!mobile) {
        const upper = page.locator('[data-floor-exit="stairs-near-13"]');
        await upper.focus();
        await page.keyboard.press('Enter');
        assert.equal(await page.locator('[data-exit-focus="stairs-near-13"]').getAttribute('aria-pressed'), 'true');
        await page.locator('#map-reset').click();
        await upper.click();
        assert.equal(await page.locator('[data-exit-focus="stairs-near-13"]').getAttribute('aria-pressed'), 'true');
      }
      await page.locator('#map-close').click();
      await page.evaluate(() => window.dispatchEvent(new CustomEvent('actual-scene-change', {
        detail: {name:'下行至二层平台', backup:true, floor:2, mapPoint:null}
      })));
      assert.equal(await page.locator('#mini-overlay .map-position').isVisible(), false);
      assert.match(await page.locator('#mini-note').textContent(), /2F.*3F/);
      await page.locator('#mini-open').click();
      assert.match(await page.locator('#floor-reference-note').textContent(), /当前为2F/);
      assert.equal(await page.locator('#map-overlay [data-floor-exit]').count(), 3);
      await page.locator('#map-close').click();
      assert.deepEqual(errors, []);
      results.push({viewport: mobile ? '390x844 touch emulation' : '1440x1000',
        allThreeExits:true, focusesCentered:true, routeSelectionPreserved:true,
        bothSourceImages:true, noFake2FLocation:true, errors});
      await context.close();
    }
    console.log(JSON.stringify(results, null, 2));
    fs.writeFileSync('test-results/floor-exits-results.json', JSON.stringify(results, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
