# Fondos personales (solo en este equipo)

Esta carpeta está en `.gitignore`: no se sube a GitHub ni entra en el zip de la Chrome Web Store.
`npm run build` la copia a `dist/personal/` y cada entrada de `backgrounds.json` aparece en
Ajustes → Fondo.

Campos: `id` (a-z, 0-9, guiones), `name`, `image` (archivo de esta carpeta), `fit` (`cover` o `contain`),
`align` (0 izquierda … 1 derecha), `background` (color o `auto`), `crop` (fracciones x/y/w/h),
`pixel` (tamaño de bloque, 0 = foto normal) y `fx` (`rain`, `sirens`, `lights` o `none`).
