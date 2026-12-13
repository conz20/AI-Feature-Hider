"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const manifest = JSON.parse(readFileSync(join(__dirname, "..", "manifest.json"), "utf8"));
const helper = require("../src/active-tab.js");

test("uses temporary active-tab access and scripting without broad host permissions", () => {
  assert.ok(manifest.permissions.includes("activeTab"));
  assert.ok(manifest.permissions.includes("scripting"));
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.optional_host_permissions, undefined);
});

test("recognises only HTTPS URLs already covered by the content-script match list", () => {
  assert.equal(helper.matchesSupportedUrl("https://mail.google.com/mail/u/0/#inbox", manifest), true);
  assert.equal(helper.matchesSupportedUrl("https://www.google.com/search?q=gemini", manifest), true);
  assert.equal(helper.matchesSupportedUrl("https://www.google.com/maps", manifest), false);
  assert.equal(helper.matchesSupportedUrl("https://flowmusic.app/create", manifest), true);
  assert.equal(helper.matchesSupportedUrl("https://example.com/", manifest), false);
  assert.equal(helper.matchesSupportedUrl("http://mail.google.com/", manifest), false);
  assert.equal(helper.matchesSupportedUrl("chrome://extensions/", manifest), false);
});

test("injects the content script and hiding CSS into an already-open supported tab", async () => {
  const calls = [];
  const chromeApi = {
    runtime: {
      getManifest: () => manifest,
      lastError: null
    },
    tabs: {
      query(query, callback) {
        calls.push({ kind: "query", query });
        callback([{ id: 42, url: "https://mail.google.com/mail/u/0/" }]);
      }
    },
    scripting: {
      executeScript(details, callback) {
        calls.push({ kind: "executeScript", details });
        if (details.func) callback([{ result: false }]);
        else callback([]);
      },
      insertCSS(details, callback) {
        calls.push({ kind: "insertCSS", details });
        callback();
      }
    }
  };

  const result = await helper.ensureActiveTabContentScript(chromeApi);

  assert.deepEqual(result, { injected: true, alreadyPresent: false });
  assert.deepEqual(calls[0], {
    kind: "query",
    query: { active: true, lastFocusedWindow: true }
  });
  assert.equal(calls[1].kind, "executeScript");
  assert.equal(calls[1].details.target.tabId, 42);
  assert.equal(calls[2].kind, "insertCSS");
  assert.deepEqual(calls[2].details.files, ["src/hide-gemini.css"]);
  assert.equal(calls[3].kind, "executeScript");
  assert.deepEqual(calls[3].details.files, [
    "src/storage.js",
    "src/gemini-matcher.js",
    "src/search-mode.js",
    "src/content.js"
  ]);
});

test("does not inject a duplicate content script into a tab where it already runs", async () => {
  const calls = [];
  const chromeApi = {
    runtime: { getManifest: () => manifest, lastError: null },
    tabs: {
      query(_query, callback) {
        callback([{ id: 9, url: "https://docs.google.com/document/d/example/edit" }]);
      }
    },
    scripting: {
      executeScript(details, callback) {
        calls.push(details);
        callback([{ result: true }]);
      },
      insertCSS() {
        assert.fail("CSS should not be inserted when the content script is already running.");
      }
    }
  };

  const result = await helper.ensureActiveTabContentScript(chromeApi);
  assert.deepEqual(result, { injected: false, alreadyPresent: true });
  assert.equal(calls.length, 1);
});

test("does not inject into unsupported pages", async () => {
  let executeCount = 0;
  const chromeApi = {
    runtime: { getManifest: () => manifest, lastError: null },
    tabs: {
      query(_query, callback) {
        callback([{ id: 11, url: "https://example.com/" }]);
      }
    },
    scripting: {
      executeScript() { executeCount += 1; },
      insertCSS() { assert.fail("Unsupported pages must not receive extension CSS."); }
    }
  };

  const result = await helper.ensureActiveTabContentScript(chromeApi);
  assert.deepEqual(result, { injected: false, alreadyPresent: false });
  assert.equal(executeCount, 0);
});

test("the toolbar popup invokes the scoped injector when it opens", () => {
  const { readFileSync } = require("node:fs");
  const { join } = require("node:path");
  const popup = readFileSync(join(__dirname, "..", "popup.js"), "utf8");
  assert.match(popup, /ensureActiveTabContentScript\(globalThis\.chrome\)/);
});
