"use strict";

(function installAIFeatureHiderActiveTab(root) {
  function matchesSupportedUrl(value, manifest) {
    if (!value || !manifest || !Array.isArray(manifest.content_scripts)) return false;
    let url;
    try {
      url = new URL(value);
    } catch {
      return false;
    }
    if (url.protocol !== "https:") return false;

    const scripts = manifest.content_scripts;
    return scripts.some((script) => Array.isArray(script.matches) && script.matches.some((pattern) => {
      const match = /^(https|\\*)://([^/]+)(/.*)$/.exec(pattern);
      if (!match) return false;
      const [, schemePattern, hostPattern, pathPattern] = match;
      if (schemePattern === "https" && url.protocol !== "https:") return false;

      const hostname = url.hostname.toLowerCase();
      const host = hostPattern.toLowerCase();
      const hostMatches = host === "*" ||
        (host.startsWith("*.") &&
          (hostname === host.slice(2) || hostname.endsWith("." + host.slice(2)))) ||
        hostname === host;
      if (!hostMatches) return false;

      const expression = pathPattern
        .replace(/[.+?^${}()|[\\]\\]/g, "\\\\$&")
        .replace(/\\*/g, ".*");
      return new RegExp("^" + expression + "$").test(url.pathname);
    }));
  }

  function ensureActiveTabContentScript(browserApi) {
    return new Promise((resolve) => {
      const finish = (injected, alreadyPresent = false) => resolve({ injected, alreadyPresent });
      if (!browserApi || !browserApi.tabs || !browserApi.scripting ||
          typeof browserApi.tabs.query !== "function" ||
          typeof browserApi.scripting.executeScript !== "function" ||
          typeof browserApi.scripting.insertCSS !== "function" ||
          !browserApi.runtime || typeof browserApi.runtime.getManifest !== "function") {
        finish(false);
        return;
      }

      let manifest;
      try {
        manifest = browserApi.runtime.getManifest();
      } catch {
        finish(false);
        return;
      }

      browserApi.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
        if (browserApi.runtime.lastError) {
          finish(false);
          return;
        }
        const tab = Array.isArray(tabs) ? tabs[0] : null;
        if (!tab || !Number.isInteger(tab.id) || !matchesSupportedUrl(tab.url, manifest)) {
          finish(false);
          return;
        }

        const target = { tabId: tab.id };
        browserApi.scripting.executeScript({
          target,
          func: () => Boolean(globalThis.__AI_FEATURE_HIDER_CONTENT_SCRIPT_STARTED)
        }, (results) => {
          if (browserApi.runtime.lastError) {
            finish(false);
            return;
          }
          if (results && results[0] && results[0].result === true) {
            finish(false, true);
            return;
          }

          browserApi.scripting.insertCSS({
            target,
            files: ["src/hide-gemini.css"]
          }, () => {
            if (browserApi.runtime.lastError) {
              finish(false);
              return;
            }
            browserApi.scripting.executeScript({
              target,
              files: ["src/storage.js", "src/gemini-matcher.js", "src/content.js"]
            }, () => {
              finish(!browserApi.runtime.lastError, false);
            });
          });
        });
      });
    });
  }

  const api = Object.freeze({ matchesSupportedUrl, ensureActiveTabContentScript });
  root.AIFeatureHiderActiveTab = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
