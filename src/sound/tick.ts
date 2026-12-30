/**
 * A control in the cab that is pressed or let go: what the control does by itself, and on top of it what it is touched with, a finger, the muzzle
 * of a gun or the foot of a glass. The pieces are recordings (tickgrains.ts). Every control has a pitch of its own, and no two clicks are alike.
 */
import { TICK_FILE, TICKS, type Piece } from './tickgrains';

/** What kind of control it is. `glass` is a screen, `stop` the big red button. */
export type Control = 'button' | 'rocker' | 'knob' | 'stick' | 'glass' | 'stop';
/** What it is touched with. */
export type Tool = 'finger' | 'metal' | 'plastic' | 'glass';
export interface Tick { control: Control; tool: Tool; /** Which one it is: each has its own pitch. */ id: string; /** Let go. */ up?: boolean }
/** One piece: which, seconds from now, how loud, and how fast it is played. */
export interface Bit { part: Piece; n: number; at: number; level: number; rate: number }

/** Its own pitch, from 0.9 to 1.1. */
export function pitchOf(id: string): number { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); h ^= h >>> 15; return 0.9 + ((h >>> 0) % 1000) / 5000; }
/** What each does when it goes in, and when it comes back: the piece, how loud and how high. A screen makes no sound of its own, and a knob stays where it is. */
const DOWN: Record<Control, readonly [Piece, number, number] | undefined> = { button: ['press', 0.34, 1], rocker: ['rocker', 0.27, 0.95], knob: ['knob', 0.32, 1], stick: ['stick', 0.26, 0.92], glass: undefined, stop: ['heavy', 0.5, 0.8] };
const UP: Record<Control, readonly [Piece, number, number] | undefined> = { button: ['back', 0.2, 1.06], rocker: undefined, knob: undefined, stick: ['back', 0.12, 0.9], glass: undefined, stop: undefined };
/** What it is touched with: the pieces that are heard, how loud and how high. */
const TOUCH: Record<Tool, readonly (readonly [Piece, number, number])[]> = {
  finger: [['skin', 0.1, 1.15]], metal: [['metal', 0.3, 0.9]], plastic: [['skin', 0.2, 1.75], ['metal', 0.05, 0.62]], glass: [['foot', 0.26, 1.1], ['clink', 0.07, 0.95]],
};

export class Ticks {
  private readonly last = new Map<Piece, number>();
  constructor(private readonly random: () => number = Math.random) {}

  /** Any piece but the one before. */
  private bit(part: Piece, at: number, level: number, rate: number): Bit {
    const all = TICKS[part].length, was = this.last.get(part), some = (a: number, b: number) => a + (b - a) * this.random();
    let n = Math.floor(this.random() * (was === undefined ? all : all - 1));
    if (was !== undefined && n >= was) n++;
    this.last.set(part, n);
    return { part, n, at, level: level * some(0.78, 1), rate: rate * some(0.95, 1.05) };
  }
  plan({ control, tool, id, up }: Tick): Bit[] {
    const out: Bit[] = [], own = (up ? UP : DOWN)[control], pitch = pitchOf(id);
    // First it is touched, and a moment later it gives way.
    if (!up) for (const [part, level, rate] of TOUCH[tool]) out.push(this.bit(part, 0, level * (control === 'glass' ? 2.2 : control === 'stop' ? 1.6 : 1), rate));
    if (own) out.push(this.bit(own[0], up ? 0 : 0.004 + 0.01 * this.random(), own[1], own[2] * pitch));
    if (control === 'knob' && !up && this.random() < 0.5) out.push(this.bit('knob', 0.035 + 0.03 * this.random(), 0.12, pitch * 1.1)); // it goes past a small notch on its way
    return out;
  }
}

/** Plays them. Until the file is there, or where it cannot be had, `plain` is called instead. */
export class TickSound {
  private pieces?: AudioBuffer;
  private readonly ticks = new Ticks();
  constructor(private readonly ctx: BaseAudioContext, private readonly to: AudioNode, private readonly plain: (up: boolean) => void, base = '/') {
    void (async () => {
      try {
        const reply = await fetch(base + TICK_FILE);
        if (reply.ok) this.pieces = await ctx.decodeAudioData(await reply.arrayBuffer());
      } catch { /* the plain ones go on */ }
    })();
  }
  play(t: Tick): void {
    const { ctx, pieces } = this;
    if (!pieces) return this.plain(!!t.up);
    for (const { part, n, at, level, rate } of this.ticks.plan(t)) {
      const [from, long] = TICKS[part][n], src = ctx.createBufferSource(), g = ctx.createGain(), start = ctx.currentTime + at;
      src.buffer = pieces; src.playbackRate.value = rate; g.gain.value = level;
      src.connect(g).connect(this.to); src.start(start, from, long);
    }
  }
}
