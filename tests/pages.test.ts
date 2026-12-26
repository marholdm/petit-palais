import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COMPARAISONS } from '../src/comparaisons.ts';
import { ECRITURES, ecritures } from '../src/ecritures.ts';
import { adresse, image, liensAccueil, llms, pages, partage, plan, SITE, vignette } from '../src/pages/contenu.ts';
import { PAR_ID, SONS } from '../src/sons.ts';

const P = pages(), chemins = new Set(['', ...P.map((p) => p.chemin)]);
describe('les pages de texte', () => {
  it('ont chacune une adresse simple, un titre et une description à elles', () => {
    for (const k of ['chemin', 'titre', 'description'] as const) expect(new Set(P.map((p) => p[k])).size, k).toBe(P.length);
    for (const s of SONS) expect(adresse(s)).toMatch(/^[a-z]+-[a-z]+$/);
    for (const p of P) { expect(p.titre.length, p.titre).toBeLessThanOrEqual(70); expect(p.description.length, p.chemin).toBeGreaterThan(90); expect(p.description.length, p.chemin).toBeLessThanOrEqual(160); expect(p.html.match(/<h1>/g)?.length, p.chemin).toBe(1); expect(p.html).not.toMatch(/undefined|\[object/); }
  });
  it('ne mènent à aucune page qui manque', () => {
    for (const p of P) for (const [, l] of p.html.matchAll(/<a [^>]*href="(\.[^"]*)"/g)) expect(chemins.has(new URL(l, `${SITE}/${p.chemin}`).pathname.slice(1)), `${p.chemin} → ${l}`).toBe(true);
  });
  it('ont leurs images (sinon : npm run images)', () => {
    for (const f of [...SONS.flatMap((s) => [image(s), vignette(s), partage(adresse(s))]), ...COMPARAISONS.map((c) => partage(c.chemin))]) expect(existsSync(`public${f}`), f).toBe(true);
  });
  it('donnent les écritures de chaque son, en commençant par le mot de la fiche', () => {
    expect(Object.keys(ECRITURES).sort()).toEqual(SONS.map((s) => s.id).sort());
    for (const s of SONS) expect([...ecritures(s.id).values()][0][0], s.id).toEqual(s.mot);
  });
  it('comparent deux sons qui existent, sans contredire leurs fiches', () => {
    for (const c of COMPARAISONS) { expect(c.sons.every((id) => PAR_ID[id]), c.chemin).toBe(true); expect(c.paires.length, c.chemin).toBeGreaterThan(1); }
    const [u, ou] = [PAR_ID.y, PAR_ID.u]; expect(u.levres).toBe(ou.levres); expect(u.langue).not.toBe(ou.langue);
    expect(PAR_ID['ɛ̃'].langue).toBe(PAR_ID['œ̃'].langue); expect(PAR_ID.s.voix || PAR_ID['ʃ'].voix).toBe(false);
  });
  it('sont toutes accessibles depuis la présentation de l’accueil', () => {
    for (const s of SONS) expect(liensAccueil()).toContain(`./sons/${adresse(s)}"`);
    for (const c of COMPARAISONS) expect(liensAccueil()).toContain(`./comparer/${c.chemin}"`);
  });
  it('sont toutes dans le plan du site, et tous les sons dans llms.txt', () => {
    for (const c of chemins) expect(plan()).toContain(`<loc>${SITE}/${c}</loc>`);
    for (const s of SONS) expect(llms()).toContain(`${SITE}/sons/${adresse(s)})`);
  });
});
