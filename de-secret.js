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

  /* ── Fehler-Text ──────────────────────────────────────── */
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
  function errorTick() {
    if (aborted || ended || armed) return;
    if (phase !== 'errors') return;
    if (Date.now() < errNext) return;
    if (errIndex >= ERRORS.length) { arm(); return; }
    var e = ERRORS[errIndex];
    errIndex++;
    line(e[0], e[1]);
    if (errIndex > 6 && errIndex % 4 === 0) flicker();
    errNext = Date.now() + (420 + errIndex * 420 + Math.random() * 400) / SPEED;
  }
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
      if (remain <= 0) {
        clearInterval(cdTimer);
        timeUp();
      }
    }, 250);
  }

  function stopAll() {
    if (cdTimer) { clearInterval(cdTimer); cdTimer = null; }
    promptbar.hidden = true;
    countdown.hidden = true;
  }

  /* ── Phase 4a: Zeit abgelaufen ────────────────────────── */
  function timeUp() {
    if (ended || aborted) return;
    ended = true;
    phase = 'ended';
    stopAll();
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
