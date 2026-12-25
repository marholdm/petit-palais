/** Studio d'enregistrement : une prise pour le son, une pour le mot. Tout reste dans ce navigateur jusqu'à l'export. */
import { SONS, type Son } from './sons.ts';
import { h, icon } from './ui/dom.ts';
import { enregistree, garde, jette, joue, nomPrise, prises, VOIX, type Prise, type Voix } from './voix.ts';

/** Coupe les silences du début et de la fin, égalise le volume et rend un WAV mono 16 bits. */
export function enWav(x: Float32Array, hz: number): Blob {
  let max = 0; for (const v of x) max = Math.max(max, Math.abs(v));
  const seuil = max * 0.04, marge = Math.round(hz * 0.06); let a = 0, b = x.length - 1;
  while (a < b && Math.abs(x[a]) < seuil) a++; while (b > a && Math.abs(x[b]) < seuil) b--;
  const y = x.subarray(Math.max(0, a - marge), Math.min(x.length, b + marge * 2)), g = max > 0 ? 0.89 / max : 1, n = y.length;
  const o = new DataView(new ArrayBuffer(44 + n * 2)), t = (p: number, s: string): void => { for (let i = 0; i < s.length; i++) o.setUint8(p + i, s.charCodeAt(i)); };
  t(0, 'RIFF'); o.setUint32(4, 36 + n * 2, true); t(8, 'WAVEfmt '); o.setUint32(16, 16, true); o.setUint16(20, 1, true); o.setUint16(22, 1, true); o.setUint32(24, hz, true); o.setUint32(28, hz * 2, true); o.setUint16(32, 2, true); o.setUint16(34, 16, true); t(36, 'data'); o.setUint32(40, n * 2, true);
  const f = Math.min(n / 2, hz * 0.012);
  for (let i = 0; i < n; i++) o.setInt16(44 + i * 2, Math.max(-1, Math.min(1, y[i] * g * Math.min(1, i / f, (n - 1 - i) / f))) * 32767, true);
  return new Blob([o.buffer as ArrayBuffer], { type: 'audio/wav' });
}
/** Archive ZIP sans compression. */
export async function zip(l: { nom: string; b: Blob }[]): Promise<Blob> {
  const T = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (d: Uint8Array): number => { let c = 0xffffffff; for (const v of d) c = T[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const m: BlobPart[] = [], dir: BlobPart[] = []; let pos = 0, td = 0;
  for (const { nom, b } of l) {
    const d = new Uint8Array(await b.arrayBuffer()), n = new TextEncoder().encode(nom), c = crc(d);
    const e = new DataView(new ArrayBuffer(30)); e.setUint32(0, 0x04034b50, true); e.setUint16(4, 20, true); e.setUint16(12, 33, true); e.setUint32(14, c, true); e.setUint32(18, d.length, true); e.setUint32(22, d.length, true); e.setUint16(26, n.length, true);
    const r = new DataView(new ArrayBuffer(46)); r.setUint32(0, 0x02014b50, true); r.setUint16(4, 20, true); r.setUint16(6, 20, true); r.setUint16(14, 33, true); r.setUint32(16, c, true); r.setUint32(20, d.length, true); r.setUint32(24, d.length, true); r.setUint16(28, n.length, true); r.setUint32(42, pos, true);
    m.push(e.buffer as ArrayBuffer, n, d); dir.push(r.buffer as ArrayBuffer, n); pos += 30 + n.length + d.length; td += 46 + n.length;
  }
  const f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, l.length, true); f.setUint16(10, l.length, true); f.setUint32(12, td, true); f.setUint32(16, pos, true);
  return new Blob([...m, ...dir, f.buffer as ArrayBuffer], { type: 'application/zip' });
}

/** Un son qu'on peut tenir se tient une seconde ; les autres se disent d'un coup. */
export const seTient = (s: Son): boolean => s.groupe !== 'bloque' && s.groupe !== 'glisse' && s.id !== 'ɲ';

export function ouvre(fini: () => void): void {
  const d = document.getElementById('studio') as HTMLDialogElement; if (d.open) return;
  const info = h('p', { class: 'etat', role: 'status' }), jauge = h('progress', { max: SONS.length * 2, value: 0 }); let voix: Voix = 1, rec: MediaRecorder | null = null, micro: MediaStream | null = null;
  const compte = (): void => { const n = SONS.reduce((k, s) => k + Number(enregistree(s.id, 'son', voix)) + Number(enregistree(s.id, 'mot', voix)), 0); jauge.value = n; info.textContent = `${n} prise${n > 1 ? "s" : ""} sur ${SONS.length * 2}`; };
  const enregistre = async (id: string, p: Prise, b: HTMLElement, maj: () => void): Promise<void> => {
    if (rec) { rec.stop(); return; }
    try { micro ??= await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch { info.textContent = 'Le micro est bloqué ici. Lance le site sur ton ordinateur (npm run dev) ou autorise le micro dans le navigateur.'; return; }
    const nom = nomPrise(id, p, voix), m: Blob[] = [], r = (rec = new MediaRecorder(micro)); b.classList.add('rouge'); b.textContent = 'Arrêter';
    r.ondataavailable = (e) => m.push(e.data);
    r.onstop = async () => {
      rec = null; b.classList.remove('rouge');
      try { const ctx = new AudioContext(), a = await ctx.decodeAudioData(await new Blob(m, { type: r.mimeType }).arrayBuffer()); await garde(nom, enWav(a.getChannelData(0), a.sampleRate)); void ctx.close(); compte(); } catch { info.textContent = "Cette prise n’a pas marché, recommence."; }
      maj();
    };
    r.start(); setTimeout(() => { if (rec === r) r.stop(); }, 6000);
  };
  const ligne = (id: string, p: Prise, dit: string): HTMLElement => {
    const c = h('div', { class: 'prise' });
    const maj = (): void => {
      const e = h('button', { class: 'btn', type: 'button' }, enregistree(id, p, voix) ? 'Refaire' : 'Enregistrer'); e.onclick = () => void enregistre(id, p, e, maj);
      c.replaceChildren(h('span', {}, dit), e, ...(enregistree(id, p, voix) ? [h('button', { class: 'rond', type: 'button', 'aria-label': 'Écouter', html: icon.play, onclick: () => joue(id, p, 1, voix) })] : []), ...(prises.has(nomPrise(id, p, voix)) ? [h('button', { class: 'rond', type: 'button', 'aria-label': 'Effacer', html: icon.cross, onclick: () => { void jette(nomPrise(id, p, voix)).then(() => { compte(); maj(); }); } })] : []));
    };
    maj(); return c;
  };
  const exporte = async (): Promise<void> => {
    if (!prises.size) { info.textContent = 'Il n’y a encore aucune prise à exporter.'; return; }
    const b = await zip([...prises].map(([nom, x]) => ({ nom: `${nom}.wav`, b: x }))), a = h('a', { href: URL.createObjectURL(b), download: 'voix-petit-palais.zip' }); a.click();
  };
  const liste = h('ol', { class: 'liste' }), choix = h('div', { class: 'choix-voix', role: 'group', 'aria-label': 'Voix à enregistrer' });
  const prend = (v: Voix): void => {
    if (rec) { info.textContent = 'Arrête d’abord la prise en cours.'; return; }
    voix = v;
    choix.replaceChildren(...VOIX.map((x) => h('button', { class: x === v ? 'btn principal' : 'btn', type: 'button', 'aria-pressed': String(x === v), onclick: () => prend(x) }, `Voix ${x}`)));
    liste.replaceChildren(...SONS.map((s) => h('li', {}, h('b', { class: `gros ${s.groupe}` }, s.lettre), h('div', {}, ligne(s.id, 'son', `Le son, ${seTient(s) ? 'tiens 1 seconde' : 'd’un coup'} : ${s.dire}`), ligne(s.id, 'mot', `Le mot : ${s.mot.join('')}`)))));
    compte();
  };
  d.replaceChildren(h('form', { method: 'dialog' }, h('button', { class: 'rond', 'aria-label': 'Fermer', html: icon.cross })), h('h2', {}, 'Studio voix'),
    h('p', {}, 'Dis le son, pas le nom de la lettre : « ssss », pas « esse ». Quand c’est écrit « tiens », garde le son une seconde environ, sans changer de hauteur. Sinon, dis-le d’un coup. Parle normalement, dans une pièce calme, à une main du micro. Les silences sont coupés tout seuls.'),
    choix,
    h('div', { class: 'suivi' }, jauge, info, h('button', { class: 'btn principal', type: 'button', onclick: () => void exporte() }, 'Exporter les voix')),
    liste);
  prend(1);
  d.onclose = () => { rec?.stop(); micro?.getTracks().forEach((t) => t.stop()); micro = null; history.replaceState(null, '', location.pathname + location.search); fini(); };
  d.showModal(); d.scrollTop = 0;
}
