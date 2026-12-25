import type { P2 } from '../pose.ts';
import { Nappe } from './formes.ts';
import type { Coiffe } from './visages.ts';

/** Coiffures dessinées, sans mesure. Elles sont définies en relief sur le crâne, donc la coupe et la vue de face montrent la même. */
const NA = 240, NB = 72, MARGE = 0.34;

const lisse = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Distance au contour, positive à l'intérieur. */
function dedans(bord: P2[], x: number, y: number): number {
  let d = 99, dans = false;
  for (let i = 0, j = bord.length - 1; i < bord.length; j = i++) {
    const [ax, ay] = bord[j], [bx, by] = bord[i], ex = bx - ax, ey = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)));
    d = Math.min(d, Math.hypot(x - ax - t * ex, y - ay - t * ey));
    if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * ex) dans = !dans;
  }
  return dans ? d : -d;
}
type P3 = [number, number, number];

/** `crane(a, k)` donne le point du crâne dans la direction a ; k va de 1 (plan de coupe) à 0 (tempe). */
export function cheveux(crane: (a: number, k: number) => P3, s: Coiffe): { nappe: Nappe; coupe: P2[] } {
  const K = (j: number): number => 1 - (Math.max(0, j) / (NB - 1)) ** 2.2 * 0.985;
  const base = (i: number, j: number): P3 => crane((i / (NA - 1)) * Math.PI * 2, K(j));
  const [nb, rayon, relief] = s.boucles ?? [0, 1, 0], boucles: P3[] = [];
  // Boucles réparties en spirale.
  for (let n = 0; n < nb; n++) { const z = (n + 0.5) / nb; boucles.push(crane(n * 2.39996, Math.sqrt(1 - z * z))); }
  const bord = (p: P3): number => dedans(s.bord, p[0], p[1] + (nb && p[0] > 2.5 ? 0.35 * Math.sin(p[2] * 1.9 + 0.8) : 0));
  const pos: P3[] = [], garde: boolean[] = [];
  for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) {
    let p = base(i, j); const u0 = base(i - 1, j), u1 = base(i + 1, j), v0 = j ? base(i, j - 1) : p, v1 = base(i, Math.min(NB - 1, j + 1));
    const u = u1.map((v, k) => v - u0[k]), v = v1.map((w, k) => w - v0[k]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (j === 0) n[2] = 0;
    const l = Math.hypot(...n) || 1; n = n.map((w) => w / l);
    if (n[0] * (p[0] + 0.6) + n[1] * (p[1] - 1) + n[2] * p[2] < 0) n = n.map((w) => -w);
    let d = bord(p);
    if (d < 0 && d > -MARGE) {
      // Juste dehors : on ramène le point sur le contour, pour un bord net.
      const h = 0.02, gx = (bord([p[0] + h, p[1], p[2]]) - d) / h, gy = (bord([p[0], p[1] + h, p[2]]) - d) / h, x = p[0] - gx * d, y = p[1] - gy * d, a = Math.atan2(y - 1, x + 0.6), r1 = crane(a, 1);
      p = crane(a, K(j) > 0.93 ? K(j) : Math.min(1, Math.hypot(x + 0.6, y - 1) / Math.hypot(r1[0] + 0.6, r1[1] - 1))); d = -0.001;
    }
    let e = Math.max(-0.25, 0.03 + d);
    if (d > 0) {
      let c = 0; for (const b of boucles) { const q = ((p[0] - b[0]) ** 2 + (p[1] - b[1]) ** 2 + (p[2] - b[2]) ** 2) / rayon ** 2; if (q < 1) c = Math.max(c, Math.sqrt(1 - q)); }
      const f = Math.sqrt(1 - (1 - Math.min(1, d / s.arrondi)) ** 2), m = s.meches ? s.meches[1] * Math.sin(Math.atan2(p[2], p[0] + 1.5) * 2 * s.meches[0]) : 0;
      e = 0.04 + f * (s.epais * (s.boucles && s.epais < 1 ? 0.1 + 0.9 * lisse(5, 11.5, p[1]) : 1) + relief * c + m * lisse(12.5, 10, p[1]));
    }
    const q: P3 = [p[0] + n[0] * e, p[1] + n[1] * e, Math.max(0, p[2] + n[2] * e)];
    if (s.tombe && p[1] < 4) {
      // Sous l'oreille, les cheveux ne suivent plus le crâne : ils pendent.
      const t = lisse(4, -0.5, p[1]), o = Math.atan2(p[2] / 7.2, (p[0] + 0.6) / 7.9), g = Math.max(0, e);
      q[0] += (-0.6 + (7.9 + g) * Math.cos(o) - q[0]) * t; q[2] += ((7.2 + g) * Math.sin(o) - q[2]) * t; if (q[1] < 0) q[1] *= s.tombe;
    }
    // Sous la tête, rien : la gorge est ouverte à cet endroit.
    pos.push(q); garde.push(d > -MARGE && !(p[1] < -3.4 && p[0] > -6.3 && p[0] < 2.2 && p[2] < 3.4));
  }
  const nappe = new Nappe(NA, NB, (i, j) => garde[i * NB + j]);
  pos.forEach((p, k) => nappe.met(Math.floor(k / NB), k % NB, ...p)); nappe.fini();
  // Tranche dans le plan de coupe.
  const ext: P2[] = [], int: P2[] = [];
  for (let i = 0; i < NA; i++) {
    const p = base(i, 0); if (bord(p) < 0 || (p[1] < -2.6 && p[0] > -6)) continue;
    const q = pos[i * NB]; ext.push([q[0], q[1]]); int.push([p[0] - (p[0] + 0.6) * 0.006, (p[1] < 0 ? p[1] * (s.tombe ?? 1) : p[1]) - (p[1] - 1) * 0.006]);
  }
  return { nappe, coupe: [...ext, ...int.reverse()] };
}
