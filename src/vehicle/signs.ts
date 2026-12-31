import * as THREE from 'three';
import { coated } from '../shade/coat';
import { lean } from '../phone';

export const FONT = '"Helvetica Neue", Arial, sans-serif';

/** Areas of the sign texture, as [left, bottom, right, top] texture coordinates. */
export const SIGN = { front: [0, 0.505, 1, 1], side: [0, 0.255, 0.745, 0.495], fleet: [0.01, 0.01, 0.365, 0.24], maker: [0.4, 0.01, 0.735, 0.24] } satisfies Record<string, [number, number, number, number]>;

export function canvasTexture(w: number, h: number): { c: CanvasRenderingContext2D; texture: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { c: canvas.getContext('2d')!, texture };
}

/** The light of a display: its lamps alight, out, and the glass around them. */
export interface Ink { on: string; off: string; back: string; /** Printed on a blind with a lamp behind it, not made of dots. */ blind?: boolean }
export const GREEN: Ink = { on: '#8dffa6', off: '#11181a', back: '#07090a' }, AMBER: Ink = { on: '#ffb52e', off: '#191509', back: '#080806' }, WHITE: Ink = { on: '#f4f6ee', off: '#131517', back: '#07080a' };
/** The metro's displays, a yellower green. */
export const LIME: Ink = { on: '#c6f257', off: '#14180c', back: '#07090a' };
export const BLIND: Ink = { on: '#f6f1dc', off: '', back: '#0b0c0d', blind: true };

/** The maker's badge on the front of the SL18, traced from a photograph: a C drawn out into an A, whose bar runs on into an F. */
function maker(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  c.save(); c.translate(x, y); c.scale(w / 570, h / 192); c.fillStyle = '#c9cdcf';
  const shape = (...lines: [number, number][]) => { c.beginPath(); for (const [a, b] of lines) c.lineTo(a, b); c.closePath(); c.fill(); };
  c.beginPath(); c.moveTo(250, 0); c.lineTo(72, 0); c.arc(72, 72, 72, -Math.PI / 2, Math.PI / 2, true); c.lineTo(545, 144); c.lineTo(545, 100); c.lineTo(72, 100); c.arc(72, 72, 28, Math.PI / 2, -Math.PI / 2); c.lineTo(250, 44); c.closePath(); c.fill();
  shape([186, 192], [306, 0], [398, 0], [398, 192], [350, 192], [350, 40], [334, 40], [240, 192]);
  shape([426, 0], [570, 0], [564, 46], [472, 46], [472, 192], [426, 192]);
  c.restore();
}

/** How finely they are painted: half as fine on a phone. */
const GRAIN = lean?.paint ?? 1;
/** Destination displays (LED matrix) and the fleet number, all on one texture. */
export class Signs {
  private readonly made = canvasTexture(1024 * GRAIN, 512 * GRAIN);
  readonly texture = this.made.texture;
  private shown = '';

  constructor(private readonly fleet: number, private readonly ink: Ink = GREEN) { if (GRAIN !== 1) this.made.c.scale(GRAIN, GRAIN); this.set('', 'Ikke i trafikk'); }

  set(line: string, text: string): void {
    if (this.shown === `${line}|${text}`) return;
    this.shown = `${line}|${text}`;
    const { c, texture } = this.made;
    c.clearRect(0, 0, 1024, 512);
    this.matrix(0, 0, 1024, 256, 128, line, text);
    this.matrix(0, 256, 768, 128, 128, line, text);
    c.fillStyle = '#f4f8fa'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `500 112px ${FONT}`;
    c.fillText(String(this.fleet), 192, 452, 370);
    maker(c, 409.6, 389, 343, 118);
    texture.needsUpdate = true;
  }

  /** Renders the text tiny, then lights one round dot for each pixel it covers. */
  private matrix(x: number, y: number, w: number, h: number, cols: number, line: string, text: string): void {
    const { c } = this.made, { ink } = this, dot = w / cols, rows = Math.floor(h / dot), size = Math.min(rows - 2, 18);
    c.fillStyle = ink.back; c.fillRect(x, y, w, h);
    if (ink.blind) {
      c.fillStyle = ink.on; c.textBaseline = 'middle'; c.textAlign = 'left';
      c.font = `700 ${h * 0.78}px ${FONT}`;
      const left = line ? c.measureText(line).width + h * 0.5 : 0;
      if (line) c.fillText(line, x + h * 0.25, y + h * 0.54);
      c.textAlign = 'center'; c.font = `600 ${h * 0.5}px ${FONT}`;
      return c.fillText(text.toUpperCase(), x + (w + left) / 2, y + h * 0.54, w - left - h * 0.4);
    }
    const tiny = document.createElement('canvas');
    tiny.width = cols; tiny.height = rows;
    const t = tiny.getContext('2d', { willReadFrequently: true })!;
    t.fillStyle = '#fff'; t.textBaseline = 'middle'; t.font = `700 ${size}px ${FONT}`;
    const lead = line ? t.measureText(line).width + 6 : 0;
    if (line) t.fillText(line, 3, rows / 2 + 1);
    t.font = `500 ${size}px ${FONT}`;
    t.fillText(text, 3 + lead, rows / 2 + 1, cols - 6 - lead); // squeezes long names to fit
    const lit = t.getImageData(0, 0, cols, rows).data;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const on = lit[(j * cols + i) * 4 + 3] > 105;
      c.fillStyle = on ? ink.on : ink.off;
      c.beginPath(); c.arc(x + (i + 0.5) * dot, y + (j + 0.5) * dot, dot * (on ? 0.5 : 0.22), 0, 7); c.fill();
    }
  }
}

/** The bottom quarter is painted on the body. Keep the displays at their own
 * brightness, before the same colour conversion and fog as the paint. */
export function signMaterial(map: THREE.Texture): THREE.MeshStandardMaterial {
  const m = coated(new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.34, metalness: 0.05 }), 'markings');
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 displayColor = diffuseColor.rgb;')
      .replace('#include <tonemapping_fragment>', '#include <tonemapping_fragment>\nif (vMapUv.y >= 0.25) gl_FragColor.rgb = displayColor;');
  };
  m.customProgramCacheKey = () => 'vehicle signs';
  return m;
}
