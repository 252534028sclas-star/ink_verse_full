'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../config/env');

function cleanupTempArtifacts() {
  const uploadsDir = path.join(config.webRoot, 'public', 'uploads');
  let removed = 0;

  // Remove any synthetic test upload files generated during QA runs (preserve original covers/profiles)
  for (const sub of ['profile', 'stories']) {
    const dir = path.join(uploadsDir, sub);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      if (f.includes('qa_test_') || /^IMG_[123]_\d+_/.test(f) || /^story_cover_[0-9a-f]{16}\.png$/.test(f)) {
        fs.unlinkSync(path.join(dir, f));
        removed++;
      }
    }
  }

  console.log(`Cleanup complete. Removed ${removed} temporary QA upload artifact(s). Reports preserved.`);
}

if (require.main === module) cleanupTempArtifacts();
module.exports = { cleanupTempArtifacts };
