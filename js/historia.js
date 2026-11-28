/* Ley de Presupuesto 2027 · historia con scroll. Sin dependencias. */
(function () {
  'use strict';

  var R = window.RESPALDO || {};
  var REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var NB = ' ';
  var LEY = 'ley/dictamen-ley-presupuesto-2027.pdf';

  /* ---------- utilidades ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(id) { return document.getElementById(id); }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function num(x) { var n = typeof x === 'string' ? parseFloat(x.replace(',', '.')) : x; return (typeof n === 'number' && isFinite(n)) ? n : null; }
  function miles(n, dec) {
    var s = Math.abs(n).toFixed(dec || 0).split('.');
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, NB);
    return (n < 0 ? '−' : '') + s[0] + (s[1] ? ',' + s[1] : '');
  }
  function decs(m) { var c = Math.round(m * 100); return c % 100 === 0 ? 0 : (c % 10 === 0 ? 1 : 2); }
  /* Cifra adaptativa a partir de millones de soles */
  function fmtM(m) {
    if (m == null) return '—';
    if (m >= 10000) return 'S/' + NB + miles(m / 1000, 1) + NB + 'mil millones';
    if (m >= 100) return 'S/' + NB + miles(m, 0) + NB + 'M';
    if (m >= 1) return 'S/' + NB + miles(m, decs(m)) + NB + 'M';
    return 'S/' + NB + miles(m * 1e6, 0);
  }
  /* Cifra exacta (1 decimal) para fichas y ranking */
  function fmtMx(m) {
    if (m == null) return '—';
    if (m >= 1) return 'S/' + NB + miles(m, m >= 100 ? 1 : decs(m)) + NB + 'M';
    return 'S/' + NB + miles(m * 1e6, 0);
  }
  function pct(p) { return miles(p, p < 1 ? 1 : 0) + NB + '%'; }
  function veces(a, b) { var v = a / b; return '×' + miles(v, v < 10 ? 1 : 0); }
  function linkPag(p) {
    var n = num(p);
    return n ? ' <a class="pag" href="' + LEY + '#page=' + n + '" target="_blank" rel="noopener">pág. ' + n + '</a>' : '';
  }
  /* Texto oscuro o claro según el fondo */
  function tintaPara(hex) {
    var h = hex.replace('#', '');
    var r = parseInt(h.substr(0, 2), 16) / 255, g = parseInt(h.substr(2, 2), 16) / 255, b = parseInt(h.substr(4, 2), 16) / 255;
    function l(c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    var L = 0.2126 * l(r) + 0.7152 * l(g) + 0.0722 * l(b);
    return L > 0.36 ? '#1C2430' : '#FFFFFF';
  }

  var PALETA = ['#C8102E', '#1F3A5F', '#D9A400', '#B5532E', '#2E7D5B', '#5B7DB1', '#7B3F6E', '#7A4E2D', '#E07A5F', '#6B7A2A', '#3D8DA8', '#A33B5C'];

  /* ---------- datos ---------- */
  function obj(x) { return (x && typeof x === 'object' && !Array.isArray(x)) ? x : {}; }
  var CORTO_FUENTE = { 'Recursos por operaciones oficiales de crédito': 'Endeudamiento', 'Recursos directamente recaudados': 'Directamente recaudados' };

  function normalizar(j) {
    j = obj(j);
    var d = {};

    /* globales: totales (soles) del JSON o respaldo (millones) */
    var T = obj(j.totales);
    if (arr(T.por_nivel).length && num(T.total)) {
      var M = 1e-6;
      d.globales = {
        total: num(T.total) * M,
        niveles: T.por_nivel.map(function (n) {
          return { nombre: n.nivel || n.nombre, monto: num(n.total) * M, corriente: num(n.corriente) * M, capital: num(n.capital) * M, deuda: num(n.deuda) * M, pagina: n.pagina };
        }),
        fuentes: arr(T.por_fuente).map(function (f) { var nm = f.fuente || f.nombre; return { nombre: CORTO_FUENTE[nm] || nm, largo: nm, monto: num(f.monto) * M }; })
          .filter(function (f) { return f.monto > 0; }).sort(function (a, b) { return b.monto - a.monto; })
      };
      if (!d.globales.fuentes.length) d.globales.fuentes = R.globales.fuentes;
    } else { d.globales = R.globales; }

    /* asignaciones */
    var as = arr(j.asignaciones).filter(function (a) { return a && num(a.monto) != null; });
    var desdeJson = as.length > 0;
    if (!desdeJson) as = arr(R.asignaciones);
    var max = 0; as.forEach(function (a) { max = Math.max(max, num(a.monto)); });
    var factor = max > 1e5 ? 1e-6 : 1;
    d.asignaciones = as.map(function (a, i) {
      return { id: a.id || ('a' + i), titulo: a.titulo_corto || a.titulo || 'Sin título', monto: num(a.monto) * factor,
        base: a.base || '', tema: a.tema || 'Otros', tipo: a.tipo === 'autorizacion' ? 'autorizacion' : 'asignado', pagina: a.pagina, padre: a.padre || null, nota: a.nota || '' };
    });
    var titulos = {}; d.asignaciones.forEach(function (a) { titulos[a.id] = a.titulo; });
    d.asignaciones.forEach(function (a) { if (a.padre) a.padreTitulo = titulos[a.padre] || ''; });

    /* por tema: solo "asignado" sin padre */
    var PT = j.por_tema, pt = [];
    d.tema_info = {};
    if (desdeJson && PT) {
      var lista = Array.isArray(PT) ? PT : (arr(obj(PT).temas).length ? PT.temas : Object.keys(obj(PT)).map(function (k) { return { tema: k, monto: PT[k] }; }));
      pt = lista.map(function (t) {
        var v = t.monto_asignado != null ? t.monto_asignado : (t.monto != null ? t.monto : t.total);
        return { tema: t.tema || t.nombre, monto: num(typeof v === 'object' && v ? v.monto : v) };
      }).filter(function (t) { return t.tema && t.monto > 0; }).map(function (t) { return { tema: t.tema, monto: t.monto * factor }; });
      var o = obj(PT);
      d.temas_aut = lista.filter(function (t) { return !(num(t.monto_asignado) > 0) && num(t.monto_autorizaciones_referencial) > 0; })
        .map(function (t) { return { tema: t.tema, monto: num(t.monto_autorizaciones_referencial) * factor, n: t.n_autorizaciones }; })
        .sort(function (a, b) { return b.monto - a.monto; });
      d.tema_info = { advertencia: o.advertencia, pct: num(o.pct_del_total), total: num(o.total_asignado_detallado) != null ? num(o.total_asignado_detallado) * factor : null };
    }
    if (!pt.length) {
      var acc = {};
      d.asignaciones.forEach(function (a) { if (a.tipo === 'asignado' && !a.padre && a.monto > 0) acc[a.tema] = (acc[a.tema] || 0) + a.monto; });
      pt = Object.keys(acc).map(function (k) { return { tema: k, monto: acc[k] }; });
    }
    d.por_tema = pt.sort(function (a, b) { return b.monto - a.monto; });

    /* personal */
    var P = obj(j.personal), RP = R.personal, ag = obj(P.aguinaldos), es = obj(P.escolaridad), pc = obj(P.prohibicion_contratar), nc = obj(P.negociacion_colectiva);
    var agMonto = num(ag.fiestas_patrias) || num(ag.monto) || num(P.aguinaldos);
    var meses = arr(ag.meses);
    d.personal = {
      congelado: P.regla_general || RP.congelado,
      aguinaldo: agMonto ? { monto: agMonto, veces: (num(ag.navidad) || meses.length > 1) ? 2 : 1,
        texto: meses.length ? 'S/ ' + agMonto + ' en ' + meses.join(' y S/ ' + (num(ag.navidad) || agMonto) + ' en ') + '.' : (ag.texto || RP.aguinaldos.texto),
        base: ag.base || 'Art. 7', pagina: ag.pagina, alcance: ag.alcance } : { monto: RP.aguinaldos.monto, veces: 2, texto: RP.aguinaldos.texto, base: RP.aguinaldos.base },
      escolaridad: (num(es.monto) || num(P.escolaridad)) ? { monto: num(es.monto) || num(P.escolaridad), texto: es.mes ? 'Se paga en ' + es.mes + '.' : (es.texto || RP.escolaridad.texto), nota: es.nota, base: es.base || 'Art. 7', pagina: es.pagina }
        : { monto: RP.escolaridad.monto, texto: RP.escolaridad.texto, base: RP.escolaridad.base },
      excepciones: arr(pc.excepciones).length ? pc.excepciones : (arr(P.excepciones).length ? P.excepciones : RP.excepciones),
      excepciones_base: pc.base || 'Art. 8',
      horas_extras: pc.horas_extras || '',
      regimenes: arr(nc.regimenes).length ? nc.regimenes : (arr(P.regimenes).length ? P.regimenes : RP.regimenes),
      nota: nc.nota || P.nota || RP.nota
    };
    d.personal.excepciones_total = (arr(pc.excepciones).length || arr(P.excepciones).length) ? d.personal.excepciones.length : RP.excepciones_total;

    /* top-down */
    var TD = j.topdown, pasos = Array.isArray(TD) ? TD : arr(obj(TD).pasos);
    d.topdown = (pasos.length ? pasos : R.topdown).map(function (p, i) {
      return { n: p.orden || p.paso || i + 1, sigla: p.sigla && p.sigla !== p.nombre ? p.sigla : '', titulo: p.nombre || p.titulo || '', texto: p.texto || '', base: p.base || '', pagina: p.pagina };
    });
    d.topdown_resumen = obj(TD).resumen || '';

    /* Camisea */
    var C = obj(j.camisea), RC = R.camisea, u82 = obj(C.universidades_art82), g21 = obj(C.gobiernos_regionales_locales_dcf21), gas = obj(C.petroperu_gas_art13);
    var gasM = num(gas.monto) != null ? num(gas.monto) * (num(gas.monto) > 1e5 ? 1e-6 : 1) : (num(C.gas_sur_millones) || RC.gas_sur_millones);
    var puntos = arr(C.puntos);
    if (!puntos.length && (u82.texto || g21.texto || gas.texto)) {
      puntos = [];
      if (u82.texto) puntos.push({ titulo: 'Universidades públicas', base: u82.base || 'Art. 82', texto: 'Pueden usar canon, sobrecanon, regalías, FOCAM y renta de aduanas con topes por uso. ' + (u82.prohibicion || ''), pagina: arr(u82.paginas)[0] });
      if (g21.texto) puntos.push({ titulo: 'Regiones y municipios', base: g21.base || '21.ª DCF', texto: g21.texto, pagina: g21.pagina });
      if (gas.texto) puntos.push({ titulo: 'Gas natural en el sur', base: gas.base || 'Art. 13', texto: gas.texto, pagina: gas.pagina });
    }
    d.camisea = {
      puntos: puntos.length ? puntos : RC.puntos,
      reparto: arr(u82.reparto).length ? u82.reparto : (arr(C.focam_universidades).length ? C.focam_universidades : RC.focam_universidades),
      resto: u82.resto || '', prohibicion: u82.prohibicion || 'Nunca para sueldos.', nota: u82.nota || '',
      gas: gasM, gas_tipo: gas.tipo || '', otros: arr(C.otros_usos_canon)
    };

    var U = obj(j.universidades), u87 = obj(U.nuevas_art87);
    d.universidades = { nuevas: arr(u87.leyes).length || num(U.nuevas) || R.universidades.nuevas, base: u87.base || U.base || R.universidades.base, texto: u87.texto || '' };

    /* fechas */
    var F = j.fechas, hitos = Array.isArray(F) ? F : arr(obj(F).hitos);
    d.fechas = (hitos.length ? hitos : R.fechas).map(function (h) { return { fecha: h.fecha, texto: h.texto || h.hito || '', base: h.base || '', pagina: h.pagina, tipo: h.tipo || 'hito' }; });
    d.fechas_nota = obj(F).nota || '';

    d.capitulos = arr(j.capitulos).length ? j.capitulos : arr(R.capitulos);
    d.alertas = arr(j.alertas).length ? j.alertas : R.alertas;
    d.meta = Object.assign({}, R.meta, obj(j.meta));
    d.otros_montos = arr(j.otros_montos);
    d.extra = arr(R.extra_asignaciones);
    return d;
  }

  function cargar() {
    var ok = function (r) { if (!r.ok) throw new Error(r.status); return r.json(); };
    if (!window.fetch) return Promise.resolve(normalizar(null));
    return fetch('data/historia.json', { cache: 'no-cache' }).then(ok)
      .then(normalizar)
      .catch(function () { return normalizar(null); });
  }

  /* ---------- aparición al hacer scroll ---------- */
  var alEntrar = [];
  function cuandoVisible(el, fn, umbral) {
    if (!el) return;
    if (REDUCE || !('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } });
    }, { threshold: umbral || 0.25 });
    io.observe(el);
  }
  function revelar() {
    var els = document.querySelectorAll('.revela');
    if (REDUCE || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('en'); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('en'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---------- 1 · portada ---------- */
  function contador(total) {
    var el = $('contador'); if (!el) return;
    var fin = Math.round(total);
    if (REDUCE) { el.textContent = miles(fin, 0); return; }
    var t0 = null, dur = 2200;
    el.textContent = '0';
    function paso(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      el.textContent = miles(Math.round(fin * e), 0);
      if (k < 1) requestAnimationFrame(paso);
    }
    requestAnimationFrame(paso);
  }
  function equivalencias(total) {
    var el = $('contador-equiv'); if (!el) return;
    var dia = total / 365, hora = dia / 24;
    el.innerHTML = '≈ <strong>' + esc(fmtM(Math.round(dia))) + ' por día</strong> · <strong>' + esc(fmtM(Math.round(hora))) + ' por hora</strong>';
  }

  function reproductor() {
    var a = $('audio'), b = $('rp-boton'), barra = $('rp-barra'), tiempo = $('rp-tiempo'), vel = $('rp-vel'), caja = $('reproductor');
    var mini = $('mini'), miniB = $('mini-boton');
    if (!a || !b) return;
    var dur = 150, velocidades = [1, 1.25, 1.5, 0.75], vi = 0, arrastrando = false;
    function mmss(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
    function pinta() {
      tiempo.textContent = mmss(a.currentTime) + ' / ' + mmss(dur);
      if (!arrastrando) barra.value = a.currentTime || 0;
      barra.style.setProperty('--p', ((a.currentTime || 0) / dur * 100) + '%');
    }
    function estado() {
      var on = !a.paused;
      caja.classList.toggle('sonando', on);
      b.setAttribute('aria-label', on ? 'Pausar el audio' : 'Reproducir el resumen en audio');
      actualizaMini();
    }
    b.addEventListener('click', function () { if (a.paused) { a.play().catch(function () {}); } else { a.pause(); } });
    a.addEventListener('loadedmetadata', function () { if (isFinite(a.duration)) { dur = a.duration; barra.max = Math.ceil(dur); } pinta(); });
    a.addEventListener('timeupdate', pinta);
    a.addEventListener('play', estado);
    a.addEventListener('pause', estado);
    a.addEventListener('ended', function () { a.currentTime = 0; estado(); pinta(); });
    barra.addEventListener('input', function () { arrastrando = true; barra.style.setProperty('--p', (barra.value / dur * 100) + '%'); tiempo.textContent = mmss(barra.value) + ' / ' + mmss(dur); });
    barra.addEventListener('change', function () { arrastrando = false; try { a.currentTime = +barra.value; } catch (e) {} });
    vel.addEventListener('click', function () {
      vi = (vi + 1) % velocidades.length; a.playbackRate = velocidades[vi];
      vel.textContent = String(velocidades[vi]).replace('.', ',') + '×';
    });
    // mini reproductor flotante cuando la portada sale de pantalla
    var portadaVisible = true;
    function actualizaMini() { if (mini) mini.hidden = a.paused || portadaVisible; }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { portadaVisible = es[0].isIntersecting; actualizaMini(); }).observe(caja);
    }
    if (miniB) miniB.addEventListener('click', function () { a.pause(); });
    pinta();
  }

  /* ---------- colores fijos ---------- */
  var COL_NIVEL = ['#1F3A5F', '#C8102E', '#D9A400']; // nacional, regional, local
  var COL_TIPO = { corriente: '#B5532E', capital: '#2E7D5B', deuda: '#7B3F6E' };

  /* ---------- tooltip táctil ---------- */
  function tooltip() {
    var t = $('tip'); if (!t) return;
    var actual = null;
    function muestra(el, x, y) {
      var txt = el.getAttribute('data-tip'); if (!txt) return;
      actual = el; t.textContent = txt; t.hidden = false;
      var w = t.offsetWidth, h = t.offsetHeight, vw = window.innerWidth;
      var left = Math.min(vw - w - 8, Math.max(8, x - w / 2)), top = y - h - 14;
      if (top < 64) top = y + 18;
      t.style.left = left + 'px'; t.style.top = top + 'px';
    }
    function oculta() { t.hidden = true; actual = null; }
    document.addEventListener('pointerover', function (e) {
      if (e.pointerType === 'touch') return;
      var el = e.target.closest && e.target.closest('[data-tip]');
      if (el) muestra(el, e.clientX, e.clientY); else if (actual) oculta();
    });
    document.addEventListener('pointermove', function (e) {
      if (actual && e.pointerType !== 'touch') muestra(actual, e.clientX, e.clientY);
    });
    document.addEventListener('pointerdown', function (e) {
      var el = e.target.closest && e.target.closest('[data-tip]');
      if (el) { if (actual === el && e.pointerType === 'touch') oculta(); else muestra(el, e.clientX, e.clientY); } else oculta();
    });
    document.addEventListener('focusin', function (e) {
      var el = e.target.closest && e.target.closest('[data-tip]');
      if (el) { var r = el.getBoundingClientRect(); muestra(el, r.left + r.width / 2, r.top); } else if (actual) oculta();
    });
    window.addEventListener('scroll', function () { if (actual) oculta(); }, { passive: true });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') oculta(); });
  }
  function cifra(id, grande, texto) {
    var el = $(id); if (!el) return;
    el.innerHTML = '<span class="cg-n">' + esc(grande) + '</span><span class="cg-t">' + esc(texto) + '</span>';
  }

  /* ---------- 2 · cien soles ---------- */
  function cien(valores) {
    var tot = valores.reduce(function (s, v) { return s + v; }, 0);
    var base = valores.map(function (v) { return Math.floor(v / tot * 100); });
    var falta = 100 - base.reduce(function (s, v) { return s + v; }, 0);
    var res = valores.map(function (v, i) { return { i: i, r: v / tot * 100 - base[i] }; }).sort(function (a, b) { return b.r - a.r; });
    for (var k = 0; k < falta; k++) base[res[k % res.length].i]++;
    return base;
  }
  function waffle(g) {
    var caja = $('waffle'), ley = $('waffle-leyenda'); if (!caja) return;
    var conjuntos = {
      niveles: { items: arr(g.niveles), colores: COL_NIVEL, titulo: 'por nivel de gobierno', frase: function (x) { return 'los gasta el ' + x.nombre.toLowerCase().replace('gobierno', 'Gobierno'); } },
      fuentes: { items: arr(g.fuentes), colores: ['#C8102E', '#1F3A5F', '#B5532E', '#D9A400', '#2E7D5B'], titulo: 'por fuente de financiamiento', frase: function (x) { return 'salen de ' + x.nombre.toLowerCase(); } }
    };
    var celdas = [];
    for (var i = 0; i < 100; i++) { var c = document.createElement('span'); c.className = 'celda'; c.style.setProperty('--i', i); caja.appendChild(c); celdas.push(c); }
    function pinta(clave) {
      var cj = conjuntos[clave]; if (!cj || !cj.items.length) return;
      var montos = cj.items.map(function (x) { return num(x.monto) || 0; });
      var total = montos.reduce(function (s, v) { return s + v; }, 0);
      var n = cien(montos), k = 0, desc = [];
      caja.classList.remove('lleno');
      n.forEach(function (cant, idx) {
        var x = cj.items[idx], tip = x.nombre + '\n' + fmtM(montos[idx]) + ' · ' + pct(montos[idx] / total * 100);
        for (var j = 0; j < cant; j++, k++) { celdas[k].style.background = cj.colores[idx % cj.colores.length]; celdas[k].dataset.g = idx; celdas[k].setAttribute('data-tip', tip); }
      });
      ley.innerHTML = cj.items.map(function (x, idx) {
        desc.push(x.nombre + ': ' + n[idx] + ' soles');
        return '<li data-g="' + idx + '"><span class="punto" style="background:' + cj.colores[idx % cj.colores.length] + '"></span>' +
          '<span class="ley-n"><strong>' + (n[idx] ? 'S/' + NB + n[idx] : '< S/' + NB + '1') + '</strong> ' + esc(x.nombre) + '</span>' +
          '<span class="ley-m">' + esc(fmtM(montos[idx])) + '</span></li>';
      }).join('');
      caja.setAttribute('aria-label', 'De cada 100 soles, ' + cj.titulo + ': ' + desc.join('; ') + '.');
      cifra('cien-cifra', 'S/' + NB + n[0] + ' de cada S/' + NB + '100', cj.frase(cj.items[0]) + '.');
      void caja.offsetWidth;
      requestAnimationFrame(function () { caja.classList.add('lleno'); });
    }
    ley.addEventListener('pointerover', function (e) {
      var li = e.target.closest('li'); caja.classList.toggle('foco', !!li);
      celdas.forEach(function (c) { c.classList.toggle('on', !!li && c.dataset.g === (li && li.dataset.g)); });
    });
    ley.addEventListener('pointerleave', function () { caja.classList.remove('foco'); });
    document.querySelectorAll('[data-waffle]').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('[data-waffle]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        pinta(b.dataset.waffle);
      });
    });
    var niv = arr(g.niveles);
    if (niv.length) { var m0 = cien(niv.map(function (x) { return num(x.monto) || 0; })); cifra('cien-cifra', 'S/' + NB + m0[0] + ' de cada S/' + NB + '100', 'los gasta el Gobierno nacional.'); }
    var primera = true;
    cuandoVisible(caja, function () { if (primera) { primera = false; pinta('niveles'); } }, 0.3);
  }

  /* ---------- 3 · corriente / capital / deuda ---------- */
  function apilado(g) {
    var caja = $('apilado'); if (!caja) return;
    var niv = arr(g.niveles).filter(function (n) { return num(n.corriente) != null; });
    if (!niv.length) { $('tipo').hidden = true; return; }
    var max = Math.max.apply(null, niv.map(function (n) { return num(n.monto); }));
    var partes = [['corriente', 'Corriente'], ['capital', 'Capital'], ['deuda', 'Deuda']];
    var modo = 'monto';
    var sum = { corriente: 0, capital: 0, deuda: 0, total: 0 };
    niv.forEach(function (n) { sum.corriente += n.corriente; sum.capital += n.capital; sum.deuda += n.deuda; sum.total += n.monto; });
    cifra('tipo-cifra', pct(sum.corriente / sum.total * 100), 'se va en gasto corriente: sueldos, medicinas y servicios. Obras: ' + pct(sum.capital / sum.total * 100) + '.');
    function pinta() {
      caja.innerHTML = '<ul class="mini-ley">' + partes.map(function (p) { return '<li><span class="punto" style="background:' + COL_TIPO[p[0]] + '"></span>' + p[1] + '</li>'; }).join('') + '</ul>' +
        niv.map(function (n) {
          var tot = n.monto, ancho = modo === 'pct' ? 100 : tot / max * 100;
          var segs = partes.map(function (p) {
            var v = num(n[p[0]]) || 0, w = v / tot * 100, visible = w * ancho / 100;
            var corto = v >= 1000 ? miles(v / 1000, 1) + NB + 'mil' + NB + 'M' : miles(v, 0) + NB + 'M';
            var txt = modo === 'pct' ? (visible >= 9 ? pct(w) : '') : (visible >= 22 ? corto : '');
            return '<span class="seg-b" style="--w:' + w.toFixed(2) + '%;background:' + COL_TIPO[p[0]] + '" data-tip="' + esc(n.nombre + ' · ' + p[1] + '\n' + fmtM(v) + ' (' + pct(w) + ')') + '">' + esc(txt) + '</span>';
          }).join('');
          return '<div class="fila-ap"><div class="fila-cab"><strong>' + esc(n.nombre) + '</strong><span>' + esc(fmtM(tot)) + '</span></div>' +
            '<div class="pista" role="img" aria-label="' + esc(n.nombre + ': corriente ' + fmtM(n.corriente) + ', capital ' + fmtM(n.capital) + ', deuda ' + fmtM(n.deuda)) + '"><div class="barra-ap" style="--ancho:' + ancho.toFixed(2) + '%">' + segs + '</div></div></div>';
        }).join('');
      requestAnimationFrame(function () { requestAnimationFrame(function () { caja.classList.add('crece'); }); });
    }
    document.querySelectorAll('[data-apilado]').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('[data-apilado]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        modo = b.dataset.apilado; caja.classList.remove('crece'); pinta();
      });
    });
    var loc = niv.slice().sort(function (a, b) { return (b.capital / b.monto) - (a.capital / a.monto); })[0];
    if (loc) $('apilado-lectura').innerHTML = '🏗️ <strong>' + esc(loc.nombre) + '</strong>: obras (' + esc(pct(loc.capital / loc.monto * 100)) + ') casi igualan al día a día.';
    cuandoVisible(caja, pinta, 0.3);
  }

  /* ---------- 4 · personal ---------- */
  function personal(p) {
    var t = $('tarjetas'); if (!t) return;
    var ag = p.aguinaldo || {}, es = p.escolaridad || {};
    var anual = (ag.monto || 0) * (ag.veces || 1) + (es.monto || 0);
    if (anual) cifra('personal-cifra', 'S/' + NB + miles(anual, 0), 'al año en aguinaldos y escolaridad. Los sueldos no suben.');
    var cartas = [
      { ico: '🧊', fr: 'Sueldos', pre: '¿Suben?', grande: 'Congelados', txt: 'Sin reajustes ni bonos nuevos.', base: 'Art. 6', cls: 'hielo' },
      { ico: '🎁', fr: 'Aguinaldos', pre: '¿Cuánto?', grande: ag.monto ? 'S/' + NB + miles(ag.monto, 0) + (ag.veces > 1 ? ' ×' + NB + ag.veces : '') : 'Sí', txt: ag.texto || '', base: ag.base || 'Art. 7', cls: 'rojo' },
      { ico: '🎒', fr: 'Escolaridad', pre: '¿Y el colegio?', grande: es.monto ? 'S/' + NB + miles(es.monto, 0) : 'Sí', txt: es.texto || '', base: es.base || 'Art. 7', cls: 'oro' }
    ];
    t.innerHTML = cartas.map(function (c, i) {
      return '<button type="button" class="flip revela ' + c.cls + '" style="--d:' + (i * 120) + 'ms" aria-pressed="false" aria-label="' + esc(c.fr + ': ' + c.grande + '. ' + c.txt) + '">' +
        '<span class="interior"><span class="cara frente"><span class="ico" aria-hidden="true">' + c.ico + '</span><span class="fr">' + esc(c.fr) + '</span><span class="pre">' + esc(c.pre) + '</span><span class="toca" aria-hidden="true">Toca ↻</span></span>' +
        '<span class="cara dorso"><span class="grande">' + esc(c.grande) + '</span><span class="txt">' + esc(c.txt) + '</span><span class="tag">' + esc(c.base) + '</span></span></span></button>';
    }).join('');
    var flips = t.querySelectorAll('.flip');
    flips.forEach(function (f) {
      f.addEventListener('click', function () { var on = !f.classList.contains('volteada'); f.classList.toggle('volteada', on); f.setAttribute('aria-pressed', String(on)); });
    });
    cuandoVisible(t, function () {
      flips.forEach(function (f, i) { setTimeout(function () { f.classList.add('volteada'); f.setAttribute('aria-pressed', 'true'); }, REDUCE ? 0 : 700 + i * 350); });
    }, 0.5);

    // calendario de pagos
    var MESN = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
    var pagos = {};
    var mesEs = /enero/i.test(es.texto || '') ? 0 : null;
    if (es.monto && mesEs != null) pagos[0] = [{ m: es.monto, c: '#D9A400', t: 'Escolaridad' }];
    if (es.monto && /junio/i.test(es.nota || '')) pagos[5] = [{ m: es.monto, c: '#D9A400', t: 'Escolaridad (docentes y auxiliares contratados)', claro: true }];
    if (ag.monto) { pagos[6] = [{ m: ag.monto, c: '#C8102E', t: 'Aguinaldo de Fiestas Patrias' }]; if (ag.veces > 1) pagos[11] = [{ m: ag.monto, c: '#C8102E', t: 'Aguinaldo de Navidad' }]; }
    var mx = 0; Object.keys(pagos).forEach(function (k) { pagos[k].forEach(function (x) { mx = Math.max(mx, x.m); }); });
    var cal = $('calendario');
    if (!mx) { $('calendario-caja').hidden = true; }
    else {
      cal.innerHTML = MESN.map(function (m, i) {
        var x = (pagos[i] || [])[0];
        return '<div class="mes' + (x ? ' con' : '') + '"' + (x ? ' data-tip="' + esc(x.t + '\nS/ ' + x.m + ' · ' + m) + '"' + ' tabindex="0"' : '') + '>' +
          '<span class="mes-pista">' + (x ? '<span class="mes-barra' + (x.claro ? ' claro' : '') + '" style="--h:' + (x.m / mx * 100).toFixed(1) + '%;background:' + x.c + '"><b>' + x.m + '</b></span>' : '') + '</span><span class="mes-n">' + m + '</span></div>';
      }).join('');
      cuandoVisible(cal, function () { cal.classList.add('crece'); }, 0.4);
    }

    var ex = arr(p.excepciones);
    $('n-excepciones').textContent = p.excepciones_total || ex.length;
    if (!ex.length) $('excepciones-caja').hidden = true;
    else {
      $('excepciones').innerHTML = ex.map(function (e, i) {
        var txt = typeof e === 'string' ? e : (e.texto || '');
        var letra = typeof e === 'object' && e.letra ? e.letra : String(i + 1);
        return '<li><span class="letra">' + esc(letra) + '</span><span>' + esc(txt) + '</span></li>';
      }).join('') + (p.horas_extras ? '<li><span class="letra">⏱</span><span>' + esc(p.horas_extras) + '</span></li>' : '');
    }
    var rg = arr(p.regimenes);
    $('n-regimenes').textContent = rg.length;
    $('regimenes').innerHTML = rg.map(function (r) {
      if (typeof r === 'string') return '<li>' + esc(r) + '</li>';
      return '<li class="reg">' + (r.articulo ? '<span class="reg-art">Art. ' + esc(r.articulo) + '</span>' : '') + '<span><strong>' + esc(r.regimen || r.nombre || '') + '</strong>' + (r.que ? '<small>' + esc(r.que) + '</small>' : '') + '</span></li>';
    }).join('');
    if (!rg.length) $('regimenes-caja').hidden = true;
    var nt = [p.nota, ag.alcance ? 'Aguinaldos para: ' + ag.alcance : '', es.nota ? 'Escolaridad: ' + es.nota : ''].filter(Boolean).join(' ');
    $('personal-nota').textContent = nt;
  }

  /* ---------- 5 · top-down ---------- */
  function topdown(pasos, resumen) {
    var ol = $('embudo'); if (!ol) return;
    var n = pasos.length;
    var colores = ['#1F3A5F', '#3B3B62', '#6A2A4C', '#9E1C3C', '#C8102E', '#B5532E', '#D9A400'];
    var ICO = ['🧱', '🎯', '📏', '✨', '🔍', '📋', '✅'];
    if (resumen) $('topdown-lead').textContent = resumen;
    ol.innerHTML = pasos.map(function (p, i) {
      var w = 100 - i * (40 / Math.max(1, n - 1));
      var c = colores[Math.round(i * (colores.length - 1) / Math.max(1, n - 1))];
      return '<li class="paso revela" style="--d:' + (i * 160) + 'ms"><div class="banda" tabindex="0" data-tip="' + esc(p.texto) + '" style="--w:' + w.toFixed(1) + '%;background:' + c + ';color:' + tintaPara(c) + '"><span class="paso-n">' + (ICO[i] || esc(p.n)) + '</span><span>' + esc(p.titulo) + (p.sigla ? ' <small>' + esc(p.sigla) + '</small>' : '') + '</span></div></li>';
    }).join('') + '<li class="paso destino revela" style="--d:' + (n * 160) + 'ms"><span aria-hidden="true">↓</span> <strong>Presupuesto 2028</strong></li>';
    $('pasos-detalle').innerHTML = pasos.map(function (p) {
      return '<li><strong>' + esc(p.titulo) + '</strong> ' + esc(p.texto) + (p.base ? ' <span class="tag">' + esc(p.base) + '</span>' : '') + linkPag(p.pagina) + '</li>';
    }).join('');
  }

  /* ---------- 6 · treemap + ranking + buscador ---------- */
  function squarify(items, x, y, w, h) {
    var out = [], resto = items.slice(), total = resto.reduce(function (s, d) { return s + d.v; }, 0);
    var escala = (w * h) / total;
    resto = resto.map(function (d) { return { d: d, a: d.v * escala }; });
    function peor(fila, lado) {
      var s = 0, mx = 0, mn = Infinity;
      fila.forEach(function (r) { s += r.a; mx = Math.max(mx, r.a); mn = Math.min(mn, r.a); });
      return Math.max(lado * lado * mx / (s * s), (s * s) / (lado * lado * mn));
    }
    function coloca(fila) {
      var s = fila.reduce(function (t, r) { return t + r.a; }, 0);
      if (w >= h) { var cw = s / h, cy = y; fila.forEach(function (r) { var rh = r.a / cw; out.push({ d: r.d, x: x, y: cy, w: cw, h: rh }); cy += rh; }); x += cw; w -= cw; }
      else { var ch = s / w, cx = x; fila.forEach(function (r) { var rw = r.a / ch; out.push({ d: r.d, x: cx, y: y, w: rw, h: ch }); cx += rw; }); y += ch; h -= ch; }
    }
    var fila = [];
    while (resto.length) {
      var lado = Math.min(w, h), r = resto[0];
      if (!fila.length || peor(fila.concat([r]), lado) <= peor(fila, lado)) { fila.push(r); resto.shift(); }
      else { coloca(fila); fila = []; }
    }
    if (fila.length) coloca(fila);
    return out;
  }
  function es2026(a) { return /no es gasto de 2027/i.test(a.nota || '') || /\(año 2026\)/i.test(a.titulo); }

  function destinos(d) {
    var tm = $('treemap'), ficha = $('ficha');
    var raiz = d.asignaciones.filter(function (a) { return !a.padre && a.monto > 0; });
    var asig = raiz.filter(function (a) { return a.tipo === 'asignado'; });
    var autor = raiz.filter(function (a) { return a.tipo === 'autorizacion' && !es2026(a); });
    var temas = d.por_tema;
    var total = num(d.globales.total) || 266506;
    var color = {};
    temas.forEach(function (t, i) { color[t.tema] = PALETA[i % PALETA.length]; });
    var extraI = temas.length;
    d.asignaciones.forEach(function (a) { if (!color[a.tema]) color[a.tema] = PALETA[(extraI++) % PALETA.length]; });
    function col(tema) { return color[tema] || '#7A4E2D'; }

    var sumaTemas = temas.reduce(function (s, x) { return s + x.monto; }, 0);
    var ti = d.tema_info || {};
    var tot = ti.total || sumaTemas, pc = ti.pct != null ? ti.pct : tot / total * 100;
    cifra('destinos-cifra', miles(pc, 1) + NB + '%', 'del total tiene destino y monto escritos en la ley: ' + fmtM(tot) + '. El resto está en anexos que no vienen en el PDF.');
    $('treemap-dato').textContent = ti.advertencia || ('Suma de partidas asignadas con monto en el texto: ' + fmtM(tot) + '.');

    function mostrarFicha(html) { ficha.innerHTML = html; ficha.hidden = false; ficha.classList.remove('pop'); void ficha.offsetWidth; ficha.classList.add('pop'); }
    function fichaTema(tema) {
      var t = temas.filter(function (x) { return x.tema === tema; })[0]; if (!t) return;
      var lista = asig.filter(function (a) { return a.tema === tema; }).sort(function (a, b) { return b.monto - a.monto; });
      mostrarFicha('<div class="ficha-cab" style="--c:' + col(tema) + '"><span class="punto" style="background:' + col(tema) + '"></span><strong>' + esc(tema) + '</strong><span>' + esc(fmtM(t.monto)) + '</span></div>' +
        '<ul class="ficha-lista">' + lista.map(function (a) {
          return '<li><span>' + esc(a.titulo) + ' <span class="tag">' + esc(a.base) + '</span>' + linkPag(a.pagina) + '</span><strong>' + esc(fmtMx(a.monto)) + '</strong></li>';
        }).join('') + '</ul><button type="button" class="enlace-btn" data-cerrar>Cerrar</button>');
    }
    function fichaAsig(a) {
      var esAsig = a.tipo === 'asignado', p100 = a.monto / total * 100;
      mostrarFicha('<div class="ficha-cab" style="--c:' + col(a.tema) + '"><span class="punto" style="background:' + col(a.tema) + '"></span><strong>' + esc(a.titulo) + '</strong><span>' + (esAsig ? '' : 'hasta ') + esc(fmtMx(a.monto)) + '</span></div>' +
        '<p><span class="tag">' + esc(a.base) + '</span> <span class="tag">' + esc(a.tema) + '</span> <span class="tipo ' + a.tipo + '">' + (esAsig ? 'Asignado' : 'Autorización') + '</span>' + linkPag(a.pagina) + '</p>' +
        (a.padre ? '<p class="nota">Es parte de: ' + esc(a.padreTitulo || a.padre) + '.</p>' : '') +
        (es2026(a) ? '<p class="nota">⚠️ Gasto autorizado para 2026: no se suma a 2027.</p>' : '') +
        (a.nota && !es2026(a) ? '<p class="nota">' + esc(a.nota) + '</p>' : '') +
        (esAsig ? '<p class="nota">Ya está dentro del presupuesto 2027: ' + esc(miles(p100, p100 < 0.1 ? 3 : 2)) + NB + '% del total.</p>' :
          '<p class="nota">Permiso para usar <em>hasta</em> ese monto, casi siempre de lo que la entidad ya tiene. No es plata adicional.</p>') +
        '<button type="button" class="enlace-btn" data-cerrar>Cerrar</button>');
    }
    ficha.addEventListener('click', function (e) { if (e.target.closest('[data-cerrar]')) ficha.hidden = true; });

    if (!temas.length) { tm.hidden = true; }
    else {
      var rects = squarify(temas.map(function (t) { return { v: t.monto, t: t }; }), 0, 0, 100, 100);
      var TW = tm.clientWidth || 360, TH = tm.clientHeight || 380;
      tm.innerHTML = rects.map(function (r, i) {
        var c = col(r.d.t.tema), wpx = r.w / 100 * TW, hpx = r.h / 100 * TH;
        var tam = (wpx < 58 || hpx < 40) ? ' t-mini' : ((wpx < 120 || hpx < 70) ? ' t-chico' : '');
        return '<button type="button" class="tile' + tam + '" style="left:' + r.x.toFixed(3) + '%;top:' + r.y.toFixed(3) + '%;width:' + r.w.toFixed(3) + '%;height:' + r.h.toFixed(3) + '%;background:' + c + ';color:' + tintaPara(c) + ';--d:' + (i * 70) + 'ms" data-tema="' + esc(r.d.t.tema) + '" data-tip="' + esc(r.d.t.tema + '\n' + fmtM(r.d.t.monto) + ' · ' + pct(r.d.t.monto / sumaTemas * 100)) + '" aria-label="' + esc(r.d.t.tema + ': ' + fmtM(r.d.t.monto)) + '">' +
          '<span class="tile-t">' + esc(r.d.t.tema) + '</span><span class="tile-m">' + esc(fmtM(r.d.t.monto)) + '</span></button>';
      }).join('');
      var tl = $('treemap-ley');
      tl.innerHTML = temas.map(function (t) {
        return '<li><button type="button" data-tema="' + esc(t.tema) + '"><span class="punto" style="background:' + col(t.tema) + '"></span>' + esc(t.tema) + ' <strong>' + esc(fmtM(t.monto)) + '</strong></button></li>';
      }).join('');
      function eligeTema(tema) { tm.querySelectorAll('.tile').forEach(function (x) { x.classList.toggle('sel', x.dataset.tema === tema); }); fichaTema(tema); }
      tm.addEventListener('click', function (e) { var b = e.target.closest('.tile'); if (b) eligeTema(b.dataset.tema); });
      tl.addEventListener('click', function (e) { var b = e.target.closest('button[data-tema]'); if (b) eligeTema(b.dataset.tema); });
      cuandoVisible(tm, function () { tm.classList.add('crece'); }, 0.3);
    }
    // temas sin "asignado" pero con autorizaciones (p. ej., Educación)
    var ta = arr(d.temas_aut).filter(function (t) { return t.monto >= 100; });
    if (ta.length) {
      var ae = $('aviso-edu'); ae.hidden = false;
      ae.innerHTML = ta.slice(0, 2).map(function (t) {
        var edu = /educ/i.test(t.tema);
        return (edu ? '🎓 ' : 'ℹ️ ') + '¿Y <strong>' + esc(t.tema) + '</strong>? <strong>Sí está en el presupuesto 2027.</strong> ' +
          (edu ? 'Su dinero (Minedu, regiones, UGEL y universidades) viene en los anexos por pliego, como el 96' + NB + '% del total, y no en el texto de la ley. ' : 'Su dinero viene en los anexos por pliego, no en el texto de la ley. ') +
          'Este gráfico solo muestra las partidas que la ley escribe con monto. Para ' + esc(t.tema.toLowerCase()) + ' la ley da permisos para mover hasta ' + esc(fmtM(t.monto)) +
          (t.n ? ' (' + esc(t.n) + ' partidas)' : '') + ' de dinero ya asignado' + (edu ? ', por ejemplo para pagar docentes, mantener colegios o premiar metas' : '') + '. Por eso no aparece aquí.';
      }).join('<br><br>');
    }

    var rk = $('ranking'), lect = $('ranking-lectura');
    var grupos = {
      asignado: asig.slice().sort(function (a, b) { return b.monto - a.monto; }).slice(0, 10),
      autorizacion: autor.slice().sort(function (a, b) { return b.monto - a.monto; }).slice(0, 10)
    };
    function pintaRk(tipo) {
      var top = grupos[tipo] || [];
      if (!top.length) { rk.innerHTML = '<li class="nota">No hay partidas de este tipo.</li>'; lect.hidden = true; return; }
      var mx = top[0].monto;
      rk.classList.remove('crece');
      rk.innerHTML = top.map(function (a, i) {
        return '<li class="rk" style="--d:' + (i * 80) + 'ms"><button type="button" class="rk-btn" data-id="' + esc(a.id) + '" data-tip="' + esc(a.titulo + '\n' + (tipo === 'autorizacion' ? 'hasta ' : '') + fmtMx(a.monto) + ' · ' + a.base) + '"><span class="rk-cab"><span class="rk-n">' + (i + 1) + '</span><span class="rk-t">' + esc(a.titulo) + '</span><strong>' + esc(fmtM(a.monto)) + '</strong></span>' +
          '<span class="rk-pista"><span class="rk-barra" style="--w:' + Math.max(0.8, a.monto / mx * 100).toFixed(2) + '%;background:' + col(a.tema) + '"></span></span></button></li>';
      }).join('');
      void rk.offsetWidth;
      requestAnimationFrame(function () { rk.classList.add('crece'); });
      var ult = top[top.length - 1];
      if (top.length > 1) { lect.hidden = false; lect.innerHTML = '🥇 El n.º 1 es <strong>' + esc(veces(top[0].monto, ult.monto)) + ' veces</strong> el n.º ' + top.length + '.'; }
      $('rk-explica').textContent = tipo === 'asignado' ? 'Ya está dentro del presupuesto 2027.' : 'Permiso para usar “hasta” ese monto; no se suma al total. Sin la 82.ª DCF (es de 2026).';
    }
    var byId = {}; d.asignaciones.forEach(function (a) { byId[a.id] = a; });
    rk.addEventListener('click', function (e) { var b = e.target.closest('.rk-btn'); if (b && byId[b.dataset.id]) { fichaAsig(byId[b.dataset.id]); ficha.scrollIntoView({ block: 'nearest', behavior: REDUCE ? 'auto' : 'smooth' }); } });
    document.querySelectorAll('[data-rk]').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('[data-rk]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        pintaRk(b.dataset.rk);
      });
    });
    var primera = true;
    cuandoVisible(rk, function () { if (primera) { primera = false; pintaRk('asignado'); } }, 0.15);

    var om = arr(d.otros_montos), notas = [];
    if (om.length) {
      $('otros-montos').innerHTML = om.map(function (o) {
        var m = num(o.monto);
        var txt = m >= 1e6 ? 'S/' + NB + miles(m / 1e6, decs(m / 1e6)) + NB + 'M' : 'S/' + NB + miles(m || 0, 0);
        return '<li><strong>' + esc(txt) + '</strong><span>' + esc(o.concepto || '') + '</span><small>' + esc(o.unidad || '') + (o.base ? ' · ' + esc(o.base) : '') + '</small></li>';
      }).join('');
      $('otros-caja').hidden = false;
    } else { notas = d.extra.slice(); }
    if (d.universidades && d.universidades.nuevas) notas.push('Arranque de ' + d.universidades.nuevas + ' universidades públicas nuevas (' + (d.universidades.base || 'art. 87') + '); la ley no fija el monto.');
    $('destinos-nota').textContent = notas.join(' ');

    var inp = $('buscar'), lb = $('sugerencias'), activo = -1, res = [];
    function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
    function cierra() { lb.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); activo = -1; }
    function elige(i) {
      var a = res[i]; if (!a) return;
      inp.value = a.titulo; cierra(); fichaAsig(a);
      tm.querySelectorAll('.tile').forEach(function (x) { x.classList.toggle('sel', x.dataset.tema === a.tema); });
    }
    function marca() {
      lb.querySelectorAll('li').forEach(function (li, i) { li.setAttribute('aria-selected', String(i === activo)); });
      if (activo >= 0) inp.setAttribute('aria-activedescendant', 'sug-' + activo);
    }
    inp.placeholder = 'Ej.: salud, agua… (' + d.asignaciones.length + ' partidas)';
    inp.addEventListener('input', function () {
      var q = norm(inp.value.trim());
      if (!q) { cierra(); return; }
      var palabras = q.split(/\s+/);
      res = d.asignaciones.filter(function (a) { var h = norm(a.titulo + ' ' + a.tema + ' ' + a.base); return palabras.every(function (w) { return h.indexOf(w) >= 0; }); })
        .sort(function (a, b) { return b.monto - a.monto; }).slice(0, 8);
      lb.innerHTML = res.length ? res.map(function (a, i) {
        return '<li id="sug-' + i + '" role="option" aria-selected="false" data-i="' + i + '"><span>' + esc(a.titulo) + '</span><small>' + esc(a.tema + ' · ' + a.base + ' · ' + (a.tipo === 'asignado' ? '' : 'hasta ') + fmtM(a.monto)) + '</small></li>';
      }).join('') : '<li class="vacio" role="option" aria-disabled="true">Sin resultados</li>';
      lb.hidden = false; inp.setAttribute('aria-expanded', 'true'); activo = -1;
    });
    inp.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'ArrowDown') { activo = Math.min(res.length - 1, activo + 1); marca(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { activo = Math.max(0, activo - 1); marca(); e.preventDefault(); }
      else if (e.key === 'Enter') { elige(activo >= 0 ? activo : 0); e.preventDefault(); }
      else if (e.key === 'Escape') { cierra(); }
    });
    lb.addEventListener('mousedown', function (e) { e.preventDefault(); });
    lb.addEventListener('click', function (e) { var li = e.target.closest('li[data-i]'); if (li) elige(+li.dataset.i); });
    inp.addEventListener('blur', function () { setTimeout(cierra, 120); });
  }

  /* ---------- 7 · Camisea ---------- */
  function dona(caja, partes) {
    var R0 = 70, C = 2 * Math.PI * R0, acc = 0;
    var arcos = partes.map(function (p, i) {
      var largo = p.pct / 100 * C;
      var s = '<circle class="arco" r="' + R0 + '" cx="90" cy="90" fill="none" stroke="' + p.c + '" stroke-width="30" stroke-dasharray="' + largo.toFixed(2) + ' ' + C.toFixed(2) + '" stroke-dashoffset="' + (-acc).toFixed(2) + '" style="--d:' + (i * 180) + 'ms" data-tip="' + esc(p.uso + '\n' + (p.resto ? '' : 'hasta ') + p.pct + ' %') + '" tabindex="0"/>';
      acc += largo; return s;
    }).join('');
    caja.innerHTML = '<div class="dona"><svg viewBox="0 0 180 180" role="img" aria-label="' + esc(partes.map(function (p) { return p.uso + ' ' + p.pct + ' %'; }).join('; ')) + '"><g transform="rotate(-90 90 90)">' + arcos + '</g>' +
      '<text x="90" y="86" text-anchor="middle" class="dona-n">0 %</text><text x="90" y="106" text-anchor="middle" class="dona-t">para sueldos</text></svg></div>' +
      '<ul class="dona-ley">' + partes.map(function (p) { return '<li><span class="punto" style="background:' + p.c + '"></span><strong>' + p.pct + NB + '%</strong> ' + esc(p.corto || p.uso) + '</li>'; }).join('') + '</ul>';
    cuandoVisible(caja, function () { caja.classList.add('gira'); }, 0.3);
  }
  function camisea(c, total) {
    var gas = num(c.gas);
    if (gas) cifra('camisea-cifra', (c.gas_tipo === 'autorizacion' ? 'hasta ' : '') + fmtM(gas), 'para el gas natural por ductos en Arequipa, Moquegua y Tacna (art. 13).');
    var tp = arr(c.reparto);
    var cols = ['#D9A400', '#B5532E', '#1F3A5F', '#2E7D5B'];
    var CORTO = ['Obras e IOARR', 'Estudios', 'Investigación y mantenimiento', 'Software y calidad'];
    var partes = tp.map(function (t, i) { return { pct: num(t.pct != null ? t.pct : t.porcentaje) || 0, uso: t.uso || t.concepto || '', corto: CORTO[i], c: cols[i % cols.length] }; });
    var suma = partes.reduce(function (s, p) { return s + p.pct; }, 0);
    if (suma < 100) partes.push({ pct: 100 - suma, uso: 'Resto: según las leyes de canon, regalía, FOCAM y renta de aduanas', corto: 'Resto (leyes de canon)', c: '#C9BBA4', resto: true });
    if (partes.length) dona($('dona'), partes);

    var puntos = arr(c.puntos), ruta = $('ruta');
    var iconos = ['🎓', '🏘️', '🔥'];
    ruta.innerHTML = '<div class="ruta-origen"><span class="pozo" aria-hidden="true">🔥</span><span><strong>Camisea</strong><span>aparece en 3 puntos de la ley</span></span></div>' +
      '<ol class="ruta-puntos">' + puntos.map(function (p, i) {
        return '<li style="--d:' + (300 + i * 400) + 'ms"><span class="nodo" aria-hidden="true">' + iconos[i % iconos.length] + '</span><strong>' + esc(p.titulo || '') + '</strong> <span class="tag">' + esc(p.base || '') + '</span></li>';
      }).join('') + '</ol>';
    cuandoVisible(ruta, function () { ruta.classList.add('fluye'); }, 0.2);
    $('camisea-detalle').innerHTML = puntos.map(function (p) { return '<li><strong>' + esc(p.titulo) + '</strong> <span class="tag">' + esc(p.base || '') + '</span> ' + esc(p.texto || '') + linkPag(p.pagina) + '</li>'; }).join('') +
      [c.resto, c.nota].filter(Boolean).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') +
      (gas ? '<li>El gas del sur equivale al ' + esc(miles(gas / total * 100, 4)) + NB + '% del presupuesto.</li>' : '');
    var ou = arr(c.otros);
    $('canon-otros').innerHTML = ou.length ? ou.map(function (o) { return '<li><span class="tag">' + esc(o.base || '') + '</span> ' + esc(o.texto || '') + linkPag(o.pagina) + '</li>'; }).join('') : '<li>—</li>';
  }

  /* ---------- 8 · fechas ---------- */
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
  var MES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  function fechaBonita(f, soloMes) {
    var m = /^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?$/.exec(String(f || '').trim());
    if (!m) return { txt: String(f || ''), t: null };
    var y = +m[1], mo = m[2] ? +m[2] : null, d = m[3] ? +m[3] : null;
    if (soloMes && mo) d = null;
    var txt = d ? d + ' ' + MESES[mo - 1] + ' ' + y : (mo ? MES_L[mo - 1] + ' ' + y : String(y));
    var t = new Date(y, mo ? mo - 1 : 0, d || 1).getTime();
    var fin = new Date(y, mo ? (d ? mo - 1 : mo) : 12, d ? d + 1 : 1).getTime();
    return { txt: txt, t: t, fin: fin, y: y, mo: mo };
  }
  var ICO_F = { hito: '★', pago: 'S/', plazo: '⏱' };
  function itemFecha(f, hoy) {
    var fb = fechaBonita(f.fecha, f.tipo === 'pago'), estado = '';
    if (fb.t != null) estado = fb.fin <= hoy ? 'paso' : (fb.t <= hoy ? 'ahora' : 'viene');
    var et = { paso: 'ya pasó', ahora: 'en curso', viene: '' }[estado] || '';
    return '<li class="hito ' + estado + ' t-' + esc(f.tipo) + '"><span class="hito-punto" aria-hidden="true">' + (ICO_F[f.tipo] || '') + '</span><time>' + esc(fb.txt) + '</time>' + (et ? ' <span class="estado">' + et + '</span>' : '') +
      '<p>' + esc(f.texto) + (f.base ? ' <span class="tag">' + esc(f.base) + '</span>' : '') + linkPag(f.pagina) + '</p></li>';
  }
  function linea(fechas, nota) {
    var ol = $('linea'); if (!ol) return;
    var hoy = Date.now();
    $('n-fechas').textContent = fechas.length;
    $('linea-todas').innerHTML = fechas.map(function (f) { return itemFecha(f, hoy); }).join('');
    if (nota) $('linea-nota').textContent = nota;
    // próxima fecha
    var prox = fechas.map(function (f) { return { f: f, b: fechaBonita(f.fecha, f.tipo === 'pago') }; }).filter(function (x) { return x.b.t != null && x.b.fin > hoy; })
      .sort(function (a, b) { return a.b.t - b.b.t; })[0];
    if (prox) cifra('fechas-cifra', prox.b.txt, 'próxima fecha: ' + prox.f.texto + '.');
    // meses
    var porMes = {}, orden = [];
    fechas.forEach(function (f) {
      var b = fechaBonita(f.fecha); if (b.t == null || !b.mo) return;
      var k = b.y + '-' + ('0' + b.mo).slice(-2);
      if (!porMes[k]) { porMes[k] = []; orden.push(k); }
      porMes[k].push(f);
    });
    orden.sort();
    if (!orden.length) { $('meses').hidden = true; ol.innerHTML = fechas.map(function (f) { return itemFecha(f, hoy); }).join(''); return; }
    // rellenar meses vacíos entre el primero y el último
    var todos = [], a0 = orden[0].split('-').map(Number), a1 = orden[orden.length - 1].split('-').map(Number);
    for (var y = a0[0], m = a0[1]; y < a1[0] || (y === a1[0] && m <= a1[1]); m++) { if (m > 12) { m = 1; y++; } todos.push(y + '-' + ('0' + m).slice(-2)); if (todos.length > 40) break; }
    var maxN = Math.max.apply(null, orden.map(function (k) { return porMes[k].length; }));
    var mh = $('meses');
    mh.innerHTML = todos.map(function (k) {
      var p = k.split('-'), lista = porMes[k] || [], mes = +p[1];
      var dots = lista.map(function (f) { return '<i class="d-' + esc(f.tipo) + '"></i>'; }).join('');
      var actual = new Date(+p[0], mes - 1, 1).getTime() <= hoy && new Date(+p[0], mes, 1).getTime() > hoy;
      return '<button type="button" class="mes-b' + (lista.length ? '' : ' vacio') + (actual ? ' hoy' : '') + '" data-mes="' + k + '"' + (lista.length ? '' : ' disabled') + ' aria-pressed="false" aria-label="' + esc(MES_L[mes - 1] + ' ' + p[0] + ': ' + lista.length + ' fechas') + '">' +
        '<span class="mes-dots" style="--n:' + maxN + '">' + dots + '</span><span class="mes-l">' + MESES[mes - 1] + (mes === 1 || k === todos[0] ? '<small>' + p[0] + '</small>' : '') + '</span></button>';
    }).join('');
    function eligeMes(k) {
      mh.querySelectorAll('.mes-b').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mes === k)); });
      var lista = porMes[k] || [];
      var fill = '<span class="linea-fill" aria-hidden="true"></span>';
      ol.innerHTML = fill + lista.map(function (f) { return itemFecha(f, hoy); }).join('');
      ol.classList.remove('pop'); void ol.offsetWidth; ol.classList.add('pop');
    }
    mh.addEventListener('click', function (e) { var b = e.target.closest('.mes-b'); if (b && !b.disabled) eligeMes(b.dataset.mes); });
    var ini = prox ? (function () { var b = fechaBonita(prox.f.fecha); return b.y + '-' + ('0' + b.mo).slice(-2); })() : orden[0];
    eligeMes(porMes[ini] ? ini : orden[0]);
    cuandoVisible(mh, function () { mh.classList.add('crece'); var s = mh.querySelector('[aria-pressed="true"]'); if (s && mh.scrollWidth > mh.clientWidth) mh.scrollLeft = Math.max(0, s.offsetLeft - mh.clientWidth / 2); }, 0.3);
  }

  /* ---------- 9 · alertas y capítulos ---------- */
  var GRAV = { alta: 'Importante', media: 'A verificar', baja: 'Detalle', info: 'Para saber' };
  var CORTOS = {
    dcf85_cifra_vs_letras: 'Cifra y letras no coinciden: S/ 444,7 M o S/ 450 M',
    dcf82_anio_2026: 'Dice “año fiscal 2026”: S/ 270 M que no son gasto de 2027',
    vigencia_90_incompleta: 'La lista de lo que rige desde la publicación omite siete DCF',
    advertencia: 'Aún no es la ley publicada en El Peruano'
  };
  function corto(t) { t = String(t || ''); var mm = t.match(/^[\s\S]*?[.:;](?=\s|$)/); var p = mm ? mm[0] : t; return p.length > 90 ? p.slice(0, 86).replace(/\s+\S*$/, '') + '…' : p; }
  function alertas(lista, meta) {
    var items = lista.slice();
    if (meta && meta.advertencia) items.push({ id: 'advertencia', texto: meta.advertencia, gravedad: 'info' });
    var orden = { alta: 0, media: 1, baja: 2, info: 3 };
    items.sort(function (a, b) { return (orden[a.gravedad] != null ? orden[a.gravedad] : 4) - (orden[b.gravedad] != null ? orden[b.gravedad] : 4); });
    var cuenta = {}; items.forEach(function (a) { cuenta[a.gravedad] = (cuenta[a.gravedad] || 0) + 1; });
    cifra('alertas-cifra', String(items.length), 'detalles del texto para revisar antes de citar' + (cuenta.alta ? ': ' + cuenta.alta + ' importante' : '') + (cuenta.media ? ', ' + cuenta.media + ' a verificar' : '') + '.');
    $('lista-alertas').innerHTML = items.map(function (a, i) {
      var t = typeof a === 'string' ? a : (a.texto || '');
      var g = GRAV[a.gravedad] ? a.gravedad : '';
      var titulo = CORTOS[a.id] || corto(t);
      return '<li class="revela ' + (g ? 'g-' + g : '') + '" style="--d:' + (i * 80) + 'ms"><details><summary><span class="al-ico" aria-hidden="true">!</span><span class="al-sum">' +
        (g ? '<span class="grav">' + GRAV[g] + '</span> ' : '') + (a.base ? '<span class="tag">' + esc(a.base) + '</span> ' : '') + '<span class="al-tit">' + esc(titulo) + '</span></span></summary>' +
        '<div class="al-cuerpo"><p>' + esc(t) + linkPag(a.pagina) + '</p>' + (a.lectura ? '<p class="al-lec">' + esc(a.lectura) + '</p>' : '') + '</div></details></li>';
    }).join('');
    if (meta && meta.nota_ocr) $('nota-ocr').textContent = meta.nota_ocr + ' Contrasta las cifras con el original antes de citarlas.';
  }
  function capitulos(caps, meta) {
    if (!caps.length) return;
    var caja = $('capitulos'); $('capitulos-caja').hidden = false;
    if (meta && meta.estructura) $('capitulos-sub').textContent = meta.estructura + '.';
    function n(c) { return num(c.n_articulos) || num(c.n) || Math.max(1, (num(c.hasta) || 0) - (num(c.desde) || 0) + 1); }
    var mx = Math.max.apply(null, caps.map(n));
    caja.innerHTML = caps.map(function (c, i) {
      var k = n(c), col = PALETA[i % PALETA.length];
      var rango = c.articulos ? (/^(DCF|DCT)$/.test(c.numero) ? '' : 'arts. ' + c.articulos) : '';
      return '<div class="capi" data-tip="' + esc((c.numero ? c.numero + ' · ' : '') + (c.nombre || '') + '\n' + k + (/^(DCF|DCT)$/.test(c.numero) ? ' disposiciones' : ' artículos') + (rango ? ' (' + rango + ')' : '')) + '"><span class="capi-num">' + esc(c.numero || '') + '</span><span class="capi-t">' + esc(c.nombre || '') + '</span>' +
        '<span class="capi-fila"><span class="capi-b" style="--w:' + (k / mx * 100).toFixed(2) + '%;background:' + col + ';--d:' + (i * 60) + 'ms"></span><span class="capi-n">' + k + '</span></span></div>';
    }).join('');
    cuandoVisible(caja, function () { caja.classList.add('crece'); }, 0.2);
  }

  /* ---------- progreso de lectura ---------- */
  function progreso() {
    var b = $('progreso-barra'); if (!b) return;
    var pend = false;
    function act() {
      pend = false;
      var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
      b.style.transform = 'scaleX(' + (max > 0 ? (h.scrollTop || document.body.scrollTop) / max : 0).toFixed(4) + ')';
    }
    window.addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(act); } }, { passive: true });
    act();
  }

  function yape() {
    var b = $('yape-btn'), x = $('yape-box'); if (!b || !x) return;
    b.addEventListener('click', function () {
      var abrir = x.hasAttribute('hidden');
      if (abrir) x.removeAttribute('hidden'); else x.setAttribute('hidden', '');
      b.setAttribute('aria-expanded', String(abrir));
    });
  }

  function seguro(nombre, fn) { try { fn(); } catch (e) { if (window.console) console.warn('Escena ' + nombre + ':', e); } }

  /* utilidades compartidas con historico.js y menu.js */
  window.PRESU = { esc: esc, num: num, arr: arr, miles: miles, fmtM: fmtM, pct: pct, veces: veces, cifra: cifra, cuandoVisible: cuandoVisible,
    REDUCE: REDUCE, NB: NB, COL_NIVEL: COL_NIVEL, COL_TIPO: COL_TIPO, seguro: seguro, revelar: function () { revelar(); } };

  /* ---------- arranque ---------- */
  yape(); progreso(); tooltip(); seguro('reproductor', reproductor);
  cargar().then(function (d) {
    var total = num(d.globales.total) || 266506.316735;
    seguro('contador', function () { contador(total); equivalencias(total); });
    seguro('cien', function () { waffle(d.globales); });
    seguro('apilado', function () { apilado(d.globales); });
    seguro('personal', function () { personal(d.personal); });
    seguro('topdown', function () { topdown(d.topdown, d.topdown_resumen); });
    seguro('destinos', function () { destinos(d); });
    seguro('camisea', function () { camisea(d.camisea, total); });
    seguro('fechas', function () { linea(d.fechas, d.fechas_nota); });
    seguro('alertas', function () { alertas(d.alertas, d.meta); capitulos(d.capitulos, d.meta); });
    revelar();
    document.dispatchEvent(new Event('presu-listo'));
  });
})();
