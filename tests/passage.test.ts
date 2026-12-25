import { describe, expect, it } from 'vitest';
import { copie, corpsLangue, demiOuverture, melange, POSES, type P2 } from '../src/pose.ts';
import { routes } from '../src/render/air.ts';
import { levres, pointLevre } from '../src/render/tete.ts';
import { SONS } from '../src/sons.ts';

const ids = SONS.map((s) => s.id);
/** Hauteur du palais (dur ou mou) au-dessus d'un point, dans le plan de coupe. */
function plafond(V: Float32Array, x: number): number {
  const l: [number, number][] = []; for (let r = 1; r < 6; r++) l.push([V[r * 18], V[r * 18 + 1]]);
  l.push([0.9, 1.12], [1.8, 1.42], [2.8, 1.6], [3.5, 1.4], [4.15, 0.7], [4.55, 0.15]);
  for (let i = 0; i < l.length - 1; i++) if (x >= l[i][0] && x <= l[i + 1][0]) return l[i][1] + ((l[i + 1][1] - l[i][1]) * (x - l[i][0])) / (l[i + 1][0] - l[i][0] || 1);
  return 99;
}
const traverse = (p: (typeof POSES)[string]): number => { let m = 0; for (let i = 0; i < 37; i++) m = Math.max(m, p.T[i * 21 + 1] - plafond(p.V, p.T[i * 21])); return m; };

describe("le passage direct d'un son à l'autre", () => {
  it('la langue ne traverse jamais le palais', () => {
    const q = copie(POSES.a); let pire = 0, ou = '';
    for (const a of ids) for (const b of ids) if (a !== b) for (const t of [0.25, 0.5, 0.75]) { melange(q, POSES[a], POSES[b], t); const e = traverse(q) - Math.max(traverse(POSES[a]), traverse(POSES[b])); if (e > pire) { pire = e; ou = `${a} ${b}`; } }
    expect(pire, ou).toBeLessThan(0.1);
  });
  it("le contour de la langue ne se croise jamais, même entre deux sons", () => {
    const q = copie(POSES.a), cote = (a: P2, b: P2, c: P2): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const croise = (c: P2[]): boolean => { for (let i = 0; i < c.length - 1; i++) for (let j = i + 2; j < c.length - 1; j++) if (cote(c[i], c[i + 1], c[j]) * cote(c[i], c[i + 1], c[j + 1]) < -1e-7 && cote(c[j], c[j + 1], c[i]) * cote(c[j], c[j + 1], c[i + 1]) < -1e-7) return true; return false; };
    for (const a of ids) for (const b of ids) if (a !== b) { melange(q, POSES[a], POSES[b], 0.5); const c = corpsLangue(q); expect(croise([...c, c[0]].slice(0, -1)), a + b).toBe(false); }
  });
  it("la largeur des lèvres et la route de l'air changent sans saut", () => {
    const q = copie(POSES.a);
    for (const a of ids) for (const b of ['p', 'm', 'a', 'u', 'k']) {
      let w = -1, n = 0, m = 0;
      for (let i = 0; i <= 40; i++) { melange(q, POSES[a], POSES[b], i / 40); const l = levres(q, 1).w, R = routes(q), d = R.nez.long, e = R.bouche.long; if (w >= 0) { expect(Math.abs(l - w), a + b).toBeLessThan(0.25); expect(Math.abs(d - n), `nez ${a}${b}`).toBeLessThan(0.5); expect(Math.abs(e - m), `bouche ${a}${b}`).toBeLessThan(0.5); } w = l; n = d; m = e; }
    }
  });
});

describe('la coupe et la vue de face montrent les mêmes lèvres', () => {
  it('au milieu, les lèvres de face suivent le profil de la coupe, et le trou a la largeur du modèle', () => {
    for (const id of ids) {
      const p = POSES[id], L = levres(p, 1);
      for (const s of [L.U, L.L]) for (let j = 1; j < 10; j++) { const [x, y, z] = pointLevre(s, L, j, 0); expect(x, id).toBeCloseTo(s[j * 3], 4); expect(y, id).toBeCloseTo(s[j * 3 + 1], 4); expect(z).toBe(0); }
      if (!'pbm'.includes(id)) expect(L.w, id).toBeCloseTo(Math.max(0.1, demiOuverture(p)), 4);
    }
  });
  it("l'air sort devant les lèvres ou sous le nez", () => {
    for (const id of ids) { const R = routes(POSES[id]); expect(R.bouche.x[149], id).toBeGreaterThan(8); expect(R.nez.x[149], id).toBeGreaterThan(7); for (const r of [R.bouche, R.nez]) for (const v of r.t) expect(Number.isFinite(v)).toBe(true); }
  });
});
