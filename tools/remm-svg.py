#!/usr/bin/env python3
"""
Herramienta de desarrollo (no se sube al hosting).

Dibuja R E M M con los contornos de Big Shoulders Display 900 (Google Fonts, OFL),
con las esquinas ligeramente redondeadas (apertura morfológica de ~7 unidades),
y escribe remm.json con el ancho del viewBox, los centros de cada letra y los
trazados. Los trazados se pegan en index.html (<path id="remm-l0..3">), el ancho
en los viewBox y en .remm { aspect-ratio } y los centros en main.js (Luz.CENTROS).

Uso:
    pip install fonttools shapely
    fonttools varLib.instancer "BigShouldersDisplay[wght].ttf" wght=900 -o bsd-900.ttf
    python3 tools/remm-svg.py 46        # 46 = separación entre letras (unidades del viewBox)
"""
from fontTools.pens.basePen import BasePen
from shapely.geometry import Polygon
import json, sys
TRACK=float(sys.argv[1]) if len(sys.argv)>1 else 46
f=TTFont('bsd-900.ttf'); gs=f.getGlyphSet(); cm=f.getBestCmap(); cap=f['OS/2'].sCapHeight
class Flat(BasePen):
    def __init__(s,gs): super().__init__(gs); s.cs=[]; s.c=[]
    def _moveTo(s,p): s.c=[p]
    def _lineTo(s,p): s.c.append(p)
    def _curveToOne(s,a,b,c):
        p0=s.c[-1]
        for i in range(1,13):
            t=i/12; u=1-t
            s.c.append((u**3*p0[0]+3*u*u*t*a[0]+3*u*t*t*b[0]+t**3*c[0],u**3*p0[1]+3*u*u*t*a[1]+3*u*t*t*b[1]+t**3*c[1]))
    def _qCurveToOne(s,a,b):
        p0=s.c[-1]
        for i in range(1,11):
            t=i/10; u=1-t
            s.c.append((u*u*p0[0]+2*u*t*a[0]+t*t*b[0],u*u*p0[1]+2*u*t*a[1]+t*t*b[1]))
    def _closePath(s): s.cs.append(s.c); s.c=[]
    _endPath=_closePath
H0,H1=30,658; sc=(H1-H0)/cap
x=30; out=[]; centros=[]
for ch in "REMM":
    p=Flat(gs); gs[cm[ord(ch)]].draw(p); geom=None
    for c in p.cs:
        poly=Polygon(c).buffer(0); geom=poly if geom is None else geom.symmetric_difference(poly)
    minx,miny,maxx,maxy=geom.bounds; r=7/sc
    geom=geom.buffer(-r,join_style=1).buffer(r,join_style=1).simplify(0.25/sc)
    ox=x
    tr=lambda pt:(round(ox+(pt[0]-minx)*sc,1),round(H1-pt[1]*sc,1))
    d=[]
    for pg in ([geom] if geom.geom_type=='Polygon' else list(geom.geoms)):
        for ring in [pg.exterior]+list(pg.interiors):
            d.append('M'+' L'.join(f'{a:g} {b:g}' for a,b in [tr(q) for q in list(ring.coords)[:-1]])+'Z')
    w=(maxx-minx)*sc; centros.append(round(ox+w/2)); out.append(''.join(d)); x=ox+w+TRACK
W=round(x-TRACK+30)
json.dump({'W':W,'centros':centros,'paths':out},open('remm.json','w')); print(W,centros)
