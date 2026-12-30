/**
 * The screen of the SIS, the real-time information system, on the pillar to the left of the driver: laid out as the drivers' manual
 * (appendix 1, 4) shows it on the move. Along the top the time, the date, the number of the duty and how far off the timetable the tram
 * is, + for early and - for late, in half minutes. On the left the next three timing points, on the right the line and where it goes, the
 * next stop and how far it is. What the game wants the driver to do at a stop stands where the distance does, on yellow.
 */
import type { Tram } from '../../sim/tram';
import type { Shown } from '../cab/screens';
import type { DeskPlan } from '../old/desk';
import { radioKey, word } from '../old/print';

const YELLOW = '#fff98f', BLUE = '#9ad0f0', GREY = '#c2c2c2', INK = '#101418', W = 512, H = 320;
const two = (n: number) => String(n).padStart(2, '0'), clock = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;
/** Minutes off the timetable as the real one writes them. */
export function off(late: number): string {
  const s = Math.abs(late), m = Math.min(60, Math.floor(s / 60)), half = s % 60 >= 30 && m < 60;
  return !m && !half ? '0' : `${late > 0 ? '–' : '+'}${m || ''}${half ? '½' : ''}`;
}

function paint(c: CanvasRenderingContext2D, _: Tram, s: Shown): void {
  const { trip, ahead } = s, now = new Date();
  c.fillStyle = BLUE; c.fillRect(0, 0, W, H); c.fillStyle = YELLOW; c.fillRect(0, 0, W, 42); c.fillStyle = GREY; c.fillRect(0, 262, W, 58); c.fillRect(12, 54, 204, 196);
  word(c, clock(now), 10, 22, 29, INK, 'left', 700); word(c, `${two(now.getDate())}.${two(now.getMonth() + 1)}.${now.getFullYear()}`, 100, 22, 25, INK, 'left', 600);
  word(c, s.line ? `Vlp ${s.line}03` : 'Vlp –', 258, 22, 25, INK, 'left', 600, 130); if (trip) word(c, off(trip.late), W - 12, 22, 33, INK, 'right', 700);
  trip?.stops.slice(0, 3).forEach((q, i) => { const y = 88 + i * 64; word(c, clock(new Date(now.getTime() + (q.at - trip.time) * 1000)), 20, y, 23, INK, 'left', 700); word(c, q.name, 88, y, 22, INK, 'left', 600, 122); });
  word(c, s.line, 226, 74, 36, INK, 'left', 700); word(c, s.text, W - 12, 74, 33, INK, 'right', 700, 222);
  if (ahead) {
    word(c, ahead.name, W - 12, 158, 38, INK, 'right', 700, 276);
    if (ahead.here) { c.fillStyle = '#ffd21f'; c.fillRect(224, 206, W - 224, 48); }
    word(c, ahead.info, W - 12, 231, 30, INK, 'right', ahead.here ? 700 : 600, 268);
  }
  c.fillStyle = '#fffdc8'; c.fillRect(12, 268, 96, 46); c.fillStyle = '#a7a04c'; c.fillRect(16, 272, 92, 42); c.fillStyle = YELLOW; c.fillRect(16, 272, 88, 38); word(c, 'Meny', 60, 292, 26, INK, 'center', 700);
  // It has contact with the satellites.
  c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(256, 312); c.lineTo(256, 276); c.moveTo(240, 276); c.lineTo(256, 294); c.lineTo(272, 276); c.closePath(); c.stroke();
}
export const SIS: DeskPlan['screen'] = { key: (_, s) => radioKey(s), paint, label: 'SIS: the line, the next stops and how early (+) or late (–) you are' };
