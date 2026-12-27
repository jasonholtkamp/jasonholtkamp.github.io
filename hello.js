// The opening screen. A visitor sees it once, and only at the front door: a link to a project goes straight there. /#welcome shows it again.
// Its words are in index.html so they show at once; the traces are drawn here, then sweep in from the left.
const HELLO = (() => {
  const el = document.querySelector('#hello'), box = el.querySelector('.hs'), root = document.documentElement, rest = document.querySelector('#analyzer'), T = FULL.filter(p => p.key !== 'ucha'), live = T.filter(p => CIRCUITS[p.key].live);
  const line = (p, t) => 'M' + truth(CIRCUITS[p.key], true, t).map((v, i) => (i / 5).toFixed(1) + ' ' + Math.max(-2, Math.min(102, (5 - dB(v)) / 50 * 100)).toFixed(2)).join('L');
  let on = false, enter, leave, t0 = 0, last = 0;
  const run = now => { if (!on) return; requestAnimationFrame(run); if (document.hidden || REDUCED.matches || now - last < 62) return; last = now; live.forEach(p => el.querySelector(`[data-q=${p.key}]`).setAttribute('d', line(p, 12 + (now - t0) / 1000))); };
  const sweep = () => { const r = document.querySelector('#analyzer .region'); [...r.children].forEach((e, i) => e.style.setProperty('--i', i)); r.classList.add('first'); setTimeout(() => r.classList.remove('first'), 2600); };
  const close = now => { if (!on) return; on = false; rest.inert = false; if (now || REDUCED.matches) { root.classList.remove('hello'); return; } el.classList.add('bye'); setTimeout(() => { if (!on) root.classList.remove('hello'); el.classList.remove('bye'); }, 360); };
  const go = () => { enter(); close(); sweep(); document.querySelector('#analyzer .region button, #analyzer .region [tabindex]')?.focus({ preventScroll: true }); };
  el.querySelector('button').addEventListener('click', go); addEventListener('keydown', e => { if (on && e.key === 'Escape') go(); });
  el.querySelector('a').addEventListener('click', () => { leave(); try { history.replaceState({ welcome: 1 }, ''); } catch {} }); // so Back returns here
  el.querySelector('a').href = ROUTE.href('site');
  return { open(a, b) { enter = a; leave = b; if (on) return; on = true; rest.inert = true; root.classList.add('hello'); box.classList.remove('go'); el.querySelector('.hl').innerHTML = T.map(p => `<path data-q="${p.key}" stroke="${hueOf(p)}" d="${line(p, 12)}"/>`).join(''); void box.offsetWidth; box.classList.add('go'); t0 = last = performance.now(); requestAnimationFrame(run); }, close };
})();
