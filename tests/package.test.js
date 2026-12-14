"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const crypto = require("node:crypto");
const { spawnSync } = require("node:child_process");

test("pins setup-node to the immutable stable v7.1.0 release", () => {
  const workflow = fs.readFileSync(path.join(__dirname, "..", ".github", "workflows", "validate.yml"), "utf8");
  assert.match(
    workflow,
    /uses: actions\/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7\.1\.0/
  );
});


test("package verification checks a saved archive listing without grep -q pipelines", () => {
  const script = fs.readFileSync(path.join(__dirname, "..", "scripts", "package.sh"), "utf8");
  assert.match(script, /unzip -Z1 "\$ARCHIVE" > "\$ARCHIVE_CONTENTS_FILE"/);
  assert.match(script, /grep -Fx "\$required" "\$ARCHIVE_CONTENTS_FILE" >\/dev\/null/);
  assert.match(script, /grep -E ".*" "\$ARCHIVE_CONTENTS_FILE" >\/dev\/null/);
  assert.match(script, /node "\$ROOT_DIR\/scripts\/write-checksum\.js" "\$ARCHIVE" "\$OUTPUT_DIR\/SHA256SUMS\.txt"/);
  assert.doesNotMatch(script, /unzip -Z1 "\$ARCHIVE"\s*\|/);
});


test("normalises release ZIP timestamps and sorts archive entries", () => {
  const script = fs.readFileSync(path.join(__dirname, "..", "scripts", "package.sh"), "utf8");
  assert.match(script, /export TZ=UTC/);
  assert.match(script, /touch -t 200001010000/);
  assert.match(script, /LC_ALL=C sort/);
  assert.match(script, /zip -X -q "\$ARCHIVE" -@/);
  assert.doesNotMatch(script, /zip -q -r/, "The package must not depend on filesystem traversal order.");
});


test("writes a SHA-256 sidecar for the exact release archive", () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "hide-gemini-checksum-"));
  const archivePath = path.join(tempDir, "ai-feature-hider-1.4.1.zip");
  const checksumPath = path.join(tempDir, "SHA256SUMS.txt");
  const archiveBytes = Buffer.from("test release archive bytes", "utf8");

  try {
    fs.writeFileSync(archivePath, archiveBytes);
    const result = spawnSync(process.execPath, [
      path.join(__dirname, "..", "scripts", "write-checksum.js"),
      archivePath,
      checksumPath
    ], { encoding: "utf8" });

    assert.equal(result.status, 0, result.stderr);
    const expectedHash = crypto.createHash("sha256").update(archiveBytes).digest("hex");
    assert.equal(
      fs.readFileSync(checksumPath, "utf8"),
      expectedHash + "  " + path.basename(archivePath) + "\n"
    );
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});


test("the Google Chrome job consumes the one checksum-verified release artifact", () => {
  const workflow = fs.readFileSync(path.join(__dirname, "..", ".github", "workflows", "validate.yml"), "utf8");
  const validateStart = workflow.indexOf("  validate:");
  const matrixStart = workflow.indexOf("  browser-matrix:");
  assert.ok(validateStart >= 0 && matrixStart > validateStart, "Validation and browser-matrix jobs must exist.");

  const validateJob = workflow.slice(validateStart, matrixStart);
  const browserMatrix = workflow.slice(matrixStart);
  assert.match(validateJob, /npm run package/);
  assert.match(validateJob, /dist\/\*\.zip/);
  assert.match(validateJob, /dist\/SHA256SUMS\.txt/);
  assert.match(validateJob, /retention-days: 90/);

  assert.match(browserMatrix, /needs: validate/);
  assert.match(browserMatrix, /actions\/download-artifact@[0-9a-f]{40}/);
  const actionUses = [...workflow.matchAll(/^\s*uses:\s*actions\/[^@\s]+@([0-9a-f]{40})(?:\s+#\s+v[0-9.]+)?\s*$/gm)];
  assert.ok(actionUses.length >= 4, "Every GitHub-maintained action must be pinned to a full commit SHA.");
  assert.doesNotMatch(workflow, /^\s*uses:\s*actions\/[^@\s]+@v[0-9]/m, "Floating GitHub Actions version tags are not allowed.");
  assert.match(browserMatrix, /sha256sum --check SHA256SUMS\.txt/);
  assert.doesNotMatch(browserMatrix, /npm run package/, "The Chrome job must not rebuild a different ZIP.");
});

test("release package includes bundled product images and Google-served site favicons", () => {
  const script = fs.readFileSync(path.join(__dirname, "..", "scripts", "package.sh"), "utf8");
  const fetchScript = fs.readFileSync(path.join(__dirname, "..", "scripts", "fetch-service-favicons.js"), "utf8");
  const faviconConfig = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets", "service-icons", "favicons.json"), "utf8"));
  assert.match(script, /cp -R "\$ROOT_DIR\/assets\/service-icons\/\." "\$STAGE_DIR\/assets\/service-icons\/"/);
  assert.match(script, /command -v curl/);
  assert.match(script, /node "\$ROOT_DIR\/scripts\/fetch-service-favicons\.js" "\$STAGE_DIR\/assets\/service-icons"/);
  assert.match(script, /site_icon/);
  assert.match(script, /new Set\(Object\.values\(config\.serviceFavicons\)\)/);
  assert.match(script, /assets\/service-icons\/\$\{site_icon\}/);
  assert.equal(Object.keys(faviconConfig.serviceFavicons).length, 19);
  assert.equal(new Set(Object.values(faviconConfig.serviceFavicons)).size, 10);
  assert.match(fetchScript, /https:\/\/www\.google\.com\/s2\/favicons/);
  assert.match(fetchScript, /searchParams\.set\("alt", "404"\)/);
  assert.match(fetchScript, /searchParams\.set\("sz", "128"\)/);
  assert.match(fetchScript, /favicon\.ico/);
  assert.match(fetchScript, /apple-touch-icon\.png/);
  assert.match(fetchScript, /convertToPng/);
  assert.match(script, /apt-get install -y imagemagick librsvg2-bin/);
  assert.match(script, /THIRD_PARTY_NOTICES/);
  assert.match(script, /THESVG-MIT-LICENSE\.txt/);
  assert.match(script, /GILBARBARA-LOGOS-CC0\.txt/);
  assert.doesNotMatch(script, /https?:\/\//,
    "The extension package script stages images locally; the popup never fetches them at runtime.");
});


test("store promotional artwork references real local product images and the extension palette", () => {
  const promo = fs.readFileSync(path.join(__dirname, "..", "store-assets", "promo.svg"), "utf8");
  for (const icon of ["gmail-2026.svg", "drive-2026.svg", "docs-2026.svg", "sheets-2026.svg", "meet-2026.svg", "youtube.svg"]) {
    assert.ok(promo.includes('data-service-icon="' + icon + '"'), "Missing local product image: " + icon);
  }
  assert.match(promo, /#176b5b/);
  assert.doesNotMatch(promo, />(?:GM|DR|DC|SH|MT|YT)</, "The promo must not use the old initials badges.");
  assert.doesNotMatch(promo, /<image\b|\shref=/i, "The promo must not load remote images.");
});

test("release package stages and verifies the active-tab helper used by both settings views", () => {
  const script = fs.readFileSync(path.join(__dirname, "..", "scripts", "package.sh"), "utf8");
  assert.match(script, /cp "\$ROOT_DIR\/src\/storage\.js" "\$ROOT_DIR\/src\/active-tab\.js"/,
    "The helper loaded by popup.html and options.html must be copied into the staged extension.");
  assert.match(script, /for required in .*src\/storage\.js src\/active-tab\.js/,
    "Archive integrity checks must require the active-tab helper.");
});


test("release package stages and verifies the automatic reload recovery worker", () => {
  const script = fs.readFileSync(path.join(__dirname, "..", "scripts", "package.sh"), "utf8");
  assert.match(script, /"\$ROOT_DIR\/src\/background\.js"/,
    "The Manifest V3 service worker must be copied into the release archive.");
  assert.match(script, /for required in .*src\/background\.js/,
    "The archive integrity checks must require the recovery worker.");
});


test("release package stages and verifies every manifest-declared content script", () => {
  const script = fs.readFileSync(path.join(__dirname, "..", "scripts", "package.sh"), "utf8");
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
  const copyCommand = script.split("\n").find((line) =>
    line.startsWith('cp "$ROOT_DIR/src/storage.js"')
  );
  assert.ok(copyCommand, "The package staging command must explicitly copy source scripts.");
  for (const contentScript of manifest.content_scripts || []) {
    for (const filename of contentScript.js || []) {
      assert.ok(copyCommand.includes('"$ROOT_DIR/' + filename + '"'),
        "The package staging command must copy manifest script " + filename);
    }
  }
  assert.match(script, /Independently verify every manifest-referenced script/);
  assert.match(script, /manifest\.content_scripts/);
  assert.match(script, /Archive is missing manifest-referenced files/);
  assert.match(script, /src\/search-mode\.js/);
});

test("the CI browser verification target is Google Chrome only", () => {
  const workflow = fs.readFileSync(path.join(__dirname, "..", ".github", "workflows", "validate.yml"), "utf8");
  const matrixStart = workflow.indexOf("  browser-matrix:");
  assert.ok(matrixStart >= 0, "The browser verification job must exist.");
  const browserJob = workflow.slice(matrixStart);
  assert.match(browserJob, /id: chrome[\s\S]*name: Google Chrome/);
  for (const id of ["edge", "brave", "vivaldi", "opera-one", "opera-gx"]) {
    assert.doesNotMatch(browserJob, new RegExp("id: " + id + "(?:\\s|$)"), "Do not install or test " + id + " in this Chrome-only project.");
  }
});
