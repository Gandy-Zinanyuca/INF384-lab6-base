module.exports = {
  testEnvironment: 'node',
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/server.js',
    '!src/server.habilitados.js',
  ],
  coverageThreshold: {
    global: {
      lines: 100,
    },
  },
};
