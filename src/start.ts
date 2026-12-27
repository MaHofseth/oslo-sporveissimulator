/**
 * What the page loads first: the start menu, with the little of the map it needs (src/menunet.ts). Then the vehicles come onto the stage,
 * and then, while the player chooses, the game with the whole town. Keep three.js and the town out of what this file imports by itself:
 * everything in it stands between the player and the menu (tests/firstload.test.ts).
 */
import packed from 'virtual:menu-net';
import { failed } from './failed';
import type { NetworkData } from './map';
import { Menu } from './menu';
import { unpack } from './menunet';
import type { Timetable } from './sim/fleet';
import { openEarly } from './sound/context';

async function begin(): Promise<void> {
  const vehicles = import('./stage'); // asked for at once, though the menu does not wait for it
  vehicles.catch(() => {}); // told of below
  const menu = new Menu(unpack(JSON.parse(packed)));
  /** What was to be driven, if the player is done before the town is. */
  let wish: Parameters<Menu['onStart']> | undefined;
  menu.onStart = (...drive) => { wish = drive; openEarly(); menu.busy('Loading Oslo…'); };
  menu.show();
  try {
    const { Stage } = await vehicles, stage = new Stage(menu);
    await Promise.race([stage.drawn, new Promise((done) => setTimeout(done, 3000))]); // in a tab that is not on top nothing is drawn
    const load = async (file: string) => (await fetch(`${import.meta.env.BASE_URL}map/${file}.json`)).json();
    const map = Promise.all([load('network') as Promise<NetworkData>, (load('timetable') as Promise<Timetable>).catch((): Timetable => ({ days: [{}, {}, {}] }))]); // without one, the streets are just emptier
    map.catch(() => {}); // told of below, too
    menu.fetchMap();
    const { play } = await import('./main');
    await play(menu, stage, ...(await map));
  } finally { if (wish) menu.busy(); }
  if (wish) menu.onStart(...wish);
}
begin().catch(failed);
