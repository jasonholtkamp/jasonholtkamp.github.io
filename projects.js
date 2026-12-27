// One list of projects, in the order the analyzer shows them. Both versions of the site read from it, so nothing is written twice.
// full: true = has its own write-up in stories.js; false = short note only.
// tags are the skills a project used, 0 to 1. At .5 and up the site lists the skill with the project; below that it only shapes crosstalk and related projects.
const m = (y, mo) => y * 12 + (mo - 1), NOW = m(2026, 12);
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], fmt = i => MONTHS[i % 12] + ' ' + Math.floor(i / 12);
const TAGS = { rf: 'RF and microwave', em: 'EM simulation', pcb: 'Circuit boards', opt: 'Optics', test: 'Test and measurement', ctl: 'Controls and robotics', mech: 'Mechanical design', lead: 'Leadership' };

const PROJECTS = [
  { key: 'drone', name: 'Drone laser communications', short: 'Drone FSO comms', org: 'Independent', from: m(2026, 10), to: NOW, when: 'In progress', full: true, tags: { opt: 1, pcb: 1, ctl: .9, mech: .5, rf: .5 },
    text: 'An FSO communication platform that steers its own beam, creating a jamming-resistant, high-bitrate link between drones.' },
  { key: 'hrl', name: 'Cryogenic RF interconnects', short: 'HRL cryogenic RF', org: 'HRL Laboratories', from: m(2025, 6), to: m(2026, 4), full: true, tags: { rf: 1, em: 1, test: 1, pcb: .6 },
    text: 'Simulation and test of high-frequency substrates used as interconnects at cryogenic temperatures for quantum applications.' },
  { key: 'statorEM', name: 'PCB stator, electromagnetics', short: 'PCB stator, EM', org: 'MAE capstone project, UC San Diego', from: m(2024, 9), to: m(2025, 3), full: true, tags: { em: 1, pcb: 1, lead: .7, mech: .3 },
    text: 'Simulation and design work for a drone-mounted, axial-flux generator whose windings are printed on a circuit board, with a goal output of 2 kW of 24 V, three-phase power.' },
  { key: 'statorMech', name: 'PCB stator, mechanical', short: 'PCB stator, mechanical', org: 'MAE capstone project, UC San Diego', from: m(2024, 9), to: m(2025, 3), full: true, tags: { mech: 1, test: 1, lead: .7, pcb: .4 },
    text: 'A machined testbench for the same project, designed to verify the results of thermal simulations.' },
  { key: 'lumitron', name: 'Lumitron lasers and RF', short: 'Lumitron lasers and RF', org: 'Lumitron Technologies', from: m(2022, 2), to: m(2023, 9), when: 'Two internships, 2022 and 2023', full: true, tags: { opt: .9, ctl: .6, rf: .6, mech: .5, test: .5, lead: .4 },
    text: 'Two internships at a laser and electron-beam X-ray company, covering laser alignment, safety hardware, and RF part processing.' },
  { key: 'sweeper', name: '“Can’t Help Myself” arm', short: 'Sweeping arm', org: 'MAE C263A project, UCLA', from: m(2026, 10), to: m(2026, 12), when: 'Fall 2026', full: true, tags: { ctl: 1, mech: .8 },
    text: 'ASRA, a four-joint desktop arm that drags a squeegee toward itself again and again, after the artwork by Sun Yuan and Peng Yu.' },
  { key: 'mae3', name: 'MAE 3 robot arm', short: 'MAE 3 robot arm', org: 'UC San Diego', from: m(2023, 1), to: m(2023, 3), when: 'Winter 2023', full: true, tags: { mech: 1, ctl: .5 },
    text: 'Mecha-Bicep, a two-segment competition robot with a clawed gripper. I spent most of my time on the gripper.' },
  { key: 'lens', name: 'M12 lens test rigs', short: 'M12 lens test rigs', org: 'Commonlands Optics', from: m(2024, 6), to: m(2025, 6), full: true, tags: { opt: 1, test: 1, mech: .8, ctl: .5 },
    text: 'Test rigs and procedures for small camera lenses, covering stray light, temperature limits, and routine checks on hundreds of samples.' },
  { key: 'lab', name: 'Lab electronics repair', short: 'Lab electronics', org: 'Independent', from: m(2022, 2), to: NOW, when: 'Since Feb 2022', full: true, tags: { test: 1, rf: .7, opt: .5, pcb: .5 },
    text: 'High-end laboratory equipment, acquired from universities and surplus auctions, salvaged and put to use.' },
  { key: 'ucha', name: 'UCHA Board of Directors', short: 'UCHA Board', org: 'University Cooperative Housing Association', from: m(2026, 9), to: m(2026, 12), full: true, tags: { lead: 1 },
    text: 'Helped run a student housing cooperative with 400 members and 20 permanent employees.' },
  { key: 'surge', name: 'Custom furniture and cabinetry design', short: 'Furniture design', org: 'Surge Custom Woodworks', from: m(2026, 7), to: m(2026, 9), full: true, tags: { mech: 1 },
    text: 'Designed furniture and cabinets for people’s homes: measured the house, worked out a style with each customer, and created the models the shop used to cut and assemble everything in-house.' },
  { key: 'av', name: 'Live sound and lighting', short: 'Live sound', org: 'UC San Diego', from: m(2023, 4), to: m(2025, 6), full: false, tags: { test: .5, lead: .3 },
    text: 'Mixed sound and light for events up to 14 hours long, and repaired the mixers and speakers behind them.' },
  { key: 'photonics', name: 'Integrated photonics lab', short: 'Integrated photonics', org: 'UC San Diego', from: m(2024, 9), to: m(2025, 3), full: false, tags: { opt: .9, test: .8 },
    text: 'Built a measurement workflow for thin films on semiconductor devices, and helped test lithium niobate waveguide chips.' },
  { key: 'cart', name: 'EV accumulator cart', short: 'EV battery cart', org: 'Triton Racing, Formula SAE', from: m(2023, 2), to: m(2024, 6), full: false, tags: { mech: .9, lead: .7 },
    text: 'Led the design of an affordable hydraulic cart that carries a 50 lb race car battery pack and holds it safely while it charges.' },
  { key: 'tuas', name: 'Composite UAV wings', short: 'Composite wings', org: 'Triton Unmanned Aerial Systems', from: m(2023, 1), to: m(2023, 6), full: false, tags: { mech: .7 },
    text: 'Cut foam molds and laid up composite parts, from ailerons to six-foot wings.' },
  { key: 'c6', name: 'C6 Systems design work', short: 'C6 Systems', org: 'C6 Systems, consulting', from: m(2023, 11), to: m(2024, 11), full: false, tags: { mech: .9, ctl: .4, lead: .4 },
    text: 'A year of electromechanical product design for consulting clients, including a motorized, waterproof stand for an ophthalmic microscope that carries a 50 lb microscope head and the weight of a person’s head.' },
];
// Projects that only the regular website lists. The analyzer has 16 ports and these don't get one.
const SITE_ONLY = [
  { key: 'clock', name: 'Clock tower restoration', short: 'Clock tower', org: 'Triton Restoration Initiative', from: m(2023, 6), to: m(2024, 6), full: false, tags: { lead: 1, mech: .5 },
    text: 'Led five engineering students replacing faulty parts in the Jacobs Hall clock tower, and coordinated funding and personnel with multiple university departments.' },
], EVERY = [...PROJECTS, ...SITE_ONLY];
// The regular website's words: a title and one or two sentences that need no engineering background.
const PLAIN = {
  statorEM: ['Drone-mounted PCB-stator generator', 'Simulation and design work for a drone-mounted, axial-flux generator whose windings are printed on a circuit board, with a goal output of 2 kW of 24 V, three-phase power.'],
  statorMech: ['Thermal testing of a drone-mounted PCB-stator generator', 'A machined testbench for the PCB stator project, designed to verify the results of thermal simulations.'],
  lens: ['Automated M12 lens testing', 'Test rigs and procedures for small camera lenses, covering stray light, temperature limits, and routine checks on hundreds of samples.'],
  lumitron: ['Lasers, RF, X-rays, and particle accelerators', 'Two internships at a company that makes X-rays with lasers and electron beams. I worked on keeping laser beams on target, keeping people safe around them, and preparing high-power accelerator parts.'],
  hrl: ['Cryogenic RF interconnects for quantum hardware', 'Simulation and test of high-frequency substrates used as interconnects at cryogenic temperatures for quantum applications.'],
  sweeper: ['“Can’t Help Myself”-inspired robotic arm', 'ASRA, a four-joint desktop arm built in two weeks that drags a squeegee toward itself again and again, after the artwork by Sun Yuan and Peng Yu.'],
  mae3: ['Robot arm for a design competition', 'A robot arm with a clawed gripper, built by a team of three for an undergraduate design competition.'],
  drone: ['Laser communications for drone swarms', 'An FSO communication platform that steers its own beam, creating a jamming-resistant, high-bitrate link between drones.'],
  lab: ['Lab electronics repair', 'High-end laboratory equipment, acquired from universities and surplus auctions, salvaged and put to use.'],
  ucha: ['Board member, student housing co-op', 'Helped run a student housing cooperative with 400 members and 20 permanent employees.'],
  surge: ['Custom furniture and cabinetry design', 'Designed furniture and cabinets for people’s homes: measured the house, worked out a style with each customer, and created the models the shop used to cut and assemble everything in-house.'],
  photonics: ['Integrated photonics lab', 'Built a measurement workflow for thin films on semiconductor devices, and helped test lithium niobate waveguide chips.'],
  clock: ['Restoring a campus clock tower', 'Led five engineering students replacing faulty parts in the Jacobs Hall clock tower, and coordinated funding and personnel with multiple university departments.'],
  av: ['Sound and lighting for live events', 'Mixed sound and light for events up to 14 hours long, and repaired the mixers and speakers behind them.'],
  cart: ['Battery cart for an electric race car', 'Led the design of an affordable hydraulic cart that carries a 50 lb race car battery pack and holds it safely while it charges.'],
  tuas: ['Wings for an unmanned aircraft', 'Cut foam molds and laid up composite parts, from small control surfaces to six-foot wings.'],
  c6: ['Product design for C6 Systems', 'A year of electromechanical product design for consulting clients, including a motorized, waterproof stand for an ophthalmic microscope that carries a 50 lb microscope head and the weight of a person’s head.'],
};
const GROUPS = [['work', 'Work', ['hrl', 'lens', 'lumitron', 'surge', 'photonics', 'c6', 'av']], ['projects', 'Projects', ['drone', 'statorEM', 'statorMech', 'sweeper', 'mae3', 'lab', 'cart', 'tuas']], ['leadership', 'Leadership', ['ucha', 'clock']]];
const slug = s => s.toLowerCase().replace(/[\u2018\u2019\u201c\u201d']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
PROJECTS.forEach((p, i) => { p.no = i + 1; });
EVERY.forEach(p => { p.slug = slug(p.name); [p.title, p.plain] = PLAIN[p.key]; });
const FULL = PROJECTS.filter(p => p.full), NOTES = PROJECTS.filter(p => !p.full);
const ABOUT = { key: 'about', name: 'Jason Holtkamp', org: 'Mechanical & Electrical Engineer',
  text: 'I study the intersection of mechanical and electrical engineering: RF, optics, lasers, robotics, drones, and test equipment. I previously worked on the HRL Laboratories quantum program as an RF/EM research scientist. Now, I’m working toward dual master’s degrees at UCLA while developing a free-space optical communication system for drone swarms.',
  points: ['M.S. Mechanical Engineering and M.S. Electrical Engineering, UCLA, expected June 2028', 'B.S. Mechanical Engineering, UC San Diego, June 2025, cum laude'],
  links: [['LinkedIn', 'https://www.linkedin.com/in/jason-holtkamp/'], ['X / Twitter', 'https://x.com/JasonHoltkamp']] }; // an empty address shows as a placeholder
// trace colors: one for each full write-up, so a project keeps its color wherever it sits in the order; gray for the short notes
const HUE = { statorEM: '#ffff3c', statorMech: '#6cc4ff', lens: '#ff8ad8', lumitron: '#7dff7d', hrl: '#ffb347', sweeper: '#5ff5e6', mae3: '#ff8573', drone: '#c7a2ff', lab: '#c8f050', ucha: '#ffffff', surge: '#dba878' }, MEM = '#9a9ca3', hueOf = p => HUE[p.key] || MEM;
const byKey = k => EVERY.find(p => p.key === k) || ABOUT;
const dates = p => p.when || (p.from ? fmt(p.from) + ' to ' + fmt(p.to) : '');
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');

// how strongly two projects are related: one entry for each skill both used
const shared = (a, b) => Object.keys(TAGS).map(t => [t, (a.tags[t] || 0) * (b.tags[t] || 0)]).filter(s => s[1] >= .12).sort((x, y) => y[1] - x[1]);
const bond = (a, b) => { const s = shared(a, b); return s.length ? s[0][1] + s.slice(1).reduce((t, x) => t + x[1] * .3, 0) : 0; };
const related = (p, n = 4) => PROJECTS.filter(q => q !== p).map(q => [q, bond(p, q)]).filter(x => x[1] > .2).sort((x, y) => y[1] - x[1]).slice(0, n).map(x => x[0]);

const out = (n, u, c = '') => `<a${c} href="${u}" target="_blank" rel="me noopener">${n}</a>`; // a link that leaves the site
const contact = () => `<ul class="links">${ABOUT.links.map(([n, u]) => `<li>${u ? out(n, u) : `<span class="todo">${n}, to be added</span>`}</li>`).join('')}</ul>`;

// Addresses. Every view has one, so links can be shared and the Back button works.
// On the live site the page names its root folder (data-root) and the regular website has real addresses: /projects/ and /projects/<project>/.
// The analyzer's views come after a #: /#analyzer/<project>. In a copy served from anywhere else, the regular website uses # too: #site/<project>.
const ROOT = document.documentElement.dataset.root || '', asset = f => ROOT + f;
const ROUTE = {
  read(u) { let h = ''; try { h = decodeURIComponent(u.hash.slice(1)); } catch {} // an address as 'site/…', 'analyzer/…', '' for the front door, or null for anywhere else
    if (u.origin !== location.origin) return null; if (!ROOT) return u.pathname === location.pathname && /^(site|analyzer|welcome)\b|^$/.test(h) ? h : null;
    const m = u.pathname.match(/^\/projects(?:\/([a-z0-9-]+))?\/?(?:index\.html)?$/); return m ? 'site' + (m[1] ? '/' + m[1] : h ? '/' + h : '') : /^\/(index\.html)?$/.test(u.pathname) ? h : null; },
  get path() { return this.read(location) || ''; },
  href(path) { const [v, what] = path.split('/'); return !ROOT ? '#' + path : v !== 'site' ? '/#' + path : !what ? '/projects/' : EVERY.some(p => p.full && p.slug === what) ? `/projects/${what}/` : '/projects/#' + what; },
  push(path) { if (this.path !== path) try { history.pushState(null, '', this.href(path)); } catch { location.hash = '#' + path; } },
  set(path) { if (this.path || path !== 'analyzer') this.push(path); }, // the analyzer waits behind the welcome screen without claiming the bare address
  open(path) { const again = this.path === path; this.push(path); this.go(again); }, go() {} };
