/* 10 · Terrain — endless wireframe mountain flyover; pointer steers the camera, taps send a shockwave. */
LP.register({
  name: 'Terrain',
  theme: { bg: '#0a0218', fg: '#ffffff', muted: '#e3c9f5', accent: '#3df5ff', font: 'sans', weight: 800, upper: true, track: '0.04em', scheme: 'dark' },
  init: function (e) {
    var c = e.ctx, waves = [], camX = 0, camH = 2;
    var ROWS = 34, HALF = 32, COLS = HALF * 2 + 1;
    var SX = new Float32Array(ROWS * COLS), SY = new Float32Array(ROWS * COLS);
    var stars = [];
    for (var i = 0; i < 90; i++) stars.push(Math.random(), Math.random(), Math.random());
    function mix(a, b, k) { return Math.round(a + (b - a) * k); }
    return {
      tap: function () { waves.push({ t: 0 }); if (waves.length > 4) waves.shift(); },
      frame: function (t, dt) {
        var w = e.w, h = e.h, m = e.input, r, k, j;
        var hz = h * 0.46, f = h * 0.95, speed = 3.2;
        var kk = 1 - Math.exp(-dt * 3);
        camX += ((m.x / w - 0.5) * 7 - camX) * kk;
        camH += ((1.5 + (m.y / h) * 1.5) - camH) * kk;

        // sky
        var g = c.createLinearGradient(0, 0, 0, hz);
        g.addColorStop(0, '#05010f'); g.addColorStop(0.7, '#1a0638'); g.addColorStop(1, '#4a0f5e');
        c.fillStyle = g; c.fillRect(0, 0, w, hz + 1);
        c.fillStyle = '#0a0218'; c.fillRect(0, hz, w, h - hz);
        for (k = 0; k < stars.length; k += 3) {
          c.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.6 * Math.abs(Math.sin(t * (0.4 + stars[k + 2]) + k))).toFixed(2) + ')';
          c.fillRect(((stars[k] * w - camX * 6) % w + w) % w, stars[k + 1] * hz * 0.9, 1.4, 1.4);
        }
        var sunX = w / 2 - camX * 22, sunR = Math.min(w, h) * 0.3;
        var sg = c.createRadialGradient(sunX, hz, 0, sunX, hz, sunR * 1.9);
        sg.addColorStop(0, 'rgba(255,120,170,0.95)'); sg.addColorStop(0.28, 'rgba(255,70,150,0.5)'); sg.addColorStop(1, 'rgba(255,60,150,0)');
        c.fillStyle = sg; c.fillRect(0, 0, w, hz + 1);

        for (k = waves.length - 1; k >= 0; k--) { waves[k].t += dt; if (waves[k].t > 4) waves.splice(k, 1); }
        var scroll = t * speed, zi = Math.floor(scroll), zo = scroll - zi;
        var boost = new Float32Array(ROWS);
        for (r = 0; r < ROWS; r++) {
          var z = r + 1.4 - zo, zw = r + zi, b = 0;
          for (k = 0; k < waves.length; k++) {
            var q = (z - waves[k].t * 16) / 1.6; b += Math.exp(-q * q) * Math.exp(-waves[k].t * 0.5);
          }
          boost[r] = b;
          for (j = 0; j < COLS; j++) {
            var xw = j - HALF, ax = Math.abs(xw);
            var valley = ax < 1.5 ? 0 : Math.min(1, (ax - 1.5) / 8); valley = valley * valley * (3 - 2 * valley);
            var y = (e.noise(xw * 0.17, zw * 0.17) * 0.5 + 0.5) * 4.6 * valley
                  + (e.noise(xw * 0.6, zw * 0.6, 5) * 0.5 + 0.5) * 0.5 * valley + b * 1.3 * (0.35 + valley);
            SX[r * COLS + j] = w / 2 + (xw - camX) * f / z;
            SY[r * COLS + j] = hz + (camH - y) * f / z;
          }
        }
        c.lineJoin = 'round';
        for (r = ROWS - 1; r >= 0; r--) {
          var o = r * COLS, depth = r / (ROWS - 1), al = Math.pow(1 - depth, 1.4);
          var bb = Math.min(1, boost[r]);
          var col = 'rgba(' + mix(mix(61, 255, depth), 255, bb) + ',' + mix(mix(245, 61, depth), 255, bb) + ',' + mix(mix(255, 154, depth), 255, bb) + ',' + Math.min(1, al * 0.9 + 0.06 + bb).toFixed(3) + ')';
          c.strokeStyle = col; c.lineWidth = 1 + (1 - depth) * 0.6 + bb;
          if (r < ROWS - 1) {
            c.beginPath();
            for (j = 0; j < COLS; j++) { c.moveTo(SX[o + COLS + j], SY[o + COLS + j]); c.lineTo(SX[o + j], SY[o + j]); }
            c.stroke();
          }
          c.beginPath(); c.moveTo(SX[o], SY[o]);
          for (j = 1; j < COLS; j++) c.lineTo(SX[o + j], SY[o + j]);
          c.stroke();
          c.lineTo(SX[o + COLS - 1], h + 50); c.lineTo(SX[o], h + 50); c.closePath();
          c.fillStyle = '#0a0218'; c.fill();
          c.beginPath(); c.moveTo(SX[o], SY[o]);
          for (j = 1; j < COLS; j++) c.lineTo(SX[o + j], SY[o + j]);
          c.stroke();
        }
      }
    };
  }
});
