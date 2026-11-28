"""Genera assets/analisis-perspectivas-2027.pdf a partir de analisis/analisis.json.

Uso: ~/.venvs/prociencia/bin/python -I analisis/build_pdf.py  (desde la raíz del repo)
"""
import json
import os

from reportlab.graphics.shapes import Circle, Drawing, Line, PolyLine, Polygon, Rect, String
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (KeepTogether, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table,
                                TableStyle)

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open(os.path.join(RAIZ, "analisis", "analisis.json"), encoding="utf-8"))
SALIDA = os.path.join(RAIZ, "assets", "analisis-perspectivas-2027.pdf")

FD = "/System/Library/Fonts/Supplemental/"
pdfmetrics.registerFont(TTFont("Arial", FD + "Arial.ttf"))
pdfmetrics.registerFont(TTFont("Arial-B", FD + "Arial Bold.ttf"))
pdfmetrics.registerFont(TTFont("Arial-I", FD + "Arial Italic.ttf"))
pdfmetrics.registerFont(TTFont("Georgia-B", FD + "Georgia Bold.ttf"))
pdfmetrics.registerFont(TTFont("ArialU", FD + "Arial Unicode.ttf"))
from reportlab.pdfbase.pdfmetrics import registerFontFamily  # noqa: E402
registerFontFamily("Arial", normal="Arial", bold="Arial-B", italic="Arial-I", boldItalic="Arial-B")

ROJO = colors.HexColor("#C8102E")
NAVY = colors.HexColor("#1F3A5F")
AZUL = colors.HexColor("#5B7DB1")
ORO = colors.HexColor("#D9A400")
ORO_T = colors.HexColor("#7A5A00")
GRIS = colors.HexColor("#5A6472")
LINEA = colors.HexColor("#E8DFD0")
CREMA = colors.HexColor("#FFF4D6")
TINTA = colors.HexColor("#1C2430")

st = {
    "h1": ParagraphStyle("h1", fontName="Georgia-B", fontSize=21, leading=25, textColor=NAVY, spaceAfter=6),
    "h2": ParagraphStyle("h2", fontName="Georgia-B", fontSize=15, leading=19, textColor=NAVY, spaceBefore=4, spaceAfter=4),
    "h3": ParagraphStyle("h3", fontName="Arial-B", fontSize=10.5, leading=13, textColor=NAVY, spaceBefore=4, spaceAfter=2),
    "kick": ParagraphStyle("kick", fontName="Arial-B", fontSize=8, leading=10, textColor=ROJO, spaceAfter=2),
    "p": ParagraphStyle("p", fontName="Arial", fontSize=9.4, leading=13.2, textColor=TINTA, alignment=TA_LEFT, spaceAfter=4),
    "li": ParagraphStyle("li", fontName="Arial", fontSize=9.2, leading=12.8, textColor=TINTA, leftIndent=12, bulletIndent=2, spaceAfter=3),
    "cifra": ParagraphStyle("cifra", fontName="Georgia-B", fontSize=34, leading=38, textColor=ROJO),
    "cpie": ParagraphStyle("cpie", fontName="Arial-B", fontSize=9.5, leading=12, textColor=NAVY, spaceAfter=6),
    "nota": ParagraphStyle("nota", fontName="Arial", fontSize=7.2, leading=9.2, textColor=GRIS, spaceAfter=1),
    "cap": ParagraphStyle("cap", fontName="Arial-I", fontSize=7.6, leading=9.6, textColor=GRIS, spaceAfter=6),
    "tab": ParagraphStyle("tab", fontName="Arial", fontSize=7.8, leading=10, textColor=TINTA),
}
W = A4[0] - 36 * mm  # ancho útil


def coma(x, d=1):
    s = f"{abs(x):,.{d}f}".replace(",", " ").replace(".", ",")
    return ("−" if x < 0 else "") + s


def P(t, s="p"):
    return Paragraph(t, st[s])


def bullets(items, s="li"):
    return [Paragraph(t, st[s], bulletText="•") for t in items]


def notas(lista):
    out = [Spacer(1, 4), Line_hr()]
    out += [P(f"<super>{i}</super> {t}", "nota") for i, t in lista]
    return out


def Line_hr():
    d = Drawing(W, 4)
    d.add(Line(0, 2, 60 * mm, 2, strokeColor=LINEA, strokeWidth=0.8))
    return d


F = D["meta"]["fuentes"]


def fu(k):
    f = F[k]
    return f'{f["nombre"]}. <font color="#1F3A5F">{f["url"]}</font>'


S = {r["anio"]: r for r in D["serie"]}
E = D["escenarios"]


# ------------------------------------------------------------------ gráficos
def ejes(d, x0, x1, y0, y1, sx, sy, yticks, xticks, yfmt):
    for v in yticks:
        d.add(Line(sx(x0), sy(v), sx(x1), sy(v), strokeColor=LINEA, strokeWidth=0.6))
        d.add(String(sx(x0) - 4, sy(v) - 3, yfmt(v), fontName="Arial", fontSize=7, fillColor=GRIS, textAnchor="end"))
    for a in xticks:
        d.add(String(sx(a), sy(y0) - 11, str(a), fontName="Arial", fontSize=7, fillColor=GRIS, textAnchor="middle"))


def pl(pts, sx, sy, color, w=1.6, dash=None):
    flat = []
    for x, y in pts:
        flat += [sx(x), sy(y)]
    return PolyLine(flat, strokeColor=color, strokeWidth=w, strokeDashArray=dash, fillColor=None)


def g_tendencia():
    w, h = W, 74 * mm
    d = Drawing(w, h)
    m = dict(l=28, r=34, t=10, b=18)
    x0, x1, y0, y1 = 2012, 2030, 0, 340
    sx = lambda x: m["l"] + (x - x0) / (x1 - x0) * (w - m["l"] - m["r"])
    sy = lambda y: m["b"] + (y - y0) / (y1 - y0) * (h - m["t"] - m["b"])
    d.add(Rect(sx(2027), sy(0), sx(2030) - sx(2027), sy(340) - sy(0), fillColor=CREMA, strokeColor=None))
    d.add(String(sx(2028.5), sy(8), "proyección", fontName="Arial-B", fontSize=7, fillColor=ORO_T, textAnchor="middle"))
    ejes(d, x0, x1, y0, y1, sx, sy, [0, 100, 200, 300], range(2012, 2031, 2), lambda v: str(v))
    ini = (2027, S[2027]["pia"] / 1e9)
    pts = lambda k: [ini] + [(p["anio"], p["pia"] / 1e9) for p in E[k]["puntos"]]
    hi, lo = pts("expansivo"), pts("conservador")
    poly = []
    for x, y in hi + lo[::-1]:
        poly += [sx(x), sy(y)]
    d.add(Polygon(poly, fillColor=colors.Color(0.85, 0.64, 0, alpha=0.3), strokeColor=None))
    pim = [(a, S[a]["pim"] / 1e9) for a in S if S[a]["pim"] and S[a]["estado"] == "cerrado"]
    d.add(pl(pim, sx, sy, NAVY, 1.8))
    d.add(pl([(a, S[a]["pia"] / 1e9) for a in sorted(S)], sx, sy, ROJO, 2.2))
    d.add(Circle(sx(2026), sy(S[2026]["pim"] / 1e9), 2.6, fillColor=colors.white, strokeColor=NAVY, strokeWidth=1.2))
    d.add(String(sx(2026) - 5, sy(S[2026]["pim"] / 1e9) + 4, f"PIM 2026 parcial: {coma(S[2026]['pim'] / 1e9, 0)}", fontName="Arial", fontSize=6.8, fillColor=NAVY, textAnchor="end"))
    for k, c in (("conservador", AZUL), ("base", NAVY), ("expansivo", ORO_T)):
        p = pts(k)
        d.add(pl(p, sx, sy, c, 1.5 if k == "base" else 1, [3, 2]))
        d.add(String(sx(2030) + 3, sy(p[-1][1]) - 2.5, coma(p[-1][1], 0), fontName="Arial-B", fontSize=7, fillColor=c))
    d.add(String(sx(2020) - 3, sy(217.3) + 4, "pandemia", fontName="Arial", fontSize=6.8, fillColor=NAVY, textAnchor="end"))
    d.add(String(sx(2027) - 3, sy(266.5) - 10, "266,5", fontName="Arial-B", fontSize=7, fillColor=ROJO, textAnchor="end"))
    leyenda(d, [("PIA aprobado", ROJO, None), ("PIM al cierre", NAVY, None), ("Base", NAVY, [3, 2]), ("Conservador", AZUL, [3, 2]), ("Expansivo", ORO_T, [3, 2])], h - 6, m["l"])
    return d


def leyenda(d, items, y, x):
    for t, c, dash in items:
        d.add(Line(x, y + 2.5, x + 12, y + 2.5, strokeColor=c, strokeWidth=2, strokeDashArray=dash))
        d.add(String(x + 15, y, t, fontName="Arial", fontSize=6.8, fillColor=GRIS))
        x += 22 + pdfmetrics.stringWidth(t, "Arial", 6.8)


def g_percapita():
    w, h = W / 2 - 4, 56 * mm
    d = Drawing(w, h)
    m = dict(l=26, r=6, t=14, b=16)
    ser = D["serie"]
    n = len(ser)
    bw = (w - m["l"] - m["r"]) / n
    sy = lambda y: m["b"] + y / 8000 * (h - m["t"] - m["b"])
    cx = lambda i: m["l"] + bw * i + bw / 2
    for v in (0, 2000, 4000, 6000, 8000):
        d.add(Line(m["l"], sy(v), w - m["r"], sy(v), strokeColor=LINEA, strokeWidth=0.6))
        d.add(String(m["l"] - 3, sy(v) - 2.5, f"{v // 1000} mil", fontName="Arial", fontSize=6.3, fillColor=GRIS, textAnchor="end"))
    for i, r in enumerate(ser):
        d.add(Rect(cx(i) - bw * 0.36, sy(0), bw * 0.72, sy(r["pia_per_capita"]) - sy(0), fillColor=ROJO if r["anio"] == 2027 else NAVY, strokeColor=None))
        if r["anio"] in (2012, 2017, 2022, 2027):
            d.add(String(cx(i), 5, str(r["anio"]), fontName="Arial", fontSize=6.3, fillColor=GRIS, textAnchor="middle"))
    pts = [(i, r["pia_per_capita_real_2025"]) for i, r in enumerate(ser)]
    d.add(pl(pts, cx, sy, ORO, 1.8))
    d.add(String(cx(n - 1), sy(ser[-1]["pia_per_capita"]) + 3, coma(ser[-1]["pia_per_capita"], 0), fontName="Arial-B", fontSize=7, fillColor=ROJO, textAnchor="end"))
    leyenda(d, [("Soles corrientes", NAVY, None), ("Soles de 2025", ORO, None)], h - 8, m["l"])
    return d


def g_pbi():
    w, h = W / 2 - 4, 56 * mm
    d = Drawing(w, h)
    m = dict(l=26, r=22, t=14, b=16)
    x0, x1, y0, y1 = 2012, 2030, 0.14, 0.26
    sx = lambda x: m["l"] + (x - x0) / (x1 - x0) * (w - m["l"] - m["r"])
    sy = lambda y: m["b"] + (y - y0) / (y1 - y0) * (h - m["t"] - m["b"])
    d.add(Rect(sx(2025.5), sy(y0), sx(2030) - sx(2025.5), sy(y1) - sy(y0), fillColor=CREMA, strokeColor=None))
    ejes(d, x0, x1, y0, y1, sx, sy, [0.14, 0.18, 0.22, 0.26], [2012, 2018, 2024, 2030], lambda v: f"{int(round(v * 100))} %")
    d.add(pl([(a, S[a]["pia_pct_pbi"]) for a in sorted(S) if a <= 2025], sx, sy, NAVY, 1.8))
    d.add(pl([(a, S[a]["pia_pct_pbi"]) for a in sorted(S) if a >= 2025], sx, sy, ROJO, 1.8, [3, 2]))
    last = (2027, S[2027]["pia_pct_pbi"])
    for k, c in (("conservador", AZUL), ("base", NAVY), ("expansivo", ORO_T)):
        p = [last] + [(q["anio"], q["pct_pbi_mmm"]) for q in E[k]["puntos"]]
        d.add(pl(p, sx, sy, c, 1, [3, 2]))
        d.add(String(sx(2030) + 2, sy(p[-1][1]) - 2.5, coma(p[-1][1] * 100), fontName="Arial-B", fontSize=6.5, fillColor=c))
    d.add(String(sx(2020), sy(0.2417) + 3, "24,2 %", fontName="Arial-B", fontSize=6.5, fillColor=NAVY, textAnchor="middle"))
    d.add(String(sx(2027), sy(last[1]) - 10, coma(last[1] * 100) + " %", fontName="Arial-B", fontSize=6.8, fillColor=ROJO, textAnchor="middle"))
    leyenda(d, [("Observado", NAVY, None), ("PBI del MMM", ROJO, [3, 2]), ("Escenarios", ORO_T, [3, 2])], h - 8, m["l"])
    return d


def g_comp():
    w, h = W, 42 * mm
    d = Drawing(w, h)
    m = dict(l=30, r=4, t=14)
    anios = D["composicion"]["anios"]
    fila = (h - m["t"] - 4) / len(anios)
    cols = (("pct_corriente", NAVY, "Corriente"), ("pct_capital", ORO, "Capital (inversión)"), ("pct_deuda", AZUL, "Deuda"))
    for i, a in enumerate(anios):
        y = h - m["t"] - (i + 1) * fila
        x = m["l"]
        d.add(String(m["l"] - 4, y + fila / 2 - 3, str(a), fontName="Arial-B" if a == 2027 else "Arial", fontSize=7.5, fillColor=TINTA, textAnchor="end"))
        for k, c, _ in cols:
            v = D["composicion"]["total"][str(a)][k]
            bw = v * (w - m["l"] - m["r"])
            d.add(Rect(x, y + 2, bw, fila - 5, fillColor=c, strokeColor=None))
            if bw > 30:
                d.add(String(x + bw / 2, y + fila / 2 - 3, coma(v * 100), fontName="Arial-B", fontSize=7.5, fillColor=TINTA if c == ORO else colors.white, textAnchor="middle"))
            x += bw
    leyenda(d, [(t, c, None) for _, c, t in cols], h - 8, m["l"])
    return d


def g_var():
    V = D["composicion"]["variacion_2027_vs_2026"]["total"]
    N = D["composicion"]["por_nivel_var"]
    filas = [("Municipios", N["gob_locales"]["pct"]), ("Gob. nacional", N["gob_nacional"]["pct"]), ("Regiones", N["gob_regionales"]["pct"]),
             ("Corriente", V["corriente"]["pct"]), ("Capital", V["capital"]["pct"]), ("Deuda", V["deuda"]["pct"]), ("Total", 0.0347)]
    w, fila = W / 2 - 4, 12
    h = fila * len(filas) + 6
    d = Drawing(w, h)
    l, r = 58, 34
    mid = l + (w - l - r) * 0.25
    k = (w - l - r) * 0.75 / 0.2
    d.add(Line(mid, 0, mid, h, strokeColor=GRIS, strokeWidth=0.6))
    for i, (t, v) in enumerate(filas):
        y = h - (i + 1) * fila
        d.add(String(l - 4, y + 3, t, fontName="Arial", fontSize=7, fillColor=TINTA, textAnchor="end"))
        x = mid if v >= 0 else mid + v * k
        d.add(Rect(x, y + 1.5, max(abs(v) * k, 1), fila - 4, fillColor=ROJO if v >= 0 else AZUL, strokeColor=None))
        d.add(String((mid + v * k + 3) if v >= 0 else mid + 3, y + 3, ("+" if v > 0 else "") + coma(v * 100) + " %", fontName="Arial-B", fontSize=7, fillColor=ROJO if v >= 0 else NAVY))
    return d


def g_fuente():
    P_ = D["composicion"]["fuente"]["pct"]
    cols = (("ro", NAVY, "R. ordinarios"), ("rd", ORO, "R. determinados"), ("rooc", ROJO, "Endeudamiento"), ("rdr", AZUL, "RDR*"), ("dyt", colors.HexColor("#9AA3AF"), "Donac."))
    w, h = W / 2 - 4, 40 * mm
    d = Drawing(w, h)
    m = dict(l=26, r=2)
    for i, a in enumerate(("2026", "2027")):
        y = h - 24 - i * 30
        x = m["l"]
        d.add(String(m["l"] - 3, y + 8, a, fontName="Arial-B", fontSize=7.5, fillColor=TINTA, textAnchor="end"))
        for k, c, _ in cols:
            v = P_[a].get(k, 0)
            bw = v * (w - m["l"] - m["r"])
            d.add(Rect(x, y, bw, 22, fillColor=c, strokeColor=None))
            if bw > 22:
                d.add(String(x + bw / 2, y + 8, coma(v * 100), fontName="Arial-B", fontSize=7, fillColor=TINTA if c == ORO else colors.white, textAnchor="middle"))
            x += bw
    x, y = m["l"], 14
    for _, c, t in cols:
        d.add(Rect(x, y, 6, 6, fillColor=c, strokeColor=None))
        d.add(String(x + 8, y, t, fontName="Arial", fontSize=6.3, fillColor=GRIS))
        x += 14 + pdfmetrics.stringWidth(t, "Arial", 6.3)
        if x > w - 40:
            x, y = m["l"], y - 10
    return d


def g_rango():
    w, h = W, 44 * mm
    d = Drawing(w, h)
    m = dict(l=34, r=14, t=16, b=16)
    x0, x1 = 250, 340
    sx = lambda v: m["l"] + (v - x0) / (x1 - x0) * (w - m["l"] - m["r"])
    for v in (260, 280, 300, 320, 340):
        d.add(Line(sx(v), m["b"], sx(v), h - m["t"], strokeColor=LINEA, strokeWidth=0.6))
        d.add(String(sx(v), m["b"] - 10, str(v), fontName="Arial", fontSize=7, fillColor=GRIS, textAnchor="middle"))
    d.add(Line(sx(266.5), m["b"], sx(266.5), h - m["t"] + 4, strokeColor=ROJO, strokeWidth=1.2, strokeDashArray=[3, 2]))
    d.add(String(sx(266.5) + 3, h - m["t"] + 2, "PIA 2027: 266,5", fontName="Arial-B", fontSize=7, fillColor=ROJO))
    fila = (h - m["t"] - m["b"]) / 3
    for i, a in enumerate((2028, 2029, 2030)):
        y = h - m["t"] - (i + 0.5) * fila
        g = lambda k: E[k]["puntos"][i]["pia"] / 1e9
        d.add(String(m["l"] - 5, y - 3, str(a), fontName="Arial-B", fontSize=8, fillColor=TINTA, textAnchor="end"))
        d.add(Rect(sx(g("conservador")), y - 3.5, sx(g("expansivo")) - sx(g("conservador")), 7, fillColor=colors.Color(0.85, 0.64, 0, alpha=0.45), strokeColor=None))
        for k, c, r in (("conservador", AZUL, 3.2), ("base", NAVY, 4.2), ("expansivo", ORO_T, 3.2)):
            d.add(Circle(sx(g(k)), y, r, fillColor=c, strokeColor=colors.white, strokeWidth=0.8))
        d.add(String(sx(g("conservador")) - 6, y - 3, coma(g("conservador"), 0), fontName="Arial", fontSize=6.8, fillColor=AZUL, textAnchor="end"))
        d.add(String(sx(g("base")), y + 6, coma(g("base"), 0), fontName="Arial-B", fontSize=7, fillColor=NAVY, textAnchor="middle"))
        d.add(String(sx(g("expansivo")) + 6, y - 3, coma(g("expansivo"), 0), fontName="Arial", fontSize=6.8, fillColor=ORO_T))
    return d


def g_matriz():
    w, h = 70 * mm, 58 * mm
    d = Drawing(w, h)
    m = dict(l=30, b=22, r=2, t=2)
    cw, ch = (w - m["l"] - m["r"]) / 3, (h - m["t"] - m["b"]) / 3
    tonos = ["#F6EEE1", "#FFE7B0", "#F5B9C2", "#E46A7E"]
    for p in (1, 2, 3):
        for i in (1, 2, 3):
            sc = p + i
            t = 0 if sc <= 3 else 1 if sc == 4 else 2 if sc == 5 else 3
            d.add(Rect(m["l"] + (p - 1) * cw + 1, m["b"] + (i - 1) * ch + 1, cw - 2, ch - 2, rx=3, ry=3, fillColor=colors.HexColor(tonos[t]), strokeColor=None))
    for k, t in enumerate(("Baja", "Media", "Alta")):
        d.add(String(m["l"] + k * cw + cw / 2, m["b"] - 9, t, fontName="Arial", fontSize=6.5, fillColor=GRIS, textAnchor="middle"))
        d.add(String(m["l"] - 3, m["b"] + k * ch + ch / 2 - 2, t, fontName="Arial", fontSize=6.5, fillColor=GRIS, textAnchor="end"))
    d.add(String(m["l"] + 1.5 * cw, 2, "Probabilidad", fontName="Arial-B", fontSize=7, fillColor=NAVY, textAnchor="middle"))
    d.add(String(2, m["b"] + 3 * ch - 8, "Impacto", fontName="Arial-B", fontSize=7, fillColor=NAVY))
    for r in D["riesgos"]:
        cx = m["l"] + (r["prob"] - 0.5) * cw
        cy = m["b"] + (r["impacto"] - 0.5) * ch
        d.add(Circle(cx, cy + 3, 7, fillColor=NAVY, strokeColor=None))
        d.add(String(cx, cy + 0.5, r["id"], fontName="Arial-B", fontSize=6.5, fillColor=colors.white, textAnchor="middle"))
        d.add(String(cx, cy - 11, r.get("corto", ""), fontName="Arial", fontSize=5.8, fillColor=TINTA, textAnchor="middle"))
    return d


# ------------------------------------------------------------------ páginas
def pie(canvas, doc):
    canvas.saveState()
    w, h = A4
    for i, c in enumerate((ROJO, ORO, NAVY, ORO)):
        canvas.setFillColor(c)
        canvas.rect(i * w / 4, h - 5, w / 4, 5, stroke=0, fill=1)
    canvas.setStrokeColor(LINEA)
    canvas.line(18 * mm, 15 * mm, w - 18 * mm, 15 * mm)
    canvas.setFillColor(ORO)
    canvas.setFont("ArialU", 8)
    canvas.drawString(18 * mm, 10.5 * mm, "♥")
    canvas.setFillColor(GRIS)
    canvas.setFont("Arial", 7)
    canvas.drawString(22 * mm, 10.5 * mm, "Elaborado por Unimauro porque creemos en el Amor de los Seres Humanos · carlos@cardenas.pe · unimauro.github.io")
    canvas.drawRightString(w - 18 * mm, 10.5 * mm, f"{doc.page}")
    canvas.drawString(18 * mm, 7 * mm, "Análisis y perspectivas del presupuesto público del Perú · Ley de Presupuesto 2027 (dictamen del 20-nov-2026) · 27-nov-2026")
    canvas.restoreState()


def build():
    doc = SimpleDocTemplate(SALIDA, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm, bottomMargin=20 * mm,
                            title="Análisis y perspectivas del presupuesto público del Perú 2027-2030", author="Unimauro",
                            subject="Ley de Presupuesto 2027: tendencia, composición y escenarios")
    s = []
    cg = D["crecimiento"]["total_2012_2027"]
    r27 = D["real_2027_sensibilidad"]

    # ---- página 1: resumen
    s += [P("ANÁLISIS · LEY DE PRESUPUESTO 2027 (DICTAMEN DEL 20-NOV-2026)", "kick"),
          P("¿Cuánto crece el presupuesto público del Perú y hacia dónde va?", "h1"),
          P("Tendencia 2012-2027, presupuesto por persona y como % del PBI, composición 2027 frente a 2026 y escenarios 2028-2030. "
            "Cada cifra indica si es <b>observada</b> (MEF, BCRP, INEI), <b>del dictamen</b> (aprobado el 20-nov-2026, aún sin publicar en El Peruano) "
            "o una <b>proyección</b> (oficial del MMM/BCRP, o supuesto propio declarado)."),
          Spacer(1, 4), P("S/ 266,5 mil millones", "cifra"),
          P(f"PIA 2027 (dictamen)<super>1</super> · +3,5 % nominal frente al PIA 2026 · entre {('+' if r27['inflacion_2pct'] > 0 else '')}{coma(r27['inflacion_2pct'] * 100)} % y {coma(r27['inflacion_3_5pct'] * 100)} % real", "cpie"),
          P("1. Resumen ejecutivo", "h2")]
    s += bullets([f"<b>{h['titulo']}.</b> {h['texto']} <font color='#7A5A00' size='7'>[{h['tipo']}]</font>" for h in D["hallazgos"]])
    s += notas([(1, fu("dictamen")), (2, fu("mef_ca")), (3, fu("mmm") + " " + F["mmm"]["nota"])])
    s.append(PageBreak())

    # ---- página 2: tendencia
    s += [P("2 · TENDENCIA 2012 → 2030", "kick"), P("Casi se triplicó en soles; descontada la inflación, +70 %", "h2"),
          P(f"De 2012 a 2027 el PIA pasó de S/ {coma(S[2012]['pia'] / 1e9)} a S/ {coma(S[2027]['pia'] / 1e9)} mil millones: +{coma(cg['nominal_pct'] * 100, 0)} % nominal, "
            f"{coma(cg['nominal_anual_pct'] * 100)} % por año. En soles de 2025 el aumento 2012-2026 (observado) es de "
            f"{coma(D['crecimiento']['total_2012_2026']['real_pct'] * 100, 1)} % ({coma(D['crecimiento']['total_2012_2026']['real_anual_pct'] * 100)} % anual).<super>1,2</super>"),
          g_tendencia(),
          P("PIA y PIM en miles de millones de soles corrientes. 2012-2026 observado; 2027 dictamen; 2028-2030 escenarios (sección 5).", "cap")]
    s += bullets([
        "<b>PIA vs PIM.</b> El presupuesto modificado (PIM) terminó en promedio 18,6 % por encima del aprobado entre 2012 y 2025 (28,1 % en 2012; 8,2 % en 2025). En 2026 ya va 16,9 % arriba (S/ 301,1 mil millones al 22-nov).",
        "<b>Quiebres.</b> 2020: el PIM saltó a S/ 217 mil millones por la pandemia y el PIA llegó a 24,2 % de un PBI que cayó. 2023-2024: el PIA creció 9,0 % y 12,1 % (mayor alza desde 2013). 2026: primer año con caída real del PIA (−1,4 %) desde 2022.",
        "<b>Estancamiento real.</b> En soles de 2025, el PIA 2027 (S/ 251,9 mil millones) es casi igual al de 2025 (S/ 251,8 mil millones), con inflación 2027 supuesta de 2 %. Con la inflación de Lima en 5,3 % interanual en octubre de 2026<super>4</super>, el resultado real podría ser menor.",
    ])
    ej = D["ejecucion"]
    r25 = S[2025]
    t = [["Ejecución (devengado/PIM)", "Total", "Gob. nacional", "Regiones", "Municipios"],
         ["Promedio 2012-2025"] + [coma(ej["ejecucion_promedio"][k] * 100) + " %" for k in ("total", "gob_nacional", "gob_regionales", "gob_locales")],
         ["2025"] + [coma(r25["ejecucion"] * 100) + " %"] + [coma(r25["ejecucion_nivel"][k] * 100) + " %" for k in ("gob_nacional", "gob_regionales", "gob_locales")],
         ["Brecha PIM/PIA promedio"] + [coma(ej["brecha_pia_pim_promedio"][k] * 100) + " %" for k in ("total", "gob_nacional", "gob_regionales", "gob_locales")]]
    s.append(tabla(t, [W * 0.32] + [W * 0.17] * 4))
    s += notas([(1, fu("mef_ca")), (2, fu("bcrp_ipc")), (4, fu("cf05"))])
    s.append(PageBreak())

    # ---- página 3: per cápita y % PBI
    s += [P("3 · POR PERSONA Y FRENTE A LA ECONOMÍA", "kick"), P("S/ 7 630 por peruano, pero menos peso en el PBI", "h2")]
    t2 = Table([[P("S/ 7 630", "cifra"), P(coma(S[2027]["pia_pct_pbi"] * 100) + " %", "cifra")],
                [P("PIA 2027 por habitante (S/ 7 211 en soles de 2025)<super>1,5</super>", "cpie"), P("PIA 2027 como % del PBI proyectado por el MMM (20,7 % en 2025)<super>3,6</super>", "cpie")],
                [g_percapita(), g_pbi()]], colWidths=[W / 2, W / 2])
    t2.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0)]))
    s += [t2, Spacer(1, 6)]
    s += bullets([
        f"Por persona, el PIA se multiplicó por {coma(S[2027]['pia_per_capita'] / S[2012]['pia_per_capita'])} desde 2012 (S/ {coma(S[2012]['pia_per_capita'], 0)} → S/ {coma(S[2027]['pia_per_capita'], 0)}); en términos reales, por {coma(S[2027]['pia_per_capita_real_2025'] / S[2012]['pia_per_capita_real_2025'], 2)}. "
        f"En 2026-2027 el valor real por persona baja frente a 2025 (S/ {coma(S[2025]['pia_per_capita_real_2025'], 0)} → S/ {coma(S[2027]['pia_per_capita_real_2025'], 0)}).",
        "Como % del PBI, el PIA 2027 (18,7 %) quedaría por debajo de todo el rango 2012-2025 (18,8 % a 24,2 %). No es un recorte: el PBI nominal proyectado crece 11 % en 2026 y 6 % en 2027 por los altos precios de exportación (términos de intercambio +16,7 % en 2026 según el MMM).",
        "El BCRP (Reporte de Inflación de setiembre de 2026) proyecta menos crecimiento real que el MMM: 3,2 % en 2026 y 3,0 % en 2027, por El Niño.<super>7</super> Con un PBI menor, el % sería algo mayor.",
        "Población: censos INEI 2017 (31 237 385) y 2025 (34 157 732); los demás años se estiman con crecimiento constante de 1,12 % anual. No es la proyección oficial del INEI año por año, que no se obtuvo.",
    ])
    s += notas([(1, fu("mef_ca")), (3, fu("mmm")), (5, fu("inei_censo")), (6, fu("bcrp_pbi")), (7, fu("bcrp_ri") + " " + F["bcrp_ri"]["nota"])])
    s.append(PageBreak())

    # ---- página 4: composición
    V = D["composicion"]["variacion_2027_vs_2026"]["total"]
    s += [P("4 · COMPOSICIÓN 2027 FRENTE A 2026", "kick"), P("Sube el gasto corriente, baja la inversión", "h2"),
          P(f"El gasto corriente llega a {coma(D['composicion']['total']['2027']['pct_corriente'] * 100)} % del PIA 2027 (61,6 % en 2024). "
            f"Sube {coma(V['corriente']['pct'] * 100)} % (S/ +{coma(V['corriente']['delta'] / 1e9)} mil millones), mientras la inversión baja {coma(-V['capital']['pct'] * 100)} % y el servicio de la deuda {coma(-V['deuda']['pct'] * 100)} %.<super>1,2</super>"),
          g_comp(), P("% del PIA. 2024-2026: MEF, Consulta Amigable; 2027: dictamen.", "cap")]
    t3 = Table([[P("Variación 2027 vs 2026 (PIA)", "h3"), P("Fuentes de financiamiento (% del PIA)", "h3")], [g_var(), g_fuente()]], colWidths=[W / 2, W / 2])
    t3.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0)]))
    s.append(t3)
    s += bullets([
        "<b>Rigidez.</b> La partida de personal (5-21) pasó de S/ 79,9 mil millones (2024) a S/ 94,0 mil millones (2026). El MEF estima que las leyes de personal aprobadas en 2021-2026 cuestan S/ 49,8 mil millones en 2027, sobre una base de S/ 14 mil millones de medidas 2011-2020 (S/ 64 mil millones en total).<super>3</super>",
        "<b>Por nivel.</b> Municipios +17,5 % (su inversión +29,5 %), Gobierno nacional +2,0 %, regiones −1,1 % (su inversión −16,7 %).",
        "<b>Por fuente.</b> Los recursos ordinarios bajan de 66,5 % a 63,0 % del total; los recursos determinados (canon, sobrecanon, regalías, FONCOMUN y otros) suben 25,6 % y pasan a 21,1 %; el endeudamiento (ROOC) baja 23,4 %. *El salto de los recursos directamente recaudados (+90 %) no está verificado y no se usa como hallazgo.",
    ])
    s += notas([(1, fu("dictamen")), (2, fu("mef_ca")), (3, fu("mmm") + " Recuadro 5, tabla 7.")])
    s.append(PageBreak())

    # ---- página 5: escenarios
    s += [P("5 · PERSPECTIVAS 2028-2030", "kick"), P("Un rango, no un número: de S/ 283 a S/ 327 mil millones en 2030", "h2"),
          P("Tres escenarios con supuestos explícitos. No son pronósticos: muestran cuánto puede moverse el PIA según ingresos, reglas fiscales y presiones de gasto."),
          g_rango(), P("PIA en miles de millones de soles corrientes. Puntos: conservador (azul), base (navy), expansivo (dorado).", "cap")]
    filas = [["", "Conservador", "Base (MMM)", "Expansivo"]]
    for i, a in enumerate((2028, 2029, 2030)):
        filas.append([f"PIA {a} (mil M)"] + [coma(E[k]["puntos"][i]["pia"] / 1e9) for k in ("conservador", "base", "expansivo")])
    filas.append(["Crecimiento anual"] + [" / ".join(coma(p["tasa"] * 100) for p in E[k]["puntos"]) + " %" for k in ("conservador", "base", "expansivo")])
    filas.append(["% del PBI 2030 (PBI MMM)"] + [coma(E[k]["puntos"][2]["pct_pbi_mmm"] * 100) + " %" for k in ("conservador", "base", "expansivo")])
    filas.append(["Por persona 2030 (S/)"] + [coma(E[k]["puntos"][2]["per_capita"], 0) for k in ("conservador", "base", "expansivo")])
    filas.append(["Supuestos"] + [Paragraph("<br/>".join("• " + x for x in E[k]["supuestos"]), st["tab"]) for k in ("conservador", "base", "expansivo")])
    s.append(tabla(filas, [W * 0.19, W * 0.27, W * 0.27, W * 0.27]))
    s += [P("Qué mueve el rango", "h3")]
    s += bullets([
        "<b>Ingresos y metales.</b> El MMM supone ingresos del gobierno general de 19,1 % del PBI en 2028-2030 y cobre de 560 ¢US$/lb. La recaudación minera de enero-setiembre de 2026 (S/ 37 mil millones) es la mayor en 25 años.<super>4</super>",
        "<b>Reglas fiscales.</b> Vigentes: déficit de 1,4 % del PBI en 2027 y 1,0 % desde 2028. La PL 0791-2026-2031-CD propone 2,4 %, 2,2 %, 1,8 % y 1,4 % (2027-2030) y suspender la regla de gasto no financiero en 2026-2027; el CF advierte un espacio extra de gasto corriente de más de S/ 28 mil millones. No se verificó si el Congreso la aprobó.<super>4</super>",
        "<b>Presión salarial y pensiones</b> (arts. 22-31; Ley 32581, ≈ S/ 8 mil millones al año según el CF), <b>gobiernos subnacionales</b> con más inversión pero 72 % de ejecución municipal, y <b>deuda</b> (28-29 % del PBI; intereses de S/ 21,3 a 28,5 mil millones entre 2026 y 2030).<super>3</super>",
        "<b>Top-down desde 2028 (arts. 46-50).</b> El Límite de Gasto Agregado Multianual (LGAM) debería anclar el PIA 2028 al escenario base. Además, el PIM de cada año terminaría entre 8,2 % y 18,6 % por encima del PIA.",
    ])
    s += notas([(3, fu("mmm")), (4, fu("cf05"))])
    s.append(PageBreak())

    # ---- página 6: riesgos y oportunidades
    s += [P("6 · RIESGOS Y OPORTUNIDADES", "kick"), P("Lo que puede salir mal y lo que se puede aprovechar", "h2")]
    mat = Table([[g_matriz(), P("Probabilidad e impacto son una valoración del autor (1 = bajo, 3 = alto), no una medición. "
                                "Los riesgos más serios combinan gasto rígido (R1) y reglas fiscales más laxas (R2): juntos pueden subir el piso del gasto de forma permanente justo cuando los ingresos dependen de precios de metales que el propio MMM espera a la baja.", "p")]],
                colWidths=[74 * mm, W - 74 * mm])
    mat.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 0)]))
    s.append(mat)
    s.append(P("Riesgos", "h3"))
    s += bullets([f"<b>{r['id']} · {r['titulo']}</b> <font color='#7A5A00' size='7'>({r['base']})</font>. {r['texto']}" for r in D["riesgos"]])
    s.append(P("Oportunidades", "h3"))
    s += bullets([f"<b>{r['id']} · {r['titulo']}</b> <font color='#7A5A00' size='7'>({r['base']})</font>. {r['texto']}" for r in D["oportunidades"]])
    s += notas([(1, fu("dictamen")), (3, fu("mmm")), (4, fu("cf05"))])
    s.append(PageBreak())

    # ---- página 7: qué mirar y metodología
    s += [P("7 · QUÉ MIRAR EN 2027", "kick"), P("Cinco indicadores para seguir el presupuesto", "h2")]
    filas = [["Indicador", "Fuente y frecuencia", "Señal de alerta"]]
    for i, r in enumerate(D["indicadores"], 1):
        filas.append([Paragraph(f"<b>{i}. {r['nombre']}</b>", st["tab"]), Paragraph(f"{r['fuente']} · {r['frecuencia']}<br/><font color='#1F3A5F' size='6.5'>{r['url']}</font>", st["tab"]), Paragraph(r["alerta"], st["tab"])])
    s.append(tabla(filas, [W * 0.32, W * 0.36, W * 0.32]))
    s += [Spacer(1, 6), P("8 · METODOLOGÍA Y FUENTES", "kick"), P("Cómo se hizo", "h2")]
    s += bullets([
        "Serie 2012-2026 de PIA, PIM y devengado: MEF, Consulta Amigable (corte 22/24-nov-2026). 2027: totales del dictamen. Real: deflactor IPC Lima promedio anual (BCRP, base 2025).",
        "Per cápita: población de los censos INEI 2017 y 2025 con interpolación/extrapolación geométrica (1,12 % anual). % del PBI: PBI nominal BCRP hasta 2025 y proyección del MMM 2027-2030 para 2026-2030.",
        "Escenarios: conservador = +2 % nominal anual (inflación meta, cero real); base = crecimiento del gasto no financiero del gobierno general del MMM (+2,7 %, +6,1 %, +6,4 %); expansivo = tendencia 2012-2027 (+7,1 % anual). Valores reales 2028-2030 con inflación de 2 %.",
        "Fuentes que <b>no</b> se pudieron obtener: los portales mef.gob.pe y bcrp.gob.pe bloquearon la descarga automática. El MMM se tomó de una copia íntegra del PDF oficial; del Reporte de Inflación de setiembre de 2026 solo se usaron las cifras de crecimiento difundidas por Andina; su proyección de inflación no se obtuvo. No se encontró un informe del Consejo Fiscal específico sobre el proyecto de presupuesto 2027; se usaron sus informes 04-2026-CF (MMM) y 05-2026-CF (cláusula de excepción).",
        "Datos y scripts: analisis/analisis.json, analisis/build_analisis.py y analisis/build_pdf.py en github.com/unimauro/ley-presupuesto-2027.",
    ])
    s.append(P("Fuentes", "h3"))
    s += [P(f"{i}. {fu(k)}" + (f" <i>{F[k]['nota']}</i>" if F[k].get("nota") else ""), "nota") for i, k in enumerate(F, 1)]
    doc.build(s, onFirstPage=pie, onLaterPages=pie)
    print("ok", SALIDA)


def tabla(filas, anchos):
    t = Table([[c if not isinstance(c, str) else Paragraph(c, st["tab"]) for c in f] for f in filas], colWidths=anchos, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), NAVY), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Arial-B"), ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LINEBELOW", (0, 1), (-1, -1), 0.4, LINEA), ("TOPPADDING", (0, 0), (-1, -1), 3), ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    # encabezado en blanco: re-render de la fila 0 con estilo blanco
    hdr = ParagraphStyle("hdr", parent=st["tab"], textColor=colors.white, fontName="Arial-B")
    t._cellvalues[0] = [Paragraph(c, hdr) if isinstance(c, str) else c for c in filas[0]]
    return KeepTogether(t)


if __name__ == "__main__":
    build()
