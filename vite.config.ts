import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runnerImport, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Puts what the start menu needs of the map into the first file the page loads: see src/menunet.ts. */
function menuNet(id = 'virtual:menu-net', from = './public/map/network.json'): Plugin {
  const here = (file: string) => fileURLToPath(new URL(file, import.meta.url)), map = here(from);
  return {
    name: id.slice(8),
    resolveId: (asked) => (asked === id ? `\0${id}` : undefined),
    async load(asked) {
      if (asked !== `\0${id}`) return undefined;
      this.addWatchFile(map);
      const { module } = await runnerImport<typeof import('./src/menupack')>(here('./src/menupack.ts'), { configFile: false });
      return `export default ${JSON.stringify(JSON.stringify(module.pack(JSON.parse(readFileSync(map, 'utf8')))))}`;
    },
  };
}

/** Drives the metro's lines once when the game is built, for their timetables: see src/timepack.ts. */
function metroTimes(): Plugin {
  const id = 'virtual:metro-times', here = (file: string) => fileURLToPath(new URL(file, import.meta.url)), map = here('./public/map/network.json');
  return {
    name: 'metro-times',
    resolveId: (asked) => (asked === id ? `\0${id}` : undefined),
    async load(asked) {
      if (asked !== `\0${id}`) return undefined;
      this.addWatchFile(map);
      const { module, dependencies } = await runnerImport<typeof import('./src/timepack')>(here('./src/timepack.ts'), { configFile: false });
      for (const file of dependencies) this.addWatchFile(file); // how a train drives may change
      return `export default ${JSON.stringify(JSON.stringify(module.metroTimes(JSON.parse(readFileSync(map, 'utf8')))))}`;
    },
  };
}

/** Looks once for how much room each platform has, when the game is built: see src/roompack.ts. */
function platformRooms(): Plugin {
  const id = 'virtual:platform-rooms', here = (file: string) => fileURLToPath(new URL(file, import.meta.url)), map = here('./public/map/network.json');
  return {
    name: 'platform-rooms',
    resolveId: (asked) => (asked === id ? `\0${id}` : undefined),
    async load(asked) {
      if (asked !== `\0${id}`) return undefined;
      this.addWatchFile(map);
      const { module, dependencies } = await runnerImport<typeof import('./src/roompack')>(here('./src/roompack.ts'), { configFile: false });
      for (const file of dependencies) this.addWatchFile(file); // how platforms are laid out may change
      return `export default ${JSON.stringify(JSON.stringify(module.platformRooms(JSON.parse(readFileSync(map, 'utf8')))))}`;
    },
  };
}

/** Build the module worker in the game's graph so both can reuse the same cached map and geometry files. */
function townWorker(): Plugin {
  const id = 'virtual:town-worker';
  let build = false;
  return {
    name: 'town-worker',
    configResolved(config) { build = config.command === 'build'; },
    resolveId: (asked) => asked === id ? `\0${id}` : undefined,
    load(asked) {
      if (asked !== `\0${id}`) return;
      if (!build) return "export { default } from '/src/world/chunk.worker.ts?worker&url'";
      const worker = this.emitFile({ type: 'chunk', id: fileURLToPath(new URL('./src/world/chunk.worker.ts', import.meta.url)) });
      return `export default import.meta.ROLLUP_FILE_URL_${worker}`;
    },
  };
}

/**
 * Fetches the first files with the bar in index.html filling up, and runs them. Written into the page itself, as nothing else is there yet.
 * Who has not been here before will see the SL18 by day (recall() in src/choice.ts), so its picture need not wait for them.
 */
const FIRST = `try { if (!localStorage.getItem('oslo-tram-sim.choice')) document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'image', href: PICTURE })); } catch { /* no storage: it comes later */ }
const all = FILES, box = document.getElementById('first-loading'), sum = all.reduce((n, f) => n + f[1], 0);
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
  box.remove(); document.body.append(message);
}`;

/** Tells the page which files come after the first one, and how large they are, for the loading bars: see src/download.ts. */
function later(): Plugin {
  return {
    name: 'later-files', apply: 'build',
    // Vite adds the dynamic import preload list after transformIndexHtml. Measure the final code.
    generateBundle: { order: 'post', handler(_, bundle) {
      const page = bundle['index.html'];
      if (page?.type !== 'asset') throw new Error('Missing index.html');
      const html = Buffer.from(page.source).toString();
      const named = (end: string) => Object.values(bundle).find((f) => f.type === 'chunk' && f.facadeModuleId?.endsWith(end))!.fileName;
      const seen = new Set<string>(), bring = (name: string): [string, number][] => {
        const file = bundle[name];
        if (seen.has(name) || file?.type !== 'chunk') return [];
        seen.add(name);
        return [[`./${name}`, Buffer.byteLength(file.code)], ...file.imports.flatMap(bring)];
      };
      const first = JSON.stringify(bring(named('/index.html'))), whole = html.replace(/<script type="module"[^>]* src="[^"]*"><\/script>/, '');
      if (whole === html || !whole.includes('</body>')) throw new Error('Cannot insert the loading script into index.html');
      const stage = bring(named('/src/stage.ts')), main: [string, number][] = [...bring(named('/src/main.ts')), ['./map/network.json', statSync(fileURLToPath(new URL('./public/map/network.json', import.meta.url))).size]];
      const picture = Object.values(bundle).find((f) => f.type === 'asset' && f.originalFileNames.includes('src/pictures/front/day-clear/standard.png'));
      if (!picture) throw new Error('Missing the first picture for the stage');
      page.source = whole.replace('</body>', () => `<script type="application/json" id="later">${JSON.stringify({ stage, main })}</script>
<script type="module">${FIRST.replace('FILES', () => first).replace('PICTURE', () => JSON.stringify(`./${picture.fileName}`))}</script>
</body>`);
    } },
  };
}

/**
 * Letters beyond Latin-1, such as arrows and long dashes, written as their numbers. A browser keeps a file with a single one of them in two bytes a
 * letter: some eight megabytes for ours, in the page and its worker. Before the files are measured (`later`).
 */
function plainLetters(): Plugin {
  return {
    name: 'plain-letters', apply: 'build',
    generateBundle: { order: 'post', handler(_, bundle) {
      for (const file of Object.values(bundle)) if (file.type === 'chunk') file.code = file.code.replace(/[^\x00-\xff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
    } },
  };
}

/** Relative addresses, so that the built game runs from any folder, as on GitHub Pages. */
export default defineConfig({
  base: './',
  plugins: [menuNet(), menuNet('virtual:old-menu-net', './public/old/network.json'), metroTimes(), platformRooms(), townWorker(), plainLetters(), later()],
  // Keep the large, seldom-changing survey and the renderer cached across game updates.
  build: { rolldownOptions: { output: { codeSplitting: {
    includeDependenciesRecursively: false,
    groups: [
      { name: 'bridges', test: /metro[\\/]bridges[\\/]survey\.ts$/ },
      { name: 'webgl', test: /three[\\/]build[\\/]three\.module\.js$/ },
    ],
  } } } },
  // Lets `new Profiler(…)` in the console show where a frame's time goes (only in the development server).
  server: { headers: { 'Document-Policy': 'js-profiling' } },
  // The tests that run trams along the whole network take a second or two here, and several times that on GitHub.
  // BUILDCACHE: MAP_DIR=<dir> has the tests read a map built there (tests/mapdir.ts).
  // At most 2 test files at a time (VITEST_MAX_WORKERS=n for more), as other work shares the machine's 10 cores, but all 4 of GitHub's.
  test: { testTimeout: 600_000, hookTimeout: 600_000, setupFiles: ['tests/mapdir.ts'], maxWorkers: Number(process.env.VITEST_MAX_WORKERS) || (process.env.CI ? 4 : 2) },
});
