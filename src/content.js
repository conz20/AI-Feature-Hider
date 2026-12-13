(function startHideGeminiContentScript() {
  "use strict";

  if (globalThis.__AI_FEATURE_HIDER_CONTENT_SCRIPT_STARTED) return;

  if (!document.documentElement) {
    let rootReady = false;
    let waitForDocumentElement;
    const startWhenReady = () => {
      if (rootReady || !document.documentElement) return;
      rootReady = true;
      if (waitForDocumentElement) waitForDocumentElement.disconnect();
      document.removeEventListener("readystatechange", startWhenReady);
      document.removeEventListener("DOMContentLoaded", startWhenReady);
      startHideGeminiContentScript();
    };

    waitForDocumentElement = new MutationObserver(startWhenReady);
    waitForDocumentElement.observe(document, { childList: true, subtree: true });
    // Some browser engines do not report the parser-created documentElement
    // consistently to a document observer. These events are a safe last-resort
    // startup trigger; the normal path still starts on the first DOM mutation.
    document.addEventListener("readystatechange", startWhenReady);
    document.addEventListener("DOMContentLoaded", startWhenReady, { once: true });
    return;
  }

  const matcher = globalThis.HideGeminiMatcher;
  if (!matcher) return;
  globalThis.__AI_FEATURE_HIDER_CONTENT_SCRIPT_STARTED = true;

  const storageSelection = globalThis.HideGeminiStorage
    ? globalThis.HideGeminiStorage.getStorageArea(globalThis.chrome)
    : null;
  const HIDDEN_ATTRIBUTE = "data-hide-gemini-google-workspace";
  const HIDDEN_PAGE_ATTRIBUTE = "data-hide-google-ai-page";
  function getPageContext() {
    return {
      hostname: globalThis.location ? globalThis.location.hostname : "",
      pathname: globalThis.location ? globalThis.location.pathname : "/"
    };
  }

  let lastPageKey = "";
  const OBSERVED_ATTRIBUTES = [
    "aria-label",
    "aria-labelledby",
    "aria-describedby",
    "aria-description",
    "id",
    "title",
    "data-tooltip",
    "data-original-title",
    "data-tooltip-text",
    "data-tooltip-content",
    "data-tooltip-label",
    "data-title",
    "data-label",
    "role"
  ];
  const CANDIDATE_SELECTOR = [
    "button",
    "a",
    '[role="button"]',
    '[role="link"]',
    '[role="menuitem"]',
    '[role="menuitemcheckbox"]',
    '[role="menuitemradio"]',
    '[role="tab"]',
    '[role="combobox"]',
    '[role="option"]',
    '[role="switch"]',
    '[role="region"]',
    '[role="dialog"]',
    '[role="alertdialog"]',
    '[role="complementary"]',
    "section",
    "article",
    "aside",
    "[aria-label]",
    "[aria-labelledby]",
    "[aria-describedby]",
    "[aria-description]",
    "[title]",
    "[data-tooltip]",
    "[data-original-title]",
    "[data-tooltip-text]",
    "[data-tooltip-content]",
    "[data-tooltip-label]",
    "[data-title]",
    "[data-label]"
  ].join(",");

  let settings = { globalGemini: true, services: {} };
  let observer = null;
  const observedShadowRoots = new WeakSet();
  const OBSERVER_OPTIONS = {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: OBSERVED_ATTRIBUTES,
    characterData: true
  };

  function updatePageVisibility() {
    const shouldHidePage = typeof matcher.shouldHidePage === "function" &&
      matcher.shouldHidePage(getPageContext(), settings);
    if (shouldHidePage) document.documentElement.setAttribute(HIDDEN_PAGE_ATTRIBUTE, "true");
    else document.documentElement.removeAttribute(HIDDEN_PAGE_ATTRIBUTE);
  }

  function updateElement(element) {
    if (!element || element.nodeType !== Node.ELEMENT_NODE) return;

    if (matcher.shouldHideElement(element, getPageContext(), settings)) {
      if (element.getAttribute(HIDDEN_ATTRIBUTE) !== "true") {
        element.setAttribute(HIDDEN_ATTRIBUTE, "true");
      }
      return;
    }

    if (element.hasAttribute(HIDDEN_ATTRIBUTE)) element.removeAttribute(HIDDEN_ATTRIBUTE);
  }

  function updateHeadingPanelContainers(root) {
    if (!root || (root.nodeType !== Node.ELEMENT_NODE &&
        root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE)) return;
    const headingSelector = "h1, h2, h3, h4, [role='heading']";
    const headings = [];
    if (typeof root.matches === "function" && root.matches(headingSelector)) headings.push(root);
    root.querySelectorAll(headingSelector).forEach((heading) => headings.push(heading));

    for (const heading of headings) {
      const headingText = (heading.textContent || "").replace(/\s+/g, " ").trim();
      if (!headingText) continue;
      let current = heading.parentElement;
      for (let depth = 0; current && depth < 4; depth += 1, current = current.parentElement) {
        if (String(current.tagName || "").toLowerCase() !== "div") continue;
        const panelText = (current.textContent || "").replace(/\s+/g, " ").trim();
        // Skip a wrapper that contains only the heading. Prefer the nearest
        // small container that also holds the answer, and never walk up to the
        // page-wide main/body container.
        if (panelText.length <= headingText.length + 1 || panelText.length > 15000) continue;
        updateElement(current);
        break;
      }
    }
  }

  let sharedShadowHideStylesheet = null;

  function installShadowRootStyles(shadowRoot) {
    const selector = '[data-hide-gemini-google-workspace="true"]';
    const rule = selector + "{display:none !important;visibility:hidden !important;}";

    // Prefer a constructed stylesheet: unlike a page-created <style> element,
    // it is not dependent on the host page allowing inline style elements.
    if (typeof CSSStyleSheet === "function" && "adoptedStyleSheets" in shadowRoot) {
      try {
        if (!sharedShadowHideStylesheet) {
          sharedShadowHideStylesheet = new CSSStyleSheet();
          sharedShadowHideStylesheet.replaceSync(rule);
        }
        if (!shadowRoot.adoptedStyleSheets.includes(sharedShadowHideStylesheet)) {
          shadowRoot.adoptedStyleSheets = [
            ...shadowRoot.adoptedStyleSheets,
            sharedShadowHideStylesheet
          ];
        }
        return;
      } catch {
        // Older or restricted browser engines use the local style-element fallback.
      }
    }

    if (shadowRoot.querySelector("style[data-ai-feature-hider-shadow-styles]")) return;
    const style = document.createElement("style");
    style.setAttribute("data-ai-feature-hider-shadow-styles", "true");
    style.textContent = rule;
    shadowRoot.prepend(style);
  }

  function observeOpenShadowRoots(root) {
    if (!observer || !root || typeof root.querySelectorAll !== "function") return;

    const elements = [];
    if (root.nodeType === Node.ELEMENT_NODE) elements.push(root);
    root.querySelectorAll("*").forEach((element) => elements.push(element));

    for (const element of elements) {
      const shadowRoot = element.shadowRoot;
      if (!shadowRoot) continue;

      if (!observedShadowRoots.has(shadowRoot)) {
        observedShadowRoots.add(shadowRoot);
        observer.observe(shadowRoot, OBSERVER_OPTIONS);
        installShadowRootStyles(shadowRoot);
      }

      // Previously observed roots must still be rescanned when settings change.
      // Otherwise a control hidden once could remain hidden after its switch is off.
      scan(shadowRoot);
    }
  }

  function scan(root) {
    if (!root || (root.nodeType !== Node.ELEMENT_NODE &&
        root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE)) return;
    if (root.nodeType === Node.ELEMENT_NODE) updateElement(root);
    if (typeof root.querySelectorAll !== "function") return;
    root.querySelectorAll(CANDIDATE_SELECTOR).forEach(updateElement);
    updateHeadingPanelContainers(root);
    observeOpenShadowRoots(root);
  }

  function nearestCandidate(element) {
    if (!element || element.nodeType !== Node.ELEMENT_NODE) return null;
    return element.closest(CANDIDATE_SELECTOR) || element;
  }

  function addLabelledCandidates(node, roots) {
    let current = node && node.nodeType === Node.ELEMENT_NODE ? node : node && node.parentElement;
    const scope = current && typeof current.getRootNode === "function"
      ? current.getRootNode()
      : document;
    const referencedIds = new Set();
    while (current) {
      if (current.id) referencedIds.add(current.id);
      current = current.parentElement;
    }

    if (referencedIds.size === 0) return;
    if (!scope || typeof scope.querySelectorAll !== "function") return;

    const selectors = [];
    for (const id of referencedIds) {
      const escapedId = globalThis.CSS.escape(id);
      selectors.push(`[aria-labelledby~=${escapedId}]`);
      selectors.push(`[aria-describedby~=${escapedId}]`);
    }
    scope.querySelectorAll(selectors.join(", ")).forEach((candidate) => roots.add(candidate));
  }

  function loadSettings() {
    if (!storageSelection) {
      updatePageVisibility();
      scan(document.documentElement);
      return;
    }
    storageSelection.area.get('hideGeminiSettings', (stored) => {
      if (chrome.runtime && chrome.runtime.lastError) return;
      settings = globalThis.HideGeminiStorage.mergeSettings(stored && stored.hideGeminiSettings, {
        globalGemini: true,
        services: {},
        features: { searchTryOn: true }
      });
      updatePageVisibility();
      scan(document.documentElement);
    });
  }
  if (storageSelection && globalThis.chrome && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== storageSelection.name || !changes.hideGeminiSettings) return;
      settings = globalThis.HideGeminiStorage.mergeSettings(changes.hideGeminiSettings.newValue, {
        globalGemini: true,
        services: {},
        features: { searchTryOn: true }
      });
      updatePageVisibility();
      scan(document.documentElement);
    });
  }

  function refreshForRouteChange() {
    const context = getPageContext();
    const pageKey = context.hostname + context.pathname;
    if (pageKey === lastPageKey) return;
    lastPageKey = pageKey;
    updatePageVisibility();
    scan(document.documentElement);
  }

  lastPageKey = getPageContext().hostname + getPageContext().pathname;
  globalThis.addEventListener("popstate", refreshForRouteChange);
  globalThis.addEventListener("hashchange", refreshForRouteChange);
  globalThis.addEventListener("pageshow", refreshForRouteChange);

  observer = new MutationObserver((records) => {
    refreshForRouteChange();
    const rootsToScan = new Set();

    for (const record of records) {
      if (record.type === "childList") {
        // A referenced label can be replaced with textContent, which produces a childList
        // mutation on the label element rather than a characterData mutation on its text node.
        addLabelledCandidates(record.target, rootsToScan);
        for (const addedNode of record.addedNodes) {
          if (addedNode.nodeType === Node.ELEMENT_NODE) {
            rootsToScan.add(addedNode);
            addLabelledCandidates(addedNode, rootsToScan);
          }
        }
        const parent = nearestCandidate(record.target.nodeType === Node.ELEMENT_NODE
          ? record.target
          : record.target.parentElement);
        if (parent) rootsToScan.add(parent);
      } else if (record.type === "attributes") {
        addLabelledCandidates(record.target, rootsToScan);
        rootsToScan.add(record.target);
      } else if (record.type === "characterData") {
        const parent = nearestCandidate(record.target.parentElement);
        if (parent) rootsToScan.add(parent);
        addLabelledCandidates(record.target, rootsToScan);
      }
    }

    rootsToScan.forEach(scan);
  });

  observer.observe(document.documentElement, OBSERVER_OPTIONS);

  // Hide labelled AI controls immediately, before the asynchronous storage read.
  // Saved preferences then restore only the features the user has chosen to show.
  updatePageVisibility();
  scan(document.documentElement);
  loadSettings();
})();
