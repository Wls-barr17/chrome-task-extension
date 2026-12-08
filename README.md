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

<p align="center">
  <img src="store-assets/en/pitch.gif" width="800" alt="48-second pitch of Tessera. Intro card: Your new tab, as a board of links. Then six captioned steps while a pointer uses the real interface: Import bookmark folders as columns, Drag a link to another column, Search with Ctrl+K, Theme with a custom dark theme, 3D background with an animated planet, and Tab with a new icon and title. Closing card: Free. Private. No account.">
</p>
<p align="center">
  <a href="store-assets/en/pitch.mp4"><b>▶ Watch the HD video (MP4, 1280×720)</b></a> ·
  <a href="store-assets/es/pitch.mp4">Ver en español</a>
</p>

## What is Tessera?

Every time you open a new tab, Chrome shows you a search box and a few shortcuts it picked for you. **Tessera turns that page into your own board of links.** It's a grid of columns, like a desk of labeled trays: one column for work tools, one for design references, one for the news you read every morning. Each link is a tile with the site's icon, and everything is one click away.

A _tessera_ is one of the small tiles that make up a mosaic. In Tessera each link is a tile, and your board is the mosaic.

**Why use it**

- **See everything at once.** 50 to 200 links at a glance, grouped the way you think, instead of buried in bookmark folders.
- **Start from what you already have.** Pick bookmark folders and each one becomes a column. Duplicates are skipped.
- **Make it yours.** Nine animated backgrounds, your own wallpaper, a custom color theme, 8 fonts, and your own tab icon and title.
- **Private by design.** No account, no servers, no analytics, no ads. Your board lives in your browser and never leaves your computer.
- **Free and open source** under the MIT license.

### The tour, step by step

The video above shows the six things you'll do most. The same tour also plays on Tessera's welcome page right after you install it.

| #   | Step              | What happens                                                                                                                 |
| --- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Import**        | The board starts empty. _Import my bookmarks_ lists your bookmark folders. Tick the ones you want and each becomes a column. |
| 2   | **Drag**          | Press <kbd>E</kbd> for edit mode and drag links between columns. Columns and sheets can be dragged too.                      |
| 3   | **Search**        | <kbd>Ctrl</kbd>+<kbd>K</kbd> searches every link on every sheet as you type. <kbd>Enter</kbd> opens the first result.        |
| 4   | **Theme**         | In **Settings → Look**, pick Light, Dark, Pastel, or build a **custom theme** from four colors.                              |
| 5   | **3D background** | In **Settings → Background**, pick an animated scene and a color palette, or upload your own image.                          |
| 6   | **Tab**           | In **Settings → Tab**, change the icon (emoji or image) and title that Chrome shows in the tab strip.                        |

## Contents

- [Install](#install)
  - [From the Chrome Web Store](#install-from-the-chrome-web-store)
  - [From a release zip](#install-from-a-release-zip-no-build-needed)
  - [Build from source](#build-from-source)
- [How to use it](#how-to-use-it)
- [Features](#features)
- [Bonus: 3 special sitcom backgrounds](#bonus-3-special-sitcom-backgrounds)
- [Screenshots](#screenshots)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [FAQ](#faq)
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

## How to use it

### First run

After you install Tessera, Chrome opens its welcome page with the animated tour. Open a new tab and Chrome will ask whether to keep the change an extension made to your new tab page. Choose **keep**: if you undo it, Chrome turns Tessera off, and you can turn it back on in `chrome://extensions`.

![First run: an empty sheet with Import bookmarks and Create column](store-assets/en/0-first-run.png)

Your board starts empty, with no sample links. You have two ways to fill it:

- **Import bookmarks** opens a tree of your bookmark folders. Tick the folders you want. A folder with subfolders can become one flat column or one column per subfolder. Links that are already on the board are skipped, and you'll see how many.
- **Create column** starts a column from scratch. Paste a URL anywhere on a column to add it as a link.

### Sheets, columns and links

- **Sheets** are the tabs at the top (Work, Study, Fun…). You can have up to 5, each with a name and an emoji. Switch with a click or <kbd>Alt</kbd>+<kbd>1</kbd> to <kbd>Alt</kbd>+<kbd>5</kbd>. Double-click or press <kbd>F2</kbd> to rename.
- **Columns** group links. The **⋯** menu on each column lets you rename it and change its emoji, accent color and width (narrow, normal, wide). You can also collapse it, sort A–Z, open every link at once, move it to another sheet, or resync it with the bookmark folder it came from.
- **Links** show the site's icon. Right-click a link (or click it in edit mode) to change its title, URL, icon (site icon, emoji or colored letter) and background color.

### Edit mode

Press <kbd>E</kbd> or click **Edit**. Now you can drag links between columns, reorder columns, and reorder sheets. Press <kbd>E</kbd> or <kbd>Esc</kbd> to leave. Made a mistake? <kbd>Ctrl</kbd>+<kbd>Z</kbd> undoes it, up to 30 steps back.

![Edit mode with a link being edited](store-assets/en/edit-mode.png)

### Search

Press <kbd>Ctrl</kbd>+<kbd>K</kbd> or <kbd>/</kbd> and type. Tessera searches titles and addresses on every sheet. Use the arrow keys to pick a result, <kbd>Enter</kbd> to open it, <kbd>Ctrl</kbd>+<kbd>Enter</kbd> to open it in a new tab.

### Settings

Click **Settings** (⚙) in the top right. The panel has five tabs:

| Tab            | What you can change                                                                                                                                                                      |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Look**       | Theme (Light, Dark, Pastel, follow the system, or Custom), font, text size, density, link shape, and what to show: icons, titles, addresses, the clock.                                  |
| **Background** | None, one of nine animated scenes, or your own image. For scenes: color palette, animation on/off and speed. For images: blur. For both: how much to dim it so your links stay readable. |
| **Tab**        | The icon and title of the new tab in Chrome's tab strip.                                                                                                                                 |
| **Data**       | Import bookmarks, export a backup, restore a backup.                                                                                                                                     |
| **More**       | Keyboard shortcuts, version, source code and privacy policy.                                                                                                                             |

**Custom theme.** Choose a light or dark base and four colors: background, columns, text and accent. Tessera works out the rest (borders, hover, focus) and tells you if the text contrast is too low to read comfortably. Start from one of six presets (Terminal, Ocean, Crimson, Honey, Paper, Mint). **Copy theme code** gives you a short text you can share; paste someone else's code to use their theme.

**Backgrounds.** The nine scenes are Horizon (a retro grid with a striped sun), Hyperspace (a starfield), Planet (a dotted globe with rings), Waves (a wireframe sea), Cubes (floating wireframe cubes), Network (connected points), Aurora (soft moving light), Rain (a city street at night in the rain, with someone crossing under a yellow umbrella in front of a cozy bar whose neon sign you can rename in settings) and Sirens (the city lit by the red and blue strobes of a patrol car). Each comes in green, blue, red, yellow, purple or rainbow. They're drawn by your computer in real time, pause when the tab isn't visible, and stay still if your system asks for reduced motion.

**Your own wallpaper.** Choose **My image** and pick a PNG, JPG, WebP, AVIF or GIF. Large photos are resized to 2560 px on your computer before saving. The image is never uploaded anywhere. Two optional effects bring it to life: **Pixel art** turns it into blocks and makes its bright spots twinkle like lights, and **3D motion** tilts it gently toward your pointer.

### Backups and moving to another computer

Tessera keeps your board in Chrome's local storage on this computer. It does not sync through your Google account. To move or protect your board, go to **Settings → Data → Export backup**: you get a single `.json` file. On the other computer, use **Restore backup**. Backups are checked before anything is replaced, and a restore can be undone with <kbd>Ctrl</kbd>+<kbd>Z</kbd>.

If you have Tessera open in several tabs, a change in one shows up in the others right away.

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

- **Nine animated backgrounds**: Horizon, Hyperspace, Planet, Waves, Cubes, Network, Aurora, Rain and Sirens. Each comes in **green, blue, red, yellow, purple or rainbow**, with speed, dim and blur controls. They pause when the tab is hidden and respect your system's "reduce motion" setting.
- **Your own wallpaper**: upload a PNG, JPG, WebP, AVIF or GIF. It is resized on your device and never uploaded anywhere. Optional **pixel art** effect with twinkling lights and **3D tilt** that follows your pointer.
- **Personal backgrounds**: if you build from source, add your own images as extra backgrounds with 3D parallax, and optionally grab the [3 special sitcom backgrounds](#bonus-3-special-sitcom-backgrounds).
- **Custom theme**: pick four colors (background, columns, text, accent) on a light or dark base, or start from one of six presets. Tessera checks text contrast for you, and you can share a theme as a short code.
- Built-in **Light, Dark and Pastel** themes, or follow the system.
- **8 bundled fonts**: Inter, Roboto, Poppins, JetBrains Mono, Merriweather, Space Grotesk, Nunito and Orbitron.
- **Tab icon and title**: use the Tessera logo, any emoji or your own image, and rename the tab.
- Optional **clock** with a greeting.
- Compact, comfy or spacious density; rectangle, pill or card links.

**Data**

- Export and restore a **JSON backup** at any time. Backups are validated before anything is replaced.
- Available in **English and Spanish**.

## Bonus: 3 special sitcom backgrounds

Fan of _How I Met Your Mother_ or _Brooklyn Nine-Nine_? There's an optional pack of three special backgrounds, animated in 3D: the image shifts and tilts gently as you move the mouse.

| Background  | What it is                                                                                  |
| ----------- | ------------------------------------------------------------------------------------------- |
| **Barney**  | The gang as silhouettes in suits and dresses, with the orange umbrella, on a red background |
| **HIMYM**   | Barney raising a glass with Ted and Robin at the bar                                        |
| **Peralta** | Jake in his sunglasses, with the squad reflected in the lenses, next to the show's title    |

They work with the **build from source** install:

```bash
npm run backgrounds:sitcoms   # downloads the 3 images to personal/
npm run build                 # adds them to the extension
```

Then reload Tessera in `chrome://extensions` and pick them in **Settings → Background**. They appear at the end of the list.

> [!NOTE]
> These images belong to their owners, so they are **not included in this repository** or in the Chrome Web Store version. The script downloads them from their original public sources (Favim, WallpaperCat and Alpha Coders) straight to your own computer, for personal use. The `personal/` folder is ignored by git.

## Screenshots

|                                                                                                                          |                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| ![Light theme with six columns of links](store-assets/en/1-light.png)                                                    | ![Dark theme](store-assets/en/2-dark.png)                                                          |
| **Light theme.** Columns of links, sheets at the top.                                                                    | **Dark theme.**                                                                                    |
| ![Planet background in blue with the clock](store-assets/en/4-bg-globe.png)                                              | ![Cubes background in red](store-assets/en/5-bg-cubes.png)                                         |
| **Planet** background, blue palette, clock on.                                                                           | **Cubes** background, red palette, card links.                                                     |
| ![Aurora background in yellow](store-assets/en/6-bg-aurora.png)                                                          | ![User-uploaded wallpaper behind the board](store-assets/en/8-wallpaper.png)                       |
| **Aurora** background, yellow palette.                                                                                   | **Your own wallpaper**, with frosted-glass columns.                                                |
| ![Rain background: a city street at night with someone crossing under a yellow umbrella](store-assets/en/12-bg-rain.png) | ![Sirens background: the city lit by red and blue patrol lights](store-assets/en/13-bg-sirens.png) |
| **Rain** background, yellow palette.                                                                                     | **Sirens** background.                                                                             |
| ![Custom theme editor with presets and color pickers](store-assets/en/7-custom-theme.png)                                | ![Background picker with live previews of every scene](store-assets/en/9-settings-backgrounds.png) |
| **Custom theme** editor with a contrast check.                                                                           | **Background picker** with live previews.                                                          |
| ![Tab settings with emoji icon and custom title](store-assets/en/10-settings-tab.png)                                    | ![Import bookmark folders dialog](store-assets/en/11-import.png)                                   |
| **Tab icon and title.**                                                                                                  | **Import bookmark folders** as columns.                                                            |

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

## FAQ

**Does Tessera sync between my computers?**
No. Everything is stored locally, which is what keeps it private. Use **Export backup** and **Restore backup** to move your board.

**Does it change or delete my bookmarks?**
No. Tessera only reads the folders you choose to import. Your bookmarks stay exactly as they are.

**Why did Chrome ask me to "keep" a change?**
Chrome shows that notice for any extension that replaces the new tab page. Keep it to use Tessera.

**Will the animated backgrounds drain my battery?**
They use a capped resolution, stop completely when the tab is hidden, and can be paused with the **Animate** switch. Choose **None** or an image if you prefer no animation at all.

**Does it work offline?**
Yes. Tessera has no server. Site icons come from Chrome's own cache, and when Chrome has none, Tessera shows the site's first letter.

**What if I uninstall it?**
Chrome deletes all of Tessera's data. Export a backup first if you might come back.

**Which browsers does it work in?**
Chrome 104 or newer, and other Chromium browsers that support Chrome extensions, such as Edge, Brave, Opera and Vivaldi.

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
npm run pitch -- en         # Builds and records the pitch video to store-assets/en/pitch.gif and pitch.mp4 (MP4 needs ffmpeg)
npm run security            # Builds and runs the dynamic security checks
```

For the first E2E run, install the browser with `npx playwright install chromium`.

The stack is Manifest V3, [Vite](https://vite.dev/) with [CRXJS](https://crxjs.dev/), [Preact](https://preactjs.com/) with Signals, and TypeScript. Backgrounds are drawn with plain Canvas 2D and a small perspective projection, with no 3D library. The new tab's initial JavaScript is under 150 KB; the settings panel, emoji picker and background scenes load only when they are needed.

### Personal backgrounds (local only)

Copy `personal.example/` to `personal/` (or run `npm run backgrounds:sitcoms` for the [sitcom pack](#bonus-3-special-sitcom-backgrounds)), drop your images in it and list them in `backgrounds.json` (fields are explained in `personal.example/README.md`). `npm run build` adds them to Settings → Background with pixel art, 3D parallax and an animated layer (rain, sirens or lights). The folder is git-ignored, and the store zip, screenshots and tests always build with `--mode public`, so those images never leave your computer.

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

It has no host permissions, no content scripts and no remote code, and it makes no network requests. Full details: [docs/privacy.md](docs/privacy.md). The security review is in [docs/security-audit.md](docs/security-audit.md).

## License

[MIT](LICENSE) © Wilson Barrera
