/** The player on foot as others see them, for the cameras outside: the trunk, head and arms of the driver's figure (vehicle/driver.ts) on the legs that they see themselves (afoot.ts), so that both always do the same. */
import * as THREE from 'three';
import { ME } from '../vehicle/driver/cast';
import { PLACE } from '../vehicle/driver/figure';
import { Driver, pose, type Post } from '../vehicle/driver';
import type { Afoot, Reach } from './afoot';
import { SITS } from './seated';

/** From the seat the figure is made for to whoever stands: its shoulders come over their hips. */
const BY = new THREE.Vector3(-0.02, -0.608, 0.11);
const V = () => new THREE.Vector3();
export class Whole {
  readonly group = new THREE.Group();
  private readonly driver = new Driver();
  private post?: Post; private set = false;
  constructor(private readonly body: Afoot) { this.group.visible = false; this.group.userData.flesh = true; this.group.rotation.order = 'YXZ'; }
  /** Only once somebody looks: it takes the whole body. */
  private make(): Post {
    const legs = this.body.legsOnly(), post: Post = { sits: SITS.shunt, by: BY, lean: -0.1, legs, left: pose(V(), V(), V(), V()), right: pose(V(), V(), V(), V()) };
    this.driver.relieve(ME); this.group.add(this.driver.group); return post;
  }
  /** Once the body has been put where it is (`Afoot.update`). */
  update(dt: number): void {
    const { group, driver, body } = this, post = (this.post ??= this.make()); group.visible = true; group.position.copy(body.group.position); group.quaternion.copy(body.group.quaternion);
    for (const [i, to] of [[0, post.left], [1, post.right]] as const) hold(body.reach[i], to);
    driver.place(post); driver.update(dt, 0, false);
    if (!this.set) { this.set = true; const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }); driver.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = cloth; m.castShadow = true; m.frustumCulled = false; } }); } // in the street it is as light as everybody else
    group.updateMatrixWorld(true);
  }
}
/** An arm as the figure has it, which looks the other way. */
function hold({ wrist, way, palm, out, bent }: Reach, to: Post['left']): void {
  to.wrist.set(PLACE.x + BY.x - wrist.x, wrist.y - BY.y, PLACE.z + BY.z - wrist.z); to.way.set(-way.x, way.y, -way.z); to.palm.set(-palm.x, palm.y, -palm.z); to.elbow.set(-out.x, out.y, -out.z); to.point = to.rest = bent; to.thumb = bent * 0.4;
}
