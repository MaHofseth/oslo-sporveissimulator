/** The finer inside of an older tram, for whoever walks about in it. What is in it comes from its own inside.ts. */
import * as THREE from 'three';
import { atOnce, type Pieces } from '../../breath';
import type { Trip } from '../cab/screens';
import type { Built, Inside } from '../kinds';
import { Mesher } from '../mesh';
import type { Plan } from '../plan';
import type { Display } from '../saloon';
import { steady, steadySoon } from '../../shade/cabin';
import { lightRoom, lightRoomSoon } from '../roomlight';
import { saloonOf, tipped, type Inside as Room } from './body';

export interface Fittings {
  plan: Plan; room: Room;
  /** The colours of the tip-up seats, where it has some: cloth, stripe and shell. */ tips?: { cloth: string; stripe: string; shell: string };
  /** All there is to see in a section, and what its screens show it on. */ own: (m: Mesher, screens: Mesher, section: number, z: (d: number) => number) => void;
  /** What its screens show. */ display: () => Pick<Display, 'texture' | 'show'>;
}
interface Made { lit: THREE.BufferGeometry; screens: THREE.BufferGeometry; /** The tip-up seats as they are with somebody on them, by their place among the plan's seats. */ tips: (readonly [seat: number, cushion: THREE.BufferGeometry])[] }
const made = new Map<Fittings, Made[]>();

function* section({ plan, room: r, tips: c, own }: Fittings, i: number): Pieces<Made> {
  const m = new Mesher(true), screens = new Mesher(), { centre } = plan.sections[i], room = saloonOf(plan, i, r);
  const tips = plan.seats.flatMap((s, k) => { if (s.section !== i || !s.tip || !c) return []; const q = new Mesher(true); tipped(q, s, plan.floor(0, s.z + centre), c.cloth, c.shell, c.stripe); return [[k, lightRoom(q, room).build()] as const]; });
  yield; own(m, screens, i, (d) => d - centre);
  yield; yield* lightRoomSoon(m, room);
  return { lit: yield* m.buildSoon(), screens: screens.build(), tips };
}
/** All that a Cosy is made of, in pieces, after which one is there at once. */
export function* cosySoon(f: Fittings, built: readonly Built[]): Pieces<Made[]> {
  const parts = made.get(f) ?? made.set(f, []).get(f)!;
  for (let i = 0; i < f.plan.sections.length; i++) {
    if (!parts[i]) {
      const p = yield* section(f, i); if (built[i].turned) for (const g of [p.lit, p.screens, ...p.tips.map(([, t]) => t)]) g.rotateY(Math.PI); // as the section itself is laid, or its light would be the wrong way round
      parts[i] ??= p; yield;
    }
    for (const g of [parts[i].lit, ...parts[i].tips.map(([, t]) => t)]) yield* steadySoon(g, built[i].room!);
  }
  return parts;
}

export class Cosy implements Inside {
  private readonly made: THREE.Mesh[] = [];
  private readonly tips = new Map<number, THREE.Mesh>();
  private readonly display: Pick<Display, 'texture' | 'show'>;
  /** `built` are the sections of the model it goes into, whose light it shares. */
  constructor(f: Fittings, sections: readonly THREE.Object3D[], built: readonly Built[]) {
    this.display = f.display();
    const parts = atOnce(cosySoon(f, built));
    const screen = new THREE.MeshBasicMaterial({ map: this.display.texture, toneMapped: false });
    sections.forEach((to, i) => { for (const [geo, mat] of [[parts[i].lit, built[i].room!], [parts[i].screens, screen]] as const) if (geo.attributes.position.count) { const o = new THREE.Mesh(steady(geo, mat), mat); if (built[i].turned) o.rotation.y = Math.PI; to.add(o); this.made.push(o); } });
    sections.forEach((to, i) => { for (const [seat, geo] of parts[i].tips) { const mat = built[i].room!, o = new THREE.Mesh(steady(geo, mat), mat); o.visible = false; if (built[i].turned) o.rotation.y = Math.PI; to.add(o); this.tips.set(seat, o); } });
  }
  set visible(on: boolean) { for (const o of this.made) o.visible = on; if (!on) for (const o of this.tips.values()) o.visible = false; }
  get visible(): boolean { return this.made[0].visible; }
  tip(sits: (seat: number) => boolean): void { for (const [seat, o] of this.tips) o.visible = this.visible && sits(seat); }
  show(line: string, to: string, trip?: Trip): void { this.display.show(line, to, trip); }
}
