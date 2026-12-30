/** The fingers on the picture: one looks around, two also change the distance. Told by where they are, as not every browser says how far a finger has moved. */
export class Fingers {
  private readonly at = new Map<number, { x: number; y: number }>();

  /** Gives how many there are now. */
  down(id: number, x: number, y: number): number { this.at.set(id, { x, y }); return this.at.size; }
  up(id: number): void { this.at.delete(id); }
  clear(): void { this.at.clear(); }
  get count(): number { return this.at.size; }

  /** How far one has moved; with two, how much `further` apart the camera goes instead: below 1 when they spread. */
  move(id: number, x: number, y: number): { dx: number; dy: number; further: number } {
    const was = this.at.get(id), other = [...this.at].find(([i]) => i !== id)?.[1];
    if (!was) return { dx: 0, dy: 0, further: 1 };
    this.at.set(id, { x, y });
    if (!other) return { dx: x - was.x, dy: y - was.y, further: 1 };
    const apart = (p: { x: number; y: number }) => Math.max(20, Math.hypot(p.x - other.x, p.y - other.y));
    return { dx: 0, dy: 0, further: apart(was) / apart({ x, y }) };
  }
}
