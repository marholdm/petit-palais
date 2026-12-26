/**
 * Tire des images de `public/images/` celles qui en dépendent : une petite version pour les listes, et une image de partage par son et par comparaison.
 * `npm run vignettes`, ou à la suite de `npm run images`. Demande Chrome.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { COMPARAISONS } from '../src/comparaisons.ts';
import { adresse, image, partage, vignette } from '../src/pages/contenu.ts';
import { PAR_ID, SONS, type Son } from '../src/sons.ts';

const url = (f: string, type: string): string => `data:${type};base64,${readFileSync(f).toString('base64')}`;
const police = url('node_modules/@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2', 'font/woff2');
const source = new Map(SONS.map((s) => [s.id, url(`public${image(s)}`, 'image/webp')]));
const chrome = await chromium.launch({ channel: 'chrome' });
const page = await chrome.newPage({ viewport: { width: 1200, height: 630 } });
for (const d of ['petites', 'partage']) mkdirSync(`public/images/${d}`, { recursive: true });
let poids = 0;
const ecris = (f: string, b: Buffer): void => { writeFileSync(f, b); poids += b.length; };

for (const s of SONS) {
  const r = await page.evaluate(async (src) => {
    const i = new Image(); i.src = src; await i.decode();
    const c = document.createElement('canvas'); c.width = 480; c.height = 360; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 480, 360);
    return c.toDataURL('image/webp', 0.78).split(',')[1];
  }, source.get(s.id)!);
  ecris(`public${vignette(s)}`, Buffer.from(r, 'base64'));
}

const STYLE = `<style>@font-face{font-family:F;src:url(${police});font-weight:300 700}*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;display:flex;background:#4a44d4;color:#fff3df;font:500 40px/1.2 F}
.texte{width:440px;padding:0 20px 0 56px;display:grid;align-content:center;gap:22px}b{font-size:190px;line-height:.9;font-weight:640;letter-spacing:-.03em;color:#e6f25c}small{font-size:30px}u{text-underline-offset:6px}
.vue{flex:1;position:relative;background-size:cover;background-position:38% 50%}.duo{flex:1;display:flex;flex-direction:column}.duo+.duo{border-left:10px solid #4a44d4}.duo b{height:150px;padding-top:4px;font-size:128px;text-align:center}</style>`;
async function photo(html: string, nom: string): Promise<void> {
  await page.setContent(STYLE + html); await page.evaluate(() => document.fonts.load('640 40px F').then(() => document.fonts.ready));
  ecris(`public${partage(nom)}`, await page.screenshot({ type: 'jpeg', quality: 80 }));
}
const vue = (s: Son): string => `<div class="vue" style="background-image:url(${source.get(s.id)!})"></div>`;
for (const s of SONS) await photo(`<div class="texte"><b>${s.lettre}</b><span>comme dans<br>« ${s.mot[0]}<u>${s.mot[1]}</u>${s.mot[2]} »</span><small>Petit Palais</small></div>${vue(s)}`, adresse(s));
for (const c of COMPARAISONS) await photo(c.sons.map((id) => `<div class="duo"><b>${PAR_ID[id].lettre}</b>${vue(PAR_ID[id])}</div>`).join(''), c.chemin);
await chrome.close(); console.log(`${SONS.length} petites images, ${SONS.length + COMPARAISONS.length} images de partage, ${Math.round(poids / 1024)} ko`);
