// ---------------------------------------------------------------- audio (tiny synth)
let actx = null, masterGain = null, noiseBuf = null;
function initAudio() {
  if (actx) return;
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = actx.createGain(); masterGain.gain.value = .35; const mlp = actx.createBiquadFilter(); mlp.type = 'lowpass'; mlp.frequency.value = 3000; mlp.Q.value = .5; masterGain.connect(mlp); mlp.connect(actx.destination);
    noiseBuf = actx.createBuffer(1, actx.sampleRate * .5, actx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    try { const conv = actx.createConvolver(), L = Math.floor(actx.sampleRate * .8), ir = actx.createBuffer(2, L, actx.sampleRate); for (let c = 0; c < 2; c++) { const d2 = ir.getChannelData(c); for (let i = 0; i < L; i++) d2[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.8); } conv.buffer = ir; revSend = actx.createGain(); revSend.gain.value = .2; revSend.connect(conv); conv.connect(masterGain); } catch (e2) { revSend = null; }
    initMusic(); applyAudio();
  } catch (e) { actx = null; }
}
// ---- background music: a slow spooky pad + sparse bells; heartbeat and bass fade in as danger rises
const MUS = {gain: null, next: 0, step: 0, inten: 0, tgt: 0, oscs: [], lp: null};
const PROG = [[110, 130.8, 164.8], [87.3, 110, 130.8], [73.4, 87.3, 110], [82.4, 103.8, 123.5]];
const PENT = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3];
function applyAudio() {
  if (!actx || !masterGain) return;
  masterGain.gain.value = save.set.sfx === 'off' ? 0 : .35 * (save.set.sv == null ? 1 : save.set.sv);
  MUS.gain.gain.value = (({off: 0, low: .3, on: .55})[save.set.music] ?? .55) * (save.set.mv == null ? 1 : save.set.mv);
}
function initMusic() {
  const comp = actx.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 14; comp.knee.value = 12; comp.connect(actx.destination);
  MUS.gain = actx.createGain(); MUS.gain.connect(comp);
  MUS.lp = actx.createBiquadFilter(); MUS.lp.type = 'lowpass'; MUS.lp.frequency.value = 400; MUS.lp.connect(MUS.gain);
  MUS.padG = actx.createGain(); MUS.padG.gain.value = 0; MUS.padG.connect(MUS.lp);
  MUS.oscs = PROG[0].map((f, i) => { const o = actx.createOscillator(); o.type = 'sawtooth'; o.detune.value = (i - 1) * 9; o.frequency.value = f; o.connect(MUS.padG); o.start(); return o; });
  // electric guitar chain: distortion -> cabinet filters -> mix
  const sh = actx.createWaveShaper(), cv = new Float32Array(1024), k = 60; for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; cv[i] = (3 + k) * x * 20 * (Math.PI / 180) / (Math.PI + k * Math.abs(x)); } sh.curve = cv;
  const hp = actx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 110; const lpc = actx.createBiquadFilter(); lpc.type = 'lowpass'; lpc.frequency.value = 3400;
  const mid = actx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 900; mid.gain.value = 4;
  const gg = actx.createGain(); gg.gain.value = .15; sh.connect(hp); hp.connect(mid); mid.connect(lpc); lpc.connect(gg); gg.connect(MUS.gain); MUS.dist = sh;
  MUS.tavLp = actx.createBiquadFilter(); MUS.tavLp.type = 'lowpass'; MUS.tavLp.frequency.value = 3200; MUS.tavLp.Q.value = .4; MUS.tavLp.connect(MUS.gain);
  MUS.fidLp = actx.createBiquadFilter(); MUS.fidLp.type = 'lowpass'; MUS.fidLp.frequency.value = 2300; MUS.fidLp.connect(MUS.gain);
  MUS.bassLp = actx.createBiquadFilter(); MUS.bassLp.type = 'lowpass'; MUS.bassLp.frequency.value = 520; MUS.bassLp.connect(MUS.gain);
}
function musicNote(t, type, f, dur, v, f1) {
  const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(MUS.gain); o.start(t); o.stop(t + dur + .05);
}
function mNote(t, type, f, dur, v, dest, det) {
  const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .03);
}
function mNoise(t, dur, v, ftype, freq, q) {
  const s2 = actx.createBufferSource(); s2.buffer = noiseBuf; s2.loop = true; const f = actx.createBiquadFilter(); f.type = ftype; f.frequency.value = freq; if (q) f.Q.value = q;
  const g = actx.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s2.connect(f); f.connect(g); g.connect(MUS.gain); s2.start(t); s2.stop(t + dur + .02);
}
const kickM = t => { mNote(t, 'sine', 150, .16, 1, MUS.gain); const o = actx.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .13); const g = actx.createGain(); g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g); g.connect(MUS.gain); o.start(t); o.stop(t + .22); mNoise(t, .02, .25, 'lowpass', 3000); };
const snareM = t => { mNoise(t, .17, .5, 'bandpass', 1900, .7); mNote(t, 'triangle', 190, .09, .35, MUS.gain); };
const hatM = (t, open) => mNoise(t, open ? .2 : .04, open ? .1 : .08, 'highpass', 7500);
const crashM = t => mNoise(t, 1.1, .16, 'highpass', 4200);
// ---- fantasy tavern: lute arpeggios, drone bass, fiddle tune, hand drum + shaker, 6/8 jig in D dorian
const TAV_CH = [[146.83, 174.61, 220], [146.83, 174.61, 220], [130.81, 164.81, 196], [130.81, 164.81, 196], [146.83, 174.61, 220], [110, 130.81, 164.81], [130.81, 164.81, 196], [146.83, 174.61, 220]];
const TAV_BS = [73.42, 73.42, 65.41, 65.41, 73.42, 55, 65.41, 73.42];
const TAV_ML = [[440, 523, 587, 523, 440, 349], [392, 440, 349, 293, 349, 440], [392, 330, 392, 523, 392, 330], [392, 440, 392, 330, 293, 330], [440, 523, 587, 659, 587, 523], [523, 587, 523, 440, 392, 440], [392, 523, 392, 330, 392, 523], [587, 523, 440, 349, 293, 293]];
function lute(t, f, dur, v) { mNote(t, 'triangle', f, dur, v, MUS.tavLp); mNote(t, 'sawtooth', f * 2, dur * .5, v * .22, MUS.tavLp, 4); mNote(t, 'sine', f * .5, dur * .8, v * .25, MUS.tavLp); }
function fiddle(t, f, dur, v) { mNote(t, 'sawtooth', f, dur, v, MUS.fidLp, -7); mNote(t, 'sawtooth', f, dur, v, MUS.fidLp, 7); mNote(t, 'square', f * 2, dur * .6, v * .12, MUS.fidLp); }
function tavernStep(t, s) {
  const bar = ((s / 6) | 0) & 7, st = s % 6, I = Math.max(MUS.inten, .12), ch = TAV_CH[bar], lv = .6 + .4 * Math.min(1, I * 2);
  // lute: bass on 0 and 3, arpeggio between
  if (st === 0) lute(t, TAV_BS[bar], .5, .5 * lv); else if (st === 3) lute(t, TAV_BS[bar] * 1.5, .4, .38 * lv);
  else lute(t, ch[st % 3 === 1 ? 1 : 2] * (st > 3 ? 2 : 1), .3, .26 * lv);
  if (st === 0 && bar % 2 === 0) mNote(t, 'sine', TAV_BS[bar], 1.3, .25, MUS.bassLp);
  // fiddle tune, steady and soft, louder with danger
  const mf = TAV_ML[bar][st]; fiddle(t, mf, st === 5 && bar === 7 ? .5 : .2, .08 + .1 * Math.min(1, I * 1.6));
  // hand drum + shaker as the danger rises
  if (I > .18) { if (st === 0) mNote(t, 'sine', 95, .2, .8, MUS.gain, 0); if (st === 3) mNote(t, 'sine', 120, .15, .55, MUS.gain, 0); if (st === 2 || st === 5) mNoise(t, .06, .1 + .08 * I, 'bandpass', 3600, 1.2); }
  if (I > .45 && (st === 0 || st === 3)) mNoise(t, .09, .3, 'lowpass', 420);
  if (I > .6 && st % 2 === 1) mNoise(t, .04, .07, 'highpass', 6500);
}
const TRK = {
  tavern: {bpm: 132},
  grunge: {bpm: 96, drive: 1, ch: [[82.41, 123.47, 164.81], [130.81, 196, 261.63], [98, 146.83, 196], [146.83, 220, 293.66]], bass: [41.2, 65.41, 49, 73.42],
    hits: new Set([0, 2, 3, 6, 8, 10, 11, 14]), open: new Set([0, 6, 8, 14]), kick: [0, 6, 8, 10], snare: [4, 12],
    lead: [[[0, 659, .5], [4, 587, .25], [6, 493, .25], [8, 392, .5]], [[0, 523, .5], [4, 493, .25], [6, 392, .25], [8, 329, .5]], [[0, 587, .5], [4, 493, .25], [6, 392, .25], [8, 587, .25], [10, 493, .25]], [[0, 587, .5], [4, 740, .25], [6, 659, .25], [8, 587, .5]]]},
  alt: {bpm: 128, drive: .8, ch: [[110, 164.81, 220], [87.31, 130.81, 174.61], [130.81, 196, 261.63], [98, 146.83, 196]], bass: [55, 43.65, 65.41, 49],
    hits: new Set([0, 2, 4, 6, 8, 10, 12, 14]), open: new Set([0, 4, 8, 12]), kick: [0, 8, 10], snare: [4, 12],
    lead: [[[0, 880, .25], [2, 784, .25], [4, 659, .5], [8, 784, .5]], [[0, 698, .25], [2, 659, .25], [4, 523, .5], [8, 659, .5]], [[0, 784, .25], [2, 659, .25], [4, 523, .5], [8, 523, .5]], [[0, 587, .25], [2, 659, .25], [4, 784, .5], [8, 740, .5]]]},
};
function musicStepAmbient(t, s) {
  const ch = PROG[(s >> 4) & 3], I = MUS.inten;
  if (s % 16 === 0) MUS.oscs.forEach((o, i) => o.frequency.setTargetAtTime(ch[i], t, .8));
  if (s % 2 === 0 && Math.random() < .24 - .14 * I) musicNote(t, 'sine', PENT[(Math.random() * PENT.length) | 0] * (Math.random() < .3 ? .5 : 1), 2.4, .1);
  if (I > .12 && s % 4 === 0) musicNote(t, 'sine', 95, .18, .5 * I, 38);
  if (I > .4 && s % 2 === 1) musicNote(t, 'triangle', ch[0], .16, .16 * I);
  if (I > .65 && s % 4 === 2) musicNote(t, 'square', ch[2] * 2, .08, .05 * I);
}

// ---- ARCANE track: heroic fantasy, D minor, plucked arps + glassy bells + warm pad, drums join with danger
const AR_CH = [[146.8,174.6,220],[116.5,146.8,174.6],[174.6,220,261.6],[130.8,164.8,196]];
const AR_BS = [73.4,58.3,87.3,65.4];
const AR_ARP = [0,1,2,1,2,1,2,1,0,1,2,1,2,3,2,1];
const AR_MEL = [[0,587.3,.5],[4,523.3,.25],[6,440,.25],[8,587.3,.5],[12,698.5,.5]],
 AR_MEL2 = [[0,466.2,.5],[4,440,.25],[6,466.2,.25],[8,523.3,.75]],
 AR_MEL3 = [[0,698.5,.5],[4,880,.5],[8,784,.25],[10,698.5,.25],[12,523.3,.5]],
 AR_MEL4 = [[0,659.3,.5],[4,587.3,.25],[6,523.3,.25],[8,587.3,1]];
const AR_M = [AR_MEL, AR_MEL2, AR_MEL3, AR_MEL4];
const ARV = {
  arcane: {ch: AR_CH, bs: AR_BS, mel: AR_M, wave: 'triangle', dr: .3, bpm: 104},
  mystic: {ch: [[110,130.8,164.8],[87.3,110,130.8],[130.8,164.8,196],[98,123.5,146.8]], bs: [55,43.7,65.4,49], mel: [[[0,659.3,1],[8,523.3,1]],[[0,587.3,1],[8,440,1]],[[0,784,1],[8,659.3,1]],[[0,587.3,1.5]]], wave: 'sine', dr: .75, bpm: 84},
  battle: {ch: [[164.8,196,246.9],[130.8,164.8,196],[146.8,185,220],[123.5,155.6,185]], bs: [82.4,65.4,73.4,61.7], mel: [[[0,659.3,.25],[2,659.3,.25],[4,784,.25],[6,659.3,.25],[8,587.3,.5],[12,659.3,.5]],[[0,523.3,.25],[2,523.3,.25],[4,659.3,.25],[8,587.3,.5]],[[0,587.3,.25],[2,587.3,.25],[4,740,.25],[8,659.3,.5],[12,587.3,.5]],[[0,493.9,.5],[4,587.3,.5],[8,659.3,.75]]], wave: 'sawtooth', dr: .08, bpm: 132},
  crypt: {ch: [[82.4,98,123.5],[77.8,92.5,116.5],[73.4,87.3,110],[77.8,92.5,116.5]], bs: [41.2,38.9,36.7,38.9], mel: [[[0,329.6,2]],[[0,311.1,2]],[[8,293.7,2]],[[0,311.1,3]]], wave: 'triangle', dr: .5, bpm: 72}
};

// ---- warm family: low, melodic, smooth (v0.9.12)
const mid = n => 440 * Math.pow(2, (n - 69) / 12);
const WARM = {
  dusk:     {warm: 1, bpm: 74, ch: [[57,60,64],[53,57,60],[48,52,55],[55,59,62]], bs: [33,29,36,31],
    mel: [[[0,69,4],[4,67,2],[6,64,2],[8,67,4]],[[0,65,4],[4,64,2],[6,60,2],[8,64,6]],[[0,64,4],[4,67,2],[6,72,2],[8,71,4]],[[0,67,6],[8,62,2],[10,64,2],[12,59,4]]], wave: 'triangle', dr: .45},
  ember:    {warm: 1, bpm: 84, ch: [[50,53,57],[46,50,53],[53,57,60],[48,52,55]], bs: [38,34,41,36],
    mel: [[[0,62,2],[2,65,2],[4,69,4],[8,67,4]],[[0,65,2],[2,62,2],[4,70,4],[8,69,4]],[[0,72,4],[4,69,2],[6,65,2],[8,69,4]],[[0,67,4],[4,64,2],[6,67,2],[8,72,2],[10,67,2],[12,64,4]]], wave: 'triangle', dr: .3},
  frontier: {warm: 1, bpm: 92, ch: [[52,55,59],[48,52,55],[55,59,62],[50,54,57]], bs: [40,36,43,38], pluck: 1,
    mel: [[[0,64,3],[3,67,1],[4,71,4],[8,67,4]],[[0,67,3],[3,64,1],[4,60,4],[8,64,4]],[[0,62,2],[2,67,2],[4,71,4],[8,74,4]],[[0,66,4],[4,69,4],[8,66,2],[10,62,2],[12,57,4]]], wave: 'triangle', dr: .35},
  hollow:   {warm: 1, bpm: 66, ch: [[48,51,55],[44,48,51],[51,55,58],[46,50,53]], bs: [36,32,39,34],
    mel: [[[0,67,6],[8,63,4]],[[0,60,6],[8,63,4]],[[0,70,4],[4,67,4],[8,63,4]],[[0,65,8],[8,62,4]]], wave: 'sine', dr: .6},
  sunrise:  {warm: 1, bpm: 88, ch: [[55,59,62],[52,55,59],[48,52,55],[50,54,57]], bs: [31,28,36,38],
    mel: [[[0,71,4],[4,74,2],[6,71,2],[8,67,4]],[[0,67,2],[2,71,2],[4,76,4],[8,74,4]],[[0,72,4],[4,67,4],[8,64,4]],[[0,66,2],[2,69,2],[4,74,6],[12,69,4]]], wave: 'triangle', dr: .3}
};
Object.assign(ARV, WARM);
function warmStep(t, s, V) {
  const bar = (s >> 4) & 3, st = s & 15, I = Math.max(MUS.inten, .15), ch = V.ch[bar], lv = .65 + .35 * Math.min(1, I * 2), sd = 60 / V.bpm / 4;
  if (st === 0) MUS.oscs.forEach((o, i) => o.frequency.setTargetAtTime(mid(ch[i]), t, .3));
  // soft bass, two notes a bar
  if (st === 0 || st === 8) mNote(t, 'sine', mid(V.bs[bar] + (st === 8 ? 7 : 0)), sd * 7, .5, MUS.bassLp);
  // gentle chord arpeggio (low register)
  if (V.pluck) { if (st % 2 === 0) mNote(t, 'triangle', mid(ch[(st >> 1) % 3] + 12), .28, .16 * lv, MUS.tavLp); }
  else if (st % 4 === 0) mNote(t, 'triangle', mid(ch[(st >> 2) % 3] + 12), sd * 5, .12 * lv, MUS.tavLp);
  // melody (smooth)
  for (const [ls, n, d] of V.mel[bar]) if (ls === st) { const f = mid(n); mNote(t, 'sine', f, d * sd * 1.5, .26, MUS.gain); mNote(t, V.wave, f, d * sd * 1.3, .08, MUS.tavLp); mNote(t, 'sine', f * 2, d * sd, .03, MUS.gain); }
  // soft drums
  if (I > V.dr) { if (st === 0 || st === 8) kickM(t); if (st === 4 || st === 12) mNoise(t, .12, .12, 'lowpass', 1800, .5); }
}
function arcaneStep(t, s) {
  if ((ARV[save.set.track] || {}).warm) return warmStep(t, s, ARV[save.set.track]);
  const V = ARV[save.set.track] || ARV.arcane, AR_CH = V.ch, AR_BS = V.bs, AR_M = V.mel;
  const bar = (s >> 4) & 3, st = s & 15, I = Math.max(MUS.inten, .15), ch = AR_CH[bar], lv = .6 + .4 * Math.min(1, I * 2);
  if (st === 0) MUS.oscs.forEach((o, i) => o.frequency.setTargetAtTime(ch[i] * .5, t, .25));
  const arpF = ch[AR_ARP[st] % 3] * (AR_ARP[st] === 3 ? 2 : 2);
  if (st % 2 === 0 || I > .5) { mNote(t, V.wave, arpF * 2, .22, .16 * lv, MUS.tavLp); mNote(t, 'sine', arpF * 4, .12, .06 * lv, MUS.tavLp); }
  if (st === 0 || st === 8) { mNote(t, 'sine', AR_BS[bar], .9, .45, MUS.bassLp); mNote(t, 'triangle', AR_BS[bar] * 2, .5, .12, MUS.bassLp); }
  for (const [ls, f, d] of AR_M[bar]) if (ls === st && (I > .12 || bar % 2 === 0)) { mNote(t, 'sine', f, d * 1.6, .2, MUS.gain); mNote(t, 'sine', f * 2.01, d * 1.2, .07, MUS.gain); mNote(t, 'triangle', f * 3, .15, .03, MUS.gain); }
  if (I > V.dr) { if (st === 0 || st === 8) kickM(t); if (st === 4 || st === 12) mNote(t, 'triangle', 200, .12, .35, MUS.gain, 0), mNoise(t, .09, .3, 'bandpass', 2400, .6); if (st % 2 === 1) mNoise(t, .035, .12, 'highpass', 8000); }
  if (I > .6 && (s & 63) === 0) mNoise(t, 1.2, .25, 'highpass', 4500);
}
function musicStep(t, s) {
  const tk = save.set.track || 'arcane'; if (ARV[tk]) return arcaneStep(t, s); if (tk === 'tavern') return tavernStep(t, s); if (tk === 'dark' || !TRK[tk]) return musicStepAmbient(t, s);
  const T = TRK[tk], bar = (s >> 4) & 3, st = s & 15, I = Math.max(MUS.inten, .18), ch = T.ch[bar], lvl = .55 + .45 * Math.min(1, I * 2);
  if (T.hits.has(st)) {
    const op = T.open.has(st);
    ch.forEach((f, i) => { mNote(t, 'sawtooth', f, op ? .36 : .1, .5 * lvl, MUS.dist, -6); mNote(t, 'sawtooth', f, op ? .36 : .1, .5 * lvl, MUS.dist, 7); });
    mNote(t, 'sawtooth', T.bass[bar], op ? .32 : .11, .55 * lvl, MUS.bassLp); mNote(t, 'sine', T.bass[bar] * 2, op ? .3 : .1, .3 * lvl, MUS.bassLp);
  }
  if (I > .2) {
    if (T.kick.includes(st) || (I > .5 && st === 14)) kickM(t);
    if (T.snare.includes(st)) snareM(t);
    if (I > .35 && st % 2 === 0) hatM(t, I > .6 && st % 4 === 2);
    if (I > .5 && bar === 3 && st >= 13) snareM(t);
    if (I > .5 && (s & 63) === 0) crashM(t);
  }
  if (I > .55) for (const [ls, f, d] of T.lead[bar]) if (ls === st) { mNote(t, 'sawtooth', f, d * 1.3, .26, MUS.dist, 4); mNote(t, 'square', f, d * 1.3, .1, MUS.dist, -4); }
}
function musicTick(dt) {
  if (!actx || !MUS.gain || actx.state !== 'running') return;
  const now = actx.currentTime, tk = save.set.track || 'arcane', T = TRK[tk];
  MUS.inten += (MUS.tgt - MUS.inten) * Math.min(1, dt * .6);
  MUS.padG.gain.setTargetAtTime(T || tk === 'tavern' ? 0 : ARV[tk] ? .05 : .07, now, .3);
  MUS.lp.frequency.setTargetAtTime(ARV[tk] && ARV[tk].warm ? 700 + MUS.inten * 700 : ARV[tk] ? 900 + MUS.inten * 1200 : 380 + MUS.inten * 1500, now, .5);
  if (save.set.music === 'off') return;
  const sd = ARV[tk] ? 60 / (ARV[tk].bpm + MUS.inten * 20) / 4 : tk === 'tavern' ? 60 / (132 + MUS.inten * 18) / 2 : T ? 60 / (T.bpm + MUS.inten * 8) / 4 : 60 / (62 + MUS.inten * 52) / 2;
  if (MUS.next < now) MUS.next = now + .05;
  while (MUS.next < now + .25) { musicStep(MUS.next, MUS.step++); MUS.next += sd; }
}
function unlockAudio() { initAudio(); if (actx && actx.state === 'suspended') actx.resume(); }
['pointerdown', 'keydown', 'touchstart'].forEach(e => addEventListener(e, unlockAudio, {passive: true}));
document.addEventListener('visibilitychange', () => { if (!actx) return; if (document.hidden) actx.suspend(); else actx.resume(); });
let lastSfx = {}, alarmFlip = false, revSend = null;
function sfx(kind, vol = 1) {
  if (!actx) return;
  const now = actx.currentTime;
  if (lastSfx[kind] && now - lastSfx[kind] < .035) return;
  lastSfx[kind] = now;
  const g = actx.createGain(); g.connect(masterGain); if (revSend) g.connect(revSend);
  const rv = (kind === 'ping' || kind === 'hit' || kind === 'kill' || kind === 'zap' || kind === 'shot' || kind === 'rifle' || kind === 'shotgun' || kind === 'sniper' || kind === 'plasma') ? .92 + Math.random() * .16 : 1;
  const SS = save.set.sx || 'magic', tone = (type0, f0, f1, dur, v) => { const type = SS === 'arcade' ? (type0 === 'sawtooth' ? 'sawtooth' : 'square') : SS === 'soft' ? 'sine' : type0; if (SS === 'arcade') v *= .55; if (SS === 'soft') v *= .8; const kk = f => f > 250 ? 250 + (f - 250) * .33 : f; f0 = kk(f0 * rv); f1 = kk(f1 * rv); const o = actx.createOscillator(); o.type = (type === 'square' || (type === 'sawtooth' && f0 > 300)) ? 'triangle' : type; o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur); g.gain.setValueAtTime(v * vol, now); g.gain.exponentialRampToValueAtTime(.001, now + dur); o.connect(g); o.start(now); o.stop(now + dur); };
  const noise = (dur, v0, f) => { const v = SS === 'soft' ? v0 * .35 : SS === 'arcade' ? v0 * .7 : v0; const s = actx.createBufferSource(); s.buffer = noiseBuf; const fl = actx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = Math.min(f, 2400); s.connect(fl); fl.connect(g); g.gain.setValueAtTime(v * vol, now); g.gain.exponentialRampToValueAtTime(.001, now + dur); s.start(now); s.stop(now + dur); };
  switch (kind) {
    case 'shot': tone('sine', 900, 1800, .09, .3); tone('triangle', 1400, 500, .12, .2); noise(.05, .12, 9000); break;
    case 'rifle': tone('sine', 600, 1500, .12, .32); tone('sawtooth', 1200, 300, .1, .1); noise(.07, .15, 8000); break;
    case 'plasma': tone('sine', 520, 1300, .16, .3); tone('triangle', 780, 2000, .18, .16); tone('sine', 1560, 3100, .12, .08); break;
    case 'shotgun': tone('sine', 300, 120, .25, .5); noise(.22, .5, 3000); tone('triangle', 700, 200, .2, .2); break;
    case 'sniper': tone('sine', 2200, 400, .3, .35); tone('sine', 110, 40, .4, .6); noise(.1, .3, 9000); break;
    case 'hit': tone('sine', 300 + Math.random() * 160, 110, .09, .32); tone('triangle', 900 + Math.random() * 400, 300, .06, .12); noise(.03, .18, 4500); break;
    case 'beat': tone('sine', 70, 38, .16, .8); tone('sine', 60, 36, .2, .5); break;
    case 'ping': tone('sine', 1760 * (.95 + Math.random() * .1), 1760, .18, .16); tone('sine', 2637, 2637, .22, .07); break;
    case 'kill': tone('sine', 160, 70, .18, .4); tone('triangle', 660 + Math.random() * 200, 1320, .1, .12); noise(.08, .18, 1800); break;
    case 'bloop': tone('sine', 180, 520, .08, .35); tone('sine', 520, 140, .13, .3); break;
    case 'splat': noise(.14, .45, 500); tone('sine', 340, 90, .13, .5); tone('sine', 120, 380, .09, .3); break;
    case 'gib': noise(.2, .7, 420); tone('sine', 220, 60, .18, .6); tone('sine', 90, 300, .12, .3); break;
    case 'boom': noise(.9, .9, 900); tone('sine', 110, 24, .8, 1); tone('sine', 66, 22, 1, .7); tone('triangle', 400, 60, .35, .3); noise(.15, .5, 5000); break;
    case 'pickup': tone('sine', 988, 1319, .09, .2); tone('sine', 1319, 1976, .16, .16); tone('sine', 2637, 2637, .22, .05); break;
    case 'gold': tone('square', 1100, 1500, .06, .12); break;
    case 'slash': noise(.14, .5, 1800); tone('triangle', 420, 160, .12, .2); tone('sine', 200, 90, .1, .25); break;
    case 'zap': noise(.09, .35, 7000); tone('sawtooth', 2400, 200, .1, .12); tone('sine', 1800, 300, .13, .18); break;
    case 'beep': tone('square', 1500, 1500, .07, .15); break;
    case 'hurt': tone('sawtooth', 220, 80, .15, .3); break;
    case 'level': [523, 659, 784, 1046, 1319].forEach((f, i) => setTimeout(() => sfx('pickup', .5), i * 70)); tone('triangle', 523, 1046, .5, .22); tone('sine', 1046, 1046, .7, .12); break;
    case 'spit': tone('sine', 400, 900, .14, .18); noise(.12, .15, 3000); break;
    case 'grab': tone('sawtooth', 120, 400, .2, .3); break;
    case 'alarm': tone('square', alarmFlip = !alarmFlip ? 1250 : 900, 900, .17, .14); break;
    case 'groan': tone('sawtooth', 90 + Math.random() * 30, 55, .35, .08); break;
  }
}
