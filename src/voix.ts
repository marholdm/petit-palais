/**
 * Voix : les fichiers de src/voix/ (son et mot de chaque fiche), ou les prises du studio gardées dans ce navigateur.
 * Noms : le numéro du son dans la liste, puis -son ou -mot. Exemple : 01-son.wav.
 */
import { SONS } from './sons.ts';
export type Prise = 'son' | 'mot';
const LIVREES = import.meta.glob('./voix/*.{wav,mp3,m4a}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const nomPrise = (id: string, p: Prise): string => `${String(SONS.findIndex((s) => s.id === id) + 1).padStart(2, '0')}-${p}`;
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
  try { const k = (await dans('readonly', (s) => s.getAllKeys())) as string[], v = await dans<Blob[]>('readonly', (s) => s.getAll()); k.forEach((n, i) => locales.set(n, v[i])); } catch { /* navigation privée : on fait sans */ }
}
export const prises = locales;
export async function garde(nom: string, b: Blob): Promise<void> { locales.set(nom, b); await dans('readwrite', (s) => s.put(b, nom)); }
export async function jette(nom: string): Promise<void> { locales.delete(nom); await dans('readwrite', (s) => s.delete(nom)); }
export const existe = (id: string, p: Prise): boolean => locales.has(nomPrise(id, p)) || fichiers.has(nomPrise(id, p));

let lecteur: HTMLAudioElement | null = null;
export function joue(id: string, p: Prise, vitesse = 1): void {
  const n = nomPrise(id, p), b = locales.get(n), url = b ? URL.createObjectURL(b) : fichiers.get(n); if (!url) return;
  lecteur?.pause(); lecteur = new Audio(url); lecteur.playbackRate = vitesse; if (b) lecteur.onended = () => URL.revokeObjectURL(url);
  void lecteur.play().catch(() => undefined);
}
