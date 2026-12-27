/**
 * The canvas behind the page, and the vehicles on it while the menu is up. It comes before the town does (src/start.ts), and hands both the
 * canvas and the vehicles over to the game (src/main.ts) once that is ready.
 */
import * as THREE from 'three';
import { Limit, SETTINGS, sharpness, type Graphics } from './frames';
import { sparing } from './lean';
import type { Menu } from './menu';
import { Showroom } from './showroom';

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly showroom: Showroom;
  private graphics: Graphics = 'balanced';
  private readonly limit = new Limit(SETTINGS.balanced.fps);
  private readonly sized = () => this.resize();
  /** When the first vehicle can be seen. */
  readonly drawn: Promise<void>;

  constructor(menu: Menu) {
    const canvas = document.querySelector<HTMLCanvasElement>('#view')!, renderer = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    sparing(renderer);
    renderer.debug.checkShaderErrors = import.meta.env.DEV; // asking makes the game wait for every new shader
    this.showroom = new Showroom(renderer, menu.stage, () => matchMedia('(prefers-reduced-motion: reduce)').matches);
    for (const { id, to } of menu.pictures) this.showroom.picture(id, to, () => menu.pictured());
    canvas.style.visibility = 'hidden'; // until there is something on it
    addEventListener('resize', this.sized);
    this.resize();
    menu.onGraphics = (g) => { this.graphics = g; this.limit.fps = SETTINGS[g].fps; this.resize(); };
    menu.onVehicle = (id, cars) => this.showroom.show(id, cars);
    menu.onFree = (free) => this.showroom.fly(free);
    menu.onPage = (page) => { if (page === 'drive') canvas.style.visibility = 'hidden'; };
    menu.tell();
    let last = performance.now();
    this.drawn = new Promise((done) => renderer.setAnimationLoop((now) => {
      if (!this.limit.due(now)) return;
      const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
      last = now;
      if (menu.choosing || this.showroom.busy) this.showroom.frame(dt);
      if (menu.choosing) canvas.style.visibility = '';
      done();
    }));
  }

  private resize(): void {
    this.renderer.setPixelRatio(sharpness(devicePixelRatio, this.graphics));
    this.renderer.setSize(innerWidth, innerHeight, false);
  }
  /** The game draws from now on, and sizes the canvas. */
  leave(): void { removeEventListener('resize', this.sized); this.renderer.setAnimationLoop(null); }
}
