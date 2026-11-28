/* SIXT pitch · persistent WebGL stage: renderer, garage, lighting, cast, packets, camera.
 * CARM.Stage.init(canvas, opts) → stage or null (WebGL unavailable). stage.apply(state, t, still) then stage.render().
 * Same architecture as the CT Bed Dock deck; the cast is three cars in parking bays.
 */
(function () {
  'use strict';
  var T = THREE, CARM = window.CARM, COL = CARM.COL, V = CARM.V, Segs = CARM.Segs, smooth = CARM.smooth;
  var BAYS = CARM.BAYS = [-3.2, 0, 3.2];
  var WALL = -2.75;

  function init(canvas, opts) {
    var renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch (e) { return null; }
    if (!renderer || !renderer.getContext()) return null;
    renderer.setClearColor(COL.bg, 1);

    var scene = new T.Scene();
    scene.fog = new T.Fog(COL.bg, 11, 32);
    var camera = new T.PerspectiveCamera(35, 16 / 9, 0.1, 90);

    var hemi = new T.HemisphereLight(0xC8C8C8, 0x050505, 0.45); scene.add(hemi);
    var key = new T.DirectionalLight(0xFFFFFF, 0.3); key.position.set(-3, 7, 6); scene.add(key);

    /* ---------- garage ---------- */
    var wall = new T.Mesh(new T.PlaneGeometry(30, 7), new T.MeshLambertMaterial({ color: 0x0A0A0A, emissive: 0x060606 }));
    wall.position.set(0, 3.5, WALL - 0.01); scene.add(wall);
    var floor = new T.Mesh(new T.PlaneGeometry(44, 34), new T.MeshLambertMaterial({ color: 0x070707, emissive: 0x050505 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.001, 8); scene.add(floor);
    var gp = [], x, z;
    for (x = -14; x <= 14.001; x += 0.6) gp.push(x, 0.002, WALL, x, 0.002, 16);
    for (z = WALL; z <= 16.001; z += 0.6) gp.push(-14, 0.002, z, 14, 0.002, z);
    var gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3));
    var gridMat = new T.LineBasicMaterial({ color: 0x1A1A1A, transparent: true, opacity: 0.8 });
    scene.add(new T.LineSegments(gg, gridMat));
    // wall: floor line, a thin orange brand stripe as a skirting line (never crosses the captions)
    var hairMat = CARM.lineMat({ color: 0x2A2A2A, lw: 1.6 });
    var hairL = CARM.makeLines(new Segs().add(V(-15, 0.004, WALL + 0.01), V(15, 0.004, WALL + 0.01)), hairMat); hairL.userData.room = true; scene.add(hairL);
    var stripeMat = CARM.lineMat({ color: COL.orange, lw: 3.2, opacity: 0.9 });
    var stripe = CARM.makeLines(new Segs().add(V(-15, 0.05, WALL + 0.02), V(15, 0.05, WALL + 0.02)), stripeMat); stripe.userData.room = true; scene.add(stripe);
    var bays = CARM.makeBays(BAYS); scene.add(bays.root);

    var DN = (opts && opts.dust) || 150, dpos = new Float32Array(DN * 3), dseed = [];
    for (var i = 0; i < DN; i++) {
      var s = { x: -7 + Math.random() * 14, y: 0.2 + Math.random() * 3, z: -2.5 + Math.random() * 8, p: Math.random() * 6.28, sp: 0.4 + Math.random() * 0.8 };
      dseed.push(s); dpos[i * 3] = s.x; dpos[i * 3 + 1] = s.y; dpos[i * 3 + 2] = s.z;
    }
    var dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dpos, 3));
    var dustMat = new T.PointsMaterial({ map: CARM.TEX.glow, color: 0x9A9A9A, size: 0.05, sizeAttenuation: true, transparent: true, opacity: 0.4,
      blending: T.AdditiveBlending, depthWrite: false, fog: false });
    var dust = new T.Points(dg, dustMat); scene.add(dust);

    /* ---------- cast ---------- */
    var cars = BAYS.map(function (bx) { var c = CARM.makeCar(); c.root.position.set(bx, 0, 0); scene.add(c.root); return c; });
    var clutter = CARM.makeClutter(42); scene.add(clutter.root);

    // links along the wall (how it works): hero → neighbours
    function arcPts(xa, xb, n) {
      var pts = []; for (var k = 0; k <= n; k++) { var u = k / n; pts.push(V(xa + (xb - xa) * u, 1.9 + Math.sin(u * Math.PI) * 0.7, WALL + 0.05)); } return pts;
    }
    var linkPaths = [arcPts(BAYS[1], BAYS[0], 60), arcPts(BAYS[1], BAYS[2], 60)];
    var linkMat = CARM.lineMat({ color: COL.orange, lw: 3.6, opacity: 0, additive: true, fog: false });
    var links = linkPaths.map(function (p) { var l = CARM.makeLines(new Segs().poly(p, false), linkMat); scene.add(l); return l; });

    /* ---------- packets ---------- */
    var pk = [];
    function packet(color, size) {
      var m = new T.SpriteMaterial({ map: CARM.TEX.square, color: color, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false });
      var sp = new T.Sprite(m); sp.scale.set(size, size, 1); sp.userData.size = size; scene.add(sp); return sp;
    }
    function bez(a, b, c, n) { var pts = []; for (var k = 0; k <= n; k++) { var u = k / n, w = 1 - u; pts.push(V(a.x * w * w + 2 * b.x * u * w + c.x * u * u, a.y * w * w + 2 * b.y * u * w + c.y * u * u, a.z * w * w + 2 * b.z * u * w + c.z * u * u)); } return pts; }
    function lerpPath(pts, u) { var f = u * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f)); return pts[k].clone().lerp(pts[k + 1], f - k); }
    // trip data (emails) streaming in from the left into the hero car
    for (var m = 0; m < 14; m++) {
      var y0 = 0.9 + (m % 5) * 0.45, z0 = 2.2 + (m % 3) * 1.2;
      pk.push({ kind: 'mail', s: packet(m % 3 ? COL.line : COL.orange, 0.16), off: m / 14, sp: 0.18,
        path: bez(V(-9.5, y0, z0), V(-4.5, y0 + 1.2, z0 - 0.5), V(0, 1.1, 0.4), 40) });
    }
    linkPaths.forEach(function (p, li) {
      for (var k = 0; k < 3; k++) pk.push({ kind: 'link', s: packet(COL.orange, 0.16), off: k / 3 + li * 0.17, sp: 0.24, path: p });
    });
    for (var k2 = 0; k2 < 5; k2++) pk.push({ kind: 'up', s: packet(COL.line, 0.14), off: k2 / 5, sp: 0.2, path: [V(0, 1.9, WALL + 0.05), V(0, 4.2, WALL + 0.05)] });

    /* ---------- sizing ---------- */
    var bufW = 0, bufH = 0;
    function resize(cssScale, pr) {
      var w = Math.max(2, Math.round(1920 * cssScale * pr)), h = Math.max(2, Math.round(1080 * cssScale * pr));
      if (w === bufW && h === bufH) return false;
      bufW = w; bufH = h;
      renderer.setPixelRatio(1); renderer.setSize(w, h, false);
      var kk = h / 1080;
      CARM.lineMats.forEach(function (mm) { mm.resolution.set(w, h); mm.linewidth = mm.userData.lw * kk; });
      return true;
    }

    /* ---------- camera with frame shift ---------- */
    var look = new T.Vector3();
    function setCamera(px, py, pz, lx, ly, lz, sx, sy) {
      camera.position.set(px, py, pz); look.set(lx, ly, lz); camera.lookAt(look);
      camera.updateProjectionMatrix();
      camera.projectionMatrix.elements[8] -= 2 * sx;
      camera.projectionMatrix.elements[9] -= 2 * sy;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      camera.updateMatrixWorld();
    }

    /* ---------- apply one complete world state ---------- */
    function apply(S, t, still) {
      var L = S.light;
      hemi.intensity = 0.3 + 0.25 * L; key.intensity = 0.15 + 0.2 * L;
      gridMat.opacity = 0.45 + 0.4 * L;
      stripeMat.opacity = 0.35 + 0.55 * S.stripe;
      bays.set(S.bays, S.bayO);
      for (var i = 0; i < 3; i++) {
        var hero = i === 1;
        cars[i].set(S['cv' + i], S['cb' + i], hero ? S.cz1 : 0, hero ? S.roof : 0, hero ? S.seat : 0, hero ? S.lights : S.lights * 0.0, hero ? S.glow : 0);
      }
      clutter.set(S.clut, S.merge, t, still);
      links.forEach(function (l, k) {
        var p = Math.min(1, Math.max(0, S.links * 1.25 - k * 0.12));
        l.geometry.instanceCount = Math.max(1, Math.round(l.userData.count * p)); l.visible = p > 0.002;
      });
      linkMat.opacity = Math.min(1, S.links * 1.3);
      pk.forEach(function (p) {
        var a = p.kind === 'mail' ? S.mail : S.links;
        var tt = still ? 0.37 : t, u = (p.off + tt * p.sp) % 1;
        a *= smooth(0, 0.08, u) * smooth(1, 0.88, u);
        p.s.visible = a > 0.01;
        if (p.s.visible) { p.s.position.copy(lerpPath(p.path, u)); p.s.material.opacity = a * 0.95; }
      });
      dust.visible = S.dust > 0.01; dustMat.opacity = 0.35 * S.dust;
      if (!still) {
        for (var j = 0; j < DN; j++) {
          var d = dseed[j];
          dpos[j * 3] = d.x + Math.sin(t * 0.05 * d.sp + d.p) * 0.35;
          dpos[j * 3 + 1] = d.y + Math.sin(t * 0.08 * d.sp + d.p * 2) * 0.18;
          dpos[j * 3 + 2] = d.z + Math.cos(t * 0.04 * d.sp + d.p) * 0.3;
        }
        dg.attributes.position.needsUpdate = true;
      }
    }

    var pv = new T.Vector3();
    function project(v, out) {
      pv.copy(v).project(camera);
      out.x = (pv.x + 1) / 2 * 1920; out.y = (1 - pv.y) / 2 * 1080; out.z = pv.z;
      return out;
    }
    var wv3 = new T.Vector3();
    function worldOf(obj, local) { obj.updateMatrixWorld(); return wv3.copy(local).applyMatrix4(obj.matrixWorld); }

    return {
      renderer: renderer, scene: scene, camera: camera, cars: cars,
      resize: resize, setCamera: setCamera, apply: apply, project: project, worldOf: worldOf,
      render: function () { renderer.render(scene, camera); }
    };
  }

  CARM.Stage = { init: init };
})();
