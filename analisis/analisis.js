/* Análisis y perspectivas del presupuesto público 2027 — gráficos SVG propios, sin librerías. */
(function () {
  "use strict";
  var C = { rojo: "#C8102E", navy: "#1F3A5F", azul: "#5B7DB1", oro: "#D9A400", oroT: "#7A5A00", gris: "#5A6472", linea: "#E8DFD0", verde: "#2E7D5B", crema: "#FBF6EE" };
  var REDUCIDO = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var D = null;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(n, dec) {
    dec = dec || 0;
    var s = Math.abs(n).toFixed(dec).split(".");
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    return (n < 0 ? "−" : "") + s.join(",");
  }
  function milM(n, dec) { return num(n / 1e9, dec == null ? 1 : dec); }
  function pct(f, dec) { return num(f * 100, dec == null ? 1 : dec) + " %"; }
  function signo(f, dec) { return (f > 0 ? "+" : "") + pct(f, dec); }
  function $(id) { return document.getElementById(id); }
  function ancho(el) { return Math.max(300, Math.min(el.clientWidth || 600, 900)); }

  function svgOpen(w, h, titulo) {
    return '<svg class="svg" viewBox="0 0 ' + w + " " + h + '" width="' + w + '" height="' + h + '" role="img" aria-label="' + esc(titulo) + '"><title>' + esc(titulo) + "</title>";
  }
  function path(pts, sx, sy) {
    return pts.map(function (p, i) { return (i ? "L" : "M") + sx(p[0]).toFixed(1) + " " + sy(p[1]).toFixed(1); }).join(" ");
  }
  function leyenda(items) {
    return '<ul class="leyenda">' + items.map(function (it) {
      return '<li style="color:' + it[1] + '"><i class="' + (it[2] ? "punteado" : "") + '" style="background:' + it[1] + '"></i><span style="color:#5A6472">' + esc(it[0]) + "</span></li>";
    }).join("") + "</ul>";
  }

  /* ---------- 1. Tendencia 2012-2030 con banda de escenarios ---------- */
  function gTend(el) {
    var w = ancho(el), h = Math.round(Math.max(260, Math.min(w * 0.55, 400))), m = { l: 40, r: 40, t: 16, b: 28 };
    var x0 = 2012, x1 = 2030, ymax = 340;
    var sx = function (x) { return m.l + (x - x0) / (x1 - x0) * (w - m.l - m.r); };
    var sy = function (y) { return h - m.b - y / ymax * (h - m.t - m.b); };
    var s = svgOpen(w, h, "PIA y PIM 2012-2027 con escenarios 2028-2030, miles de millones de soles");
    s += '<rect x="' + sx(2027) + '" y="' + m.t + '" width="' + (sx(2030) - sx(2027)) + '" height="' + (h - m.t - m.b) + '" fill="#FFF4D6" opacity=".6"/>';
    s += '<text x="' + (sx(2028.5)) + '" y="' + (h - m.b - 8) + '" text-anchor="middle" style="fill:#7A5A00;font-weight:700">proyección</text>';
    [0, 100, 200, 300].forEach(function (v) {
      s += '<line class="eje" x1="' + m.l + '" x2="' + (w - m.r) + '" y1="' + sy(v) + '" y2="' + sy(v) + '"/><text x="' + (m.l - 6) + '" y="' + (sy(v) + 4) + '" text-anchor="end">' + v + "</text>";
    });
    var paso = w < 520 ? 3 : 2;
    for (var a = x0; a <= x1; a += paso) s += '<text x="' + sx(a) + '" y="' + (h - 8) + '" text-anchor="middle">' + a + "</text>";
    var E = D.escenarios, ini = [2027, D.serie.filter(function (r) { return r.anio === 2027; })[0].pia / 1e9];
    function pts(k) { return [ini].concat(E[k].puntos.map(function (p) { return [p.anio, p.pia / 1e9]; })); }
    var lo = pts("conservador"), hi = pts("expansivo");
    s += '<path class="f" d="' + path(hi, sx, sy) + " " + path(lo.slice().reverse(), sx, sy).replace("M", "L") + ' Z" fill="' + C.oro + '" fill-opacity=".28"/>';
    var pia = D.serie.map(function (r) { return [r.anio, r.pia / 1e9]; });
    var pim = D.serie.filter(function (r) { return r.pim && r.estado === "cerrado"; }).map(function (r) { return [r.anio, r.pim / 1e9]; });
    s += '<path class="l" d="' + path(pim, sx, sy) + '" fill="none" stroke="' + C.navy + '" stroke-width="2.5" stroke-linejoin="round"/>';
    s += '<path class="l" d="' + path(pia, sx, sy) + '" fill="none" stroke="' + C.rojo + '" stroke-width="3" stroke-linejoin="round"/>';
    var r26 = D.serie.filter(function (r) { return r.anio === 2026; })[0];
    s += '<circle class="f" cx="' + sx(2026) + '" cy="' + sy(r26.pim / 1e9) + '" r="5" fill="#fff" stroke="' + C.navy + '" stroke-width="2"/>';
    s += '<text class="f" x="' + (sx(2026) - 8) + '" y="' + (sy(r26.pim / 1e9) - 9) + '" text-anchor="end" style="fill:#1F3A5F">PIM 2026 parcial: ' + milM(r26.pim, 0) + "</text>";
    [["conservador", C.azul], ["base", C.navy], ["expansivo", C.oroT]].forEach(function (e) {
      var p = pts(e[0]), u = p[p.length - 1];
      s += '<path class="f" d="' + path(p, sx, sy) + '" fill="none" stroke="' + e[1] + '" stroke-width="' + (e[0] === "base" ? 2.5 : 1.6) + '" stroke-dasharray="6 4"/>';
      s += '<text class="f lbl" x="' + (sx(u[0]) + 6) + '" y="' + (sy(u[1]) + 4) + '" style="fill:' + e[1] + '">' + num(u[1], 0) + "</text>";
    });
    s += '<text class="f" x="' + (sx(2020) - 4) + '" y="' + (sy(217.3) - 8) + '" text-anchor="end" style="fill:#1F3A5F">pandemia</text>';
    s += '<text class="f lbl" x="' + (sx(2027) - 4) + '" y="' + (sy(266.5) + 18) + '" text-anchor="end" style="fill:#C8102E">' + num(266.5, 1) + "</text>";
    s += "</svg>";
    el.innerHTML = s + leyenda([["PIA (aprobado)", C.rojo], ["PIM (modificado, cierre)", C.navy], ["Escenario base", C.navy, 1], ["Conservador", C.azul, 1], ["Expansivo", C.oroT, 1]]) +
      "<figcaption>Miles de millones de soles corrientes. 2012-2026 observado (MEF); 2027 dictamen; 2028-2030 escenarios propios con supuestos declarados.</figcaption>";
  }

  /* ---------- 1b. Ejecución por nivel ---------- */
  function gEjec(el) {
    var w = ancho(el), fila = 46, m = { l: 118, r: 50, t: 6 }, filas = [["Total", "total"], ["Gob. nacional", "gob_nacional"], ["Regiones", "gob_regionales"], ["Municipios", "gob_locales"]];
    var h = m.t + filas.length * fila + 4, r25 = D.serie.filter(function (r) { return r.anio === 2025; })[0];
    var sx = function (v) { return m.l + v * (w - m.l - m.r); };
    var s = svgOpen(w, h, "Ejecución del PIM por nivel de gobierno: promedio 2012-2025 y 2025");
    filas.forEach(function (f, i) {
      var y = m.t + i * fila, prom = D.ejecucion.ejecucion_promedio[f[1]], v25 = f[1] === "total" ? r25.ejecucion : r25.ejecucion_nivel[f[1]];
      s += '<text x="' + (m.l - 8) + '" y="' + (y + 20) + '" text-anchor="end" style="fill:#1C2430;font-weight:600">' + esc(f[0]) + "</text>";
      s += '<rect class="bh" x="' + m.l + '" y="' + (y + 6) + '" width="' + (sx(prom) - m.l) + '" height="14" rx="3" fill="' + C.navy + '"/>';
      s += '<text x="' + (sx(prom) + 5) + '" y="' + (y + 17) + '">' + pct(prom) + "</text>";
      s += '<rect class="bh" x="' + m.l + '" y="' + (y + 23) + '" width="' + (sx(v25) - m.l) + '" height="10" rx="3" fill="' + C.rojo + '"/>';
      s += '<text x="' + (sx(v25) + 5) + '" y="' + (y + 32) + '">' + pct(v25) + "</text>";
    });
    el.innerHTML = s + "</svg>" + leyenda([["Promedio 2012-2025", C.navy], ["2025", C.rojo]]) + "<figcaption>Devengado / PIM. Fuente: MEF, Consulta Amigable.</figcaption>";
  }

  /* ---------- 2. Per cápita ---------- */
  function gPc(el) {
    var w = ancho(el), h = Math.round(Math.max(220, Math.min(w * 0.62, 320))), m = { l: 40, r: 10, t: 22, b: 26 };
    var ser = D.serie, n = ser.length, ymax = 8000, bw = (w - m.l - m.r) / n;
    var sy = function (y) { return h - m.b - y / ymax * (h - m.t - m.b); };
    var cx = function (i) { return m.l + bw * i + bw / 2; };
    var s = svgOpen(w, h, "PIA por habitante 2012-2027, soles corrientes y soles de 2025");
    [0, 2000, 4000, 6000, 8000].forEach(function (v) {
      s += '<line class="eje" x1="' + m.l + '" x2="' + (w - m.r) + '" y1="' + sy(v) + '" y2="' + sy(v) + '"/><text x="' + (m.l - 5) + '" y="' + (sy(v) + 4) + '" text-anchor="end">' + num(v / 1000, 0) + " mil</text>";
    });
    ser.forEach(function (r, i) {
      var y = sy(r.pia_per_capita);
      s += '<rect class="b" x="' + (cx(i) - bw * 0.36) + '" y="' + y + '" width="' + (bw * 0.72) + '" height="' + (h - m.b - y) + '" rx="2" fill="' + (r.anio === 2027 ? C.rojo : C.navy) + '" opacity="' + (r.anio >= 2026 ? 1 : 0.85) + '"/>';
      if (i % (w < 520 ? 5 : 3) === 0 || r.anio === 2027) s += '<text x="' + cx(i) + '" y="' + (h - 8) + '" text-anchor="middle">' + r.anio + "</text>";
    });
    var real = ser.map(function (r, i) { return [i, r.pia_per_capita_real_2025]; });
    s += '<path class="l" d="' + path(real, cx, sy) + '" fill="none" stroke="' + C.oro + '" stroke-width="2.5"/>';
    real.forEach(function (p) { s += '<circle class="f" cx="' + cx(p[0]) + '" cy="' + sy(p[1]) + '" r="2.6" fill="' + C.oro + '"/>'; });
    var u = ser[n - 1], p0 = ser[0];
    s += '<text class="lbl" x="' + cx(n - 1) + '" y="' + (sy(u.pia_per_capita) - 6) + '" text-anchor="end" style="fill:#C8102E">' + num(u.pia_per_capita) + "</text>";
    s += '<text class="lbl" x="' + cx(0) + '" y="' + (sy(p0.pia_per_capita_real_2025) - 7) + '" style="fill:#7A5A00">' + num(p0.pia_per_capita_real_2025) + "</text>";
    el.innerHTML = s + "</svg>" + leyenda([["Soles corrientes", C.navy], ["Soles de 2025 (real)", C.oro]]) + "<figcaption>PIA / población (censos INEI 2017 y 2025; resto estimado). 2027 real con inflación supuesta de 2 %.</figcaption>";
  }

  /* ---------- 3. % del PBI ---------- */
  function gPbi(el) {
    var w = ancho(el), h = Math.round(Math.max(220, Math.min(w * 0.62, 320))), m = { l: 40, r: 50, t: 22, b: 26 };
    var x0 = 2012, x1 = 2030, y0 = 0.14, y1 = 0.26;
    var sx = function (x) { return m.l + (x - x0) / (x1 - x0) * (w - m.l - m.r); };
    var sy = function (y) { return h - m.b - (y - y0) / (y1 - y0) * (h - m.t - m.b); };
    var s = svgOpen(w, h, "PIA como porcentaje del PBI, 2012-2030");
    s += '<rect x="' + sx(2025.5) + '" y="' + m.t + '" width="' + (sx(2030) - sx(2025.5)) + '" height="' + (h - m.t - m.b) + '" fill="#FFF4D6" opacity=".6"/>';
    s += '<text x="' + sx(2027.8) + '" y="' + (m.t - 6) + '" text-anchor="middle" style="fill:#7A5A00;font-weight:700">PBI proyectado</text>';
    [0.14, 0.18, 0.22, 0.26].forEach(function (v) {
      s += '<line class="eje" x1="' + m.l + '" x2="' + (w - m.r) + '" y1="' + sy(v) + '" y2="' + sy(v) + '"/><text x="' + (m.l - 5) + '" y="' + (sy(v) + 4) + '" text-anchor="end">' + num(v * 100, 0) + " %</text>";
    });
    for (var a = x0; a <= x1; a += (w < 520 ? 6 : 3)) s += '<text x="' + sx(a) + '" y="' + (h - 8) + '" text-anchor="middle">' + a + "</text>";
    var obs = D.serie.filter(function (r) { return r.anio <= 2025; }).map(function (r) { return [r.anio, r.pia_pct_pbi]; });
    var pro = D.serie.filter(function (r) { return r.anio >= 2025; }).map(function (r) { return [r.anio, r.pia_pct_pbi]; });
    s += '<path class="l" d="' + path(obs, sx, sy) + '" fill="none" stroke="' + C.navy + '" stroke-width="2.6"/>';
    s += '<path class="f" d="' + path(pro, sx, sy) + '" fill="none" stroke="' + C.rojo + '" stroke-width="2.6" stroke-dasharray="5 3"/>';
    var last = pro[pro.length - 1];
    [["conservador", C.azul], ["base", C.navy], ["expansivo", C.oroT]].forEach(function (e) {
      var p = [last].concat(D.escenarios[e[0]].puntos.map(function (q) { return [q.anio, q.pct_pbi_mmm]; })), u = p[p.length - 1];
      s += '<path class="f" d="' + path(p, sx, sy) + '" fill="none" stroke="' + e[1] + '" stroke-width="1.6" stroke-dasharray="6 4"/>';
      s += '<text class="f lbl" x="' + (sx(2030) + 4) + '" y="' + (sy(u[1]) + 4) + '" style="fill:' + e[1] + '">' + num(u[1] * 100, 1) + "</text>";
    });
    s += '<text class="lbl" x="' + sx(2020) + '" y="' + (sy(0.2417) - 7) + '" text-anchor="middle" style="fill:#1F3A5F">24,2 %</text>';
    s += '<text class="f lbl" x="' + sx(2027) + '" y="' + (sy(last[1]) + 16) + '" text-anchor="middle" style="fill:#C8102E">' + num(last[1] * 100, 1) + " %</text>";
    el.innerHTML = s + "</svg>" + leyenda([["Observado (PBI BCRP)", C.navy], ["2026-2027 con PBI del MMM", C.rojo, 1], ["Escenarios", C.oroT, 1]]) + "<figcaption>PIA / PBI nominal. 2020: el PBI cayó por la pandemia.</figcaption>";
  }

  /* ---------- 4. Composición ---------- */
  function gComp(el) {
    var w = ancho(el), fila = 40, m = { l: 46, r: 8, t: 4 }, anios = D.composicion.anios, h = m.t + anios.length * fila;
    var cols = [["pct_corriente", C.navy, "Corriente"], ["pct_capital", C.oro, "Capital (inversión)"], ["pct_deuda", C.azul, "Deuda"]];
    var s = svgOpen(w, h, "Composición del PIA: corriente, capital y deuda, 2024-2027");
    anios.forEach(function (a, i) {
      var y = m.t + i * fila, x = m.l, d = D.composicion.total[a], W = w - m.l - m.r;
      s += '<text x="' + (m.l - 6) + '" y="' + (y + 21) + '" text-anchor="end" style="fill:#1C2430;font-weight:' + (a === 2027 ? 800 : 500) + '">' + a + "</text>";
      cols.forEach(function (c) {
        var bw = d[c[0]] * W;
        s += '<rect class="bh" x="' + x + '" y="' + (y + 4) + '" width="' + bw + '" height="26" fill="' + c[1] + '"' + (a === 2027 ? ' stroke="#C8102E" stroke-width="0"' : "") + "/>";
        if (bw > 44) s += '<text x="' + (x + bw / 2) + '" y="' + (y + 21) + '" text-anchor="middle" style="fill:' + (c[1] === C.oro ? "#1C2430" : "#fff") + ';font-weight:700">' + num(d[c[0]] * 100, 1) + "</text>";
        x += bw;
      });
    });
    el.innerHTML = s + "</svg>" + leyenda(cols.map(function (c) { return [c[2], c[1]]; })) + "<figcaption>% del PIA. 2024-2026: MEF, Consulta Amigable; 2027: dictamen.</figcaption>";
  }

  function gVar(el) {
    var V = D.composicion.variacion_2027_vs_2026.total, N = D.composicion.por_nivel_var;
    var filas = [["Municipios", N.gob_locales.pct], ["Gob. nacional", N.gob_nacional.pct], ["Regiones", N.gob_regionales.pct], null,
      ["Corriente", V.corriente.pct], ["Capital", V.capital.pct], ["Deuda", V.deuda.pct], ["Total", 0.0347]];
    var w = ancho(el), fila = 28, m = { l: 104, r: 52, t: 4 }, h = m.t + filas.length * fila;
    var lim = 0.2, mid = m.l + (w - m.l - m.r) * 0.25, esc1 = (w - m.l - m.r) * 0.75 / lim;
    var s = svgOpen(w, h, "Variación del PIA 2027 frente al PIA 2026 por nivel y tipo de gasto");
    s += '<line x1="' + mid + '" x2="' + mid + '" y1="0" y2="' + h + '" stroke="#5A6472" stroke-width="1"/>';
    filas.forEach(function (f, i) {
      if (!f) return;
      var y = m.t + i * fila, v = f[1], x = v >= 0 ? mid : mid + v * esc1, bw = Math.abs(v) * esc1;
      s += '<text x="' + (m.l - 8) + '" y="' + (y + 17) + '" text-anchor="end" style="fill:#1C2430">' + esc(f[0]) + "</text>";
      s += '<rect class="bh" x="' + x + '" y="' + (y + 5) + '" width="' + Math.max(bw, 1.5) + '" height="16" rx="3" fill="' + (v >= 0 ? C.rojo : C.azul) + '"' + (v < 0 ? ' style="transform-origin:100% 0"' : "") + "/>";
      s += '<text class="lbl" x="' + (v >= 0 ? mid + bw + 5 : mid + 5) + '" y="' + (y + 17) + '" style="fill:' + (v >= 0 ? C.rojo : C.navy) + '">' + signo(v) + "</text>";
    });
    el.innerHTML = s + "</svg><figcaption>PIA 2027 (dictamen) / PIA 2026 (MEF) − 1, en soles corrientes.</figcaption>";
  }

  function gFuente(el) {
    var P = D.composicion.fuente.pct, anios = ["2026", "2027"];
    var cols = [["ro", C.navy, "Recursos ordinarios"], ["rd", C.oro, "Recursos determinados (canon y otros)"], ["rooc", C.rojo, "Endeudamiento"], ["rdr", C.azul, "Directamente recaudados*"], ["dyt", "#9AA3AF", "Donaciones"]];
    var w = ancho(el), fila = 46, m = { l: 46, r: 8, t: 4 }, h = m.t + anios.length * fila;
    var s = svgOpen(w, h, "PIA por fuente de financiamiento, 2026 y 2027");
    anios.forEach(function (a, i) {
      var y = m.t + i * fila, x = m.l, W = w - m.l - m.r;
      s += '<text x="' + (m.l - 6) + '" y="' + (y + 24) + '" text-anchor="end" style="fill:#1C2430;font-weight:700">' + a + "</text>";
      cols.forEach(function (c) {
        var bw = (P[a][c[0]] || 0) * W;
        s += '<rect class="bh" x="' + x + '" y="' + (y + 6) + '" width="' + bw + '" height="30" fill="' + c[1] + '"/>';
        if (bw > 36) s += '<text x="' + (x + bw / 2) + '" y="' + (y + 25) + '" text-anchor="middle" style="fill:' + (c[1] === C.oro ? "#1C2430" : "#fff") + ';font-weight:700">' + num(P[a][c[0]] * 100, 1) + "</text>";
        x += bw;
      });
    });
    el.innerHTML = s + "</svg>" + leyenda(cols.map(function (c) { return [c[2], c[1]]; })) + "<figcaption>*El salto de los directamente recaudados en 2027 no está verificado (posible reclasificación).</figcaption>";
  }

  /* ---------- 5. Rango de escenarios ---------- */
  function gRango(el) {
    var E = D.escenarios, anios = [2028, 2029, 2030];
    var w = ancho(el), fila = 52, m = { l: 48, r: 20, t: 24, b: 26 }, h = m.t + anios.length * fila + m.b;
    var x0 = 250, x1 = 340, sx = function (v) { return m.l + (v - x0) / (x1 - x0) * (w - m.l - m.r); };
    var s = svgOpen(w, h, "Rango de escenarios del PIA 2028-2030, miles de millones de soles");
    [260, 280, 300, 320, 340].forEach(function (v) {
      s += '<line class="eje" x1="' + sx(v) + '" x2="' + sx(v) + '" y1="' + m.t + '" y2="' + (h - m.b) + '"/><text x="' + sx(v) + '" y="' + (h - 8) + '" text-anchor="middle">' + v + "</text>";
    });
    s += '<line x1="' + sx(266.5) + '" x2="' + sx(266.5) + '" y1="' + (m.t - 6) + '" y2="' + (h - m.b) + '" stroke="#C8102E" stroke-width="2" stroke-dasharray="4 3"/>';
    s += '<text x="' + (sx(266.5) + 4) + '" y="' + (m.t - 10) + '" style="fill:#C8102E;font-weight:700">PIA 2027: 266,5</text>';
    anios.forEach(function (a, i) {
      var y = m.t + i * fila + 18, g = function (k) { return E[k].puntos[i].pia / 1e9; };
      s += '<text x="' + (m.l - 8) + '" y="' + (y + 5) + '" text-anchor="end" style="fill:#1C2430;font-weight:700">' + a + "</text>";
      s += '<rect class="bh" x="' + sx(g("conservador")) + '" y="' + (y - 7) + '" width="' + (sx(g("expansivo")) - sx(g("conservador"))) + '" height="14" rx="7" fill="' + C.oro + '" opacity=".45"/>';
      [["conservador", C.azul], ["base", C.navy], ["expansivo", C.oroT]].forEach(function (e) {
        s += '<circle class="f" cx="' + sx(g(e[0])) + '" cy="' + y + '" r="' + (e[0] === "base" ? 7 : 5) + '" fill="' + e[1] + '" stroke="#fff" stroke-width="2"/>';
      });
      s += '<text class="f" x="' + sx(g("conservador")) + '" y="' + (y + 22) + '" text-anchor="middle">' + num(g("conservador"), 0) + "</text>";
      s += '<text class="f lbl" x="' + sx(g("base")) + '" y="' + (y - 12) + '" text-anchor="middle" style="fill:#1F3A5F">' + num(g("base"), 0) + "</text>";
      s += '<text class="f" x="' + sx(g("expansivo")) + '" y="' + (y + 22) + '" text-anchor="middle">' + num(g("expansivo"), 0) + "</text>";
    });
    el.innerHTML = s + "</svg>" + leyenda([["Conservador", C.azul], ["Base (MMM)", C.navy], ["Expansivo", C.oroT]]) + "<figcaption>PIA en miles de millones de soles corrientes. Supuestos en cada tarjeta.</figcaption>";
  }

  function tarjetasEsc() {
    var E = D.escenarios;
    $("escenarios-cards").innerHTML = ["conservador", "base", "expansivo"].map(function (k) {
      var e = E[k], u = e.puntos[2];
      var tasas = e.puntos.map(function (p) { return p.anio + ": " + signo(p.tasa); }).join(" · ");
      return '<article class="esc ' + k + '"><p class="kicker" style="color:#5A6472">' + esc(e.nombre) + ' <span class="etq pro">proyección</span></p>' +
        '<p class="n">S/ ' + milM(u.pia, 0) + ' mil M</p><p style="margin:0;font-size:.88rem">PIA 2030 · ' + pct(u.pct_pbi_mmm) + " del PBI · S/ " + num(u.per_capita) + " por persona</p>" +
        '<p style="margin:6px 0 0;font-size:.8rem;color:#5A6472">' + esc(tasas) + "</p><ul>" + e.supuestos.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></article>";
    }).join("");
  }

  /* ---------- 6. Matriz de riesgos ---------- */
  function gMatriz(el) {
    var w = Math.min(ancho(el), 520), m = { l: 56, r: 10, t: 10, b: 44 }, h = Math.round(w * 0.78);
    var cw = (w - m.l - m.r) / 3, ch = (h - m.t - m.b) / 3;
    var s = svgOpen(w, h, "Matriz de riesgos: probabilidad por impacto");
    var tonos = ["#F6EEE1", "#FFE7B0", "#F5B9C2", "#E46A7E"];
    for (var p = 1; p <= 3; p++) for (var i = 1; i <= 3; i++) {
      var sc = p + i, t = sc <= 3 ? 0 : sc === 4 ? 1 : sc === 5 ? 2 : 3;
      s += '<rect x="' + (m.l + (p - 1) * cw + 1) + '" y="' + (m.t + (3 - i) * ch + 1) + '" width="' + (cw - 2) + '" height="' + (ch - 2) + '" rx="6" fill="' + tonos[t] + '"/>';
    }
    ["Baja", "Media", "Alta"].forEach(function (t, k) {
      s += '<text x="' + (m.l + k * cw + cw / 2) + '" y="' + (h - m.b + 16) + '" text-anchor="middle">' + t + "</text>";
      s += '<text x="' + (m.l - 6) + '" y="' + (m.t + (2 - k) * ch + ch / 2 + 4) + '" text-anchor="end">' + t + "</text>";
    });
    s += '<text x="' + (m.l + 1.5 * cw) + '" y="' + (h - 6) + '" text-anchor="middle" style="font-weight:700;fill:#1F3A5F">Probabilidad →</text>';
    s += '<text transform="translate(12 ' + (m.t + 1.5 * ch) + ') rotate(-90)" text-anchor="middle" style="font-weight:700;fill:#1F3A5F">Impacto →</text>';
    D.riesgos.forEach(function (r) {
      var cx = m.l + (r.prob - 0.5) * cw, cy = m.t + (3 - r.impacto + 0.5) * ch;
      s += '<g class="f"><circle cx="' + cx + '" cy="' + (cy - 8) + '" r="16" fill="' + C.navy + '"/><text x="' + cx + '" y="' + (cy - 4) + '" text-anchor="middle" style="fill:#fff;font-weight:800;font-size:12px">' + esc(r.id) + "</text>" +
        '<text x="' + cx + '" y="' + (cy + 22) + '" text-anchor="middle" style="fill:#1C2430;font-size:10.5px">' + esc(r.corto || corto(r.titulo, cw)) + "</text></g>";
    });
    el.innerHTML = s + "</svg>";
  }
  function corto(t, cw) { var n = Math.max(10, Math.floor(cw / 6.2)); return t.length > n ? t.slice(0, n - 1) + "…" : t; }

  function listas() {
    $("lista-riesgos").innerHTML = D.riesgos.map(function (r) {
      return "<li><small>" + esc(r.id) + " · " + esc(r.base) + "</small><b>" + esc(r.titulo) + "</b><p>" + esc(r.texto) + "</p></li>";
    }).join("");
    $("lista-op").innerHTML = D.oportunidades.map(function (r) {
      return "<li><small>" + esc(r.id) + " · " + esc(r.base) + "</small><b>" + esc(r.titulo) + "</b><p>" + esc(r.texto) + "</p></li>";
    }).join("");
    $("indicadores").innerHTML = D.indicadores.map(function (r, i) {
      return "<li><b>" + (i + 1) + ". " + esc(r.nombre) + '</b><span class="meta">' + esc(r.fuente) + " · " + esc(r.frecuencia) + ' · <a href="' + esc(r.url) + '" target="_blank" rel="noopener">abrir</a></span><div class="al">Señal de alerta: ' + esc(r.alerta) + "</div></li>";
    }).join("");
    var tipos = { "observado": "obs", "dato del dictamen + estimación": "dic", "dictamen / proyección MMM": "pro", "dictamen + MMM": "dic", "proyección (supuestos declarados)": "pro" };
    $("hallazgos").innerHTML = D.hallazgos.map(function (hh) {
      return "<li><b>" + esc(hh.titulo) + '</b><span>' + esc(hh.texto) + '</span> <span class="etq ' + (tipos[hh.tipo] || "obs") + '">' + esc(hh.tipo) + "</span></li>";
    }).join("");
    $("advertencias").innerHTML = D.meta.advertencias.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
    $("fuentes").innerHTML = Object.keys(D.meta.fuentes).map(function (k) {
      var f = D.meta.fuentes[k];
      return '<li><a href="' + esc(f.url) + '" target="_blank" rel="noopener">' + esc(f.nombre) + "</a>" + (f.nota ? " <small>(" + esc(f.nota) + ")</small>" : "") + "</li>";
    }).join("");
    var filas = D.serie.map(function (r) {
      return "<tr><td>" + r.anio + "</td><td>" + milM(r.pia) + "</td><td>" + (r.pim ? milM(r.pim) : "—") + "</td><td>" + (r.dev ? milM(r.dev) : "—") + "</td><td>" + (r.ejecucion ? pct(r.ejecucion) : "—") +
        "</td><td>" + milM(r.pia_real_2025) + "</td><td>" + (r.var_real == null ? "—" : signo(r.var_real)) + "</td><td>" + (r.pia_pct_pbi ? pct(r.pia_pct_pbi) : "—") + "</td></tr>";
    }).join("");
    $("t-serie").innerHTML = '<table class="tabla"><thead><tr><th>Año</th><th>PIA</th><th>PIM</th><th>Devengado</th><th>Ejec.</th><th>PIA real (S/ 2025)</th><th>Var. real</th><th>PIA/PBI</th></tr></thead><tbody>' + filas + "</tbody></table><p style=\"font-size:.8rem\">Miles de millones de soles.</p>";
  }

  /* ---------- animación ---------- */
  var vistos = {};
  function prepararAnim(fig) {
    var paths = fig.querySelectorAll(".l");
    for (var i = 0; i < paths.length; i++) {
      var L = paths[i].getTotalLength ? paths[i].getTotalLength() : 0;
      paths[i].style.strokeDasharray = L;
      paths[i].style.strokeDashoffset = (REDUCIDO || vistos[fig.id]) ? 0 : L;
    }
    if (REDUCIDO || vistos[fig.id]) fig.classList.add("on");
  }
  function activar(fig) {
    vistos[fig.id] = true;
    fig.classList.add("on");
    var paths = fig.querySelectorAll(".l");
    for (var i = 0; i < paths.length; i++) paths[i].style.strokeDashoffset = 0;
  }

  var GRAFS = { "g-tend": gTend, "g-ejec": gEjec, "g-pc": gPc, "g-pbi": gPbi, "g-comp": gComp, "g-var": gVar, "g-fuente": gFuente, "g-rango": gRango, "g-matriz": gMatriz };
  function dibujar() {
    Object.keys(GRAFS).forEach(function (id) { var el = $(id); if (!el) return; GRAFS[id](el); prepararAnim(el); });
  }

  function init() {
    listas();
    tarjetasEsc();
    dibujar();
    if ("IntersectionObserver" in window && !REDUCIDO) {
      var io = new IntersectionObserver(function (ents) {
        ents.forEach(function (e) { if (e.isIntersecting) { requestAnimationFrame(function () { activar(e.target); }); io.unobserve(e.target); } });
      }, { threshold: 0.25 });
      Object.keys(GRAFS).forEach(function (id) { var el = $(id); if (el && !vistos[id]) io.observe(el); });
    } else {
      Object.keys(GRAFS).forEach(function (id) { var el = $(id); if (el) activar(el); });
    }
    var t = null, w0 = window.innerWidth;
    window.addEventListener("resize", function () {
      if (Math.abs(window.innerWidth - w0) < 30) return;
      w0 = window.innerWidth; clearTimeout(t); t = setTimeout(dibujar, 200);
    });
  }

  /* Yape */
  var yb = $("yape-btn");
  if (yb) yb.addEventListener("click", function () {
    var box = $("yape-box"), abierto = yb.getAttribute("aria-expanded") === "true";
    yb.setAttribute("aria-expanded", String(!abierto)); box.hidden = abierto;
  });

  fetch("analisis/analisis.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) { D = j; init(); })
    .catch(function () { $("hallazgos").innerHTML = '<li>No se pudieron cargar los datos. Descarga el <a href="assets/analisis-perspectivas-2027.pdf">PDF</a>.</li>'; });
})();
