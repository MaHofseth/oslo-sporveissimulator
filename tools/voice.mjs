// Records what the loudspeakers say on the trams, the metro and its platforms, and what people at Big Dipper say:
// VOXCPM=<folder> PIPER=<folder> npm run voice. Run again when stop names change: it records what is missing. `npm run voice -- all` says
// everything afresh, `-- speakers` all that the loudspeakers say, and `-- Solli Røa` just those, as after changing tools/pronounce.mjs.
//
// The loudspeakers say a stop's name and no more, after a chime (src/sound/speaker.ts), as Ruter's do: see src/sim/calls.ts. The other
// words are pieces of their own, put together in the game. Their voice is VoxCPM2 (huggingface.co/openbmb/VoxCPM2, Apache 2.0), a man it
// made up from a description and nobody real: tools/announcer.wav keeps him the same, and tools/speaker.py picks the best of several tries.
// <VOXCPM>/venv is a Python 3.12 with voxcpm 2.0.3, torch 2.8 and piper-tts, <VOXCPM>/models/voxcpm2 the model, and <VOXCPM>/models/piper the
// voice nb_NO-vox-medium (huggingface.co/rasmusjs, CC0), which only shows how a name is said. It wants a graphics card with 6 GB. Is that in
// another machine? LIST=<file> npm run voice writes what is to be said and stops; run speaker.py on it there; MADE=<its folder> npm run voice.
//
// The people at Big Dipper are speakers of Piper's no_NO-nvcc-medium (huggingface.co/rhasspy/piper-voices), trained on recordings the National
// Library of Norway gives away (CC0). <PIPER>/voices holds its .onnx and .onnx.json, <PIPER>/venv a Python with piper-tts. None is made to
// sound like Ruter's own. Not macOS's own voices: Apple lets nobody publish those.
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { LINES, lineFile } from '../src/shop/lines.ts';
import { lineVoice, PHRASES, voiceFile } from '../src/voicefile.ts';
import { METRO_PLAN } from '../src/sim/metroplan.ts';
import { RESPELT, SAID } from './pronounce.mjs';

const { PIPER, VOXCPM, LIST, MADE, VOICE_OUT: OUT = 'public/voice' } = process.env, ASSISTANT = '8', BOSS = '6'; // KMN and MON
/** What the metro's doors say has its place among the sounds (src/vehicle/mx3000/sound.ts). */
const DOORS = 'dorene-lukkes.m4a', place = (file) => join(file === DOORS ? 'public/sounds' : OUT, file);
const NUMBERS = ['null', 'en', 'to', 'tre', 'fire', 'fem', 'seks', 'sju', 'åtte', 'ni', 'ti', 'elleve', 'tolv', 'tretten', 'fjorten', 'femten', 'seksten', 'sytten', 'atten', 'nitten'];
const net = JSON.parse(readFileSync('public/map/network.json', 'utf8')), asked = process.argv.slice(2), all = asked.includes('all'), speakers = all || asked.includes('speakers');
// The metro's lines are laid when the game loads (src/sim/metrolines.ts), so they come from the plan.
const names = new Set([...net.stops.map((s) => s.name), ...METRO_PLAN.flatMap((l) => l.stations)]), lines = new Set([...net.lines, ...METRO_PLAN].map((l) => l.id));
for (const n of [...Object.keys(SAID), ...Object.keys(RESPELT), ...asked]) if (n !== 'all' && n !== 'speakers' && !names.has(n)) throw new Error(`No stop is called ${n}`);
const loud = new Map(), shop = new Map();
for (const n of names) loud.set(voiceFile(n), { ways: [n, ...(RESPELT[n] ? [RESPELT[n]] : [])].map((w) => `${w}.`), said: SAID[n] });
if (loud.size !== names.size) throw new Error('Two stops share a file name');
for (const l of lines) { if (!NUMBERS[+l]) throw new Error(`How is line ${l} said?`); loud.set(lineVoice(l), { ways: [`Linje ${NUMBERS[+l]}.`] }); }
for (const [file, text] of Object.entries(PHRASES)) loud.set(file, { ways: [text] });
loud.set(DOORS, { ways: ['Dørene lukkes.'] });
for (const [id, [text]] of Object.entries(LINES)) shop.set(lineFile(id), { who: id.startsWith('boss') ? BOSS : ASSISTANT, text });
mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) if (!loud.has(f) && !shop.has(f)) rmSync(join(OUT, f)); // stops that are gone
const again = new Set(asked.map((n) => voiceFile(n))), missing = (from, every) => [...from].filter(([file]) => every || again.has(file) || !existsSync(place(file)));
const calls = missing(loud, speakers), talk = missing(shop, all), run = promisify(execFile), raw = mkdtempSync(join(tmpdir(), 'tram-voice-')), list = join(raw, 'list.json');
const stem = (file) => file.replace('.m4a', ''), pack = (wav, file, how) => run('afconvert', ['-f', 'm4af', ...how, wav, place(file)]);
const ordered = JSON.stringify(calls.map(([file, how]) => ({ id: stem(file), ...how })));
if (LIST) { writeFileSync(LIST, ordered); console.log(`${calls.length} to be said, in ${LIST}`); process.exit(); }
if (calls.length) {
  if (!MADE && !VOXCPM) throw new Error('Say where VoxCPM2 is: VOXCPM=<folder> npm run voice');
  writeFileSync(list, ordered);
  if (!MADE) await run(join(VOXCPM, 'venv/bin/python'), ['tools/speaker.py', VOXCPM, 'tools/announcer.wav', list, raw], { maxBuffer: 1e9 });
  for (const [file] of calls) await pack(join(MADE ?? raw, `${stem(file)}.wav`), file, ['-d', 'aac@32000', '-b', '56000']);
}
if (talk.length) {
  if (!PIPER) throw new Error('Say where Piper is: PIPER=<folder> npm run voice');
  writeFileSync(list, JSON.stringify(talk.map(([file, how]) => ({ out: join(raw, `${stem(file)}.wav`), ...how }))));
  await run(join(PIPER, 'venv/bin/python'), ['-I', 'tools/voice.py', join(PIPER, 'voices/no_NO-nvcc-medium.onnx'), list], { maxBuffer: 1e8 });
  for (const [file] of talk) await pack(join(raw, `${stem(file)}.wav`), file, ['-d', 'aac', '-b', '40000']);
}
rmSync(raw, { recursive: true, force: true });
console.log(`${calls.length + talk.length} new of ${loud.size + shop.size} recordings in ${OUT}`);
