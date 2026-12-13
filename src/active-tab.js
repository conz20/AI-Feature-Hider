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

    return manifest.content_scripts.some((script) =>
      Array.isArray(script.matches) && script.matches.some((pattern) => {
        const separator = pattern.indexOf("://");
        if (separator <= 0) return false;
        const schemePattern = pattern.slice(0, separator);
        const remainder = pattern.slice(separator + 3);
        const slash = remainder.indexOf("/");
        if (slash < 0) return false;
        const hostPattern = remainder.slice(0, slash).toLowerCase();
        const pathPattern = remainder.slice(slash);
        if (schemePattern !== "https") return false;

        const hostname = url.hostname.toLowerCase();
        const hostMatches = hostPattern === "*" ||
          (hostPattern.startsWith("*.") &&
            (hostname === hostPattern.slice(2) || hostname.endsWith("." + hostPattern.slice(2)))) ||
          hostname === hostPattern;
        if (!hostMatches) return false;

        const expression = Array.from(pathPattern, (character) => {
          if (character === "*") return ".*";
          return "\\.^$+?()[]{}|".includes(character) ? "\\" + character : character;
        }).join("");
        return new RegExp("^" + expression + "$").test(url.pathname);
      })
    );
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
              files: ["src/storage.js", "src/gemini-matcher.js", "src/search-mode.js", "src/content.js"]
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
