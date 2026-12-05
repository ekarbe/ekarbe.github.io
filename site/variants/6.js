/* 6 · Routes — GPS traces drawing themselves heatmap-style; they chase the pointer, taps start a group run. */
LP.register({
  name: 'Routes',
  theme: {
    bg: '#f6f4ef', fg: '#1d1c1a', muted: '#6d6a63', accent: '#fc4c02', font: 'sans', weight: 800, scheme: 'light',
    bgImage: 'linear-gradient(rgba(30,25,15,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(30,25,15,0.055) 1px, transparent 1px)',
    bgSize: '48px 48px'
  },
  init: function (e) {
    var c = e.ctx, runners = [], H = 520, CH = 13;
    function place(r) {
      var side = (Math.random() * 4) | 0, w = e.w, h = e.h;
      if (side === 0) { r.x = -5; r.y = Math.random() * h; r.a = 0; }
      else if (side === 1) { r.x = w + 5; r.y = Math.random() * h; r.a = Math.PI; }
      else if (side === 2) { r.x = Math.random() * w; r.y = -5; r.a = Math.PI / 2; }
      else { r.x = Math.random() * w; r.y = h + 5; r.a = -Math.PI / 2; }
      r.n = 0; r.head = 0;
    }
    function make(burst) {
      return { x: 0, y: 0, a: 0, sp: 70 + Math.random() * 60, seed: Math.random() * 1000,
               hx: new Float32Array(H), hy: new Float32Array(H), n: 0, head: 0, burst: burst, life: 0 };
    }
    function push(r) {
      r.hx[r.head] = r.x; r.hy[r.head] = r.y; r.head = (r.head + 1) % H; if (r.n < H) r.n++;
    }
    function resize() {
      runners = [];
      var n = e.w < 700 ? 9 : 16;
      for (var i = 0; i < n; i++) {
        var r = make(false); place(r);
        r.x = Math.random() * e.w; r.y = Math.random() * e.h; r.a = Math.random() * 6.2832;
        runners.push(r);
      }
    }
    resize();
    return {
      resize: resize,
      tap: function (x, y) {
        var n = 12, off = Math.random() * 6.2832;
        for (var i = 0; i < n; i++) {
          var r = make(true); r.x = x; r.y = y; r.a = off + i / n * 6.2832; r.sp = 230; r.life = 2.6;
          runners.push(r);
        }
      },
      frame: function (t, dt) {
        var w = e.w, h = e.h, m = e.input, i, k;
        c.clearRect(0, 0, w, h);
        c.lineCap = 'round'; c.lineJoin = 'round';
        for (i = runners.length - 1; i >= 0; i--) {
          var r = runners[i];
          r.a += e.noise(r.seed, t * 0.35) * 2.6 * dt;
          if (!r.burst) {
            var dx = m.x - r.x, dy = m.y - r.y, d = Math.hypot(dx, dy);
            if (d < Math.max(w, h) * 0.45 && d > 30) {
              var diff = Math.atan2(dy, dx) - r.a;
              diff = Math.atan2(Math.sin(diff), Math.cos(diff));
              r.a += diff * 1.5 * dt;
            }
          } else {
            r.life -= dt; r.sp *= Math.exp(-dt * 0.5);
            if (r.life < -1.2) { runners.splice(i, 1); continue; }
          }
          var alive = !r.burst || r.life > 0;
          if (alive) {
            var px = r.n ? r.hx[(r.head + H - 1) % H] : r.x, py = r.n ? r.hy[(r.head + H - 1) % H] : r.y;
            r.x += Math.cos(r.a) * r.sp * dt; r.y += Math.sin(r.a) * r.sp * dt;
            if (!r.n || Math.hypot(r.x - px, r.y - py) > 3.5) push(r);
            if (!r.burst && (r.x < -30 || r.x > w + 30 || r.y < -30 || r.y > h + 30)) place(r);
          }
          // trail, oldest → newest, in chunks of rising opacity
          var fadeAll = r.burst ? Math.max(0, Math.min(1, (r.life + 1.2) / 1.2)) : 1;
          var start = (r.head + H - r.n) % H, per = Math.ceil(r.n / CH);
          c.lineWidth = r.burst ? 2 : 2.4;
          for (k = 0; k < CH; k++) {
            var s0 = k * per, s1 = Math.min(r.n - 1, (k + 1) * per);
            if (s0 >= r.n - 1) break;
            var age = (k + 1) / CH * (r.n / H);
            var al = (0.06 + 0.74 * Math.pow((k + 1) / CH, 1.6)) * fadeAll;
            c.strokeStyle = 'rgba(252,76,2,' + al.toFixed(3) + ')';
            c.beginPath();
            for (var s = s0; s <= s1; s++) {
              var q = (start + s) % H;
              if (s === s0) c.moveTo(r.hx[q], r.hy[q]); else c.lineTo(r.hx[q], r.hy[q]);
            }
            c.stroke();
          }
          if (alive) {
            c.fillStyle = '#fff'; c.beginPath(); c.arc(r.x, r.y, 4.2, 0, 6.2832); c.fill();
            c.fillStyle = '#fc4c02'; c.beginPath(); c.arc(r.x, r.y, 2.8, 0, 6.2832); c.fill();
          }
        }
      }
    };
  }
});
