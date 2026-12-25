import type { P2 } from '../pose.ts';

/** Six visages dessinés, sans mesure. Seul l'habillage change : la bouche, elle, reste la même pour tous. */
export interface Coiffe {
  /** Contour vu de côté : ce qui est dedans est couvert. */
  bord: P2[];
  /** Épaisseur loin du bord, et distance qu'il faut pour l'atteindre. */
  epais: number; arrondi: number;
  /** Boucles : nombre, rayon, relief. */
  boucles?: [number, number, number];
  /** Mèches ou plis : nombre autour de la tête, relief. */
  meches?: [number, number];
  /** Cheveux qui pendent : étirement vers le bas. */
  tombe?: number;
  chignon?: boolean; foulard?: boolean;
}
export interface Visage {
  id: string;
  /** Petit dessin du bouton : derrière la tête, devant. CH est la couleur des cheveux ou du tissu. */
  icone: [string, string];
  nom: string; peau: string; joue: string; cheveux: string; sourcil: string; iris: string;
  /** Demi-largeur du nez. */
  nez: number; coiffe: Coiffe;
  cils?: boolean; taches?: boolean; lunettes?: string; appareil?: string; boucle?: string;
}

const LOIN: P2[] = [[-12, 6], [-9, 15], [4, 16], [11, 13]];
/** Front, tempe, patte, tour de l'oreille, nuque. */
const COURT: P2[] = [[9, 9.3], [5.6, 9.1], [3.9, 8.3], [2.9, 6.9], [2.2, 5.2], [1.7, 3.5], [0.75, 3.3], [0.6, 4.5], [-0.3, 5], [-1.6, 4.9], [-2.6, 4], [-2.9, 2.2], [-3.6, 0.4], [-5.2, -1.3], [-10, -1.8], ...LOIN];
const TIRE: P2[] = [[9, 9.7], [5.4, 9.5], [3.6, 8.5], [2.4, 7], [1.6, 5.3], [0.6, 4.8], [-1.6, 4.9], [-2.7, 4], [-3.2, 2.4], [-4.2, 0.8], [-5.4, -0.6], [-10, -0.9], ...LOIN];
const FRANGE: P2[] = [[9, 7.5], [5, 7.5], [3.4, 7.2], [2.7, 5.5], [2.3, 2], [2.1, -1], [1.7, -3.4], [-10, -3.6], ...LOIN];
const FOULARD: P2[] = [[9, 9.3], [5.4, 9.1], [4.1, 7.8], [3.3, 5.6], [2.9, 2.6], [2.8, -0.5], [2.9, -3], [2.7, -4.6], [1.4, -7], [-10, -7], ...LOIN];

export const VISAGES: Visage[] = [
  { id: 'boucles', icone: ['<g fill="CH"><circle cx="8" cy="12" r="5"/><circle cx="24" cy="12" r="5"/><circle cx="12" cy="7" r="5"/><circle cx="20" cy="7" r="5"/></g>', '<path d="M8 13c2-5 14-5 16 0-1-7-15-7-16 0z" fill="CH"/>'], nom: 'Boucles rousses et taches de rousseur', peau: '#ffd0b0', joue: '#ff9c8c', cheveux: '#c8562a', sourcil: '#a5441f', iris: '#3d7a5c', nez: 1.05, taches: true, coiffe: { bord: COURT, epais: 0.55, arrondi: 1, boucles: [96, 1.65, 1.05] } },
  { id: 'afro', icone: ['<circle cx="16" cy="13" r="12.500" fill="CH"/>', ''], nom: 'Afro et boucles d’oreilles', peau: '#94593a', joue: '#c0604c', cheveux: '#33222e', sourcil: '#2c1c24', iris: '#4a2a1c', nez: 1.35, cils: true, boucle: '#ffd23f', coiffe: { bord: TIRE, epais: 2.7, arrondi: 3, boucles: [420, 0.85, 0.42] } },
  { id: 'carre', icone: ['<path d="M4 27V15a12 12 0 0 1 24 0v12z" fill="CH"/>', '<path d="M8 15c0-9 16-9 16 0z" fill="CH"/>'], nom: 'Carré noir et frange', peau: '#f6c89c', joue: '#ff9d86', cheveux: '#2f2a45', sourcil: '#2f2a45', iris: '#33201c', nez: 1.1, coiffe: { bord: FRANGE, epais: 0.7, arrondi: 0.9, meches: [15, 0.09], tombe: 1.25 } },
  { id: 'foulard', icone: ['<path d="M4 31V16a12 12 0 0 1 24 0v15z" fill="CH"/>', ''], nom: 'Foulard', peau: '#d39a6c', joue: '#e27f68', cheveux: '#2fa893', sourcil: '#4a2c22', iris: '#5b3420', nez: 1.15, cils: true, coiffe: { bord: FOULARD, epais: 0.75, arrondi: 0.7, meches: [5, 0.12], foulard: true } },
  { id: 'chignon', icone: ['<circle cx="16" cy="5" r="4" fill="CH"/><circle cx="16" cy="16" r="10.500" fill="CH"/>', '<path d="M8 15c2-4 14-4 16 0-1-8-15-8-16 0z" fill="CH"/><g fill="none" stroke="#f0483e" stroke-width="1.500"><circle cx="12.500" cy="18" r="3.200"/><circle cx="19.500" cy="18" r="3.200"/></g>'], nom: 'Chignon gris et lunettes', peau: '#f3bd98', joue: '#f8917f', cheveux: '#d8d3e4', sourcil: '#a49db5', iris: '#3f6ea8', nez: 1.15, lunettes: '#f0483e', coiffe: { bord: TIRE, epais: 0.5, arrondi: 0.9, meches: [12, 0.08], chignon: true } },
  { id: 'ras', icone: ['', '<path d="M7.500 16c0-11 17-11 17 0-3-4-14-4-17 0z" fill="CH"/><circle cx="6.800" cy="18" r="2.200" fill="#7fd9f2"/><circle cx="25.200" cy="18" r="2.200" fill="#7fd9f2"/>'], nom: 'Cheveux ras et appareil auditif', peau: '#70432e', joue: '#a34f40', cheveux: '#2a1d24', sourcil: '#23171c', iris: '#3a2018', nez: 1.35, appareil: '#7fd9f2', coiffe: { bord: COURT, epais: 0.16, arrondi: 0.5 } },
];

/** Portrait miniature, pour le bouton. */
export const portrait = (v: Visage): string => `<svg viewBox="0 0 32 32" aria-hidden="true">${v.icone[0]}<ellipse cx="16" cy="18" rx="8.500" ry="10" fill="${v.peau}"/><g fill="#1d1830"><circle cx="12.700" cy="18" r="1.300"/><circle cx="19.300" cy="18" r="1.300"/></g><path d="M12.500 22.500c2 2 5 2 7 0" fill="none" stroke="#1d1830" stroke-width="1.500" stroke-linecap="round"/>${v.icone[1]}</svg>`.replaceAll('CH', v.cheveux);
