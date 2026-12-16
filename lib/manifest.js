/* Datos del taller. Un solo sitio para cambiarlos.
   Confirmados: nombre, teléfono y horario.
   A confirmar (fuentes públicas): dirección, nota de Google. Ver PENDIENTE.md. */
(function () {
  "use strict";
  window.__BRAND__ = window.__BRAND__ || {};
  window.__BRAND__.datos = {
    nombre: "Talleres Remm",
    telefono: "933 99 55 04",
    telefonoEnlace: "tel:+34933995504",
    direccion: "Av. de Sant Salvador, 62, 08913 Badalona",
    zonaHoraria: "Europe/Madrid",
    // 0 = domingo … 6 = sábado. Tramos en hora local de Badalona.
    horario: {
      0: [],
      1: [["09:00", "14:00"], ["15:00", "19:30"]],
      2: [["09:00", "14:00"], ["15:00", "19:30"]],
      3: [["09:00", "14:00"], ["15:00", "19:30"]],
      4: [["09:00", "14:00"], ["15:00", "19:30"]],
      5: [["09:00", "14:00"], ["15:00", "19:30"]],
      6: [["10:00", "14:00"]]
    },
    // Días que se ofrecen para pedir cita (preferencia, el taller confirma)
    diasCita: 12,
    google: {
      nota: "4,7",
      opiniones: 99,
      fecha: "diciembre de 2026",
      // PENDIENTE: sustituir por el enlace exacto de la ficha de Google
      enlace: "https://www.google.com/maps/search/?api=1&query=Talleres%20Remm%20Badalona"
    },
    mapa: "https://www.google.com/maps?q=Av.%20de%20Sant%20Salvador%2062%2C%2008913%20Badalona&output=embed"
  };
})();
