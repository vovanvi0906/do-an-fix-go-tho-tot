const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const importSource = file => import('data:text/javascript;base64,' + Buffer.from(read(file)).toString('base64'));
const kebab = key => key.replace(/[A-Z]/g, ch => '-' + ch.toLowerCase());
function luminance(hex) {
  const channels = hex.slice(1).match(/../g).map(v => parseInt(v, 16) / 255)
    .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
}
function ratio(a, b) {
  const light = [luminance(a), luminance(b)].sort((a, b) => b - a);
  return (light[0] + .05) / (light[1] + .05);
}
(async () => {
  const customer = await importSource('customer-app/src/theme/tokens.js');
  const worker = await importSource('worker-app/src/theme/tokens.js');
  assert.deepEqual(customer.lightSemanticColors, worker.lightSemanticColors);
  assert.deepEqual(customer.darkSemanticColors, worker.darkSemanticColors);
  const css = read('client/src/styles/design-tokens.css');
  for (const [key, value] of Object.entries(customer.lightSemanticColors)) {
    const cssValue = css.match(new RegExp('--color-' + kebab(key) + ':\\s*([^;]+);'))?.[1].trim();
    assert.equal(cssValue, value, `Cross-platform token: ${key}`);
  }
  const maps = await Promise.all(['customer-app', 'worker-app', 'client'].map(app => importSource(`${app}/src/utils/orderStatusDisplay.js`)));
  const backend = await importSource('server/src/modules/orders/constants/order-status.js');
  const statuses = {};
  for (const state of Object.values(backend.ORDER_STATUS)) {
    const values = maps.map(map => map.getOrderStatusDisplay(state));
    assert.deepEqual(values[0], values[1], state);
    assert.deepEqual(values[1], values[2], state);
    assert.notEqual(values[0].label, 'Chưa xác định', state);
    statuses[state] = values[0];
  }
  assert.equal(maps[0].getOrderStatusDisplay('UNRECOGNIZED').label, 'Chưa xác định');
  const pairings = [];
  for (const mode of ['light', 'dark']) {
    const C = customer[`${mode}SemanticColors`];
    for (const [fg, bg] of [['text', 'surface'], ['textSecondary', 'surface'], ['textMuted', 'canvas'],
      ['onBrand', 'brand'], ['success', 'successBg'], ['warning', 'warningBg'], ['danger', 'dangerBg'], ['info', 'infoBg']]) {
      const contrast = ratio(C[fg], C[bg]);

      pairings.push({ mode, foreground: fg, background: bg, ratio: Number(contrast.toFixed(2)), passesNormalText: contrast >= 4.5 });
    }
  }
  const report = { checkedAt: new Date().toISOString(), equalLightTokens: Object.keys(customer.lightSemanticColors).length,
    equalDarkTokens: Object.keys(customer.darkSemanticColors).length, statuses, pairings,
    contrastFailures: pairings.filter(pair => !pair.passesNormalText),
    limitations: ['Token pairings do not prove contrast of all legacy screens, overlays or image backgrounds.', 'Disabled controls and native rendering require separate inspection.'] };
  fs.writeFileSync(path.join(root, 'docs/ui-ux-standardization/evidence/design-contract-check.json'), JSON.stringify(report, null, 2));
  console.log(`Verified ${report.equalLightTokens} shared light colors, ${Object.keys(statuses).length} backend statuses, ${pairings.length} contrast pairings.`);
})().catch(error => { console.error(error); process.exitCode = 1; });
