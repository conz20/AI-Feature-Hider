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
  const COLLAPSED_LAYOUT_ATTRIBUTE = "data-hide-gemini-empty-layout";
  const COLLAPSIBLE_LAYOUT_TAGS = new Set(["div", "section", "aside", "article"]);
  const VISIBLE_LAYOUT_LEAF_TAGS = new Set(["a", "audio", "button", "canvas", "details", "hr", "iframe", "img", "input", "picture", "select", "summary", "svg", "textarea", "video"]);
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
    "data-async-type",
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
    '[data-async-type="folsrch"]',
    '[id^="folsrch"]',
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

  let settings = { globalGemini: true, services: {}, searchMode: "normal" };
  function redirectAiModePage() {
    const searchMode = globalThis.AIFeatureHiderSearchMode;
    if (!searchMode || typeof searchMode.getClassicSearchRedirect !== "function" ||
        !globalThis.location || typeof globalThis.location.replace !== "function") return false;
    const redirectUrl = searchMode.getClassicSearchRedirect(
      globalThis.location.href,
      getPageContext(),
      settings,
      matcher
    );
    if (!redirectUrl || redirectUrl === globalThis.location.href) return false;
    globalThis.location.replace(redirectUrl);
    return true;
  }

  if (globalThis.AIFeatureHiderSearchMode) {
    globalThis.AIFeatureHiderSearchMode.installSearchModeListener(
      document,
      () => settings,
      getPageContext,
      () => globalThis.location ? globalThis.location.origin + globalThis.location.pathname : "",
      matcher
    );
  }
  let observer = null;
  const observedShadowRoots = new Set();
  const pendingScanRoots = new Set();
  const verificationRoots = new Set();
  let scanFrame = 0;
  let recoveryRequested = false;
  let userHasInteracted = false;
  let recoveryTimer = null;
  let settingsReady = false;
  let recoveryWindowStartedAt = Date.now();
  const MAX_LIVE_HIDE_WINDOW_MS = 1600;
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

  function isVisibleLayoutElement(element, insideCollapsedLayout = false) {
    if (!element || element.nodeType !== Node.ELEMENT_NODE ||
        element.hidden || element.getAttribute("aria-hidden") === "true") return false;
    if (typeof globalThis.getComputedStyle !== "function") return true;
    try {
      const style = globalThis.getComputedStyle(element);
      // visibility is inherited. When inspecting descendants of one of our
      // collapsed wrappers, ignore that inherited value while still excluding
      // elements that are themselves display:none or fully transparent.
      return style.display !== "none" &&
        (insideCollapsedLayout || (style.visibility !== "hidden" && style.visibility !== "collapse")) &&
        Number(style.opacity) !== 0;
    } catch { return true; }
  }

  function hasRenderableLayoutContent(element, depth = 0, insideCollapsedLayout = false) {
    if (depth >= 8) return true;
    if (!element || (element.nodeType !== Node.ELEMENT_NODE &&
        element.nodeType !== Node.DOCUMENT_FRAGMENT_NODE)) return false;
    if (element.nodeType === Node.ELEMENT_NODE && element.hasAttribute(HIDDEN_ATTRIBUTE)) return false;

    const inspectCollapsedDescendants = insideCollapsedLayout ||
      (element.nodeType === Node.ELEMENT_NODE && element.hasAttribute(COLLAPSED_LAYOUT_ATTRIBUTE));
    if (element.nodeType === Node.ELEMENT_NODE &&
        !element.hasAttribute(COLLAPSED_LAYOUT_ATTRIBUTE) &&
        !isVisibleLayoutElement(element, insideCollapsedLayout)) return false;

    for (const child of Array.from(element.childNodes || [])) {
      if (child.nodeType === Node.TEXT_NODE) {
        const visibleText = (child.textContent || "")
          .replace(/[\u200B-\u200D\uFEFF]/g, "")
          .trim();
        if (visibleText) return true;
        continue;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) continue;
      if (child.hasAttribute(HIDDEN_ATTRIBUTE)) continue;
      if (child.hasAttribute(COLLAPSED_LAYOUT_ATTRIBUTE)) {
        if (hasRenderableLayoutContent(child, depth + 1, true)) return true;
        continue;
      }
      if (!isVisibleLayoutElement(child, inspectCollapsedDescendants)) continue;

      const tagName = String(child.tagName || "").toLowerCase();
      if (tagName === "script" || tagName === "style" || tagName === "template") continue;
      if (VISIBLE_LAYOUT_LEAF_TAGS.has(tagName)) return true;
      const role = String(child.getAttribute("role") || "").toLowerCase();
      if (role === "button" || role === "link" || role === "textbox" ||
          role === "combobox" || role === "listbox" || role === "checkbox" ||
          role === "switch" || role === "menuitem") return true;
      if (child.shadowRoot || tagName.includes("-")) return true;
      if (hasRenderableLayoutContent(child, depth + 1, inspectCollapsedDescendants)) return true;
    }
    return false;
  }

  function collapseEmptyAiLayoutAncestors(element, includeSelf = false) {
    let current = includeSelf && element && element.nodeType === Node.ELEMENT_NODE
      ? element
      : element && element.parentElement;
    if (includeSelf && current &&
        !COLLAPSIBLE_LAYOUT_TAGS.has(String(current.tagName || "").toLowerCase())) {
      current = current.parentElement;
    }

    for (let depth = 0; current && depth < 10; depth += 1, current = current.parentElement) {
      const tagName = String(current.tagName || "").toLowerCase();
      if (!COLLAPSIBLE_LAYOUT_TAGS.has(tagName)) break;

      const currentIsHidden = current.getAttribute(HIDDEN_ATTRIBUTE) === "true";
      const hiddenDescendant = currentIsHidden ||
        Boolean(current.querySelector &&
          current.querySelector("[" + HIDDEN_ATTRIBUTE + "=\"true\"]"));

      if (!hiddenDescendant) {
        if (current.hasAttribute(COLLAPSED_LAYOUT_ATTRIBUTE)) {
          current.removeAttribute(COLLAPSED_LAYOUT_ATTRIBUTE);
        }
        continue;
      }

      if (!currentIsHidden && hasRenderableLayoutContent(current)) {
        if (current.hasAttribute(COLLAPSED_LAYOUT_ATTRIBUTE)) {
          current.removeAttribute(COLLAPSED_LAYOUT_ATTRIBUTE);
        }
        // Keep walking outward: an enclosing wrapper may also have
        // been collapsed while this result slot was empty. Restore every
        // ancestor that now contains the newly inserted visible content.
        continue;
      }

      if (!currentIsHidden &&
          current.getAttribute(COLLAPSED_LAYOUT_ATTRIBUTE) !== "true") {
        current.setAttribute(COLLAPSED_LAYOUT_ATTRIBUTE, "true");
      }
    }
  }

  function updateElement(element, panelCandidate = false) {
    if (!element || element.nodeType !== Node.ELEMENT_NODE) return;

    // Do not read textContent from large non-candidate page containers. Panel
    // wrappers identified by their AI heading are explicitly opted in below.
    if (!panelCandidate && typeof element.matches === "function" &&
        !element.matches(CANDIDATE_SELECTOR)) {
      if (element.hasAttribute(HIDDEN_ATTRIBUTE)) {
        element.removeAttribute(HIDDEN_ATTRIBUTE);
        collapseEmptyAiLayoutAncestors(element, true);
      }
      return;
    }

    if (matcher.shouldHideElement(element, getPageContext(), settings)) {
      if (element.getAttribute(HIDDEN_ATTRIBUTE) !== "true") {
        element.setAttribute(HIDDEN_ATTRIBUTE, "true");
      }
      collapseEmptyAiLayoutAncestors(element, true);
      return;
    }

    if (element.hasAttribute(HIDDEN_ATTRIBUTE)) {
      element.removeAttribute(HIDDEN_ATTRIBUTE);
      collapseEmptyAiLayoutAncestors(element, true);
    } else if (element.hasAttribute(COLLAPSED_LAYOUT_ATTRIBUTE)) {
      collapseEmptyAiLayoutAncestors(element, true);
    }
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
        const tagName = String(current.tagName || "").toLowerCase();
        // A recognised semantic panel is the smallest safe hiding target.
        // Do not hide a surrounding div that may also contain ordinary results.
        if ((tagName === "section" || tagName === "article" || tagName === "aside") &&
            matcher.shouldHideElement(current, getPageContext(), settings)) {
          updateElement(current, true);
          break;
        }
        if (tagName !== "div") continue;
        const panelText = (current.textContent || "").replace(/\s+/g, " ").trim();
        // Skip a wrapper that contains only the heading. Prefer the nearest
        // small container that also holds the answer, and never walk up to the
        // page-wide main/body container.
        if (panelText.length <= headingText.length + 1 || panelText.length > 15000) continue;
        updateElement(current, true);
        break;
      }
    }
  }

  let sharedShadowHideStylesheet = null;

  function installShadowRootStyles(shadowRoot) {
    const selector = '[data-hide-gemini-google-workspace="true"]';
    const rule = selector + ', [data-hide-gemini-empty-layout="true"]{display:none !important;visibility:hidden !important;}';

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
        scan(shadowRoot);
        verificationRoots.add(shadowRoot);
      }
    }
  }

  function scan(root) {
    if (!root || (root.nodeType !== Node.ELEMENT_NODE &&
        root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE)) return;
    if (root.nodeType === Node.ELEMENT_NODE &&
        (root.matches(CANDIDATE_SELECTOR) || root.hasAttribute(HIDDEN_ATTRIBUTE))) {
      updateElement(root);
    }
    if (typeof root.querySelectorAll !== "function") return;
    root.querySelectorAll(CANDIDATE_SELECTOR).forEach(updateElement);
    updateHeadingPanelContainers(root);
    observeOpenShadowRoots(root);
  }

  function rescanKnownRoots() {
    // Keep roots already observed separate from newly discovered roots: scan()
    // handles new roots immediately, so only the pre-existing roots need a
    // second pass for settings changes.
    const existingShadowRoots = Array.from(observedShadowRoots);
    scan(document.documentElement);
    for (const shadowRoot of existingShadowRoots) {
      if (!shadowRoot.host || !shadowRoot.host.isConnected) {
        observedShadowRoots.delete(shadowRoot);
        continue;
      }
      scan(shadowRoot);
    }
  }

  function nearestCandidate(element) {
    if (!element || element.nodeType !== Node.ELEMENT_NODE) return null;
    return element.closest(CANDIDATE_SELECTOR);
  }

  function nearestPanelContainer(element) {
    let current = element && element.nodeType === Node.ELEMENT_NODE
      ? element
      : element && element.parentElement;
    const headingSelector = "h1, h2, h3, h4, [role='heading']";
    for (let depth = 0; current && depth < 4; depth += 1, current = current.parentElement) {
      const tagName = String(current.tagName || "").toLowerCase();
      if (tagName !== "div" && tagName !== "section" &&
          tagName !== "article" && tagName !== "aside") continue;
      const heading = current.querySelector(headingSelector);
      if (heading && matcher.shouldHideElement(current, getPageContext(), settings)) return current;
    }
    return null;
  }

  function scheduleScans(roots) {
    for (const root of roots) {
      if (root && (root.nodeType === Node.ELEMENT_NODE ||
          root.nodeType === Node.DOCUMENT_FRAGMENT_NODE)) {
        pendingScanRoots.add(root);
      }
    }
    if (!pendingScanRoots.size || scanFrame) return;

    scanFrame = requestAnimationFrame(() => {
      scanFrame = 0;
      const rootsToScan = Array.from(pendingScanRoots);
      pendingScanRoots.clear();
      const minimalRoots = rootsToScan.filter((root) =>
        !rootsToScan.some((other) => other !== root &&
          typeof other.contains === "function" && other.contains(root))
      );
      for (const root of minimalRoots) scan(root);
      scheduleRecoveryVerification(minimalRoots);
    });
  }

  function isActuallyHidden(element) {
    if (!element || !element.isConnected) return true;
    if (element.getAttribute(HIDDEN_ATTRIBUTE) !== "true") return false;
    if (typeof globalThis.getComputedStyle !== "function") return true;
    const style = globalThis.getComputedStyle(element);
    return style.display === "none" || style.visibility === "hidden" ||
      (typeof element.getClientRects === "function" && element.getClientRects().length === 0);
  }

  function isWholePageActuallyHidden() {
    const children = document.body ? Array.from(document.body.children) : [];
    if (children.length === 0 || typeof globalThis.getComputedStyle !== "function") return false;
    return children.every((element) => {
      const style = globalThis.getComputedStyle(element);
      return style.visibility === "hidden" || style.display === "none" ||
        (typeof element.getClientRects === "function" && element.getClientRects().length === 0);
    });
  }

  function hasUnhiddenMatches(root) {
    if (!root || typeof root.querySelectorAll !== "function") return false;
    const candidates = new Set();
    if (root.nodeType === Node.ELEMENT_NODE && root.matches(CANDIDATE_SELECTOR)) {
      candidates.add(root);
    }
    root.querySelectorAll(CANDIDATE_SELECTOR).forEach((element) => candidates.add(element));

    const headings = [];
    if (root.nodeType === Node.ELEMENT_NODE && root.matches("h1, h2, h3, h4, [role='heading']")) {
      headings.push(root);
    }
    root.querySelectorAll("h1, h2, h3, h4, [role='heading']").forEach((heading) => headings.push(heading));
    for (const heading of headings) {
      const headingText = (heading.textContent || "").replace(/\s+/g, " ").trim();
      if (!headingText) continue;
      let current = heading.parentElement;
      for (let depth = 0; current && depth < 4; depth += 1, current = current.parentElement) {
        const tagName = String(current.tagName || "").toLowerCase();
        // Match updateHeadingPanelContainers: a recognised semantic panel is
        // the leaf target, not the wider results container around it.
        if ((tagName === "section" || tagName === "article" || tagName === "aside") &&
            matcher.shouldHideElement(current, getPageContext(), settings)) {
          candidates.add(current);
          break;
        }
        if (tagName !== "div") continue;
        const panelText = (current.textContent || "").replace(/\s+/g, " ").trim();
        // Match updateHeadingPanelContainers exactly: do not treat a wrapper
        // containing only a heading as an unresolved AI panel.
        if (panelText.length <= headingText.length + 1 || panelText.length > 15000) continue;
        candidates.add(current);
        break;
      }
    }

    for (const element of candidates) {
      if (matcher.shouldHideElement(element, getPageContext(), settings) &&
          !isActuallyHidden(element)) return true;
    }
    return false;
  }

  function cancelRecoveryForInteraction() {
    userHasInteracted = true;
    if (recoveryTimer) clearTimeout(recoveryTimer);
    recoveryTimer = null;
    verificationRoots.clear();
  }

  function verifyAndRecover() {
    if (recoveryRequested || userHasInteracted) return;
    if (!settingsReady) {
      recoveryTimer = setTimeout(() => {
        recoveryTimer = null;
        verifyAndRecover();
      }, 120);
      return;
    }

    const rootsToCheck = Array.from(verificationRoots);
    verificationRoots.clear();
    if (rootsToCheck.length === 0) return;

    const wholePageNeedsHiding = rootsToCheck.includes(document.documentElement) &&
      typeof matcher.shouldHidePage === "function" &&
      matcher.shouldHidePage(getPageContext(), settings);
    const unresolved = (wholePageNeedsHiding &&
      (document.documentElement.getAttribute(HIDDEN_PAGE_ATTRIBUTE) !== "true" ||
        !isWholePageActuallyHidden())) ||
      rootsToCheck.some((root) => {
        if (root === document.documentElement) return hasUnhiddenMatches(root);
        if (root.nodeType === Node.DOCUMENT_FRAGMENT_NODE && root.host &&
            !root.host.isConnected) return false;
        return hasUnhiddenMatches(root);
      });

    if (!unresolved) return;

    const remaining = MAX_LIVE_HIDE_WINDOW_MS - (Date.now() - recoveryWindowStartedAt);
    if (remaining > 0) {
      for (const root of rootsToCheck) verificationRoots.add(root);
      recoveryTimer = setTimeout(() => {
        recoveryTimer = null;
        verifyAndRecover();
      }, remaining);
      return;
    }

    recoveryRequested = true;
    if (globalThis.chrome && chrome.runtime && typeof chrome.runtime.sendMessage === "function") {
      chrome.runtime.sendMessage({ type: "AI_FEATURE_HIDER_RELOAD_FALLBACK" }, () => {
        // The tab may be reloading or the extension context may be closing.
        // Runtime errors are intentionally ignored; live observation stays active.
      });
    }
  }

  function scheduleRecoveryVerification(roots = [document.documentElement]) {
    for (const root of roots) {
      if (root && (root.nodeType === Node.ELEMENT_NODE ||
          root.nodeType === Node.DOCUMENT_FRAGMENT_NODE)) {
        verificationRoots.add(root);
      }
    }
    if (recoveryRequested || userHasInteracted || recoveryTimer) return;
    recoveryWindowStartedAt = Date.now();
    recoveryTimer = setTimeout(() => {
      recoveryTimer = null;
      verifyAndRecover();
    }, 300);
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
      settingsReady = true;
      updatePageVisibility();
      if (redirectAiModePage()) return;
      rescanKnownRoots();
      return;
    }
    storageSelection.area.get('hideGeminiSettings', (stored) => {
      if (chrome.runtime && chrome.runtime.lastError) {
        settingsReady = true;
        updatePageVisibility();
        if (redirectAiModePage()) return;
        rescanKnownRoots();
        return;
      }
      settings = globalThis.HideGeminiStorage.mergeSettings(stored && stored.hideGeminiSettings, {
        globalGemini: true,
        services: {},
        searchMode: "normal",
        features: { searchTryOn: true }
      });
      settingsReady = true;
      updatePageVisibility();
      if (redirectAiModePage()) return;
      rescanKnownRoots();
    });
  }
  if (storageSelection && globalThis.chrome && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== storageSelection.name || !changes.hideGeminiSettings) return;
      settings = globalThis.HideGeminiStorage.mergeSettings(changes.hideGeminiSettings.newValue, {
        globalGemini: true,
        services: {},
        searchMode: "normal",
        features: { searchTryOn: true }
      });
      updatePageVisibility();
      rescanKnownRoots();
      scheduleRecoveryVerification([
        document.documentElement,
        ...Array.from(observedShadowRoots)
      ]);
    });
  }

  function refreshForRouteChange() {
    const context = getPageContext();
    const pageKey = context.hostname + context.pathname;
    if (pageKey === lastPageKey) return;
    lastPageKey = pageKey;
    recoveryWindowStartedAt = Date.now();
    if (recoveryTimer) clearTimeout(recoveryTimer);
    recoveryTimer = null;
    verificationRoots.clear();
    updatePageVisibility();
    rescanKnownRoots();
    scheduleRecoveryVerification([
      document.documentElement,
      ...Array.from(observedShadowRoots)
    ]);
  }

  lastPageKey = getPageContext().hostname + getPageContext().pathname;
  globalThis.addEventListener("popstate", refreshForRouteChange);
  globalThis.addEventListener("hashchange", refreshForRouteChange);
  globalThis.addEventListener("pageshow", refreshForRouteChange);

  observer = new MutationObserver((records) => {
    refreshForRouteChange();
    const rootsToScan = new Set();
    const layoutRootsToRefresh = new Set();

    for (const record of records) {
      const affectedElement = record.target && record.target.nodeType === Node.ELEMENT_NODE
        ? record.target
        : record.target && record.target.parentElement;
      if (affectedElement) layoutRootsToRefresh.add(affectedElement);
      if (record.type === "childList") {
        // A label can be replaced by setting textContent, so resolve ARIA
        // references in the same document or Shadow DOM root.
        addLabelledCandidates(record.target, rootsToScan);
        for (const addedNode of record.addedNodes) {
          if (addedNode.nodeType === Node.ELEMENT_NODE) {
            rootsToScan.add(addedNode);
            addLabelledCandidates(addedNode, rootsToScan);
          }
        }
        const parent = nearestCandidate(record.target.nodeType === Node.ELEMENT_NODE
          ? record.target
          : record.target.parentElement) ||
          nearestPanelContainer(record.target);
        if (parent) rootsToScan.add(parent);
      } else if (record.type === "attributes") {
        addLabelledCandidates(record.target, rootsToScan);
        const candidate = nearestCandidate(record.target);
        if (candidate) rootsToScan.add(candidate);
      } else if (record.type === "characterData") {
        const parent = nearestCandidate(record.target.parentElement) ||
          nearestPanelContainer(record.target.parentElement);
        if (parent) rootsToScan.add(parent);
        addLabelledCandidates(record.target, rootsToScan);
      }
    }

    for (const root of layoutRootsToRefresh) collapseEmptyAiLayoutAncestors(root, true);
    scheduleScans(rootsToScan);
  });

  observer.observe(document.documentElement, OBSERVER_OPTIONS);

  // Hide labelled AI controls immediately, before the asynchronous storage read.
  // Saved preferences then restore only the features the user has chosen to show.
  updatePageVisibility();
  rescanKnownRoots();
  loadSettings();

  // Never interrupt someone who has started interacting with the page. When
  // the page is still idle, verification gets a short live-first window before
  // the extension worker may perform one guarded recovery reload.
  for (const eventName of ["pointerdown", "keydown", "beforeinput", "input", "change", "submit"]) {
    document.addEventListener(eventName, cancelRecoveryForInteraction, {
      capture: true,
      once: true
    });
  }
  scheduleRecoveryVerification([
    document.documentElement,
    ...Array.from(observedShadowRoots)
  ]);
})();
