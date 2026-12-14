// Fastest Top-10 Word Frequency Sprint in Node (make.fun entry).
//
// One pass over the raw bytes of /input/<id>.in. Words are runs of a-z;
// everything else is whitespace. Counting uses a custom open-addressing
// hash table over typed arrays, keyed by (start, length) into the input
// buffer, so no string is allocated per occurrence -- only the ten
// answer words are ever decoded. A slot only counts as the same word
// after a full byte-by-byte comparison, so hash collisions (including
// the crafted ones for FNV/djb2/Java/sdbm/Murmur) can never merge two
// different words, and "constructor" is just another word. Counts live
// in Int32Array, far past the 131,074 maximum. The hash mixes each byte
// with a golden-ratio multiply and avalanches before masking, so the
// table stays balanced even for long words sharing a 2,999-letter
// prefix. Finally the occupied slots are scanned once, keeping a
// ten-entry leaderboard ordered by count descending, then word
// ascending byte by byte (a prefix word before its extensions), which
// also settles ties at the 10th place exactly as specified.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const name = readdirSync('/input')[0];
const buf = readFileSync('/input/' + name);
const n = buf.length;

// Table sized from the input, grown (rehashing from stored hashes) if
// the distinct-word count ever pushes the load factor past one half.
let cap = 1024;
while (cap < (n >> 5) && cap < (1 << 20)) cap <<= 1;
let mask = cap - 1;
let starts = new Int32Array(cap).fill(-1);
let lens = new Int32Array(cap);
let counts = new Int32Array(cap);
let hashes = new Uint32Array(cap);
let used = 0;
const slots = [];

function grow() {
  const os = starts, ol = lens, oc = counts, oh = hashes;
  cap <<= 1;
  mask = cap - 1;
  starts = new Int32Array(cap).fill(-1);
  lens = new Int32Array(cap);
  counts = new Int32Array(cap);
  hashes = new Uint32Array(cap);
  slots.length = 0;
  for (let i = 0; i < os.length; i++) {
    if (os[i] < 0) continue;
    let j = oh[i] & mask;
    while (starts[j] >= 0) j = (j + 1) & mask;
    starts[j] = os[i];
    lens[j] = ol[i];
    counts[j] = oc[i];
    hashes[j] = oh[i];
    slots.push(j);
  }
}

let start = -1;
let h = 0;
for (let i = 0; i <= n; i++) {
  const c = i < n ? buf[i] : 32;
  if (c >= 97 && c <= 122) {
    if (start < 0) {
      start = i;
      h = 2166136261;
    }
    h = Math.imul(h ^ c, 2654435761);
  } else if (start >= 0) {
    const len = i - start;
    let hh = h ^ Math.imul(len, 0x9e3779b1);
    hh ^= hh >>> 16;
    hh = Math.imul(hh, 0x7feb352d);
    hh ^= hh >>> 15;
    hh >>>= 0;
    let j = hh & mask;
    for (;;) {
      const st = starts[j];
      if (st < 0) {
        starts[j] = start;
        lens[j] = len;
        counts[j] = 1;
        hashes[j] = hh;
        slots.push(j);
        if (++used * 2 > cap) grow();
        break;
      }
      if (hashes[j] === hh && lens[j] === len) {
        let k = 0;
        while (k < len && buf[st + k] === buf[start + k]) k++;
        if (k === len) {
          counts[j]++;
          break;
        }
      }
      j = (j + 1) & mask;
    }
    start = -1;
  }
}

// Byte-wise lexicographic compare of two words inside the buffer.
function lexCmp(aSt, aLen, bSt, bLen) {
  const m = aLen < bLen ? aLen : bLen;
  for (let k = 0; k < m; k++) {
    const d = buf[aSt + k] - buf[bSt + k];
    if (d) return d;
  }
  return aLen - bLen;
}

// Reviser note: the slots list is the memory of every distinct word ever
// inserted, so this final scan touches each distinct word exactly once
// instead of walking the whole (mostly empty) table capacity. Because
// grow() rebuilds slots alongside the arrays, indices here are always
// current; and since the leaderboard rejects anything that cannot beat
// the current tenth entry before splicing, ties at the cutoff are decided
// by the same lexicographic rule as ties inside the ten.
// Leaderboard of at most ten [start, len, count], best first.
const top = [];
for (let s = 0; s < slots.length; s++) {
  const j = slots[s];
  const st = starts[j];
  const len = lens[j];
  const cnt = counts[j];
  if (top.length === 10) {
    const w = top[9];
    if (cnt < w[2] || (cnt === w[2] && lexCmp(st, len, w[0], w[1]) > 0)) continue;
  }
  let p = top.length;
  while (
    p > 0 &&
    (top[p - 1][2] < cnt ||
      (top[p - 1][2] === cnt && lexCmp(st, len, top[p - 1][0], top[p - 1][1]) < 0))
  ) p--;
  top.splice(p, 0, [st, len, cnt]);
  if (top.length > 10) top.length = 10;
}

let out = '';
for (const [st, len, cnt] of top) {
  out += buf.toString('latin1', st, st + len) + ' ' + cnt + '\n';
}
writeFileSync('/output/' + name.slice(0, -3) + '.out', out);
