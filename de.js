/* ═══════════════════════════════════════════════════════════
   de.js — Deutsch / Schrecken
   Oben ist die Seite völlig normal. Je tiefer man scrollt,
   desto mehr stimmt nicht. Stufen 0..5.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var PAGE = document.body;
  var stufe = -1;
  var uhr = 0;
  var letzte = 0;

  /* ── Keime ─────────────────────────────────────────────── */
  function zufall(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  var rnd = zufall(0xDEADBEEF);

  /* ── Zeichen, die nicht sind, was sie scheinen ─────────── */
  /* Nur druckbare Zeichen — keine Kombinationsmarken (die
     werden in manchen Schriften zu Tofu-Kästchen). */
  var ZERR = [
    '░', '▒', '▓', '█', '▄', '▀', '▌', '▐', '#', '%', '&', '@', '$', '?',
    '!', '~', '^', '=', '*', '+', '/', '\\', '|', '0', '1', '3', '7',
    '§', '°', '×', '÷', '¬', '¶', '¤', '‡', '†'
  ];
  /* Zwillinge: gleiche Form, anderer Code (Kyrillisch/Lateinisch) */
  var ZWILLING = {
    'A': 'А', 'B': 'В', 'C': 'С', 'E': 'Е', 'H': 'Н', 'K': 'К', 'M': 'М',
    'O': 'О', 'P': 'Р', 'T': 'Т', 'X': 'Х', 'a': 'а', 'c': 'с', 'e': 'е',
    'o': 'о', 'p': 'р', 'x': 'х', 'y': 'у', 'i': 'і', 's': 'ѕ', 'j': 'ј'
  };

  /* ── Der Sand ─────────────────────────────────────────── */
  var ebene, ctx, nebel, augenCtx, augeEl, luecke, schimmer, ohr, fuge, schatten, rauschen;

  function bauen() {
    ebene = document.createElement('div');
    ebene.className = 'de-gruft';
    ebene.setAttribute('aria-hidden', 'true');
    var cv = document.createElement('canvas');
    ebene.appendChild(cv);
    PAGE.appendChild(ebene);
    ctx = cv.getContext('2d');

    nebel = document.createElement('div');
    nebel.className = 'de-nebel';
    nebel.setAttribute('aria-hidden', 'true');
    PAGE.appendChild(nebel);

    luecke = document.createElement('div');
    luecke.className = 'de-luecke';
    luecke.setAttribute('aria-hidden', 'true');
    PAGE.appendChild(luecke);

    schimmer = document.createElement('div');
    schimmer.className = 'de-schimmer';
    schimmer.setAttribute('aria-hidden', 'true');
    PAGE.appendChild(schimmer);

    augeEl = document.createElement('div');
    augeEl.className = 'de-auge';
    augeEl.setAttribute('aria-hidden', 'true');
    augeEl.innerHTML = '<canvas width="96" height="96"></canvas>';
    PAGE.appendChild(augeEl);
    augenCtx = augeEl.firstChild.getContext('2d');

    fuge = document.createElement('div');
    fuge.className = 'de-fuge';
    fuge.setAttribute('aria-hidden', 'true');
    fuge.textContent = 'SIEH NICHT ZURÜCK';
    PAGE.appendChild(fuge);

    ohr = document.createElement('div');
    ohr.className = 'de-ohr';
    ohr.setAttribute('aria-hidden', 'true');
    ohr.textContent = '…';
    PAGE.appendChild(ohr);

    schatten = document.createElement('img');
    schatten.className = 'de-schatten';
    schatten.alt = '';
    schatten.setAttribute('aria-hidden', 'true');
    schatten.src = 'favicon.png';
    PAGE.appendChild(schatten);

    /* Rauschkachel */
    rauschen = document.createElement('canvas');
    rauschen.width = 160;
    rauschen.height = 160;
    var r = rauschen.getContext('2d');
    var b = r.createImageData(160, 160);
    var d = b.data;
    var rg = zufall(12345);
    for (var i = 0; i < d.length; i += 4) {
      var v = Math.floor(rg() * 255);
      d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = Math.floor(rg() * 90);
    }
    r.putImageData(b, 0, 0);
  }

  /* ── Schichten: Werte schreibt das Skript selbst, weil
        CSS-Transitions in versteckten Tabs nicht anlaufen ─── */
  function schicht(s) {
    var setz = function (el, op, tf) {
      if (!el) return;
      el.style.transition = 'none';
      el.style.opacity = String(op);
      if (tf !== undefined) el.style.transform = tf;
    };
    setz(nebel,    s >= 5 ? 1 : (s >= 4 ? 0.75 : (s >= 3 ? 0.35 : 0)));
    setz(luecke,   s >= 5 ? 0.9 : (s >= 4 ? 0.35 : 0), '');
    setz(schimmer, s >= 4 ? 1 : (s >= 3 ? 0.5 : 0));
    setz(fuge,     s >= 5 ? 0.85 : 0, 'translate(-50%,-50%) rotate(-3deg)');
    setz(ohr,      s >= 4 ? 1 : 0, s >= 4 ? 'translateY(0)' : 'translateY(100%)');
    setz(schatten, s >= 5 ? 0.5 : (s >= 4 ? 0.25 : 0),
         s >= 5 ? 'translateY(0) scale(1)' : 'translateY(12px) scale(0.94)');
    if (augeEl) augeEl.style.opacity = String(s >= 5 ? 1 : (s >= 4 ? 0.85 : (s >= 3 ? 0.5 : 0)));
  }

  /* ── Tiefe messen ─────────────────────────────────────── */
  function tiefe() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    if (max <= 0) return 0;
    var y = window.pageYOffset || doc.scrollTop;
    return Math.max(0, Math.min(1, y / (max * 0.92)));
  }

  function stufeAus(t) {
    if (t < 0.045) return 0;
    if (t < 0.11) return 1;
    if (t < 0.22) return 2;
    if (t < 0.40) return 3;
    if (t < 0.62) return 4;
    return 5;
  }

  /* ── Originaltext merken ──────────────────────────────── */
  var knoten = [];
  function texteSammeln() {
    var sel = 'main h1, main h2, main p, main li, main .eyebrow, main .spec-badge, ' +
              'main .k, main footer p, .px-marquee-word, .topbar-nav a, .topbar .brand, ' +
              '.pixel-caption, .spec-link, .door-link, .door h2, .door p, .muted, ' +
              '.chips li, .linklist .k';
    var alle = document.querySelectorAll(sel);
    for (var i = 0; i < alle.length; i++) {
      var el = alle[i];
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      var t;
      while ((t = walker.nextNode())) {
        var s = t.nodeValue;
        if (!s || !s.trim()) continue;
        knoten.push({ knoten: t, original: s, soll: null, wann: 0 });
      }
    }
  }

  /* ── Wort verwandeln ──────────────────────────────────── */
  function verzerr(s, menge, intensitaet) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (!ch || /\s/.test(ch)) { out += ch; continue; }
      /* Stufe 1: nur Zwillinge — sieht aus wie der Buchstabe, ist ein anderer */
      if (ZWILLING[ch] && rnd() < Math.min(0.9, menge * 4.5)) { out += ZWILLING[ch]; continue; }
      /* Stufe 2+: echte Ersetzung aus der Friedhofsliste */
      if (intensitaet >= 2 && rnd() < Math.min(0.85, menge * (1.6 + intensitaet * 0.35))) {
        out += ZERR[Math.floor(rnd() * ZERR.length)];
        continue;
      }
      out += ch;
    }
    return out;
  }

  /* ── Rauschen ─────────────────────────────────────────── */
  function rauschenZeichnen(t, w, h) {
    ctx.clearRect(0, 0, w, h);
    if (t <= 0.01) return;

    var alpha = 0.04 + t * 0.22;
    ctx.globalAlpha = alpha;
    var scale = 1 + t * 0.8;
    var tw = 160 * scale, th = 160 * scale;
    var ox = -(uhr * (0.04 + t * 0.2)) % tw;
    var oy = -(uhr * (0.03 + t * 0.15)) % th;
    if (ox > 0) ox -= tw;
    if (oy > 0) oy -= th;
    for (var y = oy; y < h; y += th) {
      for (var x = ox; x < w; x += tw) {
        ctx.drawImage(rauschen, x, y, tw, th);
      }
    }

    /* waagerechte Störstreifen */
    ctx.globalAlpha = 0.05 + t * 0.12;
    var streifen = Math.floor(3 + t * 12);
    for (var i = 0; i < streifen; i++) {
      var sy = ((Math.sin(uhr * (0.7 + i) + i * 2.1) + 1) / 2) * h;
      ctx.fillStyle = (i % 3 === 0) ? '#ff0055' : '#0a0f1c';
      ctx.fillRect(0, sy, w, 1 + Math.floor(t * 3));
    }

    /* Pixel-Fehler: Klötzchen lösen sich von der Seite */
    if (t > 0.12) {
      var koepfe = Math.floor(2 + t * 26);
      for (var b = 0; b < koepfe; b++) {
        var bx = rnd() * w, by = rnd() * h;
        var bw = 2 + rnd() * (6 + t * 90), bh = 1 + rnd() * (2 + t * 14);
        ctx.globalAlpha = 0.04 + rnd() * (0.10 + t * 0.35);
        ctx.fillStyle = (rnd() < 0.22) ? '#ff0055' : (rnd() < 0.5 ? '#000' : '#eef3fa');
        ctx.fillRect(bx, by, bw, bh);
      }
    }

    /* Absturz-Treppen: eine Spalte bricht nach unten weg */
    if (t > 0.28) {
      var spalten = Math.floor(1 + t * 3);
      for (var c = 0; c < spalten; c++) {
        var cx = Math.floor(rnd() * w);
        ctx.globalAlpha = 0.06 + t * 0.10;
        ctx.fillStyle = '#000';
        for (var yy = 0; yy < h; yy += 6) {
          ctx.fillRect(cx, yy, 1 + Math.floor(rnd() * (1 + t * 7)), 3);
        }
        ctx.fillStyle = '#ff0055';
        ctx.fillRect(cx - 1, 0, 1, h);
      }
    }

    /* Scanlinien, unten dunkler */
    if (t > 0.2) {
      ctx.globalAlpha = 0.03 + t * 0.05;
      ctx.fillStyle = '#000';
      for (var sl = 0; sl < h; sl += 3) ctx.fillRect(0, sl, w, 1);
    }
    ctx.globalAlpha = 1;
  }

  /* ── Auge ─────────────────────────────────────────────── */
  var maus = { x: -9999, y: -9999 };
  function augeZeichnen(t) {
    if (!augeEl || t < 0.2) return;
    var a = augenCtx;
    a.clearRect(0, 0, 96, 96);
    var blinzeln = (Math.sin(uhr * 0.9) > 0.985) ? 0.08 : 1;
    a.beginPath();
    a.ellipse(48, 48, 42, 42 * blinzeln, 0, 0, Math.PI * 2);
    a.fillStyle = 'rgba(9, 12, 20, ' + (0.55 + t * 0.3) + ')';
    a.fill();

    var dx = 0, dy = 0;
    if (maus.x > -9000) {
      var lx = maus.x - (window.innerWidth - 70);
      var ly = maus.y - (window.innerHeight - 110);
      var d = Math.sqrt(lx * lx + ly * ly) || 1;
      dx = (lx / d) * 13;
      dy = (ly / d) * 13;
    }
    a.beginPath();
    a.arc(48 + dx, 48 + dy, 20, 0, Math.PI * 2);
    a.fillStyle = 'rgba(255, 0, 85, ' + (0.6 + t * 0.35) + ')';
    a.fill();
    a.beginPath();
    a.arc(48 + dx, 48 + dy, 8, 0, Math.PI * 2);
    a.fillStyle = '#04070d';
    a.fill();
    a.beginPath();
    a.ellipse(48, 48, 42, 42 * blinzeln, 0, Math.PI, Math.PI * 2);
    a.strokeStyle = 'rgba(255,255,255,' + (0.12 + t * 0.2) + ')';
    a.lineWidth = 2;
    a.stroke();

    augeEl.style.left = (window.innerWidth - 70) + 'px';
    augeEl.style.top = (window.innerHeight - 110) + 'px';
  }

  /* ── Flüstern ─────────────────────────────────────────── */
  var FLUESTERN = [
    '… sie sind noch hier …',
    '… dreh dich nicht um …',
    '… das Bild hat sich bewegt …',
    '… dein Name steht im Log …',
    '… wir haben dich beim Lesen gesehen …',
    '… die Seite endet nicht …',
    '… scrolle weiter, wenn du dich traust …',
    '… 0xDEAD 0xBEEF 0xCAFE 0xBABE …',
    '… dracOS v0.0.1 bootet zum letzten Mal …',
    '… hast du das auch gesehen? …',
    '… sieh nicht zurück da oben …',
    '… das Licht bleibt nur bis zum Boden …'
  ];
  var ohrZeit = 0;

  /* ── Hauptschleife ─────────────────────────────────────── */
  function tick(now) {
    if (typeof now !== 'number') now = performance.now();
    var dt = Math.min(0.1, Math.max(0.001, (now - letzte) / 1000) || 0.016);
    letzte = now;
    uhr += dt;
    rnd = zufall((now | 0) ^ 0x9E3779B9);

    var t = tiefe();
    var s = stufeAus(t);

    if (s !== stufe) {
      stufe = s;
      PAGE.setAttribute('data-stufe', String(stufe));
      /* versteckte Tabs: Transitions starten nicht -> Reflow */
      void PAGE.offsetWidth;
      void document.body.scrollHeight;
      schicht(stufe);
    }

    var w = window.innerWidth, h = window.innerHeight;
    var cv = ebene.firstChild;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    rauschenZeichnen(t, w, h);

    /* Text zerrütten: jeder Knoten bekommt alle ~2 s einen
       neuen Zustand, damit der Text steht und nicht flimmert. */
    var menge = 0, intens = 1;
    if (t > 0.01) {
      var kurve = [[0.01, 0], [0.04, 2], [0.08, 3], [0.15, 4], [0.26, 5]];
      var mm = 0, ii = 1;
      for (var q = 0; q < kurve.length; q++) {
        if (t >= kurve[q][0]) { mm = kurve[q][1]; ii = q; }
      }
      menge = mm; intens = ii;
    }
    if (t < 0.01) menge = 0;

    for (var i = 0; i < knoten.length; i++) {
      var k = knoten[i];
      if (menge <= 0) {
        if (k.soll !== null) { k.knoten.nodeValue = k.original; k.soll = null; k.wann = 0; }
        continue;
      }
      if (!k.wann || uhr > k.wann) {
        k.wann = uhr + 1.6 + rnd() * 1.8;
        var teile = k.original.split(/(\s+)/);
        var soll = '';
        for (var ti = 0; ti < teile.length; ti++) {
          var tw = teile[ti];
          if (!tw) continue;
          if (/^\s+$/.test(tw)) { soll += tw; continue; }
          soll += (rnd() < menge) ? verzerr(tw, menge, intens) : tw;
        }
        k.soll = soll;
        if (k.knoten.nodeValue !== soll) k.knoten.nodeValue = soll;
      }
    }

    /* Block-Scherung: Abschnitte rutschen seitlich */
    var secs = document.querySelectorAll('main section');
    if (s >= 3) {
      if (!window.__deShear || uhr > window.__deShearUntil) {
        window.__deShearUntil = uhr + 0.6 + rnd() * 1.6;
        for (var bi = 0; bi < secs.length; bi++) secs[bi].style.transform = '';
        var wieviele = 1 + Math.floor(rnd() * (s - 2));
        for (var bj = 0; bj < wieviele; bj++) {
          var idx = Math.floor(rnd() * secs.length);
          var dx = (rnd() - 0.5) * (2 + s * 2.2);
          var dy = (rnd() - 0.5) * (s - 2) * 1.2;
          secs[idx].style.transform = 'translate(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px) ' +
            'skewX(' + ((rnd() - 0.5) * s * 0.5).toFixed(3) + 'deg)';
          secs[idx].style.transition = 'transform 0.12s steps(2)';
        }
        window.__deShear = true;
      }
    } else {
      for (var bk = 0; bk < secs.length; bk++) if (secs[bk].style.transform) secs[bk].style.transform = '';
    }

    /* Flüstern */
    if (s >= 4) {
      if (uhr > ohrZeit) {
        ohrZeit = uhr + 1.5 + rnd() * 2.2;
        ohr.textContent = FLUESTERN[Math.floor(rnd() * FLUESTERN.length)];
      }
    } else {
      ohr.textContent = '…';
    }

    /* Auge */
    augeZeichnen(t);
  }

  function startLoop() {
    if (window.__deLoop) return;
    window.__deLoop = true;
    tick(performance.now());
    window.__deTimer = setInterval(function () { tick(); }, 120);
    requestAnimationFrame(function raf(now) { tick(now); requestAnimationFrame(raf); });
    document.addEventListener('visibilitychange', function () { tick(performance.now()); });
  }

  /* ── Maus ───────────────────────────────────────────────── */
  document.addEventListener('mousemove', function (e) {
    maus.x = e.clientX; maus.y = e.clientY;
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (e.touches && e.touches[0]) {
      maus.x = e.touches[0].clientX;
      maus.y = e.touches[0].clientY;
    }
  }, { passive: true });

  /* ── Besucherzähler ─────────────────────────────────────── */
  function zaehler() {
    var el = document.getElementById('visitor-count');
    if (!el) return;
    fetch('api/visitors.json?v=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (d) { el.textContent = d.views; })
      .catch(function () { el.textContent = '0'; });
  }

  /* ── Ganz unten: der Titel ändert sich ─────────────────── */
  window.addEventListener('scroll', function () {
    if (tiefe() > 0.985 && !window.__de_tiefe) {
      window.__de_tiefe = true;
      document.title = 'SIEH NICHT ZURÜCK — Dracox Mao';
    }
  }, { passive: true });

  /* ── Start ──────────────────────────────────────────────── */
  function start() {
    if (window.__deStarted) return;
    window.__deStarted = true;
    bauen();
    texteSammeln();
    zaehler();
    schicht(0);
    letzte = performance.now();
    startLoop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
