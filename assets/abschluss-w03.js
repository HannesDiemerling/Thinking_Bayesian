/* Abschluss-Parcours Workshop 03 „Denke Bayesianisch“: Stationen A, B, C und E.
   A  Dein Vorwissen    (Kapitel 3)      Prior an der Kurve einstellen
   B  Fahrt für Fahrt   (Kapitel 4, 5)   Fahrten kommen, der Posterior formt sich
   C  Zwei Köpfe        (Kapitel 5)      zwei Priors, gleiche Daten
   E  Wette auf morgen  (Kapitel 6)      Bereich wetten, 30 Morgen fallen
   Rahmen und Helfer: assets/abschluss.js (WSP, WSP.h). Texte: abschluss.qmd.
   Zahlen (Feedback/fortschritt-thinking.md): Prior des Workshops Mitte 8, SD 2; Fahrten 3, 7, 5, 9, 6;
   Streuung der Fahrten SD 2,24 (Varianz 5); Posterior 6,4 / 0,89; Vorhersage SD 2,4. */
(function () {
  "use strict";
  var WSP = window.WSP; if (!WSP) { return; }
  var h = WSP.h;

  /* ---------- Zahlen ---------- */
  var VAR_FAHRT = 5;                 // Varianz einer Fahrt um θ (SD 2,24 = SD der ersten fünf Fahrten)
  var X0 = -2, X1 = 14;              // feste Achse aller vier Stationen, in Minuten
  var HERSTELLER = { m: 8, sd: 2 };
  var M_MIN = 2, M_MAX = 11, SD_MIN = 1, SD_MAX = 4;   // Bereich des eigenen Priors
  // Feste Folge: je fünf Fahrten ergeben zusammen 30 Minuten, das Mittel bleibt also bei 6
  var FAHRTEN = [3, 7, 5, 9, 6, 8, 4, 6, 5, 7, 6, 3, 9, 6, 6, 4, 8, 7, 5, 6, 9, 5, 3, 6, 7, 6, 6, 2, 8, 8,
                 5, 7, 10, 4, 4, 7, 6, 5, 3, 9, 6, 8, 4, 7, 5, 2, 6, 9, 7, 6, 8, 5, 6, 4, 7, 6, 10, 3, 6, 5];

  function pdf(x, m, sd) { var z = (x - m) / sd; return Math.exp(-0.5 * z * z) / (sd * 2.5066282746310002); }
  function mittel(n) { var s = 0, i; for (i = 0; i < n; i++) { s += FAHRTEN[i]; } return n ? s / n : 0; }
  // Glockenkurve als Prior, Fahrten mit bekannter Streuung: Jede Seite zählt mit ihrer Genauigkeit
  function posterior(p, n, yq) {
    if (!n) { return { m: p.m, sd: p.sd, gewicht: 1 }; }
    var gp = 1 / (p.sd * p.sd), gd = n / VAR_FAHRT;
    return { m: (p.m * gp + yq * gd) / (gp + gd), sd: Math.sqrt(1 / (gp + gd)), gewicht: gp / (gp + gd) };
  }
  function prior(ctx) {
    var p = ctx.merken && ctx.merken.w3prior;
    return p ? { m: p.m, sd: p.sd } : { m: HERSTELLER.m, sd: HERSTELLER.sd };
  }
  // Gibt es einen Prior aus der ersten Station? Ohne ihn (Direktsprung) gilt der des Workshops.
  function eigenerPrior(ctx) { return !!(ctx.merken && ctx.merken.w3prior); }
  function z1(x) { return h.zahl(x, 1); }
  function runde(x, s) { return Math.round(x / s) * s; }
  function fuell(html, werte) {
    return String(html || "").replace(/\{(\w+)\}/g, function (a, k) { return werte[k] != null ? werte[k] : a; });
  }

  /* ---------- gemeinsame Zeichnung ---------- */
  function skala(d0, d1, r0, r1) {
    var f = function (x) { return r0 + (x - d0) / (d1 - d0) * (r1 - r0); };
    f.zurueck = function (px) { return d0 + (px - r0) / (r1 - r0) * (d1 - d0); };
    f.einheit = Math.abs((r1 - r0) / (d1 - d0));
    return f;
  }
  function leeren(g) { while (g.firstChild) { g.removeChild(g.firstChild); } }

  function achse(g, B, titel) {
    leeren(g);
    h.sv("line", { x1: B.l - 6, x2: B.r + 6, y1: B.u, y2: B.u, "class": "w3-achse__linie" }, g);
    var x, t;
    for (x = X0; x <= X1; x += 2) {
      h.sv("line", { x1: B.X(x), x2: B.X(x), y1: B.u, y2: B.u + 5, "class": "w3-achse__strich" }, g);
      t = h.sv("text", { x: B.X(x), y: B.u + 19, "class": "w3-achse__zahl", "text-anchor": "middle" }, g);
      t.textContent = h.zahl(x, 0);
    }
    t = h.sv("text", { x: (B.l + B.r) / 2, y: B.u + 38, "class": "w3-achse__titel", "text-anchor": "middle" }, g);
    t.textContent = titel;
  }

  /* Legt die Zeichenfläche an. opt: { ymax, titel, aufbau(B), male(B) }.
     Alle Elemente entstehen einmal (aufbau), jede Größenänderung ruft nur male. */
  function Bild(eltern, opt) {
    var B = { bereit: false };
    var gAchse;
    B.fl = h.flaeche(eltern, function (svg, b, hoehe) {
      if (!b || !hoehe || b < 40 || hoehe < 80) { return; }
      B.svg = svg; B.b = b; B.h = hoehe;
      B.l = 16; B.r = b - 16; B.o = opt.oben || 22; B.u = hoehe - 44;
      B.X = skala(X0, X1, B.l, B.r);
      B.Y = skala(0, opt.ymax, B.u, B.o);
      if (!B.bereit) {
        svg.setAttribute("class", ((svg.getAttribute("class") || "") + " w3-svg").replace(/^\s+/, ""));
        B.hinten = h.sv("g", {}, svg);
        gAchse = h.sv("g", { "class": "w3-achse", "aria-hidden": "true" }, svg);
        B.g = h.sv("g", {}, svg);
        opt.aufbau(B);
        B.bereit = true;
      } else if (gAchse.parentNode !== svg) {
        // falls die Fläche ihr SVG geleert hat: die eigenen Ebenen wieder einhängen
        svg.appendChild(B.hinten); svg.appendChild(gAchse); svg.appendChild(B.g);
      }
      achse(gAchse, B, opt.titel || "θ: eingesparte Minuten je Fahrt");
      opt.male(B);
    });
    return B;
  }
  function dKurve(B, m, sd, von, bis) {
    von = von == null ? X0 : Math.max(X0, von); bis = bis == null ? X1 : Math.min(X1, bis);
    var n = 160, d = "", i, x;
    for (i = 0; i <= n; i++) {
      x = von + (bis - von) * i / n;
      d += (i ? "L" : "M") + B.X(x).toFixed(1) + " " + B.Y(pdf(x, m, sd)).toFixed(1);
    }
    return d;
  }
  function dFlaeche(B, m, sd, von, bis) {
    von = Math.max(X0, von); bis = Math.min(X1, bis);
    if (!(bis > von)) { return "M0 0"; }
    return dKurve(B, m, sd, von, bis) + "L" + B.X(bis).toFixed(1) + " " + B.u + "L" + B.X(von).toFixed(1) + " " + B.u + "Z";
  }
  function setz(el, attrs) { var k; for (k in attrs) { if (attrs.hasOwnProperty(k)) { el.setAttribute(k, attrs[k]); } } }

  function legende(eltern, liste) {
    var box = h.el("div", "w3-legende"); box.setAttribute("aria-hidden", "true");
    liste.forEach(function (e) {
      var s = h.el("span", "w3-leg");
      var NS = "http://www.w3.org/2000/svg";
      var svg = document.createElementNS(NS, "svg");
      svg.setAttribute("width", "30"); svg.setAttribute("height", "12"); svg.setAttribute("viewBox", "0 0 30 12");
      var el;
      if (e.punkt) {
        el = document.createElementNS(NS, "circle"); setz(el, { cx: 15, cy: 6, r: 5, "class": e.klasse });
      } else {
        el = document.createElementNS(NS, "path"); setz(el, { d: "M2 6H28", "class": e.klasse });
      }
      svg.appendChild(el); s.appendChild(svg);
      s.appendChild(h.el("span", "", e.name));
      box.appendChild(s);
      e.el = s;
    });
    eltern.appendChild(box);
    return box;
  }
  function kennzahl(eltern, name) {
    var k = h.el("span", "wsp-kennzahl w3-kz");
    k.appendChild(h.el("span", "wsp-kennzahl__name", name));
    var w = h.el("span", "wsp-kennzahl__wert", ""); k.appendChild(w);
    eltern.appendChild(k);
    return { el: k, setze: function (t) { if (w.innerHTML !== t) { w.innerHTML = t; } } };
  }
  function geruest(ctx, klasse) {
    var wurzel = h.el("div", "w3-st " + klasse);
    var bild = h.el("div", "w3-bild");
    var fl = h.el("div", "w3-flaeche");
    var tafel = h.el("div", "wsp-tafel w3-tafel");
    wurzel.appendChild(bild); wurzel.appendChild(tafel);
    ctx.buehne.appendChild(wurzel);
    return { wurzel: wurzel, bild: bild, fl: fl, tafel: tafel };
  }
  // Ein Finger auf einem Griff zieht den Griff und blättert nicht die Seite
  // (touch-action wirkt in Chrome nicht auf Elemente innerhalb eines SVG)
  function fingerfest(e) {
    e.addEventListener("touchstart", function (ev) { if (ev.cancelable) { ev.preventDefault(); } }, { passive: false });
  }
  // Griff im SVG: großer unsichtbarer Kreis für Finger, sichtbarer Kreis mit Doppelpfeil
  function griffKreis(g, klasse) {
    var e = h.sv("g", { "class": "w3-griff " + (klasse || "") }, g);
    fingerfest(e);
    h.sv("circle", { r: 20, "class": "w3-griff__feld" }, e);
    h.sv("circle", { r: 15, "class": "w3-griff__puls" }, e);
    h.sv("circle", { r: 10.5, "class": "wsp-griff w3-griff__knopf" }, e);
    h.sv("path", { d: "M-5 0H5M-5 0l2.6-2.6M-5 0l2.6 2.6M5 0l-2.6-2.6M5 0l-2.6 2.6", "class": "w3-griff__pfeil" }, e);
    return e;
  }
  // Mehrere Werte gemeinsam federnd von einem Stand zum nächsten führen
  function wandler(start, male) {
    var jetzt = {}, von = {}, nach = {}, k;
    for (k in start) { jetzt[k] = start[k]; von[k] = start[k]; nach[k] = start[k]; }
    function auf(t) { for (var q in jetzt) { jetzt[q] = von[q] + (nach[q] - von[q]) * t; } male(jetzt); }
    var f = h.federwert(1, { schritt: auf });
    return {
      jetzt: jetzt,
      zu: function (ziel, sofort) {
        var q;
        for (q in jetzt) { von[q] = jetzt[q]; nach[q] = ziel[q] != null ? ziel[q] : jetzt[q]; }
        if (sofort || h.ruhig()) { f.setze(1); auf(1); } else { f.setze(0); f.ziel(1); }
      },
      stopp: function () { if (f.stopp) { f.stopp(); } }
    };
  }
  // Kleines Bild fürs Schlussbild
  function mini(kurven) {
    var NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 120 80"); svg.setAttribute("class", "w3-mini"); svg.setAttribute("aria-hidden", "true");
    var gipfel = 0;
    kurven.forEach(function (k) { gipfel = Math.max(gipfel, pdf(0, 0, k.sd)); });
    var B = { X: skala(X0, X1, 6, 114), Y: skala(0, gipfel * 1.08, 68, 8), u: 68 };
    var a = document.createElementNS(NS, "path"); setz(a, { d: "M4 68H116", "class": "w3-achse__linie" }); svg.appendChild(a);
    kurven.forEach(function (k) {
      var p;
      if (k.flaeche) { p = document.createElementNS(NS, "path"); setz(p, { d: dFlaeche(B, k.m, k.sd, X0, X1), "class": k.flaeche }); svg.appendChild(p); }
      p = document.createElementNS(NS, "path"); setz(p, { d: dKurve(B, k.m, k.sd), "class": "w3-k " + k.klasse }); svg.appendChild(p);
    });
    return svg;
  }

  /* =====================================================================
     A  Dein Vorwissen
     ===================================================================== */
  WSP.station("w03-a", function (ctx) {
    // Start: eine eigene, noch unentschiedene Kurve neben dem Prior des Workshops
    var p0 = (ctx.merken && ctx.merken.w3prior) || { m: 5, sd: 3 };
    var Z = { m: p0.m, sd: p0.sd };      // eingestellt
    var J = { m: p0.m, sd: p0.sd };      // gezeigt (federt nach)
    var bewegt = { m: false, sd: false }, lauf = 0;
    var G = geruest(ctx, "w3-a w3-wink");
    legende(G.bild, [
      { klasse: "w3-k w3-k-mein", name: "Dein Prior" },
      { klasse: "w3-k w3-k-herst", name: "Prior des Workshops (8, SD&nbsp;2)" }
    ]);
    G.bild.appendChild(G.fl);

    var kMitte = kennzahl(G.tafel, "Deine Mitte");
    var kSd = kennzahl(G.tafel, "Deine Unsicherheit (SD)");
    var lesart = h.el("p", "w3-satz w3-satz--3", ""); G.tafel.appendChild(lesart);
    G.tafel.appendChild(h.el("p", "w3-klein", ctx.text("hersteller")));
    var zeile = h.el("div", "w3-knoepfe"); G.tafel.appendChild(zeile);
    // Knopf „Prior des Workshops“: übernimmt Mitte 8, SD 2 (die Kurve, die die Legende so nennt)
    zeile.appendChild(h.knopf("Prior des Workshops", { leise: true, klick: function () {
      lauf++; anfassen(); setze(HERSTELLER.m, HERSTELLER.sd); ansage();
    } }));
    G.tafel.appendChild(h.el("p", "w3-klein w3-klein--leise", ctx.text("mitnehmen")));

    var E = {}, B;
    var fm = h.federwert(Z.m, { schritt: function (v) { J.m = v; male(); } });
    var fsd = h.federwert(Z.sd, { schritt: function (v) { J.sd = Math.max(0.6, v); male(); } });

    function zahlen() {
      kMitte.setze(z1(Z.m) + "&nbsp;min");
      kSd.setze(z1(Z.sd) + "&nbsp;min");
      lesart.innerHTML = fuell(ctx.text("lesart"), { von: z1(Z.m - 2 * Z.sd), bis: z1(Z.m + 2 * Z.sd) });
    }
    function setze(m, sd, sofort) {
      Z.m = h.begrenzen(runde(m, 0.1), M_MIN, M_MAX);
      Z.sd = h.begrenzen(runde(sd, 0.1), SD_MIN, SD_MAX);
      ctx.merken.w3prior = { m: Z.m, sd: Z.sd };
      if (sofort || h.ruhig()) { fm.setze(Z.m); fsd.setze(Z.sd); J.m = Z.m; J.sd = Z.sd; male(); }
      else { fm.ziel(Z.m); fsd.ziel(Z.sd); }
      zahlen();
      if (E.gipfel && E.gipfel.wspGriff) { E.gipfel.wspGriff.neu(); }
      if (E.rechts && E.rechts.wspGriff) { E.rechts.wspGriff.neu(); }
    }
    function anfassen() { G.wurzel.classList.remove("w3-wink"); }
    function pruef() { if (bewegt.m && bewegt.sd) { ctx.erreicht(); } }
    function ansage() {
      ctx.ansagen("Dein Prior: Mitte " + z1(Z.m) + " Minuten, SD " + z1(Z.sd) + ".");
    }

    function male() {
      if (!B || !B.bereit) { return; }
      var m = J.m, sd = J.sd, yg = B.Y(pdf(m, m, sd)), yf = B.Y(pdf(m + sd, m, sd));
      E.herst.setAttribute("d", dKurve(B, HERSTELLER.m, HERSTELLER.sd));
      E.flaeche.setAttribute("d", dFlaeche(B, m, sd, X0, X1));
      E.kern.setAttribute("d", dFlaeche(B, m, sd, m - 2 * sd, m + 2 * sd));
      E.kurve.setAttribute("d", dKurve(B, m, sd));
      setz(E.lot, { x1: B.X(m), x2: B.X(m), y1: yg, y2: B.u });
      setz(E.breite, { x1: B.X(m - sd), x2: B.X(m + sd), y1: yf, y2: yf });
      E.gipfel.setAttribute("transform", "translate(" + B.X(m).toFixed(1) + " " + yg.toFixed(1) + ")");
      E.rechts.setAttribute("transform", "translate(" + B.X(m + sd).toFixed(1) + " " + yf.toFixed(1) + ")");
      E.links.setAttribute("transform", "translate(" + B.X(m - sd).toFixed(1) + " " + yf.toFixed(1) + ")");
      setz(E.tGipfel, { x: h.begrenzen(B.X(m), B.l + 34, B.r - 34), y: Math.max(13, yg - 19) });
      E.tGipfel.textContent = z1(Z.m) + " min";
      var breit = 2 * sd * B.X.einheit;
      setz(E.tBreite, { x: B.X(m) - 9, y: yf + 20, opacity: breit > 170 ? 1 : 0 });
      E.tBreite.textContent = "± " + z1(Z.sd) + " min";
    }

    B = Bild(G.fl, {
      ymax: 0.45, oben: 26,
      aufbau: function (B) {
        var g = B.g;
        E.herst = h.sv("path", { "class": "w3-k w3-k-herst" }, g);
        E.flaeche = h.sv("path", { "class": "w3-f-mein" }, g);
        E.kern = h.sv("path", { "class": "w3-f-mein w3-f-mein--kern" }, g);
        E.lot = h.sv("line", { "class": "w3-lot" }, g);
        E.kurve = h.sv("path", { "class": "w3-k w3-k-mein" }, g);
        E.breite = h.sv("line", { "class": "w3-breite" }, g);
        E.tBreite = h.sv("text", { "class": "w3-marke w3-marke--hell", "text-anchor": "end" }, g);
        E.tGipfel = h.sv("text", { "class": "w3-marke w3-marke--fett", "text-anchor": "middle" }, g);
        // Reihenfolge im SVG = Tab-Reihenfolge: erst die Mitte (Gipfel), dann die Unsicherheit (Flanke)
        E.gipfel = griffKreis(g, "w3-griff--gipfel");
        E.links = griffKreis(g, "w3-griff--flanke");
        E.rechts = griffKreis(g, "w3-griff--flanke");
        E.links.setAttribute("aria-hidden", "true");

        var m0 = 0, sd0 = 0;
        h.ziehen(E.gipfel, {
          bezug: B.svg,
          start: function () { lauf++; anfassen(); m0 = Z.m; G.wurzel.classList.add("w3-zieht"); },
          zug: function (p) { if (Math.abs(p.dx) > 2) { bewegt.m = true; } setze(m0 + p.dx / B.X.einheit, Z.sd); },
          ende: function () { G.wurzel.classList.remove("w3-zieht"); ansage(); pruef(); }
        });
        h.griff(E.gipfel, {
          name: "Mitte deines Priors, in Minuten", min: M_MIN, max: M_MAX, schritt: 0.5, grob: 2,
          wert: function () { return Z.m; },
          setzen: function (v) { lauf++; anfassen(); bewegt.m = true; setze(v, Z.sd); pruef(); },
          text: function (v) { return z1(v) + " Minuten"; }
        });
        function flanke(el, vz) {
          h.ziehen(el, {
            bezug: B.svg,
            start: function () { lauf++; anfassen(); sd0 = Z.sd; G.wurzel.classList.add("w3-zieht"); },
            zug: function (p) { if (Math.abs(p.dx) > 2) { bewegt.sd = true; } setze(Z.m, sd0 + vz * p.dx / B.X.einheit); },
            ende: function () { G.wurzel.classList.remove("w3-zieht"); ansage(); pruef(); }
          });
        }
        flanke(E.rechts, 1); flanke(E.links, -1);
        h.griff(E.rechts, {
          name: "Unsicherheit deines Priors (SD), in Minuten", min: SD_MIN, max: SD_MAX, schritt: 0.25, grob: 1,
          wert: function () { return Z.sd; },
          setzen: function (v) { lauf++; anfassen(); bewegt.sd = true; setze(Z.m, v); pruef(); },
          text: function (v) { return "SD " + z1(v) + " Minuten"; }
        });
      },
      male: function () { male(); }
    });
    ctx.merken.w3prior = { m: Z.m, sd: Z.sd };
    zahlen(); male();

    return {
      zeig: function () {
        // Erst wandert der Gipfel (Mitte), dann die Flanke: weit heißt unsicher, eng heißt
        // festgelegt. Hat man selbst schon eingestellt, endet die Vorführung wieder bei der eigenen
        // Kurve; sonst beim Prior des Workshops (Mitte 8, SD 2), der in die nächsten Stationen geht.
        var id = ++lauf, eigen = bewegt.m || bewegt.sd, m = Z.m, sd = Z.sd;
        var schritte, mZeig;
        if (eigen) {
          mZeig = m <= 6.5 ? m + 2 : m - 2;
          schritte = [[mZeig, sd], [mZeig, SD_MAX], [mZeig, SD_MIN], [m, sd]];
        } else {
          mZeig = Math.abs(m - HERSTELLER.m) >= 1 ? HERSTELLER.m : 5.5;
          schritte = [[mZeig, sd], [mZeig, SD_MAX], [HERSTELLER.m, HERSTELLER.sd]];
        }
        anfassen();
        (function schritt(k) {
          if (id !== lauf) { return; }
          setze(schritte[k][0], schritte[k][1]);
          if (k < schritte.length - 1) { h.spaeter(1000, function () { schritt(k + 1); }); return; }
          h.spaeter(700, function () {
            if (id !== lauf) { return; }
            ansage();
            ctx.erreicht();
          });
        })(0);
      },
      verlassen: function () { lauf++; setze(Z.m, Z.sd, true); },
      bild: function () {
        return mini([{ m: HERSTELLER.m, sd: HERSTELLER.sd, klasse: "w3-k-herst" }, { m: Z.m, sd: Z.sd, klasse: "w3-k-mein", flaeche: "w3-f-mein" }]);
      }
    };
  });

  /* =====================================================================
     B  Fahrt für Fahrt
     ===================================================================== */
  WSP.station("w03-b", function (ctx) {
    var MAXN = 15, ZIEL = 10;
    var REST = ["", "eine Fahrt", "zwei Fahrten", "drei Fahrten", "vier Fahrten", "fünf Fahrten"];
    var P = prior(ctx), n = 0, lauf = 0;
    var D = [], fest = 0;            // gezeigte Fahrten; fest = wie viele davon aus der festen Folge kamen
    function dm() { var q = 0, i; for (i = 0; i < D.length; i++) { q += D[i]; } return D.length ? q / D.length : 0; }
    var G = geruest(ctx, "w3-b");
    var legB = [
      { klasse: "w3-k w3-k-prior", name: "Dein Prior" },
      { klasse: "w3-k w3-k-lik", name: "Likelihood" },
      { klasse: "w3-k w3-k-post", name: "Posterior" },
      { klasse: "w3-punkt", name: "Fahrt", punkt: true }
    ];
    legende(G.bild, legB);
    G.bild.appendChild(G.fl);

    var kN = kennzahl(G.tafel, "Fahrten");
    var kPost = kennzahl(G.tafel, "Posterior");
    var gew = h.el("div", "w3-gewicht");
    gew.innerHTML = '<div class="w3-gewicht__kopf"><span>Vorwissen <b class="w3-gewicht__zp"></b></span><span>Fahrten <b class="w3-gewicht__zd"></b></span></div>' +
      '<div class="w3-gewicht__bahn" aria-hidden="true"><span class="w3-gewicht__prior"></span></div>';
    G.tafel.appendChild(gew);
    var gewP = gew.querySelector(".w3-gewicht__prior"), gewZp = gew.querySelector(".w3-gewicht__zp"), gewZd = gew.querySelector(".w3-gewicht__zd");
    var satz = h.el("p", "w3-satz w3-satz--3", ""); G.tafel.appendChild(satz);
    var zeile = h.el("div", "w3-knoepfe"); G.tafel.appendChild(zeile);
    var kWeiter = h.knopf("Nächste Fahrt", { klick: function () { lauf++; naechste(); } });
    var kNeu = h.knopf("Von vorn", { leise: true, klick: function () { lauf++; n = 0; D = []; fest = 0; ctx.auftrag(); if (E.tNeu) { E.tNeu.classList.remove("w3-marke--an"); } punkteNeu(); stand(false); ctx.ansagen("Wieder ohne Fahrten."); } });
    zeile.appendChild(kWeiter); zeile.appendChild(kNeu);
    G.tafel.appendChild(h.el("p", "w3-klein", ctx.text("likelihood")));

    var E = { punkte: [] }, B, W;

    function ziel() {
      var yq = dm(), po = posterior(P, n, yq);
      return { pm: po.m, ps: po.sd, lm: n ? yq : FAHRTEN[0], ls: Math.sqrt(VAR_FAHRT / Math.max(1, n)), la: n ? 1 : 0, gw: po.gewicht };
    }
    function male(j) {
      if (!B || !B.bereit) { return; }
      j = j || W.jetzt;
      var ps = Math.max(0.2, j.ps), ls = Math.max(0.3, j.ls);
      E.prior.setAttribute("d", dKurve(B, P.m, P.sd));
      E.lik.setAttribute("d", dKurve(B, j.lm, ls));
      E.lik.setAttribute("opacity", h.begrenzen(j.la, 0, 1).toFixed(2));
      E.fl.setAttribute("d", dFlaeche(B, j.pm, ps, j.pm - 1.96 * ps, j.pm + 1.96 * ps));
      E.post.setAttribute("d", dKurve(B, j.pm, ps));
      setz(E.feld, { x: B.l, y: B.o, width: B.r - B.l, height: B.u - B.o + 30 });
      gewP.style.transform = "scaleX(" + h.begrenzen(j.gw, 0, 1).toFixed(4) + ")";
      punkteOrt();
    }
    function punkteOrt() {
      var i, k, hoehe = {}, v;
      for (i = 0; i < E.punkte.length; i++) {
        v = D[i]; k = hoehe[v] || 0; hoehe[v] = k + 1;
        setz(E.punkte[i], { cx: B.X(v).toFixed(1), cy: (B.u - 8 - k * 14).toFixed(1) });
        E.punkte[i].style.setProperty("--w3-fall", (-(B.u - k * 14)) + "px");
      }
    }
    function punkteNeu() {
      if (!B || !B.bereit) { return; }
      while (E.punkte.length > n) { E.gp.removeChild(E.punkte.pop()); }
      while (E.punkte.length < n) {
        E.punkte.push(h.sv("circle", { r: 6, "class": "w3-punkt" + (B.still ? "" : " w3-faellt") }, E.gp));
      }
      punkteOrt();
    }
    function stand(sofort) {
      var z = ziel(), po = posterior(P, n, dm());
      kN.setze(n ? n + ", Mittel&nbsp;" + z1(dm()) + "&nbsp;min" : "noch keine");
      kPost.setze(z1(po.m) + "&nbsp;min, SD&nbsp;" + h.zahl(po.sd, 2));
      gewZp.textContent = h.zahl(po.gewicht * 100, 0) + " %";
      gewZd.textContent = h.zahl(100 - po.gewicht * 100, 0) + " %";
      var eigen = eigenerPrior(ctx);
      satz.innerHTML = n ? fuell(ctx.text("intervall"), { von: z1(po.m - 1.96 * po.sd), bis: z1(po.m + 1.96 * po.sd) }) : ctx.text(eigen ? "start" : "start-workshop");
      if (legB[0].el && legB[0].el.lastChild) { legB[0].el.lastChild.textContent = eigen ? "Dein Prior" : "Prior des Workshops"; }
      kWeiter.disabled = n >= MAXN;
      kNeu.disabled = n === 0;
      if (W) { W.zu(z, sofort); }
    }
    function naechste(eigen) {
      if (n >= MAXN) { return false; }
      if (eigen == null) { D.push(FAHRTEN[fest % FAHRTEN.length]); fest++; } else { D.push(eigen); }
      n++;
      if (n >= 5 && n < ZIEL) { ctx.auftrag(fuell(ctx.text(n === 5 ? "selbst" : "rest"), { rest: REST[ZIEL - n] })); }
      else if (n === ZIEL) { ctx.auftrag(ctx.text("zehn")); }
      else if (n > ZIEL) { ctx.auftrag(fuell(ctx.text(n >= MAXN ? "voll" : "mehr"), { n: n })); }
      punkteNeu();
      stand(false);
      if (E.tNeu && E.punkte[n - 1]) {
        // kurze Marke über der neuen Fahrt
        var neu = E.punkte[n - 1];
        setz(E.tNeu, { x: neu.getAttribute("cx"), y: parseFloat(neu.getAttribute("cy")) - 13 });
        E.tNeu.textContent = h.zahl(D[n - 1], D[n - 1] % 1 ? 1 : 0) + " min";
        E.tNeu.classList.remove("w3-marke--an");
        try { E.tNeu.getBBox(); } catch (e) { /* nicht sichtbar */ }
        E.tNeu.classList.add("w3-marke--an");
      }
      var po = posterior(P, n, dm());
      ctx.ansagen("Fahrt " + n + ": " + h.zahl(D[n - 1], D[n - 1] % 1 ? 1 : 0) + " Minuten. Posterior jetzt " + z1(po.m) + ", Gewicht des Vorwissens " + h.zahl(po.gewicht * 100, 0) + " Prozent.");
      if (n >= ZIEL) { ctx.erreicht(); }
      return true;
    }

    W = wandler(ziel(), male);
    B = Bild(G.fl, {
      ymax: 0.9,
      aufbau: function (B) {
        var g = B.g;
        E.prior = h.sv("path", { "class": "w3-k w3-k-prior" }, g);
        E.fl = h.sv("path", { "class": "w3-f-post" }, g);
        E.post = h.sv("path", { "class": "w3-k w3-k-post" }, g);
        E.lik = h.sv("path", { "class": "w3-k w3-k-lik" }, g);
        // Eigene Fahrt setzen: Klick auf die Stelle der Achse, an der sie landen soll
        E.feld = h.sv("rect", { "class": "w3-setzfeld" }, g);
        E.geist = h.sv("g", { "class": "w3-geist", "aria-hidden": "true" }, g);
        h.sv("line", { y1: 0, y2: 0, "class": "w3-geist__lot" }, E.geist);
        h.sv("circle", { r: 6, "class": "w3-geist__punkt" }, E.geist);
        E.tGeist = h.sv("text", { "class": "w3-marke w3-geist__text", "text-anchor": "middle", y: -14 }, E.geist);
        function wertBei(ev) {
          var r = B.svg.getBoundingClientRect();
          return h.begrenzen(runde(B.X.zurueck(ev.clientX - r.left), 0.5), 0, 12);
        }
        function geist(ev) {
          if (n >= MAXN || (ev.pointerType && ev.pointerType !== "mouse")) { E.geist.style.opacity = "0"; return; }
          var v = wertBei(ev);
          E.geist.setAttribute("transform", "translate(" + B.X(v).toFixed(1) + " " + (B.u - 8) + ")");
          E.geist.firstChild.setAttribute("y1", -(B.u - 8 - B.o));
          E.tGeist.textContent = "+ " + h.zahl(v, v % 1 ? 1 : 0) + " min";
          E.geist.style.opacity = "1";
        }
        E.feld.addEventListener("pointermove", geist);
        E.feld.addEventListener("pointerleave", function () { E.geist.style.opacity = "0"; });
        E.feld.addEventListener("click", function (ev) { lauf++; E.geist.style.opacity = "0"; naechste(wertBei(ev)); });
        E.gp = h.sv("g", {}, g);
        E.tNeu = h.sv("text", { "class": "w3-marke w3-marke--neu", "text-anchor": "middle" }, g);
      },
      male: function (B) { B.still = true; punkteNeu(); B.still = false; male(); }
    });
    punkteNeu(); stand(true);

    return {
      zeig: function () {
        var id = ++lauf;
        // Die Vorführung holt Fahrten bis zur zehnten (wie der Auftrag), war man schon
        // darüber, genau eine weitere. Bis 15 geht es nur von Hand.
        (function schritt() {
          if (id !== lauf || !ctx.aktiv()) { return; }
          if (!naechste()) { ctx.erreicht(); return; }
          if (n >= ZIEL) { ctx.erreicht(); return; }
          h.spaeter(520, schritt);
        })();
      },
      zeigen: function () {
        var p = prior(ctx);
        if (p.m !== P.m || p.sd !== P.sd) { P = p; stand(true); male(); } else { stand(true); }
      },
      verlassen: function () { lauf++; },
      bild: function () {
        var po = n ? posterior(P, n, dm()) : posterior(P, 5, 6);
        return mini([{ m: P.m, sd: P.sd, klasse: "w3-k-prior" }, { m: po.m, sd: po.sd, klasse: "w3-k-post", flaeche: "w3-f-post" }]);
      }
    };
  });

  /* =====================================================================
     C  Zwei Köpfe
     ===================================================================== */
  WSP.station("w03-c", function (ctx) {
    var KOEPFE = [
      { id: "skeptisch", name: "Skeptisch", m: 2, sd: 1, lang: "Mitte 2, SD 1" },
      { id: "optimistisch", name: "Optimistisch", m: 10, sd: 1, lang: "Mitte 10, SD 1" },
      { id: "stur", name: "Stur", m: 2, sd: 0.5, lang: "Mitte 2, SD 0,5" }
    ];
    var NMAX = 50, EINIG = 0.55;     // gezeigter Abstand höchstens 0,5 Minuten
    var P = prior(ctx), n = 5, lauf = 0, gewaehlt = false;   // Start: die fünf Fahrten aus Station B
    // Der zweite Kopf startet dort, wo er von deinem Prior weiter entfernt ist
    function fern() { return Math.abs(P.m - KOEPFE[0].m) >= Math.abs(P.m - KOEPFE[1].m) ? KOEPFE[0] : KOEPFE[1]; }
    var kopf = fern();
    var G = geruest(ctx, "w3-c");
    legende(G.bild, [
      { klasse: "w3-k w3-k-post", name: "Du" },
      { klasse: "w3-k w3-k-zweit", name: "Zweiter Kopf" },
      { klasse: "w3-k w3-k-prior", name: "Prior, vor den Fahrten" },
      { klasse: "w3-punkt w3-punkt--klein", name: "Fahrten", punkt: true }
    ]);
    G.bild.appendChild(G.fl);

    var wahl = h.el("div", "w3-wahl"); wahl.setAttribute("role", "group"); wahl.setAttribute("aria-label", "Vorwissen des zweiten Kopfs");
    KOEPFE.forEach(function (k) {
      var b = h.el("button", "wsp-chip w3-chip", "<b>" + k.name + "</b><span>" + k.lang.replace(/ (\d)/g, "&nbsp;$1") + "</span>");
      b.type = "button";
      b.addEventListener("click", function () { lauf++; gewaehlt = true; kopf = k; stand(false); pruef(); });
      k.knopf = b; wahl.appendChild(b);
    });
    G.tafel.appendChild(wahl);
    var regler = h.regler({
      name: "Fahrten", min: 0, max: NMAX, schritt: 5, wert: n,
      format: function (v) { return h.zahl(v, 0); },
      aendern: function (v) { lauf++; n = Math.round(v); stand(false); pruef(); }
    });
    G.tafel.appendChild(regler);
    var kAb = kennzahl(G.tafel, "Abstand eurer Mitten");
    var feld = h.el("div", "w3-urteil"); G.tafel.appendChild(feld);
    var satz = h.el("p", "w3-klein w3-satz--3", ""); G.tafel.appendChild(satz);

    var E = { punkte: [] }, B, W, urteilWar = null;

    function beide() {
      var yq = mittel(n);
      return { a: posterior(P, n, yq), b: posterior(kopf, n, yq) };
    }
    function ziel() {
      var p = beide();
      return { am: p.a.m, as: p.a.sd, bm: p.b.m, bs: p.b.sd, qm: kopf.m, qs: kopf.sd };
    }
    function male(j) {
      if (!B || !B.bereit) { return; }
      j = j || W.jetzt;
      var as = Math.max(0.15, j.as), bs = Math.max(0.15, j.bs), qs = Math.max(0.3, j.qs);
      E.pa.setAttribute("d", dKurve(B, P.m, P.sd));
      E.pb.setAttribute("d", dKurve(B, j.qm, qs));
      E.fb.setAttribute("d", dFlaeche(B, j.bm, bs, X0, X1));
      E.fa.setAttribute("d", dFlaeche(B, j.am, as, X0, X1));
      E.kb.setAttribute("d", dKurve(B, j.bm, bs));
      E.ka.setAttribute("d", dKurve(B, j.am, as));
      // Klammer zwischen den beiden Mitten
      var xa = B.X(j.am), xb = B.X(j.bm), y = 22, li = Math.min(xa, xb), re = Math.max(xa, xb);
      E.kl.setAttribute("d", "M" + li.toFixed(1) + " " + (y + 6) + "V" + y + "H" + re.toFixed(1) + "V" + (y + 6));
      setz(E.tAb, { x: h.begrenzen((li + re) / 2, B.l + 58, B.r - 58), y: y - 7 });
      E.tAb.textContent = "Abstand " + z1(Math.abs(j.am - j.bm)) + " min";
      setz(E.la, { x1: xa, x2: xa, y1: y, y2: B.Y(pdf(j.am, j.am, as)) });
      setz(E.lb, { x1: xb, x2: xb, y1: y, y2: B.Y(pdf(j.bm, j.bm, bs)) });
      var i, k, hoehe = {}, v;
      for (i = 0; i < E.punkte.length; i++) {
        v = FAHRTEN[i]; k = hoehe[v] || 0; hoehe[v] = k + 1;
        setz(E.punkte[i], { cx: B.X(v).toFixed(1), cy: (B.u - 5 - k * 6.5).toFixed(1) });
      }
    }
    function punkte() {
      if (!B || !B.bereit) { return; }
      while (E.punkte.length < NMAX) { E.punkte.push(h.sv("circle", { r: 2.7, "class": "w3-punkt w3-punkt--klein" }, E.gp)); }
      E.punkte.forEach(function (c, i) { c.style.opacity = i < n ? "1" : "0"; });
    }
    function stand(sofort) {
      var p = beide(), ab = Math.abs(p.a.m - p.b.m), einig = ab < EINIG;
      KOEPFE.forEach(function (k) { k.knopf.setAttribute("aria-pressed", k === kopf ? "true" : "false"); k.knopf.classList.toggle("w3-chip--an", k === kopf); });
      if (Math.round(regler.wert()) !== n) { regler.setze(n); }
      kAb.setze(z1(ab) + "&nbsp;min");
      if (urteilWar !== einig) {
        var u = h.urteil(einig, einig ? "Fast einig" : "Noch auseinander");
        feld.innerHTML = "";
        if (typeof u === "string") { feld.innerHTML = u; } else if (u) { feld.appendChild(u); }
        urteilWar = einig;
      }
      // bei 50 Fahrten noch nicht einig: der sture Kopf, oder zwei enge Priors weit auseinander
      satz.innerHTML = (n >= NMAX && !einig) ? ctx.text(kopf.id === "stur" ? "stur" : "eng") : (n ? ctx.text("fahrten") : ctx.text("einig"));
      punkte();
      if (W) { W.zu(ziel(), sofort); }
      return einig;
    }
    function pruef() {
      var p = beide(), ab = Math.abs(p.a.m - p.b.m);
      ctx.ansagen(n + " Fahrten. Abstand eurer Mitten: " + z1(ab) + " Minuten." + (ab < EINIG ? " Fast einig." : ""));
      if (ab < EINIG && n > 0) { ctx.erreicht(); }
    }

    W = wandler(ziel(), male);
    B = Bild(G.fl, {
      ymax: 1.56, oben: 38,
      aufbau: function (B) {
        var g = B.g;
        E.gp = h.sv("g", {}, B.hinten);
        E.pa = h.sv("path", { "class": "w3-k w3-k-prior w3-k--duenn" }, g);
        E.pb = h.sv("path", { "class": "w3-k w3-k-prior w3-k-prior--zweit w3-k--duenn" }, g);
        E.fb = h.sv("path", { "class": "w3-f-zweit" }, g);
        E.fa = h.sv("path", { "class": "w3-f-post" }, g);
        E.lb = h.sv("line", { "class": "w3-lot w3-lot--zweit" }, g);
        E.la = h.sv("line", { "class": "w3-lot w3-lot--post" }, g);
        E.kb = h.sv("path", { "class": "w3-k w3-k-zweit" }, g);
        E.ka = h.sv("path", { "class": "w3-k w3-k-post" }, g);
        E.kl = h.sv("path", { "class": "w3-klammer" }, g);
        E.tAb = h.sv("text", { "class": "w3-marke w3-marke--fett", "text-anchor": "middle" }, g);
      },
      male: function () { punkte(); male(); }
    });
    stand(true);

    return {
      zeig: function () {
        var id = ++lauf;
        kopf = fern(); n = 0; stand(false);
        (function schritt() {
          if (id !== lauf || !ctx.aktiv()) { return; }
          n += 5;
          var einig = stand(false);
          if (einig || n >= NMAX) { pruef(); ctx.erreicht(); return; }
          h.spaeter(480, schritt);
        })();
      },
      zeigen: function () {
        var p = prior(ctx);
        if (p.m !== P.m || p.sd !== P.sd) { P = p; if (!gewaehlt) { kopf = fern(); } stand(true); male(); }
      },
      verlassen: function () { lauf++; },
      bild: function () {
        var yq = 6, a = posterior(P, 40, yq), b = posterior(KOEPFE[0], 40, yq);
        return mini([{ m: b.m, sd: b.sd, klasse: "w3-k-zweit", flaeche: "w3-f-zweit" }, { m: a.m, sd: a.sd, klasse: "w3-k-post", flaeche: "w3-f-post" }]);
      }
    };
  });

  /* =====================================================================
     E  Wette auf morgen
     ===================================================================== */
  WSP.station("w03-e", function (ctx) {
    var ANZ = 30, R = 6, RASTER = 13;
    var P = prior(ctx), a = 5, b = 8, gefallen = false, faellt = false, lauf = 0;
    // Feste Folge: 30 gleichmäßig verteilte Quantile der Standardnormalverteilung, fest gemischt
    var Zq = (function () {
      var z = [], i, j, t, s = 20261203;
      for (i = 0; i < ANZ; i++) { z.push(h.stat.normInv((i + 0.5) / ANZ)); }
      for (i = ANZ - 1; i > 0; i--) {
        s = (s * 1103515245 + 12345) % 2147483648; j = Math.floor(s / 2147483648 * (i + 1));
        t = z[i]; z[i] = z[j]; z[j] = t;
      }
      return z;
    })();
    var G = geruest(ctx, "w3-e");
    var leg = [
      { klasse: "w3-k w3-k-post", name: "Posterior: Durchschnitt θ" },
      { klasse: "w3-k w3-k-pred", name: "Vorhersage: Fahrt morgen" },
      { klasse: "w3-punkt w3-punkt--morgen", name: "ein Morgen", punkt: true }
    ];
    legende(G.bild, leg);
    G.bild.appendChild(G.fl);

    var kBer = kennzahl(G.tafel, "Dein Bereich");
    var kIn = kennzahl(G.tafel, "Morgen darin");
    var zeile = h.el("div", "w3-knoepfe"); G.tafel.appendChild(zeile);
    var kLos = h.knopf("30 Morgen fallen lassen", { klick: function () { lauf++; fallen(); } });
    zeile.appendChild(kLos);
    // Zwei Unsicherheiten ergeben die Vorhersage: drei Balken, Länge = SD
    var zwei = h.el("div", "w3-zwei");
    zwei.innerHTML = '<div class="w3-zwei__kopf"><span>Breite (SD, gerundet)</span><span>95‑%‑Bereich, min</span></div>' +
      '<div class="w3-zwei__z w3-zwei__z--post"><span>Durchschnitt θ: <em></em></span><b></b><i><u></u></i></div>' +
      '<div class="w3-zwei__z w3-zwei__z--fahrt"><span>Schwankung je Fahrt: <em></em></span><b></b><i><u></u></i></div>' +
      '<div class="w3-zwei__z w3-zwei__z--pred"><span>Fahrt morgen: <em></em></span><b></b><i><u></u></i></div>';
    G.tafel.appendChild(zwei);
    var zz = zwei.querySelectorAll(".w3-zwei__z");
    var satz = h.el("p", "w3-klein w3-satz--3", ""); G.tafel.appendChild(satz);

    var E = { punkte: [] }, B, po, sp, zieher = null, zieherLauf = -1;

    function rechne() { po = posterior(P, 5, mittel(5)); sp = Math.sqrt(po.sd * po.sd + VAR_FAHRT); }
    function orte() {
      // Punkte im Raster stapeln; die Mitte des Punkts entscheidet, ob er im Bereich liegt
      var i, k, hoehe = {}, sp0, x, liste = [];
      for (i = 0; i < ANZ; i++) {
        x = B.X(h.begrenzen(po.m + sp * Zq[i], X0, X1));
        sp0 = Math.round((x - B.l) / RASTER);
        k = hoehe[sp0] || 0; hoehe[sp0] = k + 1;
        liste.push({ x: B.l + sp0 * RASTER, y: B.u - R - 2 - k * RASTER, k: k });
      }
      return liste;
    }
    function zaehle() {
      if (!B || !B.bereit) { return 0; }
      var o = orte(), i, z = 0, xa = B.X(a), xb = B.X(b), drin;
      for (i = 0; i < ANZ; i++) {
        drin = o[i].x >= xa - 0.5 && o[i].x <= xb + 0.5;
        if (drin) { z++; }
        if (E.punkte[i]) {
          setz(E.punkte[i], { cx: o[i].x.toFixed(1), cy: o[i].y.toFixed(1) });
          E.punkte[i].setAttribute("class", "w3-punkt w3-punkt--morgen" + (drin ? "" : " w3-punkt--aussen") + (E.punkte[i].w3faellt ? " w3-faellt" : ""));
          E.punkte[i].style.setProperty("--w3-fall", (-(o[i].y - B.o + 12)) + "px");
        }
      }
      return z;
    }
    function male() {
      if (!B || !B.bereit) { return; }
      var xa = B.X(a), xb = B.X(b), mitte = (B.o + B.u) / 2;
      setz(E.band, { x: xa, y: B.o - 4, width: Math.max(0, xb - xa), height: B.u - B.o + 4 });
      E.post.setAttribute("d", dKurve(B, po.m, po.sd));
      E.fl.setAttribute("d", dFlaeche(B, po.m, po.sd, X0, X1));
      E.pred.setAttribute("d", dKurve(B, po.m, sp));
      E.pred.style.opacity = gefallen ? "1" : "0";
      [[E.ga, xa], [E.gb, xb]].forEach(function (q) {
        q[0].setAttribute("transform", "translate(" + q[1].toFixed(1) + " 0)");
        setz(q[0].w3linie, { y1: B.o - 4, y2: B.u });
        q[0].w3knopf.setAttribute("transform", "translate(0 " + mitte.toFixed(1) + ")");
      });
      setz(E.tBand, { x: h.begrenzen((xa + xb) / 2, B.l + 50, B.r - 50), y: B.o - 10 });
      var z = zaehle();
      kBer.setze(z1(a) + " bis " + z1(b) + "&nbsp;min");
      kIn.setze(gefallen ? z + " von " + ANZ : "…");
      return z;
    }
    function texte() {
      var sf = Math.sqrt(VAR_FAHRT);
      function balken(z, text, sd) {
        z.querySelector("b").innerHTML = text;
        z.querySelector("em").textContent = z1(sd);
        z.querySelector("u").style.transform = "scaleX(" + h.begrenzen(sd / 3.2, 0, 1).toFixed(3) + ")";
      }
      balken(zz[0], z1(po.m - 1.96 * po.sd) + " bis " + z1(po.m + 1.96 * po.sd), po.sd);
      balken(zz[1], "", sf);
      balken(zz[2], z1(po.m - 1.96 * sp) + " bis " + z1(po.m + 1.96 * sp), sp);
      zwei.classList.toggle("w3-zwei--offen", gefallen);
      // Gedämpfte Zeilen (noch ohne Werte) sind auch für Vorleseprogramme noch nicht da
      [zz[1], zz[2]].forEach(function (z) { if (gefallen) { z.removeAttribute("aria-hidden"); } else { z.setAttribute("aria-hidden", "true"); } });
      satz.innerHTML = gefallen ? ctx.text("nachher") : ctx.text(eigenerPrior(ctx) ? "vorher" : "vorher-workshop");
      (kLos.querySelector(".wsp-knopf__text") || kLos).textContent = gefallen ? "Noch einmal fallen lassen" : "30 Morgen fallen lassen";
      kLos.disabled = faellt;
      if (leg[1].el) { leg[1].el.style.opacity = gefallen ? "1" : "0.35"; }
      if (leg[2].el) { leg[2].el.style.opacity = gefallen || faellt ? "1" : "0.35"; }
    }
    function setze(na, nb) {
      a = h.begrenzen(runde(na, 0.1), X0, X1 - 0.5);
      b = h.begrenzen(runde(nb, 0.1), a + 0.5, X1);
      if (a > b - 0.5) { a = b - 0.5; }
      male();
      if (E.ga && E.ga.wspGriff) { E.ga.wspGriff.neu(); E.gb.wspGriff.neu(); }
    }
    function punkteBauen(mitFall) {
      leeren(E.gp); E.punkte = [];
      var i, c;
      for (i = 0; i < ANZ; i++) {
        c = h.sv("circle", { r: R, "class": "w3-punkt w3-punkt--morgen" }, E.gp);
        c.w3faellt = mitFall;
        if (mitFall) { c.style.animationDelay = (i * 70) + "ms"; }
        E.punkte.push(c);
      }
    }
    function fertig() {
      faellt = false; gefallen = true;
      E.punkte.forEach(function (c) { c.w3faellt = false; c.style.animationDelay = ""; });
      texte();
      var z = male();
      ctx.auftrag(ctx.text("ziehen"));
      ctx.ansagen(z + " von " + ANZ + " Morgen liegen in deinem Bereich. Die Vorhersage reicht von " + z1(po.m - 1.96 * sp) + " bis " + z1(po.m + 1.96 * sp) + " Minuten.");
      ctx.erreicht();
    }
    function fallen(danach) {
      if (!B || !B.bereit || faellt) { return; }
      var id = lauf, still = h.ruhig();
      faellt = !still; gefallen = false;
      punkteBauen(!still);
      texte(); male();
      if (still) { fertig(); if (danach) { danach(); } return; }
      window.setTimeout(function () {
        if (id !== lauf) { faellt = false; gefallen = true; E.punkte.forEach(function (c) { c.w3faellt = false; }); texte(); male(); return; }
        fertig(); if (danach) { danach(); }
      }, ANZ * 70 + 750);
    }
    function griffBand(B, welcher) {
      var g = h.sv("g", { "class": "w3-griff w3-griff--band" }, B.g);
      fingerfest(g);
      g.w3linie = h.sv("line", { "class": "w3-band__kante" }, g);
      g.w3knopf = h.sv("g", {}, g);
      h.sv("rect", { x: -20, y: -26, width: 40, height: 52, "class": "w3-griff__feld" }, g.w3knopf);
      h.sv("rect", { x: -8, y: -19, width: 16, height: 38, rx: 8, "class": "wsp-griff w3-griff__knopf" }, g.w3knopf);
      h.sv("path", { d: "M-2.5 -7V7M2.5 -7V7", "class": "w3-griff__pfeil" }, g.w3knopf);
      var w0 = 0;
      h.ziehen(g, {
        bezug: B.svg,
        start: function () { lauf++; w0 = welcher === "a" ? a : b; G.wurzel.classList.remove("w3-wink"); },
        zug: function (p) {
          var v = w0 + p.dx / B.X.einheit;
          if (welcher === "a") { setze(Math.min(v, b - 0.5), b); } else { setze(a, Math.max(v, a + 0.5)); }
        },
        ende: function () { ctx.ansagen("Dein Bereich: " + z1(a) + " bis " + z1(b) + " Minuten." + (gefallen ? " " + zaehle() + " von " + ANZ + " Morgen liegen darin." : "")); }
      });
      h.griff(g, {
        name: welcher === "a" ? "Untere Grenze deines Bereichs, in Minuten" : "Obere Grenze deines Bereichs, in Minuten",
        min: X0, max: X1, schritt: 0.1, grob: 1,
        wert: function () { return welcher === "a" ? a : b; },
        setzen: function (v) {
          lauf++; G.wurzel.classList.remove("w3-wink");
          if (welcher === "a") { setze(Math.min(v, b - 0.5), b); } else { setze(a, Math.max(v, a + 0.5)); }
        },
        text: function (v) { return z1(v) + " Minuten"; }
      });
      return g;
    }

    rechne();
    G.wurzel.classList.add("w3-wink");
    B = Bild(G.fl, {
      ymax: 0.65, oben: 34, titel: "eingesparte Minuten",
      aufbau: function (B) {
        var g = B.g;
        E.band = h.sv("rect", { "class": "w3-band", rx: 4 }, B.hinten);
        E.fl = h.sv("path", { "class": "w3-f-post" }, g);
        E.post = h.sv("path", { "class": "w3-k w3-k-post" }, g);
        E.gp = h.sv("g", {}, g);
        E.pred = h.sv("path", { "class": "w3-k w3-k-pred w3-blende" }, g);
        E.tBand = h.sv("text", { "class": "w3-marke w3-marke--fett", "text-anchor": "middle" }, g);
        E.tBand.textContent = "Dein Bereich";
        E.ga = griffBand(B, "a"); E.gb = griffBand(B, "b");
      },
      male: function () { male(); }
    });
    texte(); male();

    return {
      zeig: function () {
        var id = ++lauf;
        function aufziehen() {
          if (id !== lauf) { return; }
          var za = Math.max(X0, runde(po.m - 1.96 * sp, 0.1)), zb = Math.min(X1, runde(po.m + 1.96 * sp, 0.1));
          if (!zieher) { zieher = wandler({ a: a, b: b }, function (j) { if (zieherLauf === lauf) { setze(j.a, j.b); } }); }
          zieherLauf = id;
          zieher.zu({ a: a, b: b }, true);
          zieher.zu({ a: za, b: zb });
          ctx.erreicht();
        }
        if (gefallen) { aufziehen(); } else { fallen(aufziehen); }
      },
      zeigen: function () {
        var p = prior(ctx);
        if (p.m !== P.m || p.sd !== P.sd) { P = p; rechne(); texte(); male(); } else { texte(); }
      },
      verlassen: function () { lauf++; },
      bild: function () {
        return mini([{ m: po.m, sd: sp, klasse: "w3-k-pred" }, { m: po.m, sd: po.sd, klasse: "w3-k-post", flaeche: "w3-f-post" }]);
      }
    };
  });
})();

/* Abschluss-Parcours Workshop 03, Stationen D ("Alarm!") und F ("Spaziergang im Nebel").
   Siehe Hub-Repo, Feedback/Parcours-Bauanleitung.md. Texte stehen in abschluss.qmd. */
(function () {
  "use strict";
  var WSP = window.WSP; if (!WSP) { return; }
  var h = WSP.h || {};
  var NS = "http://www.w3.org/2000/svg";

  /* ---------- kleine eigene Helfer (unabhängig vom Rahmen) ---------- */
  function el(tag, klasse, html) {
    var e = document.createElement(tag);
    if (klasse) { e.className = klasse; }
    if (html != null) { e.innerHTML = html; }
    return e;
  }
  function sv(tag, attrs, eltern) {
    var e = document.createElementNS(NS, tag), k;
    for (k in attrs) { if (attrs.hasOwnProperty(k)) { e.setAttribute(k, attrs[k]); } }
    if (eltern) { eltern.appendChild(e); }
    return e;
  }
  function ruhig() {
    if (h.ruhig) { return h.ruhig(); }
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function zahl(x, stellen) {
    if (h.zahl) { return h.zahl(x, stellen); }
    return x.toFixed(stellen || 0).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }
  function ganz(x) { return String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function begrenzen(x, a, b) { return x < a ? a : (x > b ? b : x); }
  function weich(t) { return 1 - Math.pow(1 - t, 3); }
  function jetzt() { return window.performance && performance.now ? performance.now() : Date.now(); }
  function ohneTags(html) { var d = el("div", null, html); return (d.textContent || "").replace(/\s+/g, " ").trim(); }
  function nurText(html) { return (html || "").replace(/^\s*<p>/, "").replace(/<\/p>\s*$/, ""); }
  function token(wo, name, ersatz) {
    var v = window.getComputedStyle(wo).getPropertyValue(name);
    return (v && v.replace(/^\s+|\s+$/g, "")) || ersatz;
  }
  /* beobachtet die Größe eines Elements und ruft fn(b, hoehe) (auch gleich zu Beginn) */
  function beobachte(elem, fn) {
    var lb = -1, lh = -1, raf = 0;
    function mess() {
      raf = 0;
      var b = elem.clientWidth, ho = elem.clientHeight;
      if (b < 2 || ho < 2 || (b === lb && ho === lh)) { return; }
      lb = b; lh = ho; fn(b, ho);
    }
    function plan() { if (!raf) { raf = window.requestAnimationFrame(mess); } }
    if (window.ResizeObserver) { new ResizeObserver(plan).observe(elem); }
    window.addEventListener("resize", plan);
    mess();
    return { neu: function () { lb = -1; mess(); } };
  }
  function knopf(text, opts) {
    var k;
    if (h.knopf) { k = h.knopf(text, opts); }
    else {
      k = el("button", "wsp-knopf" + (opts.leise ? " wsp-knopf--leise" : ""), text);
      k.type = "button";
      if (opts.klick) { k.addEventListener("click", opts.klick); }
    }
    return k;
  }

  /* Ersatz, falls der Rahmen keinen Regler liefert: echtes <input type="range"> mit Name und Wert */
  function ersatzRegler(o) {
    var l = el("label", "wsp-regler", '<span class="wsp-regler__name"></span><span class="wsp-regler__wert"></span>');
    var inp = el("input"); inp.type = "range"; inp.min = o.min; inp.max = o.max; inp.step = o.schritt; inp.value = o.wert;
    l.firstChild.textContent = o.name; l.appendChild(inp);
    function zeige() { l.childNodes[1].textContent = o.format ? o.format(+inp.value) : inp.value; }
    inp.addEventListener("input", function () { zeige(); o.aendern(+inp.value); });
    l.setze = function (v) { inp.value = v; zeige(); };
    l.wert = function () { return +inp.value; };
    zeige();
    return l;
  }

  /* =====================================================================
     Station D: Alarm!  1.000 Betriebstage als Kacheln (40 x 25)
     ===================================================================== */
  WSP.station("w03-d", function (ctx) {
    var SP = 40, ZE = 25, N = 1000, DAUER = 340;   /* 40 x 25 oder 50 x 20, je nach Platz */
    var RUHIG = 0, FEHL = 1, ECHT = 2, VERPASST = 3;
    var st = { prior: 3, treffer: 95, fehl: 8 };
    var beruehrt = false, erreicht = false, zeigLauf = 0;

    var wurzel = el("div", "w3-d");
    var feld = el("div", "w3-d__feld");
    var lein = el("div", "w3-d__leinwand");
    var cv = el("canvas", "w3-d__canvas");
    cv.setAttribute("role", "img");
    lein.appendChild(cv);
    var legende = el("div", "w3-d__legende");
    feld.appendChild(lein); feld.appendChild(legende);

    var seite = el("div", "w3-d__seite wsp-tafel");
    var gross = el("div", "w3-d__gross",
      '<span class="w3-d__gross-vor">Von 100 Alarmen sind</span>' +
      '<span class="w3-d__gross-zeile"><strong class="w3-d__gross-zahl">27</strong><span class="w3-d__gross-nach">echt</span></span>');
    var grossZahl = gross.querySelector(".w3-d__gross-zahl");
    var balken = el("div", "w3-d__balken",
      '<span class="w3-d__balken-bahn"><span class="w3-d__balken-voll"></span></span>' +
      '<span class="w3-d__balken-ziel"><span class="w3-d__balken-zielwort">Ziel: 9 von 10</span></span>');
    balken.setAttribute("aria-hidden", "true");
    var balkenVoll = balken.querySelector(".w3-d__balken-voll");
    var klein = el("p", "w3-d__klein");
    var hinweis = el("p", "w3-d__hinweis");
    seite.appendChild(gross); seite.appendChild(balken); seite.appendChild(klein);

    function pz(v) { return zahl(v, 0) + " %"; }
    function gruppe(wort) { return el("p", "w3-d__gruppe", wort); }
    function mach(name, schluessel, min, max) {
      var opts = {
        name: name, min: min, max: max, schritt: 1, wert: st[schluessel], format: pz,
        aendern: function (v) {
          v = Math.round(+v);
          if (v === st[schluessel]) { return; }
          st[schluessel] = v; stoppZeig(); beruehrt = true; neu(true);
        }
      };
      return h.regler ? h.regler(opts) : ersatzRegler(opts);
    }
    var rTreffer = mach("Erkennungsrate", "treffer", 50, 100);
    var rFehl = mach("Fehlalarmrate", "fehl", 1, 30);
    var rPrior = mach("Tage mit Störung", "prior", 1, 30);
    seite.appendChild(gruppe("Das Modul"));
    seite.appendChild(rTreffer); seite.appendChild(rFehl);
    seite.appendChild(gruppe("Die Strecke"));
    seite.appendChild(rPrior);

    feld.appendChild(hinweis);
    wurzel.appendChild(feld); wurzel.appendChild(seite);
    ctx.buehne.appendChild(wurzel);

    /* Legende: dieselben Formen wie im Feld, dazu die Zahl der Tage */
    var LEG = [
      { k: ECHT, wort: "Echter Alarm" }, { k: FEHL, wort: "Fehlalarm" },
      { k: VERPASST, wort: "Störung verpasst" }, { k: RUHIG, wort: "Ruhiger Tag" }
    ];
    LEG.forEach(function (l) {
      var e = el("span", "w3-d__leg", '<span class="w3-d__form w3-d__form--' + l.k + '"></span><span class="w3-d__leg-wort">' +
        l.wort + '</span><span class="w3-d__leg-zahl"></span>');
      l.zahl = e.querySelector(".w3-d__leg-zahl");
      legende.appendChild(e);
    });

    /* ----- Rechnen: erwartete Häufigkeiten unter 1.000 Tagen, ganze Kacheln ----- */
    function rechne(s) {
      var stoer = Math.round(N * s.prior / 100);
      var echt = Math.round(stoer * s.treffer / 100);
      var fehl = Math.round((N - stoer) * s.fehl / 100);
      var alarme = echt + fehl;
      return { stoer: stoer, echt: echt, verpasst: stoer - echt, fehl: fehl, ruhig: N - stoer - fehl,
               alarme: alarme, von100: alarme > 0 ? Math.round(100 * echt / alarme) : 0 };
    }
    /* Reihenfolge im Feld (spaltenweise von links): verpasst, echt, Fehlalarm, ruhig.
       So stehen alle Alarme als ein Block nebeneinander. */
    function katVon(i, r) {
      if (i < r.verpasst) { return VERPASST; }
      if (i < r.stoer) { return ECHT; }
      if (i < r.stoer + r.fehl) { return FEHL; }
      return RUHIG;
    }

    /* ----- Kacheln auf dem Canvas ----- */
    var ziel = new Int8Array(N), von = new Int8Array(N), t0 = new Float64Array(N);
    var i; for (i = 0; i < N; i++) { ziel[i] = -1; von[i] = -1; t0[i] = -1e9; }
    var cb = 0, ch = 0, zelle = 10, ox = 0, oy = 0, dpr = 1, raf = 0, farben = null;
    var g2 = cv.getContext("2d");

    /* Farben aus den Rollen-Tokens der Station (abschluss-w03.css): Coral, Navy als Form,
       Sand, Weiß als Fläche. So greifen helles und dunkles Schema und die helle Insel. */
    function ladeFarben() {
      farben = {
        coral: token(wurzel, "--w3-coral", "#E27C5C"), navy: token(wurzel, "--w3-navy", "#2A3F66"),
        sand: token(wurzel, "--w3-sand", "#E8C9A4"), weiss: token(wurzel, "--w3-papier", "#fff")
      };
    }
    function rund(x, y, w, r) {
      g2.beginPath();
      g2.moveTo(x + r, y); g2.arcTo(x + w, y, x + w, y + w, r); g2.arcTo(x + w, y + w, x, y + w, r);
      g2.arcTo(x, y + w, x, y, r); g2.arcTo(x, y, x + w, y, r); g2.closePath();
    }
    function kachel(k, cx, cy, s, a) {
      if (k < 0 || s <= 0.02) { return; }
      var luft = zelle >= 12 ? 1.5 : 1, w = (zelle - 2 * luft) * s, x = cx - w / 2, y = cy - w / 2;
      var r = Math.min(3, w * 0.22);
      g2.globalAlpha = a;
      if (k === RUHIG) {
        g2.globalAlpha = a * 0.5; g2.fillStyle = farben.sand; rund(x, y, w, r); g2.fill();
      } else if (k === ECHT) {
        g2.fillStyle = farben.coral; rund(x, y, w, r); g2.fill();
      } else if (k === FEHL) {
        var d = zelle >= 12 ? 2 : 1.5;
        g2.fillStyle = farben.weiss; g2.strokeStyle = farben.coral; g2.lineWidth = d;
        rund(x + d / 2, y + d / 2, Math.max(0.5, w - d), r); g2.fill(); g2.stroke();
      } else {
        g2.fillStyle = farben.navy; g2.beginPath(); g2.arc(cx, cy, w / 2, 0, 6.2832); g2.fill();
      }
    }
    function male() {
      raf = 0;
      if (!cb) { return; }
      var t = jetzt(), laeuft = false, n, p, sp, ze, cx, cy;
      g2.setTransform(dpr, 0, 0, dpr, 0, 0);
      g2.clearRect(0, 0, cb, ch);
      for (n = 0; n < N; n++) {
        sp = (n / ZE) | 0; ze = n % ZE;
        cx = ox + sp * zelle + zelle / 2; cy = oy + ze * zelle + zelle / 2;
        p = (t - t0[n]) / DAUER;
        if (p >= 1) { kachel(ziel[n], cx, cy, 1, 1); }
        else {
          laeuft = true;
          if (p <= 0) { kachel(von[n], cx, cy, 1, 1); }
          else if (p < 0.45) { kachel(von[n], cx, cy, 1 - 0.75 * (p / 0.45), 1 - 0.6 * (p / 0.45)); }
          else { p = weich((p - 0.45) / 0.55); kachel(ziel[n], cx, cy, 0.25 + 0.75 * p, 0.4 + 0.6 * p); }
        }
      }
      g2.globalAlpha = 1;
      if (laeuft && ctx.aktiv()) { raf = window.requestAnimationFrame(male); }
    }
    function plan() { if (!raf) { raf = window.requestAnimationFrame(male); } }

    function setzeKacheln(r, welle) {
      var t = jetzt(), n, m, k, c = 0, akt, rueck, sofort = ruhig() || !welle;
      /* Richtung der Welle: wächst der bunte Block, läuft sie nach rechts, sonst zurück */
      var alt = 0; for (n = 0; n < N; n++) { if (ziel[n] > 0) { alt++; } }
      rueck = (r.stoer + r.fehl) < alt;
      for (m = 0; m < N; m++) {
        n = rueck ? N - 1 - m : m;
        k = katVon(n, r);
        if (k === ziel[n]) { continue; }
        akt = (t - t0[n]) / DAUER >= 0.45 ? ziel[n] : von[n];
        von[n] = akt; ziel[n] = k;
        t0[n] = sofort ? -1e9 : t + Math.min(c * 1.1, 320);
        c++;
      }
      plan();
    }
    function einzug() {
      var t = jetzt(), n, r = rechne(st), sp, ze;
      for (n = 0; n < N; n++) {
        sp = (n / ZE) | 0; ze = n % ZE;
        von[n] = -1; ziel[n] = katVon(n, r);
        t0[n] = ruhig() ? -1e9 : t + 120 + (sp + ze) * 11;
      }
      plan();
    }

    beobachte(lein, function (b, ho) {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      var z1 = Math.floor(Math.min(b / 40, ho / 25)), z2 = Math.floor(Math.min(b / 50, ho / 20));
      if (z2 > z1) { SP = 50; ZE = 20; } else { SP = 40; ZE = 25; }
      zelle = Math.max(6, Math.max(z1, z2));
      cb = b; ch = ho;
      ox = Math.floor((b - zelle * SP) / 2); oy = Math.floor((ho - zelle * ZE) / 2);
      cv.width = Math.round(b * dpr); cv.height = Math.round(ho * dpr);
      cv.style.width = b + "px"; cv.style.height = ho + "px";
      feld.style.setProperty("--w3-d-feldbreite", (zelle * SP) + "px");
      ladeFarben(); male();
    });
    /* Schema gewechselt (Knopf hell/dunkel, Druck): Farben neu lesen, mit gleichem Zustand neu zeichnen */
    if (window.MutationObserver) {
      new MutationObserver(function () {
        ladeFarben();
        if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
        male();
      }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-ws-schema"] });
    }

    /* ----- Anzeige ----- */
    var ansageZeit = 0;
    function neu(welle) {
      var r = rechne(st);
      setzeKacheln(r, welle);
      grossZahl.textContent = r.von100;
      balkenVoll.style.transform = "scaleX(" + (r.alarme ? r.echt / r.alarme : 0) + ")";
      klein.innerHTML = "Im Feld: <strong>" + ganz(r.echt) + "</strong> von <strong>" + ganz(r.alarme) + "</strong> Alarmen";
      LEG[0].zahl.textContent = ganz(r.echt); LEG[1].zahl.textContent = ganz(r.fehl);
      LEG[2].zahl.textContent = ganz(r.verpasst); LEG[3].zahl.textContent = ganz(r.ruhig);
      cv.setAttribute("aria-label", "Feld aus 1.000 Betriebstagen: " + r.echt + " echte Alarme, " + r.fehl +
        " Fehlalarme, " + r.verpasst + " verpasste Störungen, " + r.ruhig + " ruhige Tage.");
      var geschafft = r.von100 >= 90;
      wurzel.classList.toggle("w3-d--ziel", geschafft);
      var name = geschafft ? "d-ziel" : ((st.treffer >= 99 && st.fehl <= 1) ? "d-grenze" : "d-start");
      if (hinweis.getAttribute("data-name") !== name) {
        hinweis.setAttribute("data-name", name);
        hinweis.innerHTML = nurText(ctx.text(name));
      }
      if (geschafft && !erreicht && (beruehrt || zeigLauf)) { erreicht = true; ctx.erreicht(); }
      if (beruehrt) {
        window.clearTimeout(ansageZeit);
        ansageZeit = window.setTimeout(function () {
          ctx.ansagen("Von 100 Alarmen sind " + r.von100 + " echt. " + (name !== "d-start" ? ohneTags(ctx.text(name)) : ""));
        }, 700);
      }
    }
    function stell(prior, treffer, fehl) {
      st.prior = Math.round(prior); st.treffer = Math.round(treffer); st.fehl = Math.round(fehl);
      rPrior.setze(st.prior); rTreffer.setze(st.treffer); rFehl.setze(st.fehl);
    }

    /* ----- "Zeig es mir": erst das Modul ausreizen, dann die Störungen häufiger machen ----- */
    function stoppZeig() { if (zeigLauf) { window.cancelAnimationFrame(zeigLauf); zeigLauf = 0; } }
    function amZiel() { zeigLauf = 1; stell(10, 100, 1); neu(false); zeigLauf = 0; }
    function zeig() {
      stoppZeig();
      var a = { prior: st.prior, treffer: st.treffer, fehl: st.fehl };
      if (ruhig()) { amZiel(); return; }
      var start = jetzt(), T1 = 1700, P = 1500, T2 = 2400;
      function bild() {
        if (!ctx.aktiv()) { amZiel(); return; }
        var t = jetzt() - start, q;
        if (t < T1) {
          q = weich(t / T1);
          stell(a.prior + (1 - a.prior) * q, a.treffer + (100 - a.treffer) * q, a.fehl + (1 - a.fehl) * q);
        } else if (t < T1 + P) { stell(1, 100, 1); }
        else {
          q = Math.min(1, (t - T1 - P) / T2); q = q * q * (3 - 2 * q);
          stell(1 + 9 * q, 100, 1);
        }
        neu(true);
        if (t < T1 + P + T2) { zeigLauf = window.requestAnimationFrame(bild); } else { zeigLauf = 0; }
      }
      zeigLauf = window.requestAnimationFrame(bild);
    }

    neu(false);
    einzug();

    return {
      zeig: zeig,
      zeigen: function () { plan(); },
      verlassen: function () { if (zeigLauf) { stoppZeig(); amZiel(); } },
      bild: function () {
        var s = sv("svg", { viewBox: "0 0 120 80", "class": "w3-d__mini", "aria-hidden": "true", focusable: "false" });
        var r = rechne(st), sp, ze, n, k, x, y;
        for (sp = 0; sp < 15; sp++) {
          for (ze = 0; ze < 10; ze++) {
            n = Math.floor((sp * 10 + ze) / 150 * N); k = katVon(n, r); x = 4 + sp * 7.5; y = 3 + ze * 7.5;
            if (k === VERPASST) { sv("circle", { cx: x + 3, cy: y + 3, r: 3, "class": "w3-d__m3" }, s); }
            else { sv("rect", { x: x + (k === FEHL ? 0.75 : 0), y: y + (k === FEHL ? 0.75 : 0), width: k === FEHL ? 4.5 : 6, height: k === FEHL ? 4.5 : 6, rx: 1.3, "class": "w3-d__m" + k }, s); }
          }
        }
        return s;
      }
    };
  });

  /* =====================================================================
     Station F: Spaziergang im Nebel (Metropolis-Algorithmus, fester Startwert)
     ===================================================================== */
  WSP.station("w03-f", function (ctx) {
    var MITTE = 6.4, SD = Math.sqrt(0.8), WEITE = 2.0, START = 2, SEED = 40, NZIEL = 5000;
    var X0 = 0, X1 = 12, YMAX = 0.5, KB = 0.25, NK = 48, NORM = 40, HAND = 10, LAUFZEIT = 7500, SICHT = 0.7;

    function hoehe(x) { var z = (x - MITTE) / SD; return Math.exp(-0.5 * z * z) / (SD * Math.sqrt(2 * Math.PI)); }
    function logHoehe(x) { var z = (x - MITTE) / SD; return -0.5 * z * z; }
    /* Zufall: mulberry32, mit Python nachgerechnet (Mittel 6,40 und SD 0,89 nach 5.000 Schritten) */
    function zufall(a) {
      return function () {
        a |= 0; a = a + 0x6D2B79F5 | 0;
        var t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }

    var rnd, ort, n, summe, quadrate, klassen, phase, messungen, schritt = null, lauf = 0;
    var hell, lichtungen, sichtGemalt = 0;   /* wo der Nebel sich schon gelichtet hat */
    function zuruecksetzen() {
      rnd = zufall(SEED); ort = START; n = 0; summe = 0; quadrate = 0;
      klassen = []; for (var i = 0; i < NK; i++) { klassen.push(0); }
      phase = "hand"; messungen = [START]; schritt = null;
      hell = []; lichtungen = []; sichtGemalt = 0; lichte(START);
    }
    function lichte(x) {
      var k = Math.floor((x - X0) / KB);
      if (k < 0 || k >= NK || hell[k]) { return; }
      hell[k] = 1; lichtungen.push(x);
    }
    zuruecksetzen();

    /* ein Schritt nach der Regel; richtung 0 = zufällig (echter Metropolis-Schritt), sonst -1 / +1 */
    function wuerfle(richtung) {
      var u1 = rnd(), u2 = rnd(), u3 = rnd();
      var z = Math.sqrt(-2 * Math.log(Math.max(u1, 1e-12))) * Math.cos(2 * Math.PI * u2);
      var dort = richtung ? begrenzen(ort + richtung * Math.max(0.6, Math.abs(z) * WEITE), 0.1, 11.9) : ort + WEITE * z;
      var verh = Math.exp(Math.min(0, logHoehe(dort) - logHoehe(ort)));
      return { hier: ort, dort: dort, verh: verh, u: u3, hoeher: logHoehe(dort) >= logHoehe(ort), geht: u3 < verh };
    }
    function notiere() {
      n++; summe += ort; quadrate += ort * ort;
      var k = Math.floor((ort - X0) / KB);
      if (k >= 0 && k < NK) { klassen[k]++; if (!hell[k]) { lichte(ort); } }
    }

    /* ----- Aufbau ----- */
    var wurzel = el("div", "w3-f");
    var bildfeld = el("div", "w3-f__bild");
    bildfeld.tabIndex = 0;
    bildfeld.setAttribute("role", "group");
    bildfeld.setAttribute("aria-label", "Spaziergang über den Hügel. Pfeiltaste links oder rechts schlägt einen Schritt vor.");
    var svg = sv("svg", { "class": "w3-f__svg", focusable: "false", "aria-hidden": "true" }, bildfeld);

    var seite = el("div", "w3-f__seite wsp-tafel");
    var kopf = el("div", "w3-f__kopf",
      '<span class="wsp-kennzahl"><span class="wsp-kennzahl__name">Notizen</span><span class="wsp-kennzahl__wert w3-f__n">0</span></span>' +
      '<span class="wsp-kennzahl"><span class="wsp-kennzahl__name">Mitte</span><span class="wsp-kennzahl__wert w3-f__m">–</span></span>' +
      '<span class="wsp-kennzahl"><span class="wsp-kennzahl__name">SD</span><span class="wsp-kennzahl__wert w3-f__s">–</span></span>');
    var aN = kopf.querySelector(".w3-f__n"), aM = kopf.querySelector(".w3-f__m"), aS = kopf.querySelector(".w3-f__s");
    var exakt = el("p", "w3-f__exakt", "Exakt aus Kapitel 5: Mitte 6,4 · SD 0,9");
    var waage = el("div", "w3-f__waage",
      '<p class="w3-f__waage-titel"><span class="w3-f__waage-wort">Chance zu gehen</span><span class="w3-f__waage-wert">–</span></p>' +
      '<div class="w3-f__chance"><span class="w3-f__chance-voll"></span><span class="w3-f__chance-ja">gehen</span>' +
      '<span class="w3-f__chance-nein">bleiben</span><span class="w3-f__nadel"><span class="w3-f__nadel-wort"></span></span></div>');
    var wWert = waage.querySelector(".w3-f__waage-wert"), wVoll = waage.querySelector(".w3-f__chance-voll");
    var wNadel = waage.querySelector(".w3-f__nadel"), wNadelWort = waage.querySelector(".w3-f__nadel-wort");
    var urteil = el("p", "w3-f__urteil");
    var grund = el("p", "w3-f__grund");
    var knoepfe = el("div", "w3-f__knoepfe");
    var kLinks = knopf("← Schritt links", { leise: true, klick: function () { vorschlag(-1); } });
    var kRechts = knopf("Schritt rechts →", { leise: true, klick: function () { vorschlag(1); } });
    kLinks.classList.add("w3-f__richtung"); kRechts.classList.add("w3-f__richtung");
    knoepfe.appendChild(kLinks); knoepfe.appendChild(kRechts);
    var kLauf = knopf("Allein weiterlaufen", { leise: true, klick: function () { if (phase === "fertig") { vonVorn(); } else { starteLauf(); } } });
    kLauf.classList.add("w3-f__lauf");
    seite.appendChild(kopf); seite.appendChild(exakt); seite.appendChild(waage); seite.appendChild(urteil);
    seite.appendChild(grund); seite.appendChild(knoepfe); seite.appendChild(kLauf);
    wurzel.appendChild(bildfeld); wurzel.appendChild(seite);
    ctx.buehne.appendChild(wurzel);

    /* ----- Grafik in echten Pixeln ----- */
    var B = 0, H = 0, pl = 16, pr = 16, pt = 30, pb = 46, teile = null;
    function X(v) { return pl + (v - X0) / (X1 - X0) * (B - pl - pr); }
    function Y(d) { return H - pb - Math.min(d, YMAX * 1.02) / YMAX * (H - pb - pt); }

    function baue(b, ho) {
      B = b; H = ho;
      while (svg.firstChild) { svg.removeChild(svg.firstChild); }
      svg.setAttribute("width", B); svg.setAttribute("height", H); svg.setAttribute("viewBox", "0 0 " + B + " " + H);
      var t = {}, i, v, g, d, defs = sv("defs", {}, svg), gr;
      gr = sv("linearGradient", { id: "w3f-nebel", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      sv("stop", { offset: "0", "class": "w3-f__nebel-a" }, gr); sv("stop", { offset: "1", "class": "w3-f__nebel-b" }, gr);
      gr = sv("radialGradient", { id: "w3f-wolke" }, defs);
      sv("stop", { offset: "0", "class": "w3-f__wolke-a" }, gr); sv("stop", { offset: "1", "class": "w3-f__wolke-b" }, gr);
      /* Masken: an besuchten Orten wird der Nebel durchsichtig und die Hügelkurve sichtbar */
      var paar = [["w3f-band-hell", "#fff"], ["w3f-band-dunkel", "#000"]], j, ms;
      for (j = 0; j < 2; j++) {
        gr = sv("linearGradient", { id: paar[j][0], x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
        sv("stop", { offset: "0", "stop-color": paar[j][1], "stop-opacity": 0 }, gr);
        sv("stop", { offset: "0.4", "stop-color": paar[j][1], "stop-opacity": 1 }, gr);
        sv("stop", { offset: "0.6", "stop-color": paar[j][1], "stop-opacity": 1 }, gr);
        sv("stop", { offset: "1", "stop-color": paar[j][1], "stop-opacity": 0 }, gr);
      }
      ms = sv("mask", { id: "w3f-sicht", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: B, height: H }, defs);
      sv("rect", { x: 0, y: 0, width: B, height: H, fill: "#000" }, ms); t.sicht = sv("g", {}, ms);
      ms = sv("mask", { id: "w3f-dunst", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: B, height: H }, defs);
      sv("rect", { x: 0, y: 0, width: B, height: H, fill: "#fff" }, ms); t.dunst = sv("g", {}, ms);
      sichtGemalt = 0;

      /* Nebel */
      t.nebel = sv("g", { "class": "w3-f__nebel", mask: "url(#w3f-dunst)" }, svg);
      sv("rect", { x: pl - 8, y: 4, width: B - pl - pr + 16, height: H - pb - 4, rx: 14, fill: "url(#w3f-nebel)" }, t.nebel);
      var wolken = [[0.18, 0.42, 0.26, 0.2], [0.52, 0.3, 0.3, 0.2], [0.8, 0.5, 0.24, 0.22], [0.36, 0.68, 0.3, 0.16], [0.68, 0.74, 0.26, 0.14]];
      for (i = 0; i < wolken.length; i++) {
        sv("ellipse", { cx: wolken[i][0] * B, cy: wolken[i][1] * (H - pb), rx: wolken[i][2] * B, ry: wolken[i][3] * (H - pb),
          fill: "url(#w3f-wolke)", "class": "w3-f__wolke w3-f__wolke--" + (i % 3) }, t.nebel);
      }
      /* Achse */
      g = sv("g", { "class": "w3-f__achse" }, svg);
      sv("line", { x1: pl - 8, y1: H - pb, x2: B - pr + 8, y2: H - pb }, g);
      for (v = 0; v <= 12; v += 2) {
        sv("line", { x1: X(v), y1: H - pb, x2: X(v), y2: H - pb + 5 }, g);
        sv("text", { x: X(v), y: H - pb + 19, "text-anchor": "middle" }, g).textContent = v;
      }
      sv("text", { x: (pl + B - pr) / 2, y: H - 8, "text-anchor": "middle", "class": "w3-f__achstitel" }, g).textContent =
        B < 420 ? "θ: eingesparte Minuten" : "θ: eingesparte Minuten je Fahrt";
      sv("text", { x: pl - 2, y: 22, "class": "w3-f__achstitel w3-f__achstitel--nebel" }, g).textContent = "Höhe: Prior mal Likelihood";

      /* Histogramm */
      t.histo = sv("g", { "class": "w3-f__histo" }, svg); t.balken = [];
      var bw = X(KB) - X(0);
      for (i = 0; i < NK; i++) {
        t.balken.push(sv("rect", { x: X(i * KB) + 0.5, y: H - pb, width: Math.max(1, bw - 1), height: 0 }, t.histo));
      }
      /* exakte Kurve (erscheint, wenn sich der Nebel lichtet) */
      d = "";
      for (i = 0; i <= 160; i++) { v = X0 + (X1 - X0) * i / 160; d += (i ? "L" : "M") + X(v).toFixed(1) + " " + Y(hoehe(v)).toFixed(1); }
      t.flaeche = sv("path", { d: d + "L" + X(X1) + " " + (H - pb) + "L" + X(X0) + " " + (H - pb) + "Z", "class": "w3-f__huegel", mask: "url(#w3f-sicht)" }, svg);
      svg.insertBefore(t.flaeche, t.histo);
      t.kurve = sv("path", { d: d, "class": "w3-f__kurve", mask: "url(#w3f-sicht)" }, svg);
      t.kurvenwort = sv("text", { x: X(7.75), y: Y(hoehe(7.4)) - 6, "class": "w3-f__kurvenwort" }, svg);
      t.kurvenwort.textContent = B < 420 ? "Posterior, exakt" : "Posterior, exakt (Kapitel 5)";
      t.histowort = sv("text", { x: X(4.9), y: Y(hoehe(5.3)) - 6, "text-anchor": "end", "class": "w3-f__histowort" }, svg);
      t.histowort.textContent = "deine Notizen";
      /* gemessene Höhen */
      t.spur = sv("g", { "class": "w3-f__spur" }, svg);
      /* Vorschlag */
      t.vor = sv("g", { "class": "w3-f__vor" }, svg);
      t.vorBogen = sv("path", { "class": "w3-f__vor-bogen" }, t.vor);
      t.vorStab = sv("line", { "class": "w3-f__vor-stab" }, t.vor);
      t.vorPunkt = sv("circle", { r: 7, "class": "w3-f__vor-punkt" }, t.vor);
      t.vorOben = sv("g", { "class": "w3-f__vor" });   // Beschriftung, ganz oben eingehängt (siehe unten)
      t.vorWort = sv("text", { "text-anchor": "middle", "class": "w3-f__vor-wort" }, t.vorOben);
      t.vorWort.textContent = "dort";
      /* Standort */
      t.ich = sv("g", { "class": "w3-f__ich" }, svg);
      t.ichStab = sv("line", { "class": "w3-f__ich-stab" }, t.ich);
      t.ichHof = sv("circle", { r: 15, "class": "w3-f__ich-hof" }, t.ich);
      t.ichPunkt = sv("circle", { r: 8, "class": "w3-f__ich-punkt" }, t.ich);
      t.pfeilL = sv("path", { "class": "w3-f__pfeil w3-f__pfeil--l", d: "M0 -9 L-10 0 L0 9" }, t.ich);
      t.pfeilR = sv("path", { "class": "w3-f__pfeil w3-f__pfeil--r", d: "M0 -9 L10 0 L0 9" }, t.ich);
      /* Beschriftungen „hier“ und „dort“ über allen Linien, damit kein Stab sie durchkreuzt */
      svg.appendChild(t.vorOben);
      t.ichOben = sv("g", { "class": "w3-f__ich" }, svg);
      t.ichWort = sv("text", { "text-anchor": "middle", "class": "w3-f__ich-wort" }, t.ichOben);
      t.ichWort.textContent = "hier";
      teile = t;
      maleAlles();
    }

    function setzeIch(x) {
      if (!teile) { return; }
      var px = X(x), py = Y(hoehe(x));
      teile.ichStab.setAttribute("x1", px); teile.ichStab.setAttribute("x2", px);
      teile.ichStab.setAttribute("y1", H - pb); teile.ichStab.setAttribute("y2", py);
      teile.ichHof.setAttribute("cx", px); teile.ichHof.setAttribute("cy", py);
      teile.ichPunkt.setAttribute("cx", px); teile.ichPunkt.setAttribute("cy", py);
      teile.ichWort.setAttribute("x", begrenzen(px, 18, B - 18)); teile.ichWort.setAttribute("y", py - 16);
      teile.pfeilL.setAttribute("transform", "translate(" + (px - 24) + " " + py + ")");
      teile.pfeilR.setAttribute("transform", "translate(" + (px + 24) + " " + py + ")");
    }
    function maleHisto() {
      if (!teile) { return; }
      var nenner = Math.max(n, NORM) * KB, i, y;
      for (i = 0; i < NK; i++) {
        y = Y(klassen[i] / nenner);
        teile.balken[i].setAttribute("y", y); teile.balken[i].setAttribute("height", Math.max(0, H - pb - y));
      }
    }
    function maleSicht() {
      if (!teile) { return; }
      var bw = X(2 * SICHT) - X(0), i, x;
      if (sichtGemalt > lichtungen.length) { sichtGemalt = 0; }
      if (sichtGemalt === 0) {
        while (teile.sicht.firstChild) { teile.sicht.removeChild(teile.sicht.firstChild); }
        while (teile.dunst.firstChild) { teile.dunst.removeChild(teile.dunst.firstChild); }
      }
      for (i = sichtGemalt; i < lichtungen.length; i++) {
        x = X(lichtungen[i]) - bw / 2;
        sv("rect", { x: x, y: 0, width: bw, height: H, fill: "url(#w3f-band-hell)" }, teile.sicht);
        sv("rect", { x: x, y: 0, width: bw, height: H, fill: "url(#w3f-band-dunkel)" }, teile.dunst);
      }
      sichtGemalt = lichtungen.length;
      var frei = phase === "fertig";
      if (frei) { teile.kurve.removeAttribute("mask"); teile.flaeche.removeAttribute("mask"); }
      else { teile.kurve.setAttribute("mask", "url(#w3f-sicht)"); teile.flaeche.setAttribute("mask", "url(#w3f-sicht)"); }
    }
    function maleSpur() {
      if (!teile) { return; }
      while (teile.spur.firstChild) { teile.spur.removeChild(teile.spur.firstChild); }
      for (var i = 0; i < messungen.length; i++) {
        sv("circle", { cx: X(messungen[i]), cy: Y(hoehe(messungen[i])), r: 3.5 }, teile.spur);
      }
    }
    function maleVorschlag(s, anteil) {
      if (!teile) { return; }
      if (!s) { teile.vor.setAttribute("class", "w3-f__vor"); teile.vorOben.setAttribute("class", "w3-f__vor"); return; }
      var px = X(s.dort), py = Y(hoehe(s.dort)), qx = X(s.hier), qy = Y(hoehe(s.hier));
      var oben = Math.max(8, Math.min(py, qy) - 44);
      teile.vorBogen.setAttribute("d", "M" + qx + " " + (qy - 30) + " Q" + ((px + qx) / 2) + " " + (oben - 30) + " " + px + " " + (py - 30));
      teile.vorStab.setAttribute("x1", px); teile.vorStab.setAttribute("x2", px);
      teile.vorStab.setAttribute("y1", H - pb); teile.vorStab.setAttribute("y2", H - pb - (H - pb - py) * anteil);
      teile.vorPunkt.setAttribute("cx", px); teile.vorPunkt.setAttribute("cy", py);
      teile.vorWort.setAttribute("x", begrenzen(px, 18, B - 18)); teile.vorWort.setAttribute("y", py - 16);
      teile.vor.setAttribute("class", "w3-f__vor w3-f__vor--da"); teile.vorOben.setAttribute("class", "w3-f__vor w3-f__vor--da");
    }
    function maleZahlen() {
      aN.textContent = ganz(n);
      if (n >= 2 && phase !== "hand") {
        var m = summe / n, s = Math.sqrt(Math.max(0, quadrate / n - m * m));
        aM.textContent = zahl(m, 1); aS.textContent = zahl(s, 1);
      } else { aM.textContent = "–"; aS.textContent = "–"; }
    }
    function maleZustand() {
      wurzel.setAttribute("data-phase", phase);
      wurzel.classList.toggle("w3-f--neu", n === 0 && phase === "hand" && !schritt);
      wurzel.classList.toggle("w3-f--bereit", phase === "hand" && n >= HAND);
      var zu = phase !== "hand";
      kLinks.disabled = zu; kRechts.disabled = zu;
      kLauf.disabled = phase === "lauf";
      kLauf.textContent = phase === "fertig" ? "Noch einmal von vorn" : (phase === "lauf" ? "Der Spaziergang läuft …" : "Allein weiterlaufen: 5.000 Schritte");
      kLauf.classList.toggle("wsp-knopf--leise", !(phase === "hand" && n >= HAND));
    }
    function maleAlles() {
      setzeIch(schritt && schritt.ichX != null ? schritt.ichX : ort);
      maleHisto(); maleSicht(); maleSpur(); maleVorschlag(schritt, 1); maleZahlen(); maleZustand();
    }
    function setzeGrund(name, s) {
      var html = nurText(ctx.text(name));
      if (s) {
        var p = s.verh < 0.005 ? "weniger als 1 %" : zahl(100 * s.verh, 0) + " %";
        html = html.replace("%P%", "<strong>" + p + "</strong>").replace("%U%", "<strong>" + zahl(s.u, 2) + "</strong>");
      }
      grund.innerHTML = html;
      return ohneTags(html);
    }
    function setzeWaage(s, mitNadel) {
      if (!s) {
        wWert.textContent = "–"; wVoll.style.transform = "scaleX(0)"; waage.className = "w3-f__waage"; urteil.innerHTML = ""; return;
      }
      wWert.textContent = s.hoeher ? "100 %" : (s.verh < 0.005 ? "unter 1 %" : zahl(100 * s.verh, 0) + " %");
      wVoll.style.transform = "scaleX(" + (s.hoeher ? 1 : s.verh) + ")";
      waage.className = "w3-f__waage w3-f__waage--da" + (s.hoeher ? " w3-f__waage--hoeher" : "") +
        (s.verh > 0.3 ? " w3-f__waage--viel" : "") + (s.verh > 0.7 ? " w3-f__waage--fast" : "") + (mitNadel && !s.hoeher ? " w3-f__waage--nadel" : "");
      wNadel.style.left = (100 * s.u) + "%";
      wNadelWort.textContent = zahl(s.u, 2);
      wNadel.classList.toggle("w3-f__nadel--rechts", s.u > 0.7);
    }

    /* ----- ein eigener Schritt: vorschlagen, messen, entscheiden ----- */
    var zeiten = [];
    function spaeter(ms, fn) { var z = window.setTimeout(fn, ms); zeiten.push(z); return z; }
    function klarZeiten() {
      while (zeiten.length) { window.clearTimeout(zeiten.pop()); }
      if (schritt && schritt.raf) { window.cancelAnimationFrame(schritt.raf); }
    }
    /* Marke mit Symbol und Wort: gehen (Pfeil) oder bleiben (Pause); kein Urteil über die Person */
    function marke(geht, wort) {
      var m = el("span", "w3-f__marke w3-f__marke--" + (geht ? "geht" : "bleibt"));
      var s = sv("svg", { viewBox: "0 0 16 16", width: 16, height: 16, "aria-hidden": "true", focusable: "false" }, m);
      if (geht) { sv("path", { d: "M2 8 H13 M9 4 L13 8 L9 12" }, s); } else { sv("path", { d: "M5 3 V13 M11 3 V13" }, s); }
      m.appendChild(el("span", null, wort));
      return m;
    }
    function beende() {            /* laufenden Schritt sofort zu Ende bringen */
      if (!schritt) { return; }
      klarZeiten();
      var s = schritt; schritt = null;
      if (s.geht) { ort = s.dort; }
      notiere();
      setzeWaage(s, true);
      urteil.innerHTML = "";
      urteil.appendChild(marke(s.geht, s.geht ? "Du gehst" : "Du bleibst"));
      var satz = setzeGrund(s.hoeher ? "f-hoeher" : (s.geht ? "f-geht" : "f-bleibt"), s);
      if (n === HAND) { satz += " " + ohneTags(ctx.text("f-bereit")); }
      ctx.ansagen((s.geht ? "Du gehst zu " : "Du bleibst bei ") + zahl(ort, 1) + " Minuten. " + satz);
      maleAlles();
      if (teile && !ruhig()) { /* kurzer Nachhall am Standort: eine Notiz mehr */
        teile.ich.setAttribute("class", "w3-f__ich"); void teile.ich.getBoundingClientRect();
        teile.ich.setAttribute("class", "w3-f__ich w3-f__ich--neu");
      }
    }
    function vorschlag(richtung) {
      if (phase !== "hand") { return; }
      if (schritt) { beende(); }
      var s = wuerfle(richtung);
      schritt = s; messungen.push(s.dort);
      wurzel.classList.remove("w3-f--neu");
      if (ruhig()) { beende(); return; }
      urteil.innerHTML = ""; grund.innerHTML = "";
      setzeWaage(s, false);
      maleSpur();
      /* 1. Höhe dort messen */
      var a = jetzt();
      (function mess() {
        if (schritt !== s) { return; }
        var q = Math.min(1, (jetzt() - a) / 320);
        maleVorschlag(s, weich(q));
        if (q < 1) { s.raf = window.requestAnimationFrame(mess); }
      })();
      /* 2. Zufallszahl zeigen (nur bergab nötig) */
      spaeter(s.hoeher ? 250 : 420, function () { if (schritt === s) { setzeWaage(s, true); } });
      /* 3. gehen oder bleiben */
      spaeter(s.hoeher ? 620 : 1150, function () {
        if (schritt !== s) { return; }
        if (!s.geht) { beende(); return; }
        var b0 = jetzt();
        (function geh() {
          if (schritt !== s) { return; }
          var q = Math.min(1, (jetzt() - b0) / 380);
          s.ichX = s.hier + (s.dort - s.hier) * weich(q);
          setzeIch(s.ichX);
          if (q < 1) { s.raf = window.requestAnimationFrame(geh); } else { beende(); }
        })();
      });
    }

    /* ----- allein weiterlaufen: echter Metropolis-Algorithmus bis 5.000 Notizen ----- */
    function rechneBis(zielN) {
      var s;
      while (n < zielN) { s = wuerfle(0); if (s.geht) { ort = s.dort; } notiere(); }
    }
    function fertig() {
      lauf = 0; phase = "fertig";
      setzeWaage(null);
      var satz = setzeGrund("f-fertig");
      maleAlles();
      ctx.ansagen(satz + " Mitte " + aM.textContent + ", SD " + aS.textContent + ".");
      ctx.erreicht();
    }
    function starteLauf() {
      if (phase !== "hand") { return; }
      if (schritt) { beende(); }
      phase = "lauf";
      setzeWaage(null); setzeGrund("f-laeuft");
      maleAlles();
      if (ruhig() || n >= NZIEL) { rechneBis(NZIEL); fertig(); return; }
      var n0 = n, a = jetzt();
      (function bild() {
        if (phase !== "lauf") { lauf = 0; return; }
        if (!ctx.aktiv()) { rechneBis(NZIEL); fertig(); return; }
        var q = Math.min(1, (jetzt() - a) / LAUFZEIT);
        rechneBis(Math.min(NZIEL, Math.round(n0 + (NZIEL - n0) * Math.pow(q, 2.6))));
        setzeIch(ort); maleHisto(); maleSicht(); maleZahlen();
        if (n >= NZIEL) { fertig(); } else { lauf = window.requestAnimationFrame(bild); }
      })();
    }
    function vonVorn() {
      klarZeiten(); if (lauf) { window.cancelAnimationFrame(lauf); lauf = 0; }
      zuruecksetzen(); sichtGemalt = 0; setzeWaage(null); setzeGrund("f-start"); maleAlles();
    }

    /* ----- Bedienung ----- */
    bildfeld.addEventListener("click", function (ev) {
      if (phase !== "hand" || !teile) { return; }
      var r = svg.getBoundingClientRect(), px = ev.clientX - r.left;
      var d = px - X(schritt ? (schritt.geht ? schritt.dort : schritt.hier) : ort);
      if (Math.abs(d) < 6) { return; }
      vorschlag(d < 0 ? -1 : 1);
    });
    wurzel.addEventListener("keydown", function (ev) {
      if (ev.altKey || ev.ctrlKey || ev.metaKey) { return; }
      var t = ev.target && ev.target.tagName;
      if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT") { return; }
      if ((ev.key === "ArrowLeft" || ev.key === "ArrowRight") && phase === "hand") {
        ev.preventDefault(); ev.stopPropagation();
        vorschlag(ev.key === "ArrowLeft" ? -1 : 1);
      }
    });

    setzeGrund("f-start");
    beobachte(bildfeld, baue);
    maleZustand();

    return {
      zeig: function () {
        if (phase === "hand") { starteLauf(); }
        else if (phase === "fertig") { ctx.erreicht(); }
      },
      zeigen: function () { if (teile) { maleAlles(); } },
      verlassen: function () {
        if (schritt) { beende(); }
        if (phase === "lauf") { if (lauf) { window.cancelAnimationFrame(lauf); lauf = 0; } rechneBis(NZIEL); fertig(); }
      },
      bild: function () {
        var s = sv("svg", { viewBox: "0 0 120 80", "class": "w3-f__mini", "aria-hidden": "true", focusable: "false" });
        var i, x, d = "", top = 0, hk = [];
        for (i = 0; i < NK; i++) { hk.push(phase === "fertig" ? klassen[i] / (n * KB) : hoehe(i * KB + KB / 2)); }
        for (i = 8; i < 42; i++) {
          top = 70 - Math.min(0.52, hk[i]) / 0.5 * 60;
          sv("rect", { x: 6 + (i - 8) * 3.2, y: top, width: 2.6, height: Math.max(0, 70 - top), "class": "w3-f__mini-b" }, s);
        }
        for (i = 0; i <= 60; i++) { x = 2 + 8.5 * i / 60; d += (i ? "L" : "M") + (6 + (x - 2) / KB * 3.2).toFixed(1) + " " + (70 - hoehe(x) / 0.5 * 60).toFixed(1); }
        sv("path", { d: d, "class": "w3-f__mini-k" }, s);
        sv("line", { x1: 4, y1: 70, x2: 116, y2: 70, "class": "w3-f__mini-a" }, s);
        return s;
      }
    };
  });
})();
