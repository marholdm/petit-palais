/** Les pages qui comparent deux sons proches. Les prononciations des paires de mots sont celles du Wiktionnaire. */
import type { SourceId } from './sources.ts';

/** `chemin` : la fin de l'adresse, /comparer/u-ou. */
export interface Comparaison { chemin: string; sons: [string, string]; resume: string; bouge: string; exercice: string; paires: [string, string][]; varie?: string; sources: SourceId[] }
export const COMPARAISONS: Comparaison[] = [
  {
    chemin: 'u-ou', sons: ['y', 'u'], resume: 'Les lèvres sont arrondies pour les deux. C’est la langue qui change : à l’avant pour « u », à l’arrière pour « ou ».',
    bouge: 'La langue. Les lèvres restent arrondies et en avant.', exercice: 'Tiens un « i », puis arrondis seulement les lèvres : tu arrives à « u ». Garde ces lèvres et recule la langue : tu arrives à « ou ».',
    paires: [['tu', 'tout'], ['rue', 'roue'], ['vu', 'vous'], ['bu', 'boue'], ['lu', 'loup']], sources: ['cnrs', 'jd3', 'meunier'],
  },
  {
    chemin: 'e-aigu-e-grave', sons: ['e', 'ɛ'], resume: 'La langue est à l’avant pour les deux. Pour « è », elle est plus basse et la bouche s’ouvre davantage.',
    bouge: 'La hauteur de la langue et l’ouverture de la bouche.', exercice: 'Dis « é » puis « è » devant un miroir : la bouche s’ouvre.',
    paires: [['fée', 'fait'], ['pré', 'prêt'], ['épée', 'épais'], ['gué', 'guet']],
    varie: 'Tout le monde ne fait pas cette différence en fin de mot. Dans le sud de la France, « fée » et « fait » se disent souvent pareil.', sources: ['cnrs', 'jd3', 'meunier', 'isaieva'],
  },
  {
    chemin: 'an-on', sons: ['ɑ̃', 'ɔ̃'], resume: 'L’air passe par la bouche et par le nez pour les deux. Pour « on », les lèvres sont bien plus arrondies que pour « an ».',
    bouge: 'Surtout les lèvres. La langue est en arrière pour les deux.', exercice: 'Dis « an » puis « on » devant un miroir : regarde tes lèvres s’arrondir.',
    paires: [['blanc', 'blond'], ['sang', 'son'], ['temps', 'ton'], ['lent', 'long'], ['vent', 'vont'], ['banc', 'bon']],
    varie: 'Ces deux sons changent d’une personne à l’autre, pour la langue comme pour les lèvres.', sources: ['delvaux', 'carignan', 'cnrs', 'isaieva'],
  },
  {
    chemin: 'in-un', sons: ['ɛ̃', 'œ̃'], resume: 'La langue est basse et un peu reculée pour les deux. Pour « un », les lèvres s’arrondissent.',
    bouge: 'Les lèvres.', exercice: 'Dis « brin » puis « brun » : si tes lèvres bougent, tu fais la différence.',
    paires: [['brin', 'brun'], ['empreinte', 'emprunte']],
    varie: 'Beaucoup de gens disent « brun » comme « brin » : pour eux, les deux sons n’en font qu’un. Dans le sud, on garde souvent la différence.', sources: ['delvaux', 'api', 'cnrs', 'isaieva'],
  },
  {
    chemin: 's-ch', sons: ['s', 'ʃ'], resume: 'L’air frotte pour les deux. Pour « ch », la langue recule un peu et les lèvres s’avancent.',
    bouge: 'La langue et les lèvres. Les cordes vocales ne vibrent ni pour l’un ni pour l’autre.', exercice: 'Tiens « sss », puis passe à « ch » : la langue recule et les lèvres s’avancent.',
    paires: [['sou', 'chou'], ['sa', 'chat'], ['seau', 'chaud'], ['casse', 'cache'], ['sien', 'chien']], sources: ['cnrs', 'dart', 'jd3', 'isaieva'],
  },
];
