# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versiones según [SemVer](https://semver.org/lang/es/).

## [1.1.0] - 2026-12-07

### Añadido

- Nombre nuevo: **Tessera** (antes MiGrid).
- Fondos animados en 3D: Horizonte, Hiperespacio, Planeta, Ondas, Cubos, Red, Aurora, Lluvia (calle de noche con paraguas) y Sirenas (luces de patrulla), en seis gamas (verde, azul, rojo, amarillo, morado y arcoíris). Velocidad, animación on/off, oscurecer y desenfoque. Se pausan con la pestaña oculta y respetan "reducir movimiento".
- Fondo propio: sube una imagen PNG, JPG, WebP, AVIF o GIF; se reduce a 2560 px y se guarda solo en tu equipo. Efectos opcionales: pixel art con luces que titilan y movimiento 3D que sigue al puntero.
- La escena Lluvia tiene un bar con letrero de neón editable.
- Tema propio: 4 colores y base clara u oscura, seis puntos de partida, verificación de contraste y código para compartir el tema.
- Tres fuentes nuevas: Space Grotesk, Nunito y Orbitron.
- Ícono y título de la pestaña editables (emoji o imagen propia).
- Reloj con saludo opcional.
- Panel de ajustes en pestañas (Apariencia, Fondo, Pestaña, Datos, Más), cargado solo al abrirlo.
- Página de bienvenida rediseñada: demo animada en la portada (un puntero importa, arrastra, busca, cambia tema, fondo y pestaña, en 6 capítulos con pausa) y fondos de prueba en vivo.

### Cambiado

- La primera vez el tablero arranca vacío: ya no trae enlaces de ejemplo (GitHub, Figma, BBC…). Se ofrece importar favoritos o crear una columna.
- Las cargas diferidas (ajustes, escenas, emojis) y copiar al portapapeles ya no dejan errores sin capturar; si la extensión se actualizó con la pestaña abierta, los ajustes recargan la página.
- Los íconos de sitio que Chrome no conoce muestran la letra en vez del globo gris.

## [1.0.0] - 2026-12-07

Primera versión.

### Añadido

- Nueva pestaña con tablero de enlaces en columnas.
- Hasta 5 hojas con nombre y emoji: crear, renombrar, duplicar, reordenar y borrar. Alt+1 a Alt+5.
- Columnas con emoji, color de acento, ancho (estrecha, normal, ancha), colapsar, ordenar A-Z, abrir todas, mover a otra hoja.
- Celdas con favicon de Chrome, emoji o letra sobre color; color de fondo; edición con clic derecho o lápiz.
- Pegar una URL sobre una columna crea la celda.
- Importar carpetas de favoritos como columnas (aplanar o columnas separadas), sin duplicados, con resincronización y aviso cuando la carpeta cambia.
- Temas Claro, Oscuro, Pastel y "Seguir el sistema"; 5 fuentes empaquetadas; tamaño de letra; densidad; forma de celda.
- Buscador Ctrl+K en todas las hojas.
- Deshacer con Ctrl+Z.
- Exportar e importar respaldo JSON con validación.
- Español e inglés.
- Página de bienvenida al instalar.
- Navegación con teclado y lectores de pantalla.
