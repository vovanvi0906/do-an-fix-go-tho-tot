module.exports = {
  rootDir: '../..',
  testEnvironment: 'node',
  testRegex: 'test/travel/.*integration\\.js$',
  transform: { '^.+\\.js$': 'babel-jest' },
  testTimeout: 30000,
};
