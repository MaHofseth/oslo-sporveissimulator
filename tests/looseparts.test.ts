// Nothing on the outside of a tram or metro train hangs in the air, and what is under it can be seen to be held.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { drawnAs, KINDS } from '../src/vehicle/kinds';
import { loose } from './loose-parts';

const MODELS = { sl79: KINDS.sl79, original79: drawnAs('original79'), sl95: KINDS.sl95, mx3000: KINDS.mx3000 };
/** Parts that may hang loose, each with the reason. There are none. */
const EXCEPTIONS: { model: keyof typeof MODELS; section: number; at: readonly [number, number, number]; why: string }[] = [];

/** What is seen of a section from straight beside it, below `top`, in dots of `size` metres. A dot is there if more than half of it is covered, as in a small picture. Returns the groups of dots at least 0.1 m long that reach neither the body nor each other: smaller ones are only specks of a thin pipe at a slant. */
function apart(g: THREE.BufferGeometry, top: number, size: number): string[] {
  const p = g.attributes.position, fine = size / 4, box = new THREE.Box3().setFromBufferAttribute(p as THREE.BufferAttribute), z0 = box.min.z, y0 = -0.04;
  const w = Math.ceil((box.max.z - z0) / size) * 4, h = Math.ceil((top - y0) / size) * 4, on = new Uint8Array(w * h);
  for (let i = 0; i < p.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [(p.getZ(i + k) - z0) / fine - 0.5, (p.getY(i + k) - y0) / fine - 0.5]), area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(area) < 1e-9) continue;
    const from = (k: number) => Math.max(0, Math.ceil(Math.min(a[k], b[k], c[k]))), to = (k: number, n: number) => Math.min(n - 1, Math.floor(Math.max(a[k], b[k], c[k])));
    for (let y = from(1); y <= to(1, h); y++) for (let x = from(0); x <= to(0, w); x++) {
      const side = (q: number[], r: number[]) => ((r[0] - q[0]) * (y - q[1]) - (r[1] - q[1]) * (x - q[0])) * Math.sign(area) >= 0;
      if (side(a, b) && side(b, c) && side(c, a)) on[y * w + x] = 1;
    }
  }
  const W = w / 4, H = h / 4, dots = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = 0; for (let k = 0; k < 16; k++) n += on[(y * 4 + (k >> 2)) * w + x * 4 + (k & 3)]; dots[y * W + x] = n > 8 ? 1 : 0; }
  const found: string[] = [];
  for (let s = 0; s < W * H; s++) if (dots[s]) {
    const go = [s]; dots[s] = 0; let high = 0, n = 0, left = W, right = 0;
    while (go.length) { const q = go.pop()!, x = q % W, y = (q - x) / W; n++; high = Math.max(high, y); left = Math.min(left, x); right = Math.max(right, x);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H && dots[Y * W + X]) { dots[Y * W + X] = 0; go.push(Y * W + X); } } }
    if (high < H - 1 && (right + 1 - left) * size >= 0.1) found.push(`${n} dots from ${(z0 + left * size).toFixed(2)} to ${(z0 + (right + 1) * size).toFixed(2)}, up to ${(y0 + (high + 1) * size).toFixed(2)}`);
  }
  return found;
}

describe.each(Object.entries(MODELS))('%s', (name, kind) => {
  const parts = kind.model().parts, sections = parts.map((p, i) => [i, p.paint] as const).filter(([i, g]) => parts.findIndex((q) => q.paint === g) === i);
  it('has no part that hangs in the air', () => {
    for (const [i, g] of sections) {
      const left = loose(g).filter((q) => !EXCEPTIONS.some((e) => e.model === name && e.section === i && e.at.every((v, k) => v >= q.min[k] - 0.01 && v <= q.max[k] + 0.01)));
      expect(left.map((q) => `${q.triangles} triangles from ${q.min.map((v) => v.toFixed(2))} to ${q.max.map((v) => v.toFixed(2))}`), `section ${i}`).toEqual([]);
    }
  });
  it('shows no part with air all round it from the side, in a small picture either', () => {
    for (const [i, g] of sections) for (const size of [0.02, 0.03, 0.04]) expect(apart(g, 0.6, size), `section ${i}, dots of ${size} m`).toEqual([]);
  });
  it('stands on the rail', () => {
    for (const [i, g] of sections) {
      const p = g.attributes.position; let low = 9;
      for (let k = 0; k < p.count; k++) if (Math.abs(p.getX(k)) > 0.7 && Math.abs(p.getX(k)) < 0.83) low = Math.min(low, p.getY(k));
      expect(Math.abs(low), `section ${i}`).toBeLessThan(0.012);
    }
  });
});

it('finds a part that is let go', () => {
  const box = (x: number, y: number) => new THREE.BoxGeometry(0.2, 0.2, 0.2).toNonIndexed().translate(x, y, 0), all = [box(0, 0), box(0.205, 0), box(0.6, 0)], g = new THREE.BufferGeometry();
  const put = all.flatMap((b) => [...b.attributes.position.array]); g.setAttribute('position', new THREE.Float32BufferAttribute(put, 3)).setAttribute('color', new THREE.Float32BufferAttribute(put.map(() => 1), 3));
  expect(loose(g).length).toBe(1); expect(loose(g)[0].min[0]).toBeCloseTo(0.5);
});
