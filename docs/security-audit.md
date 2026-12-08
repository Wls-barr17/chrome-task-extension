# Security audit: Tessera 1.1.0

_Date: December 7, 2026. Scope: the built extension in `dist/` and its source in `src/`._

Rerun the dynamic checks at any time with `npm run security`. CI also runs them, together with `npm audit`, on every push.

## Summary

| Area                        | Result                        |
| --------------------------- | ----------------------------- |
| 1. Manifest and permissions | Pass                          |
| 2. Static analysis (SAST)   | Pass, after 3 hardening fixes |
| 3. Dynamic tests (DAST)     | 13 of 13 pass                 |
| 4. Dependencies (SCA)       | 0 known vulnerabilities       |

No critical or high findings. The three fixes below are defense in depth: the default Manifest V3 CSP already stopped the worst case.

## 1. Manifest and permissions

| Check                      | Finding                                                                                                                                                                                |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Least privilege            | Only `bookmarks` (read only, used when the user imports), `storage` and `favicon`. No `host_permissions`, no `<all_urls>`, no `tabs`, no `scripting`.                                  |
| Content scripts            | None. Tessera never runs code inside websites.                                                                                                                                         |
| CSP                        | Explicit and stricter than the MV3 default: `script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`. No `unsafe-inline`, no `unsafe-eval`. |
| `web_accessible_resources` | None. Websites cannot load any extension file, which also prevents fingerprinting.                                                                                                     |
| `externally_connectable`   | None. No website or other extension can message Tessera.                                                                                                                               |
| Remote code                | None. Every script is bundled; the HTML pages load only local `'self'` scripts.                                                                                                        |

## 2. Static analysis (SAST)

| Check         | Finding                                                                                                                                                                                                                                                                                                                                                                      |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DOM XSS sinks | No `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, string `setTimeout` or `dangerouslySetInnerHTML` in `src/`. All text is rendered by Preact as text nodes. In the bundle, `innerHTML` appears only inside Preact's own `dangerouslySetInnerHTML` path, which we never use, and inside `emoji-picker-element`'s static templates. |
| Secrets       | No API keys, tokens or credentials in the source, scripts, CI config or tracked files. Tessera talks to no service, so it needs none.                                                                                                                                                                                                                                        |
| Local storage | `chrome.storage.local` holds links, settings and the optional wallpaper image. `localStorage` holds only the theme name, theme colors, background color, tab icon and tab title, which are read before first paint to avoid a flash of the wrong look. No passwords, tokens or personal data.                                                                                |

**Fixed during the audit:**

1. **Unsafe link protocols in restored backups.** A tampered JSON backup could contain `javascript:` or `data:` links. The MV3 CSP already blocks `javascript:` URLs on extension pages, but these links are now dropped at validation (`isSafeUrl`). Only `http`, `https`, `chrome`, `file`, `ftp`, `edge` and `brave` are allowed. Bookmarklets were already skipped on bookmark import.
2. **CSS values from stored data.** Column colors, cell backgrounds and letter colors are used in inline styles. A crafted value such as `url(https://…)` could have made the page request a remote image (a tracking pixel). These values are now limited to hex or the generated `hsl()` format (`isCssColor`).
3. **Image data URLs.** The wallpaper and tab icon go into `url("…")` and `<link rel=icon>`. They now must be strict base64 image data URLs (`isImageDataUrl`), so a stored value cannot break out of the CSS string.

The custom theme share code was already limited to strict `#rrggbb` colors and is covered by tests.

## 3. Dynamic tests (DAST)

Run in a clean Chromium profile with the built extension loaded (`scripts/security/dast.mjs`). A local web page plays the attacker.

| Test                                                                                                                                                    | Result |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| No network requests to third parties while using every screen: welcome page, board, every settings tab, emoji picker, search and an animated background | Pass   |
| No JavaScript errors                                                                                                                                    | Pass   |
| CSP blocks dynamic code evaluation (verified with a `securitypolicyviolation` event, since DevTools-injected code is exempt from CSP)                   | Pass   |
| CSP blocks inline `<script>`                                                                                                                            | Pass   |
| CSP blocks remote scripts                                                                                                                               | Pass   |
| A `javascript:` link written straight into storage is dropped on load                                                                                   | Pass   |
| A website cannot `fetch` extension files                                                                                                                | Pass   |
| A website cannot load extension images (no fingerprinting)                                                                                              | Pass   |
| A website cannot frame the board (clickjacking)                                                                                                         | Pass   |
| A website cannot see Tessera's `localStorage`                                                                                                           | Pass   |
| A website gets no messaging channel to Tessera                                                                                                          | Pass   |
| `postMessage` to the board triggers nothing                                                                                                             | Pass   |
| Storage contains nothing resembling credentials                                                                                                         | Pass   |

TLS and traffic interception (Burp, ZAP) do not apply: the extension makes no network requests at all. The only requests are site icons, which Chrome serves from its own local cache through `chrome-extension://…/_favicon/`.

Context isolation: there are no content scripts, so no privileged object can ever be exposed to a website's `window`.

Messaging: Tessera uses no `chrome.runtime.onMessage`, `onMessageExternal` or `window` `message` listeners. The service worker only listens for `onInstalled` to open the welcome page.

## 4. Dependencies (SCA)

| Tool                                  | Result                  |
| ------------------------------------- | ----------------------- |
| `npm audit` (all dependencies)        | 0 vulnerabilities       |
| `npm audit --omit=dev` (shipped code) | 0 vulnerabilities       |
| Retire.js 5 on `dist/`                | No vulnerable libraries |

Shipped dependencies: `preact`, `@preact/signals`, `sortablejs`, `emoji-picker-element` with its data, and Fontsource fonts. The emoji data and fonts are bundled. `emoji-picker-element` contains a default CDN URL, but Tessera always passes its local data file, and the network test confirms nothing is fetched.

## Residual notes

- `file:` and `chrome:` links are allowed on purpose: users bookmark local files and Chrome settings pages. Chrome itself decides whether an extension page may open them.
- The wallpaper is a local image chosen by the user. It is decoded by the browser's image decoder, like any image on the web.
- Keep running `npm audit` and `npm run security` before every release. Both are in `docs/release-checklist.md` and in CI.
