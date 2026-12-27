import type { Told } from './progress';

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
      const reader = (await fetch(url)).body!.getReader();
      for (;;) { const { done, value } = await reader.read(); if (done) return; told((here += value.length) / all); }
    } catch { /* import() or fetch() will say so */ }
  }));
  told(1);
}
