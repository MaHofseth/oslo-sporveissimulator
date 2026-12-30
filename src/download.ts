import { again } from './again';
import type { Told } from './progress';
import type { NetworkData } from './map';
import type { Timetable } from './sim/fleet';

async function mapFile(file: string, folder = 'map'): Promise<unknown> {
  return again(async () => {
    const response = await fetch(`${import.meta.env.BASE_URL}${folder}/${file}.json`);
    if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
    return await response.json() as unknown;
  });
}

/** The map of today, or the one with the old tracks too (src/oldlines.ts). */
export const loadNetwork = (old = false) => mapFile('network', old ? 'old' : 'map') as Promise<NetworkData>;

/** Check the references Fleet.load follows before adding the metro's own departures. */
function validDay(day: Timetable['days'][number]): boolean {
  if (!day || typeof day !== 'object' || Array.isArray(day)) return false;
  for (const dirs of Object.values(day)) {
    if (!Array.isArray(dirs) || dirs.length > 2) return false;
    for (const dir of dirs) {
      if (!Array.isArray(dir?.runs) || !Array.isArray(dir.trips)) return false;
      for (const run of dir.runs) {
        if (!Number.isInteger(run?.from) || run.from < 0 || !Array.isArray(run.t) || !run.t.length || !run.t.every(Number.isFinite)) return false;
      }
      for (const trip of dir.trips) {
        if (!Array.isArray(trip) || !Number.isFinite(trip[0]) || !Number.isInteger(trip[1]) || !dir.runs[trip[1]]) return false;
      }
    }
  }
  return true;
}

/** The tram timetable is optional. The metro adds its own departures to these three days later. */
export async function loadTimetable(): Promise<Timetable> {
  try {
    const table = await mapFile('timetable') as Timetable;
    if (Array.isArray(table?.days) && table.days.length === 3 && table.days.every(validDay)) return table;
  } catch { /* a missing or unreadable timetable leaves the streets emptier */ }
  return { days: [{}, {}, {}] };
}

/** An address and how many bytes it is, unpacked. */
export type File = [url: string, bytes: number];
/** What comes after the first file, as vite.config.ts writes it into the built page. The development server has none, and then nothing is told of the way. */
export function later(): Record<'stage' | 'main', File[]> {
  return { stage: [], main: [], ...JSON.parse(document.getElementById('later')?.textContent ?? '{}') };
}

/** Fetches files into the browser's cache and tells how far it is. One that fails is left to whoever really needs it. */
export async function download(files: File[], told: Told): Promise<void> {
  const all = files.reduce((n, [, bytes]) => n + bytes, 0) || 1;
  let here = 0;
  await Promise.all(files.map(async ([url]) => {
    try {
      let mine = 0;
      await again(async () => {
        here -= mine; mine = 0; // from the beginning, if it broke off
        const reader = (await fetch(url)).body!.getReader();
        for (;;) { const { done, value } = await reader.read(); if (done) return; mine += value.length; told((here += value.length) / all); }
      });
    } catch { /* import() or fetch() will say so */ }
  }));
  told(1);
}
