/**
 * Les pages de texte, lisibles sans JavaScript : une par son, plus les voyelles, les consonnes, l'alphabet phonétique, les comparaisons et la méthode.
 * Tout vient des fiches de `sons.ts`, de `ecritures.ts` et de `comparaisons.ts` : corriger une fiche corrige sa page, le plan du site et llms.txt.
 */
import { COMPARAISONS, type Comparaison } from '../comparaisons.ts';
import { ecritures, SOURCES_ECRITURES, type Mot } from '../ecritures.ts';
import { differences, estBloque, GROUPES, nom, PAR_ID, SONS, type Forme, type Groupe, type Son } from '../sons.ts';
import { SOURCES, type SourceId } from '../sources.ts';

export const SITE = 'https://palais.marhold.fr';
const DEPOT = 'https://github.com/marholdm/petit-palais';
const AUTEUR = { '@type': 'Person', '@id': `${SITE}/#auteur`, name: 'Marhold', url: 'https://github.com/marholdm' };
export interface Page { chemin: string; titre: string; description: string; html: string }

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Espaces insécables dans les guillemets et avant la ponctuation double. */
const insecable = (s: string): string => s.replace(/« /g, '«\u00a0').replace(/ ([»:;?!])/g, '\u00a0$1');
const min = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
const simple = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const motDe = (s: Son): string => s.mot.join('');
const souligne = ([a, e, z]: Mot): string => `${esc(a)}<u>${esc(e)}</u>${esc(z)}`;
const motHtml = (s: Son): string => souligne(s.mot);
export const api = (s: Son): string => `[${s.id === 'ɡ' ? 'g' : s.id}]`;
/** « ou » de « loup » donne ou-loup : le mot évite de confondre les deux « eu », les deux « o »… */
export const adresse = (s: Son): string => `${simple(s.lettre)}-${simple(motDe(s))}`;
export const image = (s: Son): string => `/images/${adresse(s)}.webp`;
/** La même image en 480 pixels de large, pour les listes. */
export const vignette = (s: Son): string => `/images/petites/${adresse(s)}.webp`;
/** L'image montrée quand on partage la page d'un son ou d'une comparaison. */
export const partage = (nom: string): string => `/images/partage/${nom}.jpg`;

const VOYELLES: Groupe[] = ['voyelles', 'nasales'];
const CONSONNES: Groupe[] = ['bloque', 'nez', 'frotte', 'glisse'];
const famille = (s: Son): { chemin: string; titre: string } => (VOYELLES.includes(s.groupe) ? { chemin: 'voyelles', titre: 'Voyelles' } : { chemin: 'consonnes', titre: 'Consonnes' });
const air = (s: Son): string => ({ bouche: estBloque(s) ? 'Bloqué, puis par la bouche' : s.id === 'l' ? 'Par la bouche, sur les côtés' : 'Par la bouche', nez: 'Par le nez', deux: 'Par la bouche et par le nez' })[s.voie];
const cordes = (s: Son): string => (s.voix ? 'Elles vibrent' : 'Écartées, sans vibrer');
const FORME: Record<Forme, string> = {
  irm: 'La position vient d’un modèle réglé sur les IRM d’un homme de langue allemande, qui a ce son ou un son très proche.',
  ajustee: 'La position a été mesurée par IRM chez un homme de langue allemande, puis réglée pour que le son calculé ait les fréquences moyennes de cette voyelle chez des francophones.',
  calee: 'La position vient d’un modèle, dont la langue a été rapprochée de celle de quatre personnes francophones, mesurée par IRM. Quand deux sons ont la même position, comme « p » et « b », un seul des deux a été mesuré.',
  deduite: 'La position est adaptée d’un son voisin, en suivant les études citées. Elle a ensuite été comparée aux IRM filmées de quatre personnes francophones : l’écart reste celui qu’on trouve d’une personne à l’autre.',
};
/** Les trois sons qui ont le moins de différences avec celui-ci, ceux de son groupe d'abord. */
export function proches(s: Son): Son[] {
  const n = (x: Son): number => differences(s, x).length + (x.groupe === s.groupe ? 0 : 0.5);
  return SONS.filter((x) => x !== s).sort((a, b) => n(a) - n(b)).slice(0, 3);
}
/** Ajoute les phrases à la suite, tant que la description tient dans un résultat de recherche. */
const complete = (debut: string, ...suite: string[]): string => suite.reduce((t, p) => (p && t.length + p.length < 160 ? `${t} ${p}` : t), debut);
const guillemets = (l: string[]): string => l.map((e) => `« ${e} »`).join(', ');
const autresEcritures = (s: Son): string[] => [...ecritures(s.id).keys()].filter((e) => e !== s.lettre);
const comparaisonsDe = (s: Son): Comparaison[] => COMPARAISONS.filter((c) => c.sons.includes(s.id));
const deux = (c: Comparaison): [Son, Son] => [PAR_ID[c.sons[0]], PAR_ID[c.sons[1]]];
const entre = (c: Comparaison): string => { const [a, b] = deux(c); return `« ${a.lettre} » et « ${b.lettre} »`; };
const alt = (s: Son): string => `Bouche vue en coupe pour le son ${nom(s)}. Lèvres : ${min(s.levres)}. Langue : ${min(s.langue)}.`;

interface Cadre { chemin: string; titre: string; description: string; h1: string; intro: string; bouton: [string, string]; corps: string; ariane: { chemin: string; titre: string }[]; donnees: object; image?: string; partage?: string }
function page(c: Cadre): Page {
  const r = c.chemin.includes('/') ? '../' : './', url = `${SITE}/${c.chemin}`;
  const ariane = [{ chemin: '', titre: 'Petit Palais' }, ...c.ariane, { chemin: c.chemin, titre: c.h1 }];
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'LearningResource', '@id': `${url}#page`, url, name: c.h1, description: c.description, inLanguage: 'fr', isAccessibleForFree: true, image: SITE + (c.image ?? '/og.jpg'), isPartOf: { '@id': `${SITE}/#site` }, author: AUTEUR, publisher: AUTEUR, ...c.donnees },
    { '@type': 'BreadcrumbList', itemListElement: ariane.map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: a.titre, item: `${SITE}/${a.chemin}` })) },
  ] };
  const html = `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(c.titre)}</title>
    <meta name="description" content="${esc(c.description)}" />
    <link rel="canonical" href="${url}" />
    <meta name="theme-color" content="#4a44d4" />
    <link rel="icon" href="/favicon.ico" sizes="32x32" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Petit Palais" />
    <meta property="og:locale" content="fr_FR" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${esc(c.titre)}" />
    <meta property="og:description" content="${esc(c.description)}" />
    <meta property="og:image" content="${SITE}${c.partage ?? '/og.jpg'}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="stylesheet" href="/src/pages/pages.css" />
    <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
  </head>
  <body>
    <header class="haut"><div class="large">
      <nav class="ariane" aria-label="Fil d’Ariane"><a class="accueil" href="${r}"><img src="/favicon.svg" width="36" height="36" alt="" />Petit Palais</a>${c.ariane.map((a) => `<a href="${r}${a.chemin}">${esc(a.titre)}</a>`).join('')}</nav>
      <h1>${esc(c.h1)}</h1>
      <p class="intro">${esc(c.intro)}</p>
      <a class="bouton" href="${r}${c.bouton[0]}">${esc(c.bouton[1])}</a>
    </div></header>
    <main class="large">
${c.corps}
    </main>
    <footer class="large">
      <nav aria-label="Toutes les pages"><a href="${r}">La bouche en 3D</a><a href="${r}voyelles">Les voyelles</a><a href="${r}consonnes">Les consonnes</a><a href="${r}alphabet-phonetique">L’alphabet phonétique</a><a href="${r}methode">Méthode et contact</a></nav>
      <p>Ce site aide à comprendre. Il ne remplace pas le travail avec un·e orthophoniste. Il est fait par <a rel="author" href="${r}methode">Marhold</a>.</p>
    </footer>
  </body>
</html>
`;
  return { chemin: c.chemin, titre: c.titre, description: c.description, html: insecable(html) };
}

const sources = (ids: SourceId[]): string => `<ul>${ids.map((k) => `<li><a href="${esc(SOURCES[k].url)}">${esc(SOURCES[k].court)}</a>, <cite>${esc(SOURCES[k].titre)}</cite>. ${esc(SOURCES[k].note)}</li>`).join('')}</ul>`;
const citation = (ids: SourceId[]): object => ({ citation: ids.map((k) => ({ '@type': 'CreativeWork', name: SOURCES[k].titre, url: SOURCES[k].url })) });

/** `voix` : les enregistrements présents, du nom (« 01-son ») au fichier. */
function ecouteDe(s: Son, voix: Map<string, string>): string {
  const n = String(SONS.indexOf(s) + 1).padStart(2, '0');
  return ([['son', `Le son « ${s.lettre} »`], ['mot', `Le mot « ${motDe(s)} »`]] as const).filter(([k]) => voix.has(`${n}-${k}`))
    .map(([k, t]) => `<figure><figcaption>${esc(t)}</figcaption><audio controls preload="none" src="${voix.get(`${n}-${k}`)!}"></audio></figure>`).join('');
}
function pageSon(s: Son, voix: Map<string, string>): Page {
  const i = SONS.indexOf(s), f = famille(s), avant = SONS[i - 1], apres = SONS[i + 1];
  const h1 = `Comment prononcer le son « ${s.lettre} » de « ${motDe(s)} »`;
  const ecoute = ecouteDe(s, voix), autres = autresEcritures(s), compare = comparaisonsDe(s);
  const corps = `
      <img class="coupe" src="${image(s)}" width="960" height="720" alt="${esc(alt(s))}" />
      ${ecoute && `<h2>Écouter</h2><div class="ecoute">${ecoute}</div>`}
      <h2>La position de la bouche</h2>
      <table><tbody>
        <tr><th scope="row">Lèvres</th><td>${esc(s.levres)}</td></tr>
        <tr><th scope="row">Langue</th><td>${esc(s.langue)}</td></tr>
        <tr><th scope="row">Air</th><td>${air(s)}</td></tr>
        <tr><th scope="row">Cordes vocales</th><td>${cordes(s)}</td></tr>
        <tr><th scope="row">Écriture phonétique</th><td class="api">${api(s)}</td></tr>
      </tbody></table>
      <div class="essaie"><h2>Essaie</h2><p>${esc(s.essaie)}</p></div>
      <h2>Comment ça s’écrit</h2>
      <p>${autres.length ? 'Le même son peut s’écrire de plusieurs façons. En voici quelques-unes, la liste n’est pas complète.' : `Dans ces mots, ce son s’écrit « ${esc(s.lettre)} ».`}</p>
      <table><thead><tr><th scope="col">On écrit</th><th scope="col">Comme dans</th></tr></thead><tbody>${[...ecritures(s.id)].map(([e, mots]) => `<tr><th scope="row">${esc(e)}</th><td>${mots.map(souligne).join(', ')}</td></tr>`).join('')}</tbody></table>
      ${s.varie ? `<h2>Ça varie</h2><p>${esc(s.varie)}</p>` : ''}
      <h2>Les sons les plus proches</h2>
      <ul class="proches">${proches(s).map((p) => `<li><a href="./${adresse(p)}"><img src="${vignette(p)}" width="480" height="360" alt="" loading="lazy" /><b>${esc(nom(p))}</b></a><ul>${differences(s, p).map((d) => `<li>${esc(d)}</li>`).join('')}</ul></li>`).join('')}</ul>
      ${compare.map((c) => `<p><a href="../comparer/${c.chemin}">Quelle différence entre ${esc(entre(c))} ?</a></p>`).join('')}
      <h2>D’où ça vient</h2>
      <p>${FORME[s.forme]} Le dessous de la langue et l’intérieur du nez sont dessinés d’après des IRM de francophones. Le visage est dessiné pour se repérer. Cette fiche n’a pas été relue par un·e orthophoniste. <a href="../methode">Lire la méthode et ses limites</a>.</p>
      ${sources([...s.sources, ...SOURCES_ECRITURES])}
      <nav class="suite" aria-label="Autres sons">${avant ? `<a rel="prev" href="./${adresse(avant)}">Avant : ${esc(nom(avant))}</a>` : ''}${apres ? `<a rel="next" href="./${adresse(apres)}">Après : ${esc(nom(apres))}</a>` : ''}</nav>`;
  return page({ chemin: `sons/${adresse(s)}`, titre: `${h1} ${api(s)}`, description: complete(`Son « ${s.lettre} » ${api(s)} : ${min(s.geste)}`, autres.length ? `Il s’écrit aussi ${guillemets(autres.slice(0, 3))}.` : '', 'Image en coupe, conseils et sources.', 'À voir en 3D.'), h1, intro: s.geste, bouton: [`?son=${encodeURIComponent(s.id)}`, 'Voir la bouche bouger en 3D'], corps, ariane: [f], image: image(s), partage: partage(adresse(s)), donnees: { learningResourceType: 'Fiche', teaches: `Prononcer le son ${api(s)} du français`, ...citation([...s.sources, ...SOURCES_ECRITURES]) } });
}

const carte = (s: Son): string => `<li><a href="./sons/${adresse(s)}"><img src="${vignette(s)}" width="480" height="360" alt="${esc(alt(s))}" loading="lazy" /><b>${esc(s.lettre)}</b> <span>${motHtml(s)}</span></a></li>`;
const groupes = (ids: Groupe[]): string => GROUPES.filter((g) => ids.includes(g.id)).map((g) => {
  const l = SONS.filter((s) => s.groupe === g.id);
  return `
      <h2>${esc(g.titre)}</h2>
      <p>${esc(g.aide)}</p>
      <ul class="cartes">${l.map(carte).join('')}</ul>
      <div class="defile"><table><thead><tr><th scope="col">Son</th><th scope="col">Lèvres</th><th scope="col">Langue</th><th scope="col">Cordes vocales</th></tr></thead><tbody>${l.map((s) => `<tr><th scope="row"><a href="./sons/${adresse(s)}">${esc(nom(s))}</a></th><td>${esc(s.levres)}</td><td>${esc(s.langue)}</td><td>${cordes(s)}</td></tr>`).join('')}</tbody></table></div>`;
}).join('');
const lien = (id: string): string => { const s = SONS.find((x) => x.id === id)!; return `<a href="./sons/${adresse(s)}">${esc(nom(s))}</a>`; };
/** Les comparaisons dont les deux sons sont dans ces groupes. */
const aComparer = (ids: Groupe[]): string => `
      <h2>À ne pas confondre</h2>
      <ul>${COMPARAISONS.filter((c) => deux(c).every((s) => ids.includes(s.groupe))).map((c) => `<li><a href="./comparer/${c.chemin}">La différence entre ${esc(entre(c))}</a></li>`).join('')}</ul>`;
const nombre = (ids: Groupe[]): number => SONS.filter((s) => ids.includes(s.groupe)).length;

function pageVoyelles(): Page {
  return page({
    chemin: 'voyelles', titre: 'Comment se forment les voyelles du français | Petit Palais',
    description: `Langue, lèvres, voile du palais : comment la bouche forme les ${nombre(VOYELLES)} voyelles du français, avec une image en coupe pour chacune.`,
    h1: 'Comment se forment les voyelles du français', intro: 'Pour une voyelle, les cordes vocales vibrent et l’air sort sans obstacle. C’est la forme de la bouche qui change le son.',
    bouton: ['?son=a', 'Voir les voyelles en 3D'], ariane: [], donnees: { learningResourceType: 'Guide', ...citation(['cnrs', 'delvaux', 'oqlf']) },
    corps: `
      <h2>Ce qui change d’une voyelle à l’autre</h2>
      <ul>
        <li><b>La hauteur de la langue.</b> Elle est tout en haut pour ${lien('i')}, en bas pour ${lien('a')}.</li>
        <li><b>L’avant ou l’arrière.</b> La langue est à l’avant pour ${lien('y')}, à l’arrière pour ${lien('u')}.</li>
        <li><b>Les lèvres.</b> Elles sont étirées pour ${lien('i')}, arrondies pour ${lien('y')}. La langue, elle, bouge à peine.</li>
        <li><b>Le passage du nez.</b> Il s’ouvre pour ${lien('ɛ̃')}, ${lien('œ̃')}, ${lien('ɑ̃')} et ${lien('ɔ̃')}, quand le voile du palais s’abaisse.</li>
      </ul>${aComparer(VOYELLES)}${groupes(VOYELLES)}
      <h2>Sources</h2>${sources(['cnrs', 'delvaux', 'oqlf'])}`,
  });
}
function pageConsonnes(): Page {
  const paires = [['p', 'b'], ['t', 'd'], ['k', 'ɡ'], ['f', 'v'], ['s', 'z'], ['ʃ', 'ʒ']];
  return page({
    chemin: 'consonnes', titre: 'Comment se forment les consonnes du français | Petit Palais',
    description: 'Où la langue se pose, où l’air passe, quand la gorge vibre : comment la bouche forme les consonnes du français, en images.',
    h1: 'Comment se forment les consonnes du français', intro: 'Pour une consonne, la bouche gêne le passage de l’air : elle le bloque, le fait frotter ou l’envoie par le nez.',
    bouton: ['?son=p', 'Voir les consonnes en 3D'], ariane: [], donnees: { learningResourceType: 'Guide', ...citation(['cnrs', 'api', 'dart']) },
    corps: `
      <h2>Trois questions pour reconnaître une consonne</h2>
      <ul>
        <li><b>Où la bouche se resserre-t-elle ?</b> Aux lèvres pour ${lien('p')}, aux dents pour ${lien('t')}, au fond du palais pour ${lien('k')}.</li>
        <li><b>Que fait l’air ?</b> Il s’arrête pour ${lien('t')}, il frotte pour ${lien('s')}, il passe par le nez pour ${lien('n')}.</li>
        <li><b>Les cordes vocales vibrent-elles ?</b> Oui pour ${lien('b')}, non pour ${lien('p')}.</li>
      </ul>
      <h2>Six paires où seule la voix change</h2>
      <p>La bouche fait la même chose pour les deux sons. Pose deux doigts sur ta gorge pour sentir la différence.</p>
      <table><thead><tr><th scope="col">Sans vibration</th><th scope="col">Avec vibration</th></tr></thead><tbody>${paires.map(([a, b]) => `<tr><td>${lien(a)}</td><td>${lien(b)}</td></tr>`).join('')}</tbody></table>${aComparer(CONSONNES)}${groupes(CONSONNES)}
      <h2>Sources</h2>${sources(['cnrs', 'api', 'dart'])}`,
  });
}
function pageApi(): Page {
  return page({
    chemin: 'alphabet-phonetique', titre: `Alphabet phonétique français : les ${SONS.length} sons | Petit Palais`,
    description: `Les ${SONS.length} sons du français avec leur symbole phonétique (API), un mot d’exemple et une fiche qui montre la bouche en coupe.`,
    h1: 'L’alphabet phonétique du français', intro: 'En français, un même son peut s’écrire de plusieurs façons. L’alphabet phonétique donne un seul symbole à chaque son.',
    bouton: ['', 'Voir tous les sons en 3D'], ariane: [], donnees: { learningResourceType: 'Tableau', ...citation(['api', 'cnrs']) },
    corps: `
      <p>Ce tableau compte ${nombre(VOYELLES)} voyelles, ${nombre(['bloque', 'nez', 'frotte'])} consonnes et ${nombre(['glisse'])} sons entre les deux. Tout le monde ne les fait pas tous : beaucoup de gens disent ${lien('œ̃')} comme ${lien('ɛ̃')}, et ${lien('ŋ')} n’existe que dans des mots empruntés à d’autres langues.</p>${GROUPES.map((g) => `
      <h2>${esc(g.titre)}</h2>
      <table><thead><tr><th scope="col">Symbole</th><th scope="col">Son</th><th scope="col">Exemple</th></tr></thead><tbody>${SONS.filter((s) => s.groupe === g.id).map((s) => `<tr><td class="api">${api(s)}</td><td><a href="./sons/${adresse(s)}">« ${esc(s.lettre)} »</a></td><td>${motHtml(s)}</td></tr>`).join('')}</tbody></table>`).join('')}
      <h2>Sources</h2>${sources(['api', 'cnrs'])}`,
  });
}

function pageCompare(c: Comparaison, voix: Map<string, string>): Page {
  const [a, b] = deux(c), f = famille(a), l = (s: Son): string => `<a href="../sons/${adresse(s)}">« ${esc(s.lettre)} »</a>`, src: SourceId[] = [...c.sources, 'wiktionnaire'];
  const ligne = (t: string, v: (s: Son) => string): string => `<tr><th scope="row">${t}</th><td>${v(a)}</td><td>${v(b)}</td></tr>`;
  const ecoute = ecouteDe(a, voix) + ecouteDe(b, voix);
  return page({
    chemin: `comparer/${c.chemin}`, titre: `Différence entre ${entre(c)} : langue et lèvres | Petit Palais`,
    description: complete(c.resume, 'Images en coupe et mots pour s’entraîner.', 'À voir en 3D.'),
    h1: `La différence entre ${entre(c)}`, intro: c.resume, bouton: [`?son=${encodeURIComponent(b.id)}&avec=${encodeURIComponent(a.id)}`, 'Comparer les deux en 3D'], ariane: [f],
    image: image(a), partage: partage(c.chemin), donnees: { learningResourceType: 'Fiche', teaches: `Distinguer les sons ${api(a)} et ${api(b)} du français`, ...citation(src) },
    corps: `
      <div class="paire">${[a, b].map((s) => `<figure><img src="${image(s)}" width="960" height="720" alt="${esc(alt(s))}" /><figcaption>${l(s)} de « ${motHtml(s)} »</figcaption></figure>`).join('')}</div>
      ${ecoute && `<h2>Écouter</h2><div class="ecoute">${ecoute}</div>`}
      <h2>Ce qui bouge</h2>
      <p>${esc(c.bouge)}</p>
      <div class="defile"><table><thead><tr><td></td><th scope="col">${l(a)}</th><th scope="col">${l(b)}</th></tr></thead><tbody>
        ${ligne('Lèvres', (s) => esc(s.levres))}
        ${ligne('Langue', (s) => esc(s.langue))}
        ${ligne('Air', air)}
        ${ligne('Cordes vocales', cordes)}
        ${ligne('Écriture phonétique', (s) => `<span class="api">${api(s)}</span>`)}
        ${ligne('On écrit', (s) => [...ecritures(s.id).keys()].map(esc).join(', '))}
      </tbody></table></div>
      <div class="essaie"><h2>Essaie</h2><p>${esc(c.exercice)}</p></div>
      <h2>Des mots où seul ce son change</h2>
      <p>Dis les deux mots l’un après l’autre.</p>
      <table><thead><tr><th scope="col">Avec « ${esc(a.lettre)} »</th><th scope="col">Avec « ${esc(b.lettre)} »</th></tr></thead><tbody>${c.paires.map(([x, y]) => `<tr><td>${esc(x)}</td><td>${esc(y)}</td></tr>`).join('')}</tbody></table>
      ${c.varie ? `<h2>Ça varie</h2><p>${esc(c.varie)}</p>` : ''}
      <h2>D’autres sons à comparer</h2>
      <ul>${COMPARAISONS.filter((x) => x !== c).map((x) => `<li><a href="./${x.chemin}">La différence entre ${esc(entre(x))}</a></li>`).join('')}</ul>
      <h2>Sources</h2>
      <p>Cette fiche n’a pas été relue par un·e orthophoniste. <a href="../methode">Lire la méthode et ses limites</a>.</p>
      ${sources(src)}`,
  });
}

const TITRE_FORME: Record<Forme, string> = { irm: 'Position du modèle', ajustee: 'Position réglée sur le son', calee: 'Langue réglée sur des francophones', deduite: 'Position déduite' };
function pageMethode(): Page {
  const formes = (['irm', 'ajustee', 'calee', 'deduite'] as Forme[]).map((f) => ({ f, l: SONS.filter((s) => s.forme === f) }));
  const src = Object.keys(SOURCES) as SourceId[];
  return page({
    chemin: 'methode', titre: 'Méthode, sources et contact | Petit Palais',
    description: 'D’où viennent les formes de la bouche, ce qui est mesuré, ce qui est dessiné, ce qui n’est pas sûr, et comment signaler une erreur.',
    h1: 'Comment Petit Palais est fait', intro: 'D’où viennent les images, ce qui est mesuré, ce qui est dessiné et ce qui n’est pas sûr.',
    bouton: ['', 'Voir la bouche en 3D'], ariane: [], donnees: { '@type': ['LearningResource', 'AboutPage'], learningResourceType: 'Méthode', ...citation(src) },
    corps: `
      <h2>Qui fait ce site</h2>
      <p>Petit Palais est fait par <a rel="author" href="${AUTEUR.url}">Marhold</a>. Il est gratuit, sans inscription.</p>
      <p>Rien n’a été relu par un·e orthophoniste. Ce site aide à comprendre, il ne remplace pas un suivi.</p>
      <h2>Signaler une erreur</h2>
      <p>Une position te semble fausse, un texte n’est pas clair ? <a href="${DEPOT}/issues">Écris un message sur GitHub</a>. Il faut un compte, et le message est public.</p>
      <h2>D’où viennent les formes</h2>
      <p>Le modèle de départ est VocalTractLab, de Peter Birkholz : une bouche en 3D réglée sur les IRM d’un homme de langue allemande. Les positions ont ensuite été adaptées au français, de façon différente selon les sons.</p>
      ${formes.map(({ f, l }) => `<h3>${TITRE_FORME[f]} : ${l.length} sons</h3><p>${FORME[f]}</p><p>${l.map((s) => lien(s.id)).join(', ')}.</p>`).join('')}
      <h2>Ce qui est dessiné</h2>
      <ul>
        <li>Le bout, le dessous et les bords de la langue, et l’intérieur du nez : d’après des IRM, sans être mesurés pour chaque son.</li>
        <li>Le visage, les cheveux, le cerveau, les os et les vertèbres : pour se repérer.</li>
        <li>Le passage d’un son à l’autre : un mélange des deux positions, pas une mesure.</li>
        <li>L’air et les cordes vocales : très ralentis.</li>
      </ul>
      <h2>Ce qui n’est pas sûr</h2>
      <ul>
        <li>Les IRM viennent de peu de personnes : une pour le modèle, quatre francophones pour régler la langue. Ta bouche est différente.</li>
        <li>Ces quatre personnes étaient allongées, dans une machine bruyante. Elles tenaient chaque son plusieurs secondes, puis disaient des phrases.</li>
        <li>L’ouverture des lèvres et du voile du palais change beaucoup d’une étude à l’autre. Celle du site est entre les deux études consultées.</li>
        <li>Chaque son est montré seul. Quand on parle, il change selon ses voisins.</li>
      </ul>
      <h2>Le code</h2>
      <p>Le code, les données et le détail des mesures sont <a href="${DEPOT}">publics sur GitHub</a>, sous licence GPL 3. Les données de VocalTractLab sont sous la même licence.</p>
      <h2>Toutes les sources</h2>${sources(src)}`,
  });
}

/** Les liens vers toutes les fiches, pour l'accueil : c'est ce qu'on lit quand la 3D ne démarre pas. */
export const liensAccueil = (): string => insecable(GROUPES.map((g) => `<h3>${esc(g.titre)}</h3>
        <p>${SONS.filter((s) => s.groupe === g.id).map((s) => lien(s.id)).join(', ')}.</p>`).join('\n        ') + `
        <h3>À ne pas confondre</h3>
        <p>${COMPARAISONS.map((c) => `<a href="./comparer/${c.chemin}">${esc(entre(c))}</a>`).join(', ')}.</p>`);

export const pages = (voix = new Map<string, string>()): Page[] => [pageVoyelles(), pageConsonnes(), pageApi(), pageMethode(), ...COMPARAISONS.map((c) => pageCompare(c, voix)), ...SONS.map((s) => pageSon(s, voix))];

export const plan = (): string => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', ...pages().map((p) => p.chemin)].map((c) => `  <url><loc>${SITE}/${c}</loc></url>`).join('\n')}
</urlset>
`;

/** Le site résumé pour les assistants (llmstxt.org) : tout y est, sans avoir à ouvrir chaque page. */
export const llms = (): string => `# Petit Palais

> Site gratuit, en français, qui montre en 3D comment la bouche fabrique les ${SONS.length} sons du français : lèvres, langue, palais, voile du palais, cordes vocales et trajet de l'air. Sans inscription. À ne pas confondre avec le musée parisien du même nom.

Les formes viennent de VocalTractLab (Peter Birkholz), un modèle réglé sur les IRM d'un homme de langue allemande, puis adapté au français d'après des études de phonétique. Pour 22 sons, la langue est réglée sur les IRM de quatre francophones. Chaque fiche dit si sa forme est mesurée, ajustée, réglée sur des francophones ou déduite. Le visage est dessiné, sans mesure. Aucune forme n'a été relue par un ou une orthophoniste : le site aide à comprendre, il ne remplace pas un suivi.

Pour ouvrir un son dans la bouche en 3D : ${SITE}/?son= suivi du symbole phonétique, par exemple ${SITE}/?son=y

## Guides

- [La bouche en 3D](${SITE}/): l'outil interactif, avec ralenti et comparaison de deux sons
- [Les voyelles](${SITE}/voyelles): ce qui change d'une voyelle à l'autre
- [Les consonnes](${SITE}/consonnes): où l'air est gêné, et les paires qui ne diffèrent que par la voix
- [L'alphabet phonétique](${SITE}/alphabet-phonetique): le tableau des ${SONS.length} symboles
- [La méthode](${SITE}/methode): ce qui est mesuré, dessiné ou pas sûr, qui fait le site et où signaler une erreur

## Comparaisons

${COMPARAISONS.map((c) => `- [${entre(c)}](${SITE}/comparer/${c.chemin}): ${c.resume}${c.varie ? ` ${c.varie}` : ''}`).join('\n')}
${GROUPES.map((g) => `
## ${g.titre}

${g.aide}

${SONS.filter((s) => s.groupe === g.id).map((s) => `- [${nom(s)} ${api(s)}](${SITE}/sons/${adresse(s)}): ${s.geste} Lèvres : ${min(s.levres)}. Langue : ${min(s.langue)}. Cordes vocales : ${min(cordes(s))}. S’écrit : ${[...ecritures(s.id).keys()].join(', ')}.${s.varie ? ` Ça varie : ${s.varie}` : ''}`).join('\n')}
`).join('')}
## Sources

${Object.values(SOURCES).map((s) => `- [${s.court}](${s.url}): ${s.titre}. ${s.note}`).join('\n')}
`;
