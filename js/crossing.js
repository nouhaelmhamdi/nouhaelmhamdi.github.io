// The footer. People walk past, each going their own way. In the middle, the visitor and Nouha (black hijab, pink coat)
// walk towards each other, stop and shake hands. A flat drawing, only in black, grey, white and pink.
// One canvas at the very end of the page, drawn only while it is on screen. Reduced motion: one still picture.
(function(){
  // ---------- the walk, in centimetres: hip, knees, ankles and feet, from a clock counted in steps ----------
  // a foot on the ground never slides: it lands on the heel, lies flat, then leaves from the toes
  var TAU = Math.PI * 2, RAD = Math.PI / 180;
  function mix(a, b, t){ return a + (b - a) * t; }
  function clamp(t){ return t < 0 ? 0 : t > 1 ? 1 : t; }
  function ease(t){ t = clamp(t); return t * t * (3 - 2 * t); }
  function herm(a, b, m, n, t){ var t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * b + (t3 - t2) * n; }
  // a smooth curve through points: k = [x, y, x, y ...]
  function keys(k, x){
    var n = k.length / 2, i = 1; if(x <= k[0]) return k[1]; if(x >= k[2 * n - 2]) return k[2 * n - 1];
    while(k[2 * i] < x) i++;
    function X(j){ return k[2 * j]; } function Y(j){ return k[2 * j + 1]; }
    function sl(j){ return j <= 0 ? (Y(1) - Y(0)) / (X(1) - X(0)) : j >= n - 1 ? (Y(n - 1) - Y(n - 2)) / (X(n - 1) - X(n - 2)) : (Y(j + 1) - Y(j - 1)) / (X(j + 1) - X(j - 1)); }
    var h = X(i) - X(i - 1); return herm(Y(i - 1), Y(i), sl(i - 1) * h, sl(i) * h, (x - X(i - 1)) / h);
  }
  var THIGH = 42, SHIN = 41, ANKLE = 8, HEEL = 5.5, BALL = 12, OFF = 0.62;   // OFF: part of the cycle with the foot on the ground
  // angle of a foot on the ground, in degrees (+ toes up, - heel up). d: how far the hip is in front of it, for a 60 cm step
  function roll(d){ return d < -18 ? 20 * ease((-18 - d) / 13 + 0.08) : d > 13 ? -54 * Math.pow(clamp((d - 13) / 31.4), 2.1) : 0; }
  // where the ankle is when the foot turns around its heel or around its ball: [forward, up]
  function ankle(p){ p *= RAD; var c = Math.cos(p), s = Math.sin(p); return p >= 0 ? [HEEL * c - ANKLE * s - HEEL, HEEL * s + ANKLE * c] : [BALL - BALL * c - ANKLE * s, -BALL * s + ANKLE * c]; }

  // plan: L = length of a step, F(k) = where step k lands, X(s) = where the hip is, still(s) = 0 walking .. 1 standing
  function straight(L){ return { L: L, F: function(k){ return k * L; }, X: function(s){ return (s - 0.5) * L; }, still: function(){ return 0; } }; }
  // the same walk, but the last step is short and the person stays there, one foot in front of the other. Ends at x = 0
  // gap: between the two feet, lean: how far the hip is in front of the middle of the feet, Y: height of the hip, soft: how much lower the hip of the front leg is (it bends that knee)
  function stopping(L, K, gap, lean, Y, soft){
    var end = (K - 1) * L + gap / 2 + lean;
    return { L: L, K: K, Y: Y, soft: soft, F: function(k){ return (k >= K ? (K - 1) * L + gap : k * L) - end; },
      X: function(s){ var u = (s - K + 1) / 1.25; return u <= 0 ? (s - 0.5) * L - end : u >= 1 ? 0 : herm(-L / 2 - gap / 2 - lean, 0, L * 1.25, 0, u); },
      still: function(s){ return ease((s - K + 1) / 1.25); } };
  }
  function leg(plan, s, side){
    var L = plan.L, q = L / 60, k = 2 * Math.floor((s - side) / 2) + side, ph = (s - k) / 2, X = plan.X(s), st = plan.still(s), x, h, pitch, toe;
    if(plan.K && k > plan.K){ k = plan.K - Math.abs(plan.K - side) % 2; ph = 0.5; }   // after the last step both feet stay where they are
    if(ph < OFF || (plan.K && s >= plan.K)){ pitch = roll((X - plan.F(k)) / q); var a = ankle(pitch); x = plan.F(k) + a[0]; h = a[1]; toe = pitch < 0 ? -pitch * 0.94 : 0; }
    else {
      var u = (ph - OFF) / (1 - OFF), p0 = roll((plan.X(k + 2 * OFF) - plan.F(k)) / q), p1 = roll((plan.X(k + 2) - plan.F(k + 2)) / q), a0 = ankle(p0), a1 = ankle(p1), x0 = plan.F(k) + a0[0], x1 = plan.F(k + 2) + a1[0], D = x1 - x0;
      x = herm(x0, x1, 0.5 * D, 0.1 * D, u); h = keys([0, a0[1], 0.25, 19.5, 0.6, 11.6, 0.85, 10.4, 1, a1[1]], u);
      pitch = keys([0, p0, 0.12, p0 - 6, 0.5, -14, 0.78, p1 * 0.5, 1, p1], u); toe = -p0 * 0.94 * (1 - ease(u / 0.35));
    }
    return { x: x, h: h, pitch: pitch, toe: toe, ph: ph };
  }
  // the whole lower body: hip, two legs (0 = near, 1 = far)
  function body(plan, s, t){
    // standing: the weight moves a little from one foot to the other
    var st = plan.still(s), X = plan.X(s) + 0.7 * Math.sin((t || 0) * 0.6) * st, Y = mix(89.7 - 1.1 * Math.cos(TAU * s), plan.Y || 90.6, st), o = { X: X, Y: Y, st: st, swing: Math.cos(Math.PI * s) * (1 - st), legs: [] };
    for(var i = 0; i < 2; i++){
      var l = leg(plan, s, i), hx = X + 1.5 * (i ? -1 : 1) * o.swing, low = i === (plan.K || 0) % 2 ? (plan.soft || 0) * st : 0, dx = l.x - hx, dy = Y - low - l.h, d = Math.min(Math.hypot(dx, dy), THIGH + SHIN - 0.05);
      var g = Math.atan2(dx, dy) + Math.acos((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d));
      l.hip = [hx, low - Y]; l.knee = [hx + THIGH * Math.sin(g), low - Y + THIGH * Math.cos(g)]; l.ankle = [l.x, -l.h];
      l.flex = Math.acos(clamp((d * d - THIGH * THIGH - SHIN * SHIN) / (2 * THIGH * SHIN))) / RAD; l.thigh = g / RAD; o.legs.push(l);
    }
    return o;
  }

  // ---------- drawing: flat shapes with an ink line, in centimetres, feet on y = 0, facing right ----------
  var c, INK = '#151314', LW = 1.35;
  var made = {};   // every fixed shape is built once and kept. Never give P or box a number that changes while people walk
  function P(d){ return made[d] || (made[d] = new Path2D(d)); }
  function fill(p, col){ c.fillStyle = col; c.fill(p); }
  function line(p, col, w){ c.strokeStyle = col || INK; c.lineWidth = w || LW; c.lineCap = c.lineJoin = 'round'; c.stroke(p); }
  function ink(p, col, w){ fill(p, col); line(p, INK, w); }
  function at(x, y, r, draw){ c.save(); c.translate(x, y); if(r) c.rotate(r); draw(); c.restore(); }
  function dot(x, y, rx, ry, col){ c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = col; c.fill(); }
  function box(x, y, w, h, r){
    var id = 'box ' + [x, y, w, h, r], p = made[id]; if(p) return p;
    p = made[id] = new Path2D(); p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); return p;
  }
  function ring(x, y, r){ var p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; }

  // a sleeve or a trouser leg: a tube through three joints; r = half width at each. Returns its two sides
  var N = 14;
  function sides(a, b, e, r, soft){
    var L = [], R = [], i, ox = (e[0] - a[0]) / 2 * soft, oy = (e[1] - a[1]) / 2 * soft;
    for(i = 0; i <= N; i++){
      var k = i < N / 2 ? 0 : 1, t = i / N * 2 - k, t2 = t * t, t3 = t2 * t, p = k ? b : a, q = k ? e : b, ux = k ? ox : b[0] - a[0], uy = k ? oy : b[1] - a[1], vx = k ? e[0] - b[0] : ox, vy = k ? e[1] - b[1] : oy;
      var h3 = 3 * t2 - 2 * t3, h1 = 1 - h3, h2 = t3 - 2 * t2 + t, h4 = t3 - t2, g = 6 * t2 - 6 * t, g2 = 3 * t2 - 4 * t + 1, g4 = 3 * t2 - 2 * t;
      var x = h1 * p[0] + h2 * ux + h3 * q[0] + h4 * vx, y = h1 * p[1] + h2 * uy + h3 * q[1] + h4 * vy, dx = g * (p[0] - q[0]) + g2 * ux + g4 * vx, dy = g * (p[1] - q[1]) + g2 * uy + g4 * vy, w = mix(r[k], r[k + 1], h3) / (Math.hypot(dx, dy) || 1);
      L.push([x + dy * w, y - dx * w]); R.push([x - dy * w, y + dx * w]);
    }
    return [L, R];
  }
  // the ink runs along both sides and the cuff, from point "from" on: the shoulder itself has no line
  function tube(q, a, r, col, from, open, seam){
    var L = q[0], R = q[1], i;
    c.beginPath(); c.moveTo(L[0][0], L[0][1]); for(i = 1; i <= N; i++) c.lineTo(L[i][0], L[i][1]); for(i = N; i >= 0; i--) c.lineTo(R[i][0], R[i][1]);
    c.closePath(); c.fillStyle = col; c.fill(); c.beginPath(); c.arc(a[0], a[1], r, 0, TAU); c.fill(); if(from < 0) return;
    c.beginPath(); c.moveTo(L[from][0], L[from][1]); for(i = from + 1; i <= N; i++) c.lineTo(L[i][0], L[i][1]);
    if(open) c.moveTo(R[N][0], R[N][1]); for(i = open ? N - 1 : N; i >= from; i--) c.lineTo(R[i][0], R[i][1]);
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = LW; c.stroke();
    if(seam){ c.save(); c.clip(seam.path); c.strokeStyle = seam.col; c.lineWidth = 0.9; c.stroke(); c.restore(); }   // on black cloth the sleeve gets a grey line
  }
  // a shoe, bent where the toes start
  function shoe(l, kind, col, sole){
    c.save(); c.translate(l.ankle[0], l.ankle[1]); c.rotate(-l.pitch * RAD);
    var t = l.toe * RAD, C = Math.cos(t), S = Math.sin(t), p = new Path2D();
    function b(x, y){ var w = ease((x - 8) / 7), dx = x - 11, dy = y - 8; return [mix(x, 11 + dx * C + dy * S, w), mix(y, 8 - dx * S + dy * C, w)]; }
    function path(k){ var p = new Path2D(), q, i; k.forEach(function(e, j){ q = []; for(i = 0; i < e.length; i += 2) q = q.concat(b(e[i], e[i + 1])); if(!j) p.moveTo(q[0], q[1]); else if(q.length === 2) p.lineTo(q[0], q[1]); else p.bezierCurveTo(q[0], q[1], q[2], q[3], q[4], q[5]); }); p.closePath(); return p; }
    if(kind === 'sneaker'){
      ink(path([[-5.4, -3], [-6.2, 0, -7.4, 2.5, -7, 6], [2, 6.4], [12, 6.3], [19.4, 6], [20, 3.4, 17.6, 2.2, 14.4, 1.4], [11, 0.6, 8, -1.6, 5.6, -4]]), col);
      ink(path([[-7.2, 5], [-7.8, 7.2, -7.2, 8, -6, 8], [4, 8], [12, 8], [19, 8], [20.8, 8, 21, 6, 19.6, 4.9], [14, 5.4], [4, 5.4]]), sole);
    } else if(kind === 'slim'){   // a finer trainer
      ink(path([[-5, -3.4], [-5.8, 0, -6.8, 2.4, -6.4, 6.2], [2, 6.6], [11, 6.5], [16.4, 6.2], [17, 4.2, 15, 3, 12.4, 2], [9.4, 0.8, 7.2, -1.6, 5, -4.2]]), col, 1.2);
      ink(path([[-6.7, 5.8], [-7.1, 7.4, -6.7, 8, -5.5, 8], [4, 8], [11, 8], [16.4, 8], [17.8, 8, 18, 6.8, 17, 5.9], [12, 6.2], [4, 6.2]]), sole, 1.1);
    } else {
      ink(path([[-5.2, -4], [-5.8, 0, -7, 2.5, -6.6, 5.4], [-6.4, 8], [-1, 8], [-0.4, 6.8], [5, 6.8], [10, 8], [19.5, 8], [21.4, 7.4, 20.4, 5.4, 18, 4.4], [13.6, 2.8, 9, 0.4, 5.4, -4.4]]), col);
    }
    c.restore();
  }
  var HAND = P('M-2.5-1C-3.2 2.6-4 5.4-3.6 8.4-3.3 11.8-2 14.6.4 14.8 2.4 14.9 3.2 13 3.1 10.8 3.1 9.7 2.9 8.9 3 8.1 4.4 10 5.6 9.6 5.3 7.6 4.9 4.8 3.4 2.4 2.5-1z'), FINGERS = P('M-.6 9.6C-.4 11.6 0 13 .4 14.6');
  var FIST = P('M-2.6-1C-4.4 1.6-4.8 4.6-3.6 7-2 9.4 2 9.6 3.8 7.4 5.2 5.4 4.8 1.6 2.6-1z'), FIST_LINES = P('M-1.8 5.4C-.4 6.6 1.6 6.6 3 5.6');

  // ---------- heads: 0, 0 in the middle of the skull ----------
  var FACE = P('M8.3-6.8C8.7-5 8.3-3.4 8.4-2.2 8.8-.8 9.7.6 10.5 1.8 10.9 2.6 10.5 3.4 9.6 3.5 9 3.6 8.6 3.8 8.6 4.2 8.7 4.8 9.1 5.2 9.1 5.8 9.1 6.3 8.8 6.5 8.5 6.6 8.8 6.9 9 7.4 8.7 7.9 8.4 8.4 8.3 8.8 8.4 9.4 8.5 10.8 8 11.9 6.8 12.4 5.2 12.9 3.4 12.5 1.8 11.6-.2 10.6-1.2 9.6-1.8 8.2-4 7.8-8.5 6.5-10 1-11.5-6-7.5-12.3-.5-12.3 4.5-12.3 7.4-10 8.3-6.8z');
  var NECK = P('M-6.4 3C-6 9-6.4 14-8 20L5 21C4.2 17 3.8 14 4.4 11.6L0 6z');
  var EAR = P('M-3.8-2.2C-2.4-3.8-.2-3 .1-.8.3 1.2-.8 3.6-2.4 3.8-3.8 3.8-4.6-.2-3.8-2.2z');
  var BROW = P('M3.6-4.7C4.8-5.9 6.4-6.1 7.5-5.5'), SMILE = P('M8.5 6.5C7.4 6.9 6.2 6.6 5.4 5.6');
  var HAIR = {
    crop: P('M8.5-8.2C9.8-12.4 6.4-16.6.8-16.8-5.8-17.2-12-13.2-12.4-6-12.6-1.8-11.2-2.6-9 5.6-7.4 5.2-6.2 3.8-5.6 2-5.2-1.2-4.4-3.4-2.8-3.6-1.2-3.6-.4-1.8-.2.6.8-.8 1.2-3.8 1.8-6 3.8-6.8 6.8-6.8 8.5-8.2z'),
    bob: P('M8.4-9.2C8-13.8 4-16.6-1.4-16.6-9-16.6-13.7-11.2-13.7-4-13.7 1-14.4 4.4-13 8.4-12 11.2-9.6 12.6-6.6 12.4-4.8 12.2-3.5 11.4-2.8 10.2-1.8 12-.2 12.4 1.4 11.4 2.8 9.8 2 7.2 1.6 4.6 1.2 1.6 1.4-1.6 2.6-4.2 3.8-6.8 6.4-8.6 8.4-9.2z'),
    long: P('M8.4-9C8-13.6 4-16.6-1.4-16.6-9-16.6-13.6-11.2-13.6-4-13.6 6-14.6 12-17 18-18.8 23-18.4 29-14.6 33.4-13 34.6-11 34.8-9 34-4.6 32.6-2.6 27-1.8 21-1.2 15 .6 9 1 4 1.2.4 1.6-2.4 2.8-4.6 4-6.8 6.4-8.4 8.4-9z'),
    back: P('M8.4-8.8C8.2-13.2 4.4-16.2-.8-16.2-7.8-16.2-12.6-11.6-12.6-5-12.6-1-11.4 2-9.4 4-7.6 3.8-6.2 2.6-5.6 1-5.2-1.4-4.4-3.4-2.8-3.6-1.2-3.6-.4-1.8-.2.4 1-1 1.2-3.4 2.2-5.2 3.6-7.4 6.4-8.2 8.4-8.8z'),
    curls: P('M8.8-7.6C11.4-9.4 11.4-13 8.6-14.4 8.4-17.8 4.4-19.6 1.6-17.8-1-20.6-5.8-20-7.2-17-10.8-17.4-13.8-14.2-13-10.8-16-9-16.4-4.8-13.8-2.8-14.6.4-12.4 3.6-9.2 3.8-7.4 4-6 2.8-5.6 1-5.2-1.4-4.4-3.4-2.8-3.6-1.2-3.6-.4-1.8-.2.4 1-1 1.2-3.4 2.2-5.2 4-6.6 6.6-6 8.8-7.6z'),
    beanie: P('M9-7.4C9.4-14.4 5-18.8-1-18.8-8-18.8-12.8-14-12.6-6.6-12.4-5-11.8-3.6-11-2.6L9-7.4z'),
    cap: P('M-11.8-6.4C-13-12.4-8-16.4-1-16.4 5.4-16.4 9.6-13 10-9.4 12.4-9.2 14.4-8.2 14.8-6.8 11-7.6 6-7.4 2-6.8-2.6-6-7.4-5.6-11.8-6.4z')
  };
  var STRANDS = { crop: P('M-8-9.6C-4-13.4 1.4-13.8 5.2-12M-9.8-4.8C-8.4-7.4-6.4-9.2-4.2-10'), bob: P('M3-13.2C-3-11.8-6.6-6-6.8 1.4M-10.4-1C-10.8 3-10.4 6.4-9.2 9.2M-2.6-6.4C-3.6-2.6-3.6 1.6-3 5.4'), long: P('M3-13.2C-4-11.6-7.4-5-7.4 3.6-7.4 12-9 19-11.4 25M-3-3C-4.4 5-4 12-5.6 20'), back: P('M4-12.8C-1.6-12.4-6.4-8.8-8.8-4M-1.6-9.6C-4.6-8.2-7-5.6-8-2.4'), curls: P('M-6.4-12.6C-4.4-15-1-14.8.6-12.4M-10-6.4C-9.6-9-6.8-10-4.8-8.6M3-13.6C4.8-15 7-14 7.2-11.8') };

  // ---------- Nouha, after the picture at the top of the page: black hijab with one long end, silver headphones, winged eyes, a belted pink coat, the laptop at the side ----------
  var HER = {
    band: P('M-2.4-4C-3.8-8-3.8-11.8-2.6-14.9'),
    face: P('M6.4-9.8C7.9-8 8.7-5.8 8.4-3.8 8.2-2.6 7.8-1.7 8-.8 8.3.6 9.4 1.6 10.4 2.6 10.9 3.1 10.7 4 9.8 4.1 9.3 4.2 8.9 4.4 8.8 4.9 8.9 5.4 9.3 5.7 9.7 6.1 10.1 6.5 9.9 6.9 9.3 7 9.8 7.3 9.9 7.9 9.3 8.4 8.8 8.8 8.5 9.1 8.6 9.7 8.8 10.8 8.4 11.9 7.2 12.5 5.4 13.3 3 12.6 1 11-.8 9.6-2 7.4-2.6 4.6L-3-8z'),
    eye: P('M7.4-.9C7.5.1 7.1 1 6.4 1 5.5 1 4.5.5 3.8-.2 4.6-1.5 6.2-1.9 7.4-.9z'), lid: P('M7.6-1.1C6.4-2.3 4.8-1.9 3.8-.3L2.2-1.5'), lash: P('M7.5-1.2L8.8-2.2M6.7-1.7L7.6-2.9'),
    brow: P('M7.9-4.6C6.6-5.9 5-6.1 2.8-4.7'),
    lipUp: P('M8.9 5C9.3 5.6 10.1 6.1 9.9 6.6 9.8 6.9 9.3 7 8.9 7 8.1 7 7.1 6.9 6.1 6.5 7.1 6.1 8.1 5.5 8.9 5z'), lipLow: P('M6.1 6.5C7.1 6.9 8.1 7 9.2 7 9.8 7.3 9.8 8 9.2 8.4 8.1 8.7 7 7.8 6.1 6.5z'), smile: P('M6.6 6.7C6 6.6 5.6 6.2 5.4 5.6'),
    scarf: P('M8.2-8.6C8.2-12.8 4-15.8-1.2-15.8-8.4-15.8-13-10.8-13-4.2-13 .6-11.8 4-10.6 7.6-9.8 10.2-9.9 13-10.4 15.6-5 18.4 2 18.6 7.4 16.6 8 15.2 7.8 13.8 7 13 3.6 12.6 1.3 9.6.7 5.6.2 1.8.3-2.2 1.7-4.8 3-7.2 5.4-8.4 8.2-8.6z'),
    folds: P('M3.8-13.4C-2.6-12.6-7-9-8.8-3.6M-2-10.2C-5-7.4-6.2-3.4-5.8.8M-9 6.4C-6.8 9.6-3.4 12-.2 12.8'),
    wrap: P('M-7-62.6C-9.4-59.4-11.8-57-13-53.6-13.6-51-11.6-49-8-48.2-3-47 4.6-47 8.2-49.2 10.4-51 10.2-54.6 9.2-57.4 8.4-59.6 7.6-61.2 6.6-62.4 2-60.6-3-60.8-7-62.6z'), wrapFolds: P('M-8.6-58.6C-4-55.6 3-55.4 8-58M-11-53.4C-6-50.6 2-50.2 8.4-52.8'),
    end: P('M1.4-53.4C.6-46 1.8-38.6-.2-30 3.2-28.8 7.8-26.6 12-23.6 12.2-34 11.6-44.6 8.8-53z'),
    // the hand that holds the laptop from below
    hold: P('M-3-1C-4 1.6-4 4.8-2.7 6.4-1.2 7.8 2 7.9 3.6 6.4 4.8 4.8 4.2 1.4 2.8-1z'), fingers: P('M-1.4 4.4L-1.2 7M.6 4.6L.7 7.4M2.4 4.2L2.7 6.8'),
    endFolds: P('M4.2-50C4.2-43 4.8-37 3.6-31.4M7.4-49.4C8.6-42 8.8-35 8.8-28.4')
  };
  function herHead(o){
    head(o, function(){
      ink(HER.face, S1, 1.05); dot(4.4, 4, 2.6, 1.7, 'rgba(233,110,140,.4)');
      if(o.p.blink) line(P('M7.4.2C6.2 1 4.8.8 3.8-.2L2.4-1'), INK, 1.05);
      else { fill(HER.eye, W0); dot(6.5, -0.3, 1.05, 1.35, INK); dot(6.8, -0.8, 0.36, 0.4, W0); line(HER.lid, INK, 1); line(HER.lash, INK, 0.6); }
      line(HER.brow, INK, 1.15); fill(HER.lipUp, R4); fill(HER.lipLow, '#E0708F'); line(HER.smile, '#7A2E45', 0.7);
      ink(HER.scarf, K0); line(HER.folds, '#5C575A', 0.85);
      // the headphones: the band over the hijab, then the ear cup
      line(HER.band, INK, 3.5); line(HER.band, '#E4E3E7', 1.7);
      ink(box(-6.6, -5.2, 8.6, 12.2, 4.2), '#D3D2D7', 1.1); ink(box(-5, -3.4, 5.4, 8.6, 2.6), '#F0EFF2', 0.8);
    });
  }

  // ---------- the people: 0, 0 is the hip, up is negative. Only black, grey, white and pink ----------
  var W0 = '#FFFFFF', K0 = '#1B191A', K1 = '#2E2B2D', G1 = '#7D787B', G2 = '#ABA6A9', G3 = '#D8D4D6', R1 = '#FAD3DF', R2 = '#F4A9C0', R3 = '#E97B9D', R4 = '#C94F77';
  var S1 = '#F9D6CC', S2 = '#EDB7A8', S3 = '#C68A7B', S4 = '#8C5A50';
  var HIJAB = P('M8.6-9.4C7.6-14.2 3.8-16.8-1.2-16.8-8.8-16.8-13.8-11.2-13.8-4.2-13.8 1.4-12.2 4.8-12.4 9-12.6 13.4-16.8 16-17.8 21.6-18.4 25.6-16.6 28.6-12.6 30-6 32.4 2.6 32.6 8.6 30.6 13.2 28.6 14.4 24 13 19.8 12 16.8 10.6 15 10.2 12.6 7.4 13.6 4.6 12.8 2.8 10 .8 6.8.4 1.4 1.4-2.8 2.2-6.4 5-9 8.6-9.4z');
  var HIJAB_FOLDS = P('M9.4 14.6C4.4 18-4.4 19-11.4 16.8M12.6 21C6 24.8-5 25.6-15 22.6M4.4-13.8C-1-13-6-10.4-8.6-5.4');
  var BUILD = { f: { b: 7.8, f: 7.8, c: 11.8, s: 11.6 }, m: { b: 9.8, f: 9.8, c: 12, s: 13 }, n: { b: 7.2, f: 6.8, c: 10.2, s: 11, k: 11 } };

  // a soft line through points
  function soft(p, q){ for(var i = 1; i < q.length; i++){ var a = q[Math.max(0, i - 2)], b = q[i - 1], c1 = q[i], d = q[Math.min(q.length - 1, i + 1)]; p.bezierCurveTo(b[0] + (c1[0] - a[0]) / 6, b[1] + (c1[1] - a[1]) / 6, c1[0] - (d[0] - b[0]) / 6, c1[1] - (d[1] - b[1]) / 6, c1[0], c1[1]); } }

  function person(p){
    var L = p.look, b = body(p.plan, p.s, p.t), n = b.legs[0], f = b.legs[1], B = BUILD[L.build || 'f'], sw = b.swing, st = b.st, give = p.give || 0, t = p.t || 0;
    var lean = (mix(2.6 + 0.9 * Math.sin(TAU * p.s + 0.6), 0.6, st) + 2.4 * give) * RAD, breath = Math.sin(t * 1.5) * 0.25;
    var cl = Math.cos(lean), sl = Math.sin(lean);
    function world(x, y){ return [b.X + x * cl - y * sl, -b.Y + x * sl + y * cl]; }
    function local(q){ var x = q[0] - b.X, y = q[1] + b.Y; return [x * cl + y * sl, -x * sl + y * cl]; }
    function trunk(draw){ at(b.X, -b.Y, lean, draw); }
    // ---- arms ----
    function arm(side, col, o){   // side 0 near, 1 far; everything in the frame of the trunk
      var sg = side ? 1 : -1, S = [-0.8 + sg * 1.8 * sw, -47.5 + breath], sg2 = sg * sw, th = (-3 + 16 * sg2) * RAD, el = (17 + 9 * sg2) * RAD, U = 30, V = 25;
      th = mix(th, 3 * RAD, st); el = mix(el, 16 * RAD, st);
      if(o.th !== undefined){ th = (o.th + (o.k || 0) * sg2 * 17) * RAD; el = (o.el + (o.k || 0) * sg2 * 8) * RAD; }
      var E = [S[0] + U * Math.sin(th), S[1] + U * Math.cos(th)], H = [E[0] + V * Math.sin(th + el), E[1] + V * Math.cos(th + el)];
      if(o.to && o.w){ var T = local(o.to); H = [mix(H[0], T[0], o.w), mix(H[1], T[1], o.w)]; var dx = H[0] - S[0], dy = H[1] - S[1], d = Math.min(Math.hypot(dx, dy), U + V - 0.1), g = Math.atan2(dx, dy) - Math.acos((U * U + d * d - V * V) / (2 * U * d)); E = [S[0] + U * Math.sin(g), S[1] + U * Math.cos(g)]; }
      if(o.direct) E = [(S[0] + H[0]) / 2, (S[1] + H[1]) / 2];
      var r = Math.atan2(H[1] - E[1], H[0] - E[0]) - Math.PI / 2;
      return { S: S, E: E, H: H, r: r, hand: function(kind){ at(H[0], H[1], kind === 'fist' ? r : r * 0.72, function(){ if(kind === 'fist'){ ink(FIST, L.skin); line(FIST_LINES, INK, 0.9); } else { ink(HAND, L.skin); line(FINGERS, INK, 0.9); } }); },
        sleeve: function(g){
          var R = L.sleeve;
          if(o.sharp){   // a sharply bent arm: two pieces, with one line around both
            var half = mix(R[0], R[1], 0.5), low = mix(R[1], R[2], 0.5), up = sides(S, mid(S, E), E, [R[0], half, R[1]], 1), fore = sides(E, mid(E, H), H, [R[1], low, R[2]], 1);
            tube(up, S, R[0], col, 3, 1); dot(E[0], E[1], R[1] + LW / 2, R[1] + LW / 2, INK); tube(fore, E, R[1] - LW / 2, col, 2); tube(sides(S, mid(S, E), E, [R[0] - LW / 2, half - LW / 2, R[1] - LW / 2], 1), S, 1, col, -1); return;
          }
          tube(sides(S, E, H, R, 0.75), S, R[0], col, 3, 0, L.seam && g && { path: g.path, col: L.seam });
        } };
    }
    function mid(a, b){ return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
    [n, f].forEach(function(l){ l.sides = sides(l.hip, l.knee, [l.ankle[0], l.ankle[1] + (L.long || 0)], L.legs, 0.62); });
    function limb(l, col){ shoe(l, L.shoes[0], L.shoes[1], L.shoes[2]); tube(l.sides, l.hip, L.legs[0], col, 0); }
    // ---- a garment from the neck to a hem h centimetres above the ground ----
    function garment(h, col, o){
      o = o || {}; var y = b.Y - h, fl = o.flare || 0, F = [], G = [], i, hi = Math.max(B.f + 0.4, L.legs[0] + 0.9), lo = -Math.max(B.b + 1.6, L.legs[0] + 0.9), K = B.k || 12.6, p = new Path2D();
      for(i = 0; i <= 6; i++){
        var t = i / 6, yy = -4 + (y + 4) * t;
        for(var a = 0; a < 4; a++) for(var side = (a < 2 ? n : f).sides[a % 2], k = 0; k <= N; k++) if(side[k][1] + b.Y <= yy){ hi = Math.max(hi, side[k][0] - b.X + 0.9); lo = Math.min(lo, side[k][0] - b.X - 0.9); }
        F.push([hi + fl * t * t, yy]); G.push([lo - fl * t * t, yy]);
      }
      p.moveTo(-5, -56.6); p.bezierCurveTo(-9.6, -55.4, -K, -51, -K, -43.6); p.bezierCurveTo(-K, -35, -B.b, -27, -B.b, -19);
      // a coat falls straight from the hip to the hem, the legs only push it out
      if(o.straight) for(i = 1; i < 6; i++){ F[i][0] = Math.max(F[i][0], mix(F[0][0], F[6][0], i / 6)); G[i][0] = Math.min(G[i][0], mix(G[0][0], G[6][0], i / 6)); }
      soft(p, [[-B.b, -19]].concat(G)); var z = F[6]; p.quadraticCurveTo((G[6][0] + z[0]) / 2, y + (o.dip === undefined ? 2.2 : o.dip), z[0], z[1]);
      soft(p, F.reverse().concat([[B.f, -18]])); p.bezierCurveTo(B.f, -27, B.c + 0.2, -32, B.c - 0.2, -39.6); p.bezierCurveTo(B.c - 1, -48, 8.4, -53.4, 5, -56.2); p.closePath();
      ink(p, col); return { path: p, y: y };
    }
    var o = { trunk: trunk, arm: arm, limb: limb, garment: garment, b: b, n: n, f: f, sw: sw, st: st, give: give, B: B, p: p, L: L, t: t, world: world };
    L.draw(o);
  }
  // ---------- a head: L.head = [x, y, size, how far it looks down in degrees] ----------
  function head(o, draw){ var h = o.L.head || [3, -70.6, 1, 0]; at(h[0], h[1], ((o.p.nod || 0) + h[3]) * RAD - 0.6 * RAD * Math.sin(TAU * o.p.s) * (1 - o.st), function(){ if(h[2] !== 1) c.scale(h[2], h[2]); draw(); }); }
  function neck(o){ head(o, function(){ fill(NECK, o.L.skin); line(NECK_LINES, INK); }); }
  var NECK_LINES = P('M-6.4 6C-6.2 10-6.6 14-7.8 19M4 12.4C3.9 14.6 4.2 17.4 4.8 20');
  function face(L, o){
    ink(FACE, L.skin);
    dot(3.9, 3.9, 2.5, 1.8, L.blush || 'rgba(233,110,140,.42)');
    var shut = o && o.blink;
    if(shut) line(P('M4.6-1C5.4-.4 6.4-.4 7.2-1'), INK, 1.1); else { dot(6, -1.1, 1, 1.6, INK); if(L.lash) line(P('M7.1-2.6C5.8-3.2 4.2-2.6 2.8-1.8'), INK, 1.05); }
    line(BROW, L.brow || INK, 1.25); line(SMILE, INK, 1.05);
    if(L.lips) fill(P('M9 5.2C8.2 4.9 7 5.4 6 5.9 6.8 7 7.8 7.5 8.7 7.4z'), L.lips);
  }
  var LOOKS = {
    nouha: { build: 'n', skin: S1, head: [3.4, -74, 0.94, 2.5], shoes: ['slim', W0, W0], legs: [8.6, 6.2, 6.3], long: 1, sleeve: [5.5, 4.7, 4.1], draw: function(o){
      var L = this, far = o.arm(1, '#EE94B0', { to: o.p.grip, w: o.give }), near = o.arm(0, R2, { th: -5, el: 13, k: 0.3 });
      o.trunk(function(){ if(o.give < 0.98) far.hand('open'); far.sleeve(); });
      o.limb(o.f, '#4A4548'); o.limb(o.n, K0);
      o.trunk(function(){
        var g = o.garment(46, R2, { flare: 3.4, straight: 1 });
        line(P('M-2.4-18.6C-3.6-2-5.4 14-7 31M5.8-18.6C6.6-2 8 18 10.4 40'), '#D7839F', 0.95);
        c.save(); c.clip(g.path); fill(P('M-20-23.6H20V-19H-20z'), R3); line(P('M-20-23.6H20M-20-19H20'), INK, 0.9); c.restore(); line(g.path, INK);
        // the laptop hangs from the hand, at the side
        at(near.H[0], near.H[1], 0.06 - near.r * 0.3, function(){ ink(box(-12.6, -15.6, 27, 18.6, 2), '#DEDDE1'); line(P('M-12.2.6H14'), INK, 0.75); });
        at(near.H[0], near.H[1], near.r * 0.5, function(){ ink(HER.hold, L.skin, 1.1); line(HER.fingers, INK, 0.75); }); near.sleeve();
        ink(HER.wrap, K0); line(HER.wrapFolds, '#5C575A', 0.85); 
        at(5, -53, (0.07 + 0.05 * Math.sin(TAU * o.p.s)) * (1 - o.st), function(){ c.translate(-5, 53); ink(HER.end, K0); line(HER.endFolds, '#5C575A', 0.85); });   // it moves a little with the walk
        herHead(o);
      });
    } },
    visitor: { build: 'm', skin: S2, brow: K0, head: [3, -72, 0.96, 0], shoes: ['shoe', K0], legs: [9.2, 6.8, 6], sleeve: [6.4, 5.4, 4.7], seam: '#77727A', draw: function(o){
      var L = this, far = o.arm(1, K1, { th: 2, el: 12, k: 0.55 }), near = o.arm(0, K0, { to: o.p.grip, w: o.give });
      o.trunk(function(){ far.hand('open'); far.sleeve(); });
      o.limb(o.f, '#9C979A'); o.limb(o.n, G2);
      o.trunk(function(){
        neck(o); var g = suit(o, 77, K0, L.seam);
        line(P('M-3.4-55.6C-8.6-46-13-28-14.6-11M-3.4-40C-4-30-4-20-3.4-11'), R3, 1.4); ink(box(-19, -12, 21, 16, 2.4), R3); line(P('M-19-6H2'), INK, 0.9); ink(box(-10.4, -7.6, 3.8, 3.8, 1), W0, 0.9);
        head(o, function(){ face(L, o.p); ink(HAIR.bob, '#4A4347'); line(STRANDS.bob, '#9A9297', 0.9); });
        if(o.give < 0.98) near.hand('open'); near.sleeve(g);
      });
    } },
    // ---------- everyone else ----------
    traveller: { build: 'f', skin: S3, lash: 1, shoes: ['shoe', K0], legs: [9, 6, 4.8], sleeve: [6.2, 5.2, 4.6], step: 53, draw: function(o){
      var L = this, far = o.arm(1, '#C3BEC1', {}), near = o.arm(0, G3, { th: -36, el: 20, k: 0.08 }), H = near.H, w = o.world(H[0], H[1]);
      o.trunk(function(){ far.hand('open'); far.sleeve(); }); o.limb(o.f, K1); o.limb(o.n, K0);
      o.trunk(function(){ neck(o); o.garment(44, G3, { flare: 2.4 }); line(P('M9-28C8-12 8.6 8 11.6 34M-6-8H4'), INK, 0.95);
        head(o, function(){ ink(ring(-11.6, -11.6, 5.2), K1); face(L, o.p); ink(HAIR.back, K1); line(STRANDS.back, '#7D7478', 0.9); ink(EAR, L.skin, 1); }); });
      // the suitcase rolls on the ground: only its handle follows the hand
      at(w[0], 0, 0, function(){ var h = new Path2D(); [-3.6, 3.6].forEach(function(x){ h.moveTo(x, w[1] + 1); h.lineTo(x, -58); }); line(h, INK, 1.4); ink(box(-12, -60, 24, 55, 4), R2); line(P('M-6-54V-11M0-54V-11M6-54V-11'), INK, 0.9); ink(ring(-8, -2.6, 2.6), K0); ink(ring(8, -2.6, 2.6), K0); });
      o.trunk(function(){ near.hand('fist'); near.sleeve(); scarf(R2); ink(P('M4.4-51.6L10-51 11.4-32 6-32.6z'), R2); line(P('M7.4-35.6L7.6-32.4M9.6-35.4L9.8-32.2'), INK, 0.8); });
    } },
    student: { build: 'm', skin: S4, shoes: ['sneaker', R3, W0], legs: [9.6, 7, 6], sleeve: [6.6, 5.6, 4.6], step: 62, draw: function(o){
      var L = this, far = o.arm(1, '#EDE9EB', {}), near = o.arm(0, W0, { to: o.world(5.6, -33), w: 1, sharp: 1 });
      o.trunk(function(){ far.hand('open'); far.sleeve(); });
      o.trunk(function(){ ink(P('M-10-50C-20-53-30-47-31-34L-31-14C-31-8-27-6-22-6L-8-7z'), R2); ink(P('M-30-26C-34-26-36-22-35.6-15-35.4-10-32-7.6-27-7.8L-26-26z'), R1); });
      o.limb(o.f, K1); o.limb(o.n, K0);
      o.trunk(function(){ ink(P('M2-57C-4-61.6-13-60-15-53.6-14.6-49.6-8-48-2-48.6z'), W0); neck(o); o.garment(77, W0, { flare: 0.8 }); line(P('M-10.6 8.6C-3 10.4 4 10.4 10.4 9'), INK, 0.9); line(P('M-3-55.6C3.4-52 6.8-44 5.8-35 5-27 .6-20-6-16'), INK, 5.4); line(P('M-3-55.6C3.4-52 6.8-44 5.8-35 5-27 .6-20-6-16'), R2, 2.9);
        head(o, function(){ face(L, o.p); ink(HAIR.curls, K0); line(STRANDS.curls, '#6A6166', 0.95); ink(EAR, L.skin, 1); }); near.sleeve(); near.hand('fist'); ink(P('M-8-57.4C-2-53 4-53.4 8.4-56.2 9.4-51.4 0-48-9.6-51.4z'), W0); line(P('M5.6-51.8L6.6-43.6M8.4-52.6L9.8-45'), INK, 0.9); });
    } },
    office: { build: 'm', skin: S1, shoes: ['shoe', K0], legs: [10, 7.4, 6.2], sleeve: [6.6, 5.5, 4.8], step: 62, seam: null, draw: function(o){
      var L = this, far = o.arm(1, '#6B666A', {}), near = o.arm(0, G1, { th: 0, el: 12, k: 0.5 });
      o.trunk(function(){ far.hand('open'); far.sleeve(); }); o.limb(o.f, '#6B666A'); o.limb(o.n, G1);
      o.trunk(function(){ neck(o); suit(o, 74, G1, INK, R3);
        head(o, function(){ face(L, o.p); ink(P('M-1.6-1C-1.4 3.4.4 5.6 3 5.4 4.6 5.2 5.4 6.6 6.2 7.4 7.2 7.8 8 7.6 8.6 7.8 8.5 8.6 8.4 9 8.5 9.8 8.6 11.6 8 12.6 6.4 13 3.6 13.6.2 12.4-2 9.6-3.6 7-3.4 2.4-2.8-1z'), K1); line(P('M8.4 6.5C7.6 6.8 6.8 6.7 6.2 6.4'), S1, 0.9); ink(HAIR.crop, K1); line(STRANDS.crop, '#7D7478', 0.9); ink(EAR, L.skin, 1); });
        at(near.H[0], near.H[1] + 6, 0, function(){ line(P('M-4.6 6C-4.4-1 4.4-1 4.6 6'), INK, 1.6); ink(box(-19, 5, 38, 25, 2.6), K0); line(P('M-18 13.6H18'), '#8A8488', 0.95); ink(box(-3, 11, 6, 5, 1), R1, 0.9); }); near.hand('fist'); near.sleeve(); });
    } },
    musician: { build: 'm', skin: S3, shoes: ['sneaker', W0, W0], legs: [9.8, 7.4, 6.6], sleeve: [6.8, 5.8, 4.8], step: 61, draw: function(o){
      var L = this, far = o.arm(1, '#9C979A', {}), near = o.arm(0, G2, {});
      o.trunk(function(){ far.hand('open'); far.sleeve(); });
      o.trunk(function(){ at(-19, -34, -0.16, function(){ ink(P('M-4.6-54C-4.6-57 4.6-57 4.6-54L5-20C12-19 13.6-10 10.6-3.4 9.6-.6 10-.2 11.6 2.4 17 11 14 27 0 27-14 27-17 11-11.6 2.4-10-.2-9.6-.6-10.6-3.4-13.6-10-12-19-5-20z'), K0); line(P('M-8.4 14C-7 20.4-3 22.6 1.6 22.6'), '#7D7478', 1); }); });
      o.limb(o.f, '#E3DFE1'); o.limb(o.n, W0);
      o.trunk(function(){ neck(o); o.garment(78, G2, { flare: 1 }); line(P('M10-30C8.6-16 9-4 10.6 8M-1-14H6V-7H-1z'), INK, 0.95);
        head(o, function(){ face(L, o.p); ink(P('M-11.4-3C-12.4 1.4-11 5-9 6.6-7 6-6 4-5.6 1.4-5.2-1.4-4.4-3.4-2.8-3.6L1.4-5z'), K1); ink(EAR, L.skin, 1); ink(HAIR.beanie, R3); ink(P('M9.4-9.8C10.4-8.6 10.4-6.6 9.4-5.6 3-6.2-5-4-11.4-.8-12.8-1.6-13.6-4-13.2-5.6-6-9 2-10.8 9.4-9.8z'), R2); }); near.hand('open'); near.sleeve(); line(P('M-7-54C2.6-47 8.4-38 10.8-28'), INK, 5); line(P('M-7-54C2.6-47 8.4-38 10.8-28'), K1, 2.6); ink(P('M-6.6-57.6C-1.6-54 4-54 8.4-56.6 10-53 9.6-50 7.6-48 3-51-3-51.6-9-52.6z'), W0); });
    } },
    coffee: { build: 'f', skin: S2, lash: 1, lips: R4, shoes: ['shoe', K0], legs: [8, 5.4, 4.4], sleeve: [6, 5, 4.2], seam: '#77727A', step: 51, draw: function(o){
      var L = this, far = o.arm(1, K1, {}), near = o.arm(0, K0, { th: 6, el: 96, k: 0.05 });
      o.trunk(function(){ far.hand('open'); far.sleeve(); }); o.limb(o.f, S2); o.limb(o.n, S2); 
      o.trunk(function(){ neck(o); o.garment(36, R1, { flare: 4.5, dip: 3 }); line(P('M-3 6C-5 22-6 34-6.6 50M5 8C6 24 7 36 7.6 50'), INK, 0.9);
        var g = o.garment(92, K0, { flare: 0, dip: 0.6 }); ink(P('M2-57C4.4-51 8-45 11.2-39.6 12-44 11-50 8.6-53.6 7-55.4 6-56.2 5-56.8z'), W0); line(P('M10.6-38C9.4-28 8.8-16 9-3'), L.seam, 0.95);
        head(o, function(){ face(L, o.p); at(-6, 0, 0.05 * Math.sin(TAU * o.p.s - 1), function(){ c.translate(6, 0); ink(HAIR.long, '#5A4A50'); line(STRANDS.long, '#A3959B', 0.9); }); });
        at(near.H[0], near.H[1], 0, function(){ at(6.4, -3.4, 0.05, function(){ ink(P('M-4.4-8.6H4.4L3.4 7.6H-3.4z'), W0); ink(P('M-4-3.6H4L3.6 3.6H-3.6z'), R3, 1); ink(box(-5.2, -11, 10.4, 2.8, 1.2), K0); }); }); near.hand('fist'); near.sleeve(g); });
    } },
    elder: { build: 'm', skin: S1, shoes: ['shoe', K0], legs: [10, 7.6, 6.8], sleeve: [6.8, 5.8, 5], step: 46, draw: function(o){
      var L = this, tip = [o.f.x + 17, -Math.max(0, o.f.h - 8) * 0.55], top = [o.b.X + 25 + 2 * o.sw, -84], far = o.arm(1, '#4A4548', { k: 0.6, th: -3, el: 18 }), near = o.arm(0, '#5C575A', { to: [top[0] - 3, top[1] - 5], w: 1 });
      o.trunk(function(){ far.hand('open'); far.sleeve(); }); o.limb(o.f, '#9C979A'); o.limb(o.n, G2);
      o.trunk(function(){ neck(o); o.garment(52, '#5C575A', { flare: 1.4 }); line(P('M10-28C8.8-10 9.4 10 11.4 30M-6-6H3'), INK, 0.95);
        head(o, function(){ face(L, o.p); ink(P('M-1.8-1C-1.6 3.4.4 5 2.8 4.8 4.6 4.4 6.2 4.8 8.6 5 8.8 5.8 7.6 6.6 6.6 7 7.6 7.8 8.4 7.8 8.6 8 8.4 9 8.6 9.6 8.6 10.6 8.4 14.6 5.4 16.8 2 15.6-1.6 14.2-4 10-4.4 5-4.4 2.4-3.6 0-2.8-1z'), W0); ink(P('M-11.4-6.4C-12.6-1.4-11.2 3.4-9 5.4-7 5-6 3.4-5.6 1.4-5.2-1.4-4.4-3.4-2.8-3.6-1.4-3.6-.6-2.4-.2-1L1.2-6.8z'), W0); ink(EAR, L.skin, 1); ink(HAIR.cap, G1); line(P('M-9-11C-4-14.4 3-14.6 7.4-11.6'), INK, 0.9); }); });
      var k = new Path2D(); k.moveTo(tip[0], tip[1]); k.lineTo(top[0], top[1]); k.quadraticCurveTo(top[0] - 0.6, top[1] - 4.4, top[0] - 8, top[1] - 3.4); line(k, INK, 3.6); line(k, R4, 1.5);
      o.trunk(function(){ near.hand('fist'); near.sleeve(); scarf(R2); });
    } },
    architect: { build: 'f', skin: S4, lash: 1, shoes: ['shoe', K0], legs: [10, 8.6, 9.4], long: 1, sleeve: [6.2, 5.2, 4.4], step: 54, draw: function(o){
      var L = this, far = o.arm(1, '#EDE9EB', {}), near = o.arm(0, W0, { th: 2, el: 10, k: 0.12 });
      o.trunk(function(){ far.hand('open'); far.sleeve(); }); o.limb(o.f, '#4A4548'); o.limb(o.n, '#5C575A');
      o.trunk(function(){ neck(o); o.garment(80, W0, { flare: 0 }); line(P('M9.6-30C8.8-18 9 -6 10 7'), INK, 0.95);
        at(1, -4, -0.05, function(){ ink(box(-29, -18, 58, 40, 2), K0); line(P('M-26-14H26V18H-26z'), '#8A8488', 0.9); });
        head(o, function(){ face(L, o.p); ink(HAIR.back, K0); line(STRANDS.back, '#6A6166', 0.9); ink(EAR, L.skin, 1); dot(-2, 5.4, 1.3, 1.3, R2); var t = 0.1 * Math.sin(TAU * o.p.s - 0.9); at(-10.6, -6, t, function(){ ink(P('M2-3.6C-4-7-9-2-9.6 5-10.2 13-8 19-4.6 23.6-3 19-3 14-2.4 9-1.8 4 .6 2 2.4.6z'), K0); ink(box(-1.6, -4, 3.6, 5.6, 1.4), R3, 1); }); });
        near.hand('fist'); near.sleeve(); ink(P('M-6-57.8C-1-54.6 4-54.6 8-57 9.6-53 9.4-49.6 8.6-47 4-50-4-51-8.8-52.4z'), W0); });
    } },
    flowers: { build: 'f', skin: S2, lash: 1, lips: R4, shoes: ['sneaker', K0, W0], legs: [9, 6.4, 5.4], sleeve: [6.4, 5.4, 4.4], step: 52, draw: function(o){
      var L = this, far = o.arm(1, '#EDE9EB', {}), near = o.arm(0, W0, { th: 2, el: 100, k: 0.06 }), H = near.H;
      o.trunk(function(){ far.hand('open'); far.sleeve(); }); o.limb(o.f, W0); o.limb(o.n, W0);
      o.trunk(function(){ neck(o); o.garment(80, W0, { flare: 0 }); c.save(); c.beginPath(); c.rect(-90, -36, 180, 160); c.clip(); o.garment(24, K0, { flare: 3.4, dip: 3 }); c.restore(); line(P('M-11.4-36H11.4'), INK, 1.4); line(P('M4 4C6 22 7.4 40 8 58M-4 4C-5 22-6 40-7 56'), '#77727A', 0.9);
        head(o, function(){ face(L, o.p); ink(HAIR.bob, K1); line(STRANDS.bob, '#7D7478', 0.9); line(P('M-1.6-16.6C-5-12-6-6.6-5.4-1.4'), INK, 4); line(P('M-1.6-16.6C-5-12-6-6.6-5.4-1.4'), R2, 1.9); });
        at(H[0] + 5, H[1] - 6, 0.22, function(){ [[-8, -20], [8, -20], [0, -26], [-4, -13], [6, -12], [13, -14], [-12, -12]].forEach(function(q, i){ line(P('M0 6L' + q[0] + ' ' + q[1]), '#4A4548', 1); }); [[-8, -20, R2], [8, -20, W0], [0, -26, R3], [-3, -14, W0], [6, -12, R2], [14, -14, R3], [-13, -12, R3]].forEach(function(q){ var b = new Path2D(); for(var i = 0; i < 5; i++){ var a = i * TAU / 5; b.moveTo(q[0] + Math.cos(a) * 2.6 + 2.5, q[1] + Math.sin(a) * 2.6); b.arc(q[0] + Math.cos(a) * 2.6, q[1] + Math.sin(a) * 2.6, 2.5, 0, TAU); } line(b, INK, 1.8); fill(b, q[2]); dot(q[0], q[1], 1.5, 1.5, q[2] === W0 ? R3 : W0); }); ink(P('M-12-8L0 17 13-9C8-5 4-8 1-5-3-8-7-4-12-8z'), R1); line(P('M-4-5L0 14M6-6L1 13'), INK, 0.8); });
        near.sleeve(); near.hand('fist'); line(P('M7.4-36C7-44 4-51-1-55.4'), INK, 3.6); });
    } },
    engineer: { build: 'm', skin: S3, brow: K0, shoes: ['shoe', K1], legs: [10.2, 7.8, 7], sleeve: [6.8, 5.8, 5], step: 61, draw: function(o){
      var L = this, far = o.arm(1, '#C3BEC1', { th: 10, el: 72, k: 0.06 }), near = o.arm(0, G3, {});
      o.trunk(function(){ at(far.H[0] + 2, far.H[1] - 2, 0.5, function(){ ink(box(-3.6, -26, 7.2, 52, 1.6), W0); ink(box(-3.6, -26, 7.2, 3.4, 1.6), R1, 1); ink(box(-4, -2, 8, 4, 1), K0, 1); }); far.hand('fist'); far.sleeve(); }); o.limb(o.f, '#4A4548'); o.limb(o.n, '#5C575A');
      o.trunk(function(){ neck(o); o.garment(78, G3, { flare: 0.8 }); var g = o.garment(82, R3, { flare: 0.4 }); c.save(); c.clip(g.path); fill(P('M-20-18H20V-12H-20zM-9-60H-3V-18H-9z'), W0); line(P('M-20-18H20M-20-12H20M-9-60V-18M-3-60V-18'), INK, 0.9); c.restore(); line(g.path, INK);
        head(o, function(){ face(L, o.p); ink(P('M-11-4C-12-1-11 3-9 5.4-7.4 5-6.2 3.6-5.6 1.4-5.2-1.4-4.4-3.4-2.8-3.6-1.4-3.6-.6-2.4-.2-1L1.2-5.6z'), K0); ink(EAR, L.skin, 1); ink(P('M-12.8-5C-13.6-12-8.6-18-1.4-18 5.4-18 9.8-13.4 10-8.2 12.4-8 14.4-7.2 14.8-5.8 9-6-6-4.4-12.8-5z'), W0); line(P('M-5.6-16.8C-6.4-13-6.2-9-5.4-5.4M1.8-17.6C2.4-14 2.6-10.6 2.4-7'), INK, 0.95); });
        near.hand('open'); near.sleeve(); ink(P('M-6-57.8C-1-54.6 4-54.6 8-57 9.6-53.6 9.4-51 8.6-49 4-51.6-3-52-8-53z'), G3); });
    } },
    parent: { build: 'f', skin: S1, lash: 1, shoes: ['shoe', K0], legs: [9.4, 6.8, 5.8], sleeve: [6.4, 5.4, 4.6], step: 52, kid: 1, draw: function(o){
      var L = this, hold = [o.b.X + 13 + 1.4 * o.sw, -78], far = o.arm(1, '#4A4548', {}), near = o.arm(0, '#5C575A', { to: [hold[0] - 1, hold[1] - 6], w: 1 });
      o.trunk(function(){ far.hand('open'); far.sleeve(); }); o.limb(o.f, '#C3BEC1'); o.limb(o.n, G3);
      o.trunk(function(){ neck(o); o.garment(66, '#5C575A', { flare: 1 }); line(P('M9.6-28C8.6-12 9-2 10.4 20M-6-4H3'), INK, 0.95);
        head(o, function(){ ink(ring(-12, 1.6, 4.6), '#8A7A80'); face(L, o.p); ink(HAIR.back, '#8A7A80'); line(STRANDS.back, '#CFC5C9', 0.9); ink(EAR, L.skin, 1); });
        near.sleeve(); near.hand('fist'); ink(P('M-6-57.8C-1-54.6 4-54.6 8-57 9.6-53.6 9.4-51 8.6-49 4-51.6-3-52-8-53z'), R2); });
      if(o.p.child) return;
      // the child: the same walk, smaller and quicker, hand in hand
      var z = 0.6, X = o.b.X + 27, sk = o.p.s * L.step / (58 * z) + 0.4, plan = straight(58);
      c.save(); c.translate(X, 0); c.scale(z, z); c.translate(-plan.X(sk), 0); person({ look: LOOKS.child, plan: plan, s: sk, t: o.t, hold: [(hold[0] - X) / z + plan.X(sk) + 2, hold[1] / z + 6] }); c.restore();
    } },
    child: { build: 'm', skin: S1, shoes: ['sneaker', K0, W0], legs: [9.6, 7.4, 6.6], sleeve: [6.4, 5.6, 5], draw: function(o){
      var L = this, far = o.arm(1, '#E08CA8', { to: o.p.hold, w: 1, direct: 1 }), near = o.arm(0, R2, {});
      o.trunk(function(){ far.sleeve(); far.hand('fist'); });
      o.trunk(function(){ ink(P('M-9-46C-17-48-24-43-24.6-32L-24.6-14C-24.6-9-21-7.6-17-7.6L-8-8z'), W0); }); o.limb(o.f, K1); o.limb(o.n, K0);
      o.trunk(function(){ neck(o); o.garment(74, R2, { flare: 1.4 }); line(P('M-4-54C2-50 5-42 4-34 3-26 0-20-6-17'), INK, 5); line(P('M-4-54C2-50 5-42 4-34 3-26 0-20-6-17'), W0, 2.6);
        at(0, -3, 0, function(){ head(o, function(){ c.scale(1.34, 1.34); c.translate(0, -1.5); face(L, o.p); ink(HAIR.crop, '#5A4A50'); line(STRANDS.crop, '#A3959B', 0.9); ink(EAR, L.skin, 1); }); }); near.hand('open'); near.sleeve(); });
    } }
  };
  function scarf(col){ ink(P('M-7.4-58C-2-54.6 4-54.8 8.6-57.4L10.6-51C4-47.2-4-47-10-50.4z'), col); line(P('M-7.6-54C-2-51.4 4-51.4 9.4-53.8'), INK, 0.85); }
  // a jacket open on a white shirt
  function suit(o, h, col, seam, tie){
    var g = o.garment(h, col, { flare: 0.6, dip: 1 });
    ink(P('M1.6-57.6C3.4-50 7-42 10.8-36.4 12.2-40 11.6-46 9.4-50.6 8.2-53.4 6.6-55.6 5-56.8z'), W0);
    if(tie) ink(P('M6.6-54L9.4-51.6C11.4-47 11.8-42 10.8-37.4L8-42.6z'), tie, 1);
    line(P('M1.2-56.6C1-49 5-41 10.4-35 9.6-26 9.2-12 10.2 6M-1.8-50.6C1-49.2 2.4-47.4 3-45.2'), seam, 0.95); return g;
  }

  // ---------- the handshake: 0, 0 is where the two palms meet. The hand of the person on the left is in front ----------
  var PALM = P('M12-4C8.6-5.2 4.4-5.6.8-4.8L-4-2.6-4 4.2C1.6 5.6 7.8 5 12 3.6z');
  var OVER = P('M-12-3.8C-8.6-5.2-4.6-5.8-1-5.2 2.8-4.6 6.4-3.2 8.2-1.2 9.4.6 8.6 2.8 6.6 3.8 3 5.2-2.4 5.4-6.4 5-8.8 4.6-10.6 4-12 3.4z');
  var THUMB = P('M-6.8-4.6C-4.8-7.6-.4-9.4 2.8-8.6 5-8 4.8-6.2 3-5.4.4-4.2-3.4-3.6-6.8-4.6z'), FINGER_LINES = P('M2.2-1.6C4.2-1.2 6-.4 7.6.8M1.6 1C3.6 1.2 5.4 1.8 6.8 2.8');
  var TIPS = [P('M-8.2 5.6C-8.6-.2-5.4-.2-5.4 2.8V5.9z'), P('M-5.6 6C-6 .2-2.8.2-2.8 3V6.2z'), P('M-3 6.1C-3.3.6-.2.6-.2 3.4V5.9z')];
  function handshake(left, right){
    ink(PALM, right); ink(OVER, left); line(FINGER_LINES, INK, 0.9); ink(THUMB, left);
    TIPS.forEach(function(t){ ink(t, right, 1); });
  }

  // ---------- the scene: one lane walks left, one walks right, and two people stop in the middle ----------
  var foot = document.getElementById('contact'), cv = document.getElementById('crossing'), still = window.matchMedia('(prefers-reduced-motion: reduce)');
  c = cv.getContext('2d');
  var LANES = [
    { way: -1, y: -5, v: 86, who: ['traveller', 'elder', 'flowers', 'architect', 'coffee'], off: [0, 0.2, -0.12, 0.16, 0] },
    { way: 1, y: -2, v: 102, who: ['student', 'parent', 'office', 'musician', 'engineer'], off: [0, -0.18, 0.2, -0.06, 0] }
  ];
  var K = 5, PACE = 1.75, LATE = 0.4, MEET = (K + 0.25 + LATE) / PACE, HALF = 45, WRIST = 11.5, HIGH = -104;   // steps, steps per second, seconds, centimetres
  var YOU = stopping(61, K, 24, 1.5, 89.5, 0.6), ME = stopping(57, K, 23, 0.5, 89.9, 1), W, H, k, T = 0, shook = MEET;
  function layout(){
    var r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; if(!W) return;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); k = (H - 12) / 188;
  }
  function put(x, y, way, p, plan){ c.save(); c.translate(x, y); c.scale(k * way, k); if(plan) c.translate(-plan.X(p.s), 0); person(p); c.restore(); }
  function paint(){
    if(!W) return; c.clearRect(0, 0, W, H);
    var G = H - 2, mid = W / 2;
    LANES.forEach(function(l){
      // in centimetres from the middle. When the two shake hands, nobody is behind them: a wide gap is there at that moment
      var loop = W / k + 156, n = loop < 900 ? 1 : Math.min(l.who.length, Math.round(loop / 450)), gap = Math.min(760, loop * 0.6), go = l.v * (T - MEET - 0.7);
      for(var i = 0; i < n; i++){
        var x = n > 1 ? l.way * 94 + gap / 2 + (loop - gap) * (i + (i < n - 1 ? l.off[i] : 0)) / (n - 1) : l.way * 230, raw = loop / 2 + x + l.way * go, round = Math.floor(raw / loop);
        var id = i - n * round, look = LOOKS[l.who[(id % 5 + 5) % 5]];   // whoever leaves on one side is replaced by somebody else on the other
        if(!look.plan) look.plan = straight(look.step);
        put(mid + (raw - round * loop - loop / 2) * k, G + l.y * k, l.way, { look: look, plan: look.plan, s: 40 + go / look.step + id * 0.37, t: T + i }, look.plan);
      }
    });
    // the others stay a little paler, so the eye goes to the two who meet
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,.42)'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
    var t = T - MEET, give = ease((t + 0.85) / 0.85), q = T - shook, soft = shook > MEET ? 0.6 : 1, dy = t > 0 && q > 0 && q < 2.4 ? -3.6 * soft * Math.sin(TAU * 1.9 * q) * Math.exp(-1.5 * q) : 0;
    var nod = t > 0 ? 1.5 + 3 * Math.sin(Math.PI * clamp(t / 1.1)) + Math.sin(T * 0.9) : 0;
    put(mid - HALF * k, G, 1, { look: LOOKS.visitor, plan: YOU, s: T * PACE, t: T, give: give, grip: [HALF - WRIST, HIGH + dy], nod: nod, blink: (T + 1.3) % 4.1 < 0.13 });
    put(mid + HALF * k, G, -1, { look: LOOKS.nouha, plan: ME, s: T * PACE - LATE, t: T + 2, give: give, grip: [HALF - WRIST, HIGH + dy], nod: nod, blink: T % 3.6 < 0.13 });
    if(give > 0.985){ c.save(); c.translate(mid, G + (HIGH + dy) * k); c.scale(k, k); handshake(S2, S1); c.restore(); }
  }
  var seen = 0, raf = 0, last = 0;
  function frame(now){ raf = 0; if(!seen || still.matches) return; T += Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; if(T - shook > 11) shook = T; paint(); raf = requestAnimationFrame(frame); }
  function go(){ if(seen && !raf && !still.matches){ last = performance.now(); raf = requestAnimationFrame(frame); } }
  function redo(){ layout(); if(still.matches) T = MEET + 1; paint(); }
  // the Feedback button never stands in front of the people: as they come up, it goes up with them
  var button = document.getElementById('fbOpen'), near = false;
  function lift(){ if(button) button.style.setProperty('--lift', (near ? Math.round(Math.max(0, Math.min(H, window.innerHeight - cv.getBoundingClientRect().top))) : 0) + 'px'); }
  window.addEventListener('scroll', function(){ if(near) lift(); }, { passive: true });
  window.addEventListener('resize', lift);
  new IntersectionObserver(function(es){ var e = es[es.length - 1]; near = e.isIntersecting; seen = near && (T > 0 || e.intersectionRatio > 0.55); lift(); go(); }, { threshold: [0, 0.6] }).observe(cv);
  new ResizeObserver(redo).observe(cv);
  still.addEventListener('change', function(){ redo(); go(); });
  foot.querySelectorAll('a[href^="mailto:"]').forEach(function(a){ a.addEventListener('pointerenter', again); a.addEventListener('focus', again); });
  function again(){ if(T - MEET > 2.5 && T - shook > 2) shook = T; }
})();
