/* Serve myproject/toolhub/static with a local HTTP server, install Playwright,
 * then run: node myproject/toolhub/scripts/bfish_map_smoke.cjs http://127.0.0.1:8765
 * Set CHROME_BIN to use an existing Chromium executable. This never hits production. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const origin = new URL(process.argv[2] || 'http://127.0.0.1:8765');
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname), 'Run against a local HTTP server');
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1180, height: 770 } });
    await context.route('**/*', r => new URL(r.request().url()).origin === origin.origin ? r.continue() : r.abort());
    const page = await context.newPage(), errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
    await page.goto(new URL('/tools/bfish/index.html', origin).href);
    await page.waitForFunction(() => STREAM.ready, null, { timeout: 120000 });
    await page.locator('#t-start').click();
    await page.waitForFunction(() => gameState === 'playing');
    await page.keyboard.down('KeyD');
    const startX = await page.evaluate(() => player.x);
    await page.waitForFunction(x => player.x > x + 8, startX, { timeout: 5000 });
    await page.keyboard.up('KeyD');
    const result = await page.evaluate(() => {
      const visit = (points, radius) => {
        let blocked = 0, visited = 0, current = null;
        for (let i = 1; i < points.length; i++) {
          const [a, b] = points.slice(i - 1, i + 1);
          const samples = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12));
          for (let j = 0; j <= samples; j++) {
            const x = lerp(a[0], b[0], j / samples), y = lerp(a[1], b[1], j / samples);
            visited++;
            if (rkInside(x, y, radius) || y > floorAt(x) - radius) {
              blocked++;
              if (!current) current = [Math.round(x), Math.round(y)];
            }
          }
        }
        return { blocked, visited, firstBlocked: current };
      };
      const routes = WORLD_ROUTES.map(route => ({
        name: route.name, oneWay: !!route.oneWay, swept: visit(route.points, Math.ceil(CONF.P_MAX_SIZE * .32))
      }));
      const secrets = Object.entries(DEN_TRAILS).map(([id, trail]) => ({
        id, swept: visit(trail.path, 48),
        chartLeaked: WORLD_ROUTES.some(r => r.points === trail.path)
      }));
      const floorBack = SHAFT_REARS.find(p => p.route === '珊瑚潜井' && p.left < 6800 && p.right > 6800);
      const alpha = (y) => {
        if (!floorBack || y < floorBack.top || y >= floorBack.bottom) return 0;
        const { c, left, right, top, bottom } = floorBack;
        return c.getContext('2d').getImageData(Math.floor((6800-left)/(right-left)*c.width), Math.floor((y-top)/(bottom-top)*c.height),1,1).data[3];
      };
      return { routes, secrets, shaft: [alpha(3190), alpha(3760), alpha(4390)], errors: window.__errs ?? [] };
    });
    console.log(JSON.stringify(result, null, 2));
    assert.ok(result.routes.length >= 21, 'keep all charted corridors');
    for (const route of result.routes) assert.equal(route.swept.blocked, 0, route.name + ' collision on charted route');
    for (const secret of result.secrets) {
      assert.equal(secret.swept.blocked, 0, secret.id);
      assert.equal(secret.chartLeaked, false, secret.id + ' exposed in public route overlay');
    }
    assert.ok(result.shaft[1] > 180 && result.shaft[0] < 70 && result.shaft[2] < 70, 'authored shaft wall blends at both mouths');
    assert.deepEqual(errors.concat(result.errors), []);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
