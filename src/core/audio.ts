// Original chiptune engine: two pulse voices, a triangle bass and noise drums,
// scheduled on the WebAudio clock. Every song and sound effect is generated here.
import { SONGS, Song } from './music';

let ctx: AudioContext | null = null;
let master: GainNode, musicBus: GainNode, sfxBus: GainNode;
let noiseBuf: AudioBuffer;
const waves: Record<string, PeriodicWave> = {};

export const settings = { music: 0.6, sfx: 0.8, muted: false };
const SETTINGS_KEY = 'stormbell.settings';
try {
  const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
  if (s) Object.assign(settings, s);
} catch { /* storage may be unavailable */ }

export function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* ignore */ }
  applyVolumes();
}

function applyVolumes() {
  if (!ctx) return;
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(settings.muted ? 0 : 1, t, 0.02);
  musicBus.gain.setTargetAtTime(settings.music * 0.5, t, 0.02);
  sfxBus.gain.setTargetAtTime(settings.sfx * 0.6, t, 0.02);
}

function pulseWave(duty: number) {
  const n = 64, re = new Float32Array(n), im = new Float32Array(n);
  for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(Math.PI * k * duty) * 0.9;
  for (let k = 1; k < n; k++) { re[k] = im[k] * Math.sin(Math.PI * k * duty); im[k] = im[k] * Math.cos(Math.PI * k * duty); }
  return ctx!.createPeriodicWave(re, im);
}

/** Create/resume the audio context. Must run inside a user gesture on iOS. */
export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.connect(master);
      sfxBus = ctx.createGain(); sfxBus.connect(master);
      waves.p50 = pulseWave(0.5); waves.p25 = pulseWave(0.25); waves.p12 = pulseWave(0.125);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      applyVolumes();
      // iOS: play a silent buffer to fully unlock
      const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);
      if (pending) { const p = pending; pending = null; playMusic(p, true); }
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
  } catch { /* audio is optional */ }
}

export function suspendAudio() { try { ctx?.suspend().catch(() => {}); } catch { /* ignore */ } }
export function resumeAudio() { try { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); } catch { /* ignore */ } }
export const audioReady = () => !!ctx;

const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function freq(n: string): number {
  const m = /^([A-G])([#b]?)(\d)$/.exec(n);
  if (!m) return 0;
  let s = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const midi = 12 * (parseInt(m[3]) + 1) + s;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface Ev { step: number; len: number; note: string }
function parse(track: string): { evs: Ev[]; steps: number } {
  const evs: Ev[] = [];
  let step = 0;
  for (const raw of track.split(/[\s|]+/)) {
    if (!raw) continue;
    const [tok, l] = raw.split(':');
    const len = l ? parseInt(l) : 1;
    if (tok === '.') { if (evs.length) evs[evs.length - 1].len += len; }
    else if (tok !== '-') evs.push({ step, len, note: tok });
    step += len;
  }
  return { evs, steps: step };
}

// ---------------- voices ----------------
function tone(wave: string, f: number, t: number, dur: number, vol: number, bus: GainNode, env: 'pluck' | 'pad' | 'tri' = 'pluck') {
  if (!ctx || !f) return;
  const o = ctx.createOscillator();
  if (wave === 'tri' || wave === 'sine' || wave === 'square' || wave === 'sawtooth') o.type = wave === 'tri' ? 'triangle' : (wave as OscillatorType);
  else o.setPeriodicWave(waves[wave]);
  o.frequency.setValueAtTime(f, t);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  if (env === 'pad') { g.gain.linearRampToValueAtTime(vol, t + 0.04); g.gain.setValueAtTime(vol, t + dur * 0.8); g.gain.linearRampToValueAtTime(0, t + dur); }
  else if (env === 'tri') { g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.setValueAtTime(vol, t + dur * 0.9); g.gain.linearRampToValueAtTime(0, t + dur); }
  else { g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(vol * 0.55, t + Math.min(0.15, dur * 0.5)); g.gain.setValueAtTime(vol * 0.55, t + dur * 0.85); g.gain.linearRampToValueAtTime(0, t + dur); }
  o.connect(g); g.connect(bus);
  o.start(t); o.stop(t + dur + 0.02);
}
function drum(kind: string, t: number, bus: GainNode, vol = 1) {
  if (!ctx) return;
  if (kind === 'k') {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.5 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.16);
    return;
  }
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = kind === 'h' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'h' ? 7000 : 1800;
  const g = ctx.createGain(); const d = kind === 'h' ? 0.04 : 0.12;
  g.gain.setValueAtTime((kind === 'h' ? 0.12 : 0.3) * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.01);
}
/** Inharmonic bell: the sound of the Storm Bell. */
export function bellTone(t: number | null, base = 110, vol = 0.5, bus?: GainNode) {
  if (!ctx) return;
  const when = t ?? ctx.currentTime + 0.01;
  const partials = [[0.5, 0.6, 5], [1, 1, 4], [1.19, 0.5, 3], [1.5, 0.35, 2.4], [2, 0.4, 2], [2.52, 0.25, 1.4], [3.01, 0.18, 1], [4.1, 0.12, 0.6]];
  for (const [r, a, d] of partials) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = base * r * (1 + (Math.random() - 0.5) * 0.002);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol * a * 0.5, when + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, when + d);
    o.connect(g); g.connect(bus || sfxBus); o.start(when); o.stop(when + d + 0.05);
  }
}

// ---------------- sequencer ----------------
interface Playing { song: Song; tracks: { evs: Ev[]; steps: number; inst: string; vol: number }[]; start: number; loopSteps: number; nextStep: number; id: string }
let cur: Playing | null = null;
let pending: string | null = null;
let timer: number | null = null;
let songBus: GainNode | null = null;

export function currentSong() { return cur?.id || pending || null; }

export function playMusic(id: string | null, force = false) {
  if (!id) { stopMusic(); return; }
  if (!ctx) { pending = id; return; }
  if (!force && cur && cur.id === id) return;
  stopMusic();
  const song = SONGS[id];
  if (!song) return;
  songBus = ctx.createGain(); songBus.connect(musicBus);
  const tracks = song.tracks.map((t) => ({ ...parse(t.notes), inst: t.inst, vol: t.vol ?? 0.18 }));
  const loopSteps = Math.max(...tracks.map((t) => t.steps));
  cur = { song, tracks, start: ctx.currentTime + 0.08, loopSteps, nextStep: 0, id };
  timer = window.setInterval(schedule, 30);
  schedule();
}

export function stopMusic(fade = 0.25) {
  pending = null;
  if (timer) { clearInterval(timer); timer = null; }
  if (songBus && ctx) { const b = songBus; b.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); setTimeout(() => b.disconnect(), fade * 1000 + 300); }
  songBus = null; cur = null;
}

function schedule() {
  if (!ctx || !cur || !songBus) return;
  const spb = 60 / cur.song.bpm / 4; // seconds per 16th step
  const ahead = ctx.currentTime + 0.15;
  // If timers were throttled (background tab, busy phone), never try to "catch up"
  // by scheduling every missed note at once: that can stall iOS. Skip ahead instead.
  const due = Math.floor((ctx.currentTime - cur.start) / spb);
  if (cur.nextStep < due - 2) cur.nextStep = due;
  let guard = 0;
  while (guard++ < 64 && cur.start + cur.nextStep * spb < ahead) {
    const abs = cur.nextStep;
    const loopIdx = abs % cur.loopSteps;
    if (!cur.song.loop && abs >= cur.loopSteps) { const c = cur; setTimeout(() => { if (cur === c) stopMusic(0.5); }, 1500); clearInterval(timer!); timer = null; return; }
    const t = cur.start + abs * spb;
    for (const tr of cur.tracks) {
      for (const e of tr.evs) {
        if (e.step !== loopIdx % tr.steps) continue;
        if (tr.inst === 'drum') { drum(e.note, t, songBus, tr.vol / 0.18); continue; }
        if (tr.inst === 'bell') { bellTone(t, freq(e.note), tr.vol, songBus); continue; }
        const env = tr.inst === 'tri' ? 'tri' : tr.inst.endsWith('pad') ? 'pad' : 'pluck';
        const wave = tr.inst.replace('pad', '');
        tone(wave, freq(e.note), t, e.len * spb * 0.95, tr.vol, songBus, env);
      }
    }
    cur.nextStep++;
  }
}

// ---------------- sound effects ----------------
export function sfx(name: string) {
  if (!ctx) return;
  const t = ctx.currentTime + 0.005;
  const seq = (notes: [string, number][], wave = 'p25', vol = 0.25, step = 0.06) => notes.forEach(([n, l], i) => tone(wave, freq(n), t + i * step, l, vol, sfxBus));
  switch (name) {
    case 'blip': tone('p12', freq('A5'), t, 0.04, 0.18, sfxBus); break;
    case 'text': tone('p12', freq('E6'), t, 0.02, 0.05, sfxBus); break;
    case 'confirm': seq([['E5', 0.05], ['A5', 0.08]], 'p25', 0.22, 0.05); break;
    case 'cancel': seq([['A4', 0.05], ['E4', 0.08]], 'p25', 0.2, 0.05); break;
    case 'bump': tone('tri', 90, t, 0.06, 0.25, sfxBus); break;
    case 'door': drum('s', t, sfxBus, 0.6); tone('tri', 120, t, 0.12, 0.3, sfxBus); break;
    case 'step': drum('h', t, sfxBus, 0.25); break;
    case 'chest': seq([['C5', 0.06], ['E5', 0.06], ['G5', 0.06], ['C6', 0.2]], 'p25', 0.22, 0.07); break;
    case 'item': seq([['G5', 0.06], ['B5', 0.06], ['D6', 0.18]], 'p50', 0.2, 0.08); break;
    case 'hit': drum('s', t, sfxBus, 1.2); tone('p50', 180, t, 0.06, 0.25, sfxBus); break;
    case 'bighit': drum('k', t, sfxBus, 1.5); drum('s', t + 0.02, sfxBus, 1.5); tone('sawtooth', 70, t, 0.2, 0.3, sfxBus); break;
    case 'clang': bellTone(t, 520, 0.5); drum('s', t, sfxBus, 0.8); break;
    case 'heal': seq([['C5', 0.08], ['E5', 0.08], ['G5', 0.08], ['C6', 0.08], ['E6', 0.2]], 'p12', 0.18, 0.05); break;
    case 'heat': { const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(2400, t + 0.4); const g = ctx.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.35, t + 0.2); g.gain.linearRampToValueAtTime(0.001, t + 0.6); s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + 0.65); break; }
    case 'hook': seq([['C4', 0.04], ['G4', 0.04], ['C5', 0.06]], 'p50', 0.2, 0.03); drum('h', t + 0.1, sfxBus); break;
    case 'brace': tone('p50', 220, t, 0.1, 0.2, sfxBus); tone('p50', 330, t + 0.05, 0.12, 0.15, sfxBus); break;
    case 'miss': seq([['E4', 0.05], ['C4', 0.1]], 'p12', 0.15, 0.06); break;
    case 'windup': seq([['C4', 0.05], ['C#4', 0.05], ['D4', 0.05], ['D#4', 0.05], ['E4', 0.15]], 'p25', 0.15, 0.05); break;
    case 'levelup': seq([['C5', 0.08], ['E5', 0.08], ['G5', 0.08], ['C6', 0.08], ['G5', 0.08], ['C6', 0.3]], 'p50', 0.2, 0.08); break;
    case 'encounter': seq([['A4', 0.04], ['E5', 0.04], ['A5', 0.04], ['E5', 0.04], ['A5', 0.04], ['E6', 0.12]], 'p25', 0.2, 0.035); break;
    case 'splash': { drum('s', t, sfxBus, 0.8); drum('h', t + 0.05, sfxBus, 1.5); break; }
    case 'thaw': seq([['G4', 0.1], ['B4', 0.1], ['D5', 0.1], ['G5', 0.3]], 'p12', 0.15, 0.1); break;
    case 'pump': for (let i = 0; i < 4; i++) { tone('tri', 70 + i * 6, t + i * 0.18, 0.12, 0.35, sfxBus); drum('h', t + i * 0.18 + 0.09, sfxBus); } break;
    case 'save': seq([['E5', 0.1], ['G#5', 0.1], ['B5', 0.1], ['E6', 0.3]], 'p12', 0.18, 0.09); bellTone(t + 0.35, 330, 0.25); break;
    case 'toll': bellTone(t, 98, 0.9); break;
    case 'tollFar': bellTone(t, 82, 0.45); break;
    case 'thunder': { const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300; const g = ctx.createGain(); g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.6); s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + 1.7); break; }
    case 'roar': { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(160, t); o.frequency.linearRampToValueAtTime(60, t + 0.8); const g = ctx.createGain(); g.gain.setValueAtTime(0.3, t); g.gain.linearRampToValueAtTime(0.001, t + 0.9); o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.95); break; }
    case 'ball': tone('tri', 200, t, 0.05, 0.3, sfxBus); tone('tri', 170, t + 0.15, 0.05, 0.2, sfxBus); tone('tri', 150, t + 0.27, 0.04, 0.1, sfxBus); break;
  }
}
