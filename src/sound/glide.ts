const set = new WeakMap<AudioParam, number>();
/** Lets a sound's level or pitch go to `to`, within some `soon` seconds. It is asked for in every frame, and most of the time that is where it is going already. */
export function glide(p: AudioParam | undefined, to: number, now: number, soon: number): void {
  if (!p || !Number.isFinite(to)) return; // the browser refuses such a value with an error, and no sound is worth a picture
  const was = set.get(p);
  if (was !== undefined && (to === was || (to !== 0 && Math.abs(to - was) < Math.abs(was) * 0.001))) return;
  set.set(p, to); p.setTargetAtTime(to, now, soon);
}
