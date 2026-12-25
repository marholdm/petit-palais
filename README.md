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
2. Pour chaque son : une prise du son, une prise du mot. Les consonnes se disent avec un petit « e » (« pe », « be », « te ») ou toutes seules, pas avec un « a ». Les silences sont coupés et le volume égalisé. Les prises restent dans le navigateur.
3. « Exporter les voix » donne `voix-petit-palais.zip`. Dézipper son contenu dans `src/voix/`. Les boutons « Écouter » apparaissent tout seuls.

Noms des fichiers : le numéro du son dans `src/sons.ts`, puis `-son` ou `-mot` (`01-son.wav`, `01-mot.wav`).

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

Les valeurs visées viennent du tableau 1 de Meunier (chapitre de phonétique acoustique, HAL hal-00250272), lu dans un extrait de recherche : le PDF n'était pas accessible. **À revérifier sur le document.**

## Ce qui est dessiné, pas mesuré

- La tête, les cheveux, le nez, les fosses nasales, le cerveau, les vertèbres, les os, les gencives et l'épaisseur du voile.
- L'écart du voile pour les sons du nez : le modèle n'en donne que l'ouverture. Il est réglé pour s'approcher des 11 à 15 mm relevés par Delvaux, moins quand la langue est très en arrière (6 à 8 mm pour « on » et « an »).
- Les lèvres de face : leur profil et la largeur du trou viennent du modèle, le contour est une ellipse. Les voyelles à lèvres étirées sont élargies de 10 à 25 % (`etire` dans `sons.ts`).
- Le sourire : les coins de la bouche remontent au repos, et très peu pendant les sons. Le profil des lèvres et leur ouverture ne changent pas.
- La limite entre le rouge des lèvres et la peau, et le petit creux entre les lèvres et les gencives. Lèvres fermées, le modèle les fait se traverser d'un millimètre : elles sont aplaties l'une contre l'autre.
- Le mouvement d'un son à l'autre : un mélange direct des deux positions, pas une mesure.
- Le ruban et les bulles d'air. Par la bouche, ils suivent le milieu du passage donné par le modèle ; par le nez, leur trajet est dessiné. Pendant les consonnes du nez, l'air immobile dans la bouche n'est pas montré.
- Les bords de la langue, prolongés à plat jusqu'aux dents pour calculer le contact avec le palais.
- L'entrée du larynx, lissée en entonnoir.
- La vitesse de l'air et des cordes vocales, très ralentie.

Aucune forme n'a été comparée directement à des IRM de francophones, ni relue par un·e orthophoniste. Pour aller plus loin : [IRM de 10 francophones, Isaieva et coll., 2021](https://www.nature.com/articles/s41597-021-01041-3).

## Refaire les formes

```bash
cd modele && pip install -r requirements.txt
python voyelles.py    # 5 à 10 min, écrit vowels.json
python positions.py   # les 36 positions et leurs surfaces 3D
python export.py      # écrit src/data/bouche.json
```

## Code

- `src/sons.ts` : les fiches (textes, sources). `src/sources.ts` : les références.
- `src/pose.ts` : les formes et le mélange entre deux sons.
- `src/render/tete.ts` : la tête en coupe et de face. `visages.ts` : les six visages au choix. `cheveux.ts` : les coiffures. `air.ts` : le trajet de l'air. `scene.ts` : décor, caméra.
- `src/ui/cadrans.ts` : lèvres, palais, cordes vocales. `src/studio.ts` : enregistrement.
- `src/app.ts` : l'interface et l'enchaînement des gestes.

## Pages de texte et référencement

Le site en ligne est `https://palais.marhold.fr`. La construction écrit une page lisible sans JavaScript pour chaque son (`/sons/ou-loup`), plus `/voyelles`, `/consonnes` et `/alphabet-phonetique`, ainsi que `sitemap.xml` et `llms.txt`. Tout vient de `src/sons.ts` : corriger une fiche corrige sa page.

- `src/pages/contenu.ts` : le contenu des pages. `scripts/pages-vite.ts` : leur branchement sur Vite.
- `npm run images` refait les images des sons, l'image de partage et les icônes. À relancer quand la tête, les formes ou le favicon changent (demande Chrome).

## Licence

GPL 3 ou ultérieure, parce que les données viennent de VocalTractLab, publié sous cette licence. Conséquence : le code du site en ligne doit être accessible à qui le demande (un dépôt GitHub public suffit).
