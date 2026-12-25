import { describe, expect, it } from 'vitest';
import { cheveux } from '../src/render/cheveux.ts';
import { CENTRE, COU_AR, COU_AV, COU_LARGE, LARGE, MENTON, NEZ, OREILLE, PROFIL, REPERES, YEUX } from '../src/render/crane.ts';
import { portrait, VISAGES } from '../src/render/visages.ts';

describe('la tête', () => {
  it('a les proportions moyennes mesurées, à 6 % près', () => {
    const x = PROFIL.map((p) => p[0]), pres = (v: number, ref: number): void => expect(Math.abs(v / ref - 1), `${v} pour ${ref}`).toBeLessThan(0.06);
    pres(Math.max(...x) - Math.min(...x), REPERES.longueur); pres(2 * LARGE, REPERES.largeur); pres(NEZ[0][1] - Math.min(...MENTON.map((p) => p[1])), REPERES.mentonNez);
    pres(2 * YEUX.z, REPERES.yeux); pres(2 * OREILLE.l, REPERES.oreille[0]); pres(2 * OREILLE.h, REPERES.oreille[1]);
  });
  it('a un cou de taille courante (moyenne 39,8 cm, écart-type 2,6)', () => {
    const a = (COU_AV[1][0] - COU_AR[1][0]) / 2, b = COU_LARGE, tour = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))); expect(tour).toBeGreaterThan(REPERES.cou - 2 * 2.6); expect(tour).toBeLessThan(REPERES.cou + 2 * 2.6);
  });
});

describe('les visages', () => {
  it('ont chacun leur nom et leur portrait', () => {
    expect(new Set(VISAGES.map((v) => v.id)).size).toBe(VISAGES.length);
    for (const v of VISAGES) { expect(v.nom).toBeTruthy(); expect(portrait(v)).not.toContain('CH'); }
  });
  it.each(VISAGES)('$id : la coiffure laisse voir la bouche', (v) => {
    // Une tête en ellipse suffit pour situer la coiffure.
    const { nappe, coupe } = cheveux((a, k) => [CENTRE[0] + 10 * k * Math.cos(a), CENTRE[1] + 12 * k * Math.sin(a), LARGE * Math.sqrt(Math.max(0, 1 - k * k))], v.coiffe);
    const i = nappe.geo.index!, p = nappe.pos;
    for (let n = 0; n < i.count; n++) { const o = i.getX(n) * 3; expect(p[o] > 3.5 && p[o + 1] < 4 && p[o + 1] > -4).toBe(false); }
    expect(p.every(Number.isFinite)).toBe(true); expect(coupe.length).toBeGreaterThan(20);
  });
});
