# Ficha de la Chrome Web Store

Textos listos para copiar en el Developer Dashboard. Las imágenes están en `store-assets/` (se regeneran con `npm run screenshots`).

## Datos básicos

| Campo                                | Valor                                                                                                           |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| Nombre (máx. 75)                     | Tessera: tablero de enlaces en la nueva pestaña                                                                 |
| Descripción corta (máx. 132)         | Tus favoritos en columnas, en la nueva pestaña. Hasta 5 hojas, temas, emojis. Gratis, sin cuenta y sin rastreo. |
| Categoría                            | Productividad › Herramientas                                                                                    |
| Idioma principal                     | Español (también inglés vía `_locales`)                                                                         |
| Ícono                                | `store-assets/icon-128.png`                                                                                     |
| Capturas (1280×800)                  | `store-assets/es/1-light.png`, `3-bg-synthwave.png`, `4-bg-globe.png`, `7-custom-theme.png`, `8-wallpaper.png`  |
| Imagen promocional pequeña (440×280) | `store-assets/es/promo-440x280.png`                                                                             |
| Distribución                         | Gratis, pública, todos los países. Para la beta: "No listada".                                                  |

## Descripción larga (español)

```
Convierte la nueva pestaña en un tablero de enlaces en columnas. Ve 50 a 200 sitios de un vistazo, agrupados como tú quieras.

★ Gratis de verdad: sin funciones bloqueadas, sin cuenta, sin anuncios.
★ Tus favoritos en columnas en un clic: cada carpeta se vuelve una columna.

LO QUE PUEDES HACER
• Hasta 5 hojas (Trabajo, Estudio, Ocio…) con nombre y emoji. Salta entre ellas con Alt+1 a Alt+5.
• Columnas con emoji, color de acento y tres anchos. Colapsar, ordenar A-Z, abrir todas, moverlas de hoja.
• Celdas con el ícono del sitio, un emoji o una letra de color, y fondo opcional.
• Importa carpetas de favoritos sin duplicados y resincronízalas cuando cambien.
• Pega una URL sobre una columna y listo.
• Busca cualquier enlace en todas tus hojas con Ctrl+K.
• Arrastra y suelta celdas, columnas y hojas.
• Deshacer con Ctrl+Z.

A TU ESTILO
• Fondos animados en 3D (horizonte, hiperespacio, planeta, ondas, cubos, red, aurora, lluvia y sirenas) en verde, azul, rojo, amarillo, morado o arcoíris.
• Sube tu propia imagen de fondo.
• Temas Claro, Oscuro y Pastel, o crea el tuyo con 4 colores.
• 8 fuentes: Inter, Roboto, Poppins, JetBrains Mono, Merriweather, Space Grotesk, Nunito y Orbitron.
• Cambia el ícono y el título de la pestaña. Reloj opcional.
• Densidad compacta, cómoda o espaciosa; celdas rectangulares, píldora o tarjeta.

PRIVACIDAD
• Todo se guarda solo en tu equipo. Nada sale a internet.
• Solo 3 permisos: favoritos (para importar), almacenamiento (para guardar) e íconos de sitios.
• Exporta un respaldo JSON cuando quieras.

Código abierto en GitHub.
```

## Long description (English)

```
Turn your new tab into a board of links in columns. See 50 to 200 sites at a glance, grouped the way you like.

★ Truly free: no locked features, no account, no ads.
★ Your bookmarks in columns in one click: each folder becomes a column.

WHAT YOU CAN DO
• Up to 5 sheets (Work, Study, Fun…) with a name and emoji. Jump between them with Alt+1 to Alt+5.
• Columns with emoji, accent color and three widths. Collapse, sort A-Z, open all, move to another sheet.
• Cells with the site icon, an emoji or a colored letter, plus an optional background.
• Import bookmark folders without duplicates and resync them when they change.
• Paste a URL over a column and you're done.
• Find any link across all your sheets with Ctrl+K.
• Drag and drop cells, columns and sheets.
• Undo with Ctrl+Z.

YOUR STYLE
• Animated 3D backgrounds (horizon, hyperspace, planet, waves, cubes, network, aurora, rain and sirens) in green, blue, red, yellow, purple or rainbow.
• Upload your own wallpaper.
• Light, Dark and Pastel themes, or build your own from 4 colors.
• 8 fonts: Inter, Roboto, Poppins, JetBrains Mono, Merriweather, Space Grotesk, Nunito and Orbitron.
• Change the tab icon and title. Optional clock.
• Compact, comfy or spacious density; rectangle, pill or card cells.

PRIVACY
• Everything is stored only on your device. Nothing goes over the internet.
• Only 3 permissions: bookmarks (to import), storage (to save) and site icons.
• Export a JSON backup any time.

Open source on GitHub.
```

## Pestaña de privacidad

**Propósito único:**

> Reemplaza la nueva pestaña con un tablero de enlaces organizado en columnas y hojas.

**Justificación de permisos:**

| Permiso     | Justificación                                                                                                                                  |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `bookmarks` | Importa carpetas de favoritos como columnas, a pedido del usuario, y detecta cuando una carpeta importada cambia para ofrecer resincronizarla. |
| `storage`   | Guarda la configuración del usuario (hojas, columnas, enlaces y ajustes) localmente en el equipo.                                              |
| `favicon`   | Muestra el ícono de cada enlace usando la caché de íconos del navegador, sin servicios externos.                                               |

**Código remoto:** No. Todo el código va empaquetado en la extensión.

**Uso de datos:** no marcar ninguna categoría (no se recolecta ningún dato) y certificar las tres declaraciones:

- No vendo ni transfiero datos de usuarios a terceros, salvo en los casos de uso aprobados.
- No uso ni transfiero datos de usuarios para fines no relacionados con el propósito único del elemento.
- No uso ni transfiero datos de usuarios para determinar la solvencia crediticia ni para otorgar préstamos.

**URL de la política de privacidad:** la de GitHub Pages (`docs/privacy.md` publicada), por ejemplo `https://<usuario>.github.io/<repo>/privacy`.

## Microsoft Edge Add-ons

El mismo zip (`release/tessera-<versión>.zip`) se sube en el Partner Center de Edge, donde registrarse es gratis. Se reutilizan los mismos textos, capturas y justificaciones.
