# Petit Palais

Site qui montre en 3D comment la bouche fabrique les 36 sons du français : lèvres, langue, palais, voile du palais, cordes vocales et trajet de l'air. Même famille que Petit Créneau.

## Lancer

Il faut Node 22.12 ou plus récent.

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # vérifie que chaque forme correspond à sa fiche
npm run build        # site statique dans dist/
npm run build:single # une seule page HTML autonome dans dist-single/
```

Il n'y a ni serveur ni compte : `dist/` se dépose sur n'importe quel hébergement statique.

## Ajouter les voix

1. `npm run dev`, puis « Studio voix » en bas à gauche (visible seulement en local). Sur le site en ligne, l'adresse `/#studio` marche aussi.
2. Choisir la voix, 1 ou 2. Pour chaque son : une prise du son, une prise du mot. Les sons qui se tiennent durent une seconde environ, les autres se disent d'un coup. Les consonnes se disent avec un petit « e » (« pe », « be », « te ») ou toutes seules, pas avec un « a ». Les silences sont coupés et le volume égalisé. Les prises restent dans le navigateur.
3. « Exporter les voix » donne `voix-petit-palais.zip`. Dézipper son contenu dans `src/voix/`. Les boutons « Écouter » apparaissent tout seuls.

Noms des fichiers : le numéro du son dans `src/sons.ts`, puis `-son` ou `-mot` (`01-son.wav`, `01-mot.wav`). La voix 2 a le préfixe `voix2-` (`voix2-01-son.wav`). Les voix ont un numéro, pas de genre. Pour en ajouter une : `VOIX` dans `src/voix.ts`.

Chaque visage a sa voix de départ, réglée par `voix` dans `src/render/visages.ts`. Le bandeau des visages permet d'en choisir une autre, qui reste ensuite. En ligne, ce choix n'apparaît que si deux voix ont des prises. Tant qu'une prise manque dans une voix, on entend une autre voix.

## D'où viennent les formes

Le modèle de départ est VocalTractLab (Peter Birkholz), locuteur JD3 : une bouche en 3D réglée sur les IRM d'un homme de langue allemande. Méthode : [Birkholz, 2013, PLOS ONE](https://pmc.ncbi.nlm.nih.gov/articles/PMC3628899).

| Sons | Forme |
|---|---|
| i, u, ou, é, eu, o, è, a… (10 voyelles) | Position IRM, puis réglage au plus près pour que F1, F2, F3 calculés rejoignent les moyennes d'hommes francophones |
| p b m, f v, s z, ch j, l, c g, ille, u (huit), ou (oui) | Position IRM telle quelle, dans la syllabe en « a » pour les consonnes. Le M est un B avec le voile abaissé |
| t d n | Position IRM, langue avancée vers les dents et bords relevés (Dart, 1991 ; Fougeron) |
| gn, ng, r, e (le) | Déduites d'un son voisin : fricative palatale refermée, C avec voile abaissé, fricative uvulaire du modèle, entre « feu » et « fleur » |
| in, un, an, on | Déduites de è, eu, a, o : langue plus basse ou plus reculée, voile abaissé (Delvaux, IRM de 4 personnes ; Carignan, 3 personnes) |

Formants visés et obtenus (Hz) : voir `formants` dans `src/data/bouche.json`. Écart maximal : 6 % sur F1, 3 % sur F2. Sur F3, le « ou » reste 17 % trop haut.

Les valeurs visées viennent du tableau 1 de Meunier (chapitre de phonétique acoustique, HAL hal-00250272), vérifiées sur le document.

## La langue face à des francophones

Le jeu de données d'[Isaieva et coll., 2021](https://www.nature.com/articles/s41597-021-01041-3) contient des IRM fixes en 3D (25 positions utiles ici) et des IRM filmées de vraies phrases. `modele/irm/` relève la langue dans la coupe du milieu chez les quatre personnes dont l'article juge les images bonnes (P1, P5, P6 : hommes ; P10 : femme), cale chaque palais sur celui du modèle, et compare. Un son est « hors » quand le modèle est plus loin de la médiane des quatre qu'aucune d'elles ne l'est des trois autres.

Avant réglage, neuf positions étaient hors, avec une langue le plus souvent trop basse ou trop reculée. `modele/calage.py` les rapproche de la médiane, sans perdre les fréquences des voyelles ni les contacts des consonnes. « In », « an », « c », « ng », « s » et le « o » de « pomme » sont réglés aussi. **Aucun son mesurable n'est plus hors, sur les images fixes comme sur les films.**

| Son | Écart à la médiane, avant (mm) | Après (mm) |
|---|---|---|
| è | 7,6 | 4,3 |
| eu (fleur) | 6,3 | 1,3 |
| o (pomme) | 5,8 | 1,6 |
| in / an / on | 2,3 / 4,4 / 9,7 | 0,4 / 0,4 / 2,6 |
| p / m / f | 4,9 / 7,9 / 6,5 | 1,8 / 1,7 / 0,4 |
| t / n | 6,2 / 7,1 | 2,4 / 2,5 |
| c / ng (films) | 4,8 / 7,0 | 1,4 / 2,3 |
| s / ch | 5,4 / 3,2 | 3,3 / 1,0 |
| r | 5,7 | 0,5 |

- **Le « r ».** Dans le modèle, la langue recule jusqu'à la luette. Chez ces personnes, la luette descend se poser sur la langue, et le nez reste fermé chez trois sur quatre. `export.py` descend donc la luette.
- **Sans image fixe : « gn », « un », le « e » de « le », « ng ».** Mesurés sur les films : 2,9, 1,2, 2,2 et 2,3 mm. « Gn » et « ng » ne reposent que sur deux mots par personne.
- **Films contre images fixes.** Sur les mêmes sons et les mêmes personnes, les deux mesures s'écartent de 1,3 à 4,5 mm. C'est l'ordre de grandeur de l'erreur, avec la différence entre un son tenu et un son dit dans une phrase.
- **Lèvres et voile.** Non réglés : les études ne sont pas d'accord. Lèvres pour « a » : 7 mm ici, 12 dans le modèle, 20 chez Delvaux. Voile pour les sons du nez : 3 à 5 mm ici, 7 à 13 dans le modèle, 13 à 15 chez Delvaux, dont les images ont des pixels de 3 mm. Ces mesures-ci ont été faites hors du dépôt. L'ordre des voyelles, des lèvres les plus fermées aux plus ouvertes, est à peu près le même.
- Quatre personnes, allongées, dans le bruit. Seule la coupe du milieu est comparée, pas les bords de la langue.

## La langue

Le modèle ne décrit que la surface qui borde l'air : le dos de la langue. Ses quatre dernières sections, sous la pointe, sont un repli à angle droit qui ferme le tube, pas une forme de langue. Et elle n'y fait que 3,2 cm de large. `modele/langue.py` garde le dos et complète le reste :

- la largeur va jusqu'aux dents du locuteur, soit 4,5 cm. Moyenne par IRM chez 10 hommes : 4,55 cm (Daniel et coll., 2007) ;
- le bout est rond et libre, avec un pli dessous. Il se dégage quand la langue recule ou se lève ;
- sous le pli, la langue repart vers l'avant. Elle est collée derrière l'os du menton, posée sur le plancher de la bouche et tenue à l'arrière par l'os hyoïde (`corpsLangue` dans `src/pose.ts`). Sa surface en coupe reste la même à 17 % près d'un son à l'autre.

Le bout et le corps suivent les IRM fixes de francophones ([Isaieva et coll., 2021](https://www.nature.com/articles/s41597-021-01041-3), sujets 1 et 3). Le contour a été posé sur leurs coupes du milieu, à la même échelle, calé sur les dents du haut et le palais, pour a, i, ou, o, l et t. Il suit de près le sujet 1 pour i, ou et l. Écarts connus :

- le dos est plus haut que celui du sujet 1 pour a, et plus bas que celui du sujet 3 partout ;
- le « ou » et le « o » du sujet 3 sont plus avancés, sans espace sous le bout ;
- la langue de ces deux personnes descend 1 à 1,5 cm plus bas : 38 et 45 cm² en coupe, contre 24 à 30 ici. Le menton et le larynx du modèle sont plus hauts.

Cette comparaison est faite à l'œil. Elle ne valide pas les 36 positions. Les traits dans la langue montrent le sens des fibres du muscle, sans être relevés un par un.

## Le nez

L'intérieur du nez est relevé sur l'IRM du sujet 1, une seule personne, calée de la même façon : couloir de la narine, plafond, plancher et les trois cornets. La coupe est prise un peu à côté du milieu, car au milieu il y a la cloison, retirée ici. Les fentes entre les cornets sont un peu élargies pour rester visibles. Le cornet du haut se lit mal sur l'image : sa forme est la moins sûre.

Le contact avec le palais et l'acoustique sont toujours calculés sur la surface du modèle.

## Ce qui est dessiné, pas mesuré

- Le bout, le dessous et les bords de la langue, et l'intérieur du nez : dessinés d'après des IRM, dans les limites ci-dessus.
- La tête, les cheveux, le dehors du nez, le cerveau, les vertèbres, les os, les gencives, l'os hyoïde, le cartilage du larynx et l'épaisseur du voile.
- La taille de la tête, du cou et des oreilles suit les moyennes de 4 082 hommes (ANSUR II), dans `src/render/crane.ts`. Les yeux et les joues restent ceux d'un jouet, plus grands que nature.
- L'écart du voile pour les sons du nez : le modèle n'en donne que l'ouverture. Il est réglé pour s'approcher des 11 à 15 mm relevés par Delvaux, moins quand la langue est très en arrière (6 à 8 mm pour « on » et « an »).
- Les lèvres de face : leur profil et la largeur du trou viennent du modèle, le contour est une ellipse. Les voyelles à lèvres étirées sont élargies de 10 à 25 % (`etire` dans `sons.ts`).
- Le sourire : les coins de la bouche remontent au repos, et très peu pendant les sons. Le profil des lèvres et leur ouverture ne changent pas.
- La limite entre le rouge des lèvres et la peau, et le petit creux entre les lèvres et les gencives. Lèvres fermées, le modèle les fait se traverser d'un millimètre : elles sont aplaties l'une contre l'autre.
- Le mouvement d'un son à l'autre : un mélange direct des deux positions, pas une mesure.
- Les consonnes qui bloquent l'air (p, b, t, d, c, g) : la bouche se ferme, retient l'air, puis s'ouvre d'un coup, en boucle. Elle s'ouvre vers le « a », parce que la position fermée vient d'une syllabe en « a », et s'arrête à 60 % du chemin. Les durées sont choisies pour être suivies des yeux.
- Le ruban et les bulles d'air. Par la bouche, ils suivent le milieu du passage donné par le modèle ; par le nez, leur trajet est dessiné. Pendant les consonnes du nez, l'air immobile dans la bouche n'est pas montré.
- L'entrée du larynx, lissée en entonnoir.
- La vitesse de l'air et des cordes vocales, très ralentie.

Rien n'a été relu par un·e orthophoniste.

## Refaire les formes

```bash
cd modele && pip install -r requirements.txt
python voyelles.py    # 5 à 10 min, écrit vowels.json
python calage.py ɔ    # facultatif, pour chacun des sons de REGLES, puis sans argument : irm/calages.json
python positions.py   # les 36 positions et leurs surfaces 3D
python export.py      # complète la langue (langue.py) et écrit src/data/bouche.json
```

Pour refaire la mesure sur les IRM (600 Mo environ, dans `modele/irm/brut`, hors du dépôt) :

```bash
cd modele/irm
python telecharge.py
python contours.py P1   # puis P5, P6, P10 ; regarder les planches brut/*.png
python compare.py       # affiche les écarts, écrit langues.json
python films.py telecharge P1   # facultatif, 7 Go en tout : les films ; puis contours P1, idem pour les autres, puis compare
```

## Code

- `src/sons.ts` : les fiches (textes, sources). `src/sources.ts` : les références.
- `src/pose.ts` : les formes et le mélange entre deux sons.
- `src/geste.ts` : les étapes d'une consonne qui bloque l'air.
- `src/render/tete.ts` : la tête en coupe et de face. `crane.ts` : les proportions de la tête. `visages.ts` : les six visages au choix. `cheveux.ts` : les coiffures. `air.ts` : le trajet de l'air. `scene.ts` : décor, caméra.
- `src/ui/cadrans.ts` : lèvres, palais, cordes vocales. `src/studio.ts` : enregistrement.
- `src/app.ts` : l'interface et l'enchaînement des gestes.

## Pages de texte et référencement

Le site en ligne est `https://palais.marhold.fr`. La construction écrit une page lisible sans JavaScript pour chaque son (`/sons/ou-loup`), cinq comparaisons (`/comparer/u-ou`), plus `/voyelles`, `/consonnes`, `/alphabet-phonetique` et `/methode`, ainsi que `sitemap.xml` et `llms.txt`. Tout vient de `src/sons.ts`, `src/ecritures.ts` et `src/comparaisons.ts` : corriger une fiche corrige sa page.

Les mots de `src/ecritures.ts` viennent de l'OQLF, d'un précis Hachette et du Wiktionnaire. Ceux des comparaisons ont été vérifiés un par un dans le Wiktionnaire. `/?son=u&avec=y` ouvre la bouche en 3D sur une comparaison.

- `src/pages/contenu.ts` : le contenu des pages. `scripts/pages-vite.ts` : leur branchement sur Vite.
- `npm run images` refait les images des sons, l'image de partage et les icônes. À relancer quand la tête, les formes ou le favicon changent (demande Chrome).
- `npm run vignettes` refait seulement les petites images des listes et les images de partage, à partir des images des sons. `npm run images` le lance aussi.

## Licence

GPL 3 ou ultérieure, parce que les données viennent de VocalTractLab, publié sous cette licence. Conséquence : le code du site en ligne doit être accessible à qui le demande (un dépôt GitHub public suffit).
