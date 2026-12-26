import { describe, expect, it } from 'vitest';
import irm from '../modele/irm/langues.json';
import { POSES } from '../src/pose.ts';

const [cx, cy] = irm.centre;
/** Distance du centre de la bouche au dos de la langue, dans une direction donnée (degrés, 0 vers l'avant). */
function rayon(id: string, deg: number): number {
  const { T } = POSES[id], a = (deg * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a); let r = NaN;
  for (let i = 0; i < 36; i++) {
    const x = T[i * 21] - cx, y = T[i * 21 + 1] - cy, dx = T[(i + 1) * 21] - cx - x, dy = T[(i + 1) * 21 + 1] - cy - y, n = dx * uy - dy * ux;
    if (Math.abs(n) < 1e-9) continue;
    const t = (y * ux - x * uy) / n, d = (x + dx * t) * ux + (y + dy * t) * uy;
    if (t >= 0 && t <= 1 && d > 0 && !(d < r)) r = d;
  }
  return r;
}

describe('la langue face aux IRM de quatre francophones', () => {
  // 5,5 mm : à peu près ce qui sépare deux personnes. Le R est connu pour en sortir (voir README).
  it('reste à 5,5 mm de leur position médiane, 6 mm pour le R', () => {
    for (const [id, cible] of Object.entries(irm.rayons as Record<string, (number | null)[]>)) {
      const e = cible.flatMap((c, i) => { const r = rayon(id, irm.angles[i]); return c === null || Number.isNaN(r) ? [] : [(r - c) * 10]; });
      expect(e.length, id).toBeGreaterThan(10);
      expect(Math.sqrt(e.reduce((s, v) => s + v * v, 0) / e.length), id).toBeLessThan(id === 'ʁ' ? 6 : 5.5);
    }
  });
});
