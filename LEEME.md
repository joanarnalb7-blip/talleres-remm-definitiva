# Talleres Remm · «Luz de taller»

Web estática: HTML, CSS y JavaScript sin compilación. Se sube tal cual al hosting.

## Ver la web en local

```bash
cd talleres-remm-definitiva && python3 -m http.server 4338 --bind 127.0.0.1
```

Después, abrir http://127.0.0.1:4338/. También funciona abriendo `index.html` con doble clic,
salvo el mapa.

## Estructura

```
index.html            la página (todo el contenido está en el HTML: se lee sin JavaScript)
styles.css            estilos; colores en variables con data-theme="claro" | "oscuro"
main.js               efectos e interacciones (cada parte va protegida con safe())
lib/manifest.js       datos del taller: teléfono, horario, dirección, nota de Google, mapa
lib/textos.js         todos los textos (es y ca) generados desde el HTML
lib/onnex.js          envío de citas, aislado (MODO DEMO, ver docs/onnex.md)
lib/gsap.min.js, lib/ScrollTrigger.min.js   GSAP 3.12.5 (persianas)
aviso-legal.html, privacidad.html, cookies.html
assets/fonts/         Big Shoulders Display 800 y Figtree variable (woff2 recortadas, licencia OFL)
assets/img/           fotos en AVIF y WebP, en dos o tres tamaños
assets/favicon.svg
.htaccess             caché y compresión para Hostinger (no borrar)
tools/                herramientas de trabajo (no se suben)
assets/photos/source/ originales de las fotos (no se suben)
```

## Herramientas (`tools/`)

- `python3 tools/textos.py extraer`: vuelve a generar `lib/textos.js` a partir del HTML
  (todo lo que lleva `data-t` o `data-t-attr`). Ejecútalo después de cambiar textos.
- `python3 tools/textos.py comprobar`: comprueba que el HTML y `textos.js` coinciden.
- `python3 tools/textos.py aplicar ca ca.html`: crea la página en catalán cuando `ca` esté traducido.
- `python3 tools/optimizar-fotos.py`: convierte lo que haya en `assets/photos/source/` a AVIF y
  WebP en los tamaños de la web (necesita Pillow).
- `python3 tools/remm-svg.py`: vuelve a generar los contornos de las letras REMM (necesita fontTools
  y skia-pathops). Solo hace falta si se cambia la letra o el espaciado.

## Cambios habituales

- **Teléfono u horario**: `lib/manifest.js` y el texto que se ve en `index.html` (hero, horario
  de «Dónde estamos» y pie).
- **Fotos de «El taller»**: copiar la nueva a `assets/photos/source/` como
  `remm-taller-elevador` o `remm-taller-herramientas` y ejecutar `tools/optimizar-fotos.py`.
- **Letra de los títulos**: variable `--fuente-titulos` en `styles.css`.

## Publicar en Hostinger

1. Repasar `PENDIENTE.md` (sobre todo: quitar `noindex`).
2. Cambiar `?v=20261216` por la fecha del día en todos los `<link>` y `<script>` de los
   cuatro HTML. Si no se cambia, los navegadores pueden seguir usando el CSS y el JS viejos.
3. Subir a `public_html` todo menos `tools/`, `assets/photos/`, `docs/` y los `.md`.
   El `.htaccess` sí se sube (es un archivo oculto: activa «mostrar archivos ocultos»).
4. Abrir la web en una ventana privada para comprobarla sin la caché.

## Decisiones

- Paso de página nativo (sin Lenis). Un solo bucle de animación, que se para cuando no hay nada que mover.
- Con «reducir movimiento» se quitan las persianas, el círculo del interruptor, las chispas, el
  parallax y la luz automática; se mantienen los detalles pequeños.
- El modo elegido (claro u oscuro) se guarda en el navegador y se aplica antes de pintar.
