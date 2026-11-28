/* SIXT pitch · 3D cast (helpers from the CT Bed Dock deck), built from primitives.
 * Every object = dark solid + bright fat-line outline (LineSegments2) + thin inner lines.
 * World: metres, y up, back wall at z = -2.2, machines face +z. Classic script, global CARM.
 */
(function () {
  'use strict';
  var T = THREE;
  var CARM = window.CARM = window.CARM || {};

  var COL = CARM.COL = {
    bg: 0x0A1315, fill: 0x0D181B, fill2: 0x101D20, hair: 0x22373A,
    line: 0xDCE6E4, soft: 0xA9BDBB, dim: 0x7F9896, asleep: 0x41595A,
    orange: 0xEC6602, teal: 0x19B5B0, hot: 0xFFC08A
  };

  /* ---------- materials ---------- */
  var lineMats = CARM.lineMats = [];
  function lineMat(o) {
    o = o || {};
    var m = new T.LineMaterial({
      color: o.color !== undefined ? o.color : 0xffffff,
      linewidth: o.lw || 3,
      vertexColors: !!o.vertexColors,
      dashed: !!o.dashed,
      dashSize: o.dashSize || 0.1, gapSize: o.gapSize || 0.1, dashScale: 1,
      transparent: true, opacity: o.opacity !== undefined ? o.opacity : 1
    });
    m.fog = o.fog !== false;
    if (o.additive) { m.blending = T.AdditiveBlending; m.depthWrite = false; }
    m.userData.lw = o.lw || 3;
    lineMats.push(m);
    return m;
  }
  CARM.lineMat = lineMat;

  function solidMat(col) {
    return new T.MeshLambertMaterial({
      color: col || 0x0F1C1F, emissive: 0x081113, transparent: true, opacity: 1, side: T.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2
    });
  }
  CARM.solidMat = solidMat;

  /* ---------- soft textures (no hard edges: alpha reaches 0 well inside the square) ---------- */
  function canvasTex(size, draw) {
    var c = document.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d'); draw(g, size);
    var t = new T.CanvasTexture(c); t.needsUpdate = true; return t;
  }
  var TEX = CARM.TEX = {};
  TEX.glow = canvasTex(128, function (g, s) {
    var img = g.createImageData(s, s), d = img.data;
    for (var y = 0; y < s; y++) for (var x = 0; x < s; x++) {
      var u = (x + 0.5) / s * 2 - 1, v = (y + 0.5) / s * 2 - 1, r2 = u * u + v * v;
      var a = r2 >= 1 ? 0 : Math.exp(-r2 * 5.5) * (1 - r2) * (1 - r2);
      var i = (y * s + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(a * 255);
    }
    g.putImageData(img, 0, 0);
  });
  TEX.square = canvasTex(64, function (g, s) {
    var img = g.createImageData(s, s), d = img.data;
    for (var y = 0; y < s; y++) for (var x = 0; x < s; x++) {
      var u = Math.abs((x + 0.5) / s * 2 - 1), v = Math.abs((y + 0.5) / s * 2 - 1), m = Math.max(u, v);
      var core = m < 0.32 ? 1 : 0, halo = m >= 1 ? 0 : Math.pow(1 - m, 2.2) * 0.55;
      var i = (y * s + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(Math.min(1, core + halo) * 255);
    }
    g.putImageData(img, 0, 0);
  });
  TEX.patch = canvasTex(256, function (g, s) {   // window light: soft-edged rectangle
    var img = g.createImageData(s, s), d = img.data;
    function edge(t) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }
    for (var y = 0; y < s; y++) for (var x = 0; x < s; x++) {
      var u = (x + 0.5) / s, v = (y + 0.5) / s;
      var a = edge(u / 0.28) * edge((1 - u) / 0.28) * edge(v / 0.22) * edge((1 - v) / 0.22);
      var mul = 0.75 + 0.25 * Math.abs(Math.sin(u * Math.PI * 2)); // faint mullion shadow banding
      var i = (y * s + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(a * mul * 255);
    }
    g.putImageData(img, 0, 0);
  });

  function glowSprite(color, size, opacity) {
    var m = new T.SpriteMaterial({ map: TEX.glow, color: color, transparent: true, opacity: opacity === undefined ? 1 : opacity,
      blending: T.AdditiveBlending, depthWrite: false, fog: false });
    var s = new T.Sprite(m); s.scale.set(size, size, 1); s.userData.base = size; s.renderOrder = 5; return s;
  }
  CARM.glowSprite = glowSprite;

  function floorGlow(color, size) {   // glow laid flat on the floor
    var m = new T.MeshBasicMaterial({ map: TEX.glow, color: color, transparent: true, opacity: 0,
      blending: T.AdditiveBlending, depthWrite: false, fog: false });
    var p = new T.Mesh(new T.PlaneGeometry(size, size), m); p.rotation.x = -Math.PI / 2; p.renderOrder = 3; return p;
  }
  CARM.floorGlow = floorGlow;

  /* ---------- segment collector ---------- */
  function Segs() { this.p = []; this.d = []; }
  Segs.prototype.add = function (a, b, d) { this.p.push(a.x, a.y, a.z, b.x, b.y, b.z); this.d.push(d || 0); return this; };
  Segs.prototype.poly = function (pts, closed, dfn) {
    var n = pts.length, m = closed ? n : n - 1;
    for (var i = 0; i < m; i++) this.add(pts[i], pts[(i + 1) % n], dfn ? dfn((i + 0.5) / m, pts[i]) : 0);
    return this;
  };
  Segs.prototype.merge = function (o) { this.p = this.p.concat(o.p); this.d = this.d.concat(o.d); return this; };
  Segs.prototype.count = function () { return this.d.length; };
  CARM.Segs = Segs;
  function V(x, y, z) { return new T.Vector3(x, y, z); }
  CARM.V = V;

  function makeLines(segs, mat) {
    var g = new T.LineSegmentsGeometry();
    g.setPositions(new Float32Array(segs.p));
    if (mat.vertexColors) { g.setColors(new Float32Array(segs.p.length)); }
    var l = new T.LineSegments2(g, mat);
    if (mat.dashed) l.computeLineDistances();
    l.userData.count = segs.count();
    l.frustumCulled = false;
    return l;
  }
  CARM.makeLines = makeLines;

  /* ---------- rounded boxes ---------- */
  function rrPts(L, H, r, n) {
    var pts = [], cs = [[L / 2 - r, H / 2 - r, 0], [-L / 2 + r, H / 2 - r, 90], [-L / 2 + r, -H / 2 + r, 180], [L / 2 - r, -H / 2 + r, 270]];
    cs.forEach(function (c) {
      for (var i = 0; i <= n; i++) { var a = (c[2] + 90 * i / n) * Math.PI / 180; pts.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
    });
    return pts;
  }
  // axis: rounding axis. 'x' → profile in z-y; 'y' → profile in z-x; 'z' → profile in x-y
  function axisMatrix(axis) {
    var m = new T.Matrix4();
    if (axis === 'x') m.set(0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    else if (axis === 'y') m.set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    return m;
  }
  function rbox(o) {
    var sx = o.size[0], sy = o.size[1], sz = o.size[2], axis = o.axis || 'x', L, H, W;
    if (axis === 'x') { L = sz; H = sy; W = sx; } else if (axis === 'y') { L = sz; H = sx; W = sy; } else { L = sx; H = sy; W = sz; }
    var r = Math.min(o.r || 0.03, L / 2 - 1e-3, H / 2 - 1e-3), n = 5;
    var pts = rrPts(L, H, r, n);
    var shape = new T.Shape(); shape.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
    var geo = new T.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false, curveSegments: 1 });
    geo.translate(0, 0, -W / 2);
    var M = axisMatrix(axis), P = o.pos || [0, 0, 0];
    var MT = new T.Matrix4().makeTranslation(P[0], P[1], P[2]).multiply(M);
    geo.applyMatrix4(MT);
    var segs = new Segs(), dfn = o.dfn;
    function tp(u, v, w) { return V(u, v, w).applyMatrix4(MT); }
    [-W / 2, W / 2].forEach(function (w) {
      var loop = pts.map(function (p) { return tp(p[0], p[1], w); });
      segs.poly(loop, true, dfn ? function (f, a) { return dfn(a); } : null);
    });
    for (var c = 0; c < 4; c++) {
      var p = pts[c * (n + 1) + Math.floor(n / 2)];
      var a = tp(p[0], p[1], -W / 2), b = tp(p[0], p[1], W / 2);
      segs.add(a, b, dfn ? dfn(a) : 0);
    }
    return { geo: geo, segs: segs, M: MT };
  }
  CARM.rbox = rbox;

  function circlePts(cx, cy, cz, r, n, plane, a0, a1) {
    var pts = []; a0 = a0 || 0; a1 = a1 === undefined ? Math.PI * 2 : a1;
    for (var i = 0; i <= n; i++) {
      var a = a0 + (a1 - a0) * i / n, c = Math.cos(a) * r, s = Math.sin(a) * r;
      if (plane === 'xy') pts.push(V(cx + c, cy + s, cz));
      else if (plane === 'zy') pts.push(V(cx, cy + s, cz + c));
      else pts.push(V(cx + c, cy, cz + s)); // xz (floor)
    }
    return pts;
  }
  CARM.circlePts = circlePts;

  function smooth(e0, e1, x) { var t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
  CARM.smooth = smooth;

  /* ---------- SIXT palette (overrides the helper defaults) ---------- */
  COL.bg = 0x050505; COL.fill = 0x0C0C0C; COL.fill2 = 0x121212; COL.hair = 0x262626;
  COL.line = 0xF4F4F4; COL.soft = 0xB5B5B5; COL.dim = 0x6E6E6E; COL.asleep = 0x3A3A3A;
  COL.orange = 0xFF5F00; COL.hot = 0xFFB27A;

  function chaikin(pts, it) {
    for (var k = 0; k < it; k++) {
      var out = [], n = pts.length;
      for (var i = 0; i < n; i++) {
        var a = pts[i], b = pts[(i + 1) % n];
        if (a[2] || b[2]) { out.push(a); continue; }   // [2] = keep (wheel arches stay exact)
        out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
        out.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
      }
      pts = out;
    }
    return pts;
  }

  /* =====================================================================
   * Car (compact SUV). Local frame: origin on the floor at the centre, +z = front, metres.
   * Dark solid + bright outline + thin inner lines, same drawing style as the CT bed.
   * ===================================================================== */
  var CAR = { W: 1.84, WR: 0.36 };
  function taper(y) { return 1 - 0.16 * smooth(0.95, 1.5, y); }   // tumblehome: greenhouse narrower than the body


  function chaikinOpen(pts, it) {
    for (var k = 0; k < it; k++) {
      var out = [pts[0]];
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1];
        out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
      }
      out.push(pts[pts.length - 1]); pts = out;
    }
    return pts;
  }
  /* Door lettering "SIXT" as plain strokes (not the logo). Glyphs in a 0.62 × 1 box, origin bottom-left. */
  var GLYPHS = {
    S: [[[0.6, 0.84], [0.47, 0.98], [0.15, 0.98], [0.02, 0.84], [0.02, 0.64], [0.16, 0.53], [0.46, 0.47], [0.6, 0.36], [0.6, 0.15], [0.46, 0.02], [0.14, 0.02], [0.0, 0.16]]],
    I: [[[0.3, 0.0], [0.3, 1.0]]],
    X: [[[0.02, 1.0], [0.6, 0.0]], [[0.6, 1.0], [0.02, 0.0]]],
    T: [[[0.0, 1.0], [0.62, 1.0]], [[0.31, 1.0], [0.31, 0.0]]]
  };
  /** Adds "SIXT" on both flanks. at(side, z, y) maps a side point to 3D; zc = centre along the car, y0 = baseline, h = letter height. */
  function letterSIXT(segs, at, zc, y0, h) {
    var adv = 0.86, total = (3 * adv + 0.62) * h;
    [-1, 1].forEach(function (side) {
      'SIXT'.split('').forEach(function (ch, k) {
        GLYPHS[ch].forEach(function (stroke) {
          var pts = (ch === 'S' ? chaikinOpen(stroke, 2) : stroke);
          for (var i = 0; i < pts.length - 1; i++) {
            var u0 = k * adv * h + pts[i][0] * h, u1 = k * adv * h + pts[i + 1][0] * h;
            segs.add(at(side, zc - side * (u0 - total / 2), y0 + pts[i][1] * h), at(side, zc - side * (u1 - total / 2), y0 + pts[i + 1][1] * h));
          }
        });
      });
    });
    return segs;
  }

  function buildProfile() {
    var AR = 0.45, pts = [];
    function arch(cz) { for (var i = 0; i <= 14; i++) { var a = i / 14 * Math.PI; pts.push([cz + AR * Math.cos(a), 0.34 + AR * Math.sin(a) * 0.92, 1]); } }
    // counter-clockwise in (z, y): front bottom → front arch → sill → rear arch → rear → roof → hood
    pts.push([2.2, 0.3]); pts.push([1.38 + AR, 0.3, 1]); arch(1.38); pts.push([1.38 - AR, 0.3, 1]);
    pts.push([-1.38 + AR, 0.3, 1]); arch(-1.38); pts.push([-1.38 - AR, 0.3, 1]);
    pts.push([-2.24, 0.3]); pts.push([-2.3, 0.84]); pts.push([-2.16, 1.3]); pts.push([-1.62, 1.52]);
    pts.push([0.5, 1.5]); pts.push([1.42, 1.0]); pts.push([2.2, 0.88]); pts.push([2.3, 0.6]);
    return chaikin(pts, 2);
  }

  function makeCar(opts) {
    opts = opts || {};
    var root = new T.Group(), body = new T.Group(); root.add(body);
    var prof = buildProfile(), W = CAR.W;
    var smat = solidMat(0x0E0E0E);
    var solids = [];
    // solid: extrude the side profile across the width, then taper the greenhouse
    var shape = new T.Shape(); shape.moveTo(prof[0][0], prof[0][1]);
    for (var i = 1; i < prof.length; i++) shape.lineTo(prof[i][0], prof[i][1]);
    var geo = new T.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false, curveSegments: 1 });
    geo.translate(0, 0, -W / 2);
    geo.applyMatrix4(new T.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
    var pa = geo.attributes.position;
    for (i = 0; i < pa.count; i++) pa.setX(i, pa.getX(i) * taper(pa.getY(i)));
    geo.computeVertexNormals();
    var mesh = new T.Mesh(geo, smat); body.add(mesh); solids.push(mesh);

    function P(side, z, y) { return V(side * W / 2 * taper(y), y, z); }
    var main = new Segs(), inner = new Segs();
    [-1, 1].forEach(function (s) {
      main.poly(prof.map(function (q) { return P(s, q[0], q[1]); }), true);
      // side glass
      var win = chaikin([[-1.78, 1.02], [-1.55, 1.4], [0.42, 1.4], [1.3, 1.02]], 1).map(function (q) { return P(s * 0.995, q[0], q[1]); });
      inner.poly(win, true);
      inner.add(P(s, -0.28, 1.02), P(s, -0.28, 1.42));             // B-pillar
      inner.add(P(s, -0.28, 0.36), P(s, -0.28, 1.0));              // door shut line
      inner.add(P(s, 1.0, 0.4), P(s, 1.12, 0.98));                 // front door line
      inner.add(P(s, -2.2, 0.98), P(s, 1.42, 0.98));               // belt line
      inner.add(P(s, -0.62, 0.84), P(s, -0.38, 0.84)); inner.add(P(s, 0.62, 0.84), P(s, 0.86, 0.84));   // handles
    });
    // cross edges (corners of the silhouette)
    [[2.2, 0.3], [2.3, 0.6], [2.2, 0.88], [1.42, 1.0], [0.5, 1.5], [-1.62, 1.52], [-2.16, 1.3], [-2.3, 0.84], [-2.24, 0.3]].forEach(function (q) {
      main.add(P(-1, q[0], q[1]), P(1, q[0], q[1]));
    });
    // windscreen and rear glass frames
    inner.poly([P(-0.9, 1.45, 1.04), P(0.9, 1.45, 1.04), P(0.86, 0.6, 1.43), P(-0.86, 0.6, 1.43)], true);
    inner.poly([P(-0.86, -2.1, 1.3), P(0.86, -2.1, 1.3), P(0.82, -1.68, 1.48), P(-0.82, -1.68, 1.48)], true);
    // front: grille + headlight strips; rear: tail strip
    inner.poly([V(-0.42, 0.42, 2.25), V(0.42, 0.42, 2.25), V(0.48, 0.66, 2.29), V(-0.48, 0.66, 2.29)], true);
    var lamps = new Segs(), tails = new Segs();
    lamps.add(V(-0.86, 0.76, 2.25), V(-0.5, 0.78, 2.28)); lamps.add(V(0.86, 0.76, 2.25), V(0.5, 0.78, 2.28));
    tails.add(V(-0.86, 1.0, -2.27), V(0.86, 1.0, -2.27));
    var lampMat = lineMat({ color: 0xFFFFFF, lw: 4, opacity: 0 }), tailMat = lineMat({ color: COL.orange, lw: 4, opacity: 0 });
    body.add(makeLines(lamps, lampMat)); body.add(makeLines(tails, tailMat));
    var hl = [glowSprite(0xFFFFFF, 0.9, 0), glowSprite(0xFFFFFF, 0.9, 0)];
    hl[0].position.set(-0.7, 0.77, 2.4); hl[1].position.set(0.7, 0.77, 2.4); body.add(hl[0]); body.add(hl[1]);
    var tl = glowSprite(COL.orange, 1.4, 0); tl.position.set(0, 1.0, -2.4); body.add(tl);

    var mainMat = lineMat({ color: COL.line, lw: opts.lw || 3.2 });
    var innerMat = lineMat({ color: 0x8A8A8A, lw: 1.4, opacity: 0.9 });
    var brandMat = lineMat({ color: COL.orange, lw: 2.6 });
    brandMat.transparent = true;   // drawn after the body, so the far-side lettering is hidden by it
    var brandL = makeLines(letterSIXT(new Segs(), function (sd, z, y) { return P(sd * 1.004, z, y); }, 0.25, 0.5, 0.24), brandMat);
    brandL.renderOrder = 6; body.add(brandL);
    body.add(makeLines(main, mainMat)); body.add(makeLines(inner, innerMat));

    // wheels
    var wheels = [], wheelMat = lineMat({ color: COL.line, lw: 2.6 }), R = CAR.WR;
    [[-0.8, 1.38], [0.8, 1.38], [-0.8, -1.38], [0.8, -1.38]].forEach(function (w) {
      var g = new T.Group(); g.position.set(w[0], R, w[1]);
      var m = new T.Mesh(new T.CylinderGeometry(R, R, 0.24, 28).rotateZ(Math.PI / 2), smat); g.add(m); solids.push(m);
      var s = new Segs(), side = w[0] > 0 ? 0.125 : -0.125;
      s.poly(circlePts(side, 0, 0, R, 32, 'zy'), false);
      s.poly(circlePts(side, 0, 0, R * 0.62, 24, 'zy'), false);
      s.poly(circlePts(side, 0, 0, R * 0.14, 10, 'zy'), false);
      for (var k = 0; k < 5; k++) { var a = k / 5 * Math.PI * 2; s.add(V(side, Math.sin(a) * R * 0.16, Math.cos(a) * R * 0.16), V(side, Math.sin(a) * R * 0.6, Math.cos(a) * R * 0.6)); }
      g.add(makeLines(s, wheelMat)); body.add(g); wheels.push(g);
    });

    /* upsell parts: roof box (ski trip), child seat (x-ray through the glass), drawn in on demand */
    var roof = new T.Group(); body.add(roof);
    var rs = new Segs(), rmat = solidMat(0x151515);
    var rb = rbox({ size: [0.86, 0.26, 1.9], r: 0.11, axis: 'x', pos: [0, 1.78, -0.55] });
    var rmesh = new T.Mesh(rb.geo, rmat); roof.add(rmesh);
    rs.merge(rb.segs);
    [-0.62, 0.62].forEach(function (x) { rs.add(V(x, 1.56, -1.5), V(x, 1.56, 0.3)); rs.add(V(x * 0.6, 1.56, -1.1), V(x * 0.6, 1.66, -1.1)); rs.add(V(x * 0.6, 1.56, 0.0), V(x * 0.6, 1.66, 0.0)); });
    rs.add(V(-0.6, 1.66, -1.1), V(0.6, 1.66, -1.1)); rs.add(V(-0.6, 1.66, 0.0), V(0.6, 1.66, 0.0));
    var roofMat = lineMat({ color: COL.orange, lw: 3.2, opacity: 0 });
    var roofL = makeLines(rs, roofMat); roof.add(roofL);
    var roofGlow = glowSprite(COL.orange, 2.6, 0); roofGlow.position.set(0, 1.85, -0.55); roof.add(roofGlow);

    var seat = new T.Group(); body.add(seat);
    var ss = new Segs();
    ss.merge(rbox({ size: [0.44, 0.12, 0.46], r: 0.05, axis: 'x', pos: [0, 0.62, -0.95] }).segs);   // base
    ss.merge(rbox({ size: [0.44, 0.62, 0.12], r: 0.06, axis: 'x', pos: [0, 0.98, -1.16] }).segs);   // back
    ss.merge(rbox({ size: [0.08, 0.3, 0.4], r: 0.03, axis: 'x', pos: [-0.22, 0.8, -0.98] }).segs);
    ss.merge(rbox({ size: [0.08, 0.3, 0.4], r: 0.03, axis: 'x', pos: [0.22, 0.8, -0.98] }).segs);
    var seatMat = lineMat({ color: COL.orange, lw: 2.4, opacity: 0 });
    seatMat.depthTest = false; seatMat.depthWrite = false;
    var seatL = makeLines(ss, seatMat); seatL.renderOrder = 8; seat.position.x = 0.42; seat.add(seatL);

    var under = floorGlow(COL.orange, 6.2); under.position.y = 0.01; root.add(under);

    var cDim = new T.Color(0x3C3C3C), cOn = new T.Color(COL.line), tmp = new T.Color();
    var api = {
      root: root, body: body, solids: solids, smat: smat, segs: main,
      roofL: roofL, roofCount: rs.count(),
      set: function (vis, bright, offset, roofV, seatV, lights, glow) {
        root.visible = vis > 0.002; if (!root.visible) return;
        body.position.z = offset || 0;
        wheels.forEach(function (w) { w.rotation.x = (offset || 0) / R; });
        var op = Math.min(1, vis);
        smat.opacity = op; smat.depthWrite = op > 0.98;
        tmp.copy(cDim).lerp(cOn, bright); mainMat.color.copy(tmp).multiplyScalar(op); mainMat.opacity = 1;
        wheelMat.color.copy(tmp).multiplyScalar(op);
        innerMat.color.setHex(0x8A8A8A).multiplyScalar((0.45 + 0.55 * bright) * op);
        brandMat.color.setHex(COL.orange).multiplyScalar((0.35 + 0.65 * bright) * op);
        lampMat.opacity = lights * op; tailMat.opacity = lights * op;
        hl[0].material.opacity = hl[1].material.opacity = 0.55 * lights * op; tl.material.opacity = 0.35 * lights * op;
        // roof box draws in segment by segment
        roof.visible = roofV > 0.002;
        roofL.geometry.instanceCount = Math.max(1, Math.round(api.roofCount * Math.min(1, roofV * 1.25)));
        roofMat.opacity = Math.min(1, roofV * 2) * op; rmat.opacity = smooth(0.5, 1, roofV) * op; rmat.transparent = true;
        roofGlow.material.opacity = 0.18 * smooth(0.6, 1, roofV) * op;
        seat.visible = seatV > 0.002; seatMat.opacity = seatV * op * 0.95;
        under.material.opacity = 0.32 * glow * op;
      }
    };
    return api;
  }
  CARM.makeCar = makeCar;

  /* =====================================================================
   * Sports coupe (M4-like): long bonnet, fastback roof, tall twin grille, big wheels.
   * Same drawing style as makeCar; used for the "A car you'll love" render.
   * ===================================================================== */
  function makeCoupe(opts) {
    opts = opts || {};
    var root = new T.Group(), W = 1.92, R = 0.37, AR = 0.45, AX = 1.45;
    function tp(y) { return 1 - 0.2 * smooth(0.9, 1.3, y); }
    var pts = [];
    function arch(cz) { for (var i = 0; i <= 16; i++) { var a = i / 16 * Math.PI; pts.push([cz + AR * Math.cos(a), 0.37 + AR * Math.sin(a) * 0.9, 1]); } }
    pts.push([2.36, 0.24]); pts.push([AX + AR, 0.26, 1]); arch(AX); pts.push([AX - AR, 0.26, 1]);
    pts.push([-AX + AR, 0.26, 1]); arch(-AX); pts.push([-AX - AR, 0.26, 1]);
    pts.push([-2.32, 0.28]); pts.push([-2.38, 0.62]); pts.push([-2.3, 0.93]); pts.push([-2.02, 0.99]);
    pts.push([-1.74, 1.0]); pts.push([-0.95, 1.27]); pts.push([-0.12, 1.31]); pts.push([0.95, 0.97]);
    pts.push([2.08, 0.8]); pts.push([2.38, 0.56]);
    var prof = chaikin(pts, 2);

    var smat = solidMat(0x0E0E0E);
    var shape = new T.Shape(); shape.moveTo(prof[0][0], prof[0][1]);
    for (var i = 1; i < prof.length; i++) shape.lineTo(prof[i][0], prof[i][1]);
    var geo = new T.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false, curveSegments: 1 });
    geo.translate(0, 0, -W / 2);
    geo.applyMatrix4(new T.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
    var pa = geo.attributes.position;
    for (i = 0; i < pa.count; i++) pa.setX(i, pa.getX(i) * tp(pa.getY(i)));
    geo.computeVertexNormals();
    root.add(new T.Mesh(geo, smat));

    function P(side, z, y) { return V(side * W / 2 * tp(y), y, z); }
    var main = new Segs(), inner = new Segs(), lamps = new Segs(), tails = new Segs(), accent = new Segs();
    [-1, 1].forEach(function (s) {
      main.poly(prof.map(function (q) { return P(s, q[0], q[1]); }), true);
      inner.poly(chaikin([[-1.62, 0.99], [-0.93, 1.24], [-0.1, 1.28], [0.86, 0.97]], 1).map(function (q) { return P(s * 0.995, q[0], q[1]); }), true);
      inner.add(P(s, -1.18, 1.0), P(s, -1.0, 1.17));                 // rear quarter kink
      inner.add(P(s, -0.62, 0.34), P(s, -0.62, 0.97));               // door shut line
      inner.add(P(s, 0.92, 0.42), P(s, 0.98, 0.95));                 // front door line
      inner.add(P(s, -2.28, 0.95), P(s, 0.95, 0.95));                // shoulder line
      inner.add(P(s, -0.95, 0.33), P(s, 0.95, 0.33));                // sill
      inner.add(P(s, -0.3, 0.84), P(s, -0.08, 0.84));                // handle
      accent.add(P(s, 1.12, 0.6), P(s, 1.34, 0.66));                 // side gill
    });
    [[2.36, 0.24], [2.38, 0.56], [2.08, 0.8], [0.95, 0.97], [-0.12, 1.31], [-0.95, 1.27], [-1.74, 1.0], [-2.02, 0.99], [-2.3, 0.93], [-2.38, 0.62], [-2.32, 0.28]].forEach(function (q) {
      main.add(P(-1, q[0], q[1]), P(1, q[0], q[1]));
    });
    inner.poly([P(-0.95, 0.95, 0.98), P(0.95, 0.95, 0.98), P(0.84, -0.1, 1.29), P(-0.84, -0.1, 1.29)], true);   // windscreen
    inner.poly([P(-0.86, -1.72, 1.0), P(0.86, -1.72, 1.0), P(0.8, -0.95, 1.26), P(-0.8, -0.95, 1.26)], true);  // rear glass
    // tall twin grille with slats
    [-1, 1].forEach(function (sx) {
      var cx = 0.19 * sx, hw = 0.15, y0 = 0.28, y1 = 0.64, z = 2.385;
      var g = chaikin([[cx - hw, y0], [cx + hw, y0], [cx + hw, y1], [cx - hw, y1]], 2).map(function (q) { return V(q[0], q[1], z); });
      accent.poly(g, true);
      for (var k = 1; k < 4; k++) { var x = cx - hw + 2 * hw * k / 4; inner.add(V(x, y0 + 0.04, z), V(x, y1 - 0.04, z)); }
      lamps.add(V(0.42 * sx, 0.6, 2.36), V(0.86 * sx, 0.66, 2.26));     // angular headlight
      lamps.add(V(0.5 * sx, 0.55, 2.36), V(0.8 * sx, 0.58, 2.28));
      inner.add(V(0.5 * sx, 0.3, 2.36), V(0.86 * sx, 0.34, 2.3));        // lower intake
      tails.add(V(0.5 * sx, 0.86, -2.33), V(0.9 * sx, 0.84, -2.3)); tails.add(V(0.9 * sx, 0.84, -2.3), V(0.92 * sx, 0.74, -2.31));
      [0.52, 0.72].forEach(function (ex) { inner.poly(circlePts(ex * sx, 0.33, -2.34, 0.06, 12, 'xy'), false); });   // quad exhaust
    });
    var mainMat = lineMat({ color: COL.line, lw: opts.lw || 3.4 }), innerMat = lineMat({ color: 0x8A8A8A, lw: 1.4, opacity: 0.9 });
    var accentMat = lineMat({ color: COL.line, lw: 2.4 }), lampMat = lineMat({ color: 0xFFFFFF, lw: 4.2 }), tailMat = lineMat({ color: COL.orange, lw: 4 });
    root.add(makeLines(main, mainMat)); root.add(makeLines(inner, innerMat)); root.add(makeLines(accent, accentMat));
    root.add(makeLines(lamps, lampMat)); root.add(makeLines(tails, tailMat));
    var bm = lineMat({ color: COL.orange, lw: 2.6 }); bm.transparent = true;
    var bl = makeLines(letterSIXT(new Segs(), function (sd, z, y) { return P(sd * 1.004, z, y); }, 0.1, 0.5, 0.22), bm); bl.renderOrder = 6; root.add(bl);
    smat.opacity = 1; smat.depthWrite = true;
    [-1, 1].forEach(function (sx) { var h = glowSprite(0xFFFFFF, 0.8, 0.5); h.position.set(0.66 * sx, 0.62, 2.45); root.add(h); });

    var wheelMat = lineMat({ color: COL.line, lw: 2.8 });
    [[-0.84, AX], [0.84, AX], [-0.84, -AX], [0.84, -AX]].forEach(function (w) {
      var g = new T.Group(); g.position.set(w[0], R, w[1]);
      g.add(new T.Mesh(new T.CylinderGeometry(R, R, 0.28, 32).rotateZ(Math.PI / 2), smat));
      var sg = new Segs(), side = w[0] > 0 ? 0.145 : -0.145;
      sg.poly(circlePts(side, 0, 0, R, 36, 'zy'), false);
      sg.poly(circlePts(side, 0, 0, R * 0.76, 30, 'zy'), false);
      sg.poly(circlePts(side, 0, 0, R * 0.16, 10, 'zy'), false);
      for (var k = 0; k < 5; k++) {
        var a = k / 5 * Math.PI * 2;
        [-0.12, 0.12].forEach(function (d) { sg.add(V(side, Math.sin(a) * R * 0.18, Math.cos(a) * R * 0.18), V(side, Math.sin(a + d) * R * 0.74, Math.cos(a + d) * R * 0.74)); });
      }
      g.add(makeLines(sg, wheelMat)); root.add(g);
    });
    var under = floorGlow(COL.orange, 6.0); under.position.y = 0.01; under.material.opacity = 0.35; root.add(under);
    return { root: root };
  }
  CARM.makeCoupe = makeCoupe;


  /* =====================================================================
   * Decision clutter: ~40 floating form cards (toggle + label line), one shared material.
   * ===================================================================== */
  function makeClutter(n) {
    var root = new T.Group(), cards = [];
    var mat = lineMat({ color: 0x9A9A9A, lw: 2.0, opacity: 0 });
    var omat = lineMat({ color: COL.orange, lw: 2.2, opacity: 0 });
    var fmat = new T.MeshBasicMaterial({ color: 0x101010, transparent: true, opacity: 0, depthWrite: false });
    var rnd = (function () { var s = 7; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
    for (var i = 0; i < n; i++) {
      var g = new T.Group(), w = 0.62 + rnd() * 0.3, h = 0.3 + rnd() * 0.08;
      var s = new Segs(), t = new Segs();
      s.poly([V(-w / 2, -h / 2, 0), V(w / 2, -h / 2, 0), V(w / 2, h / 2, 0), V(-w / 2, h / 2, 0)], true);
      s.add(V(-w / 2 + 0.06, 0.04, 0), V(-w / 2 + 0.06 + w * 0.42, 0.04, 0));
      s.add(V(-w / 2 + 0.06, -0.05, 0), V(-w / 2 + 0.06 + w * 0.26, -0.05, 0));
      var tx = w / 2 - 0.13, on = rnd() < 0.3;
      t.poly(circlePts(tx, 0, 0, 0.055, 14, 'xy'), true);
      var face = new T.Mesh(new T.PlaneGeometry(w, h), fmat); g.add(face);
      g.add(makeLines(s, mat)); g.add(makeLines(t, on ? omat : mat));
      var a = rnd() * Math.PI * 2, r = 0.45 + 0.55 * Math.sqrt(rnd());
      var home = V(Math.cos(a) * r * 2.9, 1.9 + Math.sin(a) * r * 1.15 + (rnd() - 0.5) * 0.3, 0.6 + (rnd() - 0.5) * 2.4);
      g.userData = { home: home, ph: rnd() * 6.28, rot: (rnd() - 0.5) * 0.5, tilt: (rnd() - 0.5) * 0.3 };
      root.add(g); cards.push(g);
    }
    var target = V(0, 2.35, 0.6), tv = new T.Vector3();
    return {
      root: root,
      set: function (vis, merge, t, still) {
        root.visible = vis > 0.002 && merge < 0.999; if (!root.visible) return;
        var fade = vis * (1 - smooth(0.55, 1, merge));
        mat.opacity = fade * 0.85; omat.opacity = fade; fmat.opacity = fade * 0.85;
        cards.forEach(function (g, i) {
          var u = g.userData, tt = still ? 0 : t;
          var m = smooth(i / cards.length * 0.35, 0.65 + i / cards.length * 0.35, merge);
          tv.copy(u.home); tv.y += Math.sin(tt * 0.6 + u.ph) * 0.05 + (1 - vis) * -0.4;
          g.position.copy(tv).lerp(target, m);
          var sc = 1 - 0.85 * m; g.scale.set(sc, sc, sc);
          g.rotation.set(u.tilt, u.rot * (1 - m), Math.sin(tt * 0.4 + u.ph) * 0.03);
        });
      }
    };
  }
  CARM.makeClutter = makeClutter;

  /* parking bay markings on the floor */
  function makeBays(xs) {
    var s = new Segs();
    xs.forEach(function (x) { [-1.45, 1.45].forEach(function (dx) { s.add(V(x + dx, 0.006, -2.6), V(x + dx, 0.006, 3.0)); }); });
    var mat = lineMat({ color: 0xD8D8D8, lw: 2.2, opacity: 0 });
    var l = makeLines(s, mat); l.userData.room = true;
    // orange stop bar in each bay
    var o = new Segs(); xs.forEach(function (x) { o.add(V(x - 0.7, 0.007, -2.45), V(x + 0.7, 0.007, -2.45)); });
    var omat = lineMat({ color: COL.orange, lw: 4, opacity: 0 });
    var root = new T.Group(); root.add(l); root.add(makeLines(o, omat));
    return { root: root, set: function (v, ov) { mat.opacity = 0.5 * v; omat.opacity = ov === undefined ? v : ov; } };
  }
  CARM.makeBays = makeBays;
})();
