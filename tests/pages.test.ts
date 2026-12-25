import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { adresse, image, llms, pages, plan, SITE } from '../src/pages/contenu.ts';
import { SONS } from '../src/sons.ts';

const P = pages(), chemins = new Set(['', ...P.map((p) => p.chemin)]);
describe('les pages de texte', () => {
  it('ont chacune une adresse simple, un titre et une description à elles', () => {
    for (const k of ['chemin', 'titre', 'description'] as const) expect(new Set(P.map((p) => p[k])).size, k).toBe(P.length);
    for (const s of SONS) expect(adresse(s)).toMatch(/^[a-z]+-[a-z]+$/);
    for (const p of P) { expect(p.titre.length, p.titre).toBeLessThanOrEqual(70); expect(p.html.match(/<h1>/g)?.length, p.chemin).toBe(1); expect(p.html).not.toMatch(/undefined|\[object/); }
  });
  it('ne mènent à aucune page qui manque', () => {
    for (const p of P) for (const [, l] of p.html.matchAll(/<a [^>]*href="(\.[^"]*)"/g)) expect(chemins.has(new URL(l, `${SITE}/${p.chemin}`).pathname.slice(1)), `${p.chemin} → ${l}`).toBe(true);
  });
  it('ont leur image (sinon : npm run images)', () => { for (const s of SONS) expect(existsSync(`public${image(s)}`), image(s)).toBe(true); });
  it('sont toutes dans le plan du site, et tous les sons dans llms.txt', () => {
    for (const c of chemins) expect(plan()).toContain(`<loc>${SITE}/${c}</loc>`);
    for (const s of SONS) expect(llms()).toContain(`${SITE}/sons/${adresse(s)})`);
  });
});
