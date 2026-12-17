(function () {
  "use strict";

  /* =============================================================
     Talleres Remm · main.js
     Todo el contenido está en el HTML; esto solo añade la luz,
     el movimiento y el formulario por pasos.
     ============================================================= */

  var html = document.documentElement;
  var DATOS = (window.__BRAND__ || {}).datos || {};
  var TEXTOS = ((window.__REMM_TEXTOS__ || {}).es) || {};
  var reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var punteroFino = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var CURVA = "cubic-bezier(0.2, 0.8, 0.2, 1)";

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function t(clave, vars) {
    var s = TEXTOS[clave];
    if (s == null) return "";
    if (vars && typeof s === "string") {
      Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(vars[k]); });
    }
    return s;
  }
  function safe(fn, nombre) { try { fn(); } catch (e) { console.warn("[" + nombre + "]", e); } }
  function limitar(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mezclar(a, b, p) { return a + (b - a) * p; }
  function suave(p) { return p * p * (3 - 2 * p); }
  function temaActual() { return html.getAttribute("data-theme") === "oscuro" ? "oscuro" : "claro"; }

  /* -------------------------------------------------------------
     Bucle único de animación (cursor, luz y chispas).
     Usa el reloj de GSAP si está; si no, requestAnimationFrame.
     Se para solo cuando no hay nada que mover o la pestaña no se ve.
     ------------------------------------------------------------- */
  var Bucle = (function () {
    var tareas = [];
    var enGsap = false, idRaf = null;
    function tick() {
      var ahora = performance.now();
      for (var i = tareas.length - 1; i >= 0; i--) {
        var seguir = false;
        try { seguir = tareas[i](ahora) !== false; } catch (e) { console.warn("[bucle]", e); }
        if (!seguir) tareas.splice(i, 1);
      }
      if (!tareas.length) parar();
    }
    function arrancar() {
      if (document.hidden || !tareas.length) return;
      if (window.gsap && gsap.ticker) {
        if (!enGsap) { gsap.ticker.add(tick); enGsap = true; }
      } else if (idRaf === null) {
        var paso = function () { idRaf = requestAnimationFrame(paso); tick(); };
        idRaf = requestAnimationFrame(paso);
      }
    }
    function parar() {
      if (enGsap) { gsap.ticker.remove(tick); enGsap = false; }
      if (idRaf !== null) { cancelAnimationFrame(idRaf); idRaf = null; }
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) parar(); else arrancar();
    });
    return {
      add: function (fn) { if (tareas.indexOf(fn) === -1) tareas.push(fn); arrancar(); },
      quitar: function (fn) { var i = tareas.indexOf(fn); if (i > -1) tareas.splice(i, 1); }
    };
  })();

  /* -------------------------------------------------------------
     1. Modo claro / oscuro con el interruptor
     ------------------------------------------------------------- */
  function aplicarTema(tema) {
    html.setAttribute("data-theme", tema);
    try { localStorage.setItem("remm-tema", tema); } catch (e) { /* modo privado */ }
    $$("[data-interruptor]").forEach(function (b) { b.setAttribute("aria-pressed", tema === "oscuro" ? "true" : "false"); });
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", getComputedStyle(html).getPropertyValue("--fondo").trim() || (tema === "oscuro" ? "#222B32" : "#E6EBEE"));
    Luz.despertar();
  }

  function encenderRotulo() {
    html.classList.remove("rotulo");
    void html.offsetWidth;
    html.classList.add("rotulo");
    setTimeout(function () { html.classList.remove("rotulo"); }, 1500);
  }

  function initInterruptor() {
    var tema = temaActual();
    $$("[data-interruptor]").forEach(function (b) {
      b.setAttribute("aria-pressed", tema === "oscuro" ? "true" : "false");
      b.addEventListener("click", function () {
        var nuevo = temaActual() === "claro" ? "oscuro" : "claro";
        var r = b.getBoundingClientRect();
        var x = r.left + r.width / 2, y = r.top + r.height / 2;
        var apaga = nuevo === "oscuro";

        if (document.startViewTransition && !reducido) {
          if (apaga) html.classList.add("vt-rotulo");
          var vt = document.startViewTransition(function () {
            aplicarTema(nuevo);
            if (apaga) encenderRotulo();
          });
          vt.ready.then(function () {
            var radio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
            html.animate(
              { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + radio + "px at " + x + "px " + y + "px)"] },
              { duration: 650, easing: CURVA, pseudoElement: "::view-transition-new(root)" }
            );
          }).catch(function () {});
          vt.finished.then(fin, fin);
        } else {
          html.classList.add("fundido");
          aplicarTema(nuevo);
          if (apaga) encenderRotulo();
          setTimeout(fin, 320);
        }
        function fin() { html.classList.remove("vt-rotulo"); html.classList.remove("fundido"); }
      });
    });
  }

  /* -------------------------------------------------------------
     2. Cabecera: menú móvil
     ------------------------------------------------------------- */
  function initMenu() {
    var boton = $("[data-hamburguesa]");
    var menu = $("[data-menu]");
    var texto = $("[data-hamburguesa-texto]");
    var cabecera = $("[data-cabecera]");
    if (!boton || !menu) return;

    function abrir(si) {
      menu.classList.toggle("abierto", si);
      boton.setAttribute("aria-expanded", si ? "true" : "false");
      html.classList.toggle("menu-abierto", si);
      if (texto) texto.textContent = si ? t("js.cerrarMenu") : t("js.abrirMenu");
      if (si) { var primero = $("a", menu); if (primero) primero.focus(); }
    }
    boton.addEventListener("click", function () { abrir(boton.getAttribute("aria-expanded") !== "true"); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) abrir(false); });
    document.addEventListener("keydown", function (e) {
      if (!menu.classList.contains("abierto")) return;
      if (e.key === "Escape") { abrir(false); boton.focus(); return; }
      if (e.key === "Tab") {   // foco atrapado dentro de la cabecera mientras el menú está abierto
        var f = $$("a[href], button:not([disabled])", cabecera).filter(function (el) { return el.offsetParent !== null; });
        if (!f.length) return;
        var i = f.indexOf(document.activeElement);
        if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    matchMedia("(min-width: 960px)").addEventListener("change", function (m) { if (m.matches) abrir(false); });
  }

  /* -------------------------------------------------------------
     2b. Viaje de REMM hasta el logo de la cabecera (ligado al scroll y reversible)
        Escritorio (≥720 px), en % del recorrido:
          0-15   REMM quieto y grande; solo baja la lámpara (luz y sombra)
          15-50  las letras se separan de la pared (cada una a su profundidad), la
                 sombra se alarga y el texto se retira hacia arriba
          50-90  vuelven a la pared, encogen y suben en curva hasta el logo; el canto
                 y la sombra se reducen; la persiana del hero sube y deja ver la foto
          90-100 encajan en la cabecera y se convierten en el logo (fundido corto en el
                 mismo sitio exacto: sin salto ni duplicado)
        Móvil: más corto y sin separar las letras. Movimiento reducido: sin viaje.
        Un solo REMM en SVG, movido solo con transform. El hero se fija sin añadir
        espacio (pinSpacing: false): «Servicios» se desliza por debajo.
     ------------------------------------------------------------- */
  var Viaje = { activo: false, p: 0 };

  function initViaje() {
    var cabecera = $("[data-cabecera]");
    var logo = $("[data-logo]");
    var remm = $("[data-remm]");
    var hero = $("#inicio");
    var hueco = $("[data-remm-hueco]");
    var cuerpo = hero ? $(".hero__cuerpo", hero) : null;
    var servicios = $("#servicios");
    var coche = $("[data-coche]"), cocheSalida = $("[data-coche-salida]"), faroHaz = $("[data-faro]");
    if (!cabecera) return;
    cabecera.classList.add("lista");

    if (!remm || !logo || !hero || !hueco || reducido || !window.gsap || !window.ScrollTrigger) {
      sinViaje();
      return;
    }

    // Sin viaje (movimiento reducido o sin GSAP): REMM se queda en su sitio y el logo
    // aparece en la cabecera con un fundido corto cuando REMM sale de la pantalla.
    function sinViaje() {
      function ver() {
        var pasado = !remm || remm.getBoundingClientRect().bottom < (logo ? logo.getBoundingClientRect().bottom : 0) + 8;
        if (logo) logo.classList.toggle("oculto", !pasado);
        cabecera.classList.toggle("solida", scrollY > 8 && pasado);
      }
      ver();
      addEventListener("scroll", ver, { passive: true });
      addEventListener("resize", ver);
      // el coche solo se funde al bajar (sin moverse)
      if (cocheSalida) {
        var fundir = function () {
          var k = Math.min(1, Math.max(0, scrollY / (innerHeight * .45)));
          cocheSalida.style.opacity = (1 - k).toFixed(3);
          if (faroHaz) faroHaz.style.visibility = k >= 1 ? "hidden" : "";
        };
        fundir();
        addEventListener("scroll", fundir, { passive: true });
      }
    }

    gsap.registerPlugin(ScrollTrigger);
    // en móvil, que aparezca o se esconda la barra del navegador no recalcula nada (sin tirones)
    ScrollTrigger.config({ ignoreMobileResize: true });
    cabecera.classList.add("con-viaje");

    // Medidas. La posición natural de REMM se lee con offsets (no les afecta el transform);
    // mientras el hero está fijado, su esquina está en (0, 0) de la pantalla.
    var geo = {};
    function medir() {
      var l = logo.getBoundingClientRect();
      var izq = hueco.offsetLeft + remm.offsetLeft;
      var arriba = hueco.offsetTop + remm.offsetTop;
      var ancho = remm.offsetWidth || 1;
      geo.escala = l.width / ancho;
      geo.dx = l.left - izq;
      geo.dy = l.top - arriba;
      geo.cabecera = cabecera.offsetHeight;
    }
    medir();

    // recorte inferior del hero: la persiana que sube (nunca por encima de la cabecera)
    function pintarPersiana(k) {
      var abajo = Math.max(0, (hero.offsetHeight - geo.cabecera) * k);
      hero.style.clipPath = k > 0 ? "inset(0px 0px " + abajo.toFixed(1) + "px 0px)" : "";
      hero.style.setProperty("--corte", abajo.toFixed(1) + "px");   // las lamas suben con el borde
    }

    var mm = gsap.matchMedia();
    mm.add({ ancho: "(min-width: 720px)", estrecho: "(max-width: 719px)" }, function (ctx) {
      var escritorio = ctx.conditions.ancho;
      // Largo del tramo: justo hasta «Servicios» (alto del hero menos la cabecera), para que el
      // enlace del menú a Servicios llegue con el viaje terminado. En escritorio, entre el 90 % y
      // el 120 % del alto de pantalla; en móvil, más corto.
      var largo = function () {
        var hastaServicios = hero.offsetHeight - geo.cabecera - 16;
        return escritorio
          ? Math.min(Math.max(hastaServicios, innerHeight * .9), innerHeight * 1.2)
          : Math.min(Math.max(hastaServicios, innerHeight * .6), innerHeight * .9);
      };
      var persiana = { k: 0 };

      var tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: hero,
          start: "top top",
          end: function () { return "+=" + Math.round(largo()); },
          scrub: .5,
          pin: true,
          pinSpacing: false,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onRefresh: function (st) { alCambiar(st.progress, true); }
        },
        onUpdate: function () { alCambiar(tl.progress(), false); }
      });

      // Marcas de tiempo (en fracción del recorrido)
      var T = escritorio
        ? { separa: .15, junta: .5, llega: .9, persiana: .5, texto: .15 }
        : { separa: .1, junta: .1, llega: .9, persiana: .2, texto: .04 };

      // El texto del hero se retira hacia arriba antes de que las letras lo toquen
      if (cuerpo) tl.to(cuerpo, { y: escritorio ? -56 : -36, autoAlpha: 0, duration: .22, ease: "power2.in" }, T.texto);

      // Escritorio: las letras se separan de la pared y la sombra se alarga
      if (escritorio) {
        tl.fromTo(remm, { "--alza": 0, "--largo": 1 }, { "--alza": 1, "--largo": 1.7, duration: T.junta - T.separa, ease: "power2.out" }, T.separa);
      }

      // Vuelven a la pared, encogen y suben en curva hasta el logo.
      // La escala va por delante de la subida: REMM encoge hacia su esquina izquierda
      // antes de llegar a la altura del menú, así no lo tapa.
      var tramo = T.llega - T.junta;
      tl.fromTo(remm, { "--alza": escritorio ? 1 : 0, "--hunde": 0, "--largo": escritorio ? 1.7 : 1, "--sombra-o": 1 },
        { "--alza": 0, "--hunde": .4, "--largo": .35, "--sombra-o": 0, duration: tramo, ease: "power2.inOut", immediateRender: false }, T.junta);
      // arranque y llegada suaves (peso); la escala va un poco por delante de la subida: curva
      tl.fromTo(remm, { scale: 1 }, { scale: function () { medir(); return geo.escala; }, duration: tramo * .9, ease: "sine.inOut", immediateRender: false }, T.junta);
      tl.fromTo(remm, { x: 0 }, { x: function () { medir(); return geo.dx; }, duration: tramo * .9, ease: "power1.inOut", immediateRender: false }, T.junta + tramo * .1);
      tl.fromTo(remm, { y: 0 }, { y: function () { medir(); return geo.dy; }, duration: tramo * .9, ease: "power2.inOut", immediateRender: false }, T.junta + tramo * .1);

      // «Servicios» espera justo debajo del hero mientras REMM está quieto y luego sube hasta su
      // sitio (al terminar el tramo vuelve a su posición normal exacta): así la persiana que sube
      // descubre primero la foto del elevador, en cualquier alto de pantalla.
      if (servicios) {
        tl.fromTo(servicios, { y: 0 }, { y: function () { return T.persiana * largo(); }, duration: T.persiana }, 0);
        tl.to(servicios, { y: 0, duration: 1 - T.persiana }, T.persiana);
      }

      // La persiana del hero sube y deja ver la foto del elevador por debajo
      tl.fromTo(persiana, { k: 0 }, { k: 1, duration: 1 - T.persiana, ease: "sine.inOut", onUpdate: function () { pintarPersiana(persiana.k); } }, T.persiana);

      // Coche: sale del taller marcha atrás por la derecha (capa propia: [data-coche-salida]).
      // Se pinta en alCambiar() a partir del progreso del viaje (mismo scrub que REMM): así es
      // siempre reversible y exacto al recalcular. Nunca va hacia la izquierda ni pasa por
      // delante de REMM; la imagen está 40 px más allá del borde y la caja recorta.
      var fuera = 0;
      function medirCoche() { fuera = coche ? coche.offsetWidth * .96 + 40 : 0; }
      medirCoche();
      addEventListener("resize", medirCoche);

      // Encaje: REMM y el logo coinciden píxel a píxel; fundido corto entre los dos
      tl.fromTo(remm, { autoAlpha: 1 }, { autoAlpha: 0, duration: .06, immediateRender: false }, T.llega + .01);
      tl.fromTo(logo, { "--logo-o": 0 }, { "--logo-o": 1, duration: .06, immediateRender: false }, T.llega + .01);
      tl.to({}, { duration: 1 - (T.llega + .07) });   // relleno hasta el 100 %

      function tramo01(p, a, b) { return Math.min(1, Math.max(0, (p - a) / (b - a))); }
      function senoIO(t) { return -(Math.cos(Math.PI * t) - 1) / 2; }
      function senoIn(t) { return 1 - Math.cos(t * Math.PI / 2); }
      function senoOut(t) { return Math.sin(t * Math.PI / 2); }
      function pintarCoche(p) {
        if (!coche || !cocheSalida) return;
        var x, y = 0, giro = 0, op, ref, amp = 0, faro = 0, haz = .6;
        if (escritorio) {
          faro = senoIO(tramo01(p, 0, .15));                      // 0-15 %: el faro se enciende
          ref = amp = 1 - senoOut(tramo01(p, 0, .15));            // reflejo y suspensión se apagan
          var arranca = senoIO(tramo01(p, .15, .30));             // 15-30 %: el morro baja
          giro = -.5 * arranca; y = arranca;
          var t = tramo01(p, .30, .85); x = fuera * t * t;        // 30-85 %: despacio y luego más rápido
          op = 1 - senoIn(tramo01(p, .60, .90));                  // 60-90 %: se desvanece
          // el haz roza REMM un instante al arrancar y se apaga el último
          haz = .6 + .4 * senoOut(tramo01(p, .30, .40)) - .4 * senoIO(tramo01(p, .40, .55));
          haz *= 1 - senoIn(tramo01(p, .80, .94));
        } else {
          ref = 1 - tramo01(p, 0, .1);
          x = 56 * Math.pow(tramo01(p, .05, .5), 1.5);            // móvil: corto a la derecha
          op = 1 - senoIn(tramo01(p, .12, .47));
          amp = 1;
        }
        if (p < .0005) p = 0;
        cocheSalida.style.transform = p > 0 ? "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0) rotate(" + giro.toFixed(3) + "deg)" : "";
        cocheSalida.style.opacity = p > 0 ? op.toFixed(3) : "";
        coche.style.setProperty("--ref", ref.toFixed(3));
        coche.style.setProperty("--amp", (escritorio ? amp : 1).toFixed(3));
        hero.style.setProperty("--faro-s", faro.toFixed(3));
        if (faroHaz) {
          faroHaz.style.setProperty("--haz", haz.toFixed(3));
          faroHaz.style.transform = escritorio && x ? "translate3d(" + x.toFixed(2) + "px,0,0)" : "";
        }
        // reflejo y suspensión: en marcha arriba del todo; quietos (ya apagados) durante el recorrido
        coche.classList.toggle("coche--quieto", p > (escritorio ? .16 : .11));
      }

      var anterior = -1;
      function alCambiar(p, deGolpe) {
        if (deGolpe) medirCoche();   // al recalcular (fuentes, tamaño) se vuelve a medir el coche
        Viaje.p = p;
        Viaje.activo = p > 0 && p < 1;
        // la lámpara baja en el primer tramo (escritorio); luego la luz se queda quieta
        if (escritorio && p <= T.junta + .02) Luz.viaje(Math.min(p / T.junta, 1));
        if (p === 0 && anterior !== 0) Luz.despertar();
        cabecera.classList.toggle("solida", p >= .97);
        pintarCoche(p);
        anterior = p;
      }

      // Si se carga la página a mitad o entrando por un enlace, el logo aparece ya colocado:
      // se salta el retardo del scrub y se pinta el estado final de golpe.
      function colocar() {
        var st = tl.scrollTrigger;
        if (!st || st.progress <= 0) return;
        var tw = st.getTween && st.getTween();
        if (tw) tw.progress(1);
        tl.progress(st.progress);
      }
      requestAnimationFrame(colocar);
      addEventListener("hashchange", colocar);

      return function () {
        removeEventListener("hashchange", colocar);
        removeEventListener("resize", medirCoche);
        if (coche) { coche.classList.remove("coche--quieto"); coche.style.removeProperty("--amp"); coche.style.removeProperty("--ref"); }
        if (cocheSalida) { cocheSalida.style.transform = ""; cocheSalida.style.opacity = ""; }
        if (faroHaz) { faroHaz.style.transform = ""; faroHaz.style.removeProperty("--haz"); }
        hero.style.removeProperty("--faro-s");
        pintarPersiana(0);
        hero.style.removeProperty("--corte");
      };
    });

    // Entrada por un enlace a una sección (#taller…): al recalcular ScrollTrigger el navegador
    // puede perder el salto al ancla. Se coloca la sección sin animación y el logo, ya en su sitio.
    function irAlAncla() {
      var id = decodeURIComponent((location.hash || "").slice(1));
      var destino = id && id !== "inicio" ? document.getElementById(id) : null;
      if (!destino) return;
      ScrollTrigger.refresh();
      var y = destino.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(destino).scrollMarginTop) || 0);
      document.documentElement.style.scrollBehavior = "auto";
      scrollTo(0, Math.max(0, y));
      document.documentElement.style.scrollBehavior = "";
      ScrollTrigger.update();
      dispatchEvent(new HashChangeEvent("hashchange"));   // colocar(): salta el scrub
    }
    if (location.hash) {
      if (document.readyState === "complete") requestAnimationFrame(irAlAncla);
      else addEventListener("load", function () { requestAnimationFrame(irAlAncla); });
    }

    // al terminar de cargar las fuentes cambian las medidas: se vuelve a medir
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    addEventListener("orientationchange", function () { setTimeout(function () { ScrollTrigger.refresh(); }, 250); });
  }

  /* -------------------------------------------------------------
     3. Luz sobre REMM: el cursor es una fuente de luz.
        Claro: mueve la sombra y el brillo del canto.
        Oscuro: además ilumina las letras de cerca, como una lámpara.
        Táctil: la luz se mueve sola, despacio (no con movimiento reducido).
     ------------------------------------------------------------- */
  var Luz = (function () {
    var remm, sombras, cantos, brillos, foco;
    var CENTROS = [194, 541, 984, 1552], CENTRO_Y = 344, ANCHO_VB = 1843;
    var objetivo = null, actual = null, visible = true, auto = false, inicio = 0, iniciado = false;

    function init() {
      remm = $("[data-remm]");
      if (!remm) return;
      sombras = $$("[data-sombra]", remm);
      cantos = $$("[data-canto]", remm);
      brillos = $$("[data-brillo]", remm);
      foco = $("[data-foco]", remm);
      auto = !punteroFino && !reducido;
      iniciado = true;
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (es) {
          visible = es[0].isIntersecting;
          if (visible) despertar();
        }, { threshold: 0 }).observe($("[data-remm-hueco]") || remm);
      }
      addEventListener("resize", despertar);
      despertar();
    }

    function luzPorDefecto(r) {
      return { x: r.left + r.width * .28, y: r.top - r.height * 1.1 };
    }

    function ponerObjetivo(x, y) { objetivo = { x: x, y: y }; despertar(); }

    function tarea(ahora) {
      if (!iniciado || !visible) return false;
      if (Viaje.activo) return false;   // durante el viaje manda Luz.viaje; al volver arriba se despierta
      var r = remm.getBoundingClientRect();
      if (!r.width) return false;
      if (auto) {
        var s = (ahora - inicio) / 1000;
        objetivo = {
          x: r.left + r.width * (.5 + .42 * Math.cos(s * .32)),
          y: r.top - r.height * (.55 + .35 * Math.sin(s * .21))
        };
      } else if (!objetivo) {
        objetivo = luzPorDefecto(r);
      }
      if (!actual) actual = { x: objetivo.x, y: objetivo.y };
      actual.x += (objetivo.x - actual.x) * .12;
      actual.y += (objetivo.y - actual.y) * .12;
      pintar(r, actual.x, actual.y);
      var quieto = Math.abs(objetivo.x - actual.x) < .4 && Math.abs(objetivo.y - actual.y) < .4;
      return auto || !quieto;
    }

    function pintar(r, lx, ly) {
      var esc = r.width / ANCHO_VB;
      var oscuro = temaActual() === "oscuro";
      var h = r.height;
      for (var i = 0; i < 4; i++) {
        var cx = r.left + CENTROS[i] * esc, cy = r.top + CENTRO_Y * esc;
        var vx = cx - lx, vy = cy - ly;
        var d = Math.hypot(vx, vy) || 1;
        var ux = vx / d, uy = vy / d;
        // sombra: se aleja de la luz; más larga cuanto más lejos está la luz
        var largo = h * mezclar(.035, .1, limitar(d / (r.width * .9), 0, 1)) * (oscuro ? 1.25 : 1);
        if (sombras[i]) {
          sombras[i].style.setProperty("--sx", (ux * largo).toFixed(1) + "px");
          sombras[i].style.setProperty("--sy", (uy * largo + h * .02).toFixed(1) + "px");
        }
        // canto y brillo: la cara que mira a la luz se aclara
        var x1 = (.5 - ux * .5).toFixed(3), y1 = (.5 - uy * .5).toFixed(3);
        var x2 = (.5 + ux * .5).toFixed(3), y2 = (.5 + uy * .5).toFixed(3);
        [cantos[i], brillos[i]].forEach(function (g) {
          if (!g) return;
          g.setAttribute("x1", x1); g.setAttribute("y1", y1);
          g.setAttribute("x2", x2); g.setAttribute("y2", y2);
        });
      }
      if (foco && oscuro) {
        foco.setAttribute("cx", ((lx - r.left) / esc).toFixed(0));
        foco.setAttribute("cy", ((ly - r.top) / esc).toFixed(0));
        foco.setAttribute("r", (auto ? 760 : 560).toString());
      }
    }

    // Viaje, primer tramo: la lámpara baja hacia las letras (q de 0 a 1)
    var base = null;
    function viaje(q) {
      if (!iniciado) return;
      var r = remm.getBoundingClientRect();
      if (!r.width) return;
      if (q <= 0) { base = null; return; }
      if (!base) base = actual ? { x: actual.x, y: actual.y } : luzPorDefecto(r);
      var lx = mezclar(base.x, r.left + r.width * .5, q);
      var ly = mezclar(base.y, r.top - r.height * .4, q);
      actual = { x: lx, y: ly };
      objetivo = punteroFino ? objetivo : null;
      pintar(r, lx, ly);
    }

    function despertar() {
      if (!iniciado) return;
      if (auto && !inicio) inicio = performance.now();
      Bucle.add(tarea);
    }

    return { init: init, ponerObjetivo: ponerObjetivo, despertar: despertar, viaje: viaje };
  })();

  /* -------------------------------------------------------------
     4. Cursor propio: punto y anillo finos en capri.
        Crece en enlaces, dice "Ver" en las fotos y se encaja en los botones.
        Desaparece en campos de texto. Al hacer clic suelta chispas.
     ------------------------------------------------------------- */
  function initCursor() {
    if (!punteroFino) return;
    var cursor = $("[data-cursor]"), anillo = $("[data-anillo]"), punto = $("[data-punto]");
    var lampara = $("[data-lampara]");
    if (!cursor || !anillo || !punto) return;

    var m = { x: -100, y: -100 }, a = { x: -100, y: -100, w: 34, h: 34, r: 17 };
    var lamp = { x: -1000, y: -1000 };
    var estado = "", objetivoBoton = null, listo = false;
    var chispas = [], reserva = [];

    function tarea() {
      var w = 34, h = 34, r = 17, tx = m.x, ty = m.y;
      if (estado === "enlace") { w = h = 54; r = 27; }
      else if (estado === "ver") { w = h = 76; r = 38; }
      else if (estado === "boton" && objetivoBoton) {
        var b = objetivoBoton.getBoundingClientRect();
        var radio = parseFloat(getComputedStyle(objetivoBoton).borderTopLeftRadius) || 0;
        w = b.width + 10; h = b.height + 10;
        r = Math.min(radio + 5, h / 2);
        tx = b.left + b.width / 2 + (m.x - (b.left + b.width / 2)) * .1;
        ty = b.top + b.height / 2 + (m.y - (b.top + b.height / 2)) * .1;
      }
      a.x += (tx - a.x) * .22; a.y += (ty - a.y) * .22;
      a.w += (w - a.w) * .25; a.h += (h - a.h) * .25; a.r += (r - a.r) * .25;
      anillo.style.width = a.w.toFixed(1) + "px";
      anillo.style.height = a.h.toFixed(1) + "px";
      anillo.style.borderRadius = a.r.toFixed(1) + "px";
      anillo.style.transform = "translate3d(" + (a.x - a.w / 2).toFixed(1) + "px," + (a.y - a.h / 2).toFixed(1) + "px,0)";
      punto.style.transform = "translate3d(" + m.x + "px," + m.y + "px,0)";

      var oscuro = lampara && temaActual() === "oscuro";
      if (oscuro) {
        lamp.x += (m.x - lamp.x) * .14; lamp.y += (m.y - lamp.y) * .14;
        lampara.style.transform = "translate3d(" + lamp.x.toFixed(1) + "px," + lamp.y.toFixed(1) + "px,0)";
      }

      for (var i = chispas.length - 1; i >= 0; i--) {
        var c = chispas[i];
        c.edad += 16;
        c.vy += .12; c.x += c.vx; c.y += c.vy;
        var vida = 1 - c.edad / c.dura;
        if (vida <= 0) { c.el.style.opacity = "0"; reserva.push(c.el); chispas.splice(i, 1); continue; }
        c.el.style.opacity = vida.toFixed(2);
        c.el.style.transform = "translate3d(" + c.x.toFixed(1) + "px," + c.y.toFixed(1) + "px,0) rotate(" + (Math.atan2(c.vy, c.vx) * 57.3 + 90).toFixed(0) + "deg)";
      }
      var quieto = Math.abs(tx - a.x) < .3 && Math.abs(ty - a.y) < .3 && Math.abs(w - a.w) < .3 && Math.abs(h - a.h) < .3;
      var lampQuieta = !oscuro || (Math.abs(m.x - lamp.x) < .3 && Math.abs(m.y - lamp.y) < .3);
      return !(quieto && lampQuieta && !chispas.length) || estado === "boton";
    }

    addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      m.x = e.clientX; m.y = e.clientY;
      if (!listo) {
        listo = true;
        a.x = lamp.x = m.x; a.y = lamp.y = m.y;
        cursor.classList.add("listo");
        if (lampara) lampara.classList.add("activa");
      }
      Luz.ponerObjetivo(m.x, m.y);
      Bucle.add(tarea);
    }, { passive: true });

    document.addEventListener("mouseover", function (e) {
      var el = e.target;
      if (!(el instanceof Element)) return;
      objetivoBoton = null;
      if (el.closest("input:not([type=radio]):not([type=checkbox]), textarea, select, [contenteditable]")) { estado = "campo"; cursor.classList.add("escondido"); }
      else {
        cursor.classList.remove("escondido");
        if (el.closest("[data-ver]")) estado = "ver";
        else if ((objetivoBoton = el.closest(".btn, .barra-movil__btn, .interruptor, .chip > span, .hamburguesa"))) estado = "boton";
        else if (el.closest("a, button, summary, label")) estado = "enlace";
        else estado = "";
        if (el.closest(".chip") && !objetivoBoton) { objetivoBoton = $(".chip > span", el.closest(".chip")); estado = "boton"; }
      }
      cursor.classList.toggle("ver", estado === "ver");
      cursor.classList.toggle("boton", estado === "boton");
      Bucle.add(tarea);
    });
    document.addEventListener("mouseout", function (e) {
      if (!e.relatedTarget) { cursor.classList.add("escondido"); if (lampara) lampara.classList.remove("activa"); }
    });
    document.addEventListener("mouseover", function () {
      if (estado !== "campo") cursor.classList.remove("escondido");
      if (lampara && listo) lampara.classList.add("activa");
    }, { once: false, passive: true });

    addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || reducido) return;
      var n = 6 + Math.round(Math.random() * 2);
      for (var i = 0; i < n; i++) {
        var el = reserva.pop();
        if (!el) { el = document.createElement("span"); el.className = "chispa"; cursor.appendChild(el); }
        var ang = Math.random() * Math.PI * 2, vel = 1.6 + Math.random() * 2.2;
        chispas.push({ el: el, x: e.clientX, y: e.clientY, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel - 1.2, edad: 0, dura: 380 + Math.random() * 220 });
      }
      Bucle.add(tarea);
    });
  }

  /* -------------------------------------------------------------
     5. Botones: el color entra desde el punto por el que llega el cursor.
        Atracción magnética ligera solo en "Pedir cita".
     ------------------------------------------------------------- */
  function initBotones() {
    if (!punteroFino) return;
    function punto(b, e) {
      var r = b.getBoundingClientRect();
      b.style.setProperty("--bx", (e.clientX - r.left) + "px");
      b.style.setProperty("--by", (e.clientY - r.top) + "px");
      b.style.setProperty("--bd", (Math.max(r.width, r.height) * 2.4) + "px");
    }
    $$(".btn").forEach(function (b) {
      b.addEventListener("mouseover", function (e) { if (!b.contains(e.relatedTarget)) punto(b, e); });
      b.addEventListener("mouseout", function (e) { if (!b.contains(e.relatedTarget)) punto(b, e); });
    });
    $$(".btn--iman").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * .2;
        var dy = (e.clientY - (r.top + r.height / 2)) * .3;
        b.style.transform = "translate(" + limitar(dx, -8, 8).toFixed(1) + "px," + limitar(dy, -6, 6).toFixed(1) + "px)";
      });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }

  /* -------------------------------------------------------------
     6. Horario: "Abierto ahora / Cerrado ahora" en hora de Madrid
     ------------------------------------------------------------- */
  function ahoraMadrid() {
    var f = new Intl.DateTimeFormat("en-GB", {
      timeZone: DATOS.zonaHoraria || "Europe/Madrid",
      weekday: "short", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).formatToParts(new Date());
    var o = {};
    f.forEach(function (p) { o[p.type] = p.value; });
    var dias = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { dia: dias[o.weekday], min: (+o.hour % 24) * 60 + (+o.minute), y: +o.year, m: +o.month, d: +o.day };
  }
  function aMin(hhmm) { var p = hhmm.split(":"); return +p[0] * 60 + (+p[1]); }
  function hora(hhmm) { return hhmm.replace(/^0/, ""); }

  function calcularEstado() {
    var h = DATOS.horario || {};
    var n = ahoraMadrid();
    var tramos = h[n.dia] || [];
    for (var i = 0; i < tramos.length; i++) {
      if (n.min >= aMin(tramos[i][0]) && n.min < aMin(tramos[i][1])) {
        return { abierto: true, texto: t("js.abierto"), sub: t("js.hasta", { h: hora(tramos[i][1]) }) };
      }
    }
    for (var j = 0; j < tramos.length; j++) {
      if (n.min < aMin(tramos[j][0])) return { abierto: false, texto: t("js.cerrado"), sub: t("js.abreHoy", { h: hora(tramos[j][0]) }) };
    }
    for (var k = 1; k <= 7; k++) {
      var d = (n.dia + k) % 7;
      if ((h[d] || []).length) {
        var hh = hora(h[d][0][0]);
        var sub = k === 1 ? t("js.abreManana", { h: hh }) : t("js.abreDia", { dia: (t("js.diasLargos") || [])[d], h: hh });
        return { abierto: false, texto: t("js.cerrado"), sub: sub };
      }
    }
    return { abierto: false, texto: t("js.cerrado"), sub: "" };
  }

  function initEstado() {
    var el = $("[data-estado]"), txt = $("[data-estado-texto]");
    if (!el || !txt || !DATOS.horario) return;
    function pintar() {
      var e = calcularEstado();
      txt.innerHTML = "";
      txt.appendChild(document.createTextNode(e.texto));
      if (e.sub) {
        var s = document.createElement("span");
        s.className = "estado__sub";
        s.textContent = " · " + e.sub;
        txt.appendChild(s);
      }
      el.classList.toggle("abierto", e.abierto);
      el.hidden = false;
    }
    pintar();
    setInterval(function () { if (!document.hidden) pintar(); }, 60000);

    var hoy = ahoraMadrid().dia;
    var fila = $('[data-horario] tr[data-dia="' + hoy + '"]');
    if (fila) {
      fila.classList.add("hoy");
      var th = $("th", fila);
      var marca = document.createElement("span");
      marca.className = "horario__hoy";
      marca.textContent = t("js.hoy");
      th.appendChild(marca);
    }
  }

  /* -------------------------------------------------------------
     7. Servicios: al pasar se ve la foto/dibujo y la frase;
        en móvil se despliega al tocar.
     ------------------------------------------------------------- */
  /* Deja anotado en el formulario de cita un motivo y, si hace falta, una nota */
  function prepararCita(motivo, nota) {
    var form = $("[data-form]");
    if (!form) return;
    var r = motivo && form.querySelector('input[name="motivo"][value="' + motivo + '"]');
    if (r) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); }
    var d = form.querySelector('textarea[name="detalle"]');
    if (d && nota && d.value.indexOf(nota) === -1) d.value = d.value ? nota + " " + d.value : nota;
  }

  function initServicios() {
    var lista = $("[data-servicios]");
    if (!lista) return;
    var filas = $$("[data-servicio]", lista);
    var flot = $("[data-flotante]");
    var usar = !!flot && punteroFino && !reducido;
    // fuera de la sección: la sección se mueve con transform durante el viaje y
    // un position: fixed dentro de un elemento transformado deja de ir con la pantalla
    if (flot) document.body.appendChild(flot);
    var actual = null, x = 0, y = 0, tx = 0, ty = 0, giro = 0, corriendo = false, visible = false;

    function ocultar() { visible = false; if (flot) flot.classList.remove("visible"); }

    filas.forEach(function (li) {
      var b = $(".servicio__boton", li);
      if (!b) return;
      b.setAttribute("aria-expanded", "false");
      b.addEventListener("click", function () {
        var abrir = !li.classList.contains("abierto");
        li.classList.toggle("abierto", abrir);
        b.setAttribute("aria-expanded", abrir ? "true" : "false");
        if (abrir) ocultar();
      });
      var enlace = $("[data-cita-motivo]", li);
      if (enlace) enlace.addEventListener("click", function () { prepararCita(enlace.getAttribute("data-cita-motivo")); });
    });

    // Banda capri: entra por el lado más cercano al cursor y sale por donde se va
    function lado(li, e) {
      var r = $(".servicio__cabeza", li).getBoundingClientRect();
      var d = [["arriba", e.clientY - r.top], ["abajo", r.bottom - e.clientY], ["izq", (e.clientX - r.left) * .25], ["der", (r.right - e.clientX) * .25]];
      d.sort(function (p, q) { return p[1] - q[1]; });
      return d[0][0];
    }
    filas.forEach(function (li) {
      var cab = $(".servicio__cabeza", li);
      var b = $(".servicio__boton", li);
      cab.addEventListener("pointerenter", function (e) {
        if (e.pointerType !== "mouse") return;
        li.setAttribute("data-lado", lado(li, e));
        requestAnimationFrame(function () { li.classList.add("activa"); });
        mostrar(li);
      });
      cab.addEventListener("pointerleave", function (e) {
        if (e.pointerType !== "mouse") return;
        li.setAttribute("data-lado", lado(li, e));
        li.classList.remove("activa");
      });
      b.addEventListener("focus", function () {
        if (b.matches(":focus-visible")) { li.setAttribute("data-lado", "izq"); li.classList.add("activa"); }
      });
      b.addEventListener("blur", function () { li.classList.remove("activa"); });
    });

    // Foto que sigue al cursor con una ligera inclinación. Nunca tapa el nombre de la fila activa.
    function mostrar(li) {
      if (!usar) return;
      if (li.classList.contains("abierto")) { ocultar(); return; }
      if (actual !== li) {
        var pic = $(".servicio__media picture", li);
        flot.innerHTML = "";
        if (pic) {
          var c = pic.cloneNode(true);
          $$("source, img", c).forEach(function (n) { n.setAttribute("sizes", "290px"); });
          var im = $("img", c);
          im.setAttribute("loading", "eager");
          im.setAttribute("alt", "");
          flot.appendChild(c);
        }
        actual = li;
      }
      visible = true;
      flot.classList.add("visible");
      if (!corriendo) { corriendo = true; requestAnimationFrame(paso); }
    }
    function paso() {
      var ox = x;
      x += (tx - x) * .16;
      y += (ty - y) * .16;
      giro += (Math.max(-7, Math.min(7, (x - ox) * .5)) - giro) * .12;
      flot.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" + giro.toFixed(2) + "deg)";
      if (visible || Math.abs(tx - x) > .5) requestAnimationFrame(paso);
      else corriendo = false;
    }
    if (usar) {
      lista.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse" || !actual) return;
        var w = flot.offsetWidth, h = flot.offsetHeight;
        var nombre = $(".servicio__boton > span", actual).getBoundingClientRect();
        var px = Math.max(e.clientX + 36, nombre.right + 28);   // siempre a la derecha del nombre
        if (px + w > innerWidth - 12) px = innerWidth - 12 - w;
        if (px < nombre.right + 8) {                              // no cabe: por encima de la fila
          tx = e.clientX - w / 2;
          ty = actual.getBoundingClientRect().top - h - 12;
        } else {
          tx = px;
          ty = e.clientY - h / 2;
        }
        if (!visible || !flot.style.transform) { x = tx; y = ty; }
      });
      lista.addEventListener("pointerleave", ocultar);
      addEventListener("scroll", function () { if (visible && !lista.matches(":hover")) ocultar(); }, { passive: true });
    }
  }

  /* -------------------------------------------------------------
     8. Títulos que entran por líneas y fotos que se descubren
     ------------------------------------------------------------- */
  function enPantalla(el) {
    var r = el.getBoundingClientRect();
    return r.top < innerHeight && r.bottom > 0;
  }

  function partirLineas(el) {
    var original = el.innerHTML;
    var texto = el.textContent.trim().replace(/\s+/g, " ");
    var palabras = texto.split(" ");
    el.innerHTML = palabras.map(function (p) { return '<span class="pal">' + p.replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }) + "</span>"; }).join(" ");
    var lineas = [], ultima = null;
    $$(".pal", el).forEach(function (s) {
      var top = s.offsetTop;
      if (ultima === null || Math.abs(top - ultima) > 4) { lineas.push([]); ultima = top; }
      lineas[lineas.length - 1].push(s.textContent);
    });
    el.innerHTML = lineas.map(function (l, i) {
      return '<span class="linea"><span class="linea__in" style="--n:' + i + '">' + l.join(" ") + "</span></span>";
    }).join("");
    el.setAttribute("data-original", original);
    el.classList.add("lineas-partidas");
  }

  function initLineas() {
    var titulos = $$("[data-lineas]").filter(function (el) { return !enPantalla(el); });
    if (!titulos.length || !("IntersectionObserver" in window)) return;
    titulos.forEach(partirLineas);
    function mostrar(el) {
      if (el.classList.contains("lineas-visibles")) return;
      el.classList.add("lineas-visibles");
      // al terminar, se devuelve el texto original para que nunca se rompa al cambiar el ancho
      setTimeout(function () {
        el.innerHTML = el.getAttribute("data-original");
        el.classList.remove("lineas-partidas");
      }, 1500);
    }
    var io = new IntersectionObserver(function (es) {
      // también se muestran los que un scroll rápido ha dejado ya por encima de la pantalla
      es.forEach(function (e) { if (e.isIntersecting || e.boundingClientRect.top < 0) { mostrar(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.01, rootMargin: "0px 0px -6% 0px" });
    titulos.forEach(function (el) { io.observe(el); });
    addEventListener("resize", function () {   // si cambia el ancho antes de verse, se muestran ya
      titulos.forEach(function (el) { if (!el.classList.contains("lineas-visibles")) { mostrar(el); io.unobserve(el); } });
    }, { once: true });
    setTimeout(function () {   // red de seguridad
      titulos.forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight) mostrar(el); });
    }, 6000);
  }

  function initFotos() {
    var fotos = $$(".foto-revela");
    if (!fotos.length || !("IntersectionObserver" in window)) return;
    fotos.forEach(function (f) { if (enPantalla(f)) f.classList.add("revelada"); });
    html.classList.add("fotos-ok");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add("revelada"); io.unobserve(e.target); } });
    }, { threshold: 0.01, rootMargin: "0px 0px -4% 0px" });
    fotos.forEach(function (f) { if (!f.classList.contains("revelada")) io.observe(f); });
    setTimeout(function () {
      fotos.forEach(function (f) { if (f.getBoundingClientRect().top < innerHeight) f.classList.add("revelada"); });
    }, 6000);
  }

  /* -------------------------------------------------------------
     9. Persianas: la sección se levanta como una persiana de taller
        y deja ver la siguiente (ligado al scroll). Hero, cita y dónde estamos.
     ------------------------------------------------------------- */
  function initPersianas() {
    if (reducido || !window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    $$("[data-tras-persiana]").forEach(function (sec) {
      gsap.fromTo(sec,
        { y: function () { return -Math.min(innerHeight * .42, sec.offsetHeight * .45); } },
        {
          y: 0, ease: "none",
          scrollTrigger: { trigger: sec, start: "top bottom", end: "top top", scrub: true, invalidateOnRefresh: true }
        });
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }

  /* -------------------------------------------------------------
     10. Mapa: se carga solo al pulsar
     ------------------------------------------------------------- */
  function initMapa() {
    var caja = $("[data-mapa]"), boton = $("[data-mapa-boton]");
    if (!caja || !boton || !DATOS.mapa) return;
    boton.addEventListener("click", function () {
      var f = document.createElement("iframe");
      f.src = DATOS.mapa;
      f.title = t("js.mapaTitulo");
      f.loading = "lazy";
      f.referrerPolicy = "no-referrer-when-downgrade";
      f.setAttribute("allowfullscreen", "");
      caja.innerHTML = "";
      caja.appendChild(f);
      f.focus();
    });
  }

  /* -------------------------------------------------------------
     11. Visor de fotos ("Ver")
     ------------------------------------------------------------- */
  function initVisor() {
    var dialogo = $("[data-visor-dialogo]"), img = $("[data-visor-img]"), cerrar = $("[data-visor-cerrar]");
    if (!dialogo || typeof dialogo.showModal !== "function") return;
    $$("[data-ver]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var dentro = $("img", a);
        img.src = a.getAttribute("href");
        img.alt = dentro ? dentro.alt : "";
        img.width = +a.getAttribute("data-ver-ancho") || 0;
        img.height = +a.getAttribute("data-ver-alto") || 0;
        dialogo.showModal();
      });
    });
    cerrar.addEventListener("click", function () { dialogo.close(); });
    dialogo.addEventListener("click", function (e) { if (e.target === dialogo) dialogo.close(); });
  }

  /* -------------------------------------------------------------
     12. Pedir cita: una pregunta por pantalla
     ------------------------------------------------------------- */
  var LETRAS_MATRICULA = "BCDFGHJKLMNPRSTVWXYZ";
  var RE_MATRICULA = [
    new RegExp("^\\d{4}[" + LETRAS_MATRICULA + "]{3}$"),        // actual: 1234 BCD
    /^[A-Z]{1,2}\d{4}[A-Z]{1,2}$/,                                // provincial: B 1234 XY, GI 1234 A
    /^[A-Z]{1,2}\d{1,6}$/,                                        // provincial antigua: M 123456
    new RegExp("^H\\d{4}[" + LETRAS_MATRICULA + "]{3}$")         // histórico: H 1234 BCD
  ];
  var ALARMA_TEXTO = /humo|sobrecalent|se calienta|calentado|temperatura|no frena|sin frenos|frenos? fallan?|pedal (se hunde|al fondo|va al fondo)|testigo rojo|luz roja/i;

  function limpiarMatricula(v) { return v.toUpperCase().replace(/[\s\-.]/g, ""); }
  function limpiarMovil(v) { return v.replace(/[\s\-.()]/g, "").replace(/^(\+34|0034)/, ""); }

  function initFormulario() {
    var caja = $("[data-formulario]"), form = $("[data-form]");
    if (!caja || !form) return;
    var pasos = $$("[data-paso]", form);
    var visor = $("[data-visor]", form);
    var progreso = $("[data-progreso]", caja), progTexto = $("[data-progreso-texto]", caja), progBarra = $("[data-progreso-barra]", caja);
    var bAtras = $("[data-atras]", form), bSeguir = $("[data-siguiente]", form), bEnviar = $("[data-enviar]", form);
    var nav = $("[data-navegacion]", form);
    var alarma = $("[data-alarma]", form), fallo = $("[data-fallo]", form);
    var TOTAL = 4, actual = 1, enviando = false;
    var textoEnviar = bEnviar ? bEnviar.textContent : "";

    // Días: los próximos días con horario (preferencia; el taller confirma)
    montarDias();

    if (progreso) progreso.hidden = false;
    mostrar(1, 0, true);

    function paso(n) { return form.querySelector('[data-paso="' + n + '"]'); }

    function montarDias() {
      var cont = $("[data-dias]", form);
      if (!cont || $(".dia", cont)) return;
      var hoy = ahoraMadrid();
      var base = Date.UTC(hoy.y, hoy.m - 1, hoy.d, 12);
      var largos = t("js.diasLargos") || [], cortos = t("js.diasCortos") || [], meses = t("js.meses") || [];
      var html2 = "", n = 0;
      for (var k = 1; n < (DATOS.diasCita || 12) && k < 40; k++) {
        var f = new Date(base + k * 864e5);
        var dia = f.getUTCDay();
        if (!((DATOS.horario || {})[dia] || []).length) continue;
        n++;
        var iso = f.toISOString().slice(0, 10);
        var etiqueta = largos[dia] + " " + f.getUTCDate() + " " + meses[f.getUTCMonth()];
        html2 += '<label class="chip dia"><input type="radio" name="dia" value="' + iso + '" data-semana="' + dia + '" aria-label="' + etiqueta + '">' +
          '<span><span class="dia__semana">' + cortos[dia] + '</span><span class="dia__num">' + f.getUTCDate() + '</span><span class="dia__mes">' + meses[f.getUTCMonth()] + "</span></span></label>";
      }
      cont.insertAdjacentHTML("beforeend", html2);
      cont.setAttribute("aria-describedby", "err-dia");
    }

    function franjasSegunDia() {
      var sel = form.querySelector('input[name="dia"]:checked');
      var tarde = form.querySelector('input[name="franja"][value="tarde"]');
      var chipTarde = $("[data-franja-tarde]", form);
      var horasM = form.querySelector('[data-franja-horas="manana"]');
      var horario = DATOS.horario || {};
      var d = sel ? +sel.getAttribute("data-semana") : 1;
      var tr = horario[d] || [];
      if (horasM && tr[0]) horasM.textContent = hora(tr[0][0]) + "–" + hora(tr[0][1]);
      var sinTarde = tr.length < 2;
      if (tarde) {
        tarde.disabled = sinTarde;
        if (sinTarde) tarde.checked = false;
      }
      if (chipTarde) chipTarde.classList.toggle("desactivado", sinTarde);
      var nota = $("[data-nota-sabado]", form);
      if (sinTarde && !nota) {
        nota = document.createElement("p");
        nota.className = "form__nota";
        nota.setAttribute("data-nota-sabado", "");
        nota.textContent = t("js.sabado");
        $("[data-franjas]", form).insertAdjacentElement("afterend", nota);
      } else if (!sinTarde && nota) nota.remove();
    }

    function revisarAlarma() {
      var marcadas = $$('input[name="alarma"]:checked', form).length > 0;
      var texto = ($("#f-detalle") || {}).value || "";
      var hay = marcadas || ALARMA_TEXTO.test(texto);
      if (alarma) alarma.hidden = !hay;
    }

    function error(nombre, mensaje, campo) {
      var p = form.querySelector('[data-error="' + nombre + '"]');
      if (p) { p.textContent = mensaje || ""; p.hidden = !mensaje; }
      if (campo) {
        if (mensaje) campo.setAttribute("aria-invalid", "true");
        else campo.removeAttribute("aria-invalid");
      }
    }

    function validar(n) {
      var fallos = [];
      if (n === 1) {
        var ok = form.querySelector('input[name="motivo"]:checked');
        error("motivo", ok ? "" : t("js.err.motivo"));
        if (!ok) fallos.push(form.querySelector('input[name="motivo"]'));
      }
      if (n === 3) {
        var dia = form.querySelector('input[name="dia"]:checked');
        error("dia", dia ? "" : t("js.err.dia"));
        if (!dia) fallos.push(form.querySelector('input[name="dia"]'));
        var franja = form.querySelector('input[name="franja"]:checked');
        error("franja", franja ? "" : t("js.err.franja"));
        if (!franja) fallos.push(form.querySelector('input[name="franja"]:not(:disabled)'));
      }
      if (n === 4) {
        var nombre = $("#f-nombre"), movil = $("#f-movil"), mat = $("#f-matricula"), priv = form.querySelector('input[name="privacidad"]');
        var okNombre = nombre.value.trim().length >= 2;
        error("nombre", okNombre ? "" : t("js.err.nombre"), nombre);
        if (!okNombre) fallos.push(nombre);
        var okMovil = /^[67]\d{8}$/.test(limpiarMovil(movil.value));
        error("movil", okMovil ? "" : t("js.err.movil"), movil);
        if (!okMovil) fallos.push(movil);
        var m = limpiarMatricula(mat.value);
        var okMat = RE_MATRICULA.some(function (re) { return re.test(m); });
        error("matricula", okMat ? "" : t("js.err.matricula"), mat);
        if (!okMat) fallos.push(mat);
        error("privacidad", priv.checked ? "" : t("js.err.privacidad"), priv);
        if (!priv.checked) fallos.push(priv);
      }
      if (fallos.length && fallos[0]) fallos[0].focus();
      return !fallos.length;
    }

    function mostrar(n, dir, sinAnim) {
      pasos.forEach(function (p) {
        var es = +p.getAttribute("data-paso") === n;
        p.classList.toggle("activo", es);
        if (p.hasAttribute("hidden") && es) p.hidden = false;
      });
      actual = n;
      var fin = n > TOTAL;
      if (bAtras) bAtras.hidden = n <= 1 || fin;
      if (bSeguir) bSeguir.hidden = n >= TOTAL;
      if (bEnviar) bEnviar.hidden = n !== TOTAL;
      if (nav) nav.classList.toggle("oculta", fin);
      if (progreso) progreso.hidden = fin;
      if (progTexto && !fin) progTexto.textContent = t("js.paso", { n: n, t: TOTAL });
      if (progBarra) progBarra.style.width = (Math.min(n, TOTAL) / TOTAL * 100) + "%";
      if (n === 3) franjasSegunDia();
      var entrante = paso(n);
      if (!sinAnim && entrante && entrante.animate) {
        entrante.animate(
          [{ transform: "translateX(" + (dir * 44) + "px)", opacity: 0 }, { transform: "none", opacity: 1 }],
          { duration: 280, easing: CURVA }
        );
      }
      if (!sinAnim && entrante) {
        var titulo = $(".form__pregunta", entrante);
        if (titulo) titulo.focus({ preventScroll: true });
        var r = caja.getBoundingClientRect();
        if (r.top < 70 || r.top > innerHeight * .6) {
          scrollTo({ top: r.top + scrollY - (parseFloat(getComputedStyle(html).getPropertyValue("--cabecera-alto")) || 70) - 16, behavior: reducido ? "auto" : "smooth" });
        }
      }
    }

    function recogerDatos() {
      var motivo = form.querySelector('input[name="motivo"]:checked');
      var conducir = form.querySelector('input[name="conducir"]:checked');
      var dia = form.querySelector('input[name="dia"]:checked');
      var franja = form.querySelector('input[name="franja"]:checked');
      return {
        origen: "web-talleresremm",
        creada: new Date().toISOString(),
        motivo: motivo ? motivo.value : null,
        motivoTexto: motivo ? motivo.parentNode.textContent.trim() : null,
        detalle: ($("#f-detalle").value || "").trim() || null,
        alarmas: $$('input[name="alarma"]:checked', form).map(function (i) { return i.value; }),
        puedeConducir: conducir ? conducir.value : null,
        preferencia: { dia: dia ? dia.value : null, franja: franja ? franja.value : null },
        cliente: { nombre: $("#f-nombre").value.trim(), movil: "+34" + limpiarMovil($("#f-movil").value) },
        vehiculo: { matricula: limpiarMatricula($("#f-matricula").value), modelo: ($("#f-modelo").value || "").trim() || null },
        privacidadAceptada: form.querySelector('input[name="privacidad"]').checked,
        idioma: html.lang || "es"
      };
    }

    function pintarResumen(d) {
      var dl = $("[data-resumen]", form);
      if (!dl) return;
      var diaSel = form.querySelector('input[name="dia"]:checked');
      var cuando = (diaSel ? diaSel.getAttribute("aria-label") : "") + " " + (d.preferencia.franja === "tarde" ? t("js.tarde") : t("js.manana"));
      var filas = [
        [t("js.r.motivo"), d.motivoTexto],
        [t("js.r.cuando"), cuando.trim()],
        [t("js.r.nombre"), d.cliente.nombre],
        [t("js.r.movil"), $("#f-movil").value.trim()],
        [t("js.r.matricula"), d.vehiculo.matricula]
      ];
      if (d.vehiculo.modelo) filas.push([t("js.r.modelo"), d.vehiculo.modelo]);
      dl.innerHTML = "";
      filas.forEach(function (f) {
        var dt = document.createElement("dt"), dd = document.createElement("dd");
        dt.textContent = f[0]; dd.textContent = f[1] || "—";
        dl.appendChild(dt); dl.appendChild(dd);
      });
    }

    function enviar() {
      if (enviando || !validar(4)) return;
      var api = window.__REMM_ONNEX__;
      var datos = recogerDatos();
      enviando = true;
      if (fallo) fallo.hidden = true;
      bEnviar.classList.add("cargando");
      bEnviar.textContent = t("js.enviando");
      var promesa = api && api.crearOrden ? api.crearOrden(datos) : Promise.reject(new Error("Sin módulo de envío"));
      promesa.then(function (res) {
        enviando = false;
        bEnviar.classList.remove("cargando");
        bEnviar.textContent = textoEnviar;
        pintarResumen(datos);
        var demo = $("[data-demo]", form);
        if (demo) demo.hidden = !(res && res.demo);
        mostrar(TOTAL + 1, 1);
      }, function (e) {
        console.warn("[cita] envío fallido:", e && e.message);
        enviando = false;
        bEnviar.classList.remove("cargando");
        bEnviar.textContent = t("js.reintentar");
        if (fallo) { fallo.hidden = false; }
      });
    }

    if (bSeguir) bSeguir.addEventListener("click", function () { if (validar(actual)) mostrar(actual + 1, 1); });
    if (bAtras) bAtras.addEventListener("click", function () { mostrar(actual - 1, -1); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (actual < TOTAL) { if (validar(actual)) mostrar(actual + 1, 1); }
      else if (actual === TOTAL) enviar();
    });
    form.addEventListener("change", function (e) {
      var n = e.target.name;
      if (n === "motivo") error("motivo", "");
      if (n === "dia") { error("dia", ""); franjasSegunDia(); }
      if (n === "franja") error("franja", "");
      if (n === "alarma") revisarAlarma();
      if (n === "privacidad" && e.target.checked) error("privacidad", "", e.target);
    });
    form.addEventListener("input", function (e) {
      if (e.target.id === "f-detalle") revisarAlarma();
      if (e.target.getAttribute("aria-invalid") === "true") {
        var nombre = e.target.name;
        error(nombre, "", e.target);
      }
    });
    var otra = $("[data-otra]", form);
    if (otra) otra.addEventListener("click", function () {
      form.reset();
      if (alarma) alarma.hidden = true;
      if (fallo) fallo.hidden = true;
      bEnviar.textContent = textoEnviar;
      mostrar(1, -1);
    });
  }

  /* -------------------------------------------------------------
     D. ¿Se te ha encendido una luz? Al pulsar un testigo se enciende,
        la aguja marca la urgencia y cambia el texto. «Para ya» → Llamar
        ahora; el resto → Pedir cita con el testigo anotado.
     ------------------------------------------------------------- */
  function initTestigos() {
    var cuadro = $("[data-cuadro]");
    if (!cuadro) return;
    var botones = $$("[data-testigo]", cuadro);
    var aguja = $("[data-aguja]", cuadro);
    var pUrg = $("[data-pantalla-urgencia]", cuadro);
    var pNom = $("[data-pantalla-nombre]", cuadro);
    var pTxt = $("[data-pantalla-texto]", cuadro);
    var acc = $("[data-pantalla-accion]", cuadro);
    var llamar = $("[data-accion-llamar]", cuadro);
    var cita = $("[data-accion-cita]", cuadro);
    var GIRO = { pronto: 0, para: 58 };
    var actual = null;

    function texto(sel) { var el = $(sel); return el ? el.textContent.trim() : ""; }
    function encender(b) {
      var id = b.getAttribute("data-testigo");
      var urg = b.getAttribute("data-urgencia");
      var nombre = $(".testigo__nombre", b).textContent.trim();
      actual = b;
      botones.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
      cuadro.setAttribute("data-urgencia", urg);
      cuadro.setAttribute("data-color", b.getAttribute("data-color"));
      aguja.style.setProperty("--giro", GIRO[urg] + "deg");
      pUrg.textContent = texto('[data-urgencias] [data-u="' + urg + '"]');
      pNom.textContent = nombre;
      pTxt.textContent = texto('[data-testigos-textos] [data-para="' + id + '"] dd');
      acc.hidden = false;
      llamar.hidden = urg !== "para";
      cita.hidden = urg === "para";
    }
    botones.forEach(function (b, i) {
      b.addEventListener("click", function () { encender(b); });
      b.addEventListener("keydown", function (e) {        // flechas para moverse por el cuadro
        var k = e.key, n = null;
        if (k === "ArrowRight" || k === "ArrowDown") n = botones[(i + 1) % botones.length];
        if (k === "ArrowLeft" || k === "ArrowUp") n = botones[(i - 1 + botones.length) % botones.length];
        if (n) { e.preventDefault(); n.focus(); }
      });
    });
    cita.addEventListener("click", function () {
      if (!actual) return;
      var nota = texto('[data-urgencias] [data-u="nota"]') + " " + $(".testigo__nombre", actual).textContent.trim() + ".";
      prepararCita("testigo", nota);
    });
  }

  /* -------------------------------------------------------------
     E. Cómo trabajamos: la línea capri avanza con el scroll y cada
        paso se marca al llegar; si hay fotos reales, cambia la foto.
     ------------------------------------------------------------- */
  function initPasos() {
    var sec = $("[data-pasos]");
    if (!sec) return;
    var linea = $("[data-pasos-linea]", sec);
    var col = $(".pasos__columna", sec);
    var pasos = $$(".paso", sec);
    var fotos = $$("[data-paso-foto]", sec);
    var pendiente = false;
    function pintar() {
      pendiente = false;
      var r = col.getBoundingClientRect();
      var meta = innerHeight * .6;                       // la línea llega a la altura del 60 % de la pantalla
      var k = Math.max(0, Math.min(1, (meta - r.top) / r.height));
      if (reducido) k = 1;
      linea.style.setProperty("--avance", k.toFixed(4));
      var activo = 1;
      pasos.forEach(function (p, i) {
        var hecho = reducido || p.getBoundingClientRect().top + 28 <= meta;
        p.classList.toggle("hecho", hecho);
        if (hecho) activo = i + 1;
      });
      fotos.forEach(function (f) { f.classList.toggle("activa", +f.getAttribute("data-paso-foto") === activo); });
    }
    function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } }
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", pedir);
    pintar();
  }

  /* -------------------------------------------------------------
     F. Galería del taller: se arrastra con el ratón, avanza con los
        botones y con las flechas del teclado. En táctil, el scroll
        horizontal es el nativo: el vertical nunca se bloquea.
     ------------------------------------------------------------- */
  function initGaleria() {
    var gal = $("[data-galeria]");
    if (!gal) return;
    var pista = $("[data-galeria-pista]", gal);
    var items = $$(".galeria__item", pista);
    if (!items.length) { gal.hidden = true; return; }
    gal.hidden = false;
    var atras = $("[data-galeria-atras]", gal), sig = $("[data-galeria-sig]", gal);
    function paso() { return items[0].getBoundingClientRect().width + 16; }
    function mover(dir) { pista.scrollBy({ left: dir * paso(), behavior: reducido ? "auto" : "smooth" }); }
    function estado() {
      // si todas las fotos caben, no hay nada que deslizar: fuera flechas y foco de la pista
      var cabe = pista.scrollWidth <= pista.clientWidth + 4;
      gal.classList.toggle("galeria--cabe", cabe);
      if (cabe) pista.removeAttribute("tabindex"); else pista.setAttribute("tabindex", "0");
      atras.disabled = pista.scrollLeft < 4;
      sig.disabled = pista.scrollLeft > pista.scrollWidth - pista.clientWidth - 4;
    }
    atras.addEventListener("click", function () { mover(-1); });
    sig.addEventListener("click", function () { mover(1); });
    pista.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); mover(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); mover(-1); }
    });
    pista.addEventListener("scroll", estado, { passive: true });
    addEventListener("resize", estado);
    estado();
    // arrastre con ratón (el táctil usa el desplazamiento nativo)
    var x0 = 0, s0 = 0, arrastra = false, movido = false;
    pista.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      arrastra = true; movido = false; x0 = e.clientX; s0 = pista.scrollLeft;
    });
    addEventListener("pointermove", function (e) {
      if (!arrastra) return;
      var dx = e.clientX - x0;
      if (Math.abs(dx) > 4) { movido = true; pista.classList.add("arrastrando"); }
      if (movido) pista.scrollLeft = s0 - dx;
    });
    addEventListener("pointerup", function () {
      if (!arrastra) return;
      arrastra = false;
      if (movido) {
        pista.classList.remove("arrastrando");
        var i = Math.round(pista.scrollLeft / paso());
        pista.scrollTo({ left: i * paso(), behavior: reducido ? "auto" : "smooth" });
      }
    });
    pista.addEventListener("click", function (e) { if (movido) { e.preventDefault(); e.stopPropagation(); movido = false; } }, true);
    estado();
  }

  /* -------------------------------------------------------------
     G. Orden de trabajo: la hoja se rellena con servicio, día,
        franja y matrícula a medida que se contesta el formulario.
     ------------------------------------------------------------- */
  function initOrden() {
    var form = $("[data-form]"), orden = $("[data-orden]");
    if (!form || !orden) return;
    function poner(campo, valor) {
      var dd = $('[data-orden-campo="' + campo + '"]', orden);
      var v = valor || "—";
      if (dd.textContent === v) return;
      dd.textContent = v;
      dd.classList.remove("lleno");
      if (valor) { dd.offsetWidth; dd.classList.add("lleno"); }
    }
    function etiqueta(input) {
      if (!input) return "";
      if (input.getAttribute("aria-label")) return input.getAttribute("aria-label");
      var s = input.parentNode.querySelector("span");
      return s ? s.textContent.trim() : "";
    }
    function actualizar() {
      poner("motivo", etiqueta(form.querySelector('input[name="motivo"]:checked')));
      poner("dia", etiqueta(form.querySelector('input[name="dia"]:checked')));
      var fr = form.querySelector('input[name="franja"]:checked');
      poner("franja", fr ? fr.parentNode.querySelector("span > span").textContent.trim() : "");
      var m = $("#f-matricula");
      poner("matricula", m ? m.value.trim().toUpperCase().replace(/\s+/g, " ") : "");
    }
    form.addEventListener("input", actualizar);
    form.addEventListener("change", actualizar);
    form.addEventListener("reset", function () { setTimeout(actualizar, 0); });
    actualizar();
  }

  /* -------------------------------------------------------------
     Persiana de entrada: tapa la pantalla con REMM rotulado y sube
     con peso. Máximo 1,8 s desde que empieza a cargar la página, una
     vez por sesión; se salta con clic, tecla, rueda o toque.
     El contenido ya está debajo; si algo falla, el script del <head>
     la retira a los 3 s.
     ------------------------------------------------------------- */
  function initEntrada() {
    var el = $("[data-entrada]");
    if (!el || !html.classList.contains("con-entrada")) return;
    try { sessionStorage.setItem("remm-entrada", "1"); } catch (e) {}
    var subiendo = false, hecho = false;
    var eventos = ["pointerdown", "keydown", "wheel", "touchstart"];

    function fin() {
      if (hecho) return;
      hecho = true;
      html.classList.remove("con-entrada");
      el.classList.remove("sube");
      eventos.forEach(function (n) { removeEventListener(n, saltar, true); });
    }
    function subir(dur) {
      if (subiendo) return;
      subiendo = true;
      el.style.setProperty("--sube", dur + "ms");
      el.offsetHeight;                       // fija el punto de partida antes de la transición
      el.classList.add("sube");
      // REMM se levanta de la pared cuando la persiana ya ha descubierto casi todo
      setTimeout(function () { html.classList.remove("con-entrada"); }, dur * .55);
      setTimeout(fin, dur + 60);
    }
    function saltar() { if (!subiendo) subir(380); }   // si ya sube, termina en menos de 1,2 s
    // entrada por un enlace a una sección o recarga a mitad de página: sin persiana
    if (location.hash.length > 1 || scrollY > 10) { fin(); return; }
    eventos.forEach(function (n) { addEventListener(n, saltar, { capture: true, passive: true }); });
    var espera = Math.max(120, 520 - performance.now());       // un instante quieta, ya rotulada
    var dur = Math.max(600, Math.min(1150, 1800 - performance.now() - espera));
    setTimeout(function () { subir(dur); }, espera);
  }

  /* -------------------------------------------------------------
     Arranque
     ------------------------------------------------------------- */

  /* ---------- Scroll suave con GSAP (solo rueda del ratón en ordenador) ----------
     No sustituye el scroll del navegador: solo suaviza los golpes de rueda llevando
     window.scrollY con un tween corto. Teclado, barra, anclas y táctil siguen siendo nativos,
     y ScrollTrigger lee el scroll real, así que el viaje del REMM no cambia. */
  function initSuave() {
    if (!window.gsap || reducido || !punteroFino) return;
    var est = { y: scrollY }, puesto = scrollY, activo = false;
    var tw = null;
    function maximo() { return document.documentElement.scrollHeight - innerHeight; }
    function ir(y) {
      if (tw) tw.kill();
      activo = true;
      tw = gsap.to(est, {
        y: y, duration: 0.75, ease: "power3.out", overwrite: true,
        onUpdate: function () { puesto = Math.round(est.y); window.scrollTo({ top: puesto, behavior: "instant" }); },
        onComplete: function () { activo = false; }
      });
    }
    // ¿la rueda cae sobre algo que se desplaza por sí mismo? (menú, visor, listas con scroll propio)
    function desplazable(el, dy) {
      for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
        var cs = getComputedStyle(el);
        if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) {
          if ((dy < 0 && el.scrollTop > 0) || (dy > 0 && el.scrollTop < el.scrollHeight - el.clientHeight - 1)) return true;
        }
      }
      return false;
    }
    addEventListener("wheel", function (e) {
      if (e.ctrlKey || e.defaultPrevented) return;                     // zoom con pellizco / Ctrl
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;            // gesto horizontal (galería)
      if (getComputedStyle(document.documentElement).overflowY === "hidden" || getComputedStyle(document.body).overflowY === "hidden") return;
      if (desplazable(e.target, e.deltaY)) return;
      var d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      e.preventDefault();
      if (!activo) est.y = scrollY;
      var base = activo && tw ? tw.vars.y : scrollY;
      ir(Math.max(0, Math.min(maximo(), base + d)));
    }, { passive: false });
    // si el scroll cambia por otra vía (teclado, barra, anclas), se cede el control
    addEventListener("scroll", function () {
      if (activo && Math.abs(scrollY - puesto) > 3) { if (tw) tw.kill(); activo = false; }
    }, { passive: true });
  }

  /* ---------- Coche de la portada: faro, profundidad con el ratón y pausa ----------
     Todo lo demás (entrada, suspensión, reflejo, salida) es CSS. Si esto falla, el coche
     se queda como foto fija. */
  function initCoche() {
    var coche = $("[data-coche]"), hero = $(".hero");
    if (!coche || !hero) return;
    // Faro: al pasar a oscuro con el interruptor, destello suave (sin animación con movimiento reducido)
    var temaAntes = html.getAttribute("data-theme"), quitar = 0;
    new MutationObserver(function () {
      var t = html.getAttribute("data-theme");
      if (t === temaAntes) return;
      if (t === "oscuro" && !reducido) {
        hero.classList.remove("faro-enciende"); void hero.offsetWidth;
        hero.classList.add("faro-enciende");
        clearTimeout(quitar); quitar = setTimeout(function () { hero.classList.remove("faro-enciende"); }, 1300);
      } else hero.classList.remove("faro-enciende");
      temaAntes = t;
    }).observe(html, { attributes: true, attributeFilter: ["data-theme"] });
    // Pausa cuando el inicio no se ve o la pestaña está oculta
    var visible = true;
    function pausa() { coche.classList.toggle("coche--pausa", !visible || document.hidden); }
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; pausa(); }).observe(hero);
    document.addEventListener("visibilitychange", pausa);
    // Profundidad: el coche se desplaza como mucho 8 px (las sombras de REMM se mueven más)
    var capa = $("[data-coche-raton]", coche);
    if (!capa || reducido || !punteroFino) return;
    var escritorio = matchMedia("(min-width: 720px)");
    var obj = { x: 0, y: 0 }, act = { x: 0, y: 0 }, corriendo = false;
    function paso() {
      act.x += (obj.x - act.x) * .08; act.y += (obj.y - act.y) * .08;
      capa.style.transform = "translate3d(" + act.x.toFixed(2) + "px," + act.y.toFixed(2) + "px,0)";
      if (Math.abs(obj.x - act.x) > .05 || Math.abs(obj.y - act.y) > .05) requestAnimationFrame(paso);
      else corriendo = false;
    }
    addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || !escritorio.matches || !visible || scrollY > innerHeight) return;
      obj.x = -(e.clientX / innerWidth - .5) * 16;   // ±8 px
      obj.y = -(e.clientY / innerHeight - .5) * 10;  // ±5 px
      if (!corriendo) { corriendo = true; requestAnimationFrame(paso); }
    }, { passive: true });
    escritorio.addEventListener && escritorio.addEventListener("change", function () { obj.x = obj.y = 0; if (!corriendo) { corriendo = true; requestAnimationFrame(paso); } });
  }
  function arrancar() {
    safe(initEntrada, "entrada");
    safe(initInterruptor, "interruptor");
    safe(initMenu, "menu");
    safe(Luz.init, "luz");
    safe(initViaje, "viaje");
    safe(initCursor, "cursor");
    safe(initBotones, "botones");
    safe(initEstado, "estado");
    safe(initServicios, "servicios");
    safe(initLineas, "lineas");
    safe(initFotos, "fotos");
    safe(initFormulario, "formulario");
    safe(initTestigos, "testigos");
    safe(initPasos, "pasos");
    safe(initGaleria, "galeria");
    safe(initOrden, "orden");
    safe(initMapa, "mapa");
    safe(initVisor, "visor");
    safe(initPersianas, "persianas");
    safe(initSuave, "suave");
    safe(initCoche, "coche");
    html.classList.add("is-ready");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar);
  else arrancar();
})();
