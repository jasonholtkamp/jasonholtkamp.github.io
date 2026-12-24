// Sixteen real one-port circuits. gamma(f) returns the complex reflection coefficient; every number here is a plausible part value.
const C = { add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]], mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, inv: a => C.div([1, 0], a), par: (a, b) => C.div(C.mul(a, b), C.add(a, b)) };
const refl = (z, z0 = 50) => C.div(C.sub(z, [z0, 0]), C.add(z, [z0, 0])), W2 = 2 * Math.PI, C0 = 299792458;
const line = (zl, z0, len, eps, f, dbm = 0) => { // input impedance of a lossy line
  const a = dbm / 8.686 * len, b = W2 * f * Math.sqrt(eps) / C0 * len, g = refl(zl, z0), r = C.mul(g, [Math.exp(-2 * a) * Math.cos(2 * b), -Math.exp(-2 * a) * Math.sin(2 * b)]);
  return C.mul([z0, 0], C.div(C.add([1, 0], r), C.sub([1, 0], r))); };

const pol = (db, ph = 0) => { const m = 10 ** (db / 20); return [m * Math.cos(ph), m * Math.sin(ph)]; };

// What sits between the analyzer and the device when correction is off. Microwave channels get a short line with a
// connector at each end. Slower channels get what you would really use there: cable, clip leads or fiber couplers.
const toZ = (g, z0) => C.mul([z0, 0], C.div(C.add([1, 0], g), C.sub([1.00001, 0], g)));
const shortLine = ({ len = .045, z = .92, l = 60e-12, c = 40e-15, eps = 2.1, loss = 2.5, z0 = 50 } = {}) => (g, f) => { const w = W2 * f, L = [0, w * l * z0 / 50], Y = [0, -1 / (w * c * 50 / z0)];
  let Z = C.par(C.add(toZ(g, z0), L), Y); Z = line(Z, z0 * z, len, eps, f, loss * Math.sqrt(f / 1e9)); return refl(C.add(C.par(Z, Y), L), z0); };
const leads = (r, l, z0 = 50) => (g, f) => refl(C.add(toZ(g, z0), [r, W2 * f * l]), z0);
const ripple = (db, n) => (g, f, u) => C.mul(g, pol(-db + .35 * db * Math.cos(W2 * n * u), -W2 * n * u / 2));
const cis = a => [Math.cos(a), Math.sin(a)], deg = Math.PI / 180;
// the generator: 16 poles is 8 electrical cycles a turn. Odd harmonics only, chosen for 10% total distortion.
const F1 = 8 * 9500 / 60, tones = list => f => { let v = 10 ** (-(67 + 5 * f / 20e3) / 20); for (const [n, a] of list) v += a * 10 ** (-3 * ((f - n * F1) / 62) ** 2 / 20); return [v, 0]; };
// where fader b sits after its nth move, in dB. They move one after another, in an order that takes a while to repeat.
const fader = (b, n) => 11 * Math.sin(b * 2.4 + n * 1.9 + Math.floor(n / 3) * b);
const bump = (x, c, w) => 1 / (1 + ((x - c) / w) ** 2);
const ease = s => s * s * (3 - 2 * s), clamp = x => Math.min(1, Math.max(0, x));
// The arm's sweep. A stroke pushes the notch from right to left, lifts it, glides it back while it barely touches, and lowers it into the next one.
// Everything about it is continuous, and each stroke has its own ends, depth and pace, so it never repeats exactly.
const smooth = x => ease(clamp(x)), vary = (n, k) => { const x = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return 2 * (x - Math.floor(x)) - 1; };
const stroke = (() => { const T = 6.5, F = .62, from = n => .92 + .03 * vary(n, 1), to = n => .105 + .035 * vary(n, 2); let last, memo;
  return t => { if (t === last) return memo; last = t; const ph = t / T + .05 * Math.sin(.31 * t) + .03 * Math.sin(.53 * t + 1), n = Math.floor(ph), s = ph - n, push = from(n) + (to(n) - from(n)) * smooth(s / F);
    const down = smooth((s + .07) / .14) - smooth((s - .57) / .12) + smooth((s - .93) / .14), deep = 25 + 2.5 * vary(s > .8 ? n + 1 : n, 3);
    const past = [n, n - 1, n - 2].map(m => ({ m, a: from(m), b: to(m), edge: m === n ? push : to(m) }));
    return memo = { x: s < F ? push : to(n) + (from(n + 1) - to(n)) * smooth((s - F) / (1 - F)), depth: 8 + (deep - 8) * down,
      // what each stroke cleared, filling back in since the moment the notch went by
      wake(u) { let d = 0, left = 1; for (const { m, a, b, edge } of past) { const q = .5 - Math.sin(Math.asin(1 - 2 * clamp((a - u) / (a - b))) / 3), w = smooth(q / .16) * (1 - smooth((q - .88) / .12)) * smooth((u - edge) / .03 + .5); d -= 13 * left * w * Math.exp(-Math.max(0, ph - m - q * F) * T / 2.6); left *= 1 - w; } return d; } }; }; })();
// a two-port as an ABCD matrix, for a chain of identical parts
const chainM = (A, B) => [C.add(C.mul(A[0], B[0]), C.mul(A[1], B[2])), C.add(C.mul(A[0], B[1]), C.mul(A[1], B[3])), C.add(C.mul(A[2], B[0]), C.mul(A[3], B[2])), C.add(C.mul(A[2], B[1]), C.mul(A[3], B[3]))];
const CIRCUITS = {
  // Twelve printed coils end to end, in 4 oz copper: 1.11 uH and 0.54 ohm each, 54 pF from each joint to ground (half at the ends), 50 ohm ports. 
  // The inductance is worked out from the real layout (7.5 turns, 546 mm of trace, 0.70 x 0.14 mm). The resistance is skin effect near the edge. The capacitance is assumed.
  statorEM: { a: 1e6, b: 47e6, db: 5, na: -80, at: .872, fix: ripple(2.2, 4), fixture: 'a pair of clip leads', title: 'Twelve coils in a row', note: 'Twelve coils connected in series, with slight leakage to ground between each one. Below a certain frequency, any signal can pass through. Above this frequency, the signal is completely blocked. The PCB stator had 12 coils, corresponding to 11 peaks here. The coils on the PCB also had an inductance of 1.1 µH, simulated accurately in this trace.',
    g: f => { const w = W2 * f, cap = [[1, 0], [0, 0], [0, w * 27e-12], [1, 0]], sec = chainM(chainM(cap, [[1, 0], [.54, w * 1.11e-6], [0, 0], [1, 0]]), cap); let A = sec; for (let i = 1; i < 12; i++) A = chainM(A, sec); return C.div([2, 0], C.add(C.add(A[0], A[3]), C.add(C.mul(A[1], [.02, 0]), C.mul(A[2], [50, 0])))); } },
  // One phase, calculated from the real coil: the voltage on each radial leg of the traced spiral, added up as two steel rotors with 16 plain magnets each go by.
  // Every magnet fills its whole pole. N32, 8 mm thick, 3 mm from the middle of the board (assumed). Field solved in 3D. Distortion 4.2%.
  statorMech: { a: 0, b: 20e3, db: 10, peak: 1, na: -88, fix: (g, f) => C.div(g, [1, f / 9e3]), fixture: 'a long probe lead that swallows the high harmonics', title: 'Generator output', note: 'With 16 magnets each on two rotors spinning at 9,500 rpm around a PCB with 12 coils, the generator output has its first-order harmonic at 1.267 kHz. Odd higher harmonics are created by the sharp changes in the magnetic field between magnets, yielding a total harmonic distortion around 5%.',
    g: tones([[1, 1], [3, .0406], [5, .00942], [7, .00163], [9, .00029], [11, .00019], [13, .00012]]) },
  lens: { a: 2e9, b: 18e9, db: 5, fix: shortLine({ len: .06 }), fixture: 'a 60 mm line', avg: 'Averaging shows how deep the nulls really go.', title: 'Three-section quarter-wave transformer', note: 'This is an anti-reflection coating for microwaves. Stacking three quarter-wave layers between two materials cancels their small reflections over a wide band. The same math applies to optics.',
    g: f => { let z = [100, 0]; for (const r of [1.7429, 1.4142, 1.1475]) z = line(z, 50 * r, C0 / 10e9 / 4, 1, f); return refl(z); } },
  // 532 nm is 563.519 THz. Pulses repeat at the accelerator's 11.424 GHz and last 7 ps, so the lines are 11.424 GHz apart under a 63 GHz wide bell.
  lumitron: { fix: ripple(3, 5), fixture: 'a fingerprint on the window', a: 563.389e12, b: 563.649e12, db: 5, na: -64, peak: 1, title: 'Laser beam spectrum', note: 'This is a 532 nm laser like the one that produces the X-rays through Compton scattering. It fires in quick pulses, each timed to meet a cluster of electrons, splitting its one color into a rake. The peaks are 11.424 GHz apart, which is the frequency the accelerator runs on.',
    g: f => { const x = (f - C0 / 532e-9) / 11.424e9, n = Math.round(x); return C.add(pol(Math.max(-60, -1 - 3 * (2 * n * 11.424 / 63) ** 2 - 3 * ((x - n) / .085) ** 2)), pol(-41)); } },
  hrl: { a: 10e6, b: 50e9, db: 10, peak: 1, fix: shortLine({ len: .022, l: 55e-12, c: 34e-15 }), fixture: 'a line and connector on each side', avg: 'Averaging cleans up the deep nulls.', title: 'A de-embedded transmission line', note: 'With correction on, only a transmission line is shown. Press Cal, turn correction off, and now its connectors are back, introducing new reflections that distort the measurement. Removing those connectors from the measurement afterwards is called de-embedding, which is much of what I did here.',
    g: (f, cal) => { const w = W2 * f, loss = 6 * Math.sqrt(f / 1e9) + .6 * f / 1e9; let z = [50, 0]; if (!cal) { z = C.add(C.par(z, [0, -1 / (w * 34e-15)]), [0, w * 55e-12]); z = line(z, 46, .022, 2.1, f, 3 * Math.sqrt(f / 1e9)); } return refl(line(z, 48.6, .036, 3.1, f, loss)); } },
  sweeper: { a: 2e9, b: 18e9, db: 5, live: 1, ride: t => stroke(t).x, fix: shortLine({ len: .04 }), fixture: 'a 40 mm line', title: 'A never-ending frequency sweep', note: 'A magnetically tuned filter drags its notch across the band, lifts, glides back and starts again, never quite the same way twice. The trace creeps back up behind it, like the fluid.', avg: 'Best with averaging off. Averaging smears anything that moves.',
    g: (f, cal, t, u) => { const k = stroke(t); return pol(k.wake(u) - k.depth * bump(u, k.x, .013), -6 * u); } },
  mae3: { fix: shortLine({ len: .09, l: 1.4e-9, c: .5e-12 }), fixture: 'a 90 mm line', a: .5e9, b: 1.5e9, db: 5, title: 'One series resonator', note: 'A resistor, an inductor, and a capacitor, combined to produce one resonance. It’s the first resonant circuit an EE student learns, so it accompanies the first arm.',
    g: f => refl(C.mul([50, 0], [.91, 7 * (f / 1e9 - 1e9 / f)])) },
  drone: { a: 8e9, b: 12e9, db: 5, live: 1, fix: shortLine({ len: .05 }), fixture: 'a 50 mm line', title: 'An array’s match while it scans', note: 'Steering a phased array changes how well each element is matched. As the beam swings wide, the match gets worse, and one narrow band starts to generate strong reflections.', avg: 'Best with averaging off. Averaging smears anything that moves.',
    g: (f, cal, t) => { const th = 52 * Math.sin(t * .55) * deg, c = Math.cos(th), x = f / 1e9, k = 1 + .03 * Math.sin(th); let g = [1, 0]; for (const [f0, q] of [[9.05, 9], [10, 8], [10.95, 9]]) g = C.mul(g, refl([50 * (.93 - .5 * (1 - c)), 50 * q * (x / (f0 * k) - f0 * k / x)]));
      const blind = Math.min(.97, 2.6 * (1 - c)) * bump(x, 10 + 1.6 * Math.sin(th), .045); return C.add(C.mul(g, [1 - blind, 0]), C.mul([blind, 0], cis(-4 * x))); } },
  lab: { fix: leads(9, .22e-6), fixture: 'clip leads', a: 9.995e6, b: 10.03e6, db: 5, title: 'A 10 MHz quartz crystal', note: 'Nearly every counter, generator, and analyzer on a bench is timed by one of these. The deep dip is the series resonance.',
    g: f => { const w = W2 * f, c = 20e-15, l = 1 / ((W2 * 10.005e6) ** 2 * c); return refl(C.par([0, -1 / (w * 5e-12)], [40, w * l - 1 / (w * c)])); } },
  ucha: { a: 10e6, b: 50e9, db: 10, ref: -4, na: -76, factor: 400, fast: 4, peak: 1, seek: 1, fixture: 'an uncorrected receiver', title: 'The noise floor', note: 'This trace looks like pure noise when measured with any single sweep. Average across 400 sweeps - once for each member of the co-op - and the noise drops by 26 dB, revealing an otherwise lost signal.', avg: 'Needs averaging. Turn it on under the Avg BW ribbon and give it a few seconds.', g: (f, cal, t, u) => [10 ** (-83 / 20) * bump(u, .6, .008) ** 1.5, 0] },
  surge: { a: 1e9, b: 13e9, db: 5, na: -66, at: 5 / 12, fix: shortLine({ len: .03 }), fixture: 'a 30 mm line', title: 'A finger joint', note: 'This filter passes one slice of the band, blocks the next, and so on. A second filter cut the opposite way would fit exactly into its gaps. An RF engineer would call this pair a diplexer; a woodworker would call it a finger joint.',
    g: f => { const x = (Math.abs(Math.tan(Math.PI * f / 2e9)) / .7634) ** 9, m = .96 / Math.sqrt(1 + x * x); return C.add(pol(20 * Math.log10(m + 1e-9), -f / 1.5e9), pol(-30, -f / 1.5e9)); } },
  photonics: { fix: ripple(2.6, 7), fixture: 'a dirty lens', a: 400e12, b: 750e12, db: 5, title: 'A thin film, seen in white light', note: 'Light bounces off the top and the bottom of each layer, and the reflections interfere depending on wavelength. This is lithium niobate on glass on silicon. Applying a fitting function to the curve yields the thickness of both films with nanometer-scale precision.',
    g: f => { let z = line([1 / 3.8, 0], 1 / 1.46, 2.0e-6, 1.46 ** 2, f); z = line(z, 1 / 2.25, .6e-6, 2.25 ** 2, f); return refl(z, 1); } },
  clock: { fix: shortLine({ len: .03 }), fixture: '30 mm line', a: 0.05e9, b: 12.05e9, db: 5, title: 'Shorted stub', note: 'The stub disappears once every half wavelength, twelve times in this sweep. As regular as the hours.',
    g: f => { const t = Math.tan(W2 * f / (4 * .5e9)); return refl(C.par([52, 0], [.4, 50 * t])); } },
  av: { fix: ripple(3, 4), fixture: 'a hundred feet of bad XLR cable', a: 20, b: 20000, log: 1, db: 5, live: 1, title: 'Riding a graphic equalizer', note: 'Ten faders, one per octave, and that one guy who can’t leave them alone for the whole show.', avg: 'Best with averaging off. Averaging smears anything that moves.',
    g: (f, cal, t) => { let d = -20; const x = Math.log2(f / 1000); for (let b = 0; b < 10; b++) { const k = t / 3.2 - ((b * 7) % 10) / 10, n = Math.floor(k), g = fader(b, n) + (fader(b, n + 1) - fader(b, n)) * ease(clamp((k - n) / .16)), y = x - (b - 5); d += g / (1 + (y / .42) ** 2 + (y / .75) ** 4); } return pol(d, -2 * x); } },
  cart: { fix: leads(3.2, 1.6e-6), fixture: 'clip leads', a: 1e3, b: 1e6, log: 1, db: 5, title: 'A big battery', note: 'A good battery behaves like a short circuit: almost nothing gets absorbed. This trace is boring by design.',
    g: f => refl([.35, W2 * f * 60e-9]) },
  tuas: { fix: shortLine({ len: .11, z: .86, eps: 1, loss: .6, z0: 377 }), fixture: 'an ungated horn antenna', a: 2e9, b: 18e9, db: 5, title: 'Salisbury screen', note: 'A lossy sheet a quarter wavelength in front of a metal surface can absorb radar at one frequency.',
    g: f => refl(C.par([352, 0], [0, 377 * Math.tan(W2 * f / C0 * .0075)]), 377) },
  c6: { a: 10e6, b: 26.5e9, db: 5, fix: shortLine({ len: .05 }), fixture: 'a 50 mm line', title: 'A precision attenuator', note: 'The label says 20 dB and the trace says 20 dB, from one end of the band to the other. Nothing else to report.', avg: 'Averaging makes it even duller.',
    g: (f, cal, t, u) => pol(-20 + .06 * Math.sin(30 * u), -8 * u) },
};

for (const k in CIRCUITS) for (const c of [CIRCUITS[k], ...(CIRCUITS[k].alt || [])]) c.fix ||= g => g;

const PTS = 501, hz = v => { if (v === 0) return '0 Hz'; const u = [[1e18, 'EHz'], [1e15, 'PHz'], [1e12, 'THz'], [1e9, 'GHz'], [1e6, 'MHz'], [1e3, 'kHz'], [1, 'Hz'], [1e-3, 'mHz'], [1e-6, '\u00b5Hz']].find(x => v >= x[0] * .9999); return +(v / u[0]).toFixed(v / u[0] < 100 ? 3 : u[1] === 'THz' ? 2 : 1) + ' ' + u[1]; };
const axis = (c, v) => hz(v);
const sweepF = (c, t) => c.log ? c.a * (c.b / c.a) ** t : c.a + (c.b - c.a) * t;
// the device itself, with no noise on it
const truth = (c, cal = true, time = 0) => Array.from({ length: PTS }, (_, i) => { const u = i / (PTS - 1), f = Math.max(sweepF(c, u), 1e-9), g = c.g(f, cal, time, u); return cal ? g : c.fix(g, f, u); });

// A receiver. Every sweep adds fresh complex noise: a little that scales with the signal, plus a fixed floor.
// Averaging is the analyzer's own: A = A + (S - A) / n, where n counts up to the averaging factor and stays there. So noise falls
// as the square root of n, and anything that moves gets smeared across the last n sweeps.
const GAUSS = Float32Array.from({ length: 1 << 16 }, () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(W2 * Math.random()));
const receiver = () => { const re = new Float64Array(PTS), im = new Float64Array(PTS); let n = 0;
  return { re, im, get n() { return n; }, reset() { n = 0; }, db() { const v = new Float64Array(PTS); for (let i = 0; i < PTS; i++) v[i] = 10 * Math.log10(re[i] * re[i] + im[i] * im[i] + 1e-14); return v; },
    sweep(z, { floor = -60, tilt = 0, high = .02, avg = false, factor = 16 }) { n = avg ? Math.min(factor, n + 1) : 1; const na = 10 ** (floor / 20) / Math.SQRT2; let k = (Math.random() * 65536) | 0; const st = 1 + 2 * ((Math.random() * 40) | 0), G = () => GAUSS[(k += st) & 65535];
      for (let i = 0; i < PTS; i++) { const a = z[i][0], b = z[i][1], m = 1 + high * G(), p = high * G(), s = tilt ? na * 10 ** (tilt * i / PTS / 20) : na; re[i] += (a * m - b * p + s * G() - re[i]) / n; im[i] += (b * m + a * p + s * G() - im[i]) / n; } return this; } }; };
const dB = z => 20 * Math.log10(Math.hypot(z[0], z[1]) + 1e-9);

// Crosstalk between two projects. Each skill is a resonator in both circuits; weakly coupled, a matching pair passes one sharp peak.
const BANDS = Object.keys(TAGS), bandAt = i => (i + .5) / BANDS.length;
const LEVEL = p => -62 + 47 * p;
const crosstalk = (a, b, cal = true) => { const s = shared(a, b), q = (a.no * b.no * 7 + a.no + b.no) % 11, leak = t => 10 ** (-(82 + q * .7 + 1.6 * Math.cos(W2 * (1.3 + q * .12) * t + q)) / 20); return Array.from({ length: PTS }, (_, i) => { const t = i / (PTS - 1); let v = leak(t); for (const [k, p] of s) v += 10 ** (LEVEL(p) / 20) * bump(t, bandAt(BANDS.indexOf(k)), .0062);
  return [v * (cal ? 1 : 10 ** ((-1.5 - 6 * t + 1.3 * Math.cos(W2 * 13 * t)) / 20)), 0]; }); };
