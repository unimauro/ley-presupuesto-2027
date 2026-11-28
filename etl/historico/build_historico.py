#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construye data/historico.json: PIA 2027 (dictamen/autógrafa) vs presupuestos 2012-2026.

Insumos (solo lectura):
  - presupuesto-universidades-peru/data/baseline/baseline.json (MEF Consulta Amigable + PBI BCRP)
  - presupuesto-universidades-peru/data/ipc.json (IPC Lima BCRP, base 2025=100)
  - etl/historico/fuente_generica.json (fuente_generica_ca.py, 2024-2026)
Uso: python3 -I etl/historico/build_historico.py
"""
import datetime as dt
import json
import os
import statistics as st

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", ".."))
PU = "/Users/unimauro/Documents/Repos/presupuesto-universidades-peru/data"
OUT = os.path.join(REPO, "data", "historico.json")
NIV = ("total", "gob_nacional", "gob_regionales", "gob_locales")
CERRADOS = range(2012, 2026)

base = json.load(open(os.path.join(PU, "baseline", "baseline.json"), encoding="utf-8"))
ipc = json.load(open(os.path.join(PU, "ipc.json"), encoding="utf-8"))
fg = json.load(open(os.path.join(HERE, "fuente_generica.json"), encoding="utf-8"))

# --- 2027: autógrafa aprobada por el Pleno el 20-nov-2026 (mismas cifras que entrega el dictamen) ---
PIA27 = {"total": 266506316735, "gob_nacional": 165604542258,
         "gob_regionales": 58832594934, "gob_locales": 42069179543}
FUENTE27 = {"1": 167836767242, "2": 17207987484, "3": 24435877342, "4": 678117850, "5": 56347566817}
GRUPO27 = {  # corriente / capital / deuda
    "gob_nacional": {"corriente": 110995034367, "capital": 25229150887, "deuda": 29380357004},
    "gob_regionales": {"corriente": 45937203718, "capital": 12561140111, "deuda": 334251105},
    "gob_locales": {"corriente": 21290672216, "capital": 19271640098, "deuda": 1506867229},
}
GRUPO27["total"] = {k: sum(GRUPO27[n][k] for n in NIV[1:]) for k in ("corriente", "capital", "deuda")}
assert sum(PIA27[n] for n in NIV[1:]) == PIA27["total"]
assert sum(FUENTE27.values()) == PIA27["total"]
for n in NIV:
    assert sum(GRUPO27[n].values()) == PIA27[n], n

# Deflactor. 2026 = promedio ene-oct (ipc.json). 2027 sin dato: supuesto = meta del BCRP (2 %, centro del rango 1-3 %).
IPC = {int(k): v for k, v in ipc["indice_promedio_anual"].items()}
INFL_SUPUESTA_2027 = 0.02
IPC[2027] = round(IPC[2026] * (1 + INFL_SUPUESTA_2027), 3)

FUENTES = {"1": ("ro", "Recursos ordinarios"), "2": ("rdr", "Recursos directamente recaudados"),
           "3": ("rooc", "Recursos por operaciones oficiales de crédito"),
           "4": ("dyt", "Donaciones y transferencias"), "5": ("rd", "Recursos determinados")}


def r(x, n=4):
    return None if x is None else round(x, n)


# ---------------- serie ----------------
serie = []
for y in range(2012, 2028):
    if y == 2027:
        fila = {"anio": y, "estado": "dictamen", "parcial": False}
        for n in NIV:
            fila[n] = {"pia": PIA27[n], "pim": None, "dev": None, "ejecucion": None, "brecha_pia_pim": None}
        fila["pbi_nominal"] = None
    else:
        a = base["anios"][str(y)]
        parcial = y == 2026
        fila = {"anio": y, "estado": "en_curso" if parcial else "cerrado", "parcial": parcial}
        for n in NIV:
            pia, pim, dev = a[n]["pia"], a[n]["pim"], a[n]["dev"]
            fila[n] = {"pia": round(pia), "pim": round(pim), "dev": round(dev),
                       "ejecucion": None if parcial else r(dev / pim),
                       "brecha_pia_pim": r(pim / pia - 1)}
        fila["pbi_nominal"] = round(a["pbi_nominal"]) if a.get("pbi_nominal") else None
    fila["pia_pct_pbi"] = r(fila["total"]["pia"] / fila["pbi_nominal"]) if fila["pbi_nominal"] else None
    fila["ipc"] = IPC[y]
    fila["pia_total_real_soles_2025"] = round(fila["total"]["pia"] * 100 / IPC[y])
    serie.append(fila)
S = {f["anio"]: f for f in serie}

# ---------------- variación 2027 vs 2026 ----------------
var = {}
for n in NIV:
    a, b = S[2026][n]["pia"], PIA27[n]
    var[n] = {"pia_2026": a, "pia_2027": b, "delta": b - a, "pct": r(b / a - 1)}
var["real_pct_total"] = r((PIA27["total"] / IPC[2027]) / (S[2026]["total"]["pia"] / IPC[2026]) - 1)
var["nota_real"] = ("Variación real con inflación 2027 supuesta de 2 % (meta del BCRP); "
                    "es referencial, no un dato observado.")
var["vs_pim_2026"] = {"pim_2026": S[2026]["total"]["pim"],
                      "pct": r(PIA27["total"] / S[2026]["total"]["pim"] - 1),
                      "nota": "PIM 2026 a 22-nov-2026; el PIA 2027 arranca por debajo de lo que 2026 terminó autorizando."}

# ---------------- crecimiento acumulado ----------------
def crec(y0, y1, n="total"):
    p0, p1 = S[y0][n]["pia"], S[y1][n]["pia"]
    nom = p1 / p0 - 1
    real = (p1 / IPC[y1]) / (p0 / IPC[y0]) - 1
    k = y1 - y0
    return {"desde": y0, "hasta": y1, "nominal_pct": r(nom), "real_pct": r(real),
            "nominal_anual_pct": r((1 + nom) ** (1 / k) - 1), "real_anual_pct": r((1 + real) ** (1 / k) - 1),
            "inflacion_acumulada_pct": r(IPC[y1] / IPC[y0] - 1)}

crecimiento = {
    "total_2012_2027": crec(2012, 2027),
    "total_2012_2026": crec(2012, 2026),
    "por_nivel_2012_2027": {n: crec(2012, 2027, n) for n in NIV[1:]},
    "metodo": ("Real = PIA deflactado con el IPC de Lima promedio anual (BCRP PN01271PM, base 2025 = 100). "
               "2026 usa el promedio ene-oct 2026. 2027 no tiene IPC: se supone 2 % de inflación "
               "(meta del BCRP) sobre 2026, por lo que el crecimiento real hasta 2027 es una estimación. "
               "El tramo 2012-2026 sí usa solo datos observados."),
}

# ---------------- ejecución y brecha ----------------
ej = [S[y]["total"]["ejecucion"] for y in CERRADOS]
br = [S[y]["total"]["brecha_pia_pim"] for y in CERRADOS]
ej_niv = {n: r(st.mean(S[y][n]["ejecucion"] for y in CERRADOS)) for n in NIV}
br_niv = {n: r(st.mean(S[y][n]["brecha_pia_pim"] for y in CERRADOS)) for n in NIV}
ejec = {"anios": "2012-2025 (cerrados)",
        "ejecucion_promedio": ej_niv, "brecha_pia_pim_promedio": br_niv,
        "ejecucion_min": {"anio": min(CERRADOS, key=lambda y: S[y]["total"]["ejecucion"]), "valor": min(ej)},
        "ejecucion_max": {"anio": max(CERRADOS, key=lambda y: S[y]["total"]["ejecucion"]), "valor": max(ej)},
        "brecha_min": {"anio": min(CERRADOS, key=lambda y: S[y]["total"]["brecha_pia_pim"]), "valor": min(br)},
        "brecha_max": {"anio": max(CERRADOS, key=lambda y: S[y]["total"]["brecha_pia_pim"]), "valor": max(br)},
        "ejecucion_2026_parcial": {"dev": S[2026]["total"]["dev"], "pim": S[2026]["total"]["pim"],
                                   "avance": r(S[2026]["total"]["dev"] / S[2026]["total"]["pim"]),
                                   "corte": "22-nov-2026"},
        "nota": "Ejecución = devengado / PIM. Brecha = PIM / PIA − 1. El PIM de cada nivel incluye "
                "transferencias entre niveles: el Gobierno Nacional suele cerrar con PIM menor a su PIA "
                "porque transfiere a regiones y municipios."}

# ---------------- fuente y genérica 2024-2027 ----------------
def grupo(gen):
    out = {"corriente": 0, "capital": 0, "deuda": 0}
    for cod, v in gen.items():
        k = {"5": "corriente", "6": "capital", "7": "deuda"}[cod.split("-")[0]]
        out[k] += round(v["pia"])
    return out

por_fuente = []
for y in (2024, 2025, 2026, 2027):
    for cod, (clave, nombre) in FUENTES.items():
        pia = FUENTE27[cod] if y == 2027 else round(fg[str(y)]["total"]["fuente"][cod]["pia"])
        por_fuente.append({"anio": y, "codigo": cod, "clave": clave, "nombre": nombre, "pia": pia})
pf = {(x["anio"], x["clave"]): x["pia"] for x in por_fuente}
fuente_var = {c: {"pia_2026": pf[(2026, c)], "pia_2027": pf[(2027, c)], "delta": pf[(2027, c)] - pf[(2026, c)],
                  "pct": r(pf[(2027, c)] / pf[(2026, c)] - 1)} for c, _ in FUENTES.values()}

por_grupo = []
for y in (2024, 2025, 2026, 2027):
    for n in NIV:
        gr = GRUPO27[n] if y == 2027 else grupo(fg[str(y)][n]["generica"])
        assert sum(gr.values()) == (PIA27[n] if y == 2027 else S[y][n]["pia"]), (y, n)
        por_grupo.append({"anio": y, "nivel": n, **gr})
pg = {(x["anio"], x["nivel"]): x for x in por_grupo}
grupo_var = {n: {k: {"pia_2026": pg[(2026, n)][k], "pia_2027": pg[(2027, n)][k],
                     "delta": pg[(2027, n)][k] - pg[(2026, n)][k],
                     "pct": r(pg[(2027, n)][k] / pg[(2026, n)][k] - 1)} for k in ("corriente", "capital", "deuda")}
             for n in NIV}

genericas_detalle = {y: {cod: {"nombre": v["nombre"], "pia": round(v["pia"])}
                         for cod, v in fg[y]["total"]["generica"].items()} for y in ("2024", "2025", "2026")}

# ---------------- hallazgos ----------------
v = var["total"]
pct = lambda x: f"{x * 100:.1f}".replace(".", ",") + " %"  # noqa: E731
mm = lambda x: f"{x / 1e9:,.1f}".replace(",", " ").replace(".", ",") + " mil millones"  # noqa: E731
c = crecimiento["total_2012_2027"]
c26 = crecimiento["total_2012_2026"]
cap = grupo_var["total"]["capital"]
deu = grupo_var["total"]["deuda"]
hallazgos = [
    {"texto": f"El PIA 2027 (S/ {mm(PIA27['total'])}) sube {pct(v['pct'])} frente al PIA 2026 "
              f"(S/ {mm(v['pia_2026'])}). Por nivel: municipios +{pct(var['gob_locales']['pct'])}, "
              f"Gobierno Nacional +{pct(var['gob_nacional']['pct'])} y regiones {pct(var['gob_regionales']['pct'])}.",
     "datos": {n: var[n] for n in NIV}},
    {"texto": f"Pero el PIA 2027 es {pct(-var['vs_pim_2026']['pct'])} menor que el PIM con el que va 2026 "
              f"(S/ {mm(S[2026]['total']['pim'])} a 22-nov): durante el año el presupuesto suele crecer.",
     "datos": var["vs_pim_2026"]},
    {"texto": f"Desde 2012 el PIA casi se triplicó en soles corrientes (+{pct(c['nominal_pct'])}). "
              f"Descontando la inflación, el aumento 2012-2026 es de {pct(c26['real_pct'])} "
              f"(≈{pct(c26['real_anual_pct'])} por año).",
     "datos": {"nominal_2012_2027": c["nominal_pct"], "real_2012_2026": c26["real_pct"],
               "real_2012_2027_estimado": c["real_pct"]}},
    {"texto": f"Entre 2012 y 2025, el PIM terminó en promedio {pct(br_niv['total'])} por encima del PIA; "
              f"en gobiernos locales, {pct(br_niv['gob_locales'])}.",
     "datos": {"brecha_promedio": br_niv}},
    {"texto": f"En esos años se ejecutó (devengó) en promedio el {pct(ej_niv['total'])} del PIM; "
              f"los gobiernos locales, solo el {pct(ej_niv['gob_locales'])}.",
     "datos": {"ejecucion_promedio": ej_niv}},
    {"texto": f"Frente al PIA 2026, el gasto corriente sube {pct(grupo_var['total']['corriente']['pct'])}, "
              f"mientras el gasto de capital (inversión) baja {pct(-cap['pct'])} y el servicio de la deuda "
              f"baja {pct(-deu['pct'])}.",
     "datos": grupo_var["total"]},
]

out = {
    "meta": {
        "generado": dt.datetime.now().isoformat(timespec="seconds"),
        "fecha_consulta": {"consulta_amigable_baseline": base["generado"][:10],
                           "consulta_amigable_fuente_generica": "2026-11-27",
                           "ipc_bcrp": "2026-11 (ene-oct 2026)"},
        "unidades": "Soles corrientes (nominales) salvo campos *_real_*; porcentajes como fracción (0,035 = 3,5 %).",
        "fuentes": [
            {"nombre": "MEF — Consulta Amigable (gasto): PIA, PIM y devengado 2012-2026 por nivel de gobierno, "
                       "fuente de financiamiento y genérica",
             "url": "https://apps5.mineco.gob.pe/transparencia/Navegador/"},
            {"nombre": "BCRPData — PBI nominal (serie PM04946AA, millones S/)",
             "url": "https://estadisticas.bcrp.gob.pe/estadisticas/series/anuales/resultados/PM04946AA/html"},
            {"nombre": "BCRPData — IPC Lima (serie PN01271PM), promedio anual, base 2025 = 100",
             "url": ipc["url"]},
            {"nombre": "Dictamen de la Comisión Bicameral de Presupuesto, PL 00002-2026-2031-CR (Ley de Presupuesto 2027)",
             "url": "https://img.lpderecho.pe/wp-content/uploads/2026/11/PL-00002-2026-2031-CR-LP-Derecho.pdf"},
            {"nombre": "Congreso — Pleno aprueba la Ley de Presupuesto 2027 (20-nov-2026)",
             "url": "https://comunicaciones.congreso.gob.pe/noticias/pleno-del-congreso-aprueba-la-ley-de-presupuesto-del-sector-publico-para-el-ano-fiscal-2027/"},
            {"nombre": "BCRP — Meta de inflación (2 % ± 1 punto), usada como supuesto para 2027",
             "url": "https://www.bcrp.gob.pe/politica-monetaria/meta-de-inflacion.html"},
        ],
        "notas": [
            "2027 = cifras aprobadas por el Pleno el 20-nov-2026 (dictamen/autógrafa); la ley aún no está publicada en El Peruano.",
            "2027 solo tiene PIA: PIM y devengado no existen todavía.",
            "2026 es parcial: PIM y devengado a 22-nov-2026; no se calcula su ejecución anual.",
            "PIA por nivel suma exactamente el total en todos los años; el PIM por nivel incluye transferencias entre niveles.",
            "Real: deflactado con IPC Lima promedio anual (base 2025=100). 2026 = promedio ene-oct; 2027 = supuesto de 2 % (meta BCRP), por eso las cifras reales que tocan 2027 son estimaciones.",
            "PBI nominal disponible solo hasta 2025; PIA como % del PBI queda null en 2026 y 2027 (no se usa proyección).",
            "Corriente = genéricas 5-xx, capital = 6-xx, deuda = 7-28 (la reserva de contingencia va en corriente 5-20 o capital 6-20 según la Consulta Amigable).",
            "Fuentes de financiamiento: códigos de fuente agregada de la Consulta Amigable (1 RO, 2 RDR, 3 ROOC, 4 DyT, 5 RD). "
            "Ojo: los RDR 2027 (S/ 17 208 M) casi duplican los de 2024-2026 (≈ S/ 8-9 mil M) y los ROOC bajan; "
            "puede deberse a reclasificaciones del proyecto; conviene verificarlo en el artículo 1 de la ley publicada.",
        ],
    },
    "serie": serie,
    "variacion_2027_vs_2026": var,
    "crecimiento": crecimiento,
    "ejecucion": ejec,
    "por_fuente": {"anios": [2024, 2025, 2026, 2027], "nivel": "total", "filas": por_fuente,
                   "variacion_2027_vs_2026": fuente_var},
    "por_grupo_gasto": {"anios": [2024, 2025, 2026, 2027], "filas": por_grupo,
                        "variacion_2027_vs_2026": grupo_var},
    "genericas_detalle_total": genericas_detalle,
    "hallazgos": hallazgos,
}
json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("escrito", OUT)
for h in hallazgos:
    print("-", h["texto"])
