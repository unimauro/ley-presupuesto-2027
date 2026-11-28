/* Menú fijo, panel en móvil, scrollspy y botón «Pregúntale». */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  var burger = $('nav-burger'), panel = $('nav-panel'), velo = $('nav-velo'), cerrarB = $('nav-cerrar');
  if (!burger || !panel) return;

  /* panel móvil */
  function abrir() {
    panel.hidden = false; velo.hidden = false;
    requestAnimationFrame(function () { panel.classList.add('abierto'); velo.classList.add('abierto'); });
    burger.setAttribute('aria-expanded', 'true'); burger.setAttribute('aria-label', 'Cerrar menú');
    document.body.classList.add('sin-scroll');
    var a = panel.querySelector('a[aria-current="true"]') || panel.querySelector('a'); if (a) a.focus();
  }
  function cerrar(devolverFoco) {
    if (panel.hidden) return;
    panel.classList.remove('abierto'); velo.classList.remove('abierto');
    burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Abrir menú');
    document.body.classList.remove('sin-scroll');
    setTimeout(function () { panel.hidden = true; velo.hidden = true; }, 220);
    if (devolverFoco) burger.focus();
  }
  burger.addEventListener('click', function () { if (panel.hidden) abrir(); else cerrar(true); });
  cerrarB.addEventListener('click', function () { cerrar(true); });
  velo.addEventListener('click', function () { cerrar(true); });
  panel.addEventListener('click', function (e) { if (e.target.closest('a')) cerrar(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) { cerrar(true); return; }
    if (e.key === 'Tab' && !panel.hidden) { // foco atrapado dentro del panel
      var f = panel.querySelectorAll('a,button'); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
    }
  });

  /* Pregúntale → evento para el bot */
  document.querySelectorAll('[data-abrir-chat]').forEach(function (b) {
    b.addEventListener('click', function () { cerrar(false); window.dispatchEvent(new Event('abrir-chat')); });
  });

  /* scrollspy: cada sección marca su enlace (las de «Cifras» y «Ojo» se agrupan) */
  var GRUPO = { tipo: 'cien', alertas: 'fechas' };
  var enlaces = Array.prototype.slice.call(document.querySelectorAll('.nav-links a, .nav-panel-links a'));
  function sincronizaOcultos() {
    enlaces.forEach(function (a) {
      var s = document.querySelector(a.getAttribute('href'));
      a.parentNode.hidden = !s || s.hidden;
    });
  }
  sincronizaOcultos();
  var hist = $('historia');
  if (hist && 'MutationObserver' in window) new MutationObserver(sincronizaOcultos).observe(hist, { attributes: true, attributeFilter: ['hidden'] });

  function marca(id) {
    enlaces.forEach(function (a) {
      var cont = a.closest('ul,ol');
      var objetivo = cont.querySelector('a[href="#' + id + '"]') ? id : (GRUPO[id] || id);
      if (a.getAttribute('href') === '#' + objetivo) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    var act = document.querySelector('.nav-links a[aria-current="true"]');
    if (act) { var ul = act.closest('.nav-links'); if (ul.scrollWidth > ul.clientWidth) ul.scrollLeft = act.offsetLeft - ul.clientWidth / 2 + act.offsetWidth / 2; }
  }
  var secciones = Array.prototype.slice.call(document.querySelectorAll('#inicio, main section[id], footer#apoya'));
  if ('IntersectionObserver' in window) {
    var visibles = {};
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { visibles[e.target.id] = e.isIntersecting; });
      var id = null;
      secciones.forEach(function (s) { if (visibles[s.id] && !s.hidden) id = id || s.id; });
      if (id) marca(id);
    }, { rootMargin: '-42% 0px -52% 0px' });
    secciones.forEach(function (s) { io.observe(s); });
  }
})();
