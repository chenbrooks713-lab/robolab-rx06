const { chromium } = require('playwright-core'),
  path = require('node:path'),
  url = require('node:url');
(async () => {
  require('node:fs').mkdirSync('.test', { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--disable-background-networking', '--no-first-run'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: false });
    p.setDefaultTimeout(6000);
    p.on('pageerror', (e) => console.error('ERR', e.message, e.stack));
    p.on('console', (m) => console.log(m.type(), m.text().slice(0, 150)));
    await p.goto(url.pathToFileURL(path.resolve('工业机器人实验室.html')).href + '#physics');
    const sleep = (t) => p.waitForTimeout(t),
      click = async (s) =>
        p
          .locator('[data-do="' + s + '"]')
          .first()
          .click(),
      shot = async (n) => {
        await sleep(600);
        await p.screenshot({ path: '.test/' + n + '.jpg', quality: 87 });
      };
    const act = async (k) => p.locator('[data-lab="' + k + '"]').click();
    const assert = require('node:assert/strict');
    await shot('direct');
    assert.match(await p.title(), /物理实验台/);
    await act('exit');
    await shot('home-return');
    const fixture = JSON.parse(
      JSON.stringify(await p.evaluate(() => JSON.parse(localStorage.getItem('robolab.rx06.v1')))),
    );
    const write = async (s) => {
      await p.evaluate((v) => localStorage.setItem('robolab.rx06.v1', JSON.stringify(v)), s);
      await p.reload();
    };
    Object.assign(fixture, {
      page: 6,
      done: 5,
      wires: [2, 4, 5, 0, 3, 1].map((v, i) => [i, v]),
      joints: Array(12).fill(1),
      checks: 7,
      parts: [0, 1, 2, 3, 4, 5, 6],
      fw: { SPEED: 42, TORQUE: 78, GRIP: 38, LIMIT: 14 },
    });
    await p.goto(url.pathToFileURL(path.resolve('工业机器人实验室.html')).href);
    await write(fixture);
    await p.selectOption('#trackMu', '0.18');
    for (let i = 0; i < 6; i++) await click('step');
    assert.match(await p.locator('#notice').innerText(), /附着力不足/);
    await p.selectOption('#trackMu', '0.74');
    await p.selectOption('#trialPayload', '16');
    for (let i = 0; i < 6; i++) await click('step');
    assert.match(await p.locator('#notice').innerText(), /转矩不足/);
    await write({ ...fixture, page: 7, done: 6 });
    await p.selectOption('#workMass', '3.5');
    await p.evaluate(() => {
      for (let [k, n] of Object.entries({ r: 608, h: 62, a: -22 })) {
        let t = document.querySelector('#slider' + k);
        t.value = n;
        t.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    await click('grip');
    assert.match(await p.locator('#notice').innerText(), /夹力不足/);
    console.log('DIRECT + LOAD PASS');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
