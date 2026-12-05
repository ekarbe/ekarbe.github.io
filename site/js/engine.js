/* Shared engine: loads one background variant, feeds it pointer / touch / tilt input. */
(function () {
  'use strict';

  var DEFAULT_VARIANT = 1;
  var VARIANT_COUNT = 10;

  var FONTS = {
    sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, "Helvetica Neue", Arial, sans-serif',
    mono: 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
    serif: '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif'
  };

  // --- Perlin noise (3D), returns roughly -1..1 ---
  var p = new Uint8Array(512);
  (function () {
    var a = [], i, j, s;
    for (i = 0; i < 256; i++) a[i] = i;
    for (i = 255; i > 0; i--) { j = (Math.random() * (i + 1)) | 0; s = a[i]; a[i] = a[j]; a[j] = s; }
    for (i = 0; i < 512; i++) p[i] = a[i & 255];
  })();
  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function grad(h, x, y, z) {
    h &= 15;
    var u = h < 8 ? x : y, v = h < 4 ? y : (h === 12 || h === 14 ? x : z);
    return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
  }
  function noise(x, y, z) {
    z = z || 0;
    var fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z);
    var X = fx & 255, Y = fy & 255, Z = fz & 255;
    x -= fx; y -= fy; z -= fz;
    var u = fade(x), v = fade(y), w = fade(z);
    var A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z;
    var B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z;
    return lerp(
      lerp(lerp(grad(p[AA], x, y, z), grad(p[BA], x - 1, y, z), u),
           lerp(grad(p[AB], x, y - 1, z), grad(p[BB], x - 1, y - 1, z), u), v),
      lerp(lerp(grad(p[AA + 1], x, y, z - 1), grad(p[BA + 1], x - 1, y, z - 1), u),
           lerp(grad(p[AB + 1], x, y - 1, z - 1), grad(p[BB + 1], x - 1, y - 1, z - 1), u), v),
      w);
  }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function applyTheme(th) {
    var s = document.documentElement.style;
    s.setProperty('--bg', th.bg);
    s.setProperty('--fg', th.fg);
    s.setProperty('--muted', th.muted);
    s.setProperty('--accent', th.accent);
    s.setProperty('--font', FONTS[th.font || 'sans']);
    if (th.weight) s.setProperty('--weight', th.weight);
    if (th.track) s.setProperty('--track', th.track);
    if (th.upper) s.setProperty('--upper', 'uppercase');
    if (th.bgImage) s.setProperty('--bg-image', th.bgImage);
    if (th.bgSize) s.setProperty('--bg-size', th.bgSize);
    s.setProperty('color-scheme', th.scheme || 'dark');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', th.bg);
  }

  function start(def) {
    applyTheme(def.theme);
    var canvas = document.getElementById('bg');
    var ctx = def.gl
      ? canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
      : canvas.getContext('2d');
    if (!ctx) return; // plain themed background remains

    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var env = {
      canvas: canvas, ctx: ctx, w: 0, h: 0, dpr: 1,
      input: { x: 0, y: 0, active: false, down: false },
      noise: noise, clamp: clamp, reduced: reduced,
      mobile: window.matchMedia('(pointer: coarse)').matches
    };
    var inp = env.input, fx = null;

    function resize(force) {
      var w = window.innerWidth, h = window.innerHeight;
      // ignore mobile URL-bar height jitter
      if (!force && w === env.w && Math.abs(h - env.h) < 150 && h <= env.h) return;
      env.dpr = Math.min(window.devicePixelRatio || 1, def.maxDpr || 2);
      env.w = w; env.h = h;
      canvas.width = Math.round(w * env.dpr);
      canvas.height = Math.round(h * env.dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      if (!def.gl) ctx.setTransform(env.dpr, 0, 0, env.dpr, 0, 0);
      if (fx && fx.resize) fx.resize();
    }
    resize(true);
    inp.x = env.w / 2; inp.y = env.h / 2;
    fx = def.init(env);
    window.addEventListener('resize', function () { resize(false); });

    // --- input: pointer / touch ---
    var lastPointer = -1e9;
    var tilt = { has: false, x: 0, y: 0 }, tiltAsked = false;

    window.addEventListener('pointermove', function (e) {
      inp.x = e.clientX; inp.y = e.clientY; inp.active = true;
      lastPointer = performance.now();
    }, { passive: true });
    window.addEventListener('pointerdown', function (e) {
      inp.x = e.clientX; inp.y = e.clientY; inp.active = true; inp.down = true;
      lastPointer = performance.now();
      if (fx.tap) fx.tap(e.clientX, e.clientY);
      wake();
    }, { passive: true });
    function release(e) {
      inp.down = false;
      if (e.pointerType !== 'mouse') inp.active = false;
    }
    window.addEventListener('pointerup', release, { passive: true });
    window.addEventListener('pointercancel', release, { passive: true });
    document.documentElement.addEventListener('mouseleave', function () { inp.active = false; });

    // --- input: device tilt ---
    function onTilt(e) {
      if (e.gamma == null || e.beta == null) return;
      tilt.has = true;
      tilt.x = clamp(e.gamma / 30, -1, 1);
      tilt.y = clamp((e.beta - 45) / 30, -1, 1);
    }
    var DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission !== 'function') {
      window.addEventListener('deviceorientation', onTilt, { passive: true });
    }
    function askTilt() {
      if (tiltAsked) return;
      tiltAsked = true;
      if (DOE && typeof DOE.requestPermission === 'function') {
        DOE.requestPermission().then(function (state) {
          if (state === 'granted') window.addEventListener('deviceorientation', onTilt, { passive: true });
        }).catch(function () {});
      }
    }
    window.addEventListener('touchend', askTilt, { passive: true });
    window.addEventListener('click', askTilt, { passive: true });

    // --- loop ---
    var last = performance.now(), t = 0, raf = 0, frames = 0;
    var rootStyle = document.documentElement.style;

    function frame(now) {
      var dt = Math.min((now - last) / 1000, 0.05);
      last = now; t += dt; frames++;

      // when nobody is pointing: follow tilt, otherwise wander gently
      if (!inp.active && now - lastPointer > 1200) {
        var tx, ty;
        if (tilt.has) {
          tx = env.w * (0.5 + tilt.x * 0.5);
          ty = env.h * (0.5 + tilt.y * 0.5);
        } else {
          tx = env.w * (0.5 + 0.34 * Math.sin(t * 0.31) * Math.cos(t * 0.13));
          ty = env.h * (0.5 + 0.30 * Math.sin(t * 0.23 + 1.3));
        }
        var k = 1 - Math.exp(-dt * (tilt.has ? 7 : 1.6));
        inp.x += (tx - inp.x) * k;
        inp.y += (ty - inp.y) * k;
      }
      if (!reduced) {
        rootStyle.setProperty('--px', (inp.x / env.w - 0.5).toFixed(3));
        rootStyle.setProperty('--py', (inp.y / env.h - 0.5).toFixed(3));
      }

      fx.frame(t, dt);
      // reduced motion: draw a short warm-up, then hold still
      raf = (reduced && frames > 90) ? 0 : requestAnimationFrame(frame);
    }
    function wake() {
      if (raf || document.hidden) return;
      if (reduced) frames = 60;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
      else if (!reduced) wake();
    });
    raf = requestAnimationFrame(frame);
  }

  window.LP = { register: start, noise: noise };

  var m = /[?&]v=(\d+)/.exec(location.search);
  var v = m ? clamp(parseInt(m[1], 10), 1, VARIANT_COUNT) : DEFAULT_VARIANT;
  var s = document.createElement('script');
  s.src = 'variants/' + v + '.js';
  document.body.appendChild(s);
})();
