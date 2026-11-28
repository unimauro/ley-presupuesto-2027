"""Construye analisis/analisis.json: tendencia, per cápita, % del PBI,
composición 2026-2027 y escenarios 2028-2030 del presupuesto público.

Uso:  python3 -I analisis/build_analisis.py   (desde la raíz del repo)

Insumos: data/historico.json (MEF Consulta Amigable + BCRP + dictamen) y
parámetros externos oficiales escritos abajo con su URL (MMM 2027-2030,
Consejo Fiscal, INEI, BCRP). No descarga nada: los parámetros se copiaron
a mano de los documentos citados el 27-nov-2026.
"""
import json
import os

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H = json.load(open(os.path.join(RAIZ, "data", "historico.json"), encoding="utf-8"))
MM = 1e6
MIL_M = 1e9

# ---------------------------------------------------------------- fuentes
F = {
    "mef_ca": {"nombre": "MEF, Consulta Amigable (PIA, PIM y devengado 2012-2026; vía data/historico.json)",
               "url": "https://apps5.mineco.gob.pe/transparencia/Navegador/"},
    "dictamen": {"nombre": "Dictamen de la Ley de Presupuesto 2027, PL 00002/2026-2031-CR (20-nov-2026)",
                 "url": "https://img.lpderecho.pe/wp-content/uploads/2026/11/PL-00002-2026-2031-CR-LP-Derecho.pdf"},
    "bcrp_pbi": {"nombre": "BCRPData, PBI nominal anual (PM04946AA), 2012-2025",
                 "url": "https://estadisticas.bcrp.gob.pe/estadisticas/series/anuales/resultados/PM04946AA/html"},
    "bcrp_ipc": {"nombre": "BCRPData, IPC Lima (PN01271PM), promedio anual, base 2025 = 100",
                 "url": "https://estadisticas.bcrp.gob.pe/estadisticas/series/mensuales/resultados/PN01271PM/html"},
    "mmm": {"nombre": "MEF, Marco Macroeconómico Multianual 2027-2030 (aprobado en Consejo de Ministros el 27-ago-2026), cuadros 1 y 7, recuadro 5",
            "url": "https://www.mef.gob.pe/es/marco-macroeconomico",
            "nota": "El portal del MEF bloqueó la descarga automática (Incapsula). Las cifras se tomaron del PDF oficial completo (295 p.) en la copia de https://www.contexto.org/_files/ugd/a23982_4af613ed65a94e859f00beabe3fbf5bf.pdf"},
    "cf05": {"nombre": "Consejo Fiscal, Informe N.° 05-2026-CF: opinión sobre la cláusula de excepción a las reglas macrofiscales (PL 0791-2026-2031-CD), 5-nov-2026",
             "url": "https://cf.gob.pe/documentos/informes/05-2026-opinion-clausula-excepcion/"},
    "cf04": {"nombre": "Consejo Fiscal, Informe N.° 04-2026-CF: opinión sobre el proyecto de MMM 2027-2030",
             "url": "https://cf.gob.pe/documentos/informes/informe-n-04-2026-cf-opinion-del-consejo-fiscal-sobre-el-proyecto-de-marco-macroeconomico-multianual-2027-2030/"},
    "bcrp_ri": {"nombre": "BCRP, Reporte de Inflación de setiembre de 2026 (crecimiento 2026: 3,2 %; 2027: 3,0 %), según nota de Andina del 18-set-2026",
                "url": "https://andina.pe/agencia/noticia-bcr-proyecta-economia-peruana-creceria-32-este-ano-y-3-el-2027-1092332.aspx",
                "nota": "bcrp.gob.pe bloqueó la descarga automática del reporte; no se obtuvo su proyección de inflación."},
    "inei_censo": {"nombre": "INEI, Censos Nacionales 2025: población total 34 157 732 (29-may-2026)",
                   "url": "https://www.gob.pe/institucion/inei/noticias/1399446-inei-poblacion-del-peru-totalizo-34-millones-157-mil-732-habitantes-al-2025"},
    "inei_2017": {"nombre": "INEI, Censos Nacionales 2017: población total 31 237 385 (la nota del censo 2025 indica +2,92 millones y 1,11 % anual entre 2017 y 2025)",
                  "url": "https://www.gob.pe/institucion/inei/noticias/1399446-inei-poblacion-del-peru-totalizo-34-millones-157-mil-732-habitantes-al-2025"},
}

# ------------------------------------------------------- parámetros externos
POB_2017, POB_2025 = 31_237_385, 34_157_732
TASA_POB = (POB_2025 / POB_2017) ** (1 / 8) - 1  # ≈1,12 % anual


def poblacion(anio):
    return POB_2017 * (1 + TASA_POB) ** (anio - 2017)


# MMM 2027-2030, cuadro 1 y 7 (miles de millones / millones de S/)
MMM = {
    "pbi_nominal_mil_m": {2025: 1214, 2026: 1347, 2027: 1428, 2028: 1516, 2029: 1608, 2030: 1705},
    "pbi_real_var": {2026: 3.4, 2027: 3.4, 2028: 4.0, 2029: 4.0, 2030: 4.0},
    "gnf_gg_mm": {2025: 241743, 2026: 261653, 2027: 272364, 2028: 279821, 2029: 296834, 2030: 315732},
    "gnf_gg_pct_pbi": {2025: 19.9, 2026: 19.4, 2027: 19.1, 2028: 18.5, 2029: 18.5, 2030: 18.5},
    "ingresos_gg_pct_pbi": {2025: 19.0, 2026: 19.4, 2027: 19.4, 2028: 19.1, 2029: 19.1, 2030: 19.1},
    "deficit_pct_pbi": {2025: 2.2, 2026: 1.8, 2027: 1.4, 2028: 1.0, 2029: 1.0, 2030: 1.0},
    "deuda_pct_pbi": {2025: 30.1, 2026: 29.3, 2027: 29.3, 2028: 28.9, 2029: 28.3, 2030: 27.7},
    "cobre_cusd_lb": {2025: 451, 2026: 590, 2027: 570, 2028: 560, 2029: 560, 2030: 560},
    "oro_usd_oz": {2025: 3442, 2026: 4580, 2027: 4400, 2028: 4300, 2029: 4200, 2030: 4100},
    "costo_medidas_rrhh_2021_2026_mm": {2022: 3539, 2023: 10248, 2024: 15097, 2025: 21384, 2026: 29767, 2027: 49842},
    "costo_total_medidas_rrhh_2027_mil_m": 64,
    "leyes_impacto_fiscal_2021_2026": 214,
}
CF05 = {
    "pl": "PL 0791-2026-2031-CD (cláusula de excepción por El Niño)",
    "deficit_propuesto": {2027: 2.4, 2028: 2.2, 2029: 1.8, 2030: 1.4, 2031: 1.0},
    "suspende_regla_gnf": [2026, 2027],
    "limite_gasto_corriente_real": {2026: 10.5, 2027: 6.5},
    "espacio_gasto_corriente_extra_mil_m": {2026: 17, 2027: 11, "total": 28},
    "deuda_2035_pct_pbi": 29.1, "limite_deuda_2035": 30.0,
    "inflacion_lima_oct_2026": 5.3,
    "recaudacion_minera_ene_set_2026_mil_m": 37,
    "costo_ley_32581_pensiones_docentes_mil_m_anual": 8,
    "anios_incumplimiento_reglas": 4,
    "estado": "Proyecto de ley con opinión del CF del 5-nov-2026; no se verificó si el Congreso lo aprobó.",
}
BCRP_RI = {"pbi_real_var": {2026: 3.2, 2027: 3.0}, "efecto_nino_pbi": {2026: -0.9, 2027: -1.1}}
INFL_SUPUESTO = 0.02  # meta del BCRP; solo para pasar a soles de 2025 desde 2027
INFL_ALTA = 0.035      # sensibilidad: inflación 2027 más alta (oct-2026: 5,3 % interanual)

# --------------------------------------------------------------- serie base
serie = []
for r in H["serie"]:
    a = r["anio"]
    t = r["total"]
    pbi = r["pbi_nominal"]
    fuente_pbi = "BCRP (observado)" if pbi else None
    if not pbi and a in MMM["pbi_nominal_mil_m"]:
        pbi = MMM["pbi_nominal_mil_m"][a] * MIL_M
        fuente_pbi = "MMM 2027-2030 (proyección)"
    pob = poblacion(a)
    fila = {
        "anio": a, "estado": r["estado"],
        "pia": t["pia"], "pim": t["pim"], "dev": t["dev"], "ejecucion": t["ejecucion"],
        "brecha_pia_pim": t["brecha_pia_pim"],
        "ejecucion_nivel": {k: r[k]["ejecucion"] for k in ("gob_nacional", "gob_regionales", "gob_locales")},
        "pia_nivel": {k: r[k]["pia"] for k in ("gob_nacional", "gob_regionales", "gob_locales")},
        "ipc": r["ipc"],
        "pia_real_2025": r["pia_total_real_soles_2025"],
        "pbi_nominal": pbi, "pbi_fuente": fuente_pbi,
        "pia_pct_pbi": round(t["pia"] / pbi, 4) if pbi else None,
        "pim_pct_pbi": round(t["pim"] / pbi, 4) if (pbi and t["pim"] and not r["parcial"]) else None,
        "poblacion": round(pob), "poblacion_tipo": "censo" if a in (2017, 2025) else "estimada",
        "pia_per_capita": round(t["pia"] / pob),
        "pia_per_capita_real_2025": round(r["pia_total_real_soles_2025"] / pob),
        "pim_per_capita": round(t["pim"] / pob) if t["pim"] else None,
    }
    serie.append(fila)

by = {f["anio"]: f for f in serie}
for f in serie:
    p = by.get(f["anio"] - 1)
    f["var_nominal"] = round(f["pia"] / p["pia"] - 1, 4) if p else None
    f["var_real"] = round(f["pia_real_2025"] / p["pia_real_2025"] - 1, 4) if p else None

# Sensibilidad real 2027
var_nom_27 = by[2027]["pia"] / by[2026]["pia"] - 1
real_27 = {"inflacion_2pct": round((1 + var_nom_27) / 1.02 - 1, 4),
           "inflacion_3_5pct": round((1 + var_nom_27) / 1.035 - 1, 4),
           "nota": "Inflación 2027 aún no observada. La de Lima en octubre de 2026 fue 5,3 % interanual (CF, Informe 05-2026-CF), por encima del rango meta; con 2 % (meta) el PIA 2027 sube 1,4 % real, con 3,5 % queda plano."}

# ------------------------------------------------------- composición 26 vs 27
pg = {(x["anio"], x["nivel"]): x for x in H["por_grupo_gasto"]["filas"]}
composicion = {"anios": [2024, 2025, 2026, 2027], "total": {}, "nivel": {}}
for a in composicion["anios"]:
    x = pg[(a, "total")]
    tot = x["corriente"] + x["capital"] + x["deuda"]
    composicion["total"][a] = {k: x[k] for k in ("corriente", "capital", "deuda")}
    composicion["total"][a]["pct_corriente"] = round(x["corriente"] / tot, 4)
    composicion["total"][a]["pct_capital"] = round(x["capital"] / tot, 4)
    composicion["total"][a]["pct_deuda"] = round(x["deuda"] / tot, 4)
composicion["variacion_2027_vs_2026"] = H["por_grupo_gasto"]["variacion_2027_vs_2026"]
composicion["por_nivel_var"] = {k: H["variacion_2027_vs_2026"][k] for k in ("gob_nacional", "gob_regionales", "gob_locales")}
composicion["personal_5_21"] = {a: H["genericas_detalle_total"][str(a)]["5-21"]["pia"] for a in (2024, 2025, 2026)}
composicion["reserva_contingencia"] = {a: H["genericas_detalle_total"][str(a)]["5-20"]["pia"] + H["genericas_detalle_total"][str(a)]["6-20"]["pia"] for a in (2024, 2025, 2026)}

fuentes = {}
for row in H["por_fuente"]["filas"]:
    fuentes.setdefault(row["anio"], {})[row["clave"]] = row["pia"]
fuente_pct = {a: {k: round(v / sum(d.values()), 4) for k, v in d.items()} for a, d in fuentes.items()}
composicion["fuente"] = {"pia": fuentes, "pct": fuente_pct,
                         "variacion_2027_vs_2026": H["por_fuente"]["variacion_2027_vs_2026"],
                         "advertencia_rdr": "El salto de RDR (+90 %) no está verificado (posible reclasificación); no se usa como hallazgo."}

# ------------------------------------------------------------ escenarios
pia27 = by[2027]["pia"]
g_base = {a: MMM["gnf_gg_mm"][a] / MMM["gnf_gg_mm"][a - 1] - 1 for a in (2028, 2029, 2030)}
cagr_hist = H["crecimiento"]["total_2012_2027"]["nominal_anual_pct"]
esc_def = {
    "conservador": {"nombre": "Conservador", "tasas": {a: 0.02 for a in (2028, 2029, 2030)},
                    "supuestos": ["El PIA crece solo con la inflación meta (2 % anual): cero crecimiento real.",
                                  "Precios de metales a la baja en 2027 (el MMM ya supone cobre de 590 a 560 ¢US$/lb; el Banco Mundial, citado por el CF, prevé caídas mayores) y menos canon.",
                                  "Se cumple la consolidación al 1,0 % del PBI de déficit y la rigidez salarial se paga recortando inversión."]},
    "base": {"nombre": "Base (MMM)", "tasas": g_base,
             "supuestos": ["El PIA crece al mismo ritmo que el gasto no financiero del gobierno general proyectado en el MMM 2027-2030 (+2,7 % en 2028, +6,1 % en 2029, +6,4 % en 2030).",
                           "PBI real +4,0 % anual 2028-2030 y déficit de 1,0 % del PBI desde 2028 (MMM de agosto de 2026).",
                           "Primer presupuesto top-down (LGAM, arts. 46-50) aplicado en 2028 como techo efectivo."]},
    "expansivo": {"nombre": "Expansivo", "tasas": {a: round(cagr_hist, 4) for a in (2028, 2029, 2030)},
                  "supuestos": ["El PIA sigue su tendencia 2012-2027: +7,1 % nominal anual.",
                                "Se aprueba la senda flexible de la PL 0791 (déficit 2,2 % en 2028, 1,8 % en 2029, 1,4 % en 2030) y las leyes con costo permanente (negociación colectiva, pensiones docentes) entran al presupuesto.",
                                "Precios de metales altos sostienen canon y recursos determinados."]},
}
escenarios = {}
for k, e in esc_def.items():
    v = pia27
    pts = []
    for a in (2028, 2029, 2030):
        v = v * (1 + e["tasas"][a])
        pob = poblacion(a)
        real = v / ((1 + INFL_SUPUESTO) ** (a - 2027)) / (by[2027]["ipc"] / 100)
        pts.append({"anio": a, "pia": round(v), "tasa": round(e["tasas"][a], 4),
                    "pct_pbi_mmm": round(v / (MMM["pbi_nominal_mil_m"][a] * MIL_M), 4),
                    "per_capita": round(v / pob), "real_2025": round(real)})
    escenarios[k] = {"nombre": e["nombre"], "supuestos": e["supuestos"], "puntos": pts}

pim_rango = {"brecha_min_2025": H["ejecucion"]["brecha_min"]["valor"], "brecha_prom_2012_2025": H["ejecucion"]["brecha_pia_pim_promedio"]["total"]}

def coma(x, d=1):
    return f"{x:.{d}f}".replace(".", ",")


# ------------------------------------------------------------- hallazgos
r2026 = by[2026]
h_pct = {a: by[a]["pia_pct_pbi"] for a in by}
min_hist = min((v, a) for a, v in h_pct.items() if a <= 2025)
hallazgos = [
    {"titulo": "Crece en soles, casi nada en términos reales",
     "texto": f"El PIA 2027 (S/ 266,5 mil millones) sube 3,5 % frente al PIA 2026. Descontada la inflación queda entre +1,4 % (si la inflación 2027 es 2 %) y 0 % (si es 3,5 %). En soles de 2025 es casi igual al PIA 2025: dos años sin crecimiento real.",
     "tipo": "dato del dictamen + estimación"},
    {"titulo": "Pesa menos frente a la economía",
     "texto": f"Con el PBI nominal proyectado por el MMM, el PIA equivale a {coma(h_pct[2027]*100)} % del PBI en 2027, frente a {coma(h_pct[2025]*100)} % en 2025 (observado); el mínimo 2012-2025 fue {coma(min_hist[0]*100)} % en {min_hist[1]}. El PBI nominal sube rápido por los precios de los metales.",
     "tipo": "dictamen / proyección MMM"},
    {"titulo": "Más planilla, menos obra",
     "texto": "El gasto corriente sube 6,7 % y llega a 66,9 % del PIA (61,6 % en 2024); la inversión baja 1,2 %. El MEF estima que las leyes de personal aprobadas en 2021-2026 cuestan S/ 49,8 mil millones en 2027.",
     "tipo": "dictamen + MMM"},
    {"titulo": "El presupuesto aprobado no es el final",
     "texto": "Entre 2012 y 2025 el PIM terminó, en promedio, 18,6 % por encima del PIA; en 2026 ya va 16,9 % arriba. Los municipios, que reciben +17,5 % en 2027, ejecutaron en promedio solo el 72 % de su PIM.",
     "tipo": "observado"},
    {"titulo": "2028-2030: entre S/ 283 y S/ 327 mil millones",
     "texto": "Según el escenario, el PIA 2030 iría de S/ 283 mil millones (sin crecimiento real) a S/ 327 mil millones (tendencia histórica), con S/ 309 mil millones en el escenario base del MMM. En el base y el conservador el PIA pierde peso en el PBI; en el expansivo sube a 19,2 %, aún debajo del 20,7 % de 2025.",
     "tipo": "proyección (supuestos declarados)"},
]

# ------------------------------------------- riesgos, oportunidades, indicadores
# prob / impacto: 1 (bajo) a 3 (alto). Juicio del autor, no medición.
riesgos = [
    {"id": "R1", "corto": "Planilla", "titulo": "Planilla que se fija fuera de la ley", "prob": 3, "impacto": 3,
     "base": "Arts. 22-31",
     "texto": "Los aumentos de la negociación colectiva 2026-2027 rigen desde el 1-ene-2027, pero sus montos se fijan después por decreto supremo del MEF. Se suman a S/ 49,8 mil millones de costo 2027 de leyes de personal 2021-2026 (MMM) y a la Ley 32581 de pensiones docentes (≈ S/ 8 mil millones al año, según el CF)."},
    {"id": "R2", "corto": "Reglas fiscales", "titulo": "Reglas fiscales más flexibles", "prob": 2, "impacto": 3,
     "base": "PL 0791-2026-2031-CD",
     "texto": "El MEF propuso subir el tope de déficit 2027 de 1,4 % a 2,4 % del PBI y suspender la regla de gasto no financiero en 2026-2027. El CF calcula un espacio extra de gasto corriente de más de S/ 28 mil millones y una deuda de 29,1 % del PBI en 2035, a 0,9 puntos del límite."},
    {"id": "R3", "corto": "Canon y metales", "titulo": "Canon y metales: ingresos volátiles", "prob": 2, "impacto": 2,
     "base": "Recursos determinados; 12.ª y 21.ª DCF",
     "texto": "Los recursos determinados (canon, regalías y otros) suben 25,6 % y explican buena parte del +17,5 % de los municipios. Si los precios de los metales caen, ese dinero se reduce en los años siguientes."},
    {"id": "R4", "corto": "Baja ejecución", "titulo": "Plata que llega y no se ejecuta", "prob": 3, "impacto": 2,
     "base": "Gobiernos locales",
     "texto": "Los municipios ejecutaron en promedio 72 % de su PIM (2012-2025) y su inversión sube 29,5 % en 2027. Más dinero con la misma capacidad suele terminar en saldos sin gastar u obras inconclusas."},
    {"id": "R5", "corto": "Decretos y errores", "titulo": "Gasto decidido por decreto y errores del texto", "prob": 2, "impacto": 1,
     "base": "Art. 87; 65.ª, 82.ª, 85.ª y 90.ª DCF",
     "texto": "Varias partidas se autorizan con cargo a la Reserva de Contingencia sin monto en la ley (art. 87, universidades nuevas). La 85.ª DCF dice S/ 444 655 642 en cifras y S/ 450 millones en letras; la 82.ª autoriza gasto 'durante 2026'; y faltan los anexos."},
]
oportunidades = [
    {"id": "O1", "titulo": "Presupuesto top-down desde 2028", "base": "Arts. 46-50",
     "texto": "Primero un techo multianual de gasto (LGAM), luego prioridades (Consejo de Ministros, hasta el 31-mar-2027) y revisiones de gasto (art. 50). Bien aplicado, frena la inercia."},
    {"id": "O2", "titulo": "Ingresos mineros récord para ahorrar", "base": "CF, Informe 05-2026-CF",
     "texto": "La recaudación minera sumó S/ 37 mil millones entre enero y setiembre de 2026, la mayor en 25 años (CF). Es el momento de reconstruir ahorros fiscales, no de crear gasto permanente."},
    {"id": "O3", "titulo": "Presupuestos más realistas", "base": "Consulta Amigable",
     "texto": "En 2025 la ejecución fue la más alta de la serie (93,1 %) y el PIM superó al PIA solo 8,2 %, la brecha más baja desde 2012."},
    {"id": "O4", "titulo": "Más inversión y mantenimiento locales", "base": "12.ª y 21.ª DCF",
     "texto": "La inversión municipal sube 29,5 %. La ley permite usar canon para mantenimiento (hasta 20 %) e IOARR, que se ejecutan más rápido que los proyectos grandes."},
    {"id": "O5", "titulo": "Menos dependencia de deuda", "base": "Art. 1 (fuentes)",
     "texto": "El financiamiento con endeudamiento (ROOC) baja 23,4 % y el servicio de la deuda 4,6 %. La deuda pública ronda 29 % del PBI según el MMM."},
]
indicadores = [
    {"nombre": "Avance de ejecución (devengado/PIM) por nivel", "fuente": "MEF, Consulta Amigable", "frecuencia": "Diaria (mirar cierre de mes)",
     "url": "https://apps5.mineco.gob.pe/transparencia/Navegador/", "alerta": "Municipios por debajo de 20 % a junio o de 70 % a diciembre."},
    {"nombre": "PIM vs PIA (cuánto crece el presupuesto en el año)", "fuente": "MEF, Consulta Amigable + decretos supremos en El Peruano", "frecuencia": "Mensual",
     "url": "https://apps5.mineco.gob.pe/transparencia/Navegador/", "alerta": "PIM por encima de 18,6 % sobre el PIA (promedio 2012-2025)."},
    {"nombre": "Decretos de aumentos y uso de la Reserva de Contingencia", "fuente": "El Peruano (normas legales)", "frecuencia": "Semanal",
     "url": "https://diariooficial.elperuano.pe/Normas", "alerta": "DS de negociación colectiva (arts. 22-31) y transferencias del art. 87 y DCF."},
    {"nombre": "Resultado fiscal y deuda", "fuente": "BCRP (Nota Semanal) y Consejo Fiscal", "frecuencia": "Mensual",
     "url": "https://cf.gob.pe/p/informes/", "alerta": "Déficit anualizado por encima del tope vigente (1,4 % o el que apruebe el Congreso)."},
    {"nombre": "Recaudación y precios de metales (canon)", "fuente": "SUNAT / BCRP; MEF (transferencias de canon)", "frecuencia": "Mensual",
     "url": "https://estadisticas.bcrp.gob.pe/estadisticas/series/", "alerta": "Cobre por debajo de 560 ¢US$/lb (supuesto del MMM para 2028-2030)."},
]

out = {
    "riesgos": riesgos, "oportunidades": oportunidades, "indicadores": indicadores,
    "meta": {
        "titulo": "Análisis y perspectivas de crecimiento del presupuesto público del Perú (2012-2030)",
        "generado": "2026-11-27",
        "unidades": "Soles corrientes salvo *_real_2025 (soles de 2025). Porcentajes como fracción.",
        "convenciones": {"observado": "Dato cerrado del MEF/BCRP/INEI", "dictamen": "Cifra del dictamen aprobado el 20-nov-2026 (aún no publicado en El Peruano)",
                         "proyeccion": "Proyección oficial (MMM/BCRP) o supuesto propio declarado"},
        "advertencias": [
            "2026 es parcial: PIM y devengado al 22-nov-2026.",
            "2027 solo tiene PIA (dictamen).",
            "PBI 2026-2030 = proyección del MMM 2027-2030 (agosto de 2026). El BCRP (setiembre de 2026) proyecta menor crecimiento real (3,2 % en 2026 y 3,0 % en 2027), así que el % del PBI de 2026-2027 podría ser algo mayor.",
            "Población distinta de 2017 y 2025 = interpolación/extrapolación geométrica entre los censos (1,12 % anual); no es la proyección oficial del INEI, que no se obtuvo año por año.",
            "Valores reales 2027-2030 suponen inflación de 2 % (meta BCRP); la inflación de Lima en octubre de 2026 fue 5,3 %.",
            "El salto de RDR 2027 (+90 %) no está verificado y no se usa como hallazgo.",
            "Escenarios 2028-2030: ejercicios con supuestos explícitos, no pronósticos.",
        ],
        "fuentes": F,
    },
    "hallazgos": hallazgos,
    "serie": serie,
    "crecimiento": H["crecimiento"],
    "ejecucion": H["ejecucion"],
    "real_2027_sensibilidad": real_27,
    "poblacion": {"censo_2017": POB_2017, "censo_2025": POB_2025, "tasa_anual": round(TASA_POB, 5),
                  "metodo": "Crecimiento geométrico constante entre censos, extendido a 2012-2016 y 2026-2030."},
    "composicion": composicion,
    "mmm": MMM, "cf05": CF05, "bcrp_ri": BCRP_RI,
    "escenarios": escenarios,
    "pim_rango": pim_rango,
}
dest = os.path.join(RAIZ, "analisis", "analisis.json")
with open(dest, "w", encoding="utf-8") as fh:
    json.dump(out, fh, ensure_ascii=False, indent=1)
print("ok", dest)
for k, e in escenarios.items():
    print(k, [(p["anio"], round(p["pia"] / MIL_M, 1), round(p["pct_pbi_mmm"] * 100, 1), p["per_capita"]) for p in e["puntos"]])
for f in serie:
    print(f["anio"], round(f["pia"] / MIL_M, 1), f["pia_pct_pbi"], f["pia_per_capita"], f["pia_per_capita_real_2025"], f["var_nominal"], f["var_real"])
print(real_27, composicion["total"][2027], fuente_pct[2027], fuente_pct[2026])
