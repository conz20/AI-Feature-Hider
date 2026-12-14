"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawnSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const popupScript = fs.readFileSync(path.join(root, "popup.js"), "utf8");
const faviconConfig = JSON.parse(
  fs.readFileSync(path.join(root, "assets", "service-icons", "favicons.json"), "utf8")
);
const faviconFetchScript = path.join(root, "scripts", "fetch-service-favicons.js");

function getIconMappings() {
  const start = popupScript.indexOf("const SERVICE_ICON_FILES = {");
  const end = popupScript.indexOf("\n};", start);
  assert.ok(start >= 0 && end > start, "Popup must define local service icon mappings.");
  return [...popupScript.slice(start, end).matchAll(/^\s*([A-Za-z][A-Za-z0-9]*):\s*"([^"]+)",?$/gm)]
    .map((match) => ({ id: match[1], file: match[2] }));
}

test("all bundled SVG service artwork uses explicit colours, never black or currentColor", () => {
  const iconDirectory = path.join(__dirname, "..", "assets", "service-icons");
  const svgFiles = fs.readdirSync(iconDirectory).filter((file) => file.endsWith(".svg"));
  assert.ok(svgFiles.length > 0, "expected bundled SVG service artwork");

  for (const file of svgFiles) {
    const svg = fs.readFileSync(path.join(iconDirectory, file), "utf8");
    assert.doesNotMatch(svg, /fill\s*=\s*["']currentColor["']/i, file + " must not inherit currentColor");
    assert.doesNotMatch(svg, /fill\s*=\s*["'](?:#000(?:000)?|black)["']/i, file + " must not render as black");
  }
});

test("all service image mappings cover 49 service rows and the shared Workspace row", () => {
  const mappings = getIconMappings();
  assert.equal(mappings.length, 49);
  assert.equal(new Set(mappings.map((entry) => entry.id)).size, 49,
    "Every service must have exactly one image mapping.");
  assert.equal(new Set(mappings.map((entry) => entry.file)).size, 39,
    "The 19 site-favicon rows reuse a shared file where services share a hostname.");
  assert.equal(mappings.filter((entry) => entry.file.endsWith(".svg")).length, 30);
  assert.equal(mappings.filter((entry) => entry.file.endsWith(".png")).length, 19);
  for (const entry of mappings) {
    assert.match(entry.file, /^[A-Za-z0-9-]+\.(?:svg|png)$/,
      "Icons must use safe local filenames: " + entry.file);
  }
});

test("the 30 existing product SVG assets are bundled locally and contain safe SVG content", () => {
  const mappings = getIconMappings().filter((entry) => entry.file.endsWith(".svg"));
  assert.equal(mappings.length, 30);

  for (const entry of mappings) {
    const iconPath = path.join(root, "assets", "service-icons", entry.file);
    assert.ok(fs.existsSync(iconPath), "Missing local SVG for " + entry.id + ": " + entry.file);
    const svg = fs.readFileSync(iconPath, "utf8");
    assert.match(svg, /^\s*(?:<\?xml[^>]*>\s*)?<svg\b/i, "Icon must be an SVG document: " + entry.file);
    assert.doesNotMatch(svg, /<script\b|<foreignObject\b|<iframe\b/i,
      "Bundled service icons must not execute embedded code: " + entry.file);
    assert.doesNotMatch(svg, /(?:href|xlink:href)\s*=\s*["']https?:\/\//i,
      "Bundled service icons must not load remote resources: " + entry.file);
  }
});

test("the 19 PNG service mappings resolve to 10 distinct site and app icon files", () => {
  const mappings = getIconMappings().filter((entry) => entry.file.endsWith(".png"));
  const sources = faviconConfig.serviceFavicons;
  const uniqueHosts = [...new Set(Object.values(sources))];
  assert.equal(mappings.length, 19);
  assert.equal(Object.keys(sources).length, 19);
  assert.equal(uniqueHosts.length, 10);
  assert.deepEqual(mappings.map((entry) => entry.id).sort(), Object.keys(sources).sort());

  for (const entry of mappings) {
    assert.equal(entry.file, sources[entry.id].replace(/\./g, "-") + ".png");
    assert.match(sources[entry.id], /^[a-z0-9.-]+$/,
      "Invalid favicon source hostname for " + entry.id);
  }

  for (const [serviceId, expectedHost] of [
    ["labsApp", "labs.google"],
    ["stitchApp", "stitch.withgoogle.com"],
    ["projectGenieApp", "labs.google"],
    ["pillowfortApp", "labs.google"],
    ["tabletopApp", "labs.google"],
    ["discoApp", "labs.google"],
    ["playgroundApp", "labs.google"],
    ["puttyApp", "labs.google"],
    ["labsScienceApp", "labs.google"],
    ["stitchLoopApp", "stitch.withgoogle.com"],
    ["ccApp", "labs.google"],
  ]) {
    assert.equal(sources[serviceId], expectedHost);
  }
});

test("Google Flow uses its specific app icon before the shared site favicon", () => {
  const source = fs.readFileSync(faviconFetchScript, "utf8");
  const flowIcon = source.indexOf("Google Flow Beta app icon from Apple TestFlight");
  const s2Favicon = source.indexOf("Google's S2 favicon service");
  assert.ok(flowIcon >= 0 && s2Favicon > flowIcon,
    "The Flow app icon must be tried before the generic Flow site favicon.");
});

test("site and app image downloads reject non-square or out-of-range PNGs", () => {
  const source = fs.readFileSync(faviconFetchScript, "utf8");
  assert.match(source, /width !== height/, "Every downloaded site/app image must be square.");
  assert.match(source, /width < 16 \|\| height < 16 \|\| width > 1024 \|\| height > 1024/,
    "Downloaded images must stay within the supported size range.");
});

test("the favicon build script creates all 10 host PNGs without contacting the network in tests", () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "hide-gemini-favicons-"));
  const fakeBin = path.join(tempDir, "bin");
  const outputDir = path.join(tempDir, "icons");
  fs.mkdirSync(fakeBin, { recursive: true });

  const mockCurl = path.join(fakeBin, "curl");
  const curlLog = path.join(tempDir, "curl-requests.txt");
  const mockCurlSource = [
    "#!/usr/bin/env node",
    'const fs = require("node:fs");',
    "const args = process.argv.slice(2);",
    'const outputIndex = args.indexOf("--output");',
    "const url = args.find((argument) => argument.startsWith('https://')) || '';",
    "if (outputIndex < 0 || !args[outputIndex + 1]) process.exit(2);",
    "if (process.env.FAVICON_CURL_LOG) fs.appendFileSync(process.env.FAVICON_CURL_LOG, url + '\\n');",
    "if (url.includes('s2/favicons') && (url.includes('stitch.withgoogle.com') || url.includes('flow.google'))) process.exit(22);",
    "const png = Buffer.alloc(160);",
    "Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png, 0);",
    "png.writeUInt32BE(16, 16);",
    "png.writeUInt32BE(16, 20);",
    "fs.writeFileSync(args[outputIndex + 1], png);"
  ].join("\n");
  const mockMagick = path.join(fakeBin, "magick");
  const mockMagickSource = [
    "#!/usr/bin/env node",
    'const fs = require("node:fs");',
    "const args = process.argv.slice(2);",
    "const outputPath = args[args.length - 1];",
    "const png = Buffer.alloc(160);",
    "Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png, 0);",
    "png.writeUInt32BE(16, 16);",
    "png.writeUInt32BE(16, 20);",
    "fs.writeFileSync(outputPath, png);"
  ].join("\n");
  fs.writeFileSync(mockMagick, mockMagickSource);
  fs.chmodSync(mockMagick, 0o755);
  fs.writeFileSync(mockCurl, mockCurlSource);
  fs.chmodSync(mockCurl, 0o755);

  try {
    const result = spawnSync(process.execPath, [faviconFetchScript, outputDir], {
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: fakeBin + path.delimiter + (process.env.PATH || ""),
        FAVICON_CURL_LOG: curlLog
      }
    });

    assert.equal(result.status, 0, result.stderr);
    const requests = fs.readFileSync(curlLog, "utf8");
    assert.match(requests, /https:\/\/stitch\.withgoogle\.com\/favicon\.ico/);
    assert.match(requests, /https:\/\/is1-ssl\.mzstatic\.com\/image\/thumb\/Purple221\/v4\/cc\/83\/72\/cc8372f7-fc0b-dba6-69bd-bcc7a1346d07\/AppIcon-0-0-1x_U007emarketing-0-0-0-8-0-0-0-0-85-220\.png\/512x512bb\.png/);
    const pngFiles = fs.readdirSync(outputDir).filter((name) => name.endsWith(".png"));
    const hosts = [...new Set(Object.values(faviconConfig.serviceFavicons))];
    assert.equal(pngFiles.length, 10);
    assert.deepEqual(
      pngFiles.sort(),
      hosts.map((host) => host.replace(/\./g, "-") + ".png").sort()
    );

    for (const host of hosts) {
      const file = path.join(outputDir, host.replace(/\./g, "-") + ".png");
      const bytes = fs.readFileSync(file);
      assert.deepEqual([...bytes.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      assert.equal(bytes.readUInt32BE(16), 16);
      assert.equal(bytes.readUInt32BE(20), 16);
    }
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test("all service rows render their matching local image with no monogram fallback", () => {
  assert.match(popupScript, /function makeServiceIcon\(id\)/);
  assert.match(popupScript, /SERVICE_ICON_FILES\[id\]/);
  assert.match(popupScript, /icon\.src = "assets\/service-icons\/" \+ file/);
  assert.match(popupScript, /copy\.append\(makeServiceIcon\(id\)\)/);
  assert.doesNotMatch(popupScript, /SERVICE_FALLBACK_LABELS|service-icon-fallback|https?:\/\//);
});

test("the extension documents all upstream icon sources and Google favicon usage", () => {
  const mitNotice = path.join(root, "THIRD_PARTY_NOTICES", "THESVG-MIT-LICENSE.txt");
  const cc0Notice = path.join(root, "THIRD_PARTY_NOTICES", "GILBARBARA-LOGOS-CC0.txt");
  const sourceNotes = path.join(root, "assets", "service-icons", "README.md");
  const sourceText = fs.readFileSync(sourceNotes, "utf8");
  assert.ok(fs.existsSync(mitNotice), "Include the upstream MIT licence text.");
  assert.ok(fs.existsSync(cc0Notice), "Include the CC0 source licence.");
  assert.match(fs.readFileSync(mitNotice, "utf8"), /MIT License/);
  assert.match(fs.readFileSync(mitNotice, "utf8"), /Copyright \(c\) 2025 thesvg\.org/);
  assert.match(sourceText, /glincker\/thesvg/);
  assert.match(sourceText, /Google LLC/);
  assert.match(sourceText, /s2\/favicons/);
  assert.match(sourceText, /favicon-in-search/);
});


test("Google Photos and Google Ads use the bundled full-colour CC0 brand artwork", () => {
  const iconDirectory = path.join(root, "assets", "service-icons");
  const photos = fs.readFileSync(path.join(iconDirectory, "photos.svg"), "utf8");
  const ads = fs.readFileSync(path.join(iconDirectory, "ads.svg"), "utf8");

  assert.match(photos, /<title>Google Photos/);
  assert.equal((photos.match(/<path\b/g) || []).length, 4,
    "Google Photos should retain its four rounded pinwheel petals.");
  assert.equal((photos.match(/<radialGradient\b/g) || []).length, 4,
    "Google Photos should retain the four multicolour gradient treatments.");
  for (const colour of ["#7acaff", "#00b054", "#fded1c", "#feca01", "#ff81d0", "#ff4041", "#aaa7ff", "#2f89ff"]) {
    assert.ok(photos.includes(colour), "Google Photos is missing a gradient colour: " + colour);
  }

  assert.equal((ads.match(/<path\b/g) || []).length, 2,
    "Google Ads must retain both ribbon segments.");
  assert.equal((ads.match(/<ellipse\b/g) || []).length, 1,
    "Google Ads must retain its green circular base.");
  for (const colour of ["#FBBC04", "#4285F4", "#34A853"]) {
    assert.ok(ads.includes(colour), "Google Ads is missing brand colour " + colour);
  }
});
