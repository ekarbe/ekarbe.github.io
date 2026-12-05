/* 8 · Dot Grid — a precise dot matrix that bulges like a lens under the pointer and ripples on tap. */
LP.register({
  name: 'Dot Grid',
  theme: { bg: '#fafafa', fg: '#0d0d0f', muted: '#5e6068', accent: '#0a6ed1', font: 'sans', weight: 800, track: '-0.035em', scheme: 'light' },
  init: function (e) {
    var c = e.ctx, ripples = [];
    return {
      tap: function (x, y) { ripples.push({ x: x, y: y, t: 0 }); if (ripples.length > 6) ripples.shift(); },
      frame: function (t, dt) {
        var w = e.w, h = e.h, m = e.input, k;
        c.fillStyle = '#fafafa'; c.fillRect(0, 0, w, h);
        for (k = ripples.length - 1; k >= 0; k--) { ripples[k].t += dt; if (ripples[k].t > 4) ripples.splice(k, 1); }
        var s = w < 700 ? 20 : 24, R = Math.min(210, w * 0.42);
        var ox = (w % s) / 2, oy = (h % s) / 2;
        var ink = new Path2D(), blue = new Path2D();
        for (var gy = oy; gy < h + s; gy += s) {
          for (var gx = ox; gx < w + s; gx += s) {
            var n = e.noise(gx * 0.0042, gy * 0.0042, t * 0.22);
            var r = 1.25 + Math.max(0, n) * 2.6, x = gx, y = gy, hot = 0;
            var dx = gx - m.x, dy = gy - m.y, d = Math.hypot(dx, dy) + 0.001;
            if (d < R) {
              var f = 1 - d / R; f *= f;
              x += dx / d * f * 26; y += dy / d * f * 26; r += f * 3.2; hot = f;
            }
            for (k = 0; k < ripples.length; k++) {
              var rp = ripples[k], rx = gx - rp.x, ry = gy - rp.y, rd = Math.hypot(rx, ry) + 0.001;
              var q = (rd - rp.t * 540) / 38, g = Math.exp(-q * q) * Math.exp(-rp.t * 1.0);
              if (g > 0.01) { x += rx / rd * g * 18; y += ry / rd * g * 18; r += g * 3.4; if (g > hot) hot = g; }
            }
            var path = hot > 0.16 ? blue : ink;
            path.moveTo(x + r, y); path.arc(x, y, r, 0, 6.2832);
          }
        }
        c.fillStyle = 'rgba(13,13,15,0.42)'; c.fill(ink);
        c.fillStyle = '#0a6ed1'; c.fill(blue);
      }
    };
  }
});
