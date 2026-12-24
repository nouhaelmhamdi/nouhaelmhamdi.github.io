/* Her portrait as a live 2D rig (tools/build_rig.py builds img/rig).

   The illustration itself is drawn on a fine grid. Every grid point has a depth (a rounded head plus the relief of
   the depth map: nose, brows, lips, headphones) and a head weight (1 on the head, 0 on the body and the laptop).
   Each frame the head points turn in 3D about the top of the neck and are projected back, so the head really turns:
   the near cheek widens, the far one narrows, the nose passes in front of it (depth test). The scarf twists a little,
   the body stays still. The texture is a canvas: the eyes and mouth layers are drawn into it (js/rig-face.js).

   new NouhaRig(canvas, assets) ; rig.pose(yaw, pitch, roll) in degrees ; rig.render()
   NouhaRig.flat(canvas, assets): the same calls without WebGL (switched off, or a crashed graphics driver): the
   picture in 2D with its face and hand layers; the head turns by a coarse mesh of the same rig points.  */
(function () {
  var VS = [
    '#version 300 es',
    'precision highp float;',
    'in vec2 a_ij;',
    'uniform sampler2D u_rig;',
    'uniform vec2 u_size; uniform float u_step; uniform vec2 u_z;',
    'uniform vec3 u_pivot; uniform vec3 u_ang;',            // yaw, pitch, roll (radians)
    'out vec2 v_uv;',
    'void main() {',
    '  vec4 r = texelFetch(u_rig, ivec2(a_ij), 0);',
    '  float z = u_z.x + (floor(r.r * 255.0 + 0.5) * 256.0 + floor(r.g * 255.0 + 0.5)) * u_z.y;',
    '  float w = r.b;',
    '  vec2 p = min(a_ij * u_step, u_size - 1.0);',
    '  v_uv = (p + 0.5) / u_size;',
    '  vec3 q = vec3(p, z) - u_pivot;',
    '  float th = u_ang.x * w, ph = u_ang.y * w, ps = u_ang.z * w;',
    '  float c = cos(ph), s = sin(ph);',
    '  q = vec3(q.x, q.y * c - q.z * s, q.y * s + q.z * c);',   // pitch: up lifts what is in front
    '  c = cos(th); s = sin(th);',
    '  q = vec3(q.x * c + q.z * s, q.y, -q.x * s + q.z * c);',  // yaw: right moves what is in front to the right
    '  c = cos(ps); s = sin(ps);',
    '  q = vec3(q.x * c - q.y * s, q.x * s + q.y * c, q.z);',   // roll
    '  vec3 o = q + u_pivot;',
    '  gl_Position = vec4(o.x / u_size.x * 2.0 - 1.0, 1.0 - o.y / u_size.y * 2.0, -o.z / 2000.0, 1.0);',
    '}'].join('\n');
  var FS = [
    '#version 300 es',
    'precision mediump float;',
    'in vec2 v_uv; uniform sampler2D u_tex; out vec4 o;',
    'void main() { vec4 c = texture(u_tex, v_uv); if (c.a < 0.004) discard; o = c; }'].join('\n');   // premultiplied

  function shader(gl, type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  function NouhaRig(canvas, a) {          // a: {meta, rigImg, texSource (img or canvas)}
    var gl = canvas.getContext('webgl2', { antialias: true, premultipliedAlpha: true, alpha: true });
    if (!gl) throw new Error('no webgl2');
    this.gl = gl; this.canvas = canvas; this.meta = a.meta; this.src = a.texSource;
    var p = gl.createProgram();
    gl.attachShader(p, shader(gl, gl.VERTEX_SHADER, VS)); gl.attachShader(p, shader(gl, gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    this.p = p; gl.useProgram(p);
    var m = a.meta, gw = m.grid[0], gh = m.grid[1];
    var ij = new Float32Array(gw * gh * 2), k = 0;
    for (var j = 0; j < gh; j++) for (var i = 0; i < gw; i++) { ij[k++] = i; ij[k++] = j; }
    var idx = new Uint32Array((gw - 1) * (gh - 1) * 6); k = 0;
    for (j = 0; j < gh - 1; j++) for (i = 0; i < gw - 1; i++) {
      var v = j * gw + i;
      idx[k++] = v; idx[k++] = v + 1; idx[k++] = v + gw; idx[k++] = v + 1; idx[k++] = v + gw + 1; idx[k++] = v + gw;
    }
    this.count = idx.length;
    var vao = gl.createVertexArray(); gl.bindVertexArray(vao); this.vao = vao;
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, ij, gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(p, 'a_ij'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    // rig data: exact texels (no filtering)
    this.rigTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.rigTex);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, a.rigImg);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
    // the picture: mipmapped, so it stays sharp and calm when drawn small
    this.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.upload();
    this.u = {};
    ['u_rig', 'u_tex', 'u_size', 'u_step', 'u_z', 'u_pivot', 'u_ang'].forEach(function (n) { this.u[n] = gl.getUniformLocation(p, n); }, this);
    gl.uniform1i(this.u.u_tex, 0); gl.uniform1i(this.u.u_rig, 1);
    gl.uniform2f(this.u.u_size, m.size[0], m.size[1]); gl.uniform1f(this.u.u_step, m.step);
    gl.uniform2f(this.u.u_z, m.z0, m.zs); gl.uniform3f(this.u.u_pivot, m.pivot[0], m.pivot[1], m.pivot[2]);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    this.ang = [0, 0, 0];
  }
  NouhaRig.prototype.upload = function (rect) {   // rect: [x, y, w, h] of the texture source that changed
    var gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);   // so the soft outline filters without a fringe
    if (!rect || !this.uploaded) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, this.src); this.uploaded = true; }
    else gl.texSubImage2D(gl.TEXTURE_2D, 0, rect[0], rect[1], gl.RGBA, gl.UNSIGNED_BYTE, rect[4]);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    this.mip = true;                                 // rebuilt once, at the next render
  };
  NouhaRig.prototype.pose = function (yaw, pitch, roll) {
    var d = Math.PI / 180; this.ang = [yaw * d, pitch * d, (roll || 0) * d];
  };
  NouhaRig.prototype.render = function () {
    var gl = this.gl, c = this.canvas;
    gl.viewport(0, 0, c.width, c.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (this.mip) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.generateMipmap(gl.TEXTURE_2D); this.mip = false; }
    gl.useProgram(this.p); gl.bindVertexArray(this.vao);
    gl.uniform3f(this.u.u_ang, this.ang[0], this.ang[1], this.ang[2]);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0);
  };
  // ---- without WebGL: the same picture in 2D ----
  // The head is a coarse mesh (cells of 48 px) of the same rig points: each point turns in 3D with its depth and head
  // weight, as in the shader, and each cell is drawn as two triangles, each with its own affine map, far ones first.
  // The body (weight 0) is the picture itself, never redrawn moving. Everything is drawn from a copy of the picture
  // already at the canvas's size (a 1:1 blit; an uploaded rect is scaled straight into it), and when only something
  // away from the head changed (her typing hand), only that rect is redrawn.
  function Flat(canvas, a) {
    var x = canvas.getContext('2d');
    if (!x) throw new Error('no 2d canvas');
    var m = a.meta;
    this.canvas = canvas; this.x = x; this.meta = m; this.flat = true; this.dirty = true; this.ang = [0, 0, 0]; this.dmg = [];
    var s = document.createElement('canvas'); s.width = m.size[0]; s.height = m.size[1];
    this.sx = s.getContext('2d'); this.sx.drawImage(a.texSource, 0, 0); this.src = s;
    var K = 8, st = m.step * K, gw = m.grid[0], gh = m.grid[1];
    var rc = document.createElement('canvas'); rc.width = gw; rc.height = gh;
    var rx = rc.getContext('2d', { willReadFrequently: true }); rx.drawImage(a.rigImg, 0, 0);
    var px = rx.getImageData(0, 0, gw, gh).data;
    var nx = Math.floor((gw - 1) / K), ny = Math.floor((gh - 1) / K), V = [];
    for (var j = 0; j <= ny; j++) for (var i = 0; i <= nx; i++) {
      var o = ((j * K) * gw + i * K) * 4;
      V.push({ x: i * st, y: j * st, z: m.z0 + (px[o] * 256 + px[o + 1]) * m.zs, w: px[o + 2] / 255, X: 0, Y: 0, Z: 0 });
    }
    this.move = []; this.tris = []; this.V = V;
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      var q = [V[j * (nx + 1) + i], V[j * (nx + 1) + i + 1], V[(j + 1) * (nx + 1) + i], V[(j + 1) * (nx + 1) + i + 1]];
      if (Math.max(q[0].w, q[1].w, q[2].w, q[3].w) <= 0.002) continue;
      this.move.push([q[0].x, q[0].y, st]);
      this.hb = this.hb || [1e9, 1e9, -1e9, -1e9];         // the head's box (base pixels)
      this.hb[0] = Math.min(this.hb[0], q[0].x); this.hb[1] = Math.min(this.hb[1], q[0].y);
      this.hb[2] = Math.max(this.hb[2], q[0].x + st); this.hb[3] = Math.max(this.hb[3], q[0].y + st);
      this.tris.push({ v: [q[0], q[1], q[2]], z: 0 }, { v: [q[1], q[3], q[2]], z: 0 });
    }
  }
  Flat.prototype.upload = function (r) {
    if (r) {
      this.sx.clearRect(r[0], r[1], r[2], r[3]); this.sx.drawImage(r[4], r[0], r[1]);
      if (this.sc) {                               // (its edges match the picture under them: drawn over, no seam)
        var kx = this.sc.width / this.meta.size[0], ky = this.sc.height / this.meta.size[1];
        this.scx.drawImage(r[4], 0, 0, r[2], r[3], r[0] * kx, r[1] * ky, r[2] * kx, r[3] * ky);
      }
      var h = this.hb, near = !h || (r[0] < h[2] + 60 && r[0] + r[2] > h[0] - 60 && r[1] < h[3] + 60 && r[1] + r[3] > h[1] - 60);
      if (near || this.dirty) this.dirty = true; else this.dmg.push(r);
    } else this.dirty = true;
  };
  Flat.prototype.box = function (r) {              // a rect of base pixels -> the canvas pixels it covers, 1 more around
    var kx = this.sc.width / this.meta.size[0], ky = this.sc.height / this.meta.size[1];
    var x0 = Math.max(0, Math.floor(r[0] * kx) - 1), y0 = Math.max(0, Math.floor(r[1] * ky) - 1);
    var x1 = Math.min(this.sc.width, Math.ceil((r[0] + r[2]) * kx) + 1), y1 = Math.min(this.sc.height, Math.ceil((r[1] + r[3]) * ky) + 1);
    return [x0, y0, x1 - x0, y1 - y0, kx, ky];
  };
  Flat.prototype.rescale = function (r) {          // the picture, at the canvas's size (all of it, or one rect)
    var c = this.canvas, sc = this.sc;
    if (!r) {
      if (!sc) sc = this.sc = document.createElement('canvas');
      sc.width = c.width; sc.height = c.height; this.scx = sc.getContext('2d');
      this.scx.imageSmoothingEnabled = true; this.scx.imageSmoothingQuality = 'high';
      r = [0, 0, this.meta.size[0], this.meta.size[1]];
    }
    var b = this.box(r), x = this.scx;
    x.clearRect(b[0], b[1], b[2], b[3]);
    x.drawImage(this.src, b[0] / b[4], b[1] / b[5], b[2] / b[4], b[3] / b[5], b[0], b[1], b[2], b[3]);
  };
  Flat.prototype.pose = function (yaw, pitch, roll) {
    var d = Math.PI / 180, n = [yaw * d, pitch * d, (roll || 0) * d], o = this.ang;
    // (a change under ~0.02 degree is not drawn: it would move her face by a tenth of a pixel)
    if (Math.abs(n[0] - o[0]) + Math.abs(n[1] - o[1]) + Math.abs(n[2] - o[2]) > 3.5e-4) { this.ang = n; this.dirty = true; }
  };
  Flat.prototype.place = function () {             // every head point, turned as the shader does
    var pv = this.meta.pivot, A = this.ang, V = this.V;
    for (var i = 0; i < V.length; i++) {
      var v = V[i], w = v.w;
      if (w <= 0.002) { v.X = v.x; v.Y = v.y; v.Z = v.z; continue; }
      var qx = v.x - pv[0], qy = v.y - pv[1], qz = v.z - pv[2], c, s, t;
      c = Math.cos(A[1] * w); s = Math.sin(A[1] * w); t = qy * c - qz * s; qz = qy * s + qz * c; qy = t;
      c = Math.cos(A[0] * w); s = Math.sin(A[0] * w); t = qx * c + qz * s; qz = -qx * s + qz * c; qx = t;
      c = Math.cos(A[2] * w); s = Math.sin(A[2] * w); t = qx * c - qy * s; qy = qx * s + qy * c; qx = t;
      v.X = qx + pv[0]; v.Y = qy + pv[1]; v.Z = qz + pv[2];
    }
  };
  function affine(s0, s1, s2) {                    // the map taking each point (x, y) to where it went (X, Y)
    var ax = s1.x - s0.x, ay = s1.y - s0.y, bx = s2.x - s0.x, by = s2.y - s0.y, den = ax * by - bx * ay;
    var ux = s1.X - s0.X, uy = s1.Y - s0.Y, vx = s2.X - s0.X, vy = s2.Y - s0.Y;
    var a = (ux * by - vx * ay) / den, c = (vx * ax - ux * bx) / den, b = (uy * by - vy * ay) / den, d = (vy * ax - uy * bx) / den;
    return [a, b, c, d, s0.X - a * s0.x - c * s0.y, s0.Y - b * s0.x - d * s0.y];
  }
  Flat.prototype.render = function () {
    var c = this.canvas, x = this.x, i, q, b;
    if (!this.sc || this.sc.width !== c.width || this.sc.height !== c.height) { this.rescale(); this.dirty = true; }
    var sc = this.sc;
    if (!this.dirty) {                             // only rects away from the head changed: just those
      x.setTransform(1, 0, 0, 1, 0, 0);
      for (i = 0; i < this.dmg.length; i++) { b = this.box(this.dmg[i]); x.clearRect(b[0], b[1], b[2], b[3]); x.drawImage(sc, b[0], b[1], b[2], b[3], b[0], b[1], b[2], b[3]); }
      this.dmg.length = 0; return;
    }
    this.dirty = false; this.dmg.length = 0;
    var kx = c.width / this.meta.size[0], ky = c.height / this.meta.size[1], e = 1.4 * 1.6;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'low';
    x.drawImage(sc, 0, 0);
    if (Math.abs(this.ang[0]) + Math.abs(this.ang[1]) + Math.abs(this.ang[2]) < 1e-4) return;
    // the head's place, emptied; then the head, triangle by triangle, far ones first, each a little larger (no seam)
    x.globalCompositeOperation = 'destination-out'; x.beginPath();
    for (i = 0; i < this.move.length; i++) { q = this.move[i]; x.rect(q[0] * kx, q[1] * ky, q[2] * kx, q[2] * ky); }
    x.fill(); x.globalCompositeOperation = 'source-over';
    this.place();
    var T = this.tris;
    for (i = 0; i < T.length; i++) T[i].z = T[i].v[0].Z + T[i].v[1].Z + T[i].v[2].Z;
    T.sort(function (a, b) { return a.z - b.z; });
    for (i = 0; i < T.length; i++) {
      var t = T[i].v, M = affine(t[0], t[1], t[2]);
      var cx = (t[0].x + t[1].x + t[2].x) / 3, cy = (t[0].y + t[1].y + t[2].y) / 3;
      // the same map, in canvas pixels on both sides (the copy is at the canvas's size)
      x.setTransform(M[0], M[1] * ky / kx, M[2] * kx / ky, M[3], M[4] * kx, M[5] * ky);
      x.save(); x.beginPath();
      for (var k = 0; k < 3; k++) {
        var dx = (t[k].x - cx) * kx, dy = (t[k].y - cy) * ky, l = Math.sqrt(dx * dx + dy * dy) || 1;
        x[k ? 'lineTo' : 'moveTo'](t[k].x * kx + dx / l * e, t[k].y * ky + dy / l * e);
      }
      x.closePath(); x.clip();
      var bx = Math.floor(Math.min(t[0].x, t[1].x, t[2].x) * kx) - 3, by = Math.floor(Math.min(t[0].y, t[1].y, t[2].y) * ky) - 3;
      var bw = Math.ceil(Math.max(t[0].x, t[1].x, t[2].x) * kx) + 3 - bx, bh = Math.ceil(Math.max(t[0].y, t[1].y, t[2].y) * ky) + 3 - by;
      if (bx < 0) { bw += bx; bx = 0; } if (by < 0) { bh += by; by = 0; }
      bw = Math.min(bw, sc.width - bx); bh = Math.min(bh, sc.height - by);
      if (bw > 0 && bh > 0) x.drawImage(sc, bx, by, bw, bh, bx, by, bw, bh);
      x.restore();
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
  };
  NouhaRig.flat = function (canvas, a) { return new Flat(canvas, a); };
  window.NouhaRig = NouhaRig;
})();
