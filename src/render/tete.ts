import { type MeshPhysicalMaterial, CatmullRomCurve3, TubeGeometry, Vector3, BufferAttribute, CapsuleGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, TorusGeometry, type BufferGeometry, type Material } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ligne, section, type P2, type Pose } from '../pose.ts';
import { cheveux } from './cheveux.ts';
import { doux, Nappe, Piece } from './formes.ts';
import { C } from './palette.ts';
import { VISAGES, type Visage } from './visages.ts';

/** Fabrique une matière plastique d'une couleur donnée. */
export type Matiere = (hex: string, o?: { rugueux?: number; mat?: boolean }) => Material;

// Habillage de la tête (peau, crâne, nez, cou) : proportions d'un adulte, dessin simplifié.
const CENTRE: P2 = [-0.6, 1];
const LARGE = 7.2;
/** Rondeur de la tête d'un côté à l'autre : 1 donne une ellipse, moins donne une boîte. */
const ROND = 0.84;
/** Profil de la tête sans le nez. Le menton est donné mâchoire presque fermée. */
const PROFIL: P2[] = [
  [6.35, 1.6], [6.5, 3], [6.55, 4.6], [6.8, 6], [6.9, 7.6], [6.3, 9.4], [4.9, 11], [2.7, 12], [0, 12.2], [-3, 11.7], [-5.9, 10.2], [-7.8, 7.8], [-8.5, 5], [-8.2, 2.2], [-7.4, -0.4], [-6.6, -2.6],
];
const MENTON: P2[] = [[5.85, -2.9], [6.05, -3.5], [6.25, -4.15], [6.05, -4.9], [5.2, -5.35], [3.8, -5.6]];
const COU_AV: P2[] = [[2.2, -6.1], [1.45, -7], [1.3, -8], [1.05, -9.4], [1.1, -12]];
const COU_AR: P2[] = [[-6.4, -4.2], [-6.6, -7], [-7.2, -12]];
const NEZ: P2[] = [[7.05, 5], [7.55, 4.1], [8.2, 3.1], [8.62, 2.45], [8.45, 1.85], [7.95, 1.62], [7.5, 1.72]];
/** Fosses nasales : plafond, de l'arrière vers la narine. */
const FOSSE: P2[] = [[-2.5, 0.9], [-2.45, 1.9], [-2.05, 2.9], [-1.2, 3.75], [0.4, 4.5], [2.4, 4.85], [4.4, 4.6], [6, 3.7], [6.9, 2.7]];
const SOL_NEZ: P2[] = [[6.4, 1.62], [5.8, 1.88], [4.6, 2.12], [3, 2.25], [1.5, 2.05], [0.3, 1.78]];
/** Ouverture laissée dans la peau autour des lèvres (hauteur, largeur). */
const BOUCHE = { y: -0.9, haut: 2.1, bas: 2.4, z: 3.3 };

const lisse = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Part du mouvement de la mâchoire suivie par la peau. */
const suitMachoire = (x: number, y: number): number => (1 - lisse(-2.6, -0.6, y)) * lisse(0.5, 4.5, x);
function machoire(p: P2, J: Float32Array, k = 1): P2 {
  const c = Math.cos(J[0]), s = Math.sin(J[0]);
  const x = c * p[0] - s * p[1] + J[1], y = s * p[0] + c * p[1] + J[2];
  return [p[0] + (x - p[0]) * k, p[1] + (y - p[1]) * k];
}

const TETE: P2[] = doux([...PROFIL, [-4.6, -4.4], [-1, -5.4], [2, -5.6], ...[...MENTON].reverse()], 2);
/** La tête se resserre des pommettes au menton. */
const largeur = (y: number): number => 1 - 0.21 * lisse(4, -6, y);
const angle = (p: P2): number => Math.atan2(p[1] - CENTRE[1], p[0] - CENTRE[0]);
/** Rayon du profil dans une direction. */
function rayon(a: number): number {
  const dx = Math.cos(a), dy = Math.sin(a); let r = 0;
  for (let i = 0; i < TETE.length; i++) {
    const p = TETE[i], q = TETE[(i + 1) % TETE.length];
    const ex = q[0] - p[0], ey = q[1] - p[1], d = dx * ey - dy * ex; if (Math.abs(d) < 1e-9) continue;
    const px = p[0] - CENTRE[0], py = p[1] - CENTRE[1];
    const t = (px * ey - py * ex) / d, u = (px * dy - py * dx) / d;
    if (t > 0 && u >= 0 && u <= 1) r = Math.max(r, t);
  }
  return r;
}
const N_A = 144, N_B = 34;
const RAYONS = Array.from({ length: N_A + 1 }, (_, i) => rayon((i / N_A) * Math.PI * 2));
const rayonVite = (a: number): number => { const t = (((a / (Math.PI * 2)) % 1) + 1) % 1 * N_A, i = Math.floor(t); return RAYONS[i] + (RAYONS[i + 1] - RAYONS[i]) * (t - i); };
const plat = (b: number): number => Math.cos(b) ** ROND;
/** Avant du visage, à une hauteur et une largeur données. */
export function visageX(y: number, z: number): number {
  const k = plat(Math.asin(Math.min(0.999, Math.abs(z) / (LARGE * largeur(y)))));
  let lo = 0, hi = 14;
  for (let i = 0; i < 26; i++) {
    const m = (lo + hi) / 2, dx = m, dy = y - CENTRE[1];
    if (Math.hypot(dx, dy) < k * rayonVite(Math.atan2(dy, dx))) lo = m; else hi = m;
  }
  return CENTRE[0] + lo;
}

/** Dents d'une demi-arcade : x, z, orientation, largeur, hauteur. Positions du locuteur mesuré ; les incisives tombent juste sur celles de la coupe. */
const DENTS: [number, number, number, number, number][] = [
  [5.25, 0.42, 0, 0.8, 0.67], [5.06, 1.14, 0.35, 0.64, 0.66], [4.66, 1.72, 0.75, 0.7, 0.74], [4.08, 2.08, 1.2, 0.66, 0.68], [3.42, 2.24, 1.35, 0.66, 0.62], [2.55, 2.4, 1.42, 0.98, 0.58], [1.5, 2.55, 1.46, 0.98, 0.54], [0.55, 2.7, 1.46, 0.86, 0.5],
];

/** Rouge des lèvres : du bord intérieur au point 8 du profil. Au-delà, c'est la peau. */
const ROUGE = 8;
/** Coins de la bouche relevés (dessiné) : en plein au repos, à peine pendant les sons. */
export const SOURIRE = { repos: 1, son: 0.3 };
export interface Levres { yc: number; w: number; recul: number; sourire: number; ferme: boolean; U: Float32Array; L: Float32Array }
/**
 * Lèvres vues de face. Leur profil au milieu et la largeur du trou viennent du modèle ;
 * entre les deux, le profil tourne autour de l'ouverture, qui est tracée en ellipse.
 * Quand elles se touchent, le modèle les fait se traverser d'un millimètre : on les aplatit l'une contre l'autre.
 * La coupe, la vue de face et le petit cadran partent tous de ce même profil.
 */
export function levres(p: Pose, etire: number, sourire = 0): Levres {
  const U = p.U.slice(0, 30), L = p.L.slice(0, 30);
  let u = 9, l = -9; for (let j = 1; j < 10; j++) { u = Math.min(u, U[j * 3 + 1]); l = Math.max(l, L[j * 3 + 1]); }
  const yc = (u + l) / 2;
  if (l > u) for (let j = 1; j < 10; j++) { U[j * 3 + 1] = Math.max(yc, U[j * 3 + 1]); L[j * 3 + 1] = Math.min(yc, L[j * 3 + 1]); }
  const w = p.lw[0] * etire + 0.35 * sourire * (1 - lisse(0, 0.25, u - l));
  return { yc, w, recul: 0.35 + 0.62 * w, sourire, ferme: u - l < 0.03, U, L };
}
export function pointLevre(src: Float32Array, L: Levres, j: number, a: number): [number, number, number] {
  const x = src[j * 3], y = src[1 + j * 3] - L.yc, haut = Math.sign(y) || (src === L.L ? -1 : 1), s = Math.sin(a), c = Math.max(0, Math.cos(a));
  let mi = 9; for (let k = 1; k < 10; k++) mi = Math.min(mi, Math.abs(src[1 + k * 3] - L.yc));
  const ep = Math.abs(y) - mi; // épaisseur au-delà du bord du trou
  const r = L.w + ep * (j < 2 ? 1 : 0.5), z = r * s;
  return [x - L.recul * s * s * (1 - 0.35 * (j / 9)), L.yc + haut * (mi * c + ep * c ** 0.8) + L.sourire * 0.12 * z * z, z];
}
function fines(src: Float32Array, n: Nappe, L: Levres): void {
  for (let i = 0; i < 33; i++) for (let j = 0; j <= ROUGE; j++) n.met(i, j, ...pointLevre(src, L, j, (i / 32) * (Math.PI / 2)));
  n.fini();
}
/** Bande rouge posée sur la tranche d'une lèvre : la chair derrière a la couleur du reste du visage. */
function bande(src: Float32Array): P2[] {
  const p: P2[] = []; for (let j = 1; j <= ROUGE; j++) p.push([src[j * 3], src[j * 3 + 1]]);
  const l = doux(p, 2, false), n = l.length, dedans = l.map((q, i): P2 => {
    const a = l[Math.max(0, i - 1)], b = l[Math.min(n - 1, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = 0.22 * lisse(0, 0.3, Math.min(i, n - 1 - i) / n) + 0.02, k = src[28] > src[4] ? 1 : -1;
    return [q[0] - (k * (b[1] - a[1]) * e) / h, q[1] + (k * (b[0] - a[0]) * e) / h];
  });
  return [...l, ...dedans.reverse()];
}

export class Tete {
  /** Côté gardé. En vue de face, il est aussi affiché en miroir. */
  readonly cote = new Group();
  readonly miroir = new Group();
  readonly coupe = new Group();
  readonly pieces: Record<'crane' | 'machoire' | 'maxillaire' | 'voile' | 'langue' | 'epiglotte' | 'levreH' | 'levreB' | 'cheveux', Piece>;
  readonly corde: Mesh;
  private chignon: Piece; private pli: Piece; private nuque: Piece;
  private dentsBas: Group[] = [];
  private incisive: Piece; private racine: Piece; private osMenton: Piece; private creux: Piece[];
  private nappes: Record<'langue' | 'levreH' | 'levreB' | 'voile' | 'paroi' | 'sol' | 'joue' | 'bouche', Nappe>;
  private peau: Nappe; private peauBase: Float32Array;
  private trouP: { x: number; y: number; z: number }[] = [];
  private jAvant = '';
  /** Ce qui change d'un visage à l'autre. */
  private habits: Mesh[] = [];
  private peaux: MeshPhysicalMaterial[] = [];
  glotte: P2 = [0, 0];
  /** Étirement des lèvres sur les côtés, pour les voyelles à lèvres étirées. */
  etire = 1;
  sourire: number = SOURIRE.repos;

  constructor(private mat: Matiere) {
    const m = mat;
    const P = (c: string, o: ConstructorParameters<typeof Piece>[1] = {}): Piece => { const p = new Piece(m(c), o); this.coupe.add(p.mesh); return p; };
    this.pieces = {
      crane: P(C.chair, { fond: 0.4, bord: 0.14, max: 420 }), cheveux: P(C.cheveux, { fond: 0.3, bord: 0.16, max: 520 }),
      maxillaire: P(C.chair, { fond: 0.4, bord: 0.12 }), machoire: P(C.chair, { fond: 0.4, bord: 0.12, max: 320 }),
      voile: P(C.voile, { fond: 0.5, bord: 0.13, z: -0.02 }), langue: P(C.langue, { fond: 0.5, bord: 0.26, z: -0.03, max: 420 }),
      epiglotte: P(C.epiglotte, { fond: 0.4, bord: 0.1, z: -0.04 }), levreH: P(C.levre, { fond: 0.3, bord: 0.05, z: -0.1 }), levreB: P(C.levre, { fond: 0.3, bord: 0.05, z: -0.1 }),
    };
    this.incisive = P(C.dent, { fond: 0.3, bord: 0.08, z: -0.06 }); this.racine = P(C.dent, { fond: 0.3, bord: 0.08, z: -0.06 });
    this.creux = [0, 1].map(() => P(C.fond, { fond: 0.02, bord: 0.01, z: 0.03, ombre: false }));
    this.osMenton = P(C.os, { fond: 0.1, bord: 0.12, z: -0.06 });
    this.incisive.trace(doux([[4.72, 0], [5.18, -0.72], [5.39, -0.72], [5.44, 0], [5.34, 1.05], [5.1, 1.25], [4.88, 0.9]], 1));
    this.chignon = P(C.cheveux, { fond: 0.3, bord: 0.16 }); this.chignon.trace(Array.from({ length: 60 }, (_, i): P2 => { const a = (i / 60) * Math.PI * 2; return [-3.4 + 2.4 * Math.cos(a), 13 + 2.11 * Math.sin(a)]; }));
    // Tissu du foulard devant le cou.
    this.pli = P(C.cheveux, { fond: 0.3, bord: 0.12 }); this.pli.trace(doux([[1.95, -6.5], [1.45, -7], [1.3, -8], [1.05, -9.4], [1.1, -12], [2.7, -12], [2.1, -9.4], [2.15, -8], [2.35, -7]], 1));
    this.nuque = P(C.cheveux, { fond: 0.3, bord: 0.12 }); this.nuque.trace([[-6.5, -1.6], [-6.4, -4.2], [-6.6, -7], [-7.2, -12], [-8.8, -12], [-7.6, -8], [-7.25, -5], [-7.6, -2.6], [-7.95, -1.2]]);
    this.decor(P);

    this.nappes = { langue: new Nappe(37, 9), levreH: new Nappe(33, ROUGE + 1), levreB: new Nappe(33, ROUGE + 1), voile: new Nappe(6, 6), paroi: new Nappe(12, 6), sol: new Nappe(17, 5), joue: new Nappe(9, 5), bouche: new Nappe(65, 7 + 9 - ROUGE) };
    this.peau = new Nappe(N_A + 1, N_B);
    this.peauBase = this.peau.pos;
    for (let i = 0; i <= N_A; i++) for (let j = 0; j < N_B; j++) { const p = this.pointPeau(i, j); this.peau.met(i, j, ...p); }
    this.peauBase = this.peau.pos.slice(); this.peau.fini();
    this.peau.geo.setAttribute('aBase', new BufferAttribute(this.peauBase, 3));
    for (let i = 0; i < 65; i++) {
      const a = (i / 64) * Math.PI, c = Math.cos(a), y = BOUCHE.y + (c > 0 ? BOUCHE.haut : BOUCHE.bas) * c, z = BOUCHE.z * Math.sin(a);
      this.trouP.push({ x: visageX(y, z), y, z });
    }
    const palais = this.palais();
    const couleur: [Nappe, string][] = [
      [this.nappes.langue, C.langue], [this.nappes.levreH, C.levre], [this.nappes.levreB, C.levre], [this.nappes.voile, C.voile], [this.nappes.paroi, C.gorge],
      [this.nappes.sol, C.gorge], [this.nappes.joue, C.fond], [this.nappes.bouche, C.peau], [palais, '#ffab97'],
    ];
    this.deux(this.peau.geo, this.peauTrouee(), false);
    for (const [n, c] of couleur) this.deux(n.geo, m(c, { mat: c === C.gorge || c === C.fond }), n !== this.nappes.joue && n !== this.nappes.paroi && n !== this.nappes.bouche);
    this.cou();
    this.habille(VISAGES[0]);
    this.dents();
    const fond = (c: string, l: number, h: number, x: number, y: number, z: number): void => { const g = new PlaneGeometry(l, h); g.translate(x, y, z); this.deux(g, this.mat(c, { mat: true }), false); };
    fond(C.gorge, 3.6, 8, -1.8, -8.2, 2.1); fond(C.fond, 6, 4.4, 0.8, -1.1, 3.6);
    this.corde = new Mesh(new CapsuleGeometry(0.2, 0.75, 6, 14).rotateZ(Math.PI / 2), m(C.cordes)); this.corde.castShadow = true;
    this.cote.add(this.corde);
    this.miroir.scale.z = -1; this.miroir.visible = false;
  }
  /** Ajoute une pièce au côté gardé et à son reflet. */
  private deux(g: Mesh['geometry'], mat: Material, ombre = true): [Mesh, Mesh] {
    const a = new Mesh(g, mat), b = new Mesh(g, mat);
    for (const x of [a, b]) { x.castShadow = ombre; x.receiveShadow = true; x.frustumCulled = false; }
    this.cote.add(a); this.miroir.add(b);
    return [a, b];
  }
  /** Peau du visage, trouée autour de la bouche : le raccord avec les lèvres bouge à part. */
  private peauTrouee(): Material {
    const m = this.mat(C.peau).clone() as MeshPhysicalMaterial, B = BOUCHE; this.peaux.push(this.mat(C.peau) as MeshPhysicalMaterial, m);
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aBase; varying vec3 vBase;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBase = aBase;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBase;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        { float dy = vBase.y - (${B.y.toFixed(2)}); vec2 e = vec2(dy / (dy > 0. ? ${B.haut.toFixed(2)} : ${B.bas.toFixed(2)}), vBase.z / ${B.z.toFixed(2)}); if (vBase.x > 2. && dot(e, e) < .985) discard;
          // Rien ne barre la narine : le nez recouvre cet endroit.
          if (vBase.x > 2. && vBase.y > 1.95 && vBase.y < 3.9 && vBase.z < .55) discard;
          // Le dessous de la tête s'arrête où le cou commence.
          if (vBase.y < -3.6 && vBase.x < 2.2 && vBase.x > -6.3 && vBase.z < 3.4) discard; }`);
    };
    return m;
  }
  private pointPeau(i: number, j: number): [number, number, number] {
    const a = (i / N_A) * Math.PI * 2, b = (j / (N_B - 1)) * (Math.PI / 2 - 0.02), k = plat(b) * RAYONS[i];
    const y = CENTRE[1] + k * Math.sin(a);
    return [CENTRE[0] + k * Math.cos(a), y, LARGE * largeur(y) * Math.sin(b)];
  }
  /** Voûte du palais dur, fixe. */
  private palais(): Nappe {
    const L: [number, number, number][] = [[0, 1.03, 2.3], [0.9, 1.12, 2.2], [1.8, 1.42, 2], [2.8, 1.6, 1.8], [3.5, 1.4, 1.6], [4.15, 0.7, 1.4], [4.55, 0.15, 1.1], [4.75, 0, 0.6]];
    const n = new Nappe(L.length, 8);
    L.forEach(([x, h, w], i) => { for (let j = 0; j < 8; j++) { const t = j / 7; n.met(i, j, x, h * (1 - t ** 2.2), w * t); } });
    n.fini(); return n;
  }
  /** Pièces fixes de la coupe : cerveau, vertèbres, os du palais, fosses nasales. */
  private decor(P: (c: string, o?: ConstructorParameters<typeof Piece>[1]) => Piece): void {
    const bosses: P2[] = [];
    for (let i = 0; i < 90; i++) { const a = (i / 90) * Math.PI * 2, r = 1 + 0.035 * Math.abs(Math.sin(a * 5.5)); bosses.push([-0.9 + 6.1 * r * Math.cos(a), 7.6 + 3.25 * r * Math.sin(a) - 0.5 * lisse(0, 0.9, -Math.cos(a))]); }
    P(C.cerveau, { fond: 0.1, bord: 0.3, z: -0.06 }).trace(bosses);
    P(C.os, { fond: 0.1, bord: 0.12, z: -0.05 }).trace(doux([[0.2, 1.62], [1.2, 1.82], [2.6, 2.05], [3.8, 1.98], [4.55, 1.75], [4.5, 0.95], [3.9, 1.35], [2.8, 1.84], [1.8, 1.64], [0.9, 1.36], [0.2, 1.3]], 1));
    for (let i = 0; i < 7; i++) {
      const y = -0.6 - i * 1.72, x = -4.75 - Math.sin(i * 0.5) * 0.25 + (i > 3 ? -(i - 3) * 0.12 : 0), w = 0.92, h = 0.62;
      P(C.os, { fond: 0.1, bord: 0.16, z: -0.05 }).trace(doux([[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]], 2));
    }
    const fosse = new Piece(this.mat(C.nez, { mat: true }), { fond: 0.2, bord: 0.05, z: 1.15, ombre: false }); fosse.trace(doux([...FOSSE, [7.6, 1.9], ...SOL_NEZ, [-1.2, 1.2]], 1)); this.coupe.add(fosse.mesh);
  }
  /** Cou : demi-cylindre entre la gorge et la nuque. `ecart` l'élargit, pour un tissu posé dessus. */
  private tube(haut: number, ecart: (y: number, t: number) => number): BufferGeometry {
    const cou = new Nappe(20, 34), av = doux([[3.1, -4.6], ...COU_AV], 2, false), ar = doux([[-6.2, -3], ...COU_AR], 2, false);
    const x0 = (l: P2[], yy: number): number => { for (let i = 0; i < l.length - 1; i++) if (yy <= l[i][1] && yy >= l[i + 1][1]) return l[i][0] + ((l[i + 1][0] - l[i][0]) * (yy - l[i][1])) / (l[i + 1][1] - l[i][1] || 1); return yy > l[0][1] ? l[0][0] : l[l.length - 1][0]; };
    for (let i = 0; i < 20; i++) { const yy = haut - (i / 19) * (12 + haut), a = x0(av, yy), b = x0(ar, yy); for (let j = 0; j < 34; j++) { const t = (j / 33) * Math.PI, e = ecart(yy, t); cou.met(i, j, (a + b) / 2 + ((a - b) / 2 + e) * Math.cos(t), yy, (4.2 + e) * Math.sin(t)); } }
    cou.fini(); return cou.geo;
  }
  private cou(): void { this.deux(this.tube(-3.4, () => 0), this.mat(C.peau)); }
  /** Change de visage : peau, yeux, nez, coiffure, accessoires. Ce qui sert à parler ne bouge pas. */
  habille(v: Visage): void {
    for (const m of this.habits) { m.removeFromParent(); m.geometry.dispose(); } this.habits = [];
    for (const m of this.peaux) m.color.set(v.peau);
    const boule = (rx: number, ry: number, rz: number): SphereGeometry => { const g = new SphereGeometry(1, 28, 20); g.scale(rx, ry, rz); return g; };
    const met = (g: BufferGeometry, m: Material): void => { this.habits.push(...this.deux(g, m)); };
    const pose = (g: BufferGeometry, c: string, px: number, py: number, pz: number): void => { g.computeVertexNormals(); g.translate(px, py, pz); met(g, this.mat(c)); };
    /** Pose un élément à plat sur la peau : il en suit la pente. */
    const pente = (py: number, pz: number): number => Math.atan2(visageX(py, pz + 0.3) - visageX(py, pz - 0.3), 0.6);
    const surPeau = (g: BufferGeometry, c: string, py: number, pz: number, sort = 0): void => { g.rotateY(pente(py, pz)); pose(g, c, visageX(py, pz) + sort, py, pz); };
    // Yeux
    const y = 4.55, z = 2.55, x = visageX(y, z);
    surPeau(boule(0.42, 1.22, 1.08), '#fffdf8', y, z, -0.06);
    surPeau(boule(0.4, 0.98, 0.86), v.iris, y - 0.08, z - 0.08, 0.1);
    surPeau(boule(0.36, 0.7, 0.6), '#1d1830', y - 0.08, z - 0.1, 0.2);
    // Paupière : une calotte de peau sur le haut de l'œil.
    const lid = new SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.27); lid.scale(0.62, 1.32, 1.18); surPeau(lid, v.peau, y - 0.02, z, 0);
    pose(boule(0.12, 0.27, 0.24), '#ffffff', x + 0.56, y + 0.3, z - 0.36);
    if (v.cils) for (const [a, l] of [[0.35, 0.5], [0.72, 0.56], [1.08, 0.5]]) { const g = new CapsuleGeometry(0.075, l, 4, 8); g.rotateX(Math.PI / 2 - a); surPeau(g, '#1d1830', y + 1.36 * Math.sin(a), z + 1.24 * Math.cos(a), 0.12); }
    const s = new TorusGeometry(1.5, 0.17, 10, 22, Math.PI * 0.36); s.rotateZ(Math.PI * 0.32); s.translate(0, -1.5, 0); s.rotateY(-Math.PI / 2); s.rotateX(0.06); surPeau(s, v.sourcil, 6.75, z + 0.1, 0.1);
    // Joues, oreilles
    surPeau(boule(0.2, 0.62, 0.9), v.joue, 2.15, 4, -0.08);
    if (v.taches) for (const [dy, pz] of [[3.1, 2.5], [2.75, 3.1], [3.2, 3.6], [2.6, 2.2], [3.05, 4.4]]) surPeau(boule(0.06, 0.12, 0.13), '#d98a5f', dy, pz, 0);
    if (!v.coiffe.foulard) { pose(boule(1.3, 1.7, 0.55), v.peau, -1, 2.6, LARGE - 0.05); pose(boule(0.75, 1.1, 0.3), v.joue, -0.8, 2.6, LARGE + 0.38); }
    if (v.boucle) pose(boule(0.42, 0.42, 0.42), v.boucle, -0.7, 0.75, LARGE + 0.25);
    if (v.appareil) {
      const g = new CapsuleGeometry(0.42, 1.5, 8, 16); g.rotateZ(-0.25); pose(g, v.appareil, -2.35, 3.4, LARGE + 0.35);
      const t = new TorusGeometry(1.25, 0.1, 8, 24, Math.PI * 0.8); t.rotateZ(0.1); pose(t, v.appareil, -1.1, 3.5, LARGE + 0.5); pose(boule(0.32, 0.36, 0.25), v.appareil, -0.35, 2.7, LARGE + 0.72);
    }
    if (v.lunettes) {
      const g = new TorusGeometry(1.72, 0.15, 12, 44); g.rotateY(Math.PI / 2); g.rotateY(pente(y, z) * 0.6); pose(g, v.lunettes, x + 0.85, y - 0.1, z);
      const p = new CapsuleGeometry(0.13, 0.9, 6, 10); p.rotateX(Math.PI / 2); pose(p, v.lunettes, 7.55, y + 0.3, 0.45);
// Les branches longent la tempe jusqu'à l'oreille.
      const l = [4.25, 5, 5.7, 6.3, 6.75].map((w, i) => new Vector3(visageX(y + 0.2, w) + (i ? 0.25 : 0.55), y + 0.2, w + 0.25)); l.push(new Vector3(-0.9, y + 0.1, LARGE + 0.3));
      met(new TubeGeometry(new CatmullRomCurve3(l), 40, 0.13, 10), this.mat(v.lunettes));
    }
    // Nez : dôme bâti sur son profil, fin en haut, plus large aux narines.
    const nez = new Nappe(40, 12), c: P2 = [6.7, 3], bord = doux([...NEZ, [6.4, 1.75], [6.3, 5.2]], 2);
    for (let i = 0; i < 40; i++) {
      const p = bord[Math.floor(((i % 39) / 39) * bord.length)];
      for (let j = 0; j < 12; j++) { const b = (j / 11) * (Math.PI / 2), k = Math.cos(b) ** 0.85, py = c[1] + (p[1] - c[1]) * k; nez.met(i, j, c[0] + (p[0] - c[0]) * k, py, (0.6 + (v.nez - 0.6) * lisse(4.8, 2.6, py)) * Math.sin(b)); }
    }
    nez.fini(); met(nez.geo, this.mat(C.peau));
    // Coiffure
    const { nappe, coupe } = cheveux((a, k) => { const r = k * rayonVite(a), py = CENTRE[1] + r * Math.sin(a); return [CENTRE[0] + r * Math.cos(a), py, LARGE * largeur(py) * Math.sqrt(Math.max(0, 1 - k ** (2 / ROND)))]; }, v.coiffe);
    const tissu = this.mat(v.cheveux, { rugueux: v.coiffe.foulard ? 0.75 : 0.55 });
    met(nappe.geo, tissu); this.pieces.cheveux.mesh.material = this.chignon.mesh.material = this.pli.mesh.material = this.nuque.mesh.material = tissu; this.pieces.cheveux.trace(coupe);
    this.chignon.mesh.visible = !!v.coiffe.chignon; this.pli.mesh.visible = this.nuque.mesh.visible = !!v.coiffe.foulard;
    if (v.coiffe.chignon) { const g = new SphereGeometry(2.4, 40, 24, 0, Math.PI); g.scale(1, 0.88, 1); g.translate(-3.4, 13, 0); met(g, tissu); }
    if (v.coiffe.foulard) met(this.tube(-4.6, (yy, t) => 0.75 + 0.9 * lisse(-7, -12, yy) + 0.13 * Math.sin(yy * 3.2 + t * 2)), tissu);
  }
  private dents(): void {
    const bas = (): Group => { const g = new Group(); this.dentsBas.push(g); return g; };
    const gb = [bas(), bas()]; this.cote.add(gb[0]); this.miroir.add(gb[1]);
    const gencive = this.mat('#ff8f8f'), email = this.mat(C.dent, { rugueux: 0.25 });
    for (const [x, z, r, l, h] of DENTS) {
      const g = new RoundedBoxGeometry(r > 1 ? 0.78 : 0.34, h + 0.3, l * 0.96, 3, 0.14); g.rotateY(r); g.translate(x, -h / 2 + 0.12, z);
      this.deux(g, email);
      const b = new RoundedBoxGeometry(r > 1 ? 0.74 : 0.3, h + 0.2, (r < 0.6 ? 0.8 : 0.96) * l, 3, 0.13); b.rotateY(r); b.translate(x - 0.3, -1.04 - (h + 0.2) / 2 - (r > 1 ? 0.06 : 0), z * (r < 0.6 ? 0.82 : 0.99));
      gb.forEach((q) => { const d = new Mesh(b, email); d.castShadow = d.receiveShadow = true; q.add(d); });
      const o = new SphereGeometry(1, 12, 8); o.scale(0.42, 0.3, l * 0.62); o.rotateY(r); o.translate(x - 0.02, 0.22, z); this.deux(o, gencive);
      const u = new SphereGeometry(1, 12, 8); u.scale(0.42, 0.3, l * 0.6); u.rotateY(r); u.translate(x - 0.33, -1.88, z * (r < 0.6 ? 0.84 : 0.99)); gb.forEach((q) => q.add(new Mesh(u, gencive)));
    }
  }

  /** Redessine tout pour une position de la bouche. */
  montre(p: Pose): void {
    const { J } = p, N = this.nappes, q = this.pieces;
    // --- Surfaces du fond
    // Entrée du larynx : le modèle y fait une marche, on la remplace par un entonnoir.
    const W = p.W.slice();
    for (let j = 0; j < 6; j++) for (let r = 1; r < 5; r++) { const a = j * 3, b = (30 + j) * 3, c = (r * 6 + j) * 3, t = (W[c + 1] - W[a + 1]) / (W[b + 1] - W[a + 1]); for (const k of [0, 2]) W[c + k] = W[a + k] + (W[b + k] - W[a + k]) * t; }
    for (let i = 0; i < 37; i++) {
      for (let j = 0; j < 7; j++) { const o = (i * 7 + j) * 3; N.langue.met(i, j, p.T[o], p.T[o + 1], p.T[o + 2]); }
      const o = (i * 7 + 6) * 3; N.langue.met(i, 7, p.T[o], p.T[o + 1] - 0.45, p.T[o + 2] * 0.97); N.langue.met(i, 8, p.T[o], p.T[o + 1] - 1.2, p.T[o + 2] * 0.8);
    }
    N.langue.fini();
    const lv = levres(p, this.etire, this.sourire); fines(lv.U, N.levreH, lv); fines(lv.L, N.levreB, lv);
    N.voile.pos.set(p.V); N.voile.fini();
    for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) {
      if (i < 8) { const o = (i * 6 + j) * 3; N.paroi.met(i, j, W[o], W[o + 1], W[o + 2]); }
      else { const t = (i - 7) / 4, a = (j / 5) * (Math.PI / 2); N.paroi.met(i, j, -2.62 + 1.4 * (1 - Math.cos(a)) + t * t * 0.6, -1.4 + t * 4.4, 1.9 * Math.sin(a)); }
    }
    N.paroi.fini(); N.sol.pos.set(p.F);
    for (let j = 0; j < 5; j++) for (let r = 1; r < 3; r++) { const a = j * 3, b = (15 + j) * 3, c = (r * 5 + j) * 3, t = (p.F[c + 1] - p.F[a + 1]) / (p.F[b + 1] - p.F[a + 1]); for (const k of [0, 2]) N.sol.pos[c + k] = p.F[a + k] + (p.F[b + k] - p.F[a + k]) * t; }
    N.sol.fini();
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x = -1.3 + t * 5.95, z = 2.2 - 0.7 * Math.max(0, (t - 0.6) / 0.4) ** 2, [bx, by] = machoire([x - 0.1, -2.6], J);
      const H: [number, number, number][] = [[x, 0.55, z - 0.1], [x, -0.1, z + 1], [(x + bx) / 2, -1.2, z + 1.25], [bx, by + 0.7, z + 1], [bx, by, z - 0.3]];
      H.forEach((h, j) => N.joue.met(i, j, h[0] + (i === 8 ? 0.15 : 0), h[1], i === 8 ? Math.min(h[2], 1.85) : h[2]));
    }
    N.joue.fini();
    // --- Lèvres raccordées à la peau
    const bordL: [number, number, number][] = [];
    const tourne = (i: number, j: number): [number, number, number] => pointLevre(i <= 32 ? lv.U : lv.L, lv, j, ((i <= 32 ? i : 64 - i) / 32) * (Math.PI / 2));
    for (let i = 0; i < 65; i++) { bordL.push(tourne(i, 9)); for (let j = ROUGE; j < 9; j++) N.bouche.met(i, j - ROUGE, ...tourne(i, j)); }
    const bordP: P2[][] = [[], []];
    for (let i = 0; i < 65; i++) {
      const b = bordL[i], t0 = this.trouP[i], ecart = b[0] - visageX(b[1], b[2]);
      for (let j = 0; j < 7; j++) {
        // On suit la surface du visage ; l'avancée des lèvres s'efface en s'éloignant.
        const t = j / 6, y0 = b[1] + (t0.y - b[1]) * t, z = b[2] + (t0.z - b[2]) * t, x0 = j === 6 ? t0.x : visageX(y0, z);
        const m = machoire([x0, y0], J, suitMachoire(x0, y0)), k = lisse(0, 1, t);
        const x = x0 + (m[0] - x0) * k + ecart * (1 - k) ** 1.6, y = y0 + (m[1] - y0) * k;
        N.bouche.met(i, j + 9 - ROUGE, x, y, z);
        if (i === 0) bordP[0].push([x, y]); if (i === 64) bordP[1].push([x, y]);
      }
    }
    N.bouche.fini();
    const cle = Array.from(J, (v) => v.toFixed(3)).join();
    if (cle !== this.jAvant) {
      this.jAvant = cle;
      const P = this.peau.pos, B = this.peauBase;
      for (let i = 0; i < P.length; i += 3) { const k = suitMachoire(B[i], B[i + 1]); const [x, y] = k > 0 ? machoire([B[i], B[i + 1]], J, k) : [B[i], B[i + 1]]; P[i] = x; P[i + 1] = y; }
      this.peau.fini();
      for (const g of this.dentsBas) { g.rotation.z = J[0]; g.position.set(J[1], J[2], 0); }
      this.racine.trace(doux(([[4.38, -1.62], [4.95, -1.04], [5.1, -1.04], [5.08, -1.64], [4.95, -2.6], [4.72, -2.75], [4.5, -2.5]] as P2[]).map((v) => machoire(v, J)), 1));
      this.osMenton.trace(doux(([[4.6, -2.75], [5.25, -2.7], [5.75, -3.4], [5.8, -4.2], [5.2, -4.65], [4.6, -4.2], [4.35, -3.4]] as P2[]).map((v) => machoire(v, J)), 2));
    }
    // --- Coupe
    const mil = ligne(W, 6, 0, 0, 7), g0 = mil[0], f0: P2 = [p.F[0], p.F[1]];
    this.glotte = [(g0[0] + f0[0]) / 2, g0[1]];
    const sol = ligne(p.F, 5, 0, 0, 16);
    q.crane.trace([...NEZ.slice().reverse().slice(0, 1), ...doux([[7.5, 1.72], [7.95, 1.62], [8.45, 1.85], [8.62, 2.45], [8.2, 3.1], [7.55, 4.1], [7.05, 5]], 1, false), ...doux([...PROFIL.slice(3), ...COU_AR], 2, false), [-2.9, -12], [g0[0] - 0.15, g0[1] - 1.6], ...doux(mil, 1, false), ...doux(FOSSE, 1, false)]);
    const lh = section(lv.U, 10, 0, 1, 9), lb = section(lv.L, 10, 0, 1, 9);
    q.levreH.trace(bande(lv.U)); q.levreB.trace(bande(lv.L));
    // Le petit creux entre la lèvre et la gencive les détache l'une de l'autre.
    const [hx, hy] = lh[0], [bx, by] = lb[0];
    this.creux[0].trace([[hx - 0.3, hy - 0.05], [hx + 0.2, hy - 0.05], [hx + 0.2, hy + 0.7], [hx - 0.3, hy + 0.7]]); this.creux[1].trace([[bx - 0.3, by + 0.05], [bx + 0.2, by + 0.05], [bx + 0.2, by - 0.7], [bx - 0.3, by - 0.7]]);
    q.maxillaire.trace([...lh, ...bordP[0].slice(1), [visageX(1.3, 0), 1.3], ...doux(SOL_NEZ, 1, false), [0.05, 1.7], [0, 1.03], [0.2, 1.08], [0.9, 1.12], [1.8, 1.42], [2.8, 1.6], [3.5, 1.4], [4.15, 0.7], [4.55, 0.15], [4.72, 0], [hx - 0.11, hy], [hx - 0.11, hy + 0.6], [hx, hy + 0.6]]);
    const men = doux([...MENTON, ...COU_AV].map((v) => machoire(v, J, suitMachoire(v[0], v[1]))), 1, false).filter((v) => v[1] < bordP[1][6][1] - 0.1);
    q.machoire.trace([...lb, ...bordP[1].slice(1), ...men, [-0.75, -12], [f0[0] + 0.1, f0[1] - 1.6], ...sol, [bx - 0.12, by], [bx - 0.12, by - 0.6], [bx, by - 0.6]]);
    // Voile du palais : face buccale mesurée, luette, face nasale épaissie.
    const vb = ligne(p.V, 6, 0, 0, 5); // de la paroi vers l'avant
    const uAv = ligne(p.Uv, 5, 0, 0, 3), uAr = ligne(p.Uv, 5, 4, 0, 2), k = p.op[0] * 0.85;
    vb[0] = [vb[0][0] + (uAr[0][0] + 0.12 - vb[0][0]) * k, vb[0][1] + (uAr[0][1] + 0.1 - vb[0][1]) * k];
    const nasal: P2[] = vb.map(([x, y], i) => { const e = [0.05, 0.42, 0.52, 0.6, 0.66, 0.7][i]; return [x - (i < 3 ? 0.06 : 0), y + e]; });
    q.voile.trace(doux([...nasal, [0.35, 1.72], [0.35, 1.12], ...vb.slice(1).reverse(), ...uAv, ...uAr.reverse(), vb[0]], 2));
    // Langue : son dos est mesuré ; elle est fermée par le plancher de la bouche.
    const t = ligne(p.T, 7, 0, 0, 36), a = t[0], z = t[36];
    const dessous = sol.filter((v) => v[0] > Math.max(1.2, a[0] + 0.15) && v[0] < z[0] - 0.1 && v[1] < 0).slice().reverse();
    q.langue.trace(doux([...t, ...dessous], 2));
    const e = p.E, ep = (r: number, c: number): P2 => [e[(r * 5 + c) * 3], e[(r * 5 + c) * 3 + 1]];
    q.epiglotte.trace(doux([ep(0, 0), ep(1, 0), ep(2, 0), ep(3, 0), ep(2, 4), ep(1, 4), ep(0, 4)], 2));
    this.corde.position.x = this.glotte[0]; this.corde.position.y = this.glotte[1] + 0.05;
  }
  /** Affiche la tête entière (vue de face) ou la coupe. */
  entiere(oui: boolean): void { this.miroir.visible = oui; this.coupe.visible = !oui; }
}
/** Matière plate pour les repères dessinés par-dessus. */
export const aplat = (c: string): MeshBasicMaterial => new MeshBasicMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false, side: DoubleSide });
export { angle };
