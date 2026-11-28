#!/usr/bin/env python3
"""Genera chat/contexto.json para «Pregúntale a la Ley» a partir del OCR del dictamen.

Uso:
    python3 chat/build_contexto.py RUTA/all.txt

all.txt es el OCR de las 141 páginas, con cada página marcada como
"=== p-NNN.png.ocr.txt". Salida: chat/contexto.json con
  resumen      texto compacto con cifras clave (+ líneas de data/historia.json y data/historico.json si existen)
  indice       todos los artículos y disposiciones: {ref, n, tipo, t, p}
  frag         fragmentos del texto (~1100 caracteres) por artículo/disposición: {r, t, p, x}
Solo usa la biblioteca estándar.
"""
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "chat" / "contexto.json"
TAM = 1100  # caracteres por fragmento

# ---------- limpieza de páginas ----------
CABECERA = re.compile(
    r"^(CONGRESO|PER[ÚUL]|bu PER[ÚU]|Ld|SY|Y|\||COMISI[ÓO]N BICAMERAL.*|CUENTA GENERAL DE LA REP[ÚU]BLICA.*|"
    r".*Decenio de la Igualdad.*|.*A[ñn]o de la Esperanza.*|Dictamen de aprobaci[óo]n reca[íi]do.*|"
    r"00002-2026-2031-CR.*|Sector P[úu]blico para el A[ñn]o Fiscal 2027[.,]?)$"
)
PIE = re.compile(r"^\d{1,3}\s*de\s*141$")


def limpiar_pagina(txt):
    lineas = [l.rstrip() for l in txt.split("\n")]
    # quita la cabecera: todo hasta la línea "Sector Público para el Año Fiscal 2027." dentro de las primeras 16
    corte = -1
    for i, l in enumerate(lineas[:16]):
        if re.match(r"^Sector P[úu]blico para el A[ñn]o Fiscal 2027[.,]?$", l.strip()):
            corte = i
    if corte >= 0:
        lineas = lineas[corte + 1:]
    out = []
    for l in lineas:
        s = l.strip()
        if PIE.match(s) or CABECERA.match(s):
            continue
        out.append(s)
    return out


# ---------- títulos ----------
UNIDADES = {"PRIMERA": 1, "SEGUNDA": 2, "TERCERA": 3, "CUARTA": 4, "QUINTA": 5, "SEXTA": 6,
            "SETIMA": 7, "SEPTIMA": 7, "OCTAVA": 8, "NOVENA": 9}
DECENAS = {"DECIMA": 10, "VIGESIMA": 20, "TRIGESIMA": 30, "CUADRAGESIMA": 40, "QUINCUAGESIMA": 50,
           "SEXAGESIMA": 60, "SEPTUAGESIMA": 70, "OCTOGESIMA": 80, "NONAGESIMA": 90}
ESPECIALES = {"UNDECIMA": 11, "DUODECIMA": 12}


def sin_tildes(s):
    return s.translate(str.maketrans("ÁÉÍÓÚáéíóú", "AEIOUaeiou"))


def ordinal(palabras):
    w = sin_tildes(palabras).split()
    if len(w) == 1:
        return UNIDADES.get(w[0]) or DECENAS.get(w[0]) or ESPECIALES.get(w[0])
    if len(w) == 2 and w[0] in DECENAS and w[1] in UNIDADES:
        return DECENAS[w[0]] + UNIDADES[w[1]]
    return None


ORD_RE = re.compile(r"^([A-ZÁÉÍÓÚ]{5,}(?: [A-ZÁÉÍÓÚ]{5,})?)[.,]\s+(\S.*)$")
ART_RE = re.compile(r"^(?:Art[íi]culo|rt[íi]culo|A)\s+(\d{1,3})\s*[.,]\s+(\S.*)$")
NOMBRE_SECCION = {"art": "Art. {n}", "dcf": "{n}.ª DCF", "dct": "{n}.ª DCT"}
NOMBRE_LARGO = {"dcf": "Disposición Complementaria Final", "dct": "Disposición Complementaria Transitoria"}
ORD_TXT = {v: k for k, v in UNIDADES.items() if k != "SEPTIMA"}


def nombre_ordinal(n):
    d, u = divmod(n, 10)
    especiales = {10: "Décima", 11: "Undécima", 12: "Duodécima"}
    if n in especiales:
        return especiales[n]
    dec = {1: "Décima", 2: "Vigésima", 3: "Trigésima", 4: "Cuadragésima", 5: "Quincuagésima",
           6: "Sexagésima", 7: "Septuagésima", 8: "Octogésima", 9: "Nonagésima"}
    uni = {1: "primera", 2: "segunda", 3: "tercera", 4: "cuarta", 5: "quinta", 6: "sexta",
           7: "sétima", 8: "octava", 9: "novena"}
    if d == 0:
        return uni[u].capitalize()
    return dec[d] + ("" if u == 0 else " " + uni[u])


def parsear(paginas):
    """Devuelve lista de secciones {tipo, n, t, p, lineas:[(pag, linea)]}."""
    secciones = []
    modo = "art"
    ultimo = {"art": 0, "dcf": 0, "dct": 0}
    actual = None
    pendiente_titulo = False
    for pag, lineas in paginas:
        for s in lineas:
            up = sin_tildes(s.upper())
            if up.startswith("DISPOSICIONES COMPLEMENTARIAS FINALES"):
                modo = "dcf"; pendiente_titulo = False; continue
            if up.startswith("DISPOSICIONES COMPLEMENTARIAS TRANSITORIAS"):
                modo = "dct"; pendiente_titulo = False; continue
            nuevo = None
            if modo == "art":
                m = ART_RE.match(s)
                if m and 1 <= int(m.group(1)) - ultimo["art"] <= 2 and m.group(2)[:1].isupper():
                    nuevo = (int(m.group(1)), m.group(2))
            else:
                m = ORD_RE.match(s)
                if m:
                    n = ordinal(m.group(1))
                    if n and 1 <= n - ultimo[modo] <= 2:
                        nuevo = (n, m.group(2))
            if nuevo:
                ultimo[modo] = nuevo[0]
                actual = {"tipo": modo, "n": nuevo[0], "t": nuevo[1].strip(), "p": pag, "lineas": []}
                secciones.append(actual)
                pendiente_titulo = not re.search(r"[.)]$", actual["t"])
                continue
            if actual is None:
                continue
            if pendiente_titulo:
                if s and len(actual["t"]) < 260:
                    actual["t"] += " " + s
                    if re.search(r"[.)]$", s):
                        pendiente_titulo = False
                    continue
                pendiente_titulo = False
            # fin del texto normativo: firmas
            if re.match(r"^Lima, \d+ de noviembre de 2026", s):
                actual = None
                continue
            actual["lineas"].append((pag, s))
    return secciones


def unir(lineas):
    """Une líneas OCR en texto corrido conservando cortes de párrafo."""
    out = []
    for s in lineas:
        if not s:
            out.append("\n")
            continue
        if out and out[-1].endswith("-") and not out[-1].endswith(" -"):
            out[-1] = out[-1][:-1] + s
        else:
            out.append(s)
    txt = " ".join(out)
    txt = re.sub(r"[ \t]*\n[ \t\n]*", "\n", txt)
    txt = re.sub(r"[ \t]{2,}", " ", txt)
    return txt.strip()


def trocear(sec):
    """Fragmentos de ~TAM caracteres con la página donde empiezan."""
    frags = []
    buf, pag0, largo = [], None, 0
    for pag, s in sec["lineas"]:
        if pag0 is None:
            pag0 = pag
        buf.append(s)
        largo += len(s) + 1
        if largo >= TAM and (not s or re.search(r"[.;:]$", s)) or largo >= TAM * 1.4:
            frags.append((pag0, unir(buf)))
            buf, pag0, largo = [], None, 0
    if buf and unir(buf):
        if frags and largo < 250:
            p, x = frags[-1]
            frags[-1] = (p, x + "\n" + unir(buf))
        else:
            frags.append((pag0, unir(buf)))
    return frags


def ref(sec):
    return NOMBRE_SECCION[sec["tipo"]].format(n=sec["n"])


def titulo_limpio(t):
    t = re.sub(r"\s+", " ", t).strip()
    t = re.sub(r"\s+(?:[^\w(]{1,2}|[A-ZÑ])$", "", t)  # basura OCR al final
    return t.rstrip(" .,")


def resumen_base():
    return [
        "Ley de Presupuesto del Sector Público para el Año Fiscal 2027 — TEXTO SUSTITUTORIO del dictamen de la Comisión Bicameral de Presupuesto (Proposición Legislativa 00002/2026-2031-CR, 20-nov-2026). No es la ley publicada; puede cambiar en el Pleno. Texto obtenido por OCR de un PDF escaneado de 141 páginas.",
        "Estructura: 88 artículos en 11 capítulos, 91 Disposiciones Complementarias Finales (DCF) y 3 Disposiciones Complementarias Transitorias (DCT).",
        "Total del presupuesto 2027 (Art. 1.1, pág. 1): S/ 266 506 316 735.",
        "Por nivel (Art. 1, págs. 1-2): Gobierno nacional S/ 165 604 542 258; gobiernos regionales S/ 58 832 594 934; gobiernos locales S/ 42 069 179 543.",
        "Por fuente de financiamiento (Art. 2, pág. 3): Recursos Ordinarios S/ 167 836 767 242; Recursos Directamente Recaudados S/ 17 207 987 484; Recursos por Operaciones Oficiales de Crédito S/ 24 435 877 342; Donaciones y Transferencias S/ 678 117 850; Recursos Determinados S/ 56 347 566 817.",
    ]


def resumen_datos():
    """Hasta ~10 líneas de data/historia.json y data/historico.json (si existen). No los modifica."""
    lineas = []
    h = RAIZ / "data" / "historia.json"
    if h.exists():
        try:
            d = json.loads(h.read_text(encoding="utf-8"))
            per = d.get("personal", {})
            ag = per.get("aguinaldos", {})
            if ag:
                lineas.append(f"Aguinaldos ({ag.get('base')}, pág. {ag.get('pagina')}): S/ {ag.get('fiestas_patrias')} en julio y S/ {ag.get('navidad')} en diciembre.")
            es = per.get("escolaridad", {})
            if es:
                lineas.append(f"Bonificación por escolaridad ({es.get('base')}, pág. {es.get('pagina')}): S/ {es.get('monto')} en {es.get('mes')}.")
            if per.get("regla_general"):
                lineas.append("Regla general de remuneraciones: " + per["regla_general"][:300])
            td = d.get("topdown", {})
            if td.get("resumen"):
                lineas.append(f"Presupuesto top-down ({td.get('base')}): {td['resumen']}")
            un = d.get("universidades", {}).get("nuevas_art87", {})
            if un.get("texto"):
                lineas.append(f"Universidades nuevas ({un.get('base')}, pág. {un.get('pagina')}): {un['texto']}")
            ca = d.get("camisea", {}).get("universidades_art82", {})
            if ca.get("texto"):
                rep = "; ".join(f"{r['pct']} % {r['uso']}" for r in ca.get("reparto", []))
                lineas.append(f"Canon/FOCAM-Camisea en universidades ({ca.get('base')}, págs. {ca.get('paginas')}): {ca['texto']} {rep}")
            pt = d.get("por_tema", {})
            if pt.get("total_asignado_detallado"):
                lineas.append(f"La ley solo detalla con monto S/ {pt['total_asignado_detallado']:,} ({pt.get('pct_del_total')} % del total); el resto está en anexos que no vienen en el dictamen.".replace(",", " "))
            for a in d.get("alertas", [])[:1]:
                lineas.append(f"Alerta ({a.get('base')}, pág. {a.get('pagina')}): {a.get('texto', '')[:260]}")
        except Exception as e:  # noqa: BLE001
            print("aviso: no se pudo leer historia.json:", e, file=sys.stderr)
    lineas = lineas[:8]
    h2 = RAIZ / "data" / "historico.json"
    if h2.exists():
        try:
            d = json.loads(h2.read_text(encoding="utf-8"))
            fuente = "(fuente: MEF Consulta Amigable, no el dictamen)"
            trozos = []
            for x in (d.get("serie") or [])[-6:]:
                tot = (x.get("total") or {}).get("pia") if isinstance(x, dict) else None
                if x.get("anio") and isinstance(tot, (int, float)):
                    trozos.append(f"{x['anio']}: S/ {tot / 1e9:.1f} mil millones".replace(".", ","))
            if trozos:
                lineas.append(f"Presupuesto inicial (PIA) de años anteriores {fuente}: " + "; ".join(trozos) + ".")
            for hz in (d.get("hallazgos") or [])[:3]:
                if isinstance(hz, dict) and hz.get("texto"):
                    lineas.append(f"Dato histórico {fuente}: {hz['texto'][:280]}")
        except Exception as e:  # noqa: BLE001
            print("aviso: no se pudo leer historico.json:", e, file=sys.stderr)
    return lineas[:12]


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    t = Path(sys.argv[1]).read_text(encoding="utf-8")
    partes = re.split(r"^=== p-(\d+)\.png\.ocr\.txt\n", t, flags=re.M)
    paginas = [(int(partes[i]), limpiar_pagina(partes[i + 1])) for i in range(1, len(partes), 2)]
    secciones = parsear(paginas)

    indice, frag = [], []
    for sec in secciones:
        r = ref(sec)
        tit = titulo_limpio(sec["t"])
        item = {"r": r, "tipo": sec["tipo"], "n": sec["n"], "t": tit, "p": sec["p"]}
        if sec["tipo"] != "art":
            item["largo"] = f"{nombre_ordinal(sec['n'])} {NOMBRE_LARGO[sec['tipo']]}"
        indice.append(item)
        for p, x in trocear(sec):
            frag.append({"r": r, "t": tit, "p": p, "x": x})

    # control de huecos
    for tipo, total in (("art", 88), ("dcf", 91), ("dct", 3)):
        ns = {i["n"] for i in indice if i["tipo"] == tipo}
        falta = [n for n in range(1, total + 1) if n not in ns]
        print(f"{tipo}: {len(ns)}/{total}" + (f" — faltan {falta}" if falta else ""), file=sys.stderr)

    out = {
        "titulo": "Ley de Presupuesto del Sector Público para el Año Fiscal 2027 (texto sustitutorio)",
        "pdf": "ley/dictamen-ley-presupuesto-2027.pdf",
        "resumen": resumen_base() + resumen_datos(),
        "indice": indice,
        "frag": frag,
    }
    SALIDA.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{SALIDA}: {SALIDA.stat().st_size:,} bytes; {len(indice)} secciones; {len(frag)} fragmentos", file=sys.stderr)


if __name__ == "__main__":
    main()
