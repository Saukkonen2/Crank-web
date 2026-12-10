/*
 * Crank Simulation: a página.
 * Uma jornada em seis etapas, do pedal com folga à mudança de forma: fotos da peça real, o CAD, o modelo de
 * simulação com as peças em vista explodida e os resultados do Ansys (von Mises), que escalam com a força do pé
 * porque o caso é linear. Os dados (data/model.txt) vêm de prep/build.py; os textos, de i18n/.
 */
(() => {
  'use strict';

  const LANGS = [['pt', 'Português', 'pt-BR'], ['en', 'English', 'en'], ['es', 'Español', 'es'], ['it', 'Italiano', 'it']];
  const BANDS = ['#0000FF', '#00B2FF', '#00FFFF', '#00FFB2', '#00FF00', '#B2FF00', '#FFFF00', '#FFB200', '#FF0000'];
  const YIELD_COLOR = '#FF0000';
  // peças: 1 pedivela direito (o simulado), 2 eixo, 3 parafusos, 4 pedal (desenhado aqui), 5 coroas, 6 pedivela esquerdo
  const PART_COLORS = ['#C9CED4', '#6F8FB3', '#1F9E89', '#3D434A', '#B08D57', '#6B737D'];
  const BIKE_COLORS = ['#56616C', '#2A2E33'];   // 7 quadro, 8 pneus e selim
  const PART_KEYS = ['part.right', 'part.axle', 'part.bolts', 'part.pedal', 'part.rings', 'part.left'];
  const SEED = 0x5EED2026;
  const STEPS = 5;
  const SUBS = { 1: 4, 2: 2 };   // subetapas de cada etapa (as outras têm uma só)
  const PEDAL_OFFSET = 44.5;
  const QR_LIBRARY = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
  const QR_INTEGRITY = 'sha512-CNgIRecGo7nphbeZ04Sc13ka07paqdeTu0WR1IM4kNcpmBAUSHSQX0FslNhTDadL4O5SAGapGt4FodqL8My0mA==';
  const stroke = (d, size) => '<svg width="' + (size || 16) + '" height="' + (size || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  const ICON = {
    info: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7.2v.1"/></svg>',
    qr: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM20 14v6h-6"/></svg>',
    sun: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>',
    moon: stroke('M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z'),
    globe: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>',
    caret: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    close: stroke('M5 5l14 14M19 5L5 19', 20),
    next: stroke('M5 12h14M13 6l6 6-6 6'),
    restart: stroke('M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4'),
    ride: stroke('M5 17a3 3 0 1 0 0 .1M19 17a3 3 0 1 0 0 .1M5 17l4-8h6l4 8M9 9l3 8h-3M14 5h3'),
    crank: stroke('M6 18a2 2 0 1 0 0 .1M17 7a3 3 0 1 0 0 .1M7.5 16.5l7-7'),
    loose: stroke('M12 3l2 5 5 .5-4 3.5 1.5 5L12 14l-4.5 3 1.5-5L5 8.5 10 8z'),
    photo: stroke('M4 7h4l2-2h4l2 2h4v12H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'),
    cad: stroke('M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5'),
    model: stroke('M5 18L17 6M15 4l5 5M4 15l5 5'),
    mesh: stroke('M3 3h18v18H3zM3 12h18M12 3v18M3 3l18 18'),
    radius: stroke('M4 20V10a6 6 0 0 1 6-6h10'),
    flat: stroke('M3 16h18M3 12h6l2 4'),
    wall: stroke('M12 12m-4 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0M12 12m-8 0a8 8 0 1 0 16 0 8 8 0 1 0-16 0'),
    deform: stroke('M4 18c4-12 12-12 16 0', 14),
    drag: stroke('M9 6l-6 6 6 6M15 6l6 6-6 6', 20),
    force: stroke('M12 3v13M7 11l5 5 5-5M4 20h16'),
    prev: stroke('M19 12H5M11 6l-6 6 6 6'),
    play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>',
    pause: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z"/></svg>'
  };

  // ---------------------------------------------------------------- estado
  const PRESETS = {
    far: { yaw: Math.PI + 0.42, pitch: 0.38, zoom: 1, target: null },
    system: { yaw: Math.PI + 0.42, pitch: 0.16, zoom: 0.2, target: [-110, 250, 40] },
    dent: { yaw: Math.PI + 0.62, pitch: 0.3, zoom: 2.1, target: 'dent' },
    assembly: { yaw: Math.PI + 0.6, pitch: 0.42, zoom: 0.62, target: [0, 0, 20] },
    parts: { yaw: Math.PI + 0.3, pitch: 0.82, zoom: 0.68, target: null },
    hot: { yaw: Math.PI + 0.3, pitch: 0.55, zoom: 4.2, target: 'hot' },
    fix: { yaw: Math.PI + 0.3, pitch: 0.5, zoom: 2.6, target: 'hole' }
  };
  const stepView = (step, sub) => (step === 1 ? ['system', 'dent', 'assembly', 'parts'][sub || 0] : step === 4 ? 'hot' : step === 5 ? (state.fix === 1 ? 'far' : 'fix') : 'far');
  const state = { step: 1, sub: 0, force: null, scale: 50, explode: 0, fix: 0, compare: 'after', playing: false, langOpen: false, share: false, failed: '' };
  const stored = (key) => { try { return localStorage.getItem('crank.' + key); } catch (e) { return null; } };
  const store = (key, value) => { try { localStorage.setItem('crank.' + key, value); } catch (e) { /* sem armazenamento */ } };
  state.theme = stored('theme') === 'dark' ? 'dark' : 'light';
  const browser = (navigator.language || 'pt').slice(0, 2).toLowerCase();
  state.lang = LANGS.some((l) => l[0] === stored('lang')) ? stored('lang') : (LANGS.some((l) => l[0] === browser) ? browser : 'en');

  const catalogs = {};
  let model = null;
  // rodadas da solução, na ordem das opções: raio de 1 mm, sem o rebaixo, região 1 mm mais espessa
  const FIXES = ['fix-radius', 'fix-flat', 'fix-wall'];
  const variants = [null, null, null];
  let view = { yaw: PRESETS.far.yaw, pitch: PRESETS.far.pitch, zoom: 1, target: null, px: 0, py: 0 };
  let tween = null;
  const refs = {};
  let gl = null, glFailed = false, gpu = null, makeBuffer = null, attrs = null, uniforms = null, pending = 0, qrLoading = null;
  const touches = new Map();
  let pinch = null;

  // ---------------------------------------------------------------- textos e números
  function t(key, vars) {
    const table = catalogs[state.lang] || {};
    let text = key in table ? table[key] : (catalogs.pt && key in catalogs.pt ? catalogs.pt[key] : key);
    if (vars) Object.keys(vars).forEach((k) => { text = text.split('{' + k + '}').join(vars[k]); });
    return text;
  }
  const group = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  function fmt(v) {
    if (v === 0) return '0';
    const a = Math.abs(v);
    return a >= 0.01 && a < 1e5 ? String(+v.toPrecision(5)) : v.toExponential(4);
  }

  // ---------------------------------------------------------------- DOM
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach((k) => {
      const v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    kids.flat(Infinity).forEach((k) => { if (k !== null && k !== undefined && k !== false) e.append(k instanceof Node ? k : document.createTextNode(String(k))); });
    return e;
  }
  const svg = (markup) => { const box = document.createElement('span'); box.innerHTML = markup; box.style.display = 'contents'; return box; };
  const html = (tag, attrs, markup) => h(tag, Object.assign({}, attrs, { html: markup }));

  function set(changes, how) {
    Object.assign(state, changes);
    if (how === 'light') { light(); return; }
    render();
  }
  function mode() {
    const w = window.innerWidth, ht = window.innerHeight;
    if (ht < 520 && w < 1100 && w > ht) return 'wide';
    return w < 700 ? 'tall' : 'desk';
  }
  const fullForce = () => (model ? model.force : 2225);
  const gain = () => (state.force === null ? 1 : state.force / fullForce());
  const onset = () => model.force * model.yield / model.vmmax;

  // ---------------------------------------------------------------- dados
  function unscramble(bytes) {
    let x = SEED;
    for (let i = 0; i < bytes.length; i += 4) {
      x = (x ^ (x << 13)) >>> 0; x = (x ^ (x >>> 17)) >>> 0; x = (x ^ (x << 5)) >>> 0;
      for (let k = 0; k < 4 && i + k < bytes.length; k++) bytes[i + k] ^= (x >>> (8 * k)) & 255;
    }
    return bytes;
  }
  function fetchPackage(path) {
    return fetch(path).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }).then((text) => {
      const bin = atob(text.trim()), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Response(new Blob([unscramble(bytes)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    });
  }
  function blocks(buf) {
    const hl = new DataView(buf).getUint32(4, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
    const kinds = { float32: Float32Array, uint32: Uint32Array, uint16: Uint16Array, uint8: Uint8Array, int8: Int8Array };
    const m = Object.assign({}, head);
    head.blocks.forEach((b) => { m[b[0]] = new kinds[b[1]](buf, 8 + hl + b[2], b[3]); });
    return m;
  }
  // As três rodadas da solução chegam depois, sem atrasar a abertura.
  function loadVariants() {
    FIXES.forEach((name, i) => fetchPackage('data/' + name + '.txt').then((buf) => { variants[i] = parse(buf); if (state.step === 5) render(); }, () => {}));
  }
  // O resultado mostrado: na solução, a rodada com a mudança escolhida (ou a original, em "Original").
  const shown = () => (state.step === 5 && state.compare === 'after' && variants[state.fix]) || model;
  function loadModel() {
    if (typeof DecompressionStream === 'undefined') { set({ failed: 'message.unpack' }); return; }
    Promise.all([fetchPackage('data/model.txt'), fetchPackage('data/cad.txt')])
      .then((bufs) => { model = parse(bufs[0]); model.cad = parseCad(bufs[1]); buildParts(); view = preset(stepView(state.step, state.sub)); tween = null; render(); loadVariants(); })
      .catch(() => set({ failed: 'message.load_failed' }));
  }
  function parse(buf) {
    const m = blocks(buf), head = m, n = head.nodes;
    m.pos = new Float32Array(3 * n);
    for (let i = 0; i < 3 * n; i++) { const k = i % 3; m.pos[i] = head.lo[k] + (head.hi[k] - head.lo[k]) * m.pos16[i] / 65535; }
    const node = new Float32Array(12 * n);
    for (let i = 0; i < n; i++) {
      const o = 12 * i;
      for (let k = 0; k < 3; k++) { node[o + k] = m.pos[3 * i + k]; node[o + 3 + k] = m.u[3 * i + k]; }
      node[o + 8] = 1; node[o + 9] = 1; node[o + 10] = m.vm[i];
    }
    const surf = new Float32Array(12 * head.rv);
    for (let r = 0; r < head.rv; r++) {
      const i = m.rvnode[r], o = 12 * r;
      surf.set(node.subarray(12 * i, 12 * i + 12), o);
      for (let k = 0; k < 3; k++) surf[o + 6 + k] = m.rvnorm[3 * r + k] / 127;
    }
    m.node = node; m.surf = surf;
    // Ilustração do amassamento (etapa 1, o problema): a borda do furo do pedal cede para o lado do braço, onde a
    // simulação mostra o pico. Não é resultado da simulação: só desenha a história que as etapas seguintes explicam.
    const hc = head.holes['Remote Force'].center, dent = new Float32Array(surf);
    for (let r = 0; r < head.rv; r++) {
      const o = 12 * r, dx = surf[o] - hc[0], dy = surf[o + 1] - hc[1], rho = Math.hypot(dx, dy);
      dent[o + 3] = dent[o + 4] = dent[o + 5] = 0; dent[o + 10] = 0;
      if (rho > 11 || surf[o + 2] > -20) continue;
      const ang = Math.atan2(dy, -dx), w = Math.exp(-ang * ang / 0.5) * Math.min(1, Math.max(0, (11 - rho) / 3));
      dent[o + 3] = 0.9 * w * dx / rho; dent[o + 4] = 0.9 * w * dy / rho; dent[o + 5] = 0.35 * w; dent[o + 10] = Math.min(1, 1.6 * w);
    }
    m.dent = dent;
    m.center = [0, 1, 2].map((k) => (head.lo[k] + head.hi[k]) / 2);
    m.radius = Math.hypot(head.hi[0] - head.lo[0], head.hi[1] - head.lo[1], head.hi[2] - head.lo[2]) / 2;
    const hole = head.holes['Remote Force'];
    m.hole = hole.center;
    m.pilot = hole.pilot;
    return m;
  }

  function parseCad(buf) {
    const c = blocks(buf), n = c.verts, v = new Float32Array(12 * n);
    for (let i = 0; i < n; i++) {
      const o = 12 * i;
      for (let k = 0; k < 3; k++) { v[o + k] = c.lo[k] + (c.hi[k] - c.lo[k]) * c.pos16[3 * i + k] / 65535; v[o + 6 + k] = c.norm[3 * i + k] / 127; }
      v[o + 9] = c.part[i];
    }
    const ranges = {};
    for (let f = 0; f < c.tris; f++) {
      const p = c.part[c.tri[3 * f]];
      if (!ranges[p]) ranges[p] = { first: f, count: 0 };
      ranges[p].count++;
    }
    return { verts: v, tri: c.tri, ranges, parts: c.parts };
  }

  // Peças da montagem: as do CAD (eixo com o pedivela esquerdo, coroas, parafusos) e um pedal desenhado aqui.
  function buildParts() {
    const verts = [], P = model.cad.parts, R = model.cad.ranges;
    const tri = (a, b, c, n, id) => { [a, b, c].forEach((p) => verts.push(p[0], p[1], p[2], 0, 0, 0, n[0], n[1], n[2], id, 0, 0)); };
    const quad = (a, b, c, d, n, id) => { tri(a, b, c, n, id); tri(a, c, d, n, id); };
    const cylinder = (cx, cy, z0, z1, r, id, seg) => {
      for (let k = 0; k < seg; k++) {
        const a0 = 2 * Math.PI * k / seg, a1 = 2 * Math.PI * (k + 1) / seg, p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)], p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
        quad([p0[0], p0[1], z0], [p1[0], p1[1], z0], [p1[0], p1[1], z1], [p0[0], p0[1], z1], [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2), 0], id);
        tri([cx, cy, z0], [p0[0], p0[1], z0], [p1[0], p1[1], z0], [0, 0, -1], id);
        tri([cx, cy, z1], [p1[0], p1[1], z1], [p0[0], p0[1], z1], [0, 0, 1], id);
      }
    };
    const box = (x0, x1, y0, y1, z0, z1, id) => {
      const P3 = (x, y, z) => [x, y, z];
      quad(P3(x0, y1, z0), P3(x1, y1, z0), P3(x1, y1, z1), P3(x0, y1, z1), [0, 1, 0], id);
      quad(P3(x0, y0, z1), P3(x1, y0, z1), P3(x1, y0, z0), P3(x0, y0, z0), [0, -1, 0], id);
      quad(P3(x0, y0, z0), P3(x0, y1, z0), P3(x0, y1, z1), P3(x0, y0, z1), [-1, 0, 0], id);
      quad(P3(x1, y0, z1), P3(x1, y1, z1), P3(x1, y1, z0), P3(x1, y0, z0), [1, 0, 0], id);
      quad(P3(x0, y0, z0), P3(x1, y0, z0), P3(x1, y1, z0), P3(x0, y1, z0), [0, 0, -1], id);
      quad(P3(x0, y1, z1), P3(x1, y1, z1), P3(x1, y0, z1), P3(x0, y0, z1), [0, 0, 1], id);
    };
    const p = model.pilot, hc = model.hole, hr = model.holes['Remote Force'];
    cylinder(hc[0], hc[1], p[2] + 22, hr.zmax, hr.r - 0.3, 4, 28);
    box(hc[0] - 30, hc[0] + 30, hc[1] - 9, hc[1] + 9, p[2] - 27, p[2] + 22, 4);
    model.pedal = new Float32Array(verts);
    // o pedal com folga: sai um pouco do furo e entorta em volta de um eixo horizontal na face do braço
    const tilt = 0.11, pz = hr.zmin, ct = Math.cos(tilt), st = Math.sin(tilt), loose = new Float32Array(model.pedal);
    for (let o = 0; o < loose.length; o += 12) {
      const y = loose[o + 1] - hc[1], z = loose[o + 2] - pz, ny = loose[o + 7], nz = loose[o + 8];
      loose[o + 1] = hc[1] + ct * y - st * z; loose[o + 2] = pz + st * y + ct * z;
      loose[o + 7] = ct * ny - st * nz; loose[o + 8] = st * ny + ct * nz;
    }
    model.loose = loose;
    buildBike(hr);
    model.parts = [
      { name: 'axle', buffer: 'cad', range: R[P.axle], dir: [0, 0, 1], dist: 95 },
      { name: 'left', buffer: 'cad', range: R[P.left], dir: [0, 0, 1], dist: 95 },
      { name: 'rings', buffer: 'cad', range: R[P.rings], dir: [0, 0, 1], dist: 45 },
      { name: 'bolts', buffer: 'cad', range: R[P.bolts], dir: [0, 0, -1], dist: 35 },
      { name: 'pedal', buffer: 'pedal', dir: [0, 0, -1], dist: 60 }
    ];
  }
  const explodeOf = (name) => (state.step !== 1 ? 0 : state.sub === 1 ? (name === 'pedal' ? 0.8 : 0) : state.explode);

  // Bicicleta em volta do pedivela (etapa 1): geometria típica de estrada, em mm, no sistema do modelo
  // (movimento central na origem, Y para cima, a bicicleta anda para -X, o lado da corrente em -Z).
  function buildBike(hr) {
    const v = [], lines = [], Z = 40;
    const push = (p, n, id) => v.push(p[0], p[1], p[2], 0, 0, 0, n[0], n[1], n[2], id, 0, 0);
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(a[0], a[1], a[2]);
    const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const tube = (a, b, r, id, seg) => {
      seg = seg || 14;
      const d = unit(sub(b, a)), u = unit(cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), w = cross(d, u);
      for (let k = 0; k < seg; k++) {
        const n = [0, 1].map((j) => { const q = 2 * Math.PI * (k + j) / seg; return [0, 1, 2].map((i) => Math.cos(q) * u[i] + Math.sin(q) * w[i]); });
        const P = (base, nn) => [0, 1, 2].map((i) => base[i] + r * nn[i]);
        push(P(a, n[0]), n[0], id); push(P(b, n[0]), n[0], id); push(P(b, n[1]), n[1], id);
        push(P(a, n[0]), n[0], id); push(P(b, n[1]), n[1], id); push(P(a, n[1]), n[1], id);
      }
    };
    const torus = (c, R, r, id) => {
      const nu = 96, nv = 10, at = (i, j) => {
        const u = 2 * Math.PI * i / nu, q = 2 * Math.PI * j / nv, n = [Math.cos(q) * Math.cos(u), Math.cos(q) * Math.sin(u), Math.sin(q)];
        return [[c[0] + (R + r * Math.cos(q)) * Math.cos(u), c[1] + (R + r * Math.cos(q)) * Math.sin(u), c[2] + r * Math.sin(q)], n];
      };
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const a = at(i, j), b = at(i + 1, j), cc = at(i + 1, j + 1), d = at(i, j + 1);
        [a, b, cc, a, cc, d].forEach((q) => push(q[0], q[1], id));
      }
    };
    const line = (a, b) => [a, b].forEach((p) => lines.push(p[0], p[1], p[2], 0, 0, 0, 0, 0, 1, 0, 0, 0));
    const rear = [405, 70, Z], front = [-640, 70, Z], seatTop = [164, 535, Z], headTop = [-515, 590, Z], headLow = [-560, 450, Z];
    const at = (p, dz) => [p[0], p[1], p[2] + dz];
    // quadro
    tube([0, 0, 6], [0, 0, 74], 21, 7);
    tube([0, 0, Z], seatTop, 15, 7); tube([0, 0, Z], headLow, 19, 7); tube(seatTop, headTop, 14, 7); tube(headLow, headTop, 19, 7);
    [-1, 1].forEach((sd) => {
      tube(at([0, 0, Z], 28 * sd), at(rear, 62 * sd), 9, 7);
      tube(at([150, 505, Z], 18 * sd), at(rear, 62 * sd), 8, 7);
      tube(at(headLow, 40 * sd), at(front, 52 * sd), 10, 7);
    });
    // canote, selim, mesa e guidão
    tube(seatTop, [192, 625, Z], 13, 1);
    tube([90, 642, Z], [330, 642, Z], 22, 8, 10);
    tube(headTop, [-605, 612, Z], 13, 1); tube([-605, 612, Z - 210], [-605, 612, Z + 210], 12, 8);
    [-1, 1].forEach((sd) => { tube([-605, 612, Z + 210 * sd], [-665, 560, Z + 205 * sd], 12, 8); tube([-665, 560, Z + 205 * sd], [-620, 500, Z + 200 * sd], 12, 8); });
    // rodas: pneu, aro, cubo e raios
    [rear, front].forEach((c) => {
      torus(c, 333, 13, 8); torus(c, 306, 8, 1);
      tube(at(c, -45), at(c, 45), 18, 1);
      for (let k = 0; k < 32; k++) {
        const q = 2 * Math.PI * k / 32, side = k % 2 ? 1 : -1;
        line([c[0] + 18 * Math.cos(q + 0.3), c[1] + 18 * Math.sin(q + 0.3), c[2] + 32 * side], [c[0] + 300 * Math.cos(q), c[1] + 300 * Math.sin(q), c[2]]);
      }
    });
    // cassete e corrente (da coroa grande, raio 106 mm, ao pinhão, raio 38 mm)
    [45, 40, 35, 30].forEach((r, k) => tube(at(rear, -24 + 4 * k), at(rear, -21 + 4 * k), r, 1, 28));
    const r1 = 106, r2 = 38, cz = -11, D = [rear[0], rear[1]], L = Math.hypot(D[0], D[1]), phi = Math.atan2(D[1], D[0]), al = Math.acos((r1 - r2) / L);
    const chain = [];
    for (let k = 0; k <= 40; k++) { const q = phi + al + (2 * Math.PI - 2 * al) * k / 40; chain.push([r1 * Math.cos(q), r1 * Math.sin(q), cz]); }
    for (let k = 0; k <= 14; k++) { const q = phi - al + 2 * al * k / 14; chain.push([D[0] + r2 * Math.cos(q), D[1] + r2 * Math.sin(q), cz]); }
    chain.push(chain[0]);
    for (let k = 0; k + 1 < chain.length; k++) tube(chain[k], chain[k + 1], 3.2, 8, 6);
    // pedal do lado esquerdo, na ponta do pedivela esquerdo
    const cv = model.cad.verts, left = model.cad.parts.left;
    let zl = -Infinity;
    for (let o = 0; o < cv.length; o += 12) if (cv[o + 9] === left && cv[o] < -165) zl = Math.max(zl, cv[o + 2]);
    if (isFinite(zl)) {
      const x = -model.hole[0];
      tube([x, 0, zl], [x, 0, zl + 22], hr.r - 0.3, 4, 20);
      tube([x - 30, 0, zl + 46], [x + 30, 0, zl + 46], 18, 4, 4);
    }
    model.bike = new Float32Array(v);
    model.bikeLines = new Float32Array(lines);
  }
  const partShift = (name) => {
    const p = model.parts.find((q) => q.name === name);
    return p.dir.map((d) => d * p.dist * explodeOf(name));
  };

  // ---------------------------------------------------------------- balões
  // Âncora 3D (mm) ou ponto na foto (fração da largura e da altura); dx, dy em px a partir da âncora.
  function balloons() {
    const s = state.step, sub = state.sub, M = model;
    if (!M) return [];
    const hot = M.vmmaxAt, hole = M.hole;
    if (s === 1) {
      if (sub === 0) return [{ at: [hole[0], 75, M.pilot[2]], key: 'b.ride', cls: 'key' }, { at: [110, 14, -36], key: 'b.crank' }];
      if (sub === 1) return [{ at: [hole[0] - 9.5, 0, -36.5], key: 'b.loose', cls: 'alert' }, { fixed: [1, 1], key: 'b.engineer', cls: 'key' }];
      if (sub === 2) return [{ at: [-120, 12, 95], key: 'b.cad' }];
      const a = partShift('axle'), b = partShift('bolts'), p = partShift('pedal'), bolt = M.holes['Remote Displacement 4'];
      return [
        { at: [M.holes.axle.center[0], 12, 35 + a[2]], key: 'b.axle' },
        { at: [bolt.center[0], bolt.center[1], -13 + b[2]], key: 'b.bolts' },
        { at: [hole[0], 9, M.pilot[2] + p[2]], key: 'b.pedal', vars: { d: PEDAL_OFFSET } },
        { at: [hole[0], 75, M.pilot[2] + p[2]], key: 'b.foot', vars: { f: group(Math.round(fullForce())) }, cls: 'key' },
        { at: [120, 12, -30], key: 'b.lever' }
      ];
    }
    if (s === 2) return sub === 0 ? [{ at: [95, 0, -35], key: 'b.sim' }] : [{ at: [95, 0, -35], key: 'b.mesh', vars: { n: group(M.elements) } }];
    if (s === 3) return [
      { at: [hole[0] + 12, 0, -30], key: 'b.bend', dx: 30, dy: -170 },
      { at: hot, key: 'b.peak', dx: -260, dy: 100 }
    ];
    if (s === 4) {
      const f = state.force === null ? fullForce() : state.force;
      return f >= onset()
        ? [{ at: hot, key: 'b.yield', vars: { y: fmt(M.yield) }, dx: -270, dy: -120, cls: 'alert' }, { at: [hole[0], -hole[1] - 7.5, -35], key: 'b.repeat', dx: 60, dy: 90 }]
        : [{ at: hot, key: 'b.safe', vars: { f: group(Math.round(onset())) }, dx: -270, dy: -120 }];
    }
    const v = variants[state.fix];
    if (!v) return [];
    if (state.compare === 'before') return [{ at: M.holePeakAt, key: 'b.fix_before', vars: { v: fmt(M.holePeak) }, cls: 'alert' }];
    const list = [{ at: v.holePeakAt, key: 'b.fix_peak', vars: { a: fmt(M.holePeak), b: fmt(v.holePeak), p: pct(v.holePeak, M.holePeak) }, cls: 'key' }];
    if (Math.hypot(v.vmmaxAt[0] - v.holePeakAt[0], v.vmmaxAt[1] - v.holePeakAt[1]) > 25) list.push({ at: v.vmmaxAt, key: 'b.fix_moved', vars: { v: fmt(v.vmmax) } });
    list.push({ at: v.holePeakAt, key: ['b.radius', 'b.flat', 'b.wall'][state.fix] });
    return list;
  }
  const pct = (b, a) => (b < a ? '−' : '+') + (Math.abs(b / a - 1) * 100).toFixed(1) + '%';

  // Primeiro lugar livre em volta da âncora, começando pela direção que se afasta do centro da figura.
  function freeSpot(ax, w, ht, box, taken) {
    const scale = mode() === 'desk' ? 1 : 0.6, base = Math.atan2(ax[1] - box.h / 2, ax[0] - box.w / 2);
    const hits = (r) => taken.some((q) => r[0] < q[0] + q[2] && q[0] < r[0] + r[2] && r[1] < q[1] + q[3] && q[1] < r[1] + r[3]);
    let best = null;
    for (const dist of [120, 170, 230, 300]) {
      for (let k = 0; k < 12; k++) {
        const ang = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 6;
        const cx = ax[0] + Math.cos(ang) * (dist * scale * 0.5 + w / 2), cy = ax[1] + Math.sin(ang) * (dist * scale * 0.5 + ht / 2);
        const r = [cx - w / 2, cy - ht / 2, w, ht];
        const inside = r[0] >= 8 && r[1] >= 8 && r[0] + w <= box.w - 8 && r[1] + ht <= box.h - 40;
        if (inside && !hits(r)) return [r[0], r[1]];
        if (!best && inside) best = r;
      }
    }
    return best ? [best[0], best[1]] : [ax[0] + 20, ax[1] + 20];
  }

  function placeBalloons(project, box) {
    const layer = refs.balloons, list = balloons() || [], scale = mode() === 'desk' ? 1 : 0.55;
    layer.replaceChildren();
    if (mode() !== 'desk') {
      // No celular, os balões viram números na figura e o texto vai para a lista embaixo dela.
      refs.notes.replaceChildren(...list.map((b, i) => h('li', { class: b.cls || '' }, h('b', null, i + 1), h('span', null, t(b.key, b.vars)))));
      return list.map((b, i) => {
        if (b.fixed) return null;
        return { pin: project(b.at), n: i + 1, cls: b.cls };
      }).filter(Boolean);
    }
    const leaders = [], taken = [];
    [refs.legend, refs.partsKey].forEach((el) => { if (!el.hidden) { const r = el.getBoundingClientRect(), v = refs.view.getBoundingClientRect(); taken.push([r.left - v.left, r.top - v.top, r.width + 10, r.height + 10]); } });
    list.forEach((b) => {
      const el = h('div', { class: 'balloon' + (b.cls ? ' ' + b.cls : '') }, t(b.key, b.vars));
      layer.append(el);
      const w = el.offsetWidth, ht = el.offsetHeight;
      let ax = null, x, y;
      if (b.fixed) { x = box.w - w - 90; y = box.h - ht - 14; }
      else {
        ax = project(b.at);
        const spot = freeSpot(ax, w, ht, box, taken);
        x = spot[0]; y = spot[1];
      }
      x = Math.max(8, Math.min(box.w - w - 8, x));
      y = Math.max(8, Math.min(box.h - ht - 8, y));
      el.style.left = x + 'px'; el.style.top = y + 'px';
      taken.push([x - 6, y - 6, w + 12, ht + 12]);
      if (ax) leaders.push([ax, [Math.max(x, Math.min(ax[0], x + w)), Math.max(y, Math.min(ax[1], y + ht))], b.cls]);
    });
    return leaders;
  }

  // ---------------------------------------------------------------- barra
  function renderBar() {
    const bar = document.getElementById('bar');
    const langButton = h('button', {
      type: 'button', class: 'tool lang-button', 'aria-haspopup': 'menu', 'aria-expanded': String(state.langOpen), 'aria-label': t('bar.language'),
      title: t('bar.language_tip'), onclick: (e) => { e.stopPropagation(); set({ langOpen: !state.langOpen }); }
    }, svg(ICON.globe), state.lang.toUpperCase(), svg(ICON.caret));
    const menu = state.langOpen ? h('div', { class: 'lang-menu', role: 'menu', 'aria-label': t('bar.language') },
      LANGS.map((l) => h('button', { type: 'button', class: 'lang-item', role: 'menuitemradio', 'aria-checked': String(l[0] === state.lang), lang: l[2], onclick: () => chooseLanguage(l[0]) },
        h('b', null, l[0].toUpperCase()), l[1]))) : null;
    const pills = Array.from({ length: STEPS }, (_, i) => i + 1).map((n) => h('button', {
      type: 'button', class: 'pill' + (n === state.step ? ' on' : '') + (n < state.step ? ' done' : ''), 'aria-current': n === state.step ? 'step' : null,
      onclick: () => goTo(n, 0)
    }, h('span', { class: 'num' }, n), h('span', { class: 'name' }, t('step.' + n))));
    bar.replaceChildren(
      h('span', { class: 'mark', 'aria-hidden': 'true' }),
      h('strong', { class: 'brand' }, 'Crank Simulation'),
      h('nav', { class: 'steps', 'aria-label': t('nav.steps') }, pills),
      h('button', { type: 'button', class: 'tool', 'aria-label': t('bar.share'), title: t('bar.share_tip'), onclick: () => set({ share: true }) }, svg(ICON.qr)),
      h('button', {
        type: 'button', class: 'tool', role: 'switch', 'aria-checked': String(state.theme === 'dark'), 'aria-label': t('bar.dark'), title: t('bar.theme_tip'),
        onclick: () => { const theme = state.theme === 'dark' ? 'light' : 'dark'; store('theme', theme); set({ theme }); }
      }, svg(ICON.sun), h('span', { class: 'switch-track', 'aria-hidden': 'true' }, h('span', { class: 'switch-knob' })), svg(ICON.moon)),
      h('span', { class: 'lang' }, langButton, menu)
    );
  }
  function chooseLanguage(code) {
    store('lang', code);
    loadCatalog(code).then(() => set({ lang: code, langOpen: false }));
  }

  // Vai para uma etapa e subetapa; trocar de etapa volta a força, a deformada e a mudança de forma ao início.
  function goTo(n, sub) {
    sub = sub || 0;
    const changes = { step: n, sub, explode: n === 1 && sub === 3 ? 0.6 : 0, playing: false };
    if (n !== state.step) Object.assign(changes, { force: null, scale: n === 3 ? 50 : 1, fix: 0, compare: 'after' });
    flyTo(stepView(n, sub));
    set(changes);
  }
  const subsOf = (n) => SUBS[n] || 1;
  function next() {
    const s = state;
    if (s.sub + 1 < subsOf(s.step)) goTo(s.step, s.sub + 1);
    else goTo(s.step === STEPS ? 1 : s.step + 1, 0);
  }
  function back() {
    const s = state;
    if (s.sub > 0) goTo(s.step, s.sub - 1);
    else if (s.step > 1) goTo(s.step - 1, subsOf(s.step - 1) - 1);
  }
  function preset(name) {
    const p = PRESETS[name];
    const target = Array.isArray(p.target) ? p.target : p.target === 'hot' && model ? model.vmmaxAt : p.target === 'hole' && model ? [model.hole[0] - 4, model.hole[1], -32]
      : p.target === 'dent' && model ? [model.hole[0] - 12, 0, -58] : null;
    return { yaw: p.yaw, pitch: p.pitch, zoom: p.target && !model ? 1 : p.zoom, target, px: 0, py: 0 };
  }
  function flyTo(name) {
    tween = { from: Object.assign({}, view), to: preset(name), start: performance.now(), ms: 650 };
    schedule();
  }

  // ---------------------------------------------------------------- coluna
  const opt = (on, label, pick, attrs) => h('button', Object.assign({ type: 'button', class: 'opt', 'aria-pressed': String(on), onclick: pick }, attrs || {}), label);

  // Animação dos resultados, como no Mechanical: a força vai de 0 ao valor da etapa e volta, e com ela a deformada e as
  // cores (caso linear: tudo é proporcional à força).
  let playId = 0;
  function play() {
    const id = ++playId, t0 = performance.now(), period = 2600;
    const tick = (now) => {
      if (id !== playId || !state.playing || state.step !== 3) return;
      const k = 0.5 - 0.5 * Math.cos(2 * Math.PI * ((now - t0) % period) / period);
      state.force = Math.round(fullForce() * k);
      if (refs.forceInput) refs.forceInput.value = state.force;
      light();
      if (pending) { cancelAnimationFrame(pending); pending = 0; }
      draw();   // no mesmo quadro: números da coluna, cores e seta andam juntos
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function togglePlay() {
    if (state.playing) { playId++; set({ playing: false, force: state.force }); }
    else { set({ playing: true }); play(); }
  }

  function forceSlider() {
    const f = state.force === null ? fullForce() : state.force;
    refs.forceOut = h('output', null, group(Math.round(f)) + ' N');
    return h('label', { class: 'slider', title: t('control.force_tip') }, t('control.force'),
      refs.forceInput = h('input', { type: 'range', min: 0, max: Math.round(fullForce()), step: 25, value: Math.round(f), oninput: (e) => { if (state.playing) { playId++; state.playing = false; renderColumn(); } set({ force: Number(e.target.value) }, 'light'); } }), refs.forceOut);
  }

  function renderColumn() {
    const column = document.getElementById('column'), s = state, kids = [];
    if (mode() === 'desk') kids.push(h('div', { class: 'title-row' }, h('h1', null, s.step + '. ' + t('step.' + s.step))));
    else kids.push(refs.notes);
    const subs = (items) => h('div', { class: 'subs', style: { gridTemplateColumns: 'repeat(' + items.length + ', minmax(0, 1fr))' } },
      items.map((it, i) => opt(s.sub === i, [svg(ICON[it[1]]), t(it[0])], () => goTo(s.step, i))));
    if (s.step === 1) kids.push(subs([['sub.system', 'ride'], ['sub.problem', 'loose'], ['sub.assembly', 'cad'], ['sub.loads', 'force']]));
    if (s.step === 2) kids.push(subs([['model.sim', 'model'], ['model.mesh', 'mesh']]));
    if (s.step === 1 && s.sub >= 2) {
      kids.push(h('section', { class: 'group' }, h('span', { class: 'group-title' }, t('control.explode')),
        h('label', { class: 'slider', title: t('control.explode_tip') }, t('control.assembled'),
          h('input', { type: 'range', min: 0, max: 1, step: 0.01, value: s.explode, 'aria-label': t('control.explode'), oninput: (e) => set({ explode: Number(e.target.value) }, 'light') }),
          h('span', { class: 'muted' }, t('control.exploded')))));
    }
    if (s.step === 3 || s.step === 4) {
      kids.push(h('section', { class: 'group' }, h('span', { class: 'group-title' }, t('control.force')), forceSlider()));
    }
    if (s.step === 3) {
      kids.push(h('section', { class: 'group' }, h('span', { class: 'group-title' }, t('control.animate')),
        h('button', { type: 'button', class: 'opt play', 'aria-pressed': String(s.playing), title: t('control.animate_tip'), onclick: togglePlay },
          svg(s.playing ? ICON.pause : ICON.play), t(s.playing ? 'control.pause' : 'control.play'))));
      kids.push(h('section', { class: 'group' }, h('span', { class: 'group-title' }, t('control.deform')),
        h('div', { class: 'seg' }, [1, 20, 50, 100].map((k) => opt(s.scale === k, [svg(ICON.deform), k + '×'], () => set({ scale: k }),
          { title: k === 1 ? t('control.real_tip') : t('control.deform_tip', { k }) })))));
    }
    if ((s.step === 3 || s.step === 4) && model) {
      refs.peakOut = h('b', null, '');
      refs.onsetOut = h('b', null, '');
      kids.push(h('div', { class: 'readout' }, h('span', null, t('readout.peak')), refs.peakOut,
        s.step === 4 ? [h('span', null, t('readout.yield')), h('b', null, fmt(model.yield) + ' MPa'), h('span', null, t('readout.onset')), refs.onsetOut] : null));
    }
    if (s.step === 5) {
      const pick = (i) => { state.fix = i; flyTo(stepView(5, 0)); set({ fix: i }); };
      kids.push(h('section', { class: 'group' }, h('span', { class: 'group-title' }, t('fix.title')),
        h('div', { class: 'subs', style: { gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' } },
          [['fix.radius', 'radius'], ['fix.flat', 'flat'], ['fix.wall', 'wall']].map((it, i) => opt(s.fix === i,
            [svg(ICON[it[1]]), t(it[0]), h('small', { class: 'muted' }, variants[i] ? fmt(variants[i].holePeak) + ' MPa' : '…')], () => pick(i), { title: t(it[0] + '_tip') })))));
      kids.push(h('section', { class: 'group' }, h('span', { class: 'group-title' }, t('fix.compare')),
        h('div', { class: 'seg' }, [['before', 'fix.before'], ['after', 'fix.after']].map((c) => opt(s.compare === c[0], t(c[1]), () => set({ compare: c[0] }), { title: t('fix.compare_tip') })))));
      const v = variants[s.fix];
      if (model && v) {
        const row = (label, a, b, better) => [h('span', null, t(label)), h('b', null, a, ' → ', h('span', { class: better ? 'gain' : '' }, b))];
        kids.push(h('div', { class: 'readout' },
          row('readout.hole', fmt(model.holePeak), fmt(v.holePeak) + ' MPa (' + pct(v.holePeak, model.holePeak) + ')', v.holePeak < model.holePeak),
          row('readout.onset', group(Math.round(onset())), group(Math.round(model.force * model.yield / v.vmmax)) + ' N', v.vmmax < model.vmmax),
          row('readout.max', fmt(model.vmmax), fmt(v.vmmax) + ' MPa', v.vmmax < model.vmmax)));
      }
    }
    const last = s.step === STEPS && s.sub + 1 >= subsOf(s.step), first = s.step === 1 && s.sub === 0;
    kids.push(h('div', { class: 'foot' },
      h('div', { class: 'nav-row' },
        h('button', { type: 'button', class: 'secondary', disabled: first, onclick: back, title: t('nav.prev_tip') }, svg(ICON.prev), ' ', t('nav.prev')),
        h('button', { type: 'button', class: 'primary', onclick: next, title: t(last ? 'nav.restart' : 'nav.next_tip') }, svg(last ? ICON.restart : ICON.next), ' ', t(last ? 'nav.restart' : 'nav.next'))),
      h('button', { type: 'button', class: 'link', title: t('common.restore_tip'), onclick: () => flyTo(stepView(s.step, s.sub)) }, t('common.restore'))));
    column.replaceChildren(...kids);
  }
  // ---------------------------------------------------------------- figura
  const showsResult = () => state.step >= 3;
  const showsCad = () => state.step === 1 || (state.step === 2 && state.sub === 0);
  const showsPedal = () => state.step === 1;
  const showsBike = () => state.step === 1 && state.sub === 0;
  const showsDent = () => state.step === 1 && state.sub === 1;

  function renderFigure() {
    const figure = document.getElementById('figure');
    refs.scene.setAttribute('aria-label', t('aria.scene'));
    refs.recenter.textContent = t('common.restore');
    const message = state.failed ? t(state.failed) : !model ? t('message.loading') : '';
    refs.status.textContent = message;
    refs.status.hidden = !message;
    refs.tag.hidden = !showsDent();
    refs.tag.textContent = t('tag.illustration');
    refs.partsKey.hidden = !model || state.step !== 1 || state.sub < 2;
    refs.partsKey.replaceChildren(...PART_COLORS.map((c, i) => h('span', null, h('i', { style: { background: c } }), t(PART_KEYS[i]))));
    refs.legendTitle = h('div', { style: { fontWeight: '700' } });
    refs.legendUnit = h('div', { class: 'unit' });
    refs.legendValues = Array.from({ length: 10 }, () => h('span', null));
    refs.legend.replaceChildren(refs.legendTitle, refs.legendUnit,
      h('div', { class: 'legend-scale' }, h('div', { class: 'legend-chips', 'aria-hidden': 'true' }, BANDS.slice().reverse().map((c) => h('span', { style: { background: c } }))),
        h('div', { class: 'legend-values' }, refs.legendValues)));
    refs.legend.hidden = !model || !showsResult();
    const head = h('div', { class: 'figure-head' }, h('div', { class: 'title-row', style: { minWidth: 0 } }, h('h2', null, state.step + '. ' + t('step.' + state.step))));
    figure.replaceChildren(mode() === 'desk' ? '' : head, refs.view);
  }

  function light() {
    if (refs.forceOut) refs.forceOut.textContent = group(Math.round(state.force === null ? fullForce() : state.force)) + ' N';
    if (model) {
      const g = gain(), peak = shown().vmmax * g, y = model.yield;
      if (refs.peakOut) refs.peakOut.textContent = fmt(model.vmmax * g) + ' MPa';
      if (refs.onsetOut) refs.onsetOut.textContent = group(Math.round(onset())) + ' N';
      refs.legendTitle.textContent = t('legend.vm');
      refs.legendUnit.textContent = t('legend.unit') + ' · ' + t('legend.force', { f: group(Math.round(fullForce() * g)) });
      // 8 faixas de 0 ao escoamento; o vermelho começa no escoamento e vai até o pico
      refs.legendValues.forEach((span, i) => {
        const k = 9 - i;
        if (k === 9) span.replaceChildren(peak >= y ? h('b', { class: 'max' }, 'Max') : '', peak >= y ? fmt(peak) : '');
        else if (k === 8) span.replaceChildren(fmt(y), h('span', { class: 'muted' }, ' · ' + t('legend.yield')));
        else span.replaceChildren(fmt(y * k / 8));
      });
    }
    schedule();
  }

  // ---------------------------------------------------------------- explicação
  // ---------------------------------------------------------------- QR code
  function qrLibrary() {
    if (window.QRCode) return Promise.resolve();
    if (!qrLoading) qrLoading = new Promise((resolve, reject) => {
      const script = h('script', { src: QR_LIBRARY, integrity: QR_INTEGRITY, crossorigin: 'anonymous', referrerpolicy: 'no-referrer' });
      script.onload = resolve;
      script.onerror = () => { qrLoading = null; reject(new Error('QR')); };
      document.head.append(script);
    });
    return qrLoading;
  }
  function renderShare() {
    const box = document.getElementById('share');
    box.hidden = !state.share;
    if (!state.share) { box.replaceChildren(); return; }
    const address = window.location.href.split('#')[0];
    const code = h('div', { class: 'qr', role: 'img', 'aria-label': t('share.qr_aria') });
    const copy = h('button', { type: 'button', class: 'quiet', onclick: () => { if (navigator.clipboard) navigator.clipboard.writeText(address).then(() => { copy.textContent = t('share.copied'); }, () => {}); } }, t('share.copy'));
    box.replaceChildren(h('div', { class: 'share-card', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('share.title') },
      h('h2', null, t('share.title')), h('p', null, t('share.lead')), code, h('p', { class: 'address' }, address),
      h('div', { class: 'share-row' }, copy, h('button', { type: 'button', class: 'primary', style: { flex: '0 0 auto', padding: '0 24px', fontSize: '14px' }, onclick: () => set({ share: false }) }, t('share.close')))));
    qrLibrary().then(() => { code.replaceChildren(); new window.QRCode(code, { text: address, width: 208, height: 208, colorDark: '#10151C', colorLight: '#FFFFFF', correctLevel: window.QRCode.CorrectLevel.M }); },
      () => { code.textContent = t('share.failed'); });
  }

  // ---------------------------------------------------------------- 3D
  function setupGl(context) {
    if (!context.getExtension('OES_element_index_uint')) return false;
    const compile = (type, src) => { const sh = context.createShader(type); context.shaderSource(sh, src); context.compileShader(sh); return sh; };
    const vs = 'attribute vec3 p;attribute vec3 d;attribute vec3 nr;attribute float b;attribute float vm;' +
      'uniform mat4 m;uniform mat3 rot;uniform float factor;uniform vec3 shift;uniform float vlo;uniform float vhi;uniform float gain;uniform float lift;' +
      'uniform vec3 c1;uniform vec3 c2;uniform vec3 c3;uniform vec3 c4;uniform vec3 c5;uniform vec3 c6;uniform vec3 c7;uniform vec3 c8;varying float vt;varying float w;varying vec3 nv;varying vec3 base;' +
      'void main(){vec3 q=p+factor*d+shift;vt=(vm*gain-vlo)/max(vhi-vlo,1e-30);w=vm;nv=rot*nr;' +
      'vec3 c=b<1.5?c1:(b<2.5?c2:(b<3.5?c3:(b<4.5?c4:(b<5.5?c5:(b<6.5?c6:(b<7.5?c7:c8))))));base=mix(c,vec3(1.0),lift);gl_Position=m*vec4(q,1.0);}';
    // modos: 0 cor da peça, 2 resultado (8 faixas até o escoamento, vermelho acima), 3 linha, 5 ilustração do amassamento
    const fs = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
      'varying float vt;varying float w;varying vec3 nv;varying vec3 base;uniform sampler2D bands;uniform float mode;uniform vec3 ink;uniform float alpha;' +
      'void main(){if(mode>2.5&&mode<3.5){gl_FragColor=vec4(ink,1.0);return;}' +
      'vec3 c=base;if(mode>1.5&&mode<2.5){float band=vt>=1.0?8.0:floor(clamp(vt,0.0,0.9999)*8.0);c=texture2D(bands,vec2((band+0.5)/9.0,0.5)).rgb;}' +
      'if(mode>4.5){c=mix(base,vec3(0.78,0.08,0.12),clamp(w,0.0,1.0));}' +
      'vec3 n=normalize(nv);vec3 L=normalize(vec3(-0.3,0.45,0.85));vec3 F=normalize(vec3(0.7,-0.25,0.65));' +
      'float df=abs(dot(n,L));float fl=abs(dot(n,F));vec3 H=normalize(L+vec3(0.0,0.0,1.0));float sp=pow(abs(dot(n,H)),40.0);' +
      'float k=mode>1.5&&mode<2.5?0.82:1.0;gl_FragColor=vec4(c*(0.30+0.58*df+0.14*fl)+vec3(0.30*k*sp),alpha);}';
    const program = context.createProgram();
    context.attachShader(program, compile(context.VERTEX_SHADER, vs));
    context.attachShader(program, compile(context.FRAGMENT_SHADER, fs));
    context.linkProgram(program);
    if (!context.getProgramParameter(program, context.LINK_STATUS)) return false;
    context.useProgram(program);
    attrs = ['p', 'd', 'nr', 'b', 'vm'].map((n) => { const at = context.getAttribLocation(program, n); context.enableVertexAttribArray(at); return at; });
    uniforms = {};
    ['m', 'rot', 'factor', 'shift', 'vlo', 'vhi', 'gain', 'lift', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'mode', 'ink', 'alpha'].forEach((k) => { uniforms[k] = context.getUniformLocation(program, k); });
    const colors = new Uint8Array(BANDS.flatMap((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))));
    context.bindTexture(context.TEXTURE_2D, context.createTexture());
    context.pixelStorei(context.UNPACK_ALIGNMENT, 1);
    context.texImage2D(context.TEXTURE_2D, 0, context.RGB, 9, 1, 0, context.RGB, context.UNSIGNED_BYTE, colors);
    [[context.TEXTURE_MIN_FILTER, context.NEAREST], [context.TEXTURE_MAG_FILTER, context.NEAREST], [context.TEXTURE_WRAP_S, context.CLAMP_TO_EDGE], [context.TEXTURE_WRAP_T, context.CLAMP_TO_EDGE]].forEach((q) => context.texParameteri(context.TEXTURE_2D, q[0], q[1]));
    const make = (target, data) => { const b = context.createBuffer(); context.bindBuffer(target, b); context.bufferData(target, data, context.STATIC_DRAW); return b; };
    makeBuffer = make;
    gpu = {
      node: make(context.ARRAY_BUFFER, model.node), surf: make(context.ARRAY_BUFFER, model.surf),
      cad: make(context.ARRAY_BUFFER, model.cad.verts), cadTri: make(context.ELEMENT_ARRAY_BUFFER, model.cad.tri), pedal: make(context.ARRAY_BUFFER, model.pedal),
      loose: make(context.ARRAY_BUFFER, model.loose), dent: make(context.ARRAY_BUFFER, model.dent),
      bike: make(context.ARRAY_BUFFER, model.bike), bikeLines: make(context.ARRAY_BUFFER, model.bikeLines),
      tri: make(context.ELEMENT_ARRAY_BUFFER, model.tri), nt: model.tri.length,
      feat: make(context.ELEMENT_ARRAY_BUFFER, model.feat), nf: model.feat.length,
      edges: make(context.ELEMENT_ARRAY_BUFFER, model.edges), ne: model.edges.length
    };
    return true;
  }
  // Buffers da superfície de uma rodada (a original usa os do início; as da solução são feitas na primeira vez).
  function gpuOf(m) {
    if (m === model) return gpu;
    if (!m.gpu) {
      const A = gl.ARRAY_BUFFER, E = gl.ELEMENT_ARRAY_BUFFER;
      m.gpu = { node: makeBuffer(A, m.node), surf: makeBuffer(A, m.surf), tri: makeBuffer(E, m.tri), nt: m.tri.length,
        feat: makeBuffer(E, m.feat), nf: m.feat.length, edges: makeBuffer(E, m.edges), ne: m.edges.length };
    }
    return m.gpu;
  }
  function bind(buffer) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36], [4, 1, 40]].forEach((q) => gl.vertexAttribPointer(attrs[q[0]], q[1], gl.FLOAT, false, 48, q[2]));
  }
  function rotation() {
    const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
    return [[cy, 0, sy], [sp * sy, cp, -sp * cy], [-cp * sy, sp, cp * cy]];
  }
  function camera(w, ht) {
    const R = rotation(), c = view.target || model.center, s = view.zoom * Math.min(w, ht) / (2.1 * model.radius);
    const S = [2 * s / w, 2 * s / ht, -1 / (3 * (showsBike() || tween ? 1500 : model.radius))], pan = [2 * view.px / w, 2 * view.py / ht, 0];
    const m = new Float32Array(16);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) m[4 * j + i] = S[i] * R[i][j];
      m[12 + i] = -S[i] * (R[i][0] * c[0] + R[i][1] * c[1] + R[i][2] * c[2]) + pan[i];
    }
    m[15] = 1;
    const project = (p) => {
      const q = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
      return [w / 2 + s * (R[0][0] * q[0] + R[0][1] * q[1] + R[0][2] * q[2]) + view.px, ht / 2 - s * (R[1][0] * q[0] + R[1][1] * q[1] + R[1][2] * q[2]) - view.py];
    };
    return { m, R, s, project };
  }
  function size(cv) {
    const w = cv.clientWidth, ht = cv.clientHeight, ratio = Math.min(3, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * ratio) || cv.height !== Math.round(ht * ratio)) { cv.width = Math.round(w * ratio); cv.height = Math.round(ht * ratio); }
    return { w, h: ht, ratio };
  }
  function schedule() {
    if (pending) return;
    pending = requestAnimationFrame(() => { pending = 0; draw(); });
  }
  function stepTween() {
    if (!tween) return;
    const k = Math.min(1, (performance.now() - tween.start) / tween.ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const a = tween.from, b = tween.to, ca = a.target || model.center, cb = b.target || model.center;
    view = { yaw: a.yaw + (b.yaw - a.yaw) * e, pitch: a.pitch + (b.pitch - a.pitch) * e, zoom: a.zoom + (b.zoom - a.zoom) * e,
      px: (a.px || 0) * (1 - e), py: (a.py || 0) * (1 - e), target: [0, 1, 2].map((i) => ca[i] + (cb[i] - ca[i]) * e) };
    if (k >= 1) tween = null; else schedule();
  }

  function draw() {
    const over2d = refs.over, obox = size(over2d), c2 = over2d.getContext('2d');
    c2.setTransform(obox.ratio, 0, 0, obox.ratio, 0, 0);
    c2.clearRect(0, 0, obox.w, obox.h);
    const cv = refs.scene;
    if (!model || !cv.clientWidth || glFailed) { refs.balloons.replaceChildren(); return; }
    if (!gl) {
      gl = cv.getContext('webgl', { antialias: true, alpha: false });
      if (!gl || !setupGl(gl)) { gl = null; glFailed = true; set({ failed: 'message.webgl' }); return; }
    }
    stepTween();
    const s = state, box = size(cv), f = camera(box.w, box.h), u = uniforms, g = gpu, result = showsResult(), k = gain();
    gl.viewport(0, 0, cv.width, cv.height);
    const bg = s.theme === 'dark' ? [0.106, 0.133, 0.169] : [1, 1, 1];
    gl.clearColor(bg[0], bg[1], bg[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.uniformMatrix4fv(u.m, false, f.m);
    const R = f.R;
    gl.uniformMatrix3fv(u.rot, false, new Float32Array([R[0][0], R[1][0], R[2][0], R[0][1], R[1][1], R[2][1], R[0][2], R[1][2], R[2][2]]));
    const factor = result ? s.scale * k : 0;
    gl.uniform1f(u.gain, k);
    gl.uniform1f(u.vlo, 0);
    gl.uniform1f(u.vhi, model.yield);
    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    PART_COLORS.concat(BIKE_COLORS).forEach((c, i) => gl.uniform3fv(u['c' + (i + 1)], rgb(c)));
    gl.uniform3fv(u.ink, [0.07, 0.08, 0.09]);
    const pass = (buf, elems, first, count, prim, o) => {
      if (!count) return;
      bind(buf);
      gl.uniform3fv(u.shift, o.shift || [0, 0, 0]); gl.uniform1f(u.alpha, o.alpha || 1); gl.uniform1f(u.mode, o.mode); gl.uniform1f(u.lift, o.lift || 0); gl.uniform1f(u.factor, o.factor || 0);
      if (elems) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elems); gl.drawElements(prim, count, gl.UNSIGNED_INT, 4 * first); } else gl.drawArrays(prim, first, count);
    };
    const mesh = s.step === 2 && s.sub === 1, ghost = s.step === 2 && s.sub === 0, dent = showsDent(), bike = showsBike();
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    if (dent) pass(g.dent, g.tri, 0, g.nt, gl.TRIANGLES, { mode: 5, factor: 1 });
    else { const r = gpuOf(shown()); pass(r.surf, r.tri, 0, r.nt, gl.TRIANGLES, { mode: result ? 2 : 0, lift: mesh ? 0.25 : 0, factor }); }
    if (showsCad() && !ghost) model.parts.forEach((p) => {
      if (p.buffer === 'cad') pass(g.cad, g.cadTri, 3 * p.range.first, 3 * p.range.count, gl.TRIANGLES, { mode: 0, shift: partShift(p.name) });
      else if (showsPedal()) pass(dent ? g.loose : g.pedal, null, 0, model.pedal.length / 12, gl.TRIANGLES, { mode: 0, shift: partShift('pedal') });
    });
    if (bike) pass(g.bike, null, 0, model.bike.length / 12, gl.TRIANGLES, { mode: 0 });
    gl.disable(gl.POLYGON_OFFSET_FILL);
    if (mesh) pass(g.node, g.edges, 0, g.ne, gl.LINES, { mode: 3 });
    else if (!result && !dent && !bike) pass(g.node, g.feat, 0, g.nf, gl.LINES, { mode: 3 });
    if (bike) pass(g.bikeLines, null, 0, model.bikeLines.length / 12, gl.LINES, { mode: 3 });
    if (ghost) {
      // as outras peças ficam fantasmas: saem do cálculo e viram fixações
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      model.parts.forEach((p) => { if (p.buffer === 'cad') pass(g.cad, g.cadTri, 3 * p.range.first, 3 * p.range.count, gl.TRIANGLES, { mode: 0, alpha: 0.16 }); });
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    overlay(c2, obox, f, factor);
  }

  function overlay(c, box, f, factor) {
    const M = model, s = state, ink = s.theme === 'dark' ? '#EDF2F7' : '#17202B';
    c.font = '600 13px Selawik, "Segoe UI", sans-serif';
    const arrow = (a, b, color, width) => {
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      c.strokeStyle = color; c.fillStyle = color; c.lineWidth = width;
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0] - 9 * Math.cos(ang), b[1] - 9 * Math.sin(ang)); c.stroke();
      c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(b[0] - 14 * Math.cos(ang - 0.4), b[1] - 14 * Math.sin(ang - 0.4)); c.lineTo(b[0] - 14 * Math.cos(ang + 0.4), b[1] - 14 * Math.sin(ang + 0.4)); c.closePath(); c.fill();
    };
    if ((s.step === 1 && (s.sub === 0 || s.sub === 3)) || s.step === 3) {
      const pz = showsPedal() ? partShift('pedal')[2] : 0, p = [M.pilot[0], M.pilot[1], M.pilot[2] + pz];
      const reach = showsBike() ? 260 : 75, tip = f.project([p[0], 10, p[2]]), tail = f.project([p[0], reach, p[2]]);
      arrow(tail, tip, '#DE1423', 3);
      if (s.step >= 3) { c.fillStyle = '#DE1423'; c.fillText(group(Math.round(fullForce() * gain())) + ' N', tail[0] + 8, tail[1] + 4); }
      if (s.step === 1 && s.sub === 3) {
        const y = 24, a = f.project([M.hole[0], y, M.hole[2]]), b = f.project([p[0], y, p[2]]);
        c.strokeStyle = ink; c.lineWidth = 1; c.setLineDash([4, 3]);
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]);
        [a, b].forEach((q) => { c.beginPath(); c.arc(q[0], q[1], 2.5, 0, 2 * Math.PI); c.fillStyle = ink; c.fill(); });
        c.fillStyle = ink; c.fillText(PEDAL_OFFSET + ' mm', Math.max(a[0], b[0]) + 10, (a[1] + b[1]) / 2 + 4);
      }
    }
    if (showsResult() && (s.step === 3 || s.step === 5)) {
      const S = shown(), at = S.vmmaxAt, q = f.project([0, 1, 2].map((k) => at[k])), label = 'Max  ' + fmt(S.vmmax * gain()), w = c.measureText(label).width + 14;
      const x = q[0] + 26 + w > box.w - 4 ? q[0] - 26 - w : q[0] + 26, y = q[1] + 20;
      c.strokeStyle = ink; c.lineWidth = 1.2; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(x < q[0] ? x + w : x, y + 11); c.stroke();
      c.fillStyle = '#FF0000'; c.fillRect(x, y, w, 22); c.fillStyle = '#FFFFFF'; c.fillText(label, x + 7, y + 15.5);
    }
    const ring = (at, color) => {
      const q = f.project(at);
      c.strokeStyle = color; c.lineWidth = 2.5; c.setLineDash([6, 4]);
      c.beginPath(); c.arc(q[0], q[1], 26, 0, 2 * Math.PI); c.stroke(); c.setLineDash([]);
    };
    if (s.step === 4 && fullForce() * gain() >= onset()) ring(M.vmmaxAt, YIELD_COLOR);
    if (s.step === 5) ring(shown().holePeakAt, shown().holePeak >= M.yield ? YIELD_COLOR : '#DE1423');
    if (showsDent()) ring([M.hole[0] - 9.5, 0, -36.5], YIELD_COLOR);
    const R = f.R, ox = box.w - 56, oy = box.h - 56;
    [['X', '#E0301E', 0], ['Y', '#1F9D3A', 1], ['Z', '#1F4FD8', 2]].map((a) => ({ a, z: R[2][a[2]] })).sort((p, q) => p.z - q.z).forEach((e) => {
      const a = e.a, dx = 34 * R[0][a[2]], dy = -34 * R[1][a[2]];
      c.strokeStyle = a[1]; c.lineWidth = 2.5; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + dx, oy + dy); c.stroke();
      c.fillStyle = a[1]; c.fillText(a[0], ox + dx * 1.3 - 4, oy + dy * 1.3 + 5);
    });
    const mm = 70 / f.s, p10 = Math.pow(10, Math.floor(Math.log10(mm))), step = [1, 2, 5, 10].map((k) => k * p10).find((v) => v >= mm);
    const L = step * f.s, x0 = box.w / 2 - L / 2, y0 = box.h - 22;
    c.fillStyle = ink; c.strokeStyle = ink; c.lineWidth = 1;
    for (let k = 0; k < 4; k++) { const xa = x0 + k * L / 4; if (k % 2 === 0) c.fillRect(xa, y0, L / 4, 6); else c.strokeRect(xa + 0.5, y0 + 0.5, L / 4 - 1, 5); }
    c.textAlign = 'center';
    c.fillText('0', x0, y0 - 5); c.fillText(fmt(step) + ' mm', x0 + L, y0 - 5);
    c.textAlign = 'start';
    leaders(c, placeBalloons(f.project, box));
  }
  function leaders(c, list) {
    const ink = state.theme === 'dark' ? '#EDF2F7' : '#17202B';
    list.forEach((l) => {
      if (l.pin) {
        const color = l.cls === 'key' ? '#DE1423' : l.cls === 'alert' ? YIELD_COLOR : ink;
        c.beginPath(); c.arc(l.pin[0], l.pin[1], 11, 0, 2 * Math.PI); c.fillStyle = color; c.fill();
        c.strokeStyle = state.theme === 'dark' ? '#10151C' : '#FFFFFF'; c.lineWidth = 2; c.stroke();
        c.fillStyle = l.cls || state.theme !== 'dark' ? '#FFFFFF' : '#10151C'; c.textAlign = 'center'; c.font = '700 12px Selawik, sans-serif';
        c.fillText(String(l.n), l.pin[0], l.pin[1] + 4); c.textAlign = 'start'; c.font = '600 13px Selawik, "Segoe UI", sans-serif';
        return;
      }
      const color = l[2] === 'key' ? '#DE1423' : l[2] === 'alert' ? YIELD_COLOR : ink;
      c.strokeStyle = color; c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(l[0][0], l[0][1]); c.lineTo(l[1][0], l[1][1]); c.stroke();
      c.beginPath(); c.arc(l[0][0], l[0][1], 4, 0, 2 * Math.PI); c.fillStyle = color; c.fill();
      c.beginPath(); c.arc(l[0][0], l[0][1], 4, 0, 2 * Math.PI); c.strokeStyle = state.theme === 'dark' ? '#10151C' : '#FFFFFF'; c.lineWidth = 1.5; c.stroke();
    });
  }

  // ---------------------------------------------------------------- montagem
  function render() {
    document.body.className = mode();
    document.getElementById('app').dataset.theme = state.theme;
    document.documentElement.lang = LANGS.find((l) => l[0] === state.lang)[2];
    document.title = 'Crank Simulation · ' + t('case.name');
    document.querySelector('meta[name="theme-color"]').setAttribute('content', state.theme === 'dark' ? '#10151C' : '#FFFFFF');
    renderBar();
    renderColumn();
    renderFigure();
    renderShare();
    light();
  }

  function persistent() {
    refs.scene = h('canvas', { class: 'scene', tabindex: '0' });
    refs.over = h('canvas', { class: 'overlay', 'aria-hidden': 'true' });
    refs.status = h('div', { class: 'status', role: 'status' });
    refs.legend = h('div', { class: 'legend' });
    refs.balloons = h('div', { class: 'balloons', 'aria-live': 'polite' });
    refs.notes = h('ol', { class: 'notes', 'aria-live': 'polite' });
    refs.tag = h('span', { class: 'tag' });
    refs.partsKey = h('div', { class: 'partskey' });
    refs.recenter = h('button', { type: 'button', class: 'quiet recenter', onclick: () => flyTo(stepView(state.step, state.sub)) });
    refs.view = h('div', { class: 'view' }, refs.scene, refs.over, refs.legend, refs.partsKey, refs.tag, refs.balloons, refs.recenter, refs.status);
    const sc = refs.scene;
    sc.addEventListener('contextmenu', (e) => e.preventDefault());
    sc.addEventListener('pointerdown', (e) => { tween = null; touches.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey }); sc.setPointerCapture(e.pointerId); pinch = null; });
    sc.addEventListener('pointermove', (e) => {
      const p = touches.get(e.pointerId);
      if (!p) return;
      if (touches.size === 2) {
        p.x = e.clientX; p.y = e.clientY;
        const list = [...touches.values()], d = Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y);
        if (pinch) view.zoom = Math.min(10, Math.max(0.4, view.zoom * d / pinch));
        pinch = d;
      } else {
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        p.x = e.clientX; p.y = e.clientY;
        if (p.pan) { view.px += dx; view.py -= dy; } else { view.yaw += dx * 0.008; view.pitch = Math.max(-1.5, Math.min(1.5, view.pitch + dy * 0.008)); }
      }
      schedule();
    });
    ['pointerup', 'pointercancel'].forEach((type) => sc.addEventListener(type, (e) => { touches.delete(e.pointerId); pinch = null; }));
    sc.addEventListener('wheel', (e) => { e.preventDefault(); tween = null; view.zoom = Math.min(10, Math.max(0.4, view.zoom * Math.exp(-e.deltaY * 0.0012))); schedule(); }, { passive: false });
    sc.addEventListener('keydown', (e) => {
      const turn = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
      const zoom = { '+': 1.15, '=': 1.15, '-': 1 / 1.15 }[e.key];
      if (!turn && !zoom) return;
      e.preventDefault(); tween = null;
      if (turn) { view.yaw += turn[0]; view.pitch = Math.min(1.5, Math.max(-1.5, view.pitch + turn[1])); }
      if (zoom) view.zoom = Math.min(10, Math.max(0.4, view.zoom * zoom));
      schedule();
    });
    if (window.ResizeObserver) new ResizeObserver(() => schedule()).observe(refs.view);
    let last = mode();
    window.addEventListener('resize', () => { const m = mode(); if (m !== last) { last = m; render(); } else schedule(); });
    document.addEventListener('click', (e) => { if (state.langOpen && !e.target.closest('.lang')) set({ langOpen: false }); });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (state.share) set({ share: false }); else if (state.langOpen) set({ langOpen: false });
    });
    document.getElementById('share').addEventListener('click', (e) => { if (e.target.id === 'share') set({ share: false }); });
  }

  function loadCatalog(code) {
    if (catalogs[code]) return Promise.resolve();
    return fetch('i18n/' + code + '.json').then((r) => r.json()).then((table) => { catalogs[code] = table; });
  }

  persistent();
  Promise.all([loadCatalog('pt'), loadCatalog(state.lang)])
    .then(() => {
      const deep = /^#(\d)(?:\.(\d))?$/.exec(window.location.hash);
      if (deep && +deep[1] >= 1 && +deep[1] <= STEPS) { goTo(+deep[1], Math.min(+(deep[2] || 0), subsOf(+deep[1]) - 1)); view = preset(stepView(state.step, state.sub)); tween = null; }
      render(); loadModel();
    })
    .catch(() => { document.getElementById('figure').textContent = 'Crank Simulation: os textos não carregaram.'; });
})();
