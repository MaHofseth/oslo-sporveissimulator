/**
 * Desks made before anybody needs them. One has up to 50 000 triangles, each with its light worked out, which would stop the picture for a
 * moment; here it is made a little in every picture while the player on foot comes near, and lies ready for the cab of the next tram of its kind.
 */
import * as THREE from 'three';
import type { Pieces } from '../breath';
import { CabControls } from './cab';
import { cabDetailSoon } from './cab/model';
import { pageSoon } from './cab/print';
import type { Controls, TramKind } from './kinds';

type Of = Pick<TramKind, 'desk' | 'parts'>;
/** Kinds with the same desk share it. */
const key = (kind: Of): unknown => kind.desk ?? CabControls;
const ready = new Map<unknown, Controls>();
/** Those that are half made: the one for a tram that comes to pick somebody up, and that for the nearest other tram, may be of two kinds. */
const work = new Map<unknown, Pieces<Controls>>();
/** Where the mirrors' pictures will be, until it is known whose they are. */
let dark: THREE.Material | undefined;

function* making({ desk, parts }: Of): Pieces<Controls> {
  dark ??= new THREE.MeshBasicMaterial({ color: '#0b0e10', toneMapped: false, fog: false });
  if (desk && parts) { const made = yield* parts(); yield; return desk(dark, made); }
  if (desk) return desk(dark);
  const made = yield* cabDetailSoon(); yield; const page = yield* pageSoon(); yield; return new CabControls(dark, made, page);
}

/** The one that lies ready for this kind. If there is none yet, goes on with it for so many milliseconds. */
export function deskSoon(kind: Of, ms: number): Controls | undefined {
  const of = key(kind), there = ready.get(of), until = performance.now() + ms; if (there) return there;
  const steps = work.get(of) ?? making(kind); work.set(of, steps);
  do { const { done, value } = steps.next(); if (done) { work.delete(of); ready.set(of, value); return value; } } while (performance.now() < until);
  return undefined;
}

/** A desk for a cab, with the pictures of its own mirrors: the one that lies ready, or a new one at once. */
export function deskFor(kind: Of, mirror: THREE.Material): Controls {
  const of = key(kind), there = work.has(of) ? deskSoon(kind, Infinity) : ready.get(of); if (!there) return kind.desk?.(mirror) ?? new CabControls(mirror);
  ready.delete(of); for (const o of there.shows.pictures) o.material = mirror;
  return there;
}
