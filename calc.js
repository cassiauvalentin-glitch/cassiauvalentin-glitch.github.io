/* Motor de las calculadoras: lee la ficha (window.CALC), arma el resultado en vivo.
   Todo corre en el navegador; no se guarda ni se envía nada. */
(function () {
  "use strict";
  var C = window.CALC, $ = function (id) { return document.getElementById(id); };
  var loc = C.locale || "es", mon = C.moneda || null;

  // Separador decimal del país: coma en Argentina o España, punto en México o Perú.
  var DEC = (new Intl.NumberFormat(loc).format(1.5).match(/[.,]/) || [","])[0];
  // Lee lo que escribe la persona: 15000, 15.000, 15,000, 1.500,50, 1,500.50, S/ 1,200, 12,5 %.
  function num(t, tipo) {
    t = String(t == null ? "" : t).replace(/[a-z₡₲€$\/]+\.?/gi, "").replace(/[\s%'’]/g, "").replace("−", "-");
    if (!/^-?[\d.,]*\d[\d.,]*$/.test(t)) return NaN;
    var c = t.lastIndexOf(","), p = t.lastIndexOf(".");
    if (c > -1 && p > -1) t = c > p ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
    else if (c > -1 || p > -1) {
      var sep = c > -1 ? "," : ".", partes = t.split(sep);
      var miles = /^-?[1-9]\d{0,2}([.,]\d{3})+$/.test(t);
      // «15,000» en plata o en cantidades enteras son quince mil en cualquier país; en lo demás manda la costumbre local.
      if (miles && (partes.length > 2 || tipo === "dinero" || tipo === "entero" || sep !== DEC)) t = partes.join("");
      else if (partes.length > 2) return NaN;
      else t = partes.join(".");
    }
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
      var n = num(el.value, c.tipo);
      if (isNaN(n) || (c.min != null && n < c.min) || (c.max != null && n > c.max)) {
        if (!err) err = c.label + (c.min != null && c.max != null ? ": entre " + fmt(c.min) + " y " + fmt(c.max) : ": revisa el número");
      }
      v[c.id] = n;
    });
    return { v: v, err: err };
  }
  function calcular() {
    var l = leer(), box = $("res"), av = $("aviso");
    if (l.err) {
      av.textContent = l.err; box.classList.add("gris");
      C.resultados.forEach(function (o) { var el = $("r-" + o.id); if (el) el.textContent = o.tipo === "tabla" ? "" : "—"; });
      return;
    }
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

// Enlaces de afiliado con zona: solo se muestran a quien está en ese país.
(function(){try{var z=Intl.DateTimeFormat().resolvedOptions().timeZone||"";document.querySelectorAll(".oferta[data-zona]").forEach(function(o){if(z.indexOf(o.dataset.zona)===0||(o.dataset.zona==="America/Argentina"&&z==="America/Buenos_Aires"))o.hidden=false;});}catch(e){}})();

// Celular: barra fija con el resultado principal mientras el recuadro de resultado no se ve.
(function(){try{var res=document.getElementById("res");if(!res||!("IntersectionObserver" in window))return;var r1=res.querySelector(".r1 b");if(!r1)return;
var m=document.createElement("div");m.id="mini";m.hidden=true;m.setAttribute("role","button");m.setAttribute("aria-label","Ver el resultado completo");
var t=document.createElement("span");t.textContent=(res.querySelector(".r1").firstChild||{}).textContent||"Resultado";var v=document.createElement("b");m.appendChild(t);m.appendChild(v);document.body.appendChild(m);
var tocado=false,visible=true;function pinta(){v.textContent=r1.textContent;m.hidden=visible||!tocado||r1.textContent==="—";}
document.querySelectorAll("form.calc input, form.calc select").forEach(function(el){el.addEventListener("input",function(){tocado=true;pinta();});el.addEventListener("change",function(){tocado=true;pinta();});});
new IntersectionObserver(function(es){visible=es[0].isIntersecting;pinta();}).observe(res);
new MutationObserver(pinta).observe(r1,{childList:true,characterData:true,subtree:true});
m.addEventListener("click",function(){res.scrollIntoView({behavior:"smooth",block:"center"});});}catch(e){}})();
