<p align="center">
  <img src="store-assets/icon-128.png" width="96" height="96" alt="Tessera logo">
</p>

<h1 align="center">Tessera</h1>

<p align="center">
  <b>Your new tab, as a board of links.</b><br>
  Bookmarks in columns, animated 3D backgrounds, your own themes. Free, local, no account.
</p>

<p align="center">
  <a href="#install-from-the-chrome-web-store">Install</a> ·
  <a href="#install-from-a-release-zip-no-build-needed">Release zip</a> ·
  <a href="#build-from-source">Build from source</a> ·
  <a href="#features">Features</a> ·
  <a href="docs/privacy.md">Privacy</a>
</p>

![Tessera with the animated Horizon background, the clock and six columns of links](store-assets/en/3-bg-synthwave.png)

Tessera replaces Chrome's new tab page with a grid of columns. Each column holds links. You can pull in whole bookmark folders, arrange everything by dragging, and find any link with <kbd>Ctrl</kbd>+<kbd>K</kbd>. Everything stays on your computer: Tessera has no servers, no analytics and no account.

## Contents

- [Install](#install)
  - [From the Chrome Web Store](#install-from-the-chrome-web-store)
  - [From a release zip](#install-from-a-release-zip-no-build-needed)
  - [Build from source](#build-from-source)
- [Features](#features)
- [Screenshots](#screenshots)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Development](#development)
- [Project structure](#project-structure)
- [Privacy and permissions](#privacy-and-permissions)
- [License](#license)

## Install

There are three ways to get Tessera. Pick one.

| Option            | Downloads needed  | Updates   | Best for                                     |
| ----------------- | ----------------- | --------- | -------------------------------------------- |
| Chrome Web Store  | None              | Automatic | Almost everyone                              |
| Release zip       | One zip file      | Manual    | Trying a version before it reaches the store |
| Build from source | Repo plus Node.js | Manual    | Contributors                                 |

### Install from the Chrome Web Store

> [!NOTE]
> **Tessera is not on the Chrome Web Store yet.** The link below is a placeholder and will point to the real listing once it is published. Until then, use the [release zip](#install-from-a-release-zip-no-build-needed) or [build from source](#build-from-source).

1. Open **[Tessera on the Chrome Web Store](https://chromewebstore.google.com/detail/tessera/EXTENSION_ID)** _(placeholder)_.
2. Click **Add to Chrome**, then **Add extension**.
3. Open a new tab. Chrome will ask whether to keep the change an extension made to the new tab page: choose to **keep** it.

That's all: no download, no developer mode, and Chrome keeps it updated for you. It also works in Microsoft Edge, Brave, Opera, Vivaldi and other Chromium browsers that can install from the Chrome Web Store.

### Install from a release zip (no build needed)

1. Go to the [Releases page](https://github.com/Wls-barr17/chrome-task-extension/releases) and download `tessera-<version>.zip`.
2. Unzip it into a folder you will keep. Chrome loads the extension from that folder, so don't delete it.
3. Open `chrome://extensions` in the address bar.
4. Turn on **Developer mode** (top right).
5. Click **Load unpacked** and select the unzipped folder (the one that contains `manifest.json`).
6. Open a new tab and choose to keep Tessera's new tab page.

To update, download the new zip, replace the folder contents, and click the reload icon on Tessera's card in `chrome://extensions`. Your links and settings are kept.

### Build from source

You need [Git](https://git-scm.com/) and [Node.js](https://nodejs.org/) 24 or newer.

```bash
git clone https://github.com/Wls-barr17/chrome-task-extension.git
cd chrome-task-extension
npm install
npm run build
```

The build writes the extension to `dist/`. Then load it:

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and select the `dist` folder.
3. Open a new tab.

After you change the code, run `npm run build` again and click the reload icon on Tessera's card.

## Features

**Board**

- Up to **5 sheets** (Work, Study, Fun…), each with a name and emoji. Switch with <kbd>Alt</kbd>+<kbd>1</kbd> to <kbd>Alt</kbd>+<kbd>5</kbd>.
- **Columns** with an emoji, accent color and three widths. Collapse, sort A–Z, open all links, move to another sheet.
- **Links** show the site's icon, an emoji, or a colored letter. Paste a URL on a column to add it.
- **Drag and drop** links, columns and sheets in edit mode (<kbd>E</kbd>).
- **Import bookmark folders** as columns, skipping duplicates, and resync them later.
- **Quick search** across every sheet with <kbd>Ctrl</kbd>+<kbd>K</kbd>.
- **Undo** anything with <kbd>Ctrl</kbd>+<kbd>Z</kbd>.

**Look**

- **Seven animated 3D backgrounds**: Horizon, Hyperspace, Planet, Waves, Cubes, Network and Aurora. Each comes in **green, blue, red, yellow, purple or rainbow**, with speed, dim and blur controls. They pause when the tab is hidden and respect your system's "reduce motion" setting.
- **Your own wallpaper**: upload a PNG, JPG, WebP, AVIF or GIF. It is resized on your device and never uploaded anywhere.
- **Custom theme**: pick four colors (background, columns, text, accent) on a light or dark base, or start from one of six presets. Tessera checks text contrast for you, and you can share a theme as a short code.
- Built-in **Light, Dark and Pastel** themes, or follow the system.
- **8 bundled fonts**: Inter, Roboto, Poppins, JetBrains Mono, Merriweather, Space Grotesk, Nunito and Orbitron.
- **Tab icon and title**: use the Tessera logo, any emoji or your own image, and rename the tab.
- Optional **clock** with a greeting.
- Compact, comfy or spacious density; rectangle, pill or card links.

**Data**

- Export and restore a **JSON backup** at any time. Backups are validated before anything is replaced.
- Available in **English and Spanish**.

## Screenshots

|                                                                                           |                                                                                                    |
| ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| ![Light theme with six columns of links](store-assets/en/1-light.png)                     | ![Dark theme](store-assets/en/2-dark.png)                                                          |
| **Light theme.** Columns of links, sheets at the top.                                     | **Dark theme.**                                                                                    |
| ![Planet background in blue with the clock](store-assets/en/4-bg-globe.png)               | ![Cubes background in red](store-assets/en/5-bg-cubes.png)                                         |
| **Planet** background, blue palette, clock on.                                            | **Cubes** background, red palette, card links.                                                     |
| ![Aurora background in yellow](store-assets/en/6-bg-aurora.png)                           | ![User-uploaded wallpaper behind the board](store-assets/en/8-wallpaper.png)                       |
| **Aurora** background, yellow palette.                                                    | **Your own wallpaper**, with frosted-glass columns.                                                |
| ![Custom theme editor with presets and color pickers](store-assets/en/7-custom-theme.png) | ![Background picker with live previews of every scene](store-assets/en/9-settings-backgrounds.png) |
| **Custom theme** editor with a contrast check.                                            | **Background picker** with live previews.                                                          |
| ![Tab settings with emoji icon and custom title](store-assets/en/10-settings-tab.png)     | ![Import bookmark folders dialog](store-assets/en/11-import.png)                                   |
| **Tab icon and title.**                                                                   | **Import bookmark folders** as columns.                                                            |

The welcome page you see right after installing:

![Tessera welcome page](store-assets/en/welcome-hero.png)

## Keyboard shortcuts

| Keys                                                | Action                          |
| --------------------------------------------------- | ------------------------------- |
| <kbd>Ctrl</kbd>+<kbd>K</kbd> or <kbd>/</kbd>        | Search all links                |
| <kbd>Enter</kbd> / <kbd>Ctrl</kbd>+<kbd>Enter</kbd> | Open result / open in a new tab |
| <kbd>E</kbd>                                        | Toggle edit mode                |
| <kbd>Alt</kbd>+<kbd>1</kbd>…<kbd>5</kbd>            | Go to sheet 1–5                 |
| <kbd>Ctrl</kbd>+<kbd>Z</kbd>                        | Undo                            |
| Right-click a link                                  | Edit it                         |
| <kbd>Esc</kbd>                                      | Close any dialog or panel       |

## Development

```bash
npm run dev        # Vite dev server with hot reload; load dist/ as unpacked
npm run build      # Production build to dist/
npm test           # Unit tests (Vitest)
npm run test:e2e   # Builds, then runs end-to-end tests in Chromium (Playwright)
npm run lint       # ESLint
npm run typecheck  # TypeScript, no emit
npm run format     # Prettier
npm run zip        # Builds and writes release/tessera-<version>.zip
npm run screenshots -- en   # Builds and regenerates store-assets/en/*.png
```

For the first E2E run, install the browser with `npx playwright install chromium`.

The stack is Manifest V3, [Vite](https://vite.dev/) with [CRXJS](https://crxjs.dev/), [Preact](https://preactjs.com/) with Signals, and TypeScript. Backgrounds are drawn with plain Canvas 2D and a small perspective projection, with no 3D library. The new tab's initial JavaScript is under 150 KB; the settings panel, emoji picker and background scenes load only when they are needed.

## Project structure

```
src/
  main.tsx               new tab entry point
  welcome.tsx            welcome page shown after install
  background.ts          service worker (opens the welcome page on install)
  components/            Preact UI: board, columns, cells, settings, search, dialogs
  backgrounds/           animated 3D scenes and color palettes
  store.ts, actions.ts   app state, pure update functions and undo
  validate.ts            schema validation and migration for stored data and backups
  theme.ts               themes, custom theme colors, fonts
  wallpaper.ts, tabIcon.ts   uploaded images, tab icon and title
  i18n/messages.ts       every UI string, in English and Spanish
public/                  icons, theme boot script; fonts and locales are generated
scripts/                 asset preparation, release zip, screenshots
tests/unit, tests/e2e    Vitest and Playwright tests
docs/                    privacy policy, store listing, release checklist
```

## Privacy and permissions

Tessera asks for three permissions and uses them only on your device:

| Permission  | Why                                                           |
| ----------- | ------------------------------------------------------------- |
| `bookmarks` | To read the folders you choose to import. Nothing is changed. |
| `storage`   | To save your board, settings and wallpaper locally.           |
| `favicon`   | To show site icons from Chrome's own icon cache.              |

It has no host permissions, no content scripts and no remote code, and it makes no network requests. Full details: [docs/privacy.md](docs/privacy.md).

## License

[MIT](LICENSE) © Wilson Barrera
