# Bundled Google product artwork

The popup uses locally bundled product images and site favicons so icons are available offline and the extension makes no image requests.

## Sources

- **theSVG** — icon assets copied from [glincker/thesvg](https://github.com/glincker/thesvg), source revision `51565f7a05e6cd7f53af6a75781110b4a3848ab5`. The relevant icon library files are covered by the repository's MIT licence. The full upstream licence is in `THIRD_PARTY_NOTICES/THESVG-MIT-LICENSE.txt`.
- **gilbarbara/logos** — The Google Developers logo is copied from [gilbarbara/logos](https://github.com/gilbarbara/logos), released under CC0-1.0. The Google G symbol is from the theSVG icon library. The upstream licence is in `THIRD_PARTY_NOTICES/GILBARBARA-LOGOS-CC0.txt`.

## Mapping

| Extension service | Local icon file | Source asset |
|---|---|---|
| Shared Workspace controls | `google-workspace.svg` | `google-workspace-2026` |
| Google Search | `google.svg` | `google` |
| Gmail | `gmail-2026.svg` | `gmail-2026` |
| Google Drive | `drive-2026.svg` | `google-drive-2026` |
| Google Docs | `docs-2026.svg` | `google-docs-2026` |
| Google Sheets | `sheets-2026.svg` | `google-sheets-2026` |
| Google Slides | `slides-2026.svg` | `google-slides-2026` |
| Google Calendar | `calendar-2026.svg` | `google-calendar-2026` |
| Google Meet | `meet-2026.svg` | `google-meet-2026` |
| Google Chat | `chat-2026.svg` | `google-chat-2026` |
| Google Keep | `keep-2026.svg` | `google-keep-2026` |
| Google Sites | `sites-2026.svg` | `google-sites-2026` |
| Google Forms | `forms-2026.svg` | `google-forms-2026` |
| YouTube | `youtube.svg` | `youtube` |
| YouTube Studio | `youtube-studio.svg` | `youtube-studio` |
| Google Maps | `maps.svg` | `google-maps` |
| Google Photos | `photos.svg` | Full-colour four-petal pinwheel checked against Google’s published icon guidance |
| Google Ads | `ads.svg` | Three-colour Google Ads mark checked against Google’s own Ads & Commerce artwork |
| Google Cloud Console | `cloud.svg` | `google-cloud` |
| Google Developers | `google-developers.svg` | `google-developers` |
| Google Analytics | `analytics.svg` | `google-analytics` |
| Google Vids | `vids-2026.svg` | `google-vids-2026` |
| Gemini | `gemini.svg` | `gemini-google` |
| Gemini Notebook | `notebooklm.svg` | `notebooklm` |
| Google AI Studio | `ai-studio.svg` | `ai-studio-google` |
| Jules | `jules.svg` | `google-jules` |
| Firebase Studio | `firebase-studio.svg` | `firebase-studio` |
| Google Voice | `voice-2026.svg` | `google-voice-2026` |
| Workspace Studio | `google-workspace.svg` | parent Workspace identity |
| Google Colab | `colab.svg` | `colab-google` |

## Site and app images for the remaining services

The remaining 19 service rows use **10 distinct site/app images**. Nine are favicons from official service websites; Google Flow uses the square app icon shown on Google’s official TestFlight listing. Rows on the same hostname deliberately share the same favicon; these are not 19 separate product-logo files.

| Extension service | Local image file | Official service hostname |
|---|---|---|
| Google Shopping | `shopping-google-com.png` | `shopping.google.com` |
| Google Labs | `labs-google.png` | `labs.google` |
| Pomelli | `labs-google-com.png` | `labs.google.com` |
| Stitch | `stitch-withgoogle-com.png` | `stitch.withgoogle.com` |
| Opal | `opal-google.png` | `opal.google` |
| Google Flow | `flow-google.png` | Google Flow Beta app icon from the official [Apple TestFlight listing](https://testflight.apple.com/join/zWNZTE2) |
| Google Flow Music | `flowmusic-app.png` | `flowmusic.app` |
| Project Genie | `labs-google.png` | `labs.google` |
| Stax | `stax-withgoogle-com.png` | `stax.withgoogle.com` |
| Learn Your Way | `learnyourway-withgoogle-com.png` | `learnyourway.withgoogle.com` |
| Vantage | `research-google-com.png` | `research.google.com` |
| Pillowfort | `labs-google.png` | `labs.google` |
| Tabletop | `labs-google.png` | `labs.google` |
| Disco | `labs-google.png` | `labs.google` |
| Playground | `labs-google.png` | `labs.google` |
| Play with Putty | `labs-google.png` | `labs.google` |
| Google Labs Science tools | `labs-google.png` | `labs.google` |
| Stitch Loop | `stitch-withgoogle-com.png` | `stitch.withgoogle.com` |
| CC family AI agent | `labs-google.png` | `labs.google` |

Google's favicon guidance says one favicon applies to a hostname and its subpaths. That is why Project Genie, Pillowfort, Tabletop, Disco, Playground, Play with Putty, Google Labs Science tools and CC use the Google Labs hostname favicon. Stitch Loop reuses Stitch's current site favicon because the legacy `stitch.google` host did not resolve during packaging instead of a made-up or unrelated product logo. See [Google Search Central's favicon guidance](https://developers.google.com/search/docs/appearance/favicon-in-search).

For Google Flow, the package builder first checks the square app icon displayed on Google's official [TestFlight listing](https://testflight.apple.com/join/zWNZTE2), because the generic site favicon is the Google Labs icon rather than the Flow app artwork. For the other service hosts, it first checks Google's S2 site-favicon endpoint (`https://www.google.com/s2/favicons`) using the hostname map in `favicons.json` and `scripts/fetch-service-favicons.js`, requesting `sz=128` and `alt=404`. If the preferred image is unavailable, the builder checks the service site's own `favicon.ico`, `favicon.png`, `apple-touch-icon.png` and `favicon.svg` paths. Non-PNG icons are converted to PNG using `rsvg-convert`, ImageMagick or `convert`; every downloaded image must be square and between 16 and 1024 pixels; the GitHub-hosted package build installs ImageMagick and librsvg before downloading the site favicons. If none of those official sources produces a usable image, the package build fails rather than accepting a generic globe placeholder. The S2 endpoint is not documented as a stable general-purpose developer API, so it is used only during packaging and is checked by CI.

The Google Photos and Google Ads vectors are copied from the CC0-licensed `gilbarbara/logos` collection without changing their source paths or colour treatments. Photos uses the four-petal pinwheel with its multicolour gradients; Ads uses the yellow and blue ribbon segments with its green circular base. CI checks the expected shapes and colours. Google’s [Photos icon guidance](https://partnermarketinghub.withgoogle.com/brands/google-photos/visual-identity/icon/) explains the full-colour icon treatment and says not to alter the icon’s angle, colours or colour order. The owner must retain the written approval referenced below for the extension’s public distribution.\n\nThe PNG favicons are bundled into the release ZIP. The popup and full settings page load only local `assets/service-icons/` files; they do not contact Google or any other image host when opened.

## Trademark and permission note

Google LLC owns or controls the relevant Google product marks, and YouTube marks are owned by Google LLC; the visual marks remain subject to their respective trademark rights. The project owner stated on 12 December 2026 that written permission for the extension's intended Google mark usage had been obtained. The approval document itself is not included in this repository, so the owner must retain it and ensure its scope covers public distribution of this extension.
