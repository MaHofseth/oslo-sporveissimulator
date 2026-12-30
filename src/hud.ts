import { numberOf } from './oldlines';
import { suburban } from './sim/rules';
import type { NetworkData } from './map';
import { Minimap } from './minimap';
import { kr, type Sale } from './shop/sale';
import { STOP_WINDOW, type Notice, type Service } from './sim/service';
import { say, written, language } from './words';

const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!;
const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function text(el: HTMLElement, value: string): void { if (el.textContent !== value) el.textContent = value; }
/** The stretch that the row of dots covers: this trip, wherever on the line it starts. */
const span = ({ route }: Service) => { const first = route[0]?.s ?? 0; return { first, length: (route.at(-1)?.s ?? first + 1) - first || 1 }; };
const ARROW = { left: '↰', straight: '↑', right: '↱' } as const;

export class Hud {
  private el = {
    root: $('#hud'), line: $('#line'), next: $('#next'), name: $('#next-name'), info: $('#next-info'), speed: $('#speed'), kmh: $('#speed b'), limit: $('#limit'), ahead: $('#ahead'),
    notches: $('#notches'), notices: $('#notices'),
  };
  private points = document.createElement('section');
  private pointsShown = '';
  /** The player has no keys and no mouse, but the pad (src/touch/pad.ts). */
  private readonly touch = matchMedia('(pointer: coarse)');
  readonly map: Minimap;
  private company = document.createElement('section');
  private tip = document.createElement('p');
  private basket = document.createElement('section');
  private basketShown = '';
  private offer = document.createElement('p');
  private dot = $('#dot');
  private choice = document.createElement('p');
  /** Set by main: the player clicked an option. */
  onPoints: (option: number) => void = () => {};

  private first = false;
  private held?: { id: string; use: string; aims: boolean };
  private riding?: string;

  constructor(net: NetworkData) {
    const buttons = written(this.el.root), report = written($('#report'));
    const translate = () => {
      buttons(); report(); this.el.root.lang = language();
      this.pointsShown = this.basketShown = '';
      this.look(this.first, !this.dot.hidden);
      if (this.held) this.holds(this.held);
      if (this.riding) this.ride(this.riding);
    };
    document.addEventListener('languagechange', translate);
    translate();
    for (let n = 5; n >= -5; n--) { const i = document.createElement('i'); if (n === 0) i.className = 'zero'; this.el.notches.append(i); }
    this.map = new Minimap(net);
    this.points.id = 'points';
    this.points.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (b) { this.onPoints(Number(b.dataset.option)); b.blur(); }
    });
    this.company.id = 'company';
    this.company.innerHTML = '<p><b></b><span></span></p><p><b></b><span></span></p>';
    this.tip.id = 'tip'; this.tip.hidden = true;
    this.basket.id = 'basket'; this.basket.hidden = true; this.offer.id = 'offer'; this.offer.hidden = true; this.choice.id = 'picked'; this.choice.hidden = true;
    this.choice.addEventListener('animationend', () => { this.choice.hidden = true; });
    this.el.root.append(this.map.canvas, this.points, this.company, this.basket, this.offer, this.choice, this.tip);
  }

  begin(service: Service): void {
    this.el.notices.replaceChildren();
    const { first, length } = span(service);
    this.el.line.hidden = service.mode.kind === 'free';
    this.el.line.replaceChildren(...service.route.map((r) => {
      const li = document.createElement('li');
      li.style.left = `${((r.s - first) / length) * 100}%`;
      li.title = r.site.name;
      return li;
    }));
    this.el.root.classList.remove('car'); this.walk(false);
    this.show(true);
  }

  /** The same for a shift in the van. */
  beginCar(): void {
    this.el.notices.replaceChildren();
    this.el.root.classList.remove('cab'); this.el.root.classList.add('car'); this.walk(false);
    this.points.hidden = true;
    this.show(true);
  }

  /** Which way to look and point is on. The dot stands in the middle while the mouse is locked. */
  look(first: boolean, locked: boolean): void {
    this.first = first;
    for (const b of document.querySelectorAll<HTMLElement>('.look-mode')) {
      b.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true">${first ? '<circle cx="8" cy="8" r="5"/><path d="M8 0v4M8 12v4M0 8h4M12 8h4"/>' : '<path d="M4 1.5v11l3-2.6 1.9 4.4 1.9-.8L8.9 9.2h4z"/>'}</svg>${first ? say('First person') : say('Mouse mode')} <kbd>N</kbd>`;
      b.title = first ? say('The mouse turns the view. Change to a free cursor') : say('The cursor is free, drag to look. Change to first person');
    }
    this.dot.hidden = !locked;
  }
  /** The dot grows while a click would do something. From outside there is nothing to click, so it is `shown` only by those who look with their own eyes. */
  ready(on: boolean, shown = true): void { this.dot.classList.toggle('on', on); this.dot.classList.toggle('off', !shown); }

  /** Says what the thing under the pointer is for. */
  label(text?: string, x = 0, y = 0): void {
    this.tip.hidden = !text;
    if (!text) return;
    if (this.tip.textContent !== text) this.tip.textContent = text;
    this.tip.style.translate = `${Math.min(x + 14, innerWidth - 220)}px ${Math.max(8, y - 38)}px`;
  }

  updateCar(car: { kmh: number; near: { name: string; away: number }; tram: { line: string; to: string; away: number; note: string; sort: string } }, paused: boolean): void {
    const e = this.el, round = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`), [line, away] = this.company.children;
    text(e.kmh, String(Math.round(car.kmh)));
    e.speed.classList.remove('over');
    text(e.name, car.near.name);
    text(e.info, paused ? say('Paused') : car.near.away < 45 ? say('At the stop') : say('{} to the stop', round(car.near.away)));
    e.next.classList.remove('here');
    text(line.children[0] as HTMLElement, car.tram.line ? say('Line {}', numberOf(car.tram.line)) : say('Your {}', say(car.tram.sort))); text(line.children[1] as HTMLElement, car.tram.to && say('to {}', car.tram.to));
    text(away.children[0] as HTMLElement, car.tram.away ? round(car.tram.away) : say('On board')); text(away.children[1] as HTMLElement, car.tram.note);
  }

  /** Switches between the panels for the vehicle and those for going on foot, which are the van's with a few changes. */
  walk(on: boolean, tram = false): void { const { classList } = this.el.root; classList.toggle('foot', on); if (tram) { classList.toggle('car', on); classList.remove('cab'); } this.basket.hidden = this.offer.hidden = true; this.basketShown = ''; }
  /** On a bicycle or a scooter, or off it again: its speed, and buttons of its own. */
  ride(what?: string): void { this.riding = what; this.el.root.classList.toggle('ride', !!what); if (what) { this.el.root.classList.add('foot'); text($('#ride-go'), what === 'bike' ? say('Pedal') : say('Go')); } }
  /** At the wheel of a car from the menu, or out of it again: the van's buttons, and its beacon only where there is one. */
  wheels(on: boolean, beacon = false): void { const { classList } = this.el.root; classList.toggle('beaconless', on && !beacon); if (on) { classList.add('car'); classList.remove('foot', 'cab'); this.offer.hidden = true; } }
  /** Something in the hand, with a button that says what using it does, and crosshairs if it is for aiming. */
  holds(what?: { id: string; use: string; aims: boolean }): void { this.held = what; const { classList } = this.el.root; classList.toggle('holds', !!what); classList.toggle('waves', what?.id === 'wave'); classList.toggle('gun', !!what?.aims); if (what) for (const s of document.querySelectorAll<HTMLElement>('.use span')) text(s, say(what.use)); }
  /** The picture is what the player sees with their own eyes, so there is something to aim with. */
  eyes(on: boolean): void { this.el.root.classList.toggle('eyes', on); }
  /** Shows the name of what was picked for a moment. */
  picked(name: string): void { const { choice } = this; choice.textContent = say(name); const small = document.createElement('small'); small.textContent = say('Scroll, or hold the button, to change'); choice.append(small); choice.hidden = false; choice.style.animation = 'none'; void choice.offsetWidth; choice.style.animation = ''; }
  /** On foot: where one is, what E does right now, and V beside the driver's seat, whether there is a `seat` for V to go to at all, and the records in the hand. */
  updateWalk(place: string, offers: { E?: string; V?: string }, sale: Sale, seat = true): void {
    if (place) { text(this.el.name, 'Big Dipper'); text(this.el.info, place); }
    const on = (['E', 'V'] as const).filter((k) => offers[k]), shown = on.map((k) => k + offers[k]).join('|');
    this.offer.hidden = !shown; $('#to-seat').hidden = !seat;
    if (shown && this.offer.dataset.text !== shown) {
      this.offer.dataset.text = shown;
      this.offer.replaceChildren(...on.map((k) => { const row = document.createElement('div'), b = document.createElement('kbd'); b.textContent = k; row.append(b, offers[k]!); return row; }));
    }
    const key = `${sale.hand.map((r) => r.id)}|${sale.bought.length}|${sale.rung}`;
    if (key === this.basketShown) return;
    this.basketShown = key;
    $('#put-back').hidden = !sale.hand.length;
    this.basket.hidden = !sale.hand.length && !sale.bought.length;
    const row = (a: string, b: string, cls = '') => { const p = document.createElement('p'), s = document.createElement('span'), n = document.createElement('b'); p.className = cls; s.textContent = a; n.textContent = b; p.append(s, n); return p; };
    this.basket.replaceChildren(...sale.hand.map((r) => row(`${r.artist} – ${r.title}`, kr(r.price))), ...(sale.hand.length ? [row(sale.rung ? say('At the till') : say('To pay at the till'), kr(sale.total), 'total')] : []), ...(sale.bought.length ? [row(say('In your bag: {}', sale.bought.length), say('{} paid', kr(sale.spent)), 'bag')] : []));
  }

  show(on: boolean): void {
    // During a drive the picture also fills the strip beside a phone's notch; the start menu stays out of it.
    document.querySelector('meta[name=viewport]')?.setAttribute('content', `width=device-width, initial-scale=1${on ? ', viewport-fit=cover' : ''}`);
    this.el.root.hidden = !on; this.el.root.classList.remove('loose', 'arriving');
  }
  /** While the tram comes in by itself there is nothing to press and nothing to read but the notices. */
  arriving(on: boolean): void { this.el.root.classList.toggle('arriving', on); }

  /** No tips and no praise: they are in the way of the view, and the keys are in the menu. */
  notice({ text: t, tone, must }: Notice): void {
    if (tone !== 'bad' && !must) return;
    const p = document.createElement('p');
    p.className = tone; p.textContent = t;
    p.addEventListener('animationend', () => p.remove());
    this.el.notices.append(p);
    while (this.el.notices.children.length > 3) this.el.notices.firstChild!.remove();
  }

  update(service: Service, autopilot: boolean, paused: boolean): void {
    const { tram, path, current: stop } = service, e = this.el, free = service.mode.kind === 'free', loose = !!service.loose;
    e.root.classList.toggle('loose', loose);
    text(e.kmh, String(Math.round(tram.kmh)));
    e.speed.classList.toggle('over', !loose && tram.kmh > service.limit + 4);
    text(e.limit, String(service.limit));
    const spot = path.pose(tram.s), metro = !!path.network.data.edges[path.locate(tram.s).edge]?.third;
    e.limit.classList.toggle('road', !metro && !suburban(spot.x, spot.z)); e.limit.classList.toggle('metro', metro);

    const coming = path.nextLimit(tram.s), sig = service.nextSignal, notes: string[] = [];
    if (coming && coming.s - tram.s < 200 && coming.v !== path.limit(tram.s)) notes.push(say('{} in {} m', coming.v, Math.round(coming.s - tram.s)));
    if (sig && sig.s - tram.s < 200) notes.push(say('Signal {} in {} m', { stop: say('at stop'), ready: say('about to clear'), go: say('clear'), ending: say('about to stop') }[sig.aspect], Math.max(0, Math.round(sig.s - tram.s))));
    if (path.deadEnd && path.end - tram.s < 150) notes.unshift(say('Track ends in {} m', Math.max(0, Math.round(path.end - tram.s))));
    if (loose) notes.length = 0;
    if (!tram.powered && !loose) notes.unshift(tram.armUp ? (tram.cut ? say('No power: the main breaker is open') : say('Power on its way')) : metro ? say('No power: the main breaker is open') : say('No power: the pantograph is down'));
    if (tram.superbrake && tram.v > 0) notes.unshift(say('Super brake'));
    else if (tram.slipping) notes.unshift(say('Wheels slipping: ease off'));
    else if (tram.sanding) notes.unshift(say('Sanding'));
    // The first notch of power holds the speed (src/sim/tram.ts).
    if (tram.cruise !== undefined) notes.push(say('Holding {} km/h', Math.round(tram.cruise * 3.6)));
    else if (tram.notch === 1 && tram.v === 0 && !autopilot && !loose && !tram.emergency && !tram.doorsOpen) notes.push(this.touch.matches ? say('Push further to set off') : say('This notch holds the speed: W again to set off'));
    text(e.ahead, notes.slice(0, 2).join('\n')); // a line each

    [...e.notches.children].forEach((c, i) => {
      const n = 5 - i;
      if (n === 0) return;
      const on = tram.emergency ? n < 0 : n > 0 ? tram.notch >= n : tram.notch <= n;
      c.className = !on ? '' : tram.emergency ? 'emergency' : n > 0 ? (n === 1 && tram.cruise !== undefined ? 'hold' : 'power') : 'brake';
    });

    const d = service.toStop, here = service.atStop && Math.abs(d) <= STOP_WINDOW;
    text(e.name, loose ? say('Off the tracks') : stop?.site.name ?? (free ? say('Free roam') : say('End of the line')));
    const info = paused ? say('Paused') : !tram.doorsOpen && tram.doors > 0 ? say('Doors closing') : tram.boards ? (loose ? say('Doors open') : service.boarding > 0 ? say('Boarding, {} s', Math.ceil(service.boarding)) : say('Ready: close the doors'))
      : loose ? say('Steer with A and D. J puts you back') : !stop ? say('No stop ahead on this track') : here ? say('Open the doors') : d < 0 ? say('{} m past the marker', Math.abs(d).toFixed(0))
      : d < 100 ? say('{} m to the marker', d.toFixed(1)) : `${Math.round(d / 10) * 10} m`;
    text(e.info, [info, tram.wild && tram.doorsOpen && say('Doors open'), service.stopRequested && say('Stop requested'), autopilot && say('Autopilot')].filter(Boolean).join(' · '));
    e.next.classList.toggle('here', here || (tram.boards && service.boarding === 0));

    e.line.hidden = free;
    if (!free) {
      const { first, length } = span(service);
      e.line.style.setProperty('--done', `${Math.max(0, Math.min(100, ((tram.s - first) / length) * 100)).toFixed(1)}%`);
      service.results.forEach((r, i) => { if (e.line.children[i]) e.line.children[i].className = r.skipped ? 'skipped' : r.error === null ? 'missed' : 'done'; });
    }
    this.drawPoints(service, free);
  }

  /** The next points, with one button per way they can lie. On a line they matter less, so they show up later. */
  private drawPoints(service: Service, free: boolean): void {
    const ahead = service.points, p = ahead && (free || ahead.s - service.tram.s < 200) ? ahead : undefined;
    this.points.hidden = !p;
    if (!p) { this.pointsShown = ''; return; }
    const key = `${p.s}|${p.chosen}|${p.locked}|${p.options.length}`;
    if (key !== this.pointsShown) {
      this.pointsShown = key;
      // The same lamps as on the signal by the track: a slant for the way they lie, five for locked.
      const head = document.createElement('p'), lamps = document.createElement('i'), lit = p.locked ? [0, 2, 4, 6, 8] : p.chosen ? [2, 4, 6] : [0, 4, 8];
      for (let i = 0; i < 9; i++) { const l = document.createElement('i'); if (lit.includes(i)) l.className = 'lit'; lamps.append(l); }
      head.append(lamps, document.createElement('span'));
      const options = p.options.map((o, i) => {
        const b = document.createElement('button');
        b.dataset.option = String(i);
        b.disabled = p.locked;
        b.setAttribute('aria-pressed', String(i === p.chosen));
        const arrow = document.createElement('b'), way = o.bend === undefined ? o.turn : 'straight', to = document.createElement('span'), lines = document.createElement('small');
        arrow.textContent = ARROW[way]; arrow.className = way; if (o.bend !== undefined) arrow.style.rotate = `${o.bend.toFixed(2)}rad`; // on the old tracks it points where the way leads
        to.textContent = o.towards === 'End of track' ? say('End of track') : o.towards; lines.textContent = i === p.plan ? say('Your line') : o.lines.length ? say('Line {}', o.lines.join(', ')) : say('No service');
        b.append(arrow, to, lines);
        return b;
      });
      const row = document.createElement('div');
      row.append(...options);
      this.points.replaceChildren(head, row);
    }
    const m = Math.max(0, Math.round((p.s - service.tram.s) / 5) * 5);
    text(this.points.firstElementChild!.lastElementChild as HTMLElement, this.touch.matches ? (p.locked ? say('{} m, locked', m) : `${m} m`) : p.locked ? say('Points locked, {} m', m) : say('Points in {} m: ← → to set', m));
  }

  report(service: Service, usedAutopilot: boolean): void {
    $('#summary').textContent = say('Driven in {}. {} s over the limit, {} signals passed at stop, {} rough moments.{}{}', mmss(service.time), Math.round(service.speeding), service.redsPassed, service.rough, usedAutopilot ? say(' The autopilot drove some of this.') : '', service.travelled ? say(' Fast travel was used.') : '');
    $('#report tbody').replaceChildren(...service.results.slice(1).map((r) => {
      const tr = document.createElement('tr'), late = Math.round(r.late);
      const cells = [r.name, r.skipped ? say('skipped') : r.error === null ? say('missed') : `${Math.abs(r.error).toFixed(1)} m`, r.error === null ? '' : late > 0 ? say('{} s late', late) : say('{} s early', -late)];
      tr.append(...cells.map((c) => { const td = document.createElement('td'); td.textContent = c; return td; }));
      return tr;
    }));
    $<HTMLDialogElement>('#report').showModal();
  }
}
