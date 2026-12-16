# Citas y Onnex

Todo el envío está en `lib/onnex.js`. El resto de la web solo llama a:

```js
window.__REMM_ONNEX__.crearOrden(datos)  // → Promise<{ ok, demo, referencia }>
```

Si la promesa se rechaza, el formulario enseña un aviso con el teléfono, conserva todo lo
escrito y el botón pasa a «Volver a intentarlo».

## Estado actual: MODO DEMO

- `MODO_DEMO = true`: no se envía nada y no se guarda nada (ni en el navegador ni en ningún servidor).
- `ENDPOINT = ""`: aún no hay API de Onnex y no se ha inventado ninguna dirección.
- Tras 0,9 s se responde `{ ok: true, demo: true }` y la confirmación muestra un aviso de demo.
- Para probar el error: abrir la web con `?demo=fallo` (por ejemplo `http://127.0.0.1:4338/?demo=fallo#cita`).

## Datos que se envían

```json
{
  "origen": "web-talleresremm",
  "creada": "2026-12-16T09:24:00.000Z",
  "motivo": "frenos",
  "motivoTexto": "Frenos",
  "detalle": "Suena al frenar desde hace una semana",
  "alarmas": ["testigo-rojo"],
  "puedeConducir": "si",
  "preferencia": { "dia": "2026-12-18", "franja": "manana" },
  "cliente": { "nombre": "Nombre Apellido", "movil": "+34612345678" },
  "vehiculo": { "matricula": "1234BCD", "modelo": "Seat León 2015" },
  "privacidadAceptada": true,
  "idioma": "es"
}
```

| Campo | Valores |
|---|---|
| `motivo` | Servicio (`mantenimiento`, `neumaticos`, `pre-itv`, `aire-acondicionado`, `revision-compra`) o lo que nota (`ruido`, `testigo`, `frenos`, `no-arranca`, `vibracion`, `pierde-liquido`, `otro`). Es el `value` de cada opción del paso 1 en `index.html`. |
| `detalle` | Texto libre, opcional (máximo 600 caracteres). |
| `alarmas` | Señales de «no sigas conduciendo» marcadas en el paso 2: `frenos-fallan`, `testigo-rojo`, `humo`, `sobrecalentamiento`. Puede ser `[]`. |
| `puedeConducir` | `"si"`, `"no"`, `"no-se"` o `null`. |
| `preferencia.dia` | `AAAA-MM-DD`. Uno de los 12 próximos días en que abre el taller, a partir de mañana. |
| `preferencia.franja` | `"manana"` o `"tarde"` (los sábados solo hay mañana). Es una preferencia: el taller llama para confirmar. |
| `cliente.movil` | Móvil español (6 o 7 y 8 cifras), enviado con `+34`. |
| `vehiculo.matricula` | En mayúsculas y sin espacios ni guiones. Acepta el formato actual, el provincial y el histórico. |
| `vehiculo.modelo` | Opcional. |

No se piden ni se muestran precios.

## Cómo activarlo cuando Onnex dé la API

1. Pedir a Onnex la dirección, el método de autenticación y el formato que espera.
2. **No poner una clave secreta en `lib/onnex.js`**: todo lo que hay en la web lo puede leer
   cualquiera. Si Onnex pide una clave privada, hace falta un pequeño intermediario en el
   servidor (por ejemplo un PHP en Hostinger) que añada la clave y reenvíe la petición.
   En ese caso, `ENDPOINT` apunta a ese intermediario.
3. Rellenar `ENDPOINT`, adaptar `convertir(datos)` al formato de Onnex y poner `MODO_DEMO = false`.
4. Si Onnex devuelve un identificador en `id`, se guarda en `referencia` (la web no lo
   muestra de momento).
5. Probar un envío real y otro con la red cortada para ver el aviso de fallo.
6. Revisar la página de privacidad (Onnex como encargado del tratamiento).
