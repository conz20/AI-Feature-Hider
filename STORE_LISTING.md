# Chrome Web Store listing draft

> **Owner review required before submission:** the proposed listing title is `AI Feature Hider for Google Workspace™`. The extension's own product name is `AI Feature Hider`; “for Google Workspace™” is a compatibility reference, not a claim that Google made, approved or sponsors the extension. This wording follows Google's published Chrome Web Store compatibility-reference guidance, but it is not Google's approval or a guarantee against a trademark objection. The owner must retain and verify written permission for all bundled Google product artwork. The 1.4.2 Gemini-sparkle/red-slash toolbar icon passed all seven jobs in post-merge run #801. The 1.4.3 live-runtime update passed all seven jobs, including the six-browser matrix, in PR #38 run #813. See [GOOGLE_BRAND_ASSET_REVIEW.md](GOOGLE_BRAND_ASSET_REVIEW.md) and [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md).

**Status:** Version 1.6.0 is prepared in [PR #42](https://github.com/conz20/AI-Feature-Hider/pull/42). Validation run [#49178744022](https://github.com/conz20/AI-Feature-Hider/actions/runs/49178744022) passed all seven jobs: 170 automated tests (168 passed, 0 failed, 2 skipped) and Chrome, Edge, Brave, Vivaldi, Opera One and Opera GX compatibility checks. The verified package is artifact [#16702394986](https://github.com/conz20/AI-Feature-Hider/actions/runs/49178744022/artifacts/16702394986); its inner ZIP is `ai-feature-hider-1.6.0.zip` with SHA-256 `dadf4d07ee77471167ca09d2fed8d37cbf4c9817b9fe952c36bed7965f02bc34`. The Chrome Web Store listing remains a draft and has not been submitted or approved. The owner must confirm written permission covers this exact mark, overlay, toolbar use and public distribution. See [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) for the remaining account-owner steps.

## Previous verified main-branch release files — run #781, 13 December 2026

- Main commit: `0af512a04e20f2b43e3c675c59f43385db6c5496`.
- GitHub Actions run #781: all seven jobs passed; 125 Node test entries (123 passed, 0 failed, 2 skipped).
- Package artifact: [#16624197478](https://github.com/conz20/AI-Feature-Hider/actions/runs/48991879710/artifacts/16624197478).
- Inner ZIP: `ai-feature-hider-1.4.0.zip`.
- SHA-256: `6560b6197b30ca72fd9c1d1e595a939847b8ec94d0de397ca227f9ee5ba88e54` (verified against `SHA256SUMS.txt`).
- Store images: [artifact #16623618742](https://github.com/conz20/AI-Feature-Hider/actions/runs/48991879710/artifacts/16623618742); includes the required 440×280 promo PNG, two 1280×800 settings screenshots and two 360×600 popup previews.
- The package and images are the exact artifacts produced by the post-merge `main` workflow. The Chrome Web Store listing remains a draft; no submission or approval is claimed.
## Listing information

**Name:** AI Feature Hider for Google Workspace™

**Short description:** Hide Gemini™ buttons, side panels and other visible AI controls across supported Google services.

The optional Google Search mode can also use Google's native Web results filter for new searches submitted from the Google Search box. Normal Search remains the default. Google's Web filter may omit images, videos, shopping and other rich results.

**Category:** Productivity

**Language:** English

**Support URL:** https://github.com/conz20/AI-Feature-Hider/blob/main/SUPPORT.md

**Public-link status:** GitHub confirms this repository is public. The privacy policy, support guide and Issues page are hosted here as public HTTPS pages. The owner should still open the exact links in a signed-out browser before submission. Keep the dashboard privacy URL and both in-product privacy links consistent.

**Detailed description:**

AI Feature Hider is an independent browser extension for use with Google Workspace™ and other supported Google services. It is not affiliated with, endorsed by or sponsored by Google LLC. Every built-in product, category and individual-feature control is included free; there is no paid tier, subscription, trial, account, activation key or payment.

AI Feature Hider helps you hide visible AI buttons, side panels, prompts and clearly labelled AI sections across supported services.

Gmail coverage includes its **Describe your change** editing bar and Gemini upgrade offers; the existing Compose and other-AI switches control these independently.

Use the compact 360×600-pixel toolbar popup for quick changes or open the full settings page for all controls. Both settings views use a single vertical list with clear separators and compact service rows. The popup has its own scrollbar and hides longer service descriptions, which remain available in the full settings page. All individual-options dropdowns start expanded by default, so you can see the switches directly underneath each product. Each dropdown can still be collapsed to shorten the list. Feature names and explanations are displayed on separate lines in the full settings page; the compact toolbar popup hides the longer explanations. Hide all supported AI features, switch off hiding for a whole Google service, or control individual features separately. **On means hide. Off means show.** Changes apply to supported pages that are already open, including controls added after a page loads.

**Privacy and local processing:** On supported Google pages and Google Flow Music, the extension checks the current page address (hostname and path) and labelled interface text locally in your browser. This includes accessible names and descriptions, titles, tooltips, text inside interactive controls, and DOM text within accessibility-labelled elements or recognised AI-panel candidates. Some candidate text may be inside collapsed or currently hidden interface elements. The extension does not perform a general-purpose scan of ordinary page paragraphs or whole document bodies. This page-data processing is strictly necessary to identify and hide the supported AI controls and panels, and is not used for unrelated purposes. It does not save page content or send page addresses or page text to the developer or an extension server. Your settings are stored by your browser using sync storage when available, or local extension storage otherwise. By choosing to install this extension after reviewing this disclosure, you consent to this limited local processing for the single purpose described above. Do not install it if you do not agree. See the linked privacy policy for the full explanation.

The extension does not disable Google's underlying AI services, change Google account settings, bypass AI safety guardrails or service restrictions, or prevent invisible AI processing that happens on Google's servers. It only changes the visibility of matching controls and panels in your browser. AI Feature Hider is an independent project and is not affiliated with Google.

## Single purpose

Hide recognisable AI controls and selected AI panels on supported websites, so people can choose which visible AI entry points remain on screen.

**Trademark attribution:** Gemini is a trademark of Google LLC. Google Workspace is a trademark of Google LLC. Google is a trademark of Google LLC. YouTube is a trademark of Google LLC. Use of these trademarks is subject to Google Permissions.

## Permission explanations

- **storage:** saves the user's service and individual feature preferences.
- **activeTab:** temporarily grants access to the current tab only after the user opens the toolbar popup. This allows the extension to initialise a supported Google tab that was already open before installation or extension reload.
- **scripting:** injects the extension's own bundled CSS and content-script files into that current tab only when they are not already running. The popup helper first checks the current HTTPS URL against the same supported host and route patterns listed in `manifest.json`; it does not inject into unrelated websites.
- **Website access / content-script match patterns:** the regular content script runs only on the exact HTTPS Google-owned hosts and routes listed in manifest.json, plus the official Google Flow Music hosts `flowmusic.app` and `www.flowmusic.app`. The current page hostname and path are checked locally so the extension applies only the matching rules for supported Google services and Search routes.

A local Manifest V3 background service worker handles the guarded reload-recovery task and the keyboard shortcut that pauses/resumes hiding. It toggles only the local `paused` preference and never transfers preferences or page content. The extension does not load remote code or make network requests of its own.

## Privacy policy URL

https://github.com/conz20/AI-Feature-Hider/blob/main/PRIVACY.md

**Pre-submission check:** The repository is public and this file is present on `main`. The owner must still confirm the exact URL in a signed-out browser and enter this same URL in the developer dashboard and in-product privacy notices.

## Chrome Web Store Privacy practices dashboard

The dashboard declarations must match the extension's actual local processing and the public privacy policy. The extension accesses user data in these categories:

| Chrome Web Store data category | Exact information accessed | Purpose | Stored or shared by the extension? |
|---|---|---|---|
| **Web browsing activity** | Current page hostname and pathname on the supported HTTPS Google service hosts and Google Flow Music hosts. Query strings and URL fragments are not read. | Decide whether the current page and route have hiding rules. | Not saved as browsing history or logs; not sent to the developer or an extension server; not shared with third parties. |
| **Website content** | Interface text used by the matcher: accessible names and descriptions, titles, tooltips, text inside interactive controls, and DOM text within accessibility-labelled elements or recognised AI-panel candidates. Some candidate text may be inside collapsed or currently hidden interface elements. | Identify the AI controls and panels the user chose to hide. | Processed locally in the active tab; page content is not saved, transmitted or shared by the extension. |
| **Settings / preferences** | Service and individual-feature on/off preferences chosen by the user. | Remember the user's choices. | Stored under one extension settings key in browser sync storage when available, otherwise browser local extension storage. Browser-managed sync may synchronise these preferences according to the user's browser settings. |

For the dashboard, answer that the extension **does handle user data** and select **Web browsing activity** and **Website content** for the page information above. Also disclose the service and feature preferences if the dashboard asks about stored settings or provides an **Other** / preferences category; do not misclassify those preferences as website content or browsing activity. Describe the page-data purpose as the extension's single purpose, and declare that page data are not sold or shared with third parties. Do not declare that the extension handles no data merely because it does not transmit page content to a developer-operated server. Do not claim that browser-managed preference sync is a project-operated server.

The dashboard must also describe the `storage`, `activeTab` and `scripting` permissions and the limited Google website access consistently with the manifest. `activeTab` is granted temporarily for the current tab after the user opens the toolbar popup; the helper checks the URL against the manifest's existing supported-site patterns before using `scripting` to load the bundled local files. The privacy policy URL must be entered in the dedicated Privacy practices field, not only in the description. Re-check the exact dashboard wording at submission time and do not certify any statement that does not match the final uploaded ZIP.

## Supported Chrome Web Store browsers

There is one planned store listing: the Google Chrome Web Store. The planned 1.4.2 package targets these six desktop Chromium browsers:

- Google Chrome
- Microsoft Edge
- Brave
- Vivaldi
- Opera One
- Opera GX

Edge, Brave and Vivaldi use their documented Chrome Web Store installation flow. For Opera One and Opera GX, follow the current Opera instructions. Opera's official help currently describes installing the **Install Chrome extensions** add-on from Opera's add-ons store before choosing **Add to Opera** on the Chrome Web Store. The correct steps may vary by version; use Opera's current instructions and don't claim the extension has been verified in Opera GX until a separate test is recorded.

Official installation references:

- Chrome: https://support.google.com/chrome_webstore/answer/2664769
- Microsoft Edge: https://support.microsoft.com/en-us/edge/add-turn-off-or-remove-extensions-in-microsoft-edge
- Brave: https://brave.com/learn/using-chrome-extensions-in-brave/
- Vivaldi: https://help.vivaldi.com/desktop/appearance-customization/extensions/
- Opera One and Opera GX: https://help.opera.com/en/latest/customization/

Firefox, Safari, Arc, Zen, LibreWolf, Waterfox and Floorp are not 1.4.2 release targets. Other browser-family builds will be considered as separate future extension projects.

## Store images

**Required for a Chrome Web Store listing:**

- **128×128 PNG store icon:** included in the extension package as `icons/icon-128.png`; a separate ready-to-upload copy is included in the assets folder.
- **At least one 1280×800 screenshot:** the Chrome job captures two screenshots of the actual extension settings interface. Chrome Web Store currently accepts 1280×800 screenshots and allows up to five.

**Optional promotional assets:**

- **440×280 PNG or JPEG small promotional tile:** included in the image artifact and upload kit.
- **1400×560 marquee tile:** optional and not included.
- **YouTube promotional video:** optional and not included.

The workflow image artifact contains:
1. `chrome-web-store-small-promo-440x280.png`
2. `settings-services-1280x800.png`
3. `settings-features-1280x800.png`
4. `toolbar-popup-preview-360x600.png`
5. `toolbar-popup-features-360x600.png`

The 360×600 popup previews are for visual reference only; they are not accepted-size store screenshots. Upload the 1280×800 settings screenshots as the listing screenshots. Do not use synthetic Google pages, mock-ups or fabricated testimonials as real product screenshots.

Reference: [Google Chrome Web Store listing image requirements](https://developer.chrome.com/docs/webstore/cws-dashboard-listing).

## Remaining owner actions before submission

1. Register a Chrome Web Store developer account and complete Google's one-time registration fee. Australia is a supported registration country. Choose the account email carefully because Google says it cannot be changed after account creation.
2. Enable 2-Step Verification on the developer Google Account; Google requires it before publishing or updating an extension.
3. Pass the automated six-browser vendor-package matrix and complete live Google-page checks in all six target browsers.
2. Review the genuine settings screenshots from the GitHub Actions artifact and upload at least one accepted image; capture additional genuine Google-page screenshots only from real tested sessions.
3. Publish and verify the privacy policy URL, and complete the Chrome Web Store Privacy practices declarations using the final source and package.
4. Confirm the developer account's required 2-Step Verification, current contact details, support URL and distribution choices.
5. Upload the exact reviewed package and submit it to Google's review process.

Do not say the extension is available in the Chrome Web Store or approved until Google has approved and published it.
