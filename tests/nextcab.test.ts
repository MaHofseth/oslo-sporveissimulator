import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { atOnce } from '../src/breath';
import { Network } from '../src/sim/network';
import { Service } from '../src/sim/service';
import { withMetro } from '../src/sim/metrolines';
import { Vehicle } from '../src/vehicle';
import { CabControls } from '../src/vehicle/cab';
import { hire } from '../src/vehicle/driver';
import { deskFor, deskSoon } from '../src/vehicle/desks';
import { KINDS, type Controls, type Kind } from '../src/vehicle/kinds';
import { NextCab } from '../src/vehicle/nextcab';

/** The real desk in the cabs of the tram that the player on foot is nearest to, and how it is made without stopping the picture. */
const network = new Network(withMetro(JSON.parse(readFileSync('public/map/network.json', 'utf8')))), ALL = Object.keys(KINDS) as Kind[];
beforeAll(() => { const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'canvas' ? { width: 8, height: 8 } : () => pen), set: () => true }); vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 8, height: 8 }) }); });
afterAll(() => vi.unstubAllGlobals());

const mirror = () => new THREE.MeshBasicMaterial();
const soon = (kind: Kind): Controls => { for (let n = 0; n < 5000; n++) { const desk = deskSoon(KINDS[kind], 0); if (desk) return desk; } throw new Error('never made'); };
const shapes = ({ shows: { same, screens, pictures } }: Controls) => [...same, ...screens, ...pictures].map(({ geometry: { attributes: a } }) => Object.keys(a).map((k) => [k, a[k].array]));
/** One that stands so many metres along a line, as the fleet's do. */
function stands(kind: Kind, on: number) {
  const s = new Service(network, { kind: 'line', line: kind === 'mx3000' ? '1' : '17', dir: 0 }, 'clear', () => 0.5, KINDS[kind].drive); s.tram.s += on; s.path.advance(s.tram.s);
  const vehicle = new Vehicle(s.path, KINDS[kind]); vehicle.update(s.tram, 50, false, 0.02); return { vehicle, tram: s.tram, limit: 50 };
}
const beside = ({ vehicle }: { vehicle: Vehicle }, m = 4, end = 0) => { const p = vehicle.lie.at(end)!; return { x: p.x + m * Math.cos(p.yaw), z: p.z - m * Math.sin(p.yaw) }; };
const desks = (v: Vehicle) => [v.lie[0], v.lie.at(-1)!].map((p) => { v.group.updateMatrixWorld(true); let n = 0; v.group.traverse((o) => { if (o.userData.flesh && o.visible && (o as THREE.Mesh).isMesh !== true && o.children[0]?.children.length === 6 && Math.hypot(o.getWorldPosition(new THREE.Vector3()).x - p.x, o.getWorldPosition(new THREE.Vector3()).z - p.z) < 0.5) n++; }); return n; });

describe('a desk made ahead', () => {
  it.each(ALL)('of the %s comes in many small pieces, and is the same as one made at once', (kind) => {
    let calls = 1; while (!deskSoon(KINDS[kind], 0)) calls++; expect(calls).toBeGreaterThan(25);
    const made = soon(kind), m = mirror(), whole = KINDS[kind].desk?.(m) ?? new CabControls(m); expect(soon(kind)).toBe(made); expect(shapes(made)).toEqual(shapes(whole));
    // Whoever needs one gets that, with the pictures of their own mirrors, and the next one has another.
    const mine = deskFor(KINDS[kind], m), other = mirror(); expect(mine).toBe(made); expect(mine.shows.pictures.map((o) => o.material)).toEqual(mine.shows.pictures.map(() => m)); expect(deskFor(KINDS[kind], other)).not.toBe(made);
  });
  it('is finished at once when it is needed half made', () => { expect(deskSoon(KINDS.sl95, 0)).toBeUndefined(); const m = mirror(), desk = deskFor(KINDS.sl95, m); expect(shapes(desk)).toEqual(shapes(KINDS.sl95.desk!(m))); expect(deskSoon(KINDS.sl95, 0)).toBeUndefined(); });
});

describe('a tram that comes to pick somebody up', () => {
  const inside = ({ vehicle }: { vehicle: Vehicle }) => { const all: unknown[] = []; vehicle.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry.attributes.position) all.push([o.visible, m.geometry.attributes.position.count, Object.keys(m.geometry.attributes).sort()]); }); return all; };
  /** The body and the hand of whoever sits at its desks, which one made at once gets when they first move. */
  const manned = ({ vehicle }: { vehicle: Vehicle }) => { const { driver, shunt } = vehicle as unknown as { driver: { controls: Controls }; shunt?: Controls }; for (const o of [driver.controls, shunt]) if (o?.hand) atOnce(o.hand.soon()); };
  it.each(ALL)('%s: its cab and its inside come in small pieces, and it is as if they had come at once', (kind) => {
    const a = stands(kind, 300), b = stands(kind, 300), steps = a.vehicle.readySoon(); let calls = 0;
    for (; calls < 60; calls++) expect(steps.next().done).toBeFalsy(); // half way another one of its kind is wanted at once
    b.vehicle.furnish(true); expect(b.vehicle.fitted).toBe(true); manned(b); while (!steps.next().done) calls++;
    expect(a.vehicle.fitted).toBe(true); expect(inside(a)).toEqual(inside(b));
  });
  it.each(ALL)('%s: whoever gets on before all is made has it at once, and once only', (kind) => {
    const a = stands(kind, 300), b = stands(kind, 300), steps = a.vehicle.readySoon(); for (let i = 0; i < 20; i++) steps.next();
    a.vehicle.furnish(true); b.vehicle.furnish(true); const had = inside(a); expect(had).toEqual(inside(b)); while (!steps.next().done); manned(b); const all = inside(a); expect(all).toEqual(inside(b)); manned(a); a.vehicle.furnish(true); expect(inside(a)).toEqual(all);
  });
  it.each(ALL)('%s: the body and the hand of whoever sits down there are made ahead, but not for a cab that is only looked at', (kind) => {
    type Hand = { seated?: unknown; holding?: unknown }; const t = stands(kind, 300), desk = soon(kind), made = () => { const { seated, holding } = desk.hand as unknown as Hand; return [!!seated, !!holding]; };
    t.vehicle.paint(desk, t.tram, 50); expect(made()).toEqual([false, false]);
    const steps = t.vehicle.readySoon(); while (!steps.next().done); expect(desk.group.parent).toBe(t.vehicle.cab); expect(made()).toEqual([true, true]);
  });
  it('does not lose what is made of it to the nearest other tram, of another kind', () => {
    const count = (also?: Kind) => { let n = 1; while (!deskSoon(KINDS.sl95, 0)) { n++; if (also) deskSoon(KINDS[also], 0); } deskFor(KINDS.sl95, mirror()); return n; };
    deskFor(KINDS.sl95, mirror()); const alone = count(); expect(count('sl79')).toBe(alone);
  });
});

describe('the cabs of the nearest tram', () => {
  it.each(ALL)('of the %s have it once the player on foot is near, and only for that long', (kind) => {
    const t = stands(kind, 300), next = new NextCab(), go = (who?: { x: number; z: number }, n = 1) => { for (let i = 0; i < n; i++) next.update(who, [t]); }; soon(kind);
    expect(desks(t.vehicle)).toEqual([0, 0]); go(undefined, 5); go(beside(t, 60), 5); expect(next.shown).toBeUndefined(); // not from inside a tram, nor from so far away
    go(beside(t), 5); expect(next.shown).toBe(t.vehicle); expect(desks(t.vehicle)).toEqual(KINDS[kind].plan.oneWay ? [1, 0] : [1, 1]); expect(t.vehicle.fitted).toBe(false);
    go(beside(t, 45)); expect(next.shown).toBe(t.vehicle); go(beside(t, 60)); expect(next.shown).toBeUndefined(); expect(desks(t.vehicle)).toEqual([0, 0]);
    go(beside(t, 4, -1), 5); expect(next.shown).toBe(t.vehicle); go(undefined); expect(next.shown).toBeUndefined();
  });
  it('are those of one tram at a time, and one that is as near as makes no difference does not get them', () => {
    const a = stands('sl18', 300), b = stands('sl95', 420), next = new NextCab(), go = (who: { x: number; z: number }) => { for (let i = 0; i < 2000; i++) next.update(who, [a, b]); };
    go(beside(a)); expect([next.shown === a.vehicle, desks(b.vehicle)]).toEqual([true, [0, 0]]); go(beside(b)); expect([next.shown === b.vehicle, desks(a.vehicle)]).toEqual([true, [0, 0]]);
  });
  it('take the place of the plain desk that comes with the driver, who is otherwise the same, and only while they are there', () => {
    hire(); const t = stands('sl95', 300), next = new NextCab(), { pilot } = t.vehicle; pilot.relieve(0);
    const seen = () => { pilot.update(0.02, 0, true); return (pilot as unknown as { mesh: THREE.SkinnedMesh }).mesh.geometry; };
    const whole = seen(), [from, to] = whole.userData.desk as [number, number]; expect(to - from).toBe(11 * 6);
    for (let n = 0; n < 5000 && !next.shown; n++) next.update(beside(t), [t]); expect(next.shown).toBe(t.vehicle);
    const bare = seen(), index = (g: THREE.BufferGeometry) => Array.from(g.index!.array); expect(bare.attributes.position).toBe(whole.attributes.position);
    expect(index(bare)).toEqual([...index(whole).slice(0, from), ...index(whole).slice(to)]);
    next.update(undefined, [t]); expect(seen()).toBe(whole);
    // One of its own does it too, as long as it is near enough to be seen.
    t.vehicle.furnish(true); const { controls } = (t.vehicle as unknown as { driver: { controls: Controls } }).driver;
    controls.group.visible = true; expect(seen()).toBe(bare); controls.group.visible = false; expect(seen()).toBe(whole);
  });
  it('are given up for the desk of its own when the player is let on, which is that very one', () => {
    const t = stands('sl95', 300), next = new NextCab(), desk = soon('sl95'); for (let i = 0; i < 5; i++) next.update(beside(t), [t]); expect(next.shown).toBe(t.vehicle);
    t.vehicle.fitOut(); expect(t.vehicle.fitted).toBe(true); expect(desk.group.parent).toBe(t.vehicle.cab); next.update(beside(t), [t]); expect(next.shown).toBeUndefined();
  });
});
