# Testing

## Automated checks

Run:

```sh
npm test
```

The suite covers the 89 popup feature switches and additional Google Developers, Analytics, Cloud and Docs matcher cases, 48 service switches, category-level and product-level Hide all controls, mixed-state indicators. Category-level Hide all controls apply to every product in a family, local service/group icons, accessible collapsible feature groups, closed-by-default single-open accordion behaviour and persisted dropdown state, full-page collapsed-state styling, service-aware detection, shared and catch-all AI controls, Search domain restrictions, supported host access, Calendar RSVP protection, dedicated AI page blocking, popup structure, storage permissions and JavaScript syntax. It also checks that the README's right-aligned **More** dropdown links to Contributing, Security, Licensing and Code of Conduct in the agreed order, and that those policy documents exist and describe the current licensing status accurately. The source-contract checks are in `tests/settings-ui.test.js`; browser interaction checks are in the Chromium and Vivaldi browser tests. The browser tests also keep the toolbar popup and full settings page open together, change a feature in the options page and a service in the popup, and confirm that both views update without losing keyboard focus.

Storage tests also verify that partially saved preferences keep their valid values, missing values are filled from defaults, and invalid top-level settings or null/array feature and service maps are safely ignored.

The content-script performance guard also requires dynamic `aria-labelledby` / `aria-describedby` updates to use one deduplicated ID-token selector instead of scanning every labelled element. The Playwright browser test and separate Vivaldi browser test each change a referenced AI label to ordinary text and confirm that its control becomes visible again. The matcher regression tests also cover `aria-labelledby` and `aria-describedby` references, tooltip fallback for icon-only controls, heading-led answer cards without explicit ARIA roles, and ordinary buttons whose tooltip or visible text merely mentions Gemini. A real accessible name or ordinary visible label takes priority over unrelated tooltip text. Further regression tests cover the Gemini agent, personal/team/coworker minis and hand-off labels; Gmail AI Inbox sections (Suggested to-dos, Topics to catch up on, Bundled for you and Priority tasks); and automated meeting recap cards in Chat. They also protect normal to-do labels and ordinary meeting-recap text. A short-answer AI Overview fixture also verifies that generic cards with very little generated text are not missed. Manual browser checks should record the exact browser version, operating system and installation method; a browser's Chrome Web Store compatibility alone is not proof that this extension works there. Non-Chromium browser variants are separate future projects and are outside the 1.4.0 test scope.

## Live-first fallback checks (1.4.4)

The 1.4.4 content script still hides immediately at `document_start`, then batches DOM changes with `requestAnimationFrame`. The verification path checks the actual computed visibility of controls, rather than treating the extension's marker attribute alone as proof that a control disappeared. The reload fallback is a last resort: it is requested only for enabled AI targets that remain visible after the live-first window and only on HTTPS hosts and routes listed in the manifest.

The Manifest V3 service worker stores a tab-and-host attempt guard in `chrome.storage.session` before calling the browser reload API. A second fallback request for the same tab and supported hostname is rejected, including after a service-worker restart. If session storage is unavailable, the extension fails safely and does not reload. Any initial pointer, keyboard or form interaction cancels automatic recovery so a reload cannot discard work the user has started. Once the page has been interacted with, the live observer continues working but the automatic reload fallback is not used for that document.

Category-level Hide all controls apply to every product and AI feature inside their category. Product-level Hide all controls apply to every feature inside that product. Individual feature switches remain independently usable; changing one updates both parent controls to their correct all-hidden, all-visible or mixed state. The existing service and individual feature switches remain authoritative. Turning one feature off restores only that feature; turning it back on hides it live. Ordinary Search results and normal actions must remain visible. Automated tests cover these rules with local fixture pages, not live Google accounts.

## Google Search AI result coverage

The Search regression fixtures run on Google Search hostnames and verify these independent behaviours:

- Hide AI Overviews by known Search result markers and recognised headings, including common translated headings.
- Hide the **Organized with AI** topic-group layout through the existing Search AI Overview switch.
- Hide AI Mode tabs using their same-domain destination URL (the AI Mode Search parameter or the dedicated AI route), including icon-only and translated-label links.
- When AI Mode hiding is enabled, return direct AI Mode URLs to ordinary Search while retaining the original query. Respect the Search service switch, the AI Mode switch and Pause hiding. Preserve the optional Web results-only mode when it is enabled.
- Re-scan AI result content inserted after the initial page load and collapse empty wrappers after the content is hidden.
- Keep ordinary search links, Images, People also ask, video results and sponsored listings visible in the normal Search mode.

These checks use local synthetic Search pages in the automated browser tests. They do not sign in to Google or replace a manual check on live Google Search pages. The optional **Web results only** setting is separate: it uses Google's own Web filter and may omit images, videos, shopping and other rich result types.

## Popup and preference checks

1. Open the extension popup from the browser toolbar.
2. Confirm the popup is one scrollable quick-control page with **Hide all AI**, Google services and Individual AI features.
3. Select **Open full settings** and confirm the dedicated options page opens in its own tab with the same switches.
4. Confirm every Google service row has its own small local icon on the left, followed by the service name and its switch. Confirm every individual AI feature group starts with an icon and group name, and its heading opens/closes the switches beneath it. Check that the same layout works in the popup and full settings page.
5. Use a category header such as **Google Workspace**. Turn its **Hide all** switch on and confirm every AI option under every product in that category is hidden; turn it off and confirm they are all visible. Then change one or two individual features and confirm the category switch displays a mixed state without changing those individual choices until the category switch is used again. Repeat with a category containing multiple products and with a single-product category.
5. Turn one service off and confirm all AI features on that service become visible. Turn it back on; its individual feature choices should still be remembered.
6. Turn one individual feature off and confirm only that AI feature becomes visible. Other switches should continue hiding their own features.
7. Check the shared **Gemini agent and minis** switch on Gmail, Chat, Docs, Sheets, Slides and Drive. Turn it off and confirm Gemini agents, personal/team minis and explicit agent hand-off controls appear while other enabled AI features remain hidden.
8. Turn on **Other clearly labelled AI controls** and confirm a newly labelled test control such as **AI-powered helper** is hidden. Turn that switch off and confirm the test control is visible.
9. Keep the popup and options page open together. Change a feature switch in the options page and confirm the popup updates immediately; then change a service switch in the popup and confirm the options page updates immediately. Confirm keyboard focus stays on the switch being changed. Close and reopen both views; confirm all choices are retained.
10. Turn **Hide all AI** off, then on again. Confirm all service and feature switches move with the master setting.

## Google product checks

On each product, confirm the listed AI features are hidden when their switches are on and visible when switched off:

- Search: AI Overviews, AI Mode, Personal Intelligence.
- Gmail: Help me write, proofreading, suggested replies, AI Inbox, Suggested to-dos, Topics to catch up on, Bundled for you, summaries, voice features, Help me schedule and Gemini agent/minis.
- Drive: Ask Gemini, file/folder summaries, AI Overviews, audio overviews, Catch me up, Organize my files and context-menu entries.
- Docs: writing, editing, Refine, personalized documents, document summaries, image/content generation, menu entries and generated audio.
- Sheets: AI function, AI columns, Fill with Gemini, Smart Fill, Canvas, analysis and generated insights.
- Slides: AI side tools, generated/edited slides, image generation, background removal and video generation.
- Meet: Ask Gemini, Take notes for me, meeting summaries, speech translation, translated captions, generated backgrounds, Studio effects and adaptive audio.
- Chat, Keep and Forms: Ask Gemini, AI Overviews, answers, conversation/file summaries, automated Meet recap cards, translation, the Gemini agent/minis, voice notes, question generation and response summaries.
- YouTube and Studio: Ask YouTube, AI summaries, dubbing, Ask Studio and AI titles/thumbnails.
- Maps and Photos: Ask Maps, Gemini navigation and AI photo/video tools. Ask Photos itself is mobile-only and is not web-testable.
- Shopping: Google AI virtual Try-on on shopping.google.com and Google Search /shopping routes.
- Calendar, Ads, Cloud, Developers and Analytics: AI scheduling, generated ad assets, Cloud Assist, Code Assist, AI summaries and Ask Advisor.
- Vids: AI video, voiceover, avatar, image, music and background tools.
- Google Voice and Workspace Studio: AI call notes, Gemini-built flows and AI-powered steps.
- Google Colab: Gemini chat, AI autocompletion, generated/explained code, error fixing and Data Science Agent.
- CC: the CC household-agent web page.
- Google Labs tools: Google Flow, Flow Music, Project Genie, Stax, Learn Your Way, Vantage, Pillowfort, Tabletop, Disco, Playground, Play with Putty, Literature Insights, Hypothesis Generation, Computational Discovery and Stitch Loop.
- Standalone AI websites: Gemini, Gemini Notebook (formerly NotebookLM), Google AI Studio, Google Labs, Firebase Studio (legacy), Pomelli, Stitch, Opal, Jules, CC, Google Flow, Flow Music, Project Genie, Stax, Learn Your Way, Vantage, Pillowfort, Tabletop, Disco, Playground, Play with Putty, Co-Scientist Workbench and Stitch Loop should display the extension's hidden-page notice until their individual switch is turned off. Firebase Studio is scheduled to shut down on March 22, 2027; only existing workspaces remain usable.

Also confirm that ordinary page content, normal navigation, ordinary Search/Write/Reply/Create actions, normal Colab notebook actions, email content and Calendar invitations/RSVP actions remain available. Ask Photos and Translate AI conversation practice are mobile-only and cannot be browser-tested here. Mixboard is shut down and is no longer in the active feature catalogue.

## Automated six-browser compatibility matrix

GitHub Actions installs the current stable vendor package separately for each of these desktop browsers on a GitHub-hosted Ubuntu runner:

| Browser | Vendor package | Test |
|---|---|---|
| Google Chrome | Google's official Chrome for Testing build on the Stable channel | Packaged ZIP extension smoke test |
| Microsoft Edge | `microsoft-edge-stable` | Unpacked extension smoke test |
| Brave | `brave-browser` | Unpacked extension smoke test |
| Vivaldi | `vivaldi-stable` | Unpacked extension smoke test |
| Opera One | `opera-stable` | Unpacked extension smoke test |
| Opera GX | `opera-gx-stable` | Unpacked extension smoke test |

Google Chrome CI uses Google's official **Chrome for Testing** stable-engine build because the retail Chrome stable build blocks command-line extension loading used by automation. The test uses the same Chrome engine and release channel; installation from the published Chrome Web Store listing must still be checked in retail Chrome after publication. Microsoft Edge, Brave, Vivaldi, Opera One and Opera GX use their official vendor builds. The extension is loaded unpacked for the local test; Opera's Chrome Web Store helper flow is not simulated. Opera's separate **Allow access to search page results** setting is browser-owned and disabled in a fresh CI profile, so Opera Search injection is reported as an expected privacy guard unless that option is enabled. The source-validation job builds the release ZIP once and writes `dist/SHA256SUMS.txt`. It uploads the ZIP and checksum as one immutable workflow artifact. Each of the six browser jobs downloads that same artifact, verifies the SHA-256 sidecar with `sha256sum --check`, unpacks the one ZIP into a clean test profile and records the exact browser version in its job log. It runs the same extension checks separately in each installed browser: loading the packaged Manifest V3 extension, opening the popup and full settings page, checking all 48 service and 89 feature switches, and verifying that AI-labelled fixture controls are hidden while ordinary controls remain available. It also checks dynamic labels, settings changes and the privacy notice.

The test pages are local synthetic fixtures. They are not live Google pages, do not sign in to Google and do not prove that every current Google interface is covered. Opera One and Opera GX apply a separate browser-owned privacy safeguard that blocks extensions from modifying built-in search results by default. In clean CI profiles, the Search fixture confirms that the mock page is served and records this documented block without treating it as an extension failure. To use AI Feature Hider on Search pages in Opera, open `opera://extensions`, select **Details** for AI Feature Hider, enable **Allow access to search page results**, then reopen Google Search tabs. Opera controls this setting; AI Feature Hider deliberately does not request broader host permissions to work around it. When the setting is enabled, Search layout assertions run normally. A successful unpacked test is not the same as installing the published item from the Chrome Web Store.

The Chrome job captures two genuine screenshots of the extension's own settings page at **1280×800** and renders the required **440×280 PNG small promotional image** from the editable `store-assets/promo.svg` artwork. All three files are uploaded together as the `chrome-web-store-listing-assets` GitHub Actions artifact, retained for 90 days (subject to repository retention settings). The screenshot images show the actual extension UI, not fabricated Google pages.

To run the browser test locally with a Playwright-managed Chromium build:

```sh
npx playwright install chromium
RUN_BROWSER_E2E=1 node --test tests/browser-extension.test.js
```

For a locally installed Chromium-based browser, set `BROWSER_EXECUTABLE_PATH` to its executable and `BROWSER_LABEL` to its product name before running the same test.


## Search host checks

Use several domains from Google's published [supported Search domain list](https://www.google.com/supported_domains). Confirm that access is limited to the homepage, `/search`, `/ai` and `/shopping` routes on apex and `www` hosts.

## Manual checks for the six Chrome Web Store target browsers

**Manual live-page result:** individual manual testing has not yet been completed for any of the six 1.4.0 targets. The automated vendor-browser matrix is a separate check and does not count as manual live-page verification. Do not describe Opera GX or any other browser as manually verified until its own result is recorded.

| Browser | Exact version and operating system | Installation method | Result |
|---|---|---|---|
| Google Chrome | Not yet recorded | Not yet tested | Not tested |
| Microsoft Edge | Not yet recorded | Not yet tested | Not tested |
| Brave | Not yet recorded | Not yet tested | Not tested |
| Vivaldi | Not yet recorded | Not yet tested | Not tested |
| Opera One | Not yet recorded | Not yet tested | Not tested |
| Opera GX | Not yet recorded | Not yet tested | Not tested |

For pre-release testing, use the exact unpacked build from the candidate release commit:

1. Install the unpacked extension using each browser's own extensions page and developer-mode / load-unpacked feature.
2. Confirm that the extension loads without manifest, permission or content-script errors.
3. Open the toolbar popup. Confirm the master control, all 48 Google service switches and all 89 feature switches load.
4. Select **Open full settings**. Confirm the full settings page opens and shows the same saved preferences.
5. Turn one service switch off and on. Confirm only the relevant service's AI controls are revealed and hidden again.
6. Turn individual features off and on. Confirm the chosen feature changes without resetting unrelated switches.
7. Confirm settings persist after closing and reopening the popup and after restarting the browser.
8. Check representative pages from Search, Gmail, Drive, Docs, Sheets, Slides, Meet, Chat, YouTube, Google Flow Music and other listed Google services. Confirm labelled AI controls are hidden and ordinary navigation, document, email and calendar actions remain available.
9. Check dynamic page changes and inspect the browser's extension manager and developer console for errors.
10. Record the browser's exact version, operating system, package commit, installation method, date, result and any relevant error details.

For Edge, allow extensions from other stores when prompted and follow Microsoft's Chrome Web Store installation steps. Brave and Vivaldi have their own Chrome Web Store installation guidance. For Opera One and Opera GX, follow Opera's current instructions; its official help currently describes installing **Install Chrome extensions** from the Opera add-ons store before selecting **Add to Opera** in the Chrome Web Store. Use the method actually required by the tested browser version, and record it.

After the Chrome Web Store listing is published, separately verify that the item can be installed from the live listing in each of the six browsers. A successful unpacked test or the ability to install another Chrome Web Store item does not prove that this extension works correctly. Keep the six results separate. In particular, **Opera GX must have its own test result** and must not inherit Opera One's result.

## Chrome's native AI controls

A normal extension cannot change Chrome's address-bar or toolbar controls, Settings pages or on-device AI models. Follow the README steps to hide Chrome AI Mode, the Gemini toolbar icon and on-device generative models in Chrome Settings. This is a separate manual check.

## Verification limits

Automated tests exercise representative HTML and accessibility patterns, but they cannot prove that every current Google interface variant has been recognised. Google may rename, move or rebuild controls; a control or panel with no useful accessible name, tooltip, heading or associated label may still remain visible. Manual checks on current live Google pages in Chrome and the other intended Chromium browsers are required before the release is described as fully verified.


## Pause and resume hiding

- In the toolbar popup and full settings page, select **Pause hiding**. All matching AI controls and whole-page destinations should become visible immediately on supported tabs.
- Confirm the values of all category, product and individual feature switches remain unchanged while paused.
- Select **Resume hiding**. The exact saved choices should be reapplied to already-open supported tabs without requiring a page reload.
- Press `Alt+Shift+H` to toggle pause/resume. The browser's extension-shortcut settings can be used to change the suggested shortcut.
- Confirm the shortcut uses sync storage when available and local extension storage otherwise; no network request, account, activation or paid feature is involved.


## Google Search Web results mode

- Confirm a new installation uses **Normal Google Search**.
- Select **Web results only** in either settings view, open a supported Google Search page and submit a new query using Google's search form.
- Confirm the submitted GET form contains exactly one hidden `udm=14` field and that the existing query field and its value are unchanged.
- Confirm normal links, external forms, POST forms, non-Search Google pages and already-cancelled submissions are not modified.
- Select **Pause hiding** and confirm the Web filter is temporarily inactive. Resume and confirm the saved Search mode works again.
- Change back to **Normal Google Search** and confirm no Web-filter field is added.
- Search terms are not read or saved by this feature. A normal Search request is still submitted to Google by the browser.


## Gmail editing bar and Gemini offer coverage

- Confirm **Describe your change** is hidden when the Gmail Compose feature is enabled.
- Turn off only the Compose feature and confirm the bar becomes visible even when other AI features remain hidden.
- Confirm ordinary Gmail buttons labelled **Change** remain visible.
- Confirm Gemini Advanced, Gemini Pro, Gemini trial and Google One AI Premium promotion labels are hidden by the other-AI switch and return when that switch is disabled.
