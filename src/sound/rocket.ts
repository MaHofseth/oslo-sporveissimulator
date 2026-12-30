/** The bazooka, made here from noise and low tones: how it is fired, how the rocket flies, and how it goes off. No two are quite alike, and far away they come late and dull. */
import { glide } from './glide';

const some = (v: number) => 1 + (Math.random() - 0.5) * 2 * v;
/** Metres in a second. */
const SOUND = 340;
/** How loud something `far` metres away is, and up to which pitch it is heard. */
export const reaches = (far: number) => ({ level: 1 / (1 + far / 45), pitch: 300 + 9000 / (1 + far / 35), late: far / SOUND });

export class RocketSound {
  private readonly rush: GainNode; private readonly tone: BiquadFilterNode;
  constructor(private readonly ctx: BaseAudioContext, private readonly out: AudioNode, private readonly noise: AudioBuffer) {
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true; this.tone = ctx.createBiquadFilter(); this.tone.type = 'bandpass'; this.tone.frequency.value = 900; this.tone.Q.value = 0.7;
    this.rush = ctx.createGain(); this.rush.gain.value = 0; src.connect(this.tone).connect(this.rush).connect(out); src.start();
  }
  private hiss(at: number, from: number, to: number, level: number, long: number, rise = 0.004, type: BiquadFilterType = 'lowpass'): void {
    const { ctx } = this, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = this.noise; src.loop = true; f.type = type;
    f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + long); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), at + rise); g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    src.connect(f).connect(g).connect(this.out); src.start(at, Math.random() * 1.9); src.stop(at + long + 0.02);
  }
  private thud(at: number, from: number, to: number, level: number, long: number): void {
    const { ctx } = this, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + long * 0.6); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(level, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    o.connect(g).connect(this.out); o.start(at); o.stop(at + long + 0.02);
  }
  /** Right beside one's ear: a thump, and the rush of what comes out behind. */
  launch(): void {
    const t = this.ctx.currentTime, k = some(0.12); this.thud(t, 135 * k, 46, 0.6, 0.24); this.hiss(t, 6500 * k, 260, 0.75, 0.3 * some(0.15)); this.hiss(t + 0.03, 2400 * k, 500, 0.28, 0.75 * some(0.2), 0.05);
    this.hiss(t + 1.12, 2600, 900, 0.07, 0.09); this.thud(t + 1.2, 210 * k, 120, 0.09, 0.07); // and then the next one slides in
  }
  /** Every picture: how far off the nearest one is, or Infinity. */
  fly(far: number): void {
    const t = this.ctx.currentTime, { level, pitch } = reaches(far); glide(this.rush.gain, Number.isFinite(far) ? 0.34 * level * level : 0, t, 0.05); if (Number.isFinite(far)) glide(this.tone.frequency, 250 + pitch * 0.12, t, 0.08);
  }
  /** It goes off, `far` metres away, and `hard` from 0 to 1. */
  bang(far: number, hard = 1, inside = false): void {
    const { level, pitch, late } = reaches(far), t = this.ctx.currentTime + late, k = some(0.18), l = level * hard, high = inside ? Math.min(1500, pitch) : pitch;
    this.hiss(t, high * k, 70, 1.25 * l, 0.5 * some(0.2), 0.003); this.thud(t, 78 * k, 27, 1.05 * l, 0.9 * some(0.15)); this.hiss(t + 0.05, Math.min(high, 1300) * k, 45, 0.75 * l, 2.1 * some(0.2), 0.06);
    this.hiss(t + 0.22 * some(0.3), Math.min(high, 700), 60, 0.3 * level * hard, 2.6 * some(0.2), 0.3); // it comes back from the houses
    for (let i = 0; i < 5; i++) this.hiss(t + 0.35 + Math.random() * 1.1, Math.min(high, 3500) * some(0.4), 500, 0.1 * l * Math.random(), 0.05 + Math.random() * 0.06); // and pieces come down
  }
}
