# Petit Palais

Les 36 sons du français en 3D (Three.js, TypeScript, Vite, sans framework ni serveur). Le README décrit la méthode, les sources et ce qui n'est pas mesuré.

- **La justesse passe avant tout.** Ne pas retoucher une forme à la main dans `bouche.json` : changer `modele/`, relancer, puis `npm test`. Chaque affirmation d'une fiche doit tenir à une source de `src/sources.ts`. Dire ce qui varie ou n'est pas sûr.
- `npm test` compare les formes aux fiches : contacts, voile, lèvres, ordre des voyelles, acoustique. Un échec veut dire que le dessin et le texte se contredisent.
- Code, commentaires, textes et commits en français. Le site tutoie, phrases courtes, pour tout public.
- On nomme les sons par leur écriture (« ou », « ch »), jamais par le nom de la lettre. Les identifiants internes sont en API (`ɡ` est le caractère phonétique, pas le g du clavier).
- `/?test` expose `window.app`. `app.manuel = true` coupe la boucle, puis `app.image(dt)` avance à la main. `/?son=u` ouvre un son.
- Repère 3D en centimètres : x vers l'avant du visage, y vers le haut, coupe en z = 0, moitié gardée en z positif.
