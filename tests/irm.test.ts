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
  // 5 mm : à peu près ce qui sépare deux personnes.
  it.each([['tenus', irm.rayons, 5], ['dits dans des phrases', irm.films, 5]] as const)('reste près de leur position médiane, sons %s', (_, rayons, max) => {
    for (const [id, cible] of Object.entries(rayons as Record<string, (number | null)[]>)) {
      const e = cible.flatMap((c, i) => { const r = rayon(id, irm.angles[i]); return c === null || Number.isNaN(r) ? [] : [(r - c) * 10]; });
      expect(e.length, id).toBeGreaterThan(10);
      expect(Math.sqrt(e.reduce((s, v) => s + v * v, 0) / e.length), id).toBeLessThan(max);
    }
  });
  it('pour le R, la luette descend tout près de la langue sans ouvrir le nez', () => {
    const ecart = (id: string): number => { const { Uv, T } = POSES[id]; let d = 9; for (let r = 1; r < 4; r++) for (let c = 0; c < 5; c++) for (let i = 0; i < 37; i++) d = Math.min(d, Math.hypot(Uv[(r * 5 + c) * 3] - T[i * 21], Uv[(r * 5 + c) * 3 + 1] - T[i * 21 + 1])); return d; };
    expect(ecart('ʁ')).toBeLessThan(0.25); expect(ecart('ʁ')).toBeGreaterThan(0.02); expect(POSES['ʁ'].op[0]).toBe(0);
  });
});
