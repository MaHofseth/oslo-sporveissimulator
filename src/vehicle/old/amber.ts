/** The displays that were put in the older trams later on, drawn on one picture. */
import type { Trip } from '../cab/screens';
import { canvasTexture, FONT } from '../signs';

/** Upper part: amber dots over the bellows, with the line and the next stop. Below: where the tram goes, over a window. */
export class Amber {
  private readonly made = canvasTexture(512, 192);
  readonly texture = this.made.texture;
  private shown = '';
  show(line: string, to: string, trip?: Trip): void {
    const next = trip?.stops[0]?.name ?? to, key = `${line}|${to}|${next}`; if (key === this.shown) return; this.shown = key;
    const { c, texture } = this.made, text = (t: string, x: number, y: number, size: number, max: number, colour: string, align: CanvasTextAlign = 'left') => { c.font = `600 ${size}px ${FONT}`; c.fillStyle = colour; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(t, x, y, max); };
    c.fillStyle = '#0b0b0a'; c.fillRect(0, 0, 512, 192);
    text(next || 'Velkommen', 256, 34, 44, 490, '#ffb02e', 'center');
    c.fillStyle = 'rgba(11,11,10,0.55)'; for (let k = 0; k < 512; k += 4) c.fillRect(k, 0, 1, 64); for (let k = 0; k < 64; k += 4) c.fillRect(0, k, 512, 1); // the dots it is made of
    c.fillStyle = '#10151c'; c.fillRect(0, 64, 512, 128); text(to || 'Velkommen', 20, 128, 50, line ? 370 : 470, '#e8edf0'); if (line) text(line, 492, 128, 72, 90, '#e8edf0', 'right');
    texture.needsUpdate = true;
  }
}
