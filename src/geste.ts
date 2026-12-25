import type { Air } from './render/air.ts';
import type { Son } from './sons.ts';

/**
 * Une position à rejoindre : `va` est le temps du mouvement, `duree` le temps total avant la suivante.
 * `part` arrête le mouvement en chemin (1 : on va jusqu'à la position).
 */
export interface Etape { pose: string; duree: number; air: Air; va?: number; part?: number }
/** Temps du passage direct d'un son à l'autre, assez lent pour le suivre des yeux. */
export const PASSAGE = 0.7;
/** Où s'arrête l'ouverture, sur le chemin qui va de la consonne à « a ». */
export const OUVRE = 0.6;
/** Les étapes à jouer, et celle où l'on revient ensuite pour recommencer. */
export interface Geste { etapes: Etape[]; reprise: number }

/** Deux sons faits à la même place, avec la même forme : seules les cordes vocales les séparent. */
export const memePlace = (a: Son, b: Son): boolean => a !== b && a.groupe === b.groupe && a.levres === b.levres && a.langue === b.langue;

/**
 * Consonne qui bloque l'air : la bouche se ferme, l'air attend, elle s'ouvre d'un coup, et ça recommence.
 * Elle s'ouvre vers « a », parce que sa position vient d'une syllabe en « a ». Les cordes vocales restent celles de la consonne.
 * `ferme` : la bouche est déjà à cette place, on lâche plus tôt.
 */
export function bloqueEtLache(s: Son, air: Air, ferme = false): Geste {
  return {
    etapes: [
      { pose: s.id, va: ferme ? 0.25 : PASSAGE, duree: ferme ? 0.7 : PASSAGE + 0.6, air },
      { pose: 'a', part: OUVRE, va: 0.13, duree: 1, air: { ...air, bloque: false } },
      { pose: s.id, va: 0.4, duree: 1.5, air },
    ],
    reprise: 1,
  };
}
