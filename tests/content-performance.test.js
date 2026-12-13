"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const contentScript = readFileSync(join(__dirname, "..", "src", "content.js"), "utf8");
const lookupStart = contentScript.indexOf("  function addLabelledCandidates(node, roots) {");
const lookupEnd = contentScript.indexOf("\n  function loadSettings()", lookupStart);
assert.ok(lookupStart >= 0 && lookupEnd > lookupStart, "Labelled-candidate lookup must exist.");
const labelledCandidateLookup = contentScript.slice(lookupStart, lookupEnd);

test("resolves changed label IDs with one targeted, deduplicated selector instead of scanning every labelled element", () => {
  assert.match(labelledCandidateLookup, /const referencedIds = new Set\(\)/);
  assert.match(labelledCandidateLookup, /referencedIds\.add\(current\.id\)/);
  assert.match(labelledCandidateLookup, /CSS\.escape\(id\)/);
  assert.match(labelledCandidateLookup, /\[aria-labelledby~=\$\{escapedId\}\]/);
  assert.match(labelledCandidateLookup, /\[aria-describedby~=\$\{escapedId\}\]/);
  assert.match(labelledCandidateLookup, /current\.getRootNode\(\)/);
  assert.match(labelledCandidateLookup, /scope\.querySelectorAll\(selectors\.join\(", "\)\)/);
  assert.doesNotMatch(labelledCandidateLookup, /document\.querySelectorAll\(/,
    "ARIA references must be resolved in the same document or Shadow DOM root.");
  assert.doesNotMatch(labelledCandidateLookup, /document\.querySelectorAll\("\[aria-labelledby\], \[aria-describedby\]"\)/);
});

const observerStart = contentScript.indexOf("observer = new MutationObserver((records) => {");
const observerEnd = contentScript.indexOf("\n  observer.observe", observerStart);
assert.ok(observerStart >= 0 && observerEnd > observerStart, "Mutation observer must exist.");
const observerCallback = contentScript.slice(observerStart, observerEnd);

test("rechecks ARIA-referenced controls when a label element's child text is replaced", () => {
  const childListStart = observerCallback.indexOf('if (record.type === "childList") {');
  const attributesStart = observerCallback.indexOf('} else if (record.type === "attributes")', childListStart);
  assert.ok(childListStart >= 0 && attributesStart > childListStart, "Child-list mutation handling must exist.");
  const childListHandler = observerCallback.slice(childListStart, attributesStart);
  assert.match(childListHandler, /addLabelledCandidates\(record\.target,\s*rootsToScan\)/);
});

test("deduplicates ancestor IDs and resolves matching ARIA references in one lookup", () => {
  const vm = require("node:vm");
  let queryCount = 0;
  let receivedSelector = "";
  const escapedIds = [];
  const labelledCandidate = { kind: "labelled" };
  const describedCandidate = { kind: "described" };
  const scopeRoot = {
    querySelectorAll(selector) {
      queryCount += 1;
      receivedSelector = selector;
      return [labelledCandidate, describedCandidate];
    }
  };
  const sandbox = {
    Node: { ELEMENT_NODE: 1 },
    CSS: {
      escape(value) {
        const escaped = String(value).replace(/[^a-zA-Z0-9_-]/g, (character) => "\\" + character);
        escapedIds.push(escaped);
        return escaped;
      }
    },
    document: {
      querySelectorAll() {
        assert.fail("Shadow-root label lookup must not escape into the whole document.");
      }
    }
  };
  const addLabelledCandidates = vm.runInNewContext(
    labelledCandidateLookup + "\naddLabelledCandidates",
    sandbox
  );
  const parent = { id: "outer:wrapper", parentElement: null };
  const label = { nodeType: 1, id: "target-label", parentElement: parent, getRootNode: () => scopeRoot };
  const roots = new Set();

  addLabelledCandidates(label, roots);

  const expectedSelector = escapedIds.flatMap((id) => [
    `[aria-labelledby~=${id}]`,
    `[aria-describedby~=${id}]`
  ]).join(", ");
  assert.deepEqual(escapedIds, ["target-label", "outer\\:wrapper"]);
  assert.equal(queryCount, 1);
  assert.equal(receivedSelector, expectedSelector);
  assert.deepEqual(Array.from(roots), [labelledCandidate, describedCandidate]);
});


test("starts hiding at document_start and scans synchronously before reading saved settings", () => {
  const manifest = JSON.parse(readFileSync(join(__dirname, "..", "manifest.json"), "utf8"));
  const contentScriptEntry = manifest.content_scripts.find((entry) =>
    Array.isArray(entry.js) && entry.js.includes("src/content.js")
  );
  assert.ok(contentScriptEntry, "The content script must be declared in the extension manifest.");
  assert.equal(contentScriptEntry.run_at, "document_start");

  const immediateBootstrap = contentScript.lastIndexOf("  updatePageVisibility();");
  const settingsLoadCall = contentScript.indexOf("  loadSettings();", immediateBootstrap);
  const immediateScan = contentScript.slice(immediateBootstrap, settingsLoadCall);
  const loadSettingsDefinition = contentScript.indexOf("  function loadSettings()");
  assert.ok(immediateBootstrap >= 0 && settingsLoadCall > immediateBootstrap,
    "The content script must synchronously initialise before invoking the saved-settings read.");
  assert.ok(immediateScan.includes("rescanKnownRoots()"),
    "The page must be scanned immediately with safe hide-by-default settings.");
  assert.ok(loadSettingsDefinition >= 0 && loadSettingsDefinition < immediateBootstrap,
    "The async settings reader must be defined before the synchronous bootstrap invokes it.");
});


test("batches page mutations and avoids rescanning a broad ancestor for each record", () => {
  assert.match(contentScript, /const pendingScanRoots = new Set\(\)/,
    "Mutation roots should be deduplicated before scanning.");
  assert.match(contentScript, /requestAnimationFrame\(/,
    "Mutation scans should be batched to the next rendering frame.");
  assert.doesNotMatch(contentScript, /element\.closest\(CANDIDATE_SELECTOR\)\s*\|\|\s*element/,
    "A non-candidate mutation target must not become a whole-subtree scan root.");
  const observerCallback = contentScript.slice(
    contentScript.indexOf("observer = new MutationObserver((records) => {"),
    contentScript.indexOf("\n  observer.observe", contentScript.indexOf("observer = new MutationObserver((records) => {"))
  );
  assert.doesNotMatch(observerCallback, /rootsToScan\.forEach\(scan\)/,
    "Observer callbacks must enqueue bounded work instead of scanning synchronously for every mutation.");
});

test("runs delayed verification and asks the extension worker for a single reload fallback only when needed", () => {
  assert.match(contentScript, /function verifyAndRecover\(/);
  assert.match(contentScript, /shouldHideElement\(/);
  assert.match(contentScript, /AI_FEATURE_HIDER_RELOAD_FALLBACK/);
  assert.match(contentScript, /userHasInteracted/);
});


test("does not run an automatic reload after the user starts interacting with the page", () => {
  assert.match(contentScript, /function cancelRecoveryForInteraction\(/);
  assert.match(contentScript, /if \(recoveryRequested \|\| userHasInteracted\) return;/);
  assert.match(contentScript, /document\.addEventListener\(eventName, cancelRecoveryForInteraction/);
  assert.match(contentScript, /\["pointerdown", "keydown", "beforeinput", "input", "change", "submit"\]/);
});

test("verifies rendered visibility, not only the extension marker, before deciding live hiding failed", () => {
  assert.match(contentScript, /function isActuallyHidden\(/);
  assert.match(contentScript, /getComputedStyle\(/);
  assert.match(contentScript, /!isActuallyHidden\(element\)/);
});


test("does not rescan newly discovered Shadow DOM roots twice during the same full scan", () => {
  assert.match(contentScript, /const existingShadowRoots = Array\.from\(observedShadowRoots\);[\s\S]*scan\(document\.documentElement\);[\s\S]*for \(const shadowRoot of existingShadowRoots\)/);
});

test("only promotes a mutation to a heading-led panel after a recognised heading is found", () => {
  const start = contentScript.indexOf("  function nearestPanelContainer(element) {");
  const end = contentScript.indexOf("\n  function scheduleScans", start);
  const helper = contentScript.slice(start, end);
  assert.match(helper, /current\.querySelector\(headingSelector\)/);
  assert.match(helper, /matcher\.shouldHideElement\(current, getPageContext\(\), settings\)/);
});


test("waits for saved feature preferences before deciding whether a visible AI control is unwanted", () => {
  assert.match(contentScript, /let settingsReady = false/);
  const verifyStart = contentScript.indexOf("  function verifyAndRecover() {");
  const unresolvedStart = contentScript.indexOf("    const shouldHidePage", verifyStart);
  const verifyBlock = contentScript.slice(verifyStart, unresolvedStart);
  assert.match(verifyBlock, /if \(!settingsReady\)/);
  assert.match(verifyBlock, /setTimeout\(\(\) => \{[\s\S]*verifyAndRecover\(\)/);
  assert.match(contentScript, /settingsReady = true/);
});

test("starts a fresh live-first verification window after a single-page-app route change", () => {
  assert.match(contentScript, /let recoveryWindowStartedAt = Date\.now\(\)/);
  assert.match(contentScript, /recoveryWindowStartedAt = Date\.now\(\)/);
  assert.match(contentScript, /Date\.now\(\) - recoveryWindowStartedAt/);
});


test("marks the saved-preference read complete inside its callback before recovery can run", () => {
  const loadStart = contentScript.indexOf("  function loadSettings() {");
  const loadEnd = contentScript.indexOf("\n  if (storageSelection && globalThis.chrome", loadStart);
  const loadFunction = contentScript.slice(loadStart, loadEnd);
  const mergeAt = loadFunction.indexOf("mergeSettings(");
  const readyAt = loadFunction.indexOf("settingsReady = true;", mergeAt);
  assert.ok(mergeAt >= 0 && readyAt > mergeAt,
    "The fallback must not evaluate hide/show decisions before saved preferences load.");
  assert.match(loadFunction, /lastError[\s\S]*settingsReady = true;/);
});


test("verifies only recently scanned roots instead of repeatedly traversing the whole page", () => {
  assert.match(contentScript, /const verificationRoots = new Set\(\)/);
  const verifyStart = contentScript.indexOf("  function verifyAndRecover() {");
  const verifyEnd = contentScript.indexOf("\n  function scheduleRecoveryVerification", verifyStart);
  const verifyBlock = contentScript.slice(verifyStart, verifyEnd);
  assert.match(verifyBlock, /const rootsToCheck = Array\.from\(verificationRoots\)/);
  assert.doesNotMatch(verifyBlock, /hasUnhiddenMatches\(document\.documentElement\)\s*\|\|/);
  const scanSchedule = contentScript.slice(
    contentScript.indexOf("function scheduleScans(roots) {"),
    contentScript.indexOf("\n  function isActuallyHidden", contentScript.indexOf("function scheduleScans(roots) {"))
  );
  assert.match(scanSchedule, /scheduleRecoveryVerification\(minimalRoots\)/);
});

test("includes newly observed Shadow DOM roots in the targeted recovery check", () => {
  const shadowStart = contentScript.indexOf("  function observeOpenShadowRoots(root) {");
  const shadowEnd = contentScript.indexOf("\n  function scan(root)", shadowStart);
  assert.match(contentScript.slice(shadowStart, shadowEnd), /verificationRoots\.add\(shadowRoot\)/);
});


test("recovery verification ignores heading-only wrappers the live scanner deliberately leaves visible", () => {
  const scanStart = contentScript.indexOf("  function updateHeadingPanelContainers(root) {");
  const scanEnd = contentScript.indexOf("\n  function observeOpenShadowRoots", scanStart);
  const verifyStart = contentScript.indexOf("  function hasUnhiddenMatches(root) {");
  const verifyEnd = contentScript.indexOf("\n  function cancelRecoveryForInteraction", verifyStart);
  const livePanelScan = contentScript.slice(scanStart, scanEnd);
  const recoveryPanelCheck = contentScript.slice(verifyStart, verifyEnd);

  for (const rule of [
    /panelText\.length <= headingText\.length \+ 1/,
    /panelText\.length > 15000/
  ]) {
    assert.match(livePanelScan, rule);
    assert.match(recoveryPanelCheck, rule);
  }
  assert.match(recoveryPanelCheck, /candidates\.add\(current\)[\s\S]*break;/);
});
