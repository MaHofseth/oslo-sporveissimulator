import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runnerImport, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Puts what the start menu needs of the map into the first file the page loads: see src/menunet.ts. */
function menuNet(): Plugin {
  const id = 'virtual:menu-net', here = (file: string) => fileURLToPath(new URL(file, import.meta.url)), map = here('./public/map/network.json');
  return {
    name: 'menu-net',
    resolveId: (asked) => (asked === id ? `\0${id}` : undefined),
    async load(asked) {
      if (asked !== `\0${id}`) return undefined;
      this.addWatchFile(map);
      const { module } = await runnerImport<typeof import('./src/menupack')>(here('./src/menupack.ts'), { configFile: false });
      return `export default ${JSON.stringify(JSON.stringify(module.pack(JSON.parse(readFileSync(map, 'utf8')))))}`;
    },
  };
}

/** Fetches the first files with the bar in index.html filling up, and runs them. Written into the page itself, as nothing else is there yet. */
const FIRST = `const all = FILES, box = document.getElementById('menu-loading'), sum = all.reduce((n, f) => n + f[1], 0);
let here = 0;
await Promise.all(all.map(async ([url]) => {
  try {
    const reader = (await fetch(url)).body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      const share = Math.min(100, Math.floor((here += value.length) / sum * 100));
      box.querySelector('b').textContent = box.querySelector('i').style.width = share + '%';
      box.setAttribute('aria-valuenow', share);
    }
  } catch { /* import() says so */ }
}));
try { await import(all[0][0]); }
catch (error) {
  console.error(error);
  const message = document.createElement('p');
  message.id = 'failed';
  message.setAttribute('role', 'alert');
  message.textContent = 'Could not load Oslo. Reload to try again.';
  box.replaceWith(message);
}`;

/** Tells the page which files come after the first one, and how large they are, for the loading bars: see src/download.ts. */
function later(): Plugin {
  return {
    name: 'later-files', apply: 'build',
    transformIndexHtml: { order: 'post', handler(html, { bundle, chunk }) {
      if (!bundle || !chunk) return undefined;
      const seen = new Set<string>(), bring = (name: string): [string, number][] => {
        const file = bundle[name];
        if (seen.has(name) || file?.type !== 'chunk') return [];
        seen.add(name);
        return [[`./${name}`, Buffer.byteLength(file.code)], ...file.imports.flatMap(bring)];
      };
      const first = JSON.stringify(bring(chunk.fileName)), whole = html.replace(/<script type="module"[^>]* src="[^"]*"><\/script>/, '');
      if (whole === html) throw new Error('The built page has no first script to replace');
      const named = (end: string) => Object.values(bundle).find((f) => f.type === 'chunk' && f.facadeModuleId?.endsWith(end))!.fileName;
      const stage = bring(named('/src/stage.ts')), main: [string, number][] = [...bring(named('/src/main.ts')), ['./map/network.json', statSync(fileURLToPath(new URL('./public/map/network.json', import.meta.url))).size]];
      return { html: whole, tags: [
        { tag: 'script', attrs: { type: 'application/json', id: 'later' }, children: JSON.stringify({ stage, main }), injectTo: 'body' },
        { tag: 'script', attrs: { type: 'module' }, children: FIRST.replace('FILES', () => first), injectTo: 'body' },
      ] };
    } },
  };
}

/** Relative addresses, so that the built game runs from any folder, as on GitHub Pages. */
export default defineConfig({
  base: './',
  plugins: [menuNet(), later()],
  // Lets `new Profiler(…)` in the console show where a frame's time goes (only in the development server).
  server: { headers: { 'Document-Policy': 'js-profiling' } },
  // The tests that run trams along the whole network take a second or two here, and several times that on GitHub.
  // BUILDCACHE: MAP_DIR=<dir> has the tests read a map built there (tests/mapdir.ts).
  // At most 2 test files at a time (VITEST_MAX_WORKERS=n for more), as other work shares the machine's 10 cores, but all 4 of GitHub's.
  test: { testTimeout: 600_000, hookTimeout: 600_000, setupFiles: ['tests/mapdir.ts'], maxWorkers: Number(process.env.VITEST_MAX_WORKERS) || (process.env.CI ? 4 : 2) },
});
