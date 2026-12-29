// 3D tools: smooth shading, a turntable camera, and an ink renderer that draws a solid model as a line drawing.
function crease(geo, deg = 32) {            // smooth across small angles, sharp across big ones
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = p.count, faces = [], map = new Map();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), cos = Math.cos(deg * Math.PI / 180);
  const id = i => p.getX(i).toFixed(3) + ',' + p.getY(i).toFixed(3) + ',' + p.getZ(i).toFixed(3);
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
    const f = b.clone().cross(c), area = f.length(); if (area > 0) f.divideScalar(area); f.area = area; faces.push(f);
    for (let j = 0; j < 3; j++) { const k = id(i + j); (map.get(k) || map.set(k, []).get(k)).push(f); }
  }
  const out = new Float32Array(n * 3), s = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const f = faces[Math.floor(i / 3)]; s.set(0, 0, 0);
    for (const o of map.get(id(i))) if (o.dot(f) > cos) s.addScaledVector(o, o.area);
    if (s.lengthSq() === 0) s.copy(f); s.normalize(); out.set([s.x, s.y, s.z], i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); g.deleteAttribute('uv'); return g;
}
// Turntable camera with drag, pinch and wheel, drawing only when something changed.
function makeView(canvas, draw) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -60, 60);
  const v = { renderer, cam, az: -Math.PI / 4, el: .6155, zoom: 1, target: new THREE.Vector3(), span: [9.2, 7], ox: 0, oy: 0, w: 1, h: 1, dirty: true, on: false, tween: null };
  v.ask = () => { v.dirty = true; };
  v.place = () => {
    const s = Math.max(v.span[0] / v.w, v.span[1] / v.h) / v.zoom, a = v.w * s / 2, b = v.h * s / 2;
    Object.assign(cam, { left: -a - v.ox * 2 * a, right: a - v.ox * 2 * a, top: b - v.oy * 2 * b, bottom: -b - v.oy * 2 * b }); cam.updateProjectionMatrix();
    cam.position.set(Math.sin(v.az) * Math.cos(v.el), Math.sin(v.el), Math.cos(v.az) * Math.cos(v.el)).multiplyScalar(20).add(v.target); cam.lookAt(v.target); cam.updateMatrixWorld();
  };
  v.size = () => { const r = canvas.parentElement.getBoundingClientRect(); if (!r.width) return; v.w = r.width; v.h = r.height; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(v.w, v.h, false); v.onsize && v.onsize(); v.ask(); };
  const sizer = new ResizeObserver(v.size); sizer.observe(canvas.parentElement);
  const pts = new Map(); let moved = 0, gap = 0;
  canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    const o = pts.get(e.pointerId); if (!o) { v.onhover && v.onhover(e); return; }
    const dx = e.clientX - o[0], dy = e.clientY - o[1]; moved += Math.abs(dx) + Math.abs(dy); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) v.zoom = Math.min(5, Math.max(.6, v.zoom * d / gap)); gap = d; }
    else { v.az -= dx * .008; v.el = Math.min(1.5, Math.max(-1.5, v.el + dy * .008)); } v.ask();
  });
  const up = e => { if (pts.delete(e.pointerId) && moved < 6 && e.type === 'pointerup') v.onpick && v.onpick(e); gap = 0; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { if (!e.ctrlKey && !v.wheel) return; e.preventDefault(); v.zoom = Math.min(5, Math.max(.6, v.zoom * Math.exp(-e.deltaY * .0012))); v.ask(); }, { passive: false });
  v.held = () => pts.size > 0;
  // animate a set of numbers toward new values
  v.to = (goal, ms = 700, step) => {
    const from = {}; for (const k in goal) from[k] = k === 't' ? v.target.clone() : k === 's' ? [...v.span] : v[k]; const t0 = performance.now(), dur = REDUCED.matches ? 1 : ms;
    v.tween = now => { const q = Math.min(1, (now - t0) / dur), e = q < .5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2;
      for (const k in goal) { if (k === 't') v.target.lerpVectors(from.t, goal.t, e); else if (k === 's') v.span = [from.s[0] + (goal.s[0] - from.s[0]) * e, from.s[1] + (goal.s[1] - from.s[1]) * e]; else v[k] = from[k] + (goal[k] - from[k]) * e; }
      step && step(e); v.ask(); if (q >= 1) v.tween = null; };
  };
  v.project = p => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * v.w, (1 - q.y) / 2 * v.h]; };
  v.frame = now => { if (v.tween) v.tween(now); if (v.dirty) { v.dirty = false; v.before && v.before(); v.place(); draw(v); } };
  const loop = now => { if (v.on) { v.frame(now); requestAnimationFrame(loop); } };
  v.run = on => { if (on && !v.on) { v.on = true; v.size(); requestAnimationFrame(loop); } else v.on = on; };
  return v;
}

// Ink: one pass stores normals and part ids, a second pass draws a line wherever they change.
function makeInk(root, { line = 0x121419, fill = 0xffffff, mark = 0xffe63d, tint, light = tint?.some(Boolean) ? [.28, .6] : [.12, .5] } = {}) { // light: how bright a surface is in Solid facing away from the lamp, and how much facing it adds
  let id = 0; root.traverse(o => { if (!o.isMesh) return; o.userData.id = ++id; const n = id;
    o.material = new THREE.ShaderMaterial({ uniforms: { id: { value: new THREE.Vector2(Math.floor(n / 256) / 255, (n % 256) / 255) } }, side: THREE.DoubleSide, blending: THREE.NoBlending,
      vertexShader: 'varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec2 id;varying vec3 n;void main(){vec3 m=normalize(n);if(m.z<0.)m=-m;gl_FragColor=vec4(m.xy*.5+.5,id);}' }); });
  // the color of each part in Solid: its own if the model has one, or else the color of the lines. '#rrggbbaa' is a clear part, which shows what is behind it.
  const pal = new Uint8Array(1024), pc = new THREE.Color(), clear = []; for (let i = 0; i < 256; i++) { const c = tint?.[i - 1] || line, a = c.length > 7 ? parseInt(c.slice(7), 16) : 255; pc.set(a < 255 ? c.slice(0, 7) : c); pal.set([pc.r * 255, pc.g * 255, pc.b * 255, a], i * 4); }
  if (tint) root.traverse(o => { if (o.isMesh && tint[o.userData.id - 1]?.length > 7) clear.push(o); }); const tex = new THREE.DataTexture(pal, 256, 1, THREE.RGBAFormat); tex.needsUpdate = true;
  const rt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, tn: { value: tex }, tt: { value: tint?.some(Boolean) ? 1 : 0 }, px: { value: new THREE.Vector2() }, k: { value: 1 }, hi: { value: new THREE.Vector2(-1, -1) }, lc: { value: new THREE.Color(line) }, fc: { value: new THREE.Color(fill) }, mc: { value: new THREE.Color(mark) }, sh: { value: 0 }, cl: { value: 0 }, li: { value: new THREE.Vector2(...light) } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D t,tn;uniform vec2 px,hi,li;uniform vec3 lc,fc,mc;uniform float k,sh,tt,cl;varying vec2 u;
      float I(vec4 c){return floor(c.b*255.+.5)*256.+floor(c.a*255.+.5);}vec3 N(vec4 c){vec2 q=c.rg*2.-1.;return vec3(q,sqrt(max(0.,1.-dot(q,q))));}
      float e(vec4 c,float i,vec2 p,vec2 d){vec4 a=texture2D(t,p+d*px*k);if(I(a)!=i)return 1.;if(i<.5)return 0.;return step(.13,1.-dot(N(a),N(c)));}
      float o(float i,vec2 p,vec2 d){float a=I(texture2D(t,p+d*px*k*2.));return (a<.5)!=(i<.5)?1.:0.;}
      void main(){vec4 s=vec4(0.);for(int j=0;j<4;j++){vec2 p=u+px*vec2(j<2?-.5:.5,j==0||j==2?-.5:.5);vec4 c=texture2D(t,p);float i=I(c);
        float g=max(max(e(c,i,p,vec2(1.,0.)),e(c,i,p,vec2(0.,1.))),max(e(c,i,p,vec2(-1.,0.)),e(c,i,p,vec2(0.,-1.))));
        g=max(g,max(max(o(i,p,vec2(1.,0.)),o(i,p,vec2(0.,1.))),max(o(i,p,vec2(-1.,0.)),o(i,p,vec2(0.,-1.)))));
        vec4 Q=texture2D(tn,vec2((min(i,255.)+.5)/256.,.5));vec3 T=Q.rgb,f=(i>hi.x-.5&&i<hi.y+.5)?mc:fc;f=mix(f,T*(li.x+li.y*max(0.,dot(N(c),vec3(-.37,.56,.74)))),sh*((i>hi.x-.5&&i<hi.y+.5)?.35:1.));float a=i>.5?1.:g*(1.-sh*tt);if(cl>.5)a=i>.5&&Q.a<.99?mix(Q.a,.8,g):0.;s+=vec4(mix(f,i>.5?mix(lc,T,sh):lc,g)*a,a);}gl_FragColor=s/4.;}` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), flat = new THREE.Scene(), fcam = new THREE.Camera(); quad.frustumCulled = false; flat.add(quad);
  return { rt, hi: mat.uniforms.hi.value, set shade(x) { mat.uniforms.sh.value = x; },
    size(v) { const d = v.renderer.getPixelRatio(), q = d > 1.5 ? 1.5 : 2, w = Math.round(v.w * d * q), h = Math.round(v.h * d * q); rt.setSize(w, h); mat.uniforms.px.value.set(1 / w, 1 / h); mat.uniforms.k.value = Math.max(1, d * q * .55); },
    // passes: a list of { cam, box } where box is [x, y, w, h] as fractions of the canvas, measured from the bottom left
    draw(v, scene, passes) { const see = mat.uniforms.sh.value && clear.length; if (see) clear.forEach(m => { m.visible = false; }); this.pass(v, scene, passes);
      if (see) { clear.forEach(m => { m.visible = true; }); mat.uniforms.cl.value = 1; mat.blending = THREE.CustomBlending; this.pass(v, scene, passes); mat.uniforms.cl.value = 0; mat.blending = THREE.NoBlending; } },
    pass(v, scene, passes) { const r = v.renderer; r.setRenderTarget(rt); r.setClearColor(0, 0); rt.scissorTest = false; r.clear(); r.autoClear = false;
      for (const p of passes) { const b = p.box || [0, 0, 1, 1], X = [b[0] * rt.width, b[1] * rt.height, b[2] * rt.width, b[3] * rt.height].map(Math.round); rt.viewport.set(...X); rt.scissor.set(...X); rt.scissorTest = true; r.setRenderTarget(rt); p.before && p.before(); r.render(scene, p.cam); }
      rt.scissorTest = false; rt.viewport.set(0, 0, rt.width, rt.height); r.setRenderTarget(null); r.autoClear = !mat.uniforms.cl.value; r.render(flat, fcam); r.autoClear = true; } };
}

// three.js is only needed for models, so it loads the first time one is opened
let threeJS; const needThree = () => window.THREE ? Promise.resolve() : threeJS ||= new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'; e.onload = ok; e.onerror = () => { threeJS = null; no(); }; document.head.append(e); });
