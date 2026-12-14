# 1.4.3 release readiness checklist

> **Current scope update — 14 December 2026:** Google Chrome desktop is the only supported installation target. Earlier six-browser validation entries are historical records; they do not authorise or recommend installing this extension in another browser.

**Release state: AUTOMATED VALIDATION PASSED — REAL-PAGE AND OWNER REVIEW PENDING**

Updated on **14 December 2026 (Australia/Sydney)**. Version 1.4.3 moves hiding to document start, applies settings changes without reloading, and observes newly inserted controls in open Shadow DOM. The 1.4.3 live-runtime update has passed its complete seven-job workflow.

## 1.4.3 live-runtime validation — PR #38, run #813

- [x] PR #38 validation run [#813](https://github.com/conz20/AI-Feature-Hider/actions/runs/49153543856) passed all seven jobs: source/tests/package build and Chrome, Edge, Brave, Vivaldi, Opera One and Opera GX.
- [x] Node suite reported 134 entries: 132 passed, 0 failed and 2 skipped.
- [x] Browser tests verified switching an AI feature off/on in an already-open tab without a page navigation or reload.
- [x] Browser tests verified controls inserted after initial load, open Shadow DOM controls, ARIA-labelled controls whose labels change, and restoring already-hidden Shadow DOM controls when a switch is turned off.
- [x] Content script starts at `document_start`, performs an initial hide pass before loading saved settings, and applies setting changes through the storage-change listener and MutationObserver. No automatic page reload code is present.
- [ ] Test signed-in real Google pages on the owner's devices and record exact browser/OS versions. Automated fixtures are not equivalent to a live Google-account test.
- [ ] Verify the written approval document covers the exact Gemini mark, red slash overlay, bundled service artwork and public extension distribution.

## Previous 1.4.0 main-branch verification

- [x] PR #26 merged: refreshed Gemini, Google AI Studio and Gemini Notebook artwork with explicit colours.
- [x] PR #27 merged: local images for all 48 service rows and the shared Workspace row, plus corrected Flow artwork and Chrome Web Store promo.
- [x] GitHub Actions [run #781](https://github.com/conz20/AI-Feature-Hider/actions/runs/48991879710) completed successfully on the current main commit. All seven jobs passed: source/tests/package build, Chrome, Edge, Brave, Vivaldi, Opera One and Opera GX.
- [x] Main package artifact [#16624197478](https://github.com/conz20/AI-Feature-Hider/actions/runs/48991879710/artifacts/16624197478) downloaded and checked. Inner ZIP: `ai-feature-hider-1.4.0.zip`. SHA-256: `6560b6197b30ca72fd9c1d1e595a939847b8ec94d0de397ca227f9ee5ba88e54`; checksum sidecar verified successfully.
- [x] Store image artifact [#16623618742](https://github.com/conz20/AI-Feature-Hider/actions/runs/48991879710/artifacts/16623618742) downloaded and checked. It contains the 440×280 promo, two 1280×800 settings screenshots and two 360×600 popup previews.
- [x] Package integrity verified. All 49 image mappings resolve to 39 unique local image files (29 SVGs and 10 PNGs). No remote image requests are made by the extension at runtime.
- [x] Manifest checked: `storage`, `activeTab` and `scripting` are declared; no separate broad `host_permissions` or all-sites permission is declared. The active-tab helper injects only into the current tab after the user opens the popup and only when its URL matches an existing supported content-script pattern.
- [x] The current run #781 store image artifact [#16623618742](https://github.com/conz20/AI-Feature-Hider/actions/runs/48991879710/artifacts/16623618742) contains the 440×280 promotional PNG and four extension screenshots.
- [x] README and release notes record the final merged state and exact package checksum.

## Previous 1.4.0 post-merge verification — run #781

- [x] Final release hand-off documentation synchronized on `main` at commit `0af512a04e20f2b43e3c675c59f43385db6c5496` (following PR #31's earlier merge).
- [x] Post-merge GitHub Actions run #781 passed all seven jobs: source/tests/package build plus Chrome, Edge, Brave, Vivaldi, Opera One and Opera GX.
- [x] The Node test suite reported 125 entries: 123 passed, 0 failed and 2 skipped.
- [x] Main package artifact [#16624197478](https://github.com/conz20/AI-Feature-Hider/actions/runs/48991879710/artifacts/16624197478) downloaded. Inner ZIP: `ai-feature-hider-1.4.0.zip`.
- [x] SHA-256 verified against the artifact sidecar: `6560b6197b30ca72fd9c1d1e595a939847b8ec94d0de397ca227f9ee5ba88e54`.
- [x] Updated privacy-policy links inside both packaged settings views point to `https://github.com/conz20/AI-Feature-Hider/blob/main/PRIVACY.md`.
- [x] Main store image artifact [#16623618742](https://github.com/conz20/AI-Feature-Hider/actions/runs/48991879710/artifacts/16623618742) downloaded. The promo is 440×280; both settings screenshots are 1280×800; both popup previews are 360×600.
## 1.4.3 live-runtime checks and remaining store gates

- [ ] Perform real Google-page checks in retail Google Chrome, recording Chrome version, operating system and installation method. The automated Chrome job uses local synthetic page fixtures; it does not log into or test real Google accounts.
- [ ] Confirm the written approval document covers the exact service marks, icons, Gemini toolbar mark, added red slash overlay and public extension distribution. The repository records that the owner said approval exists, but the approval document has not been added to the repository or reviewed here.
- [x] Set the proposed Chrome Web Store title to **AI Feature Hider for Google Workspace™**; keep **AI Feature Hider** as the extension's own product name.
- [x] Update the popup and full settings page headings and browser titles to **AI Feature Hider**.
- [x] Use compatibility wording (“for Google Workspace™”), Gemini™ in the short description, and trademark attribution in the listing.
- [x] Align the title and description with published Chrome Web Store compatibility-reference wording. This is not Google's approval or a guarantee against a legal objection.
- [ ] Verify the owner's written permission covers every bundled Google product image/icon, the Gemini toolbar mark with its added red slash overlay, and public distribution; replace any asset not covered.
- [ ] Open the privacy and support URLs in a signed-out browser and confirm they work.
- [ ] In the developer account, confirm 2-Step Verification, current contact information and support details.
- [ ] Complete the Chrome Web Store Privacy practices declarations to match the final ZIP and `PRIVACY.md`, including Web browsing activity, Website content and stored settings/preferences where the dashboard requests them.
- [ ] Confirm single-purpose wording, website access and permission declarations match `manifest.json`, `PRIVACY.md` and the submitted ZIP.
- [ ] Choose countries/regions and distribution settings in the developer dashboard.
- [ ] Upload the exact verified main-branch ZIP from artifact #16624197478 and the approved listing images from artifact #16623618742.
- [ ] Review Google's final preview and submit the listing for review.
- [ ] Address any review feedback and wait for approval.
- [ ] After publication, test installation and updates from the live listing in retail Google Chrome only.
- [ ] Only after publication, record the public listing URL, published version and release date.

## Documentation and project policies

- [x] README intentionally has no right-aligned **More** navigation dropdown. Core contributor, security, licensing and conduct guidance remains in its own root-level documents.
- [x] The Code of Conduct is present on `main` and the 1.4.0 development branch.
- [x] The licensing status is documented on both branches. No software licence has been selected, so the project is not described as open source and no licence terms have been invented.
- [x] The contributor guide links to the Code of Conduct and licensing status.
- [x] Checked relative links across the 12 Markdown files in the development branch; all 10 distinct local link targets resolve to repository files.
- [x] Run `tests/documentation.test.js` as part of the complete `npm test` suite on the redesigned main build; it passed in run #752.

## Settings interface acceptance

- [x] Both the toolbar popup and full settings page use the same renderer and saved preferences.
- [x] Both open settings views listen for browser storage changes and update existing switches in place; the save callback does not rebuild the interface and discard focus.
- [x] Chrome, Edge, Brave, Opera One and Opera GX confirmed live two-way popup/options synchronization and keyboard-focus retention. Vivaldi passed a popup/options-page smoke test with the expected controls; its synthetic page-fixture checks are not claimed.
- [x] All 48 service rows display a matching local image beside their name and switch. The 49 service mappings (48 services plus the shared Workspace row) use 30 SVG mappings and 19 PNG mappings across 10 distinct PNG images: nine official-site favicons and the Google Flow app icon from its official TestFlight listing. Shared files are reused where products share an image or hostname.
- [x] Each individual AI feature group has a labelled heading and dropdown chevron; the group controls do not use product artwork.
- [x] Group headings are real keyboard-accessible buttons with `aria-expanded` and `aria-controls`.
- [x] Expanding and collapsing a group only hides or shows that group's own feature switches. It does not change saved feature preferences.
- [x] The popup is fixed at 360×600 pixels and contains one independently scrollable vertical list. The full settings page is a normal-flowing, single-column page capped at 720 pixels wide; its footer no longer overlaps the list.
- [x] Product settings are arranged vertically: 48 product/service Hide all switches plus 89 individual feature switches, grouped beneath each matching product. The four cross-product Workspace controls have their own shared group. All dropdowns start expanded.
- [x] Unit/source-contract tests cover all 49 image mappings, 39 unique bundled image files, safe SVG content, square PNG validation, the 10 distinct site/app image sources, local-only runtime image loading, popup size and scrollbar, dropdown structure, accessibility, grouped switch placement and full-page single-column styling.
- [x] Source-contract tests require all 89 individual feature switches to be assigned exactly once to the correct product or shared group.
- [x] Individual feature names and explanations appear on separate lines with clear spacing in the full settings page; the compact toolbar popup continues to hide descriptions. The regression test and browser layout assertion passed in PR #15, and the final main build passed in run #752.
- [x] Browser smoke tests require all 49 service and shared Workspace images to load from the packaged extension, and cover expand/collapse interaction in the supported-browser test flows.
- [x] The complete test suite and all six browser jobs passed on the redesigned main build in run #752.

## Code and package gates

- [x] PR #5 was squash-merged into `main` after all seven final-head workflow jobs passed.
- [x] Run `npm test` successfully on the post-merge build: 109 test entries, 107 passed, 0 failed and 2 skipped; the six browser validation jobs ran separately.
- [x] Run the real package build successfully; the 1.4.0 ZIP bundles all mapped service images locally, including the downloaded site/app PNGs, and passes archive-integrity validation.
- [x] The workflow creates one release ZIP and SHA-256 sidecar, then shares the same verified artifact, including all bundled product marks, with all six browser jobs.
- [x] The package script normalises staged file timestamps, sorts archive paths and strips extra ZIP metadata before writing the archive.
- [x] A regression test guards the deterministic ZIP command and the single-artifact/checksum workflow.
- [x] Every GitHub-maintained `actions/*` dependency is pinned to a verified full commit SHA; the package workflow regression test rejects floating version tags.
- [x] Dynamic `aria-labelledby` / `aria-describedby` changes resolve only matching ID references through one deduplicated selector; the focused source-contract and simulation tests pass (2/2).
- [x] Saved-settings merging now safely handles missing or malformed top-level settings and null/array feature or service maps; regression tests cover defaults, partial preferences and preservation of valid values.
- [x] The focused storage module test run passed 8/8 cases in an isolated Node harness using the current branch's storage implementation and corresponding test cases; this is not the complete repository test suite.
- [x] The matcher leaves ordinary unlabelled `aside` content visible while retaining recognised AI sidebars; the complete 54-case matcher test file passed in an isolated harness.
- [x] Parsed all 16 JavaScript source, test and build files from the current branch; no syntax errors were found.
- [x] Parsed the manifest and package metadata: both report version `1.4.0`, the manifest declares `storage`, `activeTab` and `scripting`, contains no separate broad host permission or all-sites match, and its 1,536 HTTPS content-script match patterns are unique.
- [x] Run the expanded storage regression tests and complete suite on the redesigned main build; the complete suite passed in run #752.
- [x] Confirm the exact ZIP tested by the browser matrix is the same verified 1.4.0 package artifact intended for owner review and store submission; all 49 image mappings resolve to local files inside the ZIP, with no remote image requests at runtime.
- [x] Verify `SHA256SUMS.txt` against the package locally and in all six browser jobs; retain the workflow artifacts for 90 days.
- [x] Confirm the manifest and package both report version `1.4.0`; no public release tag has been created.
- [x] Verified the current package contains the 39 unique local image files required by the 49 service mappings. No initials/monogram fallback remains; the popup and settings page load local assets only.

## Browser validation

The automated matrix uses GitHub-hosted Ubuntu runners. It tests the packaged extension with local synthetic Google-page fixtures. Chrome automation uses Google's Chrome for Testing stable-engine build rather than the retail Chrome Web Store install flow.

**Opera Search privacy note:** Opera One and Opera GX block extensions from modifying built-in search results by default. To test or use AI Feature Hider on Google Search pages in either browser, enable **Allow access to search page results** on the extension's Details page at `opera://extensions`. This is a browser-owned option; do not add broad extension host permissions as a workaround. See [Opera's content-script documentation](https://help.opera.com/en/extensions/content-scripts/).

- [x] GitHub Actions validation job passed on the redesigned main build in run #752.
- [x] Google Chrome matrix job passed (Chrome for Testing stable-engine build).
- [x] Microsoft Edge matrix job passed.
- [x] Brave matrix job passed.
- [x] Vivaldi popup/options-page compatibility smoke test passed. Page-fixture content-script checks are not claimed for Vivaldi.
- [x] Opera One matrix job passed.
- [x] Opera GX matrix job passed.
- [x] The browser jobs recorded their browser executable/version information in their logs; see run #752.
- [ ] Perform real Google-page checks in retail Google Chrome, recording Chrome version, operating system and installation method.
- [ ] After Chrome Web Store publication, separately test installation and updates from the live listing in retail Google Chrome only.

**Current runner and CI status (12 December 2026):** The repository is public and uses standard `ubuntu-latest` GitHub-hosted runners. No paid larger runners or self-hosted runners were used.

The earlier renamed main build was validated in [run #770](https://github.com/conz20/AI-Feature-Hider/actions/runs/48988090520). All seven jobs passed: source/tests/package validation, Chrome, Edge, Brave, Vivaldi, Opera One and Opera GX. The complete Node test suite and the separate six-browser matrix passed on the exact final main commit. The 1.4.0 ZIP contains the bundled local service artwork, passed ZIP integrity validation and was checksum-verified by the browser jobs. Its inner ZIP SHA-256 is `65c1a730ae8c37fac507b97f485af2328445c2de55fe628bc88bb88af2c9acc1`. All six browser jobs downloaded and tested the same package.

Chrome, Edge, Brave, Opera One and Opera GX ran the synthetic Google-page hiding and live popup/options settings-sync checks. Vivaldi passed the popup/options-page compatibility smoke test with all 48 product/service and 89 feature controls. The matrix uses synthetic pages, not live Google accounts. Live Google-page checks and macOS/Windows testing remain separate manual checks.

Run #770 was an earlier post-merge validation of the renamed implementation. Its package and store-image artifacts are superseded by the current run #781 artifacts recorded above.

### Runner recovery checks (no paid or self-hosted runner)

The repository is already public, and the workflow uses the standard `ubuntu-latest` GitHub-hosted runner. The no-cost configuration is in place. Do not switch to larger runners, enable paid overages or add a self-hosted runner. See [GitHub's billing and usage guidance](https://docs.github.com/en/actions/concepts/billing-and-usage) and [GitHub's standard hosted runner guidance](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#choosing-github-hosted-runners).

If a new ready-for-review run still does not appear after a fresh pull-request synchronization or manual dispatch, check that Actions is enabled under **Settings → Actions → General**, check [GitHub Status](https://www.githubstatus.com/), and contact [GitHub Support](https://support.github.com/contact) with the workflow URL and current commit SHA. Do not repeatedly dispatch a workflow that is already queued or running.

## Store images and listing

- [x] The packaged extension contains the required 128×128 PNG icon.
- [x] Editable source exists for the 440×280 small promotional image.
- [x] The workflow contains a step to render the promotional image as PNG.
- [x] The Chrome job captures two 360×600 popup previews (service list and expanded individual feature groups) and two 1280×800 screenshots of the full settings UI.
- [x] The Chrome job captures an actual 360×600 toolbar-popup preview for review. It was generated and visually inspected in PR #10 run #598. This additional preview is not a Chrome Web Store listing screenshot.
- [x] Download the successful Chrome job's `chrome-web-store-listing-assets` artifact (run #669, artifact ID `16608057219`).
- [x] Visually inspect the PR #20 promotional artwork and settings screenshots at the time; that historical package used neutral badges and is superseded by the all-service image update in PR #27. The new PR #27 listing screenshots must be reviewed separately before store submission.
- [x] Check the prepared listing draft against the verified 1.4.0 package; it accurately describes the 48 products/services, 89 individual feature switches, local processing and browser-test limits. Reconfirm the final dashboard preview against the uploaded ZIP before submission.

## Privacy and customer support links

- [x] The Chrome Web Store listing prominently describes the page hostname/path and candidate interface text used by the single-purpose hiding feature.
- [x] The in-product notices in the popup and full settings page describe the same local page-address and website-content processing, including candidate text in collapsed or currently hidden labelled elements.
- [x] The privacy policy describes the data used, the single purpose, local processing, browser-managed settings storage and non-sharing.
- [x] The privacy policy explicitly states adherence to the Chrome Web Store User Data Policy, including its Limited Use requirements.
- [x] Review the final package, in-product notices, privacy policy and listing draft against Google's 1 July 2026 policy update: the accessed page address and candidate interface text are disclosed and limited to the single purpose of hiding selected controls and panels. The developer dashboard declarations still require owner completion.
- [x] Review the content script and matcher: page hostname/path and candidate interface text are used to identify matching controls/panels for hiding; no unrelated collection or use was found.
- [ ] Confirm that any future change to data handling is prominently disclosed to users before the new practice begins.
- [x] Review the content script and privacy/listing disclosures: the extension changes the visibility of selected controls and panels only. It does not disable underlying AI, change account settings, or bypass AI safety guardrails or service restrictions.
**Policy references checked 12 December 2026:** Google's [1 July 2026 policy update](https://developer.chrome.com/blog/cws-policy-updates-2026?hl=en) states that all data practices must be prominently disclosed, data use must be strictly necessary for the disclosed single purpose, and later data-practice changes must be disclosed. Enforcement began 1 August 2026. Recheck the current [Developer Program Policies](https://developer.chrome.com/docs/webstore/program-policies/policies) and [Troubleshooting guidance](https://developer.chrome.com/docs/webstore/troubleshooting) at submission.
- [x] Host `PRIVACY.md` at the public HTTPS GitHub URL: https://github.com/conz20/AI-Feature-Hider/blob/main/PRIVACY.md. Signed-out browser verification remains an owner check.
- [x] Host `SUPPORT.md` and the GitHub Issues page in the confirmed-public repository; the support guide includes customer help and safe bug-reporting instructions.
- [x] Add a structured GitHub Bug report form that asks for useful reproduction details and requires confirmation that private information has been removed.
- [x] The popup and options page link to the public `main/PRIVACY.md` URL.
- [ ] The account owner must enter that exact URL in the Chrome Web Store developer dashboard.
- [ ] Open the privacy and support URLs in a signed-out browser to confirm that customers and reviewers can access them.

**Important:** GitHub confirms the repository is public, so the `PRIVACY.md`, `SUPPORT.md` and Issues pages are intended to be publicly accessible. This environment could not perform an unauthenticated browser check. The owner should verify the exact links before submission.

## Chrome Web Store account and submission

Official account references: [developer registration and one-time fee](https://developer.chrome.com/docs/webstore/register), [2-Step Verification requirement](https://developer.chrome.com/docs/webstore/program-policies/two-step-verification).

- [ ] Register a Chrome Web Store developer account and complete Google's one-time registration fee. Australia is a supported registration country. The developer-account email cannot be changed after creation, so choose it carefully.
- [ ] Enable 2-Step Verification; Google requires it before publishing or updating a Chrome Web Store item.
- [ ] Confirm current developer contact information and support details.
- [ ] Complete the Privacy practices declarations to match the final ZIP, including Web browsing activity and Website content processing, plus stored settings/preferences where the dashboard asks for them.
- [ ] Confirm single-purpose wording, website access and permission declarations match the manifest and privacy policy.
- [ ] Confirm countries/regions and distribution choices.
- [ ] Upload the exact verified ZIP and the accepted listing images.
- [ ] Review Google's final preview and submit the listing for review.
- [ ] Address any review feedback and wait for approval.
- [ ] Only after publication, record the public listing URL, published version and release date.

## Scope guard

The current project supports Google Chrome desktop only. Do not install or load the extension in Edge, Brave, Vivaldi, Opera, Firefox, Safari, Arc or another browser. The only planned store listing is the Google Chrome Web Store.

## Google product artwork review

- [x] Research the Google Workspace icon redesign announced on 26 May 2026 and Google's published rules for product-icon use in compatibility contexts.
- [x] Remove the 26 community-sourced Simple Icons SVGs from the source tree and release package; they were not official Google artwork or approved for this extension.
- [x] Replace initials placeholders with local product/site/app images across all 48 service rows and the shared Workspace row while preserving their names, order, controls and saved settings.
- [x] Update source, package and browser tests to verify all 49 image mappings, image packaging, square PNG validation, no remote runtime image loading and browser image loading.
- [ ] The project owner has stated that written permission for the intended Google mark use exists, but the approval document is not stored in this repository. The owner must retain it and confirm that it covers this public browser extension, the current product images and public distribution. An upstream software licence or a website favicon is not a substitute for trademark permission.

See [GOOGLE_BRAND_ASSET_REVIEW.md](GOOGLE_BRAND_ASSET_REVIEW.md) for the official source links and historical asset-review details.


## Google trademark, extension title and product identity

- [x] Update `manifest.json`, `STORE_LISTING.md`, README, promotional artwork and the manifest title assertion for **AI Feature Hider for Google Workspace™**.
- [x] Rebuilt the package and reran the full test suite and six-browser matrix with the renamed extension in run #781.
- [ ] Review all Google trademark references in the store listing. Use accurate compatibility wording, apply ™ as required, and include Google's required trademark attribution. Verify each product mark's proper trademark name and attribution.
- [x] Replace the familiar Google-like blue accents and blue-tinted panels with an original deep-teal and warm-neutral palette; keep Arial/system sans-serif rather than using a Google brand font. Google's guidance says not to use Google's brand colours or brand fonts.
- [x] Review the current service-row treatment: product images and official-site/app identifiers appear only beside the matching service names; the extension retains its own teal/warm-neutral palette and independent layout. The final package screenshot review is recorded with PR #27's validation artifacts.
- [x] Re-ran the full test suite, package checksum validation and six-browser matrix after the AI Feature Hider name and final listing wording changes (run #781).

See [GOOGLE_BRAND_ASSET_REVIEW.md](GOOGLE_BRAND_ASSET_REVIEW.md) for source guidance and history. The proposed title is a compatibility reference rather than a Google-branded product name; trademark review and written artwork permission remain separate owner responsibilities. The teal and warm-neutral palette remain the extension's own visual identity; service images are used only for identification and must remain within the scope of the owner's written permission.


## Superseded 1.4.1 crossed-spark toolbar icon draft

This 1.4.1 artwork was superseded before its package passed the final release workflow. It is retained here as development history, not as the store-submission candidate.

- [x] Replaced the browser toolbar icon artwork at 16, 32, 48 and 128 pixels with the original crossed-spark AI-hiding mark.
- [x] Kept the icon fully within AI Feature Hider's own teal and warm-ivory identity; it does not reproduce Google's Gemini logo.
- [x] Updated the browser toolbar tooltip to **AI Feature Hider — Hide Google AI**.
- [x] Bumped the extension and package version to 1.4.1 so the browser and Chrome Web Store recognise it as an update.
- [ ] The 1.4.1 package was not promoted as a validated release; version 1.4.2 is the current icon candidate.


## 1.4.2 Gemini sparkle with red slash toolbar icon

- [x] Replaced the superseded 1.4.1 draft artwork with the recognisable four-point multicolour Gemini sparkle and a separate red diagonal slash overlay on a white background.
- [x] Added editable SVG source at `icons/icon.svg`.
- [x] Regenerated all four browser icon PNG sizes: 16, 32, 48 and 128 pixels.
- [x] Added a source-contract regression test for the Gemini colour set and separate red slash.
- [x] Bumped the manifest and package version to 1.4.2.
- [ ] Verify that the owner's written approval explicitly covers the Gemini mark, the red slash overlay, the extension toolbar use and public distribution. The approval document has not been supplied to this repository or independently reviewed here.
- [ ] Validate the Chrome-only release package and SHA-256 checksum, then run the Google Chrome browser job before replacing the previous package.
