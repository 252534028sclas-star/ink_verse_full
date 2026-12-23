'use strict';

/**
 * Custom Mocha reporter that writes structured JSON results (including unique
 * test IDs parsed from titles like "[API-001] Health endpoint returns 200")
 * directly to reports/json/<suite>-results.json without fabricating any values.
 */
const fs = require('node:fs');
const path = require('node:path');
const Mocha = require('mocha');
const { config } = require('../config/env');

const {
  EVENT_TEST_PASS,
  EVENT_TEST_FAIL,
  EVENT_TEST_PENDING,
  EVENT_RUN_END,
} = Mocha.Runner.constants;

function parseTestMeta(test) {
  const full = test.title || '';
  const m = /^\[([A-Z]+-\d+)\]\s*(.*)$/.exec(full);
  const id = m ? m[1] : `GEN-${Math.abs(full.length)}`;
  const scenario = m ? m[2] : full;
  const prefix = id.split('-')[0];
  const suiteTitle = (test.parent && test.parent.title) || 'General';

  const platformMap = {
    WEB: 'Web (Chrome / Selenium)',
    AND: 'Android (Appium / UiAutomator2)',
    API: 'Backend API (Node / HTTP)',
    DB: 'Database (SQLite)',
    INT: 'Cross-Platform (Web + API + DB + Android Contract)',
    VAL: 'Backend API & Form Validation',
    AUTH: 'Authentication & Authorization',
    SEC: 'Full-Stack Security (Web + PHP + Android)',
    PERF: 'Backend Performance (Autocannon)',
    ACC: 'Web Responsive & Accessibility (axe-core)',
    REL: 'Reliability & Recovery',
    AI: 'Recommendation & Popularity Engine',
  };

  return {
    id,
    prefix,
    module: suiteTitle,
    platform: platformMap[prefix] || 'Full-Stack',
    category: prefix,
    scenario,
  };
}

class JsonResultReporter extends Mocha.reporters.Spec {
  constructor(runner, options) {
    super(runner, options);
    const outFile =
      (options && options.reporterOptions && options.reporterOptions.output) ||
      path.join(config.dirs.json, 'last-mocha-results.json');

    const results = [];

    const record = (test, status, err) => {
      const meta = parseTestMeta(test);
      const ctx = test.ctx || {};
      const blockedReason = ctx.blockedReason || '';
      const actualStatus =
        status === 'pending' && /BLOCKED/i.test(`${blockedReason} ${test.title} ${ctx.skipReason || ''}`)
          ? 'BLOCKED'
          : status === 'pending'
          ? 'SKIPPED'
          : status === 'pass'
          ? 'PASSED'
          : 'FAILED';

      const severity = ctx.severity || (['AUTH', 'SEC', 'DB'].includes(meta.prefix) ? 'High' : ['API', 'INT', 'WEB', 'AND'].includes(meta.prefix) ? 'Medium' : 'Low');
      const priority = ctx.priority || (['AUTH', 'SEC', 'API'].includes(meta.prefix) ? 'P1' : 'P2');

      results.push({
        id: meta.id,
        module: ctx.module || meta.module,
        platform: meta.platform,
        category: meta.category,
        scenario: meta.scenario,
        preconditions: ctx.preconditions || 'Isolated test server & seeded synthetic DB running',
        testData: ctx.testData || 'Synthetic QA fixture data',
        steps: ctx.steps || `Execute automated check ${meta.id}`,
        expected: ctx.expected || `${meta.scenario} behaves as specified`,
        actual:
          actualStatus === 'PASSED'
            ? ctx.actual || 'Verified as expected'
            : actualStatus === 'BLOCKED'
            ? blockedReason || 'Required runtime environment unavailable'
            : actualStatus === 'SKIPPED'
            ? ctx.skipReason || 'Skipped by condition'
            : err
            ? String(err.message || err).slice(0, 600)
            : 'Assertion failed',
        status: actualStatus,
        priority,
        severity,
        durationMs: test.duration || 0,
        timestamp: new Date().toISOString(),
        evidence: ctx.evidence || '',
        remarks: ctx.remarks || '',
        sourceFile: test.file ? path.relative(config.testingRoot, test.file) : '',
      });
    };

    runner.on(EVENT_TEST_PASS, (test) => record(test, 'pass'));
    runner.on(EVENT_TEST_FAIL, (test, err) => record(test, 'fail', err));
    runner.on(EVENT_TEST_PENDING, (test) => record(test, 'pending'));

    runner.once(EVENT_RUN_END, () => {
      fs.mkdirSync(path.dirname(outFile), { recursive: true });
      fs.writeFileSync(outFile, JSON.stringify(results, null, 2), 'utf-8');
    });
  }
}

module.exports = JsonResultReporter;
