/** Branche les pages de texte de `src/pages/` sur Vite : écrites à la construction, servies à la volée en développement. */
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { runnerImport, type Plugin } from 'vite';

type Contenu = typeof import('../src/pages/contenu.ts');
const racine = resolve(import.meta.dirname, '..');
// Relu à chaque fois, sans passer par la configuration : modifier une fiche ne relance pas le serveur.
const contenu = async (): Promise<Contenu> => (await runnerImport<Contenu>(resolve(racine, 'src/pages/contenu.ts'))).module;
const voix = (): Map<string, string> => new Map(readdirSync(resolve(racine, 'src/voix')).filter((f) => /\.(wav|mp3|m4a)$/.test(f)).map((f) => [f.replace(/\.\w+$/, ''), `/src/voix/${f}`]));
const textes = (c: Contenu): Record<string, [string, string]> => ({ 'sitemap.xml': ['application/xml', c.plan()], 'llms.txt': ['text/plain', c.llms()] });

export function pagesDeTexte(): Plugin {
  const html = new Map<string, string>();
  return {
    name: 'pages-de-texte',
    async config(_, { command }) {
      if (command !== 'build') return;
      for (const p of (await contenu()).pages(voix())) html.set(resolve(racine, `${p.chemin}.html`), p.html);
      return { build: { rolldownOptions: { input: [resolve(racine, 'index.html'), ...html.keys()] } } };
    },
    resolveId: (id) => (html.has(id) ? id : null),
    load: (id) => html.get(id) ?? null,
    async generateBundle() { for (const [fileName, [, source]] of Object.entries(textes(await contenu()))) this.emitFile({ type: 'asset', fileName, source }); },
    configureServer(serveur) {
      serveur.middlewares.use((req, res, suite) => {
        const chemin = (req.url ?? '').split('?')[0].slice(1);
        if (!/^(sitemap\.xml|llms\.txt|voyelles|consonnes|alphabet-phonetique|methode|(sons|comparer)\/[\w-]+)$/.test(chemin)) return suite();
        void (async () => {
          const c = await contenu(), t = textes(c)[chemin], p = c.pages(voix()).find((x) => x.chemin === chemin);
          if (!t && !p) return suite();
          res.setHeader('Content-Type', `${t ? t[0] : 'text/html'}; charset=utf-8`);
          res.end(t ? t[1] : await serveur.transformIndexHtml(`/${chemin}.html`, p!.html));
        })().catch(suite);
      });
    },
    transformIndexHtml: {
      order: 'post',
      async handler(page, { bundle, path }) {
        // Les liens vers toutes les fiches, dans la présentation de l'accueil.
        if (page.includes('<!-- fiches -->')) page = page.replace('<!-- fiches -->', (await contenu()).liensAccueil());
        // La police est préchargée, sinon le titre change de forme en route.
        const police = Object.keys(bundle ?? {}).find((f) => /fredoka-latin-wght.*\.woff2$/.test(f)); if (!police) return page;
        let r = page.replace('</title>', `</title>\n    <link rel="preload" href="${path.lastIndexOf('/') > 0 ? '../' : './'}${police}" as="font" type="font/woff2" crossorigin />`);
        // Sur l'accueil, la feuille de style passe en fin de page : dans le <head>, elle retarderait l'écran de chargement, qui a ses propres styles.
        const css = path === '/index.html' && r.match(/\s*<link rel="stylesheet"[^>]*>/)?.[0];
        if (css) r = r.replace(css, '').replace('</body>', `${css.trim()}\n  </body>`);
        return r;
      },
    },
  };
}
