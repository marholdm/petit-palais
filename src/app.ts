import { bloqueEtLache, memePlace, PASSAGE, type Etape, type Geste } from './geste.ts';
import { copie, INFOS, melange, POSES, type Pose } from './pose.ts';
import { Decor, type Air, type Vue } from './render/scene.ts';
import { SOURIRE } from './render/tete.ts';
import { portrait, VISAGES } from './render/visages.ts';
import { differences, estBloque, GROUPES, nom, PAR_ID, SONS, type Forme, type Son } from './sons.ts';
import { SOURCES } from './sources.ts';
import { Cadrans } from './ui/cadrans.ts';
import { h, icon } from './ui/dom.ts';
import { charge, existe, joue, prendsVoix, prepare, VOIX, voixPretes, voixPrise, type Voix } from './voix.ts';

const FORME: Record<Forme, [string, string]> = {
  irm: ['Forme mesurée', "Position tirée d’un modèle réglé sur les IRM d’un homme de langue allemande, qui a ce son ou un son très proche."],
  ajustee: ['Forme mesurée, puis ajustée au français', "Position mesurée par IRM, puis réglée pour que le son calculé ait les fréquences moyennes de cette voyelle chez des personnes francophones."],
  calee: ['Langue réglée sur des francophones', "Position d’un modèle, dont la langue a été rapprochée de celle de quatre personnes francophones, mesurée par IRM. Quand deux sons ont la même position, comme « p » et « b », un seul des deux a été mesuré."],
  deduite: ['Forme déduite', "La position est adaptée d’un son voisin, en suivant les études citées. Elle a ensuite été comparée aux IRM filmées de quatre personnes francophones : l’écart reste celui qu’on trouve d’une personne à l’autre."],
};
const RESPIRE: Air = { voie: 'nez', bloque: false, voix: false, cotes: false, frotte: false, respire: true };
const airDe = (s: Son): Air => ({ voie: s.voie, bloque: estBloque(s), voix: s.voix, cotes: s.id === 'l', frotte: s.groupe === 'frotte' && s.id !== 'l', respire: false });
const VUES: [Vue, string][] = [['cote', 'De côté'], ['moitie', 'De trois quarts'], ['face', 'De face']];
const NOMS: { nom: string; ou: (p: Pose) => [number, number]; cote: 1 | -1 }[] = [
  { nom: 'nez', ou: () => [7, 3.2], cote: 1 },
  { nom: 'cornets', ou: () => [2.1, 3.1], cote: 1 },
  { nom: 'palais dur', ou: () => [1.6, 1.85], cote: 1 },
  { nom: 'palais mou', ou: (p) => [p.V[2 * 18], p.V[2 * 18 + 1] + 0.3], cote: -1 },
  { nom: 'luette', ou: (p) => [p.Uv[30], p.Uv[31]], cote: -1 },
  { nom: 'dents', ou: () => [5.35, -0.3], cote: 1 },
  { nom: 'lèvres', ou: (p) => [p.L[7 * 3], p.L[7 * 3 + 1]], cote: 1 },
  { nom: 'langue', ou: (p) => [(p.T[18 * 21] + 1.2) / 2, p.T[18 * 21 + 1] - 1.6], cote: -1 },
  { nom: 'pharynx', ou: () => [-2.7, -3], cote: -1 },
  { nom: 'épiglotte', ou: (p) => [p.E[30], p.E[31]], cote: -1 },
  { nom: 'cordes vocales', ou: (p) => [p.W[0] * 0.5 + p.F[0] * 0.5, p.W[1]], cote: 1 },
];

export class App {
  readonly decor: Decor; readonly cadrans = new Cadrans();
  private pose = copie(POSES.repos); private depart = copie(POSES.repos);
  private etapes: Etape[] = []; private reprise: number | null = null; private attente: (() => void) | null = null; private k = 0; private te = 0; private actuel = 'repos';
  private etire = 1; private etireDe = 1; private sourire: number = SOURIRE.repos; private sourireDe: number = SOURIRE.repos; private lent = false; private noms = true; private compare = false; private autre: string | null = null; private t = 0;
  private ui: HTMLElement; private fiche: HTMLElement; private touches = new Map<string, HTMLElement>(); private etiquettes: HTMLElement[] = []; private barre!: Record<string, HTMLButtonElement>; private vues = new Map<Vue, HTMLButtonElement>(); private visages = new Map<string, HTMLButtonElement>(); private choix!: HTMLElement; private voix = new Map<Voix, HTMLButtonElement>(); private groupeVoix!: HTMLElement; private voixChoisie: Voix | null = null;
  private tailles: number[] = []; private scene: HTMLElement; private volet!: HTMLElement; private poignee!: HTMLButtonElement; manuel = false; son: Son | null = null;
  /** Pour les images du site : garde la bouche fermée au lieu de lâcher l'air. */
  fige = false;

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement) {
    this.ui = ui; this.decor = new Decor(canvas); this.scene = document.getElementById('scene-zone')!;
    this.fiche = h('section', { class: 'fiche', 'aria-live': 'polite' });
    this.montre(); this.gestes(canvas); this.accueil(); this.premierVisage();
    const taille = (): void => this.taille(); addEventListener('resize', taille); const vu = new ResizeObserver(taille); vu.observe(this.scene); vu.observe(ui); vu.observe(this.choix); taille();
    addEventListener('keydown', (e) => { if (document.querySelector('dialog[open]')) return; if (e.key === 'Escape' && this.compare) this.bascule('compare'); });
    void charge().then(() => { if (this.son) this.ecrit(); this.montreVoix(); });
    // `/?son=u` ouvre un son, `/?son=u&avec=y` le compare à un autre.
    const [s, avec] = ['son', 'avec'].map((k) => new URLSearchParams(location.search).get(k) ?? '');
    if (PAR_ID[s]) { if (PAR_ID[avec] && avec !== s) { this.choisit(avec); this.bascule('compare'); } this.choisit(s); }
  }

  // --- Mise en page
  private montre(): void {
    const clavier = h('nav', { class: 'clavier', 'aria-label': 'Sons du français' });
    for (const g of GROUPES) {
      const l = h('div', { class: `touches ${g.id}` });
      for (const s of SONS.filter((x) => x.groupe === g.id)) {
        const b = h('button', { class: 'touche', type: 'button', 'aria-pressed': 'false', 'aria-label': `Le son « ${s.lettre} » de ${s.mot.join('')}`, onclick: () => this.choisit(s.id) }, h('b', {}, s.lettre), h('span', {}, s.mot[0], h('u', {}, s.mot[1]), s.mot[2]));
        this.touches.set(s.id, b); l.append(b);
      }
      clavier.append(h('section', {}, h('h2', {}, g.titre), l));
    }
    const btn = (k: string, ic: string, t: string, f: () => void): HTMLButtonElement => { const b = h('button', { class: 'outil', type: 'button', onclick: f, 'aria-label': t }, h('i', { html: ic }), h('span', {}, t)); this.barre = { ...this.barre, [k]: b }; return b; };
    const ico = (d: string): string => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const barre = h('div', { class: 'barre' },
      btn('rejoue', icon.restart, 'Rejouer', () => { if (this.son) this.rejoue(); }),
      btn('lent', ico('<path d="M4 17h12a4 4 0 1 0-4-4c0 2 2 3 3.500 2.500"/><path d="M16 17h2.500c1.500 0 2.500-1 2.500-2.500V9M21 9l1-2.500M21 9l-2-2"/>'), 'Ralenti', () => this.bascule('lent')),
      btn('compare', ico('<rect x="3.500" y="6" width="7" height="12" rx="2.500"/><rect x="13.500" y="6" width="7" height="12" rx="2.500"/>'), 'Comparer', () => this.bascule('compare')),
      btn('noms', ico('<path d="M4 12l7-7h8v8l-7 7z"/><circle cx="15" cy="9" r="1"/>'), 'Noms', () => this.bascule('noms')));
    const vues = h('div', { class: 'vues', role: 'group', 'aria-label': 'Point de vue' });
    for (const [v, t] of VUES) { const b = h('button', { type: 'button', 'aria-pressed': 'false', onclick: () => this.vue(v) }, t); this.vues.set(v, b); vues.append(b); }
    this.barre.noms.setAttribute('aria-pressed', 'true');
    const et = h('div', { class: 'etiquettes', 'aria-hidden': 'true' }); this.etiquettes = NOMS.map((n) => { const e = h('i', { class: n.cote > 0 ? 'g' : 'd' }, h('span', {}, n.nom)); et.append(e); return e; });
    this.choix = h('div', { class: 'visages', role: 'group', 'aria-label': 'Choisis un visage et une voix', hidden: true });
    for (const v of VISAGES) { const b = h('button', { type: 'button', 'aria-pressed': 'false', 'aria-label': v.nom, title: v.nom, html: portrait(v), onclick: () => this.visage(v.id, true) }); this.visages.set(v.id, b); this.choix.append(b); }
    this.groupeVoix = h('div', { class: 'voix' }); this.choix.append(this.groupeVoix);
    for (const v of VOIX) { const b = h('button', { type: 'button', 'aria-pressed': 'false', onclick: () => this.prendVoix(v) }, `Voix ${v}`); this.voix.set(v, b); this.groupeVoix.append(b); }
    this.scene.append(et, vues, this.choix, barre);
    // Sur petit écran, la fiche est un volet qu'on ouvre et qu'on replie. Replié, il laisse la place à la tête.
    this.poignee = h('button', { class: 'poignee', type: 'button', onclick: () => this.deplie(!this.ouverte) });
    this.volet = h('div', { class: 'volet' }); this.deplie(false); this.glisse();
    this.ui.append(
      h('header', { class: 'marque' }, h('h1', {}, 'Petit Palais'), h('p', {}, 'Vois comment ta bouche fabrique les sons.')),
      clavier, this.volet);
    this.volet.append(this.poignee, this.fiche,
      h('footer', {}, h('button', { class: 'lien', type: 'button', onclick: () => this.apropos() }, "D’où viennent les images ?"), import.meta.env.DEV && h('a', { class: 'lien', href: '#studio' }, 'Studio voix')));
  }
  private get ouverte(): boolean { return !this.volet.classList.contains('reduit'); }
  private deplie(oui: boolean): void {
    this.volet.classList.toggle('reduit', !oui); document.body.classList.toggle('fiche-ouverte', oui); this.volet.scrollTop = 0;
    this.poignee.setAttribute('aria-expanded', String(oui)); this.poignee.setAttribute('aria-label', oui ? 'Réduire la fiche' : 'Ouvrir la fiche');
  }
  /** Le volet s'ouvre d'un geste vers le haut et se replie vers le bas. Replié, un toucher sur son titre suffit. */
  private glisse(): void {
    let y0 = 0, haut = false;
    this.volet.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; haut = this.volet.scrollTop <= 0; }, { passive: true });
    this.volet.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientY - y0; if (d < -30 && !this.ouverte) this.deplie(true); else if (d > 60 && haut && this.ouverte) this.deplie(false); }, { passive: true });
    this.fiche.addEventListener('click', (e) => { if (!this.ouverte && (e.target as HTMLElement).closest('.tete, .vide') && this.petit) this.deplie(true); });
  }
  private get petit(): boolean { return matchMedia('(max-width: 999px)').matches; }
  private accueil(): void {
    this.fiche.replaceChildren(h('div', { class: 'vide' }, h('h2', {}, 'Choisis un son'), h('p', {}, "La tête est coupée en deux pour montrer ce qui se passe dedans. La flèche avec des bulles, c’est l’air qui monte des poumons et sort par la bouche ou par le nez. Il est bleu, et devient jaune quand les cordes vocales vibrent."), h('p', {}, 'Fais glisser la tête pour la tourner.')), this.cadrans.el);
    this.cadrans.dit('Fermées', 'Au repos', 'Écartées');
  }
  private ecrit(): void {
    const s = this.son!, cle = (t: string, v: string): HTMLElement => h('div', {}, h('dt', {}, t), h('dd', {}, v));
    const voie = { bouche: estBloque(s) ? 'Bloqué, puis par la bouche' : s.id === 'l' ? 'Par la bouche, sur les côtés' : 'Par la bouche', nez: 'Par le nez', deux: 'Par la bouche et par le nez' }[s.voie];
    const son = existe(s.id, 'son'), mot = existe(s.id, 'mot');
    const tete = h('div', { class: 'tete' }, h('b', { class: `gros ${s.groupe}` }, s.lettre), h('div', {}, h('h2', {}, 'comme dans ', h('span', {}, s.mot[0], h('u', {}, s.mot[1]), s.mot[2])), h('p', { class: 'api', title: 'Écriture phonétique internationale' }, `[${s.id === 'ɡ' ? 'g' : s.id}]`)));
    const ecoute = son || mot ? h('div', { class: 'ecoute' }, son && h('button', { class: 'btn', type: 'button', onclick: () => { this.rejoue(); this.parle(); } }, 'Écouter le son'), mot && h('button', { class: 'btn', type: 'button', onclick: () => { this.attente = null; joue(s.id, 'mot', this.lent ? 0.6 : 1); } }, 'Écouter le mot')) : null;
    const [ft, fx] = FORME[s.forme];
    const src = h('details', {}, h('summary', {}, "D’où ça vient"), h('p', {}, h('b', {}, `${ft}. `), fx), h('ul', {}, ...s.sources.map((k) => h('li', {}, h('a', { href: SOURCES[k].url, target: '_blank', rel: 'noopener' }, SOURCES[k].court), ` : ${SOURCES[k].note}`))));
    let comp: HTMLElement | null = null;
    if (this.compare) {
      const a = this.autre ? PAR_ID[this.autre] : null;
      comp = h('div', { class: 'comp' }, a && a !== s ? h('div', {}, h('h3', {}, `De ${nom(a)} à ${nom(s)}`), h('ul', {}, ...differences(a, s).map((d) => h('li', {}, d))), h('p', { class: 'mini' }, 'Le trait jaune montre la langue du son précédent.'), h('button', { class: 'btn', type: 'button', onclick: () => this.choisit(a.id) }, `Revenir à ${nom(a)}`)) : h('p', {}, 'Choisis un deuxième son pour voir ce qui change.'));
    }
    this.fiche.replaceChildren(...[tete, ecoute, comp, this.cadrans.el, h('p', { class: 'geste' }, s.geste), h('dl', {}, cle('Lèvres', s.levres), cle('Langue', s.langue), cle('Air', voie), cle('Cordes vocales', s.voix ? 'Elles vibrent' : 'Écartées, sans vibrer')), h('p', { class: 'essaie' }, h('b', {}, 'Essaie. '), s.essaie), s.varie ? h('p', { class: 'varie' }, h('b', {}, 'Ça varie. '), s.varie) : null, src].filter((x): x is HTMLElement => !!x));
    this.legende();
  }
  /** Sous les petites vues, ce qu'on voit en ce moment. `lache` : la consonne vient de s'ouvrir. */
  private legende(lache = false): void {
    const s = this.son!, C = POSES[s.id].C; let touche = false; for (const v of C) if (v < 0.1) touche = true;
    const [ferme, ouvre] = s.levres.split(', puis ');
    this.cadrans.dit(lache && ouvre ? 'Ouvertes' : ferme.split(',')[0], !touche ? 'La langue ne touche pas' : lache && !ouvre ? 'La langue se décolle' : 'En rose, la langue touche', s.voix ? 'Vibrent' : 'Écartées');
  }
  private apropos(): void {
    const d = document.getElementById('apropos') as HTMLDialogElement;
    d.replaceChildren(h('form', { method: 'dialog' }, h('button', { class: 'rond', 'aria-label': 'Fermer', html: icon.cross })), h('h2', {}, "D’où viennent les images ?"),
      h('p', {}, "Le dos de la langue, les lèvres, la mâchoire, le palais et la gorge viennent de VocalTractLab, un modèle 3D de Peter Birkholz. Il a été réglé sur les IRM d’un homme de langue allemande, qui tenait des voyelles et disait des syllabes."),
      h('p', {}, 'Pour les voyelles françaises, la position a été réglée une deuxième fois, jusqu’à ce que le son calculé par le modèle ait les fréquences moyennes mesurées chez des personnes francophones.'),
      h('h3', {}, 'Ce que ça ne montre pas'),
      h('ul', {}, h('li', {}, "Le modèle de départ est une seule personne, et elle n’est pas francophone. Pour 22 sons, la langue a été réglée sur les IRM de quatre francophones. Ta bouche est différente, et il y a souvent plusieurs façons de faire le même son."), h('li', {}, "Quand on parle, chaque son est influencé par ses voisins. Ici, chacun est montré seul ; la position des consonnes vient d’une syllabe en « a », alors que la voix les dit avec un petit « e » ou toutes seules."), h('li', {}, "Les consonnes qui bloquent l’air recommencent en boucle, au ralenti. La bouche s’ouvre un peu vers un « a », pour montrer l’air qui part."), h('li', {}, 'Les visages ont tous la même bouche : seul le dessin autour change.'), h('li', {}, 'Le modèle ne décrit que le dessus de la langue. Le reste est dessiné : le bout et le dessous d’après les IRM de francophones, la largeur d’après une moyenne mesurée. Les traits dans la langue montrent le sens des fibres du muscle.'), h('li', {}, 'Le nez est ouvert sur le côté : la cloison du milieu est retirée. Les cornets sont des reliefs de chair qui le remplissent presque ; l’air passe dans les fentes. Ils sont dessinés d’après l’IRM d’une seule personne, et changent d’une personne à l’autre.'), h('li', {}, 'Le visage, les cheveux, le cerveau, les vertèbres et la face cachée du voile du palais sont dessinés pour se repérer. La taille de la tête, du cou et des oreilles suit la moyenne de 4 082 hommes.'), h('li', {}, "Les cordes vocales vibrent plus de cent fois par seconde : l’image est très ralentie.")),
      h('p', {}, "Ce site aide à comprendre. Il ne remplace pas le travail avec un·e orthophoniste."),
      h('h3', {}, 'Sources'), h('ul', {}, ...Object.values(SOURCES).map((s) => h('li', {}, h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.court), `, ${s.titre}. ${s.note}`))),
      h('p', {}, h('a', { href: import.meta.env.RACINE + 'methode' }, 'Lire la méthode, signaler une erreur')), h('p', { class: 'mini' }, 'VocalTractLab est un logiciel libre (licence GPL 3). Petit Palais reprend ses données, sous la même licence.'));
    d.showModal(); d.scrollTop = 0;
  }

  // --- Actions
  choisit(id: string): void {
    const avant = this.son?.id ?? null; this.son = PAR_ID[id];
    if (this.compare && avant && avant !== id) this.autre = avant;
    for (const [k, b] of this.touches) { b.setAttribute('aria-pressed', String(k === id)); b.classList.toggle('autre', this.compare && k === this.autre && k !== id); }
    this.decor.compare(this.compare && this.autre !== id ? this.autre : null);
    this.ecrit(); const b = this.touches.get(id)!, cl = b.closest<HTMLElement>('.clavier')!; if (cl.scrollWidth > cl.clientWidth + 2) cl.scrollTo({ left: b.getBoundingClientRect().left - cl.getBoundingClientRect().left + cl.scrollLeft - cl.clientWidth / 2 + 29, behavior: 'smooth' });
    // On passe tout droit de la position en cours à la nouvelle, sans détour par le repos.
    if (this.son.groupe === 'bloque' && !this.fige) this.boucle(bloqueEtLache(this.son, airDe(this.son), !!avant && memePlace(PAR_ID[avant], this.son)));
    else this.lance([{ pose: id, duree: 1, va: PASSAGE, air: airDe(this.son) }]);
    this.parle();
  }
  /** Le geste complet : la position, puis pour une consonne tenue un « e » pour l'entendre partir, et retour. En comparaison : l'autre son, puis celui-ci. */
  rejoue(): void {
    const s = this.son!, air = airDe(s), vers = (id: string): Etape => ({ pose: id, duree: 0.8, air: airDe(PAR_ID[id]) }), lache = s.groupe === 'bloque' ? bloqueEtLache(s, air) : null;
    if (this.compare && this.autre && this.autre !== s.id) { const a = { ...vers(this.autre), duree: 1 }; if (lache) this.boucle({ etapes: [a, ...lache.etapes], reprise: lache.reprise + 1 }); else this.lance([a, { pose: s.id, duree: 1, va: PASSAGE, air }]); }
    else if (lache) this.boucle(bloqueEtLache(s, air, true));
    else if (s.groupe === 'voyelles' || s.groupe === 'nasales') this.lance([{ pose: 'repos', duree: 0.4, air: RESPIRE }, { pose: s.id, duree: 1, va: 0.5, air }]);
    else if (s.groupe === 'glisse') this.lance([{ pose: s.id, duree: 0.4, air }, vers(s.id === 'j' ? 'ə' : 'i'), { pose: s.id, duree: 1, air }]);
    else this.lance([{ pose: s.id, duree: 0.85, air }, vers('ə'), { pose: s.id, duree: 1, air }]);
  }
  private lance(e: Etape[]): void { this.etapes = e; this.reprise = null; this.attente = null; this.k = 0; this.part(); }
  /** Un geste qui recommence. Une seule fois si la personne a demandé moins de mouvement. */
  private boucle(g: Geste): void { this.lance(g.etapes); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.reprise = g.reprise; }
  /** Le son de la fiche. Une consonne qui bloque l'air ne s'entend qu'au moment où elle le lâche : le son attend cette étape. */
  private parle(): void {
    const son = prepare(this.son!.id, 'son', this.lent ? 0.6 : 1);
    if (this.etapes.some((e) => e.part !== undefined)) this.attente = son; else son?.();
  }
  /** Départ d'un mouvement, depuis la position exacte où en est la bouche. */
  private part(): void { this.te = 0; this.actuel = ''; this.depart = copie(this.pose); this.etireDe = this.etire; this.sourireDe = this.sourire; }
  private bascule(k: 'lent' | 'noms' | 'compare'): void {
    this[k] = !this[k]; this.barre[k].setAttribute('aria-pressed', String(this[k]));
    if (k === 'compare') { this.autre = null; this.decor.compare(null); for (const b of this.touches.values()) b.classList.remove('autre'); if (this.son) this.ecrit(); else if (this.compare) this.choisit('p'); }
  }
  /** Change de visage. `garde` retient le choix pour la prochaine visite. */
  visage(id: string, garde = false): void {
    const v = VISAGES.find((x) => x.id === id) ?? VISAGES[0]; this.decor.tete.habille(v); prendsVoix(this.voixChoisie ?? v.voix); this.montreVoix(); if (this.son) this.ecrit(); this.cadrans.peau = v.peau; this.cadrans.levres(this.pose, this.etire, this.sourire);
    for (const [k, b] of this.visages) b.setAttribute('aria-pressed', String(k === v.id));
    if (garde) try { localStorage.setItem('visage', v.id); } catch { /* navigation privée : le choix ne dure que cette visite */ }
  }
  /** Une voix choisie à la main reste, même si on change de visage. */
  private prendVoix(v: Voix): void {
    this.voixChoisie = v; prendsVoix(v); this.montreVoix(); if (this.son) { this.ecrit(); if (this.son.groupe === 'bloque') this.rejoue(); this.parle(); }
    try { localStorage.setItem('voix', String(v)); } catch { /* navigation privée */ }
  }
  private montreVoix(): void {
    for (const [k, b] of this.voix) b.setAttribute('aria-pressed', String(k === voixPrise()));
    // En ligne, le choix n'apparaît que s'il y a vraiment plusieurs voix.
    this.groupeVoix.hidden = !import.meta.env.DEV && voixPretes().length < 2;
  }
  /** Le visage choisi la dernière fois, sinon un visage au hasard : aucun n'est « le visage normal ». */
  private premierVisage(): void {
    const q = new URLSearchParams(location.search); let id = q.get('visage');
    if (!id && !q.has('test')) { try { id = localStorage.getItem('visage'); } catch { /* pas de mémoire */ } id ??= VISAGES[Math.floor(Math.random() * VISAGES.length)].id; }
    if (!q.has('test')) try { const n = Number(localStorage.getItem('voix')); this.voixChoisie = VOIX.find((v) => v === n) ?? null; } catch { /* pas de mémoire */ }
    this.visage(id ?? VISAGES[0].id);
  }
  vue(v: Vue): void { this.decor.vue(v); }
  private gestes(c: HTMLCanvasElement): void {
    const doigts = new Map<number, [number, number]>(); let ecart = 0;
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]); ecart = 0; });
    c.addEventListener('pointermove', (e) => {
      const d = doigts.get(e.pointerId); if (!d) return;
      if (doigts.size === 1) this.decor.tourne(e.clientX - d[0], e.clientY - d[1]);
      doigts.set(e.pointerId, [e.clientX, e.clientY]);
      if (doigts.size === 2) { const [a, b] = [...doigts.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ecart) this.decor.zoome(n / ecart); ecart = n; }
    });
    const fin = (e: PointerEvent): void => { doigts.delete(e.pointerId); ecart = 0; }; c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.decor.zoome(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
  }
  private taille(): void {
    this.tailles = [];
    // La tête se centre dans ce que le panneau laisse libre : au-dessus de lui, ou à sa gauche sur un téléphone couché.
    const u = this.ui.getBoundingClientRect(), large = u.width >= innerWidth - 1;
    this.scene.style.bottom = this.petit && large ? `${u.height}px` : ''; this.scene.style.right = this.petit && !large ? `${u.width}px` : '';
    const c = this.decor.renderer.domElement, r = c.getBoundingClientRect(), z = this.scene.getBoundingClientRect(); if (!r.width || !r.height) return;
    this.decor.resize(r.width, r.height); // Les outils, et de face le choix du visage, gardent leur place sous le menton.
    const cache = this.petit && this.ouverte && r.height > r.width, bas = cache ? 0 : (this.petit ? 58 : 74) + (this.choix.hidden ? 0 : this.choix.offsetHeight + 8);
    this.decor.cadre = { x: (z.left - r.left) / r.width, y: (z.top - r.top) / r.height + 0.01, w: z.width / r.width, h: Math.max(0.3, (z.height - bas) / r.height) };
  }

  // --- Boucle
  image(dt: number): void {
    const v = this.lent ? 0.28 : 1; this.t += dt * v; this.te += dt * v;
    const e = this.etapes[this.k];
    if (e) {
      const m = Math.min(1, this.te / (e.va ?? 0.32)); const f = m * m * (3 - 2 * m); const g = f * (e.part ?? 1); melange(this.pose, this.depart, POSES[e.pose], g); this.etire = this.etireDe + ((PAR_ID[e.pose]?.etire ?? 1) - this.etireDe) * g; this.sourire = this.sourireDe + ((e.pose === 'repos' ? SOURIRE.repos : SOURIRE.son) - this.sourireDe) * f;
      if (m < 1 || this.actuel !== e.pose) { this.decor.tete.etire = this.etire; this.decor.tete.sourire = this.sourire; this.decor.tete.montre(this.pose); this.cadrans.levres(this.pose, this.etire, this.sourire); this.cadrans.palais(this.pose, e.air.cotes); this.actuel = m >= 1 ? e.pose : ''; }
      // Le bouchon ne s'ouvre et ne se ferme qu'en fin de geste.
      const suivant = this.k + 1 < this.etapes.length ? this.k + 1 : this.reprise;
      if (m > (e.air.bloque ? 0.75 : 0.3) && this.decor.air !== e.air) { this.decor.air = e.air; if (this.son?.groupe === 'bloque') this.legende(!e.air.bloque && e.part !== undefined); }
      if (suivant !== null && this.te > e.duree) { this.k = suivant; this.part(); if (this.etapes[this.k].part !== undefined) { this.attente?.(); this.attente = null; } }
    } else if (this.actuel === 'repos') { this.decor.tete.montre(this.pose); this.cadrans.levres(this.pose, 1, this.sourire); this.cadrans.palais(this.pose, false); this.actuel = 'fait'; }
    const s = this.son, la = !!s && !!e && e.pose === s.id && this.te > (e.va ?? 0.32); this.decor.repere(la ? this.lieu(s) : null);
    this.decor.image(dt * v, this.pose);
    this.cadrans.cordes(this.decor.ouvertureGlotte, this.decor.air.voix, this.t);
    this.nomme(); if (this.choix.hidden !== this.decor.enCoupe) { this.choix.hidden = this.decor.enCoupe; this.taille(); }
    for (const [v, b] of this.vues) { const on = String(this.decor.vueActuelle === v); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on); }
  }
  /** Là où ça se joue : lèvres, dents, ou point le plus serré de la langue. */
  private lieu(s: Son): [number, number] | null {
    const P = POSES[s.id];
    if ('pbm'.includes(s.id)) return [P.U[7 * 3] - 0.35, -0.98];
    if ('fv'.includes(s.id)) return [5.45, -0.75];
    if (s.groupe === 'voyelles' || s.groupe === 'nasales') return INFOS[s.id].top;
    return INFOS[s.id].at;
  }
  private nomme(): void {
    const on = this.noms && this.decor.enCoupe, c = this.decor.renderer.domElement.getBoundingClientRect(), z = this.scene.getBoundingClientRect();
    const mis: [number, number, number, number][] = [];
    this.etiquettes.forEach((e, i) => {
      e.style.display = on ? '' : 'none'; if (!on) return;
      const n = NOMS[i], p = this.decor.ecran(n.ou(this.pose)), x = p[0] + c.left - z.left, y = p[1] + c.top - z.top, s = e.firstElementChild as HTMLElement;
      const l = (this.tailles[i] ||= s.offsetWidth), h = 21; let dy = 0;
      // Deux noms ne se recouvrent pas : le suivant descend.
      const x0 = n.cote > 0 ? x - 10 - l : x + 10;
      for (let k = 0; k < 4; k++) { const g = mis.find((m) => x0 < m[2] && x0 + l > m[0] && y + dy - 11 < m[3] && y + dy + 10 > m[1]); if (!g) break; dy = g[3] - y + 12; }
      const dx = n.cote > 0 && x0 < 30 ? 30 - x0 : 0; if (dx && !dy) dy = 24; // sinon le nom sort de la zone
      mis.push([x0 + dx, y + dy - 11, x0 + dx + l, y + dy - 11 + h]);
      s.style.transform = dy || dx ? `translate(${dx}px, ${dy}px)` : ''; e.style.transform = `translate(${x}px, ${y}px)`;
    });
  }
  demarre(): void {
    let av = performance.now();
    const tour = (n: number): void => { requestAnimationFrame(tour); const dt = Math.min(0.05, Math.max(0, (n - av) / 1000)); /* la première image peut être datée d'avant le départ */ av = n; if (!this.manuel) this.image(dt); };
    requestAnimationFrame(tour);
  }
}
