import { describe, expect, it } from 'vitest';
import type { P2 } from '../src/pose.ts';
import { CORNETS, FOSSE, SOL_NEZ } from '../src/render/tete.ts';

const dans = (p: P2, c: P2[]): boolean => { let r = false; for (let i = 0, j = c.length - 1; i < c.length; j = i++) if (c[i][1] > p[1] !== c[j][1] > p[1] && p[0] < ((c[j][0] - c[i][0]) * (p[1] - c[i][1])) / (c[j][1] - c[i][1]) + c[i][0]) r = !r; return r; };
describe('l’intérieur du nez', () => {
  const nez = [...FOSSE, ...SOL_NEZ];
  it('les cornets tiennent dans le nez sans se toucher : il reste des fentes pour l’air', () => {
    CORNETS.forEach((c, i) => { for (const p of c) { expect(dans(p, nez), `${i} ${p}`).toBe(true); CORNETS.forEach((d, j) => { if (i !== j) expect(dans(p, d), `${i} ${j} ${p}`).toBe(false); }); } });
  });
  it('la narine est un couloir plus étroit que la cavité derrière elle', () => {
    const haut = (x: number): number => { let a = 9, b = -9; for (let y = 1; y < 7; y += 0.02) if (dans([x, y], nez)) { a = Math.min(a, y); b = Math.max(b, y); } return b - a; };
    expect(haut(6.8)).toBeLessThan(2.3); expect(haut(3)).toBeGreaterThan(4);
  });
});
