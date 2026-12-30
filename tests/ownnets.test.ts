import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lookedAfter, typeOf, VEHICLES, type Livery } from '../src/livery';
import type { NetworkData } from '../src/map';
import { autopilot } from '../src/sim/autopilot';
import { metroDrive } from '../src/sim/cars';
import { MX3000 } from '../src/sim/drives';
import { Fleet, type Runner, type Timetable } from '../src/sim/fleet';
import { metroIds, metroTimetable, withMetro } from '../src/sim/metrolines';
import { flip, Network } from '../src/sim/network';
import { Service } from '../src/sim/service';
import { TRAM } from '../src/sim/tram';

it('gives the fagleder a tram to look after, also when the metro train was chosen last', () => {
  const all = VEHICLES.flatMap((v) => v.skins.map((s) => s.id)).filter((id): id is Livery => id !== 'car');
  expect(all).toContain('mx3000');
  for (const l of all) { expect(typeOf(lookedAfter(l))).not.toBe('mx3000'); if (l !== 'mx3000') expect(lookedAfter(l)).toBe(l); }
});

describe.skipIf(!existsSync('public/map/timetable.json'))('trams and metro trains without the player', () => {
  const net: NetworkData = withMetro(JSON.parse(readFileSync('public/map/network.json', 'utf8'))), network = new Network(net);
  const trams: Timetable = JSON.parse(readFileSync('public/map/timetable.json', 'utf8')), metro = metroTimetable(network), table: Timetable = { days: trams.days.map((d, i) => ({ ...d, ...metro[i] })) };
  const links = net.lines.find((l) => l.id === '13')!.dirs[1].path, out = links.findIndex((l) => network.edge(l).metro); // the first link of line 13 beyond the points at Øraker
  /** Drives by itself for some minutes, and says which kinds of track it was on and how often it changed ends. */
  const roam = (s: Service, minutes: number) => {
    let turns = 0, far = 0; const on = { town: false, metro: false }, change = s.changeEnds.bind(s);
    s.changeEnds = () => { const done = change(); if (done) turns++; return done; };
    for (let i = 0; i < minutes * 600; i++) { autopilot(s); s.step(0.1); far += s.tram.v * 0.1; on[network.edge(s.path.locate(s.tram.s)).metro ? 'metro' : 'town'] = true; }
    return { ...on, turns, far };
  };

  it('are laid on their own track, but for line 13 between Jar and Bekkestua', () => {
    for (const l of net.lines) for (const d of l.dirs) {
      const third = d.path.filter((k) => network.edge(k).third).length;
      if (metroIds.has(l.id)) expect(third, l.id).toBe(d.path.length); else if (l.id !== '13') expect(d.path.some((k) => network.edge(k).metro), l.id).toBe(false);
    }
  });
  it('keep to them when a tram has left its line: it turns at Øraker, whichever track it comes along', () => {
    for (const back of [false, true]) for (const stay of [true, false]) {
      // Along the right track, and back out along the other one, on the wrong side, as after changing ends on the way in.
      const inward = net.lines.find((l) => l.id === '13')!.dirs[0].path, first = inward.findIndex((l, i) => i > 0 && !network.edge(l).metro && network.edge(inward[i - 1]).metro);
      const from = back ? flip(inward[first + 2]) : links[out - 2], s = new Service(network, { kind: 'free', depot: 'holtet' }, 'clear', () => 0.5, TRAM);
      s.relocate(from, 5);
      if (stay) s.path.stayInTown(s.tram.s);
      const went = roam(s, 12), what = `${back ? 'wrong track' : 'right track'}, ${stay ? 'staying' : 'free'}`;
      expect(went.metro, what).toBe(!stay); // free as the player is, it goes out there
      if (stay) { expect(went.turns, what).toBeGreaterThan(0); expect(went.far, what).toBeGreaterThan(500); }
    }
  }, 60000);
  it('are the right kind on every line, and a tram at the end of its trip never goes out onto the metro\'s track', () => {
    const fleet = new Fleet(network, table, () => 0.5, 1700), me = new Service(network, { kind: 'free', depot: 'holtet' }, 'clear', () => 0.5), p = network.pose(links[out - 1].edge, 0);
    fleet.drive = (trip) => (metroIds.has(trip.line) ? metroDrive(net, trip.line) : TRAM);
    fleet.begin({ day: 0, seconds: 8 * 3600 });
    const { retire } = fleet as unknown as { retire(r: Runner): void }, gone = new Set<Runner>(), kinds = new Set<string>(), wrong = new Set<string>(); let least = 0;
    for (let i = 0; i < 12000; i++) {
      fleet.step(0.1, me, p);
      for (const r of fleet.runners) {
        const { path, tram } = r.service, e = network.edge(path.locate(tram.s)), train = metroIds.has(r.trip.line);
        kinds.add(train ? 'train' : 'tram');
        if (path.train !== train) wrong.add(`${r.trip.key} is the wrong kind`);
        if (train ? !e.third : e.metro && (r.trip.line !== '13' || gone.has(r))) wrong.add(`${r.trip.key} on the other's track`);
        // Its trip is cut short on the way out, with the rest of line 13 laid ahead of it already.
        if (!gone.size && r.trip.line === '13' && r.trip.dir === 1 && !e.metro && tram.v === 0 && tram.doorsOpen) { retire.call(fleet, r); gone.add(r); least = i; }
      }
    }
    expect([...wrong]).toEqual([]); expect([...kinds].sort()).toEqual(['train', 'tram']);
    expect(gone.size).toBe(1); expect(least).toBeLessThan(9000);
  }, 120000);
  it('has a metro train that has left its line go on along the metro\'s track, past the way to the trams\'', () => {
    for (const dir of [0, 1] as const) for (const back of [false, true]) {
      const { path } = net.lines.find((l) => l.id === '3')!.dirs[dir], i = path.findIndex((l) => [l, flip(l)].some((k) => network.exits(k).some((x) => !network.edge(x).third)));
      expect(i).toBeGreaterThan(-1);
      const s = new Service(network, { kind: 'free', depot: 'holtet' }, 'clear', () => 0.5, MX3000), at = path[Math.max(0, i - (back ? -3 : 3))];
      s.relocate(back ? flip(at) : at, 5);
      const seen = new Set<boolean>();
      for (let k = 0; k < 6000; k++) { autopilot(s); s.step(0.1); seen.add(!!network.edge(s.path.locate(s.tram.s)).third); }
      expect([...seen], `${dir} ${back}`).toEqual([true]);
    }
  }, 60000);
});
