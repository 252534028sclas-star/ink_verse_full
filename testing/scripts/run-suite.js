'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Mocha = require('mocha');
const { config } = require('../config/env');
const { startTestServer } = require('./test-server');
const JsonResultReporter = require('../utilities/json-reporter');

const SUITE_FILES = {
  api: ['tests/api/api.test.js'],
  database: ['tests/database/database.test.js'],
  validation: ['tests/validation/validation.test.js'],
  authentication: ['tests/authentication/authentication.test.js'],
  integration: ['tests/integration/integration.test.js'],
  security: ['tests/security/security.test.js'],
  performance: ['tests/performance/performance.test.js'],
  reliability: ['tests/reliability/reliability.test.js'],
  ai: ['tests/ai/recommendations.test.js'],
  web: ['tests/web/web.test.js'],
  accessibility: ['tests/accessibility/accessibility.test.js'],
  android: ['tests/android/android.test.js'],
};

async function runSuite(suiteName, { manageServer = true, grep = null } = {}) {
  const relFiles =
    suiteName === 'smoke'
      ? ['tests/api/api.test.js', 'tests/database/database.test.js']
      : suiteName === 'all'
      ? Object.values(SUITE_FILES).flat()
      : SUITE_FILES[suiteName];

  if (!relFiles) {
    throw new Error(`Unknown suite: ${suiteName}. Valid: ${Object.keys(SUITE_FILES).join(', ')}, smoke, all`);
  }

  let serverHandle = null;
  const needsServer = !['android', 'web', 'accessibility'].includes(suiteName);
  if (manageServer && needsServer) {
    serverHandle = await startTestServer({ reseed: true });
  }

  const outFile = path.join(config.dirs.json, `${suiteName}-results.json`);
  const mocha = new Mocha({
    timeout: config.timeout,
    color: true,
    reporter: JsonResultReporter,
    reporterOptions: { output: outFile },
  });

  if (grep || suiteName === 'smoke') {
    mocha.grep(grep || /API-001|API-006|API-017|API-028|API-042|DB-001|DB-003|DB-008|DB-011/);
  }

  for (const rel of relFiles) {
    const full = path.join(config.testingRoot, rel);
    delete require.cache[require.resolve(full)];
    mocha.addFile(full);
  }

  return new Promise((resolve) => {
    mocha.run(async (failures) => {
      if (serverHandle) await serverHandle.stop();
      const results = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, 'utf-8')) : [];
      resolve({ suiteName, failures, results, outFile });
    });
  });
}

if (require.main === module) {
  const suiteName = process.argv[2] || 'api';
  runSuite(suiteName, { manageServer: true })
    .then(({ failures, results }) => {
      console.log(`Suite "${suiteName}" completed: ${results.length} tests recorded, ${failures} failed.`);
      process.exit(failures > 0 ? 1 : 0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { runSuite, SUITE_FILES };
