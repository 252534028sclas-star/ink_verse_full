'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { remote } = require('webdriverio');
const { config } = require('../config/env');

async function main() {
  const url = new URL(config.appiumServerUrl);
  const driver = await remote({
    hostname: url.hostname,
    port: Number(url.port || 4723),
    path: '/',
    logLevel: 'warn',
    capabilities: {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:udid': config.androidDeviceName,
      'appium:deviceName': config.androidDeviceName,
      'appium:platformVersion': config.androidPlatformVersion,
      'appium:appPackage': config.androidPackage,
      'appium:appActivity': config.androidActivity,
      'appium:noReset': true,
      'appium:autoGrantPermissions': true,
      'appium:newCommandTimeout': 60,
    },
  });

  try {
    fs.mkdirSync(config.dirs.androidScreenshots, { recursive: true });
    const pkg = await driver.getCurrentPackage();
    const act = await driver.getCurrentActivity();
    console.log(`Appium session OK! Package: ${pkg} | Activity: ${act}`);

    const logo = await driver.$(`id=${config.androidPackage}:id/logo`);
    const btn = await driver.$(`id=${config.androidPackage}:id/getStartedBtn`);
    console.log(`Splash -> logo: ${await logo.isExisting()} | getStartedBtn: ${await btn.isExisting()}`);

    const shot1 = await driver.takeScreenshot();
    fs.writeFileSync(path.join(config.dirs.androidScreenshots, 'AND-001-splash.png'), shot1, 'base64');

    // Transition to LoginActivity
    await btn.click();
    const userInput = await driver.$(`id=${config.androidPackage}:id/username`);
    await userInput.waitForExist({ timeout: 10000 });
    const passInput = await driver.$(`id=${config.androidPackage}:id/password`);
    const loginBtn = await driver.$(`id=${config.androidPackage}:id/loginBtn`);
    const act2 = await driver.getCurrentActivity();
    console.log(`Login -> Activity: ${act2} | username: ${await userInput.isExisting()} | password: ${await passInput.isExisting()} | loginBtn: ${await loginBtn.isExisting()}`);

    const shot2 = await driver.takeScreenshot();
    fs.writeFileSync(path.join(config.dirs.androidScreenshots, 'AND-011-login.png'), shot2, 'base64');

    // Test real login against https://routing-plenty-washroom.ngrok-free.dev using Kailash / 123456
    await userInput.setValue('Kailash');
    await passInput.setValue('123456');
    await loginBtn.click();
    await driver.pause(4000);
    const act3 = await driver.getCurrentActivity();
    console.log(`After Login -> Activity: ${act3}`);
    const shot3 = await driver.takeScreenshot();
    fs.writeFileSync(path.join(config.dirs.androidScreenshots, 'AND-036-after-login.png'), shot3, 'base64');
  } finally {
    await driver.deleteSession();
  }
}

main().catch((err) => {
  console.error('APPIUM SMOKE FAILED:', err.message);
  process.exit(1);
});
