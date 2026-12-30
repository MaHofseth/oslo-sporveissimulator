import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** The keys live in main.ts, which cannot run without a page: so what is written there is read instead. */
const main = readFileSync('src/main.ts', 'utf8'), page = readFileSync('index.html', 'utf8');
const block = (name: string): string => { const i = main.search(new RegExp(`const ${name}: .+ = \\{`)), end = main.slice(i).search(/\n  \};|\};\n/); return main.slice(i, i + end); };
const codes = (name: string): string[] => [...block(name).matchAll(/(?:^|[\s{,])((?:Key|Digit)\w+|Space|Escape|Tab): /g)].map((m) => m[1]);
const held = new RegExp(main.match(/DRIVE = \/(.+?)\/;/)![1]);

describe('the keys while riding', () => {
  const ride = [...codes('handKeys'), ...codes('rideKeys')];
  it('have one use each, and none is also held to steer, pedal or brake', () => {
    expect(codes('rideKeys').length).toBeGreaterThan(8);
    expect(new Set(ride).size).toBe(ride.length);
    expect(ride.filter((k) => held.test(k))).toEqual([]);
    expect(ride).not.toContain('ShiftLeft');
  });
  it('get off, ring and wave, as elsewhere', () => { for (const k of ['KeyE', 'KeyB', 'KeyC', 'KeyQ', 'KeyU', 'KeyY', 'KeyG', 'Escape']) expect(ride).toContain(k); });
  it('are what the buttons on the screen stand for', () => {
    const nav = page.slice(page.indexOf('id="ride-buttons"'), page.indexOf('</nav>', page.indexOf('id="ride-buttons"')));
    const taps = [...nav.matchAll(/data-key="(\w+)"/g)].map((m) => m[1]), holds = [...nav.matchAll(/data-hold="(\w+)"/g)].map((m) => m[1]);
    expect(taps.length).toBeGreaterThan(4);
    expect(taps.filter((k) => !ride.includes(k))).toEqual([]);
    expect(holds.sort()).toEqual(['KeyA', 'KeyD', 'KeyS', 'KeyW', 'Space']);
    expect(holds.every((k) => held.test(k))).toBe(true);
  });
});

/** What E does on foot comes from `offer`, and that from these. */
const body = (name: string): string => { const i = main.indexOf(`function ${name}(`); return main.slice(i, i + main.slice(i).search(/\n  \}/)); };
describe('E and V by a tram', () => {
  it('has V alone for the driver’s seat, in and out, on the rails and off them', () => {
    for (const name of ['keys', 'looseKeys', 'passKeys']) { expect(codes(name), name).toContain('KeyV'); expect(codes(name), name).not.toContain('KeyE'); }
    expect(block('footKeys')).toMatch(/KeyV: .+ else sit\(\); \}/);
    expect(body('sit')).toContain('!bySeat()) return;'); // from beside it, and from nowhere else
  });
  it('has E for doors and buttons only, and it puts nobody in a tram or in its seat', () => {
    const near = body('tramNear'), keysThere = [...near.matchAll(/key: '(\w+)'/g)].map((m) => m[1]);
    expect([...new Set(keysThere)].sort()).toEqual(['button', 'doors', 'gate']);
    for (const name of ['tramNear', 'vehicleNear', 'faced', 'offer']) expect(body(name), name).not.toMatch(/climb\(|sit\(\)|lift\.|use: sit/);
    expect(body('vehicleNear')).toContain('Get in the van');
  });
  it('keeps both for the van', () => { expect(codes('carKeys')).toEqual(expect.arrayContaining(['KeyE', 'KeyV'])); });
  it('shows the button for the seat only where there is one', () => {
    expect(page).toMatch(/data-key="KeyV" id="to-seat" hidden/); expect(page).not.toContain('Use, get in');
  });
});
