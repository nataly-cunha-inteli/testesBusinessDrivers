module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  testTimeout: 180000,
  verbose: true,
  coverageDirectory: 'reports/coverage',
  collectCoverageFrom: [
    'utils/**/*.js',
    'tests/**/*.js',
    '!tests/**/*.test.js'
  ],
  coverageReporters: ['text', 'html', 'lcov', 'json-summary'],
  reporters: [
    'default',
    [
      'jest-html-reporters',
      {
        publicPath: './reports/html',
        filename: 'relatorio-business-drivers.html',
        pageTitle: 'Business Drivers - Relatório de Testes (DN1 e DN2)',
        expand: true,
        openReport: false,
        inlineSource: true,
        enableMergeData: true,
        dataMergeLevel: 2
      },
    ],
  ],
};
