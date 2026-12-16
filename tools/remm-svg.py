#!/usr/bin/env python3
"""
Herramienta de desarrollo (no se sube al hosting).

Dibuja las letras R E M M a partir de los contornos de Cormorant Garamond 700
y escribe los trazados SVG (uno por letra) con el espacio entre letras
ajustado a mano. El resultado se pega en index.html (bloque <symbol> de REMM).

Uso:
    pip install fonttools skia-pathops
    python3 tools/remm-svg.py ruta/a/CormorantGaramond-Bold.ttf

Se quitan los solapes de contornos de la fuente variable (removeOverlaps);
si no, el trazo redondeado dibuja líneas dentro de las letras.

La fuente se obtiene de Google Fonts (licencia OFL). Para la versión 700
del archivo variable:  fonttools varLib.instancer CormorantGaramond[wght].ttf wght=700
"""
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen

# Espacio entre las cajas de cada letra, en unidades de la fuente (1000 = 1 em).
# Ajustado a mano: la R y la E respiran un poco más; las dos M casi se tocan
# por las serifas, como en un rótulo de letras corpóreas.
LETRAS = "REMM"
HUECOS = [46, 40, 24]   # R-E, E-M, M-M
MARGEN = 30             # aire alrededor para el trazo redondeado
ALTO_CAJA = 628


def main(ruta):
    fuente = TTFont(ruta)
    cmap = fuente.getBestCmap()
    from fontTools.ttLib.removeOverlaps import removeOverlaps
    removeOverlaps(fuente, glyphNames=[cmap[ord(c)] for c in set(LETRAS)])
    glifos = fuente.getGlyphSet()
    x = MARGEN
    salida = []
    for i, letra in enumerate(LETRAS):
        nombre = cmap[ord(letra)]
        bp = BoundsPen(glifos)
        glifos[nombre].draw(bp)
        xmin, ymin, xmax, ymax = bp.bounds
        pen = SVGPathPen(glifos, ntos=lambda v: ("%.1f" % v).rstrip("0").rstrip("."))
        # voltea el eje Y y coloca la letra en su sitio
        tp = TransformPen(pen, (1, 0, 0, -1, x - xmin, MARGEN + ALTO_CAJA))
        glifos[nombre].draw(tp)
        salida.append((letra, round(x), round(x + xmax - xmin), pen.getCommands()))
        x += (xmax - xmin)
        if i < len(HUECOS):
            x += HUECOS[i]
    ancho = round(x + MARGEN)
    alto = ALTO_CAJA + MARGEN * 2
    print("viewBox: 0 0 %d %d" % (ancho, alto))
    for letra, x0, x1, d in salida:
        print("\n<!-- %s  x %d-%d -->" % (letra, x0, x1))
        print('<path d="%s"/>' % d)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    main(sys.argv[1])
