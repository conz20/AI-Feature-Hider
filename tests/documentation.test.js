"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");

test("README does not restore the removed More navigation dropdown", () => {
  const readme = read("README.md");
  assert.equal(readme.includes('<div align="right">'), false);
  assert.equal(readme.includes("<summary>More</summary>"), false);
});

test("README does not repeat core document links in a More dropdown list", () => {
  const readmeLines = read("README.md").split(String.fromCharCode(10));
  for (const label of ["Contributing", "Security", "Licensing", "Code of Conduct"]) {
    assert.equal(readmeLines.some((line) => line.startsWith("- [" + label + "](")), false);
  }
});

test("linked contributor, security, licensing and conduct documents exist", () => {
  for (const name of ["CONTRIBUTING.md", "SECURITY.md", "LICENSING.md", "CODE_OF_CONDUCT.md"]) {
    assert.ok(fs.statSync(path.join(root, name)).isFile(), name + " must exist at the repository root.");
  }
});

test("licensing status does not claim an open-source licence exists", () => {
  const licensing = read("LICENSING.md");
  assert.match(licensing, /No software licence has been selected/);
  assert.match(licensing, /it is a notice, not a software licence/i);
  assert.match(read("README.md"), /has not been assigned an open-source software licence/i);
});

test("contributor guidance links the code of conduct and licensing status", () => {
  const contributing = read("CONTRIBUTING.md");
  assert.match(contributing, /\[Code of Conduct\]\(CODE_OF_CONDUCT\.md\)/);
  assert.match(contributing, /\[licensing status\]\(LICENSING\.md\)/);
});

test("both AI Feature Hider headers state Google Chrome-only installation and explain the SHA-256 sidecar", () => {
  for (const name of ["popup.html", "options.html"]) {
    const html = read(name);
    assert.match(html, /Google Chrome desktop only/i, name + " must identify the one supported installation browser.");
    assert.match(html, /SHA256SUMS\.txt/, name + " must explain where the GitHub test ZIP checksum is supplied.");
    assert.match(html, /actions\/workflows\/validate\.yml/, name + " must link to the verified build artifacts.");
  }
});

test("README and support instructions consistently limit installation and support to Google Chrome desktop", () => {
  const readme = read("README.md");
  const support = read("SUPPORT.md");
  assert.match(readme, /Google Chrome desktop only/i);
  assert.match(readme, /SHA256SUMS\.txt/);
  assert.match(readme, /sha256sum --check SHA256SUMS\.txt/);
  assert.doesNotMatch(readme, /For Chrome, Edge, Brave, Vivaldi, Opera One and Opera GX/i);
  assert.doesNotMatch(readme, /Supported desktop browsers and operating systems/);
  assert.match(support, /Google Chrome desktop only/i);
  assert.doesNotMatch(support, /Microsoft Edge, Brave, Vivaldi, Opera One and Opera GX/);
});

test("store and testing documentation do not instruct installation into non-Chrome browsers", () => {
  const store = read("STORE_LISTING.md");
  const testing = read("TESTING.md");
  assert.match(store, /Google Chrome desktop only/i);
  assert.doesNotMatch(store, /planned 1\.4\.2 package targets these six desktop Chromium browsers/i);
  assert.match(testing, /Google Chrome desktop is the only supported browser/i);
  assert.doesNotMatch(testing, /Automated six-browser compatibility matrix/);
  assert.doesNotMatch(testing, /Manual checks for the six Chrome Web Store target browsers/);
});
