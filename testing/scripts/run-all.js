'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../config/env');
const { startTestServer } = require('./test-server');
const { runSuite, SUITE_FILES } = require('./run-suite');
const { generateAllReports } = require('./generate-reports');
const { cleanupTempArtifacts } = require('./cleanup');

async function main() {
  const startedAt = new Date().toISOString();
  console.log('=====================================================');
  console.log('  INKVERSE FULL-STACK AUTOMATED QA EXECUTION START');
  console.log('=====================================================');

  const serverHandle = await startTestServer({ reseed: true });
  const masterResults = [];
  const suiteOrder = Object.keys(SUITE_FILES);
  const suiteSummary = {};

  try {
    for (const suite of suiteOrder) {
      console.log(`\n>>> Running suite: ${suite.toUpperCase()} ...`);
      const res = await runSuite(suite, { manageServer: false });
      masterResults.push(...res.results);
      suiteSummary[suite] = {
        total: res.results.length,
        passed: res.results.filter((r) => r.status === 'PASSED').length,
        failed: res.results.filter((r) => r.status === 'FAILED').length,
        blocked: res.results.filter((r) => r.status === 'BLOCKED').length,
        skipped: res.results.filter((r) => r.status === 'SKIPPED').length,
      };
    }
  } finally {
    await serverHandle.stop();
  }

  const finishedAt = new Date().toISOString();
  fs.mkdirSync(config.dirs.json, { recursive: true });
  fs.writeFileSync(
    path.join(config.dirs.json, 'master-results.json'),
    JSON.stringify(
      {
        project: 'Inkverse (Web + Android + Backend + DB)',
        startedAt,
        finishedAt,
        environment: {
          webBaseUrl: config.webBaseUrl,
          apiBaseUrl: config.apiBaseUrl,
          androidPackage: config.androidPackage,
          androidActivity: config.androidActivity,
          browser: config.browser,
          headless: config.headless,
          testDb: config.testSqlitePath,
        },
        suiteSummary,
        results: masterResults,
      },
      null,
      2
    ),
    'utf-8'
  );

  // Append execution history entry
  const histPath = path.join(config.dirs.json, 'execution-history.json');
  const history = fs.existsSync(histPath) ? JSON.parse(fs.readFileSync(histPath, 'utf-8')) : [];
  const passed = masterResults.filter((r) => r.status === 'PASSED').length;
  const failed = masterResults.filter((r) => r.status === 'FAILED').length;
  const blocked = masterResults.filter((r) => r.status === 'BLOCKED').length;
  const skipped = masterResults.filter((r) => r.status === 'SKIPPED').length;
  const executed = passed + failed;
  history.push({
    runId: `RUN-${history.length + 1}`,
    timestamp: finishedAt,
    total: masterResults.length,
    executed,
    passed,
    failed,
    blocked,
    skipped,
    passRate: executed ? Number(((passed / executed) * 100).toFixed(2)) : 0,
  });
  fs.writeFileSync(histPath, JSON.stringify(history, null, 2), 'utf-8');

  // Generate Excel, HTML, JUnit XML & Defect Register even if some suites failed
  await generateAllReports();

  // Clean temporary upload artifacts created by QA runs
  cleanupTempArtifacts();

  console.log('\n=====================================================');
  console.log(`  TOTAL: ${masterResults.length} | EXECUTED: ${executed} | PASSED: ${passed} | FAILED: ${failed} | BLOCKED: ${blocked} | SKIPPED: ${skipped}`);
  console.log(`  PASS RATE (executed): ${executed ? ((passed / executed) * 100).toFixed(2) : 0}%`);
  console.log('=====================================================');

  // Return nonzero if any mandatory test failed
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
