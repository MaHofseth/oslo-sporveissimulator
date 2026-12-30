/**
 * The door to the cab of the tram one is in, as it moves. On all trams it is part of the wall, in the same shapes as the rest. Only when
 * the player's own is opened are its triangles left out there and drawn by themselves; shut again, it costs nothing.
 */
import * as THREE from 'three';
import { parts } from './glazing';
import { seenBy, turned, type Gate } from './gate';

interface Halves { rest: THREE.BufferGeometry; leaf: THREE.BufferGeometry }
const cut = new WeakMap<THREE.BufferGeometry, Halves | null>();
/** The triangles that are the leaf's, and the others. They share their corners, so nothing is stored twice. `x` and `z` are where the shape's own middle lies. */
function halves(g: THREE.BufferGeometry, gate: Gate, x: number, d: number): Halves | null {
  const had = cut.get(g); if (had !== undefined) return had; const { leaf: { x: [x0, x1], y: [y0, y1], d: [d0, d1] } } = gate;
  const p = g.attributes.position, n = g.index?.count ?? p.count, rest: number[] = [], leaf: number[] = [];
  const within = (i: number) => { const [a, c] = seenBy(gate, 0, p.getX(i) + x, p.getZ(i) + d), b = p.getY(i); return a > x0 && a < x1 && b > y0 && b < y1 && c > d0 && c < d1; };
  for (let k = 0; k < n; k += 3) { const t = [0, 1, 2].map((q) => g.index?.getX(k + q) ?? k + q); (t.every(within) ? leaf : rest).push(...t); }
  const part = (index: number[]) => { const o = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) o.setAttribute(k, a); o.setIndex(index); o.boundingBox = g.boundingBox; o.boundingSphere = g.boundingSphere; return o; };
  const two = leaf.length ? { rest: part(rest), leaf: part(leaf) } : null;
  if (two) two.leaf.computeBoundingSphere();
  cut.set(g, two); return two;
}

export class CabDoor {
  /** Lies as the first section does, though that is not drawn while one sits in the cab. */
  readonly group = new THREE.Group();
  private readonly hung = new THREE.Group();
  private readonly walls = new Map<THREE.Mesh, { whole: THREE.BufferGeometry; rest: THREE.BufferGeometry; leaf?: THREE.Mesh }>();
  private readonly known = new WeakSet<THREE.Mesh>();
  private open = 0;
  /** Whose part of the leaf is a pane that has fallen out. */ private readonly lost = new Set<THREE.Mesh>();

  constructor(private readonly gate: Gate, private readonly centre: number) { this.group.add(this.hung); this.group.visible = false; this.group.rotation.order = 'YXZ'; }

  /** Something the leaf may be part of. `x` and `z` are where it lies in the section; with `again`, its leaf is drawn already with another. */
  take(mesh: THREE.Mesh, x = 0, z = 0, again = false): void {
    if (this.known.has(mesh)) return;
    this.known.add(mesh);
    const whole = mesh.geometry, two = halves(whole, this.gate, x, z + this.centre); if (!two) return;
    let leaf: THREE.Mesh | undefined;
    if (!again) { leaf = new THREE.Mesh(two.leaf, mesh.material); leaf.position.set(x, 0, z); leaf.renderOrder = mesh.renderOrder; this.hung.add(leaf); }
    this.walls.set(mesh, { whole, rest: two.rest, leaf });
    if (this.open) mesh.geometry = two.rest;
  }
  /** It hangs elsewhere from now on, and is whole again. */
  give(mesh: THREE.Mesh): void { const wall = this.walls.get(mesh); this.known.delete(mesh); this.lost.delete(mesh); if (!wall) return; this.walls.delete(mesh); mesh.geometry = wall.whole; wall.leaf?.removeFromParent(); }
  /** A pane of the section has fallen out. If it is the one in the leaf, that is open from now on; without a `room` all are whole again. */
  lose(room?: THREE.Box3): void {
    if (!room) return this.lost.clear();
    for (const [mesh, { leaf }] of this.walls) if (leaf && parts(leaf.geometry).every(({ box }) => room.containsBox(M.copy(box).translate(leaf.position)))) this.lost.add(mesh);
  }
  /** How far open it is. */
  set(open: number, section: THREE.Object3D): void {
    this.group.position.copy(section.position); this.group.rotation.copy(section.rotation);
    this.group.visible = open > 0;
    for (const [mesh, { whole, rest, leaf }] of this.walls) { mesh.geometry = open > 0 ? rest : whole; if (leaf) leaf.visible = mesh.visible && !this.lost.has(mesh); }
    if (open === this.open) return;
    this.open = open;
    const yaw = turned(this.gate, open), { swings } = this.gate, hx = swings.x, hz = swings.d - this.centre, c = Math.cos(yaw), s = Math.sin(yaw);
    this.hung.rotation.y = yaw; this.hung.position.set(hx - (hx * c + hz * s), 0, hz - (hz * c - hx * s));
  }
}
const M = new THREE.Box3();
