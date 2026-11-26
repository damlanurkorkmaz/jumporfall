/** Dosyasız WebAudio ses efektleri, hafif fon müziği ve titreşim. */
import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle } from "@capacitor/haptics";

let ac: AudioContext | null = null;
let master: GainNode | null = null;
export const prefs = { sfx: true, music: true, vibration: true };

function ctx(): AudioContext | null {
  try {
    if (!ac) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.9;
      master.connect(ac.destination);
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  } catch { return null; }
}

function tone(f: number, f2: number, d: number, type: OscillatorType, v: number, st = 0, out?: AudioNode) {
  const a = ctx(); if (!a || !master) return;
  const t = a.currentTime + st, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(out || master); o.start(t); o.stop(t + d + 0.03);
}

function noise(d: number, v: number, freq: number) {
  const a = ctx(); if (!a || !master) return;
  const b = a.createBuffer(1, Math.floor(a.sampleRate * d), a.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b; f.type = "lowpass"; f.frequency.value = freq; g.gain.value = v;
  s.connect(f).connect(g).connect(master); s.start();
}

export type Sfx = "jump" | "land" | "coin" | "crash" | "quake" | "win" | "tap" | "lose" | "buy";
export function sfx(k: Sfx): void {
  if (!prefs.sfx) return;
  switch (k) {
    case "jump": tone(320, 640, 0.14, "square", 0.045); break;
    case "land": tone(170, 70, 0.12, "triangle", 0.2); break;
    case "tap": tone(600, 500, 0.06, "triangle", 0.08); break;
    case "coin": tone(988, 988, 0.07, "square", 0.04); tone(1319, 1319, 0.16, "square", 0.04, 0.07); break;
    case "crash": noise(0.35, 0.5, 1400); tone(420, 50, 0.8, "sawtooth", 0.035, 0.05); break;
    case "quake": noise(0.7, 0.6, 300); break;
    case "win": [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.2, "square", 0.045, i * 0.1)); break;
    case "lose": [392, 330, 262].forEach((f, i) => tone(f, f * 0.98, 0.25, "triangle", 0.12, i * 0.16)); break;
    case "buy": [659, 880, 1175].forEach((f, i) => tone(f, f, 0.14, "square", 0.04, i * 0.07)); break;
  }
}

/**
 * Düşerken "aaağğ" çığlığı: testere dişi dalga, "a" ünlüsünün formantlarından geçer;
 * perde önce hafifçe yükselir sonra aşağı kayar, ses düştükçe kısılıp boğuklaşır.
 * pitch: karakterin ses perdesi (1 = Pofuduk).
 */
export function scream(pitch = 1, out?: AudioNode): void {
  if (!prefs.sfx) return;
  const a = out ? (out.context as AudioContext) : ctx(); if (!a || !(out || master)) return;
  const t = a.currentTime + 0.02, dur = 1.05, f0 = 470 * pitch;
  const o = a.createOscillator(); o.type = "sawtooth";
  o.frequency.setValueAtTime(f0, t);
  o.frequency.linearRampToValueAtTime(f0 * 1.12, t + 0.14);
  o.frequency.exponentialRampToValueAtTime(f0 * 0.3, t + dur);
  const lfo = a.createOscillator(), lg = a.createGain(); // titreme
  lfo.frequency.value = 7.5; lg.gain.value = f0 * 0.045; lfo.connect(lg).connect(o.frequency);
  const mix = a.createGain(); mix.gain.value = 1;
  for (const [f, q, g] of [[820, 6, 1], [1200, 8, 0.7], [2600, 10, 0.25]] as const) { // "a" ünlüsü
    const bp = a.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f * (0.85 + 0.15 * pitch); bp.Q.value = q;
    const bg = a.createGain(); bg.gain.value = g; o.connect(bp).connect(bg).connect(mix);
  }
  const lp = a.createBiquadFilter(); lp.type = "lowpass"; // uzaklaştıkça boğuklaşır
  lp.frequency.setValueAtTime(6000, t); lp.frequency.exponentialRampToValueAtTime(700, t + dur);
  const env = a.createGain();
  env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(0.5, t + 0.04);
  env.gain.setValueAtTime(0.5, t + 0.3); env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  mix.connect(lp).connect(env).connect(out || master!);
  o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
}

export function vibrate(kind: "fall" | "quake" | "light"): void {
  if (!prefs.vibration) return;
  if (Capacitor.isNativePlatform()) {
    const style = kind === "light" ? ImpactStyle.Light : ImpactStyle.Heavy;
    Haptics.impact({ style }).catch(() => {});
    if (kind === "quake") setTimeout(() => Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {}), 120);
    return;
  }
  try { navigator.vibrate?.(kind === "quake" ? [60, 40, 60] : kind === "fall" ? 140 : 15); } catch { /* yoksay */ }
}

/* ---------- Fon müziği: pentatonik, yumuşak, döngülü ---------- */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
const CHORDS = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]]; // C, Am, F, G
let musicGain: GainNode | null = null, timer = 0, step = 0, nextAt = 0, mode: "menu" | "game" = "menu";
const hz = (semi: number) => 261.63 * Math.pow(2, semi / 12);

function schedule() {
  const a = ac; if (!a || !musicGain) return;
  const bpm = mode === "game" ? 112 : 92, spb = 60 / bpm / 2;
  while (nextAt < a.currentTime + 0.25) {
    const bar = Math.floor(step / 8) % 4, chord = CHORDS[bar], st = nextAt - a.currentTime;
    if (step % 8 === 0) tone(hz(chord[0] - 12), hz(chord[0] - 12), spb * 3.5, "triangle", 0.09, st, musicGain);
    if (step % 8 === 4) tone(hz(chord[2] - 12), hz(chord[2] - 12), spb * 2, "triangle", 0.06, st, musicGain);
    const pick = step % 2 === 0 ? chord[(step / 2) % 3] + 12 : SCALE[(step * 5 + bar) % SCALE.length];
    if (step % 8 !== 7) tone(hz(pick), hz(pick), spb * 0.9, "sine", step % 2 ? 0.025 : 0.04, st, musicGain);
    nextAt += spb; step++;
  }
}

export function music(on: boolean, m: "menu" | "game" = mode): void {
  mode = m;
  const a = ctx(); if (!a || !master) return;
  if (!musicGain) { musicGain = a.createGain(); musicGain.gain.value = 0.5; musicGain.connect(master); }
  if (on && prefs.music && !document.hidden) {
    if (!timer) { nextAt = a.currentTime + 0.05; timer = window.setInterval(schedule, 100); }
  } else if (timer) { clearInterval(timer); timer = 0; }
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) { if (timer) { clearInterval(timer); timer = 0; } ac?.suspend().catch(() => {}); }
  else { ac?.resume().catch(() => {}); music(true); }
});
