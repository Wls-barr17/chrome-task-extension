# MiGrid

Tus favoritos en columnas, en la nueva pestaña de Chrome. Gratis, de código abierto, sin cuenta y sin rastreo.

![Tablero en tema claro](store-assets/es/1-light.png)

- **Hasta 5 hojas** con nombre y emoji (Alt+1 a Alt+5).
- **Columnas** con emoji, color de acento, ancho, colapsar, ordenar A-Z, abrir todas, mover de hoja.
- **Celdas** con el favicon del sitio, un emoji o una letra de color.
- **Importa carpetas de favoritos** como columnas, sin duplicados, y resincronízalas.
- **3 temas** (Claro, Oscuro, Pastel) + seguir al sistema, **5 fuentes**, densidad y forma de celda.
- **Buscador Ctrl+K**, **deshacer Ctrl+Z**, **respaldo JSON**, español e inglés.
- **Solo 3 permisos:** `bookmarks`, `storage`, `favicon`. Nada sale de tu equipo.

## Probarla

```bash
npm install
npm run build
```

En Chrome: `chrome://extensions` → activa **Modo de desarrollador** → **Cargar descomprimida** → elige la carpeta `dist/`. Abre una pestaña nueva.

Mientras desarrollas, `npm run dev` recompila con recarga en caliente (carga `dist/` igual que arriba).

## Scripts

| Comando                           | Qué hace                                                               |
| --------------------------------- | ---------------------------------------------------------------------- |
| `npm run dev`                     | Desarrollo con recarga en caliente                                     |
| `npm run build`                   | Compila a `dist/` (antes prepara fuentes, emojis, `_locales` e íconos) |
| `npm test`                        | Pruebas unitarias (Vitest)                                             |
| `npm run test:e2e`                | Compila y prueba la extensión real en Chromium (Playwright)            |
| `npm run lint` / `npm run format` | ESLint / Prettier                                                      |
| `npm run zip`                     | Compila y crea `release/migrid-<versión>.zip` para la tienda           |
| `npm run screenshots`             | Regenera las capturas de `store-assets/`                               |
| `npm run icons`                   | Regenera los íconos PNG                                                |

La primera vez que corras las pruebas E2E: `npx playwright install chromium`.

## Estructura

```
manifest.config.ts      manifest MV3 (la versión sale de package.json)
newtab.html             la nueva pestaña
welcome.html            bienvenida al instalar
src/
  main.tsx              arranque de la página
  store.ts              estado central (señales), guardado y deshacer
  actions.ts            acciones puras sobre el modelo (lo que más se prueba)
  storage.ts            chrome.storage, migraciones, copias de seguridad
  validate.ts           validación y migración de datos y respaldos JSON
  bookmarks.ts          importar y resincronizar carpetas de favoritos
  favicon.ts            ícono desde la caché de Chrome y detección del genérico
  background.ts         service worker: bienvenida y cambios en favoritos
  theme.ts              tema, fuente y densidad en <html>
  i18n/messages.ts      textos en español e inglés (genera _locales/)
  components/           Grid, Column, Cell, SheetTabs, SettingsPanel, ImportModal, QuickSearch…
  styles/               base.css, themes.css (un bloque de variables por tema), fonts.css
scripts/                prepare (assets), zip, screenshots
tests/unit/             Vitest con chrome.* simulado
tests/e2e/              Playwright cargando dist/
docs/                   política de privacidad (GitHub Pages), ficha de la tienda, lista de publicación
```

### Cómo fluye todo

La interfaz solo lee las señales de `store.ts` y llama a sus funciones. Cada cambio pasa por `update()`, que copia el estado, aplica una acción de `actions.ts`, guarda en disco con un retraso de 300 ms y, si la acción se puede deshacer, apila el estado anterior. Si otra pestaña guarda, `chrome.storage.onChanged` trae sus datos.

### Cambiar la estructura de datos

1. Sube `SCHEMA_VERSION` en `src/types.ts`.
2. Agrega en `MIGRATIONS` (`src/validate.ts`) la función que lleva de la versión anterior a la nueva.
3. Guarda un JSON de ejemplo de la versión vieja en `tests/unit/fixtures/` y una prueba que lo cargue.

Antes de migrar se guarda una copia intacta (`migrid:pre-migration-…`). Si los datos están dañados se guarda en `migrid:corrupt-…` y se avisa; nunca se borra.

### Agregar un tema

Agrega un bloque `:root[data-theme='nuevo'] { … }` en `src/styles/themes.css`, súmalo a `THEMES` en `src/types.ts` y su nombre en `messages.ts` (`theme_nuevo`).

## Antes de publicar

- Rellena `REPO_URL`, `DONATE_URL` y `PRIVACY_URL` en `src/config.ts` (vacíos ocultan sus botones).
- Pon el correo de soporte en `docs/privacy.md` y publica `docs/` con GitHub Pages.
- Sigue [docs/release-checklist.md](docs/release-checklist.md) y copia los textos de [docs/store-listing.md](docs/store-listing.md).

## Licencia

[MIT](LICENSE). Las fuentes incluidas usan la licencia SIL Open Font License.
