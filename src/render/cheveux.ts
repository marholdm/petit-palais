import type { P2 } from '../pose.ts';
import { Nappe } from './formes.ts';

/** Coiffure dessinée : cheveux courts et bouclés, sans mesure. Elle est définie en relief sur le crâne, donc la coupe et la vue de face montrent la même. */
const NA = 240, NB = 60, BOUCLE = 1.65;
/** Contour des cheveux vu de côté : front, tempe, patte, tour de l'oreille, nuque, puis large autour du crâne. */
const BORD: P2[] = [[9, 9.3], [5.6, 9.1], [3.9, 8.3], [2.9, 6.9], [2.2, 5.2], [1.7, 3.5], [0.75, 3.3], [0.6, 4.5], [-0.3, 5], [-1.6, 4.9], [-2.6, 4], [-2.9, 2.2], [-3.6, 0.4], [-5.2, -1.3], [-10, -1.8], [-12, 6], [-9, 15], [4, 16], [11, 13]];

const lisse = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Distance au contour, positive à l'intérieur. */
function dedans(x: number, y: number): number {
  let d = 99, dans = false;
  for (let i = 0, j = BORD.length - 1; i < BORD.length; j = i++) {
    const [ax, ay] = BORD[j], [bx, by] = BORD[i], ex = bx - ax, ey = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)));
    d = Math.min(d, Math.hypot(x - ax - t * ex, y - ay - t * ey));
    if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * ex) dans = !dans;
  }
  return dans ? d : -d;
}
type P3 = [number, number, number];

/** `crane(a, k)` donne le point du crâne dans la direction a ; k va de 1 (plan de coupe) à 0 (tempe). */
export function cheveux(crane: (a: number, k: number) => P3): { nappe: Nappe; coupe: P2[] } {
  const K = (j: number): number => 1 - (Math.max(0, j) / (NB - 1)) ** 2.2 * 0.985;
  const base = (i: number, j: number): P3 => crane((i / (NA - 1)) * Math.PI * 2, K(j));
  // Une boucle tous les ~2 cm, réparties en spirale.
  const boucles: P3[] = [];
  for (let n = 0; n < 96; n++) { const z = (n + 0.5) / 96, r = Math.sqrt(1 - z * z), a = n * 2.39996; boucles.push(crane(a, r)); }
  const pos: P3[] = [], garde: boolean[] = [];
  for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) {
    const p = base(i, j), u0 = base(i - 1, j), u1 = base(i + 1, j), v0 = j ? base(i, j - 1) : p, v1 = base(i, Math.min(NB - 1, j + 1));
    const u = u1.map((v, k) => v - u0[k]), v = v1.map((w, k) => w - v0[k]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (j === 0) n[2] = 0;
    const l = Math.hypot(...n) || 1; n = n.map((w) => w / l);
    if (n[0] * (p[0] + 0.6) + n[1] * (p[1] - 1) + n[2] * p[2] < 0) n = n.map((w) => -w);
    const d = dedans(p[0], p[1] + (p[0] > 2.5 ? 0.35 * Math.sin(p[2] * 1.9 + 0.8) : 0));
    let c = 0; for (const b of boucles) { const q = ((p[0] - b[0]) ** 2 + (p[1] - b[1]) ** 2 + (p[2] - b[2]) ** 2) / BOUCLE ** 2; if (q < 1) c = Math.max(c, Math.sqrt(1 - q)); }
    const e = d > 0 ? 0.04 + lisse(0, 0.8, d) * (0.05 + 0.6 * lisse(5, 11.5, p[1]) + 1.05 * c) : Math.max(-0.25, 0.04 + d);
    pos.push([p[0] + n[0] * e, p[1] + n[1] * e, Math.max(0, p[2] + n[2] * e)]); garde.push(d > -0.5);
  }
  const nappe = new Nappe(NA, NB, (i, j) => garde[i * NB + j]);
  pos.forEach((p, k) => nappe.met(Math.floor(k / NB), k % NB, ...p)); nappe.fini();
  // Tranche dans le plan de coupe.
  const ext: P2[] = [], int: P2[] = [];
  for (let i = 0; i < NA; i++) { const p = base(i, 0); if (dedans(p[0], p[1] + (p[0] > 2.5 ? 0.35 * Math.sin(0.8) : 0)) < 0) continue; const q = pos[i * NB]; ext.push([q[0], q[1]]); int.push([p[0] + (p[0] + 0.6) * -0.006, p[1] + (p[1] - 1) * -0.006]); }
  return { nappe, coupe: [...ext, ...int.reverse()] };
}
