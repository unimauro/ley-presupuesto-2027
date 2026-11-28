#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""PIA/PIM/devengado por fuente de financiamiento (agregada) y por genérica de gasto,
total y por nivel de gobierno, años 2024-2026, desde la Consulta Amigable del MEF.

Reutiliza la navegación de presupuesto-universidades-peru/etl/gasto_consulta_amigable.py
(solo lectura) pero cachea en etl/historico/cache/ de ESTE repo.

Uso: ~/.venvs/pu-gasto/bin/python etl/historico/fuente_generica_ca.py
Salida: etl/historico/fuente_generica.json (insumo de build_historico.py)
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, "/Users/unimauro/Documents/Repos/presupuesto-universidades-peru/etl")
import gasto_consulta_amigable as g  # noqa: E402

g.CACHE = os.path.join(HERE, "cache")
OUT = os.path.join(HERE, "fuente_generica.json")
YEARS = [int(a) for a in sys.argv[1:]] or [2024, 2025, 2026]
CAMPOS = ("pia", "pim", "dev")


def limpia(rs):
    return {k: {"nombre": v["nombre"], **{c: v[c] for c in CAMPOS}} for k, v in rs.items()}


def anio(y):
    k0 = f"{y}_ActProy_root"
    R = g.root(y, "ActProy")
    out = {"total": {}}
    for dim in ("fuente", "generica"):
        _, S = g.step(k0, R, y, None, dim)
        out["total"][dim] = limpia(g.rows(S))
    k1, T = g.step(k0, R, y, None, "tipo")
    for cod, niv in (("E", "gob_nacional"), ("R", "gob_regionales"), ("M", "gob_locales")):
        out[niv] = {}
        for dim in ("fuente", "generica"):
            _, S = g.step(k1, T, y, cod, dim)
            out[niv][dim] = limpia(g.rows(S))
    return out


def main():
    data = json.load(open(OUT, encoding="utf-8")) if os.path.exists(OUT) else {}
    for y in YEARS:
        data[str(y)] = anio(y)
        t = data[str(y)]["total"]
        print(y, "fuentes:", {k: round(v["pia"] / 1e9, 2) for k, v in t["fuente"].items()},
              "| genéricas:", {k: round(v["pia"] / 1e9, 2) for k, v in t["generica"].items()}, flush=True)
    json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("escrito", OUT)


if __name__ == "__main__":
    main()
