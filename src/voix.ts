/**
 * Voix : les fichiers de src/voix/ (son et mot de chaque fiche), ou les prises du studio gardées dans ce navigateur.
 * Noms : le numéro du son dans la liste, puis -son ou -mot. Exemple : 01-son.wav, ou voix2-01-son.wav pour la deuxième voix.
 */
import { SONS } from './sons.ts';
export type Prise = 'son' | 'mot';
/** Des numéros, sans genre : une voix n'en dit rien. Pour une voix de plus, ajouter son numéro ici. */
export const VOIX = [1, 2] as const;
export type Voix = (typeof VOIX)[number];
const LIVREES = import.meta.glob('./voix/*.{wav,mp3,m4a}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const nomPrise = (id: string, p: Prise, v: Voix = 1): string => `${v === 1 ? '' : `voix${v}-`}${String(SONS.findIndex((s) => s.id === id) + 1).padStart(2, '0')}-${p}`;
const fichiers = new Map<string, string>();
for (const [f, url] of Object.entries(LIVREES)) fichiers.set(f.replace(/^.*\/|\.\w+$/g, ''), url);

const base = (): Promise<IDBDatabase> => new Promise((ok, non) => {
  const r = indexedDB.open('petit-palais', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('prises'); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error);
});
async function dans<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await base(); return new Promise((ok, non) => { const q = f(db.transaction('prises', mode).objectStore('prises')); q.onsuccess = () => ok(q.result); q.onerror = () => non(q.error); });
}
const locales = new Map<string, Blob>();
export async function charge(): Promise<void> {
  try { const k = (await dans('readonly', (s) => s.getAllKeys())) as string[], v = await dans<Blob[]>('readonly', (s) => s.getAll()); k.forEach((n, i) => locales.set(n, v[i]));
    // Premières prises de la deuxième voix, rangées sous un ancien nom.
    for (const n of k) if (n.startsWith('femme-')) { const m = n.replace('femme-', 'voix2-'); if (!locales.has(m)) await garde(m, locales.get(n)!); await jette(n); } } catch { /* navigation privée : on fait sans */ }
}
export const prises = locales;
export async function garde(nom: string, b: Blob): Promise<void> { locales.set(nom, b); await dans('readwrite', (s) => s.put(b, nom)); }
export async function jette(nom: string): Promise<void> { locales.delete(nom); await dans('readwrite', (s) => s.delete(nom)); }
const la = (n: string): boolean => locales.has(n) || fichiers.has(n);
export const enregistree = (id: string, p: Prise, v: Voix): boolean => la(nomPrise(id, p, v));

let voix: Voix = 1;
/** La voix qu'on entend : celle du visage affiché, ou celle qu'on a choisie. */
export function prendsVoix(v: Voix): void { voix = v; }
export const voixPrise = (): Voix => voix;
/** Les voix qui ont au moins une prise : inutile d'en proposer une vide. */
export const voixPretes = (): Voix[] => VOIX.filter((v) => SONS.some((s) => enregistree(s.id, 'son', v) || enregistree(s.id, 'mot', v)));
/** La prise dans la voix demandée ou, tant qu'elle manque, dans une autre. */
export const trouve = (id: string, p: Prise, v: Voix): string | undefined => [v, ...VOIX].map((x) => nomPrise(id, p, x)).find(la);
export const existe = (id: string, p: Prise): boolean => !!trouve(id, p, voix);

let lecteur: HTMLAudioElement | null = null;
/** Charge une prise et rend de quoi la lancer plus tard. À appeler pendant le clic : Safari refuse un son qui n'a pas été chargé par un geste. */
export function prepare(id: string, p: Prise, vitesse = 1, v = voix): (() => void) | null {
  const n = trouve(id, p, v); if (!n) return null; const b = locales.get(n), url = b ? URL.createObjectURL(b) : fichiers.get(n); if (!url) return null;
  lecteur?.pause(); const a = (lecteur = new Audio(url)); a.defaultPlaybackRate = a.playbackRate = vitesse; a.load(); if (b) a.onended = () => URL.revokeObjectURL(url);
  return () => { if (a === lecteur) void a.play().catch(() => undefined); };
}
export function joue(id: string, p: Prise, vitesse = 1, v = voix): void { prepare(id, p, vitesse, v)?.(); }
