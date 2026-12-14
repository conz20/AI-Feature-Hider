"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { existsSync, readFileSync } = require("node:fs");
const { join } = require("node:path");

const manifest = JSON.parse(readFileSync(join(__dirname, "..", "manifest.json"), "utf8"));

const supportedSearchDomains = [
  "google.com",
  "google.ad",
  "google.ae",
  "google.com.af",
  "google.com.ag",
  "google.al",
  "google.am",
  "google.co.ao",
  "google.com.ar",
  "google.as",
  "google.at",
  "google.com.au",
  "google.az",
  "google.ba",
  "google.com.bd",
  "google.be",
  "google.bf",
  "google.bg",
  "google.com.bh",
  "google.bi",
  "google.bj",
  "google.com.bn",
  "google.com.bo",
  "google.com.br",
  "google.bs",
  "google.bt",
  "google.co.bw",
  "google.by",
  "google.com.bz",
  "google.ca",
  "google.cd",
  "google.cf",
  "google.cg",
  "google.ch",
  "google.ci",
  "google.co.ck",
  "google.cl",
  "google.cm",
  "google.cn",
  "google.com.co",
  "google.co.cr",
  "google.com.cu",
  "google.cv",
  "google.com.cy",
  "google.cz",
  "google.de",
  "google.dj",
  "google.dk",
  "google.dm",
  "google.com.do",
  "google.dz",
  "google.com.ec",
  "google.ee",
  "google.com.eg",
  "google.es",
  "google.com.et",
  "google.fi",
  "google.com.fj",
  "google.fm",
  "google.fr",
  "google.ga",
  "google.ge",
  "google.gg",
  "google.com.gh",
  "google.com.gi",
  "google.gl",
  "google.gm",
  "google.gr",
  "google.com.gt",
  "google.gy",
  "google.com.hk",
  "google.hn",
  "google.hr",
  "google.ht",
  "google.hu",
  "google.co.id",
  "google.ie",
  "google.co.il",
  "google.im",
  "google.co.in",
  "google.iq",
  "google.is",
  "google.it",
  "google.je",
  "google.com.jm",
  "google.jo",
  "google.co.jp",
  "google.co.ke",
  "google.com.kh",
  "google.ki",
  "google.kg",
  "google.co.kr",
  "google.com.kw",
  "google.kz",
  "google.la",
  "google.com.lb",
  "google.li",
  "google.lk",
  "google.co.ls",
  "google.lt",
  "google.lu",
  "google.lv",
  "google.com.ly",
  "google.co.ma",
  "google.md",
  "google.me",
  "google.mg",
  "google.mk",
  "google.ml",
  "google.com.mm",
  "google.mn",
  "google.com.mt",
  "google.mu",
  "google.mv",
  "google.mw",
  "google.com.mx",
  "google.com.my",
  "google.co.mz",
  "google.com.na",
  "google.com.ng",
  "google.com.ni",
  "google.ne",
  "google.nl",
  "google.no",
  "google.com.np",
  "google.nr",
  "google.nu",
  "google.co.nz",
  "google.com.om",
  "google.com.pa",
  "google.com.pe",
  "google.com.pg",
  "google.com.ph",
  "google.com.pk",
  "google.pl",
  "google.pn",
  "google.com.pr",
  "google.ps",
  "google.pt",
  "google.com.py",
  "google.com.qa",
  "google.ro",
  "google.ru",
  "google.rw",
  "google.com.sa",
  "google.com.sb",
  "google.sc",
  "google.se",
  "google.com.sg",
  "google.sh",
  "google.si",
  "google.sk",
  "google.com.sl",
  "google.sn",
  "google.so",
  "google.sm",
  "google.sr",
  "google.st",
  "google.com.sv",
  "google.td",
  "google.tg",
  "google.co.th",
  "google.com.tj",
  "google.tl",
  "google.tm",
  "google.tn",
  "google.to",
  "google.com.tr",
  "google.tt",
  "google.com.tw",
  "google.co.tz",
  "google.com.ua",
  "google.co.ug",
  "google.co.uk",
  "google.com.uy",
  "google.co.uz",
  "google.com.vc",
  "google.co.ve",
  "google.co.vi",
  "google.com.vn",
  "google.vu",
  "google.ws",
  "google.rs",
  "google.co.za",
  "google.co.zm",
  "google.co.zw",
  "google.cat"
];

test("uses Manifest V3 and the expected extension identity", () => {
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, "AI Feature Hider for Google Workspace™");
  assert.equal(manifest.short_name, "AI Feature Hider");
  assert.equal(manifest.version, "1.6.4");
});

test("uses the Gemini sparkle with a separate red blocked slash", () => {
  const iconSource = readFileSync(join(__dirname, "..", "icons", "icon.svg"), "utf8");
  assert.match(iconSource, /Gemini blocked/);
  for (const color of ["#EA4335", "#4285F4", "#34A853", "#FBBC04"]) {
    assert.ok(iconSource.includes(color), "Missing Gemini brand colour " + color);
  }
  assert.match(iconSource, /<path d="M20 108 L108 20" fill="none" stroke="#EA4335"/);
  assert.match(iconSource, /<path d="M20 108 L108 20" fill="none" stroke="#FFFFFF"/);
});

test("includes the required extension icon sizes", () => {
  for (const size of [16, 32, 48, 128]) {
    const filename = "icon-" + size + ".png";
    const iconPath = join(__dirname, "..", "icons", filename);
    assert.ok(existsSync(iconPath), "Missing " + size + "px icon");
    const icon = readFileSync(iconPath);
    assert.equal(icon.toString("hex", 0, 8), "89504e470d0a1a0a", "Invalid PNG signature: " + filename);
    assert.equal(icon.readUInt32BE(16), size, "Incorrect PNG width: " + filename);
    assert.equal(icon.readUInt32BE(20), size, "Incorrect PNG height: " + filename);
    assert.ok(manifest.icons[String(size)], "Manifest is missing the " + size + "px icon");
  }
  assert.equal(manifest.action.default_icon, "icons/icon-32.png");
  assert.equal(manifest.action.default_title, "AI Feature Hider — Hide Google AI");
});

test("covers every Google Search domain in Google's published supported-domain list", () => {
  const [contentScript] = manifest.content_scripts;
  const expected = supportedSearchDomains.flatMap((domain) =>
    [domain, `www.${domain}`].flatMap((host) => [
      `https://${host}/`,
      `https://${host}/search*`,
      `https://${host}/ai*`,
      `https://${host}/shopping*`
    ])
  );
  const searchPatterns = contentScript.matches.filter((pattern) =>
    /google\.[^/]+\/(?:$|search|ai|shopping)/.test(pattern)
  );
  assert.deepEqual(searchPatterns.sort(), expected.sort());
  assert.equal(supportedSearchDomains.length, 187);
});

test("does not grant broad Google or all-site access", () => {
  const [contentScript] = manifest.content_scripts;
  assert.equal(contentScript.matches.some((pattern) => pattern.includes("*://*")), false);
  assert.equal(contentScript.matches.some((pattern) => pattern === "https://*.google.com/*"), false);
  assert.equal(contentScript.matches.some((pattern) => pattern.startsWith("http://")), false);
  assert.equal(contentScript.matches.every((pattern) => pattern.startsWith("https://")), true);
  assert.equal(contentScript.matches.some((pattern) => pattern.includes("://*.")), false);
});

test("preserves the other explicitly supported Google services", () => {
  const [contentScript] = manifest.content_scripts;
  for (const pattern of [
    "https://mail.google.com/*",
    "https://drive.google.com/*",
    "https://docs.google.com/*",
    "https://calendar.google.com/*",
    "https://meet.google.com/*",
    "https://chat.google.com/*",
    "https://keep.google.com/*",
    "https://sites.google.com/*",
    "https://forms.google.com/*",
    "https://www.youtube.com/*",
    "https://youtube.com/*",
    "https://m.youtube.com/*",
    "https://studio.youtube.com/*",
    "https://analytics.google.com/*",
    "https://ads.google.com/*",
    "https://console.cloud.google.com/*",
    "https://developers.google.com/*",
    "https://studio.firebase.google.com/*",
    "https://shopping.google.com/*",
    "https://maps.google.com/*",
    "https://photos.google.com/*",
    "https://gemini.google.com/*",
    "https://notebooklm.google.com/*",
    "https://aistudio.google.com/*",
    "https://labs.google/*",
    "https://vids.google.com/*",
    "https://labs.google.com/*",
    "https://jules.google/*",
    "https://stitch.withgoogle.com/*",
    "https://opal.google/*",
    "https://voice.google.com/*",
    "https://studio.workspace.google.com/*",
    "https://flow.google/*",
    "https://flowmusic.app/*",
    "https://www.flowmusic.app/*",
    "https://stax.withgoogle.com/*",
    "https://learnyourway.withgoogle.com/*",
    "https://research.google.com/p/vantage*",
    "https://stitch.google/*",
    "https://colab.research.google.com/*"
  ]) assert.ok(contentScript.matches.includes(pattern), `Missing ${pattern}`);
});

test("uses active-tab-only injection permissions plus local storage", () => {
  assert.deepEqual(manifest.permissions, ["activeTab", "scripting", "storage"]);
  assert.equal(manifest.optional_permissions, undefined);
  assert.equal(manifest.action.default_popup, "popup.html");
  assert.equal(manifest.host_permissions, undefined);
});

test("loads the storage adapter and active-tab helper with the automatic reload-recovery worker", () => {
  const popup = readFileSync(join(__dirname, "..", "popup.html"), "utf8");
  const [contentScript] = manifest.content_scripts;
  assert.deepEqual(contentScript.js, ["src/storage.js", "src/gemini-matcher.js", "src/search-mode.js", "src/content.js"]);
  assert.deepEqual(contentScript.css, ["src/hide-gemini.css"]);
  assert.equal(contentScript.run_at, "document_start");
  assert.match(popup, /<script src="src\/storage\.js"><\/script>/);
  assert.ok(popup.includes('<script src="src/active-tab.js"></script>'));
  const options = readFileSync(join(__dirname, "..", "options.html"), "utf8");
  assert.ok(options.includes('<script src="src/active-tab.js"></script>'));
  assert.deepEqual(manifest.background, { service_worker: "src/background.js" });
});

test("keeps the Chrome Web Store build free of browser-specific store metadata", () => {
  assert.equal(manifest.browser_specific_settings, undefined);
});

test("popup is one scrollable page with service-level and feature-level switches", () => {
  const popup = readFileSync(join(__dirname, "..", "popup.html"), "utf8");
  const script = readFileSync(join(__dirname, "..", "popup.js"), "utf8");
  const styles = readFileSync(join(__dirname, "..", "popup.css"), "utf8");
  assert.match(popup, /id="master"/);
  assert.match(popup, /id="services"/);
  assert.doesNotMatch(popup, /id="features"/);
  assert.ok(script.includes("const SERVICE_FEATURE_IDS"));
  assert.ok(script.includes("function renderProductGroup"));
  assert.ok(script.includes('masterLabel.textContent = "Hide all"'));
  assert.ok(styles.includes("overflow-y:auto"));
  assert.ok(script.includes("HideGeminiStorage.getStorageArea"));
  assert.ok(script.includes("Google Search"));
  assert.ok(script.includes("const SERVICE_LIST"));
  for (const service of ["search","shopping","gmail","drive","sheets","slides","calendar","meet","chat","keep","sites","forms","youtube","youtubeStudio","maps","photos","ads","cloud","developers","analytics","vids","firebaseStudioApp","geminiApp","notebooklmApp","aiStudioApp","labsApp","pomelliApp","stitchApp","opalApp","julesApp","voice","workspaceStudio","flowApp","flowMusicApp","projectGenieApp","staxApp","learnYourWayApp","vantageApp","pillowfortApp","tabletopApp","discoApp","playgroundApp","puttyApp","labsScienceApp","stitchLoopApp","colab","ccApp"]) assert.ok(script.includes(`["${service}"`), `Missing ${service} service switch`);
  for (const feature of ["panel","askbutton","otherAI","workspaceAgent","bottombar","refine","menus","listen","sidetools","drivechip","drivemenu","compose","overview","aimode","searchPersonal","searchTryOn","shoppingTryOn","gmailInbox","gmailVoice","driveOverview","driveAudio","docsCreate","sheetsFunction","sheetsFill","sheetsCanvas","sheetsAnalyze","slidesVideo","slidesImages","meetNotes","meetTranslation","chatGemini","keepVoice","formsGemini","youtubeAsk","youtubeSummary","youtubeDubbing","studioAssistant","studioAssets","mapsAsk","mapsNavigation","photosAsk","photosCreate","calendarGemini","adsCreate","cloudAssist","developerAI","analyticsAI","geminiApp","notebooklmApp","aiStudioApp","labsApp","vidsVideo","vidsVoice","vidsMedia","pomelliApp","stitchApp","opalApp","julesApp","voiceNotes","workspaceStudioAI","flowApp","flowMusicApp","projectGenieApp","staxApp","learnYourWayApp","vantageApp","pillowfortApp","tabletopApp","discoApp","playgroundApp","puttyApp","labsScienceApp","stitchLoopApp","colabAI","ccApp"]) assert.ok(script.includes(`"${feature}"`), `Missing ${feature} toggle`);
  assert.equal(manifest.options_ui.page, "options.html");
  assert.equal(manifest.options_ui.open_in_tab, true);
  assert.match(popup, /id="open-options"/);
  assert.ok(script.includes("chrome.runtime.openOptionsPage"));

  const options = readFileSync(join(__dirname, "..", "options.html"), "utf8");
  assert.match(options, /id="master"/);
  assert.match(options, /id="services"/);
  assert.doesNotMatch(options, /id="features"/);
  assert.ok(options.includes("Choose what to hide and what to keep visible"));
  assert.ok(options.includes('src="src/storage.js"'));
});
test("popup includes the expanded feature settings for Google Workspace and Labs", () => {
  const script = readFileSync(join(__dirname, "..", "popup.js"), "utf8");
  for (const id of ["gmailSchedule","driveCatchup","driveOrganize","formsGenerateQuestions","formsSummarize","meetAsk","meetBackground","meetStudioEffects","meetAdaptiveAudio","chatAsk","chatSummaries","chatFiles","chatTranslation","labsScienceApp"]) {
    assert.ok(script.includes(`"${id}"`), `Missing ${id} popup switch`);
  }
});

test("every popup switch has a matching matcher entry and unique ID", () => {
  const popup = readFileSync(join(__dirname, "..", "popup.js"), "utf8");
  const matcher = readFileSync(join(__dirname, "..", "src", "gemini-matcher.js"), "utf8");
  const featureStart = popup.indexOf("const GROUPS");
  const serviceStart = popup.indexOf("const SERVICE_LIST");
  const featureEnd = serviceStart;
  const serviceEnd = popup.indexOf("const featureIds", serviceStart);
  const featureBlock = popup.slice(featureStart, featureEnd);
  const serviceBlock = popup.slice(serviceStart, serviceEnd);
  const features = [...featureBlock.matchAll(/\["([A-Za-z][A-Za-z0-9]+)",\s*"/g)].map((match) => match[1]);
  const services = [...serviceBlock.matchAll(/^\s*\["([A-Za-z][A-Za-z0-9]+)",\s*"/gm)].map((match) => match[1]);
  assert.equal(features.length, 89);
  assert.equal(new Set(features).size, features.length, "Feature IDs must be unique");
  assert.equal(services.length, 48);
  assert.equal(new Set(services).size, services.length, "Service IDs must be unique");

  const featureMatcherStart = matcher.indexOf("function featureFor(");
  const featureMatcherEnd = matcher.indexOf("function featureEnabled(", featureMatcherStart);
  const pageMatcherStart = matcher.indexOf("function shouldHidePage(");
  const pageMatcherEnd = matcher.indexOf("const api =", pageMatcherStart);
  const serviceMatcherStart = matcher.indexOf("function serviceFor(");
  const serviceMatcherEnd = matcher.indexOf("function patternsForService(", serviceMatcherStart);
  assert.ok(featureMatcherStart >= 0 && featureMatcherEnd > featureMatcherStart, "Feature matcher must exist.");
  assert.ok(pageMatcherStart >= 0 && pageMatcherEnd > pageMatcherStart, "Whole-page matcher must exist.");
  assert.ok(serviceMatcherStart >= 0 && serviceMatcherEnd > serviceMatcherStart, "Service matcher must exist.");

  const featureMatcher = matcher.slice(featureMatcherStart, featureMatcherEnd);
  const pageMatcher = matcher.slice(pageMatcherStart, pageMatcherEnd);
  const serviceMatcher = matcher.slice(serviceMatcherStart, serviceMatcherEnd);
  for (const id of features) {
    const hasControlRule = featureMatcher.includes(`return "${id}"`);
    const hasWholePageRule = pageMatcher.includes(`${id}: "${id}"`);
    assert.ok(hasControlRule || hasWholePageRule, `Feature switch ${id} has no matcher rule.`);
  }
  for (const id of services) {
    assert.ok(serviceMatcher.includes(`"${id}"`), `Service switch ${id} has no host/path mapping.`);
  }
});


test("prominently explains local page-data processing in the popup and full settings page", () => {
  const policyUrl = "https://github.com/conz20/AI-Feature-Hider/blob/main/PRIVACY.md";
  for (const filename of ["popup.html", "options.html"]) {
    const html = readFileSync(join(__dirname, "..", filename), "utf8");
    assert.ok(html.includes('class="privacy-notice"'), filename + " must show the privacy notice");
    assert.ok(html.toLowerCase().includes("page address"), filename + " must disclose page-address processing");
    assert.ok(html.toLowerCase().includes("labelled interface text"), filename + " must disclose interface-text processing");
    assert.ok(html.toLowerCase().includes("hostname and path, not query strings"), filename + " must explain the exact page-address fields used");
    assert.ok(html.toLowerCase().includes("only to identify and hide matching ai controls and panels"), filename + " must tie local processing to the single purpose");
    assert.ok(html.toLowerCase().includes("currently hidden labelled elements"), filename + " must disclose that some candidate text may be hidden");
    assert.ok(html.includes('href="' + policyUrl + '"'), filename + " must link to the privacy policy");
  }
});

test("privacy documents disclose locally inspected labelled and hidden interface text", () => {
  const root = join(__dirname, "..");
  for (const filename of ["PRIVACY.md", "STORE_LISTING.md"]) {
    const content = readFileSync(join(root, filename), "utf8").toLowerCase();
    assert.ok(content.includes("accessibility-labelled elements"), filename + " must describe labelled interface elements");
    assert.ok(content.includes("collapsed or currently hidden"), filename + " must disclose potentially hidden candidate text");
    assert.ok(content.includes("does not perform a general-purpose scan"), filename + " must define the limits of interface-text processing");
  }

  const listing = readFileSync(join(root, "STORE_LISTING.md"), "utf8").toLowerCase();
  const websiteContentRow = listing.split("\n").find((line) => line.startsWith("| **website content** |"));
  assert.ok(websiteContentRow, "Store privacy dashboard guidance must include the Website content category");
  assert.ok(websiteContentRow.includes("accessibility-labelled elements"), "Website content category must describe labelled candidate elements");
  assert.ok(websiteContentRow.includes("collapsed or currently hidden"), "Website content category must disclose hidden candidate text");
});

test("discloses the official Google Flow Music host outside google domains", () => {
  const root = join(__dirname, "..");
  const privacy = readFileSync(join(root, "PRIVACY.md"), "utf8");
  const listing = readFileSync(join(root, "STORE_LISTING.md"), "utf8");
  const readme = readFileSync(join(root, "README.md"), "utf8");
  for (const host of ["flowmusic.app", "www.flowmusic.app"]) {
    assert.ok(privacy.includes(host), "Privacy policy must disclose " + host);
    assert.ok(listing.includes(host), "Store listing must disclose " + host);
    assert.ok(readme.includes(host), "README must disclose " + host);
  }
  for (const filename of ["popup.html", "options.html"]) {
    const html = readFileSync(join(root, filename), "utf8");
    assert.ok(html.includes("Google Flow Music"), filename + " must name Google Flow Music in the privacy notice");
  }
});


test("labels Jules and Firebase Studio with their current legacy access windows", () => {
  const popup = readFileSync(join(__dirname, "..", "popup.js"), "utf8");
  const readme = readFileSync(join(__dirname, "..", "README.md"), "utf8");
  assert.ok(popup.includes("read-only since November 11, 2026"));
  assert.ok(popup.includes("December 31, 2026"));
  assert.ok(popup.includes("New workspace creation and signup are disabled"));
  assert.ok(popup.includes("March 22, 2027"));
  assert.ok(readme.includes("Jules became read-only on November 11, 2026"));
  assert.ok(readme.includes("disabled workspace sharing on December 2, 2026"));
});

test("states that page-data processing is strictly necessary for the extension's single purpose", () => {
  const root = join(__dirname, "..");
  for (const filename of ["PRIVACY.md", "STORE_LISTING.md"]) {
    const content = readFileSync(join(root, filename), "utf8").toLowerCase();
    assert.ok(content.includes("strictly necessary"), filename + " must limit page-data processing to what the single purpose requires");
    assert.match(content, /not (?:used )?for unrelated purposes/, filename + " must rule out unrelated use");
  }
});


test("Node package and extension manifest versions stay in sync", () => {
  const packageJson = JSON.parse(readFileSync(join(__dirname, "..", "package.json"), "utf8"));
  const manifest = JSON.parse(readFileSync(join(__dirname, "..", "manifest.json"), "utf8"));
  assert.equal(packageJson.version, manifest.version);
});
