// Oslo's old tram tracks, for the historical map (node tools/build-map.mjs --old): where trams ran once and no longer do, laid beside today's
// track. The courses are those of Oslos spor (https://oslospor.no, ODbL), which traced them from maps of their time, in tools/old/courses.json.
// They say where the middle of the line was. Here each becomes track as the builder reads it from OpenStreetMap: two tracks, or one, with curves
// that a tram can take, and points where it met other track. Everything after that, such as heights, land, streets and stops, is made as for the rest.
import { readFileSync } from 'node:fs';
import { unproject } from './geo.mjs';
import { inside, underground } from './osm.mjs';
import { ahead } from './track.mjs';

/** Metres from the middle of the street to each of the two tracks: 3.4 m apart, as most of the trams' are today. */
const HALF = 1.7;
/** Metres round a junction where the points may lie. */
const REACH = 48;
/** The tightest curve laid between two tracks, and the one that is wanted. Street corners in Oslo go down to about 15 m. */
const TIGHT = 15.5, WANT = 26;
/** Metres there must be from the middle of a track to the houses for a platform, which is 1.2 m wide at the least. */
const NARROW = 2.9;
/** Metres wanted between two sets of points. Closer than that, which way is left and which is right is hard to tell. */
const APART = 14;

/**
 * The lines, each from one end to the other as a list of courses (turned round by itself where one lies the other way). `tracks` is 2, or 1 for a
 * track used both ways, or 'along' and 'against' for one-way track. `ends`: 'join' onto the track that is there, 'leave' if only from the line onto that, 'stub' where the trams turned back
 * at buffers, or 'none' where `LEGS` or a loop says how it goes on.
 * `p`: a course of its own instead, as points. `begin`: such points for its first part, as at Jomfrubråten, where it goes behind the house on the platform. `end`: the same for its last. `metro`: the line ends where today's metro has taken over its bed, or `short` of that by so many metres, where the ground is heaped over the tunnel.
 */
const LINES = [
  { id: 'gronland', name: 'Gamlebylinjen', of: ['gamlebyen-gronland', 'oslo-gate-north'] },
  { id: 'schweigaard', name: 'Schweigaards gate', of: ['biskop-gunnerus-gate-east', 'schweigaards-gate-lower', 'valerenga-schweigaards-gate-upper'], ends: ['join', 'none'] },
  { id: 'valerenggata', name: 'Vålerengalinjen', of: ['valerenga-valerenggata', 'valerenga-etterstadgata'], tracks: 'along', ends: ['none', 'none'] },
  { id: 'stromsveien', name: 'Vålerengalinjen', of: ['valerenga-stromsveien'], tracks: 'against', ends: ['none', 'none'] },
  { id: 'etterstad', name: 'Østensjøbanen', of: ['valerenga-etterstad-loop', 'ostensjo-etterstad-bryn'], metro: true, short: 115, ends: ['none', 'stub'] },
  { id: 'toyengata', name: 'Kampenlinjen', of: ['kampen-toyengata'], tracks: 'along', ends: ['none', 'none'] },
  { id: 'motzfeldt', name: 'Kampenlinjen', of: ['kampen-motzfeldts-gate'], tracks: 'against', ends: ['none', 'none'] },
  { id: 'kampen', name: 'Kampenlinjen', of: ['kampen-hagegata'], ends: ['none', 'stub'] },
  { id: 'vognmannsgata', name: 'Vognmannsgata', of: ['jernbanetorget-crossing-old', 'vognmannsgata-west', 'vognmannsgata-east'], ends: ['join', 'none'] },
  { id: 'dronningen', name: 'Vippetangenlinjen', of: ['dronningens-gate-north', 'dronningens-gate-middle', 'dronningens-gate-south', 'vippetangen'], ends: ['join', 'none'] },
  { id: 'kirkeristen', name: 'Vippetangenlinjen', p: [[1145.7, 606.6], [1113, 626], [1128.3, 672.7], [1120, 691]], tracks: 'along', ends: ['join', 'none'] }, // from Storgata, a way that has no track today
  { id: 'vippetangen', name: 'Vippetangenlinjen', of: ['loop-vippetangen'], tracks: 'along', ends: ['none', 'none'] },
  { id: 'tollbugata', name: 'Tollbugata', of: ['tollbugata-two-way'] },
  { id: 'nedrevoll', name: 'Nedre Vollgate', of: ['nedre-vollgate'], tracks: 'along', ends: ['join', 'none'] },
  { id: 'vestbanen', name: 'Vestbanelinjen', of: ['rosenkrantz-gate-north', 'rosenkrantz-gate-eidsvolls-plass', 'vestbanen-original'], end: [[206, 790], [186, 769], [167, 744], [150, 720], [133, 699], [112, 686], [93, 676.5], [70, 665], [54, 657]], ends: ['join', 'none'] },
  // By the old Vestbanen the street has been lifted onto a bridge since, and the National Museum stands on the line: it goes round the front of that, and down the two slip roads.
  { id: 'vestbanen-west', name: 'Vestbanelinjen', p: [[33.2, 659.5], [13.2, 678.4], [-6.8, 697.4], [-26, 715.8], [-38, 727], [-50, 738]], tracks: 'along', ends: ['none', 'join'] },
  { id: 'vestbanen-east', name: 'Vestbanelinjen', p: [[36.8, 668.6], [20, 684.5], [3.1, 700.3], [-13.7, 716.2], [-27.8, 729.4], [-42, 743]], tracks: 'against', ends: ['none', 'join'] },
  { id: 'skillebekk', name: 'Vestbanelinjen', of: ['vestbanen-cort-adelers-gate:3-4', 'vestbanen-huitfeldts-gate', 'vestbanen-skillebekk'], begin: [[-90.5, 743.3]] },
  { id: 'kirkegata', name: 'Kirkegata', p: [[1028, 626], [1016, 656], [998, 692], [984, 716]], tracks: 'along', ends: ['join', 'none'] }, // the way that has no track today
  { id: 'karljohan', name: 'Karl Johans gate', of: ['karl-johans-gate'], ends: ['leave', 'none'] },
  { id: 'sagene', name: 'Sagenelinjen', of: ['akersgata-link-1900', 'akersgata-svinesund', 'sagene-line', 'sagene-shared', 'sagene-torshov-link'] },
  { id: 'korsvoll', name: 'Korsvollinjen', of: ['korsvoll-line'], ends: ['none', 'none'] },
  { id: 'korsvoll-loop', name: 'Korsvollinjen', of: ['loop-korsvoll'], tracks: 'along', ends: ['none', 'none'] },
  { id: 'rodelokka', name: 'Rodeløkkalinjen', of: ['rodelokka-old'], ends: ['join', 'stub'] },
  { id: 'dalenenga', name: 'Rodeløkkalinjen', of: ['rodelokka-new:0-5'], ends: ['join', 'none'] },
  { id: 'dalenenga-loop', name: 'Rodeløkkalinjen', of: ['rodelokka-new:5-12'], tracks: 'along', ends: ['none', 'none'] },
  { id: 'lilletorget', name: 'Lilletorget', of: ['storgata-temporary-2019'] },
  { id: 'pilestredet', name: 'Pilestredet', of: ['pilestredet-lower', 'pilestredet-edvard-storms-holbergs', 'pilestredet-holbergs-parkveien', 'pilestredet-parkveien-bislett'] },
  { id: 'edvardstorm', name: 'Edvard Storms gate', of: ['edvard-storms-gate'] },
  { id: 'homansbyen', name: 'Homansbyen', of: ['pilestredet-depot-stretch', 'homansbyen-sporveisgata'] },
  { id: 'homansbyen-hall', name: 'Homansbyen vognhall', of: ['homansbyen-vognhall'], tracks: 1, ends: ['join', 'stub'] },
  { id: 'riddervold', name: 'Parkveien', of: ['parkveien-riddervolds-gate'] },
  { id: 'exhibition', name: 'Utstillingslinjen', of: ['exhibition-link-1914'] },
  { id: 'skoyen', name: 'Skøyenlinjen', of: ['skoyen-line-skoyen-old', 'lilleaker-skoyen-hoff-old'] },
  { id: 'skoyen-loop', name: 'Skøyenlinjen', of: ['loop-skoyen-old'], tracks: 'against' },
  { id: 'rikshospitalet', name: 'Ullevål Hageby-linjen', of: ['gaustadalleen-rikshospitalet'], ends: ['join', 'stub'] },
  { id: 'meyer', name: 'Thorvald Meyers gate', of: ['thorvald-meyers-gate-north', 'sannergata'] },
  { id: 'beierbrua', name: 'Beierbrua', of: ['beierbrua-stub'], ends: ['join', 'stub'] },
  { id: 'nedrefoss', name: 'Nedre Foss', of: ['side-nedre-foss'], tracks: 1, ends: ['join', 'stub'] },
  { id: 'simensbraten', name: 'Simensbråtenlinjen', of: ['simensbraten-line'], begin: [[2384, 3340], [2396, 3357], [2412.5, 3376.5], [2425, 3391], [2442, 3402]], tracks: 1, ends: ['join', 'none'] },
  { id: 'simensbraten-loop', name: 'Simensbråtenlinjen', of: ['loop-simensbraten'], tracks: 'along', ends: ['none', 'none'] },
  { id: 'schweigaard-link', name: 'Schweigaards gate', of: ['schweigaards-vognmannsgata-link'] },
  { id: 'torshov-hall', name: 'Torshov vognhall', of: ['torshov-vognhall'], tracks: 1, ends: ['join', 'stub'] },
  { id: 'dannevig', name: 'Sagene vognhall', of: ['sagene-dannevigsveien', 'sagene-grimstadgata'], tracks: 1 },
  { id: 'sagene-hall', name: 'Sagene vognhall', of: ['sagene-vognhall'], tracks: 1, ends: ['join', 'stub'] },
  { id: 'valerenga-hall', name: 'Vålerenga vognhall', of: ['valerenga-vognhall'], tracks: 1, ends: ['join', 'stub'] },
  { id: 'adamstuen', name: 'Adamstuen', p: [[368, -1534], [363, -1549], [348.5, -1566], [343.5, -1579], [348, -1592], [358, -1597], [370, -1592], [375, -1580], [371, -1562]], tracks: 'along' },
  { id: 'sinsen', name: 'Sinsen', of: ['loop-sinsen'], tracks: 'along' },
  { id: 'frogner', name: 'Frogner plass', of: ['loop-frogner-plass'], tracks: 'along' },
  { id: 'etterstad-loop', name: 'Etterstad', of: ['loop-etterstad'], tracks: 'along' },
  { id: 'athenaeum', name: 'Athenæum', of: ['loop-athenaeum'], tracks: 'along' },
];
/** Where two of the lines meet, `true` where there must be a way even through a house: a line and which side of the meeting it is on ('<' towards its first end, '>' towards its last), and the same for the other. */
const LEGS = [
  ['gronland<', 'schweigaard>'], ['gronland>', 'schweigaard<'], ['gronland>', 'schweigaard>'],
  ['schweigaard<', 'valerenggata>'], ['schweigaard<', 'stromsveien>'], ['valerenggata<', 'etterstad>'], ['stromsveien<', 'etterstad>'],
  ['gronland<', 'toyengata>'], ['gronland<', 'motzfeldt>'], ['toyengata<', 'kampen>'], ['motzfeldt<', 'kampen>'],
  ['vognmannsgata<', 'gronland>'], ['vognmannsgata<', 'schweigaard>'],
  ['kirkeristen<', 'dronningen>', true], ['dronningen<', 'vippetangen>'], ['dronningen<', 'vippetangen<'], ['tollbugata<', 'dronningen<'], ['tollbugata<', 'dronningen>'], ['tollbugata>', 'dronningen<'], ['nedrevoll<', 'tollbugata<'],
  ['kirkegata<', 'karljohan>', true], ['vestbanen<', 'karljohan<'], ['vestbanen<', 'vestbanen-west>'], ['vestbanen<', 'vestbanen-east>'], ['karljohan<', 'sagene>'], ['karljohan<', 'sagene<'],
  ['sagene>', 'korsvoll>'], ['korsvoll<', 'korsvoll-loop>'], ['korsvoll<', 'korsvoll-loop<'],
  ['dalenenga<', 'dalenenga-loop>'], ['dalenenga<', 'dalenenga-loop<'], ['simensbraten<', 'simensbraten-loop>'], ['simensbraten<', 'simensbraten-loop<'],
];

/** Stops on them, by line: a name the stop is known to have had, or else that of the place or the street that crosses there. */
const STOPS = {
  gronland: [['Vaterland', 1562, 516], ['Grønland', 1846, 615], ['Grønlandsleiret', 2125, 723], ['Munkegata', 2230, 1241], ['St. Halvards plass', 2229, 1366]],
  schweigaard: [['Bussterminalen Grønland', 1663, 792], ['Platous gate', 1938, 909], ['Oslo gate', 2195, 1062], ['Harald Hårdrådes plass', 2459, 1205], ['Vikengata', 2705, 1289], ['Galgeberg', 2926, 1241]],
  valerenggata: [['Opplandgata', 3196, 1190], ['Vålerenga', 3493, 1071]],
  stromsveien: [['Ingeborgs gate', 3138, 1138], ['Totengata', 3372, 1051]],
  etterstad: [['Etterstad', 3640, 885], ['Østre gravlund', 4060, 672]],
  toyengata: [['Norbygata', 2100, 588], ['Sørligata', 2281, 430]],
  motzfeldt: [['Urtegata', 2001, 457], ['Herslebs gate', 2208, 308]],
  kampen: [['Hagegata', 2539, 381], ['Kjølberggata', 2704, 566], ['Kampen', 2831, 747]],
  vognmannsgata: [['Vognmannsgata', 1596, 640]],
  dronningen: [['Karl Johans gate', 1058, 832], ['Rådhusgata', 963, 1030], ['Myntgata', 927, 1261], ['Akershusstranda', 895, 1348], ['Vippetangen', 793, 1527]],
  tollbugata: [['Fred Olsens gate', 1128, 1011], ['Kirkegata', 903, 903], ['Øvre Slottsgate', 722, 816]],
  nedrevoll: [['Nedre Vollgate', 607, 720]],
  vestbanen: [['Kristian IVs gate', 632, 473], ['Stortingsgata', 572, 582], ['Rådhusgata', 428, 792], ['Rådhusplassen', 219, 794], ['Vestbanen', 150, 720]],
  skillebekk: [['Reichweins gate', -376, 731], ['Munkedamsveien', -656, 734]],
  karljohan: [['Kongens gate', 871, 665], ['Egertorget', 794, 630], ['Eidsvolls plass', 668, 559]],
  sagene: [['Wessels plass', 717, 655], ['Grensen', 808, 512], ['Professor Aschehougs plass', 893, 365], ['Keysers gate', 913, 154], ['Nordahl Bruns gate', 870, -122], ['Akersbakken', 740, -423], ['St. Hanshaugen', 674, -600], ['Colletts gate', 591, -873], ['Geitmyrsveien', 754, -1147], ['Vallegata', 805, -1421], ['Kierschows gate', 897, -1824], ['Sagene kirke', 1277, -2125], ['Arendalsgata', 1586, -2113], ['Bentsebrugata', 1874, -2001]],
  korsvoll: [['Advokat Dehlis plass', 1779, -2211], ['Bergensgata', 1749, -2491], ['Korsvoll', 1777, -2760]],
  rodelokka: [['Rathkes gate', 2230, -536], ['Verksgata', 2154, -778], ['Dælenenggata', 2224, -1017]],
  dalenenga: [['Fjellgata', 2501, -881], ['Dælenenga', 2340, -1030]],
  'dalenenga-loop': [['Marstrandgata', 2176, -1108]],
  lilletorget: [['Lilletorget', 1611, 529], ['Hausmanns gate', 1702.7, 320.3]],
  pilestredet: [['Universitetsgata', 626, 136], ['Nordahl Bruns gate', 499, -18], ['Homansbakken', 195, -583]],
  homansbyen: [['Homansbyen', 146, -940]],
  riddervold: [['Riddervolds gate', -272, 156]],
  exhibition: [['Nobels gate', -1501, -303], ['Elisenbergveien', -1574, -1]],
  skoyen: [['Skøyen stasjon', -2646, -411]],
  rikshospitalet: [['Rikshospitalet', -678, -3243]],
  meyer: [['Sannergata', 1786, -1104]],
  beierbrua: [['Beierbrua', 1739, -1221]],
  simensbraten: [['Jomfruhagen', 2677, 3273], ['Smedstua', 2938, 3024], ['Simensbråten', 3270, 2607]],
};

const COURSES = JSON.parse(readFileSync(new URL('./old/courses.json', import.meta.url), 'utf8'));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Points in a row, with the way along them. */
class Course {
  constructor(p) { this.p = p.filter((q, i) => !i || dist(q, p[i - 1]) > 0.01); this.s = [0]; for (let i = 1; i < this.p.length; i++) this.s.push(this.s[i - 1] + dist(this.p[i], this.p[i - 1])); this.length = this.s.at(-1); }
  /** The piece that holds `s`. */
  piece(s) { let lo = 0, hi = this.p.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.s[m] <= s) lo = m; else hi = m - 1; } return lo; }
  /** Place and direction at `s`; the direction is that over 2 m to each side. `sign` -1 for whoever goes the other way. */
  at(s, sign = 1) {
    const spot = (v) => { const c = Math.max(0, Math.min(this.length, v)), i = this.piece(c), t = (c - this.s[i]) / (this.s[i + 1] - this.s[i] || 1); return [this.p[i][0] + t * (this.p[i + 1][0] - this.p[i][0]), this.p[i][1] + t * (this.p[i + 1][1] - this.p[i][1])]; };
    const [x, z] = spot(s), a = spot(s - 2), b = spot(s + 2), l = dist(a, b) || 1;
    return { x, z, dx: (sign * (b[0] - a[0])) / l, dz: (sign * (b[1] - a[1])) / l };
  }
  /** Nearest place to a point, `about` so far along if that is said: a loop comes by the same place twice. */
  near([x, z], about) {
    let best = { d: Infinity, s: 0 };
    for (let i = 1; i < this.p.length; i++) {
      if (about !== undefined && (this.s[i] < about - 30 || this.s[i - 1] > about + 30)) continue;
      const [a, b] = [this.p[i - 1], this.p[i]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(a[0] + t * dx - x, a[1] + t * dz - z);
      if (d < best.d) best = { d, s: this.s[i - 1] + t * (this.s[i] - this.s[i - 1]) };
    }
    return best;
  }
  part(from, to) { const a = this.at(from), b = this.at(to); return new Course([[a.x, a.z], ...this.p.filter((_, i) => this.s[i] > from + 0.05 && this.s[i] < to - 0.05), [b.x, b.z]]); }
  /** `off` metres to the right. */
  beside(off) { return new Course(this.p.map(([x, z], i) => { const { dx, dz } = this.at(this.s[i]); return [x - dz * off, z + dx * off]; })); }
}

/** A line of a few points with its corners rounded as wide as there is room for, up to 30 m and less where that would take it through a house (`housed` counts metres in houses). */
function rounded(p, housed) {
  const out = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]], u = Math.atan2(b[1] - a[1], b[0] - a[0]), v = Math.atan2(c[1] - b[1], c[0] - b[0]), turn = Math.abs(wrap(v - u));
    if (turn < 0.03) { out.push(b); continue; }
    const arc = (r) => {
      const t = Math.min(r * Math.tan(turn / 2), 0.49 * dist(a, b), 0.49 * dist(b, c)), radius = t / Math.tan(turn / 2), n = Math.max(2, Math.ceil((radius * turn) / 2.5));
      const from = [b[0] - Math.cos(u) * t, b[1] - Math.sin(u) * t], to = [b[0] + Math.cos(v) * t, b[1] + Math.sin(v) * t], w = Math.cos(turn / 2);
      return Array.from({ length: n + 1 }, (_, k) => { const f = k / n, q = [(1 - f) ** 2, 2 * w * f * (1 - f), f ** 2], m = q[0] + q[1] + q[2]; return [0, 1].map((j) => (q[0] * from[j] + q[1] * b[j] + q[2] * to[j]) / m); });
    };
    const all = [30, 25, 21, 18.5].map(arc), cost = all.map((q) => housed(q, HALF + 1.4)), least = Math.min(...cost);
    out.push(...all[cost.findIndex((c) => c <= least + 1)]);
  }
  return [...out, p.at(-1)];
}

/** Moves a line a little to the side in its street, 3 m at most, where the houses stand closer to one of its tracks than to the other. */
function centred(p, house) {
  const c = new Course(p), n = Math.max(2, Math.round(c.length / 3)), at = Array.from({ length: n + 1 }, (_, i) => c.at((c.length * i) / n)), room = HALF + 1.7;
  const free = (q, off) => ![off - room, off + room].some((d) => house(q.x - q.dz * d, q.z + q.dx * d));
  const want = at.map((q) => [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.5, -2.5, 3, -3].find((d) => free(q, d)) ?? 0);
  const wide = want.map((_, i) => want.slice(Math.max(0, i - 3), i + 4).reduce((a, d) => (Math.abs(d) > Math.abs(a) ? d : a), 0));
  const even = (list) => list.map((_, i) => { const w = list.slice(Math.max(0, i - 4), i + 5); return w.reduce((a, d) => a + d, 0) / w.length; }), move = even(even(wide));
  return at.map((q, i) => [q.x - q.dz * move[i], q.z + q.dx * move[i]]);
}

/** The middle of a line: its courses one after the other, each turned so that it begins where the last one ended. */
function middle({ of, p: own, begin, end }) {
  if (own) return own;
  const parts = of.map((name) => {
    const [id, range] = name.split(':'), flat = COURSES[id]?.p; if (!flat) throw new Error(`no course ${id}`);
    const p = Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]), [a, b] = range ? range.split('-').map(Number) : [0, p.length - 1];
    return p.slice(a, b + 1);
  });
  if (parts.length > 1 && Math.min(dist(parts[0][0], parts[1][0]), dist(parts[0][0], parts[1].at(-1))) < Math.min(dist(parts[0].at(-1), parts[1][0]), dist(parts[0].at(-1), parts[1].at(-1)))) parts[0].reverse();
  const out = [...parts[0]];
  for (const p of parts.slice(1)) { if (dist(out.at(-1), p.at(-1)) < dist(out.at(-1), p[0])) p.reverse(); if (dist(out.at(-1), p[0]) > 40) throw new Error(`${of}: ${dist(out.at(-1), p[0]).toFixed(0)} m between two courses`); out.push(...p); }
  if (begin) { const near = out.reduce((b, q, i) => (dist(q, begin.at(-1)) < dist(out[b], begin.at(-1)) ? i : b), 0), on = out.findIndex((q, i) => i >= near && dist(q, begin.at(-1)) > 15); out.splice(0, on, ...begin); }
  if (end) { const near = out.reduce((b, q, i) => (dist(q, end[0]) < dist(out[b], end[0]) ? i : b), 0); out.splice(near, out.length, ...end); }
  return out.filter((q, i) => !i || dist(q, out[i - 1]) > 4 || i === out.length - 1);
}

/** The curve from one place and direction to another with the widest tightest spot, or nothing if a tram could not take it. */
function curve(a, b) {
  const ex = b.x - a.x, ez = b.z - a.z, d = Math.hypot(ex, ez);
  if (d < 9 || ex * a.dx + ez * a.dz < 0.2 * d || ex * b.dx + ez * b.dz < 0.2 * d || a.dx * b.dx + a.dz * b.dz < -0.5) return undefined;
  let best;
  for (const f of [0.3, 0.36, 0.43, 0.5, 0.58, 0.68]) for (const g of [0.3, 0.36, 0.43, 0.5, 0.58, 0.68]) {
    const q = [[a.x, a.z], [a.x + a.dx * f * d, a.z + a.dz * f * d], [b.x - b.dx * g * d, b.z - b.dz * g * d], [b.x, b.z]], p = [];
    let radius = Infinity, length = 0;
    for (let k = 0; k <= 16; k++) {
      const t = k / 16, u = 1 - t, D = [0, 1].map((j) => 3 * (u * u * (q[1][j] - q[0][j]) + 2 * u * t * (q[2][j] - q[1][j]) + t * t * (q[3][j] - q[2][j]))), DD = [0, 1].map((j) => 6 * (u * (q[2][j] - 2 * q[1][j] + q[0][j]) + t * (q[3][j] - 2 * q[2][j] + q[1][j])));
      p.push([0, 1].map((j) => u ** 3 * q[0][j] + 3 * u * u * t * q[1][j] + 3 * u * t * t * q[2][j] + t ** 3 * q[3][j]));
      radius = Math.min(radius, Math.hypot(...D) ** 3 / (Math.abs(D[0] * DD[1] - D[1] * DD[0]) || 1e-9)); if (k) length += dist(p[k], p[k - 1]);
    }
    if (radius >= TIGHT && (!best || Math.min(radius, 60) - length * 0.02 > Math.min(best.radius, 60) - best.length * 0.02)) best = { p, radius, length };
  }
  return best;
}

/**
 * Lays the lines among today's tracks in `index`: new nodes and ways, and points put into the ways that are there. `routes` say which way trams run
 * where the tracks do not. Gives the lines as laid, for the stops and for what stands in their way.
 */
export function oldTracks(index, geo, routes) {
  const notes = [], tracks = []; // { line, course, dir: 1 along or 0 both ways, way (today's), cuts: [{ s, node }], from, to }
  let count = 0;
  const node = (x, z, tags) => { const [lat, lon] = unproject(x, z), id = `old-n${count++}`; index.set(`node/${id}`, { type: 'node', id, lat, lon, ...(tags && { tags }) }); return id; };
  // ---------- today's ----------
  const ways = [...index.values()].filter((w) => w.type === 'way' && w.tags?.railway === 'tram' && !w.tags['x:metro'] && w.nodes.every((n) => geo.pos(n))), ends = new Map();
  const run = new Map(); // way -> 1 or -1 as the lines drive it
  for (const r of routes) {
    const list = r.members.filter((m) => m.type === 'way' && m.role === '').map((m) => index.get(`way/${m.ref}`)).filter(Boolean);
    list.forEach((w, i) => { const next = list[i + 1], prev = list[i - 1], dir = next ? (next.nodes.includes(w.nodes.at(-1)) ? 1 : -1) : prev?.nodes.includes(w.nodes[0]) ? 1 : -1; run.set(w, run.has(w) && run.get(w) !== dir ? 0 : dir); });
  }
  for (const w of ways) {
    const said = { forward: 1, backward: -1, both: 0 }[w.tags['railway:preferred_direction']] ?? run.get(w) ?? 0;
    tracks.push({ way: w, course: new Course(geo.line(w)), dir: said, cuts: [], yard: w.tags.service === 'yard' });
  }
  const at = new Map(); // node -> [{ track, s }]
  for (const t of tracks) { let s = 0; t.way.nodes.forEach((n, i) => { if (i) s += dist(geo.pos(n), geo.pos(t.way.nodes[i - 1])); (at.get(n) ?? at.set(n, []).get(n)).push({ track: t, s }); }); }
  for (const t of tracks) t.way.nodes.forEach((n) => { const here = at.get(n), arms = here.reduce((k, h) => k + (h.s < 0.1 || h.s > h.track.course.length - 0.1 ? 1 : 2), 0), { s } = here.find((h) => h.track === t); if (arms !== 2) t.cuts.push({ s }); }); // no new points close to the old ones
  // Some of today's track is drawn twice between two places (Stortinget). The map keeps the first, if both have the same points: the old lines join that, and what they put into it goes into the other too.
  const twins = [];
  tracks.forEach((t, i) => tracks.forEach((u, j) => {
    if (j <= i || t.way.nodes.at(-1) !== u.way.nodes.at(-1)) return;
    const n = t.way.nodes.find((q, k) => k < t.way.nodes.length - 1 && u.way.nodes.slice(0, -1).includes(q)); if (!n) return;
    const [a, b] = [t, u].map((q) => q.course.s[q.way.nodes.indexOf(n)]); if (Math.abs(t.course.length - a - u.course.length + b) < 0.5) { twins.push({ t, u, a, b }); u.twin = b; }
  }));
  const today = tracks.filter((t) => !t.yard), metro = [...index.values()].filter((w) => w.type === 'way' && (w.tags?.railway === 'subway' || w.tags?.['x:metro'])).map((w) => new Course(geo.line(w)));
  const cells = new Map(), cell = (x, z) => `${Math.floor(x / 20)}_${Math.floor(z / 20)}`;
  const spread = (t) => { for (let s = 0; s <= Math.min(t.course.length, t.twin ?? Infinity); s += 2) { const q = t.course.at(s), k = cell(q.x, q.z); (cells.get(k) ?? cells.set(k, []).get(k)).push({ t, s, ...q }); } };
  today.forEach(spread); metro.forEach((course) => spread({ course, metro: true }));
  const around = (x, z, r) => { const out = [], n = Math.ceil(r / 20); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const q of cells.get(cell(x + i * 20, z + j * 20)) ?? []) if (Math.hypot(q.x - x, q.z - z) < r) out.push(q); return out; };
  /** Where a tram gets to `d` metres on along the straightest track. */
  const onward = (t, s, sign, d) => {
    for (let hop = 0; hop < 12; hop++) {
      const left = sign > 0 ? t.course.length - s : s; if (left >= d || !t.way) { return t.course.at(s + sign * Math.min(d, left), sign); }
      d -= left; const n = sign > 0 ? t.way.nodes.at(-1) : t.way.nodes[0], here = t.course.at(sign > 0 ? t.course.length : 0, sign); let best;
      for (const h of at.get(n)) for (const g of [1, -1]) {
        if ((h.track === t && g === -sign) || (h.track.dir && h.track.dir !== g) || (g > 0 ? h.track.course.length - h.s : h.s) < 0.5) continue;
        const q = h.track.course.at(h.s + g * 3, g), c = q.dx * here.dx + q.dz * here.dz; if (c > 0.3 && c > (best?.c ?? -1)) best = { c, h, g };
      }
      if (!best) return here;
      t = best.h.track; s = best.h.s; sign = best.g;
    }
    return t.course.at(s, sign);
  };
  // ---------- houses ----------
  const lots = new Map();
  for (const e of index.values()) {
    if (!e.tags?.building || e.tags.building === 'roof' || (e.type !== 'way' && e.type !== 'relation') || underground(e.tags)) continue;
    for (const lot of geo.polygons(e)) {
      const xs = lot.outer.map((p) => p[0]), zs = lot.outer.map((p) => p[1]);
      for (let i = Math.floor(Math.min(...xs) / 20); i <= Math.floor(Math.max(...xs) / 20); i++) for (let j = Math.floor(Math.min(...zs) / 20); j <= Math.floor(Math.max(...zs) / 20); j++) { const k = `${i}_${j}`; (lots.get(k) ?? lots.set(k, []).get(k)).push(lot); }
    }
  }
  const house = (x, z) => (lots.get(cell(x, z)) ?? []).some(({ outer, holes }) => inside([x, z], outer) && !holes.some((h) => inside([x, z], h)));
  /** How many points along a curve, `room` metres to each side of it, lie in a house. */
  const housed = (p, room) => p.reduce((n, q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = dist(a, b) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; return n + (house(q[0] - dz * room, q[1] + dx * room) ? 1 : 0) + (house(q[0] + dz * room, q[1] - dx * room) ? 1 : 0); }, 0);
  // ---------- the old ----------
  const laid = [];
  for (const spec of LINES) {
    const whole = new Course(centred(rounded(middle(spec), housed), house)), kind = spec.tracks ?? 2, want = spec.ends ?? ['join', 'join'];
    // Where today's track lies in the same place there is nothing to lay: the line is cut there, and joins it at both sides.
    const free = [], step = 2; let start;
    const same = (s, metro) => { const q = whole.at(s); return around(q.x, q.z, 5).some((o) => !o.t.line && !o.t.metro === !metro && Math.abs(o.dx * q.dx + o.dz * q.dz) > 0.93); };
    const covered = Array.from({ length: Math.floor(whole.length / step) + 1 }, (_, i) => (!spec.p && same(i * step)) || (spec.metro && same(i * step, true)));
    for (let i = 0; i < covered.length; i++) if (covered[i]) { let j = i; while (covered[j + 1]) j++; if ((j - i) * step < 16 && i > 0 && j < covered.length - 1) covered.fill(false, i, j + 1); i = j; }
    covered.forEach((c, i) => { if (!c && start === undefined) start = i * step; if ((c || i === covered.length - 1) && start !== undefined) { free.push([start, c ? i * step : whole.length]); start = undefined; } });
    if (spec.short) free.at(-1)[1] -= spec.short;
    free.filter(([a, b]) => b - a > 30).forEach(([a, b], i, all) => {
      const mid = whole.part(a, b), l = { ...spec, kind, mid, ends: [a > 1 ? (spec.metro && same(a - step, true) ? 'stub' : want[0] === 'leave' ? 'leave' : 'join') : want[0], b < whole.length - 1 ? (spec.metro && (spec.short || same(b, true)) ? 'stub' : 'join') : want[1]], tracks: [] };
      const put = (course, dir, sense) => { const t = { line: l, course, dir, sense, cuts: [], from: 0, to: course.length }; l.tracks.push(t); tracks.push(t); };
      if (kind === 2) { put(mid.beside(HALF), 1, 1); put(new Course([...mid.beside(-HALF).p].reverse()), 1, -1); }
      else if (kind === 1) put(mid, 0, 1);
      else put(kind === 'along' ? mid : new Course([...mid.p].reverse()), 1, kind === 'along' ? 1 : -1);
      laid.push(l); if (all.length > 1) notes.push(`${spec.id}: piece ${i + 1} of ${all.length}, ${(b - a).toFixed(0)} m`);
    });
  }
  /** Metres from a place on a track to the nearest points, on the next way too: up to `APART`, from where they do not matter. */
  const gap = (t, s) => {
    let least = APART;
    const seek = (q, from, sign, left, hop) => {
      for (const c of q.cuts) { const d = (c.s - from) * sign; if (d >= 0 && APART - left + d < least) least = APART - left + d; }
      const rest = left - (sign > 0 ? q.course.length - from : from); if (rest <= 0 || !q.way || hop > 5) return;
      const n = q.way.nodes, id = sign > 0 ? n.at(-1) : n[0], here = at.get(id); if (here.length !== 2) return;
      const { track, s: start } = here.find((h) => h.track !== q) ?? here[0]; seek(track, start, start < 0.1 ? 1 : -1, rest, hop + 1);
    };
    for (const sign of [1, -1]) seek(t, s, sign, APART, 0);
    return least;
  };
  const clear = (t, s) => t.cuts.every((c) => Math.abs(c.s - s) > 4), curves = [];
  // Where a tram stands at today's stops: points there would take the platform's place, or lie under the tram.
  const halts = today.flatMap((t) => t.way.nodes.flatMap((n, i) => (index.get(`node/${n}`)?.tags?.railway === 'tram_stop' ? (t.dir ? [t.dir] : [1, -1]).map((g) => t.course.at(t.course.s[i], g)) : [])));
  const standing = ({ x, z }) => halts.some((h) => { const along = (x - h.x) * h.dx + (z - h.z) * h.dz; return along > -24 && along < 28 && Math.abs((x - h.x) * h.dz - (z - h.z) * h.dx) < 5; });
  /** Points at `s` on a track. */
  const cut = (t, s, sign) => { const q = t.course.at(s), id = node(q.x, q.z); t.cuts.push({ s, node: id }); return { id, q: t.course.at(s, sign) }; };
  const join = (a, b, found) => { const p = cut(a.t, a.s, a.sign), q = cut(b.t, b.s, b.sign); curves.push({ a: p.id, b: q.id, p: found.p, name: (a.t.line ?? b.t.line).name, both: !a.t.dir && !b.t.dir, radius: found.radius, line: a.t.line ?? b.t.line }); return found; };
  /** Whether a curve runs over the platform at one of today's stops: they lie to the right. */
  const over = (p) => p.some(([x, z]) => halts.some((h) => { const along = (x - h.x) * h.dx + (z - h.z) * h.dz, right = (z - h.z) * h.dx - (x - h.x) * h.dz; return along > -21 && along < 21 && right > 1.2 && right < 6; }));
  /** A curve with a point for every metre, as a corner of a house is easily missed between two. */
  const close = (p) => { const c = new Course(p), n = Math.ceil(c.length); return Array.from({ length: n + 1 }, (_, i) => { const q = c.at((c.length * i) / n); return [q.x, q.z]; }); };
  /** Whether a curve starts out on one side of its track and then crosses over to the other: which way it leads would be hard to say. `sign`: the way it leaves `q`. */
  const weaves = (q, p, sign) => {
    const c = new Course(p), off = [];
    // Nor may it swing over its track and back again further on: the rails of both would lie in each other.
    for (let d = 6; d <= Math.min(60, c.length); d += 3) { const m = c.at(d), e = q.s + sign * d; if (e < 0 || e > q.t.course.length) break; const o = q.t.course.at(e, sign); off.push(o.dx * (m.z - o.z) - o.dz * (m.x - o.x)); }
    if (Math.max(...off) > 0.4 && Math.min(...off) < -0.4) return true;
    const [near, far] = [12, 25].map((d) => { const m = c.at(d), e = q.s + sign * d; if (d > c.length || e < 0 || e > q.t.course.length) return 0; const o = q.t.course.at(e, sign); return (o.dx * (m.z - o.z) - o.dz * (m.x - o.x)) / d; });
    return near * far < 0 && Math.abs(near) > 0.001;
  };
  /** The best way from any of the places `from` to any of the places `to`: they lie 4 m apart, and the ones between are tried round the best. */
  const best = (from, to, extra) => {
    const rough = pick(from, to, extra); if (!rough) return undefined;
    const round = (q) => [-2, 0, 2].map((d) => q.s + d).filter((s) => s >= 0 && s <= q.t.course.length).map((s) => ({ ...q, s, ...q.t.course.at(s, q.sign) }));
    return pick(round(rough.a), round(rough.b), extra) ?? rough;
  };
  const pick = (from, to, extra = () => 0) => {
    let win; const near = new Map(), crowd = (q) => { if (!near.has(q)) near.set(q, 4 * (APART - gap(q.t, q.s)) + (!q.t.line && standing(q) ? 60 : 0)); return near.get(q); };
    for (const a of from) if (clear(a.t, a.s)) for (const b of to) if (clear(b.t, b.s) && (a.t !== b.t || a.sign === b.sign)) {
      const d = Math.hypot(a.x - b.x, a.z - b.z); if (d > 80 || (win && d + extra(a, b) > win.cost)) continue;
      const c = curve(a, b); if (!c) continue;
      let cost = c.length + 5 * Math.max(0, WANT - c.radius) + crowd(a) + crowd(b) + extra(a, b); if (win && cost >= win.cost) continue;
      const walls = housed(close(c.p), 1.6); cost += 10 * walls + (over(c.p) ? 80 : 0); if (win && cost >= win.cost) continue; cost += (weaves(a, c.p, a.sign) ? 90 : 0) + (weaves(b, [...c.p].reverse(), -b.sign) ? 90 : 0); if (!win || cost < win.cost) win = { a, b, c, cost, walls };
    }
    return win;
  };
  /** Places on a line's tracks on one side of `m` (metres along its middle), for whoever drives towards it (`into`) or away from it. */
  const places = (l, m, side, into) => {
    const sense = (side === '<') === into ? 1 : -1, j = l.mid.at(m), out = [];
    for (const t of l.tracks) if (!t.dir || t.sense === sense) {
      const sign = t.sense === sense ? 1 : -1, home = t.course.near([j.x, j.z], t.sense > 0 ? m : t.course.length - m).s;
      for (let d = 0; d <= REACH; d += 4) { const s = home + (into ? -1 : 1) * sign * d; if (s < 0 || s > t.course.length) break; out.push({ t, s, sign, back: d, ...t.course.at(s, sign) }); }
    }
    return out;
  };
  const curb = (a, b) => 0.35 * ((a.back ?? 0) + (b.back ?? 0));
  const link = (l, m, side, k, n, other, needed) => {
    for (const [from, to] of [[places(l, m, side, true), places(k, n, other, false)], [places(k, n, other, true), places(l, m, side, false)]]) {
      if (!from.length || !to.length) continue;
      const w = best(from, to, curb); if (w && (w.walls < 7 || needed)) { join(w.a, w.b, w.c); if (w.walls) notes.push(`${l.id}${side} and ${k.id}${other}: ${w.walls} points of houses`); } else notes.push(`${l.id}${side} and ${k.id}${other}: ${w ? `left out, ${w.walls} points of houses` : 'no curve'}`);
    }
  };
  for (const [one, two, needed] of LEGS) {
    let win; const [i, s] = [one.slice(0, -1), one.at(-1)], [j, o] = [two.slice(0, -1), two.at(-1)];
    for (const l of laid) if (l.id === i) for (const k of laid) if (k.id === j) for (let m = 0; m <= l.mid.length + 3; m += 3) {
      // A loop begins and ends in the same place: which of the two it is, is in the leg.
      const c = Math.min(m, l.mid.length), q = l.mid.at(c), [k0, k1] = [k.mid.at(0), k.mid.at(k.mid.length)], tip = Math.hypot(k0.x - k1.x, k0.z - k1.z) < 60 ? (o === '>' ? 0 : k.mid.length) : undefined, e = tip !== undefined && k.mid.at(tip);
      const h = e ? { s: tip, d: Math.hypot(e.x - q.x, e.z - q.z) } : k.mid.near([q.x, q.z]);
      if (!win || h.d < win.d) win = { d: h.d, l, m: c, k, n: h.s };
    }
    if (!win || win.d > 30) { notes.push(`${one} and ${two} do not meet (${win?.d.toFixed(0)} m)`); continue; }
    link(win.l, win.m, s, win.k, win.n, o, needed);
  }
  // Ends that join other track, today's if there is any: a curve onto each way on from there that a tram can take.
  tracks.filter((t) => t.line).forEach(spread);
  for (const l of laid) l.ends.forEach((end, e) => {
    if (end !== 'join' && end !== 'leave') return;
    const m = e ? l.mid.length : 0, j = l.mid.at(m), side = e ? '<' : '>', near = around(j.x, j.z, REACH).filter((q) => !q.t.metro && q.t.line !== l), here = near.filter((q) => !q.t.line), spots = (here.length ? here : near).filter((q) => q.s % 4 < 0.01).flatMap((q) => [1, -1].filter((g) => !q.t.dir || q.t.dir === g).map((sign) => ({ ...q, sign, dx: q.dx * sign, dz: q.dz * sign })));
    const n = { in: 0, out: 0 };
    for (const into of end === 'join' ? [true, false] : [true]) {
      const mine = places(l, m, side, into); if (!mine.length) continue;
      const groups = [];
      // How far on is counted from the end of the line, so that it is the same place for all that lie along one track.
      for (const q of spots) { const past = (q.x - j.x) * q.dx + (q.z - j.z) * q.dz, far = into ? onward(q.t, q.s, q.sign, 75 - past) : onward(q.t, q.s, -q.sign, 75 + past); let g = groups.find((o) => Math.hypot(o.x - far.x, o.z - far.z) < 22); if (!g) groups.push(g = { x: far.x, z: far.z, list: [] }); g.list.push(q); }
      // The easiest two ways are enough, and one that goes through a house only where there is no other.
      const ways = groups.map((g) => ({ g, w: into ? best(mine, g.list, curb) : best(g.list, mine, curb) })).filter((v) => v.w).sort((a, b) => a.w.cost - b.w.cost);
      for (const { g } of ways.filter((v, k) => !k || (k < 2 && !v.w.walls))) { const w = into ? best(mine, g.list, curb) : best(g.list, mine, curb); if (w) { join(w.a, w.b, w.c); n[into ? 'out' : 'in']++; if (w.walls) notes.push(`${l.id}: a curve through ${w.walls} points of houses at ${Math.round(w.a.x)},${Math.round(w.a.z)}`); } }
    }
    notes.push(`${l.id} ${e ? 'last' : 'first'} end: ${n.in} in, ${n.out} out at ${Math.round(j.x)},${Math.round(j.z)}`);
  });
  // ---------- buffers, and as nodes and ways ----------
  for (const l of laid) l.ends.forEach((end, e) => {
    if (end !== 'stub' || l.kind !== 2) return;
    const tail = l.mid.part(e ? l.mid.length - 42 : 0, e ? l.mid.length : 42), t = { line: l, course: e ? tail : new Course([...tail.p].reverse()), dir: 0, sense: 1, cuts: [], from: 0, to: tail.length, buffer: true }, m = e ? l.mid.length - 42 : 42, head = t.course.at(0);
    l.tracks.push(t); tracks.push(t); const id = node(head.x, head.z); t.cuts.push({ s: 0, node: id });
    for (const into of [true, false]) {
      const from = places(l, m, e ? '<' : '>', into).filter((q) => q.t !== t && q.back >= 18), here = { x: head.x, z: head.z, dx: into ? head.dx : -head.dx, dz: into ? head.dz : -head.dz };
      const w = from.map((q) => ({ q, c: into ? curve(q, here) : curve(here, q) })).filter((v) => v.c && clear(v.q.t, v.q.s)).sort((a, b) => a.q.back - 0.1 * Math.min(a.c.radius, 80) - b.q.back + 0.1 * Math.min(b.c.radius, 80))[0];
      if (!w) { notes.push(`${l.id}: no way into its last track`); continue; }
      const p = cut(w.q.t, w.q.s, w.q.sign).id; curves.push({ a: into ? p : id, b: into ? id : p, p: w.c.p, name: l.name, line: l, radius: w.c.radius });
    }
  });
  // One-way track that trams can leave before any has come onto it, or come onto after the last way off: such points go, and those at the other end of their curve.
  for (let again = true; again;) {
    again = false;
    for (const t of tracks) {
      if (!t.line || !t.dir) continue;
      const list = t.cuts.map((c) => ({ c, into: curves.some((q) => q.b === c.node), off: curves.some((q) => q.a === c.node) })).sort((a, b) => a.c.s - b.c.s), first = list.findIndex((q) => q.into), last = list.findLastIndex((q) => q.off);
      const idle = list.find((q, i) => (first >= 0 && i < first) || (last >= 0 && i > last)); if (!idle) continue;
      again = true;
      for (const q of curves.filter((v) => v.a === idle.c.node || v.b === idle.c.node)) {
        curves.splice(curves.indexOf(q), 1); notes.push(`${q.line.id}: a curve goes at ${geo.pos(idle.c.node).map(Math.round)}, where nothing comes from or goes on to`);
        for (const v of tracks) v.cuts = v.cuts.filter((c) => !c.node || (c.node !== q.a && c.node !== q.b));
      }
    }
  }
  // On a street's bridge the track is on the bridge too.
  const bridges = [...index.values()].filter((w) => w.type === 'way' && w.tags?.highway && w.tags.bridge && w.tags.bridge !== 'no' && !/footway|path|steps|cycleway|corridor/.test(w.tags.highway)).map((w) => ({ course: new Course(geo.line(w)), layer: w.tags.layer }));
  const bridge = (m, n) => {
    const a = geo.pos(m), b = geo.pos(n), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = dist(a, b) || 1;
    return bridges.find(({ course }) => { if (Math.abs(course.p[0][0] - c[0]) > 400) return false; const q = course.near(c); if (q.d > 9 || q.s < 0.5 || q.s > course.length - 0.5) return false; const h = course.at(q.s); return Math.abs(h.dx * (b[0] - a[0]) + h.dz * (b[1] - a[1])) / l > 0.85; });
  };
  const points = new Set(tracks.flatMap((t) => t.cuts.map((c) => c.node)));
  const add = (l, nodes, both) => {
    const on = nodes.slice(1).map((n, i) => bridge(nodes[i], n)), far = (i, j) => dist(geo.pos(nodes[i]), geo.pos(nodes[j]));
    for (let i = 1; i < on.length; i++) if (!on[i] !== !on[i - 1]) { // a bridge that begins or ends right by points does so at them: no scraps of track
      const j = [1, -1, 2, -2].map((d) => i + d).find((k) => k >= 0 && k < nodes.length && (points.has(nodes[k]) || k === 0 || k === nodes.length - 1) && far(i, k) < 7); if (j === undefined || points.has(nodes[i])) continue;
      if (j > i) { for (let k = i; k < j; k++) on[k] = on[i - 1]; } else { const v = on[i]; for (let k = j; k < i; k++) on[k] = v; }
    }
    for (let i = 0; i < nodes.length - 1;) {
      const over = on[i]; let j = i + 1; while (j < nodes.length - 1 && !on[j] === !over) j++;
      const id = `old-w${count++}`, w = { type: 'way', id, nodes: nodes.slice(i, j + 1), tags: { railway: 'tram', 'x:old': l.id, name: l.name, ...(over && { bridge: 'yes', layer: over.layer ?? '1' }), ...(both ? {} : { 'railway:preferred_direction': 'forward' }) } };
      index.set(`way/${id}`, w); (l.ways ??= []).push(w); i = j;
    }
  };
  // Stops, on the piece of the line that is nearest; clear of the points.
  const wanted = new Map(laid.map((l) => [l, []]));
  for (const [id, list] of Object.entries(STOPS)) for (const [name, x, z] of list) {
    const l = laid.filter((q) => q.id === id).map((q) => ({ q, d: q.mid.near([x, z]).d })).sort((a, b) => a.d - b.d)[0];
    if (!l || l.d > 15) notes.push(`${name}: not on ${id}`); else wanted.get(l.q).push({ name, x, z });
  }
  for (const { t, u, a, b } of twins) for (const c of t.cuts) if (c.node && c.s > a) u.cuts.push({ node: c.node, s: b + ((c.s - a) * (u.course.length - b)) / (t.course.length - a) });
  for (const t of tracks) {
    const fresh = t.cuts.filter((c) => c.node).sort((a, b) => a.s - b.s);
    if (t.way) { // points put into today's way, each in its place on the line as it is
      if (!fresh.length) continue;
      const list = t.way.nodes.map((n, i) => ({ s: t.course.s[i] ?? 0, node: n })); if (list.length !== t.course.p.length) throw new Error(`way ${t.way.id}: points on top of each other`);
      t.way.nodes = [...list, ...fresh].sort((a, b) => a.s - b.s).map((c) => c.node); continue;
    }
    // What lies past the last points of an end that something else goes on from is not there, nor one-way track that leads nowhere.
    const [first, last] = t.dir && t.sense < 0 ? [t.line.ends[1], t.line.ends[0]] : t.line.ends, open = (end) => t.buffer || (end === 'join' || end === 'leave' || end === 'none' || (end === 'stub' && t.line.kind === 2));
    if (fresh.length && open(first) && fresh[0].s < REACH + 25) t.from = fresh[0].s; else if (!t.buffer && first !== 'stub') if (t.dir && fresh.length) t.from = fresh[0].s; else notes.push(`${t.line.id}: a loose end at ${Object.values(t.course.at(0)).slice(0, 2).map(Math.round)}`);
    if (!t.buffer) { if (fresh.length && open(last) && fresh.at(-1).s > t.course.length - REACH - 25) t.to = fresh.at(-1).s; else if (last !== 'stub') if (t.dir && fresh.length) t.to = fresh.at(-1).s; else notes.push(`${t.line.id}: a loose end at ${Object.values(t.course.at(t.course.length)).slice(0, 2).map(Math.round)}`); }
    const marks = [...fresh, ...[t.from, t.to].filter((s) => !fresh.some((c) => Math.abs(c.s - s) < 0.01)).map((s) => ({ s }))];
    if (!t.buffer) for (const { name, x, z } of wanted.get(t.line)) {
      // The platform and the tram at it reach some 20 m to each side: clear of the points and of the houses, if there is room for that near by.
      const home = t.course.near([x, z]).s, step = (v, off) => { const q = t.course.at(v); return house(q.x - q.dz * off, q.z + q.dx * off); };
      /** How far it is from the middle of the track to the nearest house beside the platform. */
      // It reaches 38 m back from where the tram stops, on the right; on single track there is one the other way too, on the left.
      const wall = (s) => { let least = 4.3; for (const way of t.dir ? [1] : [1, -1]) for (let v = -40; v <= 4; v += 1.5) for (let o = 1.6; o < least; o += 0.15) if (step(s + way * v, o * way)) least = o; return least; };
      const foul = (s) => 30 * (fresh.filter((c) => c.s > s - 24 && c.s < s + 28).length + (s < t.from + 22 || s > t.to - 22 ? 2 : 0));
      const s = Array.from({ length: 81 }, (_, i) => home + (i - 40) * 2).filter((v) => v > t.from + 4 && v < t.to - 4 && marks.every((c) => Math.abs(c.s - v) >= 4)).map((v) => ({ v, cost: foul(v) + 0.5 * Math.abs(v - home), wall: wall(v) })).filter((q) => q.wall >= NARROW).map((q) => ({ ...q, cost: q.cost + 12 * (4.3 - q.wall) })).sort((a, b) => a.cost - b.cost)[0]?.v;
      if (s !== undefined) marks.push({ s, tags: { railway: 'tram_stop', name } }); else notes.push(`${name}: no room on one track of ${t.line.id}`);
    }
    for (let s = t.from + 4; s < t.to - 2; s += 4) if (marks.every((c) => Math.abs(c.s - s) > 1.6)) marks.push({ s });
    const nodes = marks.sort((a, b) => a.s - b.s).map((c, i, all) => c.node ?? node(t.course.at(c.s).x, t.course.at(c.s).z, c.tags ?? (i === all.length - 1 || !i ? { railway: 'buffer_stop' } : undefined)));
    if (nodes.length > 1 && t.to > t.from + 1) add(t.line, nodes, !t.dir);
  }
  for (const c of curves) add(c.line, [c.a, ...c.p.slice(1, -1).map(([x, z]) => node(x, z)), c.b], c.both);
  return { laid, notes, curves };
}

/** Two ways along nearly the same curve, as the old tracks have them, part only further on: they get their left and right 25 m past the points, as the driver is told (`veer` in src/sim/network.ts), or 12 m past them where that says nothing. */
export function leftToRight(edges) {
  const old = (e) => e.segs.some((g) => g.way.tags['x:old']), row = (l) => (l.dir === 1 ? edges[l.edge].xz : [...edges[l.edge].xz].reverse()), course = ([p, q]) => Math.atan2(q[1] - p[1], q[0] - p[0]);
  const spot = (l, left, straight) => {
    const e = edges[l.edge], p = row(l), n = p.length - 1, on = ahead(edges, l); if (left <= e.length || !on.length) return p[Math.min(n, Math.round(left / (e.length / n)))];
    const kink = (m) => Math.abs(wrap(course(row(m)) - course(p.slice(-2)))); return spot(straight ? on.reduce((a, m) => (kink(m) < kink(a) ? m : a)) : on[0], left - e.length, straight);
  };
  const soon = (l, left) => old(edges[l.edge]) || (edges[l.edge].length < left && ahead(edges, l).some((m) => soon(m, left - edges[l.edge].length))); // a short piece of today's track may lead to old
  const lists = edges.flatMap((e, i) => [['a', -1], ['b', 1]].map(([end, dir]) => ({ e, list: e.next[end], last: row({ edge: i, dir }).slice(-2) }))).filter(({ e, list }) => list.length > 1 && (old(e) || list.some((l) => soon(l, 25))));
  const cross = [];
  for (const { list, last } of lists) {
    const veer = (l, d) => wrap(course([last[1], spot(l, d, d > 12)]) - course(last)), far = new Map(list.map((l) => [l, [veer(l, 25), veer(l, 12)]]));
    list.sort((u, v) => { const [a, b] = [far.get(u), far.get(v)]; return Math.abs(a[0] - b[0]) > 0.02 ? a[0] - b[0] : a[1] - b[1]; });
    for (let k = 1; k < list.length; k++) { const [a, b] = [far.get(list[k - 1]), far.get(list[k])]; if (a[1] > b[1] + 0.01) cross.push(`${last[1].map(Math.round)}: ${(a[1] - b[1]).toFixed(3)} at 12 m, ${(b[0] - a[0]).toFixed(3)} at 25 m`); }
  }
  return cross;
}

/** Buildings that have been put up since where the old tracks ran: their numbers in OpenStreetMap, with the line. A tram is 2.65 m wide, and needs a little more. */
export function inTheWay(index, geo, laid, room = 1.36) {
  const cells = new Map(), key = (x, z) => `${Math.floor(x / 10)}_${Math.floor(z / 10)}`, out = new Map();
  for (const l of laid) for (const w of l.ways ?? []) { const c = new Course(geo.line(w)); for (let s = 0; s <= c.length; s += 1) { const q = c.at(s); for (const off of [-room, 0, room]) { const p = [q.x - q.dz * off, q.z + q.dx * off, l.id], k = key(...p); (cells.get(k) ?? cells.set(k, []).get(k)).push(p); } } }
  for (const e of index.values()) {
    if (!e.tags?.building || underground(e.tags) || (e.type !== 'way' && e.type !== 'relation')) continue;
    for (const { outer, holes } of geo.polygons(e)) {
      const xs = outer.map((p) => p[0]), zs = outer.map((p) => p[1]); let hit;
      for (let i = Math.floor(Math.min(...xs) / 10); !hit && i <= Math.floor(Math.max(...xs) / 10); i++) for (let j = Math.floor(Math.min(...zs) / 10); !hit && j <= Math.floor(Math.max(...zs) / 10); j++) hit = (cells.get(`${i}_${j}`) ?? []).find((p) => inside(p, outer) && !holes.some((h) => inside(p, h)));
      if (hit) out.set(e.id, hit[2]);
    }
  }
  return out;
}

/**
 * Moves old track a little away from houses that stand nearer to it than `room`, over some 16 m to each side, as far as there is room across from them.
 * Its ends stay where other track goes on, and else take their place in `nodes` along. `gone` are the buildings that are not there. Tells how many places it moved and how many are left.
 */
export function wallRoom(edges, nodes, index, geo, gone, room = 1.81, reach = 16) {
  const C = 10, cells = new Map(), key = (i, j) => `${i},${j}`, wanted = new Set(), each = (x, z, f) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) f(key(Math.floor(x / C) + a, Math.floor(z / C) + b)); };
  const mine = edges.filter((e) => !e.tunnel && e.segs.some((g) => g.way.tags['x:old'])); for (const e of mine) for (const [x, z] of e.xz) each(x, z, (k) => wanted.add(k));
  for (const e of index.values()) if (e.tags?.building && !gone.has(e.id) && !underground(e.tags) && (e.type === 'way' || e.type === 'relation')) for (const { outer } of geo.polygons(e)) for (let i = 0, j = outer.length - 1; i < outer.length; j = i++) {
    const p = outer[j], q = outer[i], n = Math.ceil(dist(p, q) / 0.5) || 1;
    for (let k = 0; k < n; k++) { const x = p[0] + ((q[0] - p[0]) * k) / n, z = p[1] + ((q[1] - p[1]) * k) / n, c = key(Math.floor(x / C), Math.floor(z / C)); if (wanted.has(c)) (cells.get(c) ?? cells.set(c, []).get(c)).push([x, z]); }
  }
  let moved = 0, left = 0;
  for (const e of mine) {
    const n = e.xz.length - 1, first = e.next.a.length ? 1 : 0, last = e.next.b.length ? n - 1 : n, step = e.length / n, w = Math.ceil(reach / step), way = e.xz.map((_, k) => { const a = e.xz[Math.max(0, k - 1)], b = e.xz[Math.min(n, k + 1)], l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    const at = new Float64Array(n + 1), was = e.xz, walls = was.map(([x, z], k) => { // the walls straight across from each point: how far out, to the right
      const out = [], [dx, dz] = way[k]; each(x, z, (c) => { for (const [u, v] of cells.get(c) ?? []) { const s = (u - x) * dx + (v - z) * dz, o = (v - z) * dx - (u - x) * dz; if (Math.abs(s) <= step / 2 + 0.05 && Math.abs(o) < 4) out.push(o); } }); return out;
    });
    // How far a point has to go to the right to have room, or halfway between two walls.
    const need = (k) => { let lo = -Infinity, hi = Infinity; for (const o of walls[k]) if (o > 0) hi = Math.min(hi, o - room); else lo = Math.max(lo, o + room); return lo > hi ? (lo + hi) / 2 - at[k] : at[k] < lo ? lo - at[k] : at[k] > hi ? hi - at[k] : 0; };
    // A dead end is cut short of a wall ahead of its buffers.
    const near = (p) => { let d = 9; each(...p, (c) => { for (const q of cells.get(c) ?? []) d = Math.min(d, dist(p, q)); }); return d; };
    const cut = (row) => { let k = 0; while (k < 3 && k < n - 12 && near(row[k]) < room) k++; return k; }, [head, tail] = [first ? 0 : cut(was), last < n ? 0 : cut([...was].reverse())];
    if (!head && !tail && !was.some((_, k) => Math.abs(need(k)) > 0.01)) continue;
    for (let round = 0; round < 60; round++) {
      let most = 0, m = 0; for (let k = first; k <= last; k++) { const d = need(k); if (Math.abs(d) > Math.abs(most)) { most = d; m = k; } } if (Math.abs(most) < 0.01) break;
      const free = (k) => { const t = Math.min(1, (Math.min(first ? k : n, last < n ? n - k : n) * step) / 10); return t * t * (3 - 2 * t); }, own = Math.max(0.3, free(m)); // ends stay, and nearly so the metres next to them
      for (let k = Math.max(first, m - w); k <= Math.min(last, m + w); k++) at[k] += (most * 0.8 * (1 + Math.cos((Math.PI * (k - m)) / w))) / 2 * Math.min(1, free(k) / own);
    }
    const bad = was.filter((_, k) => Math.abs(need(k)) > 0.05).length; if (bad) left++; moved++;
    const line = new Course(was.map(([x, z], k) => [x - way[k][1] * at[k], z + way[k][0] * at[k]]).slice(head, n + 1 - tail)), m = Math.max(1, Math.round(line.length / step));
    e.xz = Array.from({ length: m + 1 }, (_, k) => (k === 0 ? line.p[0] : k === m ? line.p.at(-1) : (({ x, z }) => [x, z])(line.at((line.length * k) / m)))); e.length = line.length;
    if (!first) nodes[e.a] = [...e.xz[0]]; if (last === n) nodes[e.b] = [...e.xz[m]];
  }
  return { moved, left };
}

/**
 * The old lines, as they ran in one year (tools/old/lines.json, from Oslos spor too): each finds its way through the track as built, by the
 * course it had. Gives routes with their stops, as the relations of OpenStreetMap have them, and the way of each as edges.
 */
export function oldLines(index, geo, edges) {
  const routes = [], paths = [], notes = [], own = edges.flatMap((e, i) => (e.third ? [] : [i]));
  const box = own.map((i) => { const xs = edges[i].xz.map((p) => p[0]), zs = edges[i].xz.map((p) => p[1]); return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; });
  const stop = (id) => { const g = index.get(`node/${id}`)?.tags; return g?.name && (g.railway === 'tram_stop' || (g.public_transport === 'stop_position' && g.tram === 'yes')) ? g.name.replace(/ \([A-Z]\)$/, '') : undefined; };
  for (const line of JSON.parse(readFileSync(new URL('./old/lines.json', import.meta.url), 'utf8'))) {
    const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]), there = pairs(line.o), home = line.b ? pairs(line.b) : [...there].reverse();
    for (const [from, to, p] of [[line.from, line.to, there], [line.to, line.from, home]]) {
      const course = new Course(p), n = Math.max(2, Math.round(course.length / 120)), marks = Array.from({ length: n + 1 }, (_, i) => course.at((course.length * i) / n));
      const off = new Map(), by = new Map(); // edge -> how far it is from the course; -> the marks it passes
      own.forEach((i, k) => {
        const e = edges[i], [x0, z0, x1, z1] = box[k], pts = [0.1, 0.3, 0.5, 0.7, 0.9].map((f) => e.xz[Math.round(f * (e.xz.length - 1))]);
        off.set(i, pts.reduce((a, q) => a + Math.min(80, course.near(q).d), 0) / pts.length);
        by.set(i, new Set(marks.flatMap((m, j) => (m.x > x0 - 25 && m.x < x1 + 25 && m.z > z0 - 25 && m.z < z1 + 25 && e.xz.some(([x, z]) => Math.hypot(x - m.x, z - m.z) < 25) ? [j] : []))));
      });
      const price = (l) => { const e = edges[l.edge]; return e.length * (1 + off.get(l.edge) / 4) * (e.way === -l.dir ? 8 : 1); };
      // Cheapest way that passes the marks in their order; one may be left out, at a price. A line that ends where it began needs the order.
      const open = [], best = new Map(), put = (l, k, c, prev) => { while (k <= n && by.get(l.edge).has(k)) k++; const key = `${l.edge}/${l.dir}/${k}`; if (c < (best.get(key) ?? Infinity)) { best.set(key, c); let i = open.push({ l, k, c, key, prev }) - 1; while (i) { const j = (i - 1) >> 1; if (open[j].c <= open[i].c) break; [open[i], open[j]] = [open[j], open[i]]; i = j; } } };
      const take = () => { const top = open[0], last = open.pop(); if (open.length) { open[0] = last; for (let i = 0; ;) { let j = 2 * i + 1; if (j >= open.length) break; if (j + 1 < open.length && open[j + 1].c < open[j].c) j++; if (open[i].c <= open[j].c) break; [open[i], open[j]] = [open[j], open[i]]; i = j; } } return top; };
      // It sets out the way the course does.
      const sets = (j, any) => own.flatMap((i) => (by.get(i).has(j) ? [1, -1] : []).filter((dir) => { // it sets out the way the course does
        const h = course.at((course.length * j) / n + 10); if (edges[i].way === -dir) return false; if (any) return true;
        return edges[i].xz.some(([x, z], k, p) => { if (Math.hypot(x - marks[j].x, z - marks[j].z) > 25) return false; const a = p[Math.max(0, k - 2)], b = p[Math.min(p.length - 1, k + 2)]; return dir * ((b[0] - a[0]) * h.dx + (b[1] - a[1]) * h.dz) > 0.5 * dist(a, b); });
      }).map((dir) => ({ l: { edge: i, dir }, j })));
      for (const { l, j } of sets(0)) put(l, j, price(l)); for (const { l, j } of sets(0, true)) put(l, j, 400 + price(l)); // round a loop the other way, if need be
      if (!open.length) for (const { l, j } of sets(1)) put(l, j, price(l));
      let end;
      while (open.length && !end) {
        const q = take(); if (q.c > best.get(q.key)) continue;
        if (q.k > n) { end = q; break; }
        put(q.l, q.k + 1, q.c + 1500, q.prev);
        for (const l of ahead(edges, q.l)) if (!edges[l.edge].third) put({ edge: l.edge, dir: l.dir }, q.k, q.c + price(l), q);
      }
      const name = `${line.ref} ${from} → ${to} ${line.year}`; if (!end) { const k = Math.max(0, ...[...best.keys()].map((v) => +v.split('/')[2])), m = marks[Math.min(k, n)]; notes.push(`${name}: no way on from ${Math.round(m.x)},${Math.round(m.z)}`); continue; }
      const path = []; for (let q = end; q; q = q.prev) path.unshift(q.l);
      // On to the stop at the end, if it is a little past where the course ends.
      const tip = course.at(course.length), named = (l) => edges[l.edge].ids.some((id) => stop(id) && Math.hypot(geo.pos(id)[0] - tip.x, geo.pos(id)[1] - tip.z) < 130);
      for (let k = 0, more = []; k < 4 && !named(path.at(-1)); k++) { const l = [...ahead(edges, more.at(-1) ?? path.at(-1))].filter((q) => !edges[q.edge].third && edges[q.edge].way !== -q.dir).sort((a, b) => Math.abs(a.turn) - Math.abs(b.turn))[0]; if (!l) break; more.push({ edge: l.edge, dir: l.dir }); if (named(l)) { path.push(...more); break; } }
      const members = [], names = [], links = []; let last;
      for (const [n, l] of path.entries()) for (const id of l.dir > 0 ? edges[l.edge].ids : [...edges[l.edge].ids].reverse()) {
        const s = stop(id); if (!s || members.some((m) => m.ref === id)) continue;
        const at = geo.pos(id); if (last && last.name === s && Math.hypot(at[0] - last.at[0], at[1] - last.at[1]) < 90) continue;
        last = { name: s, at }; members.push({ type: 'node', ref: id, role: 'stop' }); names.push(s); links.push(n);
      }
      // Track goes on past an end, and the stops on it are not the line's.
      const past = (m) => course.near(geo.pos(m.ref)).d > 45 && Math.min(...[course.at(0), tip].map((q) => Math.hypot(geo.pos(m.ref)[0] - q.x, geo.pos(m.ref)[1] - q.z))) > 60;
      // Nor does it turn in the loop at its end and call at the same stops once more.
      const cutFirst = () => { members.shift(); names.shift(); links.shift(); }, cutLast = () => { members.pop(); names.pop(); links.pop(); };
      while (members.length > 2 && (past(members[0]) || names.slice(1, 13).includes(names[0]))) cutFirst();
      while (members.length > 2 && (past(members.at(-1)) || names.slice(-13, -1).includes(names.at(-1)))) cutLast();
      // From there on the way begins with room behind the first stop for the whole tram, and goes on a little past the last.
      const way = [path[links[0]]], on = (l, id) => { const e = edges[l.edge], [x, z] = geo.pos(id), k = e.xz.reduce((b, q, j) => (Math.hypot(q[0] - x, q[1] - z) < Math.hypot(e.xz[b][0] - x, e.xz[b][1] - z) ? j : b), 0), d = (k / (e.xz.length - 1)) * e.length; return l.dir > 0 ? d : e.length - d; };
      const next = (l, sign) => ahead(edges, sign > 0 ? l : { edge: l.edge, dir: -l.dir }).map((q) => ({ edge: q.edge, dir: sign * q.dir, turn: Math.abs(q.turn) })).filter((q) => !edges[q.edge].third && edges[q.edge].way !== -q.dir).sort((a, b) => a.turn - b.turn).map(({ edge, dir }) => ({ edge, dir }))[0];
      way.push(...path.slice(links[0] + 1, links.at(-1) + 1));
      for (let room = on(way[0], members[0].ref), k = links[0] - 1; room < 45; k--) { const l = path[k] ?? next(way[0], -1); if (!l) { notes.push(`${name}: only ${room.toFixed(0)} m behind ${names[0]}`); break; } way.unshift(l); room += edges[l.edge].length; }
      for (let room = edges[way.at(-1).edge].length - on(way.at(-1), members.at(-1).ref), k = links.at(-1) + 1; room < 12; k++) { const l = path[k] ?? next(way.at(-1), 1); if (!l) break; way.push(l); room += edges[l.edge].length; }
      path.splice(0, path.length, ...way);
      const far = path.filter((l) => off.get(l.edge) > 15).reduce((a, l) => a + edges[l.edge].length, 0), against = path.filter((l) => edges[l.edge].way === -l.dir).reduce((a, l) => a + edges[l.edge].length, 0);
      notes.push(`${name}: ${path.reduce((a, l) => a + edges[l.edge].length, 0).toFixed(0)} m for ${course.length.toFixed(0)}, ${far.toFixed(0)} m off its course, ${against.toFixed(0)} m against the traffic: ${names.join(' · ')}`);
      if (members.length < 2) continue;
      routes.push({ type: 'relation', id: `old-${line.ref}-${line.year}-${routes.length}`, tags: { ref: `${line.ref}/${line.year}`, from, to, name }, members, old: { ref: line.ref, year: line.year } }); paths.push(path);
    }
  }
  return { routes, paths, notes };
}

/**
 * Heights for the old track as the points of `smoothHeights` (tools/track.mjs): where it runs along a street's bridge, that of the deck, and where the
 * ground round the bridges has been surveyed (tools/bridges.mjs), that of the ground, and else that of the street it lies in (tools/roadheights.mjs).
 * Off the streets the coarse land will do. Also tells which ground the
 * bridges are to leave to the track: that beside it where the two lie about level, but not under a deck.
 */
export function oldHeights(edges, ground, decks, street) {
  // The survey's decks are a little uneven: the rails lie along the top of that, or they would sink into the bumps.
  const tops = decks.map(({ line }) => {
    const c = new Course(line.map(([x, z]) => [x, z])), n = Math.ceil(c.length), y = (s) => { const i = Math.max(1, c.s.findIndex((v) => v >= s)), f = Math.max(0, Math.min(1, (s - c.s[i - 1]) / (c.s[i] - c.s[i - 1] || 1))); return line[i - 1][2] + (line[i][2] - line[i - 1][2]) * f; };
    const raw = Array.from({ length: n + 1 }, (_, i) => y(Math.min(i, c.length))), near = (i) => [Math.max(0, i - 5), Math.min(n, i + 5)];
    // The highest bump within 5 m, apart from how the bridge itself climbs, or the rails would hang over every slope.
    const climb = raw.map((_, i) => { const [p, q] = near(i); return (raw[q] - raw[p]) / (q - p || 1); }), flat = (l, i, f) => { const [p, q] = near(i); return f(l.slice(p, q + 1).map((v, j) => v - climb[i] * (p + j - i))); };
    const mean = (l) => l.reduce((a, v) => a + v, 0) / l.length, high = raw.map((_, i) => flat(raw, i, (l) => Math.max(...l))), top = high.map((_, i) => flat(high, i, mean));
    const at = (l) => (s) => l[Math.max(0, Math.min(n, Math.round(s)))]; return { c, at: at(top), deck: at(raw) };
  });
  const points = [], open = [], on = [];
  edges.forEach((e, i) => {
    if (e.tunnel || !e.segs.some((g) => g.way.tags['x:old'])) return;
    const way = (k) => { const a = e.xz[Math.max(0, k - 1)], b = e.xz[Math.min(e.xz.length - 1, k + 1)], l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    // The street's heights, but not where they jump: there the survey has another street, over or under this one.
    const heights = e.xz.map(([x, z], k) => street(x, z, ...way(k))), w = Math.max(3, Math.round(26 / (e.length / (e.xz.length - 1))));
    const kept = heights.map((v, k) => { const l = heights.slice(Math.max(0, k - w), k + w + 1).filter((u) => u !== undefined).sort((p, q) => p - q); return v !== undefined && Math.abs(v - l[l.length >> 1]) < 0.7 ? v : undefined; });
    e.xz.forEach(([x, z], k) => {
      const a = e.xz[Math.max(0, k - 1)], b = e.xz[Math.min(e.xz.length - 1, k + 1)], l = dist(a, b) || 1; let deck, by;
      for (const [j, { half, line }] of decks.entries()) for (let n = 1; n < line.length; n++) {
        const [p, q] = [line[n - 1], line[n]]; if (Math.abs(p[0] - x) > 40 || Math.abs(p[1] - z) > 40) continue;
        const m = dist(p, q) || 1, dx = (q[0] - p[0]) / m, dz = (q[1] - p[1]) / m, s = (x - p[0]) * dx + (z - p[1]) * dz, side = Math.abs((x - p[0]) * dz - (z - p[1]) * dx);
        if (s < -0.5 || s > m + 0.5 || side > half + 2.4 || Math.abs(dx * (b[0] - a[0]) + dz * (b[1] - a[1])) / l < 0.85) continue;
        if (side > half) { if (!by || side < by.side) by = { side, y: tops[j].at(tops[j].c.s[n - 1] + s) }; continue; }
        if (deck && side >= deck.side) continue;
        const along = tops[j].c.s[n - 1] + s; deck = { side, y: tops[j].at(along), own: side < half - 0.9 ? tops[j].deck(along) : -Infinity };
      }
      // Just beside the end of a bridge, where that lies on the ground, the rails are level with it, or the land could not meet both.
      const low = e.bridge ? undefined : ground(x, z) ?? kept[k], level = !deck && by && low !== undefined && Math.abs(low - by.y) < 0.45, y = deck?.y ?? (level ? by.y : low);
      if (y !== undefined) points.push(deck ? [x, z, y, true, 400] : level ? [x, z, y, true, 100] : [x, z, y]);
      if (deck) on.push({ x, z, i, k, y: deck.y, deck: deck.own }); else if (!e.bridge) open.push({ x, z, i, k });
    });
  });
  const near = new Map(), cell = (x, z) => `${Math.floor(x / 20)}_${Math.floor(z / 20)}`;
  for (const q of open) { const c = cell(q.x, q.z); (near.get(c) ?? near.set(c, []).get(c)).push(q); }
  // The ground stays as it was laid to the rails wherever it carries them: the corners of every square of 10 m they cross, and those near by that differ little. On a bridge the deck does that.
  const stays = (x, z, y) => {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of near.get(cell(x + a * 20, z + b * 20)) ?? []) if ((Math.abs(q.x - x) < 12.5 && Math.abs(q.z - z) < 12.5) || (Math.hypot(q.x - x, q.z - z) < 15 && Math.abs(edges[q.i].y[q.k] - y) < 0.8)) return true;
    return false;
  };
  /** Where both rails, which bend less than a street does, came to lie under a deck: points that much higher for another go. */
  const sunk = () => on.flatMap((q) => { const under = q.deck - edges[q.i].y[q.k]; if (!(under > 0.02)) return []; q.y += under; return [[q.x, q.z, q.y, true, 400, 0.01]]; });
  return { points, stays, sunk };
}

/**
 * Where old rails that cross on the level, or lie side by side, came to different heights: points between them for another go, or today's own height
 * where one of them is there today. The land cannot meet both. They are compared where they cross, or straight across from each other, as on a hill the
 * points along them lie at different heights anyway.
 */
export function level(edges) {
  const FALL = 0.02, old = edges.map((e) => e.segs.some((g) => g.way.tags['x:old'])), cells = new Map(), key = (x, z) => `${Math.floor(x / 6)},${Math.floor(z / 6)}`, points = [];
  edges.forEach((e, i) => { if (!e.tunnel && !e.bridge && !e.third) e.xz.forEach(([x, z], k) => { const p = Math.max(0, k - 1), q = Math.min(e.xz.length - 1, k + 1), a = e.xz[p], b = e.xz[q], l = dist(a, b) || 1, c = key(x, z); (cells.get(c) ?? cells.set(c, []).get(c)).push({ i, k, x, z, y: e.y[k], dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, up: (e.y[q] - e.y[p]) / l }); }); });
  for (const list of cells.values()) for (const p of list) if (old[p.i]) {
    const step = edges[p.i].length / (edges[p.i].xz.length - 1), others = new Map();
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of cells.get(key(p.x + a * 6, p.z + b * 6)) ?? []) {
      if (q.i === p.i && Math.abs(q.k - p.k) * step < 25) continue;
      const x = p.x - q.x, z = p.z - q.z, d = Math.hypot(x, z), along = Math.abs(p.dx * q.dx + p.dz * q.dz) > 0.9; if (d >= (along ? 5.2 : 1.5) || d >= (others.get(q.i)?.d ?? 99)) continue;
      const turn = q.dx * p.dz - q.dz * p.dx, s = along ? 0 : (x * q.dz - z * q.dx) / turn, by = q.y + q.up * ((x + p.dx * s) * q.dx + (z + p.dz * s) * q.dz) - (p.y + p.up * s);
      if (Math.abs(by) < 1) others.set(q.i, { d, by: along ? Math.sign(by) * Math.max(0, Math.abs(by) - FALL * d) : by, now: !old[q.i], along });
    }
    // Where several meet, each goes to the middle of them all, or they would only agree two and two. Where some cross, those beside may lie as the street falls.
    const near = [...others.values()], cross = near.filter((q) => !q.along), all = cross.length ? cross : near, now = all.filter((q) => q.now).sort((a, b) => a.d - b.d)[0];
    if (now ? Math.abs(now.by) > 0.03 : all.some((q) => Math.abs(q.by) > 0.03)) points.push([p.x, p.z, p.y + (now ? now.by : all.reduce((t, q) => t + q.by, 0) / (all.length + 1)), true, 4000, 0.01]); // for this point alone: other track near it climbs its own way
  }
  return points;
}

/**
 * Moves the corners of the land a little where it does not meet the old rails: over them, too far under them, or over a platform beside them. Today's
 * track near by is held to the same limits. Where the rails lie on a street's bridge the land only has to stay under them. `decks` are the bridges as the
 * game has them (src/world/decks.ts), `town` those of them that were
 * surveyed (tools/bridges.mjs), and `made` tells of the places whose land is made by hand.
 */
export function settle(chunks, size, edges, stops, decks, town, made) {
  const G = 10, n = size / G, land = new Map(), old = (e) => e.segs.some((g) => g.way.tags['x:old']);
  const each = (i, j, f) => { for (const a of i % n ? [Math.floor(i / n)] : [i / n - 1, i / n]) for (const b of j % n ? [Math.floor(j / n)] : [j / n - 1, j / n]) { const h = chunks.get(`${a}_${b}`)?.terrain.h; if (h) f(h, (j - b * n) * (n + 1) + i - a * n); } };
  const corner = (i, j) => { const k = `${i},${j}`; if (!land.has(k)) { const c = { i, j, h: undefined }; each(i, j, (h, q) => { c.h ??= h[q] / 100; }); c.was = c.h; land.set(k, c); } return land.get(k); };
  /** How wide a bridge is at its narrowest, to each side: at its ends it spreads out over the ground beside it. */
  const half = new Map(decks.map((d) => [d, Math.min(...d.stations.map((q) => Math.min(q.l, q.r)))]));
  const onDeck = (x, z) => decks.some((d) => town.has(d) && Math.abs(d.find(x, z, 0.6)?.side ?? 99) <= half.get(d) + 0.6);
  const rules = [], cells = new Set(), beside = [], rule = (x, z, y, lo, hi, rail = false) => {
    const i = Math.floor(x / G), j = Math.floor(z / G), u = x / G - i, v = z / G - j, c = (u + v < 1 ? [[0, 0, 1 - u - v], [1, 0, u], [0, 1, v]] : [[1, 1, u + v - 1], [0, 1, 1 - u], [1, 0, 1 - v]]).map(([a, b, w]) => ({ c: corner(i + a, j + b), w }));
    if (c.every((q) => q.c.h >= 0)) rules.push({ c, y, lo, hi, rail, sum: c.reduce((t, q) => t + q.w * q.w, 0) });
  };
  /** The land as it is now. */
  const now = (x, z) => { const i = Math.floor(x / G), j = Math.floor(z / G), u = x / G - i, v = z / G - j, h = (a, b) => corner(i + a, j + b).h; return u + v < 1 ? h(0, 0) * (1 - u - v) + h(1, 0) * u + h(0, 1) * v : h(1, 1) * (u + v - 1) + h(0, 1) * (1 - u) + h(1, 0) * (1 - v); };
  const course = (e, k) => { const p = e.xz[Math.max(0, k - 1)], q = e.xz[Math.min(e.xz.length - 1, k + 1)], l = dist(p, q) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
  for (const e of edges) if (old(e) && !e.tunnel) for (const [x, z] of e.xz) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) cells.add(`${Math.floor(x / 20) + a},${Math.floor(z / 20) + b}`);
  const near = (x, z) => cells.has(`${Math.floor(x / 20)},${Math.floor(z / 20)}`); decks = decks.filter((d) => d.stations.some((q) => near(q.x, q.z)));
  const open = (e, k) => !e.own && !e.depot && !e.bank && !e.cut?.some((_, j) => j % 2 === 0 && k >= e.cut[j] && k <= e.cut[j + 1]);
  for (const e of edges) if (!e.tunnel && !e.bridge) e.xz.forEach(([x, z], k) => {
    if (!near(x, z) || !open(e, k)) return;
    const [dx, dz] = course(e, k), mine = old(e), under = onDeck(x, z);
    for (const side of [-2, -0.75, 0, 0.75, 2]) {
      const px = x - dz * side, pz = z + dx * side, low = mine ? -0.16 : -0.19;
      if (under && !onDeck(px, pz) && now(px, pz) > e.y[k] - 0.6) beside.push([px, pz, e.y[k] + low]);
      rule(px, pz, e.y[k], under ? -99 : low, Math.abs(side) === 2 ? (mine ? 0.05 : 0.11) : mine ? 0.02 : 0.04, Math.abs(side) === 0.75);
    }
  });
  for (const s of stops) {
    const e = edges[s.edge], last = e.xz.length - 1; if (e.tunnel || e.third || e.bridge || e.metro) continue;
    for (let q = Math.max(0, s.from); q <= Math.min(e.length, s.to); q += 2) {
      const k = Math.round((q / e.length) * last), [x, z] = e.xz[k], [dx, dz] = course(e, k).map((v) => v * s.dir * s.side); if (!near(x, z) || !open(e, k)) continue;
      for (let o = 1.5; o <= Math.min(5, s.wall ?? 5); o += 0.7) rule(x - dz * o, z + dx * o, e.y[k], -99, 0.12);
    }
  }
  // Nor may the land come up through those bridges, and at their ends it meets them. Where it is far off, the end lies on something else.
  for (const d of decks) {
    for (let s = 0; s <= d.length; s += 1) { const q = d.at(s); if (near(q.x, q.z)) for (const f of [-0.95, -0.5, 0, 0.5, 0.95]) { const x = q.x - q.dz * f * half.get(d), z = q.z + q.dx * f * half.get(d); if (!made(x, z) && town.has(d) && now(x, z) - q.y < 1.5) rule(x, z, q.y, -99, -0.02); } }
    for (const [q, past] of [[d.at(0), -0.5], [d.at(d.length), 0.5]]) { const x = q.x + q.dx * past, z = q.z + q.dz * past; if (near(x, z) && !made(x, z) && Math.abs(now(x, z) - q.y) < 1 && !decks.some((o) => o !== d && o.find(x, z))) rule(x, z, q.y, -0.08, 0.02); }
  }
  const off = (r) => { const h = r.c.reduce((t, q) => t + q.w * q.c.h, 0) - r.y; return h > r.hi ? r.hi - h : h < r.lo ? r.lo - h : 0; }, count = () => rules.filter((r) => Math.abs(off(r)) > 0.01).length, before = count();
  for (let i = 0; i < 600; i++) { let most = 0; for (const r of rules) { const d = off(r); if (Math.abs(d) < 0.002) continue; most = Math.max(most, Math.abs(d)); for (const q of r.c) q.c.h = Math.max(0, q.c.h + (d * q.w) / r.sum); } if (most < 0.004) break; }
  const of = new Map(); for (const r of rules) for (const q of r.c) (of.get(q.c) ?? of.set(q.c, []).get(q.c)).push({ r, w: q.w });
  /** How far a corner can go up (1) or down (-1) before it comes in the way of anything. */
  const free = (c, way, most) => { for (const { r, w } of of.get(c) ?? []) if (w > 0.02) { const h = r.c.reduce((t, q) => t + q.w * q.c.h, 0) - r.y; most = Math.min(most, Math.max(0, 0.01 + (way > 0 ? r.hi - h : h - r.lo)) / w); } return most; };
  // Some went further than they had to, as all were moved in turn: back towards where they were.
  for (let n = 0; n < 12; n++) for (const c of land.values()) if (c.h !== undefined && Math.abs(c.h - c.was) > 0.005) { const way = Math.sign(c.was - c.h); c.h += way * free(c, way, Math.abs(c.was - c.h)); }
  // The land beside a bridge that carries rails, where it is nearly level with them, comes up to them as far as nothing else is in the way.
  for (let n = 0; n < 4; n++) for (const [x, z, y] of beside) {
    const i = Math.floor(x / G), j = Math.floor(z / G);
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const need = y - now(x, z); if (need < 0.01) break; const c = corner(i + a, j + b); if (!(c.h >= 0)) continue;
      const up = free(c, 1, Math.min(need, c.was + 0.5 - c.h)); if (up > 0) c.h += up;
    }
  }
  // Last of all nothing may cover a rail, if the land beside has to lie a few centimetres lower than it should for that.
  const rails = rules.filter((r) => r.rail);
  for (let n = 0; n < 40; n++) { let left = 0; for (const r of rails) { const d = r.c.reduce((t, q) => t + q.w * q.c.h, 0) - r.y - 0.03; if (d < 0.003) continue; left++; for (const q of r.c) q.c.h = Math.max(0, q.c.h - (d * q.w) / r.sum); } if (!left) break; }
  let moved = 0, most = 0; for (const { i, j, h, was } of land.values()) if (h !== undefined && Math.abs(h - was) > 0.005) { moved++; most = Math.max(most, Math.abs(h - was)); each(i, j, (l, q) => { l[q] = Math.round(h * 100); }); }
  return `the land by the old rails: ${before} places of ${rules.length} off, ${count()} after moving ${moved} corners, ${most.toFixed(2)} m at most`;
}

/** Takes in the awnings, and leaves out the shop fronts, that would stand over old track: the houses there were drawn for streets without it. */
export function shopRoom(edges, chunks) {
  const rails = pieces(edges.filter((e) => e.segs.some((g) => g.way.tags['x:old']))); let n = 0;
  for (const c of chunks.values()) for (const b of c.buildings) if (b.s) b.s = b.s.flatMap((s) => {
    const [, x0, z0, x1, z1] = s, l = Math.hypot(x1 - x0, z1 - z0) || 1, near = (out) => Math.min(...[0, 0.25, 0.5, 0.75, 1].map((t) => rails.off(x0 + (x1 - x0) * t + ((z1 - z0) / l) * out, z0 + (z1 - z0) * t - ((x1 - x0) / l) * out))) < 1.75;
    if (!near(s[8] ? 1.3 : 0.4)) return [s]; n++; return s[8] && !near(0.4) ? [s.slice(0, 8)] : [];
  });
  return n;
}

/**
 * Moves the stops on old track that have a house or another track on their platform to where there is room, at most 40 m along the track. Where there
 * is none, it tells them how far it is to the nearest house, `wall` in metres from the middle of the track, where that is less than a platform usually
 * needs. Between houses so near that not even a narrow one fits, it looks 60 m along for the widest place there is.
 */
export function platformWalls(stops, edges, chunks, size) {
  let n = 0, moved = 0; const rails = pieces(edges);
  for (const s of stops) {
    const e = edges[s.edge], last = e.xz.length - 1; if (!e.segs.some((g) => g.way.tags['x:old'])) continue;
    /** The place q metres along the track, o metres out on the platform's side. */
    const spot = (q) => { const k = Math.max(0, Math.min(last - 1, Math.floor((q / e.length) * last))), a = e.xz[k], b = e.xz[k + 1], l = dist(a, b) || 1, f = (q / e.length) * last - k, dx = ((b[0] - a[0]) / l) * s.dir * s.side, dz = ((b[1] - a[1]) / l) * s.dir * s.side; return f < 0 || f > 1 ? undefined : { y: e.y[k], at: (o) => [a[0] + (b[0] - a[0]) * f - dz * o, a[1] + (b[1] - a[1]) * f + dx * o] }; };
    const room = (from, to) => {
      let least = 4.4;
      for (let q = from - 1; q <= to + 1; q += 1) {
        const p = spot(q); if (!p) continue;
        for (let o = 1.6; o < least; o += 0.1) {
          const [x, z] = p.at(o);
          if (housed(chunks, size, x, z)) least = o;
        }
      }
      return least;
    };
    /** Whether the board where trams stop, 1.7 m out, is clear of trams on other track. */
    const clear = (front) => [-1.5, 0, 1.5].every((by) => { const p = spot(front + by); if (!p) return true; const [x, z] = p.at(1.7); return rails.off(x, z, p.y, s.edge) > 1.75; });
    const others = stops.filter((o) => o !== s && o.edge === s.edge && o.dir === s.dir).map((o) => o.s), apart = (at) => others.every((o) => Math.abs(o - at) > 60);
    const steps = (most) => Array.from({ length: most }, (_, i) => (i % 2 ? -1 : 1) * (Math.floor(i / 2) + 1) * 2), set = (from, to, at) => { for (const [c, v] of [['s', at], ['from', from], ['to', to]]) s[c] = Math.round(v * 10) / 10; moved++; };
    let least = room(s.from, s.to);
    if ((least < NARROW || !clear(s.s)) && !s.outline && s.to - s.from > 30) {
      const by = steps(40).find((d) => s.from + d > 1 && s.to + d < e.length - 1 && apart(s.s + d) && room(s.from + d, s.to + d) >= NARROW && clear(s.s + d));
      if (by !== undefined) { set(s.from + by, s.to + by, s.s + by); least = room(s.from, s.to); }
    }
    if (least < 2.1 && !s.outline) {
      let best;
      for (const long of [38, 22]) { for (const d of steps(60)) { const at = s.s + d, from = s.dir === 1 ? at - long : at - 2, to = s.dir === 1 ? at + 2 : at + long; if (from < 1 || to > e.length - 1 || !apart(at) || !clear(at)) continue; const w = room(from, to); if (w >= 2.1 && (!best || w > best.w + 0.3)) best = { w, from, to, at }; } if (best) break; }
      if (best) { set(best.from, best.to, best.at); least = room(s.from, s.to); }
    }
    if (least < 4.4) { s.wall = Math.round((least - 0.15) * 100) / 100; n++; } else delete s.wall;
  }
  return { n, moved };
}

/** Whether a house stands at a place. */
const housed = (chunks, size, x, z) => chunks.get(`${Math.floor(x / size)}_${Math.floor(z / size)}`)?.buildings.some(({ p }) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; });

/** Track in the open, to ask how far it is from a place at a height to the nearest that is not of one edge. */
function pieces(edges) {
  const cells = new Map(), C = 10, key = (x, z) => `${Math.floor(x / C)},${Math.floor(z / C)}`;
  edges.forEach((e, i) => { if (!e.tunnel) for (let k = 1; k < e.xz.length; k++) { const c = key(...e.xz[k]); (cells.get(c) ?? cells.set(c, []).get(c)).push({ i, a: e.xz[k - 1], b: e.xz[k], y: e.y[k] }); } });
  return { off(x, z, y, but) {
    let d = 9; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of cells.get(key(x + a * C, z + b * C)) ?? []) if (q.i !== but && (y === undefined || Math.abs(q.y - y) < 3)) { const ux = q.b[0] - q.a[0], uz = q.b[1] - q.a[1], t = Math.max(0, Math.min(1, ((x - q.a[0]) * ux + (z - q.a[1]) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(q.a[0] + ux * t - x, q.a[1] + uz * t - z)); }
    return d;
  } };
}

/**
 * The signals that would stand in the way of a tram on other track, as in the middle of points: moved along their track, back before forward, to where
 * there is room for the post, or taken away where there is none.
 */
export function signalRoom(signals, edges, chunks, size) {
  const rails = pieces(edges), gone = []; let moved = 0;
  const free = (g, s) => {
    const e = edges[g.edge], last = e.xz.length - 1, k = Math.max(0, Math.min(last - 1, Math.floor((s / e.length) * last))), a = e.xz[k], b = e.xz[k + 1], l = dist(a, b) || 1, f = (s / e.length) * last - k, dx = ((b[0] - a[0]) / l) * g.dir, dz = ((b[1] - a[1]) / l) * g.dir;
    return [2.15, 2.6, 3.2, 4, 5, 6, -2.15, -2.8, -3.6].some((o) => { const x = a[0] + (b[0] - a[0]) * f - dz * o, z = a[1] + (b[1] - a[1]) * f + dx * o; return rails.off(x, z, e.y[k], -1) > 2.13 && !housed(chunks, size, x, z); });
  };
  // As the game looks for a place for it (src/world/tracks.ts): up to 6 m further on, on either side.
  const tried = (g, s) => [0, 1, 2, 4, 6].map((d) => s + d * g.dir).some((q) => q >= 0 && q <= edges[g.edge].length && free(g, q));
  for (const g of signals) {
    if (tried(g, g.s)) continue;
    const by = Array.from({ length: 60 }, (_, i) => (i % 2 ? 1 : -1) * (Math.floor(i / 2) + 1) * g.dir).find((d) => g.s + d > 1 && g.s + d < edges[g.edge].length - 1 && free(g, g.s + d));
    if (by === undefined) gone.push(g); else { g.s = Math.round((g.s + by) * 10) / 10; moved++; }
  }
  for (const g of gone) signals.splice(signals.indexOf(g), 1);
  return { moved, gone: gone.length };
}
