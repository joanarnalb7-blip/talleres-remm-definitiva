/* =============================================================
   Envío de citas (aislado del resto de la web)

   Todo lo que tiene que ver con enviar una cita está en este archivo.
   La web solo llama a  window.__REMM_ONNEX__.crearOrden(datos)
   y espera una promesa que se resuelve con { ok, demo, referencia }
   o se rechaza con un Error.

   MODO DEMO ACTIVADO
   - No se envía nada a ningún sitio y no se guarda nada (ni en el
     navegador ni en ningún servidor).
   - Aún no hay API de Onnex: no hay ninguna dirección inventada.
     Cuando Onnex dé la dirección y la clave, se rellena ENDPOINT,
     se pone MODO_DEMO = false y se ajusta "convertir" si su formato
     es distinto. La documentación completa está en docs/onnex.md.

   Datos que se enviarán (ver docs/onnex.md):
   {
     "origen": "web-talleresremm",
     "creada": "2026-12-16T09:24:00.000Z",        // fecha ISO del envío (UTC)
     "motivo": "frenos",                            // servicio o síntoma
     "motivoTexto": "Frenos",
     "detalle": "Suena al frenar desde hace una semana",  // opcional
     "alarmas": ["testigo-rojo"],                  // señales de no conducir
     "puedeConducir": "si" | "no" | "no-se" | null,
     "preferencia": { "dia": "2026-12-18", "franja": "manana" | "tarde" },
     "cliente": { "nombre": "…", "movil": "+34612345678" },
     "vehiculo": { "matricula": "1234BCD", "modelo": "…" },  // modelo opcional
     "privacidadAceptada": true,
     "idioma": "es"
   }
   ============================================================= */
(function () {
  "use strict";

  var MODO_DEMO = true;
  var ENDPOINT = "";          // PENDIENTE: dirección de la API de Onnex
  var TIEMPO_MAXIMO = 12000;  // ms antes de dar el envío por fallido

  function convertir(datos) {
    // Aquí se adapta al formato exacto que pida Onnex.
    return datos;
  }

  function esperar(ms) {
    return new Promise(function (resolver) { setTimeout(resolver, ms); });
  }

  function crearOrden(datos) {
    if (MODO_DEMO) {
      // Para probar el caso de error sin enviar nada: añade ?demo=fallo a la dirección.
      var falla = /[?&]demo=fallo\b/.test(window.location.search);
      return esperar(900).then(function () {
        if (falla) throw new Error("Fallo simulado (modo demo)");
        return { ok: true, demo: true, referencia: null };
      });
    }

    if (!ENDPOINT) return Promise.reject(new Error("Falta la dirección de Onnex"));

    var control = typeof AbortController !== "undefined" ? new AbortController() : null;
    var reloj = setTimeout(function () { if (control) control.abort(); }, TIEMPO_MAXIMO);

    return fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(convertir(datos)),
      signal: control ? control.signal : undefined
    }).then(function (r) {
      clearTimeout(reloj);
      if (!r.ok) throw new Error("Respuesta " + r.status);
      return r.json().catch(function () { return {}; });
    }).then(function (json) {
      return { ok: true, demo: false, referencia: json && json.id ? json.id : null };
    }, function (e) {
      clearTimeout(reloj);
      throw e;
    });
  }

  window.__REMM_ONNEX__ = { crearOrden: crearOrden, modoDemo: MODO_DEMO };
})();
