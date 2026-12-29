// Write-ups. Each one is a sheet of analyzer windows: text, 3D models, plots, photos and video, read against a sweep of the project's own trace.
// The words are in stories.js: every project marked full: true in projects.js needs a story there.
const storyOf = p => STORIES[p.key];

// --- the 3D window. Each one keeps its own canvas and moves into whichever write-up is open.
// A model file is { s: units per mm, parts: [{ g: group, v: vertices, i: triangles, e: true CAD edges }] }, y up. A part can have its own color for Solid (c). A part built in several colors is there twice: whole for the other views (solid: 0), and in pieces for Solid (solid: 1).
// spread slides groups apart along one axis (Explode). move turns groups about real joints: joints lists them from the base out, pose(t) gives their angles.
const modelWindow = () => {
  let el, v, ink, scene, root, items = [], cfg = { marks: [] }, src, wires, vec, mode = 'lines', out = 0, goal = 0, spin = false, going = false, mt = 0, hot = -1, last = 0, seen = true, onstate = () => {};
  function make() { // the window itself, before three.js has arrived
    el = document.createElement('div'); el.className = 'win model'; el.innerHTML = `<span class="st"></span><span class="mrow"></span><span class="rd3"></span><span class="pl"><svg class="grat" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="g" d="${Array.from({ length: 9 }, (_, i) => `M0 ${(i + 1) * 10}H100M${(i + 1) * 10} 0V100`).join('')}"/></svg><span class="cv"><canvas tabindex="0"></canvas></span><span class="ms"></span><span class="wait">Loading the model</span></span><span class="sx"></span>`; el.viewer = api;
    new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }).observe(el);
  }
  function camera() { vec = new THREE.Vector3();
    v = makeView(el.querySelector('canvas'), draw); v.cam.near = -4000; v.cam.far = 4000; scene = new THREE.Scene();
    el.querySelector('canvas').addEventListener('keydown', e => { const d = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key]; if (d) { e.preventDefault(); v.az += d[0]; v.el = Math.max(-1.5, Math.min(1.5, v.el + d[1])); v.ask(); } });
    v.onsize = () => ink && ink.size(v);
  }
  const home = () => cfg.view || { az: -.86, el: .3 };
  function clear() { if (root) { scene.remove(root); root.traverse(o => { o.geometry?.dispose(); o.isMesh && o.material.dispose(); }); ink.rt.dispose(); wires?.dispose(); } root = ink = wires = null; items = []; hull = []; }
  async function load(f, color) { if (src === f.src) return; src = f.src; clear(); v.renderer.setClearColor(0, 0); v.renderer.clear(); Object.assign(v, home(), { zoom: 1 }); mode = f.mode || 'lines'; spin = false; going = !!f.move?.auto && !REDUCED.matches; mt = f.move?.from || 0; out = goal = f.open ? 1 : 0;
    const wait = el.querySelector('.wait'); wait.hidden = false; const d = await (await fetch(asset(f.src))).json(); if (src !== f.src) return; const k = 1 / d.s; wires = new THREE.LineBasicMaterial({ color, transparent: true, opacity: f.xray || .42, depthTest: false });
    root = new THREE.Group(); items = d.parts.sort((a, b) => a.g < b.g ? -1 : a.g > b.g ? 1 : 0).map(r => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(r.v.map(x => x * k)), 3)); g.setIndex(r.i); const mesh = new THREE.Mesh(crease(g, 26)), pts = [];
      for (const e of r.e) for (let i = 0; i + 5 < e.length; i += 3) pts.push(e[i] * k, e[i + 1] * k, e[i + 2] * k, e[i + 3] * k, e[i + 4] * k, e[i + 5] * k);
      const w = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts), 3)), wires); w.visible = false; const h = new THREE.Group(); h.matrixAutoUpdate = false; h.add(mesh, w); root.add(h); return { n: r.g, c: r.c, solid: r.solid, h, mesh, w }; });
    new THREE.Box3().setFromObject(root).getCenter(v.target); outline(); v.before = frame; fit = 0;
    ink = makeInk(root, { line: color, fill: 0x000000, mark: new THREE.Color(color).multiplyScalar(.42).getHex(), tint: items.map(i => i.c), light: f.light }); scene.add(root); ink.size(v); wait.hidden = true; marks(); sync(); v.ask(); }
  // joints: every group's matrix is the product of the joints that carry it
  function pose(t) { const M = {}, a = cfg.move.pose(t); cfg.move.joints.forEach((j, i) => { const p = new THREE.Vector3(...j.at), J = new THREE.Matrix4().makeTranslation(p.x, p.y, p.z).multiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(...j.dir).normalize(), a[i])).multiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)); for (const g of j.on) M[g] = M[g] ? M[g].clone().multiply(J) : J; }); return M; }
  // Fit. The model fills its window up to a fixed margin in pixels, at any window size. As you turn it the view backs off at once when
  // it has to, so no edge can be cut, and eases back in as soon as there's room again. A jointed model is fitted to its whole motion.
  let hull = [], fit = 0, box = '', mid = 0;
  function outline() { const ax = cfg.axis || 0, steps = cfg.move ? Array.from({ length: 24 }, (_, i) => pose(i / 24 * cfg.move.period)) : [null], by = {};
    for (const M of steps) for (const it of items) { const p = it.mesh.geometry.attributes.position, m = M?.[it.n], H = by[it.n] ||= { n: it.n, seen: new Set(), o: [], a: 1e9, b: -1e9 };
      for (let i = 0; i < p.count; i += M ? 5 : 1) { vec.set(p.getX(i), p.getY(i), p.getZ(i)); if (m) vec.applyMatrix4(m); const q = [vec.x, vec.y, vec.z], key = q.map(x => Math.round(x / (M ? 9 : 4))).join(); H.a = Math.min(H.a, q[ax]); H.b = Math.max(H.b, q[ax]); if (!H.seen.has(key)) { H.seen.add(key); H.o.push(q); } } }
    hull = Object.values(by); }
  const EDGE = { x: 24, top: 34, bottom: 24 }, off = h => (cfg.spread?.[h.n] || 0) * out;
  function need() { const t = v.target, ax = cfg.axis || 0; let a = 1e9, b = -1e9, X0 = 1e9, X1 = -1e9, hi = -1e9, lo = 1e9; if (cfg.spread) { for (const h of hull) { a = Math.min(a, h.a + off(h)); b = Math.max(b, h.b + off(h)); } t.setComponent(ax, (a + b) / 2); }
    const sa = Math.sin(v.az), ca = Math.cos(v.az), se = Math.sin(v.el), ce = Math.cos(v.el), D = [0, 0, 0];
    for (const h of hull) { D[ax] = off(h); for (const q of h.o) { const x = q[0] + D[0] - t.x, y = q[1] + D[1] - t.y, z = q[2] + D[2] - t.z, r = x * ca - z * sa, u = y * ce - (x * sa + z * ca) * se; if (r < X0) X0 = r; if (r > X1) X1 = r; if (u > hi) hi = u; if (u < lo) lo = u; } }
    mid = (hi + lo) / 2; side = (X0 + X1) / 2;
    return Math.max((X1 - X0) / Math.max(80, v.w - 2 * EDGE.x), (hi - lo) / Math.max(80, v.h - EDGE.top - EDGE.bottom)); } // millimetres per pixel
  let side = 0;
  function frame() { const n = need(), b = v.w + 'x' + v.h; fit = b === box ? Math.max(fit, n) : n; box = b; v.span = [fit * v.w, fit * v.h]; v.oy = ((EDGE.bottom - EDGE.top) / 2 - mid / fit * v.zoom) / v.h; v.ox = -side / fit * v.zoom / v.w; }
  function draw() { if (!ink) return; const xr = mode === 'xray', ax = cfg.axis || 0, M = cfg.move ? pose(mt) : null;
    for (const it of items) { if (M) { M[it.n] ? it.h.matrix.copy(M[it.n]) : it.h.matrix.identity(); } else { it.h.matrix.identity(); it.h.matrix.elements[12 + ax] = (cfg.spread?.[it.n] || 0) * out; } it.h.matrixWorldNeedsUpdate = true; it.mesh.visible = !xr && (it.solid === undefined || !!it.solid === (mode === 'solid')); it.w.visible = xr; } root.updateMatrixWorld(true);
    if (xr) { v.renderer.setRenderTarget(null); v.renderer.setClearColor(0, 0); v.renderer.render(scene, v.cam); } else { const h = hot >= 0 ? items.filter(i => i.n === cfg.marks[hot].part).map(i => i.mesh.userData.id) : [-1]; ink.hi.set(Math.min(...h), Math.max(...h)); ink.shade = mode === 'solid' ? 1 : 0; ink.draw(v, scene, [{ cam: v.cam }]); }
    [...el.querySelector('.ms').children].forEach((m, i) => { const k = cfg.marks[i], g = items.find(q => q.n === k.part), [x, y] = v.project(vec.set(...k.at).applyMatrix4(g.h.matrix)); m.style.transform = `translate(${x}px,${y}px)`; });
    const per = (v.cam.right - v.cam.left) / 10; el.querySelector('.st').innerHTML = `<b>Tr 1</b> Model ${{ lines: 'Lines', xray: 'X-ray', solid: 'Solid' }[mode]} ${per.toFixed(1)}mm/`; const a = ((v.az * 180 / Math.PI + 180) % 360 + 360) % 360 - 180; el.querySelector('.sx').innerHTML = `<i>1</i>&gt;Az ${a.toFixed(1)}\u00b0 &nbsp; El ${(v.el * 180 / Math.PI).toFixed(1)}\u00b0<span>${cfg.cap}</span>`; }
  function buttons() { el.querySelector('.mrow').innerHTML = [['lines', 'Lines'], ['xray', 'X-ray'], ['solid', 'Solid'], cfg.spread && ['explode', 'Explode'], cfg.move && ['move', cfg.move.label]].filter(Boolean).map(([k, t]) => `<button data-model="${k}">${t}</button>`).join(''); el.querySelector('canvas').setAttribute('aria-label', `${cfg.alt || '3D model'}. Drag to rotate, or use the arrow keys.`); el.querySelector('.ms').innerHTML = el.querySelector('.rd3').innerHTML = el.querySelector('.st').innerHTML = el.querySelector('.sx').innerHTML = ''; }
  function marks() { el.querySelector('.ms').innerHTML = cfg.marks.map((m, i) => `<em><b>${i + 1}</b></em>`).join(''); el.querySelector('.rd3').innerHTML = cfg.marks.map((m, i) => `<button data-mark="${i}">${i + 1}: ${m.t}</button>`).join('');
    el.querySelectorAll('[data-mark]').forEach(b => { const on = x => () => { hot = x; el.querySelectorAll('.ms em').forEach((e, i) => e.classList.toggle('on', i === x)); v.ask(); }; b.onpointerenter = b.onfocus = on(+b.dataset.mark); b.onpointerleave = b.onblur = on(-1); }); }
  const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (seen) { if (ink && Math.abs(goal - out) > .001) { out += (goal - out) * (REDUCED.matches ? 1 : 1 - Math.exp(-dt * 6)); v.ask(); } if (ink && going) { mt = (mt + dt * (cfg.move.rate || 1)) % cfg.move.period; v.ask(); }
      if (spin) { v.az -= dt * .5; v.ask(); } else if (ink) { const n = need(); if (fit > n * 1.002) { fit += (n - fit) * (REDUCED.matches ? 1 : 1 - Math.exp(-dt * 4)); v.ask(); } } v.frame(now); } if (el.isConnected && alive) requestAnimationFrame(loop); else running = false; };
  let alive = false, running = false; const wake = () => { if (v && !running && alive && el?.isConnected) { running = true; last = performance.now(); requestAnimationFrame(loop); } };
  const sync = () => { el?.querySelectorAll('[data-model]').forEach(b => { const k = b.dataset.model; b.setAttribute('aria-pressed', k === mode || (k === 'explode' && goal > 0) || (k === 'move' && going)); }); onstate(); };
  const api = {
    get el() { return el; }, get cfg() { return cfg; }, get mode() { return mode; }, get out() { return goal > 0; }, get spin() { return spin; }, get going() { return going; }, set time(t) { mt = t; v && v.ask(); }, get time() { return mt; }, get ready() { return !!ink; },
    mount(slot, f, color, cb) { onstate = cb; if (!el) make(); const fresh = cfg !== f; cfg = f; hot = -1; el.style.setProperty('--c', color); if (fresh) buttons(); slot.replaceWith(el); alive = true; sync(); needThree().then(() => { if (!v) camera(); v.size(); wake(); return load(f, color); }).catch(e => { console.error(e); src = null; const w = el.querySelector('.wait'); w.hidden = false; w.textContent = 'The model didn\u2019t load. Reload the page to try again, or check that WebGL is turned on.'; }); },
    // The window's height is what's left of the screen under the sweep once the section's text has had its share. On a short, wide
    // screen that leaves too little, so the text moves beside the model and the window takes the full height.
    fitTo(room) { if (!el?.isConnected) return; const s = el.parentElement, tx = s.querySelector('.tx'); s.classList.remove('side'); const w = s.clientWidth, left = room - tx.offsetHeight - 10, side = w > 860 && left < 340; s.classList.toggle('side', side);
      const H = Math.round(side ? Math.max(room - 8, 240) : Math.min(room - 8, w * 1.25, Math.max(w < 560 ? 430 : 340, left))); if (H > 0 && el.style.height !== H + 'px') el.style.height = H + 'px'; },
    get view() { return v; }, get edges() { return hull.length ? this.measure() : null; },
    measure() { v.before(); v.place(); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const h of hull) for (const [x, y, z] of h.o) { const p = vec.set(x, y, z), ax = cfg.axis || 0; p.setComponent(ax, p.getComponent(ax) + off(h)); const [X, Y] = v.project(p); a = Math.min(a, X); b = Math.max(b, X); c = Math.min(c, Y); d = Math.max(d, Y); } return { left: Math.round(a), right: Math.round(v.w - b), top: Math.round(c), bottom: Math.round(v.h - d), w: Math.round(v.w), h: Math.round(v.h) }; },
    run(on) { alive = on; if (on) wake(); },
    act(a) { if (a === 'explode') goal = goal ? 0 : 1; else if (a === 'move') going = !going; else if (a === 'spin') spin = !spin; else if (a === 'reset') { goal = cfg.open ? 1 : 0; spin = false; v && v.to({ ...home(), zoom: 1 }, 600); } else mode = a; v && v.ask(); sync(); },
  };
  return api;
};
// All the 3D windows of one version of the site. A write-up can hold more than one model; the keys act on the one you're looking at.
const modelRack = () => { const V = []; let n = 0, cur = 0; const now = () => V[cur] || V[0];
  return { get list() { return V.slice(0, n); }, get cfg() { return now()?.cfg; }, get mode() { return now()?.mode; }, get out() { return now()?.out; }, get spin() { return now()?.spin; }, get going() { return now()?.going; }, get view() { return now()?.view; }, get edges() { return now()?.edges; },
    mountIn(host, parts, color, cb = () => {}) { const f = parts.filter(x => x.fig?.type === 'model' && x.fig.src).map(x => x.fig); V.slice(f.length).forEach(m => m.run(false)); n = f.length; cur = 0; [...host.querySelectorAll('.slot')].forEach((s, i) => (V[i] ||= modelWindow()).mount(s, f[i], color, cb)); },
    look(section) { const i = V.findIndex((m, k) => k < n && section?.contains(m.el)); if (i >= 0 && i !== cur) { cur = i; return true; } }, fitTo(room) { this.list.forEach(m => m.fitTo(room)); }, run(on) { V.forEach((m, i) => m.run(on && i < n)); },
    act(a, from) { const i = from ? V.findIndex(m => m.el?.contains(from)) : -1; if (i >= 0) cur = i; now()?.act(a); } }; };
const MODEL = modelRack();

// --- the sheet
const PLOTGRID = Array.from({ length: 9 }, (_, i) => `M0 ${(i + 1) * 10}H100M${(i + 1) * 10} 0V100`).join('');
const at = (g, x) => { if (typeof g === 'function') return g(x); const [a, b, ys] = g, k = Math.max(0, Math.min(ys.length - 1, (x - a) / (b - a) * (ys.length - 1))), i = Math.min(ys.length - 2, Math.floor(k)); return ys[i] + (ys[i + 1] - ys[i]) * (k - i); }; // a curve is a function, or [first x, last x, evenly spaced values]
// Figures: photo, pair (two pictures, one above the other), video, plot, model. One with no src is a labelled gap waiting for its file.
function figure(f, color) {
  if (!f) return '';
  if (f.type === 'model' && f.src) return '<div class="slot"></div>';
  const img = (x, lazy = 1) => `<img src="${asset(x.src)}" alt="${(x.alt || x.cap).replace(/"/g, '&quot;')}"${lazy ? ' loading="lazy"' : ''}>`;
  if (f.type === 'plot') { const [a, b] = f.x, [lo, hi] = f.y, N = Math.max(240, ...f.traces.map(t => Array.isArray(t[1]) ? t[1][2].length - 1 : 0)), dp = f.dp ?? 1, xs = Array.from({ length: N + 1 }, (_, i) => a + (b - a) * i / N), cols = f.traces.map((t, i) => t[2] || [color, '#ffffff', '#9a9ca3', '#ffb347'][i]), y = v => (hi - v) / (hi - lo) * 100, d = g => 'M' + xs.map((x, i) => (i / N * 100).toFixed(2) + ' ' + Math.max(-1, Math.min(101, y(at(g, x)))).toFixed(2)).join('L');
    const step = f.step || (hi - lo) / 5, ticks = Array.from({ length: Math.floor(hi / step) - Math.ceil(lo / step) + 1 }, (_, i) => (Math.floor(hi / step) - i) * step); // two grid lines apart, so every label sits on a line
    const n = f.mark?.[0] || 0, g = f.traces[n][1], mx = f.mark ? f.mark[1] : xs.reduce((m, x) => at(g, x) > at(g, m) ? x : m, a), my = at(g, mx);
    return `<div class="win big fig"><span class="ls">${f.traces.map(([t], i) => `<span style="color:${cols[i]}"><b style="background:${cols[i]}">Tr ${i + 1}</b> ${t}</span>`).join('')}</span>${f.mark === false ? '' : `<span class="rd" style="color:${cols[n]}">&gt; 1: &nbsp;${mx.toFixed(f.xdp ?? 1)} ${f.xu} &nbsp; ${my.toFixed(dp)} ${f.yu}</span>`}<span class="pl"><span class="yl">${ticks.map(v => `<span style="top:${y(v)}%">${v.toFixed(f.ydp ?? 0)}</span>`).join('')}</span><svg viewBox="0 0 100 100" preserveAspectRatio="none" ${f.alt ? `role="img" aria-label="${f.alt}"` : 'aria-hidden="true"'}><path class="g" d="${PLOTGRID}"/>${f.traces.map((_, i) => `<path class="t" stroke="${cols[i]}" d="${d(f.traces[i][1])}"/>`).reverse().join('')}</svg>${f.mark === false ? '' : `<em style="left:${(mx - a) / (b - a) * 100}%;top:${y(my)}%;color:${cols[n]}">1</em>`}</span><span class="sx"><i>1</i>&gt;Start ${a} ${a === 1 && f.xu1 || f.xu}<span>Stop ${b} ${f.xu}</span></span><span class="cap">${f.cap}</span></div>`; }
  if (f.type === 'pair') return `<figure class="win fig im two">${f.of.map(x => `<span>${img(x)}<figcaption class="cap">${x.cap}</figcaption></span>`).join('')}</figure>`;
  if (f.type === 'video' && f.src) return `<figure class="win fig im"><video controls playsinline muted loop preload="none" poster="${asset(f.poster)}" aria-label="${f.alt || f.cap}"><source src="${asset(f.src)}" type="video/mp4"></video><figcaption class="cap">${f.cap}</figcaption></figure>`;
  if (f.src) return `<figure class="win fig im">${img(f)}<figcaption class="cap">${f.cap}</figcaption></figure>`;
  return `<div class="win big fig ph"><span class="pl"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="g" d="${PLOTGRID}"/></svg><span class="lab">${f.type === 'video' ? '<svg class="play" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3l15 9-15 9z"/></svg>' : ''}<b>${f.label || f.cap}</b></span></span>${f.type === 'video' ? '<span class="sx"><i>1</i>&gt;Start 0:00<span class="scrub"></span>Stop</span>' : ''}${f.label ? `<span class="cap">${f.cap}</span>` : ''}</div>`;
}
// a paragraph that starts with "?" is a note about something still missing, shown in red
const para = t => t[0] === '?' ? `<p class="note">${t.slice(1).trim()}</p>` : `<p>${t}</p>`;
const sections = (s, color) => s.parts.map((x, i) => `<section class="win ws f-${x.fig?.wide ? 'wide' : x.fig?.type || 'none'}${x.one ? ' one' : x.p.length > 1 ? ' two' : ''}" data-n="${i}"><div class="tx"><h3><b style="color:${color}">${i + 1}</b>${x.h}</h3>${x.p.length ? x.p.map(para).join('') : '<p class="todo">To be written.</p>'}</div>${figure(x.fig, color)}</section>`).join('');
const writeSheet = (p, color, trace, after) => { const s = storyOf(p), next = FULL[(FULL.indexOf(p) + 1) % FULL.length];
  return `<div class="strip" style="--c:${color}"><div class="sw">${trace}<div class="lit">${trace}</div><i class="cur"></i><span class="sm"></span></div></div>
  <header class="win wh"><div><p class="kind">Write-up for trace ${p.no}${s.draft ? '. First draft.' : ''}</p><h2>${p.name}</h2><p class="org">${p.org}${dates(p) ? '<br>' + dates(p) : ''}</p><p class="lead">${s.lead || p.text}</p></div>${s.facts ? `<table>${s.facts.map(([a, b], i) => `<tr><th><b>${i + 1}</b>${a}</th><td>${b}</td></tr>`).join('')}</table>` : ''}</header>`
  + sections(s, color)
  + `<footer class="win wf"><div class="tx"><p class="kind">Next write-up</p><h2>${next.name}</h2><p>${next.text}</p><p class="go"><button class="solid" data-write="${next.key}">Read it</button><button data-k="${p.key}">Back to trace ${p.no}</button></p></div><div class="pl">${after(next)}</div></footer>`; };
