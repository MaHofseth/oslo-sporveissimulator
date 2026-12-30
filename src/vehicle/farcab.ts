/**
 * The cab at the end of the player's tram where nobody drives, so that it is no empty shell: through the glass from the saloon, through
 * the windscreen from outside, and for whoever walks up to it. It is the desk in use once more, with the same shapes and materials, so
 * it takes no memory of its own, and its levers stand as they were left. Only the screens are not live there: they show a small still.
 * Its door is its own.
 */
import * as THREE from 'three';
import type { Controls } from './kinds';
import type { Plan } from './plan';

/** The stills are so many times smaller each way than what the screens in use are painted on, and so much darker. */
const LESS = 4, DIM = 0.7;
/** Where the mirrors' pictures are, nothing is lit: they are taken for the cab in use. */
let blank: THREE.Material | undefined;

export class FarCab {
  /** Hangs in the last section, turned round as that is, or in the first. */
  readonly group = new THREE.Group();
  private readonly stills: { of: THREE.MeshBasicMaterial; to: THREE.MeshBasicMaterial; c?: CanvasRenderingContext2D }[] = [];

  constructor({ shows: { same, screens, pictures } }: Pick<Controls, 'shows'>, { eye, sections }: Plan, front = false) {
    const place = new THREE.Group(), add = (o: THREE.Mesh, by: THREE.Material | THREE.Material[]) => { const m = new THREE.Mesh(o.geometry, by); m.renderOrder = o.renderOrder; place.add(m); };
    for (const o of same) add(o, o.material);
    for (const o of screens) {
      const of = o.material as THREE.MeshBasicMaterial, { width, height } = of.map!.image as HTMLCanvasElement, canvas = document.createElement('canvas');
      canvas.width = Math.ceil(width / LESS); canvas.height = Math.ceil(height / LESS);
      const map = new THREE.CanvasTexture(canvas); map.colorSpace = of.map!.colorSpace;
      const to = new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false });
      this.stills.push({ of, to, c: canvas.getContext('2d') ?? undefined }); add(o, to);
    }
    for (const o of pictures) add(o, (blank ??= new THREE.MeshBasicMaterial({ color: '#0b0e10', toneMapped: false, fog: false })));
    place.position.set(eye[0], 0, eye[1] - sections[0].centre); this.group.rotation.y = front ? 0 : Math.PI; this.group.add(place);
    this.group.userData.flesh = true; // no dents, and no shot stops at it
    this.group.visible = false;
  }

  /** What the screens show just now is what they show here from now on. */
  take(): void { for (const { of, to, c } of this.stills) if (c) { c.drawImage(of.map!.image as HTMLCanvasElement, 0, 0, c.canvas.width, c.canvas.height); to.map!.needsUpdate = true; } }
  /** It is of no more use. The shapes are not its own. */
  dispose(): void { this.group.removeFromParent(); for (const { to } of this.stills) { to.map?.dispose(); to.dispose(); } }
  /** Seen or not. By night they are as dim as those in use. */
  show(on: boolean): void { this.group.visible = on; if (on) for (const { of, to } of this.stills) to.color.copy(of.color).multiplyScalar(DIM); }
}
