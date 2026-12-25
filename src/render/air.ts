import { BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, SphereGeometry } from 'three';
import { ligne, resserrement, type P2, type Pose } from '../pose.ts';
import { doux } from './formes.ts';
import { C } from './palette.ts';
import { aplat } from './tete.ts';

/** Où passe l'air : bouche, nez, ou les deux. */
export interface Air { voie: 'bouche' | 'nez' | 'deux'; bloque: boolean; voix: boolean; cotes: boolean; frotte: boolean; respire: boolean }

/** Une route de l'air : N points régulièrement espacés, avec la largeur du passage et l'heure de passage. */
export interface Route { x: Float32Array; y: Float32Array; l: Float32Array; t: Float32Array; pas: number; long: number }
const N = 150, NB = 44, DELTA = 0.15;
type P3 = [number, number, number];

function route(brut: P3[]): Route {
  // Lissage léger, puis points à intervalles égaux.
  let p = brut;
  for (let k = 0; k < 3; k++) p = p.map((q, i) => (i && i < p.length - 1 ? [0, 1, 2].map((c) => (p[i - 1][c] + 2 * q[c] + p[i + 1][c]) / 4) as P3 : q));
  const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const long = d[d.length - 1], pas = long / (N - 1), r: Route = { x: new Float32Array(N), y: new Float32Array(N), l: new Float32Array(N), t: new Float32Array(N), pas, long };
  for (let i = 0, k = 0; i < N; i++) {
    const s = i * pas; while (k < p.length - 2 && d[k + 1] < s) k++;
    const f = Math.min(1, (s - d[k]) / (d[k + 1] - d[k] || 1)), a = p[k], b = p[k + 1];
    r.x[i] = a[0] + (b[0] - a[0]) * f; r.y[i] = a[1] + (b[1] - a[1]) * f; r.l[i] = a[2] + (b[2] - a[2]) * f;
    // L'air accélère là où le passage se resserre.
    if (i) r.t[i] = r.t[i - 1] + pas / (6.5 * Math.min(1.9, Math.max(0.85, 0.8 / Math.max(0.3, r.l[i]))));
  }
  return r;
}
/** Les deux routes de l'air pour une position : tronc commun depuis les poumons, puis bouche ou nez. */
export function routes(p: Pose): { bouche: Route; nez: Route; glotte: number; fourche: number; serre: number } {
  const A = p.A, tronc: P3[] = [[-1.85, -11.7, 0.7], [-1.85, -10.6, 0.7], [(A[0] - 1.85) / 2, A[1] - 0.8, 0.6]], b: P3[] = [];
  for (let i = 0; i < 48; i++) b.push([A[i * 3], A[i * 3 + 1], A[i * 3 + 2]]);
  const f = b[47], sort = (dx: number, dy: number): P3 => [f[0] + dx, f[1] + dy, 0.75];
  const bouche = route([...tronc, ...b, sort(0.9, 0), sort(1.8, -0.05), sort(2.7, -0.15), sort(3.4, -0.25)]);
  // Vers le nez : entre la luette et la paroi du pharynx, derrière le voile, puis au-dessus du palais jusqu'à la narine.
  const paroi = ligne(p.W, 6, 0, 0, 7), dos = ligne(p.Uv, 5, 4, 0, 2), bas = Math.min(...dos.map((q) => q[1])) - 0.5;
  const mur = (y: number): number => { for (let i = 0; i < paroi.length - 1; i++) { const [q, r] = [paroi[i], paroi[i + 1]]; if (y >= q[1] && y <= r[1]) return q[0] + ((r[0] - q[0]) * (y - q[1])) / (r[1] - q[1] || 1); } return paroi[paroi.length - 1][0]; };
  const n: P3[] = [];
  for (const q of b) { if (q[1] >= bas) { const r = n[n.length - 1]; if (r) { const t = (bas - r[1]) / (q[1] - r[1] || 1); n.push([r[0] + (q[0] - r[0]) * t, bas, 0.6]); } break; } n.push(q); }
  const derriere = dos.sort((u, v) => u[1] - v[1]).map(([x, y]): P3 => { const m = mur(y); return [(x + m) / 2, y, Math.max(0.2, x - m)]; });
  const nez = route([...tronc, ...n, ...derriere, ...doux([[-2.25, 0.9], [-2.05, 2.1], [-1.5, 3.2], [-0.6, 3.8], [1, 4.1], [2.8, 4.28], [4.6, 4.15], [5.8, 3.4], [6.8, 2.7], [7.08, 1.7], [7.15, 0.7], [7.25, -0.1]] as P2[], 1, false).map(([x, y]): P3 => [x, y, 0.8])]);
  const plusPres = (r: Route, x: number, y: number): number => { let k = 0, m = 99; for (let i = 0; i < N; i++) { const d = Math.hypot(r.x[i] - x, r.y[i] - y); if (d < m) { m = d; k = i; } } return k * r.pas; };
  const k = resserrement(p), fin = n[n.length - 1];
  return { bouche, nez, glotte: plusPres(bouche, A[0], A[1]), fourche: plusPres(nez, fin[0], fin[1]), serre: plusPres(bouche, A[k * 3], A[k * 3 + 1]) };
}

const PUR = new Color('#a9ecff'), VOIX = new Color(C.citron);
const borne = (v: number): number => Math.min(1, Math.max(0, v));

/** Le souffle : un ruban fléché continu, et des bulles régulières qui le suivent. */
export class Souffle {
  readonly groupe = new Group();
  private rubans: { pos: Float32Array; coul: Float32Array; g: BufferGeometry }[] = [];
  private bulles: InstancedMesh; private bords: InstancedMesh;
  private phase = 0; private debit = 1; private vb = 0; private vn = 1; private jaune = 0; private frotte = 0; private cotes = 0;
  private bouchon = 0; private au = 1; private front = 99; private t = 0; private m4 = new Matrix4(); private coul = new Color();

  constructor() {
    for (let r = 0; r < 2; r++) {
      const g = new BufferGeometry(), pos = new Float32Array(N * 6), coul = new Float32Array(N * 8), idx: number[] = [];
      for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
      g.setAttribute('position', new BufferAttribute(pos, 3).setUsage(DynamicDrawUsage)); g.setAttribute('color', new BufferAttribute(coul, 4).setUsage(DynamicDrawUsage)); g.setIndex(idx);
      const m = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, side: DoubleSide })); m.frustumCulled = false; m.renderOrder = 29;
      this.rubans.push({ pos, coul, g }); this.groupe.add(m);
    }
    const boules = (r: number, ordre: number): InstancedMesh => { const m = new InstancedMesh(new SphereGeometry(r, 12, 9), aplat('#ffffff'), NB * 2); m.frustumCulled = false; m.renderOrder = ordre; m.setColorAt(0, this.coul); this.groupe.add(m); return m; };
    this.bords = boules(0.185, 30); this.bulles = boules(0.14, 31);
  }
  image(dt: number, p: Pose, a: Air): void {
    this.t += dt; const R = routes(p), vers = (v: number, c: number, k: number): number => v + (c - v) * (1 - Math.exp(-dt * k));
    this.vb = vers(this.vb, a.voie === 'nez' ? 0 : 1, 10); this.vn = vers(this.vn, a.voie === 'bouche' ? 0 : 1, 10);
    this.jaune = vers(this.jaune, a.voix ? 1 : 0, 10); this.frotte = vers(this.frotte, a.frotte ? 1 : 0, 10); this.cotes = vers(this.cotes, a.cotes ? 1 : 0, 10);
    // Bouche fermée : l'air s'arrête derrière le bouchon. À l'ouverture, il repart d'un coup.
    const bloque = a.bloque && a.voie === 'bouche';
    this.bouchon = this.bouchon ? vers(this.bouchon, R.serre, 14) : R.serre;
    if (bloque) { this.au = vers(this.au, 0, 16); this.debit = vers(this.debit, 0, 9); if (this.au < 0.03) this.front = this.bouchon; }
    else { if (this.debit < 0.3 && this.front < 90) this.debit = 2.8; this.au = 1; this.debit = vers(this.debit, a.respire ? 0.5 : 1, 3); this.front = this.front >= R.bouche.long ? 99 : this.front + dt * 26; }
    this.phase = (this.phase + dt * this.debit) % DELTA;
    let q = 0;
    [R.bouche, R.nez].forEach((r, n) => {
      const fin = n ? r.long : Math.min(r.long, this.front), fleche = n || !bloque;
      const force = (s: number): number => {
        const v = n ? this.vn * (s < R.fourche ? 1 - this.vb : 1) : this.vb * (s > this.bouchon - 0.15 ? this.au : 1);
        return s > fin ? 0 : v * borne(s / 1.6);
      };
      const bord = (s: number): number => (n ? 0 : this.cotes * borne(1.4 - Math.abs(s - R.serre) / 1.4));
      const { pos, coul, g } = this.rubans[n];
      for (let i = 0; i < N; i++) {
        const s = i * r.pas, h = Math.max(0, i - 1), k = Math.min(N - 1, i + 1), tx = r.x[k] - r.x[h], ty = r.y[k] - r.y[h], tl = Math.hypot(tx, ty) || 1, d = fin - s;
        const e = d <= 0 ? 0 : fleche && d < 1.15 ? 0.62 * (d / 1.15) : Math.min(0.3, Math.max(0.06, r.l[i] * 0.33)), c = bord(s), o = i * 6, w = i * 8;
        pos[o] = r.x[i] - (ty / tl) * e; pos[o + 1] = r.y[i] + (tx / tl) * e - c * 0.45; pos[o + 3] = r.x[i] + (ty / tl) * e; pos[o + 4] = r.y[i] - (tx / tl) * e - c * 0.45; pos[o + 2] = pos[o + 5] = -0.42 + c * 1.6;
        // La voix naît aux cordes vocales : l'air n'est jaune qu'après.
        this.coul.copy(PUR).lerp(VOIX, this.jaune * borne((s - R.glotte) / 0.5));
        const al = force(s) * (fleche && d < 1.15 ? 0.95 : 0.62);
        for (const z of [w, w + 4]) { coul[z] = this.coul.r; coul[z + 1] = this.coul.g; coul[z + 2] = this.coul.b; coul[z + 3] = al; }
      }
      g.getAttribute('position').needsUpdate = true; g.getAttribute('color').needsUpdate = true;
      for (let b = 0, i = 0; b < NB; b++) {
        const h = this.phase + b * DELTA; while (i < N - 2 && r.t[i + 1] < h) i++;
        const f = borne((h - r.t[i]) / (r.t[i + 1] - r.t[i] || 1)), s = (i + f) * r.pas; let x = r.x[i] + (r.x[i + 1] - r.x[i]) * f, y = r.y[i] + (r.y[i + 1] - r.y[i]) * f;
        const c = bord(s); let k = h > r.t[N - 1] ? 0 : force(s) * borne((fin - s - 0.7) / 0.5) * (1 - 0.3 * c) * (1 + 0.16 * this.jaune * Math.sin(this.t * 22 - s * 2.4) * borne(s - R.glotte));
        if (!n && this.frotte > 0.02 && s > R.serre) { x += Math.sin(this.t * 41 + b * 60) * 0.08 * this.frotte; y += Math.sin(this.t * 53 + b * 90) * 0.15 * this.frotte; }
        if (!n && bloque) { x += Math.sin(this.t * 37 + b * 60) * 0.03; y += Math.sin(this.t * 43 + b * 90) * 0.03; if (s > this.bouchon - 0.15) k *= this.au; }
        this.coul.copy(PUR).lerp(VOIX, this.jaune * borne((s - R.glotte) / 0.5));
        this.m4.makeScale(k, k, k).setPosition(x, y - c * 0.45, -0.45 + c * 1.6); this.bulles.setMatrixAt(q, this.m4); this.bords.setMatrixAt(q, this.m4);
        this.bulles.setColorAt(q, this.coul.lerp(BLANC, 0.35)); this.bords.setColorAt(q, ENCRE); q++;
      }
    });
    for (const m of [this.bulles, this.bords]) { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
  }
}
const BLANC = new Color('#ffffff'), ENCRE = new Color(C.encre);
