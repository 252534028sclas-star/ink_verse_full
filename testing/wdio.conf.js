require('dotenv').config();

exports.config = {
  runner: 'local',
  hostname: new URL(process.env.APPIUM_SERVER_URL || 'http://127.0.0.1:4723').hostname,
  port: Number(new URL(process.env.APPIUM_SERVER_URL || 'http://127.0.0.1:4723').port || 4723),
  path: '/',
  specs: ['./tests/android/**/*.test.js'],
  maxInstances: 1,
  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:udid': process.env.ANDROID_DEVICE_NAME || 'RZCYA1NECWB',
      'appium:deviceName': process.env.ANDROID_DEVICE_NAME || 'RZCYA1NECWB',
      'appium:platformVersion': process.env.ANDROID_PLATFORM_VERSION || '17',
      'appium:app': process.env.ANDROID_APP_PATH || 'C:/Users/charu/AndroidStudioProjects/inkverse/app/build/outputs/apk/debug/app-debug.apk',
      'appium:appPackage': process.env.ANDROID_PACKAGE || 'com.example.inkverse',
      'appium:appActivity': process.env.ANDROID_ACTIVITY || '.MainActivity',
      'appium:noReset': true,
      'appium:fullReset': false,
      'appium:autoGrantPermissions': true,
      'appium:newCommandTimeout': 120,
    },
  ],
  logLevel: 'warn',
  waitforTimeout: 10000,
  connectionRetryTimeout: 60000,
  connectionRetryCount: 1,
  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: {
    ui: 'bdd',
    timeout: Number(process.env.TEST_TIMEOUT || 60000),
  },
};
