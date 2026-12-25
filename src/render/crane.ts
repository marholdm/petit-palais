import type { P2 } from '../pose.ts';

/**
 * Proportions de la tête et du cou, dessinées autour de la bouche mesurée.
 * Repères : moyennes de 4 082 hommes (ANSUR II, 2012), puisque la bouche est celle d'un homme.
 */
export const REPERES = { longueur: 19.95, largeur: 15.43, mentonNez: 12.26, yeux: 6.4, oreille: [3.61, 6.42], cou: 39.8 } as const;
/** Milieu du crâne, vu de côté. */
export const CENTRE: P2 = [-2.9, 5];
/** Demi-largeur de la tête. */
export const LARGE = 7.7;
export const lisse = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** La tête est la plus large au-dessus des oreilles, un peu moins aux pommettes, et se resserre vers le menton. */
export const largeur = (y: number): number => 1 - 0.07 * lisse(9, 4, y) - 0.2 * lisse(3.5, -5.5, y);
/** Profil de la tête sans le nez, de la base du nez à la nuque. */
export const PROFIL: P2[] = [
  [6.35, 1.6], [6.4, 3.6], [6.35, 5.6], [6.7, 7.4], [6.95, 8.9], [6.7, 11], [5.7, 13.6], [3.6, 16.1], [0.6, 17.6], [-2.8, 18.05], [-6.4, 17.3], [-9.8, 15.1], [-12.2, 11.7], [-13.1, 7.8], [-12.6, 4], [-11.4, 1], [-10.4, -1.4],
];
/** Menton, donné mâchoire presque fermée. */
export const MENTON: P2[] = [[5.85, -2.9], [6.05, -3.5], [6.25, -4.15], [6.05, -4.9], [5.2, -5.35], [3.8, -5.6]];
export const COU_AV: P2[] = [[2.2, -6.1], [1.6, -7], [1.6, -8], [1.25, -9.4], [1.3, -12]];
export const COU_AR: P2[] = [[-9.9, -4], [-10.2, -7], [-11, -12]];
export const COU_LARGE = 5.4;
export const NEZ: P2[] = [[6.75, 7.1], [7.05, 6], [7.55, 4.7], [8.2, 3.3], [8.62, 2.45], [8.45, 1.85], [7.95, 1.62], [7.5, 1.72]];
/** Centre et demi-axes de l'oreille. */
export const OREILLE = { x: -4.2, y: 5, l: 1.8, h: 3.2 };
export const YEUX = { y: 6.25, z: 3.2 };
