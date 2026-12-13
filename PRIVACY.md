# Privacy

AI Feature Hider is an independent browser extension with one purpose: hide recognisable AI controls and selected AI interface panels on the Google pages listed in the extension manifest.

## Information processed in the browser

To provide that feature, the extension processes the following information locally in the active browser tab:

- **Current page address:** the page hostname and path (not the query string or URL fragment). This is used to check whether the current page is one of the supported Google service sites or the official Google Flow Music site, and to apply the matching rules for that page.
- **Website interface content:** accessible names and labels, text referenced through accessible-name and description attributes, title and tooltip text, text inside interactive controls, and DOM text within accessibility-labelled elements or recognised AI-panel candidates. The matcher examines these candidate elements locally to identify AI controls and panels. Some candidate text may be inside collapsed or currently hidden interface elements because the page DOM can contain it before it appears on screen. The extension does not perform a general-purpose scan of ordinary page paragraphs or whole document bodies.

This processing is strictly necessary to identify and hide the supported AI controls and panels the user has selected. It is used only for that single purpose and not for unrelated purposes. The Chrome Web Store listing discloses this processing before installation. By choosing to install the extension after reviewing that disclosure, the user gives affirmative consent to this limited local processing. Do not install or enable the extension if you do not agree. The extension does not save page addresses or page text as browsing history, logs or analytics. It does not send page addresses, page text, emails, documents, chats, files, photos or account content to the developer or to an extension-operated server. It does not share this information with advertisers or data brokers.

The current hostname and path are web-browsing activity, and the interface labels and panel text are website content. They are used only to provide the user-facing hiding feature described in the Chrome Web Store listing. The extension does not use them for advertising, profiling, analytics or unrelated purposes.

## Settings stored by the extension

The extension stores the user's service and individual feature on/off preferences plus the selected Google Search mode (`normal` or `web`) under one extension settings key. Web mode only adds Google's `udm=14` parameter to an eligible Search form submission. The extension does not inspect, save or forward the search text. Google receives the search in the normal way when the browser submits the form. It uses the browser's extension sync storage when available. In that case, the browser's own sync service may synchronise those preferences according to the user's browser sync settings. When sync storage is unavailable, the extension uses local extension storage in that browser profile. In addition, version 1.4.4 uses the browser's temporary storage.session area for a reload-recovery guard: it records the affected tab ID, the supported site hostname and the time of the one recovery attempt. It does not store the page path, search query or fragment. This guard prevents repeated automatic reloads for the same tab and page. It is not browsing history or analytics, is not shared with the developer, and is cleared when the browser is restarted or the extension is disabled, reloaded or updated. The project does not operate its own account system, preference-sync service or server, and does not receive the saved preferences or recovery marker.

## Permissions and access

- **storage:** saves the service and feature preferences described above.
- **activeTab:** gives the extension temporary access to the current browser tab after you open the toolbar popup. The extension uses this only to initialise a supported page that was already open before installation or extension reload.
- **scripting:** lets the extension insert its own local CSS and content-script files into that current tab when the content script is not already running. Before injection, the extension checks that the tab is HTTPS and that its hostname and path match one of the existing supported content-script patterns in `manifest.json`.
- **Website access:** the regular content script runs only on the exact HTTPS Google-owned hosts and routes listed in manifest.json, plus the official Google Flow Music hosts `flowmusic.app` and `www.flowmusic.app`. The patterns cover supported Google services and the documented Search routes; they do not grant access to unrelated websites or every page on every Google domain.

The extension does not request the broad `tabs` permission, browsing history, bookmarks or all-sites access. `activeTab` is temporary and limited to the current tab after the user opens the popup. The service worker performs the guarded reload-recovery task and handles the pause/resume keyboard command by toggling only the local `paused` preference. It does not transmit preferences or page content. The extension does not load remotely hosted code, and its source does not make network requests of its own.

## What the extension does not do

- It does not collect or transmit email bodies, document contents, chat conversations, calendar details, files, photos, passwords or account credentials to the developer.
- It does not use analytics, telemetry, advertising, crash reporting, remote AI or third-party tracking.
- It does not use cookies, browser history, bookmarks or web-page localStorage.
- It does not run its own account system, cloud sync service or user database.
- It does not disable Google's underlying AI models, stop server-side AI processing, change Google account settings, bypass AI safety guardrails or service restrictions, or delete information stored by Google. It only changes the visibility of matching controls and panels in the user's browser.

## Scope and limitations

The extension examines the candidate interface elements described above, including some DOM text inside collapsed or currently hidden labelled elements. It does not scan ordinary page paragraphs or whole document bodies as general-purpose text. Google may change labels, accessible names, tooltips or page layouts. Unlabelled AI surfaces, hidden background processing and controls without recognisable names may remain visible. A browser's ability to install a Chrome Web Store extension does not by itself prove that this extension works correctly in that browser.

The extension's use of page-address information and candidate interface content described above is limited to the disclosed single purpose of hiding the selected AI interface controls and panels. The use of information received through supported Google pages adheres to the Chrome Web Store User Data Policy, including the Limited Use requirements. It does not use this information for another purpose or disclose it to third parties. This use follows the Chrome Web Store Limited Use requirements. This policy must stay consistent with the Chrome Web Store Privacy practices declarations and the actual code in the submitted package.
