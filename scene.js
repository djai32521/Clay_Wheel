/* scene.js — 작업실·가마 선반·전시대의 배치와 카메라. 그리는 일은 gl.js가 한다 */
import { workshop } from "./gl.js"; import { ideal, outerAt } from "./clay.js"; import { SHAPE, LID, CUP, ss } from "./tasks.js";
const { sin, cos, PI, min, tan } = Math;
export const GLAZE = { ash: { col: [0.55, 0.53, 0.47], col2: [0.42, 0.25, 0.14], css: "#b9b5a6" }, ochre: { col: [0.46, 0.26, 0.07], col2: [0.25, 0.11, 0.04], css: "#b87a2b" }, blue: { col: [0.03, 0.085, 0.24], col2: [0.16, 0.12, 0.11], css: "#1f3a78" }, moss: { col: [0.13, 0.2, 0.1], col2: [0.24, 0.14, 0.07], css: "#5f7550" } };
/** 세상의 네모 w가 화면의 빈 네모 f에 들어차게 카메라를 놓는다 */
export function aim(w, f, W, H, el = 0.2, fov = 24) { const s = min((f.x1 - f.x0) / (w.x1 - w.x0), (f.y1 - f.y0) / (w.y1 - w.y0)), d = H / (2 * tan((fov * PI) / 360) * s); return { at: [(w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, 0], d, el, fov, nx: (f.x0 + f.x1) / W - 1, ny: 1 - (f.y0 + f.y1) / H }; }
export const lens = (c) => ({ eye: [c.at[0], c.at[1] + c.d * sin(c.el), c.at[2] + c.d * cos(c.el)], at: c.at, fov: c.fov, off: [-c.nx, -c.ny] });
export const near = (a, b, u) => { if (!a) return b; const m = (x, y) => x + (y - x) * u; return { at: a.at.map((v, i) => m(v, b.at[i])), d: m(a.d, b.d), el: m(a.el, b.el), fov: m(a.fov, b.fov), nx: m(a.nx, b.nx), ny: m(a.ny, b.ny) }; };
/** 본보기 병(제목을 새긴다) */
export const bottle = ideal((z) => 3.5 + 2.3 * sin(PI * min(1, z / 12.5)) ** 0.9 - (z > 12 ? 1.35 * ss((z - 12) / 1.8) : 0) + (z > 14.6 ? 0.5 * ss((z - 14.6) / 1.6) : 0), (z) => 3.0 + 2.3 * sin(PI * min(1, z / 12.5)) ** 0.9 - (z > 12 ? 1.35 * ss((z - 12) / 1.8) : 0) + (z > 14.6 ? 0.5 * ss((z - 14.6) / 1.6) : 0), 16.2);
/** 덮을 뚜껑: 끼우는 턱 지름 9.0 cm */
export const lid = (at, tilt = 0) => ({ mat: 0, key: "lid", pts: [[0, -0.9], [LID.d / 2 - 0.25, -0.9], [LID.d / 2, -0.7], [LID.d / 2, 0], [5.5, 0.02], [5.55, 0.28], [4.2, 0.95], [1.6, 1.5], [0.8, 1.8], [0.75, 2.1], [1.25, 2.5], [1.2, 2.95], [0.5, 3.2], [0, 3.22]], at, tilt: [tilt, 0, 0], stage: 2, col: GLAZE.moss.col, col2: GLAZE.moss.col2, groove: 0.5, foot: 4, glazed: true });
export const cup = (x, y) => ({ mat: 0, key: "scup", pts: [[0, 0], [1.5, 0], [1.6, 0.1], [2.2, 2.6], [CUP.r, 4.4], [CUP.r - 0.12, 4.5], [CUP.r - 0.3, 4.3], [1.9, 2.4], [1.3, 0.5], [0, 0.4]], at: [x, y, 0], stage: 2, col: GLAZE.ash.col, col2: GLAZE.ash.col2, foot: 2, glazed: true });
/** 구운 그릇 하나 */
export const ware = (key, S, g, o = {}) => ({ mat: 0, key, S, still: 1, stage: 2, col: GLAZE[g?.c ?? "ash"].col, col2: GLAZE[g?.c ?? "ash"].col2, foot: S.b[0], ...o });
export const shop = (turn, more) => [...workshop(turn), ...more];
/* 가마 선반: 세 단, 세 칸 */
export const ROWS = [0, 13, 28.5], COLS = [-14.5, 0, 14.5];
export const placeAt = (i) => [COLS[i % 3], ROWS[Math.floor(i / 3)], 0];
export const kiln = (glow, more) => [{ mat: 6, kind: 1, box: [160, 90, 1], at: [0, 30, -15], col: [0.36, 0.2, 0.13], glow }, { mat: 6, kind: 1, box: [160, 1, 40], at: [0, -6.6, 10], col: [0.3, 0.18, 0.12] },
  ...ROWS.map((y) => ({ mat: 3, kind: 1, box: [25, 0.55, 8.5], at: [0, y - 0.56, 0], col: [0.56, 0.5, 0.43] })), ...ROWS.flatMap((y, r) => [-23.5, 23.5].map((x) => { const y0 = r ? ROWS[r - 1] : -5.6, h = (y - 1.1 - y0) / 2; return { mat: 3, kind: 1, box: [1, h, 1], at: [x, y0 + h, 5], col: [0.6, 0.53, 0.45] }; })), ...more];
/* 전시대: 열여섯 눈금이 있는 회전대 */
const TT = [[0, -2.2], [9.6, -2.2], [9.8, -2.1], [9.8, -0.5], [10.4, -0.45], [10.5, -0.35], [10.5, -0.08], [10.4, 0], [0, 0]];
export const plinth = (turn, more) => [{ mat: 2, kind: 1, box: [90, 30, 34], at: [0, -32.2, -2], col: [0.3, 0.185, 0.105], col2: [0.46, 0.3, 0.18] }, { mat: 3, kind: 1, box: [90, 50, 1], at: [0, 20, -33], col: [0.7, 0.62, 0.53] }, { mat: 1, key: "tt", pts: TT, turn, col: [0.3, 0.2, 0.13], wet: 0.5 },
  ...Array.from({ length: 16 }, (_, i) => { const a = (i * PI) / 8 + turn, r0 = i % 4 ? 9.2 : 8.4; return { kind: 3, mat: 8, a: [r0 * cos(a), 0.02, -r0 * sin(a)], b: [10 * cos(a), 0.02, -10 * sin(a)], r: [0.09, 0.09], col: [0.85, 0.72, 0.5], noshade: true }; }), ...more];
/** 떨어지는 물줄기: 점들을 이은 대롱 */
export const stream = (pts, r0 = 0.28, r1 = 0.17) => pts.slice(1).map((p, i) => ({ kind: 3, mat: 7, a: pts[i], b: p, r: [r0 + ((r1 - r0) * i) / pts.length, r0 + ((r1 - r0) * (i + 1)) / pts.length], col: [0.5, 0.62, 0.68], alpha: 0.95, noshade: true }));
/** 입술에서 끊기지 못한 물의 길: 기울인 그릇의 아랫면을 타고 가장 낮은 곳까지 간 뒤 떨어진다. u는 0에서 1까지 */
export function cling(F, sp, [a, lip, py], lift, u) {
  const c = Math.cos(a), s = sin(a), P = [], d = (sp.d * PI) / 180; for (let z = F.top; z > 0.3; z -= 0.25) { const k = ss((z - F.top + 2.6) / 2.7), x = outerAt(F, z) + sp.L * k * k + 0.1 - lip, y = z - sp.L * sin(d) * k ** 3 * 0.9 - py, p = [c * x + s * y + lip, c * y - s * x + py + lift, 0.35]; if (P.length > 4 && p[1] > P.at(-1)[1]) break; P.push(p); }
  const e = P.at(-1); for (let y = e[1] - 0.6; y > 0.1; y -= 0.6) P.push([e[0], y, e[2]]); P.push([e[0], 0.08, e[2]]); return P.slice(0, Math.max(2, Math.ceil(P.length * min(1, u))));
}
export const level = (z, r, k = 1, at = [0, 0, 0], cut = false) => ({ mat: 5, key: "level", pts: [[0, 0], [1, 0]], sc: r * k, at: [at[0], at[1] + z * k, at[2]], col: [0.3, 0.38, 0.4], noshade: true, cut });
/** 잘라 본 그릇에 찬 물의 단면 */
export const body = (key, S, z, k = 1) => ({ kind: 4, mat: 7, key, S, box: [z, 0, 0], sc: k, col: [0.34, 0.47, 0.54], alpha: 1.9, noshade: true });
export const ghost = (id) => { const s = SHAPE[id]; return s ? ideal((z) => s.out(z), (z) => s.out(z) - s.th(z), s.H) : bottle; };
