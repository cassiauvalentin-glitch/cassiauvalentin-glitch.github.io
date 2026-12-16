/* Motor de las calculadoras: lee la ficha (window.CALC), arma el resultado en vivo.
   Todo corre en el navegador; no se guarda ni se envía nada. */
(function () {
  "use strict";
  var C = window.CALC, $ = function (id) { return document.getElementById(id); };
  var loc = C.locale || "es", mon = C.moneda || null;

  function num(t) {
    t = String(t == null ? "" : t).trim().replace(/\s|\$|%/g, "");
    if (!t) return NaN;
    var c = t.lastIndexOf(","), p = t.lastIndexOf(".");
    if (c > -1 && p > -1) t = c > p ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
    else if (c > -1) t = /,\d{3}$/.test(t) && t.split(",").length > 2 ? t.replace(/,/g, "") : t.replace(",", ".");
    else if (p > -1 && /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    return Number(t);
  }
  function fmt(x, tipo) {
    if (typeof x === "string") return x;
    if (x == null || !isFinite(x)) return "—";
    if (tipo === "dinero") return mon ? new Intl.NumberFormat(loc, { style: "currency", currency: mon, maximumFractionDigits: 2, useGrouping: "always" }).format(x)
      : "$ " + new Intl.NumberFormat(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: "always" }).format(x);
    if (tipo === "porcentaje") return new Intl.NumberFormat(loc, { maximumFractionDigits: 2, useGrouping: "always" }).format(x) + " %";
    if (tipo === "entero") return new Intl.NumberFormat(loc, { maximumFractionDigits: 0, useGrouping: "always" }).format(x);
    return new Intl.NumberFormat(loc, { maximumFractionDigits: 2, useGrouping: "always" }).format(x);
  }
  var f = new Function("v", C.calculo);

  function leer() {
    var v = {}, err = null;
    C.campos.forEach(function (c) {
      var el = $("f-" + c.id);
      if (c.tipo === "select") { v[c.id] = isNaN(Number(el.value)) ? el.value : Number(el.value); return; }
      if (c.tipo === "check") { v[c.id] = el.checked; return; }
      var n = num(el.value);
      if (isNaN(n) || (c.min != null && n < c.min) || (c.max != null && n > c.max)) {
        if (!err) err = c.label + (c.min != null && c.max != null ? ": entre " + fmt(c.min) + " y " + fmt(c.max) : ": revisá el número");
      }
      v[c.id] = n;
    });
    return { v: v, err: err };
  }
  function calcular() {
    var l = leer(), box = $("res"), av = $("aviso");
    if (l.err) { av.textContent = l.err; box.classList.add("gris"); return; }
    av.textContent = "";
    var r;
    try { r = f(l.v); } catch (e) { av.textContent = "No se pudo calcular con esos datos."; return; }
    box.classList.remove("gris");
    C.resultados.forEach(function (o, i) {
      var el = $("r-" + o.id);
      if (!el) return;
      if (o.tipo === "tabla") {
        var t = r[o.id] || [], h = "<tr>" + o.columnas.map(function (c) { return "<th>" + c[1] + "</th>"; }).join("") + "</tr>";
        t.slice(0, 600).forEach(function (fila) {
          h += "<tr>" + o.columnas.map(function (c) { return "<td>" + fmt(fila[c[0]], c[2]) + "</td>"; }).join("") + "</tr>";
        });
        el.innerHTML = h;
      } else el.textContent = fmt(r[o.id], o.tipo);
    });
    if (r.nota) av.textContent = r.nota;
  }
  C.campos.forEach(function (c) {
    var el = $("f-" + c.id);
    el.addEventListener("input", calcular);
    el.addEventListener("change", calcular);
  });
  var q = new URLSearchParams(location.search);
  C.campos.forEach(function (c) { if (q.has(c.id)) { var el = $("f-" + c.id); if (c.tipo === "check") el.checked = q.get(c.id) === "1"; else el.value = q.get(c.id); } });
  calcular();
  var comp = $("compartir");
  if (comp) comp.addEventListener("click", function (e) {
    e.preventDefault();
    var l = leer(), p = new URLSearchParams();
    C.campos.forEach(function (c) { var el = $("f-" + c.id); p.set(c.id, c.tipo === "check" ? (el.checked ? "1" : "0") : el.value); });
    var u = location.origin + location.pathname + "?" + p.toString();
    if (navigator.share) navigator.share({ title: document.title, url: u }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { comp.textContent = "¡Enlace copiado!"; });
  });
})();
