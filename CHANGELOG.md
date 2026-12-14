## 1.6.4 - Add further Google AI control coverage

- Hide Google Developers' **Explain this code** control under the existing Developer AI switch.
- Recognise explicit **Gemini in Google Analytics** and **Gemini in Google Cloud** labels under their existing Analytics AI and Cloud Assist switches.
- Recognise the Google Docs **Describe your change** prompt bar under the existing bottom-bar feature switch.
- Add regression tests proving each control hides by default and is restored when its own feature switch is disabled.
- Preserve all existing services, feature settings, limited host matching and local-only operation.
- Recognise Google's newer **Organized with AI** Search layout and hide it with the existing Search AI Overview switch.
- Detect AI Overviews using Google's Search result marker as well as English and common translated headings; detect AI Mode links by same-domain destination rather than English labels alone.
- Return direct AI Mode routes to normal Search when AI Mode hiding is enabled, preserving the search query, Search service switch, pause state and optional Web results-only preference.
- Add Chrome browser regression coverage for dynamically inserted AI results, blank-layout cleanup and preservation of ordinary links, Images, People also ask, videos and sponsored listings.

## 1.6.3 - Correct product artwork, persistent dropdowns and tighter Search cleanup

- Replace the single-blue Google Photos and Google Ads icons with recognisable full-colour product marks; audit the remaining bundled icons and keep their existing product-specific artwork.
- Make product-option dropdowns closed by default and behave as a single-open accordion. Remember the one selected open product in local extension storage so open and closed states survive closing and reopening the toolbar popup.
- Improve empty-layout detection so invisible and aria-hidden placeholder content does not keep an otherwise empty AI result wrapper on the page.
- Add browser regression coverage for the Search AI Overview reserved-space gap, preserved organic results, single-open dropdown behaviour, and dropdown state persistence.
- Preserve all existing service switches, individual AI feature switches, shared Workspace controls, product settings and the separate full settings page.

## 1.6.2 - Complete toolbar settings and full-page scrolling

- Make the entire toolbar popup scroll as one continuous page from the heading and global controls through every service category, product switch, individual AI feature and footer.
- Remove the nested, constrained settings scroll area that could make the popup appear to stop before the remaining settings.
- Keep all 48 product/service controls, all 89 individual AI feature switches, the shared Workspace controls and all 13 display categories in the toolbar popup. Individual product option groups remain expanded by default.
- Retain the separate full settings page, existing settings storage, saved preferences, pause/resume control and Google Search mode.
- Keep the 400-pixel readable popup width and use an explicit, high-contrast scrollbar; fit the popup within shorter browser viewports.
- Add a regression test requiring whole-popup scrolling and normal document flow for the complete settings list.

## 1.6.1 - Readable settings and compact hidden AI layout

- Widen the toolbar popup to 400×600 pixels and increase the size of service names, descriptions, product controls and feature labels.
- Show service descriptions in the toolbar popup instead of hiding them, while retaining a vertically scrollable list with touch/trackpad-friendly scrolling.
- Increase text, row spacing and control sizes on the full settings page, keeping ordinary page scrolling.
- Collapse only empty div, section, aside and article wrappers left behind after hiding AI content. Visible neighbouring text, controls, links, media and custom components keep their surrounding result containers visible.
- Reconcile collapsed wrappers when Google updates, replaces or removes content, so old blank gaps do not remain after live changes or reloads.
- Keep normal on/off changes live; no page reload is required to clear empty AI layout shells.
- Add browser regression coverage for a fixed-height AI Overview wrapper, preserved nearby content, readable settings and scrolling to both ends of the popup.

## 1.6.0 - Optional Google Search Web filter

- Add a separately saved Normal Google Search / Web results only choice to the toolbar popup and full settings page.
- In Web results only mode, add Google's native `udm=14` parameter only to GET forms targeting the same supported Google host's `/search` route and containing a query field.
- Do not intercept ordinary links, other Google services, POST forms, external form actions or cancelled submissions.
- Keep Normal Google Search as the default; pausing the extension also pauses the Web filter behaviour.
- Disclose that Google's Web filter may omit images, video, shopping and other rich result types, and that search terms are not read, stored or sent to the extension developer.
- Add regression tests for supported form changes, duplicate parameters, invalid forms, service boundaries, pause state and the settings UI.
- Hide Gmail's **Describe your change** editing bar through the existing Compose switch, without hiding ordinary Gmail change actions.
- Expand Gemini Advanced, Pro and Google One AI Premium promotion detection, controlled by the existing other-AI feature switch.
- Fix the release packager to stage every manifest-declared script and verify all manifest-referenced runtime files exist in the ZIP.

## 1.5.0 - Free Pause and Resume controls

- Add an explicit Pause hiding / Resume hiding control to both the toolbar popup and full settings page.
- Pause temporarily disables matching-element and whole-page hiding without rewriting any product, category or individual feature preference; resuming restores the exact saved choices.
- Add the `Alt+Shift+H` keyboard shortcut, using the same browser sync/local storage fallback as the settings UI.
- Preserve the original toolbar icon artwork and light-mode popup palette; the icon's white tile and neutral border help it remain distinct on light and dark browser toolbars.
- Add regression coverage for pause state, storage fallback, preference preservation, shortcut dispatch and settings-page controls.

## 1.4.5 - Category-wide Hide all controls

- Add a Hide all switch to every product-family header, applying the change to every product and AI feature inside that category.
- Keep product-level Hide all switches and all individual AI feature switches independently available.
- Show a mixed state on category and product switches when only some of their AI features are hidden, and synchronise all parent controls after any individual change or saved-settings update.
- Update popup layout, testing guidance and regression coverage for category-wide, product-wide and individual controls.

## 1.4.4 - Unified live hiding and automatic reload recovery (PR #39)

- Batch MutationObserver work with requestAnimationFrame and deduplicate changed roots, avoiding repeated full-subtree scans for each mutation.
- Limit matcher text reads to candidate controls and explicit heading-led AI panels rather than generic large page containers.
- Verify rendered visibility, not only the extension's marker attribute, before deciding that live hiding failed.
- Keep the live method first. After a short verification window, request one automatic reload only when an enabled AI feature is still visible, the page is on a manifest-supported HTTPS route and the user has not interacted with the page.
- Move reload handling into a Manifest V3 service worker and persist a per-tab/per-host attempt guard in browser session storage, so service-worker restarts cannot cause an automatic reload loop.
- Preserve all existing service and feature switches. Normal feature changes still update already-open pages live without reloading them; the reload is only a last-resort recovery.
- Add regression coverage for batched scans, actual visibility verification, user-interaction protection, supported-route allowlisting and the one-attempt reload guard.

## 1.4.3 - Live AI hiding without page reloads (PR #38 validation passed in run #813)

- Start the content script at `document_start` and apply a conservative first hide pass synchronously before waiting for saved preferences, reducing the initial flash of AI controls.
- Continue to apply saved popup/settings changes in the already-open page through the storage change listener; no page reload is used for normal on/off changes.
- Observe open Shadow DOM as well as the light DOM so clearly labelled controls added by component-based interfaces are detected, hidden and restored.
- Resolve `aria-labelledby` and `aria-describedby` references within the control's own document or shadow root.
- Add browser coverage for switching a feature off and on in place, newly inserted controls, open-shadow controls and zero page navigations during toggles.

# Changelog

## 1.4.2 - Gemini sparkle with red slash

- Replaced the superseded custom crossed-spark toolbar draft with the recognisable four-point multicolour Gemini sparkle and a separate red diagonal slash overlay on a white background.
- Added editable SVG source and regenerated the 16, 32, 48 and 128 pixel toolbar PNGs.
- Updated the manifest, package metadata and regression test to version 1.4.2.
- No service switches, individual feature switches, saved settings, permissions, website matching or hiding behaviour changed. Post-merge run #801 passed all seven validation jobs. Written approval for the altered Gemini mark and public distribution remains an owner release gate.
- The owner must confirm that written approval covers the Gemini mark and the additional slash overlay in a publicly distributed browser extension.


## 1.4.0 - Expanded Google AI controls and settings

- Added local service-identification artwork for all 48 service rows plus the shared Workspace row. The 49 mappings resolve to 39 unique local image files (29 SVGs and 10 PNGs); the package loads these local assets at runtime.
- Removed the 26 community-sourced Simple Icons assets from the earlier development build. The current artwork set combines the project's separately licensed SVG resources with the Google product/site imagery recorded in `GOOGLE_BRAND_ASSET_REVIEW.md`; the package and browser tests validate local image packaging and loading.
- Updated the Chrome Web Store promotional image and genuine settings screenshots for the final AI Feature Hider identity while retaining the original deep-teal and warm-neutral palette. Post-merge GitHub Actions run #770 passed all seven jobs. The current `ai-feature-hider-1.4.0.zip` SHA-256 is `65c1a730ae8c37fac507b97f485af2328445c2de55fe628bc88bb88af2c9acc1`.

- Finalised the toolbar popup as a 360×600-pixel, vertically scrollable product-by-product settings list, shared with the full settings page.
- Added 48 individual product/service **Hide all** controls and 89 individual AI feature switches under their matching products; the four shared Workspace controls have their own group.
- Added separate Google Search and Google Shopping virtual try-on switches, including independent stored preferences and migration coverage.
- Merged the final arrangement through PR #13 and validated the post-merge `main` build in workflow run #662: all seven jobs passed, with 109 automated test entries (107 passed, 0 failed, 2 skipped) and all six browser jobs successful.
- Fixed individual feature rows so each feature name appears above its explanation with clear spacing in the full settings page; the compact popup continues to hide descriptions. Added source-level and browser-computed-layout regression checks, then verified all six browser targets in PR #15 and post-merge run #662.
- Replaced the previous blue accent and blue-tinted settings surfaces with an original deep-teal and warm-neutral palette, while keeping the existing Arial/system typography, switch behaviour, focus states and layout. Added a regression test to prevent the previous palette from returning.
- Validated the final palette revision in PR #18 workflow run #669 before merge: 110 Node test entries (108 passed, 0 failed, 2 skipped), all six browser checks successful, and the rebuilt 1.4.0 package and store images produced. The downloaded package matched its SHA-256 sidecar (`8a7eb7daabd2d9ead3c3adccfeafb38adf002843cdc57999e8228304ec66d8a4`).

- Initially added a right-aligned **More** dropdown at the end of the README; it was subsequently removed. Contributing, Security, Licensing and Code of Conduct remain available as separate root-level documents.
- Added the Code of Conduct and a clear licensing-status notice to both the current main branch and the 1.4.0 development branch. No licence terms have been selected or invented.
- Added automated documentation checks for the README menu order, linked policy files and licensing-status wording.
- Hardened saved-settings loading so invalid top-level values and null/array feature or service maps fall back safely to the default switches while preserving valid saved choices.
- Added storage regression tests for partial preferences, malformed maps, defaults preservation and unknown saved fields.
- Narrowed AI-panel detection so an ordinary unlabelled `aside` is not treated as an AI panel; recognised heading-led and accessibility-labelled AI sidebars remain supported. The focused matcher tests cover all three cases.

- Added keyboard-accessible dropdown headings for every individual AI feature group in the popup and full settings page. An earlier development build used community-sourced SVG service icons; PR #20 removed those assets. Later artwork work replaced the placeholders with the locally bundled product/site imagery documented in `GOOGLE_BRAND_ASSET_REVIEW.md`.
- Added automated browser checks for bundled service-image loading, dropdown expand/collapse behaviour and unchanged service/feature switch counts, including the separate Vivaldi test.

- Added a dedicated full-size options page that shares the same 48 service and 89 feature switches as the toolbar popup.
- Kept already-open popup and full settings views synchronised through browser storage change events; update checkbox states in place so changing settings does not discard keyboard focus.
- Reduced dynamic accessibility-label lookups to a single targeted, deduplicated selector for changed element IDs instead of rescanning every labelled element; added source-contract and browser regression coverage.
- Added source-contract and six-browser interaction checks for two-way settings synchronisation and focus retention.
- Aligned the development manifest and package metadata to version `1.4.0`; this is not a public store release.
- Added original 16, 32, 48 and 128 pixel extension icons, a Chrome Web Store listing draft and a reproducible package script.
- Added a GitHub-hosted six-browser compatibility matrix for Chrome, Edge, Brave, Vivaldi, Opera One and Opera GX. The source-validation job creates one release ZIP and SHA-256 sidecar; all six browser jobs download and verify that exact same ZIP before testing it against their respective browser packages.
- Updated the GitHub Node setup action to the immutable stable v7.1.0 release and added a regression check for its full commit pin.
- Normalised release ZIP file timestamps and sorted archive paths before hashing so repeated packaging of the same file contents has a stable archive layout.
- Added the required 440×280 Chrome Web Store small promotional image source and an automated PNG render. The Chrome job captures two genuine 1280×800 settings screenshots; all listing images are uploaded in one artifact.
- Added genuine 1280×800 settings-page screenshots captured from the real extension UI in Chrome Actions and uploaded as a reviewable artifact.
- Expanded the privacy policy and Chrome Web Store listing to disclose local processing of page addresses, accessible descriptions and the text of clearly labelled AI panels, and to explain the single-purpose consent and Limited Use boundaries.
- Added a browser storage adapter that uses sync storage when supported and falls back to local extension storage when sync is unavailable.
- Removed Arc from the intended desktop Chromium browser targets; automated vendor-browser checks are separate from live Google-page and post-publication store-install verification.

- Expanded the popup from the original 12 controls to 89 individually configurable feature switches grouped by Google product.
- Added 48 independent Google service switches, a master **Hide all AI** switch, and an **Other clearly labelled AI controls** catch-all switch.
- Added Google Shopping's AI virtual try-on on Search and Shopping pages, plus Firebase Studio as a legacy browser-based AI development environment.
- Added a separate shared switch for the new Gemini agent and specialised minis across Gmail, Chat, Drive, Docs, Sheets and Slides.
- Added coverage for Gmail Help me schedule, Drive Catch me up and Organize my files, Docs personalized documents and summaries, Sheets generated insights, Slides generated and edited slides, Meet backgrounds/Studio effects/adaptive audio, Chat answers/summaries/files/translation and Forms question generation/response summaries.
- Added Google Maps Ask Maps and Gemini navigation, Google Photos Ask Photos and AI creation/editing, YouTube AI dubbing, Google Vids AI video/voice/image features, and Google Labs.
- Added Google Voice AI call notes and Gemini-built automation flows in Workspace Studio.
- Added Google Colab's AI chat, code help, autocompletion and Data Science Agent controls, plus a separate CC household-agent web-page switch.
- Added individual hiding for Google Flow, Flow Music, Project Genie, Stax, Learn Your Way, Vantage, Pillowfort, Tabletop, Disco, Playground, Play with Putty, Literature Insights, Hypothesis Generation, Computational Discovery and Stitch Loop.
- Added dedicated page hiding for Gemini, NotebookLM, Google AI Studio, Google Labs, Pomelli, Stitch, Opal, Jules, Flow, Flow Music, Project Genie, Stax, Learn Your Way, Vantage, Pillowfort, Tabletop, Disco, Playground, Play with Putty, Google Labs Science tools and Stitch Loop with individual switches to reveal each site again.
- Removed Mixboard from the catalogue after its announced shutdown on September 28, 2026.
- Documented Firebase Studio's shutdown date of March 22, 2027; existing workspaces only remain available until then.
- Documented the browser-level AI controls that must be switched off separately in Chrome Settings; a normal extension cannot change Chrome's own toolbar or on-device AI settings.
- Documented that Ask Photos is currently unavailable on the web, so its native mobile feature cannot be hidden by this desktop extension.
- Added Jules as a legacy AI app target. Google made Jules read-only on November 11, 2026 and announced its wind-down for December 31, 2026.
- Updated the settings labels for Jules and Firebase Studio to show their actual remaining access windows and shutdown dates.
- Preserved ordinary Calendar invitation titles and RSVP actions while targeting explicitly labelled Calendar AI controls.
- Expanded accessible-name detection to follow `aria-labelledby` and `aria-describedby` references and to recognise additional Google tooltip attributes and dynamic attribute changes.
- Added best-effort detection for common heading-led AI answer cards in plain sections, articles and small generic `div` containers even when Google omits a standard ARIA role or labelled region.
- Reduced the heading-led panel text threshold so a recognised AI answer card is still hidden when Google returns only a short answer.
- Added browser-by-operating-system availability and local installation guidance for the six intended Chromium targets; clarified that Arc is not a 1.4.0 target and Firefox remains a separate future-browser evaluation, not a verified 1.4.0 target.
- Updated Edge, Brave, Vivaldi, Opera One and Opera GX installation guidance with current vendor instructions. For Opera, follow the current **Add to Opera** prompt and install a helper only if the browser itself requires it; documented Opera GX Linux availability.
- Made title and tooltip values fallback labels for icon-only controls, so unrelated tooltip text no longer overrides an ordinary accessible name or visible action label.
- Narrowed brand matching so an incidental sentence or button label that merely mentions Gemini or AI is not hidden unless it names a recognised AI action or is an exact AI/Gemini control label.
- Added regression tests for accessible-name references, plain heading-led panels, tooltip priority and ordinary Gemini/AI mentions.
- Extended the shared Workspace agent switch to cover the Gemini agent, personal/team/coworker minis, mini agents, invitation/mention controls and explicit delegation/handoff labels announced in December 2026.
- Added Gmail AI Inbox sub-section detection for Suggested to-dos, Topics to catch up on, Bundled for you and Priority tasks.
- Added Google Chat detection for automated Google Meet recap cards and meeting recap headings, while protecting ordinary user-written recap text.
- Updated the settings and documentation label to Google's current **Gemini Notebook** name while retaining the `notebooklm.google.com` host and switch.
- Expanded unit and headless Chromium fixtures to cover the new Workspace agent, AI Inbox and Chat recap surfaces.
- Made the package script copy and individually verify each required icon before creating the extension ZIP.
- Added exact host permissions for the additional Google AI products rather than broad all-site access.
- Documented the limitation that an extension cannot alter Chrome's native toolbar or internal Settings UI.
- Expanded automated tests for new product features, independent switches, dedicated AI pages and ordinary actions.

The 1.4.0 implementation is merged into `main`. The final product-by-product settings layout, readable feature rows, original palette, service imagery and AI Feature Hider title are included in the current main build. PR #29 was merged, and post-merge run #770 passed source/tests/package validation plus the six-browser matrix. The current store package and listing images are recorded in `RELEASE_CHECKLIST.md` and `STORE_LISTING.md`. The Chrome Web Store listing has not been submitted, approved or published. The proposed title uses the compatibility wording described in `GOOGLE_BRAND_ASSET_REVIEW.md`; this is not legal clearance, and the owner must separately verify written permission for bundled Google imagery. No public release tag has been created.

## 0.1.0 - Initial independent implementation

- Added a Chrome and Firefox Manifest V3 extension structure.
- Added narrowly scoped Google Workspace site matching.
- Added Gemini-labelled control detection and dynamic-page observation.
- Added automated tests, privacy and security notes, and repository-local validation automation.
- No analytics, telemetry, advertising or remote code are used.

This is an initial development version. Current Google UI coverage requires manual browser verification.
