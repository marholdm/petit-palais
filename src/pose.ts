/**
 * Formes de la bouche, calculées par modele/ à partir d'IRM (voir README).
 * Repère en centimètres : x vers l'avant du visage, y vers le haut, z vers le côté gardé de la tête.
 * On ne garde qu'une moitié (z >= 0) ; la coupe est le plan z = 0.
 */
import brut from './data/bouche.json';

/** Taille des grilles [sections, points]. T : dos de la langue, de la racine à la pointe. D : ses bords et son dessous ; la dernière colonne est dans la coupe. */
export const GRILLES = { T: [37, 7], D: [37, 4], U: [9, 10], L: [9, 10], V: [6, 6], W: [8, 6], F: [17, 5], E: [4, 5], Uv: [4, 5] } as const;
export type Grille = keyof typeof GRILLES;
export interface Pose {
  T: Float32Array; D: Float32Array; U: Float32Array; L: Float32Array; V: Float32Array; W: Float32Array; F: Float32Array; E: Float32Array; Uv: Float32Array;
  /** Trajet de l'air par la bouche : 48 points (x, y, largeur du passage). */
  A: Float32Array;
  /** Distance langue-palais, 32 x 9 points, de l'arrière (x = -1,5) vers l'avant (x = 4,6) et du milieu vers le bord (cm, plafonnée à 1). */
  C: Float32Array;
  /** Mâchoire : angle, décalage x, décalage y. */
  J: Float32Array;
  /** Voile du palais : 0 relevé (nez fermé), 1 abaissé. */
  op: Float32Array;
  /** Demi-largeur du trou des lèvres (cm). Gardée à part pour glisser d'un son à l'autre : relue sur une forme intermédiaire, elle saute. */
  lw: Float32Array;
}
/** Première section qui a un dessous : le bout de la langue. */
export const LIBRE = 26;
/** Lèvres jointes : demi-largeur de la bouche (dessinée). */
export const FERMEE = 1.35;
export interface Mesures { gap: number; lip: number; dents: number; port: number; labdent: number; av: number }
interface Brut { sons: Record<string, Record<string, number[]> & { op: number; at: [number, number]; top: [number, number]; m: Mesures }>; formants: Record<string, { cible: number[]; modele: number[]; irm: number[] }> }
const D = brut as unknown as Brut;
const CLES = ['T', 'D', 'U', 'L', 'V', 'W', 'F', 'E', 'Uv', 'A', 'C', 'J', 'op', 'lw'] as const;

const f = (a: number[], k: number): Float32Array => Float32Array.from(a, (v) => v * k);
export const POSES: Record<string, Pose> = {};
export const INFOS: Record<string, { at: [number, number]; top: [number, number]; m: Mesures }> = {};
for (const [id, s] of Object.entries(D.sons)) {
  const p = {} as Pose;
  for (const k of CLES) if (k !== 'lw') p[k] = k === 'op' ? Float32Array.of(s.op) : f(s[k], k === 'J' ? 1 : 0.01);
  p.lw = Float32Array.of(s.m.lip <= 0 ? FERMEE : Math.max(0.1, demiOuverture(p)));
  POSES[id] = p;
  INFOS[id] = { at: s.at, top: s.top, m: s.m };
}
export const FORMANTS = D.formants;

export function copie(p: Pose): Pose {
  const q = {} as Pose;
  for (const k of CLES) q[k] = p[k].slice();
  return q;
}
/** Mélange deux positions : le mouvement d'un son à l'autre. */
export function melange(out: Pose, a: Pose, b: Pose, t: number): void {
  for (const k of CLES) { const o = out[k], x = a[k], y = b[k]; for (let i = 0; i < o.length; i++) o[i] = x[i] + (y[i] - x[i]) * t; }
}
export type P2 = [number, number];
/** Points d'une grille dans le plan de coupe, pour une colonne donnée. */
export function ligne(g: Float32Array, cols: number, col: number, de: number, a: number): P2[] {
  const r: P2[] = [], pas = a >= de ? 1 : -1;
  for (let i = de; i !== a + pas; i += pas) r.push([g[(i * cols + col) * 3], g[(i * cols + col) * 3 + 1]]);
  return r;
}
/** Points d'une section (toutes les colonnes d'une rangée). */
export function section(g: Float32Array, cols: number, row: number, de: number, a: number): P2[] {
  const r: P2[] = [], pas = a >= de ? 1 : -1;
  for (let j = de; j !== a + pas; j += pas) r.push([g[(row * cols + j) * 3], g[(row * cols + j) * 3 + 1]]);
  return r;
}
/** Contour de la langue dans la coupe : le dos jusqu'à la pointe, puis le dessous jusqu'au plancher de la bouche. */
export const profilLangue = (p: Pose, de = 0): P2[] => [...ligne(p.T, 7, 0, de, 36), ...ligne(p.D, 4, 3, 35, LIBRE)];
/** Un point fixé à la mâchoire, donné mâchoire presque fermée. */
export function machoire(p: P2, J: Float32Array, k = 1): P2 {
  const c = Math.cos(J[0]), s = Math.sin(J[0]);
  const x = c * p[0] - s * p[1] + J[1], y = s * p[0] + c * p[1] + J[2];
  return [p[0] + (x - p[0]) * k, p[1] + (y - p[1]) * k];
}
/** Os du menton, dans la coupe : face arrière, de la gencive au bord du bas. La langue y est attachée. */
export const OS_ARRIERE: P2[] = [[4.3, -2.5], [4.02, -3.2], [3.72, -3.95], [3.62, -4.5]];
/** Os hyoïde : il suit le larynx et porte l'arrière de la langue. À l'IRM il reste bas, même pour « a » : il ne dépasse pas le bord de la mâchoire. */
export function hyoide(p: Pose): P2 {
  const y = Math.max(p.F[1] + 1.8, Math.min(p.F[1] + 2.6, -5.35)); let x = p.F[0];
  for (let i = 0; i < 9; i++) { const a = i * 15, b = a + 15, y0 = p.F[a + 1], y1 = p.F[b + 1]; if (y >= y0 && y <= y1) { x = p.F[a] + ((p.F[b] - p.F[a]) * (y - y0)) / (y1 - y0 || 1); break; } }
  return [Math.max(p.F[0], x) + 0.85, y];
}
/**
 * Toute la langue dans la coupe, d'après des IRM de francophones : le dos, le bout libre et son pli,
 * puis le corps, collé derrière l'os du menton, posé sur le plancher et tenu à l'arrière par l'os hyoïde.
 */
export function corpsLangue(p: Pose): P2[] {
  const t = profilLangue(p), pli = t[t.length - 1], g: P2 = [p.F[16 * 15] - 0.06, p.F[16 * 15 + 1] - 0.2], h = hyoide(p), r = t[0];
  const avant: P2[] = g[0] - pli[0] > 0.25 ? [[(g[0] + pli[0]) / 2, Math.min(g[1], pli[1]) - 0.05], g] : [];
  const os = OS_ARRIERE.map((v) => machoire(v, p.J)), bas = machoire([2.9, -5.05], p.J), mi: P2 = [(bas[0] + h[0]) / 2, (bas[1] + h[1]) / 2 - 0.12];
  return [...t, ...avant, ...os, bas, mi, [Math.max(h[0], r[0]) + 0.4, Math.min(h[1] + 0.35, r[1] - 0.12)]];
}
/** Où l'air est le plus serré dans la bouche (indice sur le trajet). */
export function resserrement(p: Pose): number {
  let k = 14;
  for (let i = 14; i < 48; i++) if (p.A[i * 3 + 2] < p.A[k * 3 + 2]) k = i;
  return k;
}

/** Ouverture des lèvres : demi-largeur du trou (cm), lue là où les deux lèvres se séparent dans le modèle. */
export function demiOuverture(p: Pose): number {
  let av = 0, zv = 0;
  for (let i = 0; i < 9; i++) {
    let u = 9, l = -9; for (let j = 1; j < 10; j++) { u = Math.min(u, p.U[(i * 10 + j) * 3 + 1]); l = Math.max(l, p.L[(i * 10 + j) * 3 + 1]); }
    const e = u - l, z = p.U[(i * 10 + 5) * 3 + 2];
    if (e <= 0.05) return i ? zv + ((z - zv) * (av - 0.05)) / (av - e || 1) : 0;
    av = e; zv = z;
  }
  return zv;
}

/** L'air trouve-t-il un chemin entre la langue et le palais, de l'arrière vers l'avant ? */
export function passe(C: Float32Array, seuil = 0.1): boolean {
  const pile: [number, number][] = [], vu = new Set<number>();
  const va = (i: number, j: number): void => { const k = i * 9 + j; if (i < 0 || i > 31 || j < 0 || j > 8 || vu.has(k) || C[k] <= seuil) return; vu.add(k); pile.push([i, j]); };
  for (let j = 0; j < 9; j++) va(0, j);
  while (pile.length) { const [i, j] = pile.pop()!; if (i === 31) return true; va(i + 1, j); va(i - 1, j); va(i, j + 1); va(i, j - 1); }
  return false;
}
