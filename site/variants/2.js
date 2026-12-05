/* 2 · Flow Field — thousands of glowing particles streaming through a noise field. */
LP.register({
  name: 'Flow Field',
  theme: { bg: '#08060f', fg: '#ffffff', muted: '#c6bfdc', accent: '#ff5fa8', font: 'sans', scheme: 'dark' },
  init: function (e) {
    var c = e.ctx, N, P, BINS = 12, next = 0;
    // per particle: x, y, burst vx, burst vy, life, bin
    function spawn(i) {
      P[i] = Math.random() * e.w; P[i + 1] = Math.random() * e.h;
      P[i + 2] = 0; P[i + 3] = 0; P[i + 4] = 2 + Math.random() * 6; P[i + 5] = -1;
    }
    function resize() {
      N = Math.round(Math.min(3200, Math.max(700, e.w * e.h / 420)));
      P = new Float32Array(N * 6);
      for (var i = 0; i < N; i++) spawn(i * 6);
      c.fillStyle = '#08060f'; c.fillRect(0, 0, e.w, e.h);
    }
    resize();
    return {
      resize: resize,
      tap: function (x, y) {
        for (var k = 0; k < 260; k++) {
          var i = (next++ % N) * 6, a = Math.random() * 6.2832, s = 160 + Math.random() * 520;
          P[i] = x; P[i + 1] = y; P[i + 2] = Math.cos(a) * s; P[i + 3] = Math.sin(a) * s;
          P[i + 4] = 2.5 + Math.random() * 2; P[i + 5] = BINS;
        }
      },
      frame: function (t, dt) {
        var w = e.w, h = e.h, m = e.input, i, b;
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = 'rgba(8,6,15,0.05)'; c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = 'lighter';
        c.lineWidth = 1.2; c.lineCap = 'round';
        var paths = [];
        for (b = 0; b <= BINS; b++) paths.push(new Path2D());
        var R = Math.min(300, w * 0.5), sc = 0.0017, hueShift = t * 0.02;
        for (i = 0; i < N * 6; i += 6) {
          var x = P[i], y = P[i + 1];
          var n = e.noise(x * sc, y * sc, t * 0.07);
          var a = n * 6.2832 * 1.6;
          var vx = Math.cos(a) * 75, vy = Math.sin(a) * 75;
          var dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy) + 1;
          if (d < R) {
            var f = (1 - d / R); f *= f;
            vx += (-dy / d * 260 - dx / d * 60) * f;
            vy += (dx / d * 260 - dy / d * 60) * f;
          }
          vx += P[i + 2]; vy += P[i + 3];
          var damp = Math.exp(-dt * 2.2); P[i + 2] *= damp; P[i + 3] *= damp;
          var nx = x + vx * dt, ny = y + vy * dt;
          var bin = P[i + 5] === BINS && (Math.abs(P[i + 2]) + Math.abs(P[i + 3])) > 30
            ? BINS : (((n * 0.5 + 0.5 + hueShift) % 1) * BINS) | 0;
          paths[bin].moveTo(x, y); paths[bin].lineTo(nx, ny);
          P[i] = nx; P[i + 1] = ny; P[i + 4] -= dt;
          if (P[i + 4] < 0 || nx < -10 || nx > w + 10 || ny < -10 || ny > h + 10) spawn(i);
        }
        for (b = 0; b < BINS; b++) {
          // magenta → violet → cyan → amber sweep
          var hue = (300 + b / BINS * 300) % 360;
          c.strokeStyle = 'hsla(' + hue.toFixed(0) + ',95%,62%,0.55)';
          c.stroke(paths[b]);
        }
        c.strokeStyle = 'rgba(255,240,210,0.9)'; c.stroke(paths[BINS]);
        c.globalCompositeOperation = 'source-over';
      }
    };
  }
});
