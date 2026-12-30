/** The bazooka's rocket, with its nose towards -z: the same one that is seen in the tube and in the air. */
import * as THREE from 'three';
import { Shapes } from '../traffic/models';

/** Metres from its middle to its nose and to its tail, and half as thick as it is at its thickest. */
export const NOSE = 0.2, TAIL = 0.24, FAT = 0.05;
export function rocket(): THREE.BufferGeometry {
  const s = new Shapes(), turned = (color: string, shape: readonly (readonly [r: number, z: number])[]) => s.add(new THREE.LatheGeometry(shape.map(([r, z]) => new THREE.Vector2(r, -z)).reverse(), 14).rotateX(-Math.PI / 2), color, [0, 0, 0], true);
  turned('#5d6b45', [[0.024, -0.16], [FAT, -0.07], [FAT, 0.02], [0.03, 0.1]]); turned('#d9a21f', [[0.0505, -0.052], [0.0505, -0.03]]); // the head, with a yellow band
  turned('#c7452e', [[0, -NOSE], [0.012, -0.192], [0.024, -0.16]]); turned('#3b4236', [[0.03, 0.1], [0.022, 0.12], [0.022, 0.22], [0.028, TAIL], [0, TAIL]]); // nose and motor
  for (let i = 0; i < 4; i++) s.add(new THREE.BoxGeometry(0.004, 0.034, 0.06).translate(0, 0.034, 0.2).rotateZ((i * Math.PI) / 2 + Math.PI / 4), '#3b4236', [0, 0, 0]); // fins
  return s.build();
}
