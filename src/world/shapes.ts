/**
 * The shapes of the town on a phone (src/phone.ts), where the page and the graphics card share one memory. three.js keeps every shape twice: on the card, to be
 * drawn, and in the page. In the page they are only needed close by, for who climbs on them, shoots at them or drives into them; and those of places far away are needed
 * nowhere. So what is some way off is packed in the page, and what nobody sees leaves the card as well. All of it comes back as one gets near.
 */
import * as THREE from 'three';

type Row = THREE.TypedArray;
interface Pack { packed: Promise<ArrayBuffer>; back?: ArrayBuffer; reading?: Promise<void>; parts: { of: THREE.BufferAttribute; from: number; length: number; kind: new (b: ArrayBuffer, from: number, n: number) => Row }[] }

/** So many bytes a shape must have to be worth packing. */
const LEAST = 8192;
/** Metres from which a shape is packed in the page although it is seen, and from which it is unpacked again: farther than anybody shoots, throws or looks for a wall in a hurry. */
export const FAR = 250, NEAR = 180;
/** How many wear each row of numbers, and those that somebody else needs, too: they are never put away. */
const users = new WeakMap<THREE.BufferAttribute, number>(), stay = new WeakSet<THREE.BufferAttribute>();
/** Those that the card has got, and those that are packed. */
let sent = new WeakSet<THREE.BufferGeometry>(); const packs = new Map<THREE.BufferGeometry, Pack>();

// ---------- packing, in a worker of its own, as some browsers would do it between two pictures ----------

const JOB = `onmessage = async ({ data: { id, bytes, open } }) => {
  try { const back = await new Response(new Blob([bytes]).stream().pipeThrough(open ? new DecompressionStream('deflate') : new CompressionStream('deflate'))).arrayBuffer(); postMessage({ id, back }, [back]); }
  catch (e) { postMessage({ id, wrong: String(e) }); } };`;
let packer: Worker | undefined, ids = 0; const waiting = new Map<number, { done(b: ArrayBuffer): void; failed(e: Error): void }>();
function hired(): Worker {
  if (packer) return packer;
  packer = new Worker(URL.createObjectURL(new Blob([JOB], { type: 'text/javascript' })));
  packer.onmessage = ({ data: { id, back, wrong } }: MessageEvent<{ id: number; back?: ArrayBuffer; wrong?: string }>) => { const w = waiting.get(id); waiting.delete(id); if (back) w?.done(back); else w?.failed(new Error(wrong)); };
  return packer;
}
function through(bytes: ArrayBuffer, open: boolean): Promise<ArrayBuffer> {
  if (typeof Worker === 'undefined') return new Response(new Blob([bytes]).stream().pipeThrough(open ? new DecompressionStream('deflate') : new CompressionStream('deflate'))).arrayBuffer(); // the tests
  return new Promise((done, failed) => { const id = ++ids; waiting.set(id, { done, failed }); hired().postMessage({ id, bytes, open }, [bytes]); });
}

const rows = (g: THREE.BufferGeometry): THREE.BufferAttribute[] => [...Object.values(g.attributes), ...(g.index ? [g.index] : [])] as THREE.BufferAttribute[];
/** Buffers made here, each for the rows of one shape. */
const ours = new WeakSet<ArrayBufferLike>();
/** Gives the room of a row back at once. The browser would do it when it gets round to it, and until then it counts: some hundred megabytes on a fast ride. Not if it is only a part of something larger that somebody else may read. */
function free(row: Row): void {
  const b = row.buffer as ArrayBuffer & { transfer?(size: number): ArrayBuffer }; if (row.byteLength === b.byteLength || ours.has(b)) { try { b.transfer?.(0); } catch { /* it is gone already */ } }
}
/** Its own rows of plain numbers, which nobody writes in: only such can be put away. */
const plain = (a: THREE.BufferAttribute): boolean => !(a as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute && a.usage === THREE.StaticDrawUsage && !stay.has(a);

/** Those whose turn it is not yet: what is on its way is there twice, so no more than this many bytes at a time. */
const queue = new Set<THREE.BufferGeometry>(), AT_ONCE = 8e6; let onWay = 0;
/** Takes its numbers out of the page, packed, now or as soon as there is room for it. The card keeps its own. */
function pack(g: THREE.BufferGeometry): void { if (onWay > AT_ONCE) queue.add(g); else packNow(g); }
function next(size: number): void { onWay -= size; for (const g of queue) { if (onWay > AT_ONCE) return; queue.delete(g); packNow(g); } }
function packNow(g: THREE.BufferGeometry): void {
  const all = new Set(rows(g)); if (packs.has(g) || typeof CompressionStream === 'undefined') return;
  let size = 0; for (const a of all) { if (!plain(a)) return; size += a.array.byteLength + 3 & ~3; } if (size < LEAST) return;
  if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingSphere) g.computeBoundingSphere(); // whoever asks how large it is still gets to know
  const parts: Pack['parts'] = [], whole = new Uint8Array(size), was: Row[] = []; let from = 0;
  for (const of of all) {
    const row = of.array as Row, kind = row.constructor as Pack['parts'][number]['kind'];
    whole.set(new Uint8Array(row.buffer, row.byteOffset, row.byteLength), from); parts.push({ of, from, length: row.length, kind }); from += row.byteLength + 3 & ~3; was.push(row);
    of.array = new kind(new ArrayBuffer(0), 0, 0) as THREE.TypedArray;
  }
  for (const row of was) free(row);
  const packed = through(whole.buffer, false), done = (): void => next(size); onWay += size; packed.then(done, done); packs.set(g, { parts, packed });
}
function read(p: Pack): Promise<void> {
  return p.reading ??= p.packed.then((b) => through(b, true)).then((b) => { p.back = b; });
}
/** Whether its numbers are in the page. If not they are sent for, and are there a little later. */
export function there(g: THREE.BufferGeometry): boolean {
  queue.delete(g); const p = packs.get(g); if (!p) return true;
  if (!p.back) { read(p).catch(() => {}); return false; }
  ours.add(p.back);
  for (const { of, from, length, kind } of p.parts) of.array = new kind(p.back, from, length) as THREE.TypedArray;
  packs.delete(g); return true;
}
/** Whether the card has got it. */
export const onCard = (g: THREE.BufferGeometry): boolean => sent.has(g);
/** Whether its numbers are away. */
export const away = (g: THREE.BufferGeometry): boolean => packs.has(g);
/** When all that has been put away so far is packed. Until then it takes as much room as before. */
export async function packed(): Promise<void> { do await Promise.allSettled([...packs.values()].map((p) => p.packed)); while (queue.size); }
/** Everything back into the page: the graphics were lost, and three.js will send it all again. */
export async function allBack(): Promise<void> {
  sent = new WeakSet(); queue.clear();
  await Promise.all([...packs].map(([g, p]) => read(p).then(() => { there(g); }, () => {})));
}

/** It is gone for good. */
export function forget(g: THREE.BufferGeometry): void { queue.delete(g); if (packs.delete(g)) return; for (const a of new Set(rows(g))) if (plain(a) && a.array.byteLength) free(a.array as Row); }

// ---------- smaller numbers ----------

/** Rows that have been made smaller, for shapes that share them. */
const slimmer = new WeakMap<THREE.BufferAttribute, THREE.BufferAttribute>();
const floats = (a: THREE.BufferAttribute | undefined): a is THREE.BufferAttribute => !!a && plain(a) && a.array instanceof Float32Array && a.itemSize === 3 && !a.normalized;
/** Three numbers of a corner in a byte each instead of four, with a fourth byte as graphics cards want them in fours. Nothing if one of them lies outside `least` to 1. */
function bytes(a: THREE.BufferAttribute, least: 0 | -1): THREE.BufferAttribute | undefined {
  const had = slimmer.get(a); if (had) return had;
  const from = a.array as Float32Array, n = a.count, most = least ? 127 : 255, to = least ? new Int8Array(n * 4) : new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { const v = from[i * 3 + k]; if (!(v >= least - 1e-3 && v <= 1.001)) return undefined; to[i * 4 + k] = Math.max(least * most, Math.min(most, Math.round(v * most))); } to[i * 4 + 3] = least ? 0 : 255; }
  const b = new THREE.BufferAttribute(to, 4, true); slimmer.set(a, b); return b;
}
/** Which way its corners face, and with `colours` those too, in a third of the room, as the squares of the town have them. Before the card has got it, and before its shader is made: a colour of four numbers wants another. */
export function slim(g: THREE.BufferGeometry, colours: boolean): void {
  if (sent.has(g) || packs.has(g) || Object.keys(g.morphAttributes).length) return;
  const { normal, color } = g.attributes as Record<string, THREE.BufferAttribute | undefined>;
  if (floats(normal)) { const b = bytes(normal, -1); if (b) g.setAttribute('normal', b); }
  if (colours && floats(color)) { const b = bytes(color, 0); if (b) g.setAttribute('color', b); }
}

// ---------- who needs what ----------

/** It is drawn at a place, by one more. */
export function wear(g: THREE.BufferGeometry): void { for (const a of rows(g)) users.set(a, (users.get(a) ?? 0) + 1); watch(g); }
/** Its numbers are written in: they stay in the page as they are. */
export function stays(g: THREE.BufferGeometry): void { for (const a of rows(g)) stay.add(a); }
/** Somebody needs it wherever the player is, or wears it who is not of a place. The squares see to their own. */
export function keep(g: THREE.BufferGeometry | undefined): void { if (g && !squares.has(g)) stays(g); }
/** The shapes of a square of the town (world.ts), which nobody else wears, and which are let go of with it. */
const squares = new WeakSet<THREE.BufferGeometry>();
export function ofSquare(g: THREE.BufferGeometry): void { squares.add(g); watch(g); }
/** Notes when the card has got it: before that the page needs its numbers, to send them. */
function watch(g: THREE.BufferGeometry): void { const a = g.attributes.position as THREE.BufferAttribute; if (plain(a)) a.onUpload(() => { sent.add(g); }); }
/** So many bytes are packed in one picture, about, and how long that is in ms: a whole square at once would be felt. */
const MOST = 600_000, PICTURE = 14; let since = -Infinity, left = 0;
/** So many metres away from the player, once in a while. `own` if nobody else wears it. */
export function tend(g: THREE.BufferGeometry, metres: number, own = rows(g).every((a) => users.get(a) === 1)): void {
  if (metres < NEAR) { there(g); return; } if (metres <= FAR || !own || packs.has(g) || queue.has(g) || !sent.has(g)) return;
  const now = performance.now(); if (now - since > PICTURE) { since = now; left = MOST; } if (left <= 0) return; // the next time round
  for (const a of rows(g)) left -= a.array.byteLength; pack(g);
}
/** One of those at a place does not wear it any more. With nobody left it leaves the card, too. What shares numbers with something else is left alone, as three.js would take them from both. */
export function putAway(g: THREE.BufferGeometry): void {
  const all = rows(g); let some = false; for (const a of all) { const n = (users.get(a) ?? 1) - 1; users.set(a, n); some ||= n > 0; }
  if (some || !all.every(plain)) return;
  sent.delete(g); g.dispose(); pack(g);
}
