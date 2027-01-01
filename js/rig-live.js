/* She lives: the hero portrait and the guide beside "What I do", both drawn by the 2D rig (js/rig.js).

   - The guide follows your focus in "What I do": a click on one of the four roles' titles (only those) and she
     looks at the title you clicked, then at you, then back at that title, following it as the page scrolls; with
     no click, at the open role's title. She does not stare at it: she reads it a few seconds (2.6-4.2 s), looks up
     at you a moment (0.9-1.4 s), as if she saw you reading too, goes back to it, and so on.

   - As a person does: her eyes get to the cursor first, her head follows smoothly, turning toward it (up to ~8
     degrees) and nodding with it up or down (6 up, 9 down), with hardly any tilt; it breathes a little.
     Her eyes follow the cursor, at the speed of real eyes. (One picture holds no side of her face, so a real turn
     would only stretch it.)
   - The irises are real layers moving inside each eye, cut by that eye's outline measured on the picture (the white,
     up to the lids' lines: tools/build_rig_face.py), so they slide under the lids and never leave a strip of white
     beside them; they can look anywhere, at any cursor speed: nothing here is a video frame.
   - Every face change walks through many small LivePortrait steps of the picture itself (img/rig/rig.json "paths":
     the lids, her soft smile), eased in and out, so nothing jumps.
   - Her eyebrows glide whatever moves them (the smile, the lids: in between the steps of each), and
     move logically: both a little up when she looks up, a little down when she looks down at the MacBook, and not
     at all when she blinks (a soft warp of the face around each brow, js warpBrows, from each state's brow height
     measured on its pixels; the eyes and the hijab never move).
   - She blinks every few seconds, sometimes twice, sometimes after a big look away: ~75 ms to shut, ~180 ms to
     open, both eased in and out, through the lid path's 5% steps. Looking down, her upper lids glide down with her eyes.
   - Her soft smile, copied from a picture of her smiling (tools/rig_lp.py SOFT_REF; lips closed, the corners up,
     her head tilting a little): her hello when the page opens (held while "Hi" shows), and again when the cursor
     comes onto her or on a click or Enter. Once: it eases in, stays a moment (she still blinks), and eases back,
     even if the cursor stays on her. Asked again while she smiles, nothing restarts: it plays to its end.
   - She follows the cursor only around her: too far left, right, up or down (toward the screen's edges; on the right
     less far: under half the way), or up-right or down-right of her (a right turn with a nod stretched her face), it
     does not count. Toward the right her head turns 3 degrees at most (more widened her near cheek); her eyes do
     the rest. When it goes there she waits a moment where she was looking, looks at you, then goes back to work; with
     no cursor for a while (2.5 s) she goes back to work too: eyes down to the MacBook's screen, her face a little
     toward you, and types with her visible hand (the picture itself, warped: js Hands); every 6-13 s she looks up at
     you for a moment.
   - No WebGL 2 (switched off, or a crashed graphics driver): drawn flat in 2D, the face still lives, the head is still.
   - Reduced motion, or an error: the still picture stays.
   Dev-only URL params: ?pose=<yaw>,<pitch>[,<roll>] and ?state=<name>&gx=<px>&gy=<px> freeze one look;
   ?head=0 keeps the head still (no tilt); ?debug exposes window.__rig. */
(function () {
  var box = document.getElementById('portrait');
  var canvas = document.getElementById('portraitCanvas');
  var bubble = document.getElementById('bubble');
  if (!box) return;
  var qs = new URLSearchParams(location.search);
  var FROZEN = qs.has('pose') || qs.has('state');
  var STILL = qs.get('head') === '0';
  var WORK_POSE = [1.5, -4.5, 1.2];                    // head at work: yaw, pitch (down), roll, degrees
  var RIGHT_YAW = 3;                                    // how far her head turns toward the right of the screen                  // ?head=0: the head never tilts, only the eyes follow
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- speech bubble ----
  var MSG = {
    en: ["Hi, I'm Nouha", 'Share your need with me.', 'I can make it happen.'],
    fr: ["Salut, moi c'est Nouha", 'Partagez votre besoin avec moi.', 'I can make it happen.']
  };
  var spoke = false;
  // Her messages, each in its own bubble, one under another; they stay. Told once: when the cursor first comes onto
  // her, on a click or Enter, or by themselves where there is no hover (phones).
  if (bubble) { bubble.className = 'says'; bubble.textContent = ''; }
  function lines() { return MSG[document.documentElement.lang === 'fr' ? 'fr' : 'en']; }
  function say() {
    if (!bubble || spoke) return;
    spoke = true;
    var i = 0;
    (function next() {
      if (i >= lines().length) return;
      var k = i++, el = document.createElement('div'), n = 0;
      el.className = 'bubble'; bubble.appendChild(el);
      if (reduce || FROZEN) { el.textContent = lines()[k]; el.classList.add('show'); next(); return; }
      void el.offsetWidth; el.classList.add('show');
      var typing = setInterval(function () {
        var chars = Array.from(lines()[k]);
        el.textContent = chars.slice(0, ++n).join('');
        if (n >= chars.length) { clearInterval(typing); el.dataset.done = '1'; setTimeout(next, 450); }
      }, 38);
    })();
  }
  // EN / FR: what she has already said changes language too
  new MutationObserver(function () {
    if (bubble) Array.prototype.forEach.call(bubble.children, function (el, k) { if (el.dataset.done || reduce) el.textContent = lines()[k]; });
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  var hero = null;
  function poke() {
    say();
    if (hero) hero.smileOnce(performance.now());
  }
  box.addEventListener('click', poke);
  box.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poke(); } });
  setTimeout(function () { if (!matchMedia('(hover: hover)').matches) say(); if (hero) hero.smileOnce(performance.now(), SOFT_HELLO); else greetSoon = true; }, 700);
  var greetSoon = false;
  box.addEventListener('pointerenter', function (e) { if (!hero && e.pointerType === 'mouse') say(); });   // the still picture
  if (reduce || !canvas || !window.NouhaRig) return;

  // ---- assets (shared by the hero and the guide); V changes with every rebuild of img/rig, so no browser mixes
  // a new page with old files ----
  var V = '?v=20261230e';
  function img(src) {
    return new Promise(function (ok, no) { var i = new Image(); i.decoding = 'async'; i.onload = function () { ok(i); }; i.onerror = no; i.src = src; });
  }
  var assets = Promise.all([
    fetch('img/rig/rig.json' + V).then(function (r) { return r.json(); }),
    img('img/rig/base.webp' + V), img('img/rig/rig.png' + V), img('img/rig/face.webp' + V),
    img('img/rig/hands_mask.png' + V).catch(function () { return null; }),
    img('img/rig/brows.png' + V).catch(function () { return null; })
  ]).then(function (a) { return { meta: a[0], base: a[1], rigImg: a[2], atlas: a[3], handsMask: a[4], brows: a[5] }; });

  // ---- her soft smile (path 'soft', tools/rig_lp.py): its amount eases toward on or off with a critically damped
  // spring (in ~0.8 s, out ~1 s, never a jump); held, she blinks on the path 'softlid' (the smile, eyes shutting) ----
  var SOFT_IN = 5, SOFT_OUT = 4, SOFT_HOLD = 1900, SOFT_HELLO = 3000, SOFT_ROLL = 2, SOFT_NOD = -1;   // (in ~1 s, held to 1.9 s, out ~1.2 s)
  // a blink: shuts in ~75 ms, stays shut ~15 ms, opens in ~180 ms, both eased in and out (the opening leaves the shut
  // eye gently and settles gently where the lids were: open, or lowered toward the MacBook)
  var BLINK_CLOSE = 75, BLINK_HOLD = 15, BLINK_OPEN = 180;
  var LID_DOWN = 0.3;                                   // looking down, the lids come down to 70% open
  function ease(u) { return 0.5 - 0.5 * Math.cos(Math.PI * u); }   // in and out, never faster than 1.6x the mean
  function spring(o, k, target, w, dt) {        // critically damped, exact step: stable at any frame rate
    var d = o[k] - target, v = o[k + 'v'] || 0, e = Math.exp(-w * dt), c = v + w * d;
    o[k] = target + (d + c * dt) * e;
    o[k + 'v'] = (v - w * c * dt) * e;
  }
  function soft(v, lim) { return lim * Math.tanh(v / lim); }
  function mix(a, b, t) { return a + (b - a) * t; }

  // ---- her typing hand (tools/build_rig_hands.py): the picture itself, warped in the hand box. Each pixel moves by
  // a blend of what the hand and its index, middle and ring fingers do, weighted by how much it belongs to each (soft
  // weights: the skin moves whole, the shadow and palm rest beside it stretch a little; no seam, nothing uncovered,
  // and at rest it is the picture). The cuff and the screen stay in front, unwarped.
  // She types in bursts: a finger lifts (~70 ms), strikes its key (~50 ms) and settles; between bursts the hand
  // moves a little to other keys, and dips a hair at each strike. ----
  var AMP = { index: 6, middle: 4, ring: 2 };          // how high each fingertip lifts (px of the picture)
  function lift(t, amp) {
    if (t < 0 || t >= 180) return 0;
    var u;
    if (t < 70) { u = t / 70; return amp * (1 - (1 - u) * (1 - u)); }
    if (t < 120) { u = (t - 70) / 50; return amp - 1.25 * amp * u * u; }
    u = (t - 120) / 60; return -0.25 * amp * (1 - u) * (1 - u);
  }
  function Hands(A) {
    var H = A.meta.hands, b = H.box, w = b[2], h = b[3], n = w * h;
    this.H = H; this.b = b; this.f = {}; this.hx = this.hy = this.hr = this.tx = this.ty = this.tr = 0;
    this.next = 0; this.burst = 0; this.drawn = false; this.lastF = '';
    this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h; this.x = this.cv.getContext('2d');
    var t = document.createElement('canvas'); t.width = w; t.height = h * 2;
    var tx = t.getContext('2d', { willReadFrequently: true });
    tx.drawImage(A.base, b[0], b[1], w, h, 0, 0, w, h);
    var base = tx.getImageData(0, 0, w, h).data;
    tx.clearRect(0, 0, w, h * 2); tx.drawImage(A.handsMask, 0, 0);
    var mk = tx.getImageData(0, 0, w, h * 2).data, off = n * 4;
    this.src = new Uint8ClampedArray(base); this.img = this.x.createImageData(w, h); this.img.data.set(base);
    // under the screen (in front, unwarped) the warp reads the picture just left of its edge, never the screen
    for (var y = 0; y < h; y++) {
      for (var x0 = 1; x0 < w && mk[off + (y * w + x0) * 4 + 2] === 0; x0++) {}      // where its soft edge starts
      for (var x1 = x0; x1 < w && mk[off + (y * w + x1) * 4 + 2] < 255; x1++) {}     // where it covers all
      for (var xx = x1; xx < w; xx++) for (var ch = 0; ch < 4; ch++) this.src[(y * w + xx) * 4 + ch] = base[(y * w + x0 - 1) * 4 + ch];
    }
    // the weights (hand, index, middle, ring) and the pixels they move
    this.W = { hand: new Float32Array(n), index: new Float32Array(n), middle: new Float32Array(n), ring: new Float32Array(n) };
    // and how each moves: where every weight is 0 or 1 (most of the skin) the motion is one exact affine map
    // (kind 1 the hand alone, 2-4 the hand with its index, middle or ring); elsewhere (kind 0) it is solved
    var act = [], kind = [];
    for (var i = 0; i < n; i++) {
      var a = mk[i * 4], c = mk[i * 4 + 1], d = mk[i * 4 + 2], e = mk[off + i * 4];
      this.W.hand[i] = a / 255; this.W.index[i] = c / 255; this.W.middle[i] = d / 255; this.W.ring[i] = e / 255;
      if (!(a || c || d || e)) continue;
      act.push(i);
      var full = function (v) { return v === 0 || v === 255; };
      var k = 0;
      if (a === 255 && full(c) && full(d) && full(e) && (c + d + e) <= 255) k = c ? 2 : d ? 3 : e ? 4 : 1;
      kind.push(k);
    }
    this.act = new Int32Array(act); this.kind = new Uint8Array(kind);
    function layer(ch) {                                // the cuff or the screen: the picture, in front
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var cx = c.getContext('2d'), dd = cx.createImageData(w, h), o = dd.data;
      for (var i = 0; i < n * 4; i += 4) {
        o[i] = base[i]; o[i + 1] = base[i + 1]; o[i + 2] = base[i + 2]; o[i + 3] = base[i + 3] * mk[off + i + ch] / 255;
      }
      cx.putImageData(dd, 0, 0); return c;
    }
    this.sleeve = layer(1); this.lid = layer(2);
    this.rest = document.createElement('canvas'); this.rest.width = w; this.rest.height = h;
    this.rest.getContext('2d').drawImage(A.base, b[0], b[1], w, h, 0, 0, w, h);
    for (var k in AMP) this.f[k] = { at: -1e9, a: 0 };
  }
  Hands.prototype.update = function (now, dt, on) {   // -> the canvas to upload, or null (nothing changed)
    if (on && now >= this.next) {
      if (this.burst <= 0) {                           // a new word: the hand goes a little elsewhere on the keys
        this.burst = 5 + Math.floor(Math.random() * 10);
        this.tx = (Math.random() * 2 - 1) * 2.5; this.ty = (Math.random() * 2 - 1) * 1.2; this.tr = (Math.random() * 2 - 1) * 0.8;
      }
      var r = Math.random(), n = r < 0.45 ? 'index' : r < 0.8 ? 'middle' : 'ring';
      if (n === this.lastF && Math.random() < 0.6) n = n === 'index' ? 'middle' : 'index';
      this.f[n].at = now; this.lastF = n; this.burst--;
      this.next = now + (this.burst > 0 ? 110 + Math.random() * 130 : 400 + Math.random() * 900);
    }
    if (!on) { this.tx = this.ty = this.tr = 0; this.burst = 0; }
    var strike = 0, busy = false;
    for (n in this.f) {
      var F = this.f[n]; F.a = lift(now - F.at, AMP[n]);
      if (F.a < 0) strike -= F.a;
      if (F.a !== 0) busy = true;
    }
    spring(this, 'hx', this.tx, 7, dt); spring(this, 'hy', this.ty + strike * 0.15, 12, dt); spring(this, 'hr', this.tr, 7, dt);
    busy = busy || Math.abs(this.hx) + Math.abs(this.hy) + Math.abs(this.hr) > 0.02;
    if (!busy) { if (!this.drawn) return null; this.drawn = false; return this.rest; }
    this.compose(); this.drawn = true; return this.cv;
  };
  Hands.prototype.compose = function () {
    var b = this.b, H = this.H, w = b[2], h = b[3];
    // each motion as a displacement d(q) = M (q, 1): the hand turns about the wrist and drifts; a finger lifts
    var r = this.hr * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), wx = H.wrist[0] - b[0], wy = H.wrist[1] - b[1];
    var Ls = [[this.W.hand, c - 1, -s, -(c - 1) * wx + s * wy + this.hx, s, c - 1, -s * wx - (c - 1) * wy + this.hy]];
    ['index', 'middle', 'ring'].forEach(function (n) {
      var F = H.fingers[n], a = this.f[n].a;
      if (!a) return;
      var dx = F.tip[0] - F.knuckle[0], dy = F.tip[1] - F.knuckle[1], len = Math.sqrt(dx * dx + dy * dy);
      var kx = F.knuckle[0] + 0.2 * dx - b[0], ky = F.knuckle[1] + 0.2 * dy - b[1];   // it bends a fifth past the knuckle
      dx /= len; dy /= len; len *= 0.8;
      // a lift: the finger tips up (more toward the tip) and looks a hair shorter
      var k = 0.05 * a / AMP[n], vx = -dx * k, vy = -a / len - dy * k;
      var m00 = vx * dx, m01 = vx * dy, m10 = vy * dx, m11 = vy * dy;
      Ls.push([this.W[n], m00, m01, -(m00 * kx + m01 * ky), m10, m11, -(m10 * kx + m11 * ky)]);
    }, this);
    // (flat typed arrays: this runs on ~30k pixels a frame)
    var nl = Ls.length, Wt = [], C = new Float64Array(nl * 6), L, l, m;
    for (L = 0; L < nl; L++) { Wt.push(Ls[L][0]); for (m = 0; m < 6; m++) C[L * 6 + m] = Ls[L][m + 1]; }
    // each pixel p shows the picture at s, where s + d(s) = p: for the kinds of one exact map, s is its inverse at p
    var IV = new Float64Array(30);
    ['', 'index', 'middle', 'ring'].forEach(function (n, kd) {
      var a = 1 + C[0], bb = C[1], ex = C[2], cc = C[3], dd = 1 + C[4], ey = C[5];
      for (var L = 1; L < nl; L++) if (Wt[L] === this.W[n]) { a += C[L * 6]; bb += C[L * 6 + 1]; ex += C[L * 6 + 2]; cc += C[L * 6 + 3]; dd += C[L * 6 + 4]; ey += C[L * 6 + 5]; }
      var det = a * dd - bb * cc, o6 = (kd + 1) * 6;
      IV[o6] = dd / det; IV[o6 + 1] = -bb / det; IV[o6 + 2] = -cc / det; IV[o6 + 3] = a / det; IV[o6 + 4] = ex; IV[o6 + 5] = ey;
    }, this);
    // elsewhere s = p - d(s), repeated till it holds
    var act = this.act, kind = this.kind, src = this.src, o = this.img.data, j, i, q, wt, c6, sx, sy, ex, ey;
    for (j = 0; j < act.length; j++) {
      i = act[j];
      var px = i % w, py = (i - px) / w, kd = kind[j];
      if (kd) {
        var k6 = kd * 6, rx = px - IV[k6 + 4], ry = py - IV[k6 + 5];
        sx = IV[k6] * rx + IV[k6 + 1] * ry; sy = IV[k6 + 2] * rx + IV[k6 + 3] * ry;
      } else {
        ex = 0; ey = 0;
        for (L = 0; L < nl; L++) { wt = Wt[L][i]; if (wt) { c6 = L * 6; ex += wt * (C[c6] * px + C[c6 + 1] * py + C[c6 + 2]); ey += wt * (C[c6 + 3] * px + C[c6 + 4] * py + C[c6 + 5]); } }
        sx = px - ex; sy = py - ey;
        for (var it = 0; it < 5 && ex * ex + ey * ey > 0.0025; it++) {
          var ix = (sx + 0.5) | 0, iy = (sy + 0.5) | 0;
          ix = ix < 0 ? 0 : ix >= w ? w - 1 : ix; iy = iy < 0 ? 0 : iy >= h ? h - 1 : iy; q = iy * w + ix;
          ex = 0; ey = 0;
          for (L = 0; L < nl; L++) { wt = Wt[L][q]; if (wt) { c6 = L * 6; ex += wt * (C[c6] * sx + C[c6 + 1] * sy + C[c6 + 2]); ey += wt * (C[c6 + 3] * sx + C[c6 + 4] * sy + C[c6 + 5]); } }
          var nx = px - ex, ny = py - ey, ch = (nx - sx) * (nx - sx) + (ny - sy) * (ny - sy);
          sx = nx; sy = ny;
          if (ch < 0.0025) break;
        }
      }
      if (sx < 0) sx = 0; else if (sx > w - 1.001) sx = w - 1.001;
      if (sy < 0) sy = 0; else if (sy > h - 1.001) sy = h - 1.001;
      var x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0, p0 = (y0 * w + x0) * 4, p1 = p0 + w * 4;
      var a00 = (1 - fx) * (1 - fy), a10 = fx * (1 - fy), a01 = (1 - fx) * fy, a11 = fx * fy, oi = i * 4;
      o[oi] = a00 * src[p0] + a10 * src[p0 + 4] + a01 * src[p1] + a11 * src[p1 + 4];
      o[oi + 1] = a00 * src[p0 + 1] + a10 * src[p0 + 5] + a01 * src[p1 + 1] + a11 * src[p1 + 5];
      o[oi + 2] = a00 * src[p0 + 2] + a10 * src[p0 + 6] + a01 * src[p1 + 2] + a11 * src[p1 + 6];
      o[oi + 3] = a00 * src[p0 + 3] + a10 * src[p0 + 7] + a01 * src[p1 + 3] + a11 * src[p1 + 7];
    }
    var x = this.x;
    x.putImageData(this.img, 0, 0); x.drawImage(this.sleeve, 0, 0); x.drawImage(this.lid, 0, 0);
  };

  // ---- one living portrait ----
  function Character(cv, A, typist) {
    var m = A.meta, F = m.face;
    this.A = A; this.cv = cv;
    var full = document.createElement('canvas'); full.width = m.size[0]; full.height = m.size[1];
    full.getContext('2d').drawImage(A.base, 0, 0);
    this.fc = document.createElement('canvas'); this.fc.width = F.box[2]; this.fc.height = F.box[3];
    this.fx = this.fc.getContext('2d', { willReadFrequently: true });
    if (A.brows && F.brows) { try { this.BR = browWeights(A.brows, F.box[2], F.box[3]); } catch (err) { this.BR = null; } }
    this.brow = [0, 0];
    var opts = { meta: m, rigImg: A.rigImg, texSource: full };
    try { this.rig = new NouhaRig(cv, opts); }
    catch (err) { this.rig = NouhaRig.flat(cv, opts); }   // no WebGL here: flat, the face still lives
    // how far the irises can go (base pixels): sideways, to the end of the white on that side (the eye with less
    // room decides), the iris tucking 1 px under the corner; up and down, a share of the iris
    var room = F.states.open.eyes.map(function (e, i) {
      var xs = e.poly.map(function (p) { return p[0]; }), c = F.irises[i].c[0], r = F.irises[i].r;
      return [c - Math.min.apply(null, xs) - r, Math.max.apply(null, xs) - c - r];
    });
    var r0i = F.irises[0].r, TUCK = 1;
    this.reach = [{ xl: Math.max(4, Math.min(room[0][0], room[1][0]) + TUCK), xr: Math.max(4, Math.min(room[0][1], room[1][1]) + TUCK),
                    up: r0i * 0.42, down: r0i * 0.5 }];
    this.h = { yaw: 0, pitch: 0, roll: 0 };          // head, degrees
    this.e = { x: 0, y: 0 };                          // gaze offset, -1..1 of the reach
    this.g = { yaw: 0, pitch: 0 };                    // where she wants to look (degrees from her face)
    this.shown = ''; this.blinkAt = -1; this.nextBlink = 1800 + Math.random() * 2500; this.lid = 0; this.lidK = 0;
    this.sm = 0; this.softUntil = 0;                 // the soft smile: its amount, and until when it is asked
    this.lastG = { yaw: 0, pitch: 0 }; this.lastBigTurn = 0;
    this.workOn = false; this.work = 0; this.glance = 0; this.nextGlance = 0;
    this.hands = null;
    if (typist && m.hands && A.handsMask) { try { this.hands = new Hands(A); } catch (err) { this.hands = null; } }
  }
  Character.prototype.face = function () {          // face point on the page (CSS px) and the portrait height
    var r = this.cv.getBoundingClientRect(), m = this.A.meta;
    return { x: r.left + r.width * m.face.nose[0] / m.size[0], y: r.top + r.height * (m.face.nose[1] - 0.12 * m.face.w) / m.size[1], h: r.height };
  };
  Character.prototype.lookAtPoint = function (x, y) {
    var f = this.face(), D = f.h * 0.95;
    this.g.yaw = Math.atan2(x - f.x, D) * 180 / Math.PI;
    this.g.pitch = Math.atan2(f.y - y, D) * 180 / Math.PI;
  };
  Character.prototype.lookDir = function (deg, amount) {   // 0 right, 90 down (page angles)
    var a = deg * Math.PI / 180;
    this.g.yaw = Math.cos(a) * amount; this.g.pitch = -Math.sin(a) * amount;
  };
  // her soft smile, once: asked again while it plays, nothing changes; it plays to its end
  Character.prototype.smileOnce = function (now, hold) {
    if (now < this.softUntil || this.sm > 0.02) return;
    this.softUntil = now + (hold || SOFT_HOLD);
  };
  Character.prototype.blink = function (now) { if (this.blinkAt < 0) { this.blinkAt = now; this.blinkFrom = this.lid; this.sawClosed = false; } };
  Character.prototype.lidStep = function (f) {          // how shut (0..1) -> step on the lid path
    var P = (this.A.meta.face.paths || {}).lid;
    return P ? Math.round(Math.max(0, Math.min(1, f)) * (P.length - 1)) : 0;
  };
  Character.prototype.step = function (path, k) {       // state name at step k of a path
    var P = (this.A.meta.face.paths || {})[path];
    return P ? P[Math.max(0, Math.min(P.length - 1, Math.round(k)))] : 'open';
  };
  // ---- her eyebrows (tools/build_rig_brows.py): a soft weight around each brow; the page lifts or lowers each by any
  // fraction of a pixel, by warping the face up and down there (the forehead above takes it up, the eye never moves).
  // Each state already holds its brows somewhere (face.brows); the warp is the rest of the way to where they should
  // be: in between a path's steps (so they glide), and for the lids a plain, even motion. ----
  function browWeights(im, w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    var d = x.getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = 0, y1 = 0, i, X, Y;
    for (Y = 0; Y < h; Y++) for (X = 0; X < w; X++) {
      i = (Y * w + X) * 4;
      if (d[i] > 1 || d[i + 1] > 1) { if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
    }
    y0 = Math.max(0, y0 - 6); y1 = Math.min(h - 1, y1 + 6);      // room to read the rows a lift brings in
    var bw = x1 - x0 + 1, bh = y1 - y0 + 1, wl = new Float32Array(bw * bh), wr = new Float32Array(bw * bh), act = [];
    for (Y = 0; Y < bh; Y++) for (X = 0; X < bw; X++) {
      i = ((Y + y0) * w + X + x0) * 4; var k = Y * bw + X;
      wl[k] = d[i] / 255; wr[k] = d[i + 1] / 255;
      if (d[i] > 1 || d[i + 1] > 1) act.push(k);
    }
    return { box: [x0, y0, bw, bh], wl: wl, wr: wr, act: new Int32Array(act) };
  }
  Character.prototype.warpBrows = function (dl, dr, key) {   // + = up, px of the picture
    var B = this.BR, b = B.box, w = b[2], h = b[3], x = this.fx;
    if (B.key !== key) {                              // (the eyes never move here: kept while only they change)
      var s = x.getImageData(b[0], b[1], w, h).data;
      if (!B.cv) { B.cv = document.createElement('canvas'); B.cv.width = w; B.cv.height = h; B.cx = B.cv.getContext('2d', { willReadFrequently: true }); B.out = B.cx.createImageData(w, h); }   // (on the CPU, as the face canvas)
      var o = B.out.data, wl = B.wl, wr = B.wr, act = B.act;
      for (var j = 0; j < act.length; j++) {
        var i = act[j], px = i % w, py = (i - px) / w;
        // a pixel shows the picture from below it, as far as its weight lifts there (s + d(s) = p, solved by repeating)
        var u = wl[i] * dl + wr[i] * dr, sy = py + u;
        for (var it = 0; it < 3; it++) {
          var q = Math.round(sy); q = q < 0 ? 0 : q >= h ? h - 1 : q;
          var ny = py + wl[q * w + px] * dl + wr[q * w + px] * dr;
          if (Math.abs(ny - sy) < 0.02) { sy = ny; break; }
          sy = ny;
        }
        if (sy < 0) sy = 0; else if (sy > h - 1.001) sy = h - 1.001;
        var y0 = sy | 0, f = sy - y0, a = ((y0 * w) + px) * 4, c = a + w * 4, oi = i * 4;
        o[oi] = s[a] + (s[c] - s[a]) * f; o[oi + 1] = s[a + 1] + (s[c + 1] - s[a + 1]) * f;
        o[oi + 2] = s[a + 2] + (s[c + 2] - s[a + 2]) * f; o[oi + 3] = 255;
      }
      B.cx.putImageData(B.out, 0, 0); B.key = key;     // only the brow pixels are set; the rest stays clear
    }
    x.drawImage(B.cv, b[0], b[1]);
  };
  // where the brows should be: along a path, in between its steps; while the eyes close (a blink, the lids lowered,
  // a blink over the smile) they stay still: only where she looks moves them, a little up looking up, a little down
  // looking down (both brows alike)
  Character.prototype.browsFor = function (path, k) {
    var F = this.A.meta.face, P = F.paths[path], BW = F.brows, n0 = Math.floor(k), n1 = Math.min(P.length - 1, n0 + 1), f = k - n0;
    var here = BW[P[Math.max(0, Math.min(P.length - 1, Math.round(k)))]] || [0, 0];
    var look = this.e.y > 0 ? 2 * this.e.y : 0.9 * this.e.y, want;
    if (path === 'lid') want = [look, look];
    else if (path === 'softlid') { var p0 = BW[P[0]] || [0, 0]; want = [p0[0] + look, p0[1] + look]; }   // the smile's own
    else {
      var a = BW[P[n0]] || [0, 0], c = BW[P[n1]] || [0, 0];
      want = [a[0] + (c[0] - a[0]) * f + look, a[1] + (c[1] - a[1]) * f + look];
    }
    this.brow[0] = want[0] - here[0]; this.brow[1] = want[1] - here[1];
  };
  Character.prototype.drawFace = function (state, gx, gy) {
    var A = this.A, F = A.meta.face, x = this.fx, b = F.box, st = F.states[state] || F.states.open;
    // (brows in tenths of a pixel: finer would not show, and the bend is kept while only the eyes move)
    var dl = this.BR ? Math.round(this.brow[0] * 10) / 10 : 0, dr = this.BR ? Math.round(this.brow[1] * 10) / 10 : 0;
    var bkey = state + ',' + dl + ',' + dr, key = bkey + ',' + gx.toFixed(1) + ',' + gy.toFixed(1);
    if (key === this.shown) return;
    this.shown = key;
    x.clearRect(0, 0, b[2], b[3]);
    x.drawImage(A.base, b[0], b[1], b[2], b[3], 0, 0, b[2], b[3]);
    function blit(id) { var p = F.patches[id]; x.drawImage(A.atlas, p.a[0], p.a[1], p.a[2], p.a[3], p.at[0], p.at[1], p.a[2], p.a[3]); }
    if (st.patch != null) blit(st.patch);
    if (dl || dr) this.warpBrows(dl, dr, bkey);
    for (var i = 0; i < 2; i++) {
      var eye = st.eyes[i];
      if (!eye) continue;
      if (eye.patch != null) blit(eye.patch);
      var ir = F.patches[F.irises[i].patch], R = (ir.a[2] - 1) / 2;
      x.save(); x.beginPath();
      for (var k = 0; k < eye.poly.length; k++) { var p = eye.poly[k]; if (k) x.lineTo(p[0] + 0.5, p[1] + 0.5); else x.moveTo(p[0] + 0.5, p[1] + 0.5); }
      x.closePath(); x.clip();
      x.drawImage(A.atlas, ir.a[0], ir.a[1], ir.a[2], ir.a[3], eye.center[0] + gx - R, eye.center[1] + gy - R, ir.a[2], ir.a[3]);
      x.restore();
    }
    this.rig.upload([b[0], b[1], b[2], b[3], this.fc]);
  };
  Character.prototype.size = function () {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(this.cv.clientWidth * dpr), h = Math.round(this.cv.clientHeight * dpr);
    if (w && h && (this.cv.width !== w || this.cv.height !== h)) { this.cv.width = w; this.cv.height = h; }
    return w && h;
  };
  Character.prototype.update = function (now, dt) {
    var t = now / 1000, state = null;
    // (a blink going on finishes first: on the lids it is, so the eyes never jump open)
    var SP = this.A.meta.face.paths.soft, lidBlink = this.blinkAt >= 0 && !this.blinkSoft;
    var on = SP && now < this.softUntil;
    if (!(lidBlink && this.sm < 0.01) && !(this.blinkSoft && !on)) spring(this, 'sm', on ? 1 : 0, on ? SOFT_IN : SOFT_OUT, dt);
    var sm = Math.max(0, Math.min(1, this.sm)), sk = sm * (SP ? SP.length - 1 : 0);
    var smiling = sm > 0.01, atPeak = smiling && (Math.round(sk) === SP.length - 1 || this.blinkSoft);
    if (smiling && !atPeak) { state = this.step('soft', sk); if (this.BR) this.browsFor('soft', sk); }
    // working (no cursor for a while): she looks down at the MacBook's screen and types; now and then she looks up
    // at you for a moment. Smiling, she always looks at you.
    var working = this.workOn && !smiling;
    if (!working) { this.glance = 0; this.nextGlance = now + 5000 + Math.random() * 5000; }
    else if (!this.glance && now > this.nextGlance) this.glance = now;
    else if (this.glance && now - this.glance > 1400) { this.glance = 0; this.nextGlance = now + 6000 + Math.random() * 7000; }
    var atScreen = working && !this.glance;
    spring(this, 'work', atScreen ? 1 : 0, atScreen ? 4 : 4.5, dt);
    // where she looks: at you while she smiles or works (the screen pose is blended in below)
    var gy = smiling || working ? 0 : this.g.yaw, gp = smiling || working ? 0 : this.g.pitch;
    // as a person does: the eyes get there first, the head follows smoothly, turning toward the cursor and nodding
    // with it up or down, a part of the way only (past ~10 degrees one picture would stretch); hardly any tilt
    // (to her left at most ~3 degrees: from ~4 her near cheek widened, her request; the eyes look the rest of the way)
    var hy = STILL ? 0 : soft(gy * 0.25, gy > 0 ? RIGHT_YAW : 9);
    var hp = STILL ? 0 : gp > 0 ? soft(gp * 0.22, 6) : -soft(-gp * 0.3, 9);
    var roll = STILL ? 0 : soft(gy * 0.04, 1.5);
    // at work her face stays a little toward you (a deep nod would stretch the one picture); her eyes look down
    if (!STILL) { hy = mix(hy, WORK_POSE[0], this.work); hp = mix(hp, WORK_POSE[1], this.work); roll = mix(roll, WORK_POSE[2], this.work); }
    if (smiling && !STILL) {                            // smiling, her head tilts a little, chin a touch down
      var se = sm * sm * (3 - 2 * sm); roll += SOFT_ROLL * se; hp += SOFT_NOD * se;
    }
    if (!STILL) {
      hy += 0.3 * Math.sin(t * 1.07 + 2) + 0.15 * Math.sin(t * 2.3);
      hp += 0.4 * Math.sin(t * 1.38) + 0.15 * Math.sin(t * 0.61 + 1);
      roll += 0.3 * Math.sin(t * 0.83 + 1);
    }
    roll = soft(roll, 10);
    spring(this.h, 'yaw', hy, 5, dt); spring(this.h, 'pitch', hp, 5, dt); spring(this.h, 'roll', roll, 5, dt);
    // the eyes follow the cursor at the speed of real eyes; to and from the MacBook they glide (~0.4 s), ahead of
    // the head but as one movement with it
    var eyY = atScreen ? 0.35 : Math.max(-1, Math.min(1, soft(gy - this.h.yaw, 28) / 24));
    var eyP = atScreen ? -1 : Math.max(-1, Math.min(1, soft(gp - this.h.pitch, 20) / 16));
    var eyW = atScreen || this.work > 0.02 ? 11 : 30;
    spring(this.e, 'x', eyY, eyW, dt); spring(this.e, 'y', eyP, eyW, dt);
    // the lids, as how shut they are (0 open .. 1 shut), shown on the nearest step of the lid path (5% steps): they
    // are tied to the eyes, so looking down they come down with them, together, to 70% open
    var ld = Math.max(0, Math.min(1, (-this.e.y - 0.1) / 0.9));       // over the whole way down, soft at both ends
    this.lid = ld * ld * (3 - 2 * ld) * LID_DOWN;
    // blinks: from where the lids are, shut, and back, eased; on a slow screen steps are skipped, never the closed eye
    var turn = Math.abs(gy - this.lastG.yaw) + Math.abs(gp - this.lastG.pitch);
    if (turn > 22 && now - this.lastBigTurn > 1500) { this.lastBigTurn = now; if (Math.random() < 0.35) this.blink(now); }
    this.lastG.yaw = gy; this.lastG.pitch = gp;
    if (!state) {
      if (this.blinkAt < 0 && now > this.nextBlink) this.blink(now);
      var lk = this.lid;
      if (this.blinkAt >= 0) {
        var bt = now - this.blinkAt;
        if (!this.sawClosed && bt > BLINK_CLOSE + BLINK_HOLD) { this.blinkAt = now - BLINK_CLOSE; bt = BLINK_CLOSE; }
        if (bt < BLINK_CLOSE) lk = this.blinkFrom + (1 - this.blinkFrom) * ease(bt / BLINK_CLOSE);
        else if (bt < BLINK_CLOSE + BLINK_HOLD) lk = 1;
        else if (bt < BLINK_CLOSE + BLINK_HOLD + BLINK_OPEN) {
          var v = (bt - BLINK_CLOSE - BLINK_HOLD) / BLINK_OPEN; lk = this.lid + (1 - this.lid) * (1 - ease(v));
        } else {
          this.blinkAt = -1; this.blinkSoft = false;
          this.nextBlink = now + (Math.random() < 0.15 ? 150 : 2200 + Math.random() * 3800);   // sometimes twice
        }
        if (this.lidStep(lk) === this.lidStep(1)) this.sawClosed = true;
      }
      if (atPeak) {                                    // smiling: the lids shut over the smile
        if (this.blinkAt >= 0) this.blinkSoft = true;
        var SL = this.A.meta.face.paths.softlid, lkk = Math.round(Math.max(0, Math.min(1, lk)) * (SL.length - 1));
        state = this.step('softlid', lkk); if (this.BR) this.browsFor('softlid', lkk);
      } else {
        state = this.step('lid', this.lidStep(lk));
        if (this.BR) this.browsFor('lid', this.lidStep(lk));
      }
    } else { this.blinkAt = -1; this.blinkSoft = false; }
    var r0 = this.reach[0];
    var gxp = this.e.x * (this.e.x < 0 ? r0.xl : r0.xr), gyp = this.e.y > 0 ? -this.e.y * r0.up : -this.e.y * r0.down;
    this.drawFace(state, gxp, gyp);
    if (this.hands) {
      var hc = this.hands.update(now, dt, atScreen && this.work > 0.6);
      if (hc) { var hb = this.hands.b; this.rig.upload([hb[0], hb[1], hb[2], hb[3], hc]); }
    }
    this.rig.pose(this.h.yaw, this.h.pitch, this.h.roll);
  };
  Character.prototype.render = function () { if (this.size()) this.rig.render(); };

  // ---- the hero ----
  var started = false, visible = true, lost = false, lastMove = -1e9, raf = 0, last = 0, ptr = null;
  var mouse = false;
  window.addEventListener('pointermove', function (e) { ptr = { x: e.clientX, y: e.clientY }; lastMove = performance.now(); mouse = e.pointerType !== 'touch'; }, { passive: true });
  document.documentElement.addEventListener('mouseleave', function () { mouse = false; });
  var wasOnHer = false;
  function onHer(p) {                                  // her head and shoulders (an ellipse around her face)
    var f = hero.face(), dx = (p.x - f.x) / (0.18 * f.h), dy = (p.y - f.y - 0.05 * f.h) / (0.23 * f.h);
    return dx * dx + dy * dy < 1;
  }
  window.addEventListener('pointerdown', function (e) { ptr = { x: e.clientX, y: e.clientY }; lastMove = performance.now(); }, { passive: true });
  // while a finger scrolls the page, the pointer events stop but the touch events go on: she keeps looking at the finger
  window.addEventListener('touchmove', function (e) { var t = e.touches[0]; ptr = { x: t.clientX, y: t.clientY }; lastMove = performance.now(); mouse = false; }, { passive: true });
  // where the cursor counts: around her. From her face to each screen edge is 1; past ~0.7 of the way (a rounded
  // square, so the corners too) it is too far: she works. Up-right and down-right of her do not count either (her
  // request: turning right while looking up or down stretched her face): from ~20 to ~78 degrees off the right,
  // but close to her face. In and out are a little apart, so she does not flicker at a border.
  var REACH_IN = 0.66, REACH_OUT = 0.74, inReach = false;
  var RIGHT_IN = 0.42, RIGHT_OUT = 0.48;               // on her right (the screen's right) the zone is smaller
  function reach(p) {
    var f = hero.face(), W = innerWidth, H = innerHeight;
    var u = (p.x - f.x) / Math.max(60, p.x > f.x ? W - f.x : f.x);
    var v = (p.y - f.y) / Math.max(60, p.y > f.y ? H - f.y : f.y);
    var r = Math.sqrt(Math.sqrt(u * u * u * u + v * v * v * v));
    var a = Math.abs(Math.atan2(f.y - p.y, p.x - f.x)) * 180 / Math.PI;     // 0 right, 90 up or down
    var off = inReach ? a > 22 && a < 76 : a > 18 && a < 80;                // up-right or down-right
    var close = Math.hypot(p.x - f.x, p.y - f.y) < f.h * (inReach ? 0.32 : 0.27);   // near her face it hardly turns
    var lim = u > 0 ? (inReach ? RIGHT_OUT : RIGHT_IN) : (inReach ? REACH_OUT : REACH_IN);
    inReach = r < lim && (!off || close);
    return inReach;
  }
  // the cursor gone too far while she followed it: she waits a moment, looks at you, then works
  var FAR_WAIT = 700, FAR_LOOK = 1300, farAt = -1;
  function wake() { if (visible && !lost && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0;
    if (!visible || lost) return;
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    var moving = ptr && now - lastMove < 2500, near = ptr && reach(ptr);
    var hov = !!(ptr && mouse && onHer(ptr));
    if (hov && !wasOnHer) { hero.smileOnce(now); say(); }           // the cursor coming onto her: one smile
    wasOnHer = hov;
    if (moving && near) { farAt = -1; hero.lookAtPoint(ptr.x, ptr.y); hero.workOn = false; }
    else if (ptr && !near) {
      if (farAt < 0) farAt = hero.workOn ? -1e9 : now;  // already at work: it does not wake her
      var t = now - farAt;
      if (t < FAR_WAIT) hero.workOn = false;              // still where she was looking
      else if (t < FAR_WAIT + FAR_LOOK) { hero.workOn = false; hero.g.yaw = 0; hero.g.pitch = 0; }   // at you
      else hero.workOn = true;
    } else hero.workOn = true;                            // a still cursor, or none

    try { hero.update(now, dt); hero.render(); }
    catch (err) { box.classList.remove('live'); console.error('portrait', err); return; }
    if (!started) { started = true; box.classList.add('live'); }
    raf = requestAnimationFrame(frame);
  }
  assets.then(function (A) {
    try { hero = new Character(canvas, A, true); } catch (err) { return; }
    if (qs.has('debug')) window.__rig = hero;
    if (FROZEN) {                                     // one fixed look, for checking
      var p = (qs.get('pose') || '0,0,0').split(',').map(Number);
      var r0 = hero.reach[0], gx = +qs.get('gx') || 0, gy = +qs.get('gy') || 0;
      hero.drawFace(qs.get('state') || 'open', gx * (Math.abs(gx) <= 1 ? (gx < 0 ? r0.xl : r0.xr) : 1), gy);
      hero.rig.pose(p[0] || 0, p[1] || 0, p[2] || 0); hero.render(); box.classList.add('live'); window.__ready = true;
      return;
    }
    if (greetSoon) hero.smileOnce(performance.now(), SOFT_HELLO);
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; wake(); }).observe(box);
    // the browser can lose its graphics memory (the computer slept, the graphics card restarted) and empties the canvas:
    // then her still picture shows, and she is built again from the pictures as soon as the graphics are back
    function gone(e) {
      if (e.type === 'webglcontextlost') e.preventDefault();     // (without this, WebGL never comes back)
      lost = true; started = false; box.classList.remove('live');
    }
    function back() {
      try { hero = new Character(canvas, A, true); } catch (err) { return; }     // (the still picture stays)
      if (qs.has('debug')) window.__rig = hero;
      lost = false; wake();
    }
    ['webglcontextlost', 'contextlost'].forEach(function (n) { canvas.addEventListener(n, gone); });
    ['webglcontextrestored', 'contextrestored'].forEach(function (n) { canvas.addEventListener(n, back); });
    window.__ready = true;
  }).catch(function () {});

  // ---- the guide beside "What I do": she follows your focus, one of the four roles ----
  // A click on a role's title (nothing else counts): she looks at the spot you clicked, then at you, then back at that
  // title, and keeps following it as the page scrolls. With no click, she looks at the open role's title.
  // She reads it a few seconds, looks up at you a moment, goes back to it, and so on (never the same rhythm twice).
  var gbox = document.getElementById('guide'), rolesSec = document.getElementById('roles');
  if (!gbox) return;
  var gcv = gbox.querySelector('canvas'), guide = null, gvis = false, graf = 0, glast = 0, want = 0;
  var DIRS = [-26, -8, 14, 32];                       // (only if the role's text is not on screen)
  var LOOK_CLICK = 900, LOOK_YOU = 1100;              // ms on the clicked spot, then on you
  var clickAt = -1e9, clickPt = null, reading = null;     // reading: the title of the role in focus
  var READ = [2600, 4200], GLANCE = [900, 1400];      // ms on the title, then on you, again and again
  var glancing = false, phaseEnd = 0;
  function rnd(a) { return a[0] + Math.random() * (a[1] - a[0]); }
  function readAgain(from) { glancing = false; phaseEnd = from + rnd(READ); }   // a new focus: she reads first
  function title(tab) { return tab && (tab.querySelector('.tab-t') || tab.querySelector('.tab-head')); }
  function openLead() { return title(document.querySelector('#roles .tab.open')); }
  function readPoint() {                              // the focus: the start of the role's title
    var el = reading && document.contains(reading) ? reading : openLead();
    if (!el) return null;
    var r = el.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > innerHeight) {
      if (el === reading) { reading = null; return readPoint(); }
      return null;
    }
    return { x: r.left + Math.min(r.width / 2, 150), y: r.top + Math.min(r.height / 2, 22) };
  }
  function gframe(now) {
    graf = 0;
    if (!gvis || !guide) return;
    var dt = Math.min(0.05, (now - glast) / 1000 || 0.016); glast = now;
    var since = now - clickAt, p;
    if (since < LOOK_CLICK && clickPt) guide.lookAtPoint(clickPt.x, clickPt.y);
    else if (since < LOOK_CLICK + LOOK_YOU) { guide.g.yaw = 0; guide.g.pitch = 0; }      // at you
    else if ((p = readPoint())) {
      if (now >= phaseEnd) { glancing = !glancing; phaseEnd = now + rnd(glancing ? GLANCE : READ); }
      if (glancing) { guide.g.yaw = 0; guide.g.pitch = 0; }                       // up at you a moment
      else guide.lookAtPoint(p.x, p.y);
    }
    else guide.lookDir(DIRS[want], 30);
    try { guide.update(now, dt); guide.render(); }
    catch (err) { gbox.classList.remove('live'); console.error('guide', err); return; }
    gbox.classList.add('live');
    graf = requestAnimationFrame(gframe);
  }
  function gwake() { if (!graf && gvis && guide) { glast = performance.now(); graf = requestAnimationFrame(gframe); } }
  // a role opened (a click on its title, or the page's scroll through the roles): the focus moves to its title
  var tabsEls = rolesSec ? [].slice.call(rolesSec.querySelectorAll('.tab')) : [];
  window.nouhaGuide = { lookAt: function (i) { want = Math.max(0, Math.min(DIRS.length - 1, i)); reading = title(tabsEls[i]) || null; readAgain(performance.now()); gwake(); } };
  if (rolesSec) rolesSec.addEventListener('click', function (e) {
    var head = e.target.closest && e.target.closest('.tab-head');
    if (!head || !rolesSec.contains(head)) return;      // only the four roles' titles
    var r = head.getBoundingClientRect();
    var key = !e.detail && !e.clientX && !e.clientY;  // Enter on a role: no pointer spot, its title
    clickPt = key ? { x: r.left + Math.min(r.width / 2, 150), y: r.top + r.height / 2 } : { x: e.clientX, y: e.clientY };
    clickAt = performance.now();
    reading = title(head.closest('.tab'));
    readAgain(clickAt + LOOK_CLICK + LOOK_YOU);
    gwake();
  });
  var open = document.querySelector('#roles .tab.open');
  if (open) want = +open.dataset.tab;
  assets.then(function (A) {
    try { guide = new Character(gcv, A); } catch (err) { return; }
    if (qs.has('debug')) window.__guide = guide;
    new IntersectionObserver(function (e) {
      var was = gvis; gvis = e[0].isIntersecting;
      if (gvis && !was) readAgain(performance.now());     // back in view: she starts on the text
      gwake();
    }).observe(gbox);
  }).catch(function () {});
})();
