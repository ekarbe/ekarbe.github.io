/* 5 · Ridgelines — stacked elevation profiles that swell under the pointer, pulses on tap. */
LP.register({
  name: 'Ridgelines',
  theme: { bg: '#0b0b0c', fg: '#f4f4f2', muted: '#a9a8a3', accent: '#fc4c02', font: 'sans', weight: 800, upper: true, track: '0.01em', scheme: 'dark' },
  init: function (e) {
    var c = e.ctx, pulses = [];
    return {
      tap: function (x, y) { pulses.push({ x: x, y: y, t: 0 }); if (pulses.length > 5) pulses.shift(); },
      frame: function (t, dt) {
        var w = e.w, h = e.h, m = e.input, i, k, x;
        c.fillStyle = '#0b0b0c'; c.fillRect(0, 0, w, h);
        for (k = pulses.length - 1; k >= 0; k--) { pulses[k].t += dt; if (pulses[k].t > 3.5) pulses.splice(k, 1); }
        var rowsN = Math.max(22, Math.min(54, Math.round(h / 17)));
        var gap = h * 1.02 / rowsN, step = w < 700 ? 6 : 8, amp = gap * 3.6;
        var sxw = Math.max(110, w * 0.15), syw = Math.max(120, h * 0.2);
        c.lineJoin = 'round';
        for (i = 0; i < rowsN; i++) {
          var by = gap * (i + 1.2), near = Math.abs(by - m.y) < gap * 0.6;
          var ey = Math.exp(-(by - m.y) * (by - m.y) / (2 * syw * syw));
          c.beginPath(); c.moveTo(-10, h + 10); c.lineTo(-10, by);
          for (x = 0; x <= w + step; x += step) {
            var n = e.noise(x * 0.0065 + t * 0.14, i * 0.33, t * 0.11) * 0.5 + 0.5;
            n = n * n * 1.4 + 0.25 * (e.noise(x * 0.03 - t * 0.3, i * 1.7, 3) * 0.5 + 0.5);
            var env = 0.32 + 1.5 * ey * Math.exp(-(x - m.x) * (x - m.x) / (2 * sxw * sxw));
            for (k = 0; k < pulses.length; k++) {
              var pu = pulses[k], d = Math.hypot(x - pu.x, by - pu.y), rr = pu.t * 520;
              var q = (d - rr) / 46;
              env += 1.5 * Math.exp(-q * q) * Math.exp(-pu.t * 1.1);
            }
            c.lineTo(x, by - n * env * amp);
          }
          c.lineTo(w + 10, h + 10); c.closePath();
          c.fillStyle = '#0b0b0c'; c.fill();
          var depth = i / rowsN;
          c.lineWidth = near ? 2 : 1.2;
          c.strokeStyle = near ? '#fc4c02' : 'rgba(244,244,242,' + (0.22 + depth * 0.6 + ey * 0.2).toFixed(3) + ')';
          c.stroke();
        }
      }
    };
  }
});
