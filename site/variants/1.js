/* 1 · Constellation — drifting particle network that links up around the pointer. */
LP.register({
  name: 'Constellation',
  theme: { bg: '#060a14', fg: '#f3f6ff', muted: '#9fb0d0', accent: '#6ea8ff', font: 'sans', scheme: 'dark' },
  init: function (e) {
    var c = e.ctx, ps = [], rings = [];
    function resize() {
      var n = Math.min(230, Math.max(44, Math.round(e.w * e.h / 6000)));
      ps = [];
      for (var i = 0; i < n; i++) {
        ps.push({
          x: Math.random() * e.w, y: Math.random() * e.h,
          vx: (Math.random() - 0.5) * 26, vy: (Math.random() - 0.5) * 26,
          r: Math.random() * 1.4 + 0.6
        });
      }
    }
    resize();
    return {
      resize: resize,
      tap: function (x, y) {
        rings.push({ x: x, y: y, t: 0 });
        for (var i = 0; i < ps.length; i++) {
          var q = ps[i], dx = q.x - x, dy = q.y - y, d = Math.hypot(dx, dy) + 1;
          if (d < 340) { var f = (1 - d / 340) * 560; q.vx += dx / d * f; q.vy += dy / d * f; }
        }
      },
      frame: function (t, dt) {
        var w = e.w, h = e.h, m = e.input, i, j, a, b, dx, dy, d;
        var g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
        g.addColorStop(0, '#0e1a38'); g.addColorStop(1, '#060a14');
        c.fillStyle = g; c.fillRect(0, 0, w, h);

        var D = Math.min(140, Math.max(90, w / 6)), R = Math.min(230, w * 0.45);
        for (i = 0; i < ps.length; i++) {
          a = ps[i];
          dx = m.x - a.x; dy = m.y - a.y; d = Math.hypot(dx, dy) + 1;
          if (d < R) { a.vx += dx / d * 26 * dt; a.vy += dy / d * 26 * dt; }
          var sp = Math.hypot(a.vx, a.vy);
          if (sp > 20) { var k = 1 - Math.min(1, 1.6 * dt); a.vx *= k; a.vy *= k; }
          a.x += a.vx * dt; a.y += a.vy * dt;
          if (a.x < -20) a.x = w + 20; else if (a.x > w + 20) a.x = -20;
          if (a.y < -20) a.y = h + 20; else if (a.y > h + 20) a.y = -20;
        }
        c.lineWidth = 1;
        for (i = 0; i < ps.length; i++) {
          a = ps[i];
          for (j = i + 1; j < ps.length; j++) {
            b = ps[j]; dx = a.x - b.x; dy = a.y - b.y;
            if (dx > D || dx < -D || dy > D || dy < -D) continue;
            d = Math.hypot(dx, dy);
            if (d < D) {
              c.strokeStyle = 'rgba(140,175,255,' + ((1 - d / D) * 0.6).toFixed(3) + ')';
              c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
            }
          }
          dx = a.x - m.x; dy = a.y - m.y; d = Math.hypot(dx, dy);
          if (d < R) {
            c.strokeStyle = 'rgba(110,200,255,' + ((1 - d / R) * 0.75).toFixed(3) + ')';
            c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(m.x, m.y); c.stroke();
          }
        }
        c.fillStyle = '#dbe6ff';
        c.beginPath();
        for (i = 0; i < ps.length; i++) { a = ps[i]; c.moveTo(a.x + a.r, a.y); c.arc(a.x, a.y, a.r, 0, 6.2832); }
        c.fill();
        var pg = c.createRadialGradient(m.x, m.y, 0, m.x, m.y, 90);
        pg.addColorStop(0, 'rgba(110,168,255,0.28)'); pg.addColorStop(1, 'rgba(110,168,255,0)');
        c.fillStyle = pg; c.fillRect(m.x - 90, m.y - 90, 180, 180);

        for (i = rings.length - 1; i >= 0; i--) {
          var r = rings[i]; r.t += dt;
          if (r.t > 0.9) { rings.splice(i, 1); continue; }
          c.strokeStyle = 'rgba(150,200,255,' + ((1 - r.t / 0.9) * 0.8).toFixed(3) + ')';
          c.lineWidth = 2; c.beginPath(); c.arc(r.x, r.y, r.t * 620, 0, 6.2832); c.stroke();
        }
      }
    };
  }
});
