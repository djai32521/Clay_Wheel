/* tasks.js — 가마 선반에 놓을 아홉 자리. 목표, 판정, 본보기 모양이 여기 있다. 판정에 쓰는 수는 모두 clay.js가 그릇에서 잰 값이다 */
import { N, lump, holds, fired, overlap, outerAt, innerAt, mouth, thinnest, strain, open, fill, SHRINK, K3, RHO, scaled } from "./clay.js";
const { min, max, abs, sin, PI, sqrt, hypot, floor } = Math, ss = (u) => { u = min(1, max(0, u)); return u * u * (3 - 2 * u); }, R1 = (v) => Math.round(v * 10) / 10, R2 = (v) => Math.round(v * 100) / 100;
export const SHAPE = {
  cup: { H: 9.5, out: (z) => 3.3 + 1.15 * ss(z / 9.5), th: () => 0.6 },
  water: { H: 9.4, out: (z) => 3.5 + 0.35 * sin((PI * z) / 9.4), th: () => 0.5 },
  tall: { H: 21.9, out: (z) => 4.3 - 0.45 * sin((PI * z) / 21.9), th: (z) => 0.64 - 0.012 * z },
  lid: { H: 7.4, out: (z) => 3.9 + 1.95 * ss(z / 6.4), th: () => 0.55 },
  shard: { H: 12, out: (z) => (z < 9 ? 3.1 + 2.5 * sin(PI * (z / 9) ** 0.85 * 0.86) : 3.1 + 2.5 * sin(PI * 0.86) + 0.55 * ss((z - 9) / 3)), th: () => 0.6 },
  light: { H: 8.5, out: (z) => 4.3 + 0.85 * ss(z / 7), th: (z) => 0.5 - 0.012 * z },
  jug: { H: 13.5, out: (z) => 3.9 + 1.7 * sin(PI * min(1, z / 11.5) * 0.9) - (z > 11 ? 0 : 0), th: (z) => 0.55 - 0.02 * z },
};
SHAPE.jug.out = (z) => 3.9 + 1.75 * sin(PI * 0.88 * min(1, z / 11)) + 0.25 * ss((z - 11) / 2.5);
export const LID = { lo: 9.1, hi: 9.5, d: 9 }, SHARD_R = Math.max(...[...Array(120)].map((_, i) => SHAPE.shard.out(i / 10)));
/** 과제: clay = 흙의 무게(g), R = 덩이의 밑 반지름, dips = 물 묻히기 횟수 */
export const TASKS = [
  { id: "cup", clay: 320, R: 3.9, goal: SHAPE.cup }, { id: "water", clay: 340, R: 3.9, goal: SHAPE.water, ml: 300, tol: 12, pours: 3 }, { id: "lid", clay: 420, R: 4.3, goal: SHAPE.lid },
  { id: "shard", clay: 560, R: 4.3, goal: SHAPE.shard }, { id: "light", clay: 500, R: 4.4, goal: SHAPE.light, ml: 350, most: 300, pick: [180, 600, 20], best: 300 },
  { id: "jug", clay: 560, R: 4.4, goal: SHAPE.jug, ml: 300 }, { id: "tall", clay: 680, R: 4.5, goal: SHAPE.tall, top: 21, dips: 5 }, { id: "glaze" }, { id: "free", clay: 800, R: 4.6, pick: [300, 1400, 50], goal: null },
];
export const task = (id) => TASKS.find((t) => t.id === id);
export const clayOf = (S) => { let v = S.cut; for (let i = 0; i < N; i++) v += S.v[i]; return v * RHO; };

/* ── 물 따르기 ── 귀때(주둥이)는 입술을 당겨 만든다: L = 당긴 길이(cm), d = 끝을 숙인 각(도) */
export const CUP = { x: 11.6, r: 2.3, y: 7.5 };
export const lipT = (S) => { let s = 0, n = 0; for (let i = N - 1; i >= 0 && S.top - S.z[i] < 0.8; i--) { s += S.b[i] - S.a[i]; n++; } return s / max(1, n); };
/** 물길: 좁은 귀때를 한 번에 40 mL/s로 넘는 물의 두께와 빠르기(끝에서의 깊이 0.715·임계 깊이), 입술을 타고 도는지, 어디에 떨어지는지 */
export function pour(S, { L, d }) {
  const Q = 40, g = 981, w = 2.4 - 0.45 * L, yc = (((Q / w) ** 2) / g) ** (1 / 3), h = 0.715 * yc, v = Q / (w * h), e = max(0.12, lipT(S) * (1 - 0.2 * L)), a = (d * PI) / 180, We = (v * v * h) / 72, hold = (We * h) / e * (1 + 1.2 * sin(a)), vx = v * Math.cos(a), vy = v * sin(a), T = (-vy + sqrt(vy * vy + 2 * g * CUP.y)) / g, lip = S.b[N - 1] + L, x = lip + vx * T;
  return { w, h, v, e, hold, clean: L >= 0.6 && hold >= 45, x, lip, T, vx, vy, in: abs(x - CUP.x) <= 1.3 };
}
/* ── 유약 ── line = 담근 높이(cm, 구운 크기), coats = 바른 횟수, heat = 불의 세기 1~5. 둘레 192칸마다 흘러내린 끝의 높이 */
export const NC = 192, noise = (seed) => { const n = 17, r = [...Array(n)].map((_, i) => { const x = sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453; return x - floor(x); }); return [...Array(NC)].map((_, c) => { const u = (c / NC) * n, i = floor(u), f = u - i, s = f * f * (3 - 2 * f), a = r[i % n], b = r[(i + 1) % n], m = a + (b - a) * s; return 0.82 + 0.36 * m * m + 0.12 * (1 - abs(2 * f - 1)) ** 1.5 * (i % 2 ? 1 : 0.3); }); };
export const run = (coats, heat, k = 1) => 0.5 * (coats * k) ** 2 * (0.4 + 0.2 * heat);
export function melt(S, { line, coats, heat, seed = 7 }) {
  const n = 240, c = [0], Z = [], top = min(line, S.top), K = noise(seed); for (let i = 0; i <= n; i++) Z.push(top * (1 - i / n)); for (let i = 1; i <= n; i++) { const dz = Z[i - 1] - Z[i], dr = outerAt(S, Z[i - 1]) - outerAt(S, Z[i]), q = hypot(dz, dr); c.push(c[i - 1] + (q * q) / dz); }
  return Float32Array.from(K, (k) => { const B = run(coats, heat, k); if (c[n] <= B) return 0; let i = 1; while (c[i] < B) i++; const u = (B - c[i - 1]) / (c[i] - c[i - 1]); return Z[i - 1] + (Z[i] - Z[i - 1]) * u; });
}
export const band = (S) => { const c = S.top * 0.36; return [R1(c - 1.05), R1(c + 1.05)]; };
export function glazeJudge(S, g) { const E = melt(S, g), [lo, hi] = band(S); let k = 0, s = 0, low = 99; for (const e of E) { if (e >= lo && e <= hi) k++; s += e; low = min(low, e); } const mean = s / NC; return { E, share: k / NC, mean, low, len: min(g.line, S.top) - mean, ok: k / NC >= 0.75 && low >= 0.4 && min(g.line, S.top) - mean >= 2.5, lo, hi }; }

/** 판정. S는 젖은 그릇, x는 곁들인 것(따를 물, 귀때, 유약). ok와 함께 까닭을 말할 수 있는 수를 모두 돌려준다 */
export function judge(id, S, x = {}) {
  const t = task(id), o = { id }, hole = open(S) < N; strain(S); o.stand = S.worst <= 1;
  if (!hole && id !== "glaze") return { ...o, ok: false, why: "solid" };
  const F = fired(S);
  if (id === "cup") { o.fit = overlap(S, t.goal.out, t.goal.H); o.H = S.top; o.ok = o.fit >= 0.9; o.why = o.ok ? "ok" : abs(S.top - t.goal.H) > 0.9 ? (S.top > t.goal.H ? "high" : "low") : "shape"; }
  if (id === "water") { o.ml = holds(S); o.d = o.ml - t.ml; o.ok = abs(o.d) <= t.tol; o.why = o.ok ? "ok" : o.d > 0 ? "more" : "less"; }
  if (id === "tall") { o.H = S.top; o.ok = S.top >= t.top; o.why = o.ok ? "ok" : "low"; }
  if (id === "lid") { o.wet = mouth(S) * 2; o.d = o.wet * SHRINK; o.H = F.top; o.ok = o.d >= LID.lo && o.d <= LID.hi && F.top >= 5; o.why = o.ok ? "ok" : o.d < LID.lo ? "small" : o.d > LID.hi ? "big" : "low"; }
  if (id === "shard") { let s = 0, n = 0, w = 0, wz = 0; for (let z = 0.4; z < min(S.top, t.goal.H); z += 0.1) { const d = outerAt(S, z) - t.goal.out(z); s += abs(d); n++; if (abs(d) > abs(w)) { w = d; wz = z; } } o.mean = s / n; o.worst = w; o.z = wz; o.dH = S.top - t.goal.H; o.ok = o.mean <= 0.24 && abs(w) <= 0.65 && abs(o.dH) <= 0.5; o.why = o.ok ? "ok" : abs(o.dH) > 0.5 ? (o.dH > 0 ? "high" : "low") : w > 0 ? "out" : "in"; }
  if (id === "light") { o.ml = holds(F); o.g = clayOf(S); o.ok = o.ml >= t.ml && o.g <= t.most + 1; o.why = o.ok ? "ok" : o.g > t.most + 1 ? "heavy" : "less"; }
  if (id === "jug") { o.ml = holds(F); Object.assign(o, pour(F, x.spout ?? { L: 0, d: 0 })); o.ok = o.clean && o.in && o.ml >= t.ml; o.why = o.ok ? "ok" : o.ml < t.ml ? "less" : !o.clean ? "drip" : o.x < CUP.x ? "near" : "far"; }
  if (id === "glaze") { Object.assign(o, glazeJudge(F, x.glaze)); o.why = o.ok ? "ok" : o.low < 0.4 ? "shelf" : o.len < 2.5 ? "short" : o.mean > (o.lo + o.hi) / 2 ? "above" : "below"; }
  if (id === "free") { o.ok = true; o.why = "ok"; }
  if (!o.stand && id !== "glaze") { o.ok = false; o.why = "fall"; }
  return o;
}
export const start = (id, g) => { const t = task(id); return lump(g ?? t.best ?? t.clay, t.R); };
/** 유약 자리에서 쓸 기본 그릇: 키 큰 그릇을 아직 안 만들었을 때 */
export { ss, R1, R2, fill, innerAt, thinnest, K3, scaled };
