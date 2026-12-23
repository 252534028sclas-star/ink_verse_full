'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../config/env');
const { runSuite } = require('./run-suite');

async function main() {
  const masterPath = path.join(config.dirs.json, 'master-results.json');
  if (!fs.existsSync(masterPath)) {
    console.log('No master-results.json found. Run "npm run test:all" first.');
    return;
  }
  const master = JSON.parse(fs.readFileSync(masterPath, 'utf-8'));
  const failedIds = (master.results || []).filter((r) => r.status === 'FAILED').map((r) => r.id);
  if (!failedIds.length) {
    console.log('No failed tests to rerun!');
    return;
  }
  console.log(`Rerunning ${failedIds.length} failed test(s): ${failedIds.join(', ')}`);
  const pattern = new RegExp(failedIds.map((id) => `\\[${id}\\]`).join('|'));
  await runSuite('all', { manageServer: true, grep: pattern });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
