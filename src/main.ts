import '@fontsource-variable/fredoka';
import './ui/styles.css';
import { App } from './app.ts';

const app = new App(document.getElementById('scene') as HTMLCanvasElement, document.getElementById('ui')!);
if (new URLSearchParams(location.search).has('test')) (window as unknown as { app: App }).app = app;
const studio = async (): Promise<void> => { if (location.hash === '#studio') (await import('./studio.ts')).ouvre(() => { if (app.son) app.choisit(app.son.id); }); };
addEventListener('hashchange', () => void studio());
app.image(0.016); app.demarre(); document.documentElement.classList.add('ready'); void studio();
