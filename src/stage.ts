/**
 * The canvas behind the page, and the vehicles on it while the menu is up. It comes before the town does (src/start.ts), and hands both the
 * canvas and the vehicles over to the game (src/main.ts) once that is ready.
 */
import * as THREE from 'three';
import { failed } from './failed';
import { whenLost } from './lost';
import { Limit, SETTINGS, sharpness, type Graphics } from './frames';
import { sparing } from './lean';
import type { StartMenu } from './choice';
import { VEHICLES } from './livery';
import { Showroom } from './showroom';

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly showroom: Showroom;
  private graphics: Graphics = 'balanced';
  private readonly limit = new Limit(SETTINGS.balanced.fps);
  private readonly sized = () => this.resize();
  /** While the browser has taken the graphics away: nothing can be drawn. */
  lost = false;
  /** When the first vehicle can be seen. */
  readonly drawn: Promise<void>;

  constructor(private readonly menu: StartMenu) {
    const canvas = document.querySelector<HTMLCanvasElement>('#view')!, renderer = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    sparing(renderer);
    renderer.debug.checkShaderErrors = import.meta.env.DEV; // asking makes the game wait for every new shader
    this.showroom = new Showroom(renderer, menu.stage, () => matchMedia('(prefers-reduced-motion: reduce)').matches);
    whenLost(canvas, (yes) => { this.lost = yes; if (!yes) this.showroom.again(); });
    canvas.style.visibility = 'hidden'; // until there is something on it
    addEventListener('resize', this.sized);
    this.resize();
    menu.onGraphics = (g) => { this.graphics = g; this.limit.fps = SETTINGS[g].fps; this.resize(); };
    menu.onVehicle = (id, cars) => this.showroom.show(id, cars);
    menu.onFree = (free) => this.showroom.fly(free);
    this.showroom.up = () => menu.choosing;
    this.showroom.onSeen = (id, cars) => menu.fresh.seen(id, cars);
    menu.fresh.onMood = (time, weather) => this.showroom.setMood(time, weather);
    menu.fresh.onGround = (color) => this.showroom.setGround(color);
    menu.fresh.onSign = (line, to) => this.showroom.setSign(line, to);
    menu.fresh.onRoam = (on) => this.showroom.roam(on);
    menu.fresh.onStill = (to) => this.showroom.snap(to);
    menu.onPage = (page) => { if (page === 'drive') canvas.style.visibility = 'hidden'; };
    menu.tell();
    void this.showroom.prepareAll(VEHICLES.flatMap(({ skins }) => skins.map(({ id }) => id))).catch(failed);
    let last = performance.now();
    this.drawn = new Promise((done) => renderer.setAnimationLoop((now) => {
      if (this.lost || !this.limit.due(now)) return;
      const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
      last = now;
      this.turn(dt);
      if (this.showroom.there) done();
    }));
  }

  /** A picture of the vehicle, if the menu is up and it would be another than the last. */
  turn(dt: number): void {
    const { menu, showroom } = this;
    if (((menu.choosing && !menu.fresh.covered) || showroom.busy) && showroom.due) showroom.frame(dt);
    if (menu.choosing) this.renderer.domElement.style.visibility = showroom.there ? '' : 'hidden'; // until then the page shows a picture of it
  }

  private resize(): void {
    this.renderer.setPixelRatio(sharpness(devicePixelRatio, this.graphics));
    this.renderer.setSize(innerWidth, innerHeight, false); this.showroom.again();
  }
  /** The game draws from now on, and sizes the canvas. */
  leave(): void { removeEventListener('resize', this.sized); this.renderer.setAnimationLoop(null); }
}
