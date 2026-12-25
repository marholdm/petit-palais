import type { Pose } from '../pose.ts';
import { levres, pointLevre } from '../render/tete.ts';
import { h } from './dom.ts';

/** Les trois petites vues, dessinées à partir de la position en cours. */
const D = 132;
function toile(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = h('canvas', { width: D * 2, height: D * 2, 'aria-hidden': 'true' }), g = c.getContext('2d')!; g.scale(2, 2); return [c, g];
}
function rond(g: CanvasRenderingContext2D, fond: string): void { g.clearRect(0, 0, D, D); g.fillStyle = fond; g.beginPath(); g.arc(D / 2, D / 2, D / 2, 0, 7); g.fill(); g.save(); g.clip(); }
type P = [number, number];
function poly(g: CanvasRenderingContext2D, p: P[]): void { g.beginPath(); for (const q of p) g.lineTo(...q); g.closePath(); }

export class Cadrans {
  private l = toile(); private p = toile(); private c = toile();
  readonly el: HTMLElement; private legendes: HTMLElement[] = [];
  constructor() {
    const bloc = (c: HTMLCanvasElement, t: string): HTMLElement => { const s = h('span', { class: 'dit' }); this.legendes.push(s); return h('div', { class: 'cadran' }, c, h('b', {}, t), s); };
    this.el = h('div', { class: 'cadrans' }, bloc(this.l[0], 'Lèvres'), bloc(this.p[0], "Palais vu d’en bas"), bloc(this.c[0], 'Cordes vocales'));
  }
  dit(l: string, p: string, c: string): void { [l, p, c].forEach((t, i) => { this.legendes[i].textContent = t; }); }

  /** Lèvres de face, à l'échelle : la hauteur et la largeur du trou sont celles du modèle. */
  levres(p: Pose, etire: number): void {
    const g = this.l[1], k = 24, X = (z: number): number => D / 2 + z * k, L = levres(p, etire), Y = (y: number): number => D / 2 - (y - L.yc) * k;
    rond(g, '#ffcfa6');
    const tour = (de: number, a: number, src: Float32Array): P[] => Array.from({ length: 25 }, (_, i): P => {
      const t = (i / 24) * Math.PI, q = Math.PI / 2 - t; let y = 0, z = 0, r = de === 1 ? 9 : 0;
      for (let j = de; j <= a; j++) { const [, yy, zz] = pointLevre(src, L, j, Math.abs(q)), d = Math.hypot(yy - L.yc, zz); if (de === 1 ? d < r : d > r) { r = d; y = yy; z = zz; } }
      return [X(z * Math.sign(q || 1) * -1), Y(y)];
    });
    const ferme = p.U[0] && L.yc !== 0 ? Math.min(...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((j) => p.U[j * 3 + 1])) - Math.max(...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((j) => p.L[j * 3 + 1])) : 0;
    g.fillStyle = '#f0584a'; poly(g, [...tour(7, 9, p.U), ...tour(7, 9, p.L).reverse()]); g.fill();
    if (ferme > 0.03) {
      g.save(); poly(g, [...tour(1, 9, p.U), ...tour(1, 9, p.L).reverse()]); g.fillStyle = '#4d1f56'; g.fill(); g.clip();
      let tip = -9; for (let i = 24; i < 36; i++) tip = Math.max(tip, p.T[i * 21 + 1]);
      g.fillStyle = '#ff6f9f'; g.beginPath(); g.ellipse(D / 2, Y(Math.min(tip, -0.3)) + 26, 34, 26, 0, 0, 7); g.fill();
      const jy = -1.05 + Math.sin(p.J[0]) * 5 + p.J[2]; g.fillStyle = '#fffdf6';
      for (let i = -4; i < 4; i++) { g.beginPath(); g.roundRect(X(i * 0.8) + 0.8, Y(0.9), 0.8 * k - 1.6, 1.52 * k, 5); g.fill(); g.beginPath(); g.roundRect(X(i * 0.62) + 0.8, Y(jy), 0.62 * k - 1.6, 1.4 * k, 4); g.fill(); }
      g.restore();
    } else { g.strokeStyle = '#8e2433'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(-L.w - 0.15), D / 2); g.lineTo(X(L.w + 0.15), D / 2); g.stroke(); }
    g.restore();
  }
  /** Empreinte de la langue sur le palais : franc quand elle touche, pâle quand elle frôle. */
  palais(p: Pose, cotes: boolean): void {
    const g = this.p[1]; rond(g, '#ffe3cf');
    const [nx, nz] = [32, 9], demi = (t: number): number => (t > 0.86 ? 16 + 21 * Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) : 47 - 10 * (t / 0.86) ** 2);
    const cy = (t: number): number => 113 - t * 88;
    g.fillStyle = '#ffb9a3'; g.beginPath(); for (let i = 0; i <= 40; i++) g.lineTo(D / 2 + demi(i / 40), cy(i / 40)); for (let i = 40; i >= 0; i--) g.lineTo(D / 2 - demi(i / 40), cy(i / 40)); g.closePath(); g.fill(); g.save(); g.clip(); g.fillStyle = '#ffc27a'; g.fillRect(0, cy(0.245), D, D); // palais mou
    const val = (a: number, b: number): number => { const i = Math.min(nx - 2, Math.floor(a)), j = Math.min(nz - 2, Math.floor(b)), f = a - i, e = b - j, v = (r: number, s: number): number => p.C[r * nz + s]; return (v(i, j) * (1 - f) + v(i + 1, j) * f) * (1 - e) + (v(i, j + 1) * (1 - f) + v(i + 1, j + 1) * f) * e; };
    for (const [seuil, c] of [[0.28, '#ffa3bf'], [0.1, '#e23b78']] as const) {
      g.fillStyle = c; g.beginPath();
      for (let i = 0; i < 60; i++) for (let j = 0; j < 34; j++) { const t = (i + 0.5) / 60, s = (j + 0.5) / 34; if (val(t * (nx - 1), s * (nz - 1)) > seuil) continue; const w = demi(t), y = cy(t) - 1.4, l = w / 34 + 1; g.rect(D / 2 + s * w - l / 2, y, l, 2.6); g.rect(D / 2 - s * w - l / 2, y, l, 2.6); }
      g.fill();
    }
    g.restore();
    g.fillStyle = '#fffdf6'; g.strokeStyle = '#e8cfae'; g.lineWidth = 1;
    for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * Math.PI, x = D / 2 - Math.cos(a) * 41, y = 34 - Math.sin(a) * 17; g.save(); g.translate(x, y); g.rotate(a - Math.PI / 2); g.beginPath(); g.roundRect(-8.5, -6, 17, 11, 4.5); g.fill(); g.stroke(); g.restore(); }
    for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { const y = 46 + i * 18; g.beginPath(); g.roundRect(D / 2 + d * (demi((113 - y) / 88) + 6.5) - 7, y - 7.5, 14, 15.5, 5); g.fill(); g.stroke(); }
    if (cotes) { g.strokeStyle = '#27235f'; g.lineWidth = 3; g.lineCap = 'round'; for (const d of [-1, 1]) { const x = D / 2 + d * 30; g.beginPath(); g.moveTo(x - d * 4, 96); g.lineTo(x, 52); g.moveTo(x - 6, 59); g.lineTo(x, 51); g.lineTo(x + 6, 59); g.stroke(); } }
    g.restore();
  }
  /** Cordes vocales vues d'en haut : écartées en V, ou rapprochées et vibrantes. */
  cordes(ouv: number, voix: boolean, t: number): void {
    const g = this.c[1]; rond(g, '#8a3a76'); g.fillStyle = '#ff9fb0'; g.beginPath(); g.ellipse(D / 2, D / 2, 52, 56, 0, 0, 7); g.fill();
    const o = 1.2 + ouv * 19 + (voix ? 3.2 * Math.max(0, Math.sin(t * 9)) : 0), hy = 22, by = 104;
    g.fillStyle = '#3c1445'; g.beginPath(); g.moveTo(D / 2, hy); g.quadraticCurveTo(D / 2 + o * (voix ? 1.5 : 0.8), 66, D / 2 + o * (voix ? 0.3 : 1), by); g.lineTo(D / 2 - o * (voix ? 0.3 : 1), by); g.quadraticCurveTo(D / 2 - o * (voix ? 1.5 : 0.8), 66, D / 2, hy); g.fill();
    for (const d of [-1, 1]) { g.fillStyle = '#e6f25c'; g.beginPath(); g.moveTo(D / 2, hy); g.quadraticCurveTo(D / 2 + d * o * (voix ? 1.5 : 0.8), 66, D / 2 + d * o * (voix ? 0.3 : 1), by); g.lineTo(D / 2 + d * (o * (voix ? 0.3 : 1) + 12), by); g.quadraticCurveTo(D / 2 + d * (o + 17), 62, D / 2 + d * 3, hy - 2); g.closePath(); g.fill(); }
    g.restore();
  }
}
