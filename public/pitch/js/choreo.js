/* SIXT pitch · choreography (same engine as the CT Bed Dock deck).
 * One declarative finished state per slide, explicit timelines between neighbours,
 * synced with html-ppt's .slide.is-active. Classic script.
 * URL flags: ?still=1 (no motion), ?still=1&p=0.5 (incoming choreography frozen at 50 %), ?debug=1.
 */
(function () {
  'use strict';
  var CARM = window.CARM;
  var Q = location.search || '';
  function qp(name) { var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(Q); return m ? decodeURIComponent(m[1]) : null; }
  var PREVIEW = /[?&]preview=\d+/.test(Q);
  var STILL = qp('still') === '1' || PREVIEW;
  var P = qp('p') !== null ? Math.max(0, Math.min(1, parseFloat(qp('p')) || 0)) : null;
  var DEBUG = qp('debug') === '1';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (REDUCED && !PREVIEW && qp('still') === null) STILL = true;
  var COARSE = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  var errs = window.__carmErrors = [];
  window.addEventListener('error', function (e) { errs.push(String(e.message || e)); showErr(); });
  function showErr() {
    if (!DEBUG) return; var el = document.getElementById('dbg');
    if (!el) { el = document.createElement('pre'); el.id = 'dbg'; document.body.appendChild(el); }
    el.textContent = 'errors: ' + errs.length + '\n' + errs.join('\n');
  }

  var E = {
    io: function (t) { return t * t * t * (t * (t * 6 - 15) + 10); },
    sine: function (t) { return 0.5 - 0.5 * Math.cos(Math.PI * t); },
    out: function (t) { return 1 - Math.pow(1 - t, 3); },
    lin: function (t) { return t; }
  };

  /* ---------- finished states ---------- */
  function orbitPos(look, r, h, azDeg) { var a = azDeg * Math.PI / 180; return [look[0] + r * Math.sin(a), h, look[2] + r * Math.cos(a)]; }
  var BASE = {
    light: 1, dust: 1, stripe: 1, bays: 1, bayO: 1,
    cv0: 0, cv1: 1, cv2: 0, cb0: 0.5, cb1: 1, cb2: 0.5, cz1: 0,
    lights: 1, glow: 1, roof: 0, seat: 0,
    clut: 0, merge: 0, mail: 0, links: 0,
    lab: 0,    // upsell labels on the car (slide 4)
    tags: 0,   // car tags in the lot (slide 5)
    tag: 0     // "Booked" tag (slide 7)
  };
  function S(over, cam) {
    var o = {}, k; for (k in BASE) o[k] = BASE[k]; for (k in over) o[k] = over[k];
    o.px = cam.pos[0]; o.py = cam.pos[1]; o.pz = cam.pos[2]; o.lx = cam.look[0]; o.ly = cam.look[1]; o.lz = cam.look[2];
    o.sx = cam.sx || 0; o.sy = cam.sy || 0; return o;
  }
  function mix(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }

  var LK = [0, 0.85, 0.2];
  var UPSOLD = { roof: 1, seat: 1 };
  var STOPS = [
    { name: 'cover', idle: 'none', st: S({}, { pos: orbitPos(LK, 9.6, 2.5, 38), look: LK, sx: 0.2, sy: -0.03 }) },
    { name: 'funnel', idle: 'breathe', st: S({ light: 0.55, lights: 0, glow: 0, cb1: 0.35, clut: 1, stripe: 0.3, bayO: 0.4 },
      { pos: orbitPos([0, 1.45, 0.4], 11.2, 2.7, -18), look: [0, 1.45, 0.4], sx: -0.2, sy: 0.0 }) },
    { name: 'inbox', idle: 'breathe', st: S({ clut: 1, merge: 1, mail: 1, glow: 0.6 },
      { pos: orbitPos([0, 0.9, 0.3], 9.6, 2.2, 32), look: [0, 0.9, 0.3], sx: 0.22, sy: -0.02 }) },
    { name: 'upsell', idle: 'breathe', st: S(mix(UPSOLD, { lab: 1 }),
      { pos: orbitPos([0, 1.0, -0.1], 9.2, 4.0, 64), look: [0, 1.0, -0.1], sx: -0.24, sy: -0.02 }) },
    { name: 'checkin', idle: 'breathe', st: S(mix(UPSOLD, { cv0: 1, cv2: 1, tags: 1, glow: 1, cb0: 0.35, cb2: 0.6 }),
      { pos: orbitPos([0, 0.4, 0.4], 9.5, 15.5, 10), look: [0, 0.4, 0.4], sx: 0.24, sy: -0.04 }) },
    { name: 'how', idle: 'breathe', st: S(mix(UPSOLD, { light: 0.6, glow: 0.5, lights: 0.6, stripe: 0.4 }),
      { pos: orbitPos([0, 1.0, 0], 12.5, 3.2, 40), look: [0, 1.0, 0], sx: 0.0, sy: 0.0 }) },
    { name: 'why', idle: 'breathe', st: S(mix(UPSOLD, { light: 0.85 }),
      { pos: orbitPos([0, 1.0, 0], 11.0, 3.4, -34), look: [0, 1.0, 0], sx: 0.24, sy: 0.24 }) },
    { name: 'close', idle: 'push', st: S(mix(UPSOLD, { tag: 1 }), { pos: orbitPos(LK, 9.0, 2.3, 48), look: LK, sx: 0.24, sy: -0.03 }) },
    { name: 'qa', idle: 'none', hold: true, st: S(mix(UPSOLD, { tag: 1 }), { pos: orbitPos(LK, 9.6, 2.3, 48), look: LK, sx: 0.3, sy: -0.03 }) }
  ];
  var CAMKEYS = ['px', 'py', 'pz', 'lx', 'ly', 'lz', 'sx', 'sy'];

  // incoming choreography per stop: key → [t0, t1, ease]
  var TRACKS = [
    null,
    // cover → funnel: lights die, the car greys out, the decision cards rise around it
    { cam: [0, 2.2], lights: [0, 0.5], glow: [0, 0.8], cb1: [0.1, 1.0], light: [0, 1.4], stripe: [0, 1.0], bayO: [0, 1.0],
      clut: [0.8, 2.2], cap: 1.7 },
    // funnel → inbox: cards collapse into one, trip data streams in, the car wakes up
    { cam: [0, 2.0], merge: [0, 1.5], mail: [0.9, 1.7], light: [0.6, 1.8], stripe: [1.0, 1.8], bayO: [1.0, 1.8],
      cb1: [1.3, 2.1], lights: [1.9, 2.15, 'out'], glow: [1.9, 2.6], cap: 1.6 },
    // inbox → upsell: data stream fades, roof box draws in, child seat appears, labels last
    { cam: [0, 2.2], mail: [0, 0.6], glow: [0.4, 1.4], roof: [1.0, 2.0, 'lin'], seat: [1.7, 2.3], lab: [2.1, 2.6], cap: 1.5 },
    // upsell → check-in: labels off, camera rises over the lot, the neighbours appear, live bay tags last
    { cam: [0, 2.4], lab: [0, 0.4], cv0: [0.7, 1.4], cv2: [0.9, 1.6], cb0: [0.7, 1.6], cb2: [0.9, 1.8], tags: [1.9, 2.5] },
    // check-in → how: neighbours leave, the lot dims behind the flow
    { cam: [0, 2.2], tags: [0, 0.4], cv0: [0.2, 0.9], cv2: [0.2, 0.9], light: [0, 1.2], glow: [0, 1.0], lights: [0, 1.0], stripe: [0, 1.2] },
    // how → why
    { cam: [0, 2.2], light: [0, 1.2], glow: [0, 1.0], lights: [0, 0.8], stripe: [0, 1.0] },
    // why → close
    { cam: [0, 2.2], light: [0, 1.2], tag: [1.7, 2.3] },
    { cam: [0, 1.6] }
  ];
  // global tempo: every transition plays at 55 % of its authored length
  var SPEED = 0.55;
  TRACKS.forEach(function (tr) { if (!tr) return; for (var k in tr) { if (k === 'cap') tr[k] *= SPEED; else { tr[k][0] *= SPEED; tr[k][1] *= SPEED; } } });
  var JUMP = 0.6;

  function trackFor(tracks, k) { return (tracks && tracks[k]) || [0, tracks ? 1.6 : JUMP, 'io']; }
  function durationOf(tracks) { var d = 0, k; for (k in tracks) if (k !== 'cap') d = Math.max(d, tracks[k][1]); return d; }
  function capTime(tracks) { var ct = tracks.cam || [0, JUMP]; return typeof tracks.cap === 'number' ? tracks.cap : ct[0] + 0.6 * (ct[1] - ct[0]); }

  var PIV = [0, 0, 0];
  function cyl(px, py, pz) { var dx = px - PIV[0], dz = pz - PIV[2]; return { r: Math.hypot(dx, dz), a: Math.atan2(dx, dz), y: py }; }
  function camLerp(a, b, e, out) {
    var ca = cyl(a.px, a.py, a.pz), cb = cyl(b.px, b.py, b.pz);
    var r = ca.r + (cb.r - ca.r) * e, an = ca.a + (cb.a - ca.a) * e;
    out.px = PIV[0] + r * Math.sin(an); out.pz = PIV[2] + r * Math.cos(an); out.py = ca.y + (cb.y - ca.y) * e;
    ['lx', 'ly', 'lz', 'sx', 'sy'].forEach(function (k) { out[k] = a[k] + (b[k] - a[k]) * e; });
  }
  function evalTransition(tr, t, out) {
    var from = tr.from, to = tr.to, k, tk, e;
    for (k in to) {
      if (CAMKEYS.indexOf(k) >= 0) continue;
      tk = trackFor(tr.tracks, k);
      e = (E[tk[2] || 'io'])(Math.max(0, Math.min(1, (t - tk[0]) / Math.max(1e-4, tk[1] - tk[0]))));
      out[k] = from[k] + (to[k] - from[k]) * e;
    }
    tk = trackFor(tr.tracks, 'cam');
    camLerp(from, to, E.io(Math.max(0, Math.min(1, (t - tk[0]) / (tk[1] - tk[0])))), out);
  }

  /* ---------- runtime ---------- */
  var stage = null, deck, slides, canvas, cur = {}, active = -1, tr = null, idle = { mode: 'none', start: 0, amp: 0 };
  var rendered = {}, anchors = {}, dots = [], needRender = true, frameT = null;
  function now() { return performance.now() / 1000; }
  function copy(o) { var r = {}, k; for (k in o) r[k] = o[k]; return r; }

  function setCaptions(i, on, instant) {
    var s = slides[i]; if (!s) return;
    if (instant) document.body.classList.add('no-anim');
    s.classList.toggle('cap-in', on);
    if (instant) { void s.offsetWidth; requestAnimationFrame(function () { if (STILL) return; document.body.classList.remove('no-anim'); }); }
  }

  function goTo(i, mode) {
    active = i;
    slides.forEach(function (s, j) {
      if (j !== i && s.classList.contains('cap-in')) setTimeout(function () { if (!s.classList.contains('is-active')) s.classList.remove('cap-in'); }, 320);
    });
    dots.forEach(function (d, j) { d.classList.toggle('on', j === i); });
    document.body.setAttribute('data-stop', STOPS[i].name);
    var target = STOPS[i].st;
    if (mode === 'snap' || !stage) {
      cur = copy(target); tr = null; rendered = copy(cur);
      idle = { mode: STOPS[i].idle, start: now(), amp: STILL ? 0 : 1 };
      setCaptions(i, true, true); needRender = true; return;
    }
    var from = copy(cur); CAMKEYS.forEach(function (k) { from[k] = rendered[k]; });
    var choreo = mode === 'choreo' && TRACKS[i];
    tr = { from: from, to: target, tracks: choreo ? TRACKS[i] : null, start: now() };
    if (!choreo) { var o = {}, k; for (k in target) if (CAMKEYS.indexOf(k) < 0) o[k] = [0, JUMP, 'io']; o.cam = [0, JUMP]; tr.tracks = o; }
    tr.D = durationOf(tr.tracks); tr.capAt = capTime(tr.tracks); tr.capped = false;
    slides[i].classList.remove('cap-in');
    idle = { mode: STOPS[i].idle, start: 0, amp: 0 };
    needRender = true;
  }

  function onActiveChange() {
    var i = slides.findIndex(function (s) { return s.classList.contains('is-active'); });
    if (i < 0 || i === active) return;
    if (active < 0 || STILL) {
      if (STILL && P !== null && i > 0 && active < 0) stillAt(i, P); else goTo(i, 'snap');
      if (STILL) kick();
      return;
    }
    goTo(i, (i === active + 1 && !tr) ? 'choreo' : 'jump');
  }
  function stillAt(i, p) {
    active = i; dots.forEach(function (d, j) { d.classList.toggle('on', j === i); });
    document.body.setAttribute('data-stop', STOPS[i].name);
    var t0 = { from: copy(STOPS[i - 1].st), to: STOPS[i].st, tracks: TRACKS[i] };
    var t = p * durationOf(TRACKS[i]);
    cur = copy(STOPS[i].st); evalTransition(t0, t, cur); rendered = copy(cur);
    idle = { mode: 'none', start: 0, amp: 0 };
    setCaptions(i, t >= capTime(TRACKS[i]), true);
    frameT = t; needRender = true;
  }

  function idleCam(base, out, t) {
    var k; for (k in base) out[k] = base[k];
    if (STILL || active === 0 || (STOPS[active] && STOPS[active].hold) || idle.amp <= 0) return out;
    var tau = t - idle.start, A = idle.amp, c = cyl(base.px, base.py, base.pz), r = c.r, a = c.a, y = c.y;
    if (idle.mode === 'breathe') { r *= 1 + A * 0.02 * Math.sin(tau * Math.PI * 2 / 14); y += A * 0.05 * Math.sin(tau * Math.PI * 2 / 11); a += A * 0.012 * Math.sin(tau * Math.PI * 2 / 17); }
    else if (idle.mode === 'push') { r *= 1 - A * 0.03 * (0.5 - 0.5 * Math.cos(tau * Math.PI * 2 / 20)); }
    else return out;
    out.px = PIV[0] + r * Math.sin(a); out.pz = PIV[2] + r * Math.cos(a); out.py = y;
    return out;
  }

  /* ---------- 3D-anchored HTML labels ---------- */
  var pt = { x: 0, y: 0, z: 0 };
  var V = CARM.V;
  var LABELS = {
    roof: { car: 1, at: V(0, 1.95, -0.2), dx: 0, dy: -18, key: 'lab' },
    seat: { car: 1, at: V(0.42, 1.25, -1.0), dx: 0, dy: -14, key: 'lab' },
    awd:  { car: 1, at: V(0.95, 0.4, 1.38), dx: 0, dy: 70, key: 'lab', below: true },
    t0:   { car: 0, at: V(0, 1.75, 0.2), dx: 0, dy: -10, key: 'tags' },
    t1:   { car: 1, at: V(0, 2.15, 0.2), dx: 0, dy: -10, key: 'tags' },
    t2:   { car: 2, at: V(0, 1.75, 0.2), dx: 0, dy: -10, key: 'tags' },
    tag:  { car: 1, at: V(0, 2.2, 0.4), dx: -10, dy: -24, key: 'tag' }
  };
  function place(el, v, op, dx, dy) {
    if (!el) return;
    if (op <= 0.005) { el.style.opacity = '0'; return; }
    stage.project(v, pt);
    el.style.opacity = String(Math.min(1, op));
    el.style.transform = 'translate(' + (pt.x + (dx || 0)).toFixed(1) + 'px,' + (pt.y + (dy || 0)).toFixed(1) + 'px)';
  }
  function syncAnchors() {
    if (!stage) return;
    Object.keys(LABELS).forEach(function (id) {
      var L = LABELS[id], car = stage.cars[L.car];
      var op = cur[L.key] * Math.min(1, cur['cv' + L.car] * 1.5);
      place(anchors[id], stage.worldOf(car.body, L.at).clone(), op, L.dx, L.dy);
    });
  }

  var camOut = {};
  function frame() {
    var t = now();
    if (tr) {
      var et = t - tr.start; evalTransition(tr, et, cur);
      if (!tr.capped && et >= tr.capAt) { tr.capped = true; setCaptions(active, true, false); }
      if (et >= tr.D) { cur = copy(tr.to); tr = null; idle.start = t; idle.amp = 0; }
      needRender = true;
    } else if (!STILL && idle.amp < 1) { idle.amp = Math.min(1, idle.amp + 1 / (60 * 2.5)); }
    var held = active === 0 || !!(STOPS[active] && STOPS[active].hold);
    if (!STILL && !(held && !tr && cur.clut < 0.01 && cur.mail < 0.01)) needRender = true;
    if (stage && needRender) {
      idleCam(cur, camOut, t);
      CAMKEYS.forEach(function (k) { rendered[k] = camOut[k]; });
      stage.setCamera(camOut.px, camOut.py, camOut.pz, camOut.lx, camOut.ly, camOut.lz, camOut.sx, camOut.sy);
      var hold = STILL || (held && !tr);
      stage.apply(cur, hold ? (frameT !== null ? frameT : 0.6) : t, hold);
      stage.render();
      syncAnchors();
      needRender = false;
    }
    if (!STILL) requestAnimationFrame(frame);
  }
  function kick() { needRender = true; if (STILL) frame(); }

  function viewScale() {
    var cs = getComputedStyle(document.body);
    var w = window.innerWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    var h = window.innerHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
    return Math.max(0.05, Math.min(w / 1920, h / 1080));
  }
  function resize() {
    if (!stage) return;
    var sc = viewScale(), pr = PREVIEW ? 1 : Math.min(2, window.devicePixelRatio || 1);
    if (COARSE) { var px = 1920 * 1080 * sc * sc * pr * pr, cap = 2.1e6; if (px > cap) pr *= Math.sqrt(cap / px); }
    if (stage.resize(sc, pr)) kick();
  }
  var rzPending = false;
  function resizeSoon() { if (rzPending) return; rzPending = true; requestAnimationFrame(function () { rzPending = false; resize(); }); }

  function init() {
    deck = document.querySelector('.deck'); if (!deck) return;
    slides = Array.prototype.slice.call(deck.querySelectorAll('.slide'));
    canvas = document.getElementById('stage3d');
    if (STILL) document.body.classList.add('no-anim');
    if (PREVIEW) document.body.classList.add('is-preview');
    Object.keys(LABELS).forEach(function (id) { anchors[id] = document.getElementById('lab-' + id); });
    dots = Array.prototype.slice.call(document.querySelectorAll('.stopdots i'));
    try { stage = CARM.Stage.init(canvas, { dust: COARSE ? 60 : 150 }); } catch (e) { console.error('stage init failed', e); errs.push(String(e)); stage = null; }
    if (!stage) document.body.classList.add('no-gl');
    cur = copy(STOPS[0].st); rendered = copy(cur);
    resize();
    window.addEventListener('resize', resizeSoon);
    window.addEventListener('orientationchange', resizeSoon);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', resizeSoon);
    var mo = new MutationObserver(onActiveChange);
    slides.forEach(function (s) { mo.observe(s, { attributes: true, attributeFilter: ['class'] }); });
    onActiveChange();
    if (STILL) { if (document.fonts && document.fonts.ready) document.fonts.ready.then(kick).catch(function () {}); setTimeout(kick, 300); }
    requestAnimationFrame(frame);
    window.__carm = { goTo: goTo, stops: STOPS, tracks: TRACKS, kick: kick, get state() { return cur; }, get busy() { return !!tr; } };
  }
  if (document.readyState !== 'loading') init(); else document.addEventListener('DOMContentLoaded', init);
})();
