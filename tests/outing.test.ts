import { describe, expect, it } from 'vitest';
import { contrast, skyOf } from '../src/departure';
import * as THREE from 'three';
import { LIFT } from '../src/showroom';
import { along, CLEAR, clearOf, cloud, DUSK, Outing, palette, passed, ROAD, SPAN, thick, type Ride } from '../src/outing';
import { lightOf } from '../src/studio';
import { TIMES, WEATHER } from '../src/choice';

const RIDES: Ride[] = ['tram', 'metro', 'van'];

describe('the landscape of free roam on the start menu', () => {
  it('leaves the words at the top of the page to be read, whatever the time and the weather', () => {
    for (const [time] of TIMES) for (const [weather] of WEATHER) {
      const p = palette(time, weather, skyOf(time, weather), lightOf(time, weather).snow);
      if (weather === 'snow') { for (const name of ['near', 'far', 'cap'] as const) expect(contrast(p[name], skyOf(time, weather)), `${name}, ${time}: snow, not grass`).toBeGreaterThan(1.2); continue; } // white, and kept below the words: Outing.place
      for (const name of ['spruce', 'birch', 'near', 'far'] as const) expect(contrast(p[name], '#ffffff'), `${name}, ${time} ${weather}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('is overcast in rain and snow, with clouds that the words can be read on', () => {
    for (const [time] of TIMES) for (const weather of ['rain', 'snow'] as const) {
      const sky = skyOf(time, weather), [r, g, b] = [1, 3, 5].map((i) => parseInt(sky.slice(i, i + 2), 16));
      expect(contrast(cloud(sky), '#ffffff'), `${time} ${weather}`).toBeGreaterThanOrEqual(4.5); if (time === 'day') expect(Math.max(r, g, b) - Math.min(r, g, b), `${weather}: grey`).toBeLessThan(30);
    }
  });
  it('has a sunset that the words can be read on, warm at the horizon and blue above', () => {
    for (const [up, color] of DUSK) expect(contrast(color, '#ffffff'), `${color} at ${up}`).toBeGreaterThanOrEqual(4.5);
    const blue = (c: string) => parseInt(c.slice(5), 16) - parseInt(c.slice(1, 3), 16), all = [...DUSK.map(([, c]) => c), skyOf('evening', 'clear')].map(blue);
    expect(all[0]).toBeLessThan(-80); expect(all.at(-1)).toBeGreaterThan(60); expect(all).toEqual([...all].sort((a, b) => a - b));
  });
  it('keeps the sky where it is behind the hills while the camera is lifted', () => {
    const it = new Outing(), at = (tilt: number, off = 60) => new THREE.Vector3(0.77 * Math.cos(tilt) * off, 2 + Math.sin(tilt) * off, -0.64 * Math.cos(tilt) * off), kerb = at(0.05); it.lay('tram'); it.go(true); it.tick(9, false);
    const all: THREE.Mesh[] = []; it.group.traverse((o) => { if (o instanceof THREE.Mesh && [-21, -23].includes(o.renderOrder)) all.push(o); }); expect(all.length).toBe(2);
    for (let tilt = 0.05; tilt <= LIFT + 0.01; tilt += 0.03) {
      const eye = at(tilt); it.place(0.06, 0, 0.05, 0.03, kerb, eye, 34); it.group.updateMatrixWorld(true);
      for (const sky of all) {
        expect(sky.position.y).toBe(kerb.y); const { min, max } = new THREE.Box3().setFromObject(sky), far = 340; expect(max.y).toBeGreaterThan(eye.y + 0.06 * far);
        // Its lower edge is under the line from the eye over the lowest hill there can be, on the far side of it.
        const crest = ((kerb.y + 0.06 * (225 + 60)) * (15 - 4.2 * 1.95)) / (15 + 4.2 * 1.95); expect(min.y, `at ${tilt}`).toBeLessThan(eye.y + ((crest - eye.y) * far) / (225 - 60));
      }
    }
  });
  it('has smooth clouds, not puffs, that fit on to themselves at the sides', () => {
    let most = 0, low = 1, high = 0;
    for (let y = 0; y < 128; y += 3) { expect(thick(1, y / 128)).toBeCloseTo(thick(0, y / 128), 6); for (let x = 0; x < 512; x += 3) { const d = thick(x / 512, y / 128); low = Math.min(low, d); high = Math.max(high, d); most = Math.max(most, Math.abs(thick((x + 1) / 512, y / 128) - d)); } }
    expect(most).toBeLessThan(0.04); expect(low).toBeLessThan(0.36); expect(high).toBeGreaterThan(0.62);
  });
  it('is white under snow, and only then', () => {
    for (const [time] of TIMES) { const snow = lightOf(time, 'snow').snow, of = (w: 'clear' | 'snow') => palette(time, w, skyOf(time, w), snow).land; expect(of('snow')).toBe(snow); expect(of('clear')).not.toBe(snow); }
  });
  it.each(RIDES)('has nothing tall in the way, for the %s', (ride) => {
    const all = along(ride); expect(all.length).toBeGreaterThan(300);
    for (const { x, z, kind } of all) {
      expect(Math.abs(z)).toBeLessThanOrEqual(SPAN / 2);
      if (kind === 'spruce' || kind === 'birch' || kind === 'cabin') expect(Math.abs(x)).toBeGreaterThanOrEqual(CLEAR[ride]);
      if (ride === 'van' && (kind === 'tuft' || kind === 'post')) expect(x < ROAD[0] || x > ROAD[1], `${kind} at ${x}`).toBe(true);
    }
  });
  it('hides the trees between the vehicle and the eye, and shows them again to an eye that sees over them', () => {
    const eye = (tilt: number, off = 60) => ({ x: 0.77 * Math.cos(tilt) * off, y: 2 + Math.sin(tilt) * off, z: -0.64 * Math.cos(tilt) * off });
    expect(clearOf(14, -8, 6, eye(0.05), 34)).toBeLessThan(0.01); expect(clearOf(14, -8, 6, eye(0.25), 34)).toBeLessThan(0.01);
    expect(clearOf(14, -8, 6, eye(1.1), 34)).toBe(1);
    for (const tilt of [0.05, 0.5, 1.1]) expect(clearOf(-14, 8, 6, eye(tilt), 34)).toBe(1); // behind the vehicle
    expect(clearOf(40, -33, 6, eye(0.05), 34)).toBe(0); // right before the eye
    // Whatever stands is under the line from the eye to every place along the track that the vehicle is on.
    for (let tilt = 0.05; tilt <= 1.1; tilt += 0.05) for (let x = 11; x < 60; x += 3) for (let z = -60; z < 60; z += 4) {
      const e = eye(tilt), share = x / e.x; if (share >= 0.98) continue;
      const shown = 6 * clearOf(x, z, 6, e, 34); if (Math.abs(e.z + (z - e.z) / (1 - share)) < 17) expect(shown, `${x}, ${z} at ${tilt}`).toBeLessThanOrEqual(share * e.y + 1e-6);
    }
  });
  it('has masts for the trams alone, and posts along the road alone', () => {
    const has = (kind: string) => RIDES.filter((r) => along(r).some((t) => t.kind === kind));
    expect(has('pole')).toEqual(['tram']); expect(has('post')).toEqual(['van']);
  });
  it('goes past from the nose to the tail, and comes again', () => {
    expect(passed(10, 5)).toBeCloseTo(15); // the nose is at -z
    for (const z of [-150, 0, 149]) for (const gone of [0, 3, 1e3, 1e5]) { const at = passed(z, gone); expect(Math.abs(at)).toBeLessThanOrEqual(SPAN / 2); expect(passed(z, gone + SPAN)).toBeCloseTo(at, 4); }
  });
  it('has the van on the right side of the road', () => { const middle = (ROAD[0] + ROAD[1]) / 2; expect(middle).toBeLessThan(-1); });
});
