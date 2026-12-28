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
    await p.goto(url.pathToFileURL(path.resolve('工业机器人实验室.html')).href);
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
    await shot('home');
    await click('go1');
    await shot('board');
    const assert = require('node:assert/strict');
    const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('robolab.rx06.v1')));
    const done = async (n) => {
      assert.equal((await state()).done, n);
      console.log('step', n, 'passed');
    };
    await click('pin0');
    await click('pin6');
    await click('wireTest');
    await done(0);
    let i = 0;
    for (let port of [8, 10, 11, 6, 9, 7]) {
      await click('pin' + i++);
      await click('pin' + port);
    }
    await click('wireTest');
    await done(1);
    await click('go2');
    await p.keyboard.down('Space');
    await sleep(100);
    await p.keyboard.up('Space');
    assert.equal((await state()).joints[0], 2);
    for (let i = 0; i < 12; i++) {
      await p.keyboard.down('Space');
      await sleep(1100);
      await p.keyboard.up('Space');
      if (i === 4) await shot('solder');
    }
    await click('jointTest');
    await done(2);
    await click('go3');
    await click('compile');
    await click('sample');
    await click('compile');
    await shot('code');
    await click('flash');
    await done(3);
    await click('go4');
    await sleep(1400);
    await shot('parts');
    await p.locator('#info [data-do="part5"]').click();
    await click('install');
    assert.equal((await state()).parts.length, 0);
    await p.locator('#info [data-do="part0"]').click();
    for (let id of [0, 1, 1, 2, 0, 3, 2]) {
      await p.selectOption('#tool', String(id));
      await click('install');
    }
    await done(4);
    await click('go5');
    await p.reload();
    await done(4);
    for (let i = 0; i < 7; i++) {
      await click('check' + i);
      await p.waitForFunction((n) => JSON.parse(localStorage.getItem('robolab.rx06.v1')).checks > n, i, {
        timeout: 25000,
      });
    }
    await done(5);
    await click('go6');
    await click('drive');
    await sleep(3100);
    await shot('stairs');
    await p.waitForFunction(() => JSON.parse(localStorage.getItem('robolab.rx06.v1')).done === 6, null, {
      timeout: 50000,
    });
    await done(6);
    await click('go7');
    await click('grip');
    await done(6);
    const hand = async (vals) =>
      p.evaluate((vals) => {
        for (let k of Object.keys(vals)) {
          let input = document.querySelector('#slider' + k);
          input.value = vals[k];
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }, vals);
    await hand({ r: 608, h: 62, a: -22 });
    await shot('pick');
    await click('grip');
    await hand({ h: 220, a: 26, r: 656 });
    await shot('carry');
    await hand({ h: 62 });
    await click('grip');
    await done(7);
    await shot('end');
    await click('report');
    await shot('report');
    await click('close');
    await click('go0');
    await p.setViewportSize({ width: 1366, height: 768 });
    await shot('home2');
    await click('demo');
    await sleep(2400);
    await shot('demo');
    await click('demo');
    await click('go3');
    await p.fill(
      'textarea',
      (await p.locator('textarea').inputValue()).replace('78', '30').replace('38', '18'),
    );
    await click('flash');
    await done(4);
    await click('go5');
    for (let i = 0; i < 7; i++) {
      await click('check' + i);
      await p.waitForFunction((n) => JSON.parse(localStorage.getItem('robolab.rx06.v1')).checks > n, i, {
        timeout: 25000,
      });
    }
    await click('go6');
    for (let k = 0; k < 6; k++) await click('step');
    assert.match(await p.locator('#notice').innerText(), /打滑/);
    await done(5);
    let fixture = await state();
    fixture.fw.TORQUE = 85;
    fixture.done = 6;
    fixture.page = 7;
    await p.evaluate((t) => localStorage.setItem('robolab.rx06.v1', JSON.stringify(t)), fixture);
    await p.reload();
    await hand({ r: 608, h: 62, a: -22 });
    await click('grip');
    assert.match(await p.locator('#notice').innerText(), /夹力不足/);
    await done(6);
    console.log('PASS including fault cases');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
