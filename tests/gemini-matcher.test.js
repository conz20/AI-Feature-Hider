"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const matcher = require("../src/gemini-matcher.js");

function makeElement({ tagName = "DIV", role = null, attributes = {}, textContent = "", references = {}, heading = null } = {}) {
  return {
    tagName,
    textContent,
    ownerDocument: {
      getElementById(id) {
        return Object.prototype.hasOwnProperty.call(references, id) ? references[id] : null;
      }
    },
    querySelector() {
      return heading;
    },
    getAttribute(name) {
      if (name === "role" && role !== null) return role;
      return Object.prototype.hasOwnProperty.call(attributes, name) ? attributes[name] : null;
    }
  };
}

const on = (hostname, pathname = "/") => ({ hostname, pathname });
const button = (text, context, extra = {}) =>
  matcher.shouldHideElement(makeElement({ tagName: "BUTTON", textContent: text, ...extra }), context);

test("preserves the original Gemini, AI Mode, YouTube, Advisor and developer controls", () => {
  for (const text of ["Ask Gemini", "AI Mode", "AI Overview", "AI Overviews", "Ask YouTube", "Ask Studio", "Ask Advisor", "Ask Adviser", "Side Panel Chat", "Code Explain", "Search Summaries"]) {
    assert.equal(matcher.shouldHideElement(makeElement({ tagName: "BUTTON", textContent: text })), true, text);
  }
});

test("hides Google Search AI answer panels, tools, model picker, Labs link and promotions", () => {
  const search = on("www.google.com");
  assert.equal(button("AI tools", search), true);
  assert.equal(button("Model picker", search), true);
  assert.equal(matcher.shouldHideElement(makeElement({ tagName: "A", textContent: "Google Labs" }), search), true);
  assert.equal(button("Try Google AI", search), true);
  assert.equal(matcher.shouldHideElement(makeElement({ tagName: "SECTION", role: "region", textContent: "AI Overview\nAn AI-generated answer to your search." }), search), true);
  assert.equal(matcher.shouldHideElement(makeElement({ role: "region", attributes: { "aria-label": "AI answer panel" } }), search), true);
});

test("hides Google's AI-organized Search layout while preserving ordinary result sections", () => {
  const search = on("www.google.com.au", "/search");
  const organised = makeElement({
    tagName: "SECTION",
    role: "region",
    textContent: "Organized with AI\\nTopics grouped for this search."
  });
  assert.equal(matcher.shouldHideElement(organised, search), true,
    "The newer Organized with AI search layout must be hidden.");
  assert.equal(matcher.shouldHideElement(organised, search, {
    features: { overview: false, otherAI: true }
  }), false, "The existing Search AI Overview switch must control AI-organized results.");
  assert.equal(matcher.shouldHideElement(organised, search, {
    features: { overview: true, otherAI: false }
  }), true, "The catch-all switch must not override the named Search feature.");

  const aiMode = makeElement({ tagName: "A", textContent: "AI Mode" });
  assert.equal(matcher.shouldHideElement(aiMode, search), true);
  assert.equal(matcher.shouldHideElement(aiMode, search, {
    features: { aimode: false, otherAI: true }
  }), false);

  for (const ordinaryPanel of [
    makeElement({ tagName: "SECTION", role: "region", textContent: "People also ask\\nHow does this work?" }),
    makeElement({ tagName: "SECTION", role: "region", textContent: "Videos\\nA useful video result." }),
    makeElement({ tagName: "SECTION", role: "region", textContent: "Sponsored\\nAn ordinary sponsored listing." }),
    makeElement({ tagName: "SECTION", role: "region", textContent: "Shopping\\nProducts related to this search." })
  ]) {
    assert.equal(matcher.shouldHideElement(ordinaryPanel, search), false,
      "Non-AI Google Search sections must remain visible.");
  }
});

test("recognises Google Search AI Overviews through DOM markers and common translated headings", () => {
  const search = on("www.google.com.au", "/search");
  const markedAsyncBlock = makeElement({
    tagName: "DIV",
    attributes: { "data-async-type": "folsrch" },
    textContent: "Generated answer"
  });
  const markedIdBlock = makeElement({
    tagName: "DIV",
    attributes: { id: "folsrch12345" },
    textContent: "Generated answer"
  });
  for (const block of [markedAsyncBlock, markedIdBlock]) {
    assert.equal(matcher.shouldHideElement(block, search), true,
      "Google's dedicated Search AI result markers must be recognised without relying on heading text.");
    assert.equal(matcher.shouldHideElement(block, search, {
      features: { overview: false, otherAI: true }
    }), false, "DOM marker detection must respect the existing Search AI Overview switch.");
  }

  for (const heading of [
    "Übersicht mit KI",
    "Vista creada con IA",
    "Aperçu IA",
    "Přehled od AI",
    "AI による概要",
    "Обзор от ИИ"
  ]) {
    const panel = makeElement({ tagName: "SECTION", role: "region", textContent: heading + "\\nGenerated answer." });
    assert.equal(matcher.shouldHideElement(panel, search), true, heading);
  }
});

test("recognises localized and icon-only AI Mode tabs from Google's udm=50 destination", () => {
  const search = on("www.google.com.au", "/search");
  const localizedTab = makeElement({
    tagName: "A",
    attributes: { href: "/search?q=cats&udm=50" },
    textContent: "Mode IA"
  });
  const iconOnlyTab = makeElement({
    tagName: "A",
    attributes: { href: "/search?q=cats&udm=50" },
    textContent: ""
  });
  const localizedRouteTab = makeElement({
    tagName: "A",
    attributes: { href: "/ai?q=cats" },
    textContent: "Mode IA"
  });
  assert.equal(matcher.shouldHideElement(localizedTab, search), true);
  assert.equal(matcher.shouldHideElement(iconOnlyTab, search), true);
  assert.equal(matcher.shouldHideElement(localizedRouteTab, search), true,
    "A localized AI Mode link to Google's /ai route must be detected by URL.");
  assert.equal(matcher.shouldHideElement(localizedTab, search, {
    features: { aimode: false, otherAI: true }
  }), false);

  const unrelated = makeElement({
    tagName: "A",
    attributes: { href: "https://example.com/search?q=cats&udm=50" },
    textContent: "Mode IA"
  });
  assert.equal(matcher.shouldHideElement(unrelated, search), false);
});

test("routes AI Mode reply panels through the AI Mode switch, separately from AI Overviews", () => {
  const search = on("www.google.com.au", "/search");
  const aiModeReply = makeElement({
    tagName: "SECTION",
    role: "region",
    heading: { textContent: "AI Mode reply for this search" },
    textContent: "AI Mode reply for this search\\nA generated conversational answer."
  });

  assert.equal(matcher.shouldHideElement(aiModeReply, search), true);
  assert.equal(matcher.shouldHideElement(aiModeReply, search, {
    features: { aimode: false, overview: true }
  }), false, "Turning off AI Mode hiding must leave an AI Mode reply visible.");
  assert.equal(matcher.shouldHideElement(aiModeReply, search, {
    features: { aimode: true, overview: false }
  }), true, "The AI Mode switch must hide the reply even when Overview hiding is off.");
});

test("hides Gmail summaries, writing tools, replies, AI Inbox, Studio, Automate and clear upgrade offers", () => {
  const gmail = on("mail.google.com");
  for (const label of ["Summarize this email", "Email summary", "Search summary", "Help me write", "Proofread", "Suggested replies", "Suggest a reply", "AI Inbox", "Automate", "Studio", "Get more with Google Workspace", "Google Workspace upgrade offer"]) {
    assert.equal(button(label, gmail), true, label);
  }
  assert.equal(matcher.shouldHideElement(makeElement({ tagName: "SECTION", role: "region", textContent: "AI Inbox\nPriority messages and topics to catch up on." }), gmail), true);
  assert.equal(matcher.shouldHideElement(makeElement({ role: "region", textContent: "Get more with Google Workspace\nExplore additional plans." }), gmail), true);
});

test("hides Gmail's Describe your change bar and Gemini upgrade offers with individual controls", () => {
  const gmail = on("mail.google.com");
  for (const label of [
    "Describe your change",
    "Try Gemini Advanced",
    "Get Gemini Pro",
    "Get more with Gemini",
    "Start a Gemini trial",
    "Google One AI Premium"
  ]) {
    assert.equal(button(label, gmail), true, label);
  }

  const describeChange = makeElement({ tagName: "BUTTON", textContent: "Describe your change" });
  assert.equal(matcher.shouldHideElement(describeChange, gmail, {
    features: { compose: false, otherAI: true }
  }), false, "The Gmail Compose switch must control the Describe your change bar.");
  assert.equal(matcher.shouldHideElement(describeChange, gmail, {
    features: { compose: true, otherAI: false }
  }), true);

  const paidOffer = makeElement({ tagName: "BUTTON", textContent: "Try Gemini Advanced" });
  assert.equal(matcher.shouldHideElement(paidOffer, gmail, {
    features: { compose: true, otherAI: false }
  }), false, "Gemini upgrade offers must follow the other AI controls switch.");
  assert.equal(button("Change", gmail), false, "Normal Gmail change actions must stay available.");
  assert.equal(button("Describe your change", on("example.com")), false);
});

test("hides the Google Developers Explain this code control with its own service switch", () => {
  const developers = on("developers.google.com");
  const explain = makeElement({ tagName: "BUTTON", textContent: "Explain this code" });
  assert.equal(matcher.shouldHideElement(explain, developers), true);
  assert.equal(matcher.shouldHideElement(explain, developers, { features: { developerAI: false, otherAI: true } }), false);
  assert.equal(matcher.shouldHideElement(explain, developers, { features: { developerAI: true, otherAI: false } }), true);
});

test("hides explicit Gemini labels in Google Analytics and Google Cloud Console", () => {
  const analytics = on("analytics.google.com");
  const cloud = on("console.cloud.google.com");
  const analyticsGemini = makeElement({ tagName: "BUTTON", textContent: "Gemini in Google Analytics" });
  const cloudGemini = makeElement({ tagName: "BUTTON", textContent: "Gemini in Google Cloud" });

  assert.equal(matcher.shouldHideElement(analyticsGemini, analytics), true);
  assert.equal(matcher.shouldHideElement(analyticsGemini, analytics, { features: { analyticsAI: false, otherAI: true } }), false);
  assert.equal(matcher.shouldHideElement(cloudGemini, cloud), true);
  assert.equal(matcher.shouldHideElement(cloudGemini, cloud, { features: { cloudAssist: false, otherAI: true } }), false);
});

test("hides Drive AI summaries, catch-up, audio overviews, AI search and upgrade offers", () => {
  const drive = on("drive.google.com");
  for (const label of ["Summarize this file", "File summary", "Catch up", "Catch-up suggestions", "Audio overview", "Create audio overview", "AI search", "Search with AI", "Get more with Google Workspace", "Google Workspace promotion"]) {
    assert.equal(button(label, drive), true, label);
  }
  assert.equal(matcher.shouldHideElement(makeElement({ role: "region", textContent: "Audio Overview\nGenerated from this file." }), drive), true);
  assert.equal(matcher.shouldHideElement(makeElement({ role: "region", textContent: "Google Workspace promotion\nExplore available plans." }), drive), true);
});

test("hides Docs AI writing, editing, summaries, image and table tools, prompts and listen control", () => {
  const docs = on("docs.google.com", "/document/d/abc/edit");
  for (const label of ["Help me write", "Proofread", "AI editing", "AI summary", "Create image", "Generate images", "AI image generation", "Create table with Gemini", "AI tables", "Floating AI prompts", "AI search suggestions", "Listen to this tab", "Get more with Google Workspace", "Google Workspace upgrade offer"]) {
    assert.equal(button(label, docs), true, label);
  }
  assert.equal(matcher.shouldHideElement(makeElement({ role: "region", textContent: "Get more with Google Workspace\nExplore available plans." }), docs), true);
});

test("hides the Docs Describe your change prompt using the existing bottom-bar switch", () => {
  const docs = on("docs.google.com", "/document/d/abc/edit");
  const prompt = makeElement({ tagName: "BUTTON", textContent: "Describe your change" });
  assert.equal(matcher.shouldHideElement(prompt, docs), true);
  assert.equal(matcher.shouldHideElement(prompt, docs, { features: { bottombar: false, otherAI: true } }), false);
  assert.equal(matcher.shouldHideElement(prompt, docs, { features: { bottombar: true, otherAI: false } }), true);
});

test("hides Sheets AI tables, analysis, Canvas, writing, summaries and suggestions", () => {
  const sheets = on("docs.google.com", "/spreadsheets/d/abc/edit");
  for (const label of ["Canvas", "AI tables", "AI analysis", "AI columns", "Analysis suggestions", "Analyze this spreadsheet with AI", "Help me write", "AI summary", "Floating AI prompts", "AI search suggestions"]) {
    assert.equal(button(label, sheets), true, label);
  }
});

test("hides Slides AI creation, image, writing, summaries, video, prompt and listen tools", () => {
  const slides = on("docs.google.com", "/presentation/d/abc/edit");
  for (const label of ["Generate slides", "Generate presentation", "Help me create a slide", "Help me visualize", "Create image", "AI image generation", "Help me write", "AI summary", "Turn into video", "Floating AI prompts", "AI search suggestions", "Listen to this tab"]) {
    assert.equal(button(label, slides), true, label);
  }
});

test("hides Meet in-person AI note-taking and meeting recap controls", () => {
  const meet = on("meet.google.com");
  for (const label of ["Take notes for me", "In-person AI notes", "AI meeting notes", "Meeting summary", "Summary so far"]) {
    assert.equal(button(label, meet), true, label);
  }
});

test("hides YouTube AI discovery and video-summary controls", () => {
  const youtube = on("www.youtube.com");
  for (const label of ["Ask AI", "Ask YouTube", "Summarize this video", "Video summary", "AI discovery"]) {
    assert.equal(button(label, youtube), true, label);
  }
});

test("hides YouTube Studio channel assistant, catch-up, inspiration and thumbnail tools", () => {
  const studio = on("studio.youtube.com");
  for (const label of ["Channel assistant", "Catch-ups", "Inspiration", "Brainstorming", "Generate thumbnail", "AI thumbnails", "Ask Studio"]) {
    assert.equal(button(label, studio), true, label);
  }
});

test("hides Google Ads AI asset generation and ad creation assistant", () => {
  const ads = on("ads.google.com");
  for (const label of ["Generate assets", "AI asset generation", "AI-generated assets", "Ad creation assistant", "Create an ad with AI", "AI-powered ad creation"]) {
    assert.equal(button(label, ads), true, label);
  }
});

test("hides Cloud Console code help and Google Developers AI summaries/code help", () => {
  assert.equal(button("Code Assist", on("console.cloud.google.com")), true);
  const developers = on("developers.google.com");
  for (const label of ["AI summary", "AI summaries", "AI code help", "Code Assist", "Code Explain"]) {
    assert.equal(button(label, developers), true, label);
  }
});

test("hides clearly labelled AI controls but preserves generic non-AI actions", () => {
  const docs = on("docs.google.com", "/document/d/abc/edit");
  for (const label of ["AI", "AI tools", "AI summary", "AI assisted writing", "Ask Gemini"]) {
    assert.equal(button(label, docs), true, label);
  }
  for (const label of ["Ask", "Search", "Write", "Reply", "Create", "Create table", "Upgrade"]) {
    assert.equal(button(label, docs), false, label);
  }
  assert.equal(button("Upgrade", on("example.com")), false);
  assert.equal(button("AI tools", on("mail.google.com")), true);
  assert.equal(button("AI tools", on("www.google.com")), true);
});

test("keeps Calendar invitations and their normal RSVP controls visible", () => {
  const calendar = on("calendar.google.com");
  for (const label of ["Accept", "Decline", "Maybe", "View invitation", "Add to calendar"]) {
    assert.equal(button(label, calendar), false, label);
  }
  assert.equal(matcher.shouldHideElement(makeElement({ tagName: "ARTICLE", textContent: "Gemini is mentioned in an ordinary meeting invitation." }), calendar), false);
  assert.equal(button("Gemini project invitation", calendar), false);
  assert.equal(matcher.shouldHideElement(makeElement({ tagName: "BUTTON", attributes: { "aria-label": "Ask Gemini" } }), calendar), true);
});

test("does not apply Gmail, Drive, or Docs feature rules to Calendar or unrelated sites", () => {
  assert.equal(button("AI Inbox", on("calendar.google.com")), false);
  assert.equal(button("Audio overview", on("calendar.google.com")), false);
  assert.equal(button("Help me write", on("example.com")), false);
  assert.equal(button("Ask AI", on("docs.google.com", "/document/d/abc/edit")), true);
});

test("does not hide ordinary user content containing AI feature wording", () => {
  assert.equal(matcher.shouldHideElement(makeElement({ tagName: "P", textContent: "My document says Help me write and Gemini in an example." }), on("docs.google.com", "/document/d/abc/edit")), false);
  assert.equal(matcher.shouldHideElement(makeElement({ tagName: "ARTICLE", textContent: "An email about AI Inbox and suggested replies." }), on("mail.google.com")), false);
  assert.equal(matcher.shouldHideElement(makeElement({ tagName: "DIV", textContent: "Gemini" })), false);
});

test("matches labels case-insensitively and handles missing elements", () => {
  assert.equal(button("  ASK   GEMINI  ", on("mail.google.com")), true);
  assert.equal(matcher.shouldHideElement(null), false);
  assert.equal(matcher.shouldHideElement(makeElement()), false);
});

test("does not match longer unrelated words containing Gemini letters", () => {
  assert.equal(button("Geminified", on("mail.google.com")), false);
});

test("service switches independently control each supported Google service", () => {
  const gmail = makeElement({ tagName: "BUTTON", textContent: "Help me write" });
  const docs = makeElement({ tagName: "BUTTON", textContent: "Help me write" });
  assert.equal(matcher.shouldHideElement(gmail, on("mail.google.com"), { services: { gmail: false } }), false);
  assert.equal(matcher.shouldHideElement(docs, on("docs.google.com", "/document/d/x/edit"), { services: { docs: false } }), false);
  assert.equal(matcher.shouldHideElement(gmail, on("mail.google.com"), { services: { gmail: true } }), true);
  assert.equal(matcher.shouldHideElement(docs, on("docs.google.com", "/document/d/x/edit"), { services: { docs: true } }), true);
});

test("turning off the catch-all AI switch leaves named feature switches available", () => {
  assert.equal(matcher.shouldHideElement(makeElement({ tagName: "BUTTON", textContent: "AI-powered helper" }), on("mail.google.com"), { features: { otherAI: false } }), false);
  assert.equal(matcher.shouldHideElement(makeElement({ tagName: "BUTTON", textContent: "Help me write" }), on("mail.google.com"), { features: { otherAI: false, compose: true } }), true);
});

test("turning off a service also leaves its Gemini-labelled controls visible", () => {
  assert.equal(matcher.shouldHideElement(makeElement({ tagName: "BUTTON", textContent: "Ask Gemini" }), on("mail.google.com"), { services: { gmail: false } }), false);
});

test("representative named feature switches independently control their matching controls", () => {
  const cases = [
    ["panel", "Gemini side panel", on("docs.google.com", "/document/d/x/edit"), {}],
    ["askbutton", "Ask Gemini", on("docs.google.com", "/document/d/x/edit"), {}],
    ["bottombar", "Help me write", on("docs.google.com", "/document/d/x/edit"), {}],
    ["refine", "Refine", on("docs.google.com", "/document/d/x/edit"), {}],
    ["menus", "Gemini", on("docs.google.com", "/document/d/x/edit"), { role: "menuitem" }],
    ["listen", "Listen to this tab", on("docs.google.com", "/document/d/x/edit"), {}],
    ["sidetools", "Generate slides", on("docs.google.com", "/presentation/d/x/edit"), {}],
    ["drivechip", "Ask Gemini", on("drive.google.com"), {}],
    ["drivemenu", "Gemini", on("drive.google.com"), { role: "menuitem" }],
    ["compose", "Help me write", on("mail.google.com"), {}],
    ["overview", "AI Overview", on("www.google.com"), {}],
    ["aimode", "AI Mode", on("www.google.com"), {}]
  ];
  for (const [feature, label, context, extra] of cases) {
    const element = makeElement({ tagName: "BUTTON", textContent: label, ...extra });
    assert.equal(matcher.shouldHideElement(element, context, { features: { [feature]: true } }), true, feature + " enabled");
    assert.equal(matcher.shouldHideElement(element, context, { features: { [feature]: false } }), false, feature + " disabled");
  }
});


test("hides Google Sheets AI functions, AI columns, Gemini fill and Canvas", () => {
  const sheets = on("docs.google.com", "/spreadsheets/d/x/edit");
  for (const label of ["AI function", "Insert AI column", "AI column", "Fill with Gemini", "Enhanced Smart Fill", "Canvas"]) {
    assert.equal(button(label, sheets), true, label);
  }
});

test("hides Google Meet speech translation and translated captions", () => {
  const meet = on("meet.google.com");
  for (const label of ["Speech translation", "Translate speech", "Translated captions", "Take notes for me"]) {
    assert.equal(button(label, meet), true, label);
  }
});

test("hides Gemini AI features in Chat, Keep and Forms", () => {
  assert.equal(button("Summarize this conversation", on("chat.google.com")), true);
  assert.equal(button("Create action items", on("chat.google.com")), true);
  assert.equal(button("Talk to Keep", on("keep.google.com")), true);
  assert.equal(button("Help me create a form", on("forms.google.com")), true);
});

test("hides Ask Maps, Gemini navigation, Ask Photos and AI photo creation", () => {
  assert.equal(button("Ask Maps", on("maps.google.com")), true);
  assert.equal(button("Navigate with Gemini", on("maps.google.com")), true);
  assert.equal(button("Ask Photos", on("photos.google.com")), true);
  assert.equal(button("Photo remix", on("photos.google.com")), true);
  assert.equal(button("Photo to video", on("photos.google.com")), true);
});

test("hides newer Gmail and Drive AI features", () => {
  assert.equal(button("Gmail Live", on("mail.google.com")), true);
  assert.equal(button("Talk to your inbox", on("mail.google.com")), true);
  assert.equal(button("AI Inbox", on("mail.google.com")), true);
  assert.equal(button("Audio overview", on("drive.google.com")), true);
  assert.equal(button("Summarize this file", on("drive.google.com")), true);
});

test("hides YouTube AI dubbing and Google Vids generation tools", () => {
  assert.equal(button("AI dubbing", on("www.youtube.com")), true);
  assert.equal(button("Auto-dubbing", on("studio.youtube.com")), true);
  assert.equal(button("Create AI videos", on("vids.google.com")), true);
  assert.equal(button("AI voiceover", on("vids.google.com")), true);
  assert.equal(button("AI avatars", on("vids.google.com")), true);
});

test("hides dedicated Google AI websites by default and can reveal them with their switches", () => {
  for (const [host, feature] of [
    ["gemini.google.com", "geminiApp"],
    ["notebooklm.google.com", "notebooklmApp"],
    ["aistudio.google.com", "aiStudioApp"],
    ["labs.google", "labsApp"],
    ["labs.google.com", "pomelliApp"],
    ["stitch.withgoogle.com", "stitchApp"],
    ["opal.google", "opalApp"],
    ["jules.google", "julesApp"]
  ]) {
    assert.equal(matcher.shouldHidePage(on(host), { features: {} }), true, host);
    assert.equal(matcher.shouldHidePage(on(host), { features: { [feature]: false } }), false, host);
  }
});

test("each added Google feature has an independent hide switch", () => {
  const cases = [
    ["gmailInbox", "AI Inbox", on("mail.google.com")],
    ["gmailVoice", "Gmail Live", on("mail.google.com")],
    ["driveAudio", "Audio overview", on("drive.google.com")],
    ["sheetsFunction", "AI function", on("docs.google.com", "/spreadsheets/d/x/edit")],
    ["sheetsFill", "Fill with Gemini", on("docs.google.com", "/spreadsheets/d/x/edit")],
    ["sheetsCanvas", "Canvas", on("docs.google.com", "/spreadsheets/d/x/edit")],
    ["meetTranslation", "Speech translation", on("meet.google.com")],
    ["chatGemini", "AI chat helper", on("chat.google.com")],
    ["keepVoice", "Talk to Keep", on("keep.google.com")],
    ["formsGemini", "Help me create a form", on("forms.google.com")],
    ["youtubeAsk", "Ask YouTube", on("www.youtube.com")],
    ["youtubeDubbing", "AI dubbing", on("www.youtube.com")],
    ["studioAssistant", "Ask Studio", on("studio.youtube.com")],
    ["mapsAsk", "Ask Maps", on("maps.google.com")],
    ["photosAsk", "Ask Photos", on("photos.google.com")],
    ["calendarGemini", "Ask Gemini", on("calendar.google.com")],
    ["adsCreate", "AI asset generation", on("ads.google.com")],
    ["cloudAssist", "Cloud Assist", on("console.cloud.google.com")],
    ["developerAI", "AI code help", on("developers.google.com")],
    ["analyticsAI", "Ask Advisor", on("analytics.google.com")],
    ["otherAI", "AI-powered helper", on("docs.google.com", "/document/d/x/edit")],
    ["vidsVideo", "Create AI videos", on("vids.google.com")],
    ["vidsVoice", "AI voiceover", on("vids.google.com")],
    ["vidsMedia", "AI image generation", on("vids.google.com")]
  ];
  for (const [feature, label, context] of cases) {
    const element = makeElement({ tagName: "BUTTON", textContent: label });
    assert.equal(matcher.shouldHideElement(element, context, { features: { [feature]: true } }), true, feature + " on");
    assert.equal(matcher.shouldHideElement(element, context, { features: { [feature]: false } }), false, feature + " off");
  }
});


test("service-level switches override feature switches without erasing individual choices", () => {
  const gmail = makeElement({ tagName: "BUTTON", textContent: "Help me write" });
  const context = on("mail.google.com");
  assert.equal(matcher.shouldHideElement(gmail, context, { services: { gmail: false }, features: { compose: true } }), false);
  assert.equal(matcher.shouldHideElement(gmail, context, { services: { gmail: true }, features: { compose: true } }), true);
  assert.equal(matcher.shouldHideElement(gmail, context, { services: { gmail: true }, features: { compose: false } }), false);
});

test("service switches can reveal dedicated Google AI apps even when their feature switch stays on", () => {
  assert.equal(matcher.shouldHidePage(on("gemini.google.com"), { services: { geminiApp: false }, features: { geminiApp: true } }), false);
  assert.equal(matcher.shouldHidePage(on("gemini.google.com"), { services: { geminiApp: true }, features: { geminiApp: true } }), true);
});


test("hides Google Voice AI call notes and Workspace Studio AI flows", () => {
  assert.equal(button("Take notes for me", on("voice.google.com")), true);
  assert.equal(button("Describe a task for Gemini", on("studio.workspace.google.com")), true);
  assert.equal(button("AI-powered steps", on("studio.workspace.google.com")), true);
});

test("hides more Google Labs AI apps by default and can reveal them individually", () => {
  for (const [host, path, feature] of [
    ["flow.google", "/", "flowApp"],
    ["labs.google", "/fx/tools/flow", "flowApp"],
    ["flowmusic.app", "/", "flowMusicApp"],
    ["www.flowmusic.app", "/", "flowMusicApp"],
    ["labs.google", "/projectgenie", "projectGenieApp"],
    ["stax.withgoogle.com", "/", "staxApp"],
    ["learnyourway.withgoogle.com", "/", "learnYourWayApp"],
    ["research.google.com", "/p/vantage", "vantageApp"]
  ]) {
    const context = { hostname: host, pathname: path };
    assert.equal(matcher.shouldHidePage(context, { features: {} }), true, host + path);
    assert.equal(matcher.shouldHidePage(context, { features: { [feature]: false } }), false, host + path);
  }
});

test("Google Voice and Workspace Studio features each have their own switches", () => {
  assert.equal(matcher.shouldHideElement(makeElement({ tagName: "BUTTON", textContent: "Take notes for me" }), on("voice.google.com"), { features: { voiceNotes: true } }), true);
  assert.equal(matcher.shouldHideElement(makeElement({ tagName: "BUTTON", textContent: "Take notes for me" }), on("voice.google.com"), { features: { voiceNotes: false } }), false);
  assert.equal(matcher.shouldHideElement(makeElement({ tagName: "BUTTON", textContent: "Describe a task for Gemini" }), on("studio.workspace.google.com"), { features: { workspaceStudioAI: true } }), true);
  assert.equal(matcher.shouldHideElement(makeElement({ tagName: "BUTTON", textContent: "Describe a task for Gemini" }), on("studio.workspace.google.com"), { features: { workspaceStudioAI: false } }), false);
});


test("hides current AI-powered Google Labs experiments individually", () => {
  for (const [host, path, feature] of [
    ["labs.google", "/pillowfort", "pillowfortApp"],
    ["labs.google", "/tabletop", "tabletopApp"],
    ["labs.google", "/disco", "discoApp"],
    ["labs.google", "/playground", "playgroundApp"],
    ["labs.google", "/playwithputty", "puttyApp"],
    ["labs.google", "/science", "labsScienceApp"],
    ["stitch.google", "/loop/waitlist", "stitchLoopApp"]
  ]) {
    const context = { hostname: host, pathname: path };
    assert.equal(matcher.shouldHidePage(context, { features: {} }), true, feature);
    assert.equal(matcher.shouldHidePage(context, { features: { [feature]: false } }), false, feature);
  }
});


test("hides Google Colab's AI coding partner and Data Science Agent", () => {
  const colab = on("colab.research.google.com");
  for (const label of ["Gemini", "Colab AI", "AI autocomplete", "AI-enabled autocomplete", "Help me code", "Explain code", "Generate code", "Fix errors", "Data Science Agent"]) {
    assert.equal(button(label, colab), true, label);
  }
  assert.equal(button("Run cell", colab), false);
});

test("Colab AI and the CC family agent have separate controls", () => {
  const colab = on("colab.research.google.com");
  const label = makeElement({ tagName: "BUTTON", textContent: "Help me code" });
  assert.equal(matcher.shouldHideElement(label, colab, { features: { colabAI: true } }), true);
  assert.equal(matcher.shouldHideElement(label, colab, { features: { colabAI: false } }), false);

  const cc = { hostname: "labs.google.com", pathname: "/cc/" };
  assert.equal(matcher.shouldHidePage(cc, { features: { ccApp: true } }), true);
  assert.equal(matcher.shouldHidePage(cc, { features: { ccApp: false } }), false);
  assert.equal(matcher.shouldHidePage(cc, { services: { ccApp: false }, features: { ccApp: true } }), false);
});

test("hides the full official Workspace AI feature list for Gmail, Drive, Forms, Meet and Chat", () => {
  const gmail = on("mail.google.com");
  for (const label of ["Help me schedule", "AI Inbox", "AI Overview for Gmail search", "AI Overview for email threads", "Help me write", "Proofread", "Suggested replies"]) assert.equal(button(label, gmail), true, label);
  const drive = on("drive.google.com");
  for (const label of ["AI Overviews", "Ask Gemini", "Audio overviews for PDFs", "Catch me up", "Organize my files"]) assert.equal(button(label, drive), true, label);
  const forms = on("forms.google.com");
  for (const label of ["Generate questions", "Help me create a form", "Summarize responses"]) assert.equal(button(label, forms), true, label);
  const meet = on("meet.google.com");
  for (const label of ["Ask Gemini", "Generate a background", "Studio sound", "Studio look", "Studio lighting", "Take notes for me", "Translated captions", "Speech translation", "Adaptive audio"]) assert.equal(button(label, meet), true, label);
  const chat = on("chat.google.com");
  for (const label of ["Ask Gemini", "AI Overviews", "Answer questions", "Automatic Translation", "Summarize conversations", "Summarize this file"]) assert.equal(button(label, chat), true, label);
});

test("new official Workspace AI features have independent switches", () => {
  const cases = [
    ["gmailSchedule", "Help me schedule", on("mail.google.com")],
    ["driveCatchup", "Catch me up", on("drive.google.com")],
    ["driveOrganize", "Organize my files", on("drive.google.com")],
    ["formsGenerateQuestions", "Generate questions", on("forms.google.com")],
    ["formsSummarize", "Summarize responses", on("forms.google.com")],
    ["meetAsk", "Ask Gemini", on("meet.google.com")],
    ["meetBackground", "Generate a background", on("meet.google.com")],
    ["meetStudioEffects", "Studio sound", on("meet.google.com")],
    ["meetAdaptiveAudio", "Adaptive audio", on("meet.google.com")],
    ["chatAsk", "Ask Gemini", on("chat.google.com")],
    ["chatSummaries", "Summarize conversations", on("chat.google.com")],
    ["chatFiles", "Summarize this file", on("chat.google.com")],
    ["chatTranslation", "Automatic Translation", on("chat.google.com")]
  ];
  for (const [feature, label, context] of cases) {
    const element = makeElement({ tagName: "BUTTON", textContent: label });
    assert.equal(matcher.shouldHideElement(element, context, { features: { [feature]: true } }), true, feature + " on");
    assert.equal(matcher.shouldHideElement(element, context, { features: { [feature]: false } }), false, feature + " off");
  }
});

test("Google Labs Science and Mixboard have separate page switches", () => {
  const science = { hostname: "labs.google", pathname: "/science" };
  assert.equal(matcher.shouldHidePage(science, { features: { labsScienceApp: true } }), true);
  assert.equal(matcher.shouldHidePage(science, { features: { labsScienceApp: false } }), false);
});

test("hides newly listed Docs, Sheets and Slides AI features with their own switches", () => {
  const cases = [
    ["docsCreate", "Create personalized documents", on("docs.google.com", "/document/d/x/edit")],
    ["docsCreate", "Summarize a document", on("docs.google.com", "/document/d/x/edit")],
    ["bottombar", "Write and edit", on("docs.google.com", "/document/d/x/edit")],
    ["sheetsAnalyze", "Generate insights", on("docs.google.com", "/spreadsheets/d/x/edit")],
    ["sheetsAnalyze", "Analyze data", on("docs.google.com", "/spreadsheets/d/x/edit")],
    ["sidetools", "Generate and edit slides", on("docs.google.com", "/presentation/d/x/edit")],
    ["gmailInbox", "AI Overview for Gmail search", on("mail.google.com")]
  ];
  for (const [feature, label, context] of cases) {
    const element = makeElement({ tagName: "BUTTON", textContent: label });
    assert.equal(matcher.shouldHideElement(element, context, { features: { [feature]: true } }), true, feature + " on: " + label);
    assert.equal(matcher.shouldHideElement(element, context, { features: { [feature]: false } }), false, feature + " off: " + label);
  }
});

test("Google Search has an independent AI virtual try-on switch", () => {
  const search = on("www.google.com", "/search");
  const control = makeElement({ tagName: "BUTTON", textContent: "Try it on" });
  assert.equal(matcher.shouldHideElement(control, search, { features: { searchTryOn: true, shoppingTryOn: false } }), true);
  assert.equal(matcher.shouldHideElement(control, search, { features: { searchTryOn: false, shoppingTryOn: true } }), false);
});

test("hides Firebase Studio's legacy AI workspace by default until its own switch is disabled", () => {
  const context = on("studio.firebase.google.com");
  assert.equal(matcher.shouldHidePage(context, { features: { firebaseStudioApp: true } }), true);
  assert.equal(matcher.shouldHidePage(context, { features: { firebaseStudioApp: false } }), false);
  assert.equal(matcher.shouldHidePage(context, { services: { firebaseStudioApp: false }, features: { firebaseStudioApp: true } }), false);
});

test("Google Shopping has an independent AI virtual try-on switch", () => {
  const shopping = on("shopping.google.com", "/");
  const control = makeElement({ tagName: "BUTTON", textContent: "Try it on" });
  assert.equal(matcher.shouldHideElement(control, shopping, { features: { shoppingTryOn: true, searchTryOn: false } }), true);
  assert.equal(matcher.shouldHideElement(control, shopping, { features: { shoppingTryOn: false, searchTryOn: true } }), false);
});

test("Google Shopping service switch controls its AI try-on feature", () => {
  const control = makeElement({ tagName: "BUTTON", textContent: "Try it on" });
  assert.equal(matcher.shouldHideElement(control, on("shopping.google.com"), { features: { shoppingTryOn: true }, services: { shopping: true } }), true);
  assert.equal(matcher.shouldHideElement(control, on("shopping.google.com"), { features: { shoppingTryOn: true }, services: { shopping: false } }), false);
  assert.equal(matcher.shouldHideElement(control, on("www.google.com", "/shopping/tryon"), { features: { searchTryOn: true }, services: { search: true } }), true);
});

test("the Gemini agent and Workspace minis switch controls the new cross-app agent", () => {
  const contexts = [
    on("mail.google.com"), on("chat.google.com"), on("drive.google.com"),
    on("docs.google.com", "/document/d/x/edit"),
    on("docs.google.com", "/spreadsheets/d/x/edit"),
    on("docs.google.com", "/presentation/d/x/edit")
  ];
  for (const context of contexts) {
    for (const label of ["Gemini agent", "Gemini agents", "Minis", "Specialized coworker agents"]) {
      const control = makeElement({ tagName: "BUTTON", textContent: label });
      assert.equal(matcher.shouldHideElement(control, context, { features: { workspaceAgent: true } }), true, label + " on " + context.hostname);
      assert.equal(matcher.shouldHideElement(control, context, { features: { workspaceAgent: false, otherAI: true } }), false, label + " off " + context.hostname);
    }
  }
});

test("detects panels through ARIA references and plain heading-led answer cards", () => {
  const search = on("www.google.com", "/search");
  const linkedPanel = makeElement({
    tagName: "DIV",
    attributes: { "aria-labelledby": "overview-title" },
    references: { "overview-title": { textContent: "AI Overview" } },
    textContent: "AI Overview An AI-generated answer to the search."
  });
  assert.equal(matcher.shouldHideElement(linkedPanel, search), true);

  const plainSection = makeElement({
    tagName: "SECTION",
    textContent: "AI Overview\nAn AI-generated answer to the search.",
    heading: { textContent: "AI Overview" }
  });
  assert.equal(matcher.shouldHideElement(plainSection, search), true);

  const unstructuredSection = makeElement({
    tagName: "SECTION",
    textContent: "AI Overview is mentioned in this ordinary user-written content."
  });
  assert.equal(matcher.shouldHideElement(unstructuredSection, search), false);

  const nestedHeadingPanel = makeElement({
    tagName: "ARTICLE",
    textContent: "A generated response with supporting links.",
    heading: { textContent: "AI-generated answer" }
  });
  assert.equal(matcher.shouldHideElement(nestedHeadingPanel, search), true);

  const genericDivPanel = makeElement({
    tagName: "DIV",
    textContent: "Generated answer content with supporting links and details.",
    heading: { textContent: "AI Overview" }
  });
  assert.equal(matcher.shouldHideElement(genericDivPanel, search), true);

  const shortAnswerPanel = makeElement({
    tagName: "DIV",
    textContent: "AI OverviewYes.",
    heading: { textContent: "AI Overview" }
  });
  assert.equal(matcher.shouldHideElement(shortAnswerPanel, search), true);

  const ordinaryDiv = makeElement({
    tagName: "DIV",
    textContent: "An ordinary article about Gemini and its history.",
    heading: { textContent: "Gemini news" }
  });
  assert.equal(matcher.shouldHideElement(ordinaryDiv, search), false);

  const ordinaryArticle = makeElement({
    tagName: "ARTICLE",
    textContent: "This article mentions Gemini in a discussion of Google products."
  });
  assert.equal(matcher.shouldHideElement(ordinaryArticle, search), false);
});

test("does not treat an ordinary unlabelled sidebar as an AI panel", () => {
  const search = on("www.google.com", "/search");
  const ordinaryAside = makeElement({
    tagName: "ASIDE",
    textContent: "A sidebar article discussing Gemini assistant research and AI summaries as an ordinary topic."
  });
  assert.equal(matcher.shouldHideElement(ordinaryAside, search), false);

  const labelledAside = makeElement({
    tagName: "ASIDE",
    attributes: { "aria-label": "Gemini assistant sidebar" },
    textContent: "Gemini assistant controls."
  });
  assert.equal(matcher.shouldHideElement(labelledAside, search), true);

  const headingAside = makeElement({
    tagName: "ASIDE",
    textContent: "Gemini summary\nAn AI-generated answer.",
    heading: { textContent: "Gemini summary" }
  });
  assert.equal(matcher.shouldHideElement(headingAside, search), true);
});

test("uses accessible names first and only falls back to tooltips for icon-only controls", () => {
  const docs = on("docs.google.com", "/document/d/abc/edit");
  const iconOnly = makeElement({
    tagName: "BUTTON",
    attributes: { title: "Ask Gemini" }
  });
  assert.equal(matcher.shouldHideElement(iconOnly, docs), true);

  const ordinaryButtonWithTooltip = makeElement({
    tagName: "BUTTON",
    textContent: "Save",
    attributes: { title: "Gemini" }
  });
  assert.equal(matcher.shouldHideElement(ordinaryButtonWithTooltip, docs), false);

  const labelledOrdinaryButton = makeElement({
    tagName: "BUTTON",
    textContent: "Save",
    attributes: { "aria-label": "Save", "data-tooltip": "Ask Gemini" }
  });
  assert.equal(matcher.shouldHideElement(labelledOrdinaryButton, docs), false);

  const describedIcon = makeElement({
    tagName: "BUTTON",
    attributes: { "aria-describedby": "ai-help" },
    references: { "ai-help": { textContent: "AI-powered writing assistant" } }
  });
  assert.equal(matcher.shouldHideElement(describedIcon, docs), true);
});

test("does not hide controls merely because ordinary text mentions Gemini or AI", () => {
  const docs = on("docs.google.com", "/document/d/abc/edit");
  for (const label of [
    "Read about Gemini",
    "Gemini news",
    "Open the article about AI",
    "Save this Gemini reference"
  ]) {
    assert.equal(button(label, docs), false, label);
  }
  assert.equal(button("Gemini", docs), true);
  assert.equal(button("Ask Gemini", docs), true);
  assert.equal(button("AI", docs), true);
});

test("hides the December 2026 Gemini agent and personal/team mini controls", () => {
  const contexts = [
    on("mail.google.com"),
    on("chat.google.com"),
    on("drive.google.com"),
    on("docs.google.com", "/document/d/x/edit"),
    on("docs.google.com", "/spreadsheets/d/x/edit"),
    on("docs.google.com", "/presentation/d/x/edit")
  ];
  const labels = [
    "Your Gemini agent",
    "Personal mini",
    "Team mini",
    "Coworker minis",
    "Coworker agent",
    "Specialized agent",
    "Mini agent",
    "Mini agents",
    "Create a personal mini",
    "Manage team minis",
    "Invite a coworker mini",
    "Mention a mini",
    "Select a mini",
    "Choose a mini",
    "Insert a mini",
    "Assign a mini",
    "Create a Gemini agent",
    "Ask the Gemini agent",
    "Delegate to Gemini",
    "Delegate work to Gemini",
    "Hand off work to Gemini",
    "Send to Gemini"
  ];
  for (const context of contexts) {
    for (const label of labels) {
      const control = makeElement({ tagName: "BUTTON", textContent: label });
      assert.equal(
        matcher.shouldHideElement(control, context, { features: { workspaceAgent: true } }),
        true,
        label + " on " + context.hostname
      );
      assert.equal(
        matcher.shouldHideElement(control, context, { features: { workspaceAgent: false, otherAI: true } }),
        false,
        label + " respects the Workspace agent switch"
      );
    }
  }
});

test("hides the new AI Inbox task and catch-up sections with the Gmail Inbox switch", () => {
  const gmail = on("mail.google.com");
  for (const label of [
    "AI Inbox",
    "Suggested to-dos",
    "Suggested to-do",
    "Topics to catch up on",
    "Topic to catch up on",
    "Bundled for you",
    "Priority tasks"
  ]) {
    const control = makeElement({ tagName: "BUTTON", textContent: label });
    assert.equal(
      matcher.shouldHideElement(control, gmail, { features: { gmailInbox: true } }),
      true,
      label + " is hidden"
    );
    assert.equal(
      matcher.shouldHideElement(control, gmail, { features: { gmailInbox: false } }),
      false,
      label + " respects the Gmail Inbox switch"
    );
  }
  assert.equal(button("To-do list", gmail), false);
  assert.equal(button("Topics", gmail), false);
});

test("hides automated Google Meet recap cards in Chat without hiding ordinary recap text", () => {
  const chat = on("chat.google.com");
  for (const label of [
    "Automated meeting recap",
    "Meeting recap",
    "Meeting recaps",
    "Recap from Google Meet",
    "Recaps from Meet"
  ]) {
    const control = makeElement({ tagName: "BUTTON", textContent: label });
    assert.equal(
      matcher.shouldHideElement(control, chat, { features: { chatSummaries: true } }),
      true,
      label + " is hidden"
    );
    assert.equal(
      matcher.shouldHideElement(control, chat, { features: { chatSummaries: false } }),
      false,
      label + " respects the Chat summaries switch"
    );
  }

  const recapCard = makeElement({
    tagName: "ARTICLE",
    textContent: "Meeting recap Key decisions and assigned next steps.",
    heading: { textContent: "Meeting recap" }
  });
  assert.equal(matcher.shouldHideElement(recapCard, chat), true);
  assert.equal(matcher.shouldHideElement(recapCard, chat, { features: { chatSummaries: false } }), false);

  const ordinaryMessage = makeElement({
    tagName: "ARTICLE",
    textContent: "I posted my own meeting recap in this conversation."
  });
  assert.equal(matcher.shouldHideElement(ordinaryMessage, chat), false);
  assert.equal(button("Meeting recap", on("docs.google.com", "/document/d/x/edit")), false);
});

