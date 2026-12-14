"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const script = fs.readFileSync(path.join(root, "popup.js"), "utf8");
const popup = fs.readFileSync(path.join(root, "popup.html"), "utf8");
const options = fs.readFileSync(path.join(root, "options.html"), "utf8");
const popupStyles = fs.readFileSync(path.join(root, "popup.css"), "utf8");
const optionsStyles = fs.readFileSync(path.join(root, "options.css"), "utf8");
const contentHideStyles = fs.readFileSync(path.join(root, "src", "hide-gemini.css"), "utf8");
const testingDocs = fs.readFileSync(path.join(root, "TESTING.md"), "utf8");

test("all service rows use locally bundled product images with no text-badge fallback", () => {
  assert.match(script, /const SERVICE_ICON_FILES = \{/);
  assert.doesNotMatch(script, /SERVICE_FALLBACK_LABELS|service-icon-fallback/);
  assert.match(script, /function makeServiceIcon\(id\)/);
  assert.match(script, /icon\.className = "service-icon"/);
  assert.match(script, /icon\.src = "assets\/service-icons\/" \+ file/);
  assert.match(script, /copy\.append\(makeServiceIcon\(id\)\)/);
  assert.match(popupStyles, /\.service-icon\{/);
  assert.doesNotMatch(popupStyles, /\.service-icon-fallback/);
  assert.equal(fs.existsSync(path.join(root, "assets", "service-icons")), true,
    "Verified local product artwork must be bundled with the extension.");
  assert.doesNotMatch(script, /https?:\/\//,
    "Popup icons must not be loaded from remote image hosts.");
});

test("toolbar popup scrolls as one complete, readable settings page", () => {
  assert.match(popupStyles, /width:\s*400px/);
  assert.match(popupStyles, /height:\s*600px/);
  assert.match(popupStyles, /font:\s*14px\/1\.45/);
  assert.match(popupStyles, /html\s*\{[^}]*overflow-y:\s*auto/s,
    "The popup document viewport must scroll from the very top to the very bottom.");
  assert.match(popupStyles, /body\.popup-view main\s*\{[^}]*height:\s*auto;[^}]*display:\s*block;/s,
    "The main content must grow naturally instead of clipping at a fixed inner height.");
  assert.match(popupStyles, /body\.popup-view\s*\{[^}]*overflow:\s*visible;/s,
    "The popup body must flow naturally into the document viewport rather than create a nested scroller.");
  assert.match(popupStyles, /body\.popup-view \.service\s*\{[^}]*min-height:\s*48px/s);
  assert.match(popupStyles, /body\.popup-view \.feature-copy label\s*\{[^}]*font-size:\s*14px/s);
  assert.match(popupStyles, /body\.popup-view \.feature-copy small\s*\{\s*display:\s*block/);
  assert.match(optionsStyles, /body\.options-view \.feature-copy label\s*\{\s*font-size:\s*15px;/);
  assert.match(popup, /class="settings-scroll"/);
  assert.match(popup, /id="open-options"/, "Keep the separate full settings page available.");
  assert.doesNotMatch(popupStyles, /grid-template-columns/);
  assert.match(popupStyles, /\.product-options-content\[hidden\]/);
});

test("hidden AI content collapses empty Google layout wrappers without hiding neighbouring results", () => {
  const contentScript = fs.readFileSync(path.join(root, "src", "content.js"), "utf8");
  assert.match(contentScript, /function collapseEmptyAiLayoutAncestors\(/);
  assert.match(contentScript, /child\.hasAttribute\(COLLAPSED_LAYOUT_ATTRIBUTE\)\) \{/);
  assert.match(contentScript, /hasRenderableLayoutContent\(child, depth \+ 1, inspectCollapsedDescendants\)/);
  assert.match(contentScript, /function isVisibleLayoutElement\(/);
  assert.match(contentScript, /insideCollapsedLayout = false/);
  assert.match(contentScript, /visibility is inherited/);
  assert.match(contentScript, /hasRenderableLayoutContent\(child, depth \+ 1, true\)/);
  assert.match(contentScript, /aria-hidden/);
  assert.match(contentScript, /data-hide-gemini-empty-layout/);
  assert.match(contentHideStyles, /\[data-hide-gemini-empty-layout="true"\]/);
  assert.match(contentScript, /layoutRootsToRefresh/);
  assert.match(contentScript, /matcher\.shouldHideElement\(current, getPageContext\(\), settings\)/);
});

test("each product has a visible Hide all label and an accessible individual-options dropdown", () => {
  assert.match(script, /function renderProductGroup\(/);
  assert.match(script, /masterLabel\.textContent = "Hide all"/);
  assert.match(script, /className = "product-options-toggle"/);
  assert.match(script, /dropdown\.setAttribute\("aria-expanded"/);
  assert.match(script, /dropdown\.setAttribute\("aria-controls"/);
  assert.match(script, /content\.setAttribute\("role", "group"\)/);
  assert.match(script, /content\.setAttribute\("aria-labelledby", dropdown\.id\)/);
  assert.match(script, /renderFeatureRows\(content, featureIdsForProduct, isShared \? null : id\)/);
  assert.match(script, /dropdown\.addEventListener\("click"/);
  assert.match(popupStyles, /\.product-options-toggle\[aria-expanded="true"\]/);
  assert.match(popupStyles, /\.product-options-content\[hidden\]/);
});

test("Search and Shopping have separate virtual try-on toggles; Gmail and Drive retain their own controls", () => {
  assert.match(script, /search: \["overview", "aimode", "searchPersonal", "searchTryOn"\]/);
  assert.match(script, /shopping: \["shoppingTryOn"\]/);
  assert.match(script, /gmail: \["compose", "gmailInbox", "gmailVoice", "gmailSchedule"\]/);
  assert.match(script, /drive: \["drivechip", "drivemenu", "driveOverview", "driveAudio", "driveCatchup", "driveOrganize"\]/);
  assert.match(script, /group\.append\(dropdown, content\)/);
  assert.match(script, /target\.append\(group\)/);
  assert.match(script, /serviceList\.append\(section\)/);
});

test("all 89 existing feature switches are assigned exactly once to a product or shared controls", () => {
  const definitionsStart = script.indexOf("const GROUPS = [");
  const definitionsEnd = script.indexOf("\n\nconst KEY", definitionsStart);
  assert.ok(definitionsStart >= 0 && definitionsEnd > definitionsStart);
  const definitions = script.slice(definitionsStart, definitionsEnd);
  const featureIds = [...definitions.matchAll(/^\s+\["([A-Za-z][A-Za-z0-9]+)",\s*"/gm)].map((match) => match[1]);

  const mappingStart = script.indexOf("const SERVICE_FEATURE_IDS = {");
  const mappingEnd = script.indexOf("\n};", mappingStart);
  assert.ok(mappingStart >= 0 && mappingEnd > mappingStart);
  const mapping = script.slice(mappingStart, mappingEnd);
  const assignedIds = [...mapping.matchAll(/"([A-Za-z][A-Za-z0-9]+)"/g)].map((match) => match[1]);

  assert.equal(featureIds.length, 89);
  assert.equal(assignedIds.length, 89);
  assert.equal(new Set(assignedIds).size, 89, "No individual feature should appear under more than one product.");
  assert.deepEqual([...assignedIds].sort(), [...featureIds].sort());
});

test("retains all 27 feature definitions without losing controls", () => {
  const start = script.indexOf("const GROUPS = [");
  const end = script.indexOf("\n\nconst KEY", start);
  const names = script.slice(start, end).match(/^  \["[^"]+", \[/gm) || [];
  assert.equal(names.length, 27);
});

test("the popup and full settings page share the same product renderer and settings storage", () => {
  assert.match(popup, /href="popup\.css"/);
  assert.match(popup, /src="popup\.js"/);
  assert.match(options, /href="popup\.css"/);
  assert.match(options, /href="options\.css"/);
  assert.match(options, /src="popup\.js"/);
  assert.match(script, /chrome\.storage\.onChanged\.addListener/);
  assert.match(script, /function syncControlsFromSettings\(\)/);
  assert.match(script, /areaName !== storageSelection\.name/);
  assert.ok(popupStyles.includes(".product-options-content[hidden]{display:none}"));
  assert.match(optionsStyles, /main\{[^}]*height:auto;[^}]*display:block;/);
});

test("product dropdowns start closed, allow one open product, and persist the chosen state", () => {
  assert.match(script, /const UI_STATE_KEY = "aiFeatureHiderUiState"/);
  assert.match(script, /let openProductId = null/);
  assert.match(script, /const productGroupIds = new Set\(\["shared", \.\.\.serviceIds\]\)/);
  assert.match(script, /function applyDropdownState\(\)/);
  assert.match(script, /function loadUiState\(callback\)/);
  assert.match(script, /function saveUiState\(\)/);
  assert.match(script, /storage\.local/);
  assert.match(script, /openProductId = openProductId === id \? null : id/);
  assert.match(script, /dropdown\.setAttribute\("aria-expanded", String\(openProductId === id\)\)/);
  assert.match(script, /content\.hidden = openProductId !== id/);
  assert.match(script, /saveUiState\(\)/);
  assert.match(script, /uiStorage\.get\(UI_STATE_KEY/);
  assert.match(script, /uiStorage\.set\(\{ \[UI_STATE_KEY\]: \{ openProductId \} \}/);
});

test("all 48 services and shared Workspace controls have an image mapping", () => {
  const start = script.indexOf("const SERVICE_ICON_FILES = {");
  const end = script.indexOf("\n};", start);
  assert.ok(start >= 0 && end > start, "Service icon map must be defined.");
  const entries = [...script.slice(start, end).matchAll(/^\s*([A-Za-z][A-Za-z0-9]*):\s*"([^"]+)",?$/gm)]
    .map((match) => ({ id: match[1], file: match[2] }));
  const listStart = script.indexOf("const SERVICE_LIST = [");
  const listEnd = script.indexOf("\n];", listStart);
  const serviceIds = [...script.slice(listStart, listEnd).matchAll(/^\s*\["([A-Za-z][A-Za-z0-9]*)",/gm)]
    .map((match) => match[1]);
  const allIds = ["shared", ...serviceIds];
  assert.equal(serviceIds.length, 48);
  assert.equal(entries.length, 49);
  assert.equal(new Set(entries.map((entry) => entry.id)).size, 49);
  assert.deepEqual(entries.map((entry) => entry.id).sort(), [...allIds].sort());
  assert.equal(entries.filter((entry) => entry.file.endsWith(".svg")).length, 30);
  assert.equal(entries.filter((entry) => entry.file.endsWith(".png")).length, 19);
  assert.equal(new Set(entries.map((entry) => entry.file)).size, 39,
    "The 19 site-favicon rows should reuse a shared file where services share a hostname.");
});

test("the master Hide all switch includes every service and every individual feature", () => {
  assert.match(script, /for \(const id of featureIds\) settings\.features\[id\] = master\.checked/);
  assert.match(script, /settings\.services\[id\] = \(SERVICE_FEATURE_IDS\[id\] \|\| \[\]\)\.length \? true : master\.checked/);
  assert.match(script, /masterLabel\.textContent = "Hide all"/);
});

// Regression guard for the full-settings layout visible in the actual store screenshot.
test("individual feature labels and descriptions stack as separate readable lines", () => {
  const featureCopyRule = popupStyles.match(/\.product-options-content \.feature-copy\{([^}]*)\}/);
  assert.ok(featureCopyRule, "Feature rows need a dedicated layout rule.");
  assert.match(featureCopyRule[1], /display:\s*flex/);
  assert.match(featureCopyRule[1], /flex-direction:\s*column/, "Feature label and description must not sit side by side.");
  assert.match(featureCopyRule[1], /align-items:\s*flex-start/);
  assert.match(featureCopyRule[1], /gap:\s*[1-9]\d*px/, "A visible gap must separate the feature label and description.");
  assert.match(popupStyles, /\.product-options-content \.feature-copy small\{[^}]*line-height:/);
});

test("the extension uses its own accent palette instead of Google's brand blue", () => {
  const styles = popupStyles + "\n" + optionsStyles;
  assert.doesNotMatch(styles, /#(?:1a73e8|174ea6|f8fafd|eef3fb)\b/i,
    "Do not reuse Google's familiar blue accents or blue-tinted surface pairing.");
  assert.match(popupStyles, /:root\{[^}]*--accent:\s*#[0-9a-f]{6};[^}]*--accent-deep:\s*#[0-9a-f]{6};/i,
    "The popup stylesheet must define the extension's own documented accent colours.");
  assert.match(popupStyles, /background:\s*var\(--accent\)/,
    "The switch state must use the extension accent token.");
  assert.match(popupStyles, /color:\s*var\(--accent-deep\)/,
    "Links and focus states must use the extension's darker accent token.");
});


test("service list is organised into clear product families with an explicit visibility summary", () => {
  assert.match(script, /const SERVICE_CATEGORIES = \[/);
  assert.match(script, /function visibilityLabel\(/);
  assert.match(script, /All hidden|Some hidden|All visible/);
  assert.match(script, /function renderServiceCategory\(/);
  assert.match(script, /category-heading/);
  assert.match(script, /category-visibility/);
  assert.match(script, /for \(const category of SERVICE_CATEGORIES\)/);
  assert.match(script, /renderServiceCategory\(category\)/);
});

test("service categories preserve all 48 services exactly once and keep shared controls separate", () => {
  assert.match(script, /const SERVICE_CATEGORIES = \[/);
  for (const id of ["search-shopping", "gmail", "youtube", "creator-tools", "maps", "photos", "workspace", "business", "analytics", "developer-tools", "cloud", "ai-apps", "labs"]) {
    assert.ok(script.includes(`id: "${id}"`), `Missing service category: ${id}`);
  }
  assert.match(script, /const categorizedServiceIds = SERVICE_CATEGORIES\.flatMap/);
  assert.match(script, /assert|throw/);
});

test("everyday services appear before specialist Google tools in a clear user-facing order", () => {
  const categoryStart = script.indexOf("const SERVICE_CATEGORIES = [");
  const categoryEnd = script.indexOf("\n];", categoryStart);
  const categoryBlock = script.slice(categoryStart, categoryEnd);
  const categoryIds = [...categoryBlock.matchAll(/id: "([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(categoryIds, [
    "search-shopping", "gmail", "youtube", "creator-tools", "maps", "photos",
    "workspace", "business", "analytics", "developer-tools", "cloud", "ai-apps", "labs"
  ]);
  assert.ok(categoryBlock.includes('services: ["calendar", "drive", "docs", "sheets", "slides"'));
  assert.ok(categoryBlock.includes('services: ["developers", "aiStudioApp", "firebaseStudioApp", "colab"]'));
  assert.ok(categoryBlock.includes('services: ["cloud"]'));
  assert.ok(categoryBlock.includes('services: ["youtubeStudio"]'));
  assert.ok(categoryBlock.includes('services: ["maps"]'));
  assert.ok(categoryBlock.includes('services: ["photos"]'));
  assert.ok(categoryBlock.includes('services: ["ads"]'));
  assert.ok(categoryBlock.includes('services: ["analytics"]'));
  assert.ok(categoryBlock.includes('services: ["geminiApp", "notebooklmApp"]'));
  assert.ok(categoryBlock.includes('services: ["labsApp", "pomelliApp"'));
});


test("the thirteen display categories contain every existing service exactly once", () => {
  const serviceStart = script.indexOf("const SERVICE_LIST = [");
  const serviceEnd = script.indexOf("\n];", serviceStart);
  const serviceBlock = script.slice(serviceStart, serviceEnd);
  const serviceIds = [...serviceBlock.matchAll(/^\s*\["([A-Za-z][A-Za-z0-9]*)",/gm)].map((match) => match[1]);

  const categoryStart = script.indexOf("const SERVICE_CATEGORIES = [");
  const categoryEnd = script.indexOf("\n];", categoryStart);
  const categoryBlock = script.slice(categoryStart, categoryEnd);
  const categoryIds = [...categoryBlock.matchAll(/services:\s*\[([^\]]*)\]/g)]
    .flatMap((match) => [...match[1].matchAll(/"([^"]+)"/g)].map((item) => item[1]));

  assert.equal(serviceIds.length, 48);
  assert.equal(categoryIds.length, 48);
  assert.equal(new Set(categoryIds).size, 48);
  assert.deepEqual([...categoryIds].sort(), [...serviceIds].sort());
});



test("each service-category header controls every AI feature in that category and reflects mixed state", () => {
  assert.match(script, /function categoryHideState\(category\)/);
  assert.match(script, /function setProductHidden\(id, checked\)/);
  assert.match(script, /function setCategoryHidden\(category, checked\)/);
  assert.match(script, /for \(const id of category\.services\) setProductHidden\(id, checked\)/);
  assert.match(script, /const categoryToggleId = "category-hide-all-" \+ category\.id/);
  assert.match(script, /categoryToggle\.input\.indeterminate = categoryState === null/);
  assert.match(script, /document\.getElementById\("category-hide-all-" \+ category\.id\)/);
  assert.match(script, /input\.indeterminate = categoryState === null/);
  assert.match(script, /data-category-visibility/);
  assert.match(popupStyles, /\.category-master-control/);
  assert.match(popup, /Choose what to hide/);
  assert.match(testingDocs, /Category-level Hide all controls/);
});

test("uses the AI Feature Hider name in both settings views", () => {
  assert.ok(popup.includes("<title>AI Feature Hider — Quick settings</title>"));
  assert.ok(options.includes("<title>AI Feature Hider — Full settings</title>"));
  assert.ok(popup.includes("<h1>AI Feature Hider</h1>"));
  assert.ok(options.includes("<h1>AI Feature Hider</h1>"));
});


test("pause and resume controls are shared by quick and full settings", () => {
  assert.match(popup, /id="pause-toggle"/);
  assert.match(options, /id="pause-toggle"/);
  assert.match(popupStyles, /\.pause-control/);
  assert.match(popupStyles, /\.pause-toggle/);
  assert.match(script, /function syncControlsFromSettings\(\)/);
  assert.match(script, /settings\.paused/);
  assert.match(script, /Pause hiding/);
  assert.match(script, /Resume hiding/);
});


test("Google Search mode is shared by the quick and full settings views", () => {
  assert.match(popup, /id="search-mode"/);
  assert.match(options, /id="search-mode"/);
  assert.match(popup, /value="normal"/);
  assert.match(popup, /value="web"/);
  assert.match(popupStyles, /\.search-mode-control/);
  assert.match(script, /settings\.searchMode/);
  assert.match(script, /searchModeSelect\.addEventListener\("change"/);
  assert.match(popup, /Images, videos, shopping and other rich results may not appear/);
});
