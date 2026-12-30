/** The working controls of an older tram's cab. They do what those in cab.ts do, with needles, lamps and switches instead of screens. */
import * as THREE from 'three';
import { atOnce } from '../../breath';
import { dark, duskOn } from '../../shade/dark';
import { DOOR_MODES } from '../../sim/doors';
import type { Touch } from '../../hands/press';
import type { Tram } from '../../sim/tram';
import { Glass } from '../cab/glass';
import { EYE_AT, uv, type CabControl } from '../cab/layout';
import { FEET, sideOf } from '../cab/model';
import { LeverHand } from '../cab/hand';
import { danger, shut, type Shown } from '../cab/screens';
import type { Controls } from '../kinds';
import { at } from '../mesh';
import { canvasTexture } from '../signs';
import { plainSky, sl18 } from '../sl18';
import { CAB_SKY, CAB_SUN } from './body';
import { LIVE, SLOW, ballOf, lever, pageOf, spot, type DeskPlan, type Item, type Zone } from './desk';
import { pageSoon, paintGauges, paintRadio, radioKey, type Parts } from './print';
import { inCab, blindGeometry, blocked, capRect, detail, glassOf, printed, type Detail } from './shell';

const BLINK = 0.36;
/** What a desk shows that is switched off: a tram that stands still in fair weather. */
const IDLE = { s: 0, v: 0, kmh: 0, notch: 0, effort: 0, mass: 0, weather: 'clear', doorsOpen: false, doors: 0, emergency: false, farebrems: false, holding: true, slipping: false, sanding: false, boost: false, passengers: 0, type: { maxPower: 1 } } as unknown as Tram;
const NOWHERE = { limit: 0, doorSide: 1, line: '', text: '', fleet: '' } as unknown as Shown;

export class Desk implements Controls {
  readonly group = new THREE.Group();
  /** Switches. Headlights: 0 off, 1 low, 2 high. Indicators: -1 left, 1 right. */
  protected readonly set = { lights: 1, turn: 0, hazard: false, light: false, fan: false, defrost: false, saloon: 1, dim: 0, blind: false };
  private readonly page: ReturnType<typeof canvasTexture>;
  private readonly live = canvasTexture(...LIVE);
  private readonly slow = canvasTexture(...SLOW);
  protected readonly parts: Detail;
  private readonly printed: ReturnType<typeof printed>;
  protected readonly glass: Glass;
  private readonly cloth: THREE.Mesh;
  private readonly materials: { knobs: THREE.MeshStandardMaterial; faces: THREE.MeshStandardMaterial; live: THREE.MeshBasicMaterial; slow: THREE.MeshBasicMaterial };
  private readonly frames: THREE.Matrix4[];
  private readonly zones: Zone[];
  private readonly lever: THREE.Matrix4;
  readonly hand: LeverHand;
  readonly shows: Controls['shows'];
  /** What is held down, by its action; and the one under the pointer. Every action has one control here. */
  protected readonly down = new Set<string>();
  protected over?: string;
  /** What the right hand sees to, and whether it is there; and where a box was last pointed at. */
  private by?: { action: string; there: boolean }; private spot?: { action: string; on: THREE.Vector3 };
  protected readonly at = new Map<string, number>();
  private readonly lit = new Map<string, boolean>();
  private readonly bright = new Map<string, number>();
  protected clock = 0;
  private rested?: number;
  private liveKey = '';
  private slowKey = '';
  private fleet = '';

  get tells(): boolean { return !!this.plan.added && !this.plan.screen; }

  /** `parts` are its shapes, if they have been made already (desks.ts). */
  constructor(protected readonly plan: DeskPlan, mirror: THREE.Material, parts?: Parts) {
    this.page = parts?.page ?? atOnce(pageSoon(plan));
    this.parts = parts ?? detail(plan); this.printed = printed(plan); this.glass = new Glass(glassOf(plan));
    this.frames = plan.items.map((k) => spot(plan.faces[k.face], k.u, k.v).invert());
    const { stop, neutral, added, knob } = plan, red = spot(plan.faces[stop.face], stop.u, stop.v);
    this.lever = lever(plan);
    this.hand = new LeverHand({ hinge: this.lever, ...ballOf(plan), stick: plan.grip }, plan.sits);
    this.zones = [
      { action: 'notch', label: 'Kjørehendel: drag forward for power, back to brake (W, S)', hold: true, m: this.lever.clone().multiply(at(0, knob ? knob.reach * 0.6 : 0.09, 0)), half: new THREE.Vector3(0.03, knob ? knob.reach * 0.6 : 0.085, 0.034) },
      { action: 'Space', label: 'Nødbrems (sopp): emergency brake (Space)', m: red.multiply(at(0, 0, 0.026)), half: new THREE.Vector3(stop.r + 0.004, stop.r + 0.004, 0.022) },
      ...plan.sticks.flatMap(({ face, u, v, tall, ways, keeps, apart }) => ways.map((way, i) => apart ? { ...way, m: spot(plan.faces[face], u, v, tall * 0.88).multiply(at(0, (1 - i) * apart, 0)), half: new THREE.Vector3(0.0105, apart / 2, 0.004) } : keeps === 'doors' // up, middle and down, one above the other
        ? { ...way, m: spot(plan.faces[face], u, v, tall * 0.7).multiply(at(0, (1 - i) * 0.016, 0)), half: new THREE.Vector3(0.014, 0.008, tall * 0.34) }
        : { ...way, m: spot(plan.faces[face], u, v, tall * 0.7).multiply(at(i ? 0.013 : -0.013, 0, 0)), half: new THREE.Vector3(0.012, 0.014, tall * 0.34) })),
      { action: 'KeyX', label: 'Nøytral: let it roll (X)', m: spot(plan.faces[neutral.face], neutral.u, neutral.v), half: new THREE.Vector3(0.016, 0.016, 0.006) },
      ...(plan.zones ?? []),
      ...(added ? [{ action: 'cab:times', label: plan.screen?.label ?? 'SIS: the line, the next stops and how late you are', m: added.m, half: new THREE.Vector3(added.w / 2, added.h / 2, 0.003) }] : []),
    ];
    const envMap = plainSky(), { knobs, caps, faces, live, slow, mirror: pictures } = this.parts, inside = <M extends THREE.Material>(m: M) => (plan.indoors ? inCab(m, plan, plan.indoors) : inCab(m, plan, CAB_SUN, CAB_SKY));
    this.materials = {
      knobs: inside(duskOn(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, envMap, envMapIntensity: 0.3 }))), faces: inside(duskOn(new THREE.MeshStandardMaterial({ map: this.page.texture, roughness: 0.62, envMap, envMapIntensity: 0.16 }))),
      live: new THREE.MeshBasicMaterial({ map: this.live.texture, toneMapped: false, fog: false }), slow: new THREE.MeshBasicMaterial({ map: this.slow.texture, toneMapped: false, fog: false }),
    };
    const add = (g: THREE.BufferGeometry, m: THREE.Material, order = 0) => { const o = new THREE.Mesh(g, m); o.renderOrder = order; this.group.add(o); return o; };
    this.shows = {
      same: [add(knobs.geometry, this.materials.knobs), add(faces, this.materials.faces), add(caps.geometry, new THREE.MeshBasicMaterial({ map: this.page.texture, vertexColors: true, toneMapped: false, fog: false }))],
      screens: [add(live, this.materials.live), add(slow, this.materials.slow)], pictures: [add(pictures.geometry, mirror)],
    };
    this.group.add(this.hand.wear(inside(duskOn(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, envMap, envMapIntensity: 0.12 })))));
    this.cloth = add(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, transparent: true, opacity: 0.7 }), 5);
    this.cloth.visible = false;
    this.group.add(this.glass.group);
  }

  get beam(): number { return this.down.has('cab:flash') ? 2 : this.set.lights; }
  get turning(): number { return this.blink && (this.set.hazard ? 2 : this.set.turn); }
  protected get blink(): number { return this.clock % (2 * BLINK) < BLINK ? 1 : 0; }

  pick(world: THREE.Ray): CabControl | undefined {
    this.group.updateWorldMatrix(true, false);
    const ray = world.clone().applyMatrix4(new THREE.Matrix4().copy(this.group.matrixWorld).invert()), wall = blocked(this.plan, ray) + 0.02, r = new THREE.Ray(), p = new THREE.Vector3(), box = new THREE.Box3();
    for (const { action, label, hold, m, half } of this.zones) { // in front of everything else
      r.copy(ray);
      if (action === 'notch') r.applyMatrix4(move.copy(this.lever).multiply(tilt.makeRotationX(-(this.at.get('lever') ?? 0))).multiply(frame.copy(this.lever).invert())); // it moves
      r.applyMatrix4(frame.copy(m).invert());
      if (r.intersectBox(box.set(p.copy(half).negate(), half), p) && p.distanceTo(r.origin) < wall) { this.spot = { action, on: p.clone().applyMatrix4(m) }; return { action, label, ...(hold && { hold }) }; }
    }
    let best = 1, found: CabControl | undefined;
    const [bw, bh] = this.plan.button;
    this.plan.items.forEach(({ action, label, hold, kind, low, w = bw, h = bh }, i) => {
      r.copy(ray).applyMatrix4(this.frames[i]);
      if (r.origin.z <= 0 || r.direction.z >= 0) return;
      const t = ((kind === 'rocker' ? 0.004 : 0.008) - r.origin.z) / r.direction.z; r.at(t, p);
      const miss = kind === 'switch' ? Math.hypot(p.x, p.y) / Math.max(0.024, w * 0.75) : Math.max(Math.abs(p.x) / (w / 2 + 0.005), Math.abs(p.y) / (h / 2 + 0.005));
      if (miss < best && t < wall) { best = miss; found = low && p.y < -0.005 ? low : { action, label, ...(hold && { hold }) }; }
    });
    return found;
  }
  hover(action: string | undefined): void { this.over = action; }

  touch(action: string): Touch | undefined {
    if (action === 'notch' || action === 'KeyX') return undefined;
    const { plan, parts: { knobs, caps } } = this, stick = plan.sticks.find(({ ways }) => ways.some((w) => w.action === action)), k = plan.items.find((i) => i.action === action || i.low?.action === action);
    if (action === 'Space') return { sort: 'stop', at: (m) => knobs.seat('stopButton', m) };
    if (stick) return { sort: 'stick', at: (m) => knobs.seat(stick.id, m, { share: 0.86 }) };
    if (k?.kind === 'rocker') { const y = (k.h ?? plan.button[1]) * (k.low?.action === action ? -0.3 : 0.3); return { sort: 'rocker', at: (m) => caps.seat(k.id, m, { y, z: 0.0072 }) }; }
    if (k) return { sort: k.kind === 'switch' ? 'knob' : k.kind === 'lamp' ? 'glass' : 'button', at: (m) => (knobs.has(k.id) ? knobs.seat(k.id, m, { share: k.kind === 'switch' ? 0.8 : 1 }) : caps.seat(k.id, m)) };
    const zone = this.zones.find((z) => z.action === action); if (!zone || zone.m.elements[13] < FEET) return undefined;
    const side = sideOf(zone.m, zone.half, EYE_AT, this.spot?.action === action ? this.spot.on : undefined);
    return { sort: action === 'cab:times' ? 'glass' : 'button', at: (m) => m.copy(side) };
  }
  finger(action?: string, there = false): void { this.by = action === undefined ? undefined : { action, there }; }
  /** Whether a control is held in, as is seen: by the hand if that sees to it, which comes a moment after the click and stays at least a moment. */
  protected inward(action: string): boolean { return this.by?.action === action ? this.by.there : this.down.has(action); }
  /** The hand is still on its way to one of these, so it does not move yet. */
  private waits(...actions: (string | undefined)[]): boolean { return !!this.by && !this.by.there && actions.includes(this.by.action); }

  press(action: string | undefined, down: boolean): void {
    if (action === undefined) { this.down.clear(); return; }
    if (!down) { this.down.delete(action); return; }
    if (this.down.has(action)) return;
    this.down.add(action);
    if (!action.startsWith('cab:')) return;
    const s = this.set, name = action.slice(4);
    if (this.does(name)) { /* one of its own */ }
    else if (name === 'lights') s.lights = (s.lights + 1) % 3;
    else if (name === 'saloon') { s.saloon = (s.saloon + 1) % 3; sl18().material.lit.color.setScalar([0.4, 1, 1.15][s.saloon]); }
    else if (name === 'dim') s.dim = (s.dim + 1) % 4;
    else if (name === 'wiper') this.glass.mode = (this.glass.mode + 1) % 4;
    else if (name === 'washer') this.glass.wash();
    else if (name === 'turn:left' || name === 'turn:right') { const to = name === 'turn:left' ? -1 : 1; s.turn = s.turn === to ? 0 : to; this.clock = 0; }
    else if (name in s) { const k = name as 'hazard'; s[k] = !s[k]; if (k === 'hazard') this.clock = 0; }
    this.glass.heated = s.defrost || s.fan;
  }

  tick(dt: number): void { this.clock += dt; }

  // What a desk with more on it than the others says for itself (sl95/controls.ts).
  /** Does what one of its own `cab:` actions does, if it is one. */
  protected does(_name: string): boolean { return false; }
  /** Which lamps are lit, by id, besides those that all desks have. */
  protected lamps(_tram: Tram, _shown: Shown, _stopRequest: boolean): Record<string, boolean> { return {}; }
  /** How far each switch is turned. */
  protected turned(_tram: Tram): Record<string, number> { return {}; }
  /** Which half of a rocker is down, the far one (1) or the near one (-1). It is over while its lamp is lit, or while held. */
  protected tilted(k: Item, on: boolean): number { return this.inward(k.action) ? 1 : k.low && this.inward(k.low.action) ? -1 : (k.rest ?? 1) * (on ? -1 : 1); }
  /** Where a stick with three ways stands: up (-1), in the middle (0) or down (1). */
  protected stands(_id: string, tram: Tram): number { return DOOR_MODES.indexOf(tram.doorSwitch?.mode ?? 'all') - 1; }
  /** Moves what else it has. */
  protected moves(_tram: Tram, _dt: number, _asleep: boolean): void { /* nothing */ }

  /** Nobody is at it and it is switched off, as the desk at the back is while the tram is driven from the front. Only drawn anew when the light outside has changed. */
  rest(): void { const now = Math.round(dark.value * 40); if (now === this.rested) return; this.update(IDLE, NOWHERE, false, 9); this.rested = now; }

  update(tram: Tram, shown: Shown, stopRequest: boolean, dt: number): void {
    const asleep = tram === IDLE; this.rested = undefined; this.glass.group.visible = !asleep;
    const s = this.set, { knobs, caps } = this.parts, closed = shut(tram), test = this.down.has('cab:test'), { points } = shown;
    this.tick(dt);
    if (!asleep) this.glass.update(tram.weather, dt);
    const fast = this.clock % 0.5 < 0.25, releasing = tram.doorsOpen && (tram.doors ?? 1) < 1 ? fast : tram.doorsOpen, stopped = danger(tram), side = (k: number) => !!this.blink && (s.hazard || s.turn === k);
    const on: Record<string, boolean> = asleep ? {} : {
      power: tram.powered || (tram.armUp && fast), fan: s.fan, defrost: s.defrost, light: s.light, traction: closed && !stopped && tram.powered, brake: (tram.holding ?? tram.v === 0) || tram.notch < 0 || stopped, stop: stopRequest && closed, tcu: tram.slipping && fast,
      // With a door switch, released is not yet open.
      doorsLit: tram.doorSwitch && tram.doorsOpen ? tram.doorSwitch.any(true) : !closed, pointsLit: !!points && !points.locked, hazard: s.hazard && !!this.blink, turnLeft: side(-1), turnRight: side(1), horn: this.down.has('horn'), radio: this.down.has('cab:radio'), boost: tram.boost, flash: this.down.has('cab:flash'), sand: !!tram.sanding,
      pa: this.down.has('announce'), washer: this.down.has('cab:washer'), pointsLeft: !!points && !points.locked && (points.right || fast), pointsRight: !!points && !points.locked && (!points.right || fast),
      doorsLeft: shown.doorSide < 0 && releasing, doorsRight: shown.doorSide > 0 && releasing, doorsOpen: tram.doorsOpen, doorsClose: closed, wiper: this.glass.mode > 0, lights: s.lights > 0, saloon: s.saloon > 0, blind: s.blind,
      high: this.beam === 2, dead: !tram.powered, sos: tram.emergency, ...this.lamps(tram, shown, stopRequest),
    };
    // There is no light behind the buttons but their lamps, so they get as dark as the cab.
    const day = { clear: 0.8, rain: 0.66, snow: 0.74 }[tram.weather] * (1 - (this.plan.dusk ?? 0.5) * dark.value);
    const page = pageOf(this.plan).size;
    this.printed.forEach((k, i) => {
      if (k.kind === 'rocker') { // the light behind its sign is always on
        const to = this.tilted(k, !!on[k.id]), near = to < 0;
        if (this.lit.get(k.id) !== near) { const [a, , , b] = uv(capRect(this.plan, i, false), page), [c, , , d] = uv(capRect(this.plan, i, true), page); this.lit.set(k.id, near); caps.print(k.id, near ? c - a : 0, near ? d - b : 0); }
        this.shine(caps, k.id, test || this.over !== undefined && (this.over === k.action || this.over === k.low?.action) ? 1 : day);
        if (!this.waits(k.action, k.low?.action) && this.ease(k.id, to, dt * 24)) caps.place(k.id, move.makeRotationX(-0.14 * this.at.get(k.id)!));
        return;
      }
      const black = k.colour === 'black', glow = test || (!!on[k.id] && !black), inward = this.inward(k.action) || (k.id === 'light' && s.light) || (k.id === 'hazard' && s.hazard) || (black && k.id !== 'power' && !!on[k.id]); // the black ones have no lamp
      if (this.lit.get(k.id) !== glow) {
        const [a, , , b] = uv(capRect(this.plan, i, false), page), [c, , , d] = uv(capRect(this.plan, i, true), page);
        this.lit.set(k.id, glow); caps.print(k.id, glow ? c - a : 0, glow ? d - b : 0);
      }
      this.shine(caps, k.id, glow || this.over === k.action ? 1 : day);
      if (k.kind === 'button' && !this.waits(k.action) && this.ease(k.id, inward ? 1 : 0, dt * 18)) { const t = this.at.get(k.id)!; caps.place(k.id, this.plan.rocks ? move.makeRotationX(-0.16 * t).setPosition(0, 0, -0.002 * t) : move.makeTranslation(0, 0, -(k.out ? k.out * 0.55 : 0.006) * t)); }
    });
    const turns: Record<string, number> = { lights: [0, 0.82, 1.47][s.lights], wiper: [0, 0.8, 1.57, 2.36][this.glass.mode], saloon: [-0.8, 0, 0.8][s.saloon], dim: 2 - s.dim * 1.2, blind: this.inward('cab:blind') ? (s.blind ? -0.8 : 0.8) : 0, key: 0, leftKey: this.inward('doors:left') ? 0.8 : 0, doorLever: tram.doorsOpen ? 0.9 : 0, ...this.turned(tram) };
    for (const k of this.plan.items) if (k.kind === 'switch') {
      if (!this.waits(k.action) && this.ease(k.id, turns[k.id], dt * 14)) knobs.place(k.id, move.makeRotationZ(-this.at.get(k.id)!));
      this.shine(knobs, k.id, this.over === k.action ? 2.2 : 1);
    }
    for (const { id, ways, keeps } of this.plan.sticks) if (this.waits(...ways.map((w) => w.action))) continue; else if (keeps === 'doors') { // tilted forward for up, back for down
      if (this.ease(id, this.stands(id, tram), dt * 16)) knobs.place(id, move.makeRotationX(0.34 * this.at.get(id)!));
    } else if (this.ease(id, this.inward(ways[0].action) ? -1 : this.inward(ways[1].action) ? 1 : keeps ? s.turn : 0, dt * 16)) knobs.place(id, move.makeRotationZ(-0.34 * this.at.get(id)!));
    if (asleep) this.hand.away();
    if ((asleep || this.hand.step(dt, tram, !!shown.auto)) && this.ease('lever', (tram.farebrems ? 0.95 : tram.notch * -0.14) * (this.plan.grip ? 0.4 : this.plan.throw ?? 1), dt * 14)) knobs.place('lever', move.makeRotationX(this.at.get('lever')!)); // a joystick goes less far
    if (!asleep) this.hand.follow(this.at.get('lever') ?? 0);
    if (!this.waits('Space') && this.ease('stopButton', tram.emergency ? 1 : 0, dt * 20)) knobs.place('stopButton', move.makeTranslation(0, 0, -0.012 * this.at.get('stopButton')!));
    this.shine(knobs, 'lever', this.over === 'notch' ? 1.8 : 1); this.shine(knobs, 'stopButton', this.over === 'Space' ? 1.35 : 1); this.shine(knobs, 'lamp', s.light ? 1.6 : 0.7);
    this.moves(tram, dt, asleep);
    if (this.ease('cloth', s.blind ? 1 : 0, dt * 2.2)) {
      const t = this.at.get('cloth')!; this.cloth.visible = t > 0.02;
      if (this.cloth.visible) { this.cloth.geometry.dispose(); this.cloth.geometry = blindGeometry(this.plan, t); }
    }
    const lamp = s.light && !asleep ? 1.5 : 1;
    for (const m of asleep ? [this.materials.knobs, this.materials.faces] : [this.materials.knobs, this.materials.faces, sl18().material.trim, this.hand.material!]) // which is the walls of the cab in use
      m.color.setRGB(lamp, lamp * (s.light ? 0.97 : 1), lamp * (s.light ? 0.91 : 1));
    if (this.plan.bright) for (const m of [this.materials.knobs, this.materials.faces]) m.color.multiplyScalar(this.plan.bright);
    // A bulb behind each scale: in daylight they are as bright as the day, at night as the dimmer has it.
    const bright = [1, 0.75, 0.5, 0.3][s.dim]; this.materials.live.color.setScalar(day * (1 - dark.value) + 0.62 * bright * dark.value); this.materials.slow.color.setScalar(bright * (1 - 0.5 * dark.value));

    const key = [Math.round(tram.kmh * 2), Math.round(tram.s / 100), Math.round(tram.effort * 8), tram.notch, tram.emergency, tram.farebrems, tram.holding, shown.limit].join('|');
    if (key !== this.liveKey) { this.liveKey = key; paintGauges(this.live.c, this.plan, tram, shown.limit); this.live.texture.needsUpdate = true; }
    const own = this.plan.screen, slow = own ? own.key(tram, shown) : radioKey(shown);
    if (slow !== this.slowKey) { this.slowKey = slow; if (own) own.paint(this.slow.c, tram, shown, this.plan); else paintRadio(this.slow.c, shown, this.plan.added?.picture); this.slow.texture.needsUpdate = true; }
    if (this.plan.number && shown.fleet && shown.fleet !== this.fleet) { this.fleet = shown.fleet; this.plan.number(this.page.c, shown.fleet, this.plan); this.page.texture.needsUpdate = true; }
  }

  protected ease(id: string, goal: number, by: number): boolean {
    const now = this.at.get(id);
    if (now === goal) return false;
    this.at.set(id, now === undefined || Math.abs(goal - now) < 0.004 ? goal : now + (goal - now) * Math.min(1, by));
    return true;
  }
  protected shine(rig: { colour(id: string, k: number): void }, id: string, k: number): void { if (this.bright.get(id) !== k) { this.bright.set(id, k); rig.colour(id, k); } }
}
const move = new THREE.Matrix4(), tilt = new THREE.Matrix4(), frame = new THREE.Matrix4();
