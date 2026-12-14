# Support

AI Feature Hider is a standalone browser extension. This page explains how to get help and report a problem.

## Get help

Open a support request in the [GitHub Issues page](https://github.com/conz20/AI-Feature-Hider/issues), then choose the **Bug report** form. It asks for the extension and browser versions, steps to reproduce and confirmation that private information has been removed.

Please include:

- The extension version shown on the browser's extensions page.
- The browser name and exact version.
- Your operating system and version.
- The Google service affected (for example Search, Gmail or Docs).
- What you expected to happen and what happened instead.
- Steps to reproduce the issue, using a harmless example where possible.

**On means hide. Off means show.** A feature is hidden only when both its Google service switch and its individual feature switch are on. If an AI control remains visible, check that both switches are on, then reload the page. If an ordinary control is hidden by mistake, turn off the matching feature switch; if needed, turn off that service's switch.

## Protect your information

Do not post passwords, verification codes, recovery details, Google account identifiers, email contents, documents, chats, calendar details, private files, access tokens or other personal information.

Do not upload screenshots that show private Google account content. When a screenshot is necessary, use a test page with made-up content and remove account details.

The extension checks supported page addresses and candidate interface text locally so it can hide matching AI controls. It does not send page text or page addresses to the developer or an extension-operated server. See the [privacy policy](PRIVACY.md).

## Security reports

Do not report a security vulnerability in a public issue. Use GitHub's **Report a vulnerability** option in the repository's **Security** tab when private vulnerability reporting is available. Otherwise, contact the maintainer privately through GitHub. Do not publish exploit details, credentials or private information.

## Scope

The supported installation target is **Google Chrome desktop only**. Do not install or load this extension in Edge, Brave, Vivaldi, Opera, Firefox, Safari or another browser. The only planned store listing is the Google Chrome Web Store; it has not yet been approved or published. For a GitHub test ZIP, download its matching `SHA256SUMS.txt` file from the same workflow artifact and verify it before unpacking. The extension hides selected visible AI controls and panels; it does not disable Google's underlying AI services or bypass their safety guardrails or usage restrictions.
