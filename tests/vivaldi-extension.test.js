"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");

function extensionIdFromUnpackedPath(extensionPath) {
  const hash = require("node:crypto").createHash("sha256").update(extensionPath).digest("hex").slice(0, 32);
  return hash.replace(/[0-9a-f]/g, (digit) =>
    String.fromCharCode("a".charCodeAt(0) + Number.parseInt(digit, 16))
  );
}

function withTimeout(promise, label, milliseconds) {
  let timer;
  return Promise.race([
    promise,
    new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error(label + " timed out after " + milliseconds + "ms")), milliseconds);
    })
  ]).finally(() => clearTimeout(timer));
}


test("loads the packaged extension in Vivaldi and verifies popup and options controls", {
  skip: process.env.RUN_VIVALDI_E2E !== "1",
  timeout: 180000
}, async () => {
  const puppeteer = require("puppeteer-core");
  const extensionPath = path.resolve(process.env.EXTENSION_PATH || path.resolve(__dirname, ".."));
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "hide-gemini-vivaldi-"));
  const executablePath = process.env.BROWSER_EXECUTABLE_PATH;
  assert.ok(executablePath && fs.existsSync(executablePath), "Vivaldi executable path is required.");

  let browserProcess;
  let browser;
  let stderr = "";

  try {
    browserProcess = spawn(executablePath, [
      "--user-data-dir=" + userDataDir,
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--no-first-run",
      "--no-default-browser-check",
      "--remote-debugging-port=0",
      "--remote-allow-origins=*",
      "--disable-extensions-except=" + extensionPath,
      "--load-extension=" + extensionPath,
      "about:blank"
    ], { stdio: ["ignore", "ignore", "pipe"], env: process.env, detached: true });
    browserProcess.stderr.on("data", (chunk) => {
      if (stderr.length < 5000) stderr += chunk.toString();
    });

    const portFile = path.join(userDataDir, "DevToolsActivePort");
    for (let attempt = 0; attempt < 80 && !fs.existsSync(portFile); attempt += 1) {
      if (browserProcess.exitCode !== null) break;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    assert.ok(fs.existsSync(portFile), "Vivaldi did not expose a DevTools port. " + stderr);
    const port = Number(fs.readFileSync(portFile, "utf8").split("\n")[0].trim());
    assert.ok(Number.isInteger(port) && port > 0, "Vivaldi DevTools port must be valid.");

    console.log("[vivaldi-test] connecting to DevTools port " + port);
    browser = await withTimeout(puppeteer.connect({ browserURL: "http://127.0.0.1:" + port, defaultViewport: { width: 1280, height: 800 } }), "Puppeteer connection", 20000);
    console.log("[vivaldi-test] connected " + await withTimeout(browser.version(), "Vivaldi version", 10000));
    const extensionId = extensionIdFromUnpackedPath(extensionPath);

    console.log("[vivaldi-test] opening extension popup");
    const popup = await withTimeout(browser.newPage(), "Vivaldi new popup tab", 15000);
    await withTimeout(popup.goto("chrome-extension://" + extensionId + "/popup.html", { waitUntil: "domcontentloaded", timeout: 15000 }), "Vivaldi popup navigation", 20000);
    await withTimeout(popup.waitForSelector("#master", { timeout: 15000 }), "Vivaldi popup UI", 20000);
    await withTimeout(popup.waitForFunction(() =>
      document.querySelectorAll('#services input[id^="service-"]').length === 48 &&
      document.querySelectorAll('#services input[id^="feature-"]').length === 89 &&
      document.querySelectorAll(".product-options-toggle").length === 49,
      { timeout: 15000 }), "Vivaldi product switches and dropdowns render", 20000);
    assert.equal(await popup.$$eval('#services input[id^="service-"]', (items) => items.length), 48);
    assert.equal(await popup.$$eval('#services input[id^="feature-"]', (items) => items.length), 89);
    const groupToggles = await popup.$$(".product-options-toggle");
    assert.equal(groupToggles.length, 49, "Vivaldi should display every product dropdown and the shared Workspace group.");
    await withTimeout(popup.waitForFunction(() => {
      const images = [...document.querySelectorAll("#services img.service-icon")];
      return images.length === 49 && images.every((image) => image.complete && image.naturalWidth > 0);
    }, { timeout: 15000 }), "Vivaldi product images loaded", 20000);
    assert.equal(await popup.$$eval("#services img.service-icon", (items) => items.length), 49);
    assert.equal(await popup.$$eval("#services .service-icon-fallback", (items) => items.length), 0);
    const firstPopupGroup = groupToggles[0];
    const firstPopupGroupId = await firstPopupGroup.evaluate((element) => element.id);
    const firstPopupContentId = await firstPopupGroup.evaluate((element) => element.getAttribute("aria-controls"));
    assert.ok(firstPopupGroupId);
    assert.equal(await popup.$eval("#" + firstPopupContentId, (element) => element.getAttribute("role")), "group");
    assert.equal(await popup.$eval("#" + firstPopupContentId, (element) => element.getAttribute("aria-labelledby")), firstPopupGroupId);
    assert.equal(await firstPopupGroup.evaluate((element) => element.getAttribute("aria-expanded")), "false");
    const allPopupGroupsClosed = await popup.$$eval(".product-options-toggle", (headings) => headings.every((heading) => {
      const content = document.getElementById(heading.getAttribute("aria-controls"));
      return heading.getAttribute("aria-expanded") === "false" && content && content.hidden;
    }));
    assert.equal(allPopupGroupsClosed, true, "All 49 product dropdowns should start closed in Vivaldi.");
    await firstPopupGroup.press("Enter");
    assert.equal(await firstPopupGroup.evaluate((element) => element.getAttribute("aria-expanded")), "true");
    await firstPopupGroup.press("Space");
    assert.equal(await firstPopupGroup.evaluate((element) => element.getAttribute("aria-expanded")), "false");
    await groupToggles[0].click();
    assert.equal(await groupToggles[0].evaluate((element) => element.getAttribute("aria-expanded")), "true");
    await groupToggles[1].click();
    assert.equal(await groupToggles[0].evaluate((element) => element.getAttribute("aria-expanded")), "false");
    assert.equal(await groupToggles[1].evaluate((element) => element.getAttribute("aria-expanded")), "true");
    console.log("[vivaldi-test] popup ready with 48 products/services and 89 individual feature switches");
    assert.equal(await popup.$eval(".privacy-notice", (element) => element.textContent.includes("page address")), true);

    console.log("[vivaldi-test] opening full settings page");
    const options = await browser.newPage();
    await options.goto("chrome-extension://" + extensionId + "/options.html", { waitUntil: "domcontentloaded", timeout: 15000 });
    await options.waitForSelector(".privacy-notice", { timeout: 15000 });
    await options.waitForFunction(() =>
      document.querySelectorAll('#services input[id^="service-"]').length === 48 &&
      document.querySelectorAll('#services input[id^="feature-"]').length === 89 &&
      document.querySelectorAll(".product-options-toggle").length === 49,
      { timeout: 15000 });
    assert.equal(await options.$$eval('#services input[id^="service-"]', (items) => items.length), 48);
    assert.equal(await options.$$eval('#services input[id^="feature-"]', (items) => items.length), 89);
    await options.waitForFunction(() => {
      const images = [...document.querySelectorAll("#services img.service-icon")];
      return images.length === 49 && images.every((image) => image.complete && image.naturalWidth > 0);
    }, { timeout: 15000 });

    // Live cross-view settings sync is exercised in the other five browser E2E jobs.
    // Vivaldi smoke coverage verifies that its popup and full settings page render correctly.
    assert.equal(await options.$$(".product-options-toggle").then((items) => items.length), 49);
    const optionsGroups = await options.$$(".product-options-toggle");
    assert.equal(optionsGroups.length, 49);
    const firstOptionsContentId = await optionsGroups[0].evaluate((element) => element.getAttribute("aria-controls"));
    const secondOptionsContentId = await optionsGroups[1].evaluate((element) => element.getAttribute("aria-controls"));
    assert.equal(await optionsGroups[0].evaluate((element) => element.getAttribute("aria-expanded")), "false");
    assert.equal(await options.$eval("#" + firstOptionsContentId, (element) => getComputedStyle(element).display === "none"), true);
    assert.equal(await optionsGroups[1].evaluate((element) => element.getAttribute("aria-expanded")), "true",
      "Vivaldi full settings should restore the one product selected as open in the popup.");
    assert.equal(await options.$eval("#" + secondOptionsContentId, (element) => getComputedStyle(element).display !== "none"), true);
    await optionsGroups[1].click();
    assert.equal(await optionsGroups[1].evaluate((element) => element.getAttribute("aria-expanded")), "false");
    assert.equal(await options.$eval("#" + secondOptionsContentId, (element) => getComputedStyle(element).display === "none"), true);
    await optionsGroups[0].click();
    assert.equal(await optionsGroups[0].evaluate((element) => element.getAttribute("aria-expanded")), "true");
    assert.equal(await options.$eval("#" + firstOptionsContentId, (element) => getComputedStyle(element).display !== "none"), true);
    assert.equal(await options.$$eval("#services .product-service img.service-icon", (items) => items.length), 49);
    assert.equal(await options.$$eval("#services .service-icon-fallback", (items) => items.length), 0);
    console.log("[vivaldi-test] Vivaldi popup and options-page smoke checks passed; page-level fixture checks run in the other five browsers.");
  } finally {
    if (browser) await browser.disconnect().catch(() => {});
    if (browserProcess && browserProcess.pid) {
      try { process.kill(-browserProcess.pid, "SIGTERM"); } catch {}
      await new Promise((resolve) => setTimeout(resolve, 500));
      try { process.kill(-browserProcess.pid, "SIGKILL"); } catch {}
    }
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    } catch (error) {
      console.warn("Could not completely remove the Vivaldi profile:", error.message);
    }
  }
});
