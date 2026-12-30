/**
 * How a tram or a train is driven on a touch screen: one lever for power and brake under one thumb, and under the other the one thing that is needed just
 * now, the bell, and a small sheet with all the rest. The next points come up beside them (`#points`, src/hud.ts). With a mouse none of this is there.
 */
import './pad.css';
import { language, say } from '../words';
import { DOWN, END, FULL, Hold, placeOf, rests, TOP } from './lever';
import { need, SETTLES, type Moment, type Need } from './now';
import { sign, type Sign } from './signs';

export interface PadHost {
  /** Does what a key does, with the hand on the desk going along. */
  press(key: string): void;
  /** The controller goes to a step, -6 to 5. */
  lever(step: number): void;
  bell(on: boolean): void;
  points(option: number): void;
}
export interface Shown extends Omit<Moment, 'stop' | 'stood'> {
  /** Where the controller stands, -6 to 5. */ step: number;
  /** Opening the doors serves a stop. */ atStop: boolean;
  /** Metres it has come. */ s: number;
  /** Seconds until all are on board. */ boarding: number;
  /** The super boost or the super brake is on: they move the controller themselves. */ pushed: boolean;
}

const NEEDS: Record<Need, { key: string; word: string }> = {
  open: { key: 'KeyD', word: 'Open' }, close: { key: 'KeyD', word: 'Close' }, ends: { key: 'KeyR', word: 'Change ends' }, seat: { key: 'KeyV', word: 'Get up' },
};
/** What is on the sheet: the sign, the words, and the key that does the same. */
const REST: readonly [Sign, string, string?][] = [
  ['camera', 'Camera', 'KeyC'], ['wave', 'Wave'], ['things', 'Inventory', 'KeyQ'], ['travel', 'Fast travel', 'KeyG'], ['fetch', 'Get a vehicle', 'KeyP'],
  ['doors', 'Doors', 'KeyD'], ['ends', 'Change ends', 'KeyR'], ['seat', 'Leave the seat', 'KeyV'], ['off', 'Leave the tracks', 'KeyJ'], ['sides', 'Switch sides', 'sides'],
];
/** The handle and what is left round it, px; the rest of the lever is its way (pad.css). */
const HANDLE = 44, ROUND = 8;
const LEFT = 'oslo-tram-sim.left', USED = 'oslo-tram-sim.lever';
const kept = (key: string): boolean => { try { return localStorage.getItem(key) === '1'; } catch { return false; } };
const keep = (key: string, on: boolean): void => { try { localStorage.setItem(key, on ? '1' : '0'); } catch { /* no storage: only for now */ } };
const tick = (ms: number): void => { try { navigator.vibrate?.(ms); } catch { /* not allowed */ } };

/** After a touch the browser sends a click of its own, which would land on whatever the tap has just opened there: the wheel, or the list of vehicles. */
const noClick = (el: HTMLElement): void => el.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); });

/** A tap that also counts while another finger is down, for which browsers send no click. `click` alone is for whoever has no finger on it. */
export function tappable(el: HTMLElement, tapped: (e: Event) => void): void {
  let from: number | undefined, done = -Infinity;
  noClick(el);
  el.addEventListener('pointerdown', (e) => { from = e.pointerId; });
  el.addEventListener('pointercancel', () => { from = undefined; });
  el.addEventListener('pointerup', (e) => {
    if (from !== e.pointerId) return;
    from = undefined;
    const { left, right, top, bottom } = el.getBoundingClientRect();
    if (e.clientX >= left && e.clientX <= right && e.clientY >= top && e.clientY <= bottom) { done = e.timeStamp; tapped(e); }
  });
  el.addEventListener('click', (e) => { if (e.timeStamp - done > 700) tapped(e); });
}

export class Pad {
  /** A finger is what one points with. It may change, as when a tablet gets a mouse. */
  private readonly coarse = matchMedia('(pointer: coarse)');
  private readonly el = document.createElement('div');
  private readonly rail: HTMLElement;
  private readonly needed: HTMLButtonElement;
  private readonly sheet: HTMLElement;
  private readonly steps: HTMLElement[];
  private hold?: Hold;
  private finger?: number;
  private middle = 0;
  private last?: Shown;
  private shown = '';
  private want?: Need;
  private changed = -Infinity;
  /** Where the doors were open last. */
  private halted?: number;
  /** When it last rolled, ms. */
  private rolled = 0;
  private tongue?: string;

  constructor(root: HTMLElement, private readonly host: PadHost) {
    const { el } = this, words = (word: string) => `<span data-say="${word}"></span>`;
    el.id = 'pad';
    el.innerHTML = `<div class="lever" role="slider" aria-orientation="vertical" aria-valuemin="${END}" aria-valuemax="${TOP}"><div class="way">${Array.from({ length: TOP - FULL + 1 }, (_, i) => TOP - i).map((n) => `<i style="--n:${placeOf(n)}"${n ? '' : ' class="zero"'}></i>`).join('')}<b class="end" style="--n:${-DOWN}">STOP</b><b class="handle"></b></div><em>${words('Power')}${words('Brake')}</em></div>
<div class="super"><button type="button" class="use"><span></span></button><button type="button" class="boost">${sign('boost')}</button><button type="button" class="superbrake">${sign('superbrake')}</button></div>
<div class="thumb"><button type="button" class="needed" hidden>${sign('open')}<span></span></button><button type="button" class="bell">${sign('bell')}</button><button type="button" class="more" aria-expanded="false">${sign('more')}</button></div>
<div class="rest" hidden>${REST.map(([id, word, key]) => `<button type="button" class="${id}"${key ? ` data-does="${key}"` : ''}>${sign(id)}${words(word)}</button>`).join('')}</div>`;
    const $ = <T extends HTMLElement>(q: string) => el.querySelector<T>(q)!;
    this.rail = $('.lever'); this.needed = $('.needed'); this.sheet = $('.rest'); this.steps = [...el.querySelectorAll<HTMLElement>('.way i')];
    root.append(el);
    root.classList.toggle('lefty', kept(LEFT)); el.classList.toggle('known', kept(USED));

    this.rail.addEventListener('pointerdown', (e) => this.take(e));
    this.rail.addEventListener('pointermove', (e) => { if (e.pointerId === this.finger) this.moved(this.middle - e.clientY); });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) this.rail.addEventListener(end, (e) => { if (e.pointerId === this.finger) this.drop(); });
    let wide = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; this.drop(); } }); // the phone was turned, and the thumb is somewhere else on it now

    tappable(this.needed, (e) => { if (this.want && e.timeStamp - this.changed > SETTLES) host.press(NEEDS[this.want].key); });
    const bell = $('.bell');
    bell.addEventListener('pointerdown', (e) => { host.bell(true); try { bell.setPointerCapture(e.pointerId); } catch { /* a very quick tap */ } });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) bell.addEventListener(end, () => host.bell(false));
    tappable($('.more'), () => this.open(!!this.sheet.hidden));
    for (const b of this.sheet.querySelectorAll<HTMLElement>('button')) tappable(b, () => {
      const { does } = b.dataset;
      if (does === 'sides') { const on = root.classList.toggle('lefty'); keep(LEFT, on); this.drop(); } else if (does) host.press(does);
      this.open(false);
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press
  }

  /** The points in the panel are taken with a second finger, too. */
  points(panel: HTMLElement): void {
    let from: HTMLElement | undefined;
    noClick(panel);
    const at = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('button');
    panel.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') from = at(e) ?? undefined; });
    panel.addEventListener('pointerup', (e) => { const b = at(e); if (b && from && e.pointerType === 'touch') this.host.points(Number(b.dataset.option)); from = undefined; });
    panel.addEventListener('pointercancel', () => { from = undefined; });
  }

  /** The sheet with the rest. */
  open(on: boolean): void { this.sheet.hidden = !on; const more = this.el.querySelector('.more')!; more.setAttribute('aria-expanded', String(on)); more.innerHTML = sign(on ? 'shut' : 'more'); }

  private take(e: PointerEvent): void {
    if (this.finger !== undefined || !this.last) return;
    const { top, height } = this.rail.querySelector('.way')!.getBoundingClientRect(), unit = (height - HANDLE - ROUND) / (UP_DOWN);
    this.middle = top + ROUND / 2 + HANDLE / 2 + placeOf(TOP) * unit;
    this.finger = e.pointerId;
    try { this.rail.setPointerCapture(e.pointerId); } catch { /* a very quick tap */ }
    const was = this.last.step;
    this.hold = new Hold(this.middle - e.clientY, was, unit, HANDLE / 2 + 6);
    this.rail.classList.add('held');
    this.put(was);
  }
  private moved(up: number): void { const { hold } = this; if (!hold) return; const was = hold.step; hold.move(up); this.put(was); }
  /** The controller follows the thumb. */
  private put(was: number): void {
    const { step, handle } = this.hold!;
    this.rail.style.setProperty('--at', handle.toFixed(3));
    if (step === was) return;
    tick(step === END || was === END ? 30 : step === 0 ? 14 : 7);
    this.host.lever(step);
  }
  /** The thumb is gone, whether it was lifted, taken by a call, or the game was paused. */
  drop(): void {
    const { hold } = this;
    if (!hold) return;
    this.hold = this.finger = undefined;
    this.rail.classList.remove('held');
    this.host.lever(rests(hold.step, this.last?.v ?? 0));
    if (!this.el.classList.contains('known')) { this.el.classList.add('known'); keep(USED, true); }
    this.shown = '';
  }

  /** Once a frame while a tram is driven. */
  update(now: Shown): void {
    const { rail, needed } = this, was = this.last;
    this.last = now;
    if (!this.coarse.matches) return;
    if (this.tongue !== language()) this.word();
    if (this.hold && was?.pushed && !now.pushed) this.host.lever(this.hold.step); // the thumb is still there
    if (now.doorsOpen && !now.v) this.halted = now.s; else if (now.v) this.halted = undefined;

    const step = this.hold && !now.pushed ? this.hold.step : now.step, hold = step === 1;
    if (now.v) this.rolled = performance.now();
    const want = need({ ...now, stood: (performance.now() - this.rolled) / 1000, stop: now.atStop || this.halted === now.s }), wait = want === 'close' ? Math.ceil(now.boarding) : 0;
    const key = `${step}|${!!this.hold}|${want}|${wait}|${now.atStop}|${this.tongue}`;
    if (key === this.shown) return;
    this.shown = key;
    rail.dataset.does = step === END ? 'end' : hold ? 'hold' : step > 0 ? 'power' : step < 0 ? 'brake' : '';
    rail.setAttribute('aria-valuenow', String(step));
    if (!this.hold) rail.style.setProperty('--at', String(placeOf(step)));
    this.steps.forEach((i, k) => { const n = TOP - k; i.classList.toggle('on', n > 0 ? step >= n : n < 0 && step <= n); });
    if (want !== this.want) {
      this.want = want; this.changed = performance.now();
      needed.hidden = !want;
      if (want) needed.firstElementChild!.outerHTML = sign(want);
    }
    if (!want) return;
    needed.classList.toggle('ready', (want === 'open' && now.atStop) || (want === 'close' && !wait));
    const word = needed.lastElementChild!, text = wait ? `${wait} s` : say(NEEDS[want].word);
    if (word.textContent !== text) word.textContent = text;
    needed.setAttribute('aria-label', say(NEEDS[want].word));
  }

  private word(): void {
    this.tongue = language();
    for (const s of this.el.querySelectorAll<HTMLElement>('[data-say]')) s.textContent = say(s.dataset.say!);
    for (const [q, name] of [['.lever', 'Power and brake'], ['.boost', 'Super boost'], ['.superbrake', 'Super brake'], ['.bell', 'Bell'], ['.more', 'More']]) this.el.querySelector(q)!.setAttribute('aria-label', say(name));
  }
}
const UP_DOWN = placeOf(TOP) - placeOf(END);
