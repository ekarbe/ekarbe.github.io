/* 9 · Circuit — data packets routing along a grid; they seek the pointer, taps fire a burst. */
LP.register({
  name: 'Circuit',
  theme: {
    bg: '#eef2f8', fg: '#0a1b33', muted: '#51627c', accent: '#0070f2', font: 'mono', weight: 700, track: '-0.045em', scheme: 'light',
    bgImage: 'radial-gradient(circle, rgba(10,27,51,0.16) 1.1px, transparent 1.6px)', bgSize: '36px 36px'
  },
  init: function (e) {
    var c = e.ctx, G = 36, packets = [], lastNode = '';
    var DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
    var COLORS = ['0,112,242', '0,112,242', '0,112,242', '4,159,154', '120,60,220', '232,76,26'];
    // body grid is centred on 0,0 with 36px tiles → nodes sit at tile centres
    function nx(i) { return i * G + G / 2; }
    function make(gx, gy, dir, burst) {
      return { gx: gx, gy: gy, dir: dir, prog: 0, sp: burst ? 22 : 6 + Math.random() * 8, trail: [gx, gy],
               col: COLORS[(Math.random() * COLORS.length) | 0], life: burst ? 0.9 + Math.random() * 0.9 : Infinity, burst: burst };
    }
    function randomPacket() {
      return make((Math.random() * e.w / G) | 0, (Math.random() * e.h / G) | 0, (Math.random() * 4) | 0, false);
    }
    function resize() {
      packets = [];
      var n = Math.round(Math.min(90, Math.max(28, e.w * e.h / 16000)));
      for (var i = 0; i < n; i++) packets.push(randomPacket());
    }
    resize();
    return {
      resize: resize,
      tap: function (x, y) {
        var gx = Math.round((x - G / 2) / G), gy = Math.round((y - G / 2) / G);
        for (var i = 0; i < 32; i++) packets.push(make(gx, gy, i % 4, true));
      },
      frame: function (t, dt) {
        var w = e.w, h = e.h, m = e.input, i, k;
        c.clearRect(0, 0, w, h);
        var mgx = Math.round((m.x - G / 2) / G), mgy = Math.round((m.y - G / 2) / G);
        var key = mgx + ',' + mgy;
        if (key !== lastNode && packets.length < 260) {
          lastNode = key;
          var pk = make(mgx, mgy, (Math.random() * 4) | 0, true); pk.sp = 13; pk.life = 1.1; packets.push(pk);
        }
        c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 2;
        for (i = packets.length - 1; i >= 0; i--) {
          var p = packets[i];
          p.life -= dt;
          if (p.life < 0) { packets.splice(i, 1); continue; }
          p.prog += p.sp * dt;
          while (p.prog >= 1) {
            p.prog -= 1; p.gx += DX[p.dir]; p.gy += DY[p.dir];
            p.trail.push(p.gx, p.gy); if (p.trail.length > 18) p.trail.splice(0, 2);
            var r = Math.random(), ddx = mgx - p.gx, ddy = mgy - p.gy;
            if (!p.burst && Math.abs(ddx) + Math.abs(ddy) < 12 && r < 0.55) {
              // steer towards the pointer
              p.dir = Math.abs(ddx) > Math.abs(ddy) ? (ddx > 0 ? 0 : 2) : (ddy > 0 ? 1 : 3);
            } else if (r > 0.68) {
              p.dir = (p.dir + (Math.random() < 0.5 ? 1 : 3)) % 4;
            }
          }
          if (p.gx < -2 || p.gy < -2 || p.gx > w / G + 2 || p.gy > h / G + 2) {
            if (p.burst) { packets.splice(i, 1); continue; }
            packets[i] = randomPacket(); continue;
          }
          var hx = nx(p.gx) + DX[p.dir] * p.prog * G, hy = nx(p.gy) + DY[p.dir] * p.prog * G;
          var segs = p.trail.length / 2, fadeAll = p.burst ? Math.min(1, p.life * 2.5) : 1;
          for (k = 0; k < segs; k++) {
            var x0 = nx(p.trail[k * 2]), y0 = nx(p.trail[k * 2 + 1]);
            var x1 = k === segs - 1 ? hx : nx(p.trail[k * 2 + 2]), y1 = k === segs - 1 ? hy : nx(p.trail[k * 2 + 3]);
            c.strokeStyle = 'rgba(' + p.col + ',' + (Math.pow((k + 1) / segs, 1.5) * 0.85 * fadeAll).toFixed(3) + ')';
            c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
          }
          c.fillStyle = 'rgba(' + p.col + ',' + fadeAll.toFixed(3) + ')';
          c.fillRect(hx - 3.5, hy - 3.5, 7, 7);
        }
      }
    };
  }
});
