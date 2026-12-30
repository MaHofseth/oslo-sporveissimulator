/** Which things lie in which squares of a grid, by their numbers, in the order they were filed: for thousands of things all over the map, of which only those near by are ever asked for. */
export class Filed {
  private readonly first = new Map<number, number>();
  private last: Map<number, number> | undefined = new Map();
  /** For each entry the thing, and the next entry of its square or -1. */
  private what = new Int32Array(1024); private next = new Int32Array(1024);
  private n = 0;

  add(square: number, thing: number): void {
    if (this.n === this.what.length) { const grow = (a: Int32Array): Int32Array<ArrayBuffer> => { const b = new Int32Array(a.length * 2); b.set(a); return b; }; this.what = grow(this.what); this.next = grow(this.next); }
    const e = this.n++, before = this.last!.get(square); this.what[e] = thing; this.next[e] = -1; this.last!.set(square, e);
    if (before === undefined) this.first.set(square, e); else this.next[before] = e;
  }
  /** No more will come. */
  close(): void { this.what = this.what.slice(0, this.n); this.next = this.next.slice(0, this.n); this.last = undefined; }

  has(square: number): boolean { return this.first.has(square); }
  /** The first entry of a square, or -1. */
  from(square: number): number { return this.first.get(square) ?? -1; }
  after(entry: number): number { return this.next[entry]; }
  thing(entry: number): number { return this.what[entry]; }
}
