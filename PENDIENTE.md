# Talleres Remm · Pendiente

En la web no se ha inventado nada. Cada dato o falta o está marcado aquí para confirmar.
Ya están confirmados el nombre, el teléfono (933 99 55 04) y el horario.

## Antes de publicar
- [ ] **Rama `estetica-taller`** (2026-12-17): títulos en Big Shoulders Display, REMM
      redibujado, zócalo de dos tonos y persiana de entrada. Está solo en este Mac, sin subir:
      la rama `main` es la que se ve en GitHub Pages. Para volver atrás: etiqueta
      `antes-estetica-taller`. Fase 2 (2026-12-17): lista industrial de servicios, cuadro de
      testigos, «Cómo trabajamos» con línea capri, galería de «Así es Remm por dentro» y cita
      como orden de trabajo con matrícula europea.
- [ ] **Coche de la portada** (`assets/img/remm-coche-*`, recortado de `remm-inicio.png`):
      revisado en Chrome; falta mirarlo en Safari y Firefox de verdad. Se oculta en tablet
      (720–1023 px) y en móviles bajos (menos de 700 px de alto) porque quedaba detrás de las letras.
- [ ] **Validar los textos nuevos con el taller**: los dos síntomas de cada servicio
      (`servicios.s1a`…`s8b` en `lib/textos.js`) y los textos del cuadro de testigos.
- [ ] **Fotos reales pendientes de colocar**: fondo del inicio con lente de diagnóstico (B),
      una foto por paso en «Cómo trabajamos» (`.pasos__fotos`) y más fotos para la galería
      del taller (`.galeria__pista`; ahora lleva el elevador y las herramientas). Sin fotos, los
      pasos ocupan todo el ancho.
- [ ] **Vista previa para los socios**: desde el 2026-12-16 la web se ve en GitHub Pages,
      https://joanarnalb7-blip.github.io/talleres-remm-definitiva/ , con el repositorio en
      público. No es el hosting definitivo. Cuando esté en Hostinger, desactivar Pages
      (Settings → Pages) y, si se quiere, volver a poner el repositorio en privado.
- [ ] **Quitar `noindex`**: borrar `<meta name="robots" content="noindex, nofollow">` en
      `index.html`, `aviso-legal.html`, `privacidad.html` y `cookies.html`. Ahora está puesto
      a propósito para que Google no indexe la versión de prueba.
- [ ] **Subir la versión de caché**: cambiar `?v=20261216` por la fecha del día en todos los
      `<link>` y `<script>` (ver LEEME.md).
- [ ] **No subir** `assets/photos/source/`, `tools/` ni los `.md`: son material de trabajo.

## Lo tiene que dar el taller
- [ ] **Fotos reales del taller (bloquean parte de «más estética de taller»).** Hacen falta
      las originales, en su mejor calidad: coche con el capó abierto (fondo del inicio y lente
      de diagnóstico), fachada con el rótulo, interior con las columnas blancas y azules y
      coches en reparación (galería «Así es Remm por dentro» y «Cómo trabajamos»). Salen en
      el vídeo `Descargas/webs ejemplo remm.mov`, pero sus archivos no están en este Mac
      (2026-12-17). Al recibirlas: tapar matrículas y caras de forma irreversible e igualar
      la luz de todas antes de usarlas.
- [ ] **Fotos de «El taller»**: ahora hay dos fotos de ambiente (`remm-taller-elevador`, un
      elevador con un mecánico, y `remm-taller-herramientas`, una pared de herramientas). No
      tienen pie de foto ni se dice que sean el taller o el equipo de Remm. Hay que **confirmar
      que se pueden presentar así o cambiarlas por fotos reales** del taller (fachada con el rótulo
      e interior). Para cambiarlas: copiar la nueva a `assets/photos/source/` con el mismo nombre
      y ejecutar `tools/optimizar-fotos.py`.
- [ ] El resto de fotos (elevador, motor, soldadura y una por servicio) también son de
      ambiente. En la web se indica que son ilustrativas.
- [ ] **Lista confirmada de servicios.** Ahora salen 8: mantenimiento, frenos, diagnosis,
      neumáticos, suspensión, aire acondicionado, pre-ITV y revisión antes de comprar.
      Están en `index.html` (sección `#servicios`) y en el paso 1 del formulario.
- [ ] **WhatsApp, email y redes sociales.** No se muestra ninguno.
- [ ] **Historia del taller** y permiso para decir «desde 1985» y que es una cooperativa
      (según fuentes públicas: Talleres Remm, S.Coop. Catalana Limitada, constituida el
      4/11/1985). Ahora la web no dice ninguna de las dos cosas.
- [ ] **CIF, razón social y domicilio legal** para el aviso legal y la privacidad (y el plazo
      de conservación de los datos de las citas). Las tres páginas legales tienen los huecos
      marcados.
- [ ] **Opiniones autorizadas.** Ahora solo salen la nota y el enlace a Google, sin citas.
- [ ] **Enlace exacto a la ficha de Google**: ahora es una búsqueda en Google Maps
      (`lib/manifest.js` → `google.enlace`).
- [ ] **Festivos y vacaciones**: el aviso «Abierto ahora / Cerrado ahora» y los días del
      formulario no los tienen en cuenta.
- [ ] **API de Onnex**: dirección (endpoint), clave y formato. Mientras tanto el formulario
      está en MODO DEMO y no envía nada. Ver `docs/onnex.md`.

## Hay que confirmar (sale de fuentes públicas)
- [ ] Dirección: Av. de Sant Salvador, 62, 08913 Badalona.
- [ ] Nota de Google: 4,7 sobre 5, con 99 opiniones (consultado en diciembre de 2026).
      Se cambia en `lib/manifest.js` y en el texto de `index.html` (sección `#opiniones`).
- [ ] «Acceso para silla de ruedas · Aseo · Pago con tarjeta y con el móvil» (sección «Dónde estamos»).

## Textos que debe validar el taller
- [ ] Cómo trabajamos: «Lo que se hace, lo decides tú».
- [ ] Preguntas frecuentes: pre-ITV, revisar un coche antes de comprarlo y cómo se confirma la cita.
- [ ] Las descripciones cortas de cada servicio.
- [ ] La alarma del formulario («No sigas conduciendo…») y las cuatro señales que la activan.
- [ ] Privacidad: que Onnex actúa como encargado del tratamiento.

## Catalán
- [ ] Traducir. Todos los textos están en `lib/textos.js` (`es`, 190 claves; `ca` vacío).
      Se puede generar `ca.html` con `python3 tools/textos.py aplicar ca ca.html` cuando
      `ca` esté completo. Ojo: la letra Figtree no tiene la «ŀ»; hay que escribir «l·l» con el
      punto volado normal (·, U+00B7), que sí se ve bien.

## Opcional
- [ ] Si se compra la licencia de Canela, cambiar `--fuente-titulos` en `styles.css` y añadir el `@font-face`.
- [ ] Dominio definitivo (para el `canonical`, las etiquetas Open Graph y el sitemap cuando se quite `noindex`).
