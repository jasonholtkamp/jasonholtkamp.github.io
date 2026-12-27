// The regular website: the same projects, laid out as ordinary pages built from the analyzer's windows, keys and traces.
function startPlain() {
  const root = document.querySelector('#plain'), $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const VIEWER = modelRack(); let homeY = 0, at = null, tagOn = '';
  const to = (x = '') => ROUTE.href('site' + (x && '/' + x)), link = p => to(p.slug), instrument = p => ROUTE.href('analyzer' + (p ? '/' + p.slug : '')), skills = p => Object.keys(p.tags).filter(k => p.tags[k] >= .5).sort((a, b) => p.tags[b] - p.tags[a]).map(k => TAGS[k]).join(', ');

  // traces. They hold still while you read; the big plot at the top runs live, and so does whichever project you point at.
  const rx = {}, known = {}; let clock = 2.4;
  const read = p => { const c = CIRCUITS[p.key], z = c.live ? truth(c, true, clock) : known[p.key] ||= truth(c); return (rx[p.key] ||= receiver()).sweep(z, { floor: c.na }).db(); };
  const draw = (v, top, db) => { let d = 'M'; for (let i = 0; i < PTS; i++) d += (i ? 'L' : '') + (i / 5).toFixed(1) + ' ' + Math.min(100.5, Math.max(-.5, (top - v[i]) / (10 * db) * 100)).toFixed(1); return d; };
  const own = p => { const c = CIRCUITS[p.key]; return draw(read(p), (c.ref ?? 1) * c.db, c.db); }, together = p => draw(read(p), 5, 5);
  const grid = '<path class="g" d="' + Array.from({ length: 9 }, (_, i) => `M0 ${(i + 1) * 10}H100M${(i + 1) * 10} 0V100`).join('') + '"/>', plot = inner => `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${grid}${inner}</svg>`;
  const one = p => plot(`<path class="t" data-own="${p.key}" stroke="${hueOf(p)}" d="${own(p)}"/>`), SHOWN = [...EVERY].sort((a, b) => a.full - b.full).filter(p => p.key !== 'ucha');
  const all = () => { const d = SHOWN.map(p => [p, together(p)]); return plot(d.map(([p, d]) => `<path class="t${p.full ? '' : ' m'}" data-all="${p.key}" stroke="${hueOf(p)}" d="${d}"/>`).join('') + d.map(([p, d]) => `<path class="hit" data-hit="${p.key}" d="${d}"/>`).join('')); };

  // parts
  const whole = t => t.replace(/\S+-\S+/g, m => `<span class="nb">${m}</span>`); // a title never breaks at a hyphen
  const org = p => `<p class="st" style="color:${hueOf(p)}"><b style="background:${hueOf(p)}">${p.org}</b> ${dates(p)}</p>`;
  const NAV = [...GROUPS.map(([id, t]) => [id, t.split(' ')[0]]), ['education', 'Education'], ['contact', 'Contact']];
  const head = p => { const here = p && GROUPS.find(g => g[2].includes(p.key))[0]; return `<header class="bar"><a class="brand" href="${to()}">${ABOUT.name}</a><span>${ABOUT.org}</span><nav aria-label="Main">${NAV.map(([id, t]) => `<a class="key" data-sec="${id}" href="${to(id)}"${id === here ? ' aria-current="true"' : ''}>${t}</a>`).join('')}</nav><a class="swap" href="${instrument(p)}">View as a network analyzer</a></header>`; };
  const reach = () => ABOUT.links.map(([n, u]) => u ? out(n, u, ' class="key"') : `<span class="key off">${n}<small>to be added</small></span>`).join('');
  const foot = p => `<footer class="foot">${p ? `<a href="${to()}">All projects</a><a href="${to('contact')}">Contact</a>` : `<a href="${to()}">Back to top</a>`}<a href="${instrument(p)}">${p ? 'See this project on the analyzer' : 'View as a network analyzer'}</a><span>${ABOUT.name}, ${ABOUT.org}</span></footer>`;
  const card = (p, wide) => `<article class="win pj${p.full ? '' : ' mem'}${wide ? ' wide' : ''}" data-key="${p.key}" id="p-${p.slug}">${org(p)}<h3>${p.full ? `<a href="${link(p)}">${whole(p.title)}</a>` : whole(p.title)}</h3><span class="pl">${one(p)}</span><p>${p.plain}</p><p class="sk2">${skills(p)}</p>${p.full ? `<a class="key" href="${link(p)}" aria-label="Read more about ${p.title}">Read more</a>` : ''}</article>`;

  const home = () => `${head()}<main><section class="hero"><div class="win hi"><h1>${ABOUT.name}</h1><p class="lead">${ABOUT.text}</p><div class="keys2">${reach()}</div></div><div class="win run"><p class="st"><b>${EVERY.length} projects</b></p><span class="pl">${all()}</span><p class="sx tell"></p></div></section>
    <div class="find" role="group" aria-label="Show projects by skill"><span>Filter by skill</span><div><button class="key" data-tag="" aria-pressed="true"><i></i>Any skill</button>${Object.entries(TAGS).map(([k, t]) => `<button class="key" data-tag="${k}" aria-pressed="false"><i></i>${t}</button>`).join('')}</div></div>
    ${GROUPS.map(([id, t, ks]) => { const ps = ks.map(byKey), long = ps.filter(p => p.full), short = ps.filter(p => !p.full), pair = n => n % 2 === 0 && n % 3 > 0, two = ps.length === 2; return `<section class="group" id="s-${id}"><h2>${t}</h2><div class="tiles">${long.map(p => card(p, two || pair(long.length))).join('')}${short.map(p => card(p, two || pair(short.length))).join('')}</div></section>`; }).join('')}
    <div class="ends"><section class="group" id="s-education"><h2>Education</h2><div class="win me"><ul>${ABOUT.points.map(t => `<li>${t}</li>`).join('')}</ul></div></section><section class="group" id="s-contact"><h2 class="inbar"><span>Contact</span>${reach()}</h2></section></div></main>${foot()}`;

  const page = p => { const s = storyOf(p), order = GROUPS.flatMap(g => g[2]).map(byKey).filter(q => q.full), n = order.indexOf(p), next = order[(n + 1) % order.length], prev = order[(n + order.length - 1) % order.length];
    return `${head(p)}<main class="pg"><header class="win top2"><div><a class="key back" href="${to()}">All projects</a>${org(p)}<h1>${whole(p.title)}</h1>${s.lead?.startsWith(p.plain.slice(0, -1)) ? `<p class="lead">${s.lead}</p>` : `<p class="lead">${p.plain}</p>${s.lead ? `<p class="more">${s.lead}</p>` : ''}`}${s.draft ? '<p class="todo">First draft, still being edited.</p>' : ''}</div><div><span class="pl">${one(p)}</span>${s.facts ? `<table>${s.facts.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</table>` : `<p class="sx">${p.name}</p>`}</div></header>
    ${s.parts.length > 2 ? `<div class="find" role="group" aria-label="Sections"><span>On this page</span><div>${s.parts.map((x, i) => `<button class="key" data-go="${i}">${x.h}</button>`).join('')}</div></div>` : ''}${sections(s, hueOf(p))}
    <nav class="nx" aria-label="More projects">${[['Previous', prev], ['Next', next]].map(([t, q]) => `<a class="win" href="${link(q)}"><span class="st" style="color:${hueOf(q)}"><b style="background:${hueOf(q)}">${t}</b> ${q.org}</span><strong>${whole(q.title)}</strong><span class="pl">${one(q)}</span></a>`).join('')}</nav></main>${foot(p)}`; };

  function filter(tag) { tagOn = tag; $$('[data-tag]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tag === tag)); $$('.pj').forEach(e => { e.hidden = !!tag && (byKey(e.dataset.key).tags[tag] || 0) < .5; }); $$('.tiles').forEach(t => { t.classList.toggle('some', !!tag); t.parentElement.hidden = ![...t.children].some(e => !e.hidden); }); spy(); }
  const tell = k => { const e = $('.tell'); if (e) e.textContent = k ? byKey(k).title : matchMedia('(hover: none)').matches ? 'Every trace represents a project. Tap one to learn more.' : 'Every trace represents a project. Click one for more information about it.'; $$('[data-all]').forEach(x => x.classList.toggle('dim', !!k && x.dataset.all !== k)); };
  root.addEventListener('click', e => { const b = e.target.closest('[data-tag],[data-model],[data-go],[data-hit]');
    if (b) { const d = b.dataset; return d.model ? VIEWER.act(d.model, b) : d.hit ? ROUTE.open('site/' + byKey(d.hit).slug) : d.go ? $$('.ws')[d.go].scrollIntoView({ block: 'start', behavior: REDUCED.matches ? 'auto' : 'smooth' }) : filter(d.tag); } });
  let near = null; const point = e => { const h = e.target.closest?.('[data-hit]'), c = e.target.closest?.('.pj,.nx .win,.top2'); tell(h?.dataset.hit); near = c ? c.querySelector('[data-own]') : null; };
  root.addEventListener('pointerover', point); root.addEventListener('focusin', point); root.addEventListener('pointerleave', () => { near = null; tell(); });

  // light up the key for the section on screen
  function spy() { if (at !== 'home') return; let on = ''; $$('.group').forEach(g => { if (!g.hidden && g.getBoundingClientRect().top < innerHeight * .35) on = g.id.slice(2); }); if (scrollY + innerHeight > document.documentElement.scrollHeight - 30) { const asked = ROUTE.path.split('/')[1], e = asked && $('#s-' + asked); on = e && e.getBoundingClientRect().top > 0 ? asked : 'education'; } $$('.bar .key').forEach(a => a.dataset.sec === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); } // at the foot of the page several sections are on screen, so the one asked for wins
  addEventListener('scroll', () => alive && spy(), { passive: true });

  let alive = false, last = 0;
  const loop = now => { if (!alive) return; requestAnimationFrame(loop); if (document.hidden || REDUCED.matches || now - last < 62) return; clock += Math.min(.1, (now - last) / 1000); last = now;
    const big = $('.run .pl'); if (big && big.getBoundingClientRect().bottom > 50) $$('[data-all]').forEach(e => { const d = together(byKey(e.dataset.all)); e.setAttribute('d', d); }); if (near?.isConnected) near.setAttribute('d', own(byKey(near.dataset.own))); };

  // The live site's pages arrive with their words already in them, but with empty traces to keep them small. These are drawn here.
  const fill = () => { $$('[data-own]').forEach(e => e.setAttribute('d', own(byKey(e.dataset.own)))); $$('[data-all]').forEach(e => { const d = together(byKey(e.dataset.all)); e.setAttribute('d', d); $(`[data-hit="${e.dataset.all}"]`).setAttribute('d', d); }); };
  function show(what, again) { if (what === 'about') what = 'education';
    const p = EVERY.find(q => q.slug === what), full = p?.full, was = at, key = full ? p.key : 'home'; if (was === 'home' && !again) homeY = scrollY;
    if (key !== was) { VIEWER.run(false); if (root.dataset.at === key) fill(); else root.innerHTML = full ? page(p) : home(); delete root.dataset.at; at = key; near = null; if (full) VIEWER.mountIn(root, storyOf(p).parts, hueOf(p)); else { tell(); if (tagOn) filter(tagOn); } }
    document.title = (full ? p.title : 'Projects') + ', ' + ABOUT.name;
    const spot = full ? null : p ? $('#p-' + p.slug) : what && $('#s-' + what), calm = REDUCED.matches || key !== was ? 'auto' : 'smooth';
    if (spot) { if (spot.hidden || spot.closest('[hidden]')) filter(''); spot.scrollIntoView({ block: 'start', behavior: calm }); } else if (was || again) scrollTo({ top: full || again || was === 'home' ? 0 : homeY, behavior: full ? 'auto' : calm });
    if (was && key !== was) { const h = $('h1'); h.tabIndex = -1; h.focus({ preventScroll: true }); } spy(); }
  return { show(parts, again) { show(parts[0], again); }, html: what => { const p = EVERY.find(q => q.full && q.slug === what); return p ? page(p) : home(); }, run(on) { VIEWER.run(on && at !== 'home'); if (on && !alive) { alive = true; last = performance.now(); requestAnimationFrame(loop); } else alive = on; } };
}
