import { describe, expect, it } from 'vitest';
import { VISAGES } from '../src/render/visages.ts';
import { PAR_ID, SONS } from '../src/sons.ts';
import { seTient } from '../src/studio.ts';
import { enregistree, nomPrise, prises, trouve, VOIX } from '../src/voix.ts';

describe('les voix', () => {
  it('ont chacune leurs fichiers', () => {
    expect(nomPrise('i', 'son')).toBe('01-son'); expect(nomPrise('i', 'mot', 2)).toBe('voix2-01-mot');
    expect(new Set(SONS.flatMap((s) => VOIX.map((v) => nomPrise(s.id, 'son', v)))).size).toBe(SONS.length * VOIX.length);
  });
  it('se remplacent quand une prise manque', () => {
    prises.set('voix2-01-son', new Blob(['x'])); expect(trouve('i', 'son', 2)).toBe('voix2-01-son'); prises.delete('voix2-01-son');
    if (!enregistree('i', 'son', 2) && enregistree('i', 'son', 1)) expect(trouve('i', 'son', 2)).toBe('01-son');
  });
  it('servent toutes aux visages', () => { expect(new Set(VISAGES.map((v) => v.voix))).toEqual(new Set(VOIX)); });
  it('le studio dit quels sons se tiennent', () => {
    for (const k of ['a', 'ɑ̃', 'm', 's', 'l']) expect(seTient(PAR_ID[k]), k).toBe(true);
    for (const k of ['p', 'ɡ', 'ɲ', 'w']) expect(seTient(PAR_ID[k]), k).toBe(false);
  });
});
