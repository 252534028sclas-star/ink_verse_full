'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../config/env');

function mergeAndroidResults() {
  const masterPath = path.join(config.dirs.json, 'master-results.json');
  const androidPath = path.join(config.dirs.json, 'android-results.json');
  const histPath = path.join(config.dirs.json, 'execution-history.json');
  const sessionPath = path.join(config.dirs.logs, 'appium-session.log');

  if (!fs.existsSync(masterPath)) throw new Error(`Missing ${masterPath}`);
  if (!fs.existsSync(androidPath)) throw new Error(`Missing ${androidPath}`);

  const master = JSON.parse(fs.readFileSync(masterPath, 'utf-8'));
  const androidResults = JSON.parse(fs.readFileSync(androidPath, 'utf-8'));
  const sessionInfo = fs.existsSync(sessionPath)
    ? JSON.parse(fs.readFileSync(sessionPath, 'utf-8'))
    : null;

  // Replace previous AND-* results while preserving every other suite untouched
  const otherResults = (master.results || []).filter(
    (r) => !String(r.id || '').startsWith('AND-')
  );
  const mergedResults = [...otherResults, ...androidResults];

  // Recompute Android suite summary
  const andSummary = {
    total: androidResults.length,
    passed: androidResults.filter((r) => r.status === 'PASSED').length,
    failed: androidResults.filter((r) => r.status === 'FAILED').length,
    blocked: androidResults.filter((r) => r.status === 'BLOCKED').length,
    skipped: androidResults.filter((r) => r.status === 'SKIPPED').length,
  };

  const finishedAt = new Date().toISOString();
  master.finishedAt = finishedAt;
  master.suiteSummary = master.suiteSummary || {};
  master.suiteSummary.android = andSummary;
  master.results = mergedResults;
  if (sessionInfo) {
    master.environment = master.environment || {};
    master.environment.android = {
      deviceId: sessionInfo.deviceId,
      platformVersion: sessionInfo.platformVersion,
      package: sessionInfo.package,
      coldLaunchMs: sessionInfo.coldLaunchMs,
      appiumServerUrl: sessionInfo.appiumServerUrl,
    };
  }

  fs.writeFileSync(masterPath, JSON.stringify(master, null, 2), 'utf-8');

  // Append execution history entry matching run-all.js conventions
  const history = fs.existsSync(histPath)
    ? JSON.parse(fs.readFileSync(histPath, 'utf-8'))
    : [];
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

  console.log('Android suite summary:', JSON.stringify(andSummary));
  console.log('Merged master entry:', JSON.stringify(entry));
}

if (require.main === module) {
  mergeAndroidResults();
}

module.exports = { mergeAndroidResults };
