/* orb.js — 站点背景：DeepSeek「贝壳/流体」着色器实时渲染
 * 着色器取自 DeepSeek Android v2.10.4 的 AGSL/GLES fluid blob（frag_main），
 * 改成 GLSL ES 1.0 (WebGL1) 以兼容所有浏览器。
 * 颜色：沿用 APK 里的 light/mid/dark 三档 + 站点 --bg 底色。
 * 用法：<canvas class="bg-orb"></canvas><script src="orb.js" defer></script>
 */
(function () {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var FRAG_SRC = `#version 100
precision highp float;
precision highp int;

// Port of CallOrbShader.kt's AGSL and the iOS WhaleOrb's fluid/glass model.
// Render into an RGBA8 transparent surface with premultiplied alpha. main converts
// OpenGL's bottom-left fragment coordinates to the shared model's top-left origin.

// ABI: 24 consecutive floats (96 bytes), shared with the Kotlin uniform array.
// uOrb[2].w is padding; the last three vectors are the light/mid/dark palette.
uniform vec4 uOrb[6];

// TTS color1/2/3 are light/mid/dark; the slot names do not describe Orb lighting.
vec3 mod289(vec3 x) { return x - floor(x / 289.0) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x / 289.0) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g, l.zxy);
    vec3 i2 = max(g, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
        i.z + vec4(0.0, i1.z, i2.z, 1.0))
        + i.y + vec4(0.0, i1.y, i2.y, 1.0))
        + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    vec3 ns = 0.142857142857 * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(
        dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;
    vec4 m = max(0.6 - vec4(
        dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m *= m;
    return 42.0 * dot(m * m, vec4(
        dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float fluidFbm(vec3 p) { return 0.6 * snoise(p); }

float fluidNoise(vec2 uv, float t) {
    float n1 = fluidFbm(vec3(uv * 0.6, t * 0.06));
    float n2 = fluidFbm(vec3(uv * 0.6 + 5.2, t * 0.06 + 1.3));
    vec2 warp1 = vec2(n1, n2) * 0.6;
    float n3 = fluidFbm(vec3((uv + warp1) * 0.7 + 1.7, t * 0.05 + 3.1));
    float n4 = fluidFbm(vec3((uv + warp1) * 0.7 + 9.2, t * 0.05 + 5.7));
    vec2 warp2 = vec2(n3, n4) * 0.5;
    return fluidFbm(vec3((uv + warp1 + warp2) * 0.5, t * 0.04));
}

vec2 curlish(vec2 uv, float t) {
    float eps = 0.02;
    float n = snoise(vec3(uv * 0.8, t));
    float nx = snoise(vec3((uv + vec2(eps, 0.0)) * 0.8, t));
    float ny = snoise(vec3((uv + vec2(0.0, eps)) * 0.8, t));
    return vec2(-(ny - n) / eps, (nx - n) / eps) * 0.003;
}

vec3 fluidInterior(vec2 q) {
    float t = uOrb[0].w * 3.5;
    vec2 uv = q * 1.05 + 0.5;
    vec2 uvD = uv + curlish(uv, t * 0.04) * (12.0 + 12.0 * uOrb[2].x);
    float f = fluidNoise(uvD, t);
    float swirl = snoise(vec3(uvD * 0.8 + f * 1.5, t * 0.035)) * 0.5 + 0.5;
    float n = f * 0.5 + 0.5;
    vec3 base = mix(uOrb[4].rgb * 0.85, uOrb[4].rgb * 0.92, uOrb[2].y);
    vec3 flow = uOrb[5].rgb * 0.95;
    vec3 shadow = mix(uOrb[5].rgb * 0.45, uOrb[5].rgb * 0.75, uOrb[2].y);
    vec3 accent = mix(
        mix(uOrb[3].rgb, uOrb[5].rgb, 0.5),
        mix(uOrb[3].rgb, uOrb[4].rgb, 0.5), uOrb[2].y);
    vec3 col = mix(base, flow, smoothstep(0.2, 0.5, n));
    col = mix(col, uOrb[3].rgb, smoothstep(0.35, 0.65, n + swirl * 0.25));
    col = mix(col, shadow, smoothstep(0.6, 0.85, swirl) * 0.55);
    return mix(col, accent, smoothstep(0.5, 0.8, n * swirl) * 0.35);
}

float orbSdf(vec2 q) {
    float breathe = sin(uOrb[0].z * 2.2);
    float radius = 0.64 * (1.0 + 0.045 * breathe * (1.0 - uOrb[1].x));
    radius = mix(radius, 0.50, uOrb[1].x);
    // atan(0, 0) is undefined and can leave a black center pixel at odd sizes.
    if (dot(q, q) < 0.00000001) return -radius;
    float angle = atan(q.y, q.x);
    float wobble = 0.006 * sin(2.0 * angle + uOrb[0].z * 0.7)
        + 0.004 * sin(3.0 * angle - uOrb[0].z * 1.1);
    return length(q) - (1.0 + wobble) * radius;
}

vec2 orbNormal(vec2 q) {
    float e = 0.003;
    float dx = orbSdf(q + vec2(e, 0.0)) - orbSdf(q - vec2(e, 0.0));
    float dy = orbSdf(q + vec2(0.0, e)) - orbSdf(q - vec2(0.0, e));
    return normalize(vec2(dx, dy) + 0.00001);
}

float domeOf(float d) {
    float depth = clamp(-d / 0.16, 0.0, 1.0);
    return sqrt(1.0 - (1.0 - depth) * (1.0 - depth));
}

float fresnelOf(float d) { return pow(1.0 - domeOf(d), 3.0); }

float bandProfile(float edgeDistance, float width) {
    float inward = 1.0 - clamp(edgeDistance / width, 0.0, 1.0);
    return smoothstep(0.0, 0.004, edgeDistance) * inward * inward;
}

vec3 glassInterior(vec2 q, float d) {
    float dome = domeOf(d);
    vec3 col = fluidInterior(q) * mix(mix(0.60, 0.78, uOrb[2].y), 1.0, dome);
    // The page is transparent here. Use a matching ambient tint for the small
    // reflected edge contribution instead of baking in iOS's full-screen backdrop.
    vec3 ambient = mix(uOrb[4].rgb * 0.25, mix(uOrb[3].rgb, vec3(1.0), 0.7), uOrb[2].y);
    col = mix(col, ambient, mix(0.10, 0.16, uOrb[2].y) * (1.0 - dome));
    vec3 rim = vec3(fresnelOf(d - 0.0035), fresnelOf(d), fresnelOf(d + 0.0035));
    col += mix(vec3(0.55, 0.72, 1.0) * 0.9, vec3(0.8), uOrb[2].y) * rim;
    // Both light bands vanish outside this inner edge strip. Avoid four SDF
    // evaluations for the normal everywhere else, including the fluid's center.
    if (d > -0.055 && d < 0.0) {
        vec2 normal = orbNormal(q);
        vec2 keyDirection = normalize(vec2(-0.55, 0.83));
        float key = bandProfile(-d, 0.055)
            * clamp((dot(normal, keyDirection) - 0.1) / 0.9, 0.0, 1.0);
        float fill = bandProfile(-d, 0.035)
            * clamp((dot(normal, -keyDirection) - 0.3) / 0.7, 0.0, 1.0);
        col += vec3(1.0, 0.98, 0.95) * key * 0.85
            + vec3(0.7, 0.85, 1.0) * fill * 0.4;
    }
    vec2 highlight = (q - vec2(-0.28, 0.32)) * vec2(1.0, 2.0);
    col += vec3(1.0) * exp(-dot(highlight, highlight) * 30.0) * 0.22;
    return mix(1.0 - exp(-col * 1.35), clamp(col, 0.0, 1.0), uOrb[2].y);
}

float listeningRings(float outsideDistance) {
    // These states have zero amplitude or fade, regardless of ripple phase.
    if (uOrb[1].x <= 0.0 || uOrb[1].z <= 0.04 || outsideDistance <= 0.0) return 0.0;
    float amplitude = smoothstep(0.04, 0.35, uOrb[1].z) * mix(0.35, 2.0, uOrb[1].z);
    float reach = mix(8.0, 4.5, uOrb[1].z);
    float fade = smoothstep(0.0, 0.02, outsideDistance) * exp(-outsideDistance * reach);
    float inward = pow(0.5 + 0.5 * sin(outsideDistance * 25.0 + uOrb[1].w), 12.0);
    return inward * fade * 0.12 * amplitude * uOrb[1].x;
}

vec4 renderOrb(vec2 coord) {
    float minDimension = uOrb[2].z;
    vec2 q = (coord - uOrb[0].xy * 0.5) * 1.28 / minDimension;
    q.y = -q.y;
    // The surface spans 1.7 nominal diameters, ending at radius 1.088. Fade well before that edge to
    // avoid rectangular boundaries without clipping the breathing silhouette.
    float extent = 1.0 - smoothstep(0.92, 1.075, length(q));
    if (extent <= 0.0) return vec4(0.0);
    float d = orbSdf(q);
    float aa = 1.92 / minDimension;
    float mask = 1.0 - smoothstep(-aa, aa, d);
    float alpha = 1.0;
    vec3 premultiplied = vec3(0.0);
    // Opaque interior pixels completely cover the halo and listening rings.
    if (mask < 1.0) {
        float outsideDistance = max(d, 0.0);
        float glow = exp(-outsideDistance * 6.0)
            * (0.10 + 0.16 * uOrb[1].x * uOrb[1].z + 0.04 * uOrb[1].y);
        // Match AGSL's wider halo fade when the idle/muted orb expands.
        float glowExtent = 1.0 - smoothstep(mix(0.64, 0.92, uOrb[1].x), 1.075, length(q));
        float glowAlpha = clamp(glow * mix(3.0, 2.2, uOrb[2].y), 0.0, 1.0) * glowExtent;
        float ringAlpha = clamp(listeningRings(outsideDistance) * mix(1.0, 1.2, uOrb[2].y), 0.0, 1.0) * extent;
        vec3 glowColor = mix(uOrb[4].rgb, mix(uOrb[4].rgb, vec3(1.0), 0.2), uOrb[2].y);
        vec3 ringColor = mix(uOrb[4].rgb, mix(uOrb[4].rgb, uOrb[5].rgb, 0.5), uOrb[2].y);
        alpha = ringAlpha + glowAlpha * (1.0 - ringAlpha);
        premultiplied = ringColor * ringAlpha + glowColor * glowAlpha * (1.0 - ringAlpha);
    }
    if (mask > 0.0) {
        premultiplied = mix(premultiplied, glassInterior(q, d), mask);
        alpha = mix(alpha, 1.0, mask);
    }
    return vec4(premultiplied, alpha);
}

void main() {
    // 全屏流体：同一套噪声函数，铺满整个视口，加大对比让流动更清晰
    vec2 res = vec2(uOrb[0].x, uOrb[0].y);
    vec2 uv = gl_FragCoord.xy / res;
    float t = uOrb[0].w;
    vec2 q = uv * 2.0 - 1.0;
    q.y = -q.y;

    // 以屏幕短边为基准的尺度，保证各种屏幕观感一致
    float s = min(res.x, res.y) / 380.0;
    vec2 p = (uv - 0.5) * s;

    // 大尺度域扭曲
    vec2 dq = p * 1.6 + 0.5;
    vec2 warp = curlish(dq, t * 0.055) * 11.0;
    float f = fluidNoise(dq + warp, t * 0.55);
    float swirl = snoise(vec3((dq + warp) * 0.9 + f * 1.7, t * 0.06)) * 0.5 + 0.5;
    float n = f * 0.5 + 0.5;

    // 提亮并压暗，让颜色有层次（不是一片淡蓝）
    float k = smoothstep(0.34, 0.66, n);
    float k2 = smoothstep(0.55, 0.88, n + swirl * 0.18);
    float k3 = smoothstep(0.68, 0.96, swirl);

    vec3 light = uOrb[3].rgb;
    vec3 mid   = uOrb[4].rgb;
    vec3 dark  = uOrb[5].rgb;

    vec3 col = mix(light, mid, k);
    col = mix(col, dark, k2 * 0.92);
    // 深色流纹（比原色再压一档，制造“丝状”边缘）
    vec3 deep = dark * 0.58;
    col = mix(col, deep, k3 * 0.50);
    // 高光带
    col += (vec3(1.0) - col) * smoothstep(0.80, 1.0, n * 1.05) * 0.35;

    gl_FragColor = vec4(col, 1.0);
}`;;

  var VS_SRC = 'attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';

  function hexToRgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    var n = parseInt(h, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function makeCanvas() {
    var c = document.querySelector('canvas.bg-orb');
    if (!c) {
      c = document.createElement('canvas');
      c.className = 'bg-orb';
      c.setAttribute('aria-hidden', 'true');
      document.body.insertBefore(c, document.body.firstChild);
    }
    return c;
  }

  function start() {
    var canvas = makeCanvas();
    var gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' })
          || canvas.getContext('experimental-webgl', { alpha: true });
    if (!gl) { canvas.style.display = 'none'; return; }

    function sh(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn('orb shader:', gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    }
    var vs = sh(gl.VERTEX_SHADER, VS_SRC), fs = sh(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) { canvas.style.display = 'none'; return; }
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.style.display = 'none'; return; }

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(prog);
    var uOrb = gl.getUniformLocation(prog, 'uOrb');

    // ── 配色：站点原色系（--bg / --accent / --deep）─
    var cs = getComputedStyle(document.documentElement);
    // 沿用 APK 的「贝壳」浅蓝→白 调色：light 近白、mid 浅蓝、dark 天蓝
    var LIGHT = [1.0, 1.0, 1.0];
    var MID = [0.86, 0.93, 1.0];
    var DARK = [0.50, 0.66, 0.92];
    // light/mid/dark —— 从站点 --bg 提亮到纯白，再从 accent 压到 deep
    var theme = 1; // 0 = light theme

    var W = 0, H = 0, t0 = performance.now(), raf = 0;

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.round(window.innerWidth * dpr), h = Math.round(window.innerHeight * dpr);
      if (w === W && h === H) return;
      W = canvas.width = w; H = canvas.height = h;
      gl.viewport(0, 0, W, H);
    }

    function frame(now) {
      resize();
      var t = (now - t0) / 1000;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      // uOrb[0] = (width, height, time, time2); uOrb[1] = (listening, connecting, level, ripple)
      // uOrb[2] = (?, lightTheme, minDim, 0)
      // uOrb[3] = light, uOrb[4] = mid, uOrb[5] = dark
      var u = new Float32Array(24);
      u[0] = W; u[1] = H; u[2] = t; u[3] = t;
      u[4] = 0; u[5] = 0; u[6] = 0; u[7] = 0;
      u[8] = 0.0; u[9] = theme; u[10] = Math.max(W, H); u[11] = 0;
      u[12] = LIGHT[0]; u[13] = LIGHT[1]; u[14] = LIGHT[2];
      u[16] = MID[0]; u[17] = MID[1]; u[18] = MID[2];
      u[20] = DARK[0]; u[21] = DARK[1]; u[22] = DARK[2];
      gl.uniform4fv(uOrb, u);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(frame);
    }
    resize();
    raf = requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { cancelAnimationFrame(raf); }
      else { t0 = performance.now() - 1000; raf = requestAnimationFrame(frame); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
