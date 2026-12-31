import { expect, it } from 'vitest';
import { buildings, LAYER } from '../src/world/buildings';
import { FRONTS } from '../src/world/houses/fronts';
import { layerOf } from '../src/world/houses/homes';
import { quads } from './slopes';

// Mean linear brightness of each picture, and of the windowless columns [left, right).
const pictures: Record<number, [whole: number, left: number, right: number, strip: number]> = {
  0: [0.8102, 226, 286, 0.9952], 1: [0.5180, 250, 262, 0.9863], 2: [0.5449, 790, 816, 0.9858],
  5: [0.8150, 466, 530, 0.9619], 6: [0.6062, 0, 0, 1.0000], 7: [0.6248, 270, 284, 0.9595],
  8: [0.6720, 220, 292, 0.6843], 9: [0.7013, 800, 975, 0.7587], 10: [0.6691, 208, 304, 0.9653],
  11: [0.5610, 206, 306, 0.6096], 12: [0.6499, 226, 286, 0.6802], 13: [0.6313, 214, 298, 0.6754],
  14: [0.7835, 212, 300, 0.9530], 15: [0.6272, 228, 282, 0.8636], 16: [0.4680, 242, 270, 0.8420],
  17: [0.2118, 0, 0, 1.0000], 18: [0.7181, 212, 300, 0.7899], 31: [0.9306, 800, 960, 0.9324],
  32: [0.7689, 800, 816, 0.8916], 33: [0.4056, 800, 816, 0.8916], 34: [0.6725, 0, 0, 1.0000],
  35: [0.6942, 800, 960, 0.7713], 36: [0.7024, 800, 960, 0.7935], 37: [0.7452, 750, 806, 0.9331],
  38: [0.7078, 800, 960, 0.7869], 39: [0.8491, 214, 300, 1.0000], 40: [0.5176, 0, 20, 1.0000],
};

for (const f of [0, ...Object.keys(FRONTS).map(Number)]) for (const g of [1, 2] as const) {
  it(`a step in front ${f}, ${g === 2 ? 'with' : 'without'} shops, keeps the floors and tone of the wall beside it`, () => {
    const house = { p: [0, 0, 12, 0, 12, 1, 24, 1, 24, 14, 0, 14], o: [], k: 0, h: 22, y: 13, f, g, c: '#d09788', gc: '#957663' };
    const parts = buildings([house], 0, 0, 500, () => 0, () => false);
    const side = (step: boolean) => parts.filter((p) => !p.to).flatMap((part) => quads(part).flatMap((i) => {
      const { pos: p, col, uv } = part, a = i * 3, b = a + 3;
      if (p[a] !== 12 || p[a + 2] !== +step || p[b] !== (step ? 12 : 0) || p[b + 2] !== 0 || p[b + 4] > house.h) return [];
      const layer = layerOf(col![4 * i + 3]), color = col![4 * i] + col![4 * i + 1] + col![4 * i + 2];
      let mean = 1;
      if (layer !== LAYER.plain) {
        const [whole, left, right, strip] = pictures[layer];
        if (step) {
          expect([uv![2 * i] * 1024, uv![2 * i + 2] * 1024]).toEqual([left, right]);
          expect(right).toBeGreaterThan(left);
        }
        mean = step ? strip : whole;
      }
      return [{ bottom: p[a + 1], top: p[b + 4], tone: color * mean }];
    }));
    const step = side(true), wall = side(false);
    expect(wall.length).toBeGreaterThan(1);
    expect(step.map(({ bottom, top }) => [bottom, top])).toEqual(wall.map(({ bottom, top }) => [bottom, top]));
    step.forEach(({ tone }, i) => expect(Math.abs(tone / wall[i].tone - 1)).toBeLessThan(.03));
  });
}
