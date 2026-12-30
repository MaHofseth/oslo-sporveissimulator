import { lean } from './phone';

/**
 * Numbers for a shape while it is being made. A plain list takes twice the room of what goes to the graphics card, leaves a copy behind each time it grows,
 * and the browser is slow to clear these away: the platforms alone left some hundred megabytes. These grow in room that is used again for the next shape.
 */
type Row = Float32Array | Uint32Array | Int8Array | Uint8Array;
const spare: Row[] = [], /** Bytes that wait at most. */ KEPT = lean ? 2e6 : 16e6;
let held = 0;
/** The smallest room that is large enough, or -1. */
function fit(Kind: new (n: number) => Row, least: number): number { let best = -1; for (let i = 0; i < spare.length; i++) if (spare[i] instanceof Kind && spare[i].length >= least && (best < 0 || spare[i].length < spare[best].length)) best = i; return best; }

export class Grown<T extends Row> {
  length = 0;
  private room: T;
  /** Whether the room is nobody else's. */
  private own = true;
  constructor(private readonly Kind: new (n: number) => T) { this.room = new Kind(0); }
  private give(): void { if (this.own && this.room.length && held + this.room.byteLength <= KEPT) { spare.push(this.room); held += this.room.byteLength; } else if (lean && this.own) (this.room.buffer as ArrayBuffer & { transfer?(n: number): ArrayBuffer }).transfer?.(0); } // or its room is given back at once
  private more(n: number): void {
    const was = this.room; if (this.length + n <= was.length) return;
    const least = Math.max(1024, this.length + n, was.length * 2), i = fit(this.Kind, least);
    const now = i < 0 ? new this.Kind(least) : spare.splice(i, 1)[0] as T; if (i >= 0) held -= now.byteLength;
    now.set(was.subarray(0, this.length)); this.give(); this.room = now; this.own = true;
  }
  at(i: number): number { return this.room[i]; }
  put(i: number, value: number): void { this.room[i] = value; }
  /** Some of them, as a list. */
  slice(from: number, to: number): number[] { return Array.from(this.room.subarray(from, Math.min(to, this.length))); }
  /** A few at once, where it does not count how fast. */
  push(...all: readonly number[]): void { this.more(all.length); this.room.set(all, this.length); this.length += all.length; }
  *[Symbol.iterator](): Generator<number> { for (let i = 0; i < this.length; i++) yield this.room[i]; }
  two(a: number, b: number): void { this.more(2); const { room } = this, n = this.length; room[n] = a; room[n + 1] = b; this.length = n + 2; }
  three(a: number, b: number, c: number): void { this.more(3); const { room } = this, n = this.length; room[n] = a; room[n + 1] = b; room[n + 2] = c; this.length = n + 3; }
  four(a: number, b: number, c: number, d: number): void { this.more(4); const { room } = this, n = this.length; room[n] = a; room[n + 1] = b; room[n + 2] = c; room[n + 3] = d; this.length = n + 4; }
  /** Just what is in it, for a shape to keep. The room is for others from now on; more can still be added. */
  done(): T { const made = this.room.slice(0, this.length) as T; this.give(); this.room = made; this.own = false; return made; }
}
/** What `setIndex` makes of a list: small numbers where they are enough. */
export const corners = (idx: Grown<Uint32Array>, count: number): Uint16Array | Uint32Array => { const all = idx.done(); return count > 65535 ? all : Uint16Array.from(all); };
