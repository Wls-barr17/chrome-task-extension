# Lista de publicación

## Prueba manual de 10 minutos (antes de cada versión)

Hacerla en un perfil limpio de Chrome (`chrome://extensions` → Modo desarrollador → Cargar descomprimida → `dist/`).

1. **Instalar limpio:** se abre la bienvenida; la nueva pestaña muestra una hoja vacía con "Importar favoritos" y "Crear columna", sin enlaces de ejemplo.
2. **Importar:** importar 2 carpetas (una con subcarpetas) en modo aplanar y en modo separadas. Sin duplicados.
3. **Editar:** crear columna, pegar una URL, editar la celda (emoji, letra, fondo), borrar y deshacer con Ctrl+Z.
4. **Arrastrar:** modo edición (E), mover una celda a otra columna, reordenar columnas y hojas.
5. **Hojas:** crear hasta 5, ver que el botón se desactiva; Alt+1…5; renombrar con doble clic.
6. **Cambiar tema:** Claro, Oscuro, Pastel, Sistema; las 5 fuentes; densidad y forma. Recargar y comprobar que persiste.
7. **Buscar:** Ctrl+K, Enter, Ctrl+Enter.
8. **Exportar:** descargar el JSON; restaurarlo; probar un JSON dañado (debe avisar sin tocar nada).
9. **Actualizar desde la versión anterior:** instalar el zip anterior, crear datos, cargar el nuevo encima y comprobar que nada se pierde.
10. **Dos pestañas:** cambiar algo en una y ver que la otra se actualiza.
11. **Fondos:** probar las 7 escenas en varias paletas; subir una imagen propia y quitarla; ver que la animación se pausa al cambiar de pestaña.
12. **Tema propio y pestaña:** crear un tema, copiar el código y pegarlo en otro perfil; cambiar el ícono y el título de la pestaña.

## Lista antes de publicar

- [ ] Las 5 hojas funcionan y el límite se respeta
- [ ] Los 3 temas, el tema propio y las 8 fuentes se ven bien y persisten
- [ ] `npm audit --omit=dev` sin vulnerabilidades y `npm run security` en verde (ver `docs/security-audit.md`)
- [ ] Importar favoritos funciona con un árbol grande
- [ ] Exportar e importar JSON funcionan sin perder datos
- [ ] Favicons y letra de respaldo se ven en todos los temas
- [ ] La nueva pestaña abre en menos de 150 ms (`npm run test:e2e` lo mide)
- [ ] Probado en Chrome, Edge y Brave (Windows y macOS)
- [ ] Textos en español e inglés revisados
- [ ] `src/config.ts`: `REPO_URL`, `DONATE_URL` y `PRIVACY_URL` rellenados
- [ ] Correo de soporte puesto en `docs/privacy.md` y política publicada en GitHub Pages
- [ ] Capturas, ícono e imagen promocional listos (`npm run screenshots`)
- [ ] Justificación de permisos escrita (`docs/store-listing.md`)
- [ ] `version` subida en `package.json` (el manifest la toma de ahí)
- [ ] Entrada nueva en `CHANGELOG.md` y etiqueta en git (`git tag v1.0.0`)
- [ ] `npm run zip` y subir `release/tessera-<versión>.zip`
