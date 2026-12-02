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
  const PART_KEYS = ['part.right', 'part.axle', 'part.bolts', 'part.pedal', 'part.rings', 'part.left'];
  const SEED = 0x5EED2026;
  const STEPS = 6;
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
    force: stroke('M12 3v13M7 11l5 5 5-5M4 20h16')
  };

  // ---------------------------------------------------------------- estado
  const PRESETS = {
    far: { yaw: Math.PI + 0.42, pitch: 0.38, zoom: 1, target: null },
    assembly: { yaw: Math.PI + 0.6, pitch: 0.42, zoom: 0.62, target: [0, 0, 20] },
    parts: { yaw: Math.PI + 0.3, pitch: 0.82, zoom: 0.68, target: null },
    hot: { yaw: Math.PI + 0.3, pitch: 0.55, zoom: 4.2, target: 'hot' },
    fix: { yaw: Math.PI + 0.3, pitch: 0.5, zoom: 2.6, target: 'hole' }
  };
  const stepView = (step, sub) => (step === 2 ? (sub ? 'parts' : 'assembly') : step === 5 ? 'hot' : step === 6 ? 'fix' : 'far');
  const state = { step: 1, sub: 0, force: null, scale: 50, explode: 0, fix: 0, split: 0.58, langOpen: false, share: false, failed: '' };
  const stored = (key) => { try { return localStorage.getItem('crank.' + key); } catch (e) { return null; } };
  const store = (key, value) => { try { localStorage.setItem('crank.' + key, value); } catch (e) { /* sem armazenamento */ } };
  state.theme = stored('theme') === 'dark' ? 'dark' : 'light';
  const browser = (navigator.language || 'pt').slice(0, 2).toLowerCase();
  state.lang = LANGS.some((l) => l[0] === stored('lang')) ? stored('lang') : (LANGS.some((l) => l[0] === browser) ? browser : 'en');

  const catalogs = {};
  let model = null;
  let view = { yaw: PRESETS.far.yaw, pitch: PRESETS.far.pitch, zoom: 1, target: null, px: 0, py: 0 };
  let tween = null;
  const refs = {};
  let gl = null, glFailed = false, gpu = null, attrs = null, uniforms = null, pending = 0, qrLoading = null;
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
  function loadModel() {
    if (typeof DecompressionStream === 'undefined') { set({ failed: 'message.unpack' }); return; }
    Promise.all([fetchPackage('data/model.txt'), fetchPackage('data/cad.txt')])
      .then((bufs) => { model = parse(bufs[0]); model.cad = parseCad(bufs[1]); buildParts(); view = preset(stepView(state.step, state.sub)); tween = null; render(); })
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
    model.parts = [
      { name: 'axle', buffer: 'cad', range: R[P.axle], dir: [0, 0, 1], dist: 95 },
      { name: 'left', buffer: 'cad', range: R[P.left], dir: [0, 0, 1], dist: 95 },
      { name: 'rings', buffer: 'cad', range: R[P.rings], dir: [0, 0, 1], dist: 45 },
      { name: 'bolts', buffer: 'cad', range: R[P.bolts], dir: [0, 0, -1], dist: 35 },
      { name: 'pedal', buffer: 'pedal', dir: [0, 0, -1], dist: 60 }
    ];
  }
  const explodeOf = () => (state.step === 2 ? state.explode : 0);
  const partShift = (name) => {
    const p = model.parts.find((q) => q.name === name);
    return p.dir.map((d) => d * p.dist * explodeOf(name));
  };

  // ---------------------------------------------------------------- balões
  // Âncora 3D (mm) ou ponto na foto (fração da largura e da altura); dx, dy em px a partir da âncora.
  function balloons() {
    const s = state.step, sub = state.sub, M = model;
    if (s === 1) return [
      [{ photo: [0.42, 0.74], key: 'b.ride', dx: 70, dy: -170, cls: 'key' }],
      [{ photo: [0.63, 0.43], key: 'b.crank', dx: -60, dy: 140 }],
      [{ photo: DENT_AT, key: 'b.loose', dx: -120, dy: -170, cls: 'alert' }, { fixed: [1, 1], key: 'b.engineer', cls: 'key' }]
    ][sub];
    if (!M) return [];
    const hot = M.vmmaxAt, hole = M.hole;
    if (s === 2) {
      if (sub === 0) return [{ at: [-120, 12, 95], key: 'b.cad' }];
      const a = partShift('axle'), b = partShift('bolts'), p = partShift('pedal'), bolt = M.holes['Remote Displacement 4'];
      return [
        { at: [M.holes.axle.center[0], 12, 35 + a[2]], key: 'b.axle' },
        { at: [bolt.center[0], bolt.center[1], -13 + b[2]], key: 'b.bolts' },
        { at: [hole[0], 9, M.pilot[2] + p[2]], key: 'b.pedal', vars: { d: PEDAL_OFFSET } },
        { at: [hole[0], 75, M.pilot[2] + p[2]], key: 'b.foot', vars: { f: group(Math.round(fullForce())) }, cls: 'key' },
        { at: [120, 12, -30], key: 'b.lever' }
      ];
    }
    if (s === 3) return sub === 0 ? [{ at: [95, 0, -35], key: 'b.sim' }] : [{ at: [95, 0, -35], key: 'b.mesh', vars: { n: group(M.elements) } }];
    if (s === 4) return [
      { at: [hole[0] + 12, 0, -30], key: 'b.bend', dx: 30, dy: -170 },
      { at: hot, key: 'b.peak', dx: -260, dy: 100 }
    ];
    if (s === 5) {
      const f = state.force === null ? fullForce() : state.force;
      return f >= onset()
        ? [{ at: hot, key: 'b.yield', vars: { y: fmt(M.yield) }, dx: -270, dy: -120, cls: 'alert' }, { at: [hole[0], -hole[1] - 7.5, -35], key: 'b.repeat', dx: 60, dy: 90 }]
        : [{ at: hot, key: 'b.safe', vars: { f: group(Math.round(onset())) }, dx: -270, dy: -120 }];
    }
    const spot = fixSpots()[state.fix];
    return [{ at: spot[0], key: spot[1], cls: 'key' }, { fixed: [1, 1], key: 'b.next' }];
  }

  // Onde cada mudança de forma atua: a borda do rebaixo (o pico), o degrau em volta do furo, a parede da ponta.
  const fixSpots = () => [[model.vmmaxAt, 'b.radius'], [[model.hole[0], model.hole[1] + 10, -35.5], 'b.flat'], [[model.hole[0] + 14, 0, -30], 'b.wall']];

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
        let ax;
        if (b.photo) {
          ax = photoPoint(b.photo);
        } else ax = project(b.at);
        return { pin: ax, n: i + 1, cls: b.cls };
      }).filter(Boolean);
    }
    const leaders = [], taken = [];
    if (!refs.legend.hidden) { const r = refs.legend.getBoundingClientRect(), v = refs.view.getBoundingClientRect(); taken.push([r.left - v.left, r.top - v.top, r.width + 10, r.height + 10]); }
    list.forEach((b) => {
      const el = h('div', { class: 'balloon' + (b.cls ? ' ' + b.cls : '') }, t(b.key, b.vars));
      layer.append(el);
      const w = el.offsetWidth, ht = el.offsetHeight;
      let ax = null, x, y;
      if (b.fixed) { x = box.w - w - 90; y = box.h - ht - 14; }
      else {
        if (b.photo) {
          ax = photoPoint(b.photo);
          x = ax[0] + b.dx * scale - (b.dx < 0 ? w : 0);
          y = ax[1] + b.dy * scale - (b.dy < 0 ? ht : 0);
        } else {
          ax = project(b.at);
          const spot = freeSpot(ax, w, ht, box, taken);
          x = spot[0]; y = spot[1];
        }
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
      onclick: () => goStep(n)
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

  function goStep(n) {
    const changes = { step: n, sub: 0, force: null, explode: 0, scale: n === 4 ? 50 : 1, fix: 0, split: 0.58 };
    flyTo(stepView(n, 0));
    set(changes);
  }
  function preset(name) {
    const p = PRESETS[name];
    const target = Array.isArray(p.target) ? p.target : p.target === 'hot' && model ? model.vmmaxAt : p.target === 'hole' && model ? [model.hole[0] - 4, model.hole[1], -32] : null;
    return { yaw: p.yaw, pitch: p.pitch, zoom: p.target && !model ? 1 : p.zoom, target, px: 0, py: 0 };
  }
  function flyTo(name) {
    tween = { from: Object.assign({}, view), to: preset(name), start: performance.now(), ms: 650 };
    schedule();
  }

  // ---------------------------------------------------------------- coluna
  const opt = (on, label, pick, attrs) => h('button', Object.assign({ type: 'button', class: 'opt', 'aria-pressed': String(on), onclick: pick }, attrs || {}), label);

  function forceSlider() {
    const f = state.force === null ? fullForce() : state.force;
    refs.forceOut = h('output', null, group(Math.round(f)) + ' N');
    return h('label', { class: 'slider', title: t('control.force_tip') }, t('control.force'),
      h('input', { type: 'range', min: 0, max: Math.round(fullForce()), step: 25, value: Math.round(f), oninput: (e) => set({ force: Number(e.target.value) }, 'light') }), refs.forceOut);
  }

  function renderColumn() {
    const column = document.getElementById('column'), s = state, kids = [];
    if (mode() === 'desk') kids.push(h('div', { class: 'title-row' }, h('h1', null, s.step + '. ' + t('step.' + s.step))));
    else kids.push(refs.notes);
    const subs = (items) => h('div', { class: 'subs', style: { gridTemplateColumns: 'repeat(' + items.length + ', minmax(0, 1fr))' } },
      items.map((it, i) => opt(s.sub === i, [svg(ICON[it[1]]), t(it[0])], () => {
        flyTo(stepView(s.step, i));
        set(s.step === 2 ? { sub: i, explode: i ? 0.6 : 0 } : { sub: i });
        if (s.step === 1 && i === 2) sweep();
      })));
    if (s.step === 1) kids.push(subs([['story.ride', 'ride'], ['story.crank', 'crank'], ['story.loose', 'loose']]));
    if (s.step === 1 && s.sub === 2) {
      refs.splitInput = h('input', { type: 'range', min: 0, max: 1, step: 0.01, value: 1 - s.split, 'aria-label': t('control.compare'), oninput: (e) => { sweepId++; set({ split: 1 - Number(e.target.value) }, 'light'); } });
      kids.push(h('section', { class: 'group' }, h('span', { class: 'group-title' }, t('control.compare')),
        h('label', { class: 'slider', title: t('control.compare_tip') }, t('dent.new'), refs.splitInput, h('span', { class: 'muted' }, t('dent.worn')))));
    }
    if (s.step === 2) kids.push(subs([['sub.assembly', 'cad'], ['sub.loads', 'force']]));
    if (s.step === 3) kids.push(subs([['model.sim', 'model'], ['model.mesh', 'mesh']]));
    if (s.step === 2) {
      kids.push(h('section', { class: 'group' }, h('span', { class: 'group-title' }, t('control.explode')),
        h('label', { class: 'slider', title: t('control.explode_tip') }, t('control.assembled'),
          h('input', { type: 'range', min: 0, max: 1, step: 0.01, value: s.explode, 'aria-label': t('control.explode'), oninput: (e) => set({ explode: Number(e.target.value) }, 'light') }),
          h('span', { class: 'muted' }, t('control.exploded')))));
    }
    if (s.step === 4 || s.step === 5) {
      kids.push(h('section', { class: 'group' }, h('span', { class: 'group-title' }, t('control.force')), forceSlider()));
    }
    if (s.step === 4) {
      kids.push(h('section', { class: 'group' }, h('span', { class: 'group-title' }, t('control.deform')),
        h('div', { class: 'seg' }, [1, 20, 50, 100].map((k) => opt(s.scale === k, [svg(ICON.deform), k + '×'], () => set({ scale: k }),
          { title: k === 1 ? t('control.real_tip') : t('control.deform_tip', { k }) })))));
    }
    if ((s.step === 4 || s.step === 5) && model) {
      refs.peakOut = h('b', null, '');
      refs.onsetOut = h('b', null, '');
      kids.push(h('div', { class: 'readout' }, h('span', null, t('readout.peak')), refs.peakOut,
        s.step === 5 ? [h('span', null, t('readout.yield')), h('b', null, fmt(model.yield) + ' MPa'), h('span', null, t('readout.onset')), refs.onsetOut] : null));
    }
    if (s.step === 6) {
      kids.push(h('section', { class: 'group' }, h('span', { class: 'group-title' }, t('fix.title')),
        h('div', { class: 'subs', style: { gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' } },
          [['fix.radius', 'radius'], ['fix.flat', 'flat'], ['fix.wall', 'wall']].map((it, i) => opt(s.fix === i, [svg(ICON[it[1]]), t(it[0])], () => set({ fix: i }), { title: t(it[0] + '_tip') })))));
    }
    const last = s.step === STEPS;
    kids.push(h('div', { class: 'foot' },
      h('button', { type: 'button', class: 'primary', onclick: () => goStep(last ? 1 : s.step + 1) }, svg(last ? ICON.restart : ICON.next), ' ', t(last ? 'nav.restart' : 'nav.next')),
      h('button', { type: 'button', class: 'link', title: t('common.restore_tip'), onclick: () => flyTo(stepView(s.step, s.sub)) }, t('common.restore'))));
    column.replaceChildren(...kids);
  }
  // ---------------------------------------------------------------- figura
  // Fotos da etapa 1 cobrem a figura; focus é o ponto da foto que fica à vista quando ela é cortada.
  const PHOTOS = [
    { src: 'img/cyclist.jpg', focus: [0.45, 0.6] },
    { src: 'img/crank-road.jpg', focus: [0.5, 0.45] },
    { src: 'img/dent-before.jpg', after: 'img/dent-after.jpg', focus: [0.72, 0.45] }
  ];
  const DENT_AT = [0.715, 0.52];
  const showsPhoto = () => (state.step === 1 ? PHOTOS[state.sub] : null);
  const showsResult = () => state.step >= 4;
  const showsCad = () => state.step === 2 || (state.step === 3 && state.sub === 0);
  const showsPedal = () => state.step === 2;

  // Retângulo da foto na figura (object-fit: cover com object-position = focus).
  function photoRect() {
    const p = showsPhoto(), img = refs.img, W = refs.view.clientWidth, H = refs.view.clientHeight;
    if (!p || !img.naturalWidth) return { x: 0, y: 0, w: W, h: H };
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
    return { x: (W - w) * p.focus[0], y: (H - h) * p.focus[1], w, h };
  }
  const photoPoint = (f) => { const r = photoRect(); return [r.x + f[0] * r.w, r.y + f[1] * r.h]; };
  // Ao abrir a folga, a divisão varre a foto da peça nova para a amassada.
  let sweepId = 0;
  function sweep() {
    const id = ++sweepId, t0 = performance.now(), from = 0.98, to = 0.58;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { set({ split: to }, 'light'); return; }
    state.split = from;
    const step = (now) => {
      if (id !== sweepId || state.step !== 1 || state.sub !== 2) return;
      const k = Math.min(1, (now - t0 - 350) / 1400), e = k <= 0 ? 0 : 1 - Math.pow(1 - k, 3);
      set({ split: from + (to - from) * e }, 'light');
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function placeSplit() {
    const p = showsPhoto(), on = !!(p && p.after);
    refs.after.hidden = !on; refs.split.hidden = !on;
    if (!on) return;
    const r = photoRect(), x = Math.max(0, Math.min(refs.view.clientWidth, r.x + state.split * r.w));
    refs.after.style.clipPath = 'inset(0 0 0 ' + x + 'px)';
    refs.split.style.left = x + 'px';
    refs.splitNew.hidden = x < 120;
    refs.splitWorn.hidden = x > refs.view.clientWidth - 120;
    if (refs.splitInput && document.activeElement !== refs.splitInput) refs.splitInput.value = 1 - state.split;
  }

  function renderFigure() {
    const figure = document.getElementById('figure'), photo = showsPhoto();
    refs.scene.setAttribute('aria-label', t('aria.scene'));
    refs.recenter.textContent = t('common.restore');
    const message = photo ? '' : state.failed ? t(state.failed) : !model ? t('message.loading') : '';
    refs.status.textContent = message;
    refs.status.hidden = !message;
    refs.photo.hidden = !photo;
    refs.scene.style.visibility = photo ? 'hidden' : 'visible';
    refs.recenter.hidden = !!photo;
    if (photo) {
      refs.img.alt = t('aria.photo', { what: t(['story.ride', 'story.crank', 'story.loose'][state.sub]) });
      refs.img.style.objectPosition = photo.focus[0] * 100 + '% ' + photo.focus[1] * 100 + '%';
      refs.after.style.objectPosition = refs.img.style.objectPosition;
      if (refs.img.getAttribute('src') !== photo.src) refs.img.src = photo.src;
      if (photo.after && refs.after.getAttribute('src') !== photo.after) refs.after.src = photo.after;
      refs.after.alt = t('aria.photo', { what: t('dent.worn') });
      refs.splitNew.textContent = t('dent.new');
      refs.splitWorn.textContent = t('dent.worn');
    }
    refs.tag.hidden = !(photo && photo.after);
    refs.tag.textContent = t('tag.illustration');
    refs.partsKey.hidden = !model || state.step !== 2;
    refs.partsKey.replaceChildren(...PART_COLORS.map((c, i) => h('span', null, h('i', { style: { background: c } }), t(PART_KEYS[i]))));
    refs.legendTitle = h('div', { style: { fontWeight: '700' } });
    refs.legendUnit = h('div', { class: 'unit' });
    refs.legendValues = Array.from({ length: 10 }, () => h('span', null));
    refs.legend.replaceChildren(refs.legendTitle, refs.legendUnit,
      h('div', { class: 'legend-scale' }, h('div', { class: 'legend-chips', 'aria-hidden': 'true' }, BANDS.slice().reverse().map((c) => h('span', { style: { background: c } }))),
        h('div', { class: 'legend-values' }, refs.legendValues)));
    refs.legend.hidden = !model || photo || !showsResult();
    const head = h('div', { class: 'figure-head' }, h('div', { class: 'title-row', style: { minWidth: 0 } }, h('h2', null, state.step + '. ' + t('step.' + state.step))));
    figure.replaceChildren(mode() === 'desk' ? '' : head, refs.view);
  }

  function light() {
    if (refs.forceOut) refs.forceOut.textContent = group(Math.round(state.force === null ? fullForce() : state.force)) + ' N';
    if (model) {
      const g = gain(), peak = model.vmmax * g, y = model.yield;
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
      'uniform vec3 c1;uniform vec3 c2;uniform vec3 c3;uniform vec3 c4;uniform vec3 c5;uniform vec3 c6;varying float vt;varying float w;varying vec3 nv;varying vec3 base;' +
      'void main(){vec3 q=p+factor*d+shift;vt=(vm*gain-vlo)/max(vhi-vlo,1e-30);w=vm;nv=rot*nr;' +
      'vec3 c=b<1.5?c1:(b<2.5?c2:(b<3.5?c3:(b<4.5?c4:(b<5.5?c5:c6))));base=mix(c,vec3(1.0),lift);gl_Position=m*vec4(q,1.0);}';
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
    ['m', 'rot', 'factor', 'shift', 'vlo', 'vhi', 'gain', 'lift', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'mode', 'ink', 'alpha'].forEach((k) => { uniforms[k] = context.getUniformLocation(program, k); });
    const colors = new Uint8Array(BANDS.flatMap((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))));
    context.bindTexture(context.TEXTURE_2D, context.createTexture());
    context.pixelStorei(context.UNPACK_ALIGNMENT, 1);
    context.texImage2D(context.TEXTURE_2D, 0, context.RGB, 9, 1, 0, context.RGB, context.UNSIGNED_BYTE, colors);
    [[context.TEXTURE_MIN_FILTER, context.NEAREST], [context.TEXTURE_MAG_FILTER, context.NEAREST], [context.TEXTURE_WRAP_S, context.CLAMP_TO_EDGE], [context.TEXTURE_WRAP_T, context.CLAMP_TO_EDGE]].forEach((q) => context.texParameteri(context.TEXTURE_2D, q[0], q[1]));
    const make = (target, data) => { const b = context.createBuffer(); context.bindBuffer(target, b); context.bufferData(target, data, context.STATIC_DRAW); return b; };
    gpu = {
      node: make(context.ARRAY_BUFFER, model.node), surf: make(context.ARRAY_BUFFER, model.surf),
      cad: make(context.ARRAY_BUFFER, model.cad.verts), cadTri: make(context.ELEMENT_ARRAY_BUFFER, model.cad.tri), pedal: make(context.ARRAY_BUFFER, model.pedal),
      tri: make(context.ELEMENT_ARRAY_BUFFER, model.tri), nt: model.tri.length,
      feat: make(context.ELEMENT_ARRAY_BUFFER, model.feat), nf: model.feat.length,
      edges: make(context.ELEMENT_ARRAY_BUFFER, model.edges), ne: model.edges.length
    };
    return true;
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
    const S = [2 * s / w, 2 * s / ht, -1 / (3 * model.radius)], pan = [2 * view.px / w, 2 * view.py / ht, 0];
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
    if (showsPhoto()) {
      placeSplit();
      const p = showsPhoto();
      if (p.after && state.split < DENT_AT[0] + 0.02) {
        const q = photoPoint(DENT_AT), r = photoRect().w * 0.055;
        c2.strokeStyle = YIELD_COLOR; c2.lineWidth = 2.5; c2.setLineDash([6, 4]);
        c2.beginPath(); c2.arc(q[0], q[1], r, 0, 2 * Math.PI); c2.stroke(); c2.setLineDash([]);
      }
      leaders(c2, placeBalloons(null, obox));
      return;
    }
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
    PART_COLORS.forEach((c, i) => gl.uniform3fv(u['c' + (i + 1)], rgb(c)));
    gl.uniform3fv(u.ink, [0.07, 0.08, 0.09]);
    const pass = (buf, elems, first, count, prim, o) => {
      if (!count) return;
      bind(buf);
      gl.uniform3fv(u.shift, o.shift || [0, 0, 0]); gl.uniform1f(u.alpha, o.alpha || 1); gl.uniform1f(u.mode, o.mode); gl.uniform1f(u.lift, o.lift || 0); gl.uniform1f(u.factor, o.factor || 0);
      if (elems) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elems); gl.drawElements(prim, count, gl.UNSIGNED_INT, 4 * first); } else gl.drawArrays(prim, first, count);
    };
    const mesh = s.step === 3 && s.sub === 1, ghost = s.step === 3 && s.sub === 0;
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    pass(g.surf, g.tri, 0, g.nt, gl.TRIANGLES, { mode: result ? 2 : 0, lift: mesh ? 0.25 : 0, factor });
    if (showsCad() && !ghost) model.parts.forEach((p) => {
      if (p.buffer === 'cad') pass(g.cad, g.cadTri, 3 * p.range.first, 3 * p.range.count, gl.TRIANGLES, { mode: 0, shift: partShift(p.name) });
      else if (showsPedal()) pass(g.pedal, null, 0, model.pedal.length / 12, gl.TRIANGLES, { mode: 0, shift: partShift('pedal') });
    });
    gl.disable(gl.POLYGON_OFFSET_FILL);
    if (mesh) pass(g.node, g.edges, 0, g.ne, gl.LINES, { mode: 3 });
    else if (!result) pass(g.node, g.feat, 0, g.nf, gl.LINES, { mode: 3 });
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
    if ((s.step === 2 && s.sub === 1) || s.step === 4) {
      const pz = showsPedal() ? partShift('pedal')[2] : 0, p = [M.pilot[0], M.pilot[1], M.pilot[2] + pz];
      const tip = f.project([p[0], 10, p[2]]), tail = f.project([p[0], 75, p[2]]);
      arrow(tail, tip, '#DE1423', 3);
      if (s.step >= 4) { c.fillStyle = '#DE1423'; c.fillText(group(Math.round(fullForce() * gain())) + ' N', tail[0] + 8, tail[1] + 4); }
      if (s.step === 2) {
        const y = 24, a = f.project([M.hole[0], y, M.hole[2]]), b = f.project([p[0], y, p[2]]);
        c.strokeStyle = ink; c.lineWidth = 1; c.setLineDash([4, 3]);
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]);
        [a, b].forEach((q) => { c.beginPath(); c.arc(q[0], q[1], 2.5, 0, 2 * Math.PI); c.fillStyle = ink; c.fill(); });
        c.fillStyle = ink; c.fillText(PEDAL_OFFSET + ' mm', Math.max(a[0], b[0]) + 10, (a[1] + b[1]) / 2 + 4);
      }
    }
    if (showsResult() && s.step === 4) {
      const at = M.vmmaxAt, q = f.project([0, 1, 2].map((k) => at[k])), label = 'Max  ' + fmt(M.vmmax * gain()), w = c.measureText(label).width + 14;
      const x = q[0] + 26 + w > box.w - 4 ? q[0] - 26 - w : q[0] + 26, y = q[1] + 20;
      c.strokeStyle = ink; c.lineWidth = 1.2; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(x < q[0] ? x + w : x, y + 11); c.stroke();
      c.fillStyle = '#FF0000'; c.fillRect(x, y, w, 22); c.fillStyle = '#FFFFFF'; c.fillText(label, x + 7, y + 15.5);
    }
    const ring = (at, color) => {
      const q = f.project(at);
      c.strokeStyle = color; c.lineWidth = 2.5; c.setLineDash([6, 4]);
      c.beginPath(); c.arc(q[0], q[1], 26, 0, 2 * Math.PI); c.stroke(); c.setLineDash([]);
    };
    if (s.step === 5 && fullForce() * gain() >= onset()) ring(M.vmmaxAt, YIELD_COLOR);
    if (s.step === 6) ring(fixSpots()[s.fix][0], '#DE1423');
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
    refs.img = h('img', { alt: '' });
    refs.img.addEventListener('load', () => schedule());
    refs.after = h('img', { alt: '', class: 'after' });
    refs.after.addEventListener('load', () => schedule());
    refs.splitNew = h('span', null);
    refs.splitWorn = h('span', null);
    refs.split = h('div', { class: 'split', 'aria-hidden': 'true' }, h('span', { class: 'split-knob' }, svg(ICON.drag)), h('span', { class: 'split-tags' }, refs.splitNew, refs.splitWorn));
    refs.photo = h('div', { class: 'photo' }, refs.img, refs.after, refs.split);
    // arrastar na foto move a divisão entre a peça nova e a amassada
    const drag = (e) => { const r = photoRect(), v = refs.view.getBoundingClientRect(); set({ split: Math.max(0, Math.min(1, (e.clientX - v.left - r.x) / r.w)) }, 'light'); };
    refs.photo.addEventListener('pointerdown', (e) => { if (!showsPhoto() || !showsPhoto().after) return; sweepId++; refs.photo.setPointerCapture(e.pointerId); drag(e); });
    refs.photo.addEventListener('pointermove', (e) => { if (refs.photo.hasPointerCapture(e.pointerId)) drag(e); });
    refs.status = h('div', { class: 'status', role: 'status' });
    refs.legend = h('div', { class: 'legend' });
    refs.balloons = h('div', { class: 'balloons', 'aria-live': 'polite' });
    refs.notes = h('ol', { class: 'notes', 'aria-live': 'polite' });
    refs.tag = h('span', { class: 'tag' });
    refs.partsKey = h('div', { class: 'partskey' });
    refs.recenter = h('button', { type: 'button', class: 'quiet recenter', onclick: () => flyTo(stepView(state.step, state.sub)) });
    refs.view = h('div', { class: 'view' }, refs.scene, refs.photo, refs.over, refs.legend, refs.partsKey, refs.tag, refs.balloons, refs.recenter, refs.status);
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
      if (deep && +deep[1] >= 1 && +deep[1] <= STEPS) { goStep(+deep[1]); if (deep[2]) { state.sub = +deep[2]; if (state.step === 2 && state.sub) state.explode = 0.6; view = preset(stepView(state.step, state.sub)); tween = null; } }
      render(); loadModel();
    })
    .catch(() => { document.getElementById('figure').textContent = 'Crank Simulation: os textos não carregaram.'; });
})();
