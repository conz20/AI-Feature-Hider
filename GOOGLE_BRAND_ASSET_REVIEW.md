# Google product artwork review

## Current implementation

All **48 service rows** and the shared Workspace controls now have local image markers:

- **30 product SVG files** cover 29 individual service rows plus the shared Workspace section.
- **19 service rows** use **9 Google-hosted site favicons plus the Google Flow app icon** from Google's official TestFlight listing. Rows sharing a website hostname share that hostname's favicon.
- No text-monogram fallback is used in the popup or full settings page.
- All images are bundled into the extension ZIP. The popup makes no network requests when opened.

The 27 SVG assets sourced from the MIT-licensed [glincker/thesvg](https://github.com/glincker/thesvg) library and the 3 SVG assets sourced from the CC0 [gilbarbara/logos](https://github.com/gilbarbara/logos) collection make up the 30 bundled product SVGs. Google Photos and Google Ads use the matching full-colour `google-photos.svg` and `google-ads.svg` marks from the CC0 collection; Google Developers uses its existing CC0 mark. The full upstream licence notices are included. The package builder first checks Google's S2 favicon service using the official hostnames in `assets/service-icons/favicons.json`, with `alt=404` to avoid generic fallback images. If the service has no indexed icon, it checks each official site for `favicon.ico`, `favicon.png`, `apple-touch-icon.png` and `favicon.svg`, converting non-PNG artwork to PNG when ImageMagick is available. The package fails if no official, usable icon can be obtained.

Google's favicon guidance supports one favicon per hostname, and that favicon applies to the hostname's subpaths. As a result, Labs experiments hosted under `labs.google` share the Google Labs site favicon. This is intentional: it uses the actual host identity rather than pretending that each experiment has a separate Google logo.

The S2 favicon endpoint is not documented as a stable general-purpose developer API. It is used only during packaging, not from the extension at runtime. Google Flow uses the square app icon shown on Google's official Apple TestFlight listing because the site's favicon response is not a usable product image. CI verifies the image files and all six browser tests load the packaged images.

The project owner confirmed in chat on **12 December 2026** that written permission for the intended use of Google marks has been obtained. The approval document itself has not been supplied to this repository or independently reviewed here; the owner must retain it and ensure its scope covers public distribution of this extension.

Google announced a refreshed Workspace product-icon identity on **26 May 2026**. The update covered Gmail, Calendar, Chat, Meet, Drive, Docs, Slides, Sheets, Vids, Keep, Forms, Voice, Sites and Tasks. The extension uses that refreshed artwork for the matching Workspace products.

## What Google's own guidance says

1. Google's [26 May 2026 Workspace announcement](https://workspaceupdates.googleblog.com/2026/05/introducing-a-fresh-visual-identity-for-Google-Workspace-app-icons.html) identifies the refreshed app-icon family.
2. The [Google Workspace branding-elements page](https://knowledge.workspace.google.com/admin/getting-started/brand-your-internal-communications-with-google-workspace) publishes approved Workspace logos for internal organisational communications. That page's internal-communications scope is not, by itself, permission to redistribute those files inside this independently published browser extension.
3. The [Google Brand Resource Center](https://about.google/brand-resource-center/products-and-services/) directs people to the relevant product guidance. Google's [brand-use guidance](https://partnermarketinghub.withgoogle.com/brands/google/branding-guidelines/how-to-show-googles-brand/) says product icons should be used only when necessary and in context, with the extension's own identity remaining clear.
4. For third-party product-icon use, Google's [Partner Marketing Hub guidance](https://partnermarketinghub.withgoogle.com/brands/google/branding-guidelines/how-to-show-googles-brand/) says to create an account, access the current assets and request permission through its approval form. Google's [product-compatibility guidance](https://partnermarketinghub.withgoogle.com/brands/google/use-cases/product-co-branding/) recommends plain-text references in most cases and says product icons should only be used when needed to identify compatible products.

The extension displays local images beside all service names. The Labs experiments hosted under one hostname share that site's favicon in accordance with Google's one-favicon-per-host model. Stitch Loop reuses Stitch's current site favicon because the legacy `stitch.google` host did not resolve during packaging. Site favicons are not presented as separately approved product logos. The project owner has separately stated that written permission for the intended Google mark use in this extension exists.

## Additional product-specific logos

Before adding official Google product icons to a future version:

- The project owner must complete the relevant Partner Marketing Hub application/sign-in.
- Request approval for use of Google product icons in this extension's service-selection/compatibility interface.
- Download or obtain the official, current asset files approved for this exact use.
- Keep each icon mapped only to the product it actually represents. Do not use the general Google G as a stand-in for a specific product where no approved product icon exists.
- Do not redraw, recolour, crop, distort, or otherwise modify an approved Google mark unless the specific approval and guidelines allow it.
- For any product with no approved icon, retain a clear text label and omit the icon rather than inventing a lookalike.

The owner can start from the [Partner Marketing Hub](https://partnermarketinghub.withgoogle.com/) and its [asset-approval area](https://partnermarketinghub.withgoogle.com/submit-assets/).

## Removed previous artwork

Earlier 1.4.0 development packages included 26 community-sourced SVG files from [Simple Icons](https://github.com/simple-icons/simple-icons). Although that artwork was CC0, it was not Google-provided, was not the refreshed May 2026 icon set, and was not approval for this extension's use. PR #20 removes those files from the repository and the release-package builder.

The current code and release notes describe the complete image implementation: 29 service rows plus the shared Workspace section use matching product SVGs, and the remaining 19 service rows use 9 Google-hosted site favicons plus the Google Flow app icon from the official TestFlight listing. The Labs sub-products share the Labs hostname favicon; no monogram fallback remains. The assets, source map and upstream licence notices are included in the source and release package.

## Sources

- [Google Workspace Updates — Introducing a fresh visual identity for Google Workspace app icons (26 May 2026)](https://workspaceupdates.googleblog.com/2026/05/introducing-a-fresh-visual-identity-for-Google-Workspace-app-icons.html)
- [Google Workspace Help — Brand your internal communications with Google Workspace](https://knowledge.workspace.google.com/admin/getting-started/brand-your-internal-communications-with-google-workspace)
- [Google Brand Resource Center — Products and services](https://about.google/brand-resource-center/products-and-services/)
- [Google Partner Marketing Hub — How to show Google's brand](https://partnermarketinghub.withgoogle.com/brands/google/branding-guidelines/how-to-show-googles-brand/)
- [Google Partner Marketing Hub — Product co-branding and compatibility](https://partnermarketinghub.withgoogle.com/brands/google/use-cases/product-co-branding/)
- [Google Search Central — Favicon guidance (one favicon per hostname, including subpaths)](https://developers.google.com/search/docs/appearance/favicon-in-search)
- [Chromium source — server favicon URL with the `alt=404` option](https://chromium.googlesource.com/chromium/src/+/main/chrome/browser/search/ntp_icon_source.cc)


## Access and approval caveat

The Partner Marketing Hub is not a general public icon library. Google's Brand Resource Center describes it as a resource for existing OEM, retailer and developer partners. The project owner must not assume that an ordinary account can obtain access or that downloading a visible asset grants permission to use it.

Google's non-partner guidance allows accurate plain-text references in appropriate circumstances, but does not create a general permission to use Google logos or product icons. Google's Partner Marketing Hub FAQ says that other reproduction of Google brand features requires permission and that approvals are not transferable; each request is reviewed for its specific context, form factor and feature.

For this extension, any request must describe the actual intended use: a standalone, publicly distributed browser extension that displays product marks beside service-specific hide/show controls, with screenshots and a downloadable extension package. Approval for another context, such as internal communications, would not automatically cover this use.

The project owner has stated that approval for this extension's intended Google mark use has been obtained. Keep that written approval with the release records. Any future icon addition must still use the correct product's mark, preserve the asset as supplied, and include any required licence notices. Do not treat a random screenshot or an unrelated product mark as a substitute for a product-specific icon.

If Google does not grant access or permission, the compliant fallback is to use accurate product names as text with original, neutral interface symbols that do not imitate Google's marks, distinctive shapes, colour treatment or typography.

Additional official guidance:

- [Google Brand Resource Center — Guidance for partnerships and non-partners](https://about.google/brand-resource-center/guidance/partnerships/)
- [Google Partner Marketing Hub — FAQ](https://partnermarketinghub.withgoogle.com/support/faq/)
- [Google Brand Resource Center — Brand terms and conditions](https://about.google/intl/en/brand-resource-center/brand-terms/)


## Extension name and Chrome Web Store trademark requirements

The proposed Chrome Web Store title is **AI Feature Hider for Google Workspace™**. The extension's own product name is **AI Feature Hider**; the words “for Google Workspace™” are a compatibility reference, not part of Google's brand and not a claim that Google created, approved or sponsors the extension.

Google's Chrome Web Store Branding Guidelines say not to use Google trademarks as an extension or developer name without written permission. They also say that a compatible product may refer to the Google product using wording such as **for**, **for use with**, or **compatible with**, with the ™ symbol and proper attribution. Google's Google Workspace Marketplace guidance expressly illustrates that compatibility references may appear in an application title. This supports the proposed descriptive title, but it is not a legal safe harbour, individual permission or assurance that Google will accept the listing.

The short description uses **Gemini™** as a compatibility/product reference: “Hide Gemini™ buttons, side panels and other visible AI controls across supported Google services.” The listing includes trademark attribution for Gemini, Google Workspace, Google and YouTube. Do not use Google or Gemini as the extension's own brand name, developer name, logo or domain. Keep the extension's icon, interface and promotional design visibly independent and never imply Google endorsement.

This naming guidance does **not** grant permission to reproduce third-party product marks, logos, icons, favicons or screenshots. The owner must retain and verify written permission for every bundled Google product artwork asset and confirm that it covers this extension and public distribution. Remove or replace any asset not covered by permission. This is a separate release gate.

Sources:
- [Chrome Web Store — Branding Guidelines](https://developer.chrome.com/docs/webstore/branding)
- [Google Workspace Marketplace — Branding Guidelines](https://developers.google.com/workspace/marketplace/terms/branding)
- [Google Brand Resource Center — Guidance](https://about.google/brand-resource-center/guidance/)
- [Google Brand Resource Center — Trademark list](https://about.google/brand-resource-center/trademark-list/)

## Product colour and visual identity review

The earlier interface stylesheet included the colours `#1a73e8` and `#174ea6`, and the visual treatment was reviewed against Google's guidance. Google's Brand Resource Center says third-party work should not use Google's brand colours or brand fonts, and should not imitate Google's distinctive visual identity, colour combinations, typography, graphic designs or product icons.

Google's current guidance says **never use Google's brand colours or brand fonts** in third-party work, and requires the work to look like its own brand. This is not recorded as a permission-by-exception item: the extension must use its own palette and typography rather than Google's brand colours or fonts. The current CSS uses Arial/system sans-serif, not a Google brand font. PR #18 replaces the Google-like blue accents (`#1a73e8`, `#174ea6`) and blue-tinted panels (`#f8fafd`, `#eef3fb`) with an original deep-teal accent (`#176b5b`, darker state `#14564b`) and warm-neutral surfaces (`#f7f6f2`, `#ece9e2`). Recheck screenshots and computed styles after the change. This resolves the prior use of third-party service marks by removing them; the extension-name trademark issue remains a separate store-release item.

The goal is to keep the extension's own identity prominent, make its independent status clear, and avoid implying that Google created, sponsors or endorses it.


## Historical interim artwork inventory (run #662; removed later)

The exact 1.4.0 ZIP produced by post-merge workflow run #662 was downloaded and checked against its SHA-256 sidecar. That historical package contained **26 local SVG files** under `assets/service-icons/`; these files were subsequently removed by PR #20:

`firebase.svg`, `gmail.svg`, `google.svg`, `googleads.svg`, `googleanalytics.svg`, `googlecalendar.svg`, `googlechat.svg`, `googlecloud.svg`, `googlecolab.svg`, `googledocs.svg`, `googledrive.svg`, `googleearth.svg`, `googleforms.svg`, `googlegemini.svg`, `googlejules.svg`, `googlekeep.svg`, `googlelens.svg`, `googlemaps.svg`, `googlemeet.svg`, `googlephotos.svg`, `googlesearchconsole.svg`, `googlesheets.svg`, `googleslides.svg`, `notebooklm.svg`, `youtube.svg`, and `youtubestudio.svg`.

There are 48 product/service controls, so some rows used a shared/general symbol or reused an available mapped asset. The 26 files were community-sourced interim artwork, not approved Google 2026 product icons; none remain in the current source tree or package.

The checked inner ZIP SHA-256 from run #662 is `425664b1fde8eda128714847929841974eba3a868d0f0a1926330a8df876a4f5`. The workflow package artifact is [#16607512866](https://github.com/conz20/AI-Feature-Hider/actions/runs/48952642925/artifacts/16607512866).


## Historical package before the neutral-monogram update (PR #18, run #669)

The final 1.4.0 package produced by PR #18 validation run #669 was downloaded and inspected after the original palette correction. Its inner ZIP hash matched the workflow's `SHA256SUMS.txt` sidecar. That package predates PR #20:

- SHA-256: `8a7eb7daabd2d9ead3c3adccfeafb38adf002843cdc57999e8228304ec66d8a4`
- Package artifact: [#16607848988](https://github.com/conz20/AI-Feature-Hider/actions/runs/48954256982/artifacts/16607848988)
- Listing assets: [#16608057219](https://github.com/conz20/AI-Feature-Hider/actions/runs/48954256982/artifacts/16608057219)

That historical ZIP contained 26 bundled SVG files under `assets/service-icons/`; the neutral-monogram update removes them from the current package. The package manifest was version `1.4.0` and requested only the `storage` API permission. Its CSS used the original deep-teal/warm-neutral accent palette; the previous Google-like blue and blue-tinted panel values were absent.

## Current neutral-monogram candidate package (PR #20, run #676)

The final PR #20 source commit was validated by [run #676](https://github.com/conz20/AI-Feature-Hider/actions/runs/48957607962), with all seven jobs passing and 111 Node test entries (109 passed, 0 failed, 2 skipped). The 1.4.0 ZIP is [artifact #16609507893](https://github.com/conz20/AI-Feature-Hider/actions/runs/48957607962/artifacts/16609507893); its SHA-256 sidecar matches `175e77c78d009d334c14cfa31e16fdcd676b4e0ed2bd382a8f4496cb847ce5b5`. The package contains **zero SVG files** and retains only the `storage` API permission. The corresponding Chrome Web Store screenshots and updated monogram promotional image are in [listing-assets artifact #16609553154](https://github.com/conz20/AI-Feature-Hider/actions/runs/48957607962/artifacts/16609553154). PR #20 was merged into `main` on 12 December 2026 (merge commit `2f3ef74655cecdef88b7add0200c7c090518e9c3`). The package hash and artifact details above refer to the exact pre-merge candidate commit, which is the code merged into `main`.

Run #669 passed all seven jobs, including Chrome, Edge, Brave, Vivaldi, Opera One and Opera GX. The final Node suite reported 110 entries: 108 passed, 0 failed and 2 skipped. The screenshots were regenerated from the real extension interface and visually reviewed.


## 1.4.2 toolbar icon — Gemini sparkle with red slash

The 1.4.2 toolbar icon uses the four-point Gemini sparkle shape already present in `assets/service-icons/gemini.svg`. The toolbar artwork uses the multicolour arrangement described in Google's October 2026 Gemini asset guidance: red at the top, blue on the right, green at the bottom and yellow on the left. The mark sits on a white rounded-square field. A red diagonal slash is drawn as a separate overlay by AI Feature Hider to communicate that the visible Gemini entry points are being hidden. The extension's name and interface remain independently branded.

**Important approval gate:** Google's October 2026 Google Cloud customer co-branding guide says to use Gemini logo assets exactly as provided and not modify them or add elements. It also says Gemini asset mockups should be sent to the relevant Google Cloud contact for approval before use, and all in-product messaging requests require review. This is Google Cloud priority-customer guidance, so the owner must confirm the correct approval route and whether the permission already obtained explicitly covers this extension's toolbar context and the red slash overlay. The separate overlay does not remove the need for approval.

The owner stated in chat on 12 December 2026 that written permission for intended Google mark use exists. The approval document is still not included in this repository or independently reviewed here. Before public distribution, retain a written approval that explicitly covers the Gemini sparkle mark, the added red slash, the browser-extension toolbar use and distribution through the Chrome Web Store. If that scope is not covered, do not submit this icon; use a neutral original AI-hiding symbol instead.

Official source: [Google Cloud Priority Customer Co-Branding Guidelines — Gemini assets and logo use, October 2026](https://services.google.com/fh/files/misc/external_customer_co_branding_eligibility.pdf).
