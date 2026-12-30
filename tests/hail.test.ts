import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { NetworkData } from '../src/map';
import { MX3000, SL79, SL95 } from '../src/sim/drives';
import { autopilot, braking } from '../src/sim/autopilot';
import { clash, Fleet, shapeOf, type Runner, type Timetable } from '../src/sim/fleet';
import { hailed } from '../src/sim/hail';
import { withMetro } from '../src/sim/metrolines';
import { Network } from '../src/sim/network';
import { Service, STOP_MARGIN } from '../src/sim/service';
import { TRAM, type Drive } from '../src/sim/tram';
import { opens, SL18 } from '../src/vehicle/plan';
import { MX3000 as MX3000_PLAN } from '../src/vehicle/mx3000/plan';
import { SL79 as SL79_PLAN } from '../src/vehicle/sl79/plan';
import { SL95 as SL95_PLAN } from '../src/vehicle/sl95/plan';

describe.skipIf(!existsSync('public/map/timetable.json'))('a tram that is waved at', () => {
  const net: NetworkData = withMetro(JSON.parse(readFileSync('public/map/network.json', 'utf8'))), table: Timetable = JSON.parse(readFileSync('public/map/timetable.json', 'utf8'));
  const network = new Network(net), seeded = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const { doors } = SL18, on = (id: string, type: Drive = TRAM, dir: 0 | 1 = 0) => new Service(network, { kind: 'line', line: id, dir }, 'clear', () => 0.5, type);
  /** On its line, with its front there, rolling at `v`. */
  const put = (s: Service, at: number, v = 0) => { s.next = Math.max(0, s.route.findIndex((r) => r.s > at - 2)); s.relocate(s.path.laidOut[0], at, s.path.laidOut); s.tram.v = v; return s; };
  /** Beside the track, `ahead` of the front and `right` of the middle. */
  const beside = ({ path, tram }: Service, ahead: number, right: number) => { const p = path.pose(tram.s + ahead); return { x: p.x - p.dz * right, y: p.y, z: p.z + p.dx * right }; };
  const track = (s: Service, at: number) => network.edge(s.path.locate(at));
  /** Every place on some lines where the tram could be waved at, 60 m before the player, and what came of it. */
  const tries = function* (lines: readonly string[], v: number, by = 17): Generator<{ s: Service; at: number; h: ReturnType<typeof hailed> }> {
    for (const id of lines) { const s = on(id); for (let at = s.route[0].s + 80; at < s.path.end - 200; at += by) { put(s, at, v); yield { s, at, h: hailed(s, beside(s, 50, 3), doors) }; } }
  };

  it('stops only where it may stand: clear of points and other tracks, of tunnels, signals and the metro', () => {
    let stops = 0, places = 0, none = 0; const cell = (x: number, z: number) => `${Math.floor(x / 5)},${Math.floor(z / 5)}`, points = new Map<string, { i: number; x: number; y: number; z: number }[]>();
    net.edges.forEach((o, i) => { for (let k = 0; k < o.p.length; k += 2) { const c = cell(o.p[k], o.p[k + 1]); if (!points.has(c)) points.set(c, []); points.get(c)!.push({ i, x: o.p[k], y: o.y[k / 2], z: o.p[k + 1] }); } });
    for (const { s, h } of tries(['11', '12', '13', '17', '18', '19'], 6)) {
      if (!h) { none++; continue; } if (h.at === undefined) { stops++; continue; } places++;
      const own = new Set(s.path.edgesOn(h.at - 120, 260));
      for (let back = 0; back <= TRAM.length; back += 2) {
        const e = track(s, h.at - back), p = s.path.pose(h.at - back); expect(!!e.tunnel || !!e.third || !!e.depot).toBe(false);
        for (const dx of [-5, 0, 5]) for (const dz of [-5, 0, 5]) for (const o of points.get(cell(p.x + dx, p.z + dz)) ?? []) if (!own.has(o.i) && Math.hypot(o.x - p.x, o.z - p.z) < 2.5) expect(Math.abs(o.y - p.y)).toBeGreaterThan(3);
      }
      for (const g of s.path.signals) expect(g.s < h.at && g.s > h.at - TRAM.length - 20).toBe(false);
      expect(s.path.stops.some((a) => a.s > h.at! && a.s < h.at! + STOP_MARGIN - 15)).toBe(false); // it goes on to a stop that near
      expect(h.at - s.tram.s).toBeGreaterThan(36 / (2 * braking(s)));
    }
    expect(places).toBeGreaterThan(150); expect(stops).toBeGreaterThan(100); expect(none).toBeGreaterThan(20);
  }, 60_000);
  it('keeps off streets that cross the track', () => {
    const [free] = [...tries(['12'], 0, 40)].filter(({ h }) => h?.at !== undefined).map(({ s, at }) => ({ s, at })), { s, at } = free; put(s, at);
    const who = beside(s, 50, 3), first = hailed(s, who, doors)!, across = (d: number) => { const a = beside(s, first.at! - at - d, 9), b = beside(s, first.at! - at - d, -9); return { p: [a.x, a.z, b.x, b.z] }; };
    for (const d of [2, 15, 30]) { const lane = across(d), h = hailed(s, who, doors, Infinity, () => [lane]), c = first.at! - d; if (h) expect(h.at! < c - 0.5 || h.at! - TRAM.length > c + 0.5, `${h.at} at ${c}`).toBe(true); }
    const along = { p: [beside(s, 0, 1), beside(s, 90, 1)].flatMap((p) => [p.x, p.z]) }; expect(hailed(s, who, doors, Infinity, () => [along])?.at).toBe(first.at); // the street it lies in
    expect(hailed(s, who, doors, Infinity, () => [{ ...across(15), low: 1 as const }])?.at).toBe(first.at);
  });
  it('drives on, too fast or too late, before a red signal, behind another tram, or with nobody near the track', () => {
    const [{ s, at }] = [...tries(['12'], 0, 40)].filter(({ h }) => h?.at !== undefined).map(({ s, at }) => ({ s, at }));
    put(s, at, 18); expect(hailed(s, beside(s, 50, 3), doors)?.at).toBeUndefined();
    put(s, at, 8); expect(hailed(s, beside(s, -20, 3), doors)).toBeUndefined();
    put(s, at, 4); expect(hailed(s, beside(s, 50, 3), doors, 20)).toBeUndefined(); expect(hailed(s, beside(s, 50, 30), doors)).toBeUndefined();
    s.tram.emergency = true; expect(hailed(s, beside(s, 50, 3), doors)).toBeUndefined();
    let reds = 0;
    for (const id of ['11', '12', '17']) { const t = on(id); for (const g of t.path.signals) { put(t, g.s - 45, 3); if (t.nextSignal?.aspect === 'go') continue; const h = hailed(t, beside(t, 40, 3), doors); if (h?.at !== undefined) { reds++; expect(h.at).toBeLessThanOrEqual(g.s - 2); } } }
    expect(reds).toBeGreaterThan(0);
  });
  it('opens on the side of the player where it has doors there, and else on the other', () => {
    for (const [type, plan] of [[TRAM, SL18], [SL95, SL95_PLAN], [SL79, SL79_PLAN]] as const) for (const right of [3, -3]) {
      const s = on('12', type); let n = 0;
      for (let at = 300; at < 4000; at += 61) { put(s, at); const h = hailed(s, beside(s, -plan.doors[1].d, right), plan.doors); if (!h || h.at === undefined || s.atStop || track(s, at).tunnel) continue; n++; const own = plan.doors.some((d) => opens(d, right)); expect(h.side).toBe(s.path.stops.some((a) => Math.abs(a.s - at) <= 8) ? h.side : own ? Math.sign(right) : -Math.sign(right)); expect(opens(plan.doors[h.door], h.side)).toBe(true); }
      expect(n).toBeGreaterThan(5);
    }
  });
  it('is a metro train only at a station', () => {
    const s = on('3', MX3000), r = s.route[5]; put(s, r.s); expect(hailed(s, beside(s, -10, 3 * r.site.side), MX3000_PLAN.doors)).toMatchObject({ side: r.site.side });
    put(s, r.s + 200, 5); if (s.toStop > 100) expect(hailed(s, beside(s, 30, 3), MX3000_PLAN.doors)).toBeUndefined();
    put(s, r.s - 60, 5); expect(hailed(s, beside(s, 50, 3 * r.site.side), MX3000_PLAN.doors)).toMatchObject({ open: false, at: undefined });
  });

  /** A fleet round a roaming player who stands still somewhere quiet. */
  const town = () => {
    const fleet = new Fleet(network, table, seeded()), me = new Service(network, { kind: 'line', line: '12', dir: 0 }, 'clear', seeded()); me.timetable; fleet.begin({ day: 0, seconds: 15 * 3600 }, { line: '12', dir: 0 });
    const eye = { ...me.path.pose(me.tram.s) }, step = (n = 1, now = me) => { for (let i = 0; i < n; i++) fleet.step(0.1, now, eye); };
    step(50); return { fleet, me, eye, step };
  };
  /** Lets it go on until a moving one can stop for somebody 45 m ahead, away from any stop. */
  const waved = ({ fleet, step }: ReturnType<typeof town>, right = 3): { r: Runner; who: { x: number; y: number; z: number } } => {
    for (let i = 0; i < 6000; i++) { step(); for (const r of fleet.runners) if (!r.hail && r.service.tram.v > 5 && !r.leaving) { const who = beside(r.service, 45, right); if (fleet.hail(r, who, doors) && r.hail!.at !== undefined) return { r, who }; r.hail = undefined; } }
    throw new Error('Nobody could stop');
  };
  it('comes to a gentle stand by the player, opens, waits a while, shuts and goes on, with its trip as it was', () => {
    // As hard as it brakes for any stop, and no harder.
    const usual = on('12'); let ordinary = 0; for (let i = 0; i < 6000; i++) { autopilot(usual); usual.step(0.1); ordinary = Math.min(ordinary, usual.tram.a); }
    const t = town(), { r, who } = waved(t, 9), { service: s } = r, { tram } = s, { next } = s, aim = r.hail!.at!, back = r.hail!.back; let hardest = 0;
    for (let i = 0; i < 400 && !tram.doorsOpen; i++) { t.step(); hardest = Math.min(hardest, tram.a); }
    expect(tram.doorsOpen).toBe(true); expect(tram.v).toBe(0); expect(Math.abs(tram.s - aim)).toBeLessThan(1.5); expect(ordinary).toBeGreaterThan(-2); expect(hardest).toBeGreaterThan(ordinary - 0.02); expect(s.rough).toBe(0); expect(r.side).toBe(1); expect(s.next).toBe(next);
    const door = s.path.pose(tram.s - back); expect(Math.hypot(door.x - who.x, door.z - who.z)).toBeLessThan(14);
    const at = tram.s; let open = 0; while (tram.doorsOpen && open < 900) { t.step(); open++; expect(tram.s).toBe(at); }
    expect(open / 10).toBeGreaterThan(18); expect(open / 10).toBeLessThan(28);
    for (let i = 0; i < 100; i++) { const { s: was, doors: gap } = tram; t.step(); if (gap > 0) expect(tram.s).toBe(was); }
    expect(r.hail).toBeUndefined(); t.step(300); expect(t.fleet.runners).toContain(r); expect(tram.s).toBeGreaterThan(at + 20);
  });
  it('waits longer while they stand at the door, but not for ever', () => {
    const t = town(), { r } = waved(t), { tram, path } = r.service, who = r.hail!.who as { x: number; z: number }; let open = 0;
    for (let i = 0; i < 400 && !tram.doorsOpen; i++) t.step();
    const p = path.pose(tram.s - r.hail!.back); Object.assign(who, { x: p.x - p.dz * 2, z: p.z + p.dx * 2 });
    while (tram.doorsOpen && open < 900) { t.step(); open++; } expect(open / 10).toBeGreaterThan(40); expect(open / 10).toBeLessThan(60);
  });
  it('never makes trams run into each other or stand for good, however often somebody waves', () => {
    const t = town(), still = new Map<Runner, number>(); let n = 0, worst = 0;
    for (let i = 0; i < 9000; i++) {
      t.step(); if (i % 150 === 0) for (const r of t.fleet.runners) if (!r.hail && t.fleet.hail(r, beside(r.service, 30, i % 300 ? 3 : -3), doors)) { n++; break; }
      const { runners } = t.fleet; for (const r of runners) { const w = r.service.tram.v || r.service.tram.doorsOpen || r.over ? 0 : (still.get(r) ?? 0) + 0.1; still.set(r, w); worst = Math.max(worst, w); }
      if (i % 10 === 0) runners.forEach((a, k) => runners.forEach((b, m) => { if (m > k) expect(clash(shapeOf(a.service), shapeOf(b.service), 1.2), `${a.trip.key} and ${b.trip.key}`).toBe(false); }));
    }
    expect(n).toBeGreaterThan(20); expect(worst).toBeLessThan(200);
  }, 60_000);

  it('changes places with the player’s own: none is lost, none doubled, and both trips go on', () => {
    const t = town(), { r } = waved(t), { fleet, me } = t, theirs = r.service, trip = r.trip.key; for (let i = 0; i < 400 && !theirs.tram.doorsOpen; i++) t.step();
    const all = () => [me, ...fleet.runners.map((o) => o.service)], before = new Set(all()), many = fleet.runners.length, spots = new Map(all().map((s) => [s, s.tram.s])), mine = fleet.runner(me);
    expect(mine.trip.key).toMatch(/^12\/0\//);
    fleet.trade(mine, r); expect(fleet.runners).toHaveLength(many); expect(fleet.runners).not.toContain(r); expect(new Set([theirs, ...fleet.runners.map((o) => o.service)])).toEqual(before);
    for (const [s, at] of spots) expect(s.tram.s).toBe(at);
    // On board, the player's own stands as it was left, however long, and nobody else is sent out on either trip.
    const at = me.tram.s, keys = () => fleet.runners.map((o) => o.trip.key); for (let i = 0; i < 300; i++) { autopilot(theirs, fleet.guide(r, 0.1)); theirs.step(0.1); t.step(1, theirs); }
    expect(me.tram.s).toBe(at); expect(keys().filter((k) => k === mine.trip.key)).toHaveLength(1); expect(keys()).not.toContain(trip);
    // Off again: as before.
    fleet.trade(r, mine); r.parked = false; expect(fleet.runners).toContain(r); expect(fleet.runners).not.toContain(mine); t.step(20); expect(keys()).not.toContain(mine.trip.key);
    // On again, and into the seat: the player's own goes on by itself on its line, from stop to stop.
    fleet.trade(mine, r); fleet.release(mine); const { next } = me; for (let i = 0; i < 3000; i++) { autopilot(theirs, fleet.guide(r, 0.1)); theirs.step(0.1); t.step(1, theirs); }
    expect(new Set(keys()).size).toBe(keys().length); expect(keys()).not.toContain(trip); expect(me.next).toBeGreaterThan(next); expect(me.mode.kind).toBe('line'); expect(theirs.mode).toMatchObject({ kind: 'line' });
  }, 60_000);
  it('has a timetable for whoever takes it over, as late as it was', () => {
    const t = town(), { r } = waved(t), { service: s, trip } = r, times = (s.timetable = t.fleet.times(r)); expect(times).toHaveLength(s.route.length);
    times.forEach((x, i) => { if (i) expect(x).toBeGreaterThanOrEqual(times[i - 1]); });
    const k = s.next - trip.from, due = trip.at[k] - t.fleet.clock; expect(times[s.next] - s.time).toBeCloseTo(due - 18, 3); expect(Math.abs(s.delay)).toBeLessThan(600);
  });
  it('takes one that roams, or is off its rails, out of the way when it is left', () => {
    for (const off of [false, true]) {
      const t = town(), { r } = waved(t), { fleet, me } = t, theirs = r.service; for (let i = 0; i < 400 && !theirs.tram.doorsOpen; i++) t.step();
      if (off) { const p = me.path.pose(me.tram.s); me.derail({ pose: (back) => ({ x: p.x + 4 - p.dx * back, y: p.y, z: p.z - p.dz * back, dx: p.dx, dz: p.dz }) }); } else me.leaveLine();
      const mine = fleet.runner(me); fleet.trade(mine, r); t.step(5, theirs); expect(!!mine.service.loose).toBe(off);
      fleet.release(mine); expect(mine.service.loose).toBeUndefined(); expect(fleet.runners).toContain(mine); expect(!!mine.leaving).toBe(!off); const from = mine.service.tram.s;
      for (const o of [theirs, ...fleet.runners.filter((q) => q !== mine).map((q) => q.service)]) expect(clash(shapeOf(mine.service), shapeOf(o))).toBe(false);
      t.step(300, theirs); if (fleet.runners.includes(mine)) expect(mine.service.tram.s).toBeGreaterThan(from);
    }
  });
});
