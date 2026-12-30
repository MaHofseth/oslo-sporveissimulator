import * as THREE from 'three';
import { mirrorPicture, reflection } from '../reflection';
import { at } from './mesh';
import { picture } from './mirrors';

/** The glass of a mirror inside: `m` puts it in the frame of the cab, looking out along z. Its size, how round its corners are, and how much it bulges: 0 is flat, else one over its focal length in metres. */
export interface RoomPlan { m: THREE.Matrix4; w: number; h: number; r: number; bulge: number }

/** How many pixels high its picture is; how far in front of the glass that begins, past the frame; and how far it reaches. */
const TALL = 208, CLEAR = 0.014, FAR = 90;
const seen = new THREE.Matrix4(), sight = new THREE.Frustum(), round = new THREE.Sphere(), eye = new THREE.Vector3(), turned = new THREE.Matrix4();

/**
 * The mirror over the windscreen, in which the driver sees the passengers. It hangs so close that what is in it goes by where the
 * eyes are: its camera stands where they are seen in the glass, and looks out through that as through a window. Glass that bulges
 * shows them nearer behind it, and so more of the tram.
 */
export class RoomMirror {
  readonly glass: THREE.Mesh;
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, FAR);
  private readonly target: THREE.WebGLRenderTarget;

  constructor(private readonly plan: RoomPlan) {
    const { m, w, h, r } = plan, x = w / 2, y = h / 2, s = new THREE.Shape();
    this.target = mirrorPicture(Math.round((TALL * w) / h), TALL);
    s.moveTo(r - x, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, r - y).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y).lineTo(r - x, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, r - y).quadraticCurveTo(-x, -y, r - x, -y);
    const g = new THREE.ShapeGeometry(s, 4), p = g.getAttribute('position'), uv = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 - p.getX(i) / w, 0.5 + p.getY(i) / h); // flipped, as the camera looks from behind it
    this.glass = new THREE.Mesh(g, reflection(this.target));
    this.glass.matrixAutoUpdate = false; this.glass.matrix.copy(m);
  }

  /** Places its camera for whoever looks with that one. False if they do not see the glass, or only its back. */
  look(from: THREE.Camera): boolean {
    const { glass, camera, plan: { w, h, bulge } } = this;
    from.updateMatrixWorld();
    round.center.setFromMatrixPosition(glass.matrixWorld); round.radius = Math.hypot(w, h) / 2;
    if (!sight.setFromProjectionMatrix(seen.multiplyMatrices(from.projectionMatrix, from.matrixWorldInverse)).intersectsSphere(round)) return false;
    eye.setFromMatrixPosition(from.matrixWorld).applyMatrix4(turned.copy(glass.matrixWorld).invert());
    if (eye.z < 0.05) return false;
    eye.multiplyScalar(1 / (1 + bulge * eye.length())); // as far behind the glass as it shows them
    const { x, y, z } = eye, left = (x - w / 2) / z, right = (x + w / 2) / z, low = (-h / 2 - y) / z, high = (h / 2 - y) / z, wide = Math.max(-left, right), tall = Math.max(-low, high);
    turned.multiplyMatrices(glass.matrixWorld, at(x, y, -z, 0, Math.PI)).decompose(camera.position, camera.quaternion, camera.scale);
    camera.near = z + CLEAR; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tall));
    camera.setViewOffset(2 * wide, 2 * tall, left + wide, tall - high, right - left, high - low);
    camera.updateMatrixWorld();
    return true;
  }

  /** Draws what `look` placed it for. */
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene): void {
    this.glass.visible = false; // nothing is drawn with the picture that is being made
    picture(renderer, scene, this.camera, this.target);
    this.glass.visible = true;
  }
}
