import { describe, expect, it } from 'vitest';
import { corpsLangue, demiOuverture, FORMANTS, GRILLES, INFOS, LIBRE, passe, POSES, profilLangue } from '../src/pose.ts';
import { differences, estBloque, PAR_ID, SONS } from '../src/sons.ts';
import { SOURCES } from '../src/sources.ts';

const haut = (id: string): [number, number] => INFOS[id].top;
const ids = (f: (s: (typeof SONS)[number]) => boolean): string[] => SONS.filter(f).map((s) => s.id);

describe('les fiches', () => {
  it('couvrent 36 sons, chacun avec une forme et des sources', () => {
    expect(SONS.length).toBe(36); expect(new Set(SONS.map((s) => s.id)).size).toBe(36);
    for (const s of SONS) { expect(POSES[s.id], s.id).toBeDefined(); expect(s.sources.length, s.id).toBeGreaterThan(0); for (const k of s.sources) expect(SOURCES[k]).toBeDefined(); expect(s.mot[1].length, s.id).toBeGreaterThan(0); }
  });
  it('les paires sourde et sonore ne diffèrent que par les cordes vocales', () => {
    for (const [a, b] of [['p', 'b'], ['t', 'd'], ['k', 'ɡ'], ['f', 'v'], ['s', 'z'], ['ʃ', 'ʒ']]) {
      const A = PAR_ID[a], B = PAR_ID[b]; expect(A.voix).toBe(false); expect(B.voix).toBe(true); expect(differences(A, B).length, a + b).toBe(1);
      for (const k of Object.keys(GRILLES) as (keyof typeof GRILLES)[]) expect(POSES[a][k]).toEqual(POSES[b][k]);
    }
  });
});

describe('la langue a une forme de langue', () => {
  it('sa largeur est celle mesurée par IRM (4 à 5,1 cm chez 10 hommes)', () => {
    for (const s of SONS) { let w = 0; for (let i = 0; i < 37; i++) w = Math.max(w, 2 * POSES[s.id].T[(i * 7 + 6) * 3 + 2]); expect(w, s.id).toBeGreaterThan(4); expect(w, s.id).toBeLessThan(5.1); }
  });
  it('elle finit en pointe arrondie : elle se resserre et s’amincit jusqu’au bout, sans angle droit', () => {
    for (const s of SONS) {
      const { T, D } = POSES[s.id], large = (i: number): number => T[(i * 7 + 6) * 3 + 2]; expect(large(36), s.id).toBe(0);
      for (let i = 29; i < 37; i++) expect(large(i), `${s.id} ${i}`).toBeLessThan(large(i - 1));
      for (const k of [0, 1]) expect(D[(36 * 4 + 3) * 3 + k], s.id).toBeCloseTo(T[36 * 21 + k], 2);
      const c = profilLangue(POSES[s.id], 6);
      for (let i = 1; i < c.length - 1; i++) { const [a, b, d] = [c[i - 1], c[i], c[i + 1]], u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - b[0], d[1] - b[1]]; if (Math.hypot(u[0], u[1]) < 0.06 || Math.hypot(v[0], v[1]) < 0.06) continue; expect((u[0] * v[0] + u[1] * v[1]) / Math.hypot(u[0], u[1]) / Math.hypot(v[0], v[1]), `${s.id} ${i}`).toBeGreaterThan(0.45); }
    }
  });
  it('en coupe, elle garde à peu près la même taille d’un son à l’autre, et s’appuie sur l’os du menton', () => {
    const aires = SONS.map((s) => { const c = corpsLangue(POSES[s.id]); expect(Math.max(...c.filter((v) => v[1] < -4).map((v) => v[0])), s.id).toBeGreaterThan(3.2); return Math.abs(c.reduce((t, a, i) => { const b = c[(i + 1) % c.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2; });
    const m = aires.reduce((a, b) => a + b) / aires.length; aires.forEach((a, i) => expect(Math.abs(a / m - 1), SONS[i].id).toBeLessThan(0.17));
  });
  it('elle remplit la bouche jusqu’au plancher : son dessous part juste derrière la pointe, comme à l’IRM', () => {
    for (const s of SONS) { const { T, D, F } = POSES[s.id], g = (LIBRE * 4 + 3) * 3; expect(T[36 * 21] - D[g], s.id).toBeLessThan(0.9); expect(D[g + 1], s.id).toBeLessThan(F[16 * 15 + 1] - 0.1); for (let i = LIBRE; i < 35; i++) expect(D[(i * 4 + 3) * 3 + 1], s.id).toBeLessThan(T[i * 21 + 1]); }
  });
});

describe('les formes disent la même chose que les fiches', () => {
  it('le voile est abaissé pour les sons du nez, et seulement pour eux', () => {
    for (const s of SONS) { expect(POSES[s.id].op[0], s.id).toBe(s.voie === 'bouche' ? 0 : 1); if (s.voie !== 'bouche') expect(INFOS[s.id].m.port, s.id).toBeGreaterThan(0.5); }
  });
  it('les lèvres sont fermées pour P, B, M, et seulement pour eux', () => {
    for (const s of SONS) expect(INFOS[s.id].m.lip <= 0, s.id).toBe('pbm'.includes(s.id));
  });
  it("l'air est bloqué par la langue pour T D N C G GN NG ; le L ferme devant mais ses côtés sont ouverts", () => {
    const ferme = ids((s) => !passe(POSES[s.id].C));
    expect(ferme.sort()).toEqual(['t', 'd', 'n', 'k', 'ɡ', 'ɲ', 'ŋ', 'l'].sort());
    for (const s of SONS) if (estBloque(s)) expect(ferme.includes(s.id) || 'pbm'.includes(s.id), s.id).toBe(true);
    // Le long des dents, à mi-palais : la langue touche pour T, elle est loin pour L.
    const bord = (id: string, r: number): number => POSES[id].C[r * 9 + 8];
    for (const r of [18, 21, 24]) { expect(bord('t', r)).toBeLessThan(0.1); expect(bord('l', r)).toBeGreaterThan(0.1); }
  });
  it('la langue touche de plus en plus en arrière : T, puis GN, puis C', () => {
    const [t, gn, k] = ['t', 'ɲ', 'k'].map((i) => INFOS[i].at[0]); expect(t).toBeGreaterThan(4.3); expect(gn).toBeLessThan(t - 1.5); expect(gn).toBeGreaterThan(0); expect(k).toBeLessThan(gn - 1);
  });
  it('un passage étroit reste ouvert pour S, CH et R ; CH est en arrière de S, R est au fond', () => {
    for (const i of ['s', 'ʃ', 'ʁ']) { expect(INFOS[i].m.gap, i).toBeGreaterThan(0.02); expect(INFOS[i].m.gap, i).toBeLessThan(0.3); }
    expect(INFOS['ʃ'].at[0]).toBeLessThan(INFOS.s.at[0] - 0.3); expect(INFOS['ʁ'].at[0]).toBeLessThan(-1);
  });
  it('pour F et V, la lèvre du bas arrive aux dents du haut', () => { for (const s of SONS) expect(INFOS[s.id].m.labdent < 0.2, s.id).toBe('fv'.includes(s.id)); });
  it('les voyelles se rangent comme dans les livres', () => {
    const y = (i: string): number => haut(i)[1], x = (i: string): number => haut(i)[0];
    expect(y('i')).toBeGreaterThan(y('e') - 0.03); expect(y('e')).toBeGreaterThan(y('ɛ')); expect(y('u')).toBeGreaterThan(y('o')); expect(y('o')).toBeGreaterThan(y('ɔ')); expect(y('ɔ')).toBeGreaterThan(y('a'));
    for (const [av, ar] of [['i', 'u'], ['y', 'u'], ['e', 'o'], ['ɛ', 'ɔ']]) expect(x(av)).toBeGreaterThan(x(ar) + 0.7);
    for (const [av, ar] of [['i', 'y'], ['e', 'ø'], ['ɛ', 'œ']]) { expect(INFOS[ar].m.av).toBeGreaterThan(INFOS[av].m.av + 0.3); expect(demiOuverture(POSES[ar])).toBeLessThan(demiOuverture(POSES[av])); }
  });
  it('IN et ON sont plus en arrière que È et O, comme mesuré par IRM', () => {
    const recul = (i: string): number => { let s = 0; for (let r = 6; r < 32; r++) s += POSES[i].T[r * 21]; return s; };
    expect(recul('ɛ̃')).toBeLessThan(recul('ɛ')); expect(recul('ɔ̃')).toBeLessThan(recul('ɔ')); expect(INFOS['ɔ̃'].m.lip).toBeLessThan(INFOS['ɔ'].m.lip);
    expect(haut('ɛ̃')[1]).toBeLessThan(haut('ɛ')[1]); expect(haut('ɑ̃')[1]).toBeLessThan(haut('a')[1]);
  });
  it('le son calculé des voyelles colle aux mesures françaises : F1 et F2 à 7 % près', () => {
    expect(Object.keys(FORMANTS).length).toBe(10);
    for (const [v, f] of Object.entries(FORMANTS)) for (const k of [0, 1]) expect(Math.abs(f.modele[k] / f.cible[k] - 1), v).toBeLessThan(0.07);
  });
});
