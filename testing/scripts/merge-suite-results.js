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

function mergeSuites(suiteNames) {
  const valid = suiteNames.filter((s) => PREFIX_MAP[s]);
  if (!valid.length) throw new Error(`No valid suites provided. Valid: ${Object.keys(PREFIX_MAP).join(', ')}`);

  const masterPath = path.join(config.dirs.json, 'master-results.json');
  const histPath = path.join(config.dirs.json, 'execution-history.json');

  fs.mkdirSync(config.dirs.json, { recursive: true });
  const master = fs.existsSync(masterPath)
    ? JSON.parse(fs.readFileSync(masterPath, 'utf-8'))
    : {
        project: 'InkVerse (React + Vite Web App + Android + PHP + MySQL)',
        startedAt: new Date().toISOString(),
        finishedAt: new Date().toISOString(),
        environment: {
          webBaseUrl: config.webBaseUrl,
          apiBaseUrl: config.apiBaseUrl,
          androidPackage: config.androidPackage,
          androidActivity: config.androidActivity,
          browser: config.browser,
          headless: config.headless,
        },
        suiteSummary: {},
        results: [],
      };

  const prefixes = valid.map((s) => PREFIX_MAP[s]);
  let mergedResults = (master.results || []).filter(
    (r) => !prefixes.some((p) => String(r.id || '').startsWith(p))
  );

  master.suiteSummary = master.suiteSummary || {};
  for (const suiteName of valid) {
    const suitePath = path.join(config.dirs.json, `${suiteName}-results.json`);
    if (!fs.existsSync(suitePath)) {
      console.warn(`Skipping missing result file: ${suitePath}`);
      continue;
    }
    const suiteResults = JSON.parse(fs.readFileSync(suitePath, 'utf-8'));
    mergedResults = [...mergedResults, ...suiteResults];
    master.suiteSummary[suiteName] = {
      total: suiteResults.length,
      passed: suiteResults.filter((r) => r.status === 'PASSED').length,
      failed: suiteResults.filter((r) => r.status === 'FAILED').length,
      blocked: suiteResults.filter((r) => r.status === 'BLOCKED').length,
      skipped: suiteResults.filter((r) => r.status === 'SKIPPED').length,
    };
    console.log(`${suiteName} summary:`, JSON.stringify(master.suiteSummary[suiteName]));
  }

  const finishedAt = new Date().toISOString();
  master.finishedAt = finishedAt;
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
  console.log('Merged master entry:', JSON.stringify(entry));
}

if (require.main === module) {
  const args = process.argv.slice(2);
  mergeSuites(args.length ? args : ['authentication']);
}

module.exports = { mergeSuites };
