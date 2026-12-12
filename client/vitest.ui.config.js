import { defineConfig } from 'vitest/config';
import base from './vitest.config';

export default defineConfig({
  ...base,
  test: { ...base.test, include: [...base.test.include, 'src/features/auth/**/*.test.{js,jsx}', 'src/utils/*.test.js'] },
});
