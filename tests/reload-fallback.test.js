"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { matchesSupportedUrl, createReloadFallbackHandler } = require("../src/background.js");

const testManifest = {
  content_scripts: [{
    matches: [
      "https://mail.google.com/*",
      "https://drive.google.com/*",
      "https://docs.google.com/*",
      "https://www.google.com/search*",
      "https://www.google.com/ai*"
    ]
  }]
};

function createBrowserApi() {
  const stored = new Map();
  const reloads = [];
  const browserApi = {
    runtime: { lastError: null, getManifest: () => testManifest },
    storage: {
      session: {
        get(key, callback) {
          callback({ [key]: stored.get(key) });
        },
        set(values, callback) {
          for (const [key, value] of Object.entries(values)) stored.set(key, value);
          callback();
        }
      }
    },
    tabs: {
      reload(tabId, options, callback) {
        reloads.push({ tabId, options });
        callback();
      }
    }
  };
  return { browserApi, reloads, stored };
}

test("reloads the current supported tab once when live hiding needs recovery", async () => {
  const { browserApi, reloads, stored } = createBrowserApi();
  const handle = createReloadFallbackHandler(browserApi);
  const message = { type: "AI_FEATURE_HIDER_RELOAD_FALLBACK" };
  const sender = { tab: { id: 42, url: "https://mail.google.com/mail/u/0/#inbox" } };

  const first = await handle(message, sender);
  const second = await handle(message, sender);

  assert.deepEqual(first, { reloaded: true });
  assert.deepEqual(second, { reloaded: false, reason: "already-attempted" });
  assert.deepEqual(reloads, [{ tabId: 42, options: {} }]);
  assert.equal(stored.get("aiFeatureHiderFallback:42").host, "mail.google.com");
});

test("allows a new fallback after the same tab navigates to a different page", async () => {
  const { browserApi, reloads } = createBrowserApi();
  const handle = createReloadFallbackHandler(browserApi);
  const message = { type: "AI_FEATURE_HIDER_RELOAD_FALLBACK" };

  await handle(message, { tab: { id: 7, url: "https://mail.google.com/mail/u/0/#inbox" } });
  const result = await handle(message, { tab: { id: 7, url: "https://drive.google.com/drive/my-drive" } });

  assert.deepEqual(result, { reloaded: true });
  assert.equal(reloads.length, 2);
});

test("does not reload unsupported, untrusted or incomplete messages", async () => {
  const { browserApi, reloads } = createBrowserApi();
  const handle = createReloadFallbackHandler(browserApi);

  assert.equal(await handle({ type: "OTHER" }, { tab: { id: 1, url: "https://mail.google.com/" } }), null);
  assert.deepEqual(
    await handle({ type: "AI_FEATURE_HIDER_RELOAD_FALLBACK" }, { tab: { id: 1, url: "http://mail.google.com/" } }),
    { reloaded: false, reason: "unsupported-sender" }
  );
  assert.deepEqual(
    await handle({ type: "AI_FEATURE_HIDER_RELOAD_FALLBACK" }, { tab: { id: 1, url: "https://evil.example/" } }),
    { reloaded: false, reason: "unsupported-sender" }
  );
  assert.deepEqual(
    await handle({ type: "AI_FEATURE_HIDER_RELOAD_FALLBACK" }, {}),
    { reloaded: false, reason: "unsupported-sender" }
  );
  assert.equal(reloads.length, 0);
});

test("fails safely without session storage rather than risking a reload loop", async () => {
  const browserApi = {
    runtime: { getManifest: () => testManifest },
    tabs: { reload() { assert.fail("The tab must not reload without a persistent one-attempt guard."); } }
  };
  const handle = createReloadFallbackHandler(browserApi);
  const result = await handle(
    { type: "AI_FEATURE_HIDER_RELOAD_FALLBACK" },
    { tab: { id: 3, url: "https://docs.google.com/document/d/example/edit" } }
  );

  assert.deepEqual(result, { reloaded: false, reason: "session-storage-unavailable" });
});


test("accepts only exact HTTPS hosts and routes declared by the extension manifest", () => {
  assert.equal(matchesSupportedUrl("https://mail.google.com/mail/u/0/", testManifest), true);
  assert.equal(matchesSupportedUrl("https://www.google.com/search?q=gemini", testManifest), true);
  assert.equal(matchesSupportedUrl("https://www.google.com/maps", testManifest), false);
  assert.equal(matchesSupportedUrl("https://evil.example/", testManifest), false);
  assert.equal(matchesSupportedUrl("http://mail.google.com/", testManifest), false);
  assert.equal(matchesSupportedUrl("https://mail.google.com.evil.example/", testManifest), false);
});


test("does not repeat recovery for another route on the same supported host", async () => {
  const { browserApi, reloads } = createBrowserApi();
  const handle = createReloadFallbackHandler(browserApi);
  const message = { type: "AI_FEATURE_HIDER_RELOAD_FALLBACK" };

  await handle(message, { tab: { id: 19, url: "https://www.google.com/search?q=one" } });
  const result = await handle(message, { tab: { id: 19, url: "https://www.google.com/ai?q=two" } });

  assert.deepEqual(result, { reloaded: false, reason: "already-attempted" });
  assert.equal(reloads.length, 1);
});
