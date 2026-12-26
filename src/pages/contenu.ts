/**
 * Les pages de texte, lisibles sans JavaScript : une par son, plus les voyelles, les consonnes et l'alphabet phonétique.
 * Tout vient des fiches de `sons.ts` : corriger une fiche corrige sa page, le plan du site et llms.txt.
 */
import { differences, estBloque, GROUPES, nom, SONS, type Forme, type Groupe, type Son } from '../sons.ts';
import { SOURCES, type SourceId } from '../sources.ts';

export const SITE = 'https://palais.marhold.fr';
export interface Page { chemin: string; titre: string; description: string; html: string }

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Espaces insécables dans les guillemets et avant la ponctuation double. */
const insecable = (s: string): string => s.replace(/« /g, '«\u00a0').replace(/ ([»:;?!])/g, '\u00a0$1');
const min = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
const simple = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const motDe = (s: Son): string => s.mot.join('');
const motHtml = (s: Son): string => `${esc(s.mot[0])}<u>${esc(s.mot[1])}</u>${esc(s.mot[2])}`;
export const api = (s: Son): string => `[${s.id === 'ɡ' ? 'g' : s.id}]`;
/** « ou » de « loup » donne ou-loup : le mot évite de confondre les deux « eu », les deux « o »… */
export const adresse = (s: Son): string => `${simple(s.lettre)}-${simple(motDe(s))}`;
export const image = (s: Son): string => `/images/${adresse(s)}.webp`;

const VOYELLES: Groupe[] = ['voyelles', 'nasales'];
const CONSONNES: Groupe[] = ['bloque', 'nez', 'frotte', 'glisse'];
const famille = (s: Son): { chemin: string; titre: string } => (VOYELLES.includes(s.groupe) ? { chemin: 'voyelles', titre: 'Voyelles' } : { chemin: 'consonnes', titre: 'Consonnes' });
const air = (s: Son): string => ({ bouche: estBloque(s) ? 'Bloqué, puis par la bouche' : s.id === 'l' ? 'Par la bouche, sur les côtés' : 'Par la bouche', nez: 'Par le nez', deux: 'Par la bouche et par le nez' })[s.voie];
const cordes = (s: Son): string => (s.voix ? 'Elles vibrent' : 'Écartées, sans vibrer');
const FORME: Record<Forme, string> = {
  irm: 'La position vient d’un modèle réglé sur les IRM d’un homme de langue allemande, qui a ce son ou un son très proche.',
  ajustee: 'La position a été mesurée par IRM chez un homme de langue allemande, puis réglée pour que le son calculé ait les fréquences moyennes de cette voyelle chez des francophones.',
  calee: 'La position vient d’un modèle, dont la langue a été rapprochée de celle de quatre personnes francophones, mesurée par IRM. Quand deux sons ont la même position, comme « p » et « b », un seul des deux a été mesuré.',
  deduite: 'Ce son n’a pas été mesuré tel quel : la position est adaptée d’un son voisin, en suivant les études citées.',
};
/** Les trois sons qui ont le moins de différences avec celui-ci, ceux de son groupe d'abord. */
export function proches(s: Son): Son[] {
  const n = (x: Son): number => differences(s, x).length + (x.groupe === s.groupe ? 0 : 0.5);
  return SONS.filter((x) => x !== s).sort((a, b) => n(a) - n(b)).slice(0, 3);
}
const alt = (s: Son): string => `Bouche vue en coupe pour le son ${nom(s)}. Lèvres : ${min(s.levres)}. Langue : ${min(s.langue)}.`;

interface Cadre { chemin: string; titre: string; description: string; h1: string; intro: string; bouton: [string, string]; corps: string; ariane: { chemin: string; titre: string }[]; donnees: object; image?: string }
function page(c: Cadre): Page {
  const r = c.chemin.includes('/') ? '../' : './', url = `${SITE}/${c.chemin}`;
  const ariane = [{ chemin: '', titre: 'Petit Palais' }, ...c.ariane, { chemin: c.chemin, titre: c.h1 }];
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'LearningResource', '@id': `${url}#page`, url, name: c.h1, description: c.description, inLanguage: 'fr', isAccessibleForFree: true, image: SITE + (c.image ?? '/og.jpg'), isPartOf: { '@id': `${SITE}/#site` }, publisher: { '@type': 'Organization', name: 'Petit Palais', url: `${SITE}/` }, ...c.donnees },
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
    <meta property="og:image" content="${SITE}/og.jpg" />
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
      <nav aria-label="Toutes les pages"><a href="${r}">La bouche en 3D</a><a href="${r}voyelles">Les voyelles</a><a href="${r}consonnes">Les consonnes</a><a href="${r}alphabet-phonetique">L’alphabet phonétique</a></nav>
      <p>Ce site aide à comprendre. Il ne remplace pas le travail avec un·e orthophoniste.</p>
    </footer>
  </body>
</html>
`;
  return { chemin: c.chemin, titre: c.titre, description: c.description, html: insecable(html) };
}

const sources = (ids: SourceId[]): string => `<ul>${ids.map((k) => `<li><a href="${esc(SOURCES[k].url)}">${esc(SOURCES[k].court)}</a>, <cite>${esc(SOURCES[k].titre)}</cite>. ${esc(SOURCES[k].note)}</li>`).join('')}</ul>`;
const citation = (ids: SourceId[]): object => ({ citation: ids.map((k) => ({ '@type': 'CreativeWork', name: SOURCES[k].titre, url: SOURCES[k].url })) });

/** `voix` : les enregistrements présents, du nom (« 01-son ») au fichier. */
function pageSon(s: Son, voix: Map<string, string>): Page {
  const i = SONS.indexOf(s), n = String(i + 1).padStart(2, '0'), f = famille(s), avant = SONS[i - 1], apres = SONS[i + 1];
  const h1 = `Comment prononcer le son « ${s.lettre} » de « ${motDe(s)} »`;
  const ecoute = ([['son', `Le son « ${s.lettre} »`], ['mot', `Le mot « ${motDe(s)} »`]] as const).filter(([k]) => voix.has(`${n}-${k}`))
    .map(([k, t]) => `<figure><figcaption>${esc(t)}</figcaption><audio controls preload="none" src="${voix.get(`${n}-${k}`)!}"></audio></figure>`).join('');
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
      ${s.varie ? `<h2>Ça varie</h2><p>${esc(s.varie)}</p>` : ''}
      <h2>Les sons les plus proches</h2>
      <ul class="proches">${proches(s).map((p) => `<li><a href="./${adresse(p)}"><img src="${image(p)}" width="960" height="720" alt="" loading="lazy" /><b>${esc(nom(p))}</b></a><ul>${differences(s, p).map((d) => `<li>${esc(d)}</li>`).join('')}</ul></li>`).join('')}</ul>
      <h2>D’où ça vient</h2>
      <p>${FORME[s.forme]} Le dessous de la langue et l’intérieur du nez sont dessinés d’après des IRM de francophones. Le visage est dessiné pour se repérer.</p>
      ${sources(s.sources)}
      <nav class="suite" aria-label="Autres sons">${avant ? `<a rel="prev" href="./${adresse(avant)}">Avant : ${esc(nom(avant))}</a>` : ''}${apres ? `<a rel="next" href="./${adresse(apres)}">Après : ${esc(nom(apres))}</a>` : ''}</nav>`;
  return page({ chemin: `sons/${adresse(s)}`, titre: `${h1} ${api(s)}`, description: `Son « ${s.lettre} » ${api(s)} : ${min(s.geste)}`, h1, intro: s.geste, bouton: [`?son=${encodeURIComponent(s.id)}`, 'Voir la bouche bouger en 3D'], corps, ariane: [f], image: image(s), donnees: { learningResourceType: 'Fiche', teaches: `Prononcer le son ${api(s)} du français`, ...citation(s.sources) } });
}

const carte = (s: Son): string => `<li><a href="./sons/${adresse(s)}"><img src="${image(s)}" width="960" height="720" alt="${esc(alt(s))}" loading="lazy" /><b>${esc(s.lettre)}</b> <span>${motHtml(s)}</span></a></li>`;
const groupes = (ids: Groupe[]): string => GROUPES.filter((g) => ids.includes(g.id)).map((g) => {
  const l = SONS.filter((s) => s.groupe === g.id);
  return `
      <h2>${esc(g.titre)}</h2>
      <p>${esc(g.aide)}</p>
      <ul class="cartes">${l.map(carte).join('')}</ul>
      <div class="defile"><table><thead><tr><th scope="col">Son</th><th scope="col">Lèvres</th><th scope="col">Langue</th><th scope="col">Cordes vocales</th></tr></thead><tbody>${l.map((s) => `<tr><th scope="row"><a href="./sons/${adresse(s)}">${esc(nom(s))}</a></th><td>${esc(s.levres)}</td><td>${esc(s.langue)}</td><td>${cordes(s)}</td></tr>`).join('')}</tbody></table></div>`;
}).join('');
const lien = (id: string): string => { const s = SONS.find((x) => x.id === id)!; return `<a href="./sons/${adresse(s)}">${esc(nom(s))}</a>`; };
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
      </ul>${groupes(VOYELLES)}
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
      <table><thead><tr><th scope="col">Sans vibration</th><th scope="col">Avec vibration</th></tr></thead><tbody>${paires.map(([a, b]) => `<tr><td>${lien(a)}</td><td>${lien(b)}</td></tr>`).join('')}</tbody></table>${groupes(CONSONNES)}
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

export const pages = (voix = new Map<string, string>()): Page[] => [pageVoyelles(), pageConsonnes(), pageApi(), ...SONS.map((s) => pageSon(s, voix))];

export const plan = (): string => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', ...pages().map((p) => p.chemin)].map((c) => `  <url><loc>${SITE}/${c}</loc></url>`).join('\n')}
</urlset>
`;

/** Le site résumé pour les assistants (llmstxt.org) : tout y est, sans avoir à ouvrir chaque page. */
export const llms = (): string => `# Petit Palais

> Site gratuit, en français, qui montre en 3D comment la bouche fabrique les ${SONS.length} sons du français : lèvres, langue, palais, voile du palais, cordes vocales et trajet de l'air. Sans inscription. À ne pas confondre avec le musée parisien du même nom.

Les formes viennent de VocalTractLab (Peter Birkholz), un modèle réglé sur les IRM d'un homme de langue allemande, puis adapté au français d'après des études de phonétique. Pour 16 sons, la langue est réglée sur les IRM de quatre francophones. Chaque fiche dit si sa forme est mesurée, ajustée, réglée sur des francophones ou déduite. Le visage est dessiné, sans mesure. Aucune forme n'a été relue par un ou une orthophoniste : le site aide à comprendre, il ne remplace pas un suivi.

Pour ouvrir un son dans la bouche en 3D : ${SITE}/?son= suivi du symbole phonétique, par exemple ${SITE}/?son=y

## Guides

- [La bouche en 3D](${SITE}/): l'outil interactif, avec ralenti et comparaison de deux sons
- [Les voyelles](${SITE}/voyelles): ce qui change d'une voyelle à l'autre
- [Les consonnes](${SITE}/consonnes): où l'air est gêné, et les paires qui ne diffèrent que par la voix
- [L'alphabet phonétique](${SITE}/alphabet-phonetique): le tableau des ${SONS.length} symboles
${GROUPES.map((g) => `
## ${g.titre}

${g.aide}

${SONS.filter((s) => s.groupe === g.id).map((s) => `- [${nom(s)} ${api(s)}](${SITE}/sons/${adresse(s)}): ${s.geste} Lèvres : ${min(s.levres)}. Langue : ${min(s.langue)}. Cordes vocales : ${min(cordes(s))}.${s.varie ? ` Ça varie : ${s.varie}` : ''}`).join('\n')}
`).join('')}
## Sources

${Object.values(SOURCES).map((s) => `- [${s.court}](${s.url}): ${s.titre}. ${s.note}`).join('\n')}
`;
