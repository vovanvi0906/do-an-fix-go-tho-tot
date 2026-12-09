// Standalone correctness lint: Customer App has no lint script/config.
import babelParser from '../../../../server/node_modules/@babel/eslint-parser/lib/index.cjs';
import globals from '../../../../server/node_modules/globals/index.js';
const preset = new URL('../../../../customer-app/node_modules/babel-preset-expo/build/index.js', import.meta.url).pathname;
export default [{
  files: ['**/*.{js,jsx,ts,tsx}'],
  languageOptions: {
    parser: babelParser,
    parserOptions: { requireConfigFile: false, babelOptions: { presets: [preset] } },
    globals: { ...globals.browser, ...globals.node, ...globals.jest, ...globals.es2021, __DEV__: 'readonly' },
  },
  rules: { 'no-undef': 'error', 'no-unreachable': 'error', 'no-dupe-keys': 'error', 'valid-typeof': 'error' },
}, {
  files: ['**/*.{ts,tsx}'],
  // tsc checks TypeScript names; core no-undef does not understand TS type declarations.
  rules: { 'no-undef': 'off' },
}];
