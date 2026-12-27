// The welcome screen, shown whenever someone opens the bare address. A link to a project or to either version goes straight there.
// Its words are in index.html so they show at once; the traces are drawn here, then sweep in from the left.
const HELLO = (() => {
  const el = document.querySelector('#hello'), box = el.querySelector('.hs'), root = document.documentElement, rest = document.querySelector('#analyzer'), T = FULL.filter(p => p.key !== 'ucha'), live = T.filter(p => CIRCUITS[p.key].live);
  const line = (p, t) => 'M' + truth(CIRCUITS[p.key], true, t).map((v, i) => (i / 5).toFixed(1) + ' ' + Math.max(-2, Math.min(102, (5 - dB(v)) / 50 * 100)).toFixed(2)).join('L');
  let on = false, t0 = 0, last = 0;
  const run = now => { if (!on) return; requestAnimationFrame(run); if (document.hidden || REDUCED.matches || now - last < 62) return; last = now; live.forEach(p => el.querySelector(`[data-q=${p.key}]`).setAttribute('d', line(p, 12 + (now - t0) / 1000))); };
  const sweep = () => { const r = rest.querySelector('.region'); [...r.children].forEach((e, i) => e.style.setProperty('--i', i)); r.classList.add('first'); setTimeout(() => r.classList.remove('first'), 2600); r.querySelector('button, [tabindex]')?.focus({ preventScroll: true }); };
  const enter = () => ROUTE.open('analyzer'); el.querySelector('button').addEventListener('click', enter); addEventListener('keydown', e => { if (on && e.key === 'Escape') enter(); });
  el.querySelector('a').href = ROUTE.href('site');
  return {
    open() { if (on) return; on = true; rest.inert = true; el.classList.remove('bye'); root.classList.add('hello'); box.classList.remove('go'); el.querySelector('.hl').innerHTML = T.map(p => `<path data-q="${p.key}" stroke="${hueOf(p)}" d="${line(p, 12)}"/>`).join(''); void box.offsetWidth; box.classList.add('go'); t0 = last = performance.now(); requestAnimationFrame(run); },
    // into the analyzer the screen fades and the traces draw in one by one; anywhere else it just goes
    close(now) { if (!on) return; on = false; rest.inert = false; if (now || REDUCED.matches) return root.classList.remove('hello'); el.classList.add('bye'); setTimeout(() => { if (on) return; root.classList.remove('hello'); el.classList.remove('bye'); }, 360); sweep(); } };
})();
