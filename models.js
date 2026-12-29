// The 3D models: which file, where the labels go, and how each one comes apart or moves. Millimetres, y up.
// ASRA's kinematics, from the project report: a base that turns, then three parallel pitch joints. Angles are the report's DH angles in radians.
const ASRA = (() => {
  const d1 = 107.92, a1 = 37.4, a2 = 75, a3 = 80, G = 90, PI = Math.PI, CAP = 30 * PI / 180, UP = [0, PI / 2, 0, 0], REST = [0, .43224, .21838, -1.15821]; // the pose the meshes were saved in, from the digital twin's manifest
  // inverse kinematics with the blade pointing straight down: tip at radius r, height z above the table, base angle th
  function ik(r, z, th) { const u = r - a1, v = z + G - d1, c3 = (u * u + v * v - a2 * a2 - a3 * a3) / (2 * a2 * a3); if (Math.abs(c3) > 1) return null;
    const t3 = -Math.acos(c3), t2 = Math.atan2(v, u) - Math.atan2(a3 * Math.sin(t3), a2 + a3 * Math.cos(t3)); return [th, t2, t3, -PI / 2 - t2 - t3]; }
  const fk = ([t1, t2, t3, t4]) => ({ r: a1 + a2 * Math.cos(t2) + a3 * Math.cos(t2 + t3) + G * Math.cos(t2 + t3 + t4), z: d1 + a2 * Math.sin(t2) + a3 * Math.sin(t2 + t3) + G * Math.sin(t2 + t3 + t4), th: t1 });
  // The six strokes from the report's sweep, each a straight pull toward the base. The blade only touches the table while it is being pulled, and lifts clear before the base turns.
  // Every move is cosine eased and timed so the fastest joint just reaches 30 deg/s.
  let segs, total;
  function plan() { if (segs) return; segs = []; total = 0; let q = UP; const deg = PI / 180, OUT = 186.5, IN = 150, HOVER = 40, Z = 1;
    const add = (f, down) => { let w = 0, p = f(0); for (let i = 1; i <= 200; i++) { const n = f((1 - Math.cos(PI * i / 200)) / 2); w = Math.max(w, ...n.map((x, k) => Math.abs(x - p[k]) * 200)); p = n; } const T = w / CAP; segs.push({ f, T, t: total, down }); total += T; q = f(1); };
    const go = to => { const from = q; add(s => from.map((x, k) => x + (to[k] - x) * s)); }, path = (a, b, down) => add(s => ik(...a.map((x, k) => x + (b[k] - x) * s)), down);
    [0, 25, -25, -12, 35, -35].forEach(az => { const a = az * deg;
      go(ik(OUT, Z + HOVER, a)); path([OUT, Z + HOVER, a], [OUT, Z, a]); path([OUT, Z, a], [IN, Z, a], true); path([IN, Z, a], [IN, Z + HOVER, a]); }); go(UP); }
  const at = t => { plan(); const g = segs.findLast(x => x.t <= t) || segs[0]; return g.f((1 - Math.cos(PI * Math.min(1, (t - g.t) / g.T))) / 2); };
  // the same strokes on a loop, without the trips to and from the upright home pose
  const loop = { get period() { plan(); const a = segs[0].f(1), b = segs[segs.length - 2].f(1), w = Math.max(...a.map((x, k) => Math.abs(x - b[k]))) * PI / 2 / CAP; loop.a = a; loop.b = b; loop.w = w; loop.t0 = segs[0].T; loop.t1 = segs[segs.length - 1].t; return loop.t1 - loop.t0 + w; },
    at(t) { const P = loop.period, s = ((t % P) + P) % P, d = loop.t1 - loop.t0; return s < d ? at(loop.t0 + s) : loop.b.map((x, k) => x + (loop.a[k] - x) * (1 - Math.cos(PI * (s - d) / loop.w)) / 2); } };
  return { ik, fk, at, loop, REST, UP, get period() { plan(); return total; }, get segs() { plan(); return segs; }, servo: t => at(t).map((x, k) => (x - UP[k]) * 180 / PI) };
})();

// Models whose parts have the colors of the real hardware (set by assign_part_colors.py) are lit more brightly in Solid, so a yellow part stays yellow.
const REAL = [.52, .5];

const MODELS = {
  testbench: { type: 'model', src: 'media/testbench.json', cap: 'CAD model of the testbench.', alt: '3D model of the testbench: a motor turning two rotors either side of a circuit board', axis: 0, view: { az: .62, el: .34 }, light: REAL,
    spread: { 'Block A': -95, 'Bearing A': -60, 'Rotor A': -38, 'Stator board': 0, 'Rotor B': 38, 'Bearing B': 66, 'Block B': 92, Coupling: 112, 'Motor block': 134, Motor: 172 },
    marks: [{ part: 'Stator board', at: [115, 64, 48], t: 'Stator board' }, { part: 'Rotor A', at: [98, 60, 0], t: 'Rotor' }, { part: 'Block A', at: [12, 19, 30], t: 'Split bearing block' }, { part: 'Motor', at: [265, 29, 0], t: 'Brushless motor' }] },
  // The generator as it was simulated in Maxwell, in the colors it has there: red and blue are the two magnet directions, and each phase has its own coils.
  ssdr: { type: 'model', src: 'media/ssdr.json', cap: 'One model of the stator and rotors used in the Maxwell simulations.', alt: '3D model of a generator: twelve printed coils between two steel rings, each lined with sixteen magnets', axis: 0, mode: 'solid', open: true, view: { az: -.7, el: .13 },
    spread: { 'Rotor B': -165, 'Magnets B': -100, 'Magnets A': 100, 'Rotor A': 165 },
    marks: [{ part: 'Rotor B', at: [-12, 57, 48], t: 'Rotor' }, { part: 'Magnets B', at: [-6, 74, 0], t: 'Magnets' }, { part: 'Coils A', at: [-1.5, 60, -48], t: 'Coils' }] },
  asra: { type: 'model', src: 'media/asra.json', cap: 'A model of ASRA, animated.', alt: '3D model of a four-joint arm holding a squeegee', view: { az: .5, el: .36 }, xray: .16,
    move: { label: 'Sweep', auto: true, rate: 3, from: 2.6, get period() { return ASRA.loop.period; }, pose: t => ASRA.loop.at(t).map((x, k) => x - ASRA.REST[k]),
      joints: [{ on: ['g1', 'g2', 'g3', 'g4'], at: [0, 0, 0], dir: [0, 1, 0] }, { on: ['g2', 'g3', 'g4'], at: [37.41, 97.91, 0], dir: [0, 0, 1] }, { on: ['g3', 'g4'], at: [105.51, 129.32, 0], dir: [0, 0, 1] }, { on: ['g4'], at: [169.16, 177.78, 0], dir: [0, 0, 1] }] },
    marks: [{ part: 'g1', at: [37.4, 109, 0], t: 'Shoulder' }, { part: 'g2', at: [105.5, 146, 0], t: 'Elbow' }, { part: 'g3', at: [172, 195, 0], t: 'Wrist' }, { part: 'Reach', at: [0, -10, 168], t: 'Upright sweeping range' }] },
  mae3: { type: 'model', src: 'media/mae3-arm.json', cap: 'CAD model of Mecha-Bicep. The timing belts were not modeled.', alt: '3D model of a two-segment robot arm with a curved gripper', view: { az: .5, el: .2 }, xray: .28, light: REAL,
    // The shafts run along (1, 0, 1) in the CAD, so both joints swing the arm in its own vertical plane. It reaches out high, comes down and rakes back in.
    // The belt runs from a pulley on the shoulder's axis, so that pulley turns with the upper arm and not with the lower one.
    move: { label: 'Move', period: 12, rate: 1, from: 0, pose: t => { const w = t / 12 * 2 * Math.PI - .7956, a = -.3 - .42 * Math.sin(w), up = .4 * Math.cos(w) - .28; return [a, up - a, up]; },
      joints: [{ on: ['Lower arm', 'Upper arm', 'Gripper', 'Lower jaw'], at: [171.45, 85.4, -215.75], dir: [1, 0, 1] }, { on: ['Upper arm', 'Gripper', 'Lower jaw'], at: [111.95, 263.05, -155.35], dir: [1, 0, 1] }, { on: ['Belt drive'], at: [171.45, 85.4, -215.75], dir: [1, 0, 1] }] },
    marks: [{ part: 'Base', at: [140, 45, -135], t: 'Motors on the base' }, { part: 'Upper arm', at: [112, 298, -155], t: 'Belt-driven elbow' }, { part: 'Gripper', at: [300, 330, -330], t: 'Talon gripper' }, { part: 'Base drive', at: [1, 91, -161], t: 'Base rotation wheel' }] },
  gripper: { type: 'model', src: 'media/gripper.json', cap: 'CAD model of the talon gripper.', alt: '3D model of a gripper with two fixed upper talons and three lower talons that close against them', view: { az: 2.2, el: .3 }, light: REAL,
    move: { label: 'Open', period: 4, rate: 1, from: 0, pose: t => { const a = .75 * (1 - Math.cos(t / 4 * 2 * Math.PI)) / 2; return [-a, a * 40 / 18]; }, joints: [{ on: ['Lower jaw'], at: [37, 29.1, -42.55], dir: [1, 0, 0] }, { on: ['Pinion'], at: [50, 28.95, -18.35], dir: [1, 0, 0] }] },
    marks: [{ part: 'Lower jaw', at: [53, 45, -42.5], t: 'Gear pressed onto the rod' }, { part: 'Upper jaw', at: [22, 63, -120], t: 'Fixed upper talons' }, { part: 'Lower jaw', at: [67, 40, -100], t: 'Lower talons' }, { part: 'Housing', at: [71, 45, -10], t: 'Printed core' }] },
};
