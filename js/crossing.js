// The footer. People walk past, each going their own way. In the middle, the visitor and Nouha (black hijab, short pink shirt, a laptop at the side)
// walk towards each other, stop and shake hands. Then the visitor turns around, and they walk on together to the visitor's side
// and talk. Then it starts again. Behind them stands one big faint sentence. A flat drawing, only in black, grey, white and pink.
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
  // walks up, stops with one foot in front of the other (x = 0, from the clock s = K + REST on), and later goes on with steps of G centimetres
  // gap: between the two feet, lean: how far the hip is in front of the middle of the feet, Y: height of the hip, soft: how much lower the hip of the front leg is (it bends that knee), go: the first two steps of the way on
  var REST = 0.23, G = 59;
  function meeting(L, K, gap, lean, Y, soft, go){
    var back = -gap / 2 - lean, front = gap / 2 - lean, one = front + go[0] * G, two = one + go[1] * G;
    return { L: G, K: K, Y: Y, soft: soft, end: two,
      F: function(k){ return k < K ? back - (K - 1 - k) * L : k === K ? front : k === K + 1 ? one : two + (k - K - 2) * G; },
      X: function(s){
        var u = s - K; if(u <= -1) return back + (u + 0.5) * L;
        if(u <= REST) return herm(back - L / 2, 0, L * (1 + REST), 0, (u + 1) / (1 + REST));
        if(u < 2) return herm(0, (one + two) / 2, 0, go[1] * G * (2 - REST), (u - REST) / (2 - REST));
        if(u < 3) return herm((one + two) / 2, two + G / 2, go[1] * G, G, u - 2);
        return two + (u - 2.5) * G;
      },
      dip: function(s){ var u = s - K - REST; return u > 0 && u < 2 ? 1.2 * Math.sin(Math.PI * u / 2) : 0; },   // the hip sinks a little when setting off
      still: function(s){ return s <= K + REST ? ease((s - K + 1) / (1 + REST)) : 1 - ease((s - K - REST) / 1.2); } };
  }
  function leg(plan, s, side){
    var L = plan.L, q = L / 60, k = 2 * Math.floor((s - side) / 2) + side, ph = (s - k) / 2, X = plan.X(s), st = plan.still(s), x, h, pitch, toe;
    if(ph < OFF){ pitch = roll((X - plan.F(k)) / q); var a = ankle(pitch); x = plan.F(k) + a[0]; h = a[1]; toe = pitch < 0 ? -pitch * 0.94 : 0; }
    else {
      var u = (ph - OFF) / (1 - OFF), p0 = roll((plan.X(k + 2 * OFF) - plan.F(k)) / q), p1 = roll((plan.X(k + 2) - plan.F(k + 2)) / q), a0 = ankle(p0), a1 = ankle(p1), x0 = plan.F(k) + a0[0], x1 = plan.F(k + 2) + a1[0], D = x1 - x0, w = clamp(-p0 / 54);   // w: 1 in the middle of a walk, 0 for the first step from standing, which stays lower
      x = herm(x0, x1, 0.5 * D, 0.1 * D, u); h = keys([0, a0[1], 0.25, mix(13.6, 19.5, w), 0.6, 11.6, 0.85, 10.4, 1, a1[1]], u);
      pitch = keys([0, p0, 0.12, mix(-8, p0 - 6, w), 0.5, mix(-10, -14, w), 0.78, p1 * 0.5, 1, p1], u); toe = -p0 * 0.94 * (1 - ease(u / 0.35));
    }
    return { x: x, h: h, pitch: pitch, toe: toe, ph: ph };
  }
  // the whole lower body: hip, two legs (0 = near, 1 = far)
  function body(plan, s, t){
    // standing: the weight moves a little from one foot to the other
    var st = plan.still(s), X = plan.X(s) + 0.7 * Math.sin((t || 0) * 0.6) * st, Y = mix(89.7 - 1.1 * Math.cos(TAU * s), plan.Y || 90.6, st) - (plan.dip ? plan.dip(s) : 0), o = { X: X, Y: Y, st: st, swing: Math.cos(Math.PI * s) * (1 - st), legs: [] };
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
  function slab(x, y, w, h, r){ var p = new Path2D(); p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); return p; }   // not kept: for sizes that change
  function box(x, y, w, h, r){ var id = 'box ' + [x, y, w, h, r]; return made[id] || (made[id] = slab(x, y, w, h, r)); }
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
  // the ink runs along both sides and the cuff, from point "from" on: the shoulder itself has no line. back: the line at the back starts at the shoulder
  function tube(q, a, r, col, from, open, seam, back){
    var L = q[0], R = q[1], i;
    c.beginPath(); c.moveTo(L[0][0], L[0][1]); for(i = 1; i <= N; i++) c.lineTo(L[i][0], L[i][1]); for(i = N; i >= 0; i--) c.lineTo(R[i][0], R[i][1]);
    c.closePath(); c.fillStyle = col; c.fill(); c.beginPath(); c.arc(a[0], a[1], r, 0, TAU); c.fill(); if(from < 0) return;
    c.beginPath(); c.moveTo(L[from][0], L[from][1]); for(i = from + 1; i <= N; i++) c.lineTo(L[i][0], L[i][1]);
    if(open) c.moveTo(R[N][0], R[N][1]); for(i = open ? N - 1 : N; i >= (back ? 0 : from); i--) c.lineTo(R[i][0], R[i][1]);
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
    } else if(kind === 'slim'){   // a longer trainer with laces
      ink(path([[-5.6, -3.4], [-6.2, 0, -7.4, 2.4, -7.2, 5.6], [2, 6.2], [12, 6], [20.4, 5.4], [20.6, 2.6, 18.2, 1.2, 14.6, 0.6], [10.6, 0, 8, -2, 5.6, -4.6]]), col, 1.2);
      ink(path([[-7.3, 4.6], [-7.8, 7, -7.2, 8, -5.8, 8], [4, 8], [12, 8], [18.6, 8], [21.6, 8, 21.8, 5.8, 20.6, 4.4], [13, 5.8], [4, 5.4]]), sole, 1.1);
      line(path([[12.6, 0.8], [14.2, 2, 14.6, 3.6, 14.2, 5.2], [14.6, 3.6, 14.2, 2, 12.6, 0.8]]), G1, 0.6);
      line(path([[8.2, -0.6], [6.8, 1.2], [8.2, -0.6]]), G1, 0.8); line(path([[10.4, 0.4], [9.2, 2.2], [10.4, 0.4]]), G1, 0.8);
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

  // ---------- the sentence behind the people, in tall capitals that stand on the bottom edge ----------
  // the letters are drawn here, with the same thickness everywhere: a font that is stretched gets thick bars and thin stems
  // each letter: its width (1 = a normal one) and its lines in a box of w x h, b = thickness of the line, r = radius of the round ends
  var ABC = {
    A: [1.12, function(w, h, b){ var m = w / 2, t = b * 0.42, y = h * 0.7, d = (m - t - b / 2) * 0.7; return ['M', b / 2 - (m - t - b / 2) * 0.04, h * 1.04, 'L', m - t, 0, 'M', w - b / 2 + (m - t - b / 2) * 0.04, h * 1.04, 'L', m + t, 0, 'M', m - t - d, y, 'H', m + t + d]; }],
    B: [1, function(w, h, b, r){ var x = b / 2, X = w - b / 2, y = h * 0.485; return ['M', x, b / 2, 'H', X - r, 'Q', X, b / 2, X, b / 2 + r, 'V', y - r, 'Q', X, y, X - r, y, 'H', x, 'M', X - r, y, 'Q', X, y, X, y + r, 'V', h - b / 2 - r, 'Q', X, h - b / 2, X - r, h - b / 2, 'H', x, 'M', x, 0, 'V', h]; }],
    C: [1, function(w, h, b, r){ var x = b / 2, X = w - b / 2; return ['M', X, h * 0.33, 'V', x + r, 'Q', X, x, X - r, x, 'H', x + r, 'Q', x, x, x, x + r, 'V', h - x - r, 'Q', x, h - x, x + r, h - x, 'H', X - r, 'Q', X, h - x, X, h - x - r, 'V', h * 0.67]; }],
    D: [1, function(w, h, b, r){ var x = b / 2, X = w - b / 2; return ['M', x, 0, 'V', h, 'M', x, x, 'H', X - r, 'Q', X, x, X, x + r, 'V', h - x - r, 'Q', X, h - x, X - r, h - x, 'H', x]; }],
    E: [0.84, function(w, h, b){ return ['M', w, b / 2, 'H', b / 2, 'V', h - b / 2, 'H', w, 'M', b / 2, h * 0.485, 'H', w * 0.93]; }],
    H: [1, function(w, h, b){ return ['M', b / 2, 0, 'V', h, 'M', w - b / 2, 0, 'V', h, 'M', b / 2, h * 0.485, 'H', w - b / 2]; }],
    I: [0, function(w, h, b){ return ['M', b / 2, 0, 'V', h]; }],
    M: [1.42, function(w, h, b){ return ['M', b / 2, h, 'V', 0, 'M', w - b / 2, h, 'V', 0, 'M', b / 2, -h * 0.02, 'L', w / 2, h * 0.7, 'L', w - b / 2, -h * 0.02]; }],
    N: [1.1, function(w, h, b){ return ['M', b / 2, h, 'V', 0, 'M', w - b / 2, 0, 'V', h, 'M', b / 2, -h * 0.02, 'L', w - b / 2, h * 1.02]; }],
    O: [1, function(w, h, b, r){ var x = b / 2, X = w - b / 2; return ['M', x, x + r, 'Q', x, x, x + r, x, 'H', X - r, 'Q', X, x, X, x + r, 'V', h - x - r, 'Q', X, h - x, X - r, h - x, 'H', x + r, 'Q', x, h - x, x, h - x - r, 'Z']; }],
    P: [1, function(w, h, b, r){ var x = b / 2, X = w - b / 2, y = h * 0.54; return ['M', x, h, 'V', 0, 'M', x, x, 'H', X - r, 'Q', X, x, X, x + r, 'V', y - r, 'Q', X, y, X - r, y, 'H', x]; }],
    R: [1, function(w, h, b, r){ var x = b / 2, X = w - b / 2, y = h * 0.485; return ['M', x, h, 'V', 0, 'M', x, x, 'H', X - r, 'Q', X, x, X, x + r, 'V', y - r, 'Q', X, y, X - r, y, 'H', x, 'M', X - r, y, 'Q', X, y, X, y + r, 'V', h]; }],
    S: [1, function(w, h, b, r){ var x = b / 2, X = w - b / 2; return ['M', X, h * 0.3, 'V', x + r, 'Q', X, x, X - r, x, 'H', x + r, 'Q', x, x, x, x + r, 'V', h * 0.33, 'C', x, h * 0.48, X, h * 0.52, X, h * 0.67, 'V', h - x - r, 'Q', X, h - x, X - r, h - x, 'H', x + r, 'Q', x, h - x, x, h - x - r, 'V', h * 0.7]; }],
    T: [0.94, function(w, h, b){ return ['M', 0, b / 2, 'H', w, 'M', w / 2, 0, 'V', h]; }],
    U: [1, function(w, h, b, r){ var x = b / 2, X = w - b / 2; return ['M', x, 0, 'V', h - x - r, 'Q', x, h - x, x + r, h - x, 'H', X - r, 'Q', X, h - x, X, h - x - r, 'V', 0]; }],
    V: [1.12, function(w, h, b){ var m = w / 2, t = b * 0.42; return ['M', b / 2 - (m - t - b / 2) * 0.04, -h * 0.04, 'L', m - t, h, 'M', w - b / 2 + (m - t - b / 2) * 0.04, -h * 0.04, 'L', m + t, h]; }],
    W: [1.86, function(w, h, b){ var t = b * 0.36, q = w * 0.27, m = w / 2; return ['M', b / 2, 0, 'L', q - t, h, 'M', m - t, 0, 'L', q + t, h, 'M', m + t, 0, 'L', w - q - t, h, 'M', w - b / 2, 0, 'L', w - q + t, h]; }],
    Y: [1.1, function(w, h, b){ var m = w / 2; return ['M', b / 2, -h * 0.01, 'L', m, h * 0.56, 'L', w - b / 2, -h * 0.01, 'M', m, h * 0.52, 'V', h]; }],
    '?': [0.92, function(w, h, b, r){ var x = b / 2, X = w - b / 2, m = w / 2; return ['M', x, h * 0.27, 'V', x + r, 'Q', x, x, x + r, x, 'H', X - r, 'Q', X, x, X, x + r, 'V', h * 0.36, 'C', X, h * 0.48, m, h * 0.5, m, h * 0.6, 'V', h * 0.78, 'M', m, h - b * 1.15, 'V', h]; }]
  };
  // how wide a line of text is: [in letters of width 1, in thicknesses of the line]
  var NEXT = 0.95, WORD = [0.7, 1];
  function measure(text){
    var a = 0, f = 0;
    text.split('').forEach(function(q, i){ if(q === ' '){ a += WORD[0]; f += WORD[1]; return; } a += ABC[q][0]; if(q === 'I') f++; if(i && text[i - 1] !== ' ') f += NEXT; });
    return [a, f];
  }
  // one line of text as the path of its strokes. Every letter starts and ends on a whole pixel
  function write(text, x, w, h, b){
    var out = '';
    text.split('').forEach(function(q, i){
      if(q === ' '){ x += WORD[0] * w + WORD[1] * b; return; }
      if(i && text[i - 1] !== ' ') x += b * NEXT;
      var end = x + (q === 'I' ? b : ABC[q][0] * w), left = Math.round(x), v = Math.round(end) - left, n = 0, cmd;
      ABC[q][1](v, h, b, Math.min((v - b) / 2, h * 0.2)).forEach(function(d){
        if(typeof d === 'string'){ cmd = d; n = 0; out += d; } else { out += ' ' + (cmd === 'V' || (cmd !== 'H' && n % 2) ? d : d + left).toFixed(1); n++; }
      });
      x = end;
    });
    return out;
  }
  // the two halves of the sentence, left and right of the two who meet. Each half = [in one line, in two lines]
  // free: the room it leaves from the middle to each side, for the two people
  function sentence(halves, W, H, free){
    var edge = W < 600 ? 12 : 24, room = W / 2 - free - edge, thick = 0.27, n, w, b, gap, h;
    for(n = 1; n < 3; n++){   // two lines when the letters of one line would be too narrow to read
      w = Math.min.apply(0, halves[0][n - 1].concat(halves[1][n - 1]).map(function(text){ var z = measure(text); return room / (z[0] + z[1] * thick); }));
      b = Math.max(3, Math.round(w * thick)); gap = Math.round(b * 1.7); h = (H - gap * (n - 1)) / n; if(w > h * 0.1) break;
    }
    n = Math.min(n, 2);
    return halves.map(function(half, right){
      return half[n - 1].map(function(text, i){
        var z = measure(text), v = Math.min((room - z[1] * b) / z[0], w * 1.36), long = z[0] * v + z[1] * b;
        return '<svg y="' + (i * (h + gap)).toFixed(1) + '" width="' + W + '" height="' + h.toFixed(1) + '"><path d="' + write(text, right ? W / 2 + free : W / 2 - free - long, v, h, b) + '" stroke-width="' + b + '"/></svg>';
      }).join('');
    }).join('');
  }

  // ---------- Nouha, drawn after a picture: a soft black hijab with one long end, a short pink shirt, wide black trousers, white trainers, a laptop at the side ----------
  var ROSE = '#FDACC5', SEAM = '#86465B', CLOTH = '#242023', FOLD = '#0B0A0B', HER = {
    // the head: 0, 0 in the middle of the skull
    face: P('M8.4-5.4C8.4-5.2 8.4-4.7 8.3-4.1C8.3-3.5 8.2-2.3 8.2-1.8C8.2-1.3 8.1-1.3 8.1-1C8.2-.7 8.2-.4 8.3-.1C8.4.2 8.6.5 8.8.8C8.9 1.1 9.2 1.4 9.4 1.7C9.6 2 9.9 2.1 10.1 2.4C10.2 2.6 10.3 2.9 10.3 3.1C10.3 3.3 10.2 3.6 10.1 3.8C9.9 3.9 9.6 4.1 9.4 4.2C9.2 4.3 9 4.4 8.9 4.5C8.8 4.6 8.9 4.8 8.9 4.9C8.9 5.1 9 5.3 9.1 5.5C9.1 5.7 9.3 5.8 9.3 6C9.2 6.1 9.1 6.3 9 6.5C8.9 6.6 8.7 6.8 8.6 6.9C8.6 6.9 8.7 7.2 8.7 7.4C8.8 7.5 8.7 7.7 8.7 7.9C8.6 8 8.5 8.2 8.4 8.3C8.3 8.5 8.1 8.6 8.1 8.8C8 9 8 9.1 8 9.4C8 9.6 8 9.9 8 10.2C7.9 10.4 7.9 10.7 7.8 10.9C7.7 11.2 7.5 11.4 7.2 11.5C7 11.7 6.7 11.8 6.3 11.8C5.9 11.8 5.5 11.7 5 11.6C4.5 11.5 4 11.4 3.4 11.2C2.8 11 2 10.7 1.4 10.4C.8 10 .3 9.6-.2 9.1C-.7 8.5-1.4 7.5-1.7 7.2L-2.2 3.8L2.7-4.1L6.6-7.2L8.4-5.4z'),
    white: P('M5.85-.82C5.71-.8 5.32-.82 5-.69C4.68-.56 4.13-.15 3.95-.04C3.99.09 4 .52 4.15.75C4.3.97 4.56 1.18 4.87 1.33C5.17 1.49 5.8 1.61 5.98 1.66L5.85-.82z'), lash: P('M7.03-1.15C6.95-1.11 6.77-.94 6.57-.92C6.37-.91 6.11-1.08 5.85-1.05C5.59-1.03 5.31-.89 5-.76C4.69-.62 4.38-.32 4.02-.24C3.66-.15 3.04-.26 2.84-.27'), shut: P('M7.16.35C7.01.43 6.59.72 6.24.81C5.89.9 5.46.95 5.07.88C4.67.8 4.24.53 3.89.35C3.54.18 3.13-.08 2.97-.17'),
    lidLine: P('M6.47-1.74C6.36-1.76 6.06-1.85 5.82-1.84C5.57-1.82 5.25-1.75 5-1.64C4.75-1.53 4.55-1.36 4.35-1.18C4.14-1 3.86-.67 3.76-.56'), farLash: P('M8.34-.76L9.12-1.15'), brow: P('M7.03-3.05C6.93-3.1 6.69-3.27 6.44-3.34C6.19-3.42 5.89-3.51 5.52-3.51C5.15-3.51 4.64-3.45 4.22-3.34C3.79-3.23 3.18-2.93 2.97-2.85'),
    lipUp: P('M9.12 5.98C9.01 5.94 8.77 5.72 8.47 5.75C8.16 5.78 7.68 6.05 7.29 6.17C6.9 6.29 6.31 6.42 6.11 6.47C6.31 6.54 6.87 6.86 7.29 6.93C7.7 6.99 8.38 6.87 8.6 6.86L9.12 5.98z'), lipLow: P('M8.53 6.89C8.32 6.91 7.68 7.05 7.29 6.99C6.9 6.94 6.36 6.64 6.18 6.57C6.26 6.72 6.5 7.24 6.7 7.48C6.9 7.73 7.14 7.91 7.35 8.04C7.57 8.17 7.81 8.28 8.01 8.27C8.2 8.25 8.44 8.17 8.53 7.94C8.62 7.71 8.53 7.07 8.53 6.89z'), smile: P('M8.53 6.86C8.35 6.87 7.79 6.95 7.45 6.93C7.11 6.9 6.75 6.79 6.5 6.7C6.26 6.6 6.07 6.42 5.98 6.37'),
    scarf: P('M8.4-3.1C8.5-3.7 9-6 9-7.2C9.1-8.3 9.1-9.2 8.8-9.9C8.6-10.5 8.5-10.4 7.4-11.2C6.3-12 4.1-13.8 2.2-14.6C.3-15.4-2-15.9-4.1-15.8C-6.2-15.7-8.6-15.2-10.5-14.1C-12.4-13-14.2-11.2-15.5-9.2C-16.8-7.3-17.5-5-18.3-2.3C-19.1.4-20 4.4-20.2 6.8C-20.4 9.2-20.1 10.6-19.7 12.2C-19.3 13.8-18.1 15.6-17.8 16.3C-17.2 16.8-15.7 18.7-13.8 19.3C-11.9 19.9-8.3 19.7-6.4 19.7C-4.4 19.6-3.3 19.4-2.3 18.9C-1.2 18.5-.2 17.4.2 17.1L2.7 11.7C2.3 11.5 1 11.1.4 10.6C-.3 10.2-1 9.9-1.4 9.1C-1.9 8.4-2.1 6.6-2.3 6.1C-1.8 5.1-.3 1.7.5 0C1.4-1.7 2-2.8 3.1-4.3C4.1-5.7 6.2-8 6.8-8.7C7-8.3 7.5-7 7.8-6C8.1-5.1 8.3-3.6 8.4-3.1z'),
    folds: P('M-1.5-10.3C-1.8-9.7-2.7-7.8-3-6.4C-3.3-5.1-3.4-3.6-3.4-2.3C-3.4-1-3.2.1-3 1.4C-2.8 2.7-2.4 4.1-2.1 5.5C-1.7 6.9-1.5 8.3-.9 9.6C-.4 10.9.8 12.9 1.1 13.5M-9.7-4.6C-9.6-3.7-9.2-.9-8.8.9C-8.3 2.6-7.6 4.4-6.9 6.1C-6.2 7.7-5.4 9.2-4.5 10.7C-3.6 12.3-2.5 14-1.7 15.2C-.9 16.4.2 17.4.5 17.8M-14.7 1C-14.5 1.8-13.8 4.2-13.1 5.9C-12.3 7.5-11.4 9.3-10.3 10.9C-9.2 12.5-7.7 14.3-6.4 15.4C-5.1 16.5-3.7 17-2.4 17.6C-1.2 18.3.5 18.9 1.1 19.1M-17 8.3C-16.9 8.9-16.5 10.6-16.2 11.7C-15.9 12.7-15.3 14-15.1 14.5'),
    // on the shoulders: 0, 0 is the hip
    wrap: P('M5.8-59.6C5.7-59.2 5.5-57.9 5.5-57.2C5.5-56.5 5.7-56 6-55.3C6.2-54.6 6.8-53.8 7.2-53C7.6-52.1 8.2-51 8.5-50.2C8.8-49.3 9-48.6 9-47.8C9.1-47.1 9-46.4 8.8-45.8C8.6-45.2 8.3-44.8 7.9-44.5C7.5-44.1 6.9-43.8 6.2-43.7C5.6-43.5 4.7-43.5 3.9-43.6C3.1-43.6 2.4-43.7 1.6-44.1C.7-44.5-.4-45.3-1.2-45.9C-2.1-46.5-2.7-47.1-3.5-47.7C-4.4-48.2-5.4-48.7-6.3-49C-7.2-49.3-8.1-49.6-8.9-49.6C-9.8-49.5-10.7-49.2-11.5-48.7C-12.2-48.2-13-47.6-13.6-46.7C-14.3-45.9-14.8-44.9-15.4-43.6C-15.9-42.3-16.5-39.7-16.8-38.9C-16.9-39.8-17.4-42.1-17.2-44.1C-17.1-46.2-16.4-49.3-15.8-51.2C-15.3-53.1-14.3-54.8-14-55.5C-13.6-56.1-13.8-58.1-11.9-59C-10-59.9-5.6-60.8-2.6-60.9C.3-61 4.4-59.8 5.8-59.6z'),
    wrapFolds: P('M6-47.5C5.4-47.6 3.9-47.8 2.6-48.4C1.3-49-.4-50.3-1.9-51.2C-3.3-52.1-4.6-53.2-6-53.8C-7.3-54.4-8.9-54.8-10.1-54.7C-11.2-54.7-12.3-54-13-53.6C-13.8-53.2-14.4-52.5-14.7-52.3M-11.4-49.9C-11.8-49.6-13.4-48.9-14.2-48.2C-14.9-47.5-15.6-46.4-16-45.6C-16.5-44.8-16.8-43.6-17-43.2'),
    end: P('M8.2-45.6C8.6-45 9.8-43.2 10.4-42.1C11.1-41 11.7-40 12.1-39C12.6-37.9 12.8-36.9 13-35.7C13.2-34.6 13.3-33.2 13.3-32C13.3-30.8 13.2-29.7 13-28.3C12.9-26.9 12.5-25.2 12.2-23.6C11.9-22.1 11.6-20.5 11.4-19C11.1-17.4 10.8-15.5 10.7-14.3C10.5-13.1 10.5-12.3 10.4-11.9C10.1-11.8 9.3-11.5 8.6-11.4C7.9-11.4 7-11.4 6.2-11.6C5.5-11.8 4.6-12.1 3.9-12.4C3.3-12.8 2.7-13.2 2.3-13.7C1.9-14.2 1.7-15.1 1.6-15.4C1.8-16.3 2.2-19.1 2.5-20.8C2.8-22.6 3.2-24.4 3.4-25.9C3.7-27.5 4-28.8 4.1-30.1C4.2-31.5 4.3-32.5 4.3-33.9C4.2-35.2 4-36.7 3.7-38.1C3.5-39.4 3.2-40.5 2.8-41.8C2.4-43 1.7-45 1.5-45.6L8.2-45.6z'), endFolds: P('M6.7-42.3C7-41.6 7.8-39.8 8.2-38.5C8.6-37.2 8.7-35.8 8.9-34.4C9-33 9-30.9 9-30.1'),
    drape: P('M-14.4-56.4C-14.8-55.6-16.3-52.9-17-51.2C-17.6-49.5-18.1-48-18.5-46.4C-18.8-44.7-19.2-42.8-19.3-41.3C-19.4-39.9-19.4-38.9-19.3-37.6C-19.2-36.3-18.9-34.7-18.5-33.3C-18.2-31.9-17.5-30.4-17.1-29.2C-16.7-28-16.3-27.1-16.1-26C-15.9-25-15.9-23.9-15.9-22.7C-16-21.5-16.1-20.3-16.3-19C-16.5-17.7-16.8-16.1-17.1-14.9C-17.3-13.6-17.6-12.4-17.7-11.3C-17.8-10.2-18-9.1-17.9-8.3C-17.7-7.5-17-6.8-16.8-6.5L-11.7-6.1C-11.2-8.4-9.3-14.5-8.6-19.9C-7.9-25.3-7.4-33.4-7.5-38.5C-7.5-43.6-8.7-48.5-8.9-50.5L-14.4-56.4z'),
    shirt: P('M2.1-47.8C3.1-46.6 7.2-42.9 8.6-40.4C9.9-37.9 9.8-36.4 10.1-32.9C10.4-29.5 10.3-23.5 10.4-19.9C10.6-16.3 10.4-14.6 10.8-11.5C11.2-8.4 12.5-3.1 12.9-1.4C12-1.2 9.7-.4 7.5-.1C5.2.2 1.9.4-.7.4C-3.4.5-6.2.4-8.2.3C-10.3.2-12.2-.1-13-.1C-13-2.2-12.6-7.9-12.7-12.4C-12.7-17-13.4-22.7-13.4-27.3C-13.5-32-13.6-36.7-13-40.4C-12.5-44.1-10.6-48.2-10.1-49.7L2.1-47.8z'),
    placket: P('M7.1-12.4C7.2-11.5 7.4-8.8 7.6-6.8C7.9-4.9 8.6-1.6 8.8-.5'), pocket: P('M5.2-37.2L-.7-36.8C-.7-36-.7-33.2-.6-32C-.5-30.8-.2-29.8-.2-29.4L2.8-27.6L5.2-28.8'), collar: P('M1.7-44.1L.4-41.8L-3-46.2'),
    armhole: P('M6 11C5.9 10.4 5.8 8.7 5.7 7.5C5.5 6.2 5.3 4.8 5 3.7C4.7 2.7 4.3 1.9 3.9 1.1C3.5.3 2.9-.6 2.4-1.1C1.9-1.7 1.5-2 .9-2.2C.4-2.5-.2-2.6-.7-2.6C-1.3-2.6-1.9-2.4-2.4-2.1C-3-1.7-3.8-.8-4.1-.6'), cuff: P('M3.4-4.4C2.9-4.3 1.2-4 0-3.9C-1.2-3.8-3.2-3.8-3.8-3.8'),
    // the hand that holds the laptop from below: 0, 0 is the wrist
    hold: P('M3-.4C3.3.2 4.2 1.9 4.7 2.8C5.1 3.7 5.3 4.4 5.5 5.2C5.7 6 5.7 6.9 5.6 7.5C5.4 8 4.7 8.2 4.6 8.4C4.5 8.6 4.4 9.4 4.1 9.6C3.8 9.8 3.3 9.8 2.8 9.9C2.3 9.9 1.8 9.9 1.3 9.9C.8 9.8.3 9.7-.2 9.5C-.7 9.3-1.1 9-1.5 8.6C-1.9 8.1-2.4 7.6-2.6 6.9C-2.8 6.2-2.9 5.5-2.9 4.3C-2.9 3.1-2.5.4-2.4-.4L3-.4z'), fingers: P('M3.9 5C4 5.3 4.3 5.8 4.4 6.3C4.5 6.9 4.5 7.9 4.5 8.2'), mark: P('M7.2-4.8C6.2-5.6 4.8-5 4.8-3.3 4.8-1.6 5.9-.4 6.7-.7 7-.8 7.4-.8 7.7-.7 8.5-.4 9.6-1.6 9.6-3.3 9.6-5 8.2-5.6 7.2-4.8zM7.3-5.5C7.2-6.4 7.8-7 8.5-7.1 8.6-6.3 8.1-5.6 7.3-5.5z')
  };
  function herFace(p){
    var open = p.talk > 0.12 ? p.talk : 0, g = c.createRadialGradient(3.7, 3.9, 0, 3.7, 3.9, 3.4);
    line(HER.farLash, INK, 0.5); ink(HER.face, S1, 1); g.addColorStop(0, 'rgba(246,128,150,.42)'); g.addColorStop(1, 'rgba(246,128,150,0)'); c.fillStyle = g; c.fillRect(0.3, 0.5, 6.8, 6.8);
    line(HER.brow, INK, 0.78);
    if(p.blink) line(HER.shut, INK, 0.8);
    else { fill(HER.white, W0); dot(5.98, 0.5, 0.7, 1.38, INK); line(HER.lash, INK, 0.64); line(HER.lidLine, '#CF9A8F', 0.28); }
    if(open) dot(7.6, 6.9 + 0.75 * open, 1.5, 0.3 + 0.8 * open, '#7A2E45');
    fill(HER.lipUp, R4); at(0, 1.5 * open, 0, function(){ fill(HER.lipLow, '#E8708F'); }); if(!open) line(HER.smile, '#7A2E45', 0.5);
  }
  // the hijab is one piece of cloth: first its line around the head, then the part on the shoulders, then the head again without a line
  function herHead(o){
    head(o, function(){ herFace(o.p); line(HER.scarf, INK); });
    ink(HER.wrap, CLOTH);
    head(o, function(){ fill(HER.scarf, CLOTH); line(HER.folds, FOLD, 0.85); });
    line(HER.wrapFolds, FOLD, 0.85);
  }

  // ---------- the visitor's head at any angle, in degrees: -90 = looks left, 0 = looks at the reader, 90 = looks right ----------
  function theirFace(deg, blink, talk){
    var A = deg * RAD, C = Math.cos(A), S = Math.sin(A), R = 9.6, HAIRY = '#4A4347';
    function X(az){ return R * Math.sin(A + az * RAD); } function Z(az){ return Math.cos(A + az * RAD); }
    function path(d){ return new Path2D(d.join(' ')); }
    var cx = -2.6 * S, hw = 11.1 + 1.5 * C * C, W = 58, l = A - W * RAD < -Math.PI / 2 ? -R : X(-W), r = A + W * RAD > Math.PI / 2 ? R : X(W);
    var n = -1.6 * S, nw = 4.6 + 1.2 * Math.abs(S); fill(path(['M', n - nw, 6, 'V', 16.4, 'H', n + nw, 'V', 6, 'Z']), S2); line(path(['M', n - nw, 8, 'V', 15.6, 'M', n + nw, 8, 'V', 15.6]));
    var hair = path(['M', cx, -16.6, 'C', cx + hw * 0.76, -16.6, cx + hw, -11, cx + hw, -4, 'C', cx + hw, 1.4, cx + hw * 1.05, 4.6, cx + hw * 0.96, 8.6, 'C', cx + hw * 0.9, 11.6, cx + hw * 0.7, 12.8, cx + hw * 0.46, 12.2, 'L', cx - hw * 0.46, 12.2, 'C', cx - hw * 0.7, 12.8, cx - hw * 0.9, 11.6, cx - hw * 0.96, 8.6, 'C', cx - hw * 1.05, 4.6, cx - hw, 1.4, cx - hw, -4, 'C', cx - hw, -11, cx - hw * 0.76, -16.6, cx, -16.6, 'Z']); ink(hair, HAIRY);
    // the face, then the hair that falls beside it from the parting
    var m = (l + r) / 2, h = (r - l) / 2, chin = 7.2 * S, top = 5.6 * S;
    ink(path(['M', top, -11, 'C', top + h * 0.7, -11, r, -6, r, -1, 'C', r, 5, chin + 4 + (r - chin - 4) * 0.4, 12.6, chin, 12.6, 'C', chin - 4 + (l - chin + 4) * 0.4, 12.6, l, 5, l, -1, 'C', l, -6, top - h * 0.7, -11, top, -11, 'Z']), S2, 1.1);
    var px = Math.max(cx - hw * 0.55, Math.min(cx + hw * 0.55, X(14)));
    c.save(); c.clip(hair);
    [[l, -1], [r, 1]].forEach(function(e){
      var x = e[0], q = e[1], d = Math.abs(x) < R - 0.01 ? ['M', px, -13.4, 'C', px + (x - px) * 0.5, -12, x - q * 1.5, -7.6, x - q * 0.9, -1.6, 'C', x - q * 0.5, 2.4, x - q * 0.9, 6, x - q * 0.7, 10] : ['M', px, -13.4, 'Q', px + (x - px) * 0.6, -12, x + q * 0.6, -7];
      fill(path(d.concat(['L', x + q * 3, 10, 'L', x + q * 5, -18, 'L', px, -18, 'Z'].slice(d.length > 14 ? 0 : 3))), HAIRY); line(path(d), INK, 1.1);
    });
    // light lines in the hair, never over the face
    var q = A > -0.44 ? -1 : 1, x = q < 0 ? Math.min(cx - hw * 0.66, l - 1.4) : Math.max(cx + hw * 0.66, r + 1.4);
    line(path(['M', px + q * 0.6, -14.6, 'C', px + q * 4 * C, -13.8, x, -11, x, -4.5]), '#9A9297', 0.9);
    if(l > cx - hw * 0.8 + 1) line(path(['M', cx - hw * 0.85, -1, 'C', cx - hw * 0.89, 2.4, cx - hw * 0.87, 5, cx - hw * 0.81, 8]), '#9A9297', 0.9);
    if(r < cx + hw * 0.8 - 1) line(path(['M', cx + hw * 0.85, -5, 'C', cx + hw * 0.89, -1, cx + hw * 0.87, 4, cx + hw * 0.81, 8]), '#9A9297', 0.9);
    c.restore();
    [-1, 1].forEach(function(q){
      var z = Z(q * 27); if(z > 0.15) dot(X(q * 27), 4, 2.4 * z, 1.8, 'rgba(233,110,140,.42)');
      z = Z(q * 19); if(z < 0.2) return; var x = X(q * 19);
      if(blink) line(path(['M', x - 1.5 * z, -0.8, 'Q', x, 0.1, x + 1.5 * z, -0.8]), INK, 1.1); else dot(x + 0.3 * S, -1.1, 1.05 * Math.max(0.7, z), 1.6, INK);
      line(path(['M', x - q * 1.9 * z, -5.1, 'Q', x + q * 0.2 * z, -6.4, x + q * 2.2 * z, -5]), K0, 1.25);
    });
    var far = S >= 0 ? 1 : -1, g = 9.4 * S, u = Math.max(0.4, C) * 2.9, k = R * 0.76 * S;
    line(path(['M', g + 0.7 * far * (0.4 + Math.abs(S)), 1.4, 'Q', g + 1.3 * far, 3.2, g - 0.4 * far, 3.3]), '#A96F62', 0.9);
    mouth(k, 6.9, u, talk);
  }
  // a smile, or the open mouth of somebody who talks
  function mouth(x, y, w, talk){
    if(talk > 0.12){ var p = new Path2D(), h = 0.8 + 2.6 * talk; p.moveTo(x - w * 0.86, y - 0.7); p.quadraticCurveTo(x, y - 0.1, x + w * 0.86, y - 0.7); p.quadraticCurveTo(x + w * 0.5, y + h, x, y + h); p.quadraticCurveTo(x - w * 0.5, y + h, x - w * 0.86, y - 0.7); p.closePath(); ink(p, '#A83A5A', 0.8); }
    else { var s = new Path2D(); s.moveTo(x - w, y - 0.7); s.quadraticCurveTo(x, y + 1.9, x + w, y - 0.7); line(s, INK, 1.05); }
  }
  // ---------- the visitor while turning around, from right to left. o: head, body, left, right (the two feet) = angles; Y = height of the hip, feet = [x of the left foot, x of the right foot] ----------
  function turning(o){
    var A = o.body * RAD, C = Math.cos(A), S = Math.sin(A), L = LOOKS.visitor;
    function wide(front, side){ return Math.hypot(front * C, side * S); }
    function X(side, ahead){ return side * C + ahead * S; }   // side: to the visitor's left (right for the reader), ahead: in front of the visitor
    function path(d){ return new Path2D(d.join(' ')); }
    [[1, o.left], [-1, o.right]].sort(function(a, b){ return b[0] * S - a[0] * S; }).forEach(function(q){   // the far leg first
      var i = q[0] > 0 ? 0 : 1, x = o.feet[i], T = Math.sin(q[1] * RAD), up = 2.2 * Math.cos(q[1] * RAD), hip = [X(q[0] * 4.7, 0), -o.Y + 4], ank = [x, -8 - up], col = q[0] * S > 0.3 ? '#9C979A' : G2;
      c.save(); c.translate(x, -up);
      if(Math.abs(T) > 0.55){ c.scale(T, 1); shoe({ ankle: [0, -8], pitch: 0, toe: 0 }, 'shoe', K0); }
      else { c.translate(5 * T, 0); ink(path(['M', -4.4, -9, 'C', -5, -6, -5.7, -3.4, -5.4, -0.4, 'H', 5.4, 'C', 5.7, -3.4, 5, -6, 4.4, -9, 'Z']), K0, 1.2); line(path(['M', -3.2, -3.6, 'Q', 0, -5, 3.2, -3.6]), '#77727A', 0.9); }
      c.restore();
      tube(sides(hip, [(hip[0] + ank[0]) / 2 + 1.6 * S, (hip[1] + ank[1]) / 2], [ank[0], ank[1]], L.legs, 0.62), hip, L.legs[0], col, 0);
    });
    c.save(); c.translate(0, -o.Y);
    var sh = wide(15, 12.6), ch = wide(13.4, 12), wa = wide(11.2, 9.8), he = wide(13.2, 10.7), hem = o.Y - 77, behind = Math.abs(S) > 0.3 ? (S > 0 ? 1 : -1) : 0;
    var coat = path(['M', -5, -56.6, 'C', -9.6, -55.6, -sh, -54.2, -sh, -46.6, 'C', -sh, -41, -ch, -40, -ch, -35.6, 'C', -ch, -29, -wa, -26, -wa, -19, 'C', -wa, -8, -he, 0, -he, hem, 'Q', 0, hem + 1.4, he, hem, 'C', he, 0, wa, -8, wa, -19, 'C', wa, -26, ch, -29, ch, -35.6, 'C', ch, -40, sh, -41, sh, -46.6, 'C', sh, -54.2, 9.6, -55.6, 5, -56.6, 'Z']);
    function joints(side){ return [[X(side * 13.2, -0.8), -47.3], [X(side * 16, -0.2), -17.6], [X(side * 15.6, 8), 6.3]]; }
    function arm(side){
      var j = joints(side), q = sides(j[0], j[1], j[2], L.sleeve, 0.75), back = side === behind;
      at(j[2][0], j[2][1], 0.1 * C, function(){ c.scale(S < 0 ? -1 : 1, 1); ink(HAND, S2); line(FINGERS, INK, 0.9); });
      tube(q, j[0], L.sleeve[0], back ? K1 : K0, 3, 0, back ? null : { path: coat, col: L.seam });
      var w = j[0][0] < 0 ? -1 : 1, out = Math.abs(j[0][0]) + 6.2; if(out < sh - 1) return;   // the line of the shoulder runs on into the sleeve
      var e = (q[0][3][0] - q[1][3][0]) * w > 0 ? q[0] : q[1], d = ['M', w * 5, -56.6, 'C', w * 9.6, -55.8, w * out, -54.4, e[0][0], e[0][1]]; for(var i = 1; i < 4; i++) d.push('L', e[i][0], e[i][1]); line(path(d));
    }
    function bag(under){   // on the right shoulder. under: only the strap, behind the jacket
      var x = X(-12.5, -8.5), w = Math.hypot(21 * S, 8 * C), s = X(-8, -3); if(S > 0.93 || S < 0.25 || under) line(path(['M', s, -55.4, 'C', s - 5.2 * S, -46, x - w * 0.22, -28, x - w * 0.29, -11, 'M', s, -45, 'L', x + w * 0.25, -11]), R3, 1.4); if(under) return;
      ink(slab(x - w / 2, -12, w, 16, 2.4), R3); line(path(['M', x - w / 2, -6, 'H', x + w / 2]), INK, 0.9); if(S > 0.3) ink(slab(x - 1.9 * S, -7.6, 3.8 * S, 3.8, 1), W0, 0.9);
    }
    if(behind) arm(behind); bag(S >= 0.25);
    function head(draw){ at(X(0, 3), -72 + (o.dip || 0), 0, function(){ c.scale(0.96, 0.96); if(Math.abs(o.head) > 74) c.scale(o.head < 0 ? -1 : 1, 1); draw(); }); }
    if(Math.abs(o.head) > 74) head(function(){ fill(NECK, S2); line(NECK_LINES); });
    ink(coat, K0);
    // the white shirt between the lapels, then the front edge of the jacket
    var v = X(0, 11), d = S < 0 ? -1 : 1, e = 4.4 * Math.pow(Math.abs(S), 3) * d;
    c.save(); c.clip(coat); ink(path(['M', X(-5.4, 2.2), -57.4, 'Q', X(-4.4, 7) + (d < 0 ? e : 0), -46.5, v, -36, 'Q', X(4.4, 7) + (d > 0 ? e : 0), -46.5, X(5.4, 2.2), -57.4, 'Q', X(0, 4.6), -54.4, X(-5.4, 2.2), -57.4, 'Z']), W0); c.restore();
    line(path(['M', X(-7.4, 1.6), -55.8, 'Q', X(-6, 8.4) + (d < 0 ? e : 0), -44, v, -35, 'M', X(7.4, 1.6), -55.8, 'Q', X(6, 8.4) + (d > 0 ? e : 0), -44, v, -35, 'Q', X(0.6, 10.6), -12, X(1, 11.4), hem + 0.6]), L.seam, 0.95); dot(X(-1.6, 11), -31.6, 0.9, 0.9, L.seam); line(coat);
    if(S >= 0.25) bag();
    [-1, 1].forEach(function(q){ if(q !== behind) arm(q); });
    head(function(){ if(Math.abs(o.head) > 74) theirProfile(o); else theirFace(o.head, o.blink, o.talk); });
    c.restore();
  }

  // ---------- the people: 0, 0 is the hip, up is negative. Only black, grey, white and pink ----------
  var W0 = '#FFFFFF', K0 = '#1B191A', K1 = '#2E2B2D', G1 = '#7D787B', G2 = '#ABA6A9', G3 = '#D8D4D6', R1 = '#FAD3DF', R2 = '#F4A9C0', R3 = '#E97B9D', R4 = '#C94F77';
  var S1 = '#FCD5C9', S2 = '#EDB7A8', S3 = '#C68A7B', S4 = '#8C5A50';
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
      var sg = side ? 1 : -1, q = L.shoulder || [-0.8, -0.8, -47.5], S = [q[side] + sg * (L.shoulder ? 0.9 : 1.8) * sw, q[2] + breath], sg2 = sg * sw, th = (-3 + 16 * sg2) * RAD, el = (17 + 9 * sg2) * RAD, U = o.U || 30, V = o.V || 25;
      th = mix(th, 3 * RAD, st); el = mix(el, 16 * RAD, st);
      if(o.th !== undefined){ th = (o.th + (o.k || 0) * sg2 * 17) * RAD; el = (o.el + (o.k || 0) * sg2 * 8) * RAD; }
      var E = [S[0] + U * Math.sin(th), S[1] + U * Math.cos(th)], H = [E[0] + V * Math.sin(th + el), E[1] + V * Math.cos(th + el)];
      if(o.to && o.w){ var T = local(o.to); H = [mix(H[0], T[0], o.w), mix(H[1], T[1], o.w)]; var dx = H[0] - S[0], dy = H[1] - S[1], d = Math.min(Math.hypot(dx, dy), U + V - 0.1), g = Math.atan2(dx, dy) - Math.acos((U * U + d * d - V * V) / (2 * U * d)); E = [S[0] + U * Math.sin(g), S[1] + U * Math.cos(g)]; }
      if(o.direct) E = [(S[0] + H[0]) / 2, (S[1] + H[1]) / 2];
      var r = Math.atan2(H[1] - E[1], H[0] - E[0]) - Math.PI / 2;
      return { S: S, E: E, H: H, r: r, g: Math.atan2(S[0] - E[0], E[1] - S[1]), hand: function(kind){ at(H[0], H[1], kind === 'fist' ? r : r * 0.72, function(){ if(kind === 'fist'){ ink(FIST, L.skin); line(FIST_LINES, INK, 0.9); } else { ink(HAND, L.skin); line(FINGERS, INK, 0.9); } }); },
        sleeve: function(g){
          var R = L.sleeve;
          if(o.sharp){   // a sharply bent arm: two pieces, with one line around both
            var half = mix(R[0], R[1], 0.5), low = mix(R[1], R[2], 0.5), up = sides(S, mid(S, E), E, [R[0], half, R[1]], 1), fore = sides(E, mid(E, H), H, [R[1], low, R[2]], 1);
            tube(up, S, R[0], col, 3, 1); dot(E[0], E[1], R[1] + LW / 2, R[1] + LW / 2, INK); tube(fore, E, R[1] - LW / 2, col, 2); tube(sides(S, mid(S, E), E, [R[0] - LW / 2, half - LW / 2, R[1] - LW / 2], 1), S, 1, col, -1); return;
          }
          tube(sides(S, E, H, R, 0.75), S, R[0], col, 3, 0, L.seam && g && { path: g.path, col: L.seam }, o.back);
        } };
    }
    function mid(a, b){ return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
    [n, f].forEach(function(l){ var a = [l.ankle[0], l.ankle[1] + (L.long || 0)], w = L.loose || 0, m = mid(l.hip, a); l.sides = sides(l.hip, [mix(l.knee[0], m[0], w), mix(l.knee[1], m[1], w)], a, L.legs, 0.62); });   // loose: wide trousers fall almost straight, the knee only pushes them a little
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
    line(BROW, L.brow || INK, 1.25); if(o && o.talk > 0.12) mouth(7.2, 6.5, 1.9, o.talk); else line(SMILE, INK, 1.05);
    if(L.lips) fill(P('M9 5.2C8.2 4.9 7 5.4 6 5.9 6.8 7 7.8 7.5 8.7 7.4z'), L.lips);
  }
  function theirProfile(p){ face(LOOKS.visitor, p); ink(HAIR.bob, '#4A4347'); line(STRANDS.bob, '#9A9297', 0.9); }
  var LOOKS = {
    nouha: { build: 'n', skin: S1, head: [3, -72, 1, -2], shoes: ['slim', W0, W0], legs: [10, 11.2, 12.2], long: -1, loose: 0.5, sleeve: [6.1, 5.4, 4.2], shoulder: [-8.4, -3, -45.8], draw: function(o){
      // the far arm shakes hands. sign = [x, y, how much]: where this hand is while talking. The near hand holds the laptop
      var L = this, sign = o.p.sign, go = 1 - o.st, w = Math.sin(TAU * o.p.s), far = o.arm(1, '#F79FBB', sign ? { to: o.world(sign[0], sign[1]), w: sign[2] } : { to: o.p.grip, w: o.give }), near = o.arm(0, ROSE, { th: -7 * go, el: 5, k: 0.35, U: 26, V: 23, back: 1 });
      function cuff(a){ at(a.H[0], a.H[1], a.r, function(){ line(HER.cuff, SEAM, 0.95); }); }
      o.trunk(function(){ if(o.give < 0.98) far.hand('open'); far.sleeve(); cuff(far); });
      o.limb(o.f, '#322D30'); o.limb(o.n, CLOTH); seam(o.n.sides);
      o.trunk(function(){
        ink(HER.shirt, ROSE); line(HER.pocket, SEAM, 0.95); line(HER.collar, SEAM, 0.95); line(HER.placket, SEAM, 0.95);
        // both ends of the hijab move a little with the walk: the one at the back goes with the arm
        at(-14, -54, 0.45 * Math.max(0, near.g), function(){ c.translate(14, 54); ink(HER.drape, CLOTH); });
        at(5, -50, (0.01 + 0.035 * w) * go - 0.06 * o.st, function(){ c.translate(-5, 50); ink(HER.end, CLOTH); line(HER.endFolds, FOLD, 0.85); });
        at(near.H[0], near.H[1], near.r + 0.04, function(){ ink(box(-13.2, -13.8, 28.3, 20.5, 2.8), '#C6C5C9'); fill(HER.mark, W0); ink(HER.hold, L.skin, 1.15); line(HER.fingers, INK, 0.8); });
        near.sleeve(); cuff(near); at(near.S[0], near.S[1], near.g, function(){ line(HER.armhole, SEAM, 0.95); });
        herHead(o);
      });
    } },
    visitor: { build: 'm', skin: S2, brow: K0, head: [3, -72, 0.96, 0], shoes: ['shoe', K0], legs: [9.2, 6.8, 6], sleeve: [6.4, 5.4, 4.7], seam: '#77727A', draw: function(o){
      // back: after turning around, the bag is on the far side. sign = [x, y, how much]: where the free hand is while talking
      var L = this, p = o.p, g, far = o.arm(1, K1, { th: 2, el: 12, k: 0.55 }), near = o.arm(0, K0, p.back ? (p.sign ? { to: o.world(p.sign[0], p.sign[1]), w: p.sign[2] } : {}) : { to: p.grip, w: o.give });
      function bag(){ line(P('M-3.4-55.6C-8.6-46-13-28-14.6-11M-3.4-40C-4-30-4-20-3.4-11'), R3, 1.4); ink(box(-19, -12, 21, 16, 2.4), R3); line(P('M-19-6H2'), INK, 0.9); ink(box(-10.4, -7.6, 3.8, 3.8, 1), W0, 0.9); }
      o.trunk(function(){ far.hand('open'); far.sleeve(); if(p.back) bag(); });
      o.limb(o.f, '#9C979A'); o.limb(o.n, G2);
      o.trunk(function(){
        if(p.look3 === undefined) neck(o); g = suit(o, 77, K0, L.seam); if(!p.back) bag();
        head(o, function(){ if(p.look3 === undefined) theirProfile(p); else theirFace(p.look3, p.blink, p.talk); });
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
  // the line down the side of a trouser leg
  function seam(q){ c.beginPath(); for(var i = 0; i <= N; i++) c.lineTo((q[0][i][0] + q[1][i][0]) / 2, (q[0][i][1] + q[1][i][1]) / 2); c.strokeStyle = '#474145'; c.lineWidth = 0.7; c.stroke(); }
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

  // a small speech bubble with three dots. way: -1 = the tail points to the left, 1 = to the right; p: how far it has popped up; n: dots so far
  var BUBBLE = P('M-7-9H7C12-9 16-5.2 16-.4 16 2.3 14.8 4.7 13 6.3L16.4 12 8.4 8.2H-7C-12 8.2-16 4.4-16-.4-16-5.2-12-9-7-9Z');
  function bubble(x, y, way, col, p, n){
    c.save(); c.translate(x + way * 14, y + 11); c.scale(p, p); c.translate(-way * 14, -11); c.scale(way, 1); ink(BUBBLE, col, 1.3);
    for(var i = 0; i < 3; i++) if(n > i) dot((i - 1) * 7.4 * way, -0.4, 2, 2, INK);
    c.restore();
  }
  // ---------- the scene, in a loop: people pass, two of them meet and shake hands. Then the visitor turns around, and they walk on together and talk ----------
  var foot = document.getElementById('contact'), cv = document.getElementById('crossing'), still = window.matchMedia('(prefers-reduced-motion: reduce)');
  c = cv.getContext('2d');
  // last: where the last passer of a lane is at the handshake, in centimetres from the middle. Behind this one is a gap, up to
  // "wide" long, so that nobody is right behind the two while they meet, turn around and start to talk
  var LANES = [
    { way: -1, y: -5, v: 86, last: -150, wide: 880, who: ['traveller', 'elder', 'flowers', 'architect', 'coffee'], off: [0, 0.2, -0.12, 0.16] },
    { way: 1, y: -2, v: 102, last: 130, wide: 1180, who: ['student', 'parent', 'office', 'musician', 'engineer'], off: [0, -0.18, 0.2, -0.06] }
  ];
  var K = 5, PACE = 1.75, HALF = 45, WRIST = 11.5, HIGH = -104;   // steps per second, centimetres
  // t = 0 is the moment the hands meet. Then, in seconds: they let go, the visitor turns around, both walk on to the side the visitor came from
  var LET_GO = 5, TURN = 5.5, ME_GO = 6.02, YOU_GO = 6.16;
  var YOU = meeting(61, K, 24, 1.5, 89.5, 0.6, [1, 1]), BACK = meeting(59, K, 24, -1.5, 89.5, 0.6, [0.5, 0.85]), ME = meeting(57, K, 14, 0.5, 90.4, 1, [0.8, 0.95]);
  var W, H, dpr, k, t = -3.2, round = 0, A = 0, B = 0;   // one round runs from -A to B
  // the sentence is read from the page, where it stays for screen readers. With a letter that is not in ABC, the plain text is shown
  var text = foot.querySelector('.walk-line'), big = document.createElement('div'), told = [];
  [].forEach.call(text.querySelectorAll('span[lang]'), function(span){
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('lang', span.lang); big.appendChild(svg);
    told.push([svg, [].map.call(span.children, function(half){
      var s = [].map.call(half.childNodes, function(q){ return q.nodeName === 'BR' ? '|' : q.textContent; }).join('').toUpperCase().replace(/\s+/g, ' ');
      return [[s.replace('|', '').trim()], s.split('|').map(function(q){ return q.trim(); })];
    })]);
  });
  if(told.every(function(q){ return q[1].every(function(half){ return half[0][0].split('').every(function(l){ return l === ' ' || ABC[l]; }); }); })){
    big.className = 'walk-big'; big.setAttribute('aria-hidden', 'true'); text.parentNode.insertBefore(big, text); text.className = 'sr';
  }
  function sharp(){ return Math.min(2, window.devicePixelRatio || 1); }   // pixels of the screen for one of the page
  function layout(){
    var r = cv.getBoundingClientRect(); dpr = sharp(); W = r.width; H = r.height; if(!W) return;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); k = (H - 12) / 188;
    var out = W / 2 / k + 70;   // from here on they are outside
    A = 0.35 + (out - HALF) / 57 / PACE; B = ME_GO + (2.3 + (out + HALF - ME.end) / G) / PACE + 0.9;
    if(big.className) told.forEach(function(q){ q[0].innerHTML = sentence(q[1], big.offsetWidth, big.offsetHeight, Math.round(70 * k + (W < 600 ? 7 : 11))); });
  }
  function put(x, y, way, p){ c.save(); c.translate(x, y); c.scale(k * way, k); if(!p.free) c.translate(-p.plan.X(p.s), 0); person(p); c.restore(); }
  function steps(stop, go){ return K + REST + PACE * (Math.min(0, t - stop) + Math.max(0, t - go)); }
  function span(a, b){ return ease((t - a) / (b - a)); }
  function paint(){
    if(!W) return;
    // the whole canvas is wiped and its scale set again for every picture. After a sleep or a restart of the graphics card the
    // browser gives the canvas back with all its settings lost: set only once, the people were too small and left a trail on the right
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var ground = H - 2, mid = W / 2, clock = t + round * (A + B);
    LANES.forEach(function(l){
      // in one round a lane moves on by exactly one loop: the gap is always there when the two meet. Not more than five in a loop, so nobody is seen twice
      var loop = Math.max(W / k + 156, l.v * (A + B)), go = clock * loop / (A + B), gap = Math.min(l.wide, loop * 0.75), n = 1 + Math.max(1, Math.min(4, Math.round((loop - gap) / 230)));
      for(var i = 0; i < n; i++){
        var x = l.last + (loop - gap) * (i + (i < n - 1 ? l.off[i] : 0) - (l.way < 0 ? n - 1 : 0)) / (n - 1), raw = loop / 2 + x + l.way * go, lap = Math.floor(raw / loop);
        var id = i - n * lap, look = LOOKS[l.who[(id % 5 + 5) % 5]];   // whoever leaves on one side is replaced by somebody else on the other
        if(!look.plan) look.plan = straight(look.step);
        put(mid + (raw - lap * loop - loop / 2) * k, ground + l.y * k, l.way, { look: look, plan: look.plan, s: 40 + go / look.step + id * 0.37, t: clock + i });
      }
    });
    // the others stay a little paler, so the eye goes to the two who meet
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,.42)'; c.fillRect(0, 0, W + 1, H + 1); c.globalCompositeOperation = 'source-over';
    // the handshake: two short series of shakes, while they smile, nod and greet each other
    function shake(q){ return q > 0 && q < 2.4 ? -Math.sin(TAU * 1.7 * q) * Math.exp(-1.15 * q) : 0; }
    var give = span(-0.85, 0) * (1 - span(LET_GO, LET_GO + 0.5)), dy = 3.6 * shake(t) + 2.8 * shake(t - 2.5), grip = [HALF - WRIST, HIGH + dy], wink = clock + 4100;
    // talking goes in turns: first the visitor, then Nouha (shorter on a phone, where they are gone sooner). say = how much one of them talks now, 0 to 1
    var turn = t - YOU_GO - 0.15, each = W < 600 ? 1.55 : 1.95, who = turn < 0 ? -1 : Math.floor(turn / each) % 2, now = turn < 0 ? 0 : turn % each, long = each - 0.25;
    function say(i){ return i === who ? ease(now / 0.2) * (1 - ease((now - long + 0.2) / 0.2)) : 0; }
    function lips(x){ return x * (0.5 + 0.5 * Math.sin(clock * 17) * Math.cos(clock * 5.3)); }
    var greet = [span(0.5, 0.7) * (1 - span(1.7, 1.9)), span(2.3, 2.5) * (1 - span(3.6, 3.8))], beat = Math.sin(clock * 6.2);
    function nod(i){ return t > 0 && t < TURN ? (1.5 + 2.4 * Math.sin(Math.PI * clamp(t / 1.1)) + 1.6 * (1 - greet[i]) * Math.sin(t * 5) * span(0.6, 1.2)) * (1 - span(LET_GO, TURN)) : 1.8 * say(1 - i) * Math.sin(clock * 6.5) + say(i) * beat; }
    // the visitor: comes in to the right, turns around on both feet, leads the way to the left and looks back at Nouha while talking
    var you = { look: LOOKS.visitor, free: 1, t: t - TURN, give: give, grip: grip, nod: nod(0), blink: (wink + 1.3) % 4.1 < 0.13, talk: lips(Math.max(greet[0], say(0))) };
    var way = 90 - 180 * span(TURN, TURN + 0.72), eyes = 90 - 180 * span(TURN - 0.16, TURN + 0.5) + 107 * say(0) + 44 * say(1);
    if(Math.abs(way) < 83){
      c.save(); c.translate(mid - HALF * k, ground); c.scale(k, k);
      turning({ body: way, head: eyes, right: 90 - 180 * span(TURN - 0.02, TURN + 0.62), left: 90 - 180 * span(TURN + 0.1, TURN + 0.72), Y: YOU.Y, feet: [10.5, -13.5], blink: you.blink, talk: you.talk }); c.restore();
    } else {
      var on = way < 0; if(Math.abs(eyes) < 74) you.look3 = on ? -eyes : eyes;
      you.plan = on ? BACK : YOU; you.back = on; you.s = steps(-0.24, on ? YOU_GO : 1e9); if(on) you.sign = [27 + beat * 1.6, -27 - beat * 2, 0.92 * say(0)]; put(mid - HALF * k, ground, on ? -1 : 1, you);
    }
    // Nouha: walks in to the left, waits for the visitor, and goes along
    var me = { look: LOOKS.nouha, free: 1, plan: ME, s: steps(-0.01, ME_GO), t: t - TURN, give: give, grip: grip, nod: nod(1), blink: wink % 3.6 < 0.13, talk: lips(Math.max(greet[1], say(1))) };
    if(t > YOU_GO) me.sign = [25 + beat * 1.8, -24 - beat * 2.2, 0.92 * say(1)];
    put(mid + HALF * k, ground, -1, me);
    // what they say, in the space between the two heads
    if(who >= 0 && say(who) > 0.02){
      c.save(); c.translate(mid, ground); c.scale(k, k);
      bubble((HALF - ME.X(steps(-0.01, ME_GO)) - HALF - BACK.X(steps(-0.24, YOU_GO))) / 2 - 3 + (who ? 2 : -2), -183, who ? 1 : -1, who ? R1 : W0, say(who), 1 + Math.floor(clamp((now - 0.25) / 0.9) * 2.99)); c.restore();
    }
    if(give > 0.985){ c.save(); c.translate(mid, ground + (HIGH + dy) * k); c.scale(k, k); handshake(S2, S1); c.restore(); }
  }
  var seen = 0, begun = 0, raf = 0, last = 0;
  function frame(now){
    raf = 0; if(!seen) return; if(still.matches){ redo(); return; }   // the loop sees the setting before the browser reports it
    begun = 1; if(sharp() !== dpr) layout();   // the window was moved to another screen
    t += Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; if(t > B){ t -= A + B; round++; }
    paint(); raf = requestAnimationFrame(frame);
  }
  function go(){ if(seen && !raf && !still.matches){ last = performance.now(); raf = requestAnimationFrame(frame); } }
  function redo(){ layout(); if(still.matches) t = 1; paint(); }
  new IntersectionObserver(function(es){ var e = es[es.length - 1]; seen = e.isIntersecting && (begun || e.intersectionRatio > 0.55); go(); }, { threshold: [0, 0.6] }).observe(cv);
  new ResizeObserver(redo).observe(cv);
  still.addEventListener('change', function(){ redo(); go(); });
  cv.addEventListener('contextrestored', function(){ redo(); go(); });
})();
