import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { COATS, coated } from '../src/shade/coat';
import { patch } from '../src/shade/chunks';
import { Finish, finishOf } from '../src/vehicle/finish';
import { KINDS } from '../src/vehicle/kinds';

describe('the outside of vehicles', () => {
  it('has its own look in the shaders, and only for materials that ask for it', () => {
    const c = { ...(THREE.ShaderChunk as unknown as Record<string, string>) }; expect(patch(c)).toEqual([]);
    expect(c.lights_physical_fragment).toMatch(/#ifdef AIR_COAT\s+airCoat\(/); expect(c.lights_fragment_end).toContain('coatMirror('); expect(c.aomap_fragment).toContain('coatBrushed('); expect(c.fog_vertex).toContain('vCoat = ');
    expect(new THREE.MeshStandardMaterial().defines).not.toHaveProperty('AIR_COAT');
    for (const as of Object.keys(COATS) as (keyof typeof COATS)[]) expect(coated(new THREE.MeshStandardMaterial(), as).defines).toMatchObject({ STANDARD: '', AIR_COAT: COATS[as] });
  });
  it('knows rubber and iron from lacquer', () => {
    expect(finishOf('#16191b')).toBe(Finish.Dull); expect(finishOf('#4c5154')).toBe(Finish.Dull);
    for (const paint of ['#fff', '#1c98ee', '#173a86', '#22346c', '#0e1113']) expect(finishOf(paint), paint).toBe(Finish.Paint);
  });
  it.each(['sl18', 'sl95', 'sl79', 'mx3000'] as const)('%s says at every corner what it is made of, the same all over a triangle', (id) => {
    const m = KINDS[id].model(), seen = new Set<number>();
    for (const { paint } of [...m.parts, ...m.leaves]) { const { uv } = paint.attributes; for (let i = 0; i < uv.count; i += 3) { const f = uv.getX(i); seen.add(f); if (uv.getX(i + 1) !== f || uv.getX(i + 2) !== f) throw new Error(`mixed at ${i}`); } }
    for (const f of seen) expect([Finish.Paint, Finish.Dull, Finish.Metal]).toContain(f);
    expect(seen.has(Finish.Dull)).toBe(true); expect(seen.has(Finish.Metal)).toBe(id !== 'sl18');
    for (const k of ['paint', 'leaf', 'arm', 'glass', 'bellows'] as const) expect(m.material[k].defines, k).toHaveProperty('AIR_COAT');
  });
});
