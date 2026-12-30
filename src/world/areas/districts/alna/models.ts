import type { Models } from '../../district';
import { ellingsrud, forum, furuset, haugerud, nasr } from './churches';
import { chapels } from './gravlund';
import { gurdwara, trosterud } from './houses';
import { lunden } from './lunden';
import { ostreaker } from './ostreaker';
import { alfaset, crematorium } from './alfaset';
import { teisen } from './teisen';

/** What stands at each of SITES (plan.ts), by its id. */
export const MODELS: Models = { 'haugerud-kirke': haugerud, 'ellingsrud-kirke': ellingsrud, 'furuset-kirke': furuset, 'baitun-nasr': nasr, 'furuset-forum': forum, trosterudvillaen: trosterud, gurdwara, 'ostre-aker-kirke': ostreaker, 'lunden-kloster': lunden, 'ostre-gravlund': chapels,
  'alfaset-krematorium': crematorium, 'alfaset-kapell': alfaset,
  'teisen-gard': teisen };
