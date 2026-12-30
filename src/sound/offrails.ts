/**
 * A tram or a train that leaves its rails: its flanges climb over the head of the rail and shriek, each bogie comes down in the street with some ten tonnes on it, setts
 * and loose steel fly about, and then all of it grinds along for as long as it slides. What there is, when, how hard and how high is thrown anew each time. A landing
 * after a jump or a fall is one such blow. The pieces are in offgrains.ts; nothing in them has a tone that rings on, or tonnes of steel would sound like a drum.
 */
import { glide } from './glide';
import { LOOPS, OFF_FILE, PIECES, type Piece } from './offgrains';

/** What it comes down on: setts and slabs, asphalt, the stones under a railway, or grass and earth. */
export type Floor = 'stone' | 'asphalt' | 'ballast' | 'grass';
/** `fast`: m/s. `drops`: when each of its bogies comes down, seconds from now, the front one first. */
export interface Leaving { fast: number; drops: readonly number[]; floor: Floor }
/** `hard`: m/s downwards. `level`: 0 to 1, less with the distance. */
export type Obstacle = 'wall' | 'railing' | 'vehicle';
export interface Landing { hard: number; level: number; floor: Floor }
/** One piece: which, seconds from now, how loud, and how fast it is played. */
export interface Bit { part: Piece; n: number; at: number; level: number; rate: number }

/** How loud steel, and stones, are on each, how high and how heavy the blows are, how loud it grinds, how much of the rattle is heard, and up to which pitch: at rest, and more with each m/s. */
const ON: Record<Floor, { steel: number; stones: number; high: number; heavy: number; grind: number; rattle: number; pitch: number; rise: number }> = {
  stone: { steel: 1, stones: 1, high: 1, heavy: 1, grind: 1, rattle: 1.25, pitch: 1500, rise: 420 },
  asphalt: { steel: 0.9, stones: 0.45, high: 1, heavy: 1, grind: 0.95, rattle: 0.85, pitch: 1300, rise: 340 },
  ballast: { steel: 0.7, stones: 1.3, high: 0.95, heavy: 0.95, grind: 0.95, rattle: 0.9, pitch: 1100, rise: 300 },
  grass: { steel: 0.45, stones: 0.3, high: 0.86, heavy: 0.8, grind: 0.7, rattle: 0.55, pitch: 420, rise: 70 },
};
/** A long train has more bogies than one can tell apart: so many are heard. */
const MOST = 5;
/** As fast as this, 60 km/h, or as hard as this, m/s, there is nothing more to add. */
const WILD = 16.7, HARD = 9;
/** How loud it grinds at 50 km/h after a while, and how much more as it has just come down. */
const GRIND = 0.3, FRESH = 0.38;
/** All the blows a little down: the worst derailing is as loud as a rocket that goes off 12 m away (-18 LUFS over 0.4 s), and one at walking pace 11 dB softer. */
const DOWN = 0.7;

export class Offs {
  private readonly last = new Map<Piece, number>();
  constructor(private readonly random: () => number = Math.random) {}
  private between(a: number, b: number): number { return a + (b - a) * this.random(); }
  /** Any piece but the one before. */
  private bit(part: Piece, at: number, level: number, low: number, high: number): Bit {
    const all = PIECES[part].length, was = this.last.get(part); let n = Math.floor(this.random() * (was === undefined ? all : all - 1)); if (was !== undefined && n >= was) n++;
    this.last.set(part, n); return { part, n, at: Math.max(0, at), level: level * this.between(0.85, 1), rate: this.between(low, high) };
  }

  leave({ fast, drops, floor }: Leaving): Bit[] {
    const out: Bit[] = [], put = (...b: Parameters<Offs['bit']>) => { out.push(this.bit(...b)); }, k = Math.min(1, Math.abs(fast) / WILD), { steel, stones, high, heavy } = ON[floor];
    // The wheels are wrenched over the rail: a crack, a short blow, and the cry of flanges, which takes some speed.
    put('clash', 0, 0.14 + 0.36 * k, 0.85, 1.05); put('blow', 0, 0.16 + 0.3 * k, 1.08, 1.25);
    if (k > 0.04) put('shriek', this.between(0.01, 0.05), 0.05 + 0.2 * k, 0.8 + 0.1 * k, 0.95 + 0.15 * k);
    if (k > 0.45) put('shriek', this.between(0.28, 0.42), 0.04 + 0.12 * k, 0.85, 1.1);
    // Then one bogie after the other. Slower, they follow each other later.
    const few = drops.length <= MOST ? drops : Array.from({ length: MOST }, (_, i) => drops[Math.round((i * (drops.length - 1)) / (MOST - 1))]); let end = 0;
    few.forEach((d, i) => {
      const at = d + (d - few[0]) * (1 - k) + (i ? this.between(-0.02, 0.02) : 0); end = at;
      put('blow', at, (0.36 + 0.46 * k) * heavy * (i ? this.between(0.72, 0.95) : 1), (0.98 - 0.1 * k) * high * 0.94, (0.98 - 0.1 * k) * high * 1.06);
      if (i % 2 === 0) put('clash', at + this.between(0.005, 0.05), (0.06 + 0.24 * k) * steel, 0.78, 1);
      if (i % 2 === 0) put('stones', at + this.between(0.03, 0.1), (0.06 + 0.4 * k) * stones, 0.85, 1.15);
    });
    // What it has torn up comes down behind it, and what is loose on it knocks along.
    for (let i = Math.round(3.4 * k * this.between(0.7, 1)); i > 0; i--) { const t = this.random(); put(this.random() < 0.55 ? 'stones' : 'clash', end + 0.35 + 1.5 * k * t, 0.2 * k * (1 - 0.6 * t) * (stones + steel) / 2, 0.8, 1.2); }
    return out;
  }

  hit(what: Obstacle, hard: number): Bit[] {
    const k = Math.min(1, hard / 14), rail = what === 'railing', wall = what === 'wall';
    const low = 1 - 0.19 * k, out = [this.bit('blow', 0, (0.12 + 0.8 * k) * (wall ? 1 : 0.72), low, low + 0.09)];
    if (wall && k > 0.2) out.push(this.bit('stones', 0.04, 0.38 * k, 0.85, 1.1));
    if (!wall) out.push(this.bit('clash', 0.01, (rail ? 0.62 : 0.28) * k, 0.8, 1.05));
    return out;
  }

  land({ hard, floor }: Pick<Landing, 'hard' | 'floor'>): Bit[] {
    const out: Bit[] = [], put = (...b: Parameters<Offs['bit']>) => { out.push(this.bit(...b)); }, k = Math.min(1, hard / HARD), { steel, stones, high, heavy } = ON[floor];
    put('blow', 0, (0.14 + 0.72 * k) * heavy, (1.06 - 0.18 * k) * high * 0.95, (1.06 - 0.18 * k) * high * 1.05);
    if (k > 0.2) put('clash', this.between(0, 0.03), 0.34 * k * steel, 0.78, 1);
    if (k > 0.35) put('stones', this.between(0.03, 0.08), 0.4 * k * stones, 0.85, 1.15);
    if (k > 0.6) put('blow', this.between(0.15, 0.23), 0.34 * k * heavy, high, high * 1.12); // it comes up again a little
    return out;
  }
}

/** Plays them, and the grinding. Until the file is there, or where it cannot be had, `plain` is called instead of the blows, and rail.ts scrapes. */
export class OffSound {
  private readonly open: GainNode;
  /** Through the floor and the glass of the cab: the weight as it is, the steel duller. */
  private readonly shut: BiquadFilterNode; private readonly heavy: BiquadFilterNode;
  private pieces?: AudioBuffer;
  private readonly offs = new Offs();
  /** The two loops, only while it slides, and what they go through. */
  private loops?: { grind: AudioBufferSourceNode; rattle: AudioBufferSourceNode }; private still = 0;
  private readonly gains: { grind: GainNode; rattle: GainNode }; private readonly tone: BiquadFilterNode;
  /** 1 as it has just come down, and less and less: whoever drives on like that does not want to hear it as loud for minutes. */
  private fresh = 0; private last = 0; /** It hops off its rails, and touches the street from then on. */ private down = 0;
  /** It catches on something, and lets go. */
  private grip = 1; private gripTo = 0;

  /** The blows go `to` where the crashes go, and the grinding into the `body` of the tram, where rail.ts sees to where one listens. */
  constructor(private readonly ctx: BaseAudioContext, to: AudioNode, body: AudioNode, private readonly plain: (level: number) => void, base = '/') {
    const gain = (next: AudioNode, v: number) => { const g = ctx.createGain(); g.gain.value = v; g.connect(next); return g; }, filter = (type: BiquadFilterType, f: number, next: AudioNode) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.connect(next); return b; };
    this.open = gain(to, DOWN); this.heavy = filter('lowshelf', 160, gain(to, DOWN * 0.9)); this.heavy.gain.value = 1; this.shut = filter('lowpass', 2600, this.heavy); this.shut.Q.value = 0.4;
    this.tone = filter('lowpass', 1500, body); this.tone.Q.value = 0.4; this.gains = { grind: gain(this.tone, 0), rattle: gain(this.tone, 0) };
    void (async () => {
      try { const reply = await fetch(base + OFF_FILE); if (reply.ok) this.pieces = await ctx.decodeAudioData(await reply.arrayBuffer()); } catch { /* the plain ones go on */ }
    })();
  }
  /** Whether it grinds by itself. */
  get ready(): boolean { return !!this.pieces; }

  leave(what: Leaving, inside: boolean): void { this.fresh = Math.min(1, 0.35 + Math.abs(what.fast) / WILD); this.down = this.ctx.currentTime + (what.drops[0] ?? 0); if (this.pieces) this.play(this.offs.leave(what), 1, inside); else this.plain(0.5); }
  land(what: Landing, inside: boolean): void { this.fresh = Math.max(this.fresh, Math.min(1, what.hard / HARD)); if (this.pieces) this.play(this.offs.land(what), what.level, inside); else this.plain(Math.min(0.9, what.hard / 13) * what.level); }
  hit(what: Obstacle, hard: number, level: number, inside: boolean): void {
    if (this.pieces) this.play(this.offs.hit(what, hard), level, inside);
    else this.plain(Math.min(0.9, hard / 14) * level);
  }
  private play(bits: readonly Bit[], level: number, inside: boolean): void {
    const { ctx, pieces } = this, now = ctx.currentTime;
    for (const b of bits) {
      const [from, long] = PIECES[b.part][b.n], src = ctx.createBufferSource(), g = ctx.createGain(), t = now + b.at;
      src.buffer = pieces!; src.playbackRate.value = b.rate; g.gain.value = b.level * level; src.connect(g).connect(inside ? this.shut : this.open);
      src.start(t, from, long); src.stop(t + long / b.rate + 0.02);
    }
  }

  /** Every frame: how fast it slides along on what, m/s; 0 on its rails, in the air, or in a pause. */
  slide(v: number, floor: Floor = 'asphalt'): void {
    const { ctx, pieces, gains } = this, t = ctx.currentTime, dt = Math.max(0, Math.min(0.1, t - this.last)), fast = t < this.down ? 0 : Math.abs(v); this.last = t;
    if (!fast) {
      if (!this.loops) return;
      glide(gains.grind.gain, 0, t, 0.05); glide(gains.rattle.gain, 0, t, 0.05); this.still += dt;
      if (this.still > 0.6) { this.loops.grind.stop(); this.loops.rattle.stop(); this.loops = undefined; }
      return;
    }
    if (!pieces) return;
    this.still = 0;
    if (!this.loops) {
      const run = (k: keyof typeof LOOPS) => { const src = ctx.createBufferSource(), [from, long] = LOOPS[k]; src.buffer = pieces; src.loop = true; src.loopStart = from; src.loopEnd = from + long; src.connect(gains[k]); src.start(t, from + Math.random() * long); return src; };
      this.loops = { grind: run('grind'), rattle: run('rattle') };
    }
    this.fresh *= Math.exp(-dt / 1.7);
    if ((this.gripTo -= dt) <= 0) { this.grip = Math.random() < 0.25 ? 1.25 : 0.65 + Math.random() * 0.45; this.gripTo = 0.12 + Math.random() * 0.45; }
    const on = ON[floor], push = Math.min(1.15, fast / 14) ** 0.8, soon = 0.07;
    glide(gains.grind.gain, push * (GRIND + FRESH * this.fresh) * on.grind * this.grip, t, soon);
    glide(gains.rattle.gain, push * (GRIND * 0.3 + FRESH * 0.6 * this.fresh) * on.rattle * (1.5 - 0.5 * this.grip), t, soon);
    glide(this.tone.frequency, on.pitch + on.rise * fast, t, 0.1);
    const pace = 0.7 + 0.45 * Math.min(1.3, fast / WILD); glide(this.loops.grind.playbackRate, pace, t, 0.1); glide(this.loops.rattle.playbackRate, 0.8 + 0.4 * (pace - 0.7), t, 0.1);
  }
}
