/** The menu while the game stands still: go on, the settings, somewhere else, another vehicle, one more to ride or drive beside the player, or back to the start menu. What each of them does is up to the game. */
import './pause.css';
import { MAKES } from './car/makes';
import { sideOf } from './departure';
import { nameOf, VEHICLES, type Choosable } from './livery';
import { say } from './words';

export interface PauseHost {
  resume(): void;
  settings(): void;
  teleport(): void;
  /** Resolves when the other vehicle stands there, ready to be seen. */
  swap(to: Choosable): Promise<void>;
  /** One more beside the player, by its place in the list (car/makes.ts). */
  fetch(id: string): void;
  /** That list is open: time to get ready what is on it. */
  browsing(): void;
  /** The player is inside something that it will stand outside of. */
  within(): boolean;
  quit(): void;
  /** The list of vehicles is open, or shut again without a choice: time to get ready what it may lead to. */
  choosing(on: boolean): void;
  /** Whether one can go somewhere else just now. */
  travels(): boolean;
  /** What is driven now. It can be changed for any other at any time. */
  out(): Choosable;
  /** What the keys do just now, for the list under the menu. Without `push` it is held down, so it can only be told of. */
  keys(): readonly { name: string; key: string; push?: () => void }[];
  /** Any other key: the cameras work in a pause, too. True if the menu is in their way. */
  key(code: string): boolean;
}

/** An Esc this soon after the menu came is the one that brought it, ms: the browser may tell of it twice, as it takes the mouse from the picture, too. */
const SAME = 300;
const ALL = VEHICLES.flatMap((v) => v.skins);

export class PauseMenu {
  private readonly root = document.createElement('dialog');
  private since = 0;
  private busy = false;

  constructor(private readonly host: PauseHost) {
    const { root } = this;
    root.id = 'pause';
    root.addEventListener('keydown', (e) => this.key(e));
    root.addEventListener('cancel', (e) => e.preventDefault()); // Esc is read as a key
    root.addEventListener('close', () => { if (this.shown) { this.shut(); this.shown = false; host.resume(); } }); // the browser shut it by itself: the way back on a phone
    root.addEventListener('click', (e) => {
      const b = (e.target as Element).closest('button');
      if (!b || this.busy) return;
      if (b.dataset.at) { const { push } = this.keys[Number(b.dataset.at)]; this.host.resume(); push?.(); } else if (b.value) { if (this.page === 'lot') this.fetch(b.value); else void this.swap(b.value as Choosable); } else this.does[b.name]?.();
    });
  }

  private shown = false;
  private keys: ReturnType<PauseHost['keys']> = [];
  /** Also while the settings lie over it. */
  get open(): boolean { return this.shown; }

  /** `page`: the list of what can be fetched comes at once, by its key, and the game goes on behind it. */
  show(page?: 'lot'): void {
    if (this.shown) return;
    if (!this.root.isConnected) document.body.append(this.root);
    this.shown = true; this.since = performance.now();
    this.root.showModal(); this.alone = page === 'lot';
    if (this.alone) this.lot(); else this.main();
  }
  hide(): void { this.shut(); this.shown = false; this.root.close(); }
  /** The list is left. */
  private shut(): void { if (this.page === 'trams') this.host.choosing(false); }
  private get page(): string { return this.root.classList[0] ?? ''; }
  /** There is no menu behind the list: Esc goes back to the game. */
  private alone = false;

  private readonly does: Record<string, () => void> = {
    resume: () => this.host.resume(), settings: () => this.host.settings(), teleport: () => { if (this.host.travels()) this.host.teleport(); },
    trams: () => this.trams(), lot: () => { if (this.host.travels()) this.lot(); }, quit: () => this.host.quit(), back: () => { if (this.alone) this.host.resume(); else this.main(this.page); },
  };

  /** `at`: the row to begin on. */
  private main(at = 'resume'): void {
    const { host } = this, row = (name: string, text: string, key = '', on = true) => `<button type="button" name="${name}"${on ? '' : ' disabled'}><span>${say(text)}</span>${key && `<kbd>${key}</kbd>`}</button>`;
    this.shut(); this.root.className = ''; this.keys = host.keys();
    const keys = this.keys.map(({ name, key, push }, i) => `<${push ? `button type="button" data-at="${i}"` : 'p'}><span>${say(name)}</span><kbd>${say(key)}</kbd></${push ? 'button' : 'p'}>`).join('');
    this.root.innerHTML = `<h2>${say('Paused')}</h2><nav>${row('resume', 'Resume', 'Esc')}${row('settings', 'Settings')}${row('teleport', 'Teleport', 'G', host.travels())}${row('trams', 'Change vehicle')}${row('lot', 'Get a vehicle', 'P', host.travels())}${row('quit', 'Quit', 'Q')}</nav>${keys && `<section><h3>${say('While you play')}</h3>${keys}</section>`}`;
    this.root.setAttribute('aria-label', say('Paused'));
    this.root.querySelector<HTMLElement>(`[name="${at}"]`)?.focus();
  }
  private trams(): void {
    const now = this.host.out();
    this.root.className = 'trams';
    this.root.innerHTML = `<h2>${say('Change vehicle')}</h2><nav>${ALL.map(({ id }) => `<button type="button" value="${id}"${id === now ? ' aria-current="true"' : ''}>${sideOf(id)}<span>${nameOf(id)}</span></button>`).join('')}</nav><button type="button" name="back"><span>${say('Back')}</span><kbd>Esc</kbd></button>`;
    this.root.querySelector<HTMLElement>('[aria-current]')?.focus();
    this.host.choosing(true);
  }
  /** What can stand beside the player in a moment. The number keys take one, too. */
  private lot(): void {
    this.shut(); this.root.className = 'lot trams'; this.root.setAttribute('aria-label', say('Get a vehicle'));
    this.root.innerHTML = `<h2>${say('Get a vehicle')}</h2><nav>${MAKES.map(({ id, name }, i) => `<button type="button" value="${id}">${sideOf(id === 'fagleder' ? 'car' : id)}<span>${say(name)}<kbd>${(i + 1) % 10}</kbd></span></button>`).join('')}</nav>${this.host.within() ? `<p>${say('It will stand outside, by the nearest street.')}</p>` : ''}<button type="button" name="back"><span>${say('Back')}</span><kbd>Esc</kbd></button>`;
    this.root.querySelector<HTMLElement>('nav button')?.focus();
    this.host.browsing();
  }
  private fetch(id: string): void { this.host.resume(); this.host.fetch(id); }
  private async swap(to: Choosable): Promise<void> {
    if (to === this.host.out()) return this.host.resume();
    this.busy = true; this.root.className = 'busy';
    this.root.innerHTML = `<h2 role="status">${to === 'car' ? say('Getting the van…') : say('Getting the {}…', nameOf(to))}</h2>`;
    await new Promise((done) => setTimeout(done, 60)); // or the words would not be there before the page is busy
    try { await this.host.swap(to); } finally { this.busy = false; this.host.resume(); }
  }

  private key(e: KeyboardEvent): void {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (e.key === 'Escape') {
      e.preventDefault();
      if (e.repeat || this.busy || performance.now() - this.since < SAME) return;
      this.does[this.page === 'trams' || this.page === 'lot' ? 'back' : 'resume']();
    } else if (this.busy || e.repeat && !by) return;
    else if (by) {
      const all = [...this.root.querySelectorAll<HTMLElement>('button:enabled')], i = all.indexOf(document.activeElement as HTMLElement);
      all[(i + by + all.length) % all.length].focus(); e.preventDefault();
    } else if (this.page === 'lot') {
      const make = /^(Digit|Numpad)\d$/.test(e.code) ? MAKES[(Number(e.code.at(-1)) + 9) % 10] : undefined; if (make) { this.fetch(make.id); e.preventDefault(); } else if (e.code === 'KeyP') this.does.back();
    } else if (e.code === 'KeyP') this.does.lot();
    else if (e.code === 'KeyQ') this.does.quit();
    else if (e.code === 'KeyG') this.does.teleport();
    else if (this.host.key(e.code)) this.hide();
    e.stopPropagation();
  }
}
