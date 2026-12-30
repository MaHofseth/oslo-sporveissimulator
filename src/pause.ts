/** The menu while the game stands still: go on, the settings, somewhere else, another vehicle, or back to the start menu. What each of them does is up to the game. */
import './pause.css';
import { sideOf } from './departure';
import { nameOf, VEHICLES, type Choosable } from './livery';
import { say } from './words';

export interface PauseHost {
  resume(): void;
  settings(): void;
  teleport(): void;
  /** Resolves when the other vehicle stands there, ready to be seen. */
  swap(to: Choosable): Promise<void>;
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
      if (b.dataset.at) { const { push } = this.keys[Number(b.dataset.at)]; this.host.resume(); push?.(); } else if (b.value) void this.swap(b.value as Choosable); else this.does[b.name]?.();
    });
  }

  private shown = false;
  private keys: ReturnType<PauseHost['keys']> = [];
  /** Also while the settings lie over it. */
  get open(): boolean { return this.shown; }

  show(): void {
    if (this.shown) return;
    if (!this.root.isConnected) document.body.append(this.root);
    this.shown = true; this.since = performance.now();
    this.root.showModal();
    this.main();
  }
  hide(): void { this.shut(); this.shown = false; this.root.close(); }
  /** The list is left. */
  private shut(): void { if (this.root.className === 'trams') this.host.choosing(false); }

  private readonly does: Record<string, () => void> = {
    resume: () => this.host.resume(), settings: () => this.host.settings(), teleport: () => { if (this.host.travels()) this.host.teleport(); },
    trams: () => this.trams(), quit: () => this.host.quit(), back: () => this.main('trams'),
  };

  /** `at`: the row to begin on. */
  private main(at = 'resume'): void {
    const { host } = this, row = (name: string, text: string, key = '', on = true) => `<button type="button" name="${name}"${on ? '' : ' disabled'}><span>${say(text)}</span>${key && `<kbd>${key}</kbd>`}</button>`;
    this.shut(); this.root.className = ''; this.keys = host.keys();
    const keys = this.keys.map(({ name, key, push }, i) => `<${push ? `button type="button" data-at="${i}"` : 'p'}><span>${say(name)}</span><kbd>${say(key)}</kbd></${push ? 'button' : 'p'}>`).join('');
    this.root.innerHTML = `<h2>${say('Paused')}</h2><nav>${row('resume', 'Resume', 'Esc')}${row('settings', 'Settings')}${row('teleport', 'Teleport', 'G', host.travels())}${row('trams', 'Change vehicle')}${row('quit', 'Quit', 'Q')}</nav>${keys && `<section><h3>${say('While you play')}</h3>${keys}</section>`}`;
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
      this.does[this.root.className === 'trams' ? 'back' : 'resume']();
    } else if (this.busy || e.repeat && !by) return;
    else if (by) {
      const all = [...this.root.querySelectorAll<HTMLElement>('button:enabled')], i = all.indexOf(document.activeElement as HTMLElement);
      all[(i + by + all.length) % all.length].focus(); e.preventDefault();
    } else if (e.code === 'KeyQ') this.does.quit();
    else if (e.code === 'KeyG') this.does.teleport();
    else if (this.host.key(e.code)) this.hide();
    e.stopPropagation();
  }
}
