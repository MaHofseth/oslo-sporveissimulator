/**
 * What the page loads first: the start menu, with the little of the map it needs (src/menunet.ts). Then the vehicles come onto the stage,
 * and then, while the player chooses, the game with the whole town. Keep three.js and the town out of what this file imports by itself:
 * everything in it stands between the player and the menu (tests/firstload.test.ts).
 */
import packed from 'virtual:menu-net';
import { Departure } from './departure';
import { download, later, loadNetwork, loadTimetable } from './download';
import { opened, until } from './breath';
import { failed } from './failed';
import { unpack } from './menunet';
import { onward, part, unseen } from './progress';
import { openEarly } from './sound/context';

/** How far the bar on the start button goes until the town is there. The rest is for the streets round the start (src/main.ts). */
const TOWN = 0.6;

async function begin(): Promise<void> {
  const files = later();
  const vehicles = download(files.stage, unseen).then(() => import('./stage')); // asked for at once, though the menu does not wait for it
  vehicles.catch(() => {}); // told of below
  const menu = new Departure(unpack(JSON.parse(packed)));
  /** How much of the town is there, and what was to be driven, if the player is done before it is. */
  let town = 0, wish: Parameters<Departure['onStart']> | undefined;
  const wait = () => menu.busy('Loading Oslo…', town * TOWN), told = onward((share) => { town = share; if (wish) wait(); });
  menu.onStart = (...drive) => { wish = drive; openEarly(); wait(); };
  menu.show();
  try {
    const { Stage } = await vehicles, stage = new Stage(menu);
    // The town would slow the first vehicle down. But in a tab that is not on top nothing is drawn, and whoever has pressed the button wants the town.
    const from = performance.now(); let drawn = false; void stage.drawn.then(() => { drawn = true; });
    await until(() => drawn || performance.now() - from > (document.hidden || wish ? 3000 : 15000));
    opened();
    menu.fetchMap();
    const timetable = loadTimetable();
    await download(files.main, part(told, 0, 0.3)); // the network among them
    const [{ play }, network, table] = await Promise.all([import('./main'), loadNetwork(), timetable]);
    await play(menu, stage, network, table, part(told, 0.3, 1));
  } catch (e) {
    menu.busy();
    menu.onStart = () => location.reload();
    throw e;
  }
  if (wish) menu.onStart(...wish);
}
begin().catch(failed);
