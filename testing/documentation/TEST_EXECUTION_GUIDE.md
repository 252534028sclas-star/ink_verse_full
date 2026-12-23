# TEST_EXECUTION_GUIDE.md — Step-by-Step Viva / Demo Guide

## 1. Run Preflight Check
```powershell
cd C:\Users\charu\.gemini\antigravity\scratch\inkverse-web\testing
npm run preflight
```
Confirms Node.js, Java, Chrome, Edge, Android SDK, APK, ADB devices, AVDs, Appium, PHP source, and isolated local test target.

## 2. Verify Unique Test Case Count (>= 400)
```powershell
npm run verify:coverage
```

## 3. Run All Suites & Build Reports
```powershell
npm run test:all
```
Starts an isolated server on `http://127.0.0.1:3100` using synthetic DB `testing/data/test_inkverse.sqlite`, runs all 12 suites sequentially, generates Excel/HTML/JUnit/Markdown reports, cleans temporary upload artifacts, and stops the test server cleanly.

## 4. Open Reports
- **Excel:** `reports/excel/MASTER_SOFTWARE_TEST_REPORT.xlsx` (21 worksheets)
- **HTML:** `reports/html/index.html` (interactive filterable dashboard)
- **JUnit:** `reports/junit/test-results.xml`
- **Screenshots:** `reports/screenshots/web/`
- **Defects:** `documentation/DEFECT_REPORT.md`
- **Security:** `documentation/SECURITY_ASSESSMENT.md`

## 5. Run Android Appium Tests (When Emulator Is Ready)
1. In Android Studio open **Device Manager** and create/boot an AVD.
2. Verify: `adb devices` lists `emulator-5554 device`.
3. Run: `npx appium` (after `npm install -g appium && appium driver install uiautomator2`).
4. Run: `npm run test:android`.

## 6. Restart Live Website Server
```powershell
cd C:\Users\charu\.gemini\antigravity\scratch\inkverse-web
npm start
```
Then open `http://localhost:3000`.
