import { describe, expect, it } from 'vitest';
import { cheveux } from '../src/render/cheveux.ts';
import { portrait, VISAGES } from '../src/render/visages.ts';

describe('les visages', () => {
  it('ont chacun leur nom et leur portrait', () => {
    expect(new Set(VISAGES.map((v) => v.id)).size).toBe(VISAGES.length);
    for (const v of VISAGES) { expect(v.nom).toBeTruthy(); expect(portrait(v)).not.toContain('CH'); }
  });
  it.each(VISAGES)('$id : la coiffure laisse voir la bouche', (v) => {
    // Une tête en ellipse suffit pour situer la coiffure.
    const { nappe, coupe } = cheveux((a, k) => [-0.6 + 7.6 * k * Math.cos(a), 1 + 10 * k * Math.sin(a), 7.2 * Math.sqrt(Math.max(0, 1 - k * k))], v.coiffe);
    const i = nappe.geo.index!, p = nappe.pos;
    for (let n = 0; n < i.count; n++) { const o = i.getX(n) * 3; expect(p[o] > 3.5 && p[o + 1] < 4 && p[o + 1] > -4).toBe(false); }
    expect(p.every(Number.isFinite)).toBe(true); expect(coupe.length).toBeGreaterThan(20);
  });
});
