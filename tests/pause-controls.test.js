"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const matcher = require("../src/gemini-matcher.js");
const { mergeSettings } = require("../src/storage.js");
const {
  createPauseToggleHandler,
  installPauseShortcutListener
} = require("../src/background.js");

function makeButton(label) {
  return {
    tagName: "BUTTON",
    textContent: label,
    getAttribute(name) {
      return name === "role" ? "button" : null;
    },
    ownerDocument: { getElementById() { return null; } },
    querySelector() { return null; }
  };
}

test("paused settings temporarily disable element and whole-page hiding", () => {
  const context = { hostname: "mail.google.com", pathname: "/mail/u/0/" };
  assert.equal(matcher.shouldHideElement(makeButton("Ask Gemini"), context, { paused: false }), true);
  assert.equal(matcher.shouldHideElement(makeButton("Ask Gemini"), context, { paused: true }), false);
  assert.equal(matcher.shouldHidePage({ hostname: "gemini.google.com", pathname: "/" }, {
    paused: false, features: { geminiApp: true }
  }), true);
  assert.equal(matcher.shouldHidePage({ hostname: "gemini.google.com", pathname: "/" }, {
    paused: true, features: { geminiApp: true }
  }), false);
});

test("settings merge defaults to active and preserves an explicit pause value", () => {
  const defaults = { paused: false, features: { overview: true }, services: { search: true } };
  assert.deepEqual(mergeSettings({}, defaults), defaults);
  assert.deepEqual(mergeSettings({ paused: true, features: { overview: false } }, defaults), {
    paused: true,
    features: { overview: false },
    services: { search: true }
  });
  assert.equal(mergeSettings({ paused: false }, defaults).paused, false);
});

test("pause shortcut toggles only the pause flag and preserves saved feature choices", async () => {
  const stored = {
    hideGeminiSettings: {
      paused: false,
      features: { overview: false, compose: true },
      services: { search: true, gmail: false },
      customPreference: "keep"
    }
  };
  const area = {
    get(key, callback) { callback({ [key]: stored[key] }); },
    set(values, callback) {
      Object.assign(stored, values);
      callback();
    }
  };
  const browserApi = {
    storage: { sync: area, local: null },
    runtime: { lastError: null }
  };
  const toggle = createPauseToggleHandler(browserApi);

  assert.deepEqual(await toggle(), { saved: true, paused: true });
  assert.deepEqual(stored.hideGeminiSettings, {
    paused: true,
    features: { overview: false, compose: true },
    services: { search: true, gmail: false },
    customPreference: "keep"
  });
  assert.deepEqual(await toggle(), { saved: true, paused: false });
  assert.equal(stored.hideGeminiSettings.features.overview, false);
  assert.equal(stored.hideGeminiSettings.services.gmail, false);
});

test("pause shortcut falls back to local storage when sync storage is unavailable", async () => {
  const stored = { hideGeminiSettings: { paused: true, features: { overview: false } } };
  const local = {
    get(key, callback) { callback({ [key]: stored[key] }); },
    set(values, callback) { Object.assign(stored, values); callback(); }
  };
  const toggle = createPauseToggleHandler({
    storage: { sync: null, local },
    runtime: { lastError: null }
  });
  assert.deepEqual(await toggle(), { saved: true, paused: false });
  assert.equal(stored.hideGeminiSettings.features.overview, false);
});

test("only the dedicated keyboard command toggles hiding", async () => {
  const stored = { hideGeminiSettings: { paused: false, features: { overview: false } } };
  const area = {
    get(key, callback) { callback({ [key]: stored[key] }); },
    set(values, callback) { Object.assign(stored, values); callback(); }
  };
  let listener;
  const browserApi = {
    storage: { sync: area },
    runtime: { lastError: null },
    commands: { onCommand: { addListener(callback) { listener = callback; } } }
  };
  installPauseShortcutListener(browserApi);
  assert.equal(typeof listener, "function");
  listener("unrelated-command");
  assert.equal(stored.hideGeminiSettings.paused, false);
  listener("toggle-hiding");
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(stored.hideGeminiSettings.paused, true);
  assert.equal(stored.hideGeminiSettings.features.overview, false);
});

test("both settings views expose Pause hiding and explain the keyboard shortcut", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const root = path.join(__dirname, "..");
  for (const filename of ["popup.html", "options.html"]) {
    const html = fs.readFileSync(path.join(root, filename), "utf8");
    assert.match(html, /id="pause-toggle"/);
    assert.match(html, /Alt\+Shift\+H/);
  }
  const popupScript = fs.readFileSync(path.join(root, "popup.js"), "utf8");
  assert.match(popupScript, /settings\.paused/);
  assert.match(popupScript, /Resume hiding/);
});

test("the extension declares a pause and resume keyboard shortcut", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
  assert.equal(manifest.commands["toggle-hiding"].suggested_key.default, "Alt+Shift+H");
  assert.equal(manifest.commands["toggle-hiding"].description, "Pause or resume AI feature hiding");
});
