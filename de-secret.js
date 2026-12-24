/* ═══════════════════════════════════════════════════════════
   de-secret.js — DracoKN Kaiser-Passwort Terminal
   Ein englischsprachiger Analog-Horror im Blaubildschirm.
   Ablauf (≈ 15 Minuten):
     1. Boot: DracoKN lädt, Zeile für Zeile
     2. Fehler: immer mehr ERROR-Zeilen
     3. "KAISER PASSWORD ACTIVATED — all DracoKN devices worldwide
         will self-destruct."
     4. Countdown 600 s
     5. Eingabe des Kaiser-Passworts: dracoxmao
        – richtig  → "you saved the world" → zurück zur englischen Seite
        – falsch / Zeit abgelaufen → "devices have self-destructed"
          → zurück zur englischen Seite
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var term = $('term');
  var promptbar = $('promptbar');
  var pwinput = $('pwinput');
  var pwsend = $('pwsend');
  var countdown = $('countdown');
  var cdtime = $('cdtime');
  var clockEl = $('clock');

  var KAISER = 'dracoxmao';
  var CDSPEED = 1;
  /* Nur zum Testen: ?speed=8 läuft achtmal schneller (sonst 1). */
  var SPEED = 1;
  try {
    var sp = parseFloat(new URLSearchParams(location.search).get('speed'));
    if (sp > 0 && sp < 200) SPEED = sp;
  } catch (e) {}
  var INSTANT = false;
  try { INSTANT = new URLSearchParams(location.search).get('instant') === '1'; } catch (e) {}
  try {
    var cd = parseFloat(new URLSearchParams(location.search).get('cd'));
    if (cd > 0) CDSPEED = cd;
  } catch (e) {}
  if (INSTANT) SPEED = 100;

  var TOTAL = 600;              /* Sekunden */
  var startTime = 0;
  var remain = TOTAL;
  var cdTimer = null;
  var phase = 'boot';           /* boot | errors | armed | ended */
  var ended = false;
  var aborted = false;

  /* ── Uhr ──────────────────────────────────────────────── */
  function tickClock() {
    var d = new Date();
    var p = function (n) { return String(n).padStart(2, '0'); };
    clockEl.textContent = p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }
  tickClock();
  setInterval(tickClock, 1000);

  /* ── Terminal schreiben ───────────────────────────────── */
  function write(text, cls) {
    var span = document.createElement('span');
    if (cls) span.className = cls;
    span.textContent = text;
    term.appendChild(span);
    term.scrollTop = term.scrollHeight;
  }
  function line(text, cls) {
    write((text === undefined ? '' : text) + '\n', cls);
  }
  function gap() { line('', 'dim'); }

  /* ── Schreibmaschine für eine Zeile ───────────────────── */
  var typer = null;   /* {span, text, i, step, nextAt, done} */
  function typeLine(text, ms, cls, done) {
    var span = document.createElement('span');
    if (cls) span.className = cls;
    term.appendChild(span);
    if (INSTANT) {
      span.textContent = text + '\n';
      term.scrollTop = term.scrollHeight;
      if (done) done(0);
      return;
    }
    typer = {
      span: span, text: text, i: 0,
      step: Math.max(1, Math.floor(ms / Math.max(1, text.length) / SPEED)),
      nextAt: Date.now(), done: done
    };
  }
  function typerTick() {
    if (!typer || aborted) return;
    var now = Date.now();
    if (now < typer.nextAt) return;
    typer.span.textContent += typer.text.charAt(typer.i++);
    term.scrollTop = term.scrollHeight;
    typer.nextAt = now + typer.step;
    if (typer.i >= typer.text.length) {
      typer.span.textContent += '\n';
      term.scrollTop = term.scrollHeight;
      var d = typer.done; typer = null;
      if (d) d(0);
    }
  }

  /* ── Warteschlange: linienweise abspielen ─────────────── */
  /* Die Warteschlange läuft NICHT über setTimeout-Ketten (die werden
     in versteckten Tabs eingefroren), sondern über eine Frist, die
     ein einzelner Interval-Takt abarbeitet. */
  var queue = [];
  var busy = false;
  var dueAt = 0;                  /* wann darf das nächste Element starten */
  function enqueue(fn) { queue.push(fn); }
  function pump() {
    if (aborted) return;
    if (typer) { typerTick(); return; }
    if (busy) {
      if (Date.now() < dueAt) return;
      busy = false;
    }
    if (!queue.length) return;
    var fn = queue.shift();
    busy = true;
    dueAt = Date.now() + 30 / SPEED;
    fn(function (extraMs) { busy = false; dueAt = Date.now() + (extraMs || 0); });
  }
  function say(text, cls, delay) {
    enqueue(function (done) {
      line(text, cls);
      done((delay === undefined ? 60 : delay) / SPEED);
    });
  }
  function wait(ms) {
    enqueue(function (done) { done(ms / SPEED); });
  }

  /* ── Boot-Text ────────────────────────────────────────── */
  var BOOT = [
    ['DRACOKN BIOS v0.0.1  (C) Draco Mao', 'dim'],
    ['CPU: i386-compatible, 1 core, 32-bit protected mode', 'dim'],
    ['Memory test: 640K base / 896K extended ... OK', 'ok'],
    ['PCI scan: 00:00.0 host  · 00:02.0 NIC (RTL8139)  · 00:03.0 VGA', 'dim'],
    ['Loading kernel image DracoKN.ELF ............', ''],
    ['  ADA  : aaros.ada                  [ OK ]', 'ok'],
    ['  ASM  : boot.asm / gdt.asm         [ OK ]', 'ok'],
    ['  RUST : rust/kernel.rs             [ OK ]', 'ok'],
    ['  ZERO-C core                       [ OK ]', 'ok'],
    ['UEFI GOP framebuffer 1024x768 32bpp ......... [ OK ]', 'ok'],
    ['PS/2 keyboard driver  (Ctrl+Space CN/EN) .... [ OK ]', 'ok'],
    ['RTL8139 NIC  MAC 52:54:00:12:34:56 .......... [ OK ]', 'ok'],
    ['Mounting AAROS rootfs /dev/sda1 ............. [ OK ]', 'ok'],
    ['Draco Star command suite (dra / ru / ruto) .. [ OK ]', 'ok']
  ];

  /* ── Fehler-Text: viele, dicht, eskalierend ──────────── */
  var ERRORS = [
    ['ERR  0x0001  kernel/aaros.ada:412  interrupt 0x08 watchdog timeout', 'err'],
    ['WARN 0x0A12  drivers/rtl8139: RX ring overrun, resetting NIC', 'warn'],
    ['ERR  0x0007  mm/paging.rs:88  page fault at 0x0000BEEF', 'err'],
    ['ERR  0x0013  fs/aarosfs: inode 0xDEAD checksum mismatch', 'err'],
    ['WARN 0x0A44  gop/framebuffer: scanout underrun, tearing detected', 'warn'],
    ['ERR  0x001F  process[0]: unexpected syscall 0x80 from ring 0', 'err'],
    ['ERR  0x0022  net/ip: packet from 0.0.0.0:0 rejected (self-origin)', 'err'],
    ['ERR  0x0031  acpi/pm: sleep state S3 requested by nobody', 'err'],
    ['ERR  0x0038  drivers/kbd: scancode 0x1B outside table', 'err'],
    ['WARN 0x0B01  clock/rtc: time drift +38s in 12ms', 'warn'],
    ['ERR  0x0040  gdt: descriptor 0x08 modified in memory', 'err'],
    ['ERR  0x0047  hypervisor: guest attempted to read host memory', 'err'],
    ['ERR  0x0055  crypto: TPM quote failed, nonce mismatch', 'err'],
    ['ERR  0x005C  process[31337]: binary does not exist, yet is running', 'err'],
    ['WARN 0x0C11  net/ip: 4,294,967 devices reported online on localhost', 'warn'],
    ['ERR  0x0063  aaros.ada:971  task switch to pid 0xFFFF', 'err'],
    ['ERR  0x0071  firmware: SECURE BOOT KEY REJECTED', 'err'],
    ['ERR  0x0079  drivers/gop: framebuffer read as write-only', 'err'],
    ['ERR  0x0080  kaiser/pass: module not signed — loading anyway', 'err'],
    ['ERR  0x0088  kaiser/pass: key exchange with 1,204,113 hosts ...', 'err'],
    ['ERR  0x008F  kaiser/pass: handshake accepted by every host', 'err'],
    ['ERR  0x0097  kaiser/pass: cannot abort — retry denied', 'err'],
    ['ERR  0x00A2  kaiser/pass: cannot abort — retry denied', 'err'],
    ['ERR  0x00AD  kaiser/pass: cannot abort — retry denied', 'err'],
    ['ERR  0x00B9  kaiser/pass: cannot abort — retry denied', 'err'],
    ['ERR  0x00C4  kaiser/pass: cannot abort — retry denied', 'err']
  ];

  /* Vorlagen, aus denen der Rest erzeugt wird — Mischung:
     Kernel-Panik, Speicher, Netz, Uhrzeit, Besucherzählung. */
  var ERR_TMPL = [
    'kernel/{f}:{l}  watchdog timeout  retry {n}',
    'kaiser/pass: cannot abort — retry denied  #{n}',
    'kaiser/pass: node {ip} did not answer the shutdown',
    'kaiser/pass: {n} devices waiting for authorization',
    'mm/paging.rs:{l}  page fault at 0x{hex}',
    'net/ip.c: connection from 127.0.0.1:{n} refused',
    'net/dns: lookup for draco-mao failed, retrying ({n}x)',
    'fs/aarosfs: inode 0x{hex} vanished mid-write',
    'gop/framebuffer: {n} frames written after power-off',
    'clock/rtc: time going backwards ({n} ms)',
    'process[{n}]: pid does not exist, yet consuming {n}% CPU',
    'drivers/e1000: descriptor ring corrupted at 0x{hex}',
    'acpi: _S5 called by unauthorized task {n}',
    'audio: device not found, but heard at {n} Hz',
    'proc/kaiser: 0xDEAD steps between us, 0x{hex} remaining',
    'kaiser/pass: {n} more hosts still to report',
    'kaiser/pass: cannot abort — retry denied  #{n}',
    'pci 00:{n}:0.0 unknown device — loading it anyway',
    'panic: kaiser daemon refused to die (attempt {n})',
    'kaiser/pass: shutdown broadcast {pct}% deployed'
  ];

  /* Echte WARN/ERR-Mischung ab Index 26 — per Zufall erzeugt. */
  function genError(idx) {
    var f = ['aaros.ada', 'kernel.rs', 'paging.rs', 'rtl8139.c', 'kbd.asm', 'gop.rs', 'net.rs'];
    var t = ERR_TMPL[idx % ERR_TMPL.length];
    var hex = Math.floor(Math.random() * 0xFFFF).toString(16).toUpperCase();
    while (hex.length < 4) hex = '0' + hex;
    var num = function () { return String(1 + Math.floor(Math.random() * 4096)); };
    var out = t
      .replace(/\{f\}/g, f[Math.floor(Math.random() * f.length)])
      .replace(/\{l\}/g, String(20 + Math.floor(Math.random() * 900)))
      .replace(/\{hex\}/g, hex)
      .replace(/\{ip\}/g, '10.' + Math.floor(Math.random() * 255) + '.' +
               Math.floor(Math.random() * 255) + '.' + Math.floor(Math.random() * 255))
      .replace(/\{pct\}/g, String(Math.floor(Math.random() * 100)))
      .replace(/\{n\}/g, num);
    var isWarn = (idx % 9 === 0);
    var tag = isWarn ? 'WARN ' : 'ERR  ';
    return [tag + '0x' + hex + '  ' + out, isWarn ? 'warn' : 'err'];
  }

  /* ── Phase 1: Boot ────────────────────────────────────── */
  var bootIndex = 0;
  var bootNext = 0;
  function bootTick() {
    if (aborted || phase !== 'boot') return;
    if (Date.now() < bootNext) return;
    if (bootIndex >= BOOT.length) { afterBoot(); return; }
    var b = BOOT[bootIndex++];
    line(b[0], b[1]);
    bootNext = Date.now() + (120 + Math.random() * 180) / SPEED;
  }
  function boot() {
    phase = 'boot';
    bootNext = 0;
  }

  /* ── Phase 2: Fehler, die sich häufen ─────────────────── */
  var errIndex = 0;
  var errNext = 0;              /* Zeitpunkt (ms), wann die nächsten Zeilen fallen */
  var ERR_LIMIT = 900;          /* ~15 Minuten gesamt (mit Countdown) */
  function errorTick() {
    if (aborted || ended || armed) return;
    if (phase !== 'errors') return;
    var now = Date.now();
    if (now < errNext) return;
    if (errIndex >= ERR_LIMIT) { arm(); return; }

    /* Mit wachsender Zahl mehrere Zeilen pro Durchgang ausgeben */
    var n = 1;
    if (errIndex > 60) n = 2;
    if (errIndex > 180) n = 3;
    if (errIndex > 360) n = 4;
    if (errIndex > 600) n = 6;
    if (errIndex > 780) n = 9;
    if (INSTANT) n = Math.max(n, 8);

    for (var k = 0; k < n && errIndex < ERR_LIMIT; k++) {
      var e;
      if (errIndex < ERRORS.length) e = ERRORS[errIndex];
      else e = genError(errIndex);
      errIndex++;
      line(e[0], e[1]);
    }
    /* Wie lange bis zum nächsten Schwall? — wird schneller, nicht langsamer */
    var base = 820 - Math.min(620, errIndex * 0.5);
    errNext = now + (Math.max(90, base) + Math.random() * 140) / SPEED;

    /* Druck: bei jedem Schwall mehr Zittern */
    stress();

    /* Zusätzlich kleine Panik-Flashs */
    if (errIndex > 30 && Math.random() < 0.18) flicker();
  }
  function afterBoot() {
    phase = 'errors';
    gap();
    say('Initialization complete. Starting kaiser daemon ...', 'ok', 300);
    say('kaiser: daemon PID 31337 started', 'ok', 400);
    gap();
    errNext = Date.now() + 800 / SPEED;
  }

  /* ── Druck: desto weiter, desto mehr ───────────────────── */
  var stressLevel = 0;
  function stress() {
    var lvl = Math.min(1, errIndex / 600);  /* ab ~600 Fehlern voll */
    /* Bildschirm schaukelt/drückt: Inset-Schatten wächst mit */
    var c = $('crt');
    c.style.boxShadow = 'inset 0 0 ' + (60 + lvl * 220).toFixed(0) + 'px rgba(0,0,0,' +
      (0.35 + lvl * 0.5).toFixed(2) + ')';
    /* Und ein Zittern, das mit der Zeit erst zunimmt */
    document.body.classList.toggle('unease', lvl > 0.25);

    /* Der Bildschirm wird dunkler und röter, je mehr Fehler es sind. */
    if (!ended) {
      document.body.style.filter =
        'brightness(' + (1 - lvl * 0.28).toFixed(2) + ') ' +
        'saturate(' + (1 + lvl * 0.5).toFixed(2) + ')';
    }

    /* Herzschlag ab der Mitte: der Rahmen pulsiert. */
    if (lvl > 0.45 && !window.__dePulse) {
      window.__dePulse = setInterval(function () {
        var lel = document.getElementById('crt');
        if (!lel || ended) return;
        lel.style.outline = '2px solid rgba(255,59,92,' + (0.15 + Math.random() * 0.4) + ')';
        setTimeout(function () { lel.style.outline = ''; }, 90);
      }, 780);
    }

    /* Der Text läuft langsam davon: das Auge kommt nicht hinterher. */
    if (lvl > 0.2 && Math.random() < 0.5) {
      term.scrollTop = Math.max(0, term.scrollTop - (1 + lvl * 6));
    }

    /* leichtes Zittern */
    if (lvl > 0.15 && Math.random() < 0.5) {
      document.body.style.transform = 'translate(' + ((Math.random() - 0.5) * lvl * 3).toFixed(1) + 'px,' +
        ((Math.random() - 0.5) * lvl * 2).toFixed(1) + 'px)';
    } else {
      document.body.style.transform = '';
    }
  }

  function flicker() {
    var el = $('crt');
    var was = el.style.filter;
    el.style.filter = 'invert(0.15) hue-rotate(20deg)';
    setTimeout(function () { el.style.filter = was; }, 70);
    setTimeout(function () {
      el.style.filter = 'invert(0.08)';
      setTimeout(function () { el.style.filter = was; }, 40);
    }, 140);
  }

  /* ── Phase 1: Boot ────────────────────────────────────── */
  var bootIndex = 0;
  var bootNext = 0;
  function bootTick() {
    if (aborted || phase !== 'boot') return;
    if (Date.now() < bootNext) return;
    if (bootIndex >= BOOT.length) { afterBoot(); return; }
    var b = BOOT[bootIndex++];
    line(b[0], b[1]);
    bootNext = Date.now() + (160 + Math.random() * 240) / SPEED;
  }
  function boot() {
    phase = 'boot';
    bootNext = 0;
  }

  /* ── Phase 2: Fehler, die sich häufen ─────────────────── */
  var errIndex = 0;
  var errNext = 0;              /* Zeitpunkt (ms), wann die nächste Zeile fällt */
  function afterBoot() {
    phase = 'errors';
    gap();
    say('Initialization complete. Starting kaiser daemon ...', 'ok', 400);
    say('kaiser: daemon PID 31337 started', 'ok', 500);
    gap();
    errNext = Date.now() + 1200 / SPEED;
  }

  function flicker() {
    var el = $('crt');
    var was = el.style.filter;
    el.style.filter = 'invert(0.15) hue-rotate(20deg)';
    setTimeout(function () { el.style.filter = was; }, 70);
    setTimeout(function () {
      el.style.filter = 'invert(0.08)';
      setTimeout(function () { el.style.filter = was; }, 40);
    }, 140);
  }

  /* ── Phase 3: Aktiviert + Countdown ───────────────────── */
  var armed = false;
  function arm() {
    if (aborted || armed) return;
    armed = true;
    phase = 'armed';
    phase = 'armed';
    gap();
    line(new Array(49).join('='), 'err');
    gap();
    enqueue(function (done) {
      typeLine('KAISER PASSWORD ACTIVATED', 900, 'err', done);
    });
    wait(500);
    enqueue(function (done) {
      typeLine('All DracoKN devices worldwide will SELF-DESTRUCT.', 1600, 'err', done);
    });
    wait(700);
    say('Key accepted by 1,204,113 hosts. Broadcast armed.', 'err', 600);
    say('Root signature: 0xDEADBEEF · target: every DracoKN device', 'err', 700);
    gap();
    say('To abort: enter the Kaiser password.', 'warn', 400);
    say('You have 600 seconds.', 'warn', 400);
    gap();
    line(new Array(49).join('='), 'err');
    wait(500);
    enqueue(function (done) {
      startCountdown();
      promptbar.hidden = false;
      pwinput.focus();
      done();
    });
  }

  /* ── Countdown ────────────────────────────────────────── */
  function startCountdown() {
    countdown.hidden = false;
    startTime = Date.now();
    remain = TOTAL;
    cdtime.textContent = String(remain);
    cdTimer = setInterval(function () {
      if (ended || aborted) return;
      var elapsed = (Date.now() - startTime) / 1000;
      remain = Math.max(0, Math.ceil(TOTAL - elapsed * CDSPEED));
      cdtime.textContent = String(remain);
      cdtime.classList.toggle('urgent', remain <= 60);
      /* Druck steigt: je näher Null, desto dunkler/zitteriger */
      var p = 1 - remain / TOTAL;
      var crt = $('crt');
      crt.style.boxShadow = 'inset 0 0 ' + (80 + p * 260).toFixed(0) + 'px rgba(0,0,0,' +
        (0.35 + p * 0.55).toFixed(2) + ')';
      if (remain <= TOTAL * 0.5 && !ended) document.body.classList.add('unease');
      if (remain <= 120) {
        var shake = (0.6 + (1 - remain / 120) * 1.6);
        document.body.style.transform = 'translate(' +
          ((Math.random() - 0.5) * shake).toFixed(2) + 'px,' +
          ((Math.random() - 0.5) * shake * 0.7).toFixed(2) + 'px)';
      }
      if (remain <= 0) {
        clearInterval(cdTimer);
        timeUp();
      }
    }, 250);
  }

  function stopAll() {
    if (cdTimer) { clearInterval(cdTimer); cdTimer = null; }
    if (window.__dePulse) { clearInterval(window.__dePulse); window.__dePulse = null; }
    promptbar.hidden = true;
    countdown.hidden = true;
    document.body.style.transform = '';
    document.body.style.filter = '';
  }

  /* ── Phase 4a: Zeit abgelaufen ────────────────────────── */
  function timeUp() {
    if (ended || aborted) return;
    ended = true;
    phase = 'ended';
    stopAll();
    document.body.style.transform = '';
    document.body.classList.add('selfdestruct');
    document.body.classList.add('shake');
    gap();
    line(new Array(49).join('='), 'err');
    gap();
    enqueue(function (done) { typeLine('TIME EXPIRED', 500, 'err', done); });
    wait(400);
    enqueue(function (done) { typeLine('Devices have SELF-DESTRUCTED.', 1300, 'err', done); });
    wait(600);
    say('Broadcast sent. 1,204,113 hosts went dark.', 'err', 900);
    say('This terminal is shutting down.', 'err', 700);
    gap();
    wait(2200);
    enqueue(function (done) { leave(); });
  }

  /* ── Phase 4b: Falsches Passwort ──────────────────────── */
  function wrongPassword(input) {
    if (ended || aborted) return;
    ended = true;
    stopAll();
    document.body.style.transform = '';
    document.body.classList.add('selfdestruct');
    document.body.classList.add('shake');
    gap();
    say('C:\\> ' + input, 'dim', 100);
    gap();
    line(new Array(49).join('='), 'err');
    enqueue(function (done) { typeLine('KAISER PASSWORD INCORRECT', 700, 'err', done); });
    wait(400);
    enqueue(function (done) { typeLine('Devices have SELF-DESTRUCTED.', 1300, 'err', done); });
    wait(600);
    say('Broadcast sent. 1,204,113 hosts went dark.', 'err', 900);
    say('This terminal is shutting down.', 'err', 700);
    gap();
    wait(2200);
    enqueue(function (done) { leave(); });
  }

  /* ── Phase 4c: Richtiges Passwort ─────────────────────── */
  function rightPassword() {
    if (ended || aborted) return;
    ended = true;
    stopAll();
    document.body.style.transform = '';
    document.body.classList.add('saved');
    gap();
    say('C:\\> ········', 'dim', 100);
    gap();
    line(new Array(49).join('='), 'ok');
    gap();
    enqueue(function (done) { typeLine('KAISER PASSWORD ACCEPTED', 700, 'ok', done); });
    wait(400);
    enqueue(function (done) { typeLine('Process aborted. World saved.', 1200, 'ok', done); });
    wait(600);
    say('Congratulations. You saved the world.', 'ok', 900);
    say('1,204,113 devices stand down.', 'ok', 700);
    say('No one will ever know it was you.', 'ok', 900);
    gap();
    say('log: 32p3n6?6? · y0u_d1d_1t · whatever — good job.', 'ok', 700);
    gap();
    wait(2600);
    enqueue(function (done) { leave(); });
  }

  /* ── Verlassen: zurück zur englischen Seite ───────────── */
  function leave() {
    if (window.__deLeaving) return;
    window.__deLeaving = true;
    aborted = true;
    stopAll();
    var go = function () {
      try { window.location.href = 'index.html'; } catch (e) {}
      try { window.location.replace('index.html'); } catch (e) {}
    };
    if (document.visibilityState === 'visible') {
      go();
    } else {
      /* Versteckte Tabs dürfen in manchen Browsern nicht navigieren:
         warten, bis der Nutzer die Seite wieder ansieht. */
      var onVis = function () {
        if (document.visibilityState === 'visible') {
          document.removeEventListener('visibilitychange', onVis);
          go();
        }
      };
      document.addEventListener('visibilitychange', onVis);
      go();  /* trotzdem sofort versuchen */
    }
  }

  /* ── Eingabe ──────────────────────────────────────────── */
  function submit() {
    if (ended || aborted || phase !== 'armed') return;
    var v = pwinput.value.trim().toLowerCase();
    pwinput.value = '';
    if (v === KAISER) rightPassword();
    else wrongPassword(v || '(empty)');
  }
  pwsend.addEventListener('click', submit);
  pwinput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); submit(); }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      aborted = true;
      stopAll();
      try { window.location.replace('index.html'); }
      catch (err) { window.location.href = 'index.html'; }
    }
  });

  /* ── Scroll-Fokus: Tastatur auf Mobile im Blick halten ─ */
  window.addEventListener('resize', function () {
    term.scrollTop = term.scrollHeight;
  });

  /* ── Wächter: treibt die Fehlerliste voran, auch wenn
        ein setTimeout im Hintergrund verschluckt wird ──── */
  /* Der Takt: setTimeout/setInterval werden in versteckten Tabs
     eingefroren. MessageChannel läuft weiter. */
  var lastTick = 0;
  function tickAll() {
    var now = Date.now();
    if (now - lastTick < 60) return;      /* nicht öfter als ~16x/s */
    lastTick = now;
    bootTick();
    errorTick();
    if (typer) typerTick();
    pump();
  }
  if (typeof MessageChannel === 'function') {
    var chan = new MessageChannel();
    chan.port1.onmessage = function () { tickAll(); chan.port2.postMessage(0); };
    chan.port2.postMessage(0);
  }
  setInterval(tickAll, 110);
  document.addEventListener('visibilitychange', tickAll);
  /* Für Tests / Sichtbarkeit: der Takt kann auch von Hand laufen. */
  window.__deSecretTick = function () { lastTick = 0; tickAll(); };
  window.__deSecretState = function () {
    return { q: queue.length, busy: busy, dueAt: dueAt, typer: !!typer,
             aborted: aborted, ended: ended, phase: phase, remain: remain,
             errIndex: errIndex, bootIndex: bootIndex, now: Date.now() };
  };

  /* ── Start ────────────────────────────────────────────── */
  boot();
})();
