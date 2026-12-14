"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

function extensionIdFromUnpackedPath(extensionPath) {
  const hash = crypto.createHash("sha256").update(extensionPath).digest("hex").slice(0, 32);
  return hash.replace(/[0-9a-f]/g, (digit) =>
    String.fromCharCode("a".charCodeAt(0) + Number.parseInt(digit, 16))
  );
}

test("derives unpacked extension IDs using Chromium's Linux path-hash algorithm", () => {
  assert.equal(
    extensionIdFromUnpackedPath("/path/to/file.ext"),
    "lnkgfdknojmdambfcanadbhmfjfljobb"
  );
});

test("loads the extension in the selected Chromium-based browser and verifies live feature and service switches", {
  skip: process.env.RUN_BROWSER_E2E !== "1" || process.env.BROWSER_ID === "vivaldi",
  timeout: 120000
}, async () => {
  const { chromium } = require("playwright");
  const extensionPath = path.resolve(process.env.EXTENSION_PATH || path.resolve(__dirname, ".."));
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "hide-gemini-browser-"));
  const executablePath = process.env.BROWSER_EXECUTABLE_PATH || undefined;
  const browserLabel = process.env.BROWSER_LABEL || (executablePath ? path.basename(executablePath) : "Playwright Chromium");
  let context;

  try {
    const diagnostic = (message) => {
      process.stderr.write("[browser-test] " + browserLabel + ": " + message + "\n");
    };
    diagnostic("launching persistent browser context; executable=" + (executablePath || "Playwright Chromium"));
    context = await chromium.launchPersistentContext(userDataDir, {
      timeout: 30000,
      ...(executablePath ? { executablePath } : { channel: "chromium" }),
      headless: process.env.BROWSER_HEADLESS !== "0",
      ignoreDefaultArgs: ["--disable-extensions"],
      args: [
        "--no-sandbox",
        "--disable-dev-shm-usage",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-extensions-except=" + extensionPath,
        "--load-extension=" + extensionPath
      ]
    });
    diagnostic("browser context launched");
    const browser = context.browser();
    diagnostic("browser version " + (browser ? browser.version() : "version unavailable"));

    const extensionId = extensionIdFromUnpackedPath(extensionPath);
    console.log("[browser-test] extension-id=" + extensionId + " path=" + extensionPath);
    diagnostic("creating popup test page");
    const popup = await context.newPage();
    assert.ok(popup, "The browser did not provide an extension test tab.");
    diagnostic("popup test page created; current URL=" + popup.url());
    if (!popup.url().endsWith("/popup.html")) {
      diagnostic("opening extension popup page");
      await popup.goto("chrome-extension://" + extensionId + "/popup.html", { waitUntil: "domcontentloaded", timeout: 15000 });
    }
    diagnostic("popup page loaded; URL=" + popup.url());
    try {
      diagnostic("waiting for static popup master control");
      await popup.locator("#master").waitFor({ state: "attached", timeout: 15000 });
      diagnostic("master control attached");
    } catch (error) {
      const state = await popup.locator("body").innerText().catch(() => "no readable popup body");
      throw new Error("Extension popup did not load. url=" + popup.url() + " body=" + state, { cause: error });
    }
    console.log("[browser-test] popup-ready");
    // Wait for asynchronous settings rendering, then verify the whole popup document scrolls.
    diagnostic("waiting for stored settings and whole-popup scrolling");
    await popup.waitForFunction(() => {
      const page = document.scrollingElement;
      return document.querySelectorAll("#services input[id^=service-]").length === 48 &&
        document.querySelectorAll("#services input[id^=feature-]").length === 89 &&
        document.querySelectorAll("#services input[id^=category-hide-all-]").length === 13 &&
        page && page.clientHeight > 0 && page.scrollHeight > page.clientHeight;
    }, null, { timeout: 15000 });
    diagnostic("popup rendered all switches and a whole-page scrollbar");
    const popupLayout = await popup.evaluate(() => {
      const body = document.body;
      const page = document.scrollingElement;
      const settings = document.querySelector(".settings-scroll");
      return {
        width: Math.round(body.getBoundingClientRect().width),
        height: Math.round(body.getBoundingClientRect().height),
        overflowY: getComputedStyle(document.documentElement).overflowY,
        pageScrollable: page.scrollHeight > page.clientHeight,
        settingsOverflowY: getComputedStyle(settings).overflowY,
        settingsOwnsScrollbar: settings.scrollHeight > settings.clientHeight
      };
    });
    assert.equal(popupLayout.width, 400, "Toolbar popup should be wide enough for readable labels and controls.");
    assert.equal(popupLayout.height, 600, "Toolbar popup should stay within the standard compact height.");
    assert.equal(popupLayout.overflowY, "auto", "The whole toolbar popup should scroll vertically.");
    assert.equal(popupLayout.pageScrollable, true, "The complete popup page should contain the scrollbar.");
    assert.equal(popupLayout.settingsOverflowY, "visible", "Settings must flow naturally inside the page, not be trapped in a nested scroll region.");
    assert.equal(popupLayout.settingsOwnsScrollbar, false, "The settings list must not have a separate clipped scrollbar.");
    const popupScrollProof = await popup.evaluate(() => {
      const page = document.scrollingElement;
      page.scrollTop = page.scrollHeight;
      const reachedBottom = page.scrollTop > 0 &&
        page.scrollTop + page.clientHeight >= page.scrollHeight - 1;
      page.scrollTop = 0;
      return { reachedBottom, returnedToTop: page.scrollTop === 0 };
    });
    assert.equal(popupScrollProof.reachedBottom, true, "The popup must scroll all the way to its last setting.");
    assert.equal(popupScrollProof.returnedToTop, true, "The popup must scroll all the way back to the heading.");
    const serviceLabelSize = await popup.locator(".service .feature-copy label").first()
      .evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));
    assert.ok(serviceLabelSize >= 14, "Service labels should be comfortably readable.");
    const popupDescriptions = await popup.locator(".service small").evaluateAll((elements) =>
      elements.map((element) => getComputedStyle(element).display)
    );
    assert.ok(popupDescriptions.length > 0, "Service and feature descriptions should remain available in the page markup.");
    assert.ok(popupDescriptions.every((display) => display === "block"), "The readable toolbar popup should show useful service descriptions.");
    const popupDescriptionSize = await popup.locator(".service small").first().evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));
    assert.ok(popupDescriptionSize >= 11, "Service descriptions should remain comfortably readable.");

    diagnostic("waiting for local service icons to finish loading");
    await popup.waitForFunction(() => {
      const images = [...document.querySelectorAll("#services img.service-icon")];
      return images.length === 49 && images.every((image) => image.complete && image.naturalWidth > 0);
    }, null, { timeout: 15000 });
    diagnostic("all local service icons loaded");
    const serviceIconState = await popup.locator("#services img.service-icon").evaluateAll((images) => ({
      total: images.length,
      allDecorative: images.every((image) => image.getAttribute("aria-hidden") === "true" && image.alt === ""),
      localImages: images.every((image) => new URL(image.src).pathname.includes("/assets/service-icons/")),
      allLoaded: images.every((image) => image.complete && image.naturalWidth > 0)
    }));
    assert.equal(serviceIconState.total, 49, "Every service and shared Workspace controls should display an image.");
    assert.equal(serviceIconState.allDecorative, true, "Images should be decorative because service names are already visible.");
    assert.equal(serviceIconState.localImages, true, "Every product image should load from the extension package, not a remote host.");
    assert.equal(serviceIconState.allLoaded, true, "Every SVG and PNG image must load successfully.");
    assert.equal(await popup.locator("#services .service-icon-fallback").count(), 0, "No service should be left with a text badge.");
    assert.equal(await popup.evaluate(() => chrome.runtime.id), extensionId);
    assert.equal(await popup.locator("#services input[id^=\"service-\"]").count(), 48);
    assert.equal(await popup.locator("#services .product-service img.service-icon").count(), 49, "Every Google product or service should have its own local icon.");
    const popupFeatureIds = await popup.locator("#services input[id^=\"feature-\"]").evaluateAll((elements) =>
      elements.map((element) => element.id)
    );
    assert.equal(
      popupFeatureIds.length,
      89,
      "Unexpected popup feature controls: " + JSON.stringify(popupFeatureIds)
    );
    const groupToggles = popup.locator(".product-options-toggle");
    assert.equal(await groupToggles.count(), 49, "The shared controls and all 48 products/services should have their own dropdown.");
    assert.equal(await popup.locator("#product-shared img.service-icon").count(), 1);
    assert.ok(await groupToggles.first().getAttribute("aria-controls"));
    const firstPopupGroup = groupToggles.first();
    const firstPopupGroupId = await firstPopupGroup.getAttribute("id");
    assert.ok(firstPopupGroupId);
    const firstPopupContent = popup.locator("#" + await firstPopupGroup.getAttribute("aria-controls"));
    assert.equal(await firstPopupContent.getAttribute("role"), "group");
    assert.equal(await firstPopupContent.getAttribute("aria-labelledby"), firstPopupGroupId);
    assert.equal(await firstPopupGroup.getAttribute("aria-expanded"), "false", "Product option groups should start closed.");
    const initialPopupGroups = await groupToggles.evaluateAll((headings) => headings.every((heading) => {
      const content = document.getElementById(heading.getAttribute("aria-controls"));
      return heading.getAttribute("aria-expanded") === "false" && content && content.hidden;
    }));
    assert.equal(initialPopupGroups, true, "Every individual options group should start collapsed.");
    assert.equal(await popup.locator('#services input[id^="feature-"]').count(), 89);
    await firstPopupGroup.press("Enter");
    assert.equal(await firstPopupGroup.getAttribute("aria-expanded"), "true");
    await firstPopupGroup.press("Space");
    assert.equal(await firstPopupGroup.getAttribute("aria-expanded"), "false");
    await firstPopupGroup.click();
    const secondPopupGroup = groupToggles.nth(1);
    await secondPopupGroup.click();
    assert.equal(await firstPopupGroup.getAttribute("aria-expanded"), "false");
    assert.equal(await secondPopupGroup.getAttribute("aria-expanded"), "true",
      "Only the product clicked most recently should remain open.");

    // Recreate the toolbar popup document to verify the open state is saved.
    await popup.goto("about:blank");
    await popup.goto("chrome-extension://" + extensionId + "/popup.html", { waitUntil: "domcontentloaded" });
    await popup.waitForFunction(() => document.querySelectorAll("#services input[id^=service-]").length === 48);
    const reopenedGroups = popup.locator(".product-options-toggle");
    assert.equal(await reopenedGroups.nth(0).getAttribute("aria-expanded"), "false");
    assert.equal(await reopenedGroups.nth(1).getAttribute("aria-expanded"), "true");
    await popup.waitForFunction(() => new Promise((resolve) => chrome.storage.local.get("aiFeatureHiderUiState", (stored) =>
      resolve(stored.aiFeatureHiderUiState && stored.aiFeatureHiderUiState.openProductId === "search")
    )));
    await reopenedGroups.nth(1).click();
    await popup.waitForFunction(() => new Promise((resolve) => chrome.storage.local.get("aiFeatureHiderUiState", (stored) =>
      resolve(stored.aiFeatureHiderUiState && stored.aiFeatureHiderUiState.openProductId === null)
    )));
    await popup.goto("about:blank");
    await popup.goto("chrome-extension://" + extensionId + "/popup.html", { waitUntil: "domcontentloaded" });
    await popup.waitForFunction(() => document.querySelectorAll("#services input[id^=service-]").length === 48);
    assert.equal(await popup.locator(".product-options-toggle").nth(0).getAttribute("aria-expanded"), "false");
    assert.equal(await popup.locator(".product-options-toggle").nth(1).getAttribute("aria-expanded"), "false",
      "A dropdown closed by the user must remain closed after reopening the popup.");
    assert.equal(await popup.locator('#services input[id^="feature-"]').count(), 89);

    // Category-level, product-level and individual controls must stay in sync.
    // Search and Shopping form one category containing two products.
    const searchShoppingHideAll = popup.locator("#category-hide-all-search-shopping");
    assert.equal(await searchShoppingHideAll.count(), 1, "The Search and Shopping category needs one Hide all switch.");
    assert.equal(await searchShoppingHideAll.isChecked(), true, "All AI features start hidden.");
    await searchShoppingHideAll.uncheck();
    const searchAndShoppingFeatureIds = [
      "overview", "aimode", "searchPersonal", "searchTryOn", "shoppingTryOn"
    ];
    await popup.waitForFunction((ids) => ids.every((id) => document.querySelector("#feature-" + id)?.checked === false), searchAndShoppingFeatureIds);
    assert.equal(await popup.locator("#service-search").isChecked(), false);
    assert.equal(await popup.locator("#service-shopping").isChecked(), false);

    // An individual feature can be enabled without enabling its siblings.
    await popup.locator("#product-search .product-options-toggle").click();
    await popup.locator("#feature-overview").check();
    await popup.waitForFunction(() =>
      document.querySelector("#category-hide-all-search-shopping")?.indeterminate === true &&
      document.querySelector("#service-search")?.indeterminate === true &&
      document.querySelector("#service-shopping")?.checked === false
    );
    assert.equal(await popup.locator("#feature-aimode").isChecked(), false);
    assert.equal(await popup.locator("#feature-shoppingTryOn").isChecked(), false);

    // Turning the category back on hides every feature in every product again.
    await searchShoppingHideAll.check();
    await popup.waitForFunction((ids) => ids.every((id) => document.querySelector("#feature-" + id)?.checked === true), searchAndShoppingFeatureIds);
    assert.equal(await popup.locator("#service-search").isChecked(), true);
    assert.equal(await popup.locator("#service-shopping").isChecked(), true);
    assert.equal(await searchShoppingHideAll.isChecked(), true);
    assert.equal(await searchShoppingHideAll.evaluate((input) => input.indeterminate), false);

    // Turning the category off again restores all category AI features.
    await searchShoppingHideAll.uncheck();
    await popup.waitForFunction((ids) => ids.every((id) => document.querySelector("#feature-" + id)?.checked === false), searchAndShoppingFeatureIds);
    assert.equal(await popup.locator("#service-search").isChecked(), false);
    assert.equal(await popup.locator("#service-shopping").isChecked(), false);

    // Product-level Hide all still controls just its own product.
    await popup.locator("#service-search").check();
    await popup.waitForFunction(() =>
      ["overview", "aimode", "searchPersonal", "searchTryOn"].every((id) => document.querySelector("#feature-" + id)?.checked === true) &&
      document.querySelector("#feature-shoppingTryOn")?.checked === false &&
      document.querySelector("#category-hide-all-search-shopping")?.indeterminate === true
    );
    await popup.locator("#service-search").uncheck();
    await popup.waitForFunction((ids) => ids.every((id) => document.querySelector("#feature-" + id)?.checked === false), searchAndShoppingFeatureIds);

    // Exercise Google Search independently from Gmail and verify the AI answer's
    // empty fixed-height slot is removed without hiding the first organic result.
    await popup.locator("#service-search").check();
    await popup.waitForFunction(() => new Promise((resolve) => {
      chrome.storage.sync.get("hideGeminiSettings", (stored) => {
        const saved = stored && stored.hideGeminiSettings;
        resolve(Boolean(saved && saved.services && saved.services.search === true &&
          saved.features && saved.features.overview === true));
      });
    }), { timeout: 10000 });
    const googleSearchFixtureHtml =
      "<!doctype html><html lang=\"en\"><head><title>Local Google Search fixture</title></head><body>" +
      "<header id=\"search-header\">Search results</header>" +
      "<nav id=\"search-tabs\"><a id=\"ai-mode-tab\" href=\"/ai?q=example\">Mode IA</a><a id=\"ai-mode-udm-tab\" href=\"/search?q=example&amp;udm=50\">Mode IA</a><a id=\"images-tab\" href=\"/search?tbm=isch\">Images</a></nav>" +
      "<main id=\"rso\">" +
      "<div id=\"search-ai-slot\" class=\"MjjYud\" style=\"min-height:360px;height:360px;padding:24px;background:#eee\">" +
      "<div class=\"AI-overview-shell\"><section id=\"google-ai-overview\"><h2>AI Overview</h2><p>AI-generated answer.</p></section>" +
      "<div aria-hidden=\"true\" class=\"ai-placeholder\" style=\"height:280px\">&#8203;</div></div></div>" +
      "<div id=\"ai-organized-slot\" style=\"min-height:260px;height:260px;padding:16px;background:#eee\"><section id=\"ai-organized-results\" role=\"region\"><h2>Organized with AI</h2><p>AI-generated topic groups for this search.</p></section></div>" +
      "<section id=\"people-also-ask\" role=\"region\"><h2>People also ask</h2><p>How does this work?</p></section>" +
      "<section id=\"normal-video-result\" role=\"region\"><h2>Videos</h2><p>Ordinary video result.</p></section>" +
      "<section id=\"sponsored-result\" role=\"region\"><h2>Sponsored</h2><p>Ordinary sponsored listing.</p></section>" +
      "<div id=\"first-organic-result\" class=\"MjjYud\"><h3>Mercedes-Benz history</h3><p>Ordinary search result.</p></div>" +
      "<div id=\"mid-ai-slot\" style=\"min-height:260px;height:260px;padding:16px;background:#eee\"><section id=\"mid-ai-overview\" role=\"region\"><h2>AI Overview</h2><p>A second AI-generated overview inserted below an ordinary result.</p></section></div>" +
      "<div id=\"second-organic-result\" class=\"MjjYud\"><h3>Mercedes-Benz founders</h3><p>Another ordinary search result that must remain visible.</p></div>" +
      "<section id=\"ai-mode-reply\" role=\"region\"><h2>AI Mode reply for this search</h2><p>A generated conversational answer.</p></section>" +
      "</main></body></html>";
    let googleSearchFixtureServed = false;
    const googleSearch = await context.newPage();
    await googleSearch.route("**/*", async (route) => {
      const requestUrl = new URL(route.request().url());
      if (requestUrl.hostname === "www.google.com" && requestUrl.pathname === "/search") {
        googleSearchFixtureServed = true;
        await route.fulfill({ status: 200, contentType: "text/html", body: googleSearchFixtureHtml });
        return;
      }
      await route.continue();
    });
    await googleSearch.goto("https://www.google.com/search?q=who+created+Mercedes", { waitUntil: "domcontentloaded", timeout: 15000 });
    assert.equal(googleSearchFixtureServed, true,
      "The Google Search fixture must be served before testing the injected content script.");
    const isOpera = process.env.BROWSER_ID === "opera-one" || process.env.BROWSER_ID === "opera-gx";
    const searchOverviewWasHidden = await googleSearch.waitForFunction(() =>
      document.querySelector("#google-ai-overview")?.getAttribute("data-hide-gemini-google-workspace") === "true",
      null,
      { timeout: isOpera ? 1800 : 12000 }
    ).then(() => true).catch(() => false);

    if (isOpera && !searchOverviewWasHidden) {
      // Opera applies a separate browser-owned privacy guard to built-in search
      // results. Its clean CI profile leaves "Allow access to search page results"
      // disabled, so a content script is intentionally not injected on this page.
      // Do not request broader host permissions or weaken the extension's scope.
      diagnostic("Opera blocked Search content-script injection because its browser-level 'Allow access to search page results' option is off; Search layout assertions are covered in Chrome, Edge, Brave and Vivaldi. Enable that Opera Details option to use AI Feature Hider on Search pages.");
    } else {
      assert.equal(searchOverviewWasHidden, true,
        "The AI Overview content script should hide the Search panel when the browser permits search-page extension access.");
      assert.equal(await googleSearch.locator("#google-ai-overview").isVisible(), false);
      const emptySearchSlot = await googleSearch.locator("#search-ai-slot").evaluate((element) => ({
        display: getComputedStyle(element).display,
        height: element.getBoundingClientRect().height
      }));
      assert.equal(emptySearchSlot.display, "none",
        "The empty Google Search AI Overview slot must be removed from the layout.");
      assert.equal(emptySearchSlot.height, 0,
        "Google Search must not retain a blank grey gap where the AI Overview used to sit.");
      assert.equal(await googleSearch.locator("#ai-mode-tab").isVisible(), false,
        "The AI Mode Search tab must be hidden.");
      assert.equal(await googleSearch.locator("#ai-mode-udm-tab").isVisible(), false,
        "An AI Mode tab must also be hidden when its URL identifies it but its label is translated.");
      assert.equal(await googleSearch.locator("#ai-organized-results").isVisible(), false,
        "Google's newer AI-organized result section must be hidden.");
      assert.equal(await googleSearch.locator("#mid-ai-overview").isVisible(), false,
        "A second AI Overview appearing below the first organic result must also be hidden.");
      assert.equal(await googleSearch.locator("#mid-ai-slot").evaluate((element) => getComputedStyle(element).display), "none",
        "The mid-page AI Overview's empty slot must be collapsed.");
      assert.equal(await googleSearch.locator("#second-organic-result").isVisible(), true,
        "An ordinary result following a mid-page AI Overview must stay visible.");
      assert.equal(await googleSearch.locator("#ai-mode-reply").isVisible(), false,
        "An AI Mode reply panel must also be hidden on the normal Search page.");
      const emptyOrganizedSlot = await googleSearch.locator("#ai-organized-slot").evaluate((element) => ({
        display: getComputedStyle(element).display,
        height: element.getBoundingClientRect().height
      }));
      assert.equal(emptyOrganizedSlot.display, "none",
        "The empty AI-organized results slot must be removed from the layout.");
      assert.equal(emptyOrganizedSlot.height, 0,
        "AI-organized content must not leave a blank gap in Google Search.");
      for (const selector of ["#images-tab", "#people-also-ask", "#normal-video-result", "#sponsored-result", "#first-organic-result", "#second-organic-result"]) {
        assert.equal(await googleSearch.locator(selector).isVisible(), true,
          "Ordinary Google Search content must remain visible: " + selector);
      }

      // Google may insert a fresh AI result after the initial page scan.
      await googleSearch.locator("#rso").evaluate((root) => {
        const wrapper = document.createElement("div");
        wrapper.id = "late-ai-overview-slot";
        wrapper.style.height = "180px";
        wrapper.innerHTML = "<section id='late-ai-overview' role='region'><h2>AI Overview</h2><p>Late generated answer.</p></section>";
        root.insertBefore(wrapper, document.querySelector("#first-organic-result"));
      });
      await googleSearch.waitForFunction(() =>
        document.querySelector("#late-ai-overview")?.getAttribute("data-hide-gemini-google-workspace") === "true"
      );
      assert.equal(await googleSearch.locator("#late-ai-overview-slot").evaluate((element) => getComputedStyle(element).display), "none",
        "Dynamically inserted AI Overviews must be hidden and their empty slot collapsed.");
      assert.equal(await googleSearch.locator("#first-organic-result").isVisible(), true,
        "Dynamic AI removal must not hide the organic result that follows it.");
    }
    await googleSearch.close();

    if (!isOpera) {
      // Direct visits to AI Mode must return to the ordinary Search results page
      // when the user has chosen to hide AI Mode.
      const aiModeRoutePage = await context.newPage();
      let aiModeRouteFixtureServed = false;
      await aiModeRoutePage.route("**/*", async (route) => {
        const requestUrl = new URL(route.request().url());
        if (requestUrl.hostname === "www.google.com" &&
            (requestUrl.pathname === "/search" || requestUrl.pathname === "/ai")) {
          aiModeRouteFixtureServed = true;
          await route.fulfill({ status: 200, contentType: "text/html", body: googleSearchFixtureHtml });
          return;
        }
        await route.continue();
      });

      for (const routeUrl of [
        "https://www.google.com/search?q=how+engines+work&udm=50",
        "https://www.google.com/ai?q=how+engines+work"
      ]) {
        aiModeRouteFixtureServed = false;
        await aiModeRoutePage.goto(routeUrl, { waitUntil: "domcontentloaded", timeout: 15000 });
        assert.equal(aiModeRouteFixtureServed, true,
          "The direct AI Mode route fixture must be served before checking the fallback.");
        await aiModeRoutePage.waitForFunction(() => {
          const url = new URL(location.href);
          return url.pathname === "/search" &&
            url.searchParams.get("q") === "how engines work" &&
            !url.searchParams.has("udm");
        }, null, { timeout: 12000 });
        const finalSearchUrl = new URL(aiModeRoutePage.url());
        assert.equal(finalSearchUrl.pathname, "/search");
        assert.equal(finalSearchUrl.searchParams.get("q"), "how engines work");
        assert.equal(finalSearchUrl.searchParams.has("udm"), false,
          "The AI Mode selector must be removed while preserving the original query.");
      }
      await aiModeRoutePage.close();
    }

    await context.route("https://mail.google.com/**", (route) => route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<!doctype html><html lang=\"en\"><head><title>Local Gmail fixture</title></head><body>" +
        "<button id=\"help-me-write\" aria-label=\"Help me write\">Help me write</button>" +
        "<button id=\"describe-change\" aria-label=\"Describe your change\">Describe your change</button>" +
        "<button id=\"icon-ai\" title=\"Ask Gemini\"></button>" +
        "<button id=\"ordinary-tooltip\" title=\"Gemini\">Save</button>" +
        "<span id=\"ai-feature-name\">AI-powered helper</span>" +
        "<button id=\"aria-labelled-ai\" aria-labelledby=\"ai-feature-name\"></button>" +
        "<div id=\"ai-layout-shell\" style=\"height:360px;min-height:360px;padding:24px\"><div id=\"ai-layout-slot\"><section id=\"ai-overview\"><h2>AI Overview</h2><p>Generated search answer.</p></section></div></div>" +
        "<div id=\"mixed-research-shell\"><section id=\"mixed-ai-overview\"><h2>AI Overview</h2><p>Generated answer.</p></section><p id=\"research-neighbour\">Ordinary research result must remain visible.</p></div>" +
        "<div id=\"generic-ai-overview\"><div><h2>AI Overview</h2></div><p>Generated answer in a generic container.</p></div>" +
        "<div id=\"short-ai-overview\"><h2>AI Overview</h2><p>Yes.</p></div>" +
        "<div id=\"ai-inbox-suggestions\"><h2>Suggested to-dos</h2><p>Tasks suggested from recent messages.</p></div>" +
        "<section id=\"gemini-news\"><h2>Gemini news</h2><p>Ordinary article content.</p></section>" +
        "<button id=\"dynamic-control\">Save</button>" +
        "<button id=\"normal-reply\">Reply</button></body></html>"
    }));
    const gmail = await context.newPage();
    console.log("[browser-test] opening-gmail-fixture");
    await gmail.goto("https://mail.google.com/", { waitUntil: "domcontentloaded", timeout: 15000 });
    const aiControl = gmail.locator("#help-me-write");
    const describeChangeControl = gmail.locator("#describe-change");
    const normalControl = gmail.locator("#normal-reply");

    await gmail.waitForFunction(() => {
      const control = document.querySelector("#help-me-write");
      const describeChange = document.querySelector("#describe-change");
      return control?.getAttribute("data-hide-gemini-google-workspace") === "true" &&
        describeChange?.getAttribute("data-hide-gemini-google-workspace") === "true";
    });
    assert.equal(await aiControl.isVisible(), false);
    assert.equal(await describeChangeControl.isVisible(), false);
    assert.equal(await normalControl.isVisible(), true);
    const emptyAiLayout = await gmail.locator("#ai-layout-shell").evaluate((element) => ({
      display: getComputedStyle(element).display,
      height: element.getBoundingClientRect().height
    }));
    assert.equal(emptyAiLayout.display, "none",
      "The empty fixed-height Google layout shell around a hidden AI Overview must collapse.");
    assert.equal(emptyAiLayout.height, 0,
      "Hiding the AI panel must remove its reserved blank space rather than leave a large gap.");
    assert.equal(await gmail.locator("#mixed-ai-overview").isVisible(), false,
      "The AI card should be hidden inside a results container.");
    assert.equal(await gmail.locator("#mixed-research-shell").isVisible(), true,
      "The containing research-results layout must remain visible when it still has useful content.");
    assert.equal(await gmail.locator("#research-neighbour").isVisible(), true,
      "Ordinary neighbouring research content must not be removed with the AI card.");

    // Google may reuse a previously empty layout slot after hiding its AI card.
    // The slot and each of its collapsed parents must reopen for the new result,
    // without reloading the page.
    await gmail.locator("#ai-layout-slot").evaluate((element) => {
      const result = document.createElement("p");
      result.id = "research-result-added-later";
      result.textContent = "New ordinary research result";
      element.append(result);
    });
    await gmail.waitForFunction(() => {
      const slot = document.querySelector("#ai-layout-slot");
      const shell = document.querySelector("#ai-layout-shell");
      const result = document.querySelector("#research-result-added-later");
      return slot && shell && result &&
        getComputedStyle(slot).display !== "none" &&
        getComputedStyle(shell).display !== "none" &&
        getComputedStyle(result).display !== "none";
    });
    assert.equal(await gmail.locator("#research-result-added-later").isVisible(), true,
      "New ordinary research content must reappear in a layout shell that was previously collapsed.");

    // A toolbar setting must affect the already-open tab without navigating it.
    let gmailNavigationsAfterLoad = 0;
    gmail.on("framenavigated", (frame) => {
      if (frame === gmail.mainFrame()) gmailNavigationsAfterLoad += 1;
    });
    const gmailUrlBeforeLiveToggles = gmail.url();

    // Open shadow roots are increasingly common in component-based interfaces.
    // Their controls must be hidden at insertion time and restored immediately.
    await gmail.evaluate(() => {
      const host = document.createElement("div");
      host.id = "shadow-ai-host";
      const shadow = host.attachShadow({ mode: "open" });
      const label = document.createElement("span");
      label.id = "shadow-ai-label";
      label.textContent = "Help me write";
      const control = document.createElement("button");
      control.id = "shadow-ai-control";
      control.setAttribute("aria-labelledby", label.id);
      shadow.append(label, control);
      document.body.append(host);
    });
    await gmail.waitForFunction(() => {
      const control = document.querySelector("#shadow-ai-host")?.shadowRoot?.querySelector("#shadow-ai-control");
      return control && control.getAttribute("data-hide-gemini-google-workspace") === "true";
    });
    assert.equal(await gmail.locator("#shadow-ai-control").isVisible(), false);

    // A text-only ARIA label inside the shadow root must update its control
    // immediately in both directions as Google components change their names.
    await gmail.locator("#shadow-ai-host").evaluate((host) => {
      host.shadowRoot.querySelector("#shadow-ai-label").textContent = "Save";
    });
    await gmail.waitForFunction(() => {
      const control = document.querySelector("#shadow-ai-host")?.shadowRoot?.querySelector("#shadow-ai-control");
      return control && !control.hasAttribute("data-hide-gemini-google-workspace");
    });
    assert.equal(await gmail.locator("#shadow-ai-control").isVisible(), true);
    await gmail.locator("#shadow-ai-host").evaluate((host) => {
      host.shadowRoot.querySelector("#shadow-ai-label").textContent = "Help me write";
    });
    await gmail.waitForFunction(() => {
      const control = document.querySelector("#shadow-ai-host")?.shadowRoot?.querySelector("#shadow-ai-control");
      return control && control.getAttribute("data-hide-gemini-google-workspace") === "true";
    });
    assert.equal(await gmail.locator("#shadow-ai-control").isVisible(), false);

    // Open Gmail's product group explicitly before interacting with its
    // individual controls. Only one product-options group may be open at once.
    await popup.locator("#product-gmail .product-options-toggle").click();

    // Turn the feature off, insert a new AI control, then turn it back on.
    // Both operations must work without reloading or navigating the page.
    await popup.locator("#feature-compose").uncheck();
    console.log("[browser-test] second-cycle-after-uncheck=" + JSON.stringify({
      checked: await popup.locator("#feature-compose").isChecked()
    }));
    await gmail.waitForFunction(() => {
      const control = document.querySelector("#help-me-write");
      const describeChange = document.querySelector("#describe-change");
      return control && !control.hasAttribute("data-hide-gemini-google-workspace") &&
        describeChange && !describeChange.hasAttribute("data-hide-gemini-google-workspace");
    });
    await gmail.evaluate(() => {
      const control = document.createElement("button");
      control.id = "ai-added-while-visible";
      control.setAttribute("aria-label", "Help me write");
      control.textContent = "Help me write";
      document.body.append(control);
    });
    await gmail.waitForFunction(() => {
      const control = document.querySelector("#ai-added-while-visible");
      return control && !control.hasAttribute("data-hide-gemini-google-workspace");
    });
    assert.equal(await gmail.locator("#ai-added-while-visible").isVisible(), true);
    assert.equal(await describeChangeControl.isVisible(), true, "Compose must restore Gmail's Describe your change bar.");

    await popup.locator("#feature-compose").check();
    assert.equal(await popup.locator("#feature-compose").isChecked(), true);
    await gmail.waitForFunction(() => {
      const lightDomControl = document.querySelector("#ai-added-while-visible");
      const describeChange = document.querySelector("#describe-change");
      return lightDomControl?.getAttribute("data-hide-gemini-google-workspace") === "true" &&
        describeChange?.getAttribute("data-hide-gemini-google-workspace") === "true";
    }, null, { timeout: 10000 });
    await gmail.waitForFunction(() => {
      const shadowControl = document.querySelector("#shadow-ai-host")?.shadowRoot?.querySelector("#shadow-ai-control");
      return shadowControl?.getAttribute("data-hide-gemini-google-workspace") === "true";
    }, null, { timeout: 10000 });
    assert.equal(await gmail.locator("#ai-added-while-visible").isVisible(), false);
    assert.equal(await gmail.locator("#shadow-ai-control").isVisible(), false);

    await popup.locator("#feature-compose").uncheck();
    assert.equal(await popup.locator("#feature-compose").isChecked(), false);
    await gmail.waitForFunction(() => {
      const lightDomControl = document.querySelector("#ai-added-while-visible");
      const describeChange = document.querySelector("#describe-change");
      const shadowControl = document.querySelector("#shadow-ai-host")?.shadowRoot?.querySelector("#shadow-ai-control");
      return lightDomControl && !lightDomControl.hasAttribute("data-hide-gemini-google-workspace") &&
        describeChange && !describeChange.hasAttribute("data-hide-gemini-google-workspace") &&
        shadowControl && !shadowControl.hasAttribute("data-hide-gemini-google-workspace");
    });
    assert.equal(await gmail.locator("#ai-added-while-visible").isVisible(), true);
    assert.equal(await gmail.locator("#shadow-ai-control").isVisible(), true);
    assert.equal(await describeChangeControl.isVisible(), true);
    assert.equal(gmail.url(), gmailUrlBeforeLiveToggles, "Changing AI visibility must not navigate or reload the page.");
    assert.equal(gmailNavigationsAfterLoad, 0, "Live toggles must not trigger a page navigation.");

    await popup.locator("#feature-compose").check();
    assert.equal(await popup.locator("#feature-compose").isChecked(), true);
    await gmail.waitForFunction(() => {
      const control = document.querySelector("#ai-added-while-visible");
      const describeChange = document.querySelector("#describe-change");
      return control?.getAttribute("data-hide-gemini-google-workspace") === "true" &&
        describeChange?.getAttribute("data-hide-gemini-google-workspace") === "true";
    }, null, { timeout: 10000 });
    await gmail.waitForFunction(() => {
      const shadowControl = document.querySelector("#shadow-ai-host")?.shadowRoot?.querySelector("#shadow-ai-control");
      return shadowControl?.getAttribute("data-hide-gemini-google-workspace") === "true";
    }, null, { timeout: 10000 });
    assert.equal(gmailNavigationsAfterLoad, 0, "Repeated live switches must not navigate or reload the page.");

    const iconAi = gmail.locator("#icon-ai");
    const ariaLabelledAi = gmail.locator("#aria-labelled-ai");
    const aiOverview = gmail.locator("#ai-overview");
    const genericAiOverview = gmail.locator("#generic-ai-overview");
    const shortAiOverview = gmail.locator("#short-ai-overview");
    const aiInboxSuggestions = gmail.locator("#ai-inbox-suggestions");
    const ordinaryTooltip = gmail.locator("#ordinary-tooltip");
    const ordinaryGeminiNews = gmail.locator("#gemini-news");
    const dynamicControl = gmail.locator("#dynamic-control");
    for (const control of [iconAi, ariaLabelledAi, aiOverview, genericAiOverview, shortAiOverview, aiInboxSuggestions]) {
      const selector = await control.evaluate((element) => "#" + element.id);
      try {
        await gmail.waitForFunction((id) => {
          const element = document.querySelector(id);
          return element && element.getAttribute("data-hide-gemini-google-workspace") === "true";
        }, selector, { timeout: 6000 });
      } catch (error) {
        const details = await control.evaluate((element) => ({
          id: element.id,
          tagName: element.tagName,
          textContent: element.textContent,
          attributes: Array.from(element.attributes).map((attribute) => [attribute.name, attribute.value]),
          ancestors: (() => {
            const items = [];
            let current = element;
            while (current && items.length < 5) {
              items.push({
                tagName: current.tagName,
                id: current.id,
                textContent: (current.textContent || "").slice(0, 180),
                hidden: current.getAttribute("data-hide-gemini-google-workspace")
              });
              current = current.parentElement;
            }
            return items;
          })()
        }));
        throw new Error("AI fixture was not hidden for " + selector + ": " + JSON.stringify(details), { cause: error });
      }
      assert.equal(await control.isVisible(), false, selector);
    }
    assert.equal(await ordinaryTooltip.isVisible(), true);
    assert.equal(await ordinaryGeminiNews.isVisible(), true);

    await context.route("https://flowmusic.app/**", (route) => route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<!doctype html><html lang=\"en\"><head><title>Google Flow Music fixture</title></head><body>" +
        "<main id=\"flow-app\"><h1>Google Flow Music</h1><button id=\"music-generation\">Music generation</button>" +
        "<button id=\"normal-play\">Play</button></main></body></html>"
    }));
    const flowMusic = await context.newPage();
    console.log("[browser-test] opening-flowmusic-fixture");
    await flowMusic.goto("https://flowmusic.app/", { waitUntil: "domcontentloaded", timeout: 15000 });
    await flowMusic.waitForFunction(() =>
      document.documentElement.getAttribute("data-hide-google-ai-page") === "true"
    );
    assert.equal(await flowMusic.locator("#flow-app").evaluate((element) => getComputedStyle(element).visibility), "hidden");

    await popup.locator("#service-flowMusicApp").uncheck();
    await flowMusic.waitForFunction(() => !document.documentElement.hasAttribute("data-hide-google-ai-page"));
    assert.equal(await flowMusic.locator("#flow-app").evaluate((element) => getComputedStyle(element).visibility), "visible");
    await popup.locator("#service-flowMusicApp").check();
    await flowMusic.waitForFunction(() =>
      document.documentElement.getAttribute("data-hide-google-ai-page") === "true"
    );

    await dynamicControl.evaluate((element) => element.setAttribute("aria-label", "Ask Gemini"));
    await gmail.waitForFunction(() => {
      const element = document.querySelector("#dynamic-control");
      return element && element.getAttribute("data-hide-gemini-google-workspace") === "true";
    });
    assert.equal(await dynamicControl.isVisible(), false);
    await dynamicControl.evaluate((element) => element.setAttribute("aria-label", "Save"));
    await gmail.waitForFunction(() => {
      const element = document.querySelector("#dynamic-control");
      return element && !element.hasAttribute("data-hide-gemini-google-workspace");
    });
    assert.equal(await dynamicControl.isVisible(), true);

    // A changing element referenced by aria-labelledby must refresh its control
    // without a whole-document label scan or a stale hidden state.
    await gmail.evaluate(() => {
      const wrapper = document.createElement("div");
      wrapper.id = "dynamic-label-wrapper";
      const label = document.createElement("span");
      label.id = "dynamic-ai-label";
      label.textContent = "AI-powered writing helper";
      const control = document.createElement("button");
      control.id = "dynamic-labelled-control";
      control.setAttribute("aria-labelledby", label.id);
      wrapper.append(label, control);
      document.body.append(wrapper);
    });
    await gmail.waitForFunction(() => {
      const element = document.querySelector("#dynamic-labelled-control");
      return element && element.getAttribute("data-hide-gemini-google-workspace") === "true";
    });
    assert.equal(await gmail.locator("#dynamic-labelled-control").isVisible(), false);
    await gmail.locator("#dynamic-ai-label").evaluate((element) => {
      element.textContent = "Save";
    });
    await gmail.waitForFunction(() => {
      const element = document.querySelector("#dynamic-labelled-control");
      return element && !element.hasAttribute("data-hide-gemini-google-workspace");
    });
    assert.equal(await gmail.locator("#dynamic-labelled-control").isVisible(), true);

    assert.equal(await popup.locator("#feature-compose").isVisible(), true, "The Gmail feature switch should be visible because its dropdown was explicitly opened.");
    await popup.locator("#feature-compose").uncheck();
    await gmail.waitForFunction(() => {
      const control = document.querySelector("#help-me-write");
      return control && !control.hasAttribute("data-hide-gemini-google-workspace");
    });
    assert.equal(await aiControl.isVisible(), true);

    await popup.locator("#feature-compose").check();
    await gmail.waitForFunction(() => {
      const control = document.querySelector("#help-me-write");
      return control && control.getAttribute("data-hide-gemini-google-workspace") === "true";
    });
    await popup.locator("#service-gmail").uncheck();
    await popup.waitForFunction(() => document.querySelector("#feature-compose")?.checked === false);
    await gmail.waitForFunction(() => {
      const control = document.querySelector("#help-me-write");
      return control && !control.hasAttribute("data-hide-gemini-google-workspace");
    });
    assert.equal(await aiControl.isVisible(), true);

    // A child option must work independently after the product-wide Hide all switch is off.
    await popup.locator("#feature-compose").check();
    await gmail.waitForFunction(() => {
      const control = document.querySelector("#help-me-write");
      return control && control.getAttribute("data-hide-gemini-google-workspace") === "true";
    });
    await popup.waitForFunction(() => document.querySelector("#service-gmail")?.indeterminate === true);
    await popup.locator("#feature-compose").uncheck();
    await gmail.waitForFunction(() => {
      const control = document.querySelector("#help-me-write");
      return control && !control.hasAttribute("data-hide-gemini-google-workspace");
    });

    await popup.locator("#service-gmail").check();
    await gmail.waitForFunction(() => {
      const control = document.querySelector("#help-me-write");
      return control && control.getAttribute("data-hide-gemini-google-workspace") === "true";
    });

    await context.route("https://chat.google.com/**", (route) => route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<!doctype html><html lang=\"en\"><head><title>Local Chat fixture</title></head><body>" +
        "<article id=\"meet-recap\"><h2>Meeting recap</h2><p>Key decisions and assigned next steps.</p></article>" +
        "<button id=\"personal-mini\">Personal mini</button>" +
        "<button id=\"ordinary-chat-reply\">Reply</button></body></html>"
    }));
    const chat = await context.newPage();
    await chat.goto("https://chat.google.com/");
    for (const selector of ["#meet-recap", "#personal-mini"]) {
      await chat.waitForFunction((id) => {
        const element = document.querySelector(id);
        return element && element.getAttribute("data-hide-gemini-google-workspace") === "true";
      }, selector);
      assert.equal(await chat.locator(selector).isVisible(), false, selector);
    }
    assert.equal(await chat.locator("#ordinary-chat-reply").isVisible(), true);

    console.log("[browser-test] opening-options");
    const optionsPagePromise = context.waitForEvent("page", { timeout: 10000 }).catch(() => null);
    await popup.locator("#open-options").click();
    let optionsPage = await optionsPagePromise;
    if (!optionsPage) {
      optionsPage = context.pages().find((page) => page.url().endsWith("/options.html")) || null;
    }
    assert.ok(optionsPage, "Open full settings did not open the extension options page.");
    await optionsPage.waitForLoadState("domcontentloaded");
    assert.ok(optionsPage.url().endsWith("/options.html"));
    assert.equal(await optionsPage.locator("#services input[id^=service-]").count(), 48);
    assert.equal(await optionsPage.locator("#services input[id^=feature-]").count(), 89);
    const fullSettingsDescriptions = await optionsPage.locator("#services .product-service small").evaluateAll((elements) =>
      elements.map((element) => getComputedStyle(element).display)
    );
    assert.equal(fullSettingsDescriptions.length, 49, "The full settings page should retain service descriptions.");
    assert.ok(fullSettingsDescriptions.every((display) => display !== "none"), "Service descriptions should remain visible on the full settings page.");

    const featureCopyLayout = await optionsPage.locator(".product-options-content .feature-copy").first().evaluate((element) => ({
      direction: getComputedStyle(element).flexDirection,
      alignItems: getComputedStyle(element).alignItems,
      labelDisplay: getComputedStyle(element.querySelector("label")).display,
      detailDisplay: getComputedStyle(element.querySelector("small")).display
    }));
    assert.equal(featureCopyLayout.direction, "column", "Feature names and descriptions should use separate lines.");
    assert.ok(["flex-start", "flow-start"].includes(featureCopyLayout.alignItems), "Feature copy should align consistently on the left.");
    assert.equal(featureCopyLayout.labelDisplay, "block");
    assert.equal(featureCopyLayout.detailDisplay, "block");
    assert.equal(await optionsPage.locator("#feature-compose").isChecked(), true);

    // Both settings views remain open. A change in either view must update
    // the other view from browser-managed storage without requiring a reload.
    assert.equal(await optionsPage.locator("#feature-compose").isVisible(), true, "The Gmail feature switch should remain visible because its group was selected open in the toolbar popup.");
    await optionsPage.locator("#feature-compose").uncheck();
    await popup.waitForFunction(() => document.querySelector("#service-gmail")?.indeterminate === true);
    await popup.locator("#service-gmail").check();
    await optionsPage.waitForFunction(() => document.querySelector("#feature-compose")?.checked === true);
    await popup.waitForFunction(() => document.querySelector("#feature-compose")?.checked === true);
    assert.equal(await optionsPage.evaluate(() => document.activeElement?.id), "feature-compose", "A settings update must keep keyboard focus in the options page.");
    await popup.locator("#feature-compose").check();
    await popup.waitForFunction(() => document.querySelector("#feature-compose")?.checked === true);

    await popup.locator("#service-gmail").uncheck();
    await optionsPage.waitForFunction(() => document.querySelector("#service-gmail")?.checked === false);
    assert.equal(await popup.evaluate(() => document.activeElement?.id), "service-gmail", "A settings update must keep keyboard focus in the popup.");
    await popup.locator("#service-gmail").check();
    await optionsPage.waitForFunction(() => document.querySelector("#service-gmail")?.checked === true);
    assert.equal(await optionsPage.locator(".privacy-notice").count(), 1);
    const optionsGroupToggles = optionsPage.locator(".product-options-toggle");
    assert.equal(await optionsGroupToggles.count(), 49);
    assert.equal(await optionsPage.locator("#services .product-service img.service-icon").count(), 49);
    const firstOptionsGroup = optionsGroupToggles.first();
    const firstOptionsContentId = await firstOptionsGroup.getAttribute("aria-controls");
    const gmailOptionsGroup = optionsPage.locator("#product-gmail .product-options-toggle");
    const gmailOptionsContentId = await gmailOptionsGroup.getAttribute("aria-controls");
    assert.equal(await firstOptionsGroup.getAttribute("aria-expanded"), "false",
      "The shared feature group should remain closed because Gmail is the selected open group.");
    assert.equal(await optionsPage.locator("#" + firstOptionsContentId).isVisible(), false);
    assert.equal(await gmailOptionsGroup.getAttribute("aria-expanded"), "true",
      "The full settings page should restore the Gmail dropdown selected in the toolbar popup.");
    assert.equal(await optionsPage.locator("#" + gmailOptionsContentId).isVisible(), true);

    await firstOptionsGroup.click();
    assert.equal(await firstOptionsGroup.getAttribute("aria-expanded"), "true");
    assert.equal(await optionsPage.locator("#" + firstOptionsContentId).isVisible(), true);
    assert.equal(await gmailOptionsGroup.getAttribute("aria-expanded"), "false",
      "Opening another dropdown in full settings should close Gmail as well.");
    assert.equal(await optionsPage.locator("#" + gmailOptionsContentId).isVisible(), false);
    await firstOptionsGroup.click();
    assert.equal(await firstOptionsGroup.getAttribute("aria-expanded"), "false");
    assert.equal(await optionsPage.locator("#" + firstOptionsContentId).isVisible(), false);
    await gmailOptionsGroup.click();
    assert.equal(await gmailOptionsGroup.getAttribute("aria-expanded"), "true");
    assert.equal(await optionsPage.locator("#" + gmailOptionsContentId).isVisible(), true);

    if (process.env.CAPTURE_STORE_SCREENSHOTS === "1") {
      const screenshotDir = process.env.STORE_SCREENSHOT_DIR || path.join(extensionPath, "dist", "store-screenshots");
      fs.mkdirSync(screenshotDir, { recursive: true });
      await popup.setViewportSize({ width: 400, height: 600 });
      await popup.evaluate(() => {
        const list = document.querySelector(".settings-scroll");
        if (list) list.scrollTop = 0;
      });
      await popup.screenshot({
        path: path.join(screenshotDir, "toolbar-popup-preview-400x600.png"),
        fullPage: false
      });
      await popup.locator("#product-gmail").evaluate((element) => element.scrollIntoView({ block: "start" }));
      await popup.screenshot({
        path: path.join(screenshotDir, "toolbar-popup-features-400x600.png"),
        fullPage: false
      });
      await optionsPage.setViewportSize({ width: 1280, height: 800 });
      await optionsPage.evaluate(() => window.scrollTo(0, 0));
      await optionsPage.screenshot({
        path: path.join(screenshotDir, "settings-services-1280x800.png"),
        fullPage: false
      });
      await optionsPage.locator("#product-gmail").evaluate((element) => element.scrollIntoView({ block: "start" }));
      await optionsPage.screenshot({
        path: path.join(screenshotDir, "settings-features-1280x800.png"),
        fullPage: false
      });
      for (const filename of ["toolbar-popup-preview-400x600.png", "toolbar-popup-features-400x600.png"]) {
        const popupPng = fs.readFileSync(path.join(screenshotDir, filename));
        assert.equal(popupPng.toString("hex", 0, 8), "89504e470d0a1a0a", filename + " must be a PNG");
        assert.equal(popupPng.readUInt32BE(16), 400, filename + " width");
        assert.equal(popupPng.readUInt32BE(20), 600, filename + " height");
        assert.ok(popupPng.length > 5000, filename + " must contain the rendered extension UI");
      }
      for (const filename of ["settings-services-1280x800.png", "settings-features-1280x800.png"]) {
        const png = fs.readFileSync(path.join(screenshotDir, filename));
        assert.equal(png.toString("hex", 0, 8), "89504e470d0a1a0a", filename + " must be a PNG");
        assert.equal(png.readUInt32BE(16), 1280, filename + " width");
        assert.equal(png.readUInt32BE(20), 800, filename + " height");
        assert.ok(png.length > 10_000, filename + " must contain the rendered settings UI");
      }
    }
  } finally {
    if (context) await context.close().catch(() => {});
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    } catch (error) {
      console.warn("Could not completely remove the temporary browser profile:", error.message);
    }
  }
});
