#!/usr/bin/env python3
"""
Herramienta de desarrollo (no se sube al hosting).

Convierte las fotos originales de assets/photos/source/ a AVIF y WebP
en varios anchos, dentro de assets/img/. Los originales no se tocan.

Uso (desde la carpeta del proyecto):
    python3 tools/optimizar-fotos.py

Necesita Pillow con soporte AVIF (Pillow 11+).
"""
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
ORIGEN = RAIZ / "assets" / "photos" / "source"
DESTINO = RAIZ / "assets" / "img"

# nombre: anchos que se generan
ANCHOS = {
    "remm-elevador": [640, 1024, 1376],
    "remm-frenos": [480, 928],
    "remm-motor": [640, 1248],
    "remm-soldadura": [768, 1376],
    "remm-mantenimiento": [640, 1248],
    "remm-neumaticos": [480, 928],
    "remm-suspension": [640, 1248],
    "remm-aire": [640, 1248],
    "remm-pre-itv": [640, 1248],
    "remm-revision-compra": [640, 1248],
    "remm-taller-elevador": [640, 1024, 1360],
    "remm-taller-herramientas": [640, 1024, 1360],
}

PREFERENCIA = [".png", ".jpg", ".jpeg", ".webp", ".avif"]   # si hay varias copias, la de más calidad



def main():
    DESTINO.mkdir(parents=True, exist_ok=True)
    for nombre, anchos in ANCHOS.items():
        copias = sorted(ORIGEN.glob(nombre + ".*"), key=lambda p: PREFERENCIA.index(p.suffix.lower()) if p.suffix.lower() in PREFERENCIA else 99)
        fuente = copias[0] if copias else None
        if not fuente:
            print("FALTA", nombre)
            continue
        im = Image.open(fuente).convert("RGB")
        for w in anchos:
            w = min(w, im.width)
            h = round(im.height * w / im.width)
            r = im.resize((w, h), Image.LANCZOS)
            r.save(DESTINO / f"{nombre}-{w}.avif", quality=52, speed=4)
            r.save(DESTINO / f"{nombre}-{w}.webp", quality=78, method=6)
            print("ok", nombre, w, "x", h)


if __name__ == "__main__":
    main()
