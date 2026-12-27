/**
 * What the page loads first: the start menu, with the little of the map it needs (src/menunet.ts). Then the vehicles come onto the stage,
 * and then, while the player chooses, the game with the whole town. Keep three.js and the town out of what this file imports by itself:
 * everything in it stands between the player and the menu (tests/firstload.test.ts).
 */
import packed from 'virtual:menu-net';
import { download, later } from './download';
import { failed } from './failed';
import type { NetworkData } from './map';
import { Menu } from './menu';
import { unpack } from './menunet';
import { onward, part } from './progress';
import type { Timetable } from './sim/fleet';
import { openEarly } from './sound/context';

/** How far the bar on the start button goes until the town is there. The rest is for the streets round the start (src/main.ts). */
const TOWN = 0.6;

async function begin(): Promise<void> {
  const files = later();
  /** Of the vehicles, and of everything after them: how much is there. */
  let shown: Menu | undefined, town = 0;
  const vehicles = download(files.stage, (share) => shown?.arriving(share * 0.9)).then(() => import('./stage')); // asked for at once, though the menu does not wait for it
  vehicles.catch(() => {}); // told of below
  const menu = shown = new Menu(unpack(JSON.parse(packed)));
  /** What was to be driven, if the player is done before the town is. */
  let wish: Parameters<Menu['onStart']> | undefined;
  const wait = () => menu.busy('Loading Oslo…', town * TOWN), told = onward((share) => { town = share; if (wish) wait(); });
  menu.onStart = (...drive) => { wish = drive; openEarly(); wait(); };
  menu.show(); menu.arriving(0);
  try {
    const { Stage } = await vehicles, stage = new Stage(menu);
    await Promise.race([stage.drawn, new Promise((done) => setTimeout(done, 3000))]); // in a tab that is not on top nothing is drawn
    menu.arriving(); menu.fetchMap();
    const load = async (file: string) => (await fetch(`${import.meta.env.BASE_URL}map/${file}.json`)).json();
    const timetable = (load('timetable') as Promise<Timetable>).catch((): Timetable => ({ days: [{}, {}, {}] })); // without one, the streets are just emptier
    await download(files.main, part(told, 0, 0.3)); // the network among them
    const { play } = await import('./main'), map = await Promise.all([load('network') as Promise<NetworkData>, timetable]);
    await play(menu, stage, ...map, part(told, 0.3, 1));
  } catch (e) { menu.arriving(); menu.busy(); throw e; }
  if (wish) menu.onStart(...wish);
}
begin().catch(failed);
