"use strict";

(function installAIFeatureHiderSearchMode(root) {
  function applyGoogleWebFilter(form, pageUrl) {
    if (!form || String(form.tagName || "").toUpperCase() !== "FORM" ||
        typeof form.querySelector !== "function" || typeof form.appendChild !== "function" ||
        !form.ownerDocument || typeof form.ownerDocument.createElement !== "function") return false;
    let page;
    let action;
    try {
      page = new URL(pageUrl);
      const actionValue = typeof form.getAttribute === "function" ? form.getAttribute("action") : null;
      action = new URL(actionValue || page.href, page.href);
    } catch { return false; }
    if (page.protocol !== "https:" || action.origin !== page.origin ||
        !/^\/search\/?$/.test(action.pathname)) return false;
    const method = String(
      (typeof form.getAttribute === "function" && form.getAttribute("method")) ||
      form.method || "get"
    ).toLowerCase();
    if (method !== "get" || !form.querySelector('input[name="q"]')) return false;
    let filter = form.querySelector('input[name="udm"]');
    if (!filter) {
      filter = form.ownerDocument.createElement("input");
      filter.type = "hidden";
      filter.name = "udm";
      form.appendChild(filter);
    }
    filter.type = "hidden";
    filter.value = "14";
    return true;
  }

  function installSearchModeListener(documentRef, getSettings, getPageContext, getPageUrl, matcher) {
    if (!documentRef || typeof documentRef.addEventListener !== "function") return null;
    const listener = (event) => {
      if (!event || event.defaultPrevented) return;
      const settings = typeof getSettings === "function" ? getSettings() : null;
      if (!settings || settings.paused === true || settings.searchMode !== "web") return;
      const context = typeof getPageContext === "function" ? getPageContext() : null;
      if (!matcher || typeof matcher.serviceFor !== "function" ||
          matcher.serviceFor(context) !== "search") return;
      const pageUrl = typeof getPageUrl === "function" ? getPageUrl() : "";
      applyGoogleWebFilter(event.target, pageUrl);
    };
    documentRef.addEventListener("submit", listener, true);
    return listener;
  }

  const api = Object.freeze({ applyGoogleWebFilter, installSearchModeListener });
  root.AIFeatureHiderSearchMode = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
