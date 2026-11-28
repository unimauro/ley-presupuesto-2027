/* Escena «¿Cómo ha cambiado? 2012→2027» y pendientes 2026→2027. Lee data/historico.json; si falla, la escena queda oculta. */
(function () {
  'use strict';
  var P = window.PRESU; if (!P) return;
  var esc = P.esc, num = P.num, arr = P.arr, miles = P.miles, NB = P.NB, REDUCE = P.REDUCE;
  var NIVELES = [['gob_nacional', 'Nacional', 'Gobierno nacional'], ['gob_regionales', 'Regiones', 'Gobiernos regionales'], ['gob_locales', 'Municipios', 'Gobiernos locales']];
  function $(id) { return document.getElementById(id); }
  function obj(x) { return (x && typeof x === 'object' && !Array.isArray(x)) ? x : {}; }
  function M(s) { var n = num(s); return n == null ? null : n / 1e6; }               // soles → millones
  function fmt(s) { var m = M(s); return m == null ? '—' : P.fmtM(m); }
  function pf(f, dec, signo) {                                                      // fracción → "3,5 %"
    var n = num(f); if (n == null) return '—';
    var v = n * 100, d = dec != null ? dec : (Math.abs(v) < 10 ? 1 : 0);
    return (signo && v > 0 ? '+' : '') + (v < 0 ? '−' : '') + miles(Math.abs(v), d) + NB + '%';
  }
  function milM(s) { var m = M(s); return m == null ? '—' : miles(m / 1000, 1) + NB + 'mil' + NB + 'M'; }

  function iniciar(h) {
    h = obj(h);
    var serie = arr(h.serie).filter(function (s) { return s && num(s.anio) != null && obj(s.total).pia != null; }).sort(function (a, b) { return a.anio - b.anio; });
    var sec = $('historia');
    if (serie.length < 3) return;
    sec.hidden = false;
    var v = obj(h.variacion_2027_vs_2026), vt = obj(v.total);
    if (num(vt.pct) != null) P.cifra('hist-cifra', pf(vt.pct, 1, true), 'sube el presupuesto inicial frente a 2026: ' + (num(vt.delta) >= 0 ? '+' : '') + fmt(vt.delta) + '.');

    P.seguro('linea', function () { grafLinea(serie, h); });
    P.seguro('hallazgos', function () { hallazgos(h); });
    P.seguro('agrupadas', function () { agrupadas(serie, v); });
    P.seguro('ejecucion', function () { ejecucion(obj(h.ejecucion)); });
    P.seguro('slope', function () { slope(obj(h.por_grupo_gasto)); });
    P.seguro('metodo', function () { metodo(h); });
    P.revelar();
  }

  /* ---- línea PIA / PIM / devengado ---- */
  function grafLinea(serie, h) {
    var caja = $('grafico-linea');
    var series = [
      { k: 'pia', n: 'Presupuesto inicial (PIA)', c: '#1F3A5F', w: 3.2 },
      { k: 'pim', n: 'Presupuesto final (PIM)', c: '#C8102E', w: 2.4 },
      { k: 'dev', n: 'Gastado (devengado)', c: '#D9A400', w: 2.4 }
    ];
    $('linea-ley').innerHTML = series.map(function (s) { return '<li><span class="raya" style="background:' + s.c + '"></span>' + esc(s.n) + '</li>'; }).join('') + '<li><span class="raya punteada"></span>2026 parcial</li>';
    function dibuja() {
      var W = Math.max(300, caja.clientWidth || 340), H = W < 500 ? 250 : 300;
      var ml = 34, mr = 16, mt = 26, mb = 26, iw = W - ml - mr, ih = H - mt - mb;
      var a0 = serie[0].anio, a1 = serie[serie.length - 1].anio;
      var maxV = 0; serie.forEach(function (s) { series.forEach(function (x) { var val = num(obj(s.total)[x.k]); if (val) maxV = Math.max(maxV, val); }); });
      var paso = 50e9, top = Math.ceil(maxV / paso) * paso;
      function X(a) { return ml + (a - a0) / (a1 - a0) * iw; }
      function Y(val) { return mt + ih - val / top * ih; }
      var g = '';
      for (var t = 0; t <= top; t += paso) {
        g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(t).toFixed(1) + '" y2="' + Y(t).toFixed(1) + '" class="eje-l"/>' +
          '<text x="' + (ml - 4) + '" y="' + (Y(t) + 3.5).toFixed(1) + '" text-anchor="end" class="eje-t">' + (t / 1e9) + '</text>';
      }
      g += '<text x="' + ml + '" y="12" class="eje-t">mil millones de S/</text>';
      var cada = iw < 420 ? 3 : 1;
      serie.forEach(function (s, i) {
        if ((s.anio - a0) % cada === 0 || s.anio === a1) g += '<text x="' + X(s.anio).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" class="eje-t' + (s.anio === a1 ? ' fuerte' : '') + '">' + s.anio + '</text>';
      });
      var lineas = series.map(function (x, si) {
        var pts = serie.filter(function (s) { return num(obj(s.total)[x.k]) != null; });
        if (pts.length < 2) return '';
        var firmes = pts.filter(function (s) { return !s.parcial; });
        var dFirme = firmes.map(function (s, i) { return (i ? 'L' : 'M') + X(s.anio).toFixed(1) + ' ' + Y(s.total[x.k]).toFixed(1); }).join(' ');
        var parc = '';
        var ip = pts.findIndex(function (s) { return s.parcial; });
        if (ip > 0) {
          var a = pts[ip - 1], b = pts[ip];
          parc = '<path d="M' + X(a.anio).toFixed(1) + ' ' + Y(a.total[x.k]).toFixed(1) + ' L' + X(b.anio).toFixed(1) + ' ' + Y(b.total[x.k]).toFixed(1) + '" stroke="' + x.c + '" stroke-width="' + x.w + '" stroke-dasharray="4 4" fill="none" class="parcial"/>' +
            '<circle cx="' + X(b.anio).toFixed(1) + '" cy="' + Y(b.total[x.k]).toFixed(1) + '" r="4" fill="#fff" stroke="' + x.c + '" stroke-width="2"/>';
          if (ip + 1 < pts.length && x.k === 'pia') {
            var c = pts[ip + 1];
            parc += '<path d="M' + X(b.anio).toFixed(1) + ' ' + Y(b.total[x.k]).toFixed(1) + ' L' + X(c.anio).toFixed(1) + ' ' + Y(c.total[x.k]).toFixed(1) + '" stroke="' + x.c + '" stroke-width="' + x.w + '" fill="none" class="parcial"/>';
          }
        }
        return '<path d="' + dFirme + '" stroke="' + x.c + '" stroke-width="' + x.w + '" fill="none" stroke-linejoin="round" stroke-linecap="round" class="trazo" pathLength="1" style="--d:' + (si * 250) + 'ms"/>' + parc;
      }).join('');
      // área PIA suave
      var area = 'M' + X(a0) + ' ' + Y(0) + ' ' + serie.map(function (s) { return 'L' + X(s.anio).toFixed(1) + ' ' + Y(s.total.pia).toFixed(1); }).join(' ') + ' L' + X(a1) + ' ' + Y(0) + ' Z';
      var ult = serie[serie.length - 1];
      var marca = '<circle cx="' + X(ult.anio).toFixed(1) + '" cy="' + Y(ult.total.pia).toFixed(1) + '" r="7" class="punto-27"/>' +
        '<line x1="' + X(ult.anio).toFixed(1) + '" x2="' + X(ult.anio).toFixed(1) + '" y1="' + (Y(ult.total.pia) + 8).toFixed(1) + '" y2="' + (mt + ih - 30) + '" class="guia-27"/>' +
        '<text x="' + (X(ult.anio) - 4).toFixed(1) + '" y="' + (mt + ih - 16) + '" text-anchor="end" class="etq-27">' + ult.anio + ': ' + esc(milM(ult.total.pia)) + '</text>';
      var zonas = serie.map(function (s, i) {
        var x0 = i ? (X(serie[i - 1].anio) + X(s.anio)) / 2 : ml, x1 = i < serie.length - 1 ? (X(s.anio) + X(serie[i + 1].anio)) / 2 : W - mr;
        var tt = s.anio + (s.parcial ? ' (parcial, al corte)' : '') + '\nPIA: ' + fmt(s.total.pia) + (s.total.pim != null ? '\nPIM: ' + fmt(s.total.pim) : '') + (s.total.dev != null ? '\nGastado: ' + fmt(s.total.dev) : '') +
          (s.total.ejecucion != null && !s.parcial ? '\nEjecución: ' + pf(s.total.ejecucion) : '');
        return '<rect x="' + x0.toFixed(1) + '" y="' + mt + '" width="' + (x1 - x0).toFixed(1) + '" height="' + ih + '" fill="transparent" data-tip="' + esc(tt) + '"/>';
      }).join('');
      caja.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="' + H + '" role="img" aria-label="' + esc('Presupuesto inicial de ' + a0 + ' a ' + a1 + ': de ' + fmt(serie[0].total.pia) + ' a ' + fmt(ult.total.pia) + '.') + '">' +
        g + '<path d="' + area + '" class="area-pia"/>' + lineas + marca + zonas + '</svg>';
    }
    dibuja();
    var tmo; window.addEventListener('resize', function () { clearTimeout(tmo); tmo = setTimeout(function () { var dib = caja.classList.contains('dibuja'); dibuja(); if (dib) caja.classList.add('dibuja'); }, 200); });
    P.cuandoVisible(caja, function () { caja.classList.add('dibuja'); }, 0.3);
    var notas = arr(obj(h.meta).notas);
    $('linea-pie').textContent = 'Toca un año para ver las cifras. 2026: al ' + (obj(obj(h.ejecucion).ejecucion_2026_parcial).corte || 'corte') + '. 2027 solo tiene presupuesto inicial.';
  }

  /* ---- tarjetas de hallazgos (cifras calculadas en el JSON) ---- */
  function hallazgos(h) {
    var cr = obj(obj(h.crecimiento).total_2012_2026), ej = obj(h.ejecucion), ep = obj(ej.ejecucion_promedio), bp = obj(ej.brecha_pia_pim_promedio);
    var v = obj(h.variacion_2027_vs_2026), vp = obj(v.vs_pim_2026);
    var c = [];
    if (num(cr.real_pct) != null) c.push({ i: '📈', n: pf(cr.real_pct, 0, true), t: 'más que en ' + (cr.desde || 2012) + ', ya sin inflación (hasta ' + (cr.hasta || 2026) + ').' });
    if (num(obj(v.gob_locales).pct) != null) c.push({ i: '🏘️', n: pf(v.gob_locales.pct, 1, true), t: 'para municipios en 2027. Regiones: ' + pf(obj(v.gob_regionales).pct, 1, true) + '.' });
    if (num(ep.total) != null) c.push({ i: '✅', n: pf(ep.total, 0), t: 'se llega a gastar en promedio (' + (ej.anios || '2012-2025').replace(/\s*\(.*\)/, '') + '). Municipios: ' + pf(ep.gob_locales, 0) + '.' });
    if (num(bp.gob_locales) != null) c.push({ i: '🎈', n: pf(bp.gob_locales, 0, true), t: 'crece durante el año el presupuesto municipal (PIM frente al PIA).' });
    if (num(vp.pct) != null) c.push({ i: '⚖️', n: pf(vp.pct, 1, true), t: 'el inicial 2027 frente al PIM con que va 2026.' });
    var full = arr(h.hallazgos).map(function (x) { return x && x.texto; }).filter(Boolean);
    $('hallazgos').innerHTML = c.map(function (x, k) {
      return '<li class="revela" style="--d:' + (k * 90) + 'ms"><span class="h-ico" aria-hidden="true">' + x.i + '</span><strong>' + esc(x.n) + '</strong><span>' + esc(x.t) + '</span></li>';
    }).join('');
    if (full.length) {
      var met = $('hist-metodo');
      met.insertAdjacentHTML('afterbegin', full.map(function (t) { return '<li>📌 ' + esc(t) + '</li>'; }).join(''));
    }
  }

  /* ---- barras agrupadas por nivel 2024→2027 ---- */
  function agrupadas(serie, v) {
    var anios = serie.slice(-4);
    var caja = $('agrupadas');
    var max = 0;
    anios.forEach(function (s) { NIVELES.forEach(function (n) { max = Math.max(max, num(obj(s[n[0]]).pia) || 0); }); });
    if (!max) { caja.closest('.bloque').hidden = true; return; }
    caja.innerHTML = NIVELES.map(function (n, ni) {
      var p = obj(v[n[0]]).pct, col = P.COL_NIVEL[ni];
      return '<div class="grupo"><div class="grupo-cab"><strong>' + esc(n[1]) + '</strong>' + (num(p) != null ? '<span class="var ' + (p >= 0 ? 'v-sube' : 'v-baja') + '">' + (p >= 0 ? '▲ ' : '▼ ') + esc(pf(p, 1, true)) + '</span>' : '') + '</div>' +
        '<div class="grupo-barras">' + anios.map(function (s, k) {
          var val = num(obj(s[n[0]]).pia) || 0, hgt = val / max * 100;
          return '<div class="gb" data-tip="' + esc(n[2] + ' · ' + s.anio + '\nPIA: ' + fmt(val)) + '"><span class="gb-v">' + esc(miles(val / 1e9, 0)) + '</span><span class="gb-pista"><span class="gb-barra" style="--h:' + hgt.toFixed(1) + '%;background:' + col + ';opacity:' + (0.45 + 0.55 * (k + 1) / anios.length).toFixed(2) + ';--d:' + (k * 90 + ni * 120) + 'ms"></span></span><span class="gb-a">' + String(s.anio).slice(2) + '</span></div>';
        }).join('') + '</div></div>';
    }).join('') + '<p class="nota">Presupuesto inicial (PIA) en mil millones de S/. Años 20' + String(anios[0].anio).slice(2) + '–' + String(anios[anios.length - 1].anio).slice(2) + '.</p>';
    P.cuandoVisible(caja, function () { caja.classList.add('crece'); }, 0.3);
  }

  /* ---- ejecución / brecha por nivel ---- */
  function ejecucion(ej) {
    var caja = $('ejecucion'), ep = obj(ej.ejecucion_promedio), bp = obj(ej.brecha_pia_pim_promedio);
    if (num(ep.total) == null) { caja.closest('.bloque').hidden = true; return; }
    var filas = [['total', 'Total', '#5A6472']].concat(NIVELES.map(function (n, i) { return [n[0], n[1], P.COL_NIVEL[i]]; }));
    function pinta(modo) {
      var src = modo === 'brecha' ? bp : ep, max = modo === 'brecha' ? Math.max.apply(null, filas.map(function (f) { return num(src[f[0]]) || 0; })) : 1;
      caja.classList.remove('crece');
      caja.innerHTML = filas.map(function (f, i) {
        var val = num(src[f[0]]); if (val == null) return '';
        return '<div class="bh" data-tip="' + esc(f[1] + '\n' + (modo === 'brecha' ? 'El PIM termina ' + pf(val, 1, true) + ' sobre el PIA' : 'Gastado: ' + pf(val, 1) + ' del PIM')) + '"><span class="bh-l">' + esc(f[1]) + '</span><span class="bh-pista">' +
          '<span class="bh-barra" style="--w:' + Math.max(1, val / max * 100).toFixed(1) + '%;background:' + f[2] + ';--d:' + (i * 120) + 'ms"></span></span><strong class="bh-v">' + esc(modo === 'brecha' ? pf(val, 0, true) : pf(val, 0)) + '</strong></div>';
      }).join('');
      void caja.offsetWidth; requestAnimationFrame(function () { caja.classList.add('crece'); });
      var p26 = obj(ej.ejecucion_2026_parcial);
      $('ejecucion-pie').textContent = modo === 'brecha'
        ? 'Cuánto más termina autorizándose durante el año (PIM) frente al presupuesto inicial (PIA). Promedio ' + (ej.anios || '') + '.'
        : 'Gastado (devengado) sobre el presupuesto final. Promedio ' + (ej.anios || '') + '.' + (num(p26.avance) != null ? ' 2026 va en ' + pf(p26.avance, 0) + ' al ' + (p26.corte || 'corte') + ' (año en curso).' : '');
    }
    document.querySelectorAll('[data-ejec]').forEach(function (b) {
      b.addEventListener('click', function () { document.querySelectorAll('[data-ejec]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); }); pinta(b.dataset.ejec); });
    });
    var primera = true;
    P.cuandoVisible(caja, function () { if (primera) { primera = false; pinta('ejecucion'); } }, 0.3);
  }

  /* ---- slope corriente / capital / deuda 2026→2027 (escena «¿Sueldos, obras o deudas?») ---- */
  function slope(pg) {
    var vt = obj(obj(pg.variacion_2027_vs_2026).total);
    var claves = [['corriente', 'Corriente'], ['capital', 'Capital'], ['deuda', 'Deuda']];
    if (!claves.every(function (k) { return num(obj(vt[k[0]]).pia_2026) != null; })) return;
    var caja = $('slope'); $('slope-caja').hidden = false;
    var W = 360, H = 230, x0 = 100, x1 = 236, mt = 30, mb = 18;
    var max = 0; claves.forEach(function (k) { max = Math.max(max, vt[k[0]].pia_2026, vt[k[0]].pia_2027); });
    function Y(v) { return mt + (H - mt - mb) * (1 - v / max); }
    var lineas = claves.map(function (k, i) {
      var o = vt[k[0]], c = P.COL_TIPO[k[0]], y0 = Y(o.pia_2026), y1 = Y(o.pia_2027);
      var tip = k[1] + '\n2026: ' + fmt(o.pia_2026) + '\n2027: ' + fmt(o.pia_2027) + '\n' + pf(o.pct, 1, true);
      return '<g data-tip="' + esc(tip) + '"><line x1="' + x0 + '" y1="' + y0.toFixed(1) + '" x2="' + x1 + '" y2="' + y1.toFixed(1) + '" stroke="' + c + '" stroke-width="4" stroke-linecap="round" class="trazo" pathLength="1" style="--d:' + (i * 200) + 'ms"/>' +
        '<circle cx="' + x0 + '" cy="' + y0.toFixed(1) + '" r="5" fill="' + c + '"/><circle cx="' + x1 + '" cy="' + y1.toFixed(1) + '" r="6" fill="' + c + '"/>' +
        '<text x="' + (x0 - 9) + '" y="' + (y0 + 4).toFixed(1) + '" text-anchor="end" class="sl-t">' + esc(k[1]) + ' ' + esc(milM(o.pia_2026).replace(NB + 'mil' + NB + 'M', '')) + '</text>' +
        '<text x="' + (x1 + 9) + '" y="' + (y1 + 4).toFixed(1) + '" class="sl-t"><tspan class="sl-n">' + esc(milM(o.pia_2027).replace(NB + 'mil' + NB + 'M', '')) + '</tspan> <tspan fill="' + (o.pct >= 0 ? '#1D5C41' : '#9E0C24') + '" font-weight="800">' + esc(pf(o.pct, 1, true)) + '</tspan></text></g>';
    }).join('');
    caja.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="' + esc(claves.map(function (k) { return k[1] + ' ' + pf(vt[k[0]].pct, 1, true); }).join(', ') + ' frente a 2026') + '">' +
      '<text x="' + x0 + '" y="16" text-anchor="middle" class="eje-t fuerte">2026</text><text x="' + x1 + '" y="16" text-anchor="middle" class="eje-t fuerte">2027</text>' +
      '<line x1="' + x0 + '" x2="' + x0 + '" y1="' + (mt - 6) + '" y2="' + (H - mb) + '" class="eje-l"/><line x1="' + x1 + '" x2="' + x1 + '" y1="' + (mt - 6) + '" y2="' + (H - mb) + '" class="eje-l"/>' + lineas + '</svg>';
    $('slope-nota').textContent = 'Comparación del presupuesto inicial (PIA) 2026 y 2027, en mil millones de S/. Fuente: MEF, Consulta Amigable, y el dictamen.';
    P.cuandoVisible(caja, function () { caja.classList.add('dibuja'); }, 0.3);
  }

  function metodo(h) {
    var m = obj(h.meta), items = [];
    arr(m.notas).forEach(function (t) { items.push(/RDR/.test(t) ? '⚠️ ' + t + ' (no verificado: puede ser una reclasificación; no lo tomes como hallazgo).' : t); });
    var cr = obj(h.crecimiento); if (cr.metodo) items.push(cr.metodo);
    if (obj(h.ejecucion).nota) items.push(h.ejecucion.nota);
    var vt = obj(h.variacion_2027_vs_2026); if (vt.nota_real) items.push(vt.nota_real);
    var ul = $('hist-metodo');
    ul.insertAdjacentHTML('beforeend', items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') +
      arr(m.fuentes).map(function (f) { return f && f.url && /^https:\/\//.test(f.url) ? '<li>🔗 <a href="' + esc(f.url) + '" target="_blank" rel="noopener">' + esc(f.nombre || f.url) + '</a></li>' : ''; }).join(''));
  }

  function cargar() {
    if (!window.fetch) return;
    fetch('data/historico.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (h) { P.seguro('historico', function () { iniciar(h); }); })
      .catch(function () { /* sin datos históricos: la escena queda oculta */ });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cargar); else cargar();
})();
