import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { SHOULDER } from '../src/hands/meet-button';
import { REACH } from '../src/hands/press';
import { faultsOf } from '../src/sim/faults';
import { Tram } from '../src/sim/tram';
import type { Pose, RailView } from '../src/sim/types';
import type { Shown } from '../src/vehicle/cab/screens';
import { KINDS } from '../src/vehicle/kinds';
import { spot } from '../src/vehicle/old/desk';
import { ABOVE, ALARMS, FUSES, ITEMS, litBy, TOLD, TURNS, type Switched } from '../src/vehicle/sl95/above';
import { Sl95Desk } from '../src/vehicle/sl95/controls';
import { DESK } from '../src/vehicle/sl95/desk';

const SL95_DRIVE = KINDS.sl95.drive;
const flat: RailView = { pose: (s: number): Pose => ({ x: 0, y: 0, z: -s, dx: 0, dz: -1 }), height: () => 0, grade: () => 0, curvature: () => 0, limit: () => 99, limitOver: () => 99, nextLimit: () => undefined, end: 1e9 };
const at = (id: string) => { const k = ITEMS.find((i) => i.id === id)!; return new THREE.Vector3().setFromMatrixPosition(spot(DESK.faces[k.face], k.u, k.v)); };
const rising = (v: number[]) => v.every((q, i) => !i || q > v[i - 1]);

describe('the panels over the driver of the SL95', () => {
  it("have the fault panel's lamps in the places the manual gives them", () => {
    const rows = [0, 1, 2, 3].map((r) => TOLD.filter((t) => t.row === r).sort((a, b) => a.group - b.group || a.col - b.col).map((t) => t.says.join(' ')));
    expect(rows).toEqual([
      ['BREMSER LØSER IKKE BOGGI 1', 'MOTOR OVERV. 3', 'MOTOR OVERV. 4', 'BREMSEFEIL 1', '600 V', '750 V'],
      ['BREMSER LØSER IKKE BOGGI 2', 'MOTOR OVERV. 1', 'MOTOR OVERV. 2', 'BREMS 2', 'NØDBRE SLØYFE', 'SKINNE BREMS 1 - 2', 'SKINNE BREMS 3 - 4'],
      ['BREMSER LØSER IKKE BOGGI 3', 'ELEKTR 1', 'ELEKTR 2', 'OMFOR 1', 'OMFOR 2', 'SAND VARME', 'FOT VARME'],
      ['BREMSER LØSER IKKE BOGGI 4', 'AUTOM 1+2', 'AUTOM 3+4', 'LUFTFJ DEFEKT', 'EL BREMS FEIL', 'SPEIL VARME', 'RUTE VARME'],
    ]);
    expect(rising(['fBogie1', 'fMotor3', 'fMotor4', 'fBrake1', 'fLow', 'fHigh'].map((id) => at(id).x))).toBe(true);
    expect(rising(['fBogie4', 'fBogie3', 'fBogie2', 'fBogie1'].map((id) => at(id).y))).toBe(true);
    expect(at('sandV1').x).toBeLessThan(at('fBogie1').x);
  });
  it('are to the right over the windscreen, on the wall behind and over the window to the left', () => {
    expect(at('fHigh').x).toBeGreaterThan(0.3); expect(at('fHigh').z).toBeLessThan(-0.7);
    for (const { id } of FUSES) { expect(at(`fuse:${id}`).x, id).toBeLessThan(-0.35); expect(at(`fuse:${id}`).z, id).toBeGreaterThan(0.6); }
    // Seen by one who has turned round, the first breaker is to the left, and the sealed switches are over them.
    expect(rising(FUSES.map(({ id }) => -at(`fuse:${id}`).x))).toBe(true); expect(at('turn:loop').y).toBeGreaterThan(at('fuse:conv1').y);
    expect(rising(['startTest', 'battery', 'arm', 'automat'].map((id) => -at(id).z).reverse())).toBe(true);
  });
  it('hide nothing of what one sees through the windscreen', () => {
    const eye = 2.2, top = 2.72, pane = 0.96; // the pane's upper edge, seen from the seat
    for (const f of [ABOVE.fault, ABOVE.sand, ABOVE.front]) for (const a of [-0.5, 0.5]) {
      const p = new THREE.Vector3(a * f.w, -f.h / 2, 0).applyMatrix4(f.m); expect((p.y - eye) / -p.z, `${p.toArray().map((v) => v.toFixed(3))}`).toBeGreaterThan((top - eye) / pane);
    }
  });

  it('are reached without the arm going through the seat or the head', () => {
    // The seat's back and its headrest (old/shell.ts), and the head, each a little larger for the thickness of an arm. The arm comes from the shoulder
    // of whoever looks there (hands/meet-button.ts), and one can turn 2 radians round.
    const wide = 0.05, box = (x: number, y: number, z: number, w: number, h: number, d: number) => new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x, y, z), new THREE.Vector3(w + 2 * wide, h + 2 * wide, d + 2 * wide));
    const solid = [box(0.02, 1.78, 0.47, 0.48, 0.6, 0.12), box(0.02, 1.76, 0.53, 0.52, 0.5, 0.06), box(0.02, 2.19, 0.54, 0.27, 0.18, 0.1), box(0, 2.22, 0.09, 0.16, 0.24, 0.18)], eye = new THREE.Vector3(0, 2.2, 0), ray = new THREE.Ray(), hit = new THREE.Vector3();
    let ways = 0;
    for (const k of ITEMS) for (const a of [-0.6, -0.3, 0, 0.3, 0.6]) for (const pitch of [0.1, 0.35, 0.6]) {
      const to = at(k.id), d = to.clone().sub(eye), yaw = Math.atan2(-d.x, -d.z) + a; if (Math.abs(yaw) > 2) continue;
      const from = new THREE.Vector3(SHOULDER.x, SHOULDER.y, SHOULDER.z).applyEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')).add(eye), long = from.distanceTo(to); ways++;
      expect(d.length(), k.id).toBeLessThan(REACH); ray.set(from, to.clone().sub(from).normalize());
      for (const [i, s] of solid.entries()) if (!s.containsPoint(from) && ray.intersectBox(s, hit)) expect(hit.distanceTo(from), `${k.id} goes through ${['the back of the seat', 'the back of the seat', 'the headrest', 'the head'][i]}, looking ${yaw.toFixed(2)}, ${pitch}`).toBeGreaterThan(long);
    }
    expect(ways).toBeGreaterThan(ITEMS.length * 5);
  });

  const all: Switched = { fuse: () => true, turned: () => false, warm: { foot: false, mirrors: false, panes: false }, frost: false };
  const lit = (t: Tram, more: Partial<Switched> = {}) => Object.entries(litBy(faultsOf(t), { ...all, ...more })).filter(([, on]) => on).map(([id]) => id).sort();
  it('are dark but for the voltage while nothing is the matter', () => {
    const t = new Tram(flat, 'clear', SL95_DRIVE); expect(lit(t)).toEqual(['fHigh']);
    t.breakers(true); expect(lit(t)).toEqual(['fAuto1', 'fAuto2', 'fHigh']); t.breakers(false);
    t.shaken = true; expect(lit(t)).toContain('fMotor1'); t.breakers(true); t.breakers(false); expect(lit(t)).toEqual(['fHigh']);
    t.armUp = false; expect(lit(t)).toEqual(['fAuto1', 'fAuto2', 'fConv1', 'fConv2', 'fHigh']);
  });
  it('tell of breakers and switches that are out', () => {
    const t = new Tram(flat, 'clear', SL95_DRIVE), out = (id: string) => lit(t, { fuse: (f) => f !== id }).filter((l) => l !== 'fHigh');
    expect(out('conv1')).toEqual(['fConv1']); expect(out('conv2')).toEqual(['fConv2']); expect(out('track1')).toEqual(['fTrack1']); expect(out('track2')).toEqual(['fTrack2']); expect(out('brakes')).toEqual(['fBrake1']); expect(out('atp')).toEqual(['atpOut']); expect(out('radio')).toEqual([]);
    expect(lit(t, { turned: (s) => s === 'volts' })).toEqual(['fLow']);
    for (const id of ['fLow', 'fHigh', 'fSandHeat', 'fFootHeat', 'fMirrorHeat', 'fPaneHeat']) expect(ALARMS).not.toContain(id);
  });

  describe('when they are used', () => {
    beforeAll(() => {
      const pen: object = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true });
      vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen, width: 1, height: 1 }) });
    });
    afterAll(() => vi.unstubAllGlobals());
    /** The desk's own answers, which only it and those built on it can ask for. */
    class Told extends Sl95Desk { on(t: Tram) { return this.lamps(t, {} as Shown); } angles(t: Tram) { return this.turned(t); } click(a: string) { this.press(a, true); this.press(a, false); } }
    const desk = () => new Told(DESK, new THREE.MeshBasicMaterial());
    it('every breaker goes out and in, and every switch turns and turns back', () => {
      const d = desk(), t = new Tram(flat, 'clear', SL95_DRIVE);
      for (const f of FUSES) { const was = d.on(t)[`fuse:${f.id}`]; expect(was, f.id).toBe('out' in f); d.click(`cab:fuse:${f.id}`); expect(d.on(t)[`fuse:${f.id}`], f.id).toBe(!was); d.click(`cab:fuse:${f.id}`); expect(d.on(t)[`fuse:${f.id}`], f.id).toBe(was); }
      for (const [id, { rest, to }] of Object.entries(TURNS)) { expect(d.angles(t)[`turn:${id}`], id).toBe(rest); d.click(`cab:turn:${id}`); expect(d.angles(t)[`turn:${id}`], id).toBe(to); d.click(`cab:turn:${id}`); expect(d.angles(t)[`turn:${id}`], id).toBe(rest); }
      for (const k of ITEMS) if (k.kind === 'switch') expect(d.angles(t)[k.id], k.id).toBeTypeOf('number');
    });
    it('a breaker puts out what it feeds, and 3F27 lights its lamp on the desk', () => {
      const d = desk(), t = new Tram(flat, 'clear', SL95_DRIVE), was = d.beam; d.click('cab:fuse:heads'); expect(d.beam).toBe(0); d.click('cab:fuse:heads'); expect(d.beam).toBe(was);
      expect(d.on(t).doorSignal).toBe(false); d.click('cab:fuse:doorSignal'); expect(d.on(t).doorSignal).toBe(true);
    });
    it('the warning lamp stays lit once it is seen, and flashes again for something new', () => {
      const d = desk(), t = new Tram(flat, 'clear', SL95_DRIVE), warned = () => { const seen = new Set<boolean>(); for (let i = 0; i < 20; i++) { d.tick(0.05); seen.add(d.on(t).warn); } return seen.size > 1 ? 'flashes' : seen.has(true) ? 'lit' : 'dark'; };
      expect(warned()).toBe('dark'); t.breakers(true); expect(warned()).toBe('flashes'); d.click('cab:warn'); expect(warned()).toBe('lit');
      d.click('cab:fuse:conv1'); expect(warned()).toBe('flashes'); d.click('cab:fuse:conv1'); t.breakers(false); expect(warned()).toBe('dark');
    });
    it('the test flashes all the indicators until it is pressed again', () => {
      const d = desk(), now = () => { const seen = new Set<unknown>(); for (let i = 0; i < 40; i++) { d.tick(0.05); seen.add(Number(d.turning)); } return [...seen].sort(); };
      expect(now()).toEqual([0]); d.click('cab:startTest'); expect(now()).toEqual([0, 2]); d.click('cab:startTest'); expect(now()).toEqual([0]);
    });
  });
});
