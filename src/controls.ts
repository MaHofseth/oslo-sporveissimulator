/**
 * The keys, as the start menus list them under "Controls", with the ones needed most at the top: driving, then stopping the game and looking round,
 * then getting about, and last what is only for fun or seldom needed. A key stands in [brackets], and is drawn as a key.
 * Each row has English and then Norwegian.
 */
import type { Language } from './words';

type Listed = readonly (readonly [keys: string, does: string, norwegian: string])[];

const LOOK = ['[N]', 'First person, where the mouse looks around and a click uses what is in the middle, or mouse mode, with a free cursor and dragging to look',
  'Førsteperson, der musa ser seg rundt og et klikk bruker det som er i midten, eller musemodus, med fri peker og dra for å se deg rundt'] as const;
const STOP: Listed = [
  ['[Esc]', 'Pause, with a menu: settings, teleport, another tram. [Esc] again carries on, [Q] quits',
    'Pause, med en meny: innstillinger, teleportering, en annen trikk. [Esc] igjen kjører videre, [Q] avslutter'],
];
const RIDE = ['[E]', 'On foot: ride a bicycle or an e-scooter, wherever one stands. [W] [S] [A] [D] to ride, [Shift] for speed, [Space] to brake hard, [B] or [H] for the bell, [C] for the view from behind, [E] to get off',
  'Til fots: ta en sykkel eller elsparkesykkel der det står en. [W] [S] [A] [D] for å kjøre, [Shift] for fart, [Mellomrom] for å bråbremse, [B] eller [H] for bjella, [C] for å se bakfra, [E] for å gå av'] as const;
const JUMP = ['[Space]', 'On foot: jump, a little further at a run. Hold it towards an edge to pull yourself up, and let go with [S]. From high up a parachute opens',
  'Til fots: hopp, litt lenger når du løper. Hold den inne mot en kant for å dra deg opp, og slipp taket med [S]. Fra stor høyde åpner det seg en fallskjerm'] as const;
const BOOST = ['[Shift]', 'Super boost while held. With the brake: super brake',
  'Superfart så lenge du holder den inne. Sammen med bremsen: superbrems'] as const;
const FLY = ['[F]', 'Free camera: fly with [W] [A] [S] [D], [Space] for up and [Shift] for down. Tap [W] twice and hold it to go fast',
  'Fritt kamera: fly med [W] [A] [S] [D], [Mellomrom] går opp og [Shift] går ned. Trykk [W] to ganger og hold den inne for å fly fort'] as const;
const MUTE = ['[M]', 'Sound on or off',
  'Lyd av eller på'] as const;
const PIXELS = ['[0]', 'Pixelated picture on or off',
  'Bilde i piksler av eller på'] as const;
const TRAVEL = ['[G]', 'Fast travel: jump to any stop',
  'Hurtigreise: hopp til et hvilket som helst stopp'] as const;
const FETCH = ['[P]', 'Get a vehicle: a bicycle, an e-scooter, the van or a car stands beside you a moment later, ready to use. Pick with the mouse, the arrow keys or the number keys. [E] or [V] gets in and out of a car',
  'Hent et kjøretøy: en sykkel, en elsparkesykkel, varebilen eller en bil står ved siden av deg med en gang, klar til bruk. Velg med musa, piltastene eller talltastene. [E] eller [V] går inn i og ut av en bil'] as const;
const HAND: Listed = [
  ['[Q]', 'The inventory, at the controls and on foot: a wave, the middle finger, a gun, a water gun, a cigarette, a beer or a bazooka. Pick with the mouse or the keys [1] to [7]',
    'Utstyret, både når du kjører og til fots: et vink, langfingeren, en pistol, en vannpistol, en sigarett, en øl eller en bazooka. Velg med musa eller tastene [1] til [7]'],
  ['[U] [Click]', 'Use what is in your hand',
    'Bruk det du har i hånda'],
  ['[Y]', 'Wave at once, to a tram that passes for example. Each wave is another one; hold [Y], or scroll with the wave in your hand, to choose',
    'Vink med en gang, for eksempel til en trikk som kjører forbi. Hvert vink er et nytt; hold [Y], eller rull mens du har vinket i hånda, for å velge'],
];

/** For trams and the metro. */
export const CONTROLS: Listed = [
  ['[W] [S]', 'Controller up or down one notch. The first notch of power is cruise control: it keeps the speed you have',
    'Kjørekontrolleren ett hakk opp eller ned. Første hakk med pådrag er cruisekontroll: den holder farten du har'],
  ['[D]', 'Open or close the doors',
    'Åpne eller lukk dørene'],
  ['[Space]', 'Emergency brake. [Space] again pulls the button back up, also while still rolling',
    'Nødbrems. [Mellomrom] igjen trekker knappen opp, også mens du fortsatt ruller'],
  ['[X]', 'Coast',
    'Rull fritt'],
  ['[←] [→]', 'Set the points',
    'Legg om sporvekselen'],
  ...STOP,
  ['[C]', 'Change camera',
    'Bytt kamera'],
  LOOK,
  ['[Click]', 'Use the buttons in the cab. Hold the controller and move the mouse up or down',
    'Bruk knappene i førerrommet. Hold kontrolleren og flytt musa opp eller ned'],
  ['[B]', 'Bell',
    'Bjelle'],
  ['[H]', 'Horn, while held',
    'Horn, så lenge du holder den inne'],
  ['[T]', 'Autopilot',
    'Autopilot'],
  TRAVEL,
  ['[R]', 'Change ends, also on the move: power then slows the tram until it drives your way. On a line you leave it for free roam',
    'Bytt ende, også i fart: pådrag bremser da trikken til den kjører din vei. På en linje går du over til fri kjøring'],
  ['[V]', 'Get up from the seat and walk through the tram; [V] beside the seat, at either end, sits you down again. If the tram is moving, it brakes by itself. Look at a door and press [E] to open or close it, the cab\'s too, also from outside. Walk out and in by any open door; try the record shop Big Dipper by Stortorvet',
    'Reis deg fra setet og gå gjennom trikken; [V] ved setet, i hvilken ende du vil, setter deg ned igjen. Er trikken i fart, bremser den av seg selv. Se på en dør og trykk [E] for å åpne eller lukke den, også døra til førerrommet, og også utenfra. Gå ut og inn gjennom en åpen dør; prøv platebutikken Big Dipper ved Stortorvet'],
  JUMP,
  RIDE,
  FETCH,
  BOOST,
  ['[J]', 'Leave the tracks and drive the tram like a car: [W] [S] [A] [D], and [Space] for the handbrake. [J] again puts it back on the track it stands over, or else the nearest',
    'Forlat skinnene og kjør trikken som en bil: [W] [S] [A] [D], og [Mellomrom] for håndbrekket. [J] igjen setter den tilbake på sporet den står over, eller på det nærmeste'],
  FLY,
  MUTE,
  PIXELS,
  ['[I] [K]', 'The door switch of the SL79 and the door handle of the SL95, up or down: up the doors are shut, in the middle passengers open the doors they want, down all open',
    'Dørbryteren i SL79 og dørhendelen i SL95, opp eller ned: øverst er dørene stengt, i midten åpner passasjerene de dørene de vil, nederst er alle åpne'],
  ['[Z]', 'Sand on the rails, for grip',
    'Sand på skinnene, for bedre grep'],
  ...HAND,
];
/** And for the van. */
export const CAR_CONTROLS: Listed = [
  ['[W] [S]', 'Gas, brake and reverse',
    'Gass, brems og rygging'],
  ['[A] [D]', 'Steer (the arrow keys work too)',
    'Styr (piltastene virker også)'],
  ['[Space]', 'Handbrake: in a turn it throws the tail out, and the gas keeps it there',
    'Håndbrekk: i en sving kaster det hekken ut, og gassen holder den der'],
  ...STOP,
  ['[C]', 'Inside, behind or free camera',
    'Inni, bak eller fritt kamera'],
  LOOK,
  ['[R]', 'Back on the nearest street',
    'Tilbake på nærmeste gate'],
  ['[H]', 'Horn',
    'Horn'],
  ['[L]', 'Amber beacon: other cars make room',
    'Gult varsellys: andre biler gir plass'],
  TRAVEL,
  ['[E] [V]', 'Get out and walk, also at speed: the van then brakes by itself. Try the record shop Big Dipper by Stortorvet',
    'Gå ut og gå, også i fart: bilen bremser da av seg selv. Prøv platebutikken Big Dipper ved Stortorvet'],
  JUMP,
  RIDE,
  FETCH,
  BOOST,
  FLY,
  MUTE,
  PIXELS,
  ...HAND,
];

const drawn = (text: string) => text.replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>');
/** The two keys that have words on them. */
const KEYS: Record<string, string> = { '[Space]': '[Mellomrom]', '[Click]': '[Klikk]' };
/** The rows of the list, each key in a box of its own. */
export const keyRows = (car: boolean, to: Language = 'en') => (car ? CAR_CONTROLS : CONTROLS).map(([keys, english, norwegian]) => `<dt>${drawn(to === 'nb' ? keys.replace(/\[\w+\]/g, (k) => KEYS[k] ?? k) : keys)}</dt><dd>${drawn(to === 'nb' ? norwegian : english)}</dd>`).join('');
