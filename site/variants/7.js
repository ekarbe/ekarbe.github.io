/* 7 · Code Rain — streams of ABAP / SAP keywords; columns near the pointer light up, taps drop a wave. */
LP.register({
  name: 'Code Rain',
  theme: { bg: '#020a10', fg: '#eaf6ff', muted: '#8fb6d4', accent: '#1b90ff', font: 'mono', weight: 700, track: '-0.04em', scheme: 'dark' },
  init: function (e) {
    var c = e.ctx, FS, CW, cols, drops = [], extra = [];
    var WORDS = ['SELECT', 'FROM', 'WHERE', 'LOOP AT', 'ENDLOOP', 'DATA', 'TYPE', 'METHOD', 'ENDMETHOD', 'CLASS',
      'INTO TABLE', 'APPEND', 'READ TABLE', 'COMMIT WORK', 'CDS', 'RAP', 'FIORI', 'ODATA', 'BTP', 'HANA',
      'S/4HANA', 'ABAP', 'CAP', 'UI5', 'BAPI', 'IDOC', 'FIELD-SYMBOLS', 'ASSIGN', 'TRY', 'CATCH', '0', '1', '=>', '->', '*'];
    function word() { return WORDS[(Math.random() * WORDS.length) | 0] + ' '; }
    function reset(d, top) {
      d.y = top ? -Math.random() * 40 : Math.random() * (e.h / FS);
      d.sp = 7 + Math.random() * 16; d.w = word(); d.i = 0; d.prev = '';
    }
    function resize() {
      FS = e.w < 700 ? 14 : 16; CW = FS * 0.82;
      cols = Math.ceil(e.w / CW); drops = [];
      for (var i = 0; i < cols; i++) { var d = { col: i }; reset(d, false); drops.push(d); }
      c.fillStyle = '#020a10'; c.fillRect(0, 0, e.w, e.h);
    }
    resize();
    function glyph(d) {
      if (d.i >= d.w.length) { d.w = word(); d.i = 0; }
      return d.w.charAt(d.i++);
    }
    return {
      resize: resize,
      tap: function (x, y) {
        var R = Math.min(300, e.w * 0.5);
        for (var i = 0; i < cols; i++) {
          var dx = i * CW - x;
          if (Math.abs(dx) > R) continue;
          var arc = Math.sqrt(R * R - dx * dx);
          extra.push({ col: i, y: (y - arc * 0.45) / FS, sp: 34 + Math.random() * 14, w: word(), i: 0, prev: '', life: 16 + (arc / FS) * 0.5 });
        }
      },
      frame: function (t, dt) {
        var w = e.w, h = e.h, m = e.input, i;
        c.fillStyle = 'rgba(2,10,16,0.085)'; c.fillRect(0, 0, w, h);
        c.font = '600 ' + FS + 'px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
        c.textBaseline = 'top'; c.textAlign = 'center';
        var R = Math.min(190, w * 0.35);
        function step(d, speedMul, hot) {
          var oy = Math.floor(d.y);
          d.y += d.sp * speedMul * dt;
          var ny = Math.floor(d.y), x = d.col * CW + CW / 2;
          for (var r = oy + 1; r <= ny; r++) {
            if (d.prev) {
              c.fillStyle = '#020a10'; c.fillRect(x - CW / 2, (r - 1) * FS, CW, FS);
              c.fillStyle = hot > 0.5 ? '#5ee6ff' : (hot > 0 ? '#3aa8ff' : '#1570c9');
              c.fillText(d.prev, x, (r - 1) * FS);
            }
            d.prev = glyph(d);
            c.fillStyle = '#f2fbff';
            c.fillText(d.prev, x, r * FS);
          }
        }
        for (i = 0; i < drops.length; i++) {
          var d = drops[i], dx = Math.abs(d.col * CW - m.x);
          var hot = dx < R ? 1 - dx / R : 0;
          step(d, 1 + hot * 2.4, hot);
          if (d.y * FS > h + 40 && Math.random() < 0.06) reset(d, true);
        }
        for (i = extra.length - 1; i >= 0; i--) {
          var x2 = extra[i], before = x2.y;
          step(x2, 1, 1);
          x2.life -= (x2.y - before);
          if (x2.life < 0 || x2.y * FS > h) extra.splice(i, 1);
        }
      }
    };
  }
});
