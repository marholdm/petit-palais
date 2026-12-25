import { describe, expect, it } from 'vitest';
import { bloqueEtLache, memePlace, OUVRE } from '../src/geste.ts';
import { copie, melange, passe, POSES } from '../src/pose.ts';
import type { Air } from '../src/render/air.ts';
import { levres } from '../src/render/tete.ts';
import { PAR_ID, SONS } from '../src/sons.ts';

const bloquent = SONS.filter((s) => s.groupe === 'bloque');
const air = (voix: boolean): Air => ({ voie: 'bouche', bloque: true, voix, cotes: false, frotte: false, respire: false });
describe("les consonnes qui bloquent l'air", () => {
  it('se ferment, lâchent d’un coup, puis recommencent', () => {
    expect(bloquent.length).toBe(6);
    for (const s of bloquent) {
      const { etapes, reprise } = bloqueEtLache(s, air(s.voix));
      expect(etapes.map((e) => e.air.bloque), s.id).toEqual([true, false, true]); expect(etapes[reprise].air.bloque).toBe(false);
      expect(etapes[1].va!, s.id).toBeLessThan(etapes[2].va! / 2);
      for (const e of etapes) { expect(e.air.voix, s.id).toBe(s.voix); expect(e.duree).toBeGreaterThan(e.va!); }
    }
  });
  it('la bouche ouverte laisse vraiment passer l’air', () => {
    for (const s of bloquent) {
      const q = copie(POSES[s.id]); melange(q, POSES[s.id], POSES.a, OUVRE);
      let m = 9; for (let i = 14; i < 48; i++) m = Math.min(m, q.A[i * 3 + 2]);
      expect(m, s.id).toBeGreaterThan(0.4); expect(passe(q.C), s.id).toBe(true); expect(levres(q, 1).ferme, s.id).toBe(false);
    }
  });
  it('les paires se font à la même place', () => {
    for (const [a, b] of [['p', 'b'], ['t', 'd'], ['k', 'ɡ']]) expect(memePlace(PAR_ID[a], PAR_ID[b]), a + b).toBe(true);
    expect(memePlace(PAR_ID.k, PAR_ID.t)).toBe(false);
  });
});
