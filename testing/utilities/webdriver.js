'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Builder } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const edge = require('selenium-webdriver/edge');
const { config } = require('../config/env');

async function createWebDriver({ width = 1366, height = 840 } = {}) {
  const browser = config.browser;
  let builder = new Builder();

  if (browser === 'edge') {
    const opts = new edge.Options();
    if (config.headless) opts.addArguments('--headless=new');
    opts.addArguments(
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      `--window-size=${width},${height}`
    );
    builder = builder.forBrowser('MicrosoftEdge').setEdgeOptions(opts);
  } else {
    const opts = new chrome.Options();
    if (config.headless) opts.addArguments('--headless=new');
    opts.addArguments(
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      `--window-size=${width},${height}`
    );
    builder = builder.forBrowser('chrome').setChromeOptions(opts);
  }

  const driver = await builder.build();
  await driver.manage().setTimeouts({ implicit: 0, pageLoad: 25000, script: 25000 });
  return driver;
}

async function captureWebScreenshot(driver, filename) {
  try {
    fs.mkdirSync(config.dirs.webScreenshots, { recursive: true });
    const data = await driver.takeScreenshot();
    const full = path.join(config.dirs.webScreenshots, filename);
    fs.writeFileSync(full, data, 'base64');
    return full;
  } catch {
    return null;
  }
}

module.exports = { createWebDriver, captureWebScreenshot };
