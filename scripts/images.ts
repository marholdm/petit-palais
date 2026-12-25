/**
 * Fabrique les images du site avec la vraie bouche en 3D : une par son (public/images/), l'image de partage et les icônes.
 * `npm run images`, à relancer quand le rendu, les formes ou le favicon changent. Demande Chrome.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { image } from '../src/pages/contenu.ts';
import { SONS } from '../src/sons.ts';

const serveur = await createServer({ server: { port: 5287 }, logLevel: 'error' }); await serveur.listen();
const chrome = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] });
const page = await chrome.newPage({ viewport: { width: 960, height: 720 } });
page.on('pageerror', (e) => console.error(e));

async function encode(fichier: string, type: string, qualite: number): Promise<void> {
  const png = (await page.screenshot()).toString('base64');
  const r = await page.evaluate(async ({ png, type, qualite }) => {
    const i = new Image(); i.src = `data:image/png;base64,${png}`; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d')!.drawImage(i, 0, 0);
    return c.toDataURL(type, qualite).split(',')[1];
  }, { png, type, qualite });
  writeFileSync(fichier, Buffer.from(r, 'base64')); console.log(fichier, Math.round(r.length * 0.75 / 1024), 'ko');
}
/** Joue le son jusqu'à sa position finale, assez longtemps pour que l'air remplisse son trajet. */
const pose = (id: string): Promise<void> => page.evaluate((id) => {
  const app = (window as any).app; app.manuel = true; app.fige = true; app.choisit(id);
  for (let i = 0; i < 180; i++) app.image(1 / 60);
}, id);

await page.goto(`http://localhost:5287/?test`); await page.waitForFunction('window.app && document.fonts.ready');
await page.addStyleTag({ content: '#ui, .bord, .barre, .vues, #boot { display: none !important } body { display: block !important } #stage { position: fixed !important; inset: 0 !important; height: auto !important } #scene-zone { inset: 0 0 -74px !important }' });
await page.waitForTimeout(400);
mkdirSync('public/images', { recursive: true });
for (const s of SONS) { await pose(s.id); await encode(`public${image(s)}`, 'image/webp', 0.82); }

// Image de partage : le nom à gauche, la tête à droite.
await page.setViewportSize({ width: 1200, height: 630 });
await page.addStyleTag({ content: '#scene-zone { left: 560px !important } .etiquettes { display: none }' });
await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', `<div style="position:fixed;z-index:9;inset:0 auto 0 0;width:560px;box-sizing:border-box;padding:0 40px 0 60px;background:#4a44d4;color:#fff3df;display:grid;align-content:center;gap:28px;font:500 36px/1.25 'Fredoka Variable'">
  <b style="font-size:132px;line-height:.84;font-weight:640;letter-spacing:-.025em;color:#e6f25c">Petit Palais</b><span style="text-wrap:balance">Vois comment ta bouche fabrique les sons</span>
  <i style="position:absolute;top:0;bottom:0;left:559px;width:28px;background:radial-gradient(ellipse 28px 26px at 0 50%,#4a44d4 97%,transparent) 0 0/28px 53px repeat-y"></i></div>`));
await page.waitForTimeout(400); await pose('i'); await encode('public/og.jpg', 'image/jpeg', 0.86);

// Icônes, d'après le favicon. iOS et Android arrondissent eux-mêmes les coins.
const svg = readFileSync('public/favicon.svg', 'utf8'), carre = svg.replace('rx="15"', 'rx="0"');
async function icone(dessin: string, t: number, marge = 0): Promise<Buffer> {
  await page.setViewportSize({ width: t, height: t });
  await page.setContent(`<style>*{margin:0}body{background:${marge ? '#4a44d4' : 'transparent'}}svg{display:block;width:${t - 2 * marge}px;height:${t - 2 * marge}px;margin:${marge}px}</style>${dessin}`);
  return page.screenshot({ omitBackground: true });
}
writeFileSync('public/apple-touch-icon.png', await icone(carre, 180)); writeFileSync('public/icon-192.png', await icone(svg, 192));
writeFileSync('public/icon-512.png', await icone(svg, 512)); writeFileSync('public/icon-maskable.png', await icone(carre, 512, 40));
// Un ICO peut contenir un PNG tel quel : en-tête, une entrée, puis l'image.
const ico = await icone(svg, 48), tete = Buffer.alloc(22);
tete.writeUInt16LE(1, 2); tete.writeUInt16LE(1, 4); tete[6] = 48; tete[7] = 48; tete.writeUInt16LE(1, 10); tete.writeUInt16LE(32, 12); tete.writeUInt32LE(ico.length, 14); tete.writeUInt32LE(22, 18);
writeFileSync('public/favicon.ico', Buffer.concat([tete, ico]));
await chrome.close(); await serveur.close();
