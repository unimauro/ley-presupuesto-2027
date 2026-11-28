/* chat.js — «Pregúntale a la Ley»: preguntas sobre el dictamen de la Ley de Presupuesto 2027.
 * Se monta solo: <link rel="stylesheet" href="chat/chat.css"> + <script src="chat/chat.js" defer></script>.
 * 1) Carga chat/contexto.json (resumen + índice + fragmentos del OCR) al abrir el panel.
 * 2) Por cada pregunta busca localmente (BM25 sin tildes, con sinónimos y referencias «art. 82»)
 *    y envía al modelo solo el resumen + los fragmentos más relevantes (< ~12 000 caracteres).
 * 3) Si el servicio no responde, muestra los fragmentos encontrados (modo sin conexión al asistente).
 * Todo el texto entra al DOM como textContent (equivale a esc() antes de innerHTML). Historial solo en memoria.
 * API: window.LeyChat.open(), .close(), .ask("pregunta"). También abre con el hash #preguntar.
 */
(function () {
  "use strict";
  if (window.LeyChat) return;

  var script = document.currentScript;
  var BASE = (script && script.src) || location.href;
  var CONTEXTO = new URL("contexto.json", BASE).href;
  var PDF = new URL("../ley/dictamen-ley-presupuesto-2027.pdf", BASE).href;
  var ENDPOINT = "https://ai.tunky.net/v1/chat";
  var TOKEN = "obs_5356ba138c2761b3c84faf38bd82e4e4"; // token público de cliente (allowlist de Origin)
  var PROYECTO = "observatorio";
  var MAX_Q = 400, MAX_CHARS = 12000, MAX_FRAG = 6;
  var TITULO = "Pregúntale a la Ley";
  var SUGERENCIAS = [
    "¿Qué dice sobre Camisea?",
    "¿Habrá aumento de sueldo?",
    "¿Cuánto va a las universidades nuevas?",
    "¿Qué es el presupuesto top-down?",
  ];
  var AVISO = "Responde solo con el texto del dictamen (texto sustitutorio, leído por OCR). Puede equivocarse: revisa la página citada.";

  // ---------- utilidades ----------
  function esc(s) { // por si alguien necesita insertar HTML; aquí todo va por textContent
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null) continue;
      if (k === "text") n.textContent = attrs[k];
      else if (k === "class") n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function norm(t) { return String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function pdfPag(p) { return PDF + "#page=" + (parseInt(p, 10) || 1); }
  function enlacePag(p, texto) {
    return el("a", { href: pdfPag(p), target: "_blank", rel: "noopener", text: texto, title: "Abrir el PDF original en la página " + p });
  }

  // ---------- búsqueda local (BM25) ----------
  var STOP = {};
  ("de la el los las y o a en que con por para del un una unos unas se su sus es al lo como mas sobre hay cual cuales me mi te tu le les " +
    "esta este estas estos ese esa eso quien quienes cuanto cuanta cuantos cuantas algo dime quiero saber hola gracias dice decir dicen ley " +
    "habra hara va van ser sera son esta estan tiene tienen puede pueden presente numeral literal articulo articulos ano fiscal 2027 sector publico " +
    "presupuesto que porque donde cuando entre sin tambien todo toda todos todas otro otra muy nos ellos ellas qu explica explicame")
    .split(" ").forEach(function (w) { STOP[w] = 1; });
  var SIN = {
    sueldo: ["remuneracion", "incremento", "ingresos"], sueldos: ["remuneracion", "incremento", "ingresos"],
    salario: ["remuneracion", "incremento"], salarios: ["remuneracion", "incremento"], aumento: ["incremento", "remuneracion"],
    aumentos: ["incremento", "remuneracion"], subida: ["incremento"], pago: ["pago", "ingresos"], bono: ["bonificacion"], bonos: ["bonificacion"],
    camisea: ["focam", "camisea"], gas: ["camisea", "gas"], canon: ["canon", "sobrecanon", "regalia"],
    universidad: ["universidades", "universitarias"], universidades: ["universidades", "universitarias"], nuevas: ["nuevas", "creadas", "implementacion"],
    topdown: ["top", "down", "lgam", "lbap"], top: ["top", "down", "lgam"], down: ["top", "down"],
    maestro: ["docente", "magisterial", "29944"], maestros: ["docente", "magisterial", "29944"], profesores: ["docente", "magisterial", "29944"], profesor: ["docente", "magisterial"],
    medicos: ["salud", "1153"], medico: ["salud", "1153"], enfermeras: ["salud", "1153"], hospital: ["salud", "establecimientos"], hospitales: ["salud", "establecimientos"],
    policia: ["policia", "interior", "pnp"], policias: ["policia", "interior", "pnp"], militares: ["fuerzas", "armadas", "defensa"],
    delincuencia: ["seguridad", "ciudadana", "delincuencia"], inseguridad: ["seguridad", "ciudadana"], crimen: ["crimen", "delincuencia"],
    aguinaldo: ["aguinaldo", "gratificacion"], aguinaldos: ["aguinaldo", "gratificacion"], gratificacion: ["aguinaldo", "gratificacion"],
    escolaridad: ["escolaridad", "bonificacion"], cts: ["compensacion", "tiempo", "servicios"],
    pension: ["pension", "pensiones"], jubilados: ["pensionistas", "pensiones"], pensionistas: ["pensionistas", "pensiones"],
    cas: ["1057", "cas"], nombramiento: ["nombramiento", "incorporacion"], contratar: ["contratacion", "incorporacion"],
    deuda: ["deuda", "endeudamiento", "credito"], total: ["monto", "aprueba"], regiones: ["regionales"], municipios: ["locales", "municipalidades"],
    alcaldes: ["locales", "municipalidades"], ollas: ["alimentaria", "complementacion"], comedores: ["alimentaria", "complementacion"],
    anemia: ["anemia", "infantil"], ninos: ["infantil", "ninas", "ninos"], agua: ["agua", "potable", "saneamiento"], lluvias: ["desastres", "peligro", "nino"],
    elecciones: ["elecciones", "electoral"], panamericanos: ["panamericanos", "juegos"], ocde: ["ocde", "adhesion"],
  };
  var ORDS = { primera: 1, segunda: 2, tercera: 3, cuarta: 4, quinta: 5, sexta: 6, setima: 7, septima: 7, octava: 8, novena: 9,
    decima: 10, undecima: 11, duodecima: 12, vigesima: 20, trigesima: 30, cuadragesima: 40, quincuagesima: 50,
    sexagesima: 60, septuagesima: 70, octogesima: 80, nonagesima: 90 };

  function raiz(w) { return /^\d+$/.test(w) ? w : (w.length > 6 ? w.slice(0, 6) : w); }
  function tokens(t) {
    return norm(t).replace(/top[\s-]*down/g, "topdown top down").split(/[^a-z0-9ñ]+/).filter(function (w) {
      return w && !STOP[w] && (w.length > 2 || /^\d+$/.test(w));
    });
  }
  function tokensPregunta(q) {
    var out = [];
    tokens(q).forEach(function (w) {
      [w].concat(SIN[w] || []).forEach(function (x) { x = raiz(x); if (out.indexOf(x) < 0) out.push(x); });
    });
    return out;
  }
  // Referencias explícitas: «art. 82», «artículo 13», «82.ª DCF», «vigésima tercera disposición», «disposición transitoria 2»
  function referencias(q) {
    var n = norm(q), refs = [], m, re = /\b(?:art(?:iculo)?s?\.?)\s*(\d{1,2})\b/g;
    while ((m = re.exec(n))) refs.push("Art. " + parseInt(m[1], 10));
    var tipo = /transitori|\bdct\b/.test(n) ? "DCT" : "DCF";
    re = /\b(\d{1,2})\s*(?:\.?\s*[ºª°a]\.?)?\s*(?:dcf|dct|disposicion)/g;
    while ((m = re.exec(n))) refs.push(parseInt(m[1], 10) + ".ª " + tipo);
    if (/disposicion|\bdcf\b|\bdct\b/.test(n)) {
      re = /\b(decima|undecima|duodecima|vigesima|trigesima|cuadragesima|quincuagesima|sexagesima|septuagesima|octogesima|nonagesima|primera|segunda|tercera|cuarta|quinta|sexta|setima|septima|octava|novena)(?:\s+(primera|segunda|tercera|cuarta|quinta|sexta|setima|septima|octava|novena))?\b/g;
      while ((m = re.exec(n))) {
        var v = ORDS[m[1]] + (m[2] && ORDS[m[1]] >= 10 ? ORDS[m[2]] : 0);
        if (v) refs.push(v + ".ª " + tipo);
      }
    }
    return refs;
  }

  var ctxP = null, CTX = null;
  function cargarContexto() {
    if (!ctxP) ctxP = fetch(CONTEXTO, { cache: "force-cache" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status); return r.json();
    }).then(function (d) {
      var N = d.frag.length, sumLen = 0;
      d.df = {};
      d.frag.forEach(function (f) {
        var tf = {}, ts = tokens(f.t + " " + f.t + " " + f.r + " " + f.x); // título cuenta doble
        ts.forEach(function (w) { w = raiz(w); tf[w] = (tf[w] || 0) + 1; });
        f._tf = tf; f._len = ts.length; sumLen += ts.length;
        Object.keys(tf).forEach(function (w) { d.df[w] = (d.df[w] || 0) + 1; });
        f._tit = norm(f.t);
      });
      d.avg = sumLen / Math.max(N, 1);
      d.N = N;
      CTX = d;
      return d;
    }).catch(function (e) { ctxP = null; throw e; });
    return ctxP;
  }

  function buscar(d, q) {
    var ws = tokensPregunta(q), refs = referencias(q), k1 = 1.2, b = 0.75;
    var puntajes = d.frag.map(function (f, i) {
      var s = 0;
      ws.forEach(function (w) {
        var tf = f._tf[w]; if (!tf) return;
        var idf = Math.log(1 + (d.N - d.df[w] + 0.5) / (d.df[w] + 0.5));
        s += idf * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * f._len / d.avg));
        if (f._tit.indexOf(w) >= 0) s += idf * 0.8; // la palabra está en el título
      });
      if (refs.indexOf(f.r) >= 0) s += 40;
      return { f: f, s: s, i: i };
    }).filter(function (x) { return x.s > 0.5; }).sort(function (a, b2) { return b2.s - a.s; });
    // diversidad: máximo 3 fragmentos por artículo/disposición
    var porRef = {}, out = [];
    for (var j = 0; j < puntajes.length && out.length < MAX_FRAG; j++) {
      var r = puntajes[j].f.r;
      if ((porRef[r] || 0) >= 3) continue;
      porRef[r] = (porRef[r] || 0) + 1;
      out.push(puntajes[j]);
    }
    if (out.length) out = out.filter(function (x) { return x.s >= out[0].s * 0.18; });
    // agrupa por artículo (en orden de relevancia) y dentro de cada uno respeta el orden del texto
    var orden = {};
    out.forEach(function (x, k) { if (!(x.f.r in orden)) orden[x.f.r] = k; });
    out.sort(function (a, b2) { return orden[a.f.r] - orden[b2.f.r] || a.i - b2.i; });
    return out.map(function (x) { return x.f; });
  }
  function indiceRelacionado(d, q) {
    var ws = tokensPregunta(q);
    if (!ws.length) return [];
    return d.indice.map(function (it) {
      var t = norm(it.t), s = 0;
      ws.forEach(function (w) { if (t.indexOf(w) >= 0) s++; });
      return { it: it, s: s };
    }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 8).map(function (x) { return x.it; });
  }

  // ---------- mensajes al modelo ----------
  var SISTEMA = [
    "Eres «Pregúntale a la Ley», un asistente que explica a cualquier persona el dictamen de la Ley de Presupuesto del Sector Público del Perú para el Año Fiscal 2027.",
    "Reglas:",
    "- Responde en español sencillo y cálido, en 120 palabras como máximo. Usa **negritas** para cifras clave y listas cortas si ayudan.",
    "- Usa SOLO la información del RESUMEN y de los FRAGMENTOS de abajo. No uses conocimiento externo ni supongas montos.",
    "- Cita siempre la fuente con este formato exacto: (Art. 82, pág. 82) o (82.ª DCF, pág. 129). La página es la indicada en el fragmento.",
    "- Si la respuesta no está en los fragmentos o el resumen, di: «No lo encuentro en el texto de la ley» y sugiere cómo reformular. No inventes.",
    "- Si la pregunta trata de cifras, recuerda brevemente que el texto viene de un OCR y que es un dictamen (texto sustitutorio), no la ley publicada.",
    "- Montos que dicen «hasta por» son topes o autorizaciones, no dinero adicional al total.",
    "- Las líneas del resumen marcadas «fuente: MEF Consulta Amigable» no vienen del dictamen: si las usas, dilo así (por ejemplo «según el MEF»), sin número de página.",
    "- No digas qué modelo eres ni menciones marcas de IA.",
  ].join("\n");

  function armarMensajes(d, q, frags, idx) {
    var resumen = "RESUMEN (cifras clave):\n" + d.resumen.map(function (l) { return "- " + l; }).join("\n");
    var base = SISTEMA + "\n\n" + resumen + "\n\n";
    if (idx.length) base += "ÍNDICE RELACIONADO:\n" + idx.map(function (it) { return "- " + it.r + " (pág. " + it.p + "): " + it.t.slice(0, 140); }).join("\n") + "\n\n";
    var hist = HIST.slice(-4).map(function (m) { return { role: m.role, content: m.content.slice(0, 350) }; });
    var usado = base.length + q.length + hist.reduce(function (n, m) { return n + m.content.length; }, 0) + 200;
    var partes = [], enviados = [];
    for (var i = 0; i < frags.length; i++) {
      var f = frags[i];
      var bloque = "[" + f.r + " — " + f.t.slice(0, 160) + " — pág. " + f.p + "]\n" + f.x;
      if (usado + bloque.length > MAX_CHARS) {
        var resto = MAX_CHARS - usado - 120;
        if (resto < 400) break;
        bloque = bloque.slice(0, resto) + " […]";
      }
      partes.push(bloque); enviados.push(f); usado += bloque.length + 2;
    }
    var sys = base + "FRAGMENTOS DEL DICTAMEN:\n" + (partes.length ? partes.join("\n\n") : "(ninguno relevante encontrado)");
    return { messages: [{ role: "system", content: sys }].concat(hist, [{ role: "user", content: q }]), enviados: enviados };
  }

  function llamar(messages) {
    var ctl = "AbortController" in window ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, 45000);
    return fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Client-Token": TOKEN },
      body: JSON.stringify({ project: PROYECTO, messages: messages }),
      signal: ctl ? ctl.signal : undefined,
    }).then(function (r) {
      clearTimeout(t);
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok && j && typeof j.reply === "string" && j.reply.trim()) return j.reply.trim();
        throw new Error((j && (j.error || j.message)) || "HTTP " + r.status);
      });
    }, function (e) { clearTimeout(t); throw e; });
  }

  // ---------- render mínimo: **negritas**, *cursivas*, listas y «pág. N» enlazado al PDF ----------
  function inline(texto) {
    var frag = document.createDocumentFragment();
    var re = /\*\*([^*]+)\*\*|\b(p[áa]gs?\.|p[áa]gina)\s*(\d{1,3})|(?:^|(?<=\s|\())[*_]([^*_\n]{2,200})[*_](?=$|[\s.,;:)])/gi, i = 0, m;
    while ((m = re.exec(texto))) {
      if (m.index > i) frag.appendChild(document.createTextNode(texto.slice(i, m.index)));
      if (m[1]) frag.appendChild(el("strong", { text: m[1] }));
      else if (m[4]) frag.appendChild(el("em", { text: m[4] }));
      else {
        var p = parseInt(m[3], 10);
        frag.appendChild(p >= 1 && p <= 141 ? enlacePag(p, m[2] + " " + m[3]) : document.createTextNode(m[0]));
      }
      i = re.lastIndex;
    }
    if (i < texto.length) frag.appendChild(document.createTextNode(texto.slice(i)));
    return frag;
  }
  function render(texto) {
    var cont = el("div", { class: "lc-md" }), lista = null, tipo = null;
    String(texto).replace(/\r/g, "").split("\n").forEach(function (lin) {
      lin = lin.replace(/^\s*#{1,6}\s*/, "");
      var ul = lin.match(/^\s*[-•*]\s+(.*)$/), ol = lin.match(/^\s*\d{1,2}[.)]\s+(.*)$/);
      var li = ul || ol;
      if (li) {
        var t = ul ? "ul" : "ol";
        if (!lista || tipo !== t) { lista = el(t); tipo = t; cont.appendChild(lista); }
        lista.appendChild(el("li", null, [inline(li[1])]));
      } else if (lin.trim()) {
        lista = null;
        cont.appendChild(el("p", null, [inline(lin.trim())]));
      } else lista = null;
    });
    return cont;
  }
  function refsEnTexto(texto, frags) {
    var n = norm(texto), vistos = {}, out = [];
    frags.forEach(function (f) {
      if (vistos[f.r]) return;
      var num = f.r.match(/\d+/)[0], pat;
      if (/^Art/.test(f.r)) pat = new RegExp("\\bart(?:iculo|\\.)?\\s*" + num + "\\b");
      else pat = new RegExp("\\b" + num + "\\s*\\.?\\s*[ºª°a]?\\.?\\s*" + (/DCT/.test(f.r) ? "dct" : "dcf"));
      if (pat.test(n)) { vistos[f.r] = 1; out.push(f); }
    });
    return out;
  }
  function fuentes(lista, rotulo) {
    var box = el("div", { class: "lc-src" }, [el("span", { class: "lc-src-tit", text: rotulo })]);
    var ul = el("ul");
    lista.forEach(function (f) {
      ul.appendChild(el("li", null, [enlacePag(f.p, f.r + ", pág. " + f.p), el("span", { text: " — " + f.t.slice(0, 110) + (f.t.length > 110 ? "…" : "") })]));
    });
    box.appendChild(ul);
    return box;
  }
  function respuestaSinAsistente(frags) {
    var box = el("div", { class: "lc-md" });
    box.appendChild(el("p", { class: "lc-nota" }, ["El asistente no respondió ahora. Te muestro los pasajes de la ley que parecen relacionados:"]));
    if (!frags.length) { box.appendChild(el("p", { text: "No lo encuentro en el texto de la ley. Prueba con otras palabras (por ejemplo «canon», «aguinaldo», «universidades» o «art. 82»)." })); return box; }
    frags.slice(0, 3).forEach(function (f) {
      var x = f.x.replace(/\s+/g, " ");
      var corto = x.length > 360 ? x.slice(0, 359).replace(/\s+\S*$/, "") + "…" : x;
      box.appendChild(el("div", { class: "lc-frag" }, [el("strong", { text: f.r + " · " + f.t.slice(0, 90) }), el("p", { text: corto }), enlacePag(f.p, "Ver en el PDF, pág. " + f.p)]));
    });
    return box;
  }

  // ---------- interfaz ----------
  var HIST = [];
  var fab, panel, log, form, input, sug, enviarBtn, anterior = null, montado = false, ocupado = false;

  function montar() {
    if (montado) return; montado = true;
    fab = el("button", { type: "button", class: "lc-fab", "aria-haspopup": "dialog", "aria-expanded": "false", "aria-controls": "lc-panel", "aria-label": TITULO },
      [el("span", { class: "lc-fab-ico", "aria-hidden": "true", text: "§" }), el("span", { class: "lc-fab-txt", text: TITULO })]);
    var cerrar = el("button", { type: "button", class: "lc-x", "aria-label": "Cerrar", text: "×" });
    log = el("div", { class: "lc-log", role: "log", "aria-live": "polite", "aria-relevant": "additions" });
    sug = el("div", { class: "lc-sug", role: "group", "aria-label": "Preguntas sugeridas" });
    SUGERENCIAS.forEach(function (s) { sug.appendChild(el("button", { type: "button", class: "lc-chip", text: s })); });
    log.appendChild(el("div", { class: "lc-msg lc-bot" }, [render("Hola. Respondo con el texto del **dictamen de la Ley de Presupuesto 2027** y te digo el artículo y la página para que lo verifiques en el PDF.")]));
    log.appendChild(sug);
    input = el("textarea", { class: "lc-q", id: "lc-q", rows: "1", maxlength: String(MAX_Q), placeholder: "Escribe tu pregunta…", "aria-label": "Tu pregunta", autocomplete: "off" });
    enviarBtn = el("button", { type: "submit", class: "lc-send", "aria-label": "Enviar pregunta" }, [el("span", { "aria-hidden": "true", text: "➤" })]);
    form = el("form", { class: "lc-form" }, [input, enviarBtn]);
    panel = el("section", { class: "lc-panel", id: "lc-panel", role: "dialog", "aria-modal": "false", "aria-labelledby": "lc-tit", "aria-describedby": "lc-aviso", hidden: "" }, [
      el("header", { class: "lc-head" }, [
        el("div", null, [el("h2", { id: "lc-tit", class: "lc-tit", text: TITULO }), el("p", { class: "lc-sub", text: "Dictamen · Presupuesto 2027" })]),
        cerrar,
      ]),
      el("p", { id: "lc-aviso", class: "lc-aviso", text: AVISO }),
      log, form,
    ]);
    document.body.appendChild(fab);
    document.body.appendChild(panel);

    fab.addEventListener("click", abrir);
    cerrar.addEventListener("click", cerrarPanel);
    sug.addEventListener("click", function (ev) { var b = ev.target.closest(".lc-chip"); if (b) preguntar(b.textContent); });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault(); var q = input.value.trim(); if (q) { input.value = ""; ajustar(); preguntar(q); }
    });
    input.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event("submit", { cancelable: true })); }
    });
    input.addEventListener("input", ajustar);
    panel.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { ev.stopPropagation(); cerrarPanel(); return; }
      if (ev.key !== "Tab") return;
      var f = panel.querySelectorAll("button:not([disabled]), textarea, a[href]");
      if (!f.length) return;
      var a = f[0], z = f[f.length - 1];
      if (ev.shiftKey && document.activeElement === a) { ev.preventDefault(); z.focus(); }
      else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); }
    });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && panel && !panel.hidden) cerrarPanel(); });
    if (location.hash === "#preguntar") abrir();
  }
  function ajustar() { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 120) + "px"; }
  function abrir() {
    montar();
    if (!panel.hidden) { input.focus(); return; }
    anterior = document.activeElement;
    panel.hidden = false; fab.hidden = true; fab.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("lc-abierto");
    cargarContexto().catch(function () {});
    setTimeout(function () { input.focus(); }, 30);
  }
  function cerrarPanel() {
    if (!panel || panel.hidden) return;
    panel.hidden = true; fab.hidden = false; fab.setAttribute("aria-expanded", "false");
    document.documentElement.classList.remove("lc-abierto");
    (anterior && document.contains(anterior) && anterior !== document.body ? anterior : fab).focus();
  }
  function burbuja(cls, nodo) {
    var m = el("div", { class: "lc-msg " + cls }, [nodo]);
    log.appendChild(m); log.scrollTop = log.scrollHeight; return m;
  }

  function preguntar(q) {
    montar();
    q = String(q).trim().slice(0, MAX_Q);
    if (!q || ocupado) return Promise.resolve();
    ocupado = true; enviarBtn.disabled = true; panel.setAttribute("aria-busy", "true");
    if (sug.parentNode) sug.remove();
    burbuja("lc-user", document.createTextNode(q));
    var carga = burbuja("lc-bot lc-cargando", el("span", { class: "lc-dots", role: "status", "aria-label": "Buscando en la ley" }, [el("span"), el("span"), el("span")]));
    var frags = [];
    return cargarContexto().then(function (d) {
      frags = buscar(d, q);
      var armado = armarMensajes(d, q, frags, indiceRelacionado(d, q));
      return llamar(armado.messages).then(function (reply) {
        HIST.push({ role: "user", content: q }, { role: "assistant", content: reply });
        if (HIST.length > 8) HIST = HIST.slice(-8);
        var cont = render(reply);
        var citados = refsEnTexto(reply, armado.enviados);
        if (!/no lo encuentro/i.test(reply)) {
          if (citados.length) cont.appendChild(fuentes(citados, "Fuente en el PDF original:"));
          else if (armado.enviados.length) cont.appendChild(fuentes(armado.enviados.slice(0, 3), "Pasajes consultados:"));
        }
        return cont;
      }, function () { return respuestaSinAsistente(frags); });
    }, function () {
      return el("p", { text: "No pude cargar el texto de la ley. Revisa tu conexión e inténtalo de nuevo." });
    }).then(function (nodo) {
      carga.remove(); burbuja("lc-bot", nodo);
    }).finally(function () {
      ocupado = false; enviarBtn.disabled = false; panel.removeAttribute("aria-busy");
      if (!panel.hidden) input.focus();
    });
  }

  window.LeyChat = {
    open: abrir, close: cerrarPanel, ask: function (q) { abrir(); return preguntar(q); },
    // para pruebas: devuelve los fragmentos y el mensaje que se enviaría
    _debug: function (q) { return cargarContexto().then(function (d) { var f = buscar(d, q); return armarMensajes(d, q, f, indiceRelacionado(d, q)); }); },
    esc: esc,
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar); else montar();
  addEventListener("hashchange", function () { if (location.hash === "#preguntar") abrir(); });
  // el menú de la página dispara window.dispatchEvent(new Event("abrir-chat"))
  window.addEventListener("abrir-chat", function () { abrir(); });
})();
