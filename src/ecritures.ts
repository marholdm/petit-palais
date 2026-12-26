/**
 * Les façons d'écrire chaque son : l'écriture entre crochets, dans un mot. Le premier mot est celui de la fiche.
 * Tous les autres mots viennent du tableau de l'OQLF (`oqlfapi`), du précis Hachette ou du Wiktionnaire : ne rien ajouter sans vérifier.
 */
import type { SourceId } from './sources.ts';

export const ECRITURES: Record<string, string> = {
  i: 'l[i]t v[i]e [î]le l[y]s',
  y: 'l[u]ne têt[u] d[û]',
  u: 'l[ou]p r[ou]e c[oû]t',
  e: 'bl[é] nag[er] parl[ez]',
  ø: 'f[eu] bl[eu] j[eû]ne v[œu]',
  o: 'vél[o] d[o]s r[ô]le [au]be ois[eau]',
  ɛ: 'l[ai]t p[ai]x m[è]re b[ê]te p[e]rsil bal[ei]ne ball[et]',
  œ: 'fl[eu]r b[eu]rre [œu]f c[ue]illir',
  ɔ: 'p[o]mme m[o]rt dinos[au]re rh[u]m',
  a: 'ch[a]t t[a]ble dég[â]t f[e]mme',
  ə: 'l[e] d[e]nier m[e]nuet',
  'ɛ̃': 'lap[in] mat[in] t[im]bre m[ain] d[aim] pl[ein] ag[en]da s[ym]pa',
  'œ̃': 'br[un] l[un]di déf[un]t h[um]ble',
  'ɑ̃': 'd[an]s r[an]g [am]bre d[en]t t[em]ps t[aon]',
  'ɔ̃': 'p[on]t b[on] n[om]bre',
  p: '[p]ont ja[pp]er',
  b: '[b]allon ra[bb]in',
  t: '[t]apis be[tt]e [th]é',
  d: '[d]ent a[dd]itif',
  k: '[c]adeau [c]ol [qu]i [k]ayak co[q] a[cc]ueil [ch]ronomètre',
  ɡ: '[g]âteau va[gu]e se[c]onde',
  m: '[m]aison gra[mm]e',
  n: '[n]ez so[nn]er auto[mn]e',
  ɲ: 'monta[gn]e li[gn]e',
  ŋ: 'parki[ng] campi[ng]',
  f: '[f]eu o[ff]re [ph]rase',
  v: '[v]ache [w]agon',
  s: '[s]oleil tre[ss]e [c]e balan[ç]oire [sc]ience ra[t]ion di[x]',
  z: '[z]èbre [z]oo poi[s]on di[x]ième',
  ʃ: '[ch]at [sch]isme [sh]ort',
  ʒ: '[j]ardin gor[g]e [ge]ai',
  ʁ: '[r]oue a[rr]ête [rh]inocéros',
  l: '[l]une so[l]eil be[ll]e',
  j: 'f[ille] ca[ill]e conse[il] p[i]ed [y]aourt',
  ɥ: 'h[u]it t[u]ile n[u]it',
  w: '[ou]i j[ou]et t[o]it',
};
export const SOURCES_ECRITURES: SourceId[] = ['oqlfapi', 'hachette', 'wiktionnaire'];

export type Mot = [avant: string, ecrit: string, apres: string];
/** Les écritures d'un son, dans l'ordre, chacune avec ses mots. */
export function ecritures(id: string): Map<string, Mot[]> {
  const r = new Map<string, Mot[]>();
  for (const m of ECRITURES[id].split(' ')) {
    const [, a, e, z] = m.match(/^([^[\]]*)\[([^[\]]+)\]([^[\]]*)$/)!;
    r.set(e, [...(r.get(e) ?? []), [a, e, z]]);
  }
  return r;
}
