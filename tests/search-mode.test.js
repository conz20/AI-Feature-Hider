"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { applyGoogleWebFilter, installSearchModeListener, getClassicSearchRedirect } = require("../src/search-mode.js");

function makeForm({ action = "/search", method = "get", query = true, udm = null } = {}) {
  const inputs = [];
  if (query) inputs.push({ name: "q", type: "text", value: "cats" });
  if (udm !== null) inputs.push({ name: "udm", type: "hidden", value: udm });
  const document = {
    createElement(tagName) {
      assert.equal(tagName, "input");
      return { type: "", name: "", value: "", setAttribute() {} };
    }
  };
  return {
    tagName: "FORM",
    method,
    ownerDocument: document,
    inputs,
    getAttribute(name) { return name === "action" ? action : name === "method" ? method : null; },
    querySelector(selector) {
      if (selector === 'input[name="q"]') return inputs.find((input) => input.name === "q") || null;
      if (selector === 'input[name="udm"]') return inputs.find((input) => input.name === "udm") || null;
      return null;
    },
    appendChild(input) { inputs.push(input); }
  };
}

test("redirects direct Google AI Mode routes to normal Search while preserving the query", () => {
  const matcher = {
    serviceFor(context) {
      return context && context.hostname === "www.google.com.au" ? "search" : null;
    }
  };
  const context = { hostname: "www.google.com.au", pathname: "/search" };
  assert.equal(
    getClassicSearchRedirect(
      "https://www.google.com.au/search?q=how+engines+work&udm=50&hl=en",
      context,
      { features: { aimode: true }, paused: false },
      matcher
    ),
    "https://www.google.com.au/search?q=how+engines+work&hl=en"
  );
  assert.equal(
    getClassicSearchRedirect(
      "https://www.google.com.au/ai?q=how+engines+work&hl=en",
      { hostname: "www.google.com.au", pathname: "/ai" },
      { features: { aimode: true }, paused: false },
      matcher
    ),
    "https://www.google.com.au/search?q=how+engines+work&hl=en"
  );
  assert.equal(
    getClassicSearchRedirect(
      "https://www.google.com.au/search?q=how+engines+work&udm=50&hl=en",
      context,
      { features: { aimode: true }, searchMode: "web" },
      matcher
    ),
    "https://www.google.com.au/search?q=how+engines+work&hl=en&udm=14"
  );
});

test("does not redirect AI Mode routes when the user has disabled that feature or paused hiding", () => {
  const matcher = {
    serviceFor(context) {
      return context && /^((www|images|shopping)\\.)?google\\.[a-z.]+$/i.test(context.hostname || "")
        ? "search"
        : null;
    }
  };
  const context = { hostname: "www.google.com", pathname: "/search" };
  const url = "https://www.google.com/search?q=cats&udm=50";
  assert.equal(getClassicSearchRedirect(url, context, { features: { aimode: false } }, matcher), null);
  assert.equal(getClassicSearchRedirect(url, context, { services: { search: false }, features: { aimode: true } }, matcher), null);
  assert.equal(getClassicSearchRedirect(url, context, { features: { aimode: true }, paused: true }, matcher), null);
  assert.equal(getClassicSearchRedirect("https://www.google.com/search?q=cats", context, { features: { aimode: true } }, matcher), null);
  assert.equal(getClassicSearchRedirect("https://example.com/search?q=cats&udm=50", { hostname: "example.com", pathname: "/search" }, { features: { aimode: true } }, matcher), null);
  assert.equal(getClassicSearchRedirect("https://www.google.com/ai", { hostname: "www.google.com", pathname: "/ai" }, { features: { aimode: true } }, matcher), null);
});

test("Web mode adds Google's udm=14 filter to a supported GET search form", () => {
  const form = makeForm();
  assert.equal(applyGoogleWebFilter(form, "https://www.google.com/search?q=cats"), true);
  const filter = form.querySelector('input[name="udm"]');
  assert.ok(filter);
  assert.equal(filter.type, "hidden");
  assert.equal(filter.value, "14");
  assert.equal(form.querySelector('input[name="q"]').value, "cats");
});

test("Web mode updates an existing udm input instead of duplicating it", () => {
  const form = makeForm({ udm: "2" });
  assert.equal(applyGoogleWebFilter(form, "https://www.google.com/"), true);
  assert.equal(form.inputs.filter((input) => input.name === "udm").length, 1);
  assert.equal(form.querySelector('input[name="udm"]').value, "14");
});

test("Web mode does not alter non-search, external, POST, or incomplete forms", () => {
  assert.equal(applyGoogleWebFilter(makeForm({ action: "/url" }), "https://www.google.com/"), false);
  assert.equal(applyGoogleWebFilter(makeForm({ action: "https://example.com/search" }), "https://www.google.com/"), false);
  assert.equal(applyGoogleWebFilter(makeForm({ method: "post" }), "https://www.google.com/"), false);
  assert.equal(applyGoogleWebFilter(makeForm({ query: false }), "https://www.google.com/"), false);
  assert.equal(applyGoogleWebFilter({ tagName: "DIV" }, "https://www.google.com/"), false);
});

test("submit listener applies Web mode only to active, unpaused Google Search settings", () => {
  let listener;
  const document = { addEventListener(type, callback, capture) {
    assert.equal(type, "submit");
    assert.equal(capture, true);
    listener = callback;
  } };
  let settings = { searchMode: "normal", paused: false };
  let context = { hostname: "www.google.com", pathname: "/" };
  const matcher = { serviceFor(value) { return /^(?:www\.)?google\./.test(value.hostname) ? "search" : null; } };
  installSearchModeListener(document, () => settings, () => context,
    () => "https://www.google.com/", matcher);

  const first = makeForm();
  listener({ target: first, defaultPrevented: false });
  assert.equal(first.querySelector('input[name="udm"]'), null);

  settings = { searchMode: "web", paused: false };
  const second = makeForm();
  listener({ target: second, defaultPrevented: false });
  assert.equal(second.querySelector('input[name="udm"]').value, "14");

  settings = { searchMode: "web", paused: true };
  const third = makeForm();
  listener({ target: third, defaultPrevented: false });
  assert.equal(third.querySelector('input[name="udm"]'), null);

  settings = { searchMode: "web", paused: false };
  context = { hostname: "mail.google.com", pathname: "/mail/u/0/" };
  const fourth = makeForm();
  listener({ target: fourth, defaultPrevented: false });
  assert.equal(fourth.querySelector('input[name="udm"]'), null);
});

test("Web mode ignores a submit already cancelled by the page", () => {
  let listener;
  const document = { addEventListener(_type, callback) { listener = callback; } };
  const matcher = { serviceFor() { return "search"; } };
  installSearchModeListener(document, () => ({ searchMode: "web" }),
    () => ({ hostname: "www.google.com", pathname: "/" }),
    () => "https://www.google.com/", matcher);
  const form = makeForm();
  listener({ target: form, defaultPrevented: true });
  assert.equal(form.querySelector('input[name="udm"]'), null);
});
