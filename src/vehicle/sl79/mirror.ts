/**
 * The mirror inside the SL79, in which the driver sees the passengers, after a film from the cab of number 112: a black foot under the
 * lip over the windscreen, a short stem, and glass in a thin frame of bare metal with round corners. Its width is measured there to a
 * few centimetres, and its place along the windscreen to some 12 cm. Only its upper edge is seen, so how high and how round the glass is, is guessed.
 */
import * as THREE from 'three';
import { at, type Mesher } from '../mesh';
import type { RoomPlan } from '../roommirror';
import { pad } from '../sl95/cab';
import { FLOOR, SL79 } from './plan';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), BLACK = '#141617', METAL = '#c3c7c6';
/** The middle of the glass and the underside of the lip its foot is on, metres to the right of the tram's middle, up, and back from the nose. The driver's eyes are 2.2 m up. */
const [EX, ED] = SL79.eye, HANGS = V(-0.03 - EX, 2.65, 0.4 - ED), LIP = 2.838;
/** Turned so that whoever sits at the desk has this in the middle of it: the heads right of the aisle, a little way in, as the wall behind the seat hides much of the left side. */
const SHOWS = V(0.4 - EX, FLOOR + 1.2, 6 - ED), n = V(0, 2.2).sub(HANGS).normalize().add(SHOWS.sub(HANGS).normalize()).normalize();
export const ROOM: RoomPlan = { m: at(HANGS.x, HANGS.y, HANGS.z, -Math.asin(n.y), Math.atan2(n.x, n.z)), w: 0.33, h: 0.17, r: 0.032, bulge: 0.4 };

export function mirror(to: Mesher): void {
  const { m, w, h, r } = ROOM, a = w / 2 + 0.003, b = h / 2 + 0.003, q = r + 0.003, rim: THREE.Vector3[] = [], held = V(0, 0.01, -0.036).applyMatrix4(m), { x } = HANGS, z = held.z;
  pad(to, w + 0.008, h + 0.008, 0.016, r + 0.004, BLACK, m.clone().multiply(at(0, 0, -0.0165)), 0.005);
  for (const [sx, sy, from] of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]]) for (let k = 0; k <= 5; k++) { const t = ((from + k * 18) * Math.PI) / 180; rim.push(V(sx * (a - q) + Math.cos(t) * q, sy * (b - q) + Math.sin(t) * q, 0.001).applyMatrix4(m)); }
  to.tube([...rim, rim[0]], 0.0045, METAL, 6);
  // The lip runs back from the wall over the glass as far as the foot is wide.
  to.box(0.13, 0.01, 0.16, '#aeb2b1', x, LIP + 0.005, z - 0.03);
  to.add(new THREE.CylinderGeometry(0.046, 0.04, 0.013, 24), BLACK, at(x, LIP - 0.0065, z)).rod([x, LIP - 0.01, z], [x, held.y, z], 0.0085, BLACK, 10).add(new THREE.SphereGeometry(0.016, 12, 8), BLACK, at(x, held.y, z));
}
