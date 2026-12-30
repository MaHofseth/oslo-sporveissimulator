/**
 * The two languages of the start menu. The code has the English words, and this file the Norwegian ones for them. `{}` is a name or a number,
 * which stays as it is. The rows under "Controls" have both languages in src/controls.ts.
 */
export type Language = 'en' | 'nb';

const NORWEGIAN: Record<string, string> = {
  Paused: 'Pause', Resume: 'Fortsett', Teleport: 'Teleporter', 'Change vehicle': 'Bytt kjøretøy', Quit: 'Avslutt', 'While you play': 'Mens du spiller', Back: 'Tilbake', 'Getting the {}…': 'Henter {}…', 'Getting the van…': 'Henter bilen…', // src/pause.ts
  'Get a vehicle': 'Hent et kjøretøy', 'It will stand outside, by the nearest street.': 'Det blir stående ute, ved nærmeste gate.', 'City bike': 'Bysykkel', Bicycle: 'Sykkel', 'E-scooter': 'Elsparkesykkel', 'Fagleder’s van': 'Faglederbilen', 'Small car': 'Småbil', Saloon: 'Sedan', 'Estate car': 'Stasjonsvogn', SUV: 'SUV', Taxi: 'Drosje', 'Delivery van': 'Varebil', // src/car/makes.ts
  // The keys under the menu while the game is paused: the names on the HUD's buttons (index.html, hud.ts, hands/kit.ts)
  Power: 'Gi på', Brake: 'Brems', Coast: 'Rull', Doors: 'Dører', 'Change ends': 'Bytt ende', 'Leave the tracks': 'Forlat sporet', 'Back on the tracks': 'Tilbake på sporet', 'Leave the seat': 'Forlat setet',
  Wave: 'Vink', 'Wave it': 'Vis den', Inventory: 'Ting', Fire: 'Skyt', Launch: 'Fyr av', Squirt: 'Sprut', 'Take a puff': 'Ta et trekk', 'Take a sip': 'Ta en slurk', Bell: 'Bjelle', Horn: 'Horn', Camera: 'Kamera', 'First person': 'Førsteperson', 'Mouse mode': 'Fri musepeker',
  'Fast travel': 'Hurtigreise', 'Super boost': 'Superfart', 'Super brake': 'Superbrems', Emergency: 'Nødbrems', Handbrake: 'Håndbrekk', 'Brake hard': 'Brems hardt', Beacon: 'Varsellys', 'Get out': 'Gå ut', 'Get off': 'Gå av', 'Back on the street': 'Tilbake på gata',
  'Back to driving': 'Tilbake til kjøringen', Faster: 'Fortere', Run: 'Løp', Jump: 'Hopp', Use: 'Bruk', 'Put record back': 'Sett platen tilbake', Space: 'Mellomrom',
  Settings: 'Innstillinger', Controls: 'Kontroller', About: 'Om spillet', Done: 'Ferdig', Close: 'Lukk', 'Free camera': 'Fritt kamera',
  'Drag to look, scroll to move nearer. W A S D to fly, Space up, Shift down, W twice to go fast': 'Dra for å se deg rundt, rull for å komme nærmere. Fly med W A S D, mellomrom går opp og Shift ned, W to ganger går fort',
  Vehicle: 'Kjøretøy', Paint: 'Lakkering', Cars: 'Vogner', '6 cars': '6 vogner', '3 cars': '3 vogner',
  Time: 'Tid', Weather: 'Vær', Dry: 'Opphold', Rain: 'Regn', Snow: 'Snø',
  Graphics: 'Grafikk', Light: 'Enkel', Balanced: 'Balansert', Sharp: 'Skarp',
  Distance: 'Avstand', Near: 'Kort', Medium: 'Middels', Far: 'Lang', 'Very far': 'Svært lang',
  Filter: 'Filter', On: 'På', Off: 'Av', 'Dark mode': 'Mørk modus', Automatic: 'Automatisk',
  View: 'Synsfelt', 'Field of view': 'Synsfelt',
  'Tram lines': 'Trikkelinjer', 'Metro lines': 'T-banelinjer', 'Old lines': 'Gamle linjer', 'Historical tracks': 'Historiske spor', 'Oslo’s closed tram tracks, laid beside today’s': 'Oslos nedlagte trikkespor, lagt ved siden av dagens', 'Free roam': 'Fri kjøring', 'Lines or free roam': 'Linjer eller fri kjøring', Line: 'Linje', 'On call': 'På vakt',
  'via {} (closed)': 'via {} (stengt)', 'Does not run in real life, but can be driven here': 'Går ikke i virkeligheten, men kan kjøres her',
  'Which way': 'Hvilken vei', 'Turn around': 'Snu', 'Bigger map': 'Større kart', 'Smaller map': 'Mindre kart',
  'from {}': 'fra {}', 'towards {}': 'mot {}', 'where {} ends': 'der {} ender', '{} or {}': '{} eller {}', 'the depot': 'basen', 'Start at': 'Start ved',
  Go: 'Kjør', 'Go: {}, line {} from {}': 'Kjør: {}, linje {} fra {}', 'Go: {} from {}': 'Kjør: {} fra {}',
  'Loading Oslo…': 'Laster Oslo…', 'Loading the streets…': 'Laster gatene…',
  'Find a stop': 'Finn et stopp', 'No stop by that name here.': 'Ingen stopp med det navnet her.', metro: 'T-bane', 'Line {} from {}': 'Linje {} fra {}',
  // The map
  'Zoom in': 'Zoom inn', 'Zoom out': 'Zoom ut', 'Map of the tram network': 'Kart over trikkenettet', 'Map of the metro': 'Kart over T-banen', 'Map of the trams and the metro': 'Kart over trikken og T-banen',
  'Stops to start from': 'Stopp å starte fra', '{}, chosen': '{}, valgt', 'Start from {}': 'Start fra {}', 'Free roam from {}': 'Fri kjøring fra {}', 'Coming later': 'Kommer senere', 'Closed tracks': 'Nedlagte spor',
  // Why there are three cars after all (src/sim/cars.ts)
  'Three cars on tram tracks: six would not fit a tram stop': 'Tre vogner på trikkeskinner: seks får ikke plass ved et trikkestopp',
  '{} has room for three cars only, so the train has three': '{} har bare plass til tre vogner, så toget har tre',
  'Line {} runs three cars: its platforms are short': 'Linje {} kjører med tre vogner: plattformene er korte',
  // The credits, in the pieces they have between the links
  'Map data ©': 'Kartdata ©', 'OpenStreetMap contributors': 'bidragsyterne til OpenStreetMap', '(ODbL). Terrain and houses ©': '(ODbL). Terreng og hus ©', 'Timetable:': 'Rutetider:',
  '). Sounds cut from recordings by': '). Lydene er klippet fra opptak av', and: 'og', ') and others (CC0).': ') og andre (CC0).',
};

const KEPT = 'oslo-tram-sim.language';
let now: Language = 'en';
try { if (localStorage.getItem(KEPT) === 'nb') now = 'nb'; } catch { /* no storage: English to begin with */ }
export const language = (): Language => now;
export function speak(to: Language): void {
  now = to;
  try { localStorage.setItem(KEPT, to); } catch { /* private browsing: just not remembered */ }
}

/** Whether there is Norwegian for some English words. */
export const known = (english: string): boolean => Object.hasOwn(NORWEGIAN, english);
/** Some words of the menu in the language chosen, with `names` put in for each {}. */
export function say(english: string, ...names: (string | number)[]): string {
  let i = 0;
  return (now === 'nb' && known(english) ? NORWEGIAN[english] : english).replace(/\{\}/g, () => String(names[i++]));
}
const FORMS = Object.entries(NORWEGIAN).filter(([english]) => english.includes('{}')).map(([english]) => ({ english, form: new RegExp(`^${english.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\}/g, '(.+)')}$`) }));
/** The same for a sentence that already has its names in it. */
export function reword(sentence: string): string {
  if (known(sentence)) return say(sentence);
  for (const { english, form } of FORMS) { const names = form.exec(sentence); if (names) return say(english, ...names.slice(1)); }
  return sentence;
}

/** Finds the words that are written into a page once, in English, and gives what puts them in the language chosen. */
export function written(page: Element): () => void {
  const all: (() => void)[] = [], texts = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  const add = (english: string, set: (text: string) => void) => {
    const [, before, words, after] = /^(\s*)(.*?)(\s*)$/s.exec(english)!;
    if (known(words) || FORMS.some(({ form }) => form.test(words))) all.push(() => set(before + reword(words) + after));
  };
  for (let t = texts.nextNode() as Text | null; t; t = texts.nextNode() as Text | null) { const text = t; add(text.data, (to) => { text.data = to; }); }
  for (const name of ['title', 'aria-label', 'placeholder']) for (const el of page.querySelectorAll(`[${name}]`)) add(el.getAttribute(name)!, (to) => el.setAttribute(name, to));
  return () => all.forEach((put) => put());
}
