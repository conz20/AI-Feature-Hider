"use strict";

(function installAIFeatureHiderReloadFallback(root) {
  const MESSAGE_TYPE = "AI_FEATURE_HIDER_RELOAD_FALLBACK";
  const STORAGE_PREFIX = "aiFeatureHiderFallback:";

  const SETTINGS_KEY = "hideGeminiSettings";
  function settingsStorageArea(browserApi) {
    const storage = browserApi && browserApi.storage;
    const supports = (area) => area && typeof area.get === "function" && typeof area.set === "function";
    if (supports(storage && storage.sync)) return storage.sync;
    if (supports(storage && storage.local)) return storage.local;
    return null;
  }
  function createPauseToggleHandler(browserApi) {
    let queue = Promise.resolve();
    return function togglePausedState() {
      queue = queue.then(() => new Promise((resolve) => {
        const area = settingsStorageArea(browserApi);
        if (!area) { resolve({ saved: false, paused: null }); return; }
        try {
          area.get(SETTINGS_KEY, (stored) => {
            if (browserApi.runtime && browserApi.runtime.lastError) {
              resolve({ saved: false, paused: null }); return;
            }
            const current = stored && stored[SETTINGS_KEY] &&
              typeof stored[SETTINGS_KEY] === "object" && !Array.isArray(stored[SETTINGS_KEY])
              ? stored[SETTINGS_KEY] : {};
            const paused = current.paused !== true;
            try {
              area.set({ [SETTINGS_KEY]: Object.assign({}, current, { paused }) }, () => {
                resolve({ saved: !(browserApi.runtime && browserApi.runtime.lastError), paused });
              });
            } catch { resolve({ saved: false, paused: null }); }
          });
        } catch { resolve({ saved: false, paused: null }); }
      }));
      return queue;
    };
  }
  function installPauseShortcutListener(browserApi) {
    const onCommand = browserApi && browserApi.commands && browserApi.commands.onCommand;
    if (!onCommand || typeof onCommand.addListener !== "function") return null;
    const toggle = createPauseToggleHandler(browserApi);
    onCommand.addListener((command) => {
      if (command === "toggle-hiding") toggle().catch(() => {});
    });
    return toggle;
  }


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

  function matchesSupportedUrl(value, manifest) {
    let url;
    try {
      url = new URL(value);
    } catch {
      return false;
    }
    if (url.protocol !== "https:" || !manifest ||
        !Array.isArray(manifest.content_scripts)) return false;

    return manifest.content_scripts.some((script) =>
      Array.isArray(script.matches) && script.matches.some((pattern) => {
        const separator = pattern.indexOf("://");
        if (separator <= 0) return false;
        const scheme = pattern.slice(0, separator);
        const remainder = pattern.slice(separator + 3);
        const slash = remainder.indexOf("/");
        if (slash < 0) return false;
        const host = remainder.slice(0, slash).toLowerCase();
        const path = remainder.slice(slash);
        if (scheme !== "https" || host !== url.hostname.toLowerCase()) return false;
        const expression = Array.from(path, (character) => {
          if (character === "*") return ".*";
          return "\\.^$+?()[]{}|".includes(character) ? "\\" + character : character;
        }).join("");
        return new RegExp("^" + expression + "$").test(url.pathname);
      })
    );
  }

  function createReloadFallbackHandler(browserApi) {
    const inFlight = new Map();

    return async function handleReloadFallback(message, sender) {
      if (!message || message.type !== MESSAGE_TYPE) return null;

      const tabId = sender && sender.tab && sender.tab.id;
      const pageUrl = sender && sender.tab && sender.tab.url;
      const manifest = browserApi && browserApi.runtime &&
        typeof browserApi.runtime.getManifest === "function"
        ? browserApi.runtime.getManifest()
        : null;
      if (!Number.isInteger(tabId) || typeof pageUrl !== "string" ||
          !matchesSupportedUrl(pageUrl, manifest)) {
        return { reloaded: false, reason: "unsupported-sender" };
      }

      const session = browserApi && browserApi.storage && browserApi.storage.session;
      if (!session || typeof session.get !== "function" ||
          typeof session.set !== "function" || !browserApi.tabs ||
          typeof browserApi.tabs.reload !== "function") {
        return { reloaded: false, reason: "session-storage-unavailable" };
      }

      const pageHost = new URL(pageUrl).hostname.toLowerCase();
      const key = STORAGE_PREFIX + tabId;
      if (inFlight.has(key)) return inFlight.get(key);

      const operation = (async () => {
        const stored = await storageGet(session, key, browserApi);
        const previous = stored[key];
        if (previous && previous.host === pageHost) {
          return { reloaded: false, reason: "already-attempted" };
        }

        // Persist the guard before reloading so a service-worker restart cannot
        // turn the recovery reload into an endless navigation loop.
        const guarded = await storageSet(session, {
          [key]: { host: pageHost, attemptedAt: Date.now() }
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

  const api = Object.freeze({ matchesSupportedUrl, createReloadFallbackHandler, installReloadFallbackListener, settingsStorageArea, createPauseToggleHandler, installPauseShortcutListener });
  root.AIFeatureHiderReloadFallback = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  if (root.chrome && root.chrome.runtime && root.chrome.runtime.onMessage) {
    installReloadFallbackListener(root.chrome);
  }
  if (root.chrome && root.chrome.commands && root.chrome.commands.onCommand) {
    installPauseShortcutListener(root.chrome);
  }
})(globalThis);
