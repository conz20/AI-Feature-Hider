"use strict";

(function installAIFeatureHiderReloadFallback(root) {
  const MESSAGE_TYPE = "AI_FEATURE_HIDER_RELOAD_FALLBACK";
  const STORAGE_PREFIX = "aiFeatureHiderFallback:";

  function storageGet(area, key, browserApi) {
    return new Promise((resolve) => {
      try {
        area.get(key, (result) => {
          resolve(browserApi.runtime && browserApi.runtime.lastError ? {} : (result || {}));
        });
      } catch {
        resolve({});
      }
    });
  }

  function storageSet(area, values, browserApi) {
    return new Promise((resolve) => {
      try {
        area.set(values, () => resolve(!(browserApi.runtime && browserApi.runtime.lastError)));
      } catch {
        resolve(false);
      }
    });
  }

  function storageRemove(area, key, browserApi) {
    return new Promise((resolve) => {
      try {
        area.remove(key, () => resolve(!(browserApi.runtime && browserApi.runtime.lastError)));
      } catch {
        resolve(false);
      }
    });
  }

  function reloadTab(browserApi, tabId) {
    return new Promise((resolve) => {
      try {
        browserApi.tabs.reload(tabId, {}, () => {
          resolve(!(browserApi.runtime && browserApi.runtime.lastError));
        });
      } catch {
        resolve(false);
      }
    });
  }

  function createReloadFallbackHandler(browserApi) {
    const inFlight = new Map();

    return async function handleReloadFallback(message, sender) {
      if (!message || message.type !== MESSAGE_TYPE) return null;

      const tabId = sender && sender.tab && sender.tab.id;
      const pageUrl = sender && sender.tab && sender.tab.url;
      if (!Number.isInteger(tabId) || typeof pageUrl !== "string" ||
          !pageUrl.startsWith("https://")) {
        return { reloaded: false, reason: "unsupported-sender" };
      }

      const session = browserApi && browserApi.storage && browserApi.storage.session;
      if (!session || typeof session.get !== "function" ||
          typeof session.set !== "function" || !browserApi.tabs ||
          typeof browserApi.tabs.reload !== "function") {
        return { reloaded: false, reason: "session-storage-unavailable" };
      }

      const key = STORAGE_PREFIX + tabId;
      if (inFlight.has(key)) return inFlight.get(key);

      const operation = (async () => {
        const stored = await storageGet(session, key, browserApi);
        const previous = stored[key];
        if (previous && previous.url === pageUrl) {
          return { reloaded: false, reason: "already-attempted" };
        }

        // Persist the guard before reloading so a service-worker restart cannot
        // turn the recovery reload into an endless navigation loop.
        const guarded = await storageSet(session, {
          [key]: { url: pageUrl, attemptedAt: Date.now() }
        }, browserApi);
        if (!guarded) return { reloaded: false, reason: "session-storage-unavailable" };

        const reloaded = await reloadTab(browserApi, tabId);
        if (!reloaded) {
          await storageRemove(session, key, browserApi);
          return { reloaded: false, reason: "reload-failed" };
        }
        return { reloaded: true };
      })();

      inFlight.set(key, operation);
      try {
        return await operation;
      } finally {
        inFlight.delete(key);
      }
    };
  }

  function installReloadFallbackListener(browserApi) {
    if (!browserApi || !browserApi.runtime || !browserApi.runtime.onMessage ||
        typeof browserApi.runtime.onMessage.addListener !== "function") return null;

    const handle = createReloadFallbackHandler(browserApi);
    browserApi.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (!message || message.type !== MESSAGE_TYPE) return false;
      handle(message, sender).then(
        (result) => sendResponse(result),
        () => sendResponse({ reloaded: false, reason: "reload-failed" })
      );
      return true;
    });
    return handle;
  }

  const api = Object.freeze({ createReloadFallbackHandler, installReloadFallbackListener });
  root.AIFeatureHiderReloadFallback = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  if (root.chrome && root.chrome.runtime && root.chrome.runtime.onMessage) {
    installReloadFallbackListener(root.chrome);
  }
})(globalThis);
