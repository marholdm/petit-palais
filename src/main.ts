import '@fontsource-variable/fredoka';
import './ui/styles.css';
import './ui/liens.css';
import { App } from './app.ts';
import { h } from './ui/dom.ts';

const app = new App(document.getElementById('scene') as HTMLCanvasElement, document.getElementById('ui')!);
// Les pages de texte, en bas du panneau.
const page = (chemin: string, t: string): HTMLElement => h('a', { class: 'lien', href: import.meta.env.RACINE + chemin }, t);
document.querySelector('#ui footer')?.before(h('nav', { 'aria-label': 'Fiches à lire', class: 'pages' }, page('voyelles', 'Les voyelles'), page('consonnes', 'Les consonnes'), page('alphabet-phonetique', 'Alphabet phonétique'), page('methode', 'Méthode')));
if (new URLSearchParams(location.search).has('test')) (window as unknown as { app: App }).app = app;
const studio = async (): Promise<void> => { if (location.hash === '#studio') (await import('./studio.ts')).ouvre(() => { if (app.son) app.choisit(app.son.id); }); };
addEventListener('hashchange', () => void studio());
app.image(0.016); app.demarre(); document.documentElement.classList.add('ready'); void studio();
