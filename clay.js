/* clay.js — 흙. 그릇은 얇은 고리 N장을 쌓은 회전체다. 고리마다 흙의 부피 v가 정해져 있고 절대 바뀌지 않는다.
   손은 고리의 안쪽 반지름 a와 바깥 반지름 b만 바꾸고, 높이 h는 언제나 v = π(b² − a²)h 에서 나온다.
   화면·자·판정·물의 양·줄어들기가 모두 이 세 배열에서 나온다. 길이 cm, 흙 1.9 g/cm³. 난수와 시계를 쓰지 않으므로 같은 손길은 같은 그릇이 된다. */
export const N = 112, RHO = 1.9, DRY = 0.95, FIRE = 0.92, K3 = (DRY * FIRE) ** 3, SHRINK = DRY * FIRE, TMIN = 0.2, TIP = 0.6, FLOOR = 0.6, DS = 0.1, SIG = 0.85, BALL = 0.9;
const PI = Math.PI, { sqrt, exp, abs, min, max } = Math, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
/** 가운데를 잡아 둔 흙덩이: 무게(g)와 밑 반지름 */
export function lump(g, R = 4.4) {
  const V = g / RHO, H = V / (PI * R * R * (1 - 0.5 / 7)), S = { v: new Float64Array(N), a: new Float64Array(N), b: new Float64Array(N), h: new Float64Array(N), z: new Float64Array(N), mark: new Float32Array(N), u: new Float64Array(N), wet: 0.4, sagged: 0, dips: 0, cut: 0 };
  let s = 0; for (let i = 0; i < N; i++) { const u = (i + 0.5) / N; S.u[i] = u * H; S.b[i] = R * sqrt(1 - 0.5 * u ** 6); s += S.b[i] ** 2; }
  const h = V / (PI * s); for (let i = 0; i < N; i++) { S.h[i] = h; S.v[i] = PI * S.b[i] ** 2 * h; } return mid(S);
}
export const copy = (S) => ({ ...S, v: S.v.slice(), a: S.a.slice(), b: S.b.slice(), h: S.h.slice(), z: S.z.slice(), mark: S.mark.slice(), u: S.u.slice() });
/** 고리 가운데의 높이를 다시 쌓는다 */
export const mid = (S) => { let z = 0; for (let i = 0; i < N; i++) { S.z[i] = z + S.h[i] / 2; z += S.h[i]; } S.top = z; return S; };
/** 부피가 그대로이도록 높이를 정한다. 반지름을 바꾼 뒤에는 반드시 이것을 거친다 */
const keep = (S, i) => { if (S.a[i] < 0) S.a[i] = 0; if (S.b[i] < S.a[i] + TMIN) S.b[i] = S.a[i] + TMIN; S.h[i] = S.v[i] / (PI * (S.b[i] ** 2 - S.a[i] ** 2)); };
const strong = (w) => 7.6 * (1 - 0.62 * cl(w, 0, 1)), stiff = (S, i) => cl((S.b[i] - S.a[i]) / ((S.b[i] + S.a[i]) / 2), 0, 1);

/** 고리마다 버티는 정도: 1을 넘으면 주저앉는다. 위에 얹힌 흙의 무게 ÷ 고리의 넓이에, 위쪽 흙이 옆으로 벗어난 만큼과 벽이 얇은 만큼을 더한 간단한 식 */
export function strain(S, out = new Float64Array(N)) {
  let W = 0, M = 0, worst = 0, at = 0; const Y = strong(S.wet);
  for (let i = N - 1; i >= 0; i--) { const { a, b, v } = S, m = (a[i] + b[i]) / 2, t = b[i] - a[i];
    if (W > 0) { const A = PI * (b[i] ** 2 - a[i] ** 2), lean = a[i] > 0 ? abs(M / W - m) / t : 0, slim = a[i] > 0 ? min(1, t / m / 0.15) : 1; out[i] = ((W * RHO * 981 * 1e-4) / A) * (1 + 0.17 * lean) / (Y * slim); } else out[i] = 0;
    if (out[i] > worst) { worst = out[i]; at = i; } W += v[i]; M += v[i] * m; }
  S.worst = worst; S.weak = at; return out;
}
const Q = new Float64Array(N);
/** 못 버티는 고리가 눌려 낮고 두꺼워진다(부피는 그대로). 한 번에 조금씩. 움직였으면 true */
export function sag(S) {
  strain(S, Q); if (S.worst <= 1) return false; let W = 0, M = 0;
  for (let i = N - 1; i >= 0; i--) { const m = (S.a[i] + S.b[i]) / 2, v = S.v[i], q = Q[i];
    if (q > 1 && S.a[i] > 0) { const d = min(q - 1, 1.2), h = S.h[i] * (1 - 0.05 * d - 0.012), lean = W ? cl(M / W - m, -1, 1) : 0, m2 = max(0.7, m + 0.05 * d * lean), t = v / (2 * PI * m2 * h); S.a[i] = max(0.25, m2 - t / 2); S.b[i] = sqrt(S.a[i] ** 2 + v / (PI * h)); keep(S, i); S.sagged += d * 0.01; }
    W += v; M += v * m; }
  even(S, 0, N - 1, 0.12); mid(S); return true;
}
export const settle = (S, most = 600) => { let n = 0; while (n < most && sag(S)) n++; return n; };
/** 이웃 고리와 이어지게 살짝 고른다 */
function even(S, i0, i1, k, K = null) {
  const { a, b } = S; let pa = a[max(0, i0 - 1)], pb = b[max(0, i0 - 1)];
  for (let i = max(1, i0); i <= min(N - 2, i1); i++) { const q = k * (K ? K[i] : 1), ca = a[i], cb = b[i]; b[i] = cb + q * (pb + b[i + 1] - 2 * cb); if (ca > 0 && pa > 0 && a[i + 1] > 0) a[i] = ca + q * (pa + a[i + 1] - 2 * ca); pa = ca; pb = cb; keep(S, i); }
}
const KN = new Float64Array(N);
/** 손길 한 걸음(DS cm). inn·out = [반지름, 높이] 안·밖 손가락, pinch = [반지름, 높이, 오른 거리] 두 손으로 집기, press = 누르는 높이 */
export function touch(S, { inn, out, pinch, press }) {
  const { a, b, v, z } = S, dry = S.wet < 0.12, eff = dry ? 0.35 : 1; KN.fill(0); const k = (i, c, s = SIG) => exp(-(((z[i] - c) / s) ** 2));
  if (pinch) { const [r, c, up] = pinch; for (let i = 0; i < N; i++) { const K = k(i, c) * eff; if (K < 0.01) continue; KN[i] = max(KN[i], K);
    if (a[i] > 0) { const t = b[i] - a[i], m = (a[i] + b[i]) / 2, t2 = max(min(t, TMIN + 0.04), t * (1 - 0.3 * K * up)), m2 = max(t2 / 2 + 0.3, m + K * 0.16 * cl(r - m, -0.5, 0.5)); a[i] = m2 - t2 / 2; b[i] = m2 + t2 / 2; } else if (z[i] > FLOOR) b[i] = max(1, b[i] * (1 - 0.1 * K * up)); } }
  if (inn) { const r = inn[0], c = max(inn[1], FLOOR); for (let i = 0; i < N; i++) { if (a[i] <= 0 && z[i] < c) continue; const K = k(i, c) * eff, m = (a[i] + b[i]) / 2, d = stiff(S, i); let a2 = a[i]; if (z[i] >= c && a2 < TIP) a2 = TIP; const ra = r - BALL * (z[i] - c) ** 2; if (a2 < ra) a2 += 0.3 * K * (ra - a2); if (a2 <= a[i]) continue; KN[i] = max(KN[i], K);
    const b0 = b[i], h0 = S.h[i]; let b2 = b0; for (let n = 0; n < 2; n++) b2 = sqrt(a2 * a2 + v[i] / (PI * h0 * (m / max(m, (a2 + b2) / 2)) ** 0.35)); a[i] = a2; b[i] = max(a2 + TMIN, b0 + (1 - 0.75 * d) * (b2 - b0)); if (out) { const Ko = k(i, out[1]); if (b[i] > out[0]) b[i] = max(a2 + TMIN, b[i] - Ko * (b[i] - max(out[0], b0 - 0.05))); } } }
  if (out) { const [r0, c] = out; for (let i = 0; i < N; i++) { const K = k(i, c) * eff, r = r0 + BALL * (z[i] - c) ** 2; if (K < 0.01 || b[i] <= r) continue; KN[i] = max(KN[i], K); const b0 = b[i], m = (a[i] + b0) / 2, b2 = max(0.9, b0 - 0.3 * K * (b0 - r));
    if (a[i] > 0) { const d = stiff(S, i), h = S.h[i] * (m / max(0.5, m - (b0 - b2))) ** 0.35, free = sqrt(max(0.01, b2 * b2 - v[i] / (PI * h))); let a2 = a[i] - (1 - 0.6 * d) * max(0, a[i] - free); a2 = max(0.35, a2); if (inn) a2 = max(a2, min(a[i], b2 - TMIN)); a[i] = min(a2, a[i]); } b[i] = b2; } }
  if (press !== undefined && S.top > press) { const f = S.top, D = max(3, f * 0.55); let need = min(f - press, 0.12); const d = need / (D / 2); for (let i = N - 1; i >= 0 && f - z[i] < D; i--) { const q = 1 - d * (1 - (f - z[i]) / D), A = v[i] / (S.h[i] * q); KN[i] = 1; if (a[i] > 0) { const m = (a[i] + b[i]) / 2, t = A / (2 * PI * m); a[i] = max(0.35, m - t / 2); b[i] = sqrt(a[i] ** 2 + A / PI); } else b[i] = sqrt(A / PI); } }
  // 바닥은 벽 밑동을 따라 넓어진다(그만큼 얇아지고, 0.35 cm 아래로는 안 된다)
  let f = 0; while (f < N && a[f] <= 0) f++; if (f && f < N) { const th = z[f] - S.h[f] / 2, w = b[min(N - 1, f + 2)]; if (th > 0.35) for (let i = 0; i < f; i++) if (b[i] < w - 0.6) b[i] += 0.25 * min(0.2, w - 0.6 - b[i]); }
  for (let i = 0; i < N; i++) keep(S, i); let i0 = N, i1 = 0; for (let i = 0; i < N; i++) if (KN[i] > 0.02) { i0 = min(i0, i); i1 = i; S.mark[i] += (1 - S.mark[i]) * 0.3 * KN[i]; } if (i1 >= i0) even(S, i0, i1, 0.16, KN); slope(S); mid(S); S.wet = max(0, S.wet - 0.0008); if (sag(S)) S.fell = true; return S;
}
/** 너무 누운 벽은 이어지지 않으므로 이웃과의 차이를 줄인다 */
function slope(S) { const { a, b, h } = S; for (let i = 1; i < N; i++) { if (a[i - 1] <= 0) continue; const lim = 3.2 * (h[i] + h[i - 1]) / 2 + 0.02, m0 = (a[i - 1] + b[i - 1]) / 2, m1 = (a[i] + b[i]) / 2, d = m1 - m0; if (abs(d) > lim) { const e = (abs(d) - lim) * Math.sign(d) * 0.5; a[i] = max(0.35, a[i] - e); b[i] -= e; keep(S, i); } } }
/** 손가락을 옮긴다. 지나간 길을 DS마다 나누므로 빠르게 긋든 천천히 긋든 같은 결과가 된다. F = { kind, r, z } (kind: in·out·pinch·press), others = 함께 대고 있는 손가락 */
export function glide(S, F, r, z, others = []) {
  const act = {}; for (const o of others) if (o !== F && (o.kind === "in" || o.kind === "out")) act[o.kind === "in" ? "inn" : "out"] = [o.r, o.z];
  for (;;) { const dx = r - F.r, dz = z - F.z, d = Math.hypot(dx, dz); if (d < DS) return S; F.r += (dx / d) * DS; F.z += (dz / d) * DS; const q = [max(0, F.r), max(0, F.z)]; touch(S, { ...act, ...(F.kind === "in" ? { inn: q } : F.kind === "out" ? { out: q } : F.kind === "pinch" ? { pinch: [...q, abs(dz / d) * DS] } : { press: q[1] }) }); }
}
/** 한 번의 손길: pts = [[반지름, 높이], …] */
export function stroke(S, kind, pts) { const F = { kind, r: pts[0][0], z: pts[0][1] }; for (const [r, z] of pts.slice(1)) glide(S, F, r, z); settle(S); return S; }
/** 어디를 눌렀나로 손을 고른다: 빈 속과 덩이의 윗면은 안 손가락, 바깥은 밖 손가락, 벽은 두 손 */
export function guess(S, r, z) { if (z > S.top) return r < innerAt(S, S.top) + 0.25 || S.a[N - 1] <= 0 ? "in" : "press"; let i = 0; while (i < N - 1 && S.z[i] + S.h[i] / 2 < z) i++; if (S.a[i] <= 0) return r > S.b[i] - 0.35 ? "out" : "in"; return r < S.a[i] - 0.05 ? "in" : r > S.b[i] + 0.12 ? "out" : "pinch"; }

/** 바늘로 가장자리를 잘라 낸다. 잘린 흙은 cut에 더하고, 남은 고리는 가장 높은 것부터 둘로 나눠 다시 N장으로 만든다(나눠도 부피의 합은 같다) */
export function trim(S, z) {
  if (z >= S.top || z < 1) return S; const L = []; let y = 0; for (let i = 0; i < N; i++) { const h = S.h[i], q = y >= z ? 0 : min(1, (z - y) / h); if (q > 0.02) L.push({ v: S.v[i] * q, a: S.a[i], b: S.b[i], h: h * q, m: S.mark[i], u: S.u[i], d: 0.1 }); S.cut += q > 0.02 ? S.v[i] * (1 - q) : S.v[i]; y += h; }
  while (L.length < N) { let k = 0; for (let i = 1; i < L.length; i++) if (L[i].h > L[k].h) k = i; const o = L[k], n = L[k + 1], p = L[k - 1], du = n ? (n.u - o.u) / 4 : p ? (o.u - p.u) / 4 : 0; o.v /= 2; o.h /= 2; L.splice(k + 1, 0, { ...o, u: o.u + du }); o.u -= du; }
  L.forEach((o, i) => { S.v[i] = o.v; S.a[i] = o.a; S.b[i] = o.b; S.h[i] = o.h; S.mark[i] = o.m; S.u[i] = o.u; }); return mid(S);
}
/* ── 재기 ── */
export const open = (S) => { let f = 0; while (f < N && S.a[f] <= 0) f++; return f; };
const look = (S, arr, z) => { if (z <= S.z[0]) return arr[0]; for (let i = 1; i < N; i++) if (S.z[i] >= z) { const u = (z - S.z[i - 1]) / (S.z[i] - S.z[i - 1]); return arr[i - 1] + (arr[i] - arr[i - 1]) * u; } return arr[N - 1]; };
export const outerAt = (S, z) => look(S, S.b, z), innerAt = (S, z) => look(S, S.a, z);
export const clayVol = (S) => { let s = 0; for (let i = 0; i < N; i++) s += PI * (S.b[i] ** 2 - S.a[i] ** 2) * S.h[i]; return s; };
/** 가장자리까지 담기는 물(mL = cm³) */
export const holds = (S) => { let s = 0; for (let i = 0; i < N; i++) s += PI * S.a[i] ** 2 * S.h[i]; return s; };
/** 물 V mL를 부었을 때 물낯의 높이와 넘친 양 */
export function fill(S, V) { let z = 0, left = V; for (let i = 0; i < N; i++) { const c = PI * S.a[i] ** 2 * S.h[i]; if (c > 0) { if (left <= c) return { z: z + S.h[i] * (left / c), r: S.a[i], over: 0 }; left -= c; } z += S.h[i]; } return { z: S.top, r: S.a[N - 1], over: left }; }
export const thinnest = (S) => { let t = 9, at = 0; for (let i = open(S); i < N; i++) { const q = S.b[i] - S.a[i]; if (q < t) { t = q; at = S.z[i]; } } return { t, z: at }; };
export const mouth = (S) => S.a[N - 1], floorT = (S) => { const f = open(S); return f < N ? S.z[f] - S.h[f] / 2 : S.top; };
/** 말리거나 구워 줄어든 그릇. 길이가 k배이므로 부피와 담기는 물은 k³배 */
export function scaled(S, k) { const o = copy(S); for (let i = 0; i < N; i++) { o.a[i] *= k; o.b[i] *= k; o.h[i] *= k; o.v[i] *= k ** 3; } return mid(o); }
export const dried = (S) => scaled(S, DRY), fired = (S) => scaled(S, SHRINK);
/** 겉모습 둘이 겹친 넓이 ÷ 합친 넓이 (옆에서 본 반쪽). 다른 쪽은 함수 b(z), 높이 H */
export function overlap(S, f, H, d = 0.02) { let i = 0, u = 0; const T = max(S.top, H); for (let z = d / 2; z < T; z += d) { const p = z < S.top ? outerAt(S, z) : 0, q = z < H ? f(z) : 0; i += min(p, q); u += max(p, q); } return i / u; }
export const pack = (S) => ({ a: [...S.a].map((x) => +x.toFixed(3)), b: [...S.b].map((x) => +x.toFixed(3)), h: [...S.h].map((x) => +x.toFixed(4)) });
export function unpack(o) { const S = lump(100); for (let i = 0; i < N; i++) { S.a[i] = o.a[i]; S.b[i] = o.b[i]; S.h[i] = o.h[i]; S.v[i] = PI * (o.b[i] ** 2 - o.a[i] ** 2) * o.h[i]; } return mid(S); }
/** 공식으로 그린 그릇(검사와 본보기): 바깥 B(z), 안 A(z), 높이 H, 바닥 두께 */
export function ideal(B, A, H, floor = 0.6) { const S = lump(100); for (let i = 0; i < N; i++) { const z = ((i + 0.5) / N) * H; S.b[i] = B(z); S.a[i] = z < floor ? 0 : A(z); S.h[i] = H / N; S.v[i] = PI * (S.b[i] ** 2 - S.a[i] ** 2) * S.h[i]; } return mid(S); }
