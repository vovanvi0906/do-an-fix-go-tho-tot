const { chromium } = require('../../client/node_modules/@playwright/test');
const { mkdirSync, writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const assert = require('node:assert/strict');
const output = resolve(__dirname, '../../docs/ui-ux-standardization/evidence');
const baseURL = process.env.FIXGO_UI_BASE_URL || 'http://127.0.0.1:5175';

async function checkViewport(browser, width, height, zoom = false) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${baseURL}/login`);
  await page.getByRole('heading', { name: 'Đăng nhập', exact: true }).waitFor();
  if (zoom) await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  const account = page.getByLabel('Email hoặc tên đăng nhập', { exact: true });
  const password = page.getByLabel('Mật khẩu', { exact: true });
  await page.keyboard.press('Tab');
  assert.equal(await account.evaluate(el => el === document.activeElement), true, 'First tab must focus the account');
  await page.keyboard.press('Tab');
  assert.equal(await password.evaluate(el => el === document.activeElement), true, 'Second tab must focus the password');
  await page.keyboard.press('Tab');
  const toggle = page.getByRole('button', { name: 'Hiện mật khẩu' });
  assert.equal(await toggle.evaluate(el => el === document.activeElement), true, 'Password toggle must be keyboard reachable');
  await page.keyboard.press('Enter');
  assert.equal(await password.getAttribute('type'), 'text');
  const dimensions = await page.evaluate(() => ({
    viewport: innerWidth, content: document.documentElement.scrollWidth,
    inputFont: getComputedStyle(document.querySelector('#account')).fontSize,
    labelFont: getComputedStyle(document.querySelector('label[for="account"]')).fontSize,
    buttonHeight: document.querySelector('button[type="submit"]').getBoundingClientRect().height,
    inputHeight: document.querySelector('#account').getBoundingClientRect().height,
    focusOutline: getComputedStyle(document.activeElement).outlineStyle,
  }));
  assert.ok(dimensions.content <= dimensions.viewport + 1, `Horizontal overflow at ${width}: ${JSON.stringify(dimensions)}`);
  assert.ok(parseFloat(dimensions.inputFont) >= 14 && parseFloat(dimensions.labelFont) >= 14, 'Input and label must be readable');
  assert.ok(dimensions.buttonHeight >= 44 && dimensions.inputHeight >= 40, 'Control sizes');
  assert.notEqual(dimensions.focusOutline, 'none', 'Keyboard focus must be visible');
  const suffix = `${width}${zoom ? '-zoom200' : ''}`;
  await page.screenshot({ path: resolve(output, `admin-login-after-${suffix}.png`), fullPage: true });
  await account.fill('tai-khoan-kiem-tra-giao-dien-dai@example.com');
  await page.getByRole('button', { name: 'Quên mật khẩu?' }).click();
  await page.locator('#login-form-error').waitFor();
  await page.getByRole('button', { name: 'Đóng thông báo' }).click();
  assert.equal(await page.locator('#login-form-error').isVisible(), true, 'Inline error must survive toast dismissal');
  assert.equal(await account.inputValue(), 'tai-khoan-kiem-tra-giao-dien-dai@example.com', 'Preserve entered account');
  await page.screenshot({ path: resolve(output, `admin-login-error-${suffix}.png`), fullPage: true });
  assert.deepEqual(errors, [], 'No uncaught browser error');
  await page.close();
  return { width, height, zoom: zoom ? 200 : 100, ...dimensions, errors, status: 'COMPLETED' };
}
(async () => {
  mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  try {
    const results = [];
    for (const [width, height] of [[390, 844], [768, 1024], [1280, 900], [1440, 1000], [1920, 1080]])
      results.push(await checkViewport(browser, width, height));
    results.push(await checkViewport(browser, 1280, 900, true));
    writeFileSync(resolve(output, 'admin-login-browser-check.json'), JSON.stringify({
      checkedAt: new Date().toISOString(), baseURL, results,
      limitations: ['CSS zoom approximates 200% zoom; browser UI zoom remains NOT_VERIFIED', 'No authentication request submitted', 'Protected admin routes and data journeys NOT_VERIFIED'],
    }, null, 2));
    console.log(`Verified ${results.length} viewport/zoom scenarios. No authentication submitted.`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
