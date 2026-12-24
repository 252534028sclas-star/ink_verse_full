'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../config/env');

const MIN_TARGETS = {
  WEB: 300,
  AND: 300,
  API: 70,
  DB: 25,
  INT: 30,
  VAL: 30,
  AUTH: 20,
  SEC: 300,
  PERF: 300,
  ACC: 15,
  REL: 10,
  AI: 0,
};

function scanTests(dir) {
  let files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files = files.concat(scanTests(full));
    else if (entry.name.endsWith('.test.js')) files.push(full);
  }
  return files;
}

function main() {
  const files = scanTests(path.join(config.testingRoot, 'tests'));
  const seen = new Map();
  const duplicates = [];
  const counts = {};

  for (const f of files) {
    const src = fs.readFileSync(f, 'utf-8');
    // Match both literal it('[ID] ...') and array definitions ['ID', ...]
    const regex = /\[([A-Z]+-\d+)\]|['"]([A-Z]+-\d+)['"]/g;
    let m;
    while ((m = regex.exec(src)) !== null) {
      const id = m[1] || m[2];
      // Ignore regex or placeholder tokens like ID-001
      if (/^(ID|GEN|FAIL)-/.test(id)) continue;
      // Ignore duplicate literal references inside PERF runBench call when already in it('[PERF-xxx]')
      if (seen.has(id)) {
        const prev = seen.get(id);
        if (prev === f && id.startsWith('PERF-')) continue;
        duplicates.push({ id, first: prev, second: f });
        continue;
      }
      seen.set(id, f);
      const prefix = id.split('-')[0];
      counts[prefix] = (counts[prefix] || 0) + 1;
    }
  }

  console.log('=== INKVERSE TEST INVENTORY VERIFICATION ===');
  let total = 0;
  let allMet = true;
  for (const [prefix, min] of Object.entries(MIN_TARGETS)) {
    const actual = counts[prefix] || 0;
    total += actual;
    const ok = actual >= min;
    if (!ok) allMet = false;
    console.log(`  ${prefix.padEnd(5)} : ${String(actual).padStart(3)} / min ${String(min).padStart(2)}  ${ok ? 'OK' : 'SHORT'}`);
  }
  console.log(`  TOTAL UNIQUE TEST CASES: ${total} (minimum required: 400)`);
  console.log(`  DUPLICATES FOUND: ${duplicates.length}`);

  const out = { total, counts, minTargets: MIN_TARGETS, duplicates, timestamp: new Date().toISOString() };
  fs.mkdirSync(config.dirs.json, { recursive: true });
  fs.writeFileSync(path.join(config.dirs.json, 'inventory.json'), JSON.stringify(out, null, 2), 'utf-8');

  if (total < 400 || !allMet || duplicates.length > 0) {
    console.error('Inventory verification FAILED!');
    process.exit(1);
  }
  console.log('Inventory verification PASSED!');
}

main();
