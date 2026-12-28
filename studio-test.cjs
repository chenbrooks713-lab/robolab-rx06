const { chromium } = require('playwright-core'),
  path = require('node:path'),
  url = require('node:url');
(async () => {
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

    const assert = require('node:assert/strict');
    const pin = (k) => p.locator('[data-pin="' + k + '"]').click();
    const wire = async (a, b) => {
      await pin(a);
      await pin(b);
    };
    const diag = () => p.locator('#diagnostic').innerText();
    await click('studio');
    await click('add-uno');
    await click('cat1');
    await click('add-usb');
    await click('cat3');
    await click('add-micro');
    await click('fit');
    await wire('2.0', '1.0');
    await wire('1.0', '3.0');
    await wire('1.1', '2.1');
    await wire('2.1', '3.1');
    await wire('1.4', '3.2');
    await click('inspectD');
    console.log(await diag());
    assert.match(await diag(), /电路通过/);
    await wire('1.0', '1.1');
    await click('inspectD');
    assert.match(await diag(), /短路/);
    await click('revert');
    await click('inspectD');
    assert.match(await diag(), /电路通过/);
    await shot('mini');
    await click('presets');
    await click('load-2');
    await click('inspectD');
    console.log(await diag());
    assert.match(await diag(), /反转/);
    await shot('bad');
    await click('presets');
    await click('load-1');
    await click('inspectD');
    console.log(await diag());
    assert.match(await diag(), /电路通过/);
    await shot('studio');
    await click('mount');
    await shot('mounted');
    await click('select-15');
    await click('removeD');
    await click('inspectD');
    assert.match(await diag(), /夹爪/);
    await click('add-mech6');
    await click('inspectD');
    await click('fieldD');
    await click('drive');
    await p.waitForSelector('[data-do="again"]');
    await p.waitForFunction(() => document.querySelector('#actions').innerText.includes('前往抓取'), null, {
      timeout: 60000,
    });
    await click('go7');
    await click('studio');
    await click('inspectD');
    assert.match(await diag(), /电路通过/);
    await click('leave');
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('robolab.rx06.v1')).done), 0);
    await p.reload();
    await click('studio');
    await click('inspectD');
    assert.match(await diag(), /电路通过/);
    console.log('STUDIO PASS');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
