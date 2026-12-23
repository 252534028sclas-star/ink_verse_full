'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../config/env');

const PREFIX_MAP = {
  api: 'API-',
  database: 'DB-',
  validation: 'VAL-',
  authentication: 'AUTH-',
  integration: 'INT-',
  security: 'SEC-',
  performance: 'PERF-',
  reliability: 'REL-',
  ai: 'AI-',
  web: 'WEB-',
  accessibility: 'ACC-',
  android: 'AND-',
};

function mergeSuite(suiteName) {
  const prefix = PREFIX_MAP[suiteName];
  if (!prefix) throw new Error(`Unknown suite: ${suiteName}`);

  const masterPath = path.join(config.dirs.json, 'master-results.json');
  const suitePath = path.join(config.dirs.json, `${suiteName}-results.json`);
  const histPath = path.join(config.dirs.json, 'execution-history.json');

  const master = JSON.parse(fs.readFileSync(masterPath, 'utf-8'));
  const suiteResults = JSON.parse(fs.readFileSync(suitePath, 'utf-8'));

  const otherResults = (master.results || []).filter((r) => !String(r.id || '').startsWith(prefix));
  const mergedResults = [...otherResults, ...suiteResults];

  const finishedAt = new Date().toISOString();
  master.finishedAt = finishedAt;
  master.suiteSummary = master.suiteSummary || {};
  master.suiteSummary[suiteName] = {
    total: suiteResults.length,
    passed: suiteResults.filter((r) => r.status === 'PASSED').length,
    failed: suiteResults.filter((r) => r.status === 'FAILED').length,
    blocked: suiteResults.filter((r) => r.status === 'BLOCKED').length,
    skipped: suiteResults.filter((r) => r.status === 'SKIPPED').length,
  };
  master.results = mergedResults;
  fs.writeFileSync(masterPath, JSON.stringify(master, null, 2), 'utf-8');

  const history = fs.existsSync(histPath) ? JSON.parse(fs.readFileSync(histPath, 'utf-8')) : [];
  const passed = mergedResults.filter((r) => r.status === 'PASSED').length;
  const failed = mergedResults.filter((r) => r.status === 'FAILED').length;
  const blocked = mergedResults.filter((r) => r.status === 'BLOCKED').length;
  const skipped = mergedResults.filter((r) => r.status === 'SKIPPED').length;
  const executed = passed + failed;

  const entry = {
    runId: `RUN-${history.length + 1}`,
    timestamp: finishedAt,
    total: mergedResults.length,
    executed,
    passed,
    failed,
    blocked,
    skipped,
    passRate: executed ? Number(((passed / executed) * 100).toFixed(2)) : 0,
  };
  history.push(entry);
  fs.writeFileSync(histPath, JSON.stringify(history, null, 2), 'utf-8');

  console.log(`${suiteName} summary:`, JSON.stringify(master.suiteSummary[suiteName]));
  console.log('Merged master entry:', JSON.stringify(entry));
}

if (require.main === module) {
  mergeSuite(process.argv[2] || 'authentication');
}

module.exports = { mergeSuite };
