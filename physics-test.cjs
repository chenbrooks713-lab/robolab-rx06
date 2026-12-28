const { chromium } = require('playwright-core'),
  path = require('node:path'),
  url = require('node:url');
(async () => {
  require('node:fs').mkdirSync('.test', { recursive: true });
  const assert = require('node:assert/strict'),
    errors = [];
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--disable-background-networking', '--no-first-run'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: false });
    p.setDefaultTimeout(16000);
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.error('ERR', e.message, e.stack);
    });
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
    const act = async (k) => p.locator('[data-lab="' + k + '"]').click();

    const set = (key, n) =>
      p.evaluate(
        ([k, n]) => {
          let v = document.querySelector('#ph-' + k);
          v.value = n;
          v.dispatchEvent(new Event('input', { bubbles: true }));
        },
        [key, n],
      );
    const select = async (key) => {
      await p.evaluate((k) => document.querySelector('[data-lab="pick:' + k + '"]').click(), String(key));
      await sleep(170);
    };
    const wait = async (sel, t) =>
      p.waitForFunction(([id, s]) => document.querySelector(id)?.innerText.includes(s), [sel, t], {
        timeout: 35000,
      });
    await click('physics');
    for (let j = 0; j < 3; j++) {
      await select(j);
      if (j === 1) await act('cup');
      await shot('station' + j);
      await act('auto');
      await wait('#labread', '放置完成');
      console.log('placed', j, await p.locator('#labread').innerText());
    }
    await select(0);
    await set('mass', 5);
    await act('auto');
    await wait('#labtip', '滑脱');
    await sleep(450);
    assert.doesNotMatch(await p.locator('#labread').innerText(), /放置完成/);
    console.log('overload released');
    for (let j of [3, 4]) {
      await select(j);
      await act('run');
      await sleep(670);
      await wait('#labread', '行驶');
      await shot('drive' + j);
      await act('ice');
      await wait('#labread', '打滑');
      await sleep(1350);
      console.log('slip', j, await p.locator('#labread').innerText());
    }
    for (let id of ['gears', 'bearing', 'screw']) {
      await select(id);
      await act('spin');
      await wait('#labread', '运转');
      await shot(id);
      if (id !== 'bearing') {
        await set('load', id === 'screw' ? 450 : 730);
        await wait('#labread', '堵转');
      }
      await act('split');
    }
    let ids = await p
      .locator('details button')
      .evaluateAll((els) => els.map((e) => e.dataset.lab.slice(5)).slice(3));
    assert.equal(ids.length, 22);
    for (let id of ids) {
      await select(id);
      await act('supply');
      await sleep(200);
      assert.doesNotMatch(await p.locator('#instruments').innerText(), /NaN|Infinity|undefined/);
      if (['uno', 'esp', 'mega', 'motor', 'servo', 'l298', 'dc', 'ir'].includes(id)) await shot(id);
      if (id === 'motor') {
        await set('load', 2300);
        await wait('#labread', '堵转');
      }
      if (id === 'uno') {
        await set('volts', 7);
        await wait('#labread', '过压');
        await act('split');
        await act('backside');
        await shot('reverse');
      }
    }
    console.log('22 devices and three mechanisms tested');
    await act('exit');
    await click('studio');
    await click('presets');
    await click('load-1');
    await click('inspectD');
    await wait('#diagnostic', 'rpm');
    console.log(await p.locator('#diagnostic').innerText());
    await click('select-3');
    await click('bench-uno');
    await act('exit');
    await click('inspectD');
    await p.evaluate(() => {
      const input = document.querySelector('[data-value="load"]');
      input.value = 1800;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await click('inspectD');
    await wait('#diagnostic', '堵转');
    assert.deepEqual(errors, []);
    console.log('PHYSICS PASS');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
