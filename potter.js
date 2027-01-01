/* potter.js — 본보기 손. 목표 모양을 보고 다음 손길(손의 종류와 지나갈 길)을 정한다. 귀띔, 시범, 답 검사, 영상이 모두 이것을 쓴다. 흙은 clay.js의 stroke로만 움직인다 */
import { N, FLOOR, trim, outerAt, innerAt, holds, open, floorT, strain, stroke, fill, SHRINK, fired } from "./clay.js"; import { task, start, judge, pour, glazeJudge, CUP } from "./tasks.js";
const { min, max, abs } = Math, mix = (a, b, u) => a + (b - a) * u, R2 = (p) => p.map((q) => q.map((v) => +v.toFixed(2)));
/** goal = { H, out(z), th(z), floor } 젖은 흙의 크기. 다음 손길 하나 { kind, pts, why } 또는 null(다 됨) */
export function next(S, goal, tol = 0.12) {
  const { H, out } = goal, th = goal.th ?? (() => 0.5), inn = (z) => max(0.5, out(min(z, H)) - th(min(z, H))), fl = goal.floor ?? FLOOR + 0.05, f = open(S), T = S.top, thick = (z) => outerAt(S, z) - innerAt(S, z);
  if (S.wet < 0.16) return { kind: "water", why: "water" };
  if (f >= N || floorT(S) > fl + 0.35) { // 덩이가 넓적하면 먼저 모으고, 가운데를 눌러 구멍을 낸다
    const b0 = outerAt(S, T * 0.3); if (b0 > out(0.3) + 0.7 && T < H * 0.75) return { kind: "pinch", pts: R2([[out(0.3), 0.8], [out(0.3), T + 0.8]]), why: "cone" };
    return { kind: "in", pts: R2([[0.2, T + 0.6], [0.2, fl]]), why: "open" }; }
  const r0 = min(inn(1), 4.2), a0 = innerAt(S, fl + 0.5); let fat = 0, z0 = 0, z1 = T; const k = max(1, H / T); for (let z = fl + 0.9; z < T - 0.4; z += 0.25) { const d = thick(z) - th(min(H, z * k)) * 1.15; if (d > 0.03) { z0 ||= z; z1 = z; } fat = max(fat, d); }
  if (a0 < r0 - 0.35 && (T < H * 0.9 || fat > 0.5)) return { kind: "in", pts: R2([[min(a0, 1), fl + 0.3], [r0, fl + 0.2]]), why: "wide" };
  if (T > H * 1.25 + 0.5) return { kind: "cut", z: +(H * 1.05).toFixed(2), why: "cut" };
  if (T < H - 0.12 || fat > 0.12) { // 끌어 올리기: 아직 두꺼운 곳부터. 가운데 선은 목표 쪽으로 조금씩
    const part = fat > 0.12 && T > H * 0.75, q = T < H * 0.7 ? 0.35 : 0.7, line = (z) => { const u = min(z, T - 0.1); return mix((innerAt(S, u) + outerAt(S, u)) / 2, (inn(z) + out(min(z, H))) / 2, q); }, p = [], s = part ? max(fl + 0.25, z0 - 0.3) : fl + 0.25, top = part && z1 < T - 1 ? z1 + 0.3 + (z1 - z0) * 0.15 : min(T * 1.35, T + 4);
    for (let z = s; z <= top; z += 0.8) p.push([line(z), z]); p.push([line(top), top]); return { kind: "pinch", pts: R2(p), why: "pull" }; }
  let worst = tol, wz = 0, ws = 0; for (let z = 0.4; z < min(T, H) - 0.1; z += 0.2) { const d = outerAt(S, z) - out(z); if (abs(d) > worst + (z < 0.9 ? 0.3 : 0) && !(d < 0 && z < fl + 0.1)) { worst = abs(d); wz = z; ws = Math.sign(d); } }
  if (!ws) return T > H + 0.12 ? { kind: "cut", z: +H.toFixed(2), why: "cut" } : null;
  // 모양: 벗어난 곳을 안이나 밖에서 목표 선을 따라 훑는다
  let lo = wz, hi = wz; const bad = (z) => z > 0.2 && z < T && Math.sign(outerAt(S, z) - out(min(z, H))) === ws && abs(outerAt(S, z) - out(min(z, H))) > tol * 0.4; while (bad(lo - 0.2)) lo -= 0.2; while (bad(hi + 0.2)) hi += 0.2; const p = [], far = 0.35;
  const sl = (z) => 0.28 * min(1.2, abs(out(min(H, z + 0.2)) - out(max(0, min(H, z - 0.2)))) / 0.4) ** 2; if (ws > 0) { for (let z = max(0.2, lo - far); z <= hi + far + 0.01; z += 0.4) p.push([out(min(z, H)) + sl(z), z]); return { kind: "out", pts: R2(p), why: "trim", z: wz, d: worst }; }
  for (let z = max(fl + 0.05, lo - far); z <= hi + far + 0.01; z += 0.4) p.push([max(0.5, out(min(z, H)) - sl(z) - thick(min(z, T - 0.1))), z]); if (p.length < 2) p.push([p[0][0], p[0][1] + 0.4]); return { kind: "in", pts: R2(p), why: "belly", z: wz, d: worst };
}
export const water = (S, d = 0.3) => { S.wet = min(1, S.wet + d); S.dips++; return S; };
/** 목표에 다다를 때까지 손길을 잇는다. done(S)가 참이면 멈춘다 */
export function make(S, goal, done, most = 60, log = []) {
  for (let n = 0; n < most; n++) { if (done?.(S)) break; const m = next(S, goal, goal.tol); if (!m) break; if (m.kind === "water") water(S); else if (m.kind === "cut") trim(S, m.z); else stroke(S, m.kind, m.pts); log.push(m); } return log;
}
/** 과제를 처음부터 끝까지: 판정에서 모자란 만큼 목표를 조금씩 고쳐 가며 손길을 잇는다 */
export function solve(id, rounds = 8) {
  const t = task(id), S = start(id), log = [], x = {}; let g = { ...t.goal }, off = 0;
  for (let k = 0; k < rounds; k++) { const o = off; make(S, { ...g, out: (z) => t.goal.out(z) + o * min(1, z / 1.5) }, k ? (s) => judge(id, s, x).ok && id !== "jug" : null, 40, log); const j = judge(id, S, x);
    if (id === "jug") { x.spout = spouts(S)[0]; if (x.spout) break; off += 0.05; continue; }
    if (j.ok) break; if (id === "water") off -= j.d / (2 * Math.PI * innerAt(S, 5) * S.top); else if (id === "lid") off += (9.3 / SHRINK - j.wet) / 2; else if (id === "light") off += 0.12; else off += 0.01; }
  return { S, log, x, j: judge(id, S, x) };
}
export const spouts = (S) => { const o = [], F = fired(S); for (let L = 0.6; L <= 2.5; L += 0.1) for (let d = 0; d <= 60; d += 5) { const q = pour(F, { L, d }); if (q.clean && q.in) o.push({ L: +L.toFixed(1), d, m: min(q.hold / 45 - 1, 1.3 - abs(q.x - CUP.x)) }); } return o.sort((a, b) => b.m - a.m); };
export function glazes(F) { const o = []; for (let coats = 1; coats <= 3; coats++) for (let heat = 1; heat <= 5; heat++) for (let l = 20; l <= F.top * 10; l += 2) { const g = { coats, heat, line: l / 10 }, j = glazeJudge(F, g); if (j.ok) o.push({ ...g, m: j.share }); } return o.sort((a, b) => b.m - a.m); }
