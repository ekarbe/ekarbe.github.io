/* 3 · Aurora — WebGL domain-warped colour fluid, bends around the pointer, ripples on tap. */
LP.register({
  name: 'Aurora',
  gl: true, maxDpr: 1.25,
  theme: { bg: '#050816', fg: '#ffffff', muted: '#d5dcf5', accent: '#7af0d8', font: 'sans', weight: 800, scheme: 'dark' },
  init: function (e) {
    var gl = e.ctx;
    var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
    var FS = [
      'precision highp float;',
      'uniform vec2 r;uniform float t;uniform vec2 m;uniform vec4 rp[4];',
      'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
      ' return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}',
      'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}',
      'void main(){',
      ' float s=min(r.x,r.y);vec2 uv=(gl_FragCoord.xy-.5*r)/s;vec2 mm=(m-.5*r)/s;',
      ' vec2 p=uv;vec2 d=p-mm;float dl=length(d);',
      ' p-=d*.45*exp(-dl*dl*5.);',
      ' float glow=0.;',
      ' for(int i=0;i<4;i++){vec2 q=uv-(rp[i].xy-.5*r)/s;float l=length(q);float a=rp[i].z;',
      '  float e=exp(-pow((l-a*.75)*7.,2.))*exp(-a*1.3);',
      '  p+=normalize(q+1e-4)*sin(40.*(l-a*.75))*e*.05;glow+=e;}',
      ' float T=t*.07;',
      ' vec2 q=vec2(fbm(p*1.4+vec2(0.,T)),fbm(p*1.4+vec2(5.2,-T)));',
      ' vec2 w=vec2(fbm(p*1.4+3.*q+vec2(1.7,9.2)+T),fbm(p*1.4+3.*q+vec2(8.3,2.8)-T));',
      ' float f=fbm(p*1.4+3.2*w);',
      ' vec3 col=mix(vec3(.015,.03,.10),vec3(.03,.42,.55),smoothstep(.2,.8,f));',
      ' col=mix(col,vec3(.48,.16,.80),smoothstep(.35,.95,length(q))*.75);',
      ' col=mix(col,vec3(1.,.42,.38),smoothstep(.45,.9,w.x)*.7);',
      ' col=mix(col,vec3(.45,1.,.82),smoothstep(.62,.95,w.y*f*2.)*.5);',
      ' col+=.16*exp(-dl*dl*9.)*vec3(.6,.85,1.);',
      ' col+=glow*.22*vec3(.8,.95,1.);',
      ' col*=1.-.42*dot(uv,uv);',
      ' col*=.82;',
      ' col+=(hash(gl_FragCoord.xy+fract(t))-.5)*.035;',
      ' gl_FragColor=vec4(col,1.);}'
    ].join('\n');
    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      return s;
    }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't'),
        uM = gl.getUniformLocation(pr, 'm'), uP = gl.getUniformLocation(pr, 'rp[0]');
    var rp = new Float32Array(16), slot = 0, sx = e.w / 2, sy = e.h / 2;
    for (var i = 0; i < 4; i++) rp[i * 4 + 2] = 99;
    return {
      tap: function (x, y) {
        var k = (slot++ % 4) * 4;
        rp[k] = x * e.dpr; rp[k + 1] = (e.h - y) * e.dpr; rp[k + 2] = 0;
      },
      frame: function (t, dt) {
        var k = 1 - Math.exp(-dt * 5);
        sx += (e.input.x - sx) * k; sy += (e.input.y - sy) * k;
        for (var i = 0; i < 4; i++) rp[i * 4 + 2] += dt;
        gl.viewport(0, 0, e.canvas.width, e.canvas.height);
        gl.uniform2f(uR, e.canvas.width, e.canvas.height);
        gl.uniform1f(uT, t + 40);
        gl.uniform2f(uM, sx * e.dpr, (e.h - sy) * e.dpr);
        gl.uniform4fv(uP, rp);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  }
});
