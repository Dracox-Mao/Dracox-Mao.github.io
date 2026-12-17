/* 像素画板 — 1080×560 collaborative pixel canvas.
 *
 * 非常规玩法：
 *   1. 画布状态存在仓库的 api/pixel.json 里（每个像素 = 一个 key: y*W+x → 0xRRGGBB）。
 *   2. 「放像素」不是写数据库，而是往仓库提一条 Issue（标题 `pixel x,y #RRGGBB`）。
 *      仓库里的 GitHub Actions 工作流（pixel-commit.yml）会读这条 Issue、检查该 GitHub
 *      用户 5 分钟冷却、然后自动把像素提交进 api/pixel.json 并关闭 Issue。
 *   3. 这样完全静态托管（GitHub Pages）也能实现多人协作 + 账号绑定 + 冷却限制。
 */
(function () {
  'use strict';

  var W = 1080, H = 560;
  var canvas = document.getElementById('board');
  var ctx = canvas.getContext('2d');
  var colorInput = document.getElementById('px-color');
  var hexInput = document.getElementById('px-hex');
  var goBtn = document.getElementById('px-go');
  var statusEl = document.getElementById('px-status');

  var pixels = {};      // "idx" -> 0xRRGGBB
  var selected = null;  // {x, y}
  var SCALE = 1;

  function hexToInt(hex) {
    hex = String(hex || '').trim();
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return null;
    return parseInt(hex.slice(1), 16);
  }
  function intToHex(n) {
    return '#' + (n & 0xFFFFFF).toString(16).padStart(6, '0');
  }
  function fillFromImage(img) {
    // draw pixel block
    var x = img.x, y = img.y;
    ctx.fillStyle = img.color;
    ctx.fillRect(x, y, 1, 1);
  }

  function redraw() {
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, W, H);
    // faint grid every 10 px to make picking easier
    ctx.strokeStyle = 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var gx = 0; gx <= W; gx += 10) {
      ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, H);
    }
    for (var gy = 0; gy <= H; gy += 10) {
      ctx.moveTo(0, gy + 0.5); ctx.lineTo(W, gy + 0.5);
    }
    ctx.stroke();

    for (var key in pixels) {
      if (!Object.prototype.hasOwnProperty.call(pixels, key)) continue;
      var idx = parseInt(key, 10);
      var x = idx % W, y = (idx / W) | 0;
      ctx.fillStyle = intToHex(pixels[key]);
      ctx.fillRect(x, y, 1, 1);
    }

    // crosshair reticle at selected pixel
    if (selected) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.strokeRect(selected.x - 0.5, selected.y - 0.5, 2, 2);
      ctx.fillStyle = 'rgba(245,158,11,0.55)';
      ctx.fillRect(selected.x, selected.y, 1, 1);
    }
  }

  function pick(e) {
    var rect = canvas.getBoundingClientRect();
    var scaleX = W / rect.width, scaleY = H / rect.height;
    var x = Math.floor((e.clientX - rect.left) * scaleX);
    var y = Math.floor((e.clientY - rect.top) * scaleY);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    selected = { x: x, y: y };
    redraw();
    statusEl.innerHTML = '已选坐标 <b>(' + x + ', ' + y + ')</b> — 点击「放置像素」提交';
    goBtn.disabled = false;
  }

  canvas.addEventListener('click', pick);
  canvas.addEventListener('mousemove', function (e) {
    if (e.buttons !== 1 && !selected) return;
  });

  // Sync color input <-> hex text
  colorInput.addEventListener('input', function () {
    hexInput.value = colorInput.value.toLowerCase();
  });
  hexInput.addEventListener('input', function () {
    var v = hexInput.value.trim();
    if (/^[0-9a-fA-F]{6}$/.test(v)) v = '#' + v;
    if (/^#[0-9a-fA-F]{6}$/.test(v)) {
      colorInput.value = v.toLowerCase();
    }
  });

  function refresh() {
    // 用 <script> 注入而非 fetch：file:// 与 minis:// 预览下 fetch 会被 CORS 拦掉
    var s = document.createElement('script');
    s.src = 'api/pixel.js?v=' + Date.now();
    s.onload = function () {
      if (window.PIXEL_CANVAS) {
        pixels = window.PIXEL_CANVAS.pixels || {};
        redraw();
        statusEl.innerHTML = '已加载 <b>' + Object.keys(pixels).length + '</b> 颗像素 · 点击画布选一个坐标';
      }
      s.remove();
    };
    s.onerror = function () {
      statusEl.textContent = '读取画布失败';
      s.remove();
    };
    document.head.appendChild(s);
  }

  goBtn.addEventListener('click', function () {
    if (!selected) return;
    var hex = hexInput.value.trim();
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) hex = colorInput.value;
    hex = hex.toLowerCase();
    if (hex.length === 7) hex = hex; // already #rrggbb
    var title = 'pixel ' + selected.x + ',' + selected.y + ' ' + hex;
    var body = [
      '**像素画板提交**',
      '',
      '- 坐标：`' + selected.x + ',' + selected.y + '`',
      '- 颜色：`' + hex + '`',
      '- 画布：' + W + '×' + H,
      '',
      '提交后由 GitHub Actions 自动校验 5 分钟冷却并写入 `api/pixel.json`。',
      '（提交者：@' + '<!-- your GitHub account -->' + '）'
    ].join('\n');
    var url = 'https://github.com/Dracox-Mao/Dracox-Mao.github.io/issues/new' +
      '?title=' + encodeURIComponent(title) +
      '&body=' + encodeURIComponent(body) +
      '&labels=pixel';
    window.open(url, '_blank', 'noopener');
    statusEl.innerHTML = '已打开 GitHub Issue 页面，提交后会由 Actions 自动落点并<b>关闭 Issue</b>';
  });

  refresh();
  // poll every 20s so visitors see new pixels
  setInterval(function () {
    if (document.hidden) return;
    refresh();
  }, 20000);
})();
