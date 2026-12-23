'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../config/env');

function summarize(arr) {
  return {
    total: arr.length,
    passed: arr.filter((r) => r.status === 'PASSED').length,
    failed: arr.filter((r) => r.status === 'FAILED').length,
    blocked: arr.filter((r) => r.status === 'BLOCKED').length,
    skipped: arr.filter((r) => r.status === 'SKIPPED').length,
  };
}

function mergeWebAndAccessibilityResults() {
  const masterPath = path.join(config.dirs.json, 'master-results.json');
  const webPath = path.join(config.dirs.json, 'web-results.json');
  const accPath = path.join(config.dirs.json, 'accessibility-results.json');
  const histPath = path.join(config.dirs.json, 'execution-history.json');

  const master = fs.existsSync(masterPath)
    ? JSON.parse(fs.readFileSync(masterPath, 'utf-8'))
    : {
        project: 'InkVerse (React + Vite Web App + Android + PHP + MySQL)',
        startedAt: new Date().toISOString(),
        finishedAt: new Date().toISOString(),
        environment: {
          webBaseUrl: config.webBaseUrl,
          apiBaseUrl: config.apiBaseUrl,
          browser: config.browser,
          headless: config.headless,
        },
        suiteSummary: {},
        results: [],
      };
  const webResults = JSON.parse(fs.readFileSync(webPath, 'utf-8'));
  const accResults = JSON.parse(fs.readFileSync(accPath, 'utf-8'));

  const otherResults = (master.results || []).filter(
    (r) => !String(r.id || '').startsWith('WEB-') && !String(r.id || '').startsWith('ACC-')
  );
  const mergedResults = [...otherResults, ...webResults, ...accResults];

  const finishedAt = new Date().toISOString();
  master.finishedAt = finishedAt;
  master.environment = master.environment || {};
  master.environment.webBaseUrl = config.webBaseUrl;
  master.suiteSummary = master.suiteSummary || {};
  master.suiteSummary.web = summarize(webResults);
  master.suiteSummary.accessibility = summarize(accResults);
  master.results = mergedResults;

  fs.writeFileSync(masterPath, JSON.stringify(master, null, 2), 'utf-8');

  const history = fs.existsSync(histPath) ? JSON.parse(fs.readFileSync(histPath, 'utf-8')) : [];
  const passed = mergedResults.filter((r) => r.status === 'PASSED').length;
  const failed = mergedResults.filter((r) => r.status === 'FAILED').length;
  const blocked = mergedResults.filter((r) => r.status === 'BLOCKED').length;
  const skipped = mergedResults.filter((r) => r.status === 'SKIPPED').length;
  const executed = passed + failed;
  const passRate = executed ? Number(((passed / executed) * 100).toFixed(2)) : 0;

  const entry = {
    runId: `RUN-${history.length + 1}`,
    timestamp: finishedAt,
    total: mergedResults.length,
    executed,
    passed,
    failed,
    blocked,
    skipped,
    passRate,
  };
  history.push(entry);
  fs.writeFileSync(histPath, JSON.stringify(history, null, 2), 'utf-8');

  console.log('Web summary:', JSON.stringify(master.suiteSummary.web));
  console.log('Accessibility summary:', JSON.stringify(master.suiteSummary.accessibility));
  console.log('Merged master entry:', JSON.stringify(entry));
}

if (require.main === module) {
  mergeWebAndAccessibilityResults();
}

module.exports = { mergeWebAndAccessibilityResults };
