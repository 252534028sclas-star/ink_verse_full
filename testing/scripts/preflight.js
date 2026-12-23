'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');
const http = require('node:http');
const { config, assertSafeTestEnvironment } = require('../config/env');

function runCheck(cmd) {
  try {
    return execSync(cmd, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch {
    return null;
  }
}

function checkHttp(url) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: 2500 }, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function main() {
  assertSafeTestEnvironment();

  const localAppData = process.env.LOCALAPPDATA || '';
  const sdkRoot = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || path.join(localAppData, 'Android', 'Sdk');
  const adbPath = path.join(sdkRoot, 'platform-tools', 'adb.exe');
  const emuPath = path.join(sdkRoot, 'emulator', 'emulator.exe');

  const adbDevicesOut = fs.existsSync(adbPath) ? runCheck(`"${adbPath}" devices`) : null;
  const attachedDevices = adbDevicesOut
    ? adbDevicesOut
        .split(/\r?\n/)
        .slice(1)
        .map((l) => l.trim())
        .filter((l) => l && /\tdevice$/.test(l))
    : [];

  const avdsOut = fs.existsSync(emuPath) ? runCheck(`"${emuPath}" -list-avds`) : null;
  const avds = avdsOut ? avdsOut.split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : [];

  const appiumAlive = await checkHttp(`${config.appiumServerUrl}/status`);
  const webAlive = await checkHttp(`${config.webBaseUrl}/api/health`);

  const report = {
    timestamp: new Date().toISOString(),
    environment: config.testEnv,
    targetSafeLocal: true,
    node: process.version,
    npm: runCheck('npm -v') || 'missing',
    java: runCheck('java -version 2>&1') ? 'installed' : 'missing',
    chrome: fs.existsSync('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'),
    edge: fs.existsSync('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'),
    semgrep: Boolean(runCheck('where semgrep')),
    android: {
      projectExists: fs.existsSync(config.androidProjectPath),
      apkExists: fs.existsSync(config.androidAppPath),
      apkPath: config.androidAppPath,
      sdkExists: fs.existsSync(sdkRoot),
      adbExists: fs.existsSync(adbPath),
      avds,
      attachedDevices,
      appiumServerReachable: appiumAlive,
      canExecuteAppiumTests: fs.existsSync(config.androidAppPath) && attachedDevices.length > 0 && appiumAlive,
    },
    phpBackend: {
      exists: fs.existsSync(config.phpBackendPath),
      path: config.phpBackendPath,
    },
    servers: {
      testWebServerReachable: webAlive,
      webBaseUrl: config.webBaseUrl,
      testSqlitePath: config.testSqlitePath,
    },
  };

  fs.mkdirSync(config.dirs.json, { recursive: true });
  fs.writeFileSync(path.join(config.dirs.json, 'preflight.json'), JSON.stringify(report, null, 2), 'utf-8');

  console.log('=== INKVERSE QA PREFLIGHT REPORT ===');
  console.log(`Node.js: ${report.node} | npm: ${report.npm} | Java: ${report.java}`);
  console.log(`Chrome: ${report.chrome} | Edge: ${report.edge} | Semgrep: ${report.semgrep}`);
  console.log(`Android Project: ${report.android.projectExists} | APK: ${report.android.apkExists}`);
  console.log(`Android SDK: ${report.android.sdkExists} | AVDs: ${avds.length} | Devices: ${attachedDevices.length} | Appium: ${appiumAlive}`);
  console.log(`PHP Backend source: ${report.phpBackend.exists} (${report.phpBackend.path})`);
  console.log(`Isolated Test DB: ${report.servers.testSqlitePath}`);
  console.log(`Target Safe Local: ${report.targetSafeLocal}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
