#!/usr/bin/env python3
"""
Herramienta de desarrollo (no se sube al hosting).

Todos los textos de la web viven en UN archivo: lib/textos.js
(objeto window.__REMM_TEXTOS__ con un bloque por idioma: "es", "ca"…).

El HTML lleva los textos en español ya escritos (para que la web se lea
sin JavaScript y Google la entienda) y cada texto está marcado con
data-t="clave" o data-t-attr="atributo:clave".

Usos:
  python3 tools/textos.py comprobar
      Avisa si algún texto del HTML no coincide con lib/textos.js.

  python3 tools/textos.py aplicar es
      Reescribe index.html con los textos de "es" de lib/textos.js
      (después de cambiar un texto en textos.js).

  python3 tools/textos.py aplicar ca ca.html
      Crea ca.html con los textos en catalán (cuando se rellene "ca").
      Las claves que falten en "ca" se quedan en español y se listan.

  python3 tools/textos.py extraer
      Lee los textos del HTML y los vuelca en lib/textos.js
      (conserva las claves "js.*", que usa el JavaScript).
"""
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
HTML = RAIZ / "index.html"
TEXTOS = RAIZ / "lib" / "textos.js"

CABECERA = """/* =============================================================
   Textos de la web, en un solo archivo.
   - "es": español (el HTML ya los lleva escritos; ver tools/textos.py)
   - "ca": catalán, por traducir. Mismas claves que "es".
   - Las claves "js.*" las usa el JavaScript (estado abierto/cerrado,
     errores del formulario, etc.).
   Para la l·l catalana usa el punto volado: "col·laboració".
   ============================================================= */
window.__REMM_TEXTOS__ = """

RE_T = re.compile(r'(<(\w+)\b[^>]*?\sdata-t="([^"]+)"[^>]*>)(.*?)(</\2>)', re.S)
RE_ATTR = re.compile(r'<[^>]*\sdata-t-attr="([^"]+)"[^>]*>')


def leer_textos():
    txt = TEXTOS.read_text(encoding="utf-8")
    inicio = txt.index("{", txt.index("__REMM_TEXTOS__"))
    fin = txt.rindex("}")
    return json.loads(txt[inicio:fin + 1])


def escribir_textos(datos):
    TEXTOS.write_text(CABECERA + json.dumps(datos, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8")


def textos_html(html):
    claves = {}
    for m in RE_T.finditer(html):
        claves[m.group(3)] = m.group(4).strip()
    for m in RE_ATTR.finditer(html):
        etiqueta = m.group(0)
        for par in m.group(1).split(";"):
            attr, clave = par.split(":", 1)
            v = re.search(r'\s%s="([^"]*)"' % re.escape(attr), etiqueta)
            if v:
                claves[clave] = v.group(1)
    return claves


def aplicar(html, dic, base):
    faltan = set()

    def t(clave):
        if clave in dic:
            return dic[clave]
        faltan.add(clave)
        return base.get(clave, "")

    html = RE_T.sub(lambda m: m.group(1) + t(m.group(3)) + m.group(5), html)

    def attrs(m):
        etiqueta = m.group(0)
        for par in m.group(1).split(";"):
            attr, clave = par.split(":", 1)
            valor = t(clave).replace('"', "&quot;")
            etiqueta = re.sub(r'(\s%s=")[^"]*(")' % re.escape(attr), lambda x: x.group(1) + valor + x.group(2), etiqueta, count=1)
        return etiqueta

    html = RE_ATTR.sub(attrs, html)
    return html, faltan


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return 1
    orden = sys.argv[1]
    html = HTML.read_text(encoding="utf-8")

    if orden == "extraer":
        datos = leer_textos() if TEXTOS.exists() else {"es": {}, "ca": {}}
        js = {k: v for k, v in datos.get("es", {}).items() if k.startswith("js.")}
        es = textos_html(html)
        es.update(js)
        datos["es"] = dict(sorted(es.items()))
        datos.setdefault("ca", {})
        escribir_textos(datos)
        print("lib/textos.js: %d textos en español" % len(es))
        return 0

    datos = leer_textos()
    if orden == "comprobar":
        es = datos["es"]
        malos = 0
        for clave, valor in textos_html(html).items():
            if es.get(clave) != valor:
                malos += 1
                print("DISTINTO:", clave)
        print("OK" if not malos else "%d textos distintos" % malos)
        return 1 if malos else 0

    if orden == "aplicar":
        idioma = sys.argv[2] if len(sys.argv) > 2 else "es"
        salida = RAIZ / (sys.argv[3] if len(sys.argv) > 3 else "index.html")
        nuevo, faltan = aplicar(html, datos.get(idioma, {}), datos["es"])
        if idioma != "es":
            nuevo = nuevo.replace('<html lang="es"', '<html lang="%s"' % idioma, 1)
        salida.write_text(nuevo, encoding="utf-8")
        print("Escrito", salida.name)
        if faltan:
            print("Sin traducir (%d): %s" % (len(faltan), ", ".join(sorted(faltan))))
        return 0

    print(__doc__)
    return 1


if __name__ == "__main__":
    sys.exit(main())
