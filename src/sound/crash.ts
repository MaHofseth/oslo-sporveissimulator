/**
 * A car, a bicycle, a tree or a pole that is hit, as a chain of small sounds: the blow, sheet metal that crumples, glass, and later whatever its tumbling
 * brings. What there is, when, how high and how loud is thrown anew each time, so no two are alike. The pieces are in crashgrains.ts.
 */
import { CRASH_FILE, GRAINS, type Part } from './crashgrains';

/** `hard`: m/s. `level`: 0 to 1, less with the distance. `big`: a van. `rider`: somebody sat on it. `glass`: there is some in the wall. */
export interface Impact { what: 'car' | 'bike' | 'wall' | /** A pane that falls out. */ 'glass' | /** A trunk that cracks, a pole of steel, and leaves with thin twigs. */ 'wood' | 'pole' | 'leaves' | /** Somebody who is sent flying: a bump and no more. */ 'person'; glass?: boolean; how: 'hit' | 'land' | 'scrape'; hard: number; level: number; big?: boolean; rider?: boolean }
/** One piece: which, seconds from now, how loud, and how fast it is played. */
export interface Bit { part: Part; n: number; at: number; level: number; rate: number }

/** No sum of pieces ever gets above this: the loudest that a crash was before, its noise and its three tones on top of each other. */
export const LOUDEST = 0.7 + 0.25 * (1 + 1 / 2 + 1 / 3);
/** What comes in is taken down by this first, as a curve only has room for -1 to 1. Straight up to a half of the most there may be, and then bent over towards it. */
const TWICE = 4;
/** All of it a little down: the loudest of 48 hits at 50 to 80 km/h came to -19.5 LUFS with this, and the loudest of the old ones to -19.4. */
const DOWN = 0.78;
export const softly = (x: number): number => { const a = Math.abs(x) * TWICE, k = LOUDEST / 2; return Math.sign(x) * (a <= k ? a : k + k * Math.tanh((a - k) / k)); };

export class Crashes {
  private readonly last = new Map<Part, number>();
  constructor(private readonly random: () => number = Math.random) {}

  private between(a: number, b: number): number { return a + (b - a) * this.random(); }
  private chance(p: number): boolean { return this.random() < p; }
  /** Any piece but the one before. */
  private bit(part: Part, at: number, level: number, low = 0.88, high = 1.14): Bit {
    const all = GRAINS[part].length, was = this.last.get(part);
    let n = Math.floor(this.random() * (was === undefined ? all : all - 1));
    if (was !== undefined && n >= was) n++;
    this.last.set(part, n);
    return { part, n, at, level: level * this.between(0.8, 1), rate: this.between(low, high) };
  }

  plan({ what, how, hard, big, rider, glass }: Impact): Bit[] {
    const out: Bit[] = [], put = (...b: Parameters<Crashes['bit']>) => { out.push(this.bit(...b)); };
    const k = Math.min(1, hard / 14), low = big ? 0.72 : 0.86, high = big ? 0.92 : 1.12;
    if (how === 'scrape') put('scrape', 0, 0.05 + 0.13 * k, what === 'car' ? low : 1.2, what === 'car' ? high : 1.5);
    else if (what === 'car' && how === 'hit') {
      put('thump', 0, 0.3 + 0.3 * k, low * 0.9, high * 0.95);
      if (hard > 3.5) put('slam', this.between(0, 0.012), 0.12 + 0.5 * k, low, high);
      else put('bang', this.between(0, 0.02), 0.14, low, high);
      // It folds up in jerks: the most of them at once, and then fewer and fewer.
      const folds = Math.round(this.between(0.6, 1.8) + 5 * k), over = 0.1 + 0.5 * k;
      for (let i = 0; i < folds; i++) put('crumple', 0.015 + over * this.random() ** 1.6, (0.1 + 0.24 * k) * this.between(0.45, 1), low * 0.92, high * 1.08);
      if (hard > 6 && this.chance((hard - 5) / 5)) {
        put('glass', this.between(0.03, 0.12), 0.12 + 0.2 * k);
        if (this.chance(0.7)) put('glass', this.between(0.25, 0.6), 0.05 + 0.1 * k, 1, 1.3);
      }
      if (hard < 6 || this.chance(0.6)) put('scrape', this.between(0.1, 0.3) + 0.2 * k, 0.07 + 0.08 * k, low, high);
    } else if (what === 'glass') { // it goes at once, and then the cubes land, fewer and fewer
      put('glass', 0, 0.3 + 0.2 * k, 0.92, 1.1); put('glass', this.between(0.03, 0.08), 0.2 + 0.1 * k, 1, 1.25);
      for (let i = Math.round(this.between(3, 6)); i > 0; i--) put('glass', 0.25 + 0.75 * this.random() ** 1.5, this.between(0.04, 0.12), 1.15, 1.55);
    } else if (what === 'person') {
      put('thump', 0, (how === 'hit' ? 0.2 : 0.08) + 0.24 * k, 0.95, 1.35); put('soft', this.between(0, 0.03), 0.14 + 0.16 * k, 0.8, 1.15);
      if (how === 'hit' && k > 0.4) put('bang', this.between(0, 0.02), 0.08 + 0.1 * k, 0.9, 1.2);
    } else if (what === 'wall') { // a blow without any sheet metal in it, and then what has come loose, piece by piece: many small ones and few large
      put('thump', 0, 0.16 + 0.42 * k, 0.75 - 0.2 * k, 1 - 0.2 * k);
      if (k > 0.4) put('thump', this.between(0.02, 0.09), 0.2 + 0.25 * k, 0.55, 0.75);
      for (let i = Math.round(this.between(2, 5) + 13 * k); i > 0; i--) { const s = this.random() ** 2, late = this.between(0.22, 0.6 + 1.1 * k); put(s > 0.45 ? 'thump' : this.chance(0.55) ? 'soft' : 'rattle', late, (0.02 + 0.07 * k + 0.05 * s) * this.between(0.4, 1), 1.9 - s, 2.3 - s); }
      if (glass) for (let i = Math.round(1 + 2.5 * k); i > 0; i--) put('glass', this.between(0, 0.1 + 0.7 * k), 0.09 + 0.16 * k, 0.95, 1.3);
    } else if (what === 'wood') { // it cracks, once and then faster and faster, and gives in with a last thud
      const land = how === 'land', deep = big ? 0.8 : 1.05;
      put('thump', 0, (land ? 0.2 : 0.16) + 0.34 * k, 0.55 * deep, 0.75 * deep);
      if (!land) for (let i = Math.round(3 + 5 * k), t = 0; i > 0; i--) { put(this.chance(0.6) ? 'bang' : 'slam', t, (0.09 + 0.2 * k) * this.between(0.5, 1), 1.5 * deep, 2.1 * deep); t += this.between(0.012, 0.03) + 0.016 * i * this.random(); }
      for (let i = Math.round(this.between(2, 4) + 3 * k); i > 0; i--) put(this.chance(0.6) ? 'soft' : 'rattle', this.between(0.05, 0.5), 0.03 + 0.07 * k, 0.7, 1.1);
    } else if (what === 'leaves') {
      put('soft', 0, 0.12 + 0.16 * k, 0.8, 1); for (let i = Math.round(3 + 3 * k); i > 0; i--) put(this.chance(0.7) ? 'soft' : 'rattle', this.between(0.02, 0.35), 0.03 + 0.05 * k, 1.1, 1.6);
    } else if (what === 'pole') { // a clang that rings, lower for a heavy one, and once more when it comes down
      const land = how === 'land', deep = big ? 0.6 : 1, h = land ? Math.min(1, hard / 7) : k;
      put('bell', 0, (land ? 0.1 : 0.16) + 0.2 * h, 0.72 * deep, 0.95 * deep); put('frame', this.between(0, 0.015), 0.16 + 0.3 * h, 0.7 * deep, 0.95 * deep);
      if (!land) put('thump', 0, 0.12 + 0.26 * h, 0.8 * deep, deep);
      for (let i = Math.floor(this.between(0.5, 1.8) + 1.5 * h); i > 0; i--) put(this.chance(0.4) ? 'bell' : 'frame', this.between(0.05, 0.4), (0.05 + 0.12 * h) * this.between(0.5, 1), 0.8 * deep, 1.2 * deep);
      if (glass) for (let i = Math.round(1 + 3 * h); i > 0; i--) put('glass', this.between(0, 0.35), 0.1 + 0.18 * h, 0.95, 1.3);
    } else if (what === 'car') {
      const h = Math.min(1, hard / 7);
      put('bang', 0, 0.12 + 0.36 * h, low, high);
      if (h > 0.35 || this.chance(0.4)) put('thump', this.between(0, 0.015), 0.12 + 0.34 * h, low, high);
      for (let i = Math.floor(this.between(0, 1) + 2.4 * h); i > 0; i--) put('crumple', this.between(0.01, 0.22), 0.06 + 0.16 * h, low, high * 1.1);
      if (h > 0.4 && this.chance(0.35)) put('glass', this.between(0.02, 0.2), 0.05 + 0.08 * h, 1, 1.3);
    } else {
      const hit = how === 'hit', h = hit ? k : Math.min(1, hard / 5);
      put('frame', 0, (hit ? 0.22 : 0.14) + 0.3 * h, 0.9, 1.25);
      for (let i = Math.floor(this.between(0.4, 1.6) + 2 * h); i > 0; i--) put('frame', this.between(0.03, 0.12 + 0.25 * h), (0.08 + 0.2 * h) * this.between(0.5, 1), 0.95, 1.35);
      if (this.chance(0.75)) put('rattle', this.between(0.05, 0.16), 0.08 + 0.1 * h, 0.9, 1.2);
      if (this.chance(hit ? 0.4 : 0.15)) put('bell', this.between(0.01, 0.12), 0.05 + 0.06 * h, 0.95, 1.08);
      if (hit) put('thump', 0, 0.05 + 0.1 * h, 1, 1.25);
      if (rider) put('soft', this.between(0.01, 0.05), 0.12 + 0.1 * h, 0.9, 1.1); // a bump and no more: nobody is ever hurt
    }
    return out;
  }
}

/** Plays them. Until the file is there, or where it cannot be had, `plain` is called instead. */
export class CrashSound {
  /** All goes in here, and is rounded off if much comes at once. */
  readonly open: GainNode;
  /** Behind the glass of the cab: duller, and with more of the blow through the floor. */
  private readonly shut: BiquadFilterNode;
  private pieces?: AudioBuffer;
  private readonly crashes = new Crashes();
  private scraped = 0;

  constructor(private readonly ctx: BaseAudioContext, to: AudioNode, private readonly plain: (level: number) => void, base = '/') {
    const top = ctx.createWaveShaper(); top.curve = Float32Array.from({ length: 2049 }, (_, i) => softly((i - 1024) / 1024));
    this.open = ctx.createGain(); this.open.gain.value = DOWN / TWICE;
    this.shut = ctx.createBiquadFilter(); this.shut.type = 'lowpass'; this.shut.frequency.value = 1500; this.shut.Q.value = 0.4;
    this.shut.connect(this.open); this.open.connect(top).connect(to);
    void (async () => {
      try {
        const reply = await fetch(base + CRASH_FILE);
        if (reply.ok) this.pieces = await ctx.decodeAudioData(await reply.arrayBuffer());
      } catch { /* the plain ones go on */ }
    })();
  }

  play(i: Impact, inside: boolean): void {
    const { ctx, pieces } = this, now = ctx.currentTime;
    if (i.how === 'scrape') { if (now < this.scraped || !pieces) return; this.scraped = now + 0.3 + Math.random() * 0.3; }
    if (!pieces) return this.plain(i.level * Math.min(1, 0.3 + i.hard / 16) * (i.what === 'car' ? 1 : 0.4));
    for (const { part, n, at, level, rate } of this.crashes.plan(i)) {
      const [from, long] = GRAINS[part][n], src = ctx.createBufferSource(), g = ctx.createGain(), t = now + at;
      src.buffer = pieces; src.playbackRate.value = rate;
      g.gain.value = level * i.level * (inside ? (part === 'thump' ? 1.35 : 0.9) : 1);
      src.connect(g).connect(inside ? this.shut : this.open);
      src.start(t, from, long); src.stop(t + long / rate + 0.02);
    }
  }
}
