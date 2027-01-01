/* sound.js — 물레와 젖은 흙의 소리. 모두 WebAudio 합성, 작게 시작한다 */
import { S } from "./gem.js"; let ac, out, hum, wet;
const NB = new WeakMap(), noise = (a) => { if (!NB.has(a)) { const b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0); let s = 23, p = 0; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; const w = s / 2147483648; p = p * 0.86 + w * 0.14; d[i] = p * 2.4; } NB.set(a, b); } return NB.get(a); };
/** 어느 AudioContext에도 쓸 수 있는 소리(영상도 이것을 쓴다): (ac, 나갈 곳, 시각, …) */
export const V = {
  tone(a, o, at, f0, f1, g, len, type = "sine", att = 0.006) { const q = a.createOscillator(), e = a.createGain(); q.type = type; q.frequency.setValueAtTime(f0, at); q.frequency.exponentialRampToValueAtTime(f1, at + len); e.gain.setValueAtTime(0.0001, at); e.gain.exponentialRampToValueAtTime(g, at + att); e.gain.exponentialRampToValueAtTime(0.0001, at + len); q.connect(e).connect(o); q.start(at); q.stop(at + len + 0.03); },
  hiss(a, o, at, f, q, g, len, f1 = f, att = 0.3) { const u = a.createBufferSource(), b = a.createBiquadFilter(), e = a.createGain(); u.buffer = noise(a); u.loop = true; b.type = "bandpass"; b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(f1, at + len); b.Q.value = q; e.gain.setValueAtTime(0.0001, at); e.gain.linearRampToValueAtTime(g, at + len * att); e.gain.linearRampToValueAtTime(0.0001, at + len); u.connect(b).connect(e).connect(o); u.start(at, (at * 0.37) % 1.5); u.stop(at + len + 0.02); },
  /** 구운 그릇을 손톱으로 튕긴 소리 */
  ping(a, o, at, m = 79, g = 0.14, len = 1.5) { const f = 440 * 2 ** ((m - 69) / 12); V.tone(a, o, at, f, f * 0.999, g, len); V.tone(a, o, at, f * 2.71, f * 2.7, g * 0.35, len * 0.5); V.tone(a, o, at, f * 5.2, f * 5.18, g * 0.12, len * 0.2); },
  pat(a, o, at, g = 1) { V.tone(a, o, at, 120, 64, 0.26 * g, 0.16); V.hiss(a, o, at, 420, 0.8, 0.3 * g, 0.09, 200, 0.1); },
  dip(a, o, at) { V.hiss(a, o, at, 900, 0.8, 0.22, 0.35, 1900); [0.05, 0.16, 0.24].forEach((d, i) => V.tone(a, o, at + d, 420 + i * 130, 780 + i * 160, 0.05, 0.1)); },
  slice(a, o, at) { V.hiss(a, o, at, 2600, 2, 0.12, 0.3, 1500); V.pat(a, o, at + 0.28, 0.4); },
  slump(a, o, at) { V.hiss(a, o, at, 300, 0.7, 0.5, 0.9, 110, 0.2); V.tone(a, o, at + 0.1, 92, 44, 0.3, 0.7); V.pat(a, o, at + 0.55, 1); },
  pour(a, o, at, len = 1.8) { V.hiss(a, o, at, 700, 1.6, 0.16, len, 1700, 0.15); for (let i = 0; i < len * 9; i++) V.tone(a, o, at + 0.08 + i / 9 + ((i * 37) % 11) / 150, 380 + ((i * 53) % 9) * 60 + i * 9, 700 + i * 12, 0.022, 0.08); },
  kiln(a, o, at, len = 2) { V.hiss(a, o, at, 130, 0.6, 0.5, len, 190, 0.4); for (let i = 0; i < len * 6; i++) V.hiss(a, o, at + 0.2 + i / 6 + ((i * 29) % 7) / 60, 2400 + ((i * 71) % 5) * 400, 3, 0.05, 0.03); },
  win(a, o, at) { [67, 74, 79, 83].forEach((m, i) => V.ping(a, o, at + i * 0.17, m, 0.11, 1.8)); }, no(a, o, at) { V.pat(a, o, at, 0.7); V.tone(a, o, at + 0.05, 180, 140, 0.08, 0.3, "triangle"); }, tap(a, o, at) { V.pat(a, o, at, 0.35); },
};
export function wake() { if (ac) return void ac.resume?.(); try { ac = new AudioContext(); const c = ac.createDynamicsCompressor(); c.threshold.value = -20; c.ratio.value = 8; out = ac.createGain(); out.gain.value = 0; out.connect(c).connect(ac.destination); const loop = (f, q) => { const u = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); u.buffer = noise(ac); u.loop = true; b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; u.connect(b).connect(g).connect(out); u.start(); return { g, b }; }; hum = loop(95, 1.2); wet = loop(620, 1.1); level(); } catch { ac = null; } }
export const level = () => { if (ac) out.gain.setTargetAtTime(S.mute ? 0 : S.vol, ac.currentTime, 0.08); };
/** 물레 도는 소리와 손이 흙을 스치는 소리를 지금 빠르기에 맞춘다 */
export const air = (turning, rub) => { if (!ac) return; const t = ac.currentTime; hum.g.gain.setTargetAtTime(0.32 * turning, t, 0.3); wet.g.gain.setTargetAtTime(Math.min(0.4, rub * 0.05), t, 0.07); wet.b.frequency.setTargetAtTime(420 + Math.min(700, rub * 45), t, 0.1); };
export const sfx = (n, ...a) => { if (ac && !S.mute) try { V[n](ac, out, ac.currentTime + 0.01, ...a); } catch {} };
