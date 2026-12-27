import { readFileSync } from 'node:fs';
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

/** Relative addresses, so that the built game runs from any folder, as on GitHub Pages. */
export default defineConfig({
  base: './',
  plugins: [menuNet()],
  // Lets `new Profiler(…)` in the console show where a frame's time goes (only in the development server).
  server: { headers: { 'Document-Policy': 'js-profiling' } },
  // The tests that run trams along the whole network take a second or two here, and several times that on GitHub.
  // BUILDCACHE: MAP_DIR=<dir> has the tests read a map built there (tests/mapdir.ts).
  // At most 2 test files at a time (VITEST_MAX_WORKERS=n for more), as other work shares the machine's 10 cores, but all 4 of GitHub's.
  test: { testTimeout: 600_000, hookTimeout: 600_000, setupFiles: ['tests/mapdir.ts'], maxWorkers: Number(process.env.VITEST_MAX_WORKERS) || (process.env.CI ? 4 : 2) },
});
