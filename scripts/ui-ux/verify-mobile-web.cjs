const { chromium } = require('../../client/node_modules/@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const output = path.resolve(__dirname, '../../docs/ui-ux-standardization/evidence');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const results = [];
  try {
    for (const [app, port] of [['customer', 5176], ['worker', 5177]]) {
      for (const [width, height] of [[320, 640], [390, 844], [768, 1024]]) {
        const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
        const errors = [], authRequests = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('request', req => { if (/\/auth\/login/.test(req.url())) authRequests.push(req.url()); });
        await page.goto(`http://127.0.0.1:${port}`);
        const login = page.getByRole('button', { name: 'Đăng nhập', exact: true });
        await login.waitFor();
        const account = page.getByLabel(app === 'customer' ? 'Số điện thoại hoặc email' : 'Số điện thoại hoặc Email', { exact: true });
        const password = page.getByLabel('Mật khẩu', { exact: true });
        const sizes = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
        assert.ok(sizes.content <= width + 1, `No horizontal overflow: ${app} ${width}`);
        const accountBox = await account.boundingBox();
        const loginBox = await login.boundingBox();
        assert.ok(accountBox.height >= (app === 'customer' ? 52 : 56), 'Input target size');
        assert.ok(loginBox.height >= (app === 'customer' ? 52 : 56), 'Submit target size');
        await page.screenshot({ path: path.join(output, `${app}-web-login-after-${width}.png`), fullPage: true });
        await login.click();
        const error = page.locator(app === 'customer' ? '#customer-login-error' : '#worker-login-error-container');
        await error.waitFor();
        await account.fill('kiem-tra-giao-dien@example.com');
        await password.fill('mat-khau-chi-kiem-tra-giao-dien');
        await page.getByRole('button', { name: 'Hiện mật khẩu', exact: true }).click();
        assert.equal(await password.evaluate(el => el.type), 'text');
        assert.deepEqual(authRequests, [], 'Empty validation must not submit authentication');
        assert.deepEqual(errors, [], 'No uncaught browser error');
        results.push({ app, width, height, ...sizes, accountHeight: accountBox.height, submitHeight: loginBox.height,
          clientValidation: 'COMPLETED', passwordToggle: 'COMPLETED', errors, authRequests });
        await page.close();
      }
    }
    fs.writeFileSync(path.join(output, 'mobile-web-login-check.json'), JSON.stringify({ checkedAt: new Date().toISOString(), results,
      limitations: ['React Native Web rendering only; Android/iOS, TalkBack/VoiceOver, native keyboard and font scaling NOT_VERIFIED.', 'No authentication submitted; protected journeys NOT_VERIFIED.'] }, null, 2));
    console.log(`Verified ${results.length} mobile-web login scenarios; no authentication submitted.`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
