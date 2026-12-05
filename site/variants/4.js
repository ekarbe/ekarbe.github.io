/* 4 · Topo — living contour map; the pointer pushes up a hill, taps drop summits. */
LP.register({
  name: 'Topo',
  theme: { bg: '#f3eee3', fg: '#23221e', muted: '#6b665a', accent: '#fc4c02', font: 'serif', weight: 600, track: '-0.015em', scheme: 'light' },
  init: function (e) {
    var c = e.ctx, cell, cols, rows, F, peaks = [];
    // marching squares: edges 0=top 1=right 2=bottom 3=left
    var T = [[], [3, 2], [2, 1], [3, 1], [0, 1], [3, 0, 2, 1], [0, 2], [3, 0], [3, 0], [0, 2], [3, 2, 0, 1], [0, 1], [3, 1], [2, 1], [3, 2], []];
    var STEP = 0.11, L0 = -1.4;
    function resize() {
      cell = e.mobile ? 11 : 13;
      cols = Math.ceil(e.w / cell) + 1; rows = Math.ceil(e.h / cell) + 1;
      F = new Float32Array((cols + 1) * (rows + 1));
    }
    resize();
    var ex = [0, 0, 0, 0], ey = [0, 0, 0, 0];
    return {
      resize: resize,
      tap: function (x, y) { peaks.push({ x: x, y: y, t: 0 }); if (peaks.length > 6) peaks.shift(); },
      frame: function (t, dt) {
        var w = e.w, h = e.h, m = e.input, i, j, k, x, y;
        c.fillStyle = '#f3eee3'; c.fillRect(0, 0, w, h);
        for (k = peaks.length - 1; k >= 0; k--) { peaks[k].t += dt; if (peaks[k].t > 9) peaks.splice(k, 1); }
        var s1 = 0.0021, s2 = 0.0062, R = Math.min(170, w * 0.3), R2 = 2 * R * R;
        for (j = 0; j <= rows; j++) {
          y = j * cell;
          for (i = 0; i <= cols; i++) {
            x = i * cell;
            var v = e.noise(x * s1, y * s1, t * 0.05) + 0.28 * e.noise(x * s2 + 9, y * s2, t * 0.07);
            var dx = x - m.x, dy = y - m.y;
            v += 0.62 * Math.exp(-(dx * dx + dy * dy) / R2);
            for (k = 0; k < peaks.length; k++) {
              var pk = peaks[k], pr = 70 + pk.t * 45, grow = Math.min(1, pk.t * 4);
              dx = x - pk.x; dy = y - pk.y;
              v += 0.95 * grow * Math.exp(-pk.t * 0.5) * Math.exp(-(dx * dx + dy * dy) / (2 * pr * pr));
            }
            F[j * (cols + 1) + i] = v;
          }
        }
        var minor = new Path2D(), major = new Path2D(), high = new Path2D();
        for (j = 0; j < rows; j++) {
          for (i = 0; i < cols; i++) {
            var o = j * (cols + 1) + i;
            var a = F[o], b = F[o + 1], d = F[o + cols + 1], cc = F[o + cols + 2];
            var lo = Math.min(a, b, cc, d), hi = Math.max(a, b, cc, d);
            var k0 = Math.ceil((lo - L0) / STEP), k1 = Math.floor((hi - L0) / STEP);
            if (k1 < k0) continue;
            var x0 = i * cell, y0 = j * cell;
            for (k = k0; k <= k1; k++) {
              var L = L0 + k * STEP;
              var idx = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (cc > L ? 2 : 0) | (d > L ? 1 : 0);
              var seg = T[idx];
              if (!seg.length) continue;
              ex[0] = x0 + cell * (L - a) / (b - a); ey[0] = y0;
              ex[1] = x0 + cell; ey[1] = y0 + cell * (L - b) / (cc - b);
              ex[2] = x0 + cell * (L - d) / (cc - d); ey[2] = y0 + cell;
              ex[3] = x0; ey[3] = y0 + cell * (L - a) / (d - a);
              var path = L > 0.72 ? high : (k % 5 === 0 ? major : minor);
              for (var q = 0; q < seg.length; q += 2) {
                path.moveTo(ex[seg[q]], ey[seg[q]]); path.lineTo(ex[seg[q + 1]], ey[seg[q + 1]]);
              }
            }
          }
        }
        c.lineCap = 'round';
        c.lineWidth = 0.8; c.strokeStyle = 'rgba(60,55,45,0.30)'; c.stroke(minor);
        c.lineWidth = 1.5; c.strokeStyle = 'rgba(60,55,45,0.55)'; c.stroke(major);
        c.lineWidth = 1.4; c.strokeStyle = 'rgba(252,76,2,0.85)'; c.stroke(high);
      }
    };
  }
});
